/**
 * RPT-01 … RPT-14 — bộ lọc 11 tiêu chí, ba báo cáo, xuất Excel.
 *
 * Read-model dựng từ sự kiện thật: hồ sơ được lập qua API policy, sự kiện đi qua
 * outbox lên RabbitMQ, consumer của reporting đọc lại nguồn rồi ghi dòng phẳng.
 * Không có bước nào bị giả lập, nên test bắt được cả lỗi khai báo hàng đợi lẫn
 * lỗi phạm vi dữ liệu — hai chỗ hỏng trong im lặng.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import type { INestApplication } from '@nestjs/common';
import ExcelJS from 'exceljs';
import { PolicyOutbox } from '@csbh/policy/testing';
import { CustomerOutbox } from '@csbh/customer/testing';
import {
  createTestApp as createReportingApp,
  COLUMNS,
  EXPORT_MAX_ROWS,
  ExportsService,
  FILTER_KEYS,
  KHOA_NHIEU_GIA_TRI,
  norm,
  SO_GIA_TRI_TOI_DA,
  SO_TIEU_CHI,
  SyncService,
  tenTepXuat,
} from '@csbh/reporting/testing';
import { Bus, BUS } from '@csbh/bus';
import {
  accessTokenFor,
  bootCatalogListening,
  bootCustomerListening,
  bootIdentityListening,
  bootPolicyListening,
  clearAccountCache,
  clearSavedFilters,
  clearScopeCache,
  maDuyNhat,
  http,
  withAdminDb,
  phanCongMacDinh,
  mstDuyNhat,
  voiDkkd,
  suaKhachVaDkkd,
} from './app.js';


const SEED_PW = 'Test@1234';
const P = 'ZZRPT';

let identity: INestApplication;
let catalog: INestApplication;
let customer: INestApplication;
let policy: INestApplication;
let reporting: INestApplication;
let outbox: PolicyOutbox;
let cusOutbox: CustomerOutbox;
let sync: SyncService;
const restores: (() => void)[] = [];
const tok: Record<string, string> = {};
const userId: Record<string, string> = {};

const uniq = (k: string) => maDuyNhat(P, k);

const ppost = async (path: string, body: object, who: string) =>
  (await http(policy)).post(path).set('Authorization', `Bearer ${tok[who]}`).send(body);
/**
 * MỌI hành động đi qua đây tự kèm người được phân công (`0031`).
 *
 * Xem `phanCongMacDinh`. Ca nào quan tâm tới người cụ thể thì truyền trong
 * `body` — nó nằm sau nên ghi đè mặc định.
 */
const act = async (id: string, action: string, who: string, body: object = {}) =>
  ppost(`/policies/${id}/actions/${action}`, { ...(await phanCongMacDinh(action)), ...body }, who);

/** Xoá một hồ sơ qua `policy` — cần cho ca kiểm thử `0039` bên dưới. */
const pdel = async (path: string, who = 'tdv01') =>
  (await http(policy)).delete(path).set('Authorization', `Bearer ${tok[who]}`);

const rget = async (path: string, who = 'tdv01') =>
  (await http(reporting)).get(path).set('Authorization', `Bearer ${tok[who]}`);
const rpost = async (path: string, body: object, who = 'tdv01') =>
  (await http(reporting)).post(path).set('Authorization', `Bearer ${tok[who]}`).send(body);
const rput = async (path: string, body: object, who = 'tdv01') =>
  (await http(reporting)).put(path).set('Authorization', `Bearer ${tok[who]}`).send(body);

/** Bơm outbox rồi chờ read-model có đủ những hồ sơ đã nêu. */
/**
 * Chờ read-model ĐUỔI KỊP NGUỒN cho những hồ sơ nêu tên.
 *
 * Điều kiện dừng là **trạng thái khớp**, không phải "dòng đã tồn tại". Bản cũ
 * chỉ chờ tồn tại, và điều đó tạo ra một lượt đỏ theo xác suất ở `RPT-10`:
 *
 *   1. `draft()` tạo hồ sơ → chiếu sang read-model với trạng thái `NHAP`.
 *   2. `SUBMIT` đổi nguồn sang `CHO_TBP_DUYET`, sinh sự kiện thứ hai.
 *   3. `flushSync` thấy dòng ĐÃ CÓ (từ bước 1) nên trả về ngay — trong khi
 *      projection vẫn còn ghi `NHAP`.
 *
 * Kết quả là báo cáo đếm thừa đúng một hồ sơ ở `NHAP` và thiếu một ở
 * `CHO_TBP_DUYET`, rồi phép so với nguồn đỏ với thông điệp `expected 29 to be
 * 28` — không nhắc gì tới độ trễ. Đo được một lần trên mỗi vài lượt chạy.
 *
 * `pumpOnce()` gọi TRONG vòng lặp chứ không chỉ một lần trước: sự kiện thứ hai
 * có thể chưa nằm trong outbox lúc bơm lần đầu.
 */
async function flushSync(policyIds: string[], timeoutMs = 20_000): Promise<void> {
  const until = Date.now() + timeoutMs;
  for (;;) {
    await outbox.pumpOnce();
    await cusOutbox.pumpOnce();

    const lech = await withAdminDb(async (c) => {
      const r = await c.query<{ policy_id: string; nguon: string; chieu: string | null }>(
        `SELECT p.id AS policy_id, p.status::text AS nguon, r.status AS chieu
           FROM pol.policy p
           LEFT JOIN rpt.policy_row r ON r.policy_id = p.id
          WHERE p.id = ANY($1::uuid[])
            AND (r.policy_id IS NULL OR r.status <> p.status::text)`,
        [policyIds],
      );
      return r.rows;
    });
    if (lech.length === 0) return;

    if (Date.now() >= until) {
      const mo = lech
        .map((x) => `${x.policy_id}: nguồn ${x.nguon}, read-model ${x.chieu ?? 'chưa có'}`)
        .join('; ');
      throw new Error(`read-model chưa đuổi kịp nguồn — ${mo}`);
    }
    await new Promise((r) => setTimeout(r, 100));
  }
}

/** Đọc thẳng một dòng read-model — dùng để so với nguồn. */
const rptRow = (id: string) =>
  withAdminDb(async (c) => {
    const r = await c.query<Record<string, unknown>>(
      `SELECT * FROM rpt.policy_row WHERE policy_id = $1`,
      [id],
    );
    return r.rows[0];
  });

// --- Dữ liệu nền -------------------------------------------------------------

let groupA = '';
let groupB = '';

const cpost = async (path: string, body: object, who = 'admin01') =>
  (await http(catalog)).post(path).set('Authorization', `Bearer ${tok[who]}`).send(body);

async function makeProduct(name: string, groupCode: string): Promise<string> {
  const r = await cpost('/catalog/products', {
    code: uniq('SP'),
    name,
    groupCode, price: '100000' });
  if (r.status !== 201) throw new Error(`tạo sản phẩm hỏng: ${JSON.stringify(r.body)}`);
  await cpost(`/catalog/products/${r.body.id}/prices`, {
    priceType: 'GIA_BAN_CONG_TY',
    amount: '100000',
    effectiveFrom: '2020-01-01',
  });
  return r.body.id as string;
}

type CustomerOpts = {
  name?: string;
  address?: string;
  taxId?: string;
  /** `0295` — tỉnh của địa chỉ đăng ký; mặc định Hà Nội như mọi fixture trước đó. */
  province?: string;
  who?: string;
};

async function makeCustomer(o: CustomerOpts = {}): Promise<{ id: string; code: string }> {
  const code = uniq('KH');
  const r = await (await http(customer))
    .post('/customers')
    .set('Authorization', `Bearer ${tok[o.who ?? 'tdv01']}`)
    .send(voiDkkd({
      code,
      name: o.name ?? 'Nhà thuốc Minh Châu',
      customerType: 1,
      // `0175` — địa chỉ đăng ký thành hai ô. Fixture nào truyền `address` thì
      // cả chuỗi vào ô số nhà: những ca ấy chỉ cần một chuỗi PHÂN BIỆT ĐƯỢC để
      // đối chiếu, không cần đúng hình dạng tỉnh/thành.
      province: o.province ?? 'Hà Nội',
      streetWard: o.address ?? 'Số 8 Tôn Thất Thuyết',
      ownerName: 'Trần Thị Mỹ Hạnh',
      nguoiPhuTrachMaHang: 'Người phụ trách', coSoYTe: 'Cơ sở y tế',
      // `0104` — gửi duyệt đòi đủ MST và chức danh, nên khách hàng
      // của bộ test phải giống khách hàng thật.
      ownerTitle: 'Chu ho',
      idNumber: mstDuyNhat(),
      ...(o.taxId ? { idNumber: o.taxId } : {}), phone: '0900000000' }));
  if (r.status !== 201) throw new Error(`tạo khách hàng hỏng: ${JSON.stringify(r.body)}`);
  return { id: r.body.id as string, code };
}

type PolicyOpts = CustomerOpts & {
  productName?: string;
  /** Tên sản phẩm THỨ HAI — dựng hồ sơ nhiều dòng cho `0080`. */
  themSanPham?: string;
  /** Nhóm của sản phẩm THỨ HAI — mặc định cùng nhóm với sản phẩm đầu (`0283`: hai dòng KHÁC nhóm). */
  groupSanPhamThem?: string;
  groupCode?: string;
  appliedDate?: string;
};

/** Hồ sơ ở trạng thái Nháp, đã có mặt trong read-model. */
async function draft(o: PolicyOpts = {}): Promise<{ id: string; customerCode: string }> {
  const cus = await makeCustomer(o);
  const productId = await makeProduct(o.productName ?? 'Nutricare Gold', o.groupCode ?? groupA);
  // `themSanPham` dựng hồ sơ NHIỀU DÒNG — cần cho `0080`, nơi mỗi sản phẩm là
  // một dòng riêng trong file Excel và "số hồ sơ" khác hẳn "số dòng".
  const them = o.themSanPham
    ? [await makeProduct(o.themSanPham, o.groupSanPhamThem ?? o.groupCode ?? groupA)]
    : [];
  const ngay = o.appliedDate ? { ngayApDung: o.appliedDate } : {};
  const r = await ppost(
    '/policies',
    {
      customerId: cus.id,
      // `0180` — ngày áp dụng đi vào TỪNG DÒNG. `rpt.policy_row.applied_date`
      // giờ là ngày SỚM NHẤT của các dòng, dựng ở `internal.controller` của
      // `policy`; mọi dòng ở đây cùng ngày nên hai cách nói trùng nhau.
      lines: [
        { productId, wholesalePrice: '90000', cpbh: ['3000'], ...ngay },
        ...them.map((id) => ({
          productId: id,
          wholesalePrice: '80000',
          cpbh: ['2000'],
          ...ngay,
        })),
      ],
    },
    o.who ?? 'tdv01',
  );
  if (r.status !== 201) throw new Error(`lập hồ sơ hỏng: ${JSON.stringify(r.body)}`);
  await flushSync([r.body.id]);
  return { id: r.body.id as string, customerCode: cus.code };
}

/** Hồ sơ đã đi hết 10 bước — đang có hiệu lực, có `approved_at`. */
async function activated(o: PolicyOpts = {}): Promise<string> {
  const d = await draft(o);
  const who = o.who ?? 'tdv01';
  expect((await act(d.id, 'SUBMIT', who)).status).toBe(200);
  expect((await act(d.id, 'TBP_SIGN', 'tbp01')).status).toBe(200);
  expect((await act(d.id, 'KT_RECEIVE_L1', 'kt01')).status).toBe(200);
  // Bản scan phải có TRƯỚC khi bàn giao, không phải sau: không có scan thì
  // SA_HANDOVER trả 409 SCAN_REQUIRED (WF-14).
  expect(
    (
      await ppost(
        `/policies/${d.id}/attachments`,
        { kind: 'SCAN', fileName: 'ban-cung.pdf', objectKey: uniq('scan') },
        'sa01',
      )
    ).status,
  ).toBe(201);
      // `0167` — bàn giao đòi CẢ HAI tệp; bản mềm là tệp thứ hai.
      await ppost(
        `/policies/${d.id}/attachments`,
        { kind: 'BAN_MEM', fileName: 'ban-mem.pdf', objectKey: `ban-mem/${d.id}.pdf` },
        'sa01',
      );
  expect((await act(d.id, 'SA_HANDOVER', 'sa01')).status).toBe(200);
  expect((await act(d.id, 'KT_RECEIVE_L2', 'kt01')).status).toBe(200);
  await flushSync([d.id]);
  return d.id;
}

beforeAll(async () => {
  const i = await bootIdentityListening();
  identity = i.app;
  restores.push(i.restore);
  await clearAccountCache();
  await clearScopeCache();
  for (const u of ['tdv01', 'tdv02', 'tdv03', 'tbp01', 'kt01', 'kt02', 'sa01', 'admin01', 'bld01']) {
    tok[u] = await accessTokenFor(identity, u, SEED_PW);
  }
  await withAdminDb(async (c) => {
    const r = await c.query<{ id: string; username: string }>(
      `SELECT id, username FROM idn.app_user WHERE username = ANY($1::text[])`,
      [['tdv01', 'tdv02', 'tdv03', 'kt01', 'sa01']],
    );
    for (const u of r.rows) userId[u.username] = u.id;
  });

  const c = await bootCatalogListening();
  catalog = c.app;
  restores.push(c.restore);
  const cu = await bootCustomerListening();
  customer = cu.app;
  restores.push(cu.restore);

  // policy phải NGHE THẬT: consumer của reporting đọc lại nguồn qua
  // `/internal/policies/:id`, nên không có `POLICY_URL` thì mọi lần đồng bộ đều
  // hỏng và read-model rỗng — đúng cách hỏng mà file test này phải bắt được.
  const po = await bootPolicyListening();
  policy = po.app;
  restores.push(po.restore);
  outbox = policy.get(PolicyOutbox);
  cusOutbox = customer.get(CustomerOutbox);

  // Bắt đầu từ hàng đợi RỖNG. Các file test khác đã phát hàng trăm sự kiện mà
  // queue của reporting vừa được khai báo lần đầu ở lượt chạy này; tiêu thụ hết
  // chỗ tồn đọng đó làm mọi phép đếm dưới đây lẫn dữ liệu của người khác.
  const purge = new Bus();
  await purge.declareConsumer(
    BUS.queues.reporting,
    BUS.queues.reportingDlq,
    BUS.bindings.reporting,
  );
  const ch = await purge.channel();
  await ch.purgeQueue(BUS.queues.reporting);
  await purge.close();
  await withAdminDb(async (db) => {
    await db.query(`UPDATE pol.outbox SET published_at = now() WHERE published_at IS NULL`);
    await db.query(`UPDATE cus.outbox SET published_at = now() WHERE published_at IS NULL`);
    await db.query(`DELETE FROM rpt.policy_row`);
    await db.query(`DELETE FROM rpt.export_job`);
  });

  reporting = await createReportingApp();
  sync = reporting.get(SyncService);

  const ga = await cpost('/catalog/product-groups', { code: uniq('NHOM'), name: 'Sua bot' });
  groupA = ga.body.code as string;
  const gb = await cpost('/catalog/product-groups', { code: uniq('NHOM'), name: 'Dinh duong' });
  groupB = gb.body.code as string;
}, 180_000);

afterAll(async () => {
  await reporting?.close();
  await policy?.close();
  await customer?.close();
  await catalog?.close();
  await identity?.close();
  for (const r of restores) r();
});

beforeEach(async () => {
  await clearSavedFilters();
});

// =============================================================================
// RPT-14 — read-model bám kịp nguồn, và màn hình quan trọng KHÔNG đọc từ nó
// =============================================================================

describe('RPT-14 read-model trễ hơn nguồn nhưng hội tụ', () => {
  it('chênh lệch hội tụ trong vòng 5 giây', async () => {
    const d = await draft();
    const before = await rptRow(d.id);
    expect(before?.['status']).toBe('NHAP');

    expect((await act(d.id, 'SUBMIT', 'tdv01')).status).toBe(200);
    const t0 = Date.now();
    await outbox.pumpOnce();

    let row = await rptRow(d.id);
    while (row?.['status'] !== 'CHO_TBP_DUYET' && Date.now() - t0 < 5_000) {
      await new Promise((r) => setTimeout(r, 50));
      row = await rptRow(d.id);
    }
    expect(row?.['status']).toBe('CHO_TBP_DUYET');
    expect(Date.now() - t0).toBeLessThan(5_000);
  });

  it('danh sách chờ xử lý đọc từ NGUỒN: đúng ngay cả khi read-model chưa kịp cập nhật', async () => {
    const d = await draft();
    // Gửi duyệt nhưng KHÔNG bơm outbox — read-model chưa hề biết chuyện này.
    expect((await act(d.id, 'SUBMIT', 'tdv01')).status).toBe(200);

    const stale = await rptRow(d.id);
    expect(stale?.['status']).toBe('NHAP');

    // Trang chủ của Trưởng bộ phận vẫn thấy hồ sơ ngay lập tức, vì nó đọc
    // pol.policy chứ không đọc rpt.policy_row.
    const inbox = await (await http(policy))
      .get('/policies/inbox?limit=200')
      .set('Authorization', `Bearer ${tok['tbp01']}`);
    expect(inbox.status).toBe(200);
    expect(inbox.body.items.some((x: { id: string }) => x.id === d.id)).toBe(true);

    await flushSync([d.id]);
  });

  it('reporting KHÔNG có route nào phục vụ danh sách chờ xử lý', () => {
    const server = reporting.getHttpServer() as {
      _events: { request: { _router?: { stack: { route?: { path: string } }[] } } };
    };
    const paths = (server._events.request._router?.stack ?? [])
      .map((l) => l.route?.path)
      .filter(Boolean) as string[];
    expect(paths.length).toBeGreaterThan(0);
    // Đỏ ngay nếu ai thêm một màn hình "việc của tôi" vào read-model — nó sẽ trễ
    // vài giây so với nguồn và người dùng bỏ sót việc mà không biết.
    expect(paths.filter((p) => /inbox|cho-xu-ly|pending/i.test(p))).toEqual([]);
  });
});

// =============================================================================
// RPT-01 — chín tiêu chí, mỗi tiêu chí một test
// =============================================================================

