/**
 * `0298` — THÔNG TIN GIAO HÀNG có luồng duyệt, phía HTTP (service `customer` chạy thật cùng identity).
 *
 * Mỗi luật đã chốt 15/11/2026 (`agents/KE-HOACH-GIAO-HANG.md` §Luật) có ít nhất một ca, kèm chiều
 * âm: sai người, sai bước, đang khoá, hai lượt song song. Phần thuần (48 tổ hợp, bảng người nhận) ở
 * `giao-hang-luong.test.ts`; thư và chuông ở P346.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { INestApplication } from '@nestjs/common';
import { createTestApp as createCustomerApp, UQ_MOT_YEU_CAU_CHO } from '@csbh/customer/testing';
import {
  accessTokenFor,
  bootIdentityListening,
  bootPolicyListening,
  clearAccountCache,
  clearScopeCache,
  http,
  idNguoiDung,
  mstDuyNhat,
  withAdminDb,
  voiDkkd,
} from './app.js';

const P = 'ZZGH';
let identity: INestApplication;
let app: INestApplication;
let policyApp: INestApplication;
let restoreIdentity: () => void;
let restorePolicy: (() => void) | undefined;
const tok: Record<string, string> = {};
let id: Record<string, string> = {};

type Res = { status: number; body: any }; // eslint-disable-line @typescript-eslint/no-explicit-any
const goi = async (method: 'get' | 'post' | 'patch', path: string, who: string, body?: object): Promise<Res> => {
  const r = (await http(app))[method](path).set('Authorization', `Bearer ${tok[who]}`);
  return body ? r.send(body) : r;
};

let n = 0;
const khachMoi = async (who = 'tdv01'): Promise<string> => {
  const r = await goi('post', '/customers', who, voiDkkd({
    code: `${P}-${++n}-${Date.now() % 100000}`,
    name: 'Nhà thuốc Giao Hàng',
    customerType: 1,
    province: 'Hà Nội',
    streetWard: 'Số 1 Láng Hạ',
    idNumber: mstDuyNhat(),
    ownerName: 'Chủ hộ',
    nguoiPhuTrachMaHang: 'Người phụ trách',
    coSoYTe: 'Cơ sở y tế',
  }));
  expect(r.status, JSON.stringify(r.body)).toBe(201);
  return r.body.id as string;
};

const ND = { diaChi: 'Số 8 Lê Văn Lương, Thanh Xuân, Hà Nội', tenNguoiNhan: 'Phạm Minh Đức', sdtNguoiNhan: '0904556677' };
const duyet = () => ({ tbpUserId: id['tbp01']!, keToanUserId: id['kt01']!, ghiChu: 'Chi nhánh mới' });

const them = (kh: string, over: object = {}, who = 'tdv01') =>
  goi('post', `/customers/${kh}/giao-hang`, who, { ...ND, ...duyet(), ...over });
const ds = async (kh: string, who = 'tdv01') => (await goi('get', `/customers/${kh}/giao-hang`, who)).body;
const dongCua = async (kh: string, ghId: string, who = 'tdv01') =>
  (await ds(kh, who)).items.find((x: { id: string }) => x.id === ghId);
const tbpDuyet = (ycId: string, who = 'tbp01') => goi('post', `/customers/giao-hang/yeu-cau/${ycId}/duyet`, who);
const ktDuyet = (ycId: string, who = 'kt01') => goi('post', `/customers/giao-hang/yeu-cau/${ycId}/duyet`, who);
const khong = (ycId: string, who: string, ghiChu?: string) =>
  goi('post', `/customers/giao-hang/yeu-cau/${ycId}/khong-duyet`, who, ghiChu ? { ghiChu } : {});

/** Một TTGH đã đi hết luồng thêm mới → `DA_DUYET`. */
const daDuyet = async (kh: string, over: object = {}): Promise<string> => {
  const r = await them(kh, over);
  expect(r.status, JSON.stringify(r.body)).toBe(201);
  expect((await tbpDuyet(r.body.yeuCau.id)).status).toBe(200);
  expect((await ktDuyet(r.body.yeuCau.id)).status).toBe(200);
  return r.body.id as string;
};

/** Sự kiện thông báo MỚI NHẤT của một TTGH trong `cus.outbox`. */
const suKien = async (ghId: string) =>
  (
    await withAdminDb((c) =>
      c.query<{ routing_key: string; payload: Record<string, unknown> }>(
        `SELECT routing_key, payload FROM cus.outbox
          WHERE routing_key LIKE 'giao_hang.%' AND payload->>'id' = $1
          ORDER BY created_at DESC, id DESC LIMIT 1`,
        [ghId],
      ),
    )
  ).rows[0];

