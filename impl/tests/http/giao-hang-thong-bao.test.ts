/**
 * `0299` — thông báo THÔNG TIN GIAO HÀNG: chuông VÀ thư, đúng người, đúng bậc.
 *
 * Hai phần:
 *   - THUẦN: câu chữ (`notification/src/notify/giao-hang-thu.ts`) — mọi sự kiện × loại.
 *   - HẾT ĐƯỜNG: thao tác thật ở `customer` → sự kiện lấy từ `cus.outbox` → `NotifyService.handle`
 *     (đúng thứ consumer làm) → dòng chuông `ntf.thong_bao` + thư thật trong Mailpit. Không dựng sự
 *     kiện bằng tay ở phần này — bẫy `0190`: ca dựng payload tay chỉ canh phần ĐỌC, không canh phần GHI.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { BUS } from '@csbh/bus';
import type { INestApplication } from '@nestjs/common';
import { createTestApp as createCustomerApp } from '@csbh/customer/testing';
import {
  chuDeGiaoHang,
  createTestApp as createNotificationApp,
  docThuGiaoHang,
  dongDauGiaoHang,
  khoaLuongGiaoHang,
  khoaLuongHoSo,
  moTaGiaoHang,
  NotifyService,
  thanThuGiaoHang,
  tieuDeGiaoHang,
} from '@csbh/notification/testing';
import { nguoiNhan } from '@csbh/customer/testing';
import {
  accessTokenFor,
  bootIdentityListening,
  bootPolicyListening,
  clearAccountCache,
  clearScopeCache,
  http,
  idNguoiDung,
  mailpitClear,
  mstDuyNhat,
  withAdminDb,
  voiDkkd,
} from './app.js';

// =============================================================================
// THUẦN
// =============================================================================
const ND = { diaChi: 'Kho 3, KCN Quang Minh', tenNguoiNhan: 'Đỗ Bảo Ngọc', sdtNguoiNhan: '0987111333' };
const CU = { diaChi: 'Kho 3, KCN Quang Minh', tenNguoiNhan: 'Trần Văn Hùng', sdtNguoiNhan: '0987111222' };
const SU = ['GUI', 'TBP_DUYET', 'TBP_KHONG', 'KT_DUYET', 'KT_KHONG'] as const;
const LOAI = ['THEM', 'SUA', 'XOA'] as const;
const thuMau = (suKien: (typeof SU)[number], loai: (typeof LOAI)[number], over: object = {}) =>
  docThuGiaoHang({
    suKien,
    loai,
    customerId: '11111111-1111-1111-1111-111111111111',
    customerCode: 'KH-00123',
    customerName: 'Nhà thuốc Minh Châu',
    ...ND,
    ...(loai === 'SUA' ? { cu: CU } : {}),
    ghiChu: 'Anh Hùng nghỉ việc',
    tenNguoiLam: 'Lê Văn Bình',
    tenTbp: 'Lê Văn Bình',
    tenKeToan: 'Trần Thu Cúc',
    at: '2026-11-15T03:00:00.000Z',
    ...over,
  })!;

describe('`0299` câu chữ — thuần', () => {
  for (const su of SU) {
    for (const loai of LOAI) {
      it(`${su} · ${loai}: mỗi bậc có người nhận đều ra tiêu đề nêu tên khách; hai bậc KHÁC nhau`, () => {
        const n = nguoiNhan(su, loai);
        const t = thuMau(su, loai);
        const tieuDe = (['VIEC', 'TIN'] as const).filter((b) => (b === 'VIEC' ? n.viec : n.tin).length > 0).map((b) => tieuDeGiaoHang(t, b));
        for (const x of tieuDe) {
          expect(x).toContain('Nhà thuốc Minh Châu');
          expect(x).not.toMatch(/undefined|null/);
        }
        if (tieuDe.length === 2) expect(tieuDe[0]).not.toBe(tieuDe[1]);
      });
    }
  }

  it('bậc VIỆC là MỆNH LỆNH: TBP/KT "Duyệt …", TDV "Xem lại …"', () => {
    expect(tieuDeGiaoHang(thuMau('GUI', 'THEM'), 'VIEC')).toBe('Duyệt thông tin giao hàng — Nhà thuốc Minh Châu');
    expect(tieuDeGiaoHang(thuMau('GUI', 'SUA'), 'VIEC')).toBe('Duyệt sửa thông tin giao hàng — Nhà thuốc Minh Châu');
    expect(tieuDeGiaoHang(thuMau('TBP_DUYET', 'XOA'), 'VIEC')).toBe('Duyệt xoá thông tin giao hàng — Nhà thuốc Minh Châu');
    expect(tieuDeGiaoHang(thuMau('KT_KHONG', 'THEM'), 'VIEC')).toBe(
      'Xem lại thông tin giao hàng không được duyệt — Nhà thuốc Minh Châu',
    );
  });

  it('bậc TIN là CÂU KỂ: ai đã làm gì', () => {
    expect(tieuDeGiaoHang(thuMau('KT_DUYET', 'SUA'), 'TIN')).toBe('Kế toán đã duyệt sửa thông tin giao hàng — Nhà thuốc Minh Châu');
    expect(tieuDeGiaoHang(thuMau('TBP_KHONG', 'XOA'), 'TIN')).toBe(
      'Trưởng bộ phận không duyệt xoá thông tin giao hàng — Nhà thuốc Minh Châu',
    );
  });

  it('chủ đề thư mang MÃ khách; tiêu đề chuông không', () => {
    expect(chuDeGiaoHang(thuMau('GUI', 'THEM'), 'VIEC')).toContain('KH-00123 Nhà thuốc Minh Châu');
    expect(tieuDeGiaoHang(thuMau('GUI', 'THEM'), 'VIEC')).not.toContain('KH-00123');
  });

  it('`0332` chủ đề thư CỐ ĐỊNH theo khách — giống hệt nhau ở mọi sự kiện, mọi loại, mọi bậc (Gmail gộp theo tiêu đề)', () => {
    const ds = new Set<string>();
    for (const sk of ['GUI', 'TBP_DUYET', 'TBP_KHONG', 'KT_DUYET', 'KT_KHONG'] as const) {
      for (const loai of ['THEM', 'SUA', 'XOA'] as const) {
        for (const bac of ['VIEC', 'TIN'] as const) ds.add(chuDeGiaoHang(thuMau(sk, loai), bac));
      }
    }
    expect([...ds]).toEqual(['[CSBH] Thông tin giao hàng — KH-00123 Nhà thuốc Minh Châu']);
  });

  it('`0332` câu của sự kiện dời xuống DÒNG ĐẦU thân thư; bậc VIỆC mang nhãn *Cần bạn xử lý:*', () => {
    const t = thuMau('KT_DUYET', 'SUA');
    expect(dongDauGiaoHang(t, 'TIN')).toBe('Kế toán đã duyệt sửa thông tin giao hàng — KH-00123 Nhà thuốc Minh Châu');
    expect(thanThuGiaoHang(t, 'TIN', 'https://csbh.test').split('\n')[0]).toBe(dongDauGiaoHang(t, 'TIN'));
    expect(dongDauGiaoHang(thuMau('GUI', 'THEM'), 'VIEC')).toBe(
      'Cần bạn xử lý: Duyệt thông tin giao hàng — KH-00123 Nhà thuốc Minh Châu',
    );
  });

  it('`0332` khoá luồng giao hàng tách khỏi khoá luồng CSBH của CÙNG khách', () => {
    expect(khoaLuongGiaoHang({ customerId: 'k-1' })).toBe('gh.k-1');
    expect(khoaLuongHoSo({ customerId: 'k-1' })).toBe('kh.k-1');
  });

  it('ghi chú KHÔNG DUYỆT đi trong chuông lẫn thư', () => {
    const t = thuMau('KT_KHONG', 'THEM', { ghiChuKhongDuyet: 'Không thuộc tuyến giao' });
    expect(moTaGiaoHang(t, 'VIEC')).toContain('Không thuộc tuyến giao');
    expect(thanThuGiaoHang(t, 'VIEC', 'https://csbh.test')).toContain('Ghi chú người duyệt:  Không thuộc tuyến giao');
  });

  it('thư bản SỬA nói CŨ → MỚI ở ô đổi, ô không đổi in một giá trị', () => {
    const than = thanThuGiaoHang(thuMau('GUI', 'SUA'), 'VIEC', 'https://csbh.test');
    expect(than).toContain('Trần Văn Hùng → Đỗ Bảo Ngọc');
    expect(than).toContain('0987111222 → 0987111333');
    expect(than).toMatch(/Địa chỉ giao hàng:\s+Kho 3, KCN Quang Minh\n/);
  });

  it('thư TIN nói "chỉ để bạn biết"; thư VIỆC thêm mới bị từ chối nói hai việc làm được', () => {
    expect(thanThuGiaoHang(thuMau('KT_DUYET', 'THEM'), 'TIN', 'x')).toContain('chỉ để bạn biết');
    const viec = thanThuGiaoHang(thuMau('TBP_KHONG', 'THEM'), 'VIEC', 'x');
    expect(viec).toContain('sửa rồi gửi duyệt lại');
    expect(viec).toContain('xoá');
  });

  it('liên kết trỏ trang khách hàng, mục thông tin giao hàng', () => {
    expect(thanThuGiaoHang(thuMau('GUI', 'THEM'), 'VIEC', 'https://csbh.test/')).toContain(
      'https://csbh.test/khach-hang/11111111-1111-1111-1111-111111111111#giao-hang',
    );
  });

  it('thân hỏng (thiếu địa chỉ / sự kiện lạ) → null, không đoán', () => {
    expect(docThuGiaoHang({ suKien: 'GUI', loai: 'THEM', customerId: 'x', tenNguoiNhan: 'a', sdtNguoiNhan: '0900000000' })).toBeNull();
    expect(docThuGiaoHang({ ...thuMau('GUI', 'THEM').noiDung, suKien: 'LA', loai: 'THEM', customerId: 'x' })).toBeNull();
  });
});

// =============================================================================
// HẾT ĐƯỜNG
// =============================================================================
const P = 'ZZGHTB';
let identity: INestApplication;
let cus: INestApplication;
let ntf: INestApplication;
let policyApp: INestApplication;
let notify: NotifyService;
const restores: (() => void)[] = [];
const tok: Record<string, string> = {};
let id: Record<string, string> = {};
let email: Record<string, string> = {};

const goi = async (method: 'get' | 'post', path: string, who: string, body?: object) => {
  const r = (await http(cus))[method](path).set('Authorization', `Bearer ${tok[who]}`);
  return body ? r.send(body) : r;
};

/** Phát mọi sự kiện `giao_hang.*` chưa phát của một TTGH qua `notification` — đúng việc của consumer. */
const phat = async (ghId: string): Promise<string[]> => {
  const evs = (
    await withAdminDb((c) =>
      c.query<{ id: string; routing_key: string; payload: Record<string, unknown> }>(
        `UPDATE cus.outbox SET published_at = now()
          WHERE published_at IS NULL AND routing_key LIKE 'giao_hang.%' AND payload->>'id' = $1
          RETURNING id, routing_key, payload`,
        [ghId],
      ),
    )
  ).rows;
  const kq: string[] = [];
  for (const e of evs) kq.push(await notify.handle({ eventId: e.id, routingKey: e.routing_key, payload: e.payload }));
  return kq;
};