describe('RPT-01 từng tiêu chí trong 11 tiêu chí ở muc 9.2', () => {
  it('có đúng 11 tiêu chí, khai báo ở một chỗ', async () => {
    /*
     * `0077` bỏ *địa chỉ đăng ký* và *mã số thuế* — hai ô không ai lọc theo — và
     * gộp *người đề nghị* vào *TDV phụ trách*; đổi lại *hạn xử lý* vào hẳn muc
     * 9.2 thay vì đứng ngoài như từ `0060`.
     */
    const r = await rget('/reports/filter-keys');
    expect(r.status).toBe(200);
    // `0283` thêm *Tỷ lệ chiết khấu* — tiêu chí thứ mười, cũng là một khoảng nên có hai khoá.
    // `0295` thêm *Tỉnh/Thành phố* — tiêu chí thứ mười một.
    expect(r.body.criteria).toBe(11);
    expect(SO_TIEU_CHI).toBe(11);
    // 14 tham số cho 11 tiêu chí: ba tiêu chí khoảng (áp dụng, duyệt, chiết khấu) mỗi cái có hai đầu.
    expect(r.body.keys).toHaveLength(14);
    expect(FILTER_KEYS).toHaveLength(14);
    for (const bo of ['address', 'taxId', 'requesterId']) {
      expect(FILTER_KEYS as readonly string[], `${bo} phải đã bị gỡ`).not.toContain(bo);
    }
  });

  it('1. thời gian áp dụng — bao gồm cả hai ngày biên', async () => {
    const a = await draft({ appliedDate: '2026-03-10' });
    const b = await draft({ appliedDate: '2026-06-20' });
    const r = await rget('/reports/policies?appliedFrom=2026-03-10&appliedTo=2026-03-10&limit=200');
    const ids = r.body.items.map((x: { policyId: string }) => x.policyId);
    expect(ids).toContain(a.id);
    expect(ids).not.toContain(b.id);
  });

  it('2. thời gian duyệt — đầu trên tính hết ngày, không cắt lúc 00:00', async () => {
    const id = await activated();

    // Ngày lấy theo ICT, KHÔNG theo UTC. `toISOString()` trả ngày UTC, và trong
    // bảy tiếng mỗi đêm (17:00–24:00 UTC) hai ngày đó lệch nhau một đơn vị —
    // đúng bẫy OPS-09. Bộ lọc so `approved_at >= $::date` với `::date` được
    // Postgres diễn giải theo múi giờ phiên, tức là ICT, nên test phải hỏi
    // chính CSDL thay vì tự tính bằng đồng hồ của Node.
    const day = await withAdminDb(async (c) => {
      const r = await c.query<{ d: string }>(
        `SELECT to_char(approved_at AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD') AS d
           FROM rpt.policy_row WHERE policy_id = $1`,
        [id],
      );
      return r.rows[0]!.d;
    });

    const r = await rget(`/reports/policies?approvedFrom=${day}&approvedTo=${day}&limit=200`);
    const ids = r.body.items.map((x: { policyId: string }) => x.policyId);
    // Hồ sơ duyệt lúc 14 giờ vẫn nằm trong khoảng "từ ngày X đến ngày X".
    expect(ids).toContain(id);
  });

  it('2b. "duyệt" là B10 CÓ HIỆU LỰC, không phải B4 Trưởng bộ phận ký', async () => {
    // Khách hàng chốt ngày 08/08/2026. Hai bước cách nhau nhiều ngày trong thực
    // tế, và hồ sơ đã ký ở B4 vẫn có thể bị trả lại — lúc đó nó chưa hề "duyệt
    // xong", nên không được lọt vào báo cáo theo thời gian duyệt.
    const d = await draft();
    expect((await act(d.id, 'SUBMIT', 'tdv01')).status).toBe(200);
    expect((await act(d.id, 'TBP_SIGN', 'tbp01')).status).toBe(200);
    await flushSync([d.id]);

    const row = await rptRow(d.id);
    expect(row?.['tbp_signed_at'], 'B4 đã xong nên phải có mốc ký').not.toBeNull();
    expect(row?.['approved_at'], 'chưa qua B10 thì chưa có thời gian duyệt').toBeNull();

    // Khoảng ngày rộng nhất có thể vẫn không kéo được nó vào.
    const r = await rget('/reports/policies?approvedFrom=2000-01-01&approvedTo=2099-12-31&limit=200');
    expect(r.body.items.map((x: { policyId: string }) => x.policyId)).not.toContain(d.id);
  });

  it('3. mã khách hàng — khớp chính xác, không phân biệt hoa thường', async () => {
    const d = await draft();
    const r = await rget(
      `/reports/policies?customerCode=${encodeURIComponent(d.customerCode.toLowerCase())}&limit=200`,
    );
    expect(r.body.items.map((x: { policyId: string }) => x.policyId)).toContain(d.id);
  });

  it('4. tên khách hàng — có chứa, bỏ dấu', async () => {
    const d = await draft({ name: 'Nhà thuốc Đông Á' });
    const r = await rget('/reports/policies?customerName=dong%20a&limit=200');
    expect(r.body.items.map((x: { policyId: string }) => x.policyId)).toContain(d.id);
  });

  it('4b. tỉnh/thành phố của địa chỉ ĐĂNG KÝ — khớp chính xác, nhiều tỉnh một lúc (`0295`)', async () => {
    const hp = await draft({ province: 'Hải Phòng' });
    const ct = await draft({ province: 'Cần Thơ' });
    const hn = await draft({ province: 'Hà Nội' });

    // Read-model mang đúng chuỗi của khách hàng — bản của bảng 63 tên.
    expect((await rptRow(hp.id))!['province']).toBe('Hải Phòng');

    const ids = async (q: string) =>
      (await rget(`/reports/policies?province=${encodeURIComponent(q)}&limit=200`)).body.items.map(
        (x: { policyId: string }) => x.policyId,
      ) as string[];

    const hai = await ids('Hải Phòng,Cần Thơ');
    expect(hai).toContain(hp.id);
    expect(hai).toContain(ct.id);
    expect(hai).not.toContain(hn.id);

    // KHỚP CHÍNH XÁC, không "có chứa": "Hà" không được kéo theo Hà Nội.
    expect(await ids('Hà')).not.toContain(hn.id);

    /*
     * Dạng tổ hợp (NFD) — trông y hệt "Cần Thơ" mà khác byte. Một liên kết chép từ PDF hay macOS mang dạng
     * này; không chuẩn hoá thì kết quả rỗng và không ai báo lỗi giúp.
     */
    const nfd = 'Cần Thơ'.normalize('NFD');
    expect(nfd).not.toBe('Cần Thơ');
    expect(await ids(nfd)).toContain(ct.id);
  });

  it('5. tên sản phẩm — khớp ĐÚNG TÊN, không phải "có chứa" (`0077`)', async () => {
    /*
     * Đổi nghĩa ở `0077`. Ô nhập giờ là ô CHỌN: người dùng gõ để tìm rồi chọn ra
     * từng sản phẩm cụ thể, nên thứ gửi lên là tên đầy đủ chứ không phải mảnh từ
     * khoá. Đổi lại được hai thứ — `&&` dùng được chỉ mục GIN `ix_rpt_pnames`,
     * và chọn ba sản phẩm ra đúng ba sản phẩm ấy chứ không kèm mọi mặt hàng khác
     * có tên chứa cùng một chữ.
     */
    const ten = 'Nutricare Metaligold Đặc Biệt';
    const d = await draft({ productName: ten });

    const dung = await rget(`/reports/policies?productName=${encodeURIComponent(ten)}&limit=200`);
    expect(dung.body.items.map((x: { policyId: string }) => x.policyId)).toContain(d.id);

    // Bỏ dấu và đổi hoa thường vẫn khớp — hai bên cùng đi qua `norm`.
    const khongDau = await rget(
      '/reports/policies?productName=nutricare%20metaligold%20dac%20biet&limit=200',
    );
    expect(khongDau.body.items.map((x: { policyId: string }) => x.policyId)).toContain(d.id);

    // Một MẢNH của tên thì KHÔNG còn khớp — đây chính là chỗ đổi nghĩa.
    const manh = await rget('/reports/policies?productName=metaligold&limit=200');
    expect(manh.body.items.map((x: { policyId: string }) => x.policyId)).not.toContain(d.id);
  });

  it('6. nhóm sản phẩm', async () => {
    const a = await draft({ groupCode: groupA });
    const b = await draft({ groupCode: groupB });
    const r = await rget(`/reports/policies?productGroupCode=${groupB}&limit=200`);
    const ids = r.body.items.map((x: { policyId: string }) => x.policyId);
    expect(ids).toContain(b.id);
    expect(ids).not.toContain(a.id);
  });
  it('7. TDV phụ trách', async () => {
    const mine = await draft({ who: 'tdv01' });
    const other = await draft({ who: 'tdv02' });
    // Đọc bằng `bld01` (`0031`): ca này kiểm TIÊU CHÍ LỌC, không kiểm phạm vi.
    // Hồ sơ còn Nháp thì chưa giao cho kế toán nào, nên đọc bằng `kt01` là kiểm
    // nhầm sang phạm vi và che mất thứ đang muốn kiểm.
    const r = await rget(`/reports/policies?tdvUserId=${userId['tdv01']}&limit=200`, 'bld01');
    const ids = r.body.items.map((x: { policyId: string }) => x.policyId);
    expect(ids).toContain(mine.id);
    expect(ids).not.toContain(other.id);
  });

  /*
   * Ba tiêu chí 11 · 12 · 13 cũ — tỉnh/thành, bệnh viện, kênh — đã xoá cùng
   * `0026`. Bộ lọc gửi lên vẫn không gãy (`cleanFilter` bỏ khoá lạ), nhưng
   * không còn cột nào để lọc theo nên không còn gì để kiểm.
   */
  it('8. trạng thái — nhận nhiều giá trị cách nhau bằng dấu phẩy', async () => {
    const nhap = await draft();
    const cho = await draft();
    expect((await act(cho.id, 'SUBMIT', 'tdv01')).status).toBe(200);
    await flushSync([cho.id]);

    const one = await rget('/reports/policies?status=CHO_TBP_DUYET&limit=200');
    expect(one.body.items.map((x: { policyId: string }) => x.policyId)).not.toContain(nhap.id);

    const two = await rget('/reports/policies?status=NHAP,CHO_TBP_DUYET&limit=200');
    const ids = two.body.items.map((x: { policyId: string }) => x.policyId);
    expect(ids).toContain(nhap.id);
    expect(ids).toContain(cho.id);
  });

});

// =============================================================================
// RPT-02, RPT-03 — kết hợp và xoá bộ lọc
// =============================================================================

describe('RPT-02 kết hợp 5 điều kiện cùng lúc', () => {
  it('trả đúng giao của các điều kiện', async () => {
    const hit = await draft({
      name: 'Công ty Dược Hoàng Long',
      groupCode: groupB,
      productName: 'Nutricare Bone Loang Xuong',
      appliedDate: '2026-05-05',
      who: 'tdv01',
    });
    // Khác đúng MỘT điều kiện (nhóm sản phẩm) — phải bị loại.
    const miss = await draft({
      name: 'Công ty Dược Hoàng Long',
      groupCode: groupA,
      productName: 'Nutricare Bone Loang Xuong',
      appliedDate: '2026-05-05',
      who: 'tdv01',
    });

    const qs = [
      `customerName=${encodeURIComponent('hoang long')}`,
      `productName=${encodeURIComponent('Nutricare Bone Loang Xuong')}`,
      `productGroupCode=${groupB}`,
      `tdvUserId=${userId['tdv01']}`,
      'appliedFrom=2026-05-05',
      'limit=200',
    ].join('&');
    const r = await rget(`/reports/policies?${qs}`, 'bld01');
    const ids = r.body.items.map((x: { policyId: string }) => x.policyId);
    expect(ids).toContain(hit.id);
    expect(ids).not.toContain(miss.id);
    expect(r.body.appliedCriteria).toBe(5);
  });
});

// =============================================================================
// `0283` — tên · nhóm · khoảng chiết khấu cùng đúng trên MỘT dòng sản phẩm
// =============================================================================