const cleanup = () =>
  withAdminDb(async (c) => {
    await c.query(`DELETE FROM cus.outbox`);
    await c.query(`DELETE FROM cus.customer WHERE code LIKE $1`, [`${P}%`]);
  });

beforeAll(async () => {
  await cleanup();
  const idn = await bootIdentityListening();
  identity = idn.app;
  restoreIdentity = idn.restore;
  await clearAccountCache();
  await clearScopeCache();
  app = await createCustomerApp();
  const po = await bootPolicyListening();
  policyApp = po.app;
  restorePolicy = po.restore;
  for (const u of ['tdv01', 'tdv02', 'tbp01', 'tbp02', 'kt01', 'kt02', 'sa01', 'bld01', 'admin01']) {
    tok[u] = await accessTokenFor(identity, u, 'Test@1234');
  }
  id = await idNguoiDung();
}, 60_000);

afterAll(async () => {
  await policyApp?.close();
  restorePolicy?.();
  await app?.close();
  await identity?.close();
  restoreIdentity?.();
  await cleanup();
});

// =============================================================================
describe('`0298` THÊM — TDV gửi một thông tin giao hàng mới', () => {
  it('tạo ở CHỜ TBP DUYỆT, kèm yêu cầu THÊM, người duyệt và ghi chú', async () => {
    const kh = await khachMoi();
    const r = await them(kh);
    expect(r.status, JSON.stringify(r.body)).toBe(201);
    expect(r.body).toMatchObject({ ...ND, trangThai: 'CHO_TBP', daDuyetLuc: null });
    expect(r.body.yeuCau).toMatchObject({
      loai: 'THEM',
      trangThai: 'CHO_TBP',
      ghiChu: 'Chi nhánh mới',
      tbp: { id: id['tbp01'], ten: 'Truong bo phan 01' },
      keToan: { id: id['kt01'], ten: 'Ke toan 01' },
      // Họ tên của `tdv01` có tệp kiểm khác đổi (`0031`) — chỉ đòi có tên, không ghim chữ.
      nguoiGui: expect.any(String),
      coTheDuyet: false, // TDV đọc
    });
  });

  it('sự kiện `giao_hang.gui`: VIỆC cho TBP, Kế toán CHƯA nhận gì', async () => {
    const kh = await khachMoi();
    const r = await them(kh);
    const e = await suKien(r.body.id);
    expect(e!.routing_key).toBe('giao_hang.gui');
    expect(e!.payload).toMatchObject({ viec: [id['tbp01']], tin: [], loai: 'THEM', ...ND, ghiChu: 'Chi nhánh mới' });
  });

  it('chuẩn hoá: địa chỉ dán có XUỐNG DÒNG gộp lại, SĐT có dấu cách lưu mười chữ số liền', async () => {
    const kh = await khachMoi();
    const r = await them(kh, { diaChi: 'Kho 5\nKCN Quế Võ  ', sdtNguoiNhan: '0912 345.678' });
    expect(r.status, JSON.stringify(r.body)).toBe(201);
    expect(r.body.diaChi).toBe('Kho 5 KCN Quế Võ');
    expect(r.body.sdtNguoiNhan).toBe('0912345678');
  });

  for (const [truong, gia] of [
    ['diaChi', ''],
    ['tenNguoiNhan', '   '],
    ['sdtNguoiNhan', ''],
  ] as const) {
    it(`thiếu ${truong} → 400`, async () => {
      const kh = await khachMoi();
      const r = await them(kh, { [truong]: gia });
      expect(r.status).toBe(400);
      expect(r.body.field).toBe(truong);
    });
  }

  it('SĐT người nhận sai (9 chữ số) → 400 CUSTOMER_PHONE_INVALID ở đúng ô', async () => {
    const kh = await khachMoi();
    const r = await them(kh, { sdtNguoiNhan: '091234567' });
    expect(r.status).toBe(400);
    expect(r.body.code).toBe('CUSTOMER_PHONE_INVALID');
    expect(r.body.field).toBe('sdtNguoiNhan');
  });

  it('thiếu người duyệt hoặc id sai hình dạng → 400, không 500', async () => {
    const kh = await khachMoi();
    expect((await them(kh, { tbpUserId: undefined })).status).toBe(400);
    expect((await them(kh, { keToanUserId: 'khong-phai-uuid' })).status).toBe(400);
  });

  it('chọn SAI VAI TRÒ → 422 ASSIGNEE_WRONG_ROLE, đúng ô', async () => {
    const kh = await khachMoi();
    const a = await them(kh, { tbpUserId: id['kt02'] });
    expect(a.status).toBe(422);
    expect(a.body).toMatchObject({ code: 'ASSIGNEE_WRONG_ROLE', field: 'tbpUserId' });
    const b = await them(kh, { keToanUserId: id['tbp02'] });
    expect(b.body).toMatchObject({ code: 'ASSIGNEE_WRONG_ROLE', field: 'keToanUserId' });
  });

  it('chọn tài khoản KHÔNG CÒN HOẠT ĐỘNG → 422 ASSIGNEE_INACTIVE', async () => {
    const kh = await khachMoi();
    await withAdminDb((c) => c.query(`UPDATE idn.app_user SET is_active = false WHERE id = $1`, [id['kt02']]));
    try {
      const r = await them(kh, { keToanUserId: id['kt02'] });
      expect(r.status).toBe(422);
      expect(r.body).toMatchObject({ code: 'ASSIGNEE_INACTIVE', field: 'keToanUserId' });
    } finally {
      await withAdminDb((c) => c.query(`UPDATE idn.app_user SET is_active = true WHERE id = $1`, [id['kt02']]));
    }
  });

  it('CHỈ TDV phụ trách: TDV khác → 403 OUT_OF_SCOPE/NOT_OWNING_TDV; vai trò khác → 403 ở cửa', async () => {
    const kh = await khachMoi();
    expect((await them(kh, {}, 'tdv02')).status).toBe(403);
    for (const u of ['tbp01', 'kt01', 'sa01', 'bld01', 'admin01']) {
      expect((await them(kh, {}, u)).status, u).toBe(403);
    }
  });

  it('khách ĐÃ NGỪNG HỢP TÁC → 409 CUSTOMER_RETIRED', async () => {
    const kh = await khachMoi();
    await withAdminDb((c) => c.query(`UPDATE cus.customer SET status = 'NGUNG_HOP_TAC' WHERE id = $1`, [kh]));
    const r = await them(kh);
    expect(r.status).toBe(409);
    expect(r.body.code).toBe('CUSTOMER_RETIRED');
  });

  it('id khách / id yêu cầu không phải uuid → 404, không 500', async () => {
    expect((await goi('get', '/customers/khong-phai/giao-hang', 'tdv01')).status).toBe(404);
    expect((await tbpDuyet('khong-phai')).status).toBe(404);
  });
});

