/**
 * `0322`–`0323` — ĐĂNG KÝ KINH DOANH (ĐKKD) dùng chung giữa nhiều khách hàng (điểm bán) của nhiều TDV.
 *
 * Mã ca (A1…, B1…, F…, G…) là mã ở §10 của `agents/KE-HOACH-DANG-KY-KINH-DOANH.md`. Ca song song ở
 * `dkkd-song-song.test.ts`; ca nâng cấp ở `tests/db/nang-cap-dkkd.test.ts`.
 *
 * Mọi ĐKKD của tệp mang tên bắt đầu bằng `P`, mọi khách mang mã bắt đầu bằng `P` — dọn được cả hai, kể cả
 * ĐKKD đã mồ côi (khách bị xoá dòng thì ĐKKD còn lại).
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { INestApplication } from '@nestjs/common';
import { DkkdService, DocumentClient, dieuKienTuKhoa } from '@csbh/customer/testing';
import { ANH_CHUP_KHACH } from '@csbh/policy/testing';
import {
  accessTokenFor,
  bootIdentityListening,
  clearAccountCache,
  clearScopeCache,
  bootCustomerListening,
  bootDocumentListening,
  bootPolicyListening,
  http,
  mstDuyNhat,
  withAdminDb,
} from './app.js';

const SEED_PW = 'Test@1234';
const P = 'ZZDKKD';

let identity: INestApplication;
let app: INestApplication;
let restoreIdentity: () => void;
let restoreCustomer: (() => void) | undefined;
let policyApp: INestApplication | undefined;
let restorePolicy: (() => void) | undefined;
let documentApp: INestApplication | undefined;
let restoreDocument: (() => void) | undefined;
const tok: Record<string, string> = {};
const uid: Record<string, string> = {};

const goi = async (method: 'get' | 'post' | 'patch', path: string, body?: object, who = 'tdv01') => {
  const r = (await http(app))[method](path).set('Authorization', `Bearer ${tok[who]}`);
  return body === undefined ? r : r.send(body);
};

let n = 0;
const ma = () => `${P}-${++n}-${Date.now() % 100000}`;

const dkkdMoi = (over: Record<string, unknown> = {}) => ({
  ten: `${P} Hộ kinh doanh Minh Châu ${n}`,
  soNhaPhuongXa: 'Số 12 ngõ 45 Trần Duy Hưng, Phường Trung Hoà',
  nguoiDaiDien: 'Nguyễn Minh Châu',
  chucDanh: 'Chủ hộ kinh doanh',
  dienThoai: '0912888123',
  maSoThue: mstDuyNhat(),
  ...over,
});

const thanKhach = (over: Record<string, unknown> = {}) => ({
  code: ma(),
  customerType: 2,
  province: 'Hà Nội',
  nguoiPhuTrachMaHang: 'Phạm Thu Hà',
  coSoYTe: 'Nhà thuốc Minh Châu – Long Biên',
  dkkd: { moi: dkkdMoi() },
  ...over,
});

const demDkkd = () =>
  withAdminDb(async (c) =>
    Number((await c.query<{ n: string }>(`SELECT count(*) AS n FROM cus.dang_ky_kinh_doanh`)).rows[0]!.n),
  );
const demKhach = () =>
  withAdminDb(async (c) =>
    Number((await c.query<{ n: string }>(`SELECT count(*) AS n FROM cus.customer`)).rows[0]!.n),
  );

const cleanup = () =>
  withAdminDb(async (c) => {
    await c.query(`DELETE FROM cus.outbox`);
    await c.query(`DELETE FROM cus.customer WHERE code LIKE $1`, [`${P}%`]);
    await c.query(
      `DELETE FROM cus.dkkd_anh a USING cus.dang_ky_kinh_doanh d WHERE a.dkkd_id = d.id AND d.ten LIKE $1`,
      [`${P}%`],
    );
    await c.query(
      `DELETE FROM cus.dang_ky_kinh_doanh d
        WHERE d.ten LIKE $1 AND NOT EXISTS (SELECT 1 FROM cus.customer c WHERE c.dkkd_id = d.id)`,
      [`${P}%`],
    );
  });

beforeAll(async () => {
  await cleanup();
  const idn = await bootIdentityListening();
  identity = idn.app;
  restoreIdentity = idn.restore;
  await clearAccountCache();
  await clearScopeCache();
  // `customer` MỞ CỔNG: `document` hỏi ngược nó ai xem/sửa được ảnh ĐKKD (`0323`, nhóm E).
  const cu = await bootCustomerListening();
  app = cu.app;
  restoreCustomer = cu.restore;
  // Đổi TDV phụ trách hỏi `policy` chuyển hồ sơ theo (`0085`) — D5 cần nó.
  const po = await bootPolicyListening();
  policyApp = po.app;
  restorePolicy = po.restore;
  // Xoá ĐKKD hết khách xoá ảnh của nó qua `document` TRƯỚC dòng (fail closed) — C2/C3/D2/D4.
  const dc = await bootDocumentListening();
  documentApp = dc.app;
  restoreDocument = dc.restore;
  for (const u of ['tdv01', 'tdv02', 'tbp01', 'kt01', 'sa01', 'admin01', 'bld01']) {
    tok[u] = await accessTokenFor(identity, u, SEED_PW);
  }
  await withAdminDb(async (c) => {
    for (const r of (await c.query<{ id: string; username: string }>(`SELECT id, username FROM idn.app_user`)).rows) {
      uid[r.username] = r.id;
    }
  });
});

afterAll(async () => {
  await documentApp?.close();
  restoreDocument?.();
  await policyApp?.close();
  restorePolicy?.();
  await app?.close();
  restoreCustomer?.();
  await identity?.close();
  restoreIdentity?.();
  await cleanup();
});

describe('`0322` tạo và gắn ĐKKD', () => {
  it('A1 lập khách kèm ĐKKD MỚI → đúng 1 ĐKKD + 1 khách gắn; người tạo/sửa = TDV', async () => {
    const truoc = await demDkkd();
    const than = thanKhach();
    const r = await goi('post', '/customers', than);
    expect(r.status, JSON.stringify(r.body)).toBe(201);
    expect(await demDkkd()).toBe(truoc + 1);
    const d = await withAdminDb(async (c) =>
      (
        await c.query(
          `SELECT d.* FROM cus.dang_ky_kinh_doanh d JOIN cus.customer k ON k.dkkd_id = d.id WHERE k.id = $1`,
          [r.body.id],
        )
      ).rows[0],
    );
    expect(d).toMatchObject({
      ten: than.dkkd.moi.ten,
      so_nha_phuong_xa: than.dkkd.moi.soNhaPhuongXa,
      nguoi_dai_dien: 'Nguyễn Minh Châu',
      chuc_danh: 'Chủ hộ kinh doanh',
      dien_thoai: '0912888123',
      ma_so_thue: than.dkkd.moi.maSoThue,
      tao_boi: uid['tdv01'],
      sua_boi: uid['tdv01'],
      phien_ban: 1,
    });
    expect(r.body.tenHienThi).toBe(`${than.dkkd.moi.ten} (Phạm Thu Hà - Nhà thuốc Minh Châu – Long Biên)`);
  });

  it('A2 lập khách gắn ĐKKD ĐÃ CÓ → không tạo bản thứ hai; soKhach = 2', async () => {
    const dau = await goi('post', '/customers', thanKhach());
    const dkkdId = dau.body.dkkdId as string;
    const truoc = await demDkkd();
    const hai = await goi('post', '/customers', thanKhach({ dkkd: { id: dkkdId }, coSoYTe: 'Điểm bán thứ hai' }));
    expect(hai.status, JSON.stringify(hai.body)).toBe(201);
    expect(hai.body.dkkdId).toBe(dkkdId);
    expect(await demDkkd()).toBe(truoc);
    const xem = await goi('get', `/customers/${hai.body.id}`);
    expect(xem.body.dkkd).toMatchObject({ id: dkkdId, soKhach: 2, soKhachTdvKhac: 0, suaDuoc: true });
  });

  it('A3 gửi ĐKKD MỚI với MST đã có → 409 DKKD_MST_DUPLICATE kèm tóm tắt; không gắn lặng lẽ', async () => {
    const dau = await goi('post', '/customers', thanKhach());
    const mst = (await goi('get', `/customers/${dau.body.id}`)).body.dkkd.maSoThue as string;
    const [dTruoc, kTruoc] = [await demDkkd(), await demKhach()];
    const r = await goi('post', '/customers', thanKhach({ dkkd: { moi: dkkdMoi({ maSoThue: mst }) } }));
    expect(r.status).toBe(409);
    expect(r.body.code).toBe('DKKD_MST_DUPLICATE');
    expect(r.body.dkkd).toMatchObject({ id: dau.body.dkkdId, maSoThue: mst });
    expect([await demDkkd(), await demKhach()]).toEqual([dTruoc, kTruoc]);
  });

  it('A4 MST chuẩn hoá: lưu chỉ chữ số; cách viết khác của cùng MST vẫn là trùng', async () => {
    const mst = mstDuyNhat();
    const viet = `${mst.slice(0, 4)} ${mst.slice(4, 7)}.${mst.slice(7)}`;
    const r = await goi('post', '/customers', thanKhach({ dkkd: { moi: dkkdMoi({ maSoThue: viet }) } }));
    expect(r.status, JSON.stringify(r.body)).toBe(201);
    expect((await goi('get', `/customers/${r.body.id}`)).body.dkkd.maSoThue).toBe(mst);
    const lai = await goi('post', '/customers', thanKhach({ dkkd: { moi: dkkdMoi({ maSoThue: mst }) } }));
    expect(lai.body.code).toBe('DKKD_MST_DUPLICATE');
  });

  it.each([
    ['ten', 'DKKD_TEN_REQUIRED'],
    ['soNhaPhuongXa', 'DKKD_SO_NHA_REQUIRED'],
    ['nguoiDaiDien', 'DKKD_NGUOI_DAI_DIEN_REQUIRED'],
    ['maSoThue', 'DKKD_MST_REQUIRED'],
  ])('A5 ĐKKD mới thiếu %s → 400 %s, không ghi dòng nào', async (truong, maLoi) => {
    const [dTruoc, kTruoc] = [await demDkkd(), await demKhach()];
    const r = await goi('post', '/customers', thanKhach({ dkkd: { moi: dkkdMoi({ [truong]: '   ' }) } }));
    expect(r.status).toBe(400);
    expect(r.body.code).toBe(maLoi);
    expect([await demDkkd(), await demKhach()]).toEqual([dTruoc, kTruoc]);
  });

  it('A5 MST không đủ 10/12/13 chữ số → 400 DKKD_MST_INVALID', async () => {
    const r = await goi('post', '/customers', thanKhach({ dkkd: { moi: dkkdMoi({ maSoThue: '0108 456' }) } }));
    expect(r.status).toBe(400);
    expect(r.body.code).toBe('DKKD_MST_INVALID');
  });

  it('A6 SĐT ĐKKD không đủ 10 chữ số → 400; chức danh lưu câu chữ', async () => {
    const r = await goi('post', '/customers', thanKhach({ dkkd: { moi: dkkdMoi({ dienThoai: '0912 888' }) } }));
    expect(r.status).toBe(400);
    expect(r.body.code).toBe('CUSTOMER_PHONE_INVALID');
    const ok = await goi('post', '/customers', thanKhach({ dkkd: { moi: dkkdMoi({ chucDanh: 'Quản lý cửa hàng' }) } }));
    expect(ok.status).toBe(201);
    expect((await goi('get', `/customers/${ok.body.id}`)).body.dkkd.chucDanh).toBe('Quản lý cửa hàng');
  });

  it('A7 không kèm ĐKKD → 400 CUSTOMER_DKKD_REQUIRED; ĐKKD không tồn tại → 404 DKKD_NOT_FOUND', async () => {
    const { dkkd: _bo, ...khongDkkd } = thanKhach();
    const r = await goi('post', '/customers', khongDkkd);
    expect(r.status).toBe(400);
    expect(r.body.code).toBe('CUSTOMER_DKKD_REQUIRED');
    const sai = await goi('post', '/customers', thanKhach({ dkkd: { id: '00000000-0000-0000-0000-0000000000ff' } }));
    expect(sai.status).toBe(404);
    expect(sai.body.code).toBe('DKKD_NOT_FOUND');
  });

  it('PATCH khách mang trường pháp nhân cũ → 400 CUSTOMER_FIELD_MOVED (không lặng lẽ bỏ qua)', async () => {
    const k = await goi('post', '/customers', thanKhach());
    for (const truong of ['name', 'idNumber', 'streetWard', 'ownerName', 'ownerTitle', 'phone']) {
      const r = await goi('patch', `/customers/${k.body.id}`, { [truong]: 'x' });
      expect(r.status, truong).toBe(400);
      expect(r.body.code, truong).toBe('CUSTOMER_FIELD_MOVED');
    }
  });
});

describe('`0322` internal API giữ HÌNH DẠNG cũ (bẫy `0128`)', () => {
  const noiBo = async (id: string) => {
    const { mintServiceToken } = await import('@csbh/http-kit');
    return (await http(app)).get(`/internal/customers/${id}`).set('X-Service-Token', mintServiceToken('policy'));
  };

  it('G1 mọi trường mà ẢNH CHỤP hồ sơ đọc đều có mặt (khác undefined)', async () => {
    const k = await goi('post', '/customers', thanKhach());
    const r = await noiBo(k.body.id);
    expect(r.status).toBe(200);
    // Đọc tên trường từ CHÍNH hàm lấy giá trị của `policy` — cột ảnh chụp thêm sau này tự vào phép kiểm.
    const thieu = ANH_CHUP_KHACH.map(([cot, lay]) => [cot, /c\.(\w+)/.exec(String(lay))?.[1]] as const)
      .filter(([, truong]) => truong === undefined || r.body[truong] === undefined)
      .map(([cot]) => cot);
    expect(thieu).toEqual([]);
    expect(r.body).toMatchObject({
      ownerTitle: 'Chủ hộ kinh doanh',
      phone: '0912888123',
      ownerName: 'Nguyễn Minh Châu',
      tenHienThi: expect.stringContaining('(Phạm Thu Hà - Nhà thuốc Minh Châu – Long Biên)'),
    });
  });

  it('G2 registeredAddress = <số nhà của ĐKKD>, <tỉnh của điểm bán>', async () => {
    const k = await goi('post', '/customers', thanKhach({ province: 'Bắc Ninh' }));
    expect((await noiBo(k.body.id)).body.registeredAddress).toBe(
      'Số 12 ngõ 45 Trần Duy Hưng, Phường Trung Hoà, Bắc Ninh',
    );
  });
});

describe('`0322` tìm kiếm và phạm vi', () => {
  it('F2 + F4 tìm theo tên HKD, tên cơ sở y tế, MST; chỉ trong phạm vi người tìm', async () => {
    const dau = `${P}tim${Date.now() % 100000}`;
    const moi = dkkdMoi({ ten: `${P} HKD ${dau}` });
    const a = await goi('post', '/customers', thanKhach({ dkkd: { moi }, coSoYTe: `CSYT-A ${dau}` }));
    const b = await goi('post', '/customers', thanKhach({ dkkd: { id: a.body.dkkdId }, coSoYTe: `CSYT-B ${dau}` }));
    const c2 = await goi('post', '/customers', thanKhach({ dkkd: { id: a.body.dkkdId }, coSoYTe: `CSYT-C ${dau}` }), 'tdv02');
    expect([a.status, b.status, c2.status]).toEqual([201, 201, 201]);
    const tim = async (q: string, who = 'tdv01') =>
      ((await goi('get', `/customers?q=${encodeURIComponent(q)}&limit=50`, undefined, who)).body.items as { id: string }[])
        .map((x) => x.id)
        .sort();
    expect(await tim(`HKD ${dau}`)).toEqual([a.body.id, b.body.id].sort());
    expect(await tim(`CSYT-B ${dau}`)).toEqual([b.body.id]);
    expect(await tim(moi.maSoThue)).toEqual([a.body.id, b.body.id].sort());
    expect(await tim(moi.maSoThue, 'tdv02')).toEqual([c2.body.id]);
  });

  it('F3 câu tìm đi CHỈ MỤC trigram trên cả hai bảng', async () => {
    const ke = await withAdminDb(async (c) => {
      await c.query('BEGIN');
      try {
        await c.query('SET LOCAL enable_seqscan = off');
        const r = await c.query<{ 'QUERY PLAN': string }>(
          `EXPLAIN SELECT c.id FROM cus.customer c JOIN cus.dang_ky_kinh_doanh d ON d.id = c.dkkd_id
            WHERE ${dieuKienTuKhoa('$1')}`,
          ['%minh%'],
        );
        return r.rows.map((x) => x['QUERY PLAN']).join('\n');
      } finally {
        await c.query('ROLLBACK');
      }
    });
    expect(ke).toMatch(/ix_customer_search/);
    expect(ke).toMatch(/ix_dkkd_search/);
  });

  it('F5 soKhach đếm khách ĐANG hợp tác; soKhachTdvKhac đếm khách của TDV khác TDV phụ trách khách này', async () => {
    const a = await goi('post', '/customers', thanKhach());
    const mot = (await goi('get', `/customers/${a.body.id}`)).body.dkkd;
    expect([mot.soKhach, mot.soKhachTdvKhac]).toEqual([1, 0]);
    const b = await goi('post', '/customers', thanKhach({ dkkd: { id: a.body.dkkdId } }), 'tdv02');
    await goi('post', '/customers', thanKhach({ dkkd: { id: a.body.dkkdId } }), 'tdv02').then(async (x) =>
      withAdminDb((c) => c.query(`UPDATE cus.customer SET status = 'NGUNG_HOP_TAC' WHERE id = $1`, [x.body.id])),
    );
    expect(b.status).toBe(201);
    const ba = (await goi('get', `/customers/${a.body.id}`)).body.dkkd;
    expect([ba.soKhach, ba.soKhachTdvKhac]).toEqual([2, 1]);
  });

  it('danh sách mang tenHienThi, tỉnh, MST, dkkdId', async () => {
    const csyt = `${P} DS ${Date.now() % 100000}`;
    const k = await goi('post', '/customers', thanKhach({ coSoYTe: csyt }));
    const r = await goi('get', `/customers?q=${encodeURIComponent(csyt)}`);
    expect(r.body.items[0]).toMatchObject({
      id: k.body.id,
      tenHienThi: k.body.tenHienThi,
      province: 'Hà Nội',
      maSoThue: expect.stringMatching(/^\d+$/),
      dkkdId: k.body.dkkdId,
    });
  });
});

// ---------------------------------------------------------------------------------------------------------------
// `0323` — SỬA ĐKKD DÙNG CHUNG (luật 3.6, 3.13; §6 phân quyền)
// ---------------------------------------------------------------------------------------------------------------

type DongDk = { ten: string; so_nha_phuong_xa: string; nguoi_dai_dien: string; chuc_danh: string | null;
  dien_thoai: string | null; ma_so_thue: string | null; phien_ban: number; sua_luc: Date; sua_boi: string };
const dongDk = (id: string) =>
  withAdminDb(async (c) => (await c.query<DongDk>(`SELECT * FROM cus.dang_ky_kinh_doanh WHERE id = $1`, [id])).rows[0]!);

/** PATCH ĐKKD với giá trị HIỆN TẠI đè bằng `doi`; `phienBan` mặc định là phiên bản vừa đọc. */
const suaDk = async (id: string, doi: Record<string, unknown>, who = 'tdv01', phienBan?: number) => {
  const d = await dongDk(id);
  return goi('patch', `/customers/dkkd/${id}`, {
    ten: d.ten,
    soNhaPhuongXa: d.so_nha_phuong_xa,
    nguoiDaiDien: d.nguoi_dai_dien,
    chucDanh: d.chuc_danh,
    dienThoai: d.dien_thoai,
    maSoThue: d.ma_so_thue,
    phienBan: phienBan ?? d.phien_ban,
    ...doi,
  }, who);
};