describe('`0283` ba tiêu chí về sản phẩm gắn với MỘT dòng', () => {
  /*
   * Hai hồ sơ dựng để phân biệt cách A (mỗi tiêu chí đúng ở một dòng nào đó) với cách B (cùng một dòng).
   * `draft()` đặt giá bán Công ty 100.000, nên tỷ lệ chiết khấu suy ra từ giá thu về:
   *   dòng 1: bán buôn 90.000, CPBH 3.000  → thu về 87.000 → 13,00%
   *   dòng 2: bán buôn 80.000, CPBH 2.000  → thu về 78.000 → 22,00%
   */
  let h1 = ''; // dòng 1 nhóm A (13%), dòng 2 nhóm B (22%)
  let h2 = ''; // một dòng nhóm B (13%)
  let ten1 = '';
  let ten2 = '';

  beforeAll(async () => {
    ten1 = `Sua Mot ${uniq('P')}`;
    ten2 = `Bot Hai ${uniq('P')}`;
    h1 = (await draft({ productName: ten1, groupCode: groupA, themSanPham: ten2, groupSanPhamThem: groupB })).id;
    h2 = (await draft({ productName: `Chi Nhom B ${uniq('P')}`, groupCode: groupB })).id;
  });

  const tap = async (qs: string): Promise<Set<string>> => {
    const r = await rget(`/reports/policies?${qs}&limit=200`, 'bld01');
    expect(r.status, qs).toBe(200);
    return new Set(r.body.items.map((x: { policyId: string }) => x.policyId));
  };

  it('khoảng chiết khấu: hồ sơ hiện khi CÓ ÍT NHẤT MỘT dòng trong khoảng', async () => {
    const ids = await tap('discountFrom=20&discountTo=25');
    expect(ids.has(h1), 'h1 có dòng 22%').toBe(true);
    expect(ids.has(h2), 'h2 chỉ có dòng 13%').toBe(false);
  });

  it('CÙNG MỘT dòng: nhóm A + từ 20% KHÔNG ra h1 — dòng nhóm A là 13%, dòng 22% thuộc nhóm B', async () => {
    // Đây là cả điểm của chặng. Cách A (mỗi tiêu chí đúng ở một dòng nào đó) cho h1 hiện ra, vì h1 có một
    // dòng nhóm A và có một dòng ≥ 20%.
    const ids = await tap(`productGroupCode=${groupA}&discountFrom=20`);
    expect(ids.has(h1)).toBe(false);
  });

  it('nhóm B + từ 20%: ra h1 (dòng nhóm B là 22%), KHÔNG ra h2 (dòng nhóm B là 13%)', async () => {
    const ids = await tap(`productGroupCode=${groupB}&discountFrom=20`);
    expect(ids.has(h1)).toBe(true);
    expect(ids.has(h2)).toBe(false);
  });

  it('tên sản phẩm + nhóm cũng cùng một dòng: tên của dòng nhóm A không ghép được với nhóm B', async () => {
    expect((await tap(`productName=${encodeURIComponent(ten1)}&productGroupCode=${groupB}`)).has(h1)).toBe(false);
    expect((await tap(`productName=${encodeURIComponent(ten2)}&productGroupCode=${groupB}`)).has(h1)).toBe(true);
    // Tên + nhóm + tỷ lệ cả ba: tên 2 · nhóm B · 22% — đúng một dòng thoả cả ba.
    expect((await tap(`productName=${encodeURIComponent(ten2)}&productGroupCode=${groupB}&discountFrom=20&discountTo=25`)).has(h1)).toBe(true);
    // Đổi khoảng khỏi 22%: cùng tên, cùng nhóm nhưng sai tỷ lệ.
    expect((await tap(`productName=${encodeURIComponent(ten2)}&productGroupCode=${groupB}&discountTo=15`)).has(h1)).toBe(false);
  });

  it('hai đầu đều BAO GỒM giá trị biên, và chỉ một đầu cũng được', async () => {
    expect((await tap('discountFrom=22&discountTo=22')).has(h1), '22 = 22').toBe(true);
    expect((await tap('discountFrom=13&discountTo=13')).has(h2), '13 = 13').toBe(true);
    expect((await tap('discountFrom=22.01')).has(h1), 'vừa quá 22').toBe(false);
    expect((await tap('discountTo=12.99')).has(h2), 'vừa dưới 13').toBe(false);
    // Chỉ "đến": h1 có dòng 13% nên hiện, h2 cũng hiện.
    const den = await tap('discountTo=13');
    expect(den.has(h1) && den.has(h2)).toBe(true);
    // Chỉ "từ" 14: chỉ h1 (dòng 22%).
    const tu = await tap('discountFrom=14');
    expect(tu.has(h1)).toBe(true);
    expect(tu.has(h2)).toBe(false);
  });

  it('bản sao cũ của tên vẫn chuẩn hoá: không dấu, hoa thường', async () => {
    expect((await tap(`productName=${encodeURIComponent(ten2.toLowerCase())}`)).has(h1)).toBe(true);
  });

  it('đếm và danh sách nói về CÙNG một tập', async () => {
    const qs = `productGroupCode=${groupB}&discountFrom=20`;
    const ds = await tap(qs);
    const dem = await rget(`/reports/policies/count?${qs}`, 'bld01');
    expect(dem.body.total).toBe(ds.size);
  });

  it.each([
    ['discountFrom=abc', 'discountFrom'],
    ['discountFrom=-1', 'discountFrom'],
    ['discountTo=101', 'discountTo'],
    ['discountTo=20.123', 'discountTo'],
    ['discountFrom=30&discountTo=12', 'discountFrom'],
  ])('bản vào hỏng "%s" thì 400, nói rõ trường', async (qs, truong) => {
    const r = await rget(`/reports/policies?${qs}&limit=5`, 'bld01');
    expect(r.status).toBe(400);
    expect(r.body.field).toBe(truong);
  });

  // ---- bản xem trước và lượt xuất theo ô tích ----------------------------------------------------

  it('xem trước MẶC ĐỊNH chỉ có dòng khớp; tích "mọi sản phẩm" thì có cả dòng không khớp', async () => {
    const hep = await rget(`/reports/exports/preview?productGroupCode=${groupB}&discountFrom=20&limit=100`, 'bld01');
    expect(hep.status).toBe(200);
    expect(hep.body.tatCa).toBe(false);
    const dongH1 = (hep.body.dong as { policyId: string; productName: string; discountRate: string }[]).filter((d) => d.policyId === h1);
    expect(dongH1.map((d) => d.productName), 'chỉ dòng 22% nhóm B').toEqual([ten2]);
    expect(Number(dongH1[0]!.discountRate)).toBe(22);

    const rong = await rget(`/reports/exports/preview?productGroupCode=${groupB}&discountFrom=20&tatCaSanPham=1&limit=100`, 'bld01');
    expect(rong.body.tatCa).toBe(true);
    const dongH1Rong = (rong.body.dong as { policyId: string; productName: string }[]).filter((d) => d.policyId === h1);
    expect(dongH1Rong.map((d) => d.productName).sort(), 'cả hai dòng của h1').toEqual([ten1, ten2].sort());
    expect(rong.body.soDong).toBeGreaterThan(hep.body.soDong);
    // Cùng tập HỒ SƠ ở cả hai cách: ô tích chỉ đổi số DÒNG, không đổi hồ sơ nào hiện.
    expect(rong.body.soHoSo).toBe(hep.body.soHoSo);
  });

  it('xem trước: `soDong` là số dòng của CẢ lượt, `daCat` báo bản xem trước ngắn hơn, `tran` là trần xuất', async () => {
    const r = await rget('/reports/exports/preview?limit=1', 'bld01');
    expect(r.status).toBe(200);
    expect(r.body.dong).toHaveLength(1);
    expect(r.body.soDong).toBeGreaterThan(1);
    expect(r.body.daCat).toBe(true);
    expect(r.body.tran).toBe(20_000);
  });

  it('xem trước: `limit` ngoài 1..20000 thì 400 (`0304` nâng trần từ 200), và `preview` không bị đọc thành một mã việc', async () => {
    expect((await rget('/reports/exports/preview?limit=0', 'bld01')).status).toBe(400);
    expect((await rget('/reports/exports/preview?limit=20001', 'bld01')).status).toBe(400);
    expect((await rget('/reports/exports/preview?limit=5', 'bld01')).status).toBe(200);
    // Màn xem trước giờ hỏi ĐỦ dòng của file — 20.000 phải là một `limit` hợp lệ.
    expect((await rget('/reports/exports/preview?limit=20000', 'bld01')).status).toBe(200);
  });

  it('xem trước đi qua PHẠM VI: TDV chỉ thấy hồ sơ của mình', async () => {
    const mine = await draft({ who: 'tdv01', groupCode: groupB });
    const other = await draft({ who: 'tdv02', groupCode: groupB });
    const r = await rget(`/reports/exports/preview?productGroupCode=${groupB}&limit=200`, 'tdv01');
    const ma = new Set((r.body.dong as { policyId: string }[]).map((d) => d.policyId));
    expect(ma.has(mine.id)).toBe(true);
    expect(ma.has(other.id)).toBe(false);
  });

  it('TẢI ĐÚNG THEO LỰA CHỌN: file mặc định chỉ dòng khớp, file "mọi sản phẩm" có cả dòng không khớp', async () => {
    const loc = { customerCode: '', productGroupCode: groupB, discountFrom: '20', discountTo: '25' } as Record<string, string>;
    delete loc['customerCode'];
    const cotTen = COLUMNS.findIndex((c) => c.key === 'productName') + 1;
    const cotMa = COLUMNS.findIndex((c) => c.key === 'code') + 1;
    const tenTrongFile = (ws: ExcelJS.Worksheet) => {
      const r: string[] = [];
      for (let i = 2; i <= ws.rowCount; i++) r.push(String(ws.getRow(i).getCell(cotTen).value));
      return r;
    };

    const hep = await xuatRoiDoc(loc);
    const tenHep = tenTrongFile(hep);
    expect(tenHep).toContain(ten2);
    expect(tenHep, 'dòng nhóm A (13%) KHÔNG có trong file mặc định').not.toContain(ten1);

    const rong = await xuatRoiDoc({ ...loc, tatCaSanPham: 'true' } as unknown as Record<string, string>);
    const tenRong = tenTrongFile(rong);
    expect(tenRong).toContain(ten1);
    expect(tenRong).toContain(ten2);
    expect(tenRong.length).toBeGreaterThan(tenHep.length);
    expect(cotMa).toBeGreaterThan(0);
  });

  it('không tiêu chí sản phẩm nào thì ô tích không đổi gì: hai file giống nhau', async () => {
    const mine = await draft({ who: 'tdv01', themSanPham: `Them ${uniq('P')}` });
    const loc = { customerCode: mine.customerCode };
    const a = await xuatRoiDoc(loc);
    const b = await xuatRoiDoc({ ...loc, tatCaSanPham: 'true' } as unknown as Record<string, string>);
    expect(b.rowCount).toBe(a.rowCount);
    expect(a.rowCount).toBe(3); // tiêu đề + hai dòng sản phẩm
  });

  // ---- `0304` chọn cột + cắt ở trần -------------------------------------------------------------

  it('`0304` xem trước chỉ mang các cột ĐÃ CHỌN, cộng `policyId` và `overThreshold`', async () => {
    const r = await rget(`/reports/exports/preview?productGroupCode=${groupB}&limit=100&cot=discountRate,taxId`, 'bld01');
    expect(r.status).toBe(200);
    // Hai cột luôn có được thêm lại, và thứ tự là thứ tự của FILE chứ không phải thứ tự gửi lên.
    expect(r.body.cot).toEqual(['code', 'taxId', 'productName', 'discountRate']);
    const khoa = new Set((r.body.dong as Record<string, unknown>[]).flatMap((d) => Object.keys(d)));
    expect([...khoa].sort()).toEqual(['code', 'discountRate', 'overThreshold', 'policyId', 'productName', 'taxId'].sort());
  });

  it('`0304` khoá cột lạ thì 400 `EXPORT_COLUMN_UNKNOWN` nói rõ khoá — ở cả xem trước lẫn lượt xuất', async () => {
    const xem = await rget('/reports/exports/preview?limit=5&cot=code,khongCo', 'bld01');
    expect(xem.status).toBe(400);
    expect(xem.body.code).toBe('EXPORT_COLUMN_UNKNOWN');
    expect(xem.body.field).toBe('cot');
    expect(xem.body.message).toContain('khongCo');
    // Cờ máy `sapQuaHan` có trong câu SELECT nhưng KHÔNG phải cột file — không được lọt qua đường chọn cột.
    const lenh = await rpost('/reports/exports', { cot: ['code', 'sapQuaHan'] });
    expect(lenh.status).toBe(400);
    expect(lenh.body.code).toBe('EXPORT_COLUMN_UNKNOWN');
  });

  it('`0304` FILE chỉ có các cột đã chọn, đúng thứ tự file, và hai cột luôn có dù không gửi', async () => {
    const mine = await draft({ who: 'tdv01', themSanPham: `Cot ${uniq('P')}` });
    const ws = await xuatRoiDoc({ customerCode: mine.customerCode, cot: ['netPrice', 'status', 'customerName'] } as unknown as Record<string, string>);
    const dau = (ws.getRow(1).values as unknown[]).slice(1);
    expect(dau).toEqual(['Mã hồ sơ', 'Trạng thái', 'Tên khách hàng', 'Tên sản phẩm', 'Giá thu về']);
    // Trạng thái là CHỮ, không phải mã máy (`0304`).
    expect(ws.getRow(2).getCell(2).value).toBe('Nháp');
    // Cột tiền dời từ vị trí 19 về 5 mà vẫn là SỐ có định dạng — `numFmt` đi theo cột ĐÃ CHỌN.
    expect(typeof ws.getRow(2).getCell(5).value).toBe('number');
    expect(ws.getColumn(5).numFmt).toBe('#,##0');
  });

  it('`0304` không gửi `cot` thì file ĐỦ cột như trước — lời gọi cũ không đổi file', async () => {
    const mine = await draft({ who: 'tdv01' });
    const ws = await xuatRoiDoc({ customerCode: mine.customerCode });
    expect((ws.getRow(1).values as unknown[]).slice(1)).toEqual(COLUMNS.map((c) => c.header));
  });

  it('`0304` QUÁ TRẦN thì CẮT, không từ chối: xem trước và file cùng gồm N dòng đầu, nói ra tổng thật', async () => {
    const ex = reporting.get(ExportsService);
    const mine = await draft({ who: 'tdv01', themSanPham: `Tran ${uniq('P')}` });
    const loc = `customerCode=${encodeURIComponent(mine.customerCode)}`;
    const du = await rget(`/reports/exports/preview?${loc}&limit=200`, 'tdv01');
    expect(du.body.soDong, 'cần hơn 2 dòng để đi nhánh cắt').toBeGreaterThan(1);
    ex.tran = 1;
    try {
      const xem = await rget(`/reports/exports/preview?${loc}&limit=200`, 'tdv01');
      expect(xem.status).toBe(200);
      expect(xem.body.tran).toBe(1);
      expect(xem.body.soDong, 'tổng THẬT vẫn nói ra').toBe(du.body.soDong);
      expect(xem.body.soDongTrongFile).toBe(1);
      expect(xem.body.dong).toHaveLength(1);
      expect(xem.body.soHoSoTrongFile).toBe(1);
      // Dòng xem trước là dòng ĐẦU của bản đủ — cùng thứ tự với file.
      expect(xem.body.dong[0].productName).toBe(du.body.dong[0].productName);

      const ws = await xuatRoiDoc({ customerCode: mine.customerCode });
      expect(ws.rowCount, 'tiêu đề + đúng 1 dòng').toBe(2);
      const cotTen = COLUMNS.findIndex((c) => c.key === 'productName') + 1;
      expect(ws.getRow(2).getCell(cotTen).value).toBe(du.body.dong[0].productName);
    } finally {
      ex.tran = EXPORT_MAX_ROWS;
    }
  });
});

// =============================================================================
// `0077` — NHIỀU GIÁ TRỊ trên cùng một tiêu chí
// =============================================================================

describe('`0077` mỗi tiêu chí kết hợp được nhiều giá trị', () => {
  /**
   * Tập hồ sơ khớp một chuỗi truy vấn. Trả về `Set` để so bằng phép tập, không
   * so bằng số đếm chép tay — bộ test dùng chung một CSDL với mọi tệp khác, nên
   * một con số cứng ở đây là một ca đỏ ngẫu nhiên chờ ngày xảy ra.
   */
  const tap = async (qs: string, who = 'bld01'): Promise<Set<string>> => {
    const r = await rget(`/reports/policies?${qs}&limit=200`, who);
    expect(r.status, qs).toBe(200);
    return new Set(r.body.items.map((x: { policyId: string }) => x.policyId));
  };

  it('nhiều giá trị cho ra đúng HỢP của từng giá trị đơn lẻ', async () => {
    /*
     * Bất biến của cả tính năng, và nó đúng cho MỌI tiêu chí nhiều giá trị: lọc
     * `a,b` phải bằng lọc `a` cộng lọc `b`. Kiểm bằng phép tập nên nó không phụ
     * thuộc vào dữ liệu các tệp test khác để lại.
     */
    const a = await draft({ who: 'tdv01' });
    const b = await draft({ who: 'tdv02' });

    const rieng = await Promise.all([
      tap(`tdvUserId=${userId['tdv01']}`),
      tap(`tdvUserId=${userId['tdv02']}`),
    ]);
    const chung = await tap(`tdvUserId=${userId['tdv01']},${userId['tdv02']}`);

    expect(chung).toEqual(new Set([...rieng[0]!, ...rieng[1]!]));
    expect(chung.has(a.id)).toBe(true);
    expect(chung.has(b.id)).toBe(true);
  });

  it('mã khách hàng — nhiều mã, không phân biệt hoa thường', async () => {
    const a = await draft();
    const b = await draft();
    const ids = await tap(
      `customerCode=${a.customerCode.toLowerCase()},${b.customerCode.toUpperCase()}`,
    );
    expect(ids.has(a.id)).toBe(true);
    expect(ids.has(b.id)).toBe(true);
  });

  it('tên sản phẩm — nhiều sản phẩm', async () => {
    const x = await draft({ productName: 'Nutricare Gold Kim Cuong' });
    const y = await draft({ productName: 'Nutricare Smarta Grow Plus' });
    const ids = await tap(
      'productName=' +
        encodeURIComponent('Nutricare Gold Kim Cuong') +
        ',' +
        encodeURIComponent('Nutricare Smarta Grow Plus'),
    );
    expect(ids.has(x.id)).toBe(true);
    expect(ids.has(y.id)).toBe(true);
  });

  it('nhóm sản phẩm — nhiều nhóm', async () => {
    const a = await draft({ groupCode: groupA });
    const b = await draft({ groupCode: groupB });
    const ids = await tap(`productGroupCode=${groupA},${groupB}`);
    expect(ids.has(a.id)).toBe(true);
    expect(ids.has(b.id)).toBe(true);
  });

  it('HAI tiêu chí nhiều giá trị đứng cạnh nhau thì GIAO, không phải hợp', async () => {
    /*
     * Chỗ dễ làm sai nhất của cả đợt. Trong MỘT tiêu chí, nhiều giá trị là
     * "hoặc"; giữa HAI tiêu chí thì vẫn là "và". Dựng nhầm thành "hoặc" ở tầng
     * trên là bộ lọc càng thêm điều kiện càng ra nhiều kết quả — một hành vi
     * không ai nghĩ tới nên cũng không ai đi kiểm.
     */
    const hit = await draft({ who: 'tdv01', groupCode: groupB });
    const lechNhom = await draft({ who: 'tdv01', groupCode: groupA });
    const lechNguoi = await draft({ who: 'tdv02', groupCode: groupB });

    const ids = await tap(
      `tdvUserId=${userId['tdv01']},${userId['tdv03']}&productGroupCode=${groupB}`,
    );
    expect(ids.has(hit.id)).toBe(true);
    expect(ids.has(lechNhom.id), 'khác nhóm mà vẫn lọt — hai tiêu chí đang là HOẶC').toBe(false);
    expect(ids.has(lechNguoi.id), 'khác người mà vẫn lọt').toBe(false);
  });

  it('giá trị TRÙNG bị khử, và `appliedCriteria` không đếm nhầm', async () => {
    // Bộ lọc đến từ liên kết rồi người dùng chọn thêm đúng cái đã có — chip mọc
    // lên hai cái giống hệt nhau nếu không khử.
    const r = await rget(`/reports/policies?status=NHAP,NHAP,NHAP&limit=200`);
    expect(r.status).toBe(200);
    expect(r.body.filter.status).toBe('NHAP');
    expect(r.body.appliedCriteria).toBe(1);
  });

  it('mọi tiêu chí trong `KHOA_NHIEU_GIA_TRI` đều thật sự nhận dấu phẩy', async () => {
    /*
     * Đối chiếu BẢNG với HÀNH VI. `KHOA_NHIEU_GIA_TRI` là một danh sách khai
     * tay; thêm một khoá vào đó mà quên đổi `build()` thì tiêu chí ấy vẫn qua
     * được phép kiểm nhưng dựng SQL như một giá trị đơn — và triệu chứng là kết
     * quả rỗng, thứ không ai báo lỗi giúp.
     */
    for (const k of KHOA_NHIEU_GIA_TRI) {
      const v = k === 'tdvUserId' ? `${userId['tdv01']},${userId['tdv02']}` : 'AAA,BBB';
      const r = await rget(`/reports/policies?${k}=${encodeURIComponent(v)}&limit=5`);
      expect(r.status, `${k} không nhận nhiều giá trị`).toBe(200);
      expect(r.body.filter[k], `${k} bị cắt mất một giá trị`).toBe(v);
    }
  });

  it('quá trần số giá trị thì 400, không âm thầm cắt bớt', async () => {
    // Cắt bớt trong im lặng là trả về một tập HẸP HƠN thứ người dùng hỏi, và
    // không có gì nói cho họ biết. Nói thẳng vẫn hơn.
    const nhieu = Array.from({ length: SO_GIA_TRI_TOI_DA + 1 }, (_, i) => `KH${i}`).join(',');
    const r = await rget(`/reports/policies?customerCode=${nhieu}&limit=5`);
    expect(r.status).toBe(400);
    expect(r.body.code).toBe('VALIDATION_FAILED');
    expect(r.body.field).toBe('customerCode');
  });

  it('đúng trần thì vẫn qua — trần là 50, không phải 49', async () => {
    const vua = Array.from({ length: SO_GIA_TRI_TOI_DA }, (_, i) => `KH${i}`).join(',');
    expect((await rget(`/reports/policies?customerCode=${vua}&limit=5`)).status).toBe(200);
  });

  it('MỘT phần tử uuid hỏng làm cả tiêu chí bị từ chối', async () => {
    /*
     * Không bỏ qua phần tử hỏng: `= ANY` với một uuid rác thì Postgres ném lỗi
     * kiểu ở tận tầng CSDL, và người dùng nhận về một lỗi 500 không nhắc gì tới
     * cái ô họ vừa sửa.
     */
    const r = await rget(`/reports/policies?tdvUserId=${userId['tdv01']},khong-phai-uuid&limit=5`);
    expect(r.status).toBe(400);
    expect(r.body.field).toBe('tdvUserId');
  });
});

// =============================================================================
// `0077` — nguồn của ô chọn *TDV phụ trách*
// =============================================================================

describe('`0077` GET /reports/handlers', () => {
  it('chỉ trả người CÓ hồ sơ trong phạm vi người gọi', async () => {
    /*
     * Cả điểm của endpoint này. Bày cả những TDV ngoài phạm vi là mời người dùng
     * chọn một cái tên rồi nhận về danh sách rỗng, mà không có gì nói vì sao —
     * đúng cái bẫy `RPT-09` mở ra khi phạm vi áp trước bộ lọc.
     */
    await draft({ who: 'tdv01' });
    await draft({ who: 'tdv03' });

    const r = await rget('/reports/handlers', 'tdv01');
    expect(r.status).toBe(200);
    const ids = r.body.map((x: { userId: string }) => x.userId);
    expect(ids).toContain(userId['tdv01']);
    // tdv03 thuộc nhánh kế toán khác — tdv01 không thấy hồ sơ của họ, nên cũng
    // không được thấy tên họ trong ô chọn.
    expect(ids).not.toContain(userId['tdv03']);
  });

  it('`0077` ô chọn khách hàng tìm được cả MÃ lẫn TÊN KHÔNG DẤU', async () => {
    /*
     * Vì sao ô này không dùng `GET /customers?q=` — đo trên chồng demo mới lộ:
     * đường ấy khớp `tên || địa chỉ || mã số thuế`, **không khớp MÃ** (đúng thứ
     * ô này mang tên), và dùng `ILIKE` nên phân biệt dấu — gõ `duoc` ra rỗng.
     *
     * `rpt.policy_row` có `customer_name_norm` đã bỏ dấu và có chỉ mục GIN, nên
     * cả hai phép tìm đều rẻ.
     */
    const d = await draft({ name: 'Công ty Dược phẩm Hoàng Kim' });

    const theoMa = await rget(`/reports/customers?q=${d.customerCode}`);
    expect(theoMa.status).toBe(200);
    expect(theoMa.body.map((x: { code: string }) => x.code)).toContain(d.customerCode);

    // Không dấu, chữ thường — đúng cách người ta gõ nhanh.
    const theoTen = await rget('/reports/customers?q=duoc%20pham%20hoang%20kim');
    expect(theoTen.body.map((x: { code: string }) => x.code)).toContain(d.customerCode);

    // Từ khoá rỗng KHÔNG trả về cả bảng: ô chọn chờ người dùng gõ đã.
    expect((await rget('/reports/customers?q=')).body).toEqual([]);
  });

  it('`0077` ô chọn khách hàng cũng chỉ trong PHẠM VI', async () => {
    const cuaToi = await draft({ who: 'tdv01', name: 'Nha thuoc Trong Pham Vi' });
    await draft({ who: 'tdv03', name: 'Nha thuoc Ngoai Pham Vi' });
    const r = await rget('/reports/customers?q=nha%20thuoc', 'tdv01');
    const ten = r.body.map((x: { name: string }) => x.name);
    expect(r.body.map((x: { code: string }) => x.code)).toContain(cuaToi.customerCode);
    expect(ten).not.toContain('Nha thuoc Ngoai Pham Vi');
  });

  it('mọi id trả về đều lọc ra ÍT NHẤT một hồ sơ — không có lựa chọn chết', async () => {
    await draft({ who: 'tdv01' });
    const r = await rget('/reports/handlers', 'tdv01');
    expect(r.body.length).toBeGreaterThan(0);
    for (const x of r.body as { userId: string }[]) {
      const ds = await rget(`/reports/policies?tdvUserId=${x.userId}&limit=1`, 'tdv01');
      expect(ds.body.items.length, `${x.userId} là một lựa chọn chết`).toBeGreaterThan(0);
    }
  });
});