// =============================================================================
describe('`0298` quyền XEM danh sách', () => {
  it('TBP/KT được chọn tự có quyền mở trang khách ấy, và thấy nút duyệt đúng bước', async () => {
    const kh = await khachMoi();
    const r = await them(kh);
    const tbp = await goi('get', `/customers/${kh}/giao-hang`, 'tbp01');
    expect(tbp.status, JSON.stringify(tbp.body)).toBe(200);
    expect(tbp.body.items[0].yeuCau.coTheDuyet).toBe(true);
    const kt = await goi('get', `/customers/${kh}/giao-hang`, 'kt01');
    expect(kt.status).toBe(200);
    expect(kt.body.items[0].yeuCau.coTheDuyet, 'Kế toán chưa tới bước').toBe(false);
    await tbpDuyet(r.body.yeuCau.id);
    expect((await dongCua(kh, r.body.id, 'kt01')).yeuCau.coTheDuyet).toBe(true);
    expect((await dongCua(kh, r.body.id, 'tbp01')).yeuCau.coTheDuyet).toBe(false);
  });

  it('TBP KHÔNG được chọn, ngoài phạm vi → 403', async () => {
    const kh = await khachMoi();
    await them(kh);
    expect((await goi('get', `/customers/${kh}/giao-hang`, 'tbp02')).status).toBe(403);
  });

  it('Ban lãnh đạo xem được danh sách kèm trạng thái, KHÔNG có quyền duyệt', async () => {
    const kh = await khachMoi();
    const r = await them(kh);
    const b = await goi('get', `/customers/${kh}/giao-hang`, 'bld01');
    expect(b.status).toBe(200);
    expect(b.body.items[0].trangThai).toBe('CHO_TBP');
    expect(b.body.items[0].yeuCau.coTheDuyet).toBe(false);
    expect(b.body.laTdvPhuTrach).toBe(false);
    expect((await tbpDuyet(r.body.yeuCau.id, 'bld01')).status).toBe(403);
  });

  it('`laTdvPhuTrach` chỉ đúng với TDV phụ trách', async () => {
    const kh = await khachMoi();
    expect((await ds(kh, 'tdv01')).laTdvPhuTrach).toBe(true);
  });
});