const chuong = async (ghId: string) =>
  (
    await withAdminDb((c) =>
      c.query<{ user_id: string; kind: string; tieu_de: string; mo_ta: string; duong_dan: string }>(
        `SELECT t.user_id, t.kind, t.tieu_de, t.mo_ta, t.duong_dan
           FROM ntf.thong_bao t JOIN cus.outbox o ON o.id = t.event_id
          WHERE o.payload->>'id' = $1 ORDER BY t.xay_ra_luc DESC, t.id`,
        [ghId],
      ),
    )
  ).rows;

beforeAll(async () => {
  await withAdminDb(async (c) => {
    await c.query(`DELETE FROM cus.outbox`);
    await c.query(`DELETE FROM cus.customer WHERE code LIKE $1`, [`${P}%`]);
  });
  const i = await bootIdentityListening();
  identity = i.app;
  restores.push(i.restore);
  await clearAccountCache();
  await clearScopeCache();
  cus = await createCustomerApp();
  const po = await bootPolicyListening();
  policyApp = po.app;
  restores.push(po.restore);
  ntf = await createNotificationApp();
  notify = ntf.get(NotifyService);
  for (const u of ['tdv01', 'tbp01', 'kt01']) tok[u] = await accessTokenFor(identity, u, 'Test@1234');
  id = await idNguoiDung();
  const r = await withAdminDb((c) =>
    c.query<{ username: string; email: string }>(`SELECT username, email FROM idn.app_user`),
  );
  email = Object.fromEntries(r.rows.map((x) => [x.username, x.email]));
}, 60_000);