describe('RPT-03 xoá bộ lọc', () => {
  it('trả lại danh sách đầy đủ TRONG PHẠM VI, không phải toàn hệ thống', async () => {
    const mine = await draft({ who: 'tdv01' });
    const others = await draft({ who: 'tdv03' });

    await rput('/reports/filters/ho-so', { status: 'DA_XOA' });
    const cleared = await rpost('/reports/filters/ho-so/clear', {});
    expect(cleared.status).toBe(200);
    expect(cleared.body.appliedCriteria).toBe(0);

    const r = await rget('/reports/policies?limit=200');
    const ids = r.body.items.map((x: { policyId: string }) => x.policyId);
    expect(ids).toContain(mine.id);
    // tdv01 không thấy hồ sơ của tdv03 — hai người thuộc hai nhánh kế toán khác nhau.
    expect(ids).not.toContain(others.id);
  });

  it('chuỗi rỗng không bị hiểu là điều kiện lọc', async () => {
    const d = await draft();
    // Màn hình gửi `status=` ngay sau khi người dùng bấm Xóa bộ lọc.
    const r = await rget('/reports/policies?status=&customerName=&limit=200');
    expect(r.status).toBe(200);
    expect(r.body.appliedCriteria).toBe(0);
    expect(r.body.items.map((x: { policyId: string }) => x.policyId)).toContain(d.id);
  });
});

describe('RPT-04 giữ điều kiện lọc trong phiên làm việc', () => {
  it('đặt bộ lọc, chuyển màn hình rồi quay lại thì điều kiện còn nguyên', async () => {
    const saved = await rput('/reports/filters/ho-so', {
      status: 'NHAP',
      productGroupCode: groupB,
      customerName: 'Minh Châu',
    });
    expect(saved.status).toBe(200);
    expect(saved.body.appliedCriteria).toBe(3);

    // "Chuyển màn hình" — đọc một endpoint khác ở giữa.
    await rget('/reports/progress');

    const back = await rget('/reports/filters/ho-so');
    expect(back.body.filter).toEqual({
      status: 'NHAP',
      productGroupCode: groupB,
      customerName: 'Minh Châu',
    });
  });

  it('bộ lọc của mỗi người và mỗi màn hình tách nhau', async () => {
    await rput('/reports/filters/ho-so', { status: 'NHAP' }, 'tdv01');
    await rput('/reports/filters/bao-cao', { status: 'DA_XOA' }, 'tdv01');
    await rput('/reports/filters/ho-so', { status: 'CHO_KT_L1' }, 'kt01');

    expect((await rget('/reports/filters/ho-so', 'tdv01')).body.filter.status).toBe('NHAP');
    expect((await rget('/reports/filters/bao-cao', 'tdv01')).body.filter.status).toBe('DA_XOA');
    expect((await rget('/reports/filters/ho-so', 'kt01')).body.filter.status).toBe('CHO_KT_L1');
  });

  it('tên màn hình lạ bị từ chối chứ không sinh khoá Redis tuỳ ý', async () => {
    const r = await rget('/reports/filters/../../etc');
    expect([400, 404]).toContain(r.status);
  });
});

// =============================================================================
// RPT-06 — lọc theo MÃ chứ không theo TÊN
//
// Test cũ dựng lên từ danh mục tỉnh/thành: đổi tên tỉnh rồi kiểm bộ lọc cũ vẫn
// ra đúng hồ sơ. Cả danh mục ấy lẫn tiêu chí lọc theo nó đã đi ở `0026`, nên
// không còn cặp mã/tên nào trong read-model để dựng lại phép thử này. Luật
// CAT-16 (khoá chính là MÃ) vẫn còn hiệu lực và vẫn được kiểm — ở `catalog.test`
// cho nhóm sản phẩm và quy định chiết khấu.
// =============================================================================

// =============================================================================
// RPT-09 — phạm vi áp TRƯỚC bộ lọc
// =============================================================================

describe('RPT-09 tdv01 dùng bộ lọc rộng nhất có thể', () => {
  it('vẫn chỉ thấy hồ sơ trong phạm vi của mình', async () => {
    const mine = await draft({ who: 'tdv01' });
    const theirs = await draft({ who: 'tdv03' });

    const r = await rget('/reports/policies?limit=200');
    const ids = r.body.items.map((x: { policyId: string }) => x.policyId);
    expect(ids).toContain(mine.id);
    expect(ids).not.toContain(theirs.id);
  });

  it('gõ thẳng id của TDV ngoài phạm vi thì kết quả RỖNG, không phải mở rộng', async () => {
    const theirs = await draft({ who: 'tdv03' });
    const r = await rget(`/reports/policies?tdvUserId=${userId['tdv03']}&limit=200`, 'tdv01');
    expect(r.status).toBe(200);
    expect(r.body.items.map((x: { policyId: string }) => x.policyId)).not.toContain(theirs.id);
    expect(r.body.items).toEqual([]);
  });

  it('báo cáo tổng hợp cũng áp phạm vi, không chỉ danh sách', async () => {
    await draft({ who: 'tdv03' });
    const mineTotal = (await rget('/reports/policies/count', 'tdv01')).body.total;
    // `bld01` thay `sa01` (`0031`): Sale Admin không còn "đứng trên cả cây" —
    // họ thấy đúng những hồ sơ được giao. Vai trò duy nhất còn thấy toàn bộ là
    // Ban lãnh đạo, và đó chính là thứ ca này cần để so "rộng hơn".
    const bldTotal = (await rget('/reports/policies/count', 'bld01')).body.total;
    const progress = (await rget('/reports/progress', 'tdv01')).body;

    expect(bldTotal).toBeGreaterThan(mineTotal);
    expect(progress.total).toBe(mineTotal);
  });
});

// =============================================================================
// RPT-10, RPT-11, RPT-12 — ba báo cáo
// =============================================================================

describe('RPT-10 báo cáo tiến độ', () => {
  it('khớp với số đếm truy vấn trực tiếp trên bảng hồ sơ', async () => {
    const a = await draft();
    const b = await draft();
    expect((await act(b.id, 'SUBMIT', 'tdv01')).status).toBe(200);
    await flushSync([a.id, b.id]);

    // `bld01`: ca này đối chiếu read-model với NGUỒN trên TOÀN BỘ bảng, nên
    // người đọc phải là vai trò thấy toàn bộ (`0031`).
    const rep = (await rget('/reports/progress', 'bld01')).body;

    // Đối chiếu với NGUỒN, không với chính read-model: mục đích của RPT-10 là
    // phát hiện lúc hai bên lệch nhau.
    const src = await withAdminDb(async (c) => {
      const r = await c.query<{ status: string; n: string }>(
        `SELECT p.status::text, count(*)::text AS n
           FROM pol.policy p
          WHERE p.id IN (SELECT policy_id FROM rpt.policy_row)
          GROUP BY p.status`,
      );
      return Object.fromEntries(r.rows.map((x) => [x.status, Number(x.n)]));
    });

    for (const [status, count] of Object.entries(src)) {
      expect(rep.byStatus[status] ?? 0, `trạng thái ${status}`).toBe(count);
    }
    expect(rep.byPendingStep['B4_TBP_DUYET']).toBeGreaterThanOrEqual(1);
    expect(rep.byHandler.some((h: { userId: string }) => h.userId === userId['tdv01'])).toBe(true);
  });
});

describe('RPT-11 báo cáo tỷ lệ hồ sơ bị trả lại', () => {
  it('đếm hồ sơ BỊ TRẢ LẠI, và không đếm hồ sơ đi thẳng', async () => {
    const returned = await draft();
    expect((await act(returned.id, 'SUBMIT', 'tdv01')).status).toBe(200);
    expect((await act(returned.id, 'TBP_RETURN', 'tbp01', { reason: 'Thiếu hồ sơ pháp lý' })).status).toBe(200);

    const clean = await draft();
    expect((await act(clean.id, 'SUBMIT', 'tdv01')).status).toBe(200);
    await flushSync([returned.id, clean.id]);

    const r = (await rget('/reports/return-rate', 'bld01')).body;
    expect(r.returned).toBeGreaterThanOrEqual(1);
    expect(r.returnedOrRejected).toBeGreaterThanOrEqual(r.returned);
    expect(r.rate).toBeGreaterThan(0);
  });

  it('`0155` ô `rejected` vẫn còn trong báo cáo, nhưng không hồ sơ MỚI nào vào được', async () => {
    /*
     * Bỏ trạng thái *Từ chối* KHÔNG gỡ ô `rejected` khỏi báo cáo này, và đó là
     * chủ ý: cột `rejected_at` giữ mốc của những hồ sơ bị từ chối TRƯỚC 29/08,
     * và một báo cáo lịch sử thôi đếm chúng là một báo cáo tự sửa quá khứ.
     *
     * Cái phải khẳng định là chiều còn lại: từ hôm nay **không có đường nào**
     * đặt `rejected_at`, nên con số ấy đứng yên. Hồ sơ mới bị trả lại rồi bị xoá
     * cũng không làm nó nhúc nhích.
     */
    const truoc = (await rget('/reports/return-rate', 'bld01')).body;

    const d = await draft();
    expect((await act(d.id, 'SUBMIT', 'tdv01')).status).toBe(200);
    expect((await act(d.id, 'TBP_RETURN', 'tbp01', { reason: 'Chiết khấu vượt trần' })).status).toBe(200);
    await flushSync([d.id]);

    const sau = (await rget('/reports/return-rate', 'bld01')).body;
    expect(sau.rejected, 'không đường nào đặt rejected_at nữa').toBe(truoc.rejected);
    expect(Number(sau.returned)).toBeGreaterThan(Number(truoc.returned));
  });

  it('`0039` người lập XOÁ hồ sơ bị trả lại thì con số KHÔNG đổi', async () => {
    /*
     * Chỗ dễ hỏng nhất của `0039`, và hỏng theo hướng đẹp lên.
     *
     * TDV bỏ được hồ sơ đã bị trả lại khỏi thẻ đếm của mình, và hồ sơ chuyển
     * `DA_XOA`. Nếu báo cáo đếm theo TRẠNG THÁI thì mỗi lần dọn màn hình là một
     * lần tỷ lệ trả lại của chính người đó tụt xuống — một chỉ số tự bào mòn, mà
     * không ai nhìn ra vì nó chỉ nhỏ đi.
     *
     * Nên báo cáo đếm theo `returned_at`: một mốc ĐÃ XẢY RA, không đảo được.
     *
     * `0155` không đổi bất biến này, chỉ đổi đường đi tới nó: trước là hồ sơ bị
     * TỪ CHỐI, giờ là hồ sơ bị TRẢ LẠI. Bất biến quan trọng hơn cái cớ.
     */
    const bịTrả = await draft();
    expect((await act(bịTrả.id, 'SUBMIT', 'tdv01')).status).toBe(200);
    expect(
      (await act(bịTrả.id, 'TBP_RETURN', 'tbp01', { reason: 'Chiết khấu vượt trần' })).status,
    ).toBe(200);
    await flushSync([bịTrả.id]);

    const truoc = (await rget('/reports/return-rate', 'bld01')).body;

    // Người lập bỏ nó đi.
    expect((await pdel(`/policies/${bịTrả.id}`, 'tdv01')).status).toBe(204);
    await flushSync([bịTrả.id]);
    expect((await rptRow(bịTrả.id))?.['status']).toBe('DA_XOA');

    const sau = (await rget('/reports/return-rate', 'bld01')).body;
    expect(sau.returned, 'xoá khỏi màn hình không được xoá khỏi báo cáo').toBe(truoc.returned);
    expect(sau.returnedOrRejected).toBe(truoc.returnedOrRejected);
    expect(sau.rate).toBe(truoc.rate);
  });
});

describe('RPT-12 báo cáo SLA khi dữ liệu có bản ghi LEGACY', () => {
  it('loại trừ nhóm LEGACY khỏi thống kê', async () => {
    const normal = await draft();
    expect((await act(normal.id, 'SUBMIT', 'tdv01')).status).toBe(200);
    await flushSync([normal.id]);

    const legacy = await draft();
    expect((await act(legacy.id, 'SUBMIT', 'tdv01')).status).toBe(200);
    await flushSync([legacy.id]);
    // Đánh dấu là dữ liệu CSBH cũ nhập từ Excel rồi đồng bộ lại.
    await withAdminDb(async (c) => {
      await c.query(`UPDATE pol.policy SET source = 'LEGACY' WHERE id = $1`, [legacy.id]);
    });
    expect(await sync.refreshPolicy(legacy.id)).toBe('synced');
    expect((await rptRow(legacy.id))?.['source']).toBe('LEGACY');

    const r = (await rget('/reports/sla', 'bld01')).body;
    expect(r.excludedLegacy).toBeGreaterThanOrEqual(1);

    // Chứng minh trực tiếp: đếm số hồ sơ đang chờ trong read-model, trừ LEGACY.
    const counted = await withAdminDb(async (c) => {
      const q = await c.query<{ n: string }>(
        `SELECT count(*)::text AS n FROM rpt.policy_row
          WHERE sla_due_at IS NOT NULL AND source <> 'LEGACY'`,
      );
      return Number(q.rows[0]!.n);
    });
    expect(r.waiting).toBe(counted);
  });
});

// =============================================================================
// RPT-13 — phân trang ổn định
// =============================================================================

describe('RPT-13 sang trang trong lúc có hồ sơ mới được tạo', () => {
  it('không lặp và không bỏ sót bản ghi', async () => {
    const made: string[] = [];
    for (let i = 0; i < 5; i++) made.push((await draft()).id);

    const page1 = await rget('/reports/policies?limit=2');
    expect(page1.status).toBe(200);
    expect(page1.body.items).toHaveLength(2);
    expect(page1.body.hasMore).toBe(true);
    const seen = page1.body.items.map((x: { policyId: string }) => x.policyId) as string[];

    // Hồ sơ mới chèn vào ĐẦU danh sách, đúng lúc người dùng đang xem trang 1.
    // Với OFFSET thì trang 2 sẽ lặp lại dòng cuối của trang 1 và bỏ mất một dòng.
    const intruder = await draft();

    const page2 = await rget(
      `/reports/policies?limit=2&cursor=${encodeURIComponent(page1.body.nextCursor)}`,
    );
    const p2 = page2.body.items.map((x: { policyId: string }) => x.policyId) as string[];
    const page3 = await rget(
      `/reports/policies?limit=2&cursor=${encodeURIComponent(page2.body.nextCursor)}`,
    );
    const p3 = page3.body.items.map((x: { policyId: string }) => x.policyId) as string[];

    const all = [...seen, ...p2, ...p3];
    expect(new Set(all).size, 'có bản ghi lặp giữa các trang').toBe(all.length);
    // Bốn hồ sơ mới nhất (trong năm hồ sơ vừa tạo) phải xuất hiện đủ trong ba trang.
    for (const id of made.slice(1)) expect(all, `bỏ sót ${id}`).toContain(id);
    // Hồ sơ chen ngang KHÔNG lọt vào các trang sau — con trỏ neo vào dữ liệu.
    expect(all).not.toContain(intruder.id);
  });

  it('con trỏ hỏng bị từ chối với thông báo dùng được', async () => {
    const r = await rget('/reports/policies?cursor=khong-phai-con-tro');
    expect(r.status).toBe(400);
    expect(r.body.field).toBe('cursor');
  });
});

// =============================================================================
// RPT-07, RPT-08 — xuất Excel
// =============================================================================

async function waitExport(jobId: string, who = 'tdv01', timeoutMs = 10_000) {
  const until = Date.now() + timeoutMs;
  for (;;) {
    const r = await rget(`/reports/exports/${jobId}`, who);
    if (r.body.status === 'XONG' || r.body.status === 'LOI') return r.body;
    if (Date.now() >= until) throw new Error(`việc xuất ${jobId} chưa xong sau ${timeoutMs}ms`);
    await new Promise((x) => setTimeout(x, 50));
  }
}

/** Xuất theo một bộ lọc rồi mở bảng tính ra — ba ca `0078`/`0080` đều cần. */
const xuatRoiDoc = async (loc: Record<string, string>) => {
  const req = await rpost('/reports/exports', loc);
  const done = await waitExport(req.body.jobId);
  expect(done.status, `xuất hỏng: ${done.error}`).toBe('XONG');
  const file = await (await http(reporting))
    .get(`/reports/exports/${req.body.jobId}/file`)
    .set('Authorization', `Bearer ${tok['tdv01']}`)
    .buffer(true)
    .parse((res, cb) => {
      const chunks: Buffer[] = [];
      res.on('data', (c: Buffer) => chunks.push(c));
      res.on('end', () => cb(null, Buffer.concat(chunks)));
    });
  return readSheet(file.body as Buffer);
};

const readSheet = async (buf: Buffer) => {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf as unknown as ArrayBuffer);
  return wb.worksheets[0]!;
};