// =============================================================================
describe('`0298` luồng THÊM MỚI: TBP → Kế toán', () => {
  it('TBP duyệt → CHỜ KT (cả TTGH lẫn yêu cầu); Kế toán duyệt → ĐÃ DUYỆT, có ngày duyệt, hết yêu cầu', async () => {
    const kh = await khachMoi();
    const r = await them(kh);
    const a = await tbpDuyet(r.body.yeuCau.id);
    expect(a.status, JSON.stringify(a.body)).toBe(200);
    expect(a.body.trangThai).toBe('CHO_KT');
    expect(a.body.yeuCau.trangThai).toBe('CHO_KT');
    const e1 = await suKien(r.body.id);
    expect(e1!.routing_key).toBe('giao_hang.tbp_duyet');
    expect(e1!.payload).toMatchObject({ viec: [id['kt01']], tin: [id['tdv01']] });

    const b = await ktDuyet(r.body.yeuCau.id);
    expect(b.status, JSON.stringify(b.body)).toBe(200);
    expect(b.body.trangThai).toBe('DA_DUYET');
    expect(b.body.daDuyetLuc).not.toBeNull();
    expect(b.body.yeuCau).toBeNull();
    const e2 = await suKien(r.body.id);
    expect(e2!.routing_key).toBe('giao_hang.kt_duyet');
    expect(e2!.payload).toMatchObject({ viec: [], tin: [id['tdv01'], id['tbp01']] });
  });

  it('Kế toán duyệt KHI CÒN CHỜ TBP → 409; TBP duyệt lần hai → 409', async () => {
    const kh = await khachMoi();
    const r = await them(kh);
    expect((await ktDuyet(r.body.yeuCau.id)).status).toBe(409);
    expect((await tbpDuyet(r.body.yeuCau.id)).status).toBe(200);
    const lai = await tbpDuyet(r.body.yeuCau.id);
    expect(lai.status).toBe(409);
    expect(lai.body.code).toBe('GIAO_HANG_INVALID_STATE');
  });

  it('người KHÔNG được chọn duyệt → 403 GIAO_HANG_NOT_APPROVER; TDV gọi duyệt → 403 ở cửa', async () => {
    const kh = await khachMoi();
    const r = await them(kh);
    const x = await tbpDuyet(r.body.yeuCau.id, 'tbp02');
    expect(x.status).toBe(403);
    expect(x.body.code).toBe('GIAO_HANG_NOT_APPROVER');
    expect((await ktDuyet(r.body.yeuCau.id, 'kt02')).status).toBe(403);
    expect((await tbpDuyet(r.body.yeuCau.id, 'tdv01')).status).toBe(403);
  });

  it('ĐANG CHỜ thì KHOÁ: sửa → 409, xoá → 409 GIAO_HANG_LOCKED (không rút lại được)', async () => {
    const kh = await khachMoi();
    const r = await them(kh);
    for (const tt of ['CHO_TBP', 'CHO_KT']) {
      const s = await goi('post', `/customers/${kh}/giao-hang/${r.body.id}/sua`, 'tdv01', { ...ND, ...duyet(), tenNguoiNhan: 'Khác' });
      expect(s.status, tt).toBe(409);
      expect(s.body.code).toBe('GIAO_HANG_LOCKED');
      const x = await goi('post', `/customers/${kh}/giao-hang/${r.body.id}/xoa`, 'tdv01', duyet());
      expect(x.status, tt).toBe(409);
      expect(x.body.code).toBe('GIAO_HANG_LOCKED');
      if (tt === 'CHO_TBP') await tbpDuyet(r.body.yeuCau.id);
    }
  });
});