afterAll(async () => {
  await withAdminDb(async (c) => {
    await c.query(
      `DELETE FROM ntf.thong_bao WHERE event_id IN (SELECT id FROM cus.outbox WHERE routing_key LIKE 'giao_hang.%')`,
    );
    await c.query(
      `DELETE FROM ntf.sent_mail WHERE event_id IN (SELECT id FROM cus.outbox WHERE routing_key LIKE 'giao_hang.%')`,
    );
    await c.query(`DELETE FROM cus.outbox`);
    await c.query(`DELETE FROM cus.customer WHERE code LIKE $1`, [`${P}%`]);
  });
  await ntf?.close();
  await policyApp?.close();
  await cus?.close();
  await identity?.close();
  for (const r of restores) r();
});

/**
 * Thư tới `dc` có chủ đề chứa `chua` — KHÔNG dùng "thư mới nhất tới địa chỉ ấy": hàng đợi dùng chung với
 * các tệp kiểm khác, và một lá thư lạc của tệp khác tới đúng địa chỉ làm ca "không nhận gì" đỏ ngẫu nhiên.
 */
const MAILPIT = process.env.MAILPIT_URL ?? 'http://mailpit:8025';
const thuToi = async (dc: string, chua: string): Promise<{ subject: string; text: string } | undefined> => {
  const ds = (await (await fetch(`${MAILPIT}/api/v1/messages?limit=200`)).json()) as {
    messages: { ID: string; Subject: string; To: { Address: string }[] }[];
  };
  const m = ds.messages.find(
    (x) => x.Subject.includes(chua) && x.To.some((t) => t.Address.toLowerCase() === dc.toLowerCase()),
  );
  if (!m) return undefined;
  const day = (await (await fetch(`${MAILPIT}/api/v1/message/${m.ID}`)).json()) as { Subject: string; Text: string };
  return { subject: day.Subject, text: day.Text };
};