describe('RPT-07 xuất Excel khi đang áp bộ lọc', () => {
  it('file chứa đúng tập đã lọc, đúng thứ tự cột, tiền là SỐ chứ không phải chuỗi', async () => {
    // Lọc theo MÃ KHÁCH HÀNG: `draft()` sinh mã duy nhất cho mỗi hồ sơ, nên nó
    // khoanh đúng một dòng — vai trò mà mã số thuế giữ trước `0077`.
    const wanted = await draft({ name: 'Nhà thuốc Thiên Ân' });
    await draft({ name: 'Không nằm trong bộ lọc' });

    const req = await rpost('/reports/exports', { customerCode: wanted.customerCode });
    expect(req.status).toBe(202);
    const done = await waitExport(req.body.jobId);
    expect(done.status).toBe('XONG');
    expect(done.rowCount).toBe(1);

    const file = await (await http(reporting))
      .get(`/reports/exports/${req.body.jobId}/file`)
      .set('Authorization', `Bearer ${tok['tdv01']}`)
      .buffer(true)
      .parse((res, cb) => {
        const chunks: Buffer[] = [];
        res.on('data', (c: Buffer) => chunks.push(c));
        res.on('end', () => cb(null, Buffer.concat(chunks)));
      });
    expect(file.status).toBe(200);

    const ws = await readSheet(file.body as Buffer);

    // Thứ tự cột là hợp đồng với người dùng: họ dựng công thức tham chiếu cột E.
    const header = (ws.getRow(1).values as unknown[]).slice(1).map(String);
    expect(header).toEqual(COLUMNS.map((c) => c.header));

    expect(ws.rowCount).toBe(2);
    const row = ws.getRow(2);
    const codeCol = COLUMNS.findIndex((c) => c.key === 'customerCode') + 1;
    expect(String(row.getCell(codeCol).value)).toBe(wanted.customerCode);

    // Tiền: ô phải là số và có định dạng phân cách nghìn. Ghi "87.000 đ" thì file
    // mở ra vẫn đẹp nhưng không cộng được — đúng thứ người ta xuất Excel để làm.
    const netCol = COLUMNS.findIndex((c) => c.key === 'netPrice') + 1;
    const netCell = row.getCell(netCol);
    expect(typeof netCell.value).toBe('number');
    expect(netCell.value).toBe(87_000);
    expect(ws.getColumn(netCol).numFmt).toBe('#,##0');

    // Ngày: phải là Date, không phải chuỗi — chuỗi thì tháng 12 sắp trước tháng 2.
    const createdCol = COLUMNS.findIndex((c) => c.key === 'createdAt') + 1;
    expect(row.getCell(createdCol).value).toBeInstanceOf(Date);
  });

  it('`0077` số dòng trong file KHỚP con số màn hình đang hiện', async () => {
    /*
     * Bất biến đáng giá nhất của `0077`, và là lý do nút xuất chuyển sang màn
     * hình Hồ sơ: người dùng đọc "27 hồ sơ khớp điều kiện", bấm xuất, rồi mở
     * file ra và ĐẾM. Hai con số ấy phải là một.
     *
     * Chúng có thể lệch rất dễ: `count` và việc xuất là hai đường khác nhau, hai
     * lần chốt phạm vi khác nhau, và cùng đọc một bộ lọc do người dùng gửi. Chỉ
     * cần một bên quên `cleanFilter` hoặc hiểu khác một chuỗi nhiều giá trị là
     * lệch — mà không có gì báo, chỉ có một file thiếu vài dòng.
     */
    /*
     * `0080` đổi nghĩa của phép so này, và đổi theo hướng khiến nó DỄ XANH GIẢ.
     *
     * Trước đó mỗi hồ sơ là một dòng, nên `rowCount === count` là bất biến
     * thẳng. Nay mỗi SẢN PHẨM là một dòng — hai con số khác nhau, và chúng chỉ
     * tình cờ bằng nhau khi mọi hồ sơ đều có đúng một mặt hàng. Hồ sơ mẫu vốn
     * đúng như thế, nên ca cũ vẫn xanh mà không còn kiểm gì cả.
     *
     * Nên dựng một hồ sơ HAI dòng, và tách bất biến làm hai vế:
     *   - file phủ ĐÚNG tập hồ sơ mà màn hình đang đếm — không thừa, không thiếu;
     *   - số dòng file bằng tổng số dòng sản phẩm.
     */
    const a = await draft({ who: 'tdv01', groupCode: groupB, themSanPham: 'Nutricare Bo Sung' });
    const b = await draft({ who: 'tdv01', groupCode: groupB });
    await draft({ who: 'tdv01', groupCode: groupA });

    const loc = { productGroupCode: groupB, customerCode: `${a.customerCode},${b.customerCode}` };
    const qs = new URLSearchParams(loc).toString();

    const dem = await rget(`/reports/policies/count?${qs}`);
    expect(dem.status).toBe(200);
    expect(dem.body.total, 'hai hồ sơ khớp bộ lọc').toBe(2);

    const req = await rpost('/reports/exports', loc);
    expect(req.status).toBe(202);
    const done = await waitExport(req.body.jobId);
    expect(done.status).toBe('XONG');

    // 2 dòng của hồ sơ `a` + 1 dòng của hồ sơ `b`.
    expect(done.rowCount, 'số dòng file phải bằng tổng số dòng sản phẩm').toBe(3);
    expect(done.rowCount).toBeGreaterThan(dem.body.total);

    const ws = await xuatRoiDoc(loc);
    const cotMa = COLUMNS.findIndex((c) => c.key === 'code') + 1;
    const ma = new Set<string>();
    for (let i = 2; i <= ws.rowCount; i++) ma.add(String(ws.getRow(i).getCell(cotMa).value));
    expect(ma.size, 'file phủ đúng số hồ sơ màn hình đang đếm').toBe(dem.body.total);
  });

  it('`0078` tên file là `CSBH_<ngày giờ>.xlsx`, theo GIỜ VIỆT NAM', async () => {
    /*
     * Múi giờ là chỗ duy nhất đáng kiểm ở đây, và nó sai một cách im lặng:
     * `toISOString()` là UTC, lệch 7 tiếng, nên file xuất lúc 6 giờ sáng mang
     * tên `23…` của NGÀY HÔM TRƯỚC. Không ai báo lỗi — người ta chỉ thấy thư mục
     * tải về sắp lộn xộn.
     *
     * Chọn đúng một mốc nằm ở hai phía của ranh giới ngày để bắt được: 2026-08-21
     * lúc 17:30 UTC là 2026-08-22 lúc 00:30 giờ Việt Nam.
     */
    expect(tenTepXuat(new Date('2026-08-21T17:30:45Z'))).toBe('CSBH_20260822_003045.xlsx');
    // Và một mốc giữa ngày, để chắc phần giờ không bị lệch theo hướng ngược lại.
    expect(tenTepXuat(new Date('2026-08-21T03:05:09Z'))).toBe('CSBH_20260821_100509.xlsx');
  });

  it('`0078` file thật mang đúng tên ấy, và tên đi ra tới header tải về', async () => {
    const truoc = new Date();
    await draft();
    const req = await rpost('/reports/exports', {});
    const done = await waitExport(req.body.jobId);
    expect(done.status).toBe('XONG');

    // Tên khớp KHUÔN, không khớp một chuỗi cứng: giây trôi giữa lúc dựng và lúc
    // kiểm, nên so bằng nhau là một ca đỏ ngẫu nhiên chờ ngày xảy ra.
    expect(done.fileName).toMatch(/^CSBH_\d{8}_\d{6}\.xlsx$/);

    // Nằm trong khoảng thời gian của phép thử — đủ chặt để bắt lệch múi giờ
    // (7 tiếng), đủ lỏng để không quan tâm mất mấy giây dựng file.
    const nay = tenTepXuat(truoc).slice(0, 14);
    expect(String(done.fileName).slice(0, 14)).toBe(nay);

    const file = await (await http(reporting))
      .get(`/reports/exports/${req.body.jobId}/file`)
      .set('Authorization', `Bearer ${tok['tdv01']}`);
    /*
     * `taiVe()` ở giao diện đọc đúng header này để đặt tên file tải xuống.
     *
     * Cả HAI dạng phải mang cùng một tên (`0079`). Bản trước để dạng lùi là
     * `export.xlsx` cố định, và biểu thức đọc header ở giao diện khớp lần đầu
     * tiên — tức là luôn luôn bản lùi. Mọi file rơi xuống máy với tên
     * `export.xlsx`, còn tên thật nằm ngay đó trong cùng một dòng header.
     */
    expect(file.headers['content-disposition']).toContain(encodeURIComponent(done.fileName));
    expect(file.headers['content-disposition']).toContain(`filename="${done.fileName}"`);
    expect(file.headers['content-disposition'], 'tên chung chung đã quay lại').not.toContain(
      'export.xlsx',
    );
  });

  it('`0080` MỖI SẢN PHẨM một DÒNG riêng, cột hồ sơ lặp lại', async () => {
    /*
     * `0078` gộp tên các mặt hàng vào một ô. Đọc được, nhưng không lọc được,
     * không cộng được, không dựng được pivot — mà đó mới là việc người ta xuất
     * Excel để làm.
     */
    const a = 'Nutricare Dong Mot';
    const b = 'Nutricare Dong Hai';
    const d = await draft({ productName: a, themSanPham: b });

    const ws = await xuatRoiDoc({ customerCode: d.customerCode });
    const o = (dong: number, khoa: string) =>
      String(ws.getRow(dong).getCell(COLUMNS.findIndex((c) => c.key === khoa) + 1).value ?? '');

    // MỘT hồ sơ, HAI sản phẩm → hai dòng dữ liệu (cộng dòng tiêu đề).
    expect(ws.rowCount).toBe(3);
    expect([o(2, 'productName'), o(3, 'productName')].sort()).toEqual([b, a].sort());

    // Cột của HỒ SƠ lặp lại y nguyên trên cả hai dòng — đó là cái giá của bảng
    // phẳng, và người dùng phải đọc được nó ở mọi dòng.
    expect(o(2, 'code')).toBe(o(3, 'code'));
    expect(o(2, 'customerCode')).toBe(d.customerCode);

    // Con số THEO DÒNG thì khác nhau ở từng dòng.
    expect(o(2, 'netPrice')).not.toBe(o(3, 'netPrice'));

    /*
     * `0081` — KHÔNG còn cột tổng nào của hồ sơ cộng được.
     *
     * *Số dòng sản phẩm* và *Tổng giá thu về* lặp lại y nguyên trên mọi dòng của
     * một hồ sơ, nên cộng cả cột là cộng thừa gấp mấy lần. `0080` phải viết một
     * đoạn chú thích để cảnh báo; gỡ hai cột đi thì cái bẫy biến mất.
     *
     * `0279` — *Chiết khấu cao nhất* và *Nhóm sản phẩm* (cấp hồ sơ) cũng gỡ: khối
     * dòng đã có hai con số của riêng từng dòng.
     */
    for (const bo of ['totalNet', 'lineCount', 'maxDiscount', 'productGroupCodes']) {
      expect(COLUMNS.map((c) => c.key), `cột ${bo} vẫn còn`).not.toContain(bo);
    }
    expect(COLUMNS.map((c) => c.key)).toContain('groupCode');
    expect(COLUMNS.map((c) => c.key)).toContain('discountRate');

    // Khối dòng sản phẩm đứng SAU mọi cột hồ sơ có từ trước: thứ tự cột là hợp đồng với người dùng.
    const dau = COLUMNS.findIndex((c) => c.key === 'productCode');
    expect(dau).toBeGreaterThan(0);
    expect(COLUMNS.slice(dau).map((c) => c.key)).toContain('overThreshold');
    /*
     * `0295` — *Tỉnh/Thành phố* THÊM VÀO CUỐI, sau *Vượt ngưỡng*, đúng luật "chỉ được thêm vào cuối" ở đầu
     * `sheet.ts`. Mọi cột có từ trước giữ nguyên vị trí — công thức người dùng trỏ vào cột nào vẫn đọc đúng
     * cột ấy. Ca này từng ghim `overThreshold` là cột cuối; nay ghim cả hai vị trí.
     */
    expect(COLUMNS[COLUMNS.length - 2]!.key).toBe('overThreshold');
    expect(COLUMNS[COLUMNS.length - 1]!.key).toBe('province');
    expect(COLUMNS[COLUMNS.length - 1]!.header).toBe('Tỉnh/Thành phố');
  });

  it('`0295` file Excel mang tỉnh của địa chỉ đăng ký, và xuất theo bộ lọc tỉnh', async () => {
    const d = await draft({ province: 'Bình Dương' });
    const ws = await xuatRoiDoc({ customerCode: d.customerCode, province: 'Bình Dương' });
    expect(ws.rowCount).toBe(2);
    const o = (khoa: string) =>
      ws.getRow(2).getCell(COLUMNS.findIndex((c) => c.key === khoa) + 1).value;
    expect(o('province')).toBe('Bình Dương');
    expect(String(o('customerCode'))).toBe(d.customerCode);

    // Tỉnh khác: hồ sơ không lọt vào file.
    const khac = await xuatRoiDoc({ customerCode: d.customerCode, province: 'Đồng Nai' });
    expect(khac.rowCount).toBe(1);
  });

  it('`0080` hồ sơ CHƯA CÓ sản phẩm nào vẫn có mặt, cột sản phẩm để trống', async () => {
    /*
     * `LEFT JOIN` chứ không `JOIN`. Hồ sơ Nháp vừa lập chưa có dòng nào; phép
     * nối thường làm nó biến mất khỏi file — và một hồ sơ biến mất khỏi báo cáo
     * là kiểu sai không ai đi tìm, vì người dùng chỉ thấy con số nhỏ hơn mình
     * tưởng và không có gì nói vì sao.
     */
    const cus = await makeCustomer({});
    const r = await ppost('/policies', { customerId: cus.id, lines: [] }, 'tdv01');
    expect(r.status).toBe(201);
    await flushSync([r.body.id]);

    const ws = await xuatRoiDoc({ customerCode: cus.code });
    const o = (khoa: string) =>
      ws.getRow(2).getCell(COLUMNS.findIndex((c) => c.key === khoa) + 1).value;
    expect(ws.rowCount, 'hồ sơ rỗng biến mất khỏi file').toBe(2);
    expect(String(o('customerCode'))).toBe(cus.code);
    expect(o('productName'), 'phải để TRỐNG, không phải chuỗi rỗng hay số 0').toBeNull();
    expect(o('netPrice')).toBeNull();
  });

  it('người khác không tải được file của mình, kể cả cấp trên', async () => {
    const req = await rpost('/reports/exports', {}, 'tdv01');
    await waitExport(req.body.jobId);
    const stolen = await rget(`/reports/exports/${req.body.jobId}`, 'sa01');
    expect(stolen.status).toBe(403);
  });
});

describe('RPT-08 xuất Excel 5.000 dòng', () => {
  it('chạy nền, trả link tải, dưới 10 giây, không chặn request khác', async () => {
    // Nhân bản 5000 dòng thẳng vào read-model. Lập 5000 hồ sơ qua API mất hàng
    // chục phút và không kiểm thêm được gì: thứ đang được kiểm là ĐƯỜNG XUẤT
    // FILE, không phải đường lập hồ sơ.
    const seed = await draft({ name: 'Khách hàng nền tải' });
    await withAdminDb(async (c) => {
      await c.query(
        `INSERT INTO rpt.policy_row (
           policy_id, code, version_no, status, source, created_at,
           customer_id, customer_code, customer_name, customer_name_norm,
           registered_address, address_norm, tdv_user_id, tdv_name,
           product_codes, product_names, product_names_norm, product_group_codes,
           line_count, total_net, max_discount, applied_date, src_row_version)
         SELECT gen_random_uuid(), 'ZZBULK-' || g, 1, 'NHAP', 'NORMAL',
                now() - (g || ' seconds')::interval,
                customer_id, 'ZZBULK-KH-' || g, 'Khách hàng số ' || g,
                'khach hang so ' || g, 'Số ' || g || ' Trần Hưng Đạo',
                'so ' || g || ' tran hung dao', tdv_user_id, tdv_name,
                product_codes, product_names, product_names_norm, product_group_codes,
                1, 87000, 13.00, current_date, 1
           FROM rpt.policy_row, generate_series(1, 5000) g
          WHERE policy_id = $1`,
        [seed.id],
      );
    });

    const t0 = Date.now();
    const req = await rpost('/reports/exports', { customerName: 'khach hang so' });
    const elapsedRequest = Date.now() - t0;
    expect(req.status).toBe(202);
    // Yêu cầu trả về NGAY: việc dựng file chưa hề bắt đầu xong.
    expect(elapsedRequest).toBeLessThan(2_000);

    // Trong lúc file đang dựng, request khác vẫn được phục vụ.
    const during = await rget('/healthz');
    expect(during.status).toBe(200);

    const done = await waitExport(req.body.jobId, 'tdv01', 10_000);
    expect(done.status).toBe('XONG');
    expect(done.rowCount).toBe(5000);
    expect(done.downloadUrl).toBe(`/reports/exports/${req.body.jobId}/file`);
    expect(Date.now() - t0).toBeLessThan(10_000);

    await withAdminDb(async (c) => {
      await c.query(`DELETE FROM rpt.policy_row WHERE code LIKE 'ZZBULK-%'`);
    });
  }, 60_000);
});

// =============================================================================
// Đồng bộ read-model — giao lại, xoá, đổi khách hàng
// =============================================================================