// =============================================================================
describe('`0298` KHÔNG DUYỆT một thông tin THÊM MỚI', () => {
  for (const [buoc, laTbp] of [['TBP', true], ['Kế toán', false]] as const) {
    it(`${buoc} không duyệt → TTGH KHÔNG DUYỆT, ghi chú lưu cho nhật ký, VIỆC về TDV`, async () => {
      const kh = await khachMoi();
      const r = await them(kh);
      if (!laTbp) await tbpDuyet(r.body.yeuCau.id);
      const k = await khong(r.body.yeuCau.id, laTbp ? 'tbp01' : 'kt01', 'Không thuộc tuyến giao');
      expect(k.status, JSON.stringify(k.body)).toBe(200);
      expect(k.body.trangThai).toBe('KHONG_DUYET');
      expect(k.body.yeuCau).toBeNull();
      const e = await suKien(r.body.id);
      expect(e!.routing_key).toBe(laTbp ? 'giao_hang.tbp_khong' : 'giao_hang.kt_khong');
      expect(e!.payload).toMatchObject({
        viec: [id['tdv01']],
        tin: laTbp ? [] : [id['tbp01']],
        ghiChuKhongDuyet: 'Không thuộc tuyến giao',
      });
      const luu = await withAdminDb((c) =>
        c.query(`SELECT ghi_chu_khong_duyet FROM cus.giao_hang_yeu_cau WHERE id = $1`, [r.body.yeuCau.id]),
      );
      expect(luu.rows[0]).toEqual({ ghi_chu_khong_duyet: 'Không thuộc tuyến giao' });
    });
  }

  it('ghi chú KHÔNG bắt buộc', async () => {
    const kh = await khachMoi();
    const r = await them(kh);
    const k = await khong(r.body.yeuCau.id, 'tbp01');
    expect(k.status).toBe(200);
    expect((await suKien(r.body.id))!.payload).not.toHaveProperty('ghiChuKhongDuyet');
  });

  it('TDV XOÁ NGAY không cần duyệt — không ai nhận thông báo', async () => {
    const kh = await khachMoi();
    const r = await them(kh);
    await khong(r.body.yeuCau.id, 'tbp01');
    const x = await goi('post', `/customers/${kh}/giao-hang/${r.body.id}/xoa`, 'tdv01', {});
    expect(x.status, JSON.stringify(x.body)).toBe(200);
    expect(x.body.daXoa).toBe(true);
    expect(await dongCua(kh, r.body.id)).toBeUndefined();
    const e = await suKien(r.body.id);
    expect(e!.routing_key).toBe('giao_hang.xoa_khong_duyet');
    expect(e!.payload).not.toHaveProperty('viec');
  });

  it('TDV SỬA RỒI GỬI DUYỆT LẠI ngay trên dòng ấy — đi lại từ TBP như thông tin mới', async () => {
    const kh = await khachMoi();
    const r = await them(kh);
    await khong(r.body.yeuCau.id, 'tbp01');
    const s = await goi('post', `/customers/${kh}/giao-hang/${r.body.id}/sua`, 'tdv01', {
      ...ND,
      ...duyet(),
      diaChi: 'Số 10 Lê Văn Lương',
    });
    expect(s.status, JSON.stringify(s.body)).toBe(200);
    expect(s.body).toMatchObject({ id: r.body.id, trangThai: 'CHO_TBP', diaChi: 'Số 10 Lê Văn Lương' });
    expect(s.body.yeuCau).toMatchObject({ loai: 'THEM', trangThai: 'CHO_TBP' });
    expect(s.body.yeuCau.id).not.toBe(r.body.yeuCau.id);
    expect((await suKien(r.body.id))!.payload).toMatchObject({ viec: [id['tbp01']], loai: 'THEM' });
  });

  it('gửi lại KHÔNG cần đổi gì (người duyệt có thể đã nhầm)', async () => {
    const kh = await khachMoi();
    const r = await them(kh);
    await khong(r.body.yeuCau.id, 'tbp01');
    const s = await goi('post', `/customers/${kh}/giao-hang/${r.body.id}/sua`, 'tdv01', { ...ND, ...duyet() });
    expect(s.status).toBe(200);
  });
});