/** Một ĐKKD dùng chung: khách A của tdv01 + khách B của tdv02. */
const dungChung = async () => {
  const a = await goi('post', '/customers', thanKhach());
  const b = await goi('post', '/customers', thanKhach({ dkkd: { id: a.body.dkkdId } }), 'tdv02');
  expect([a.status, b.status]).toEqual([201, 201]);
  return { a: a.body as { id: string; dkkdId: string }, b: b.body as { id: string } };
};

describe('`0323` sửa ĐKKD dùng chung', () => {
  it('B1 TDV có khách gắn sửa được → MỌI khách gắn (của cả TDV khác) thấy giá trị mới', async () => {
    const { a, b } = await dungChung();
    const r = await suaDk(a.dkkdId, { nguoiDaiDien: 'Nguyễn Minh Tâm' });
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(r.body.phienBan).toBe(2);
    expect((await goi('get', `/customers/${a.id}`)).body.dkkd.nguoiDaiDien).toBe('Nguyễn Minh Tâm');
    expect((await goi('get', `/customers/${b.id}`, undefined, 'tdv02')).body.dkkd.nguoiDaiDien).toBe('Nguyễn Minh Tâm');
  });

  it('B2 TDV không có khách nào gắn → 403 NOT_DKKD_EDITOR', async () => {
    const a = await goi('post', '/customers', thanKhach());
    const r = await suaDk(a.body.dkkdId, { nguoiDaiDien: 'X' }, 'tdv02');
    expect(r.status).toBe(403);
    expect(r.body.code).toBe('NOT_DKKD_EDITOR');
  });

  it('B3 TDV chỉ có khách ĐÃ XOÁ gắn → 403', async () => {
    const { a, b } = await dungChung();
    await withAdminDb((c) => c.query(`UPDATE cus.customer SET status = 'NGUNG_HOP_TAC' WHERE id = $1`, [b.id]));
    const r = await suaDk(a.dkkdId, { nguoiDaiDien: 'X' }, 'tdv02');
    expect(r.status).toBe(403);
    expect(r.body.code).toBe('NOT_DKKD_EDITOR');
  });

  it.each(['tbp01', 'kt01', 'sa01', 'bld01', 'admin01'])('B4 %s → 403', async (ai) => {
    const a = await goi('post', '/customers', thanKhach());
    expect((await suaDk(a.body.dkkdId, { nguoiDaiDien: 'X' }, ai)).status).toBe(403);
  });

  it('B5 sửa MST sang số chưa dùng → được; sang MST của ĐKKD khác → 409 DKKD_MST_DUPLICATE', async () => {
    const a = await goi('post', '/customers', thanKhach());
    const khac = await goi('post', '/customers', thanKhach());
    const moi = mstDuyNhat();
    expect((await suaDk(a.body.dkkdId, { maSoThue: moi })).status).toBe(200);
    expect((await dongDk(a.body.dkkdId)).ma_so_thue).toBe(moi);
    const mstKhac = (await dongDk(khac.body.dkkdId)).ma_so_thue;
    const r = await suaDk(a.body.dkkdId, { maSoThue: mstKhac });
    expect(r.status).toBe(409);
    expect(r.body.code).toBe('DKKD_MST_DUPLICATE');
    expect(r.body.dkkd.id).toBe(khac.body.dkkdId);
  });

  it('B6 khoá lạc quan: người lưu SAU với phiên bản cũ → 409 kèm bản hiện tại; gửi lại phiên bản mới → được', async () => {
    const { a } = await dungChung();
    const cu = (await dongDk(a.dkkdId)).phien_ban;
    expect((await suaDk(a.dkkdId, { nguoiDaiDien: 'Người của tdv02' }, 'tdv02', cu)).status).toBe(200);
    const sau = await suaDk(a.dkkdId, { dienThoai: '0912000999' }, 'tdv01', cu);
    expect(sau.status).toBe(409);
    expect(sau.body.code).toBe('DKKD_CONCURRENT_UPDATE');
    expect(sau.body.hienTai).toMatchObject({ phienBan: cu + 1, nguoiDaiDien: 'Người của tdv02' });
    expect(typeof sau.body.hienTai.suaBoiTen).toBe('string');
    expect((await dongDk(a.dkkdId)).dien_thoai).not.toBe('0912000999');
    expect((await suaDk(a.dkkdId, { dienThoai: '0912000999' }, 'tdv01')).status).toBe(200);
  });

  it('B8 lưu KHÔNG đổi gì → 200, không tăng phiên bản, không đổi *Sửa lần cuối*', async () => {
    const a = await goi('post', '/customers', thanKhach());
    const truoc = await dongDk(a.body.dkkdId);
    expect((await suaDk(a.body.dkkdId, {})).status).toBe(200);
    const sau = await dongDk(a.body.dkkdId);
    expect([sau.phien_ban, sau.sua_luc.getTime()]).toEqual([truoc.phien_ban, truoc.sua_luc.getTime()]);
  });

  it('B9 *Sửa lần cuối* đúng người (tên lấy từ tài khoản) sau lượt đổi thật', async () => {
    const { a, b } = await dungChung();
    expect((await suaDk(a.dkkdId, { chucDanh: 'Giám đốc' }, 'tdv02')).status).toBe(200);
    expect((await dongDk(a.dkkdId)).sua_boi).toBe(uid['tdv02']);
    const ten = await withAdminDb(async (c) =>
      (await c.query<{ full_name: string }>(`SELECT full_name FROM idn.app_user WHERE username = 'tdv02'`)).rows[0]!.full_name,
    );
    expect((await goi('get', `/customers/${b.id}`, undefined, 'tdv02')).body.dkkd.suaBoiTen).toBe(ten);
  });

  it('B14 khách ĐÃ XOÁ vẫn chặn sửa trường điểm bán, nhưng ĐKKD của nó vẫn sửa được bởi TDV có khách đang hợp tác', async () => {
    const { a, b } = await dungChung();
    await withAdminDb((c) => c.query(`UPDATE cus.customer SET status = 'NGUNG_HOP_TAC' WHERE id = $1`, [a.id]));
    const sk = await goi('patch', `/customers/${a.id}`, { coSoYTe: 'Đổi sau khi xoá' });
    expect(sk.body.code).toBe('CUSTOMER_RETIRED');
    expect((await suaDk(a.dkkdId, { nguoiDaiDien: 'Vẫn sửa được' }, 'tdv02')).status).toBe(200);
    expect(b.id).toBeTruthy();
  });

  it('F6 cờ `suaDuoc` của MÁY CHỦ: đúng người có, Ban lãnh đạo không', async () => {
    const { a, b } = await dungChung();
    expect((await goi('get', `/customers/${a.id}`)).body.dkkd.suaDuoc).toBe(true);
    expect((await goi('get', `/customers/${b.id}`, undefined, 'tdv02')).body.dkkd.suaDuoc).toBe(true);
    expect((await goi('get', `/customers/${a.id}`, undefined, 'bld01')).body.dkkd.suaDuoc).toBe(false);
  });

  it('D5 Quản trị đổi TDV phụ trách → TDV mới sửa được ĐKKD, TDV cũ (hết khách gắn) thì không', async () => {
    const a = await goi('post', '/customers', thanKhach());
    const doi = await goi('patch', `/customers/${a.body.id}`, { tdvUserId: uid['tdv02'] }, 'admin01');
    expect(doi.status, JSON.stringify(doi.body)).toBe(200);
    expect((await suaDk(a.body.dkkdId, { nguoiDaiDien: 'TDV mới sửa' }, 'tdv02')).status).toBe(200);
    expect((await suaDk(a.body.dkkdId, { nguoiDaiDien: 'TDV cũ sửa' }, 'tdv01')).status).toBe(403);
  });

  it('A8 lập khách GẮN-VÀ-SỬA: một transaction — mã khách trùng thì ĐKKD KHÔNG đổi; hợp lệ thì đổi', async () => {
    const a = await goi('post', '/customers', thanKhach());
    const d = await dongDk(a.body.dkkdId);
    const sua = {
      ten: d.ten, soNhaPhuongXa: d.so_nha_phuong_xa, nguoiDaiDien: 'Người sửa kèm lập', chucDanh: d.chuc_danh,
      dienThoai: d.dien_thoai, maSoThue: d.ma_so_thue, phienBan: d.phien_ban,
    };
    const trung = await goi('post', '/customers', thanKhach({ code: a.body.code, dkkd: { id: a.body.dkkdId, sua } }), 'tdv02');
    expect(trung.body.code).toBe('CUSTOMER_CODE_DUPLICATE');
    expect((await dongDk(a.body.dkkdId)).nguoi_dai_dien).toBe('Nguyễn Minh Châu');
    // tdv02 chưa có khách nào gắn ĐKKD này — lượt lập-và-sửa vẫn được (người lập là TDV phụ trách khách sắp gắn).
    const ok = await goi('post', '/customers', thanKhach({ dkkd: { id: a.body.dkkdId, sua } }), 'tdv02');
    expect(ok.status, JSON.stringify(ok.body)).toBe(201);
    expect((await dongDk(a.body.dkkdId)).nguoi_dai_dien).toBe('Người sửa kèm lập');
  });
});