describe('Read-model đồng bộ đúng khi sự kiện giao lại hoặc hồ sơ biến mất', () => {
  it('đồng bộ hai lần cùng một hồ sơ cho ra đúng một dòng (INT-03)', async () => {
    const d = await draft();
    expect(await sync.refreshPolicy(d.id)).toBe('synced');
    expect(await sync.refreshPolicy(d.id)).toBe('synced');
    const rows = await withAdminDb(async (c) => {
      const r = await c.query(`SELECT 1 FROM rpt.policy_row WHERE policy_id = $1`, [d.id]);
      return r.rowCount;
    });
    expect(rows).toBe(1);
  });

  it('xoá hồ sơ Nháp thì dòng read-model biến mất theo', async () => {
    const d = await draft();
    expect(await rptRow(d.id)).toBeDefined();

    const del = await (await http(policy))
      .delete(`/policies/${d.id}`)
      .set('Authorization', `Bearer ${tok['tdv01']}`);
    expect(del.status).toBe(204);

    await outbox.pumpOnce();
    const until = Date.now() + 10_000;
    while ((await rptRow(d.id)) !== undefined && Date.now() < until) {
      await new Promise((r) => setTimeout(r, 50));
    }
    expect(await rptRow(d.id)).toBeUndefined();
  });

  it('đổi địa chỉ khách hàng thì mọi hồ sơ của khách đó lọc lại được ngay', async () => {
    const d = await draft({ address: 'Số 1 Bà Triệu, Hà Nội', province: 'Hà Nội' });
    const row = await rptRow(d.id);
    const customerId = row!['customer_id'] as string;

    // `0322` — số nhà sửa ở ĐKKD (sự kiện `dkkd.changed`), tỉnh ở khách (`customer.changed`): read-model nghe CẢ HAI.
    const patch = await suaKhachVaDkkd(customer, tok['tdv01']!, customerId, {
      streetWard: 'Số 99 Lý Thường Kiệt',
      province: 'Hải Phòng',
    });
    expect(patch.status).toBe(200);

    await cusOutbox.pumpOnce();
    const until = Date.now() + 10_000;
    let addr = '';
    while (Date.now() < until) {
      addr = String((await rptRow(d.id))?.['address_norm'] ?? '');
      if (addr.includes('ly thuong kiet')) break;
      await new Promise((r) => setTimeout(r, 50));
    }
    expect(addr).toContain('ly thuong kiet');

    /*
     * `0295` — lọc THẬT theo tỉnh mới. Tới `0294` dòng này gọi `address=hai%20phong`, mà khoá `address` đã
     * gỡ ở `0077`: `cleanFilter` bỏ qua khoá lạ, nên phép "lọc" ấy không lọc gì và ca này xanh với mọi
     * read-model. Giờ có tiêu chí thật để hỏi, và hỏi cả chiều ngược: tỉnh CŨ thôi khớp.
     */
    expect((await rptRow(d.id))!['province']).toBe('Hải Phòng');
    const moi = await rget(`/reports/policies?province=${encodeURIComponent('Hải Phòng')}&limit=200`);
    expect(moi.body.items.map((x: { policyId: string }) => x.policyId)).toContain(d.id);
    const cu = await rget(`/reports/policies?province=${encodeURIComponent('Hà Nội')}&limit=200`);
    expect(cu.body.items.map((x: { policyId: string }) => x.policyId)).not.toContain(d.id);
  });

  it('B10 `0323` sửa ĐKKD DÙNG CHUNG → read-model của hồ sơ thuộc CẢ HAI TDV đổi theo', async () => {
    const d1 = await draft();
    const kh1 = (await rptRow(d1.id))!['customer_id'] as string;
    const dkkdId = await withAdminDb(async (c) =>
      (await c.query<{ dkkd_id: string }>(`SELECT dkkd_id FROM cus.customer WHERE id = $1`, [kh1])).rows[0]!.dkkd_id,
    );
    // Khách thứ hai — của tdv02 — gắn CÙNG ĐKKD, có hồ sơ riêng.
    const kh2 = await (await http(customer))
      .post('/customers')
      .set('Authorization', `Bearer ${tok['tdv02']}`)
      .send({ code: uniq('KH'), customerType: 1, province: 'Hà Nội', nguoiPhuTrachMaHang: 'Người B', coSoYTe: 'Điểm B', dkkd: { id: dkkdId } });
    expect(kh2.status, JSON.stringify(kh2.body)).toBe(201);
    const sp = await makeProduct('Nutricare Gold B10', groupA);
    const p2 = await ppost('/policies', { customerId: kh2.body.id, lines: [{ productId: sp, wholesalePrice: '90000', cpbh: ['3000'] }] }, 'tdv02');
    expect(p2.status, JSON.stringify(p2.body)).toBe(201);
    await flushSync([p2.body.id]);

    const mstMoi = mstDuyNhat();
    const sua = await suaKhachVaDkkd(customer, tok['tdv01']!, kh1, { idNumber: mstMoi });
    expect(sua.status, JSON.stringify(sua.body)).toBe(200);
    await cusOutbox.pumpOnce();
    const until = Date.now() + 10_000;
    let mst: string[] = [];
    while (Date.now() < until) {
      mst = [String((await rptRow(d1.id))?.['tax_id']), String((await rptRow(p2.body.id))?.['tax_id'])];
      if (mst.every((x) => x === mstMoi)) break;
      await new Promise((r) => setTimeout(r, 50));
    }
    expect(mst).toEqual([mstMoi, mstMoi]);
  });

  it('F1 `0324` read-model mang TÊN HIỂN THỊ; sửa ĐKKD hoặc tên cơ sở y tế thì đổi theo', async () => {
    const d = await draft({ name: 'Hộ kinh doanh Tên Hiển Thị' });
    const r0 = await rptRow(d.id);
    expect(r0!['customer_name']).toBe('Hộ kinh doanh Tên Hiển Thị (Người phụ trách - Cơ sở y tế)');
    const kh = r0!['customer_id'] as string;
    expect((await suaKhachVaDkkd(customer, tok['tdv01']!, kh, { name: 'HKD Đổi Tên', coSoYTe: 'Cơ sở Mới' })).status).toBe(200);
    await cusOutbox.pumpOnce();
    const until = Date.now() + 10_000;
    let ten = '';
    while (Date.now() < until) {
      ten = String((await rptRow(d.id))?.['customer_name'] ?? '');
      if (ten === 'HKD Đổi Tên (Người phụ trách - Cơ sở Mới)') break;
      await new Promise((r) => setTimeout(r, 50));
    }
    expect(ten).toBe('HKD Đổi Tên (Người phụ trách - Cơ sở Mới)');
  });

  it('`0295` migration `0137` chép tỉnh cho dòng read-model CŨ, không cần đồng bộ lại', async () => {
    /*
     * Dòng đồng bộ trước `0137` không có tỉnh (cột mới mặc định rỗng). Migration chép thẳng từ
     * `cus.customer` — dựng lại cả read-model là một lượt đồng bộ dài. Ca này đưa một dòng về trạng thái
     * "trước `0137`" rồi chạy lại CHÍNH tệp migration (nó viết để chạy lại được).
     */
    const d = await draft({ province: 'Quảng Ninh' });
    const sql = readFileSync('db/migrations/0137_rpt_tinh_thanh.sql', 'utf8');
    await withAdminDb(async (c) => {
      await c.query(`UPDATE rpt.policy_row SET province = '' WHERE policy_id = $1`, [d.id]);
    });
    expect((await rptRow(d.id))!['province']).toBe('');
    await withAdminDb(async (c) => {
      await c.query(sql);
    });
    expect((await rptRow(d.id))!['province']).toBe('Quảng Ninh');
  });

  it('`0226` đổi MÃ khách hàng thì read-model và bộ lọc theo mã mới', async () => {
    /*
     * Tới `0225` mã không đổi được nên chưa ai kiểm đường này. Nó đi chung
     * đường với đổi địa chỉ (`customer.changed` → `refreshCustomer`), và ca này
     * canh cho cột `customer_code` không bị bỏ sót trong lượt làm mới ấy — nếu
     * sót thì danh sách hồ sơ và ô lọc *Mã khách hàng* nói mã cũ mãi.
     */
    const d = await draft();
    const row = await rptRow(d.id);
    const customerId = row!['customer_id'] as string;
    // Giữ tiền tố của mã cũ để bước dọn của tệp còn quét được.
    const moi = `${String(row!['customer_code'])}-MOI`;

    const r0 = await (await http(customer))
      .patch(`/customers/${customerId}`)
      .set('Authorization', `Bearer ${tok['tdv01']}`)
      .send({ code: moi });
    expect(r0.status, JSON.stringify(r0.body)).toBe(200);

    await cusOutbox.pumpOnce();
    const until = Date.now() + 10_000;
    let ma = '';
    while (Date.now() < until) {
      ma = String((await rptRow(d.id))?.['customer_code'] ?? '');
      if (ma === moi) break;
      await new Promise((r) => setTimeout(r, 50));
    }
    expect(ma).toBe(moi);

    const r = await rget(`/reports/policies?customerCode=${encodeURIComponent(moi)}&limit=200`);
    expect(r.body.items.map((x: { policyId: string }) => x.policyId)).toContain(d.id);
  });

  it('chuẩn hoá bỏ dấu xử lý đúng chữ đ — chỗ unaccent của Postgres làm sai', () => {
    expect(norm('Đà Nẵng')).toBe('da nang');
    expect(norm('đường Điện Biên Phủ')).toBe('duong dien bien phu');
    expect(norm('  NHÀ   THUỐC  ')).toBe('nha thuoc');
  });
});

/**
 * `0045` — hai thẻ của Sale Admin, và hồ sơ quá hạn không được biến mất.
 *
 * Cả nhóm này kiểm đúng MỘT tính chất, ở hai chỗ khác nhau của nó: **con số trên
 * thẻ và danh sách mà bấm vào thẻ mở ra phải là cùng một tập hồ sơ**. Lệch nhau
 * thì không có lỗi nào nổi lên — người dùng chỉ thấy một ô ghi 12 mở ra 9 dòng,
 * và tự nghi ngờ mình đếm sai.
 */
describe('`0093` ba mốc theo bước chép sang read-model', () => {
  it('kế toán nhận L1, Sale Admin bàn giao và lần xuất hợp đồng đều có mốc', async () => {
    /*
     * Trang *Thống kê* đếm hoạt động theo kỳ, và một hoạt động chỉ đếm được khi
     * có mốc neo nó vào một kỳ. Ba mốc này nằm sẵn ở `pol.policy` từ `0001` và
     * nguồn đã trả về từ P7b — chỉ read-model là chưa chép, nên tới `0092` ba
     * vai trò GIỮA luồng không có con số nào nói về việc của chính họ.
     *
     * Kiểm ở ĐÂY chứ không ở `thong-ke.test.ts`: ca kiểm bên ấy chèn dòng
     * read-model thẳng bằng SQL, nên nó không bao giờ thấy được `SyncService`
     * quên một cột.
     */
    const id = await activated();

    const row = await rptRow(id);
    expect(row?.['kt_l1_received_at'], 'B6 đã xong nên phải có mốc tiếp nhận L1').not.toBeNull();
    expect(row?.['sa_handover_at'], 'B9 đã xong nên phải có mốc bàn giao').not.toBeNull();

    // Hợp đồng chưa xuất thì mốc để trống — đó là câu trả lời đúng, và cũng là
    // chỗ mà chỉ số "đã có hiệu lực mà chưa có hợp đồng" sẽ đọc về sau.
    expect(row?.['contract_issued_at']).toBeNull();

    await withAdminDb(async (c) => {
      await c.query(`UPDATE pol.policy SET contract_issued_at = now(), row_version = row_version + 1
                      WHERE id = $1`, [id]);
    });
    await sync.refreshPolicy(id);
    expect((await rptRow(id))?.['contract_issued_at']).not.toBeNull();
  });
});

describe('`0094` chất lượng hồ sơ chép sang read-model', () => {
  it('đếm đúng số lần TBP trả lại, và số ngày TDV sửa xong', async () => {
    /*
     * Hai con số này suy từ `pol.policy_event` — bảng của service `policy`, mà
     * `csbh_rpt` không có quyền đọc (AD-02). Nên nguồn phải tính sẵn và trả về
     * qua `/internal/policies/:id`; ca kiểm này đi hết đường ấy bằng sự kiện
     * thật, không giả lập chỗ nào.
     */
    const d = await draft();
    expect((await act(d.id, 'SUBMIT', 'tdv01')).status).toBe(200);
    expect((await act(d.id, 'TBP_RETURN', 'tbp01', { reason: 'Thiếu giấy phép' })).status).toBe(200);
    expect((await act(d.id, 'RESUBMIT_AFTER_EDIT', 'tdv01')).status).toBe(200);
    expect((await act(d.id, 'TBP_RETURN', 'tbp01', { reason: 'Sai giá bán buôn' })).status).toBe(200);
    expect((await act(d.id, 'RESUBMIT_AFTER_EDIT', 'tdv01')).status).toBe(200);
    await flushSync([d.id]);

    const row = await rptRow(d.id);
    expect(Number(row?.['so_lan_tbp_tra_lai'])).toBe(2);
    // Cả hai lần sửa đều xong trong vài giây, nên trung bình là một số dương rất
    // nhỏ — điều cần khẳng định là NÓ CÓ, không phải nó bằng bao nhiêu.
    expect(row?.['sua_lai_ngay']).not.toBeNull();
    expect(Number(row?.['sua_lai_ngay'])).toBeGreaterThanOrEqual(0);
  });

  it('hồ sơ ký thẳng thì đếm 0 và KHÔNG có số ngày sửa', async () => {
    // Ô "ký thẳng lần đầu" của thanh cơ cấu đọc đúng hai giá trị này. `null` chứ
    // không phải 0: không có lần sửa nào thì trung bình là KHÔNG XÁC ĐỊNH, còn 0
    // ngày đọc ra là "sửa xong ngay lập tức".
    const d = await draft();
    expect((await act(d.id, 'SUBMIT', 'tdv01')).status).toBe(200);
    expect((await act(d.id, 'TBP_SIGN', 'tbp01')).status).toBe(200);
    await flushSync([d.id]);

    const row = await rptRow(d.id);
    expect(Number(row?.['so_lan_tbp_tra_lai'])).toBe(0);
    expect(row?.['sua_lai_ngay']).toBeNull();
  });

  it('lần trả lại của KẾ TOÁN không lọt vào con số của Trưởng bộ phận', async () => {
    /*
     * Màn hình dùng con số này là màn hình của Trưởng bộ phận, và câu hỏi là
     * "hồ sơ gửi tới bàn TÔI phải trả lại mấy lần". Gộp thêm lần trả của Kế toán
     * là trộn công của người khác vào một con số mang tên mình — mà người đọc
     * không có cách nào biết.
     */
    const d = await draft();
    expect((await act(d.id, 'SUBMIT', 'tdv01')).status).toBe(200);
    expect((await act(d.id, 'TBP_SIGN', 'tbp01')).status).toBe(200);
    expect((await act(d.id, 'KT_RETURN_L1', 'kt01', { reason: 'Thiếu bản mềm' })).status).toBe(200);
    await flushSync([d.id]);

    expect(Number((await rptRow(d.id))?.['so_lan_tbp_tra_lai'])).toBe(0);
  });
});