// =============================================================================
describe('`0298` SỬA một thông tin ĐÃ DUYỆT — bản cũ còn hiệu lực trong lúc chờ', () => {
  const MOI = { tenNguoiNhan: 'Đỗ Bảo Ngọc', sdtNguoiNhan: '0987111333' };

  it('gửi sửa: TTGH GIỮ nguyên ba ô và ĐÃ DUYỆT; đề xuất nằm trên yêu cầu', async () => {
    const kh = await khachMoi();
    const gh = await daDuyet(kh);
    const s = await goi('post', `/customers/${kh}/giao-hang/${gh}/sua`, 'tdv01', { ...ND, ...MOI, ...duyet() });
    expect(s.status, JSON.stringify(s.body)).toBe(200);
    expect(s.body).toMatchObject({ ...ND, trangThai: 'DA_DUYET' });
    expect(s.body.yeuCau).toMatchObject({ loai: 'SUA', trangThai: 'CHO_TBP', deXuat: { ...ND, ...MOI } });
    expect((await suKien(gh))!.payload).toMatchObject({ loai: 'SUA', cu: ND, ...MOI });
  });

  it('không đổi gì so với bản đang áp dụng → 400 GIAO_HANG_UNCHANGED', async () => {
    const kh = await khachMoi();
    const gh = await daDuyet(kh);
    const s = await goi('post', `/customers/${kh}/giao-hang/${gh}/sua`, 'tdv01', { ...ND, ...duyet() });
    expect(s.status).toBe(400);
    expect(s.body.code).toBe('GIAO_HANG_UNCHANGED');
  });

  it('TBP duyệt vẫn GIỮ bản cũ; Kế toán duyệt → bản sửa THAY bản cũ', async () => {
    const kh = await khachMoi();
    const gh = await daDuyet(kh);
    const s = await goi('post', `/customers/${kh}/giao-hang/${gh}/sua`, 'tdv01', { ...ND, ...MOI, ...duyet() });
    const a = await tbpDuyet(s.body.yeuCau.id);
    expect(a.body).toMatchObject({ ...ND, trangThai: 'DA_DUYET' });
    const b = await ktDuyet(s.body.yeuCau.id);
    expect(b.status, JSON.stringify(b.body)).toBe(200);
    expect(b.body).toMatchObject({ ...ND, ...MOI, trangThai: 'DA_DUYET', yeuCau: null });
  });

  for (const ai of ['tbp01', 'kt01']) {
    it(`${ai} không duyệt bản sửa → TTGH về nguyên ĐÃ DUYỆT, không dấu vết; TIN cho TDV`, async () => {
      const kh = await khachMoi();
      const gh = await daDuyet(kh);
      const s = await goi('post', `/customers/${kh}/giao-hang/${gh}/sua`, 'tdv01', { ...ND, ...MOI, ...duyet() });
      if (ai === 'kt01') await tbpDuyet(s.body.yeuCau.id);
      const k = await khong(s.body.yeuCau.id, ai, 'Giữ người nhận cũ');
      expect(k.status).toBe(200);
      expect(k.body).toMatchObject({ ...ND, trangThai: 'DA_DUYET', yeuCau: null });
      const e = await suKien(gh);
      expect(e!.payload).toMatchObject({ viec: [], tin: ai === 'kt01' ? [id['tdv01'], id['tbp01']] : [id['tdv01']] });
      // Hết khoá: sửa lại được ngay.
      const lai = await goi('post', `/customers/${kh}/giao-hang/${gh}/sua`, 'tdv01', { ...ND, ...MOI, ...duyet() });
      expect(lai.status).toBe(200);
    });
  }
});

// =============================================================================
describe('`0298` XOÁ một thông tin ĐÃ DUYỆT', () => {
  it('thiếu người duyệt → 400 (đã duyệt thì xoá cũng phải duyệt)', async () => {
    const kh = await khachMoi();
    const gh = await daDuyet(kh);
    const x = await goi('post', `/customers/${kh}/giao-hang/${gh}/xoa`, 'tdv01', {});
    expect(x.status).toBe(400);
    expect(await dongCua(kh, gh)).toBeDefined();
  });

  it('gửi xoá: TTGH CÒN hiệu lực tới khi Kế toán duyệt; duyệt xong thì biến mất', async () => {
    const kh = await khachMoi();
    const gh = await daDuyet(kh);
    const x = await goi('post', `/customers/${kh}/giao-hang/${gh}/xoa`, 'tdv01', duyet());
    expect(x.status, JSON.stringify(x.body)).toBe(200);
    expect(x.body.daXoa).toBe(false);
    const dong = await dongCua(kh, gh);
    expect(dong).toMatchObject({ trangThai: 'DA_DUYET', yeuCau: { loai: 'XOA', trangThai: 'CHO_TBP' } });
    await tbpDuyet(dong.yeuCau.id);
    expect((await dongCua(kh, gh)).trangThai).toBe('DA_DUYET');
    const k = await ktDuyet(dong.yeuCau.id);
    expect(k.status).toBe(200);
    expect(k.body.daXoa).toBe(true);
    expect(await dongCua(kh, gh)).toBeUndefined();
    // Xoá MỀM: lịch sử yêu cầu còn nguyên.
    const ls = await withAdminDb((c) =>
      c.query(`SELECT count(*)::int AS n FROM cus.giao_hang_yeu_cau WHERE giao_hang_id = $1`, [gh]),
    );
    expect((ls.rows[0] as { n: number }).n).toBe(2);
  });

  it('TBP không duyệt việc xoá → TTGH ở lại ĐÃ DUYỆT', async () => {
    const kh = await khachMoi();
    const gh = await daDuyet(kh);
    await goi('post', `/customers/${kh}/giao-hang/${gh}/xoa`, 'tdv01', duyet());
    const dong = await dongCua(kh, gh);
    await khong(dong.yeuCau.id, 'tbp01');
    expect(await dongCua(kh, gh)).toMatchObject({ trangThai: 'DA_DUYET', yeuCau: null });
  });
});