// ---------------------------------------------------------------------------------------------------------------
// `0322` — TRA MST (luật 3.5) và DÒNG NHẮC KHÁCH ĐÃ XOÁ (luật 3.14)
// ---------------------------------------------------------------------------------------------------------------

const tra = (mst: string, who = 'tdv01') => goi('get', `/customers/dkkd/tra-mst?mst=${encodeURIComponent(mst)}`, undefined, who);
const xoaKhach = (id: string) =>
  withAdminDb((c) => c.query(`UPDATE cus.customer SET status = 'NGUNG_HOP_TAC', retired_at = now() WHERE id = $1`, [id]));

describe('`0322` tra MST', () => {
  it('A9 khớp ĐÚNG MST (kể cả viết có dấu ngăn) → 200; một phần MST → 404', async () => {
    const a = await goi('post', '/customers', thanKhach());
    const mst = (await goi('get', `/customers/${a.body.id}`)).body.dkkd.maSoThue as string;
    const r = await tra(`${mst.slice(0, 4)} ${mst.slice(4)}`);
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(r.body).toMatchObject({ id: a.body.dkkdId, maSoThue: mst, soKhach: 1, khachDaXoa: [] });
    const motPhan = await tra(mst.slice(0, 7));
    expect(motPhan.status).toBe(404);
    expect(motPhan.body.code).toBe('DKKD_NOT_FOUND');
    expect((await tra(' . ')).body.code).toBe('DKKD_MST_REQUIRED');
  });

  it('A10 KHÔNG trả tên/mã khách ĐANG HỢP TÁC nào (kể cả của TDV khác)', async () => {
    const { a } = await dungChung();
    const mst = (await dongDk(a.dkkdId)).ma_so_thue!;
    const r = await tra(mst, 'tdv01');
    const json = JSON.stringify(r.body);
    const cacKhach = await withAdminDb(async (c) =>
      (await c.query<{ code: string; co_so_y_te: string }>(`SELECT code, co_so_y_te FROM cus.customer WHERE dkkd_id = $1`, [a.dkkdId])).rows,
    );
    for (const k of cacKhach) {
      expect(json, k.code).not.toContain(k.code);
    }
    expect(r.body.soKhach).toBe(2);
  });

  it.each(['tbp01', 'kt01', 'sa01', 'bld01', 'admin01'])('A11 %s gọi tra MST → 403', async (ai) => {
    expect((await tra(mstDuyNhat(), ai)).status).toBe(403);
  });

  it('A12 ĐKKD chỉ còn khách ĐÃ XOÁ của TDV khác: tra → dòng nhắc đủ mã, tên, TDV; gắn được; khách cũ đứng yên', async () => {
    const cu = await goi('post', '/customers', thanKhach(), 'tdv02');
    await xoaKhach(cu.body.id);
    const mst = (await dongDk(cu.body.dkkdId)).ma_so_thue!;
    const ten02 = await withAdminDb(async (c) =>
      (await c.query<{ full_name: string }>(`SELECT full_name FROM idn.app_user WHERE username = 'tdv02'`)).rows[0]!.full_name,
    );
    const r = await tra(mst, 'tdv01');
    expect(r.status).toBe(200);
    expect(r.body.soKhach).toBe(0);
    expect(r.body.khachDaXoa).toEqual([{ ma: cu.body.code, tenHienThi: cu.body.tenHienThi, tdvTen: ten02 }]);
    const gan = await goi('post', '/customers', thanKhach({ dkkd: { id: r.body.id } }));
    expect(gan.status, JSON.stringify(gan.body)).toBe(201);
    const sau = await withAdminDb(async (c) =>
      (await c.query<{ status: string; tdv_user_id: string }>(`SELECT status::text, tdv_user_id FROM cus.customer WHERE id = $1`, [cu.body.id])).rows[0]!,
    );
    expect(sau).toEqual({ status: 'NGUNG_HOP_TAC', tdv_user_id: uid['tdv02'] });
  });

  it('A13 ĐKKD có cả khách đang hợp tác lẫn đã xoá → soKhach chỉ đếm đang hợp tác; khachDaXoa vẫn đủ', async () => {
    const { a, b } = await dungChung();
    await xoaKhach(b.id);
    const r = await tra((await dongDk(a.dkkdId)).ma_so_thue!);
    expect(r.body.soKhach).toBe(1);
    expect(r.body.khachDaXoa.map((x: { ma: string }) => x.ma)).toHaveLength(1);
  });

  it('A14 sau khi gắn, TDV cũ KHÔI PHỤC khách đã xoá → hai khách đang hợp tác, cả hai TDV sửa được', async () => {
    const cu = await goi('post', '/customers', thanKhach(), 'tdv02');
    await xoaKhach(cu.body.id);
    const moi = await goi('post', '/customers', thanKhach({ dkkd: { id: cu.body.dkkdId } }));
    expect(moi.status).toBe(201);
    expect((await goi('post', `/customers/${cu.body.id}/khoi-phuc`, {}, 'tdv02')).status).toBe(200);
    expect((await goi('get', `/customers/${moi.body.id}`)).body.dkkd.suaDuoc).toBe(true);
    expect((await goi('get', `/customers/${cu.body.id}`, undefined, 'tdv02')).body.dkkd.suaDuoc).toBe(true);
    expect((await tra((await dongDk(cu.body.dkkdId)).ma_so_thue!)).body.soKhach).toBe(2);
  });

  it('A15 tra tên TDV hỏng → vẫn 200, dòng nhắc thiếu tên chứ không chặn lượt tra', async () => {
    const cu = await goi('post', '/customers', thanKhach(), 'tdv02');
    await xoaKhach(cu.body.id);
    const ds = app.get(DkkdService) as unknown as { identity: { ten: (ids: string[]) => Promise<unknown> } };
    const goc = ds.identity.ten;
    ds.identity.ten = () => Promise.reject(new Error('identity chậm'));
    try {
      const r = await tra((await dongDk(cu.body.dkkdId)).ma_so_thue!);
      expect(r.status).toBe(200);
      expect(r.body.khachDaXoa).toEqual([{ ma: cu.body.code, tenHienThi: cu.body.tenHienThi, tdvTen: null }]);
    } finally {
      ds.identity.ten = goc;
    }
  });
});