describe('`0045` thẻ đếm theo bước, và hai việc của Sale Admin', () => {
  /** Hồ sơ đang nằm trên bàn Sale Admin ở bước B8, chưa ai bắt in lại. */
  async function toiSaleAdmin(): Promise<string> {
    const d = await draft();
    expect((await act(d.id, 'SUBMIT', 'tdv01')).status).toBe(200);
    expect((await act(d.id, 'TBP_SIGN', 'tbp01')).status).toBe(200);
    expect((await act(d.id, 'KT_RECEIVE_L1', 'kt01')).status).toBe(200);
    await flushSync([d.id]);
    return d.id;
  }

  /** Đưa hồ sơ tới bàn kế toán lần 2 — cần bản scan mới bàn giao được (WF-14). */
  async function toiKeToanL2(id: string): Promise<void> {
    expect(
      (
        await ppost(
          `/policies/${id}/attachments`,
          { kind: 'SCAN', fileName: 'ban-cung.pdf', objectKey: uniq('scan') },
          'sa01',
        )
      ).status,
    ).toBe(201);
        // `0167` — bàn giao đòi CẢ HAI tệp; bản mềm là tệp thứ hai.
        await ppost(
          `/policies/${id}/attachments`,
          { kind: 'BAN_MEM', fileName: 'ban-mem.pdf', objectKey: `ban-mem/${id}.pdf` },
          'sa01',
        );
    expect((await act(id, 'SA_HANDOVER', 'sa01')).status).toBe(200);
    await flushSync([id]);
  }

  /** Trạng thái ở NGUỒN và ở READ-MODEL — hai nơi thẻ và danh sách đọc. */
  const haiNoi = (id: string) =>
    withAdminDb(async (c) => {
      const r = await c.query<{ a: string; b: string | null }>(
        `SELECT p.status::text AS a, r.status AS b
           FROM pol.policy p LEFT JOIN rpt.policy_row r ON r.policy_id = p.id
          WHERE p.id = $1`,
        [id],
      );
      return r.rows[0]!;
    });

  /*
   * `0225` THAY ca *"yêu cầu in lại đặt mốc, bàn giao lại xoá mốc"*: mốc
   * `reprint_requested_at` đã gỡ, và hai nửa của B8 giờ là HAI TRẠNG THÁI.
   */
  it('`0225` yêu cầu in lại → SA sửa bản cứng ở CẢ nguồn lẫn read-model; bàn giao lại thì rời đi', async () => {
    const id = await toiSaleAdmin();
    expect((await haiNoi(id)).a).toBe('SA_DANG_XU_LY');

    await toiKeToanL2(id);
    expect((await act(id, 'KT_REQUEST_REPRINT', 'kt01', { reason: 'Bản in mờ' })).status).toBe(200);
    await flushSync([id]);
    expect(await haiNoi(id)).toEqual({ a: 'SA_SUA_BAN_CUNG', b: 'SA_SUA_BAN_CUNG' });

    await toiKeToanL2(id);
    expect((await haiNoi(id)).a).toBe('CHO_KT_L2');
  });

  it('`0225` mốc `reprint_requested_at` đã gỡ khỏi CẢ HAI bảng', async () => {
    // Để lại cột ở một bên là để lại một câu trả lời thứ hai không ai ghi nữa.
    const cot = await withAdminDb(async (c) =>
      (
        await c.query<{ t: string }>(
          `SELECT table_schema || '.' || table_name AS t FROM information_schema.columns
            WHERE column_name = 'reprint_requested_at'`,
        )
      ).rows.map((x) => x.t),
    );
    expect(cot).toEqual([]);
  });

  it('`0225` Hoàn duyệt giữa lúc sửa bản cứng: vòng sau là TRÌNH KÝ, không còn là lỗi bản cứng', async () => {
    /*
     * Lỗ của mốc cũ: bất biến `0045` là *"không hành động nào khác đi ra khỏi
     * SA_DANG_XU_LY"*, `0185` thêm Hoàn duyệt mà không dọn mốc. Hồ sơ bị hoàn
     * duyệt lúc đang sửa bản cứng, gửi lại, tới B8 lần sau vẫn bị đếm vào *Lỗi
     * bản cứng*. Ca này đi hết vòng ấy và đòi nó rơi vào ô *Trình ký*.
     */
    const id = await toiSaleAdmin();
    await toiKeToanL2(id);
    expect((await act(id, 'KT_REQUEST_REPRINT', 'kt01', { reason: 'Sai dấu' })).status).toBe(200);
    expect((await act(id, 'TBP_RECALL', 'tbp01', { reason: 'Ký nhầm' })).status).toBe(200);
    expect((await act(id, 'RESUBMIT_AFTER_EDIT', 'tdv01')).status).toBe(200);
    expect((await act(id, 'TBP_SIGN', 'tbp01')).status).toBe(200);
    expect((await act(id, 'KT_RECEIVE_L1', 'kt01')).status).toBe(200);
    await flushSync([id]);

    const ma = async (q: string) =>
      (await rget(`/reports/policies?${q}&limit=200`, 'sa01')).body.items.map(
        (x: { policyId: string }) => x.policyId,
      );
    expect(await ma('status=SA_DANG_XU_LY')).toContain(id);
    expect(await ma('status=SA_SUA_BAN_CUNG')).not.toContain(id);
  });

  it('hai nửa của B8 tách ra hai ô đếm riêng, và mỗi thẻ mở đúng hồ sơ của nó', async () => {
    const thuong = await toiSaleAdmin();
    const inLai = await toiSaleAdmin();
    await toiKeToanL2(inLai);
    expect((await act(inLai, 'KT_REQUEST_REPRINT', 'kt01', { reason: 'Mất dấu' })).status).toBe(200);
    await flushSync([thuong, inLai]);

    const r = await rget('/reports/progress', 'sa01');
    expect(r.status).toBe(200);
    const o = r.body.byStepDetail as Record<string, { total: number; overdue: number }>;
    expect(o.B8_TRINH_KY?.total ?? 0).toBeGreaterThan(0);
    expect(o.B8_LOI_BAN_CUNG?.total ?? 0).toBeGreaterThan(0);

    // `0225` — thẻ dẫn sang `?status=…` (xem `duongThe`), không còn `reprint`.
    const ma = async (q: string) =>
      (await rget(`/reports/policies?${q}&limit=200`, 'sa01')).body.items.map(
        (x: { policyId: string }) => x.policyId,
      );
    const trinhKy = await ma('status=SA_DANG_XU_LY');
    const loi = await ma('status=SA_SUA_BAN_CUNG');
    expect(trinhKy).toContain(thuong);
    expect(trinhKy).not.toContain(inLai);
    expect(loi).toContain(inLai);
    expect(loi).not.toContain(thuong);

    // Con số trên thẻ BẰNG số dòng của danh sách thẻ ấy mở ra — cả hai đếm theo
    // `status`, và đó là cả lý do khoá thẻ phải đọc cùng cột với bộ lọc.
    expect(o.B8_LOI_BAN_CUNG!.total).toBe(loi.length);
  });

  it('`pendingStep=B8_SA_XU_LY` lấy trọn cả hai trạng thái — đúng cho thẻ "Đang chờ"', async () => {
    const thuong = await toiSaleAdmin();
    const inLai = await toiSaleAdmin();
    await toiKeToanL2(inLai);
    expect((await act(inLai, 'KT_REQUEST_REPRINT', 'kt01', { reason: 'Nhoè chữ' })).status).toBe(200);
    await flushSync([thuong, inLai]);

    const r = await rget('/reports/policies?pendingStep=B8_SA_XU_LY&limit=200', 'kt01');
    const ids = r.body.items.map((x: { policyId: string }) => x.policyId);
    expect(ids).toContain(thuong);
    expect(ids).toContain(inLai);
  });

  it('`0225` tiêu chí `reprint` đã gỡ — liên kết cũ bị BỎ QUA như mọi khoá lạ', async () => {
    /*
     * Tới `0224` giá trị lạ của `reprint` trả 400. Giờ cả khoá thôi tồn tại, và
     * `cleanFilter` bỏ khoá lạ (RPT-03) — nên liên kết cũ `?reprint=1` còn lưu
     * đâu đó mở ra RỘNG hơn (cả hai nửa B8) chứ không lỗi. Đã nêu trong nhật ký;
     * ca này ghim hành vi ấy để không ai tưởng nó còn lọc.
     */
    const r = await rget('/reports/policies?pendingStep=B8_SA_XU_LY&reprint=2', 'sa01');
    expect(r.status).toBe(200);
  });

  it('`0053` danh sách hồ sơ mang cờ `sapQuaHan` cho từng dòng', async () => {
    /*
     * Cột *Số dòng* trên màn hình danh sách đổi thành *Hạn xử lý*: số dòng sản
     * phẩm là con số không ai làm gì với nó ở đó, còn "hồ sơ nào sắp hết giờ" thì
     * quyết định thứ tự xử lý.
     *
     * Cờ tính ở MÁY CHỦ bằng đúng biểu thức của thẻ *Sắp quá hạn* và tiêu chí
     * `han=SAP_QUA_HAN`. Ba chỗ cùng một định nghĩa, nên phép kiểm ở đây là: cờ
     * trên dòng và tập bộ lọc trả về phải khớp nhau tuyệt đối.
     */
    const sapChet = await draft();
    expect((await act(sapChet.id, 'SUBMIT', 'tdv01')).status).toBe(200);
    const conLau = await draft();
    expect((await act(conLau.id, 'SUBMIT', 'tdv01')).status).toBe(200);
    await flushSync([sapChet.id, conLau.id]);

    await withAdminDb(async (c) => {
      await c.query(
        `UPDATE pol.policy SET sla_due_at = now() + interval '5 hours' WHERE id = $1`,
        [sapChet.id],
      );
      await c.query(
        `UPDATE pol.policy SET sla_due_at = now() + interval '9 days' WHERE id = $1`,
        [conLau.id],
      );
    });
    await sync.refreshPolicy(sapChet.id);
    await sync.refreshPolicy(conLau.id);

    const ds = (await rget('/reports/policies?limit=200', 'tbp01')).body.items as {
      policyId: string;
      sapQuaHan: boolean;
    }[];
    const co = (id: string) => ds.find((x) => x.policyId === id)!;
    expect(co(sapChet.id).sapQuaHan, 'hồ sơ còn 5 giờ mà không được đánh dấu').toBe(true);
    expect(co(conLau.id).sapQuaHan, 'hồ sơ còn 9 ngày mà bị đánh dấu').toBe(false);

    // Và cờ phải khớp ĐÚNG tập của bộ lọc — hai đường đọc cùng một định nghĩa.
    const loc = new Set(
      (await rget('/reports/policies?han=SAP_QUA_HAN&limit=200', 'tbp01')).body.items.map(
        (x: { policyId: string }) => x.policyId,
      ),
    );
    const theoCo = new Set(ds.filter((x) => x.sapQuaHan).map((x) => x.policyId));
    expect(theoCo).toEqual(loc);
  });

  it('`0053` cờ ấy KHÔNG lọt vào file Excel', async () => {
    // `COLUMNS` bên `exports/sheet.ts` khai riêng theo tên khoá, nên thêm cột vào
    // câu SELECT không đụng tới bảng tính. Khẳng định thẳng để lần sau ai thêm
    // cột cũng phải tự hỏi nó có thuộc về file xuất ra hay không.
    expect(COLUMNS.map((c) => c.key)).not.toContain('sapQuaHan');
  });

  it('`0051` binding của reporting PHỦ được khoá mà sla-worker phát', () => {
    /*
     * Chốt thứ hai, và nó cần thiết vì chốt tích hợp ở dưới CÓ THỂ XANH GIẢ.
     *
     * Binding của RabbitMQ cộng dồn và nằm lại trên broker: hàng đợi đã buộc
     * `sla.#` một lần thì giữ mãi, kể cả khi ai đó lùi dòng khai báo trong mã.
     * Ca dưới sẽ vẫn xanh trên một broker cũ, trong khi môi trường dựng mới lại
     * hỏng — đúng kiểu lỗi chỉ lộ ra lúc triển khai.
     *
     * Phép so ở đây đọc thẳng bảng khai báo, không đụng tới broker.
     */
    const khop = (mau: string, khoa: string): boolean =>
      new RegExp(
        `^${mau.split('.').map((x) => (x === '#' ? '.*' : x === '*' ? '[^.]+' : x)).join('\\.')}$`,
      ).test(khoa);

    for (const khoa of ['sla.overdue', 'sla.reminder', 'policy.sla_discarded']) {
      expect(
        BUS.bindings.reporting.some((m) => khop(m, khoa)),
        `read-model không nghe thấy "${khoa}"`,
      ).toBe(true);
    }
  });

  it('`0051` sự kiện QUÁ HẠN tới được read-model — không cần ai gọi đồng bộ tay', async () => {
    /*
     * Lỗi đã sống lâu, và mọi ca kiểm thử trước đều che mất nó.
     *
     * sla-worker phát `sla.overdue`, nhưng hàng đợi reporting chỉ buộc `policy.#`
     * và `customer.#` — khoá ấy không khớp cái nào. Read-model vì thế không bao
     * giờ biết hồ sơ đã quá hạn. Các ca `0047` gọi `sync.refreshPolicy()` THẲNG
     * nên chúng xanh mà không chứng minh được đường đi qua bus.
     *
     * Ở đây KHÔNG gọi `refreshPolicy`: chỉ ghi nguồn, đẩy sự kiện, rồi chờ.
     * Thiếu binding thì `flushSync` hết giờ — đúng cách nó phải hỏng.
     */
    const d = await draft();
    expect((await act(d.id, 'SUBMIT', 'tdv01')).status).toBe(200);
    await flushSync([d.id]);

    await withAdminDb(async (c) => {
      await c.query(
        `UPDATE pol.policy
            SET status = 'QUA_HAN_DUYET', pending_step = 'B4_TBP_DUYET',
                overdue_at = now(), row_version = row_version + 1
          WHERE id = $1`,
        [d.id],
      );
      // Đúng khoá và đúng hình dạng sla-worker phát ra.
      await c.query(`INSERT INTO pol.outbox (routing_key, payload) VALUES ($1, $2::jsonb)`, [
        'sla.overdue',
        JSON.stringify({ policyId: d.id, action: 'SLA_OVERDUE', toStatus: 'QUA_HAN_DUYET' }),
      ]);
    });

    await flushSync([d.id]);

    const row = await rptRow(d.id);
    expect(row?.['status'], 'read-model không nghe thấy sự kiện quá hạn').toBe('QUA_HAN_DUYET');
  });

  it('`0047` hồ sơ QUÁ HẠN rơi khỏi MỌI thẻ đếm việc', async () => {
    /*
     * ĐẢO CHIỀU so với `0045`, và cố ý giữ lại ca này để đọc ra được cả hai lần
     * đổi ý.
     *
     * `0045`: quá hạn chỉ là cái nhãn, người phụ trách vẫn duyệt được, nên thẻ
     * của bước phải đếm nó — bỏ ra là làm hồ sơ trễ nhất biến mất khỏi màn hình
     * của người duy nhất xử lý được chúng.
     *
     * `0047`: quá hạn là chết, không ai thao tác được, 3 ngày sau hệ thống xoá.
     * Giờ đếm nó vào một ô đếm VIỆC là nói dối về lượng việc — bảo người ta còn
     * 12 việc trong khi 3 trong số đó không bấm được gì.
     */
    const d = await draft();
    expect((await act(d.id, 'SUBMIT', 'tdv01')).status).toBe(200);
    await flushSync([d.id]);

    const truoc = ((await rget('/reports/progress', 'tbp01')).body.byStepDetail
      ?.B4_TBP_DUYET?.total ?? 0) as number;

    await withAdminDb(async (c) => {
      await c.query(
        `UPDATE pol.policy
            SET status = 'QUA_HAN_DUYET', pending_step = 'B4_TBP_DUYET',
                overdue_at = now(), row_version = row_version + 1
          WHERE id = $1`,
        [d.id],
      );
    });
    await sync.refreshPolicy(d.id);

    const sau = ((await rget('/reports/progress', 'tbp01')).body.byStepDetail
      ?.B4_TBP_DUYET?.total ?? 0) as number;
    expect(sau, 'hồ sơ chết vẫn bị đếm là việc phải làm').toBe(truoc - 1);

    // Và bộ lọc theo bước cũng không thấy nó — đếm và lọc phải cùng một tập.
    const theoBuoc = (await rget('/reports/policies?pendingStep=B4_TBP_DUYET&limit=200', 'tbp01'))
      .body.items.map((x: { policyId: string }) => x.policyId);
    expect(theoBuoc).not.toContain(d.id);

    // Nó vẫn TRA RA ĐƯỢC bằng bộ lọc trạng thái. Đây là chỗ nó rời khỏi luồng
    // việc, không phải chỗ nó biến mất khỏi phần mềm.
    const theoTrangThai = (await rget('/reports/policies?status=QUA_HAN_DUYET&limit=200', 'tbp01'))
      .body.items.map((x: { policyId: string }) => x.policyId);
    expect(theoTrangThai).toContain(d.id);
  });

  it('`0047` thẻ Sắp quá hạn đếm hồ sơ còn dưới 24 giờ, và chỉ hồ sơ còn sống', async () => {
    const sapChet = await draft();
    expect((await act(sapChet.id, 'SUBMIT', 'tdv01')).status).toBe(200);
    const daChet = await draft();
    expect((await act(daChet.id, 'SUBMIT', 'tdv01')).status).toBe(200);
    await flushSync([sapChet.id, daChet.id]);

    /*
     * Đặt thẳng vào CSDL: `SAP_QUA_HAN` so với `now()` của Postgres, nên không
     * có đồng hồ nào tiêm được. Hồ sơ thứ hai đã quá hạn nhưng `sla_due_at` của
     * nó VẪN nằm đó, đã trôi qua — nó là cái bẫy mà vế `status <> 'QUA_HAN_DUYET'`
     * trong `SAP_QUA_HAN` sinh ra để đỡ.
     */
    await withAdminDb(async (c) => {
      await c.query(
        `UPDATE pol.policy SET sla_due_at = now() + interval '6 hours' WHERE id = $1`,
        [sapChet.id],
      );
      await c.query(
        `UPDATE pol.policy
            SET status = 'QUA_HAN_DUYET', pending_step = 'B4_TBP_DUYET',
                sla_due_at = now() - interval '1 hour', overdue_at = now(),
                row_version = row_version + 1
          WHERE id = $1`,
        [daChet.id],
      );
    });
    await sync.refreshPolicy(sapChet.id);
    await sync.refreshPolicy(daChet.id);

    const ds = await rget('/reports/policies?han=SAP_QUA_HAN&limit=200', 'tbp01');
    const ids = ds.body.items.map((x: { policyId: string }) => x.policyId);
    expect(ids, 'hồ sơ sắp quá hạn không vào thẻ').toContain(sapChet.id);
    expect(ids, 'hồ sơ ĐÃ chết lọt vào thẻ Sắp quá hạn').not.toContain(daChet.id);

    // Con số trên thẻ = tổng `soon` của mọi bước, và phải khớp danh sách.
    const o = (await rget('/reports/progress', 'tbp01')).body.byStepDetail as Record<
      string,
      { total: number; soon: number }
    >;
    const tong = Object.values(o).reduce((a, x) => a + x.soon, 0);
    expect(tong).toBe(ids.length);
  });

  it('`0059` hồ sơ hệ thống ĐÃ XOÁ không lọt vào *Sắp quá hạn*', async () => {
    /*
     * `discardOverdue` (`0047`) chuyển hồ sơ quá hạn quá 3 ngày sang `DA_XOA`
     * nhưng KHÔNG xoá `sla_due_at`. Với hai vế cũ — "chưa mang QUA_HAN_DUYET" và
     * "hạn trong vòng 24 giờ" — hồ sơ ấy thoả cả hai và lọt vào thẻ *Sắp quá hạn*
     * VĨNH VIỄN.
     *
     * Mà thẻ thì đếm qua `byStepDetail`, vốn đã lọc theo bước, nên nó KHÔNG đếm
     * hồ sơ ấy: thẻ ghi 5, bấm vào ra 6 dòng. Đúng kiểu lệch người dùng đếm được
     * còn phép kiểm thì không.
     */
    const d = await draft();
    expect((await act(d.id, 'SUBMIT', 'tdv01')).status).toBe(200);
    await flushSync([d.id]);

    await withAdminDb(async (c) => {
      await c.query(
        `UPDATE pol.policy
            SET status = 'DA_XOA', sla_due_at = now() - interval '5 days',
                row_version = row_version + 1
          WHERE id = $1`,
        [d.id],
      );
    });
    await sync.refreshPolicy(d.id);

    const ids = (await rget('/reports/policies?han=SAP_QUA_HAN&limit=200', 'tbp01')).body.items.map(
      (x: { policyId: string }) => x.policyId,
    );
    expect(ids, 'hồ sơ đã xoá vẫn nằm trong danh sách sắp quá hạn').not.toContain(d.id);

    // Và cờ trên từng dòng cũng phải nói đúng như vậy.
    const dong = (await rget('/reports/policies?status=DA_XOA&limit=200', 'tbp01')).body.items.find(
      (x: { policyId: string }) => x.policyId === d.id,
    );
    expect(dong?.sapQuaHan, 'cờ trên dòng nói ngược với bộ lọc').toBe(false);
  });

  it('`han` nhận giá trị lạ thì 400', async () => {
    const r = await rget('/reports/policies?han=KHONG_CO_GIA_TRI_NAY', 'tbp01');
    expect(r.status).toBe(400);
    expect(r.body.field).toBe('han');
  });

  it('con số trên thẻ bằng đúng số dòng danh sách mở ra', async () => {
    // Bất biến của cả đợt, kiểm thẳng: đếm và lọc phải cho ra cùng một tập.
    const id = await toiSaleAdmin();
    await flushSync([id]);

    const o = (await rget('/reports/progress', 'sa01')).body.byStepDetail as Record<
      string,
      { total: number }
    >;
    const dem = o.B8_TRINH_KY?.total ?? 0;
    const ds = await rget('/reports/policies?status=SA_DANG_XU_LY&limit=200', 'sa01');
    expect(ds.body.items.length).toBe(dem);
    expect(dem).toBeGreaterThan(0);
  });
});

// =============================================================================
// `0085` — đổi tay khách hàng: hai bản cài đặt phạm vi phải trả lời GIỐNG NHAU
// =============================================================================

/**
 * Phạm vi đọc hồ sơ có HAI bản cài đặt: `thuocPhamVi` bên policy và mệnh đề
 * cùng hình dạng trong `filter.ts` bên reporting. Chú thích ở `filter.ts` đã ghi
 * thẳng luật: *"hai chỗ phải trả lời giống hệt nhau, nếu không thì một hồ sơ mở
 * được ở màn hình Hồ sơ mà biến mất khỏi Báo cáo"*.
 *
 * Mệnh đề giống hệt thật. Thứ lệch là MỘT GIÁ TRỊ: tới `0084` read-model ghi
 * `tdv_user_id` lấy từ TDV của KHÁCH HÀNG, còn `pol.policy` giữ TDV chép trên
 * chính hồ sơ. Đổi tay khách hàng mà hồ sơ đứng yên là hai con số ấy tách đôi —
 * và lệch theo hướng tệ nhất: **danh sách bày hồ sơ ra, chi tiết trả 403**.
 *
 * Đo được trên chồng demo trước khi sửa: đổi TDV phụ trách một khách có 7 hồ sơ
 * thì người nhận thấy đủ 7 dòng, cả 7 đều `403 OUT_OF_SCOPE`, và *Lịch sử CSBH*
 * của khách rỗng trơn. Trong 7 có một bản *Đang có hiệu lực*.
 */
describe('`0085` hồ sơ đi theo khách hàng', () => {
  /** Đổi TDV phụ trách một khách hàng, đường Quản trị dùng trên màn hình. */
  const doiTdv = async (customerId: string, tdvUserId: string) =>
    (await http(customer))
      .patch(`/customers/${customerId}`)
      .set('Authorization', `Bearer ${tok['admin01']}`)
      .send({ tdvUserId });

  it('MỌI hồ sơ trong danh sách của người nhận đều MỞ ĐƯỢC', async () => {
    /*
     * Đây là bất biến đáng giá nhất của đợt này, và nó được viết ở dạng mạnh
     * nhất: không liệt kê trạng thái nào phải theo, mà quét TOÀN BỘ danh sách
     * người nhận nhìn thấy rồi mở từng cái. Một trạng thái mới thêm về sau tự
     * động nằm trong phạm vi phép kiểm này.
     */
    const d = await draft({ who: 'tdv01' });
    const dangHieuLuc = await activated({ who: 'tdv01' });

    // Dồn hai hồ sơ về CÙNG một khách hàng thì phép kiểm mới nói đúng điều cần
    // nói — nếu không, hai hồ sơ hai khách và ca này chỉ kiểm được một nửa.
    const kh = await withAdminDb(async (c) => {
      const r = await c.query<{ customer_id: string }>(
        `SELECT customer_id FROM pol.policy WHERE id = $1`,
        [d.id],
      );
      await c.query(`UPDATE pol.policy SET customer_id = $1 WHERE id = $2`, [
        r.rows[0]!.customer_id,
        dangHieuLuc,
      ]);
      return r.rows[0]!.customer_id;
    });
    await sync.refreshPolicy(dangHieuLuc);

    expect((await doiTdv(kh, userId['tdv02']!)).status).toBe(200);
    /*
     * Đồng bộ THẲNG, không qua `flushSync`.
     *
     * `flushSync` chờ tới khi TRẠNG THÁI ở hai bên khớp nhau — mà đổi tay không
     * đổi trạng thái, nên nó thấy khớp ngay từ vòng đầu và trả về trước khi sự
     * kiện `customer.changed` kịp đi hết đường. Ca này đỏ đúng vì lẽ đó ở lượt
     * chạy đầu tiên: một hồ sơ kịp, một hồ sơ không.
     */
    for (const id of [d.id, dangHieuLuc]) await sync.refreshPolicy(id);

    const ds = (await rget('/reports/policies?limit=200', 'tdv02')).body.items as {
      policyId: string;
      code: string;
      status: string;
    }[];
    const cuaKhach = ds.filter((x) => [d.id, dangHieuLuc].includes(x.policyId));
    expect(cuaKhach.length, 'người nhận không thấy hồ sơ nào của khách vừa nhận').toBe(2);

    for (const x of cuaKhach) {
      const r = await (await http(policy))
        .get(`/policies/${x.policyId}`)
        .set('Authorization', `Bearer ${tok['tdv02']}`);
      expect(r.status, `${x.code} (${x.status}) bày ra trong danh sách mà không mở được`).toBe(200);
    }
  });

  it('*Lịch sử CSBH* của khách hiện đủ, không rỗng', async () => {
    // Cùng một gốc, biểu hiện khác: màn hình khách hàng đọc `/policies?customerId=`
    // của policy, nên trước `0085` nó trả về danh sách RỖNG cho người vừa nhận
    // khách — lịch sử ngắn hơn sự thật mà không có gì nói ra.
    const d = await draft({ who: 'tdv01' });
    const kh = await withAdminDb(async (c) => {
      const r = await c.query<{ customer_id: string }>(
        `SELECT customer_id FROM pol.policy WHERE id = $1`,
        [d.id],
      );
      return r.rows[0]!.customer_id;
    });

    expect((await doiTdv(kh, userId['tdv02']!)).status).toBe(200);
    const r = await (await http(policy))
      .get(`/policies?customerId=${kh}&limit=50`)
      .set('Authorization', `Bearer ${tok['tdv02']}`);
    expect(r.status).toBe(200);
    expect((r.body.items as { id: string }[]).map((x) => x.id)).toContain(d.id);
  });

  it('read-model chép TDV của hồ sơ, không tự suy từ khách hàng', async () => {
    /*
     * Phép kiểm chống lại việc ai đó "sửa nhanh" bằng cách cho `sync` đọc lại
     * `cus.tdvUserId` — đúng dòng vừa gỡ ở `0085`. Nó chữa được triệu chứng ở
     * màn hình danh sách và để nguyên 403 ở màn hình chi tiết, tức là đưa lỗi
     * trở về đúng hình dạng cũ.
     */
    const d = await draft({ who: 'tdv01' });

    // Đổi TDV của KHÁCH HÀNG thẳng trong CSDL, không qua API — nên hồ sơ KHÔNG
    // đi theo. Read-model phải nói theo hồ sơ.
    const kh = await withAdminDb(async (c) => {
      const r = await c.query<{ customer_id: string }>(
        `SELECT customer_id FROM pol.policy WHERE id = $1`,
        [d.id],
      );
      await c.query(`UPDATE cus.customer SET tdv_user_id = $1 WHERE id = $2`, [
        userId['tdv02'],
        r.rows[0]!.customer_id,
      ]);
      return r.rows[0]!.customer_id;
    });
    expect(kh).toBeTruthy();

    await sync.refreshPolicy(d.id);
    const row = (await rptRow(d.id)) as { tdv_user_id: string };
    expect(row.tdv_user_id, 'read-model tự suy TDV từ khách hàng').toBe(userId['tdv01']);
  });
});