// =============================================================================
describe('`0298` hai lượt SONG SONG', () => {
  it('hai lượt gửi sửa cùng lúc cho một TTGH → đúng MỘT lượt qua, lượt kia 409 LOCKED', async () => {
    const kh = await khachMoi();
    const gh = await daDuyet(kh);
    const goiSua = (ten: string) =>
      goi('post', `/customers/${kh}/giao-hang/${gh}/sua`, 'tdv01', { ...ND, ...duyet(), tenNguoiNhan: ten });
    const kq = await Promise.all([goiSua('Người A'), goiSua('Người B')]);
    expect(kq.map((r) => r.status).sort()).toEqual([200, 409]);
    const n = await withAdminDb((c) =>
      c.query(
        `SELECT count(*)::int AS n FROM cus.giao_hang_yeu_cau WHERE giao_hang_id = $1 AND trang_thai IN ('CHO_TBP','CHO_KT')`,
        [gh],
      ),
    );
    expect((n.rows[0] as { n: number }).n).toBe(1);
  });

  it('TBP bấm duyệt hai lần cùng lúc → một 200, một 409, đúng MỘT sự kiện', async () => {
    const kh = await khachMoi();
    const r = await them(kh);
    const kq = await Promise.all([tbpDuyet(r.body.yeuCau.id), tbpDuyet(r.body.yeuCau.id)]);
    expect(kq.map((x) => x.status).sort()).toEqual([200, 409]);
    const e = await withAdminDb((c) =>
      c.query(`SELECT count(*)::int AS n FROM cus.outbox WHERE routing_key = 'giao_hang.tbp_duyet' AND payload->>'id' = $1`, [
        r.body.id,
      ]),
    );
    expect((e.rows[0] as { n: number }).n).toBe(1);
  });

  it('chỉ mục "một yêu cầu đang chờ" tồn tại đúng tên mà service bắt', async () => {
    const r = await withAdminDb((c) =>
      c.query(`SELECT indexdef FROM pg_indexes WHERE schemaname = 'cus' AND indexname = $1`, [UQ_MOT_YEU_CAU_CHO]),
    );
    expect(r.rows).toHaveLength(1);
    expect((r.rows[0] as { indexdef: string }).indexdef).toMatch(/UNIQUE.*CHO_TBP.*CHO_KT/s);
  });
});

// =============================================================================
describe('`0298` thứ tự danh sách và hộp Việc của tôi', () => {
  it('dòng CÓ VIỆC lên trước: không duyệt, rồi đang chờ, rồi đã duyệt mới nhất', async () => {
    const kh = await khachMoi();
    const cu = await daDuyet(kh, { diaChi: 'Đã duyệt trước' });
    const moi = await daDuyet(kh, { diaChi: 'Đã duyệt sau' });
    const cho = (await them(kh, { diaChi: 'Đang chờ' })).body.id as string;
    const kd = await them(kh, { diaChi: 'Không duyệt' });
    await khong(kd.body.yeuCau.id, 'tbp01');
    expect((await ds(kh)).items.map((x: { id: string }) => x.id)).toEqual([kd.body.id, cho, moi, cu]);
  });

  it('TDV: thấy cái đang chờ + cái không duyệt; TBP/KT: đúng việc của mình; vai trò khác: rỗng', async () => {
    const kh = await khachMoi();
    const choTbp = (await them(kh, { diaChi: 'V1' })).body;
    const choKt = (await them(kh, { diaChi: 'V2' })).body;
    await tbpDuyet(choKt.yeuCau.id);
    const kd = (await them(kh, { diaChi: 'V3' })).body;
    await khong(kd.yeuCau.id, 'tbp01');
    const xong = await daDuyet(kh, { diaChi: 'V4' });

    const cua = async (who: string) =>
      ((await goi('get', '/customers/giao-hang/viec?limit=100', who)).body.items as { id: string }[]).map((x) => x.id);
    const tdv = await cua('tdv01');
    expect(tdv).toEqual(expect.arrayContaining([choTbp.id, choKt.id, kd.id]));
    expect(tdv).not.toContain(xong);
    expect(tdv[0], 'không duyệt đứng đầu').toBe(kd.id);
    const tbp = await cua('tbp01');
    expect(tbp).toContain(choTbp.id);
    expect(tbp).not.toContain(choKt.id);
    const kt = await cua('kt01');
    expect(kt).toContain(choKt.id);
    expect(kt).not.toContain(choTbp.id);
    expect(await cua('tbp02')).not.toContain(choTbp.id);
    for (const u of ['sa01', 'bld01', 'admin01']) expect(await cua(u), u).toEqual([]);
  });
});