let n = 0;
let tenKhach = '';
let maKhach = '';
/** `0332` — chủ đề CỐ ĐỊNH của mọi thư giao hàng của khách vừa lập. */
const chuDe = () => `[CSBH] Thông tin giao hàng — ${maKhach} ${tenKhach} (Người phụ trách - Cơ sở)`;
// Mailpit trả thân thư với CRLF — tách theo `\n` trần để lại `\r` cuối dòng.
const dauThu = (t: { text: string } | undefined) => t?.text.split(/\r?\n/)[0];
const khachVaGui = async () => {
  tenKhach = `Nhà thuốc Thông Báo ${++n}`;
  maKhach = `${P}-${n}-${Date.now() % 100000}`;
  const k = await goi('post', '/customers', 'tdv01', voiDkkd({
    code: maKhach,
    name: tenKhach,
    customerType: 1,
    province: 'Hà Nội',
    streetWard: 'Số 1',
    idNumber: mstDuyNhat(),
    ownerName: 'Chủ',
    nguoiPhuTrachMaHang: 'Người phụ trách',
    coSoYTe: 'Cơ sở',
  }));
  const r = await goi('post', `/customers/${k.body.id}/giao-hang`, 'tdv01', {
    ...ND,
    tbpUserId: id['tbp01'],
    keToanUserId: id['kt01'],
    ghiChu: 'Chi nhánh mới',
  });
  expect(r.status, JSON.stringify(r.body)).toBe(201);
  return { kh: k.body.id as string, gh: r.body.id as string, yc: r.body.yeuCau.id as string };
};