// =============================================================================
// `0144` — THẺ VÀ DANH SÁCH NÓI CÙNG MỘT CON SỐ
// =============================================================================

/**
 * Khách hàng báo: *"thẻ Sắp quá hạn của Kế toán đếm cả hồ sơ vừa bị giấu"*.
 *
 * `0142` giấu hồ sơ chờ TBP lượt đầu khỏi Kế toán — nhưng chỉ ở `policy`. Trang
 * *Tổng quan* và *Thống kê* đọc `rpt.policy_row` qua `filter.ts`, một mệnh đề
 * phạm vi CHÉP LẠI, nên nó vẫn đếm những hồ sơ ấy: thẻ ghi 5, bấm vào ra 4.
 *
 * Ba ca dưới đây đi ĐƯỜNG THẬT — qua bus, qua read-model — vì cái sai của lượt
 * này không nằm ở một hàm nào: nó nằm ở chỗ hai đường đọc trả lời khác nhau.
 */
describe('`0144` phạm vi của Kế toán giống nhau ở Hồ sơ và ở Tổng quan', () => {
  /**
   * Chờ read-model nuốt hết MỌI sự kiện của hồ sơ, so bằng `row_version`.
   *
   * `flushSync` so TRẠNG THÁI, và ở đây trạng thái quay lại chỗ cũ: hồ sơ đi
   * `CHO_TBP_DUYET` → ký → bị trả → sửa → `CHO_TBP_DUYET`. Read-model đạt trạng
   * thái ấy ngay từ lượt gửi ĐẦU, nên `flushSync` trả về khi ba sự kiện sau còn
   * đang trên đường. Lượt `UPDATE` hạn ngay sau đó bị chính chúng ghi đè, và ca
   * kiểm đỏ ở một dòng chẳng liên quan gì tới nguyên nhân.
   *
   * `row_version` thì đơn điệu tăng, nên nó trả lời đúng câu cần hỏi: *"đã nuốt
   * hết chưa"*, không phải *"có giống nhau ở thời điểm này không"*.
   */
  async function donDong(id: string, timeoutMs = 20_000): Promise<void> {
    const until = Date.now() + timeoutMs;
    for (;;) {
      await outbox.pumpOnce();
      const xong = await withAdminDb(async (c) => {
        const r = await c.query<{ xong: boolean }>(
          `SELECT r.src_row_version >= p.row_version AS xong
             FROM pol.policy p
             JOIN rpt.policy_row r ON r.policy_id = p.id
            WHERE p.id = $1`,
          [id],
        );
        return r.rows[0]?.xong === true;
      });
      if (xong) return;
      if (Date.now() >= until) throw new Error(`read-model chưa nuốt hết sự kiện của ${id}`);
      await new Promise((r) => setTimeout(r, 100));
    }
  }

  /** Đặt hạn còn 1 giờ, ở CẢ hai bảng — thẻ đọc read-model, hạn thì ở nguồn. */
  const sapHet = async (id: string): Promise<void> => {
    await donDong(id);
    await withAdminDb(async (c) => {
      const han = new Date(Date.now() + 3600_000).toISOString();
      await c.query(`UPDATE pol.policy SET sla_due_at = $2 WHERE id = $1`, [id, han]);
      await c.query(`UPDATE rpt.policy_row SET sla_due_at = $2 WHERE policy_id = $1`, [id, han]);
    });
  };

  /** Số hồ sơ ở bước B4 mà kế toán ĐẾM được, và số dòng họ MỞ được. */
  const doHaiCon = async (): Promise<{ the: number; dong: number }> => {
    const tq = await rget('/reports/progress', 'kt01');
    expect(tq.status, JSON.stringify(tq.body)).toBe(200);
    const o = (tq.body.byStepDetail ?? {})['B4_TBP_DUYET'] as
      | { total: number; soon: number }
      | undefined;

    const ds = await rget('/reports/policies?status=CHO_TBP_DUYET&han=SAP_QUA_HAN&limit=200', 'kt01');
    expect(ds.status, JSON.stringify(ds.body)).toBe(200);
    return { the: o?.soon ?? 0, dong: (ds.body.items as unknown[]).length };
  };

  it('hồ sơ chờ TBP LƯỢT ĐẦU không vào thẻ, cũng không vào danh sách', async () => {
    const truoc = await doHaiCon();

    const d = await draft();
    expect((await act(d.id, 'SUBMIT', 'tdv01')).status).toBe(200);
    await flushSync([d.id]);
    await sapHet(d.id);

    const sau = await doHaiCon();
    expect(sau.the, 'thẻ KHÔNG được nhích lên').toBe(truoc.the);
    expect(sau.dong, 'danh sách cũng không').toBe(truoc.dong);
  });

  it('hồ sơ ĐÃ qua TBP rồi quay lại thì vào CẢ HAI, cùng một lượng', async () => {
    /*
     * Chiều dương. Thiếu nó thì mệnh đề `NOT (…)` viết quá tay — giấu luôn hồ sơ
     * Kế toán phải xử lý — vẫn xanh, vì hai con số 0 cũng khớp nhau.
     */
    const truoc = await doHaiCon();

    const d = await draft();
    expect((await act(d.id, 'SUBMIT', 'tdv01')).status).toBe(200);
    expect((await act(d.id, 'TBP_SIGN', 'tbp01')).status).toBe(200);
    expect((await act(d.id, 'KT_RETURN_L1', 'kt01', { reason: 'Thieu chung tu' })).status).toBe(200);
    expect((await act(d.id, 'RESUBMIT_AFTER_EDIT', 'tdv01')).status).toBe(200);
    await flushSync([d.id]);
    await sapHet(d.id);

    const sau = await doHaiCon();
    expect(sau.the, 'thẻ phải nhích đúng một').toBe(truoc.the + 1);
    expect(sau.dong, 'và danh sách nhích cùng một lượng').toBe(truoc.dong + 1);
  });

  it('`da_qua_tbp` đi được từ nguồn sang read-model', async () => {
    /*
     * Ca này canh một ĐOẠN ỐNG, không canh một luật — và đoạn ống ấy đã đứt thật
     * ở lượt đầu của `0144`: `internal.controller` liệt kê từng cột trong câu
     * SELECT, không biết cột mới, nên `reporting` nhận `undefined` và ghi `false`
     * vào mọi dòng. Hai ca trên KHÔNG bắt được — ca một xanh vì `false` cũng
     * giấu đúng, ca hai thì đỏ, nhưng đỏ ở một chỗ chẳng nói gì về nguyên nhân.
     *
     * Cùng cái bẫy `0128` đã mất 14 ca kiểm. Nó không tự lộ ra ở tầng kiểu:
     * ranh giới HTTP là một phép ép kiểu, `tsc` không có gì để nói.
     */
    const d = await draft();
    await act(d.id, 'SUBMIT', 'tdv01');
    await flushSync([d.id]);
    expect((await rptRow(d.id))?.['da_qua_tbp'], 'chưa ký thì false').toBe(false);

    await act(d.id, 'TBP_SIGN', 'tbp01');
    await flushSync([d.id]);
    expect((await rptRow(d.id))?.['da_qua_tbp'], 'ký rồi thì true').toBe(true);

    await act(d.id, 'KT_RETURN_L1', 'kt01', { reason: 'Thieu chung tu' });
    await act(d.id, 'RESUBMIT_AFTER_EDIT', 'tdv01');
    await flushSync([d.id]);
    expect(
      (await rptRow(d.id))?.['da_qua_tbp'],
      'quay lại CHO_TBP_DUYET vẫn true — cột này KHÔNG bao giờ bị xoá',
    ).toBe(true);
  });
});

describe('`0310` danh sách ẨN ba trạng thái đã kết thúc, trừ khi người dùng nói rõ', () => {
  /*
   * Năm hồ sơ, năm khách (mỗi khách chỉ một hồ sơ đang xử lý — `0220`), CHUNG một chữ trong tên khách để
   * ô *Tên khách hàng* khoanh đúng năm hồ sơ này khỏi phần còn lại của CSDL kiểm.
   */
  const chu = `XTC${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  const id: Record<string, string> = {};
  const TT = ['NHAP', 'DANG_CO_HIEU_LUC', 'HET_HIEU_LUC', 'QUA_HAN_DUYET', 'DA_XOA'] as const;

  beforeAll(async () => {
    for (const tt of TT) {
      const d = await draft({ name: `Nhà thuốc ${chu} ${tt}` });
      id[tt] = d.id;
      if (tt !== 'NHAP') {
        await withAdminDb((c) =>
          c.query(
            `UPDATE pol.policy SET status = $2::pol.policy_status, pending_step = $3::pol.policy_step,
                    row_version = row_version + 1 WHERE id = $1`,
            [d.id, tt, tt === 'QUA_HAN_DUYET' ? 'B4_TBP_DUYET' : null],
          ),
        );
        await sync.refreshPolicy(d.id);
      }
    }
  }, 120_000);

  const ds = async (them = '') => {
    const r = await rget(`/reports/policies?customerName=${chu}&limit=200${them}`);
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    return new Set((r.body.items as { status: string }[]).map((x) => x.status));
  };
  const dem = async (them = '') =>
    (await rget(`/reports/policies/count?customerName=${chu}${them}`)).body.total as number;

  it('mặc định: chỉ Nháp và Đang có hiệu lực — danh sách và SỐ ĐẾM cùng một tập', async () => {
    expect(await ds()).toEqual(new Set(['NHAP', 'DANG_CO_HIEU_LUC']));
    expect(await dem()).toBe(2);
  });

  it('tích Xem tất cả: đủ năm trạng thái', async () => {
    expect(await ds('&xemTatCa=1')).toEqual(new Set(TT));
    expect(await dem('&xemTatCa=1')).toBe(5);
  });

  it('ô Trạng thái chọn đích danh thì THẮNG — kể cả chọn lẫn thường với kết thúc', async () => {
    expect(await ds('&status=DA_XOA')).toEqual(new Set(['DA_XOA']));
    expect(await ds('&status=NHAP,HET_HIEU_LUC')).toEqual(new Set(['NHAP', 'HET_HIEU_LUC']));
    expect(await dem('&status=QUA_HAN_DUYET')).toBe(1);
    // Chọn đích danh mà tích thêm Xem tất cả cũng không nới ra ngoài các trạng thái đã chọn.
    expect(await ds('&status=DA_XOA&xemTatCa=1')).toEqual(new Set(['DA_XOA']));
  });

  it('Hạn xử lý = Đã quá hạn hiện hồ sơ Quá hạn duyệt — thẻ *Quá hạn* của Tổng quan mở đúng bằng nó', async () => {
    expect(await ds('&han=QUA_HAN')).toEqual(new Set(['QUA_HAN_DUYET']));
    expect(await dem('&han=QUA_HAN')).toBe(1);
  });

  it('xem trước Xuất Excel và FILE Excel theo cùng luật', async () => {
    const mac = await rget(`/reports/exports/preview?customerName=${chu}&limit=100`);
    expect(mac.status, JSON.stringify(mac.body)).toBe(200);
    expect(mac.body.soHoSo).toBe(2);
    const tat = await rget(`/reports/exports/preview?customerName=${chu}&xemTatCa=1&limit=100`);
    expect(tat.body.soHoSo).toBe(5);

    const dongCua = async (loc: Record<string, string>) => {
      const ws = await xuatRoiDoc(loc);
      return ws.actualRowCount - 1; // trừ hàng tiêu đề; mỗi hồ sơ một sản phẩm
    };
    expect(await dongCua({ customerName: chu })).toBe(2);
    expect(await dongCua({ customerName: chu, xemTatCa: '1' })).toBe(5);
  });

  it('cờ LƯU cùng bộ lọc của phiên, chỉ nhận `1`', async () => {
    const r = await rput('/reports/filters/ho-so', { status: '', xemTatCa: '1' });
    expect(r.status).toBe(200);
    expect(r.body.filter).toEqual({ xemTatCa: '1' });
    expect((await rget('/reports/filters/ho-so')).body.filter.xemTatCa).toBe('1');
    const sai = await rput('/reports/filters/ho-so', { xemTatCa: 'true' });
    expect(sai.status).toBe(400);
    expect(sai.body.field).toBe('xemTatCa');
    // Rỗng là "chưa tích" — biến khỏi bản lưu, như mọi khoá rỗng.
    expect((await rput('/reports/filters/ho-so', { xemTatCa: '' })).body.filter).toEqual({});
    await rpost('/reports/filters/ho-so/clear', {});
  });

  it('báo cáo TỔNG HỢP không ẩn gì — tỷ lệ trả lại vẫn đếm hồ sơ Đã xoá', async () => {
    /*
     * `progress`/`returnRate`/`sla` đi qua `build`, KHÔNG qua `buildDanhSach`: một hồ sơ biến khỏi tỷ lệ
     * vì luật của DANH SÁCH là con số sai không ai báo. Đối chiếu bằng phép ĐẾM trực tiếp read-model.
     */
    const r = await rget(`/reports/progress?customerName=${chu}`);
    expect(r.status).toBe(200);
    expect(r.body.total).toBe(5);
    expect(r.body.byStatus).toMatchObject({ DA_XOA: 1, HET_HIEU_LUC: 1, QUA_HAN_DUYET: 1 });
  });
});

/** `0313` — Quản trị xem toàn bộ danh sách hồ sơ (như Ban lãnh đạo), nhưng KHÔNG xuất Excel (Q10). */
describe('`0313` Quản trị xem toàn bộ danh sách hồ sơ, không xuất Excel', () => {
  const chu = `QTX${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  beforeAll(async () => {
    for (const i of [1, 2]) await draft({ name: `Nhà thuốc ${chu} ${i}` });
  }, 120_000);

  it('Quản trị thấy đúng những hồ sơ Ban lãnh đạo thấy — danh sách và số đếm', async () => {
    const qt = await rget(`/reports/policies?customerName=${chu}&limit=50`, 'admin01');
    expect(qt.status, JSON.stringify(qt.body)).toBe(200);
    expect(qt.body.items).toHaveLength(2);
    const bld = await rget(`/reports/policies?customerName=${chu}&limit=50`, 'bld01');
    expect(new Set((qt.body.items as { id: string }[]).map((x) => x.id))).toEqual(
      new Set((bld.body.items as { id: string }[]).map((x) => x.id)),
    );
    expect((await rget(`/reports/policies/count?customerName=${chu}`, 'admin01')).body.total).toBe(2);
  });

  it('Quản trị KHÔNG xuất Excel — cả lượt xuất lẫn bản xem trước đều 403', async () => {
    expect((await rpost('/reports/exports', { customerName: chu }, 'admin01')).status).toBe(403);
    expect((await rget(`/reports/exports/preview?customerName=${chu}`, 'admin01')).status).toBe(403);
    // Ban lãnh đạo vẫn xuất được — chốt chỉ gỡ Quản trị.
    expect((await rget(`/reports/exports/preview?customerName=${chu}`, 'bld01')).status).toBe(200);
  });
});

/** `0314` — xoá vĩnh viễn: read-model mất dòng của hồ sơ, và sự kiện ĐẾN MUỘN không dựng lại nó. */
describe('`0314` read-model khi hồ sơ bị xoá vĩnh viễn', () => {
  it('`policy.purged` xoá dòng (cả dòng sản phẩm); một sự kiện cũ đến sau cũng không dựng lại', async () => {
    const d = await draft({ name: 'Nhà thuốc Xoá Vĩnh Viễn' });
    await sync.refreshPolicy(d.id);
    expect(await rptRow(d.id)).toBeDefined();
    // Giả lập lượt xoá của `policy` (cùng cờ phiên mở khoá `forbid_delete_rejected`, `0143`).
    await withAdminDb(async (c) => {
      await c.query('BEGIN');
      await c.query(`SELECT set_config('csbh.xoa_vinh_vien', $1, true)`, [d.id]);
      await c.query(`DELETE FROM pol.policy WHERE id = $1`, [d.id]);
      await c.query('COMMIT');
    });
    await sync.handle({ routingKey: 'policy.purged', payload: { policyId: d.id } });
    expect(await rptRow(d.id)).toBeUndefined();
    const dong = await withAdminDb(async (c) =>
      Number((await c.query<{ n: string }>(`SELECT count(*) AS n FROM rpt.policy_line WHERE policy_id = $1`, [d.id])).rows[0]!.n),
    );
    expect(dong).toBe(0);
    await sync.handle({ routingKey: 'policy.tbp_sign', payload: { policyId: d.id } });
    expect(await rptRow(d.id)).toBeUndefined();
  });
});