// =============================================================================
describe('`0298` đổi TDV phụ trách — yêu cầu đi theo khách', () => {
  it('Kế toán duyệt sau khi đổi TDV: TIN tới TDV MỚI, TDV mới thấy trong hộp việc', async () => {
    const kh = await khachMoi();
    const r = await them(kh);
    await tbpDuyet(r.body.yeuCau.id);
    const doi = await goi('patch', `/customers/${kh}`, 'admin01', { tdvUserId: id['tdv02'] });
    expect(doi.status, JSON.stringify(doi.body)).toBe(200);
    await clearScopeCache();
    const viec = (await goi('get', '/customers/giao-hang/viec', 'tdv02')).body.items as { id: string }[];
    expect(viec.map((x) => x.id)).toContain(r.body.id);
    await ktDuyet(r.body.yeuCau.id);
    expect((await suKien(r.body.id))!.payload).toMatchObject({ tin: [id['tdv02'], id['tbp01']] });
  });
});

// =============================================================================
describe('`0300` đường nội bộ: CHỈ thông tin ĐÃ DUYỆT đi ra tờ CSBH', () => {
  const noiBo = async (kh: string) => {
    const { mintServiceToken } = await import('@csbh/http-kit');
    return (await http(app)).get(`/internal/customers/${kh}`).set('X-Service-Token', mintServiceToken('policy'));
  };

  it('chưa có cái nào đã duyệt → `deliveryAddress` null (THÔI rơi về địa chỉ đăng ký)', async () => {
    const kh = await khachMoi();
    await them(kh); // đang chờ
    const r = await noiBo(kh);
    expect(r.body.deliveryAddress).toBeNull();
    expect(r.body.giaoHang).toEqual([]);
  });

  it('đã duyệt → `địa chỉ - SĐT - người nhận`, mỗi cái một dòng, duyệt sớm trước; chờ/không duyệt/đã xoá không có', async () => {
    const kh = await khachMoi();
    await daDuyet(kh, { diaChi: 'Kho A', tenNguoiNhan: 'Lan', sdtNguoiNhan: '0900000001' });
    const b = await daDuyet(kh, { diaChi: 'Kho B', tenNguoiNhan: 'Hùng', sdtNguoiNhan: '0900000002' });
    await them(kh, { diaChi: 'Kho Chờ' });
    const kd = await them(kh, { diaChi: 'Kho Không' });
    await khong(kd.body.yeuCau.id, 'tbp01');
    const xoa = await daDuyet(kh, { diaChi: 'Kho Xoá' });
    await goi('post', `/customers/${kh}/giao-hang/${xoa}/xoa`, 'tdv01', duyet());
    const y = (await dongCua(kh, xoa)).yeuCau.id;
    await tbpDuyet(y);
    await ktDuyet(y);
    // Đề xuất SỬA đang chờ: bản CŨ vẫn in.
    await goi('post', `/customers/${kh}/giao-hang/${b}/sua`, 'tdv01', {
      diaChi: 'Kho B MỚI',
      tenNguoiNhan: 'Hùng',
      sdtNguoiNhan: '0900000002',
      ...duyet(),
    });
    const r = await noiBo(kh);
    expect(r.body.deliveryAddress).toBe('Kho A - 0900000001 - Lan\nKho B - 0900000002 - Hùng');
    expect(r.body.giaoHang).toHaveLength(2);
  });
});