describe('`0299` hết đường — sự kiện thật từ `customer`', () => {
  it('TDV gửi → TBP nhận chuông VIỆC + thư; TDV và Kế toán không nhận gì', async () => {
    await mailpitClear();
    const { kh, gh } = await khachVaGui();
    expect(await phat(gh)).toEqual(['sent']);
    const ch = await chuong(gh);
    expect(ch.map((x) => [x.user_id, x.kind])).toEqual([[id['tbp01'], 'CHINH']]);
    expect(ch[0]!.tieu_de).toBe(`Duyệt thông tin giao hàng — ${tenKhach} (Người phụ trách - Cơ sở)`);
    expect(ch[0]!.duong_dan).toBe(`/khach-hang/${kh}#giao-hang`);
    expect(ch[0]!.mo_ta).toContain('Ghi chú: "Chi nhánh mới"');
    const thu = await thuToi(email['tbp01']!, tenKhach);
    expect(thu?.subject).toBe(chuDe());
    expect(dauThu(thu)).toBe(`Cần bạn xử lý: Duyệt thông tin giao hàng — ${maKhach} ${tenKhach} (Người phụ trách - Cơ sở)`);
    expect(thu?.text).toContain(ND.tenNguoiNhan);
    expect(await thuToi(email['kt01']!, tenKhach)).toBeUndefined();
    expect(await thuToi(email['tdv01']!, tenKhach)).toBeUndefined();
  });

  it('TBP duyệt → Kế toán VIỆC, TDV TIN — hai tiêu đề khác nhau', async () => {
    const { gh, yc } = await khachVaGui();
    await phat(gh);
    await mailpitClear();
    expect((await goi('post', `/customers/giao-hang/yeu-cau/${yc}/duyet`, 'tbp01')).status).toBe(200);
    expect(await phat(gh)).toEqual(['sent']);
    const moi = (await chuong(gh)).filter((x) => x.user_id !== id['tbp01']);
    const kt = moi.find((x) => x.user_id === id['kt01'])!;
    const tdv = moi.find((x) => x.user_id === id['tdv01'])!;
    expect(kt.kind).toBe('CHINH');
    expect(tdv.kind).toBe('THEO_DOI');
    expect(kt.tieu_de).toBe(`Duyệt thông tin giao hàng — ${tenKhach} (Người phụ trách - Cơ sở)`);
    expect(tdv.tieu_de).toBe(`Trưởng bộ phận đã duyệt thông tin giao hàng — ${tenKhach} (Người phụ trách - Cơ sở)`);
    expect((await thuToi(email['kt01']!, tenKhach))?.text).toContain('đã duyệt. Yêu cầu dưới đây chờ bạn duyệt');
    expect((await thuToi(email['tdv01']!, tenKhach))?.text).toContain('chỉ để bạn biết');
  });

  it('Kế toán không duyệt (thêm mới) kèm ghi chú → TDV VIỆC có ghi chú; TBP TIN', async () => {
    const { gh, yc } = await khachVaGui();
    await goi('post', `/customers/giao-hang/yeu-cau/${yc}/duyet`, 'tbp01');
    await phat(gh);
    await mailpitClear();
    expect(
      (await goi('post', `/customers/giao-hang/yeu-cau/${yc}/khong-duyet`, 'kt01', { ghiChu: 'Không thuộc tuyến' })).status,
    ).toBe(200);
    expect(await phat(gh)).toEqual(['sent']);
    const thuTdv = await thuToi(email['tdv01']!, tenKhach);
    expect(thuTdv?.subject).toBe(chuDe());
    expect(dauThu(thuTdv)).toContain('Xem lại thông tin giao hàng không được duyệt');
    expect(thuTdv?.text).toContain('Không thuộc tuyến');
    const thuTbp = await thuToi(email['tbp01']!, tenKhach);
    expect(thuTbp?.subject).toBe(chuDe());
    expect(dauThu(thuTbp)).toContain('Kế toán không duyệt thông tin giao hàng');
    expect(await thuToi(email['kt01']!, tenKhach), 'người bấm không nhận thư về việc chính mình làm').toBeUndefined();
  });

  it('`0332` cả vòng gửi → TBP duyệt → Kế toán duyệt: MỌI thư của khách CÙNG tiêu đề, CÙNG gốc References `gh.<id>`', async () => {
    await mailpitClear();
    const { kh, gh, yc } = await khachVaGui();
    await phat(gh);
    await goi('post', `/customers/giao-hang/yeu-cau/${yc}/duyet`, 'tbp01');
    await phat(gh);
    await goi('post', `/customers/giao-hang/yeu-cau/${yc}/duyet`, 'kt01');
    await phat(gh);
    const ds = (
      (await (await fetch(`${MAILPIT}/api/v1/messages?limit=200`)).json()) as {
        messages: { ID: string; Subject: string }[];
      }
    ).messages.filter((m) => m.Subject.includes(tenKhach));
    expect(ds.length, 'cần đủ ba sự kiện mới có nghĩa').toBeGreaterThanOrEqual(3);
    expect(new Set(ds.map((m) => m.Subject))).toEqual(new Set([chuDe()]));
    const refs = await Promise.all(
      ds.map(async (m) => {
        const h = (await (await fetch(`${MAILPIT}/api/v1/message/${m.ID}/headers`)).json()) as Record<string, string[]>;
        return h['References']?.[0];
      }),
    );
    expect(new Set(refs)).toEqual(new Set([`<csbh.thread.gh.${kh}@nutricare.test>`]));
  });

  it('giao lại cùng sự kiện → `duplicate`, không chuông/thư trùng', async () => {
    const { gh } = await khachVaGui();
    const ev = (
      await withAdminDb((c) =>
        c.query<{ id: string; routing_key: string; payload: Record<string, unknown> }>(
          `SELECT id, routing_key, payload FROM cus.outbox WHERE payload->>'id' = $1`,
          [gh],
        ),
      )
    ).rows[0]!;
    const a = await notify.handle({ eventId: ev.id, routingKey: ev.routing_key, payload: ev.payload });
    const b = await notify.handle({ eventId: ev.id, routingKey: ev.routing_key, payload: ev.payload });
    expect([a, b]).toEqual(['sent', 'duplicate']);
    expect(await chuong(gh)).toHaveLength(1);
  });

  it('xoá thông tin không duyệt → sự kiện KHÔNG người nhận → `ignored`', async () => {
    const { kh, gh, yc } = await khachVaGui();
    await goi('post', `/customers/giao-hang/yeu-cau/${yc}/khong-duyet`, 'tbp01');
    await phat(gh);
    expect((await goi('post', `/customers/${kh}/giao-hang/${gh}/xoa`, 'tdv01', {})).status).toBe(200);
    expect(await phat(gh)).toEqual(['ignored']);
  });

  it('thân sự kiện hỏng → DLQ, không ném', async () => {
    const eventId = '22222222-2222-2222-2222-222222222222';
    await withAdminDb((c) => c.query(`DELETE FROM ntf.dead_letter WHERE event_id = $1`, [eventId]));
    const kq = await notify.handle({
      eventId,
      routingKey: 'giao_hang.gui',
      payload: { suKien: 'GUI', loai: 'THEM', viec: [id['tbp01']], tin: [] },
    });
    expect(kq).toBe('dead');
    await withAdminDb((c) => c.query(`DELETE FROM ntf.dead_letter WHERE event_id = $1`, [eventId]));
  });
});

describe('`0299` hàng đợi', () => {
  /*
   * Các ca hết đường gọi THẲNG `NotifyService.handle`, nên chúng xanh cả khi hàng đợi `ntf.events` không
   * nghe `giao_hang.*` — tức là trên máy thật không một lá thư nào đi. Ca này canh đúng chỗ ấy.
   */
  it('`notification` nghe `giao_hang.#`; `reporting` KHÔNG (một lượt duyệt TTGH không đổi hồ sơ CSBH)', () => {
    expect(BUS.bindings.notification).toContain('giao_hang.#');
    expect(BUS.bindings.reporting.some((k: string) => k.startsWith('giao_hang'))).toBe(false);
  });
});