// ---------------------------------------------------------------------------------------------------------------
// `0323` — ĐỔI ĐKKD (luật 3.12) và VÒNG ĐỜI: ĐKKD tự mất khi khách cuối cùng rời nó (luật 3.11)
// ---------------------------------------------------------------------------------------------------------------

const doi = (khachId: string, than: Record<string, unknown>, who = 'tdv01') =>
  goi('post', `/customers/${khachId}/doi-dkkd`, than, who);
const conDkkd = (id: string) =>
  withAdminDb(async (c) => (await c.query(`SELECT 1 FROM cus.dang_ky_kinh_doanh WHERE id = $1`, [id])).rowCount === 1);
const dkkdCuaKhach = (id: string) =>
  withAdminDb(async (c) => (await c.query<{ dkkd_id: string }>(`SELECT dkkd_id FROM cus.customer WHERE id = $1`, [id])).rows[0]!.dkkd_id);
/** Một ảnh giả trên ĐKKD — dòng siêu dữ liệu ở cả hai schema, như sau lượt tải lên thật. */
const themAnh = (dkkdId: string, key: string) =>
  withAdminDb(async (c) => {
    await c.query(
      `INSERT INTO cus.dkkd_anh (dkkd_id, file_name, object_key, size_bytes, uploaded_by)
       VALUES ($1, 'anh.jpg', $2, 1, $3)`,
      [dkkdId, key, uid['tdv01']],
    );
    await c.query(
      `INSERT INTO doc.stored_file (object_key, file_name, content_type, size_bytes, sha256, owner_kind, owner_id, purpose, uploaded_by)
       VALUES ($2, 'anh.jpg', 'image/jpeg', 1, repeat('a', 64), 'DKKD', $1, 'DKKD', $3)`,
      [dkkdId, key, uid['tdv01']],
    );
  });
const demTepDkkd = (dkkdId: string) =>
  withAdminDb(async (c) =>
    Number((await c.query<{ n: string }>(`SELECT count(*) AS n FROM doc.stored_file WHERE owner_kind = 'DKKD' AND owner_id = $1 AND deleted_at IS NULL`, [dkkdId])).rows[0]!.n),
  );

describe('`0323` đổi ĐKKD và xoá ĐKKD khi hết khách', () => {
  it('C1 đổi sang ĐKKD đã có → khách trỏ đích; ĐKKD cũ còn khách khác thì GIỮ', async () => {
    const { a, b } = await dungChung();
    const dich = await goi('post', '/customers', thanKhach());
    const r = await doi(a.id, { dkkdId: dich.body.dkkdId });
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(r.body).toMatchObject({ id: a.id, dkkdId: dich.body.dkkdId, dkkdCuDaXoa: false });
    expect(await conDkkd(a.dkkdId)).toBe(true);
    expect(await dkkdCuaKhach(b.id)).toBe(a.dkkdId);
  });

  it('C2 khách CUỐI CÙNG đổi đi → ĐKKD cũ + ảnh bị xoá; MST cũ lập lại được', async () => {
    const a = await goi('post', '/customers', thanKhach());
    const mstCu = (await dongDk(a.body.dkkdId)).ma_so_thue!;
    await themAnh(a.body.dkkdId, `dkkd-c2-${a.body.id}`);
    const dich = await goi('post', '/customers', thanKhach());
    const r = await doi(a.body.id, { dkkdId: dich.body.dkkdId });
    expect(r.body.dkkdCuDaXoa).toBe(true);
    expect(await conDkkd(a.body.dkkdId)).toBe(false);
    expect(await demTepDkkd(a.body.dkkdId)).toBe(0);
    expect((await goi('post', '/customers', thanKhach({ dkkd: { moi: dkkdMoi({ maSoThue: mstCu }) } }))).status).toBe(201);
  });

  it('C3 kho tệp lỗi giữa chừng → KHÔNG đổi gì (fail closed); bấm lại → xong', async () => {
    const a = await goi('post', '/customers', thanKhach());
    const dich = await goi('post', '/customers', thanKhach());
    const dc = app.get(DocumentClient) as unknown as { xoaTepDkkd: (id: string) => Promise<void> };
    const goc = dc.xoaTepDkkd.bind(dc);
    dc.xoaTepDkkd = () => Promise.reject(new Error('kho tệp hỏng'));
    try {
      const r = await doi(a.body.id, { dkkdId: dich.body.dkkdId });
      expect(r.status).toBeGreaterThanOrEqual(500);
      expect(await dkkdCuaKhach(a.body.id)).toBe(a.body.dkkdId);
      expect(await conDkkd(a.body.dkkdId)).toBe(true);
    } finally {
      dc.xoaTepDkkd = goc;
    }
    expect((await doi(a.body.id, { dkkdId: dich.body.dkkdId })).status).toBe(200);
    expect(await conDkkd(a.body.dkkdId)).toBe(false);
  });

  it('C4 tạo-mới-rồi-đổi một transaction; MST trùng → 409, khách vẫn gắn ĐKKD cũ', async () => {
    const a = await goi('post', '/customers', thanKhach());
    const khac = await goi('post', '/customers', thanKhach());
    const trung = await doi(a.body.id, { moi: dkkdMoi({ maSoThue: (await dongDk(khac.body.dkkdId)).ma_so_thue }) });
    expect(trung.body.code).toBe('DKKD_MST_DUPLICATE');
    expect(await dkkdCuaKhach(a.body.id)).toBe(a.body.dkkdId);
    const ok = await doi(a.body.id, { moi: dkkdMoi({ ten: `${P} ĐKKD tạo khi đổi` }) });
    expect(ok.status, JSON.stringify(ok.body)).toBe(200);
    expect((await dongDk(ok.body.dkkdId)).ten).toBe(`${P} ĐKKD tạo khi đổi`);
    expect(ok.body.dkkdCuDaXoa).toBe(true);
  });

  it('C5 đổi sang chính ĐKKD đang gắn → 400 DKKD_SAME', async () => {
    const a = await goi('post', '/customers', thanKhach());
    const r = await doi(a.body.id, { dkkdId: a.body.dkkdId });
    expect(r.status).toBe(400);
    expect(r.body.code).toBe('DKKD_SAME');
  });

  it('C6 TDV khác (cùng dùng ĐKKD) đổi ĐKKD của khách không phải của mình → 403', async () => {
    const { a } = await dungChung();
    const dich = await goi('post', '/customers', thanKhach(), 'tdv02');
    expect((await doi(a.id, { dkkdId: dich.body.dkkdId }, 'tdv02')).status).toBe(403);
  });

  it('C7 khách đã xoá → 409 CUSTOMER_RETIRED', async () => {
    const a = await goi('post', '/customers', thanKhach());
    await xoaKhach(a.body.id);
    const dich = await goi('post', '/customers', thanKhach());
    const r = await doi(a.body.id, { dkkdId: dich.body.dkkdId });
    expect(r.status).toBe(409);
    expect(r.body.code).toBe('CUSTOMER_RETIRED');
  });

  it('D1 xoá khách thường (Đã xoá) → ĐKKD GIỮ, MST vẫn giữ chỗ', async () => {
    const a = await goi('post', '/customers', thanKhach());
    await xoaKhach(a.body.id);
    expect(await conDkkd(a.body.dkkdId)).toBe(true);
    expect((await tra((await dongDk(a.body.dkkdId)).ma_so_thue!)).status).toBe(200);
  });

  it('D2 xoá HẲN khách chưa có hồ sơ là khách cuối → ĐKKD + ảnh xoá; còn khách khác → giữ', async () => {
    const mot = await goi('post', '/customers', thanKhach());
    await themAnh(mot.body.dkkdId, `dkkd-d2-${mot.body.id}`);
    expect((await (await http(app)).delete(`/customers/${mot.body.id}`).set('Authorization', `Bearer ${tok['tdv01']}`)).status).toBe(200);
    expect(await conDkkd(mot.body.dkkdId)).toBe(false);
    expect(await demTepDkkd(mot.body.dkkdId)).toBe(0);
    const { a, b } = await dungChung();
    expect((await (await http(app)).delete(`/customers/${a.id}`).set('Authorization', `Bearer ${tok['tdv01']}`)).status).toBe(200);
    expect(await conDkkd(a.dkkdId)).toBe(true);
    expect(await dkkdCuaKhach(b.id)).toBe(a.dkkdId);
  });

  it('D4 xoá VĨNH VIỄN khách cuối → ĐKKD + ảnh xoá; còn khách khác → ĐKKD nguyên', async () => {
    const mot = await goi('post', '/customers', thanKhach());
    await themAnh(mot.body.dkkdId, `dkkd-d4-${mot.body.id}`);
    const r = await goi('post', `/customers/${mot.body.id}/xoa-vinh-vien`, { ma: mot.body.code }, 'admin01');
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(await conDkkd(mot.body.dkkdId)).toBe(false);
    expect(await demTepDkkd(mot.body.dkkdId)).toBe(0);
    const { a, b } = await dungChung();
    expect((await goi('post', `/customers/${a.id}/xoa-vinh-vien`, { ma: (await goi('get', `/customers/${a.id}`)).body.code }, 'admin01')).status).toBe(200);
    expect(await conDkkd(a.dkkdId)).toBe(true);
    expect(await dkkdCuaKhach(b.id)).toBe(a.dkkdId);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// `0323` — ẢNH GIẤY ĐKKD (luật 3.1, 3.7) và hồ sơ pháp lý còn ba loại
// ---------------------------------------------------------------------------------------------------------------

const PDF = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n');
const docTep = async (fileId: string, who: string) =>
  (await http(documentApp!)).get(`/files/${fileId}/link`).set('Authorization', `Bearer ${tok[who]}`);

const taiTam = async (who = 'tdv01', q: Record<string, string> = {}) =>
  (await http(documentApp!))
    .post(`/files?${new URLSearchParams({ ownerKind: 'TAM', purpose: 'DKKD', ...q }).toString()}`)
    .set('Authorization', `Bearer ${tok[who]}`)
    .attach('file', PDF, { filename: 'giay-tam.pdf', contentType: 'application/pdf' });
const ganTam = (dkkdId: string, fileId: string, who = 'tdv01') => goi('post', `/customers/dkkd/${dkkdId}/anh`, { fileId }, who);
const dongTep = (id: string) =>
  withAdminDb(async (c) =>
    (await c.query<{ owner_kind: string; owner_id: string | null; deleted_at: Date | null }>(
      `SELECT owner_kind::text, owner_id::text, deleted_at FROM doc.stored_file WHERE id = $1`,
      [id],
    )).rows[0],
  );

describe('`0323` ảnh giấy ĐKKD', () => {
  /*
   * `0329` — gắn ảnh CHỈ bằng tệp tạm (`{ fileId }`); dạng thân khoá kho cũ gỡ. Ba ca dưới giữ ý cũ, đổi đường gắn.
   */
  it('E1 người sửa được gắn ảnh (tệp tạm) → 201; người khác 403; dạng thân khoá kho cũ → 400; mục đích DKKD chỉ đi với chủ DKKD/TAM', async () => {
    const a = await goi('post', '/customers', thanKhach());
    const tep = await taiTam();
    const gan = await ganTam(a.body.dkkdId, tep.body.id);
    expect(gan.status, JSON.stringify(gan.body)).toBe(201);
    const tep2 = await taiTam('tdv02');
    expect((await ganTam(a.body.dkkdId, tep2.body.id, 'tdv02')).status).toBe(403);
    const cu = await goi('post', `/customers/dkkd/${a.body.dkkdId}/anh`, {
      fileName: 'x.pdf', objectKey: tep.body.objectKey, sizeBytes: '10',
    });
    expect(cu.status).toBe(400);
    const lech = await (await http(documentApp!))
      .post(`/files?${new URLSearchParams({ ownerKind: 'CUSTOMER', ownerId: a.body.id, purpose: 'DKKD' }).toString()}`)
      .set('Authorization', `Bearer ${tok['tdv01']}`)
      .attach('file', PDF, { filename: 'x.pdf', contentType: 'application/pdf' });
    expect(lech.status).toBe(400);
  });

  it('E2 + E4 đọc ảnh: TDV dùng chung · Kế toán có quyền ở MỘT khách gắn · BLĐ · QT → được; người ngoài → 404', async () => {
    const { a, b } = await dungChung();
    const tep = await taiTam();
    expect((await ganTam(a.dkkdId, tep.body.id)).status).toBe(201);
    const ds = await goi('get', `/customers/dkkd/${a.dkkdId}/anh`, undefined, 'tdv02');
    expect(ds.status).toBe(200);
    expect(ds.body.map((x: { objectKey: string }) => x.objectKey)).toEqual([tep.body.objectKey]);
    expect(typeof ds.body[0].uploadedByTen).toBe('string');
    await withAdminDb((c) =>
      c.query(`INSERT INTO cus.customer_access (customer_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [b.id, uid['kt01']]),
    );
    for (const ai of ['tdv02', 'kt01', 'bld01', 'admin01']) expect((await docTep(tep.body.id, ai)).status, ai).toBe(200);
    const ngoai = await goi('post', '/customers', thanKhach());
    const tepNgoai = await taiTam();
    expect((await ganTam(ngoai.body.dkkdId, tepNgoai.body.id)).status).toBe(201);
    expect((await docTep(tepNgoai.body.id, 'tdv02')).status).toBe(404);
    expect((await goi('get', `/customers/dkkd/${ngoai.body.dkkdId}/anh`, undefined, 'tdv02')).status).toBe(404);
  });

  it('E3 gỡ ảnh: người sửa được → dòng mất, tệp gỡ khỏi kho; người khác → 403', async () => {
    const { a } = await dungChung();
    const tep = await taiTam();
    const gan = await ganTam(a.dkkdId, tep.body.id);
    const go = (who: string) =>
      (async () => (await http(app)).delete(`/customers/dkkd/${a.dkkdId}/anh/${gan.body.id}`).set('Authorization', `Bearer ${tok[who]}`))();
    expect((await go('kt01')).status).toBe(403);
    expect((await go('tdv02')).status).toBe(200);
    expect((await goi('get', `/customers/dkkd/${a.dkkdId}/anh`)).body).toEqual([]);
    const conTep = await withAdminDb(async (c) =>
      (await c.query(`SELECT 1 FROM doc.stored_file WHERE id = $1 AND deleted_at IS NULL`, [tep.body.id])).rowCount,
    );
    expect(conTep).toBe(0);
  });

  it('F7 hồ sơ pháp lý THÔI nhận loại *Giấy đăng ký kinh doanh* → 400 DOCUMENT_KIND_MOVED', async () => {
    const a = await goi('post', '/customers', thanKhach());
    const r = await goi('post', `/customers/${a.body.id}/documents`, {
      kind: 'GIAY_PHEP_KINH_DOANH', fileName: 'x.pdf', objectKey: 'khong-co/x.pdf', sizeBytes: '10',
    });
    expect(r.status).toBe(400);
    expect(r.body.code).toBe('DOCUMENT_KIND_MOVED');
  });
});

/**
 * `0328` — TỆP TẠM: ảnh ĐKKD tải lên NGAY khi chọn trong hộp (chủ `TAM` = người tải), chuyển chủ sang ĐKKD lúc Lưu,
 * dọn sau 24 giờ nếu bỏ dở (chốt 04/12, phương án *tải lên ngay, lưu sau*).
 */
describe('`0328` tệp tạm của ảnh ĐKKD', () => {
  it('tải lên chủ TAM: máy chủ ĐẶT chủ là người tải (bỏ qua ownerId gửi kèm); chỉ mục đích DKKD', async () => {
    const t = await taiTam('tdv01', { ownerId: uid['tdv02']! });
    expect(t.status, JSON.stringify(t.body)).toBe(201);
    expect(t.body.ownerKind).toBe('TAM');
    expect(t.body.ownerId).toBe(uid['tdv01']);
    const sai = await (await http(documentApp!))
      .post(`/files?${new URLSearchParams({ ownerKind: 'TAM', purpose: 'PHAP_LY' }).toString()}`)
      .set('Authorization', `Bearer ${tok['tdv01']}`)
      .attach('file', PDF, { filename: 'x.pdf', contentType: 'application/pdf' });
    expect(sai.status).toBe(400);
  });

  it('chỉ NGƯỜI TẢI xem được tệp tạm; mọi người khác (kể cả Quản trị) → 404', async () => {
    const t = await taiTam();
    expect((await docTep(t.body.id, 'tdv01')).status).toBe(200);
    for (const ai of ['tdv02', 'kt01', 'bld01', 'admin01']) expect((await docTep(t.body.id, ai)).status, ai).toBe(404);
  });

  it('gỡ tệp tạm: người tải → 200 (tệp huỷ); người khác → 404', async () => {
    const t = await taiTam();
    const xoa = async (who: string) =>
      (await http(documentApp!)).delete(`/files/${t.body.id}`).set('Authorization', `Bearer ${tok[who]}`);
    expect((await xoa('tdv02')).status).toBe(404);
    expect((await xoa('tdv01')).status).toBe(200);
    expect((await dongTep(t.body.id))!.deleted_at).not.toBeNull();
  });

  it('Lưu: gắn bằng `{ fileId }` → CHUYỂN CHỦ sang ĐKKD (cùng object), dòng ảnh mới; người dùng chung ĐKKD đọc được', async () => {
    const { a } = await dungChung();
    const t = await taiTam();
    const gan = await ganTam(a.dkkdId, t.body.id);
    expect(gan.status, JSON.stringify(gan.body)).toBe(201);
    expect(gan.body.objectKey).toBe(t.body.objectKey);
    expect(await dongTep(t.body.id)).toMatchObject({ owner_kind: 'DKKD', owner_id: a.dkkdId, deleted_at: null });
    const ds = await goi('get', `/customers/dkkd/${a.dkkdId}/anh`, undefined, 'tdv02');
    expect(ds.body.map((x: { objectKey: string }) => x.objectKey)).toEqual([t.body.objectKey]);
    expect((await docTep(t.body.id, 'tdv02')).status).toBe(200);
  });

  it('gắn HAI lần cùng tệp → lượt sau 404 TEP_TAM_KHONG_HOP_LE (một tệp gắn một lần)', async () => {
    const { a } = await dungChung();
    const t = await taiTam();
    expect((await ganTam(a.dkkdId, t.body.id)).status).toBe(201);
    const lai = await ganTam(a.dkkdId, t.body.id);
    expect(lai.status).toBe(404);
    expect(lai.body.code).toBe('TEP_TAM_KHONG_HOP_LE');
  });

  it('gắn tệp tạm của NGƯỜI KHÁC → 404 TEP_TAM_KHONG_HOP_LE; tệp ấy vẫn là tạm của chủ nó', async () => {
    const { a } = await dungChung();
    const t = await taiTam('tdv02');
    const r = await ganTam(a.dkkdId, t.body.id, 'tdv01');
    expect(r.status).toBe(404);
    expect(r.body.code).toBe('TEP_TAM_KHONG_HOP_LE');
    expect(await dongTep(t.body.id)).toMatchObject({ owner_kind: 'TAM', owner_id: uid['tdv02'] });
  });

  it('người KHÔNG sửa được ĐKKD gắn tệp tạm của mình → 403, và tệp KHÔNG bị chuyển chủ (kiểm quyền TRƯỚC)', async () => {
    const a = await goi('post', '/customers', thanKhach());
    const t = await taiTam('tdv02');
    const r = await ganTam(a.body.dkkdId, t.body.id, 'tdv02');
    expect(r.status).toBe(403);
    expect(await dongTep(t.body.id)).toMatchObject({ owner_kind: 'TAM', owner_id: uid['tdv02'] });
  });

  it('dọn: tệp tạm quá 24 giờ → kho + dòng huỷ; tệp tạm mới và tệp đã gắn GIỮ', async () => {
    const { a } = await dungChung();
    const cu = await taiTam();
    const moi = await taiTam();
    const daGan = await taiTam();
    expect((await ganTam(a.dkkdId, daGan.body.id)).status).toBe(201);
    await withAdminDb((c) =>
      c.query(`UPDATE doc.stored_file SET uploaded_at = now() - interval '25 hours' WHERE id = ANY($1::uuid[])`, [
        [cu.body.id, daGan.body.id],
      ]),
    );
    const { mintServiceToken } = await import('@csbh/http-kit');
    let sau: unknown = null;
    for (let i = 0; i < 20; i++) {
      const r = await (await http(documentApp!))
        .post('/internal/files/don-tep-tam')
        .set('X-Service-Token', mintServiceToken('sla-worker'))
        .send({ sau });
      expect(r.status, JSON.stringify(r.body)).toBe(200);
      if (!r.body.tiep) break;
      sau = r.body.tiep;
    }
    expect((await dongTep(cu.body.id))!.deleted_at).not.toBeNull();
    expect((await dongTep(moi.body.id))!.deleted_at).toBeNull();
    expect(await dongTep(daGan.body.id)).toMatchObject({ owner_kind: 'DKKD', deleted_at: null });
  });
});

/**
 * `0329` — lượt soát toàn nhánh ĐKKD (04/12). Lỗ nặng nhất CÓ TỪ TRƯỚC nhánh: đường nội bộ `go-bo` của `document` gỡ tệp
 * theo KHOÁ KHO TRẦN, mà ở các đường từ chối đính kèm khoá ấy do người dùng gửi lên — gửi khoá của tệp người khác kèm
 * một lượt đính kèm chắc chắn bị từ chối là xoá được tệp ấy. Giờ `go-bo` chỉ gỡ tệp thuộc ĐÚNG chủ bên gọi khai.
 */
describe('`0329` gỡ tệp chỉ khi ĐÚNG CHỦ — lượt đính kèm bị từ chối không xoá được tệp người khác', () => {
  const taiPhapLy = async (khachId: string, who = 'tdv01') =>
    (await http(documentApp!))
      .post(`/files?${new URLSearchParams({ ownerKind: 'CUSTOMER', ownerId: khachId, purpose: 'PHAP_LY' }).toString()}`)
      .set('Authorization', `Bearer ${tok[who]}`)
      .attach('file', PDF, { filename: 'gpp.pdf', contentType: 'application/pdf' });
  const conSong = async (id: string) => (await dongTep(id))!.deleted_at === null;

  it('đính kèm khoá tệp của khách NGƯỜI KHÁC vào khách mình không phụ trách → 403, tệp nạn nhân CÒN NGUYÊN', async () => {
    const x = await goi('post', '/customers', thanKhach());
    const f = await taiPhapLy(x.body.id);
    expect(f.status, JSON.stringify(f.body)).toBe(201);
    const r = await goi(
      'post',
      `/customers/${x.body.id}/documents`,
      { kind: 'CHUNG_CHI_HANH_NGHE', fileName: 'gpp.pdf', objectKey: f.body.objectKey, sizeBytes: String(f.body.sizeBytes) },
      'tdv02',
    );
    expect(r.status).toBe(403);
    expect(await conSong(f.body.id)).toBe(true);
  });

  it('gắn khoá tệp người khác vào khách CỦA MÌNH rồi gỡ → tệp nạn nhân CÒN NGUYÊN (gỡ theo chủ của mình, không khớp)', async () => {
    const x = await goi('post', '/customers', thanKhach());
    const f = await taiPhapLy(x.body.id);
    const y = await goi('post', '/customers', thanKhach(), 'tdv02');
    const gan = await goi(
      'post',
      `/customers/${y.body.id}/documents`,
      { kind: 'CHUNG_CHI_HANH_NGHE', fileName: 'gpp.pdf', objectKey: f.body.objectKey, sizeBytes: String(f.body.sizeBytes) },
      'tdv02',
    );
    expect(gan.status, JSON.stringify(gan.body)).toBe(201);
    const go = await (await http(app)).delete(`/customers/${y.body.id}/documents/${gan.body.id}`).set('Authorization', `Bearer ${tok['tdv02']}`);
    expect(go.status).toBe(200);
    expect(await conSong(f.body.id)).toBe(true);
  });

  it('gỡ ĐÚNG tệp của mình vẫn xoá khỏi kho (chiều dương — sửa không làm mất đường gỡ thật)', async () => {
    const x = await goi('post', '/customers', thanKhach());
    const f = await taiPhapLy(x.body.id);
    const gan = await goi('post', `/customers/${x.body.id}/documents`, {
      kind: 'CHUNG_CHI_HANH_NGHE', fileName: 'gpp.pdf', objectKey: f.body.objectKey, sizeBytes: String(f.body.sizeBytes),
    });
    expect(gan.status).toBe(201);
    const go = await (await http(app)).delete(`/customers/${x.body.id}/documents/${gan.body.id}`).set('Authorization', `Bearer ${tok['tdv01']}`);
    expect(go.status).toBe(200);
    expect(await conSong(f.body.id)).toBe(false);
  });

  it('`go-bo` nội bộ: thiếu chủ → 400; sai chủ → không gỡ; đúng chủ → gỡ', async () => {
    const { mintServiceToken } = await import('@csbh/http-kit');
    const x = await goi('post', '/customers', thanKhach());
    const f = await taiPhapLy(x.body.id);
    const goBo = async (than: object) =>
      (await http(documentApp!)).post('/internal/files/go-bo').set('X-Service-Token', mintServiceToken('customer')).send(than);
    expect((await goBo({ objectKey: f.body.objectKey })).status).toBe(400);
    const sai = await goBo({ objectKey: f.body.objectKey, ownerKind: 'POLICY', ownerId: x.body.id });
    expect(sai.body).toEqual({ removed: false });
    expect(await conSong(f.body.id)).toBe(true);
    const dung = await goBo({ objectKey: f.body.objectKey, ownerKind: 'CUSTOMER', ownerId: x.body.id });
    expect(dung.body).toEqual({ removed: true });
    expect(await conSong(f.body.id)).toBe(false);
  });
});

describe('`0329` tìm khách theo TỈNH, MST gõ có dấu; tra MST có chữ cái', () => {
  it('gõ tên tỉnh → ra khách ở tỉnh ấy (chỉ mục `0151` mang tỉnh trở lại)', async () => {
    const k = await goi('post', '/customers', thanKhach({ province: 'Quảng Ninh' }));
    expect(k.status).toBe(201);
    const r = await goi('get', `/customers?q=${encodeURIComponent('Quảng Ninh')}&limit=200`);
    expect(r.body.items.map((x: { id: string }) => x.id)).toContain(k.body.id);
  });

  it('MST gõ có dấu cách / chấm → khớp MST lưu bản chuẩn', async () => {
    const mst = mstDuyNhat();
    const k = await goi('post', '/customers', thanKhach({ dkkd: { moi: dkkdMoi({ maSoThue: mst }) } }));
    expect(k.status).toBe(201);
    const goCoDau = `${mst.slice(0, 4)} ${mst.slice(4, 7)}.${mst.slice(7)}`;
    const r = await goi('get', `/customers?q=${encodeURIComponent(goCoDau)}`);
    expect(r.body.items.map((x: { id: string }) => x.id)).toContain(k.body.id);
  });

  it('tra MST có chữ cái → 400 DKKD_MST_INVALID, không lặng lẽ bỏ chữ rồi trả ĐKKD khác', async () => {
    const mst = mstDuyNhat();
    expect((await goi('post', '/customers', thanKhach({ dkkd: { moi: dkkdMoi({ maSoThue: mst }) } }))).status).toBe(201);
    const r = await goi('get', `/customers/dkkd/tra-mst?mst=${mst.slice(0, 2)}a${mst.slice(2)}`);
    expect(r.status).toBe(400);
    expect(r.body.code).toBe('DKKD_MST_INVALID');
  });
});
