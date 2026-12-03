/**
 * NTF-07 … NTF-12, NTF-14, NTF-15 — hạn xử lý, nhắc trước một ngày, quá hạn.
 *
 * Không chờ 14 ngày thật: đồng hồ là một ĐẦU VÀO tiêm được, test đẩy nó tới ngày
 * 13 rồi ngày 14 và gọi thẳng vòng quét. Mọi thứ còn lại đều thật — Postgres
 * thật, Redis thật, RabbitMQ thật, thư đọc lại từ Mailpit.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { INestApplication } from '@nestjs/common';
import type { TestingModule } from '@nestjs/testing';
import { createTestApp as createPolicyApp, PolicyOutbox } from '@csbh/policy/testing';
import { createTestApp as createNotificationApp } from '@csbh/notification/testing';
import { createTestWorker, SlaService, Clock } from '@csbh/sla-worker/testing';
import { Bus, BUS } from '@csbh/bus';
import { CHU_BUOC, WAITING } from '@csbh/domain-policy';
import { readFileSync } from 'node:fs';
import {
  accessTokenFor,
  bootCatalogListening,
  bootCustomerListening,
  bootDocumentListening,
  bootIdentityListening,
  clearAccountCache,
  clearScopeCache,
  maDuyNhat,
  http,
  mailpitClear,
  withAdminDb,
  phanCongMacDinh,
  idNguoiDung,
  mstDuyNhat,
  voiDkkd,
} from './app.js';


const SEED_PW = 'Test@1234';
const P = 'ZZSLA';
const MAILPIT = process.env.MAILPIT_URL ?? 'http://mailpit:8025';

let identity: INestApplication;
let catalog: INestApplication;
let customer: INestApplication;
let policy: INestApplication;
let ntf: INestApplication;
let docApp: INestApplication;
let worker: TestingModule;
let sla: SlaService;
let clock: Clock;
let outbox: PolicyOutbox;
const restores: (() => void)[] = [];
const tok: Record<string, string> = {};

const uniq = (k: string) => maDuyNhat(P, k);

const ppost = async (path: string, body: object, who: string) =>
  (await http(policy)).post(path).set('Authorization', `Bearer ${tok[who]}`).send(body);
const pget = async (path: string, who: string) =>
  (await http(policy)).get(path).set('Authorization', `Bearer ${tok[who]}`);
const pput = async (path: string, body: object, who: string) =>
  (await http(policy)).put(path).set('Authorization', `Bearer ${tok[who]}`).send(body);
/**
 * MỌI hành động đi qua đây tự kèm người được phân công (`0031`).
 *
 * Xem `phanCongMacDinh`. Ca nào quan tâm tới người cụ thể thì truyền trong
 * `body` — nó nằm sau nên ghi đè mặc định.
 */
const act = async (id: string, action: string, who: string, body: object = {}) =>
  ppost(`/policies/${id}/actions/${action}`, { ...(await phanCongMacDinh(action)), ...body }, who);

// `0307` — `Snippet` là đầu thân thư: tiêu đề cố định theo hồ sơ, nên bước nằm ở dòng đầu thân thư.
const listMail = async (): Promise<{ ID: string; To: { Address: string }[]; Subject: string; Snippet: string }[]> => {
  const r = await fetch(`${MAILPIT}/api/v1/messages?limit=200`);
  return ((await r.json()) as { messages: { ID: string; To: { Address: string }[]; Subject: string; Snippet: string }[] })
    .messages;
};
const fullMail = async (id: string) =>
  (await (await fetch(`${MAILPIT}/api/v1/message/${id}`)).json()) as { Text: string; Subject: string };

async function waitMail(want: number, timeoutMs = 15_000) {
  const until = Date.now() + timeoutMs;
  let last = await listMail();
  while (Date.now() < until) {
    last = await listMail();
    if (last.length >= want) return last;
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error(`chỉ có ${last.length}/${want} thư sau ${timeoutMs}ms`);
}

const policyRow = (id: string) =>
  withAdminDb(async (c) => {
    const r = await c.query<{
      status: string;
      pending_step: string | null;
      sla_due_at: Date | null;
      sla_started_at: Date | null;
    }>(
      `SELECT status::text, pending_step::text, sla_due_at, sla_started_at
         FROM pol.policy WHERE id = $1`,
      [id],
    );
    return r.rows[0]!;
  });

// --- Dữ liệu nền -------------------------------------------------------------

let groupCode = '';

const makeProduct = async (): Promise<string> => {
  const c = await http(catalog);
  const r = await c
    .post('/catalog/products')
    .set('Authorization', `Bearer ${tok['admin01']}`)
    .send({
      code: uniq('SP'),
      name: 'Nutricare Gold',
      groupCode,
      price: '100000',
    });
  await c
    .post(`/catalog/products/${r.body.id}/prices`)
    .set('Authorization', `Bearer ${tok['admin01']}`)
    .send({ priceType: 'GIA_BAN_CONG_TY', amount: '100000', effectiveFrom: '2020-01-01' });
  return r.body.id as string;
};

const makeCustomer = async (who = 'tdv01') => {
  const r = await (await http(customer))
    .post('/customers')
    .set('Authorization', `Bearer ${tok[who]}`)
    .send(voiDkkd({
      code: uniq('KH'),
      name: 'Nhà thuốc Minh Châu',
      customerType: 1,
      province: 'Hà Nội',
      streetWard: 'Số 8 Tôn Thất Thuyết',
      ownerName: 'Trần Thị Mỹ Hạnh',
      nguoiPhuTrachMaHang: 'Người phụ trách', coSoYTe: 'Cơ sở y tế',
      // `0104` — gửi duyệt đòi đủ MST và chức danh, nên khách hàng
      // của bộ test phải giống khách hàng thật.
      ownerTitle: 'Chu ho',
      idNumber: mstDuyNhat(), phone: '0900000000' }));
  if (r.status !== 201) throw new Error(`tạo khách hàng hỏng: ${JSON.stringify(r.body)}`);
  return r.body.id as string;
};

/** Hồ sơ đã gửi duyệt — đang chờ Trưởng bộ phận, đồng hồ SLA bắt đầu chạy. */
/**
 * `tbp` cho phép gửi tới một Trưởng bộ phận KHÁC người mặc định (`0031`).
 *
 * Trước đây "hồ sơ này của tbp02" là hệ quả của cây tổ chức — tdv03 do tbp02
 * duyệt. Giờ nó là một lựa chọn tại chỗ, nên ca kiểm thử phải nói ra lựa chọn ấy.
 */
async function submitted(who = 'tdv01', tbp = 'tbp01'): Promise<string> {
  const customerId = await makeCustomer(who);
  const productId = await makeProduct();
  const r = await ppost(
    '/policies',
    { customerId, lines: [{ productId, wholesalePrice: '90000', cpbh: ['3000'] }] },
    who,
  );
  if (r.status !== 201) throw new Error(`lập hồ sơ hỏng: ${JSON.stringify(r.body)}`);
  const id = await idNguoiDung();
  expect(
    (await act(r.body.id, 'SUBMIT', who, { tbpUserId: id[tbp]! })).status,
    `gửi duyệt hỏng cho ${who}`,
  ).toBe(200);

  // Đánh dấu thư "gửi duyệt" là đã phát. File test này chỉ quan tâm thư của
  // sla-worker; để nguyên thì mọi phép đếm thư đều cộng thêm một thư của bước
  // gửi duyệt, và thư đó lại tới TRƯỚC nên `flush(1)` bắt nhầm nó.
  await withAdminDb(async (c) => {
    await c.query(`UPDATE pol.outbox SET published_at = now() WHERE published_at IS NULL`);
  });
  return r.body.id as string;
}

beforeAll(async () => {
  const i = await bootIdentityListening();
  identity = i.app;
  restores.push(i.restore);
  await clearAccountCache();
  await clearScopeCache();
  for (const u of ['tdv01', 'tdv03', 'tbp01', 'tbp02', 'kt01', 'sa01', 'admin01', 'bld01']) {
    tok[u] = await accessTokenFor(identity, u, SEED_PW);
  }

  const c = await bootCatalogListening();
  catalog = c.app;
  restores.push(c.restore);
  const cu = await bootCustomerListening();
  customer = cu.app;
  restores.push(cu.restore);

  policy = await createPolicyApp();
  outbox = policy.get(PolicyOutbox);
  /*
   * `policy` phải NGHE cổng (P344): lượt dọn dữ liệu gọi `document` dọn tệp bình luận, và
   * `document` hỏi `policy` tệp nào phải dọn (`0263`). Tới P343 ca kiểm xanh chỉ vì CSDL kiểm
   * chưa có tệp bình luận nào quá 24 giờ — khi tệp của các lượt chạy trước tới tuổi ấy, lời hỏi
   * sang một `POLICY_URL` không ai nghe làm cả bốn ca dọn dữ liệu đỏ với `fetch failed`.
   */
  await policy.listen(0, '127.0.0.1');
  {
    const cong = (policy.getHttpServer() as { address(): { port: number } }).address().port;
    const truoc = process.env.POLICY_URL;
    process.env.POLICY_URL = `http://127.0.0.1:${cong}`;
    restores.push(() => {
      if (truoc === undefined) delete process.env.POLICY_URL;
      else process.env.POLICY_URL = truoc;
    });
  }

  const purge = new Bus();
  await purge.declareConsumer(
    BUS.queues.notification,
    BUS.queues.notificationDlq,
    BUS.bindings.notification,
  );
  const ch = await purge.channel();
  await ch.purgeQueue(BUS.queues.notification);
  await purge.close();

  // Mọi hồ sơ đang chờ của các file test khác đều có hạn 14 ngày và sẽ lọt vào
  // vòng quét ở đây. Đẩy hạn của chúng ra xa để phép đếm chỉ tính hồ sơ của file này.
  await withAdminDb(async (db) => {
    await db.query(`UPDATE pol.outbox SET published_at = now() WHERE published_at IS NULL`);
    await db.query(
      `UPDATE pol.policy SET sla_due_at = now() + interval '3650 days',
                             sla_started_at = now()
        WHERE sla_due_at IS NOT NULL`,
    );
  });

  ntf = await createNotificationApp();
  // `0263` — lượt dọn dữ liệu gọi sang `document` để dọn tệp bình luận.
  const d = await bootDocumentListening();
  docApp = d.app;
  restores.push(d.restore);
  worker = await createTestWorker();
  sla = worker.get(SlaService);
  clock = worker.get(Clock);

  const g = await (await http(catalog))
    .post('/catalog/product-groups')
    .set('Authorization', `Bearer ${tok['admin01']}`)
    .send({ code: uniq('NHOM'), name: 'Nhom SLA' });
  groupCode = g.body.code as string;
}, 120_000);

afterAll(async () => {
  clock?.reset();
  await worker?.close();
  await docApp?.close();
  await ntf?.close();
  await policy?.close();
  await customer?.close();
  await catalog?.close();
  await identity?.close();
  for (const r of restores) r();
  // Trả cấu hình SLA về mặc định để file test khác không phụ thuộc thứ tự chạy.
  await withAdminDb(async (c) => {
    await c.query(`UPDATE pol.sla_config SET days = 14 WHERE id`);
  });
});

/**
 * Đẩy hạn của MỌI hồ sơ đang chờ ra xa trước mỗi test.
 *
 * Vòng quét là toàn cục — nó không biết test nào đang chạy. Hồ sơ do test trước
 * để lại vẫn đang chờ với hạn 14 ngày, nên lượt quét sau khi đẩy đồng hồ 13 ngày
 * sẽ nhắc cả chúng, và mọi phép đếm đều lệch. Đây không phải chuyện riêng của
 * test: nó phản ánh đúng việc worker chạy trên toàn bộ CSDL.
 */
/**
 * Đẩy mọi hồ sơ CÓ SẴN ra khỏi tầm với của vòng quét.
 *
 * CSDL của bộ test không được dọn giữa các lượt chạy, nên nó tích lại hàng trăm
 * hồ sơ từ mọi file test khác. Đẩy hạn của chúng đi 10 năm thì vòng quét chỉ
 * còn thấy đúng hồ sơ mà ca kiểm thử vừa dựng.
 *
 * `overdue_at` phải đẩy theo (`0047`), và đây là chỗ đã hỏng thật: vòng quét tự
 * xoá không nhìn `sla_due_at` mà nhìn `overdue_at`, nên hàng chục hồ sơ quá hạn
 * tồn từ trước bị xoá sạch ngay ở lần quét đầu tiên — kéo theo hàng chục lá thư
 * làm sai lệch mọi phép đếm thư của cả file.
 */
const parkExistingPolicies = () =>
  withAdminDb(async (c) => {
    await c.query(
      `UPDATE pol.policy SET sla_due_at = now() + interval '3650 days', sla_started_at = now()
        WHERE sla_due_at IS NOT NULL`,
    );
    await c.query(
      `UPDATE pol.policy SET overdue_at = now() + interval '3650 days'
        WHERE status = 'QUA_HAN_DUYET'`,
    );
  });

beforeEach(async () => {
  clock.reset();
  await parkExistingPolicies();
  await mailpitClear();
});

/** Bơm outbox rồi chờ notification gửi xong. */
const flush = async (want: number) => {
  await outbox.pumpOnce();
  return waitMail(want);
};

/**
 * Chờ tới khi hộp thư có một lá mang tiêu đề chứa `khoa` (`0192`).
 *
 * `waitMail(1)` trả về ngay khi hộp thư có MỘT lá bất kỳ — và hộp thư ở đây gần
 * như không bao giờ trống, vì các bước dựng hồ sơ (gửi duyệt, ký số) đã sinh thư
 * trước đó. Nên nó không chứng minh được rằng lá thư SLA đã tới; đọc `mails[0]`
 * sau đó là đọc lá của bước khác.
 *
 * Khoảng hở này có sẵn, chỉ chưa cắn: tới `0191` mỗi bước sinh một lá và phép
 * đếm tình cờ khớp. Từ `0192` một bước sinh hai lá, và nó cắn.
 */
async function doiThuSla(khoa: string, timeoutMs = 15_000) {
  // BƠM TRƯỚC: `OUTBOX_AUTO_PUMP=0` trong bộ test, nên sự kiện còn nằm nguyên
  // trong outbox chứ chưa tới hộp thư.
  await outbox.pumpOnce();
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    const thu = (await listMail()).find((m) => m.Snippet.includes(khoa));
    if (thu) return thu;
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error(`không có thư nào mang tiêu đề chứa "${khoa}" sau ${timeoutMs}ms`);
}


// =============================================================================
// SLA đặt hạn: 14 ngày, tính cả cuối tuần
// =============================================================================

describe('NTF-08 SLA tính cả thứ bảy và chủ nhật', () => {
  it('hạn đúng bằng ngày bắt đầu chờ cộng 14 ngày, không trừ ngày nghỉ nào', async () => {
    const id = await submitted();
    const row = await policyRow(id);

    expect(row.status).toBe('CHO_TBP_DUYET');
    expect(row.sla_started_at).not.toBeNull();
    const days =
      (row.sla_due_at!.getTime() - row.sla_started_at!.getTime()) / (24 * 60 * 60 * 1000);
    // Đúng 14,0 — không có lịch làm việc, không có ngày lễ. Nếu về sau ai thêm
    // logic trừ cuối tuần thì con số này sẽ thành 18 hoặc 20 và test đỏ ngay.
    expect(days).toBeCloseTo(14, 5);
  }, 60_000);
});

// =============================================================================
// NTF-09 · NTF-14 — nhắc trước một ngày, đúng MỘT lần
// =============================================================================

describe('NTF-09 đẩy đồng hồ tới ngày thứ 13', () => {
  it('gửi đúng một thư nhắc, cron chạy lại không gửi thêm', async () => {
    const id = await submitted();
    clock.advanceDays(13);

    const first = await sla.scan();
    expect(first.reminded).toBe(1);
    expect(first.overdue).toBe(0);

    // Cron chạy 5 phút một lần: trong ngày thứ 13 nó gặp hồ sơ này 288 lần.
    for (let i = 0; i < 3; i++) expect((await sla.scan()).reminded).toBe(0);

    const mails = await flush(1);
    expect(mails.length).toBe(1);
    const m = await fullMail(mails[0]!.ID);
    expect(m.Text.split('\n')[0]).toContain('Sắp quá hạn');
    /*
     * CHỈ người phải thao tác (`0047`), không kèm TDV lập hồ sơ.
     *
     * Thư nhắc là cú huých tới người còn kịp làm gì đó. Gửi rộng thì phần lớn
     * người nhận không làm gì được với nó và học rất nhanh cách bỏ qua cả loại
     * thư này — kể cả lá *đã quá hạn* sau đó, lá họ thật sự cần đọc.
     *
     * Thư QUÁ HẠN vẫn gửi rộng: lúc ấy là tin phải báo, không còn là việc phải làm.
     */
    expect(mails[0]!.To.map((t) => t.Address).sort()).toEqual(['tbp01@csbh.test']);
    // `0066`: nhãn bước không còn số thứ tự.
    expect(m.Text).toContain('Bước đang duyệt: Trưởng bộ phận duyệt và ký số');
    expect(m.Text).not.toMatch(/Bước \d/);

    /*
     * `0066` M-01 — dòng "Hạn xử lý" phải là GIỜ VIỆT NAM, không phải ISO thô.
     *
     * Trước đó nó in `2026-09-03T07:00:00.000Z` trong khi mọi dòng khác của
     * chính lá thư ấy đã đổi sang giờ Việt Nam. Người nhận đọc lệch 7 tiếng, và
     * lệch theo đúng hướng làm họ tưởng mình đã trễ.
     */
    expect(m.Text).toMatch(/Hạn xử lý:\s+\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}/);
    expect(m.Text).not.toContain('T00:00:00');
    expect(m.Text).not.toMatch(/\d{4}-\d{2}-\d{2}T/);

    /*
     * `0066` M-03 — MỌI dòng nhãn–giá trị bắt đầu giá trị ở cùng một cột.
     *
     * Kiểm bằng cách so vị trí của giá trị chứ không so số khoảng trắng: đó là
     * thứ mắt người nhìn thấy. Ca này cũng là chốt chặn cho một lỗi âm thầm —
     * nhãn tiếng Việt lưu ở dạng NFD thì `String.length` đếm thừa và cả khối
     * lệch, mà mã nguồn nhìn vẫn y hệt.
     */
    const khoi = m.Text.replace(/\r\n/g, '\n').split('\n\n')[1]!.split('\n');
    // Sáu trường bắt buộc cộng dòng "Hạn xử lý" của riêng thư nhắc.
    expect(khoi, `khối trường sai: ${JSON.stringify(khoi)}`).toHaveLength(7);
    const cot = khoi.map((d) => d.length - d.replace(/^[^:]+:\s+/, '').length);
    expect(new Set(cot).size, `giá trị lệch cột: ${JSON.stringify(cot)}`).toBe(1);

    const row = await policyRow(id);
    expect(row.status).toBe('CHO_TBP_DUYET'); // nhắc thôi, chưa quá hạn
  }, 90_000);

  it('`0046` quét suốt 24 giờ cuối, đi qua nửa đêm, vẫn ĐÚNG MỘT thư nhắc', async () => {
    /*
     * Ca kiểm thử mà lỗi `0046` lọt qua được, và vì sao nó lọt.
     *
     * Bản cũ khoá chống trùng theo `(hồ sơ, loại, NGÀY GỬI)`. Ca ở trên quét bốn
     * lần tại CÙNG một thời điểm nên bốn lần đều rơi vào một ngày lịch — khoá
     * giữ đúng, và không ai thấy gì bất thường.
     *
     * Nhưng cửa sổ nhắc rộng đúng 24 giờ, nên nó luôn vắt qua một ranh giới
     * ngày. Sang ngày mới là khoá mở lại, và người nhận có lá thư thứ hai nói y
     * hệt lá thứ nhất. Đổi múi giờ không cứu được — ranh giới chỉ dời đi.
     *
     * Nên ca này quét ĐI QUA ranh giới ấy: từng giờ một, suốt 23 giờ cuối. Dù
     * bộ test chạy vào giờ nào trong ngày thì cũng chắc chắn cắt qua ít nhất một
     * nửa đêm — cả nửa đêm UTC lẫn nửa đêm giờ Việt Nam.
     */
    const id = await submitted();
    clock.advanceDays(13);

    expect((await sla.scan()).reminded).toBe(1);

    let themNhac = 0;
    for (let gio = 0; gio < 23; gio++) {
      clock.advanceHours(1);
      const r = await sla.scan();
      themNhac += r.reminded;
      // Chưa tới hạn thì chưa được chuyển Quá hạn duyệt — nếu đỏ ở đây thì cửa
      // sổ nhắc và mốc hạn đã lệch nhau, chứ không phải chuyện chống trùng.
      expect(r.overdue, `giờ thứ ${gio + 1} đã chuyển quá hạn`).toBe(0);
    }
    expect(themNhac, 'nhắc thêm sau khi qua nửa đêm').toBe(0);

    const rows = await withAdminDb(async (c) => {
      const r = await c.query(`SELECT 1 FROM pol.sla_reminder WHERE policy_id = $1`, [id]);
      return r.rowCount;
    });
    expect(rows).toBe(1);

    // Và chốt ở chỗ người dùng thật sự nhìn: hộp thư có đúng một lá.
    const mails = await flush(1);
    expect(mails.filter((m) => m.Snippet.includes('Sắp quá hạn')).length).toBe(1);
  }, 120_000);

  it('`0046` gửi lại trong cùng NGÀY thì lần chờ mới vẫn có thư nhắc riêng', async () => {
    /*
     * Mặt trái của cùng một quyết định, và là lý do khoá không phải là "ngày của
     * mốc hạn" — cách sửa ấy chặn được thư trùng nhưng lại NUỐT MẤT thư thật.
     *
     * TBP trả lại lúc 10 giờ, TDV sửa xong gửi lại lúc 14 giờ cùng ngày: hai lần
     * chờ có hai mốc hạn cách nhau 4 tiếng, nhưng TRÙNG NGÀY. Khoá theo ngày hạn
     * sẽ coi lần chờ thứ hai là đã nhắc rồi, và hồ sơ ấy im lặng chạy tới lúc
     * quá hạn.
     *
     * Mốc hạn là một timestamp nên hai lần chờ luôn khác khoá.
     */
    const id = await submitted();
    clock.advanceDays(13);
    expect((await sla.scan()).reminded).toBe(1);

    // Lần chờ thứ hai: hạn muộn hơn vài giờ, vẫn cùng ngày lịch với hạn cũ.
    await withAdminDb(async (c) => {
      await c.query(
        `UPDATE pol.policy
            SET sla_started_at = sla_started_at + interval '4 hours',
                sla_due_at = sla_due_at + interval '4 hours',
                row_version = row_version + 1
          WHERE id = $1`,
        [id],
      );
    });

    // Hạn lùi 4 tiếng thì hồ sơ tạm rời khỏi cửa sổ 24 giờ — đẩy đồng hồ theo cho
    // nó vào lại. Không đẩy thì ca này đỏ vì cửa sổ, chứ không vì chuyện chống
    // trùng, và nó sẽ nói sai chuyện nó đang kiểm.
    expect((await sla.scan()).reminded, 'chưa tới cửa sổ mà đã nhắc').toBe(0);
    clock.advanceHours(4);

    expect((await sla.scan()).reminded, 'lần chờ mới bị nuốt mất thư nhắc').toBe(1);

    const rows = await withAdminDb(async (c) => {
      const r = await c.query(`SELECT 1 FROM pol.sla_reminder WHERE policy_id = $1`, [id]);
      return r.rowCount;
    });
    expect(rows).toBe(2);
  }, 120_000);

  it('NTF-14 worker restart giữa chừng cũng không gửi nhắc trùng', async () => {
    const id = await submitted();
    clock.advanceDays(13);
    expect((await sla.scan()).reminded).toBe(1);

    // Dựng một bản worker MỚI — mô phỏng container restart. Bộ nhớ tiến trình
    // mất sạch; chốt chống trùng phải nằm ở CSDL thì mới còn.
    const restarted = await createTestWorker();
    try {
      const sla2 = restarted.get(SlaService);
      restarted.get(Clock).advanceDays(13);
      expect((await sla2.scan()).reminded).toBe(0);
    } finally {
      await restarted.close();
    }

    const rows = await withAdminDb(async (c) => {
      const r = await c.query(`SELECT 1 FROM pol.sla_reminder WHERE policy_id = $1`, [id]);
      return r.rowCount;
    });
    expect(rows).toBe(1);
  }, 90_000);
});

// =============================================================================
// NTF-15 — hai bản worker chạy cùng lúc
// =============================================================================

describe('NTF-15 chạy hai bản sla-worker', () => {
  it('khoá phân tán Redis: chỉ một bản thực thi vòng quét', async () => {
    const { default: Redis } = await import('ioredis');
    const r = new Redis(process.env.REDIS_URL ?? 'redis://redis:6379');
    await r.set('csbh:sla:scan', 'ban-khac-dang-giu', 'PX', 30_000);
    try {
      const res = await sla.scan();
      expect(res.skipped).toBe(true);
      expect(res.scanned).toBe(0);
    } finally {
      await r.del('csbh:sla:scan');
      await r.quit();
    }
  }, 60_000);

  it('hai bản quét đồng thời vẫn chỉ ra MỘT thư nhắc', async () => {
    const id = await submitted();
    const second = await createTestWorker();
    try {
      clock.advanceDays(13);
      second.get(Clock).advanceDays(13);

      const [a, b] = await Promise.all([sla.scan(), second.get(SlaService).scan()]);
      // Bản nào thắng không quan trọng; tổng số lần nhắc mới quan trọng.
      expect((a.reminded ?? 0) + (b.reminded ?? 0)).toBe(1);
    } finally {
      await second.close();
    }

    const rows = await withAdminDb(async (c) => {
      const r = await c.query(`SELECT 1 FROM pol.sla_reminder WHERE policy_id = $1`, [id]);
      return r.rowCount;
    });
    expect(rows).toBe(1);
  }, 90_000);
});

// =============================================================================
// NTF-08 · NTF-10 · NTF-11 — quá hạn và đi tiếp đúng nhánh cũ
// =============================================================================

describe('NTF-08 · NTF-10 đẩy đồng hồ tới ngày thứ 14', () => {
  it('chuyển Quá hạn duyệt và LƯU KÈM bước đang chờ', async () => {
    const id = await submitted();
    clock.advanceDays(14);

    const res = await sla.scan();
    expect(res.overdue).toBe(1);

    const row = await policyRow(id);
    expect(row.status).toBe('QUA_HAN_DUYET');
    // Không có cột này thì sau khi quá hạn không ai biết hồ sơ đang chờ ai.
    expect(row.pending_step).toBe('B4_TBP_DUYET');

    /*
     * Tìm theo TIÊU ĐỀ, không lấy lá mới nhất (`0192`): hộp thư còn lá của lượt
     * gửi duyệt, và từ `0192` một bước có thể để lại hai lá — "lá mới nhất" thôi
     * là một cách chỉ đúng lá thư mình đang nói tới.
     */
    const qh = await doiThuSla('đã quá hạn duyệt');
    const m = await fullMail(qh.ID);
    // `QUA_HAN_DUYET` là trạng thái KẾT THÚC nên không còn chủ bước: cả hai
    // người nhận cùng một lá TIN, và tiêu đề nói thẳng là không duyệt tiếp được nữa (`0310`: TDV vẫn XOÁ được).
    //
    // `0195` gỡ nhãn *Để bạn biết* khỏi tiêu đề, nên bậc đọc ở hai chỗ còn nói
    // ra nó: đoạn giải thích trong thân thư, và liên kết trỏ vào nhật ký.
    expect(m.Text.split('\n')[0]).toContain('không duyệt tiếp được nữa');
    expect(m.Text.split('\n')[0]).not.toContain('Để bạn biết');
    expect(m.Text).toContain('chỉ để bạn biết');
    expect(m.Text).toContain('/nhat-ky');
    expect(qh.To.map((t) => t.Address).sort()).toEqual([
      'tbp01@csbh.test',
      'tdv01@csbh.test',
    ]);

    // Quét lại không đánh dấu lần hai — hồ sơ đã rời khỏi bốn trạng thái chờ.
    expect((await sla.scan()).overdue).toBe(0);
  }, 90_000);

  it('quá hạn ở bước Kế toán thì lưu đúng bước của kế toán', async () => {
    const id = await submitted();
    await act(id, 'TBP_SIGN', 'tbp01');
    clock.advanceDays(14);

    expect((await sla.scan()).overdue).toBe(1);
    const row = await policyRow(id);
    expect(row.status).toBe('QUA_HAN_DUYET');
    expect(row.pending_step).toBe('B6_KT_L1');

    /*
     * BA người, MỘT lá (`0192`).
     *
     * `RECIPIENTS` của `SLA_OVERDUE` gọi tên Kế toán (chủ bước hồ sơ chết ở đó)
     * và TDV; `observers` thêm Trưởng bộ phận, người đã ký rồi chuyển đi.
     *
     * Tới `0191` đó là HAI lá — lá chính cho hai người có tên, lá "để biết" cho
     * người đã tác động — vì chúng dẫn đi hai chỗ khác nhau. Từ `0192` liên kết
     * đi theo BẬC chứ không theo đường mà người ta lọt vào danh sách, mà
     * `QUA_HAN_DUYET` không có chủ bước nên cả ba đều ở bậc TIN: cùng tiêu đề,
     * cùng thân thư, cùng liên kết. Hai lá giống hệt nhau thì gộp làm một.
     *
     * Ai được báo thì KHÔNG đổi — vẫn đúng ba người ấy.
     */
    const qh = await doiThuSla('đã quá hạn duyệt');
    expect(qh.To.map((t) => t.Address).sort()).toEqual([
      'kt01@csbh.test',
      'tbp01@csbh.test',
      'tdv01@csbh.test',
    ]);
  }, 90_000);
});

describe('`0047` quá hạn là KẾT THÚC — đảo ngược NTF-11', () => {
  /*
   * YCNV mục 4 và tiêu chí NTF-11 chốt điều ngược lại: hồ sơ quá hạn "đi tiếp
   * đúng nhánh cũ", người phụ trách xử lý muộn thì mọi thứ chạy tiếp bình
   * thường. Khách hàng đổi ý ngày 18/08 — quá hạn là chết.
   *
   * Giữ nguyên tên NTF-11 trong tiêu đề để tra ngược ra được quyết định cũ. Ca
   * kiểm thử cũ khẳng định `TBP_SIGN` trả 200; giờ nó phải trả 409.
   */
  it('người phụ trách KHÔNG thao tác được nữa, kể cả đúng vai trò đúng bước', async () => {
    const id = await submitted();
    clock.advanceDays(14);
    expect((await sla.scan()).overdue).toBe(1);
    expect((await policyRow(id)).status).toBe('QUA_HAN_DUYET');

    const signed = await act(id, 'TBP_SIGN', 'tbp01');
    expect(signed.status).toBe(409);
    expect(signed.body.code).toBe('POLICY_OVERDUE');
    // Thông báo phải nói VIỆC PHẢI LÀM, không chỉ nói không được: hồ sơ sắp biến
    // mất và cách duy nhất là lập bản mới.
    expect(signed.body.message).toContain('lập một hồ sơ mới');
    expect(signed.body.pendingStep).toBe('B4_TBP_DUYET');

    // Không nước nào đi ra được, kể cả của người lập.
    //
    // Chỉ thử người CÓ TRONG PHẠM VI hồ sơ này. Kế toán và Sale Admin chưa được
    // phân công vào hồ sơ đang ở bước TBP, nên họ nhận 403 vì phạm vi — cũng là
    // chặn, nhưng chặn ở lớp khác và không nói gì về `0047`.
    for (const [who, hd] of [
      ['tdv01', 'RESUBMIT_AFTER_EDIT'],
    ] as const) {
      const r = await act(id, hd, who);
      expect(r.status, `${who}/${hd}`).toBe(409);
      expect(r.body.code, `${who}/${hd}`).toBe('POLICY_OVERDUE');
    }

    // Trạng thái không nhúc nhích sau tất cả những lần thử trên.
    expect((await policyRow(id)).status).toBe('QUA_HAN_DUYET');
  }, 120_000);

  it('dải nút Thao tác rỗng — giao diện không mời bấm thứ sẽ hỏng', async () => {
    const id = await submitted();
    clock.advanceDays(14);
    await sla.scan();

    for (const who of ['tdv01', 'tbp01']) {
      const r = await pget(`/policies/${id}/allowed-actions`, who);
      expect(r.status).toBe(200);
      expect(r.body.allowed, who).toEqual([]);
    }
  }, 90_000);

  it('rời khỏi hộp việc — không ai còn việc gì với nó', async () => {
    const id = await submitted();
    const truoc = ((await pget('/policies/inbox?limit=200', 'tbp01')).body.items as { id: string }[])
      .map((x) => x.id);
    expect(truoc).toContain(id);

    clock.advanceDays(14);
    await sla.scan();

    const sau = ((await pget('/policies/inbox?limit=200', 'tbp01')).body.items as { id: string }[])
      .map((x) => x.id);
    expect(sau, 'hồ sơ chết vẫn nằm trong hộp việc').not.toContain(id);
  }, 90_000);
});

describe('`0047` tự xoá sau 3 ngày quá hạn', () => {
  it('chưa đủ 3 ngày thì KHÔNG xoá', async () => {
    const id = await submitted();
    clock.advanceDays(14);
    expect((await sla.scan()).overdue).toBe(1);

    clock.advanceDays(2);
    expect((await sla.scan()).discarded).toBe(0);
    expect((await policyRow(id)).status).toBe('QUA_HAN_DUYET');
  }, 120_000);

  it('đủ 3 ngày thì chuyển Đã xoá, và NHẬT KÝ CÒN NGUYÊN', async () => {
    const id = await submitted();
    clock.advanceDays(14);
    await sla.scan();

    clock.advanceDays(3);
    expect((await sla.scan()).discarded).toBe(1);

    const row = await policyRow(id);
    expect(row.status).toBe('DA_XOA');

    /*
     * Điều quan trọng nhất của cả nhóm này: "xoá" KHÔNG xoá gì cả.
     *
     * Đúng nghĩa như `0035` và `0039` — đổi trạng thái, ghi thêm một dòng nhật
     * ký. Nội dung hồ sơ, dòng sản phẩm, mốc thời gian, chuỗi sự kiện đều còn.
     */
    const events = (await pget(`/policies/${id}/events`, 'tdv01')).body as { action: string }[];
    expect(events.map((e) => e.action)).toEqual([
      'CREATE',
      'SUBMIT',
      'SLA_OVERDUE',
      'SLA_DISCARDED',
    ]);

    const lines = await withAdminDb(async (c) => {
      const r = await c.query(`SELECT 1 FROM pol.policy_line WHERE policy_id = $1`, [id]);
      return r.rowCount;
    });
    expect(lines, 'dòng sản phẩm bị xoá mất').toBeGreaterThan(0);
  }, 120_000);

  it('quét lại lần nữa KHÔNG xoá thêm lần thứ hai', async () => {
    const id = await submitted();
    clock.advanceDays(14);
    await sla.scan();
    clock.advanceDays(3);
    expect((await sla.scan()).discarded).toBe(1);

    // `DA_XOA` không còn khớp điều kiện quét, nên vòng sau bỏ qua. Nếu điều kiện
    // ấy hỏng thì mỗi 5 phút lại thêm một dòng nhật ký và một lá thư.
    for (let i = 0; i < 3; i++) expect((await sla.scan()).discarded).toBe(0);

    const events = (await pget(`/policies/${id}/events`, 'tdv01')).body as { action: string }[];
    expect(events.filter((e) => e.action === 'SLA_DISCARDED')).toHaveLength(1);
  }, 120_000);
  it('báo cho người lập VÀ người phụ trách bước hồ sơ chết ở đó', async () => {
    const id = await submitted();
    clock.advanceDays(14);
    await sla.scan();
    await flush(1); // lá thư quá hạn
    await mailpitClear();

    clock.advanceDays(3);
    expect((await sla.scan()).discarded).toBe(1);

    const mails = await flush(1);
    const m = mails.find((x) => x.Snippet.includes('đã xoá hồ sơ quá hạn'));
    expect(m, 'không có thư báo hồ sơ bị xoá').toBeDefined();
    // TDV lập hồ sơ — công sức của họ vừa mất, và việc phải làm là lập lại.
    // TBP — người đã để nó chết.
    expect(m!.To.map((t) => t.Address).sort()).toEqual(['tbp01@csbh.test', 'tdv01@csbh.test']);
  }, 120_000);
});

describe('`0310` TDV xoá tay hồ sơ quá hạn — không đợi 3 ngày', () => {
  const pdel = async (path: string, who: string) =>
    (await http(policy)).delete(path).set('Authorization', `Bearer ${tok[who]}`);

  it('xoá ngay khi vừa quá hạn: sang Đã xoá, giữ bước đã chết, và vòng quét 3 ngày KHÔNG đụng lại', async () => {
    const id = await submitted();
    clock.advanceDays(14);
    expect((await sla.scan()).overdue).toBe(1);
    expect((await pget(`/policies/${id}`, 'tdv01')).body.xoaDuoc, 'nút Xoá phải hiện').toBe(true);

    expect((await pdel(`/policies/${id}`, 'tdv01')).status).toBe(204);
    const row = await policyRow(id);
    expect(row.status).toBe('DA_XOA');
    // `pending_step` GIỮ — cùng dữ liệu với đường tự động (`discardOne`), không lệch theo người bấm.
    const buoc = await withAdminDb(async (c) =>
      (await c.query<{ s: string | null }>(`SELECT pending_step::text AS s FROM pol.policy WHERE id = $1`, [id]))
        .rows[0]!.s,
    );
    expect(buoc).toBe('B4_TBP_DUYET');

    clock.advanceDays(3);
    expect((await sla.scan()).discarded, 'vòng quét xoá lần hai một hồ sơ đã xoá tay').toBe(0);
    const events = (await pget(`/policies/${id}/events`, 'tdv01')).body as {
      action: string;
      fromStatus?: string;
    }[];
    expect(events.map((e) => e.action)).toEqual(['CREATE', 'SUBMIT', 'SLA_OVERDUE', 'DELETE']);
  }, 120_000);

  it('hệ thống đã tự xoá rồi thì lượt xoá tay trả 403, không ghi thêm dòng nhật ký nào', async () => {
    const id = await submitted();
    clock.advanceDays(14);
    await sla.scan();
    clock.advanceDays(3);
    expect((await sla.scan()).discarded).toBe(1);

    const r = await pdel(`/policies/${id}`, 'tdv01');
    expect(r.status).toBe(403);
    expect(r.body.code).toBe('ONLY_EDITABLE_DELETABLE');
    const events = (await pget(`/policies/${id}/events`, 'tdv01')).body as { action: string }[];
    expect(events.map((e) => e.action)).toEqual(['CREATE', 'SUBMIT', 'SLA_OVERDUE', 'SLA_DISCARDED']);
  }, 120_000);
});

// =============================================================================
// NTF-07 — trang chủ: việc đang chờ chính tôi
// =============================================================================

describe('NTF-07 trang chủ theo từng vai trò', () => {
  it('mỗi vai trò chỉ thấy hồ sơ đang chờ CHÍNH MÌNH xử lý', async () => {
    const waitingTbp = await submitted();
    const waitingKt = await submitted();
    await act(waitingKt, 'TBP_SIGN', 'tbp01');

    const inbox = async (who: string) =>
      ((await pget('/policies/inbox?limit=200', who)).body.items as { id: string }[]).map(
        (x) => x.id,
      );

    const tbp = await inbox('tbp01');
    expect(tbp).toContain(waitingTbp);
    expect(tbp).not.toContain(waitingKt);

    const kt = await inbox('kt01');
    expect(kt).toContain(waitingKt);
    expect(kt).not.toContain(waitingTbp);

    // TDV chỉ thấy hồ sơ bị trả về cho mình sửa; hai hồ sơ trên đang ở tay người khác.
    const tdv = await inbox('tdv01');
    expect(tdv).not.toContain(waitingTbp);
    expect(tdv).not.toContain(waitingKt);

    // Ban lãnh đạo chỉ đọc, Quản trị nằm ngoài luồng duyệt: không có việc nào.
    expect((await pget('/policies/inbox', 'bld01')).body.items).toEqual([]);
    expect((await pget('/policies/inbox', 'admin01')).body.items).toEqual([]);
  }, 120_000);

  it('`0047` hồ sơ SẮP quá hạn được đánh dấu; hồ sơ ĐÃ quá hạn rời hộp việc', async () => {
    /*
     * Đảo chiều so với bản trước, vốn khẳng định hồ sơ quá hạn VẪN hiện ở đúng ô
     * của người phải xử lý — đúng khi họ còn xử lý được. Từ `0047` họ không xử
     * lý được nữa, nên để nó lại là bày một dòng không bấm được gì.
     *
     * Thứ thay chỗ nó là cờ `sapQuaHan`: hồ sơ còn dưới 24 giờ, còn CỨU ĐƯỢC.
     */
    const id = await submitted();

    /*
     * Đặt THẲNG hạn vào CSDL, không đẩy đồng hồ tiêm.
     *
     * Cờ `sapQuaHan` tính bằng `now()` của Postgres — hộp việc là API người dùng
     * gọi thật, không có đồng hồ nào tiêm được vào đó. Đẩy đồng hồ ứng dụng thì
     * Postgres không hay biết gì và cờ vĩnh viễn bằng `false`. Đây đúng là cái
     * bẫy ghi ở đầu `clock.ts`, và tôi đã dính nó một lượt.
     */
    await withAdminDb(async (c) => {
      await c.query(
        `UPDATE pol.policy SET sla_due_at = now() + interval '12 hours' WHERE id = $1`,
        [id],
      );
    });

    const sap = (await pget('/policies/inbox?limit=200', 'tbp01')).body.items as {
      id: string;
      sapQuaHan: boolean;
      status: string;
    }[];
    const truoc = sap.find((x) => x.id === id);
    expect(truoc, 'hồ sơ sắp quá hạn phải còn trong hộp việc').toBeDefined();
    expect(truoc!.sapQuaHan).toBe(true);
    expect(truoc!.status).toBe('CHO_TBP_DUYET');

    // Quá hạn: chết, rời hộp việc của tất cả mọi người.
    clock.advanceDays(14);
    expect((await sla.scan()).overdue).toBe(1);
    for (const who of ['tbp01', 'kt01', 'tdv01', 'sa01']) {
      const items = (await pget('/policies/inbox?limit=200', who)).body.items as { id: string }[];
      expect(items.map((x) => x.id), `${who} còn thấy hồ sơ đã chết`).not.toContain(id);
    }
  }, 120_000);

  it('không thấy hồ sơ ngoài phạm vi dữ liệu của mình', async () => {
    // Hồ sơ gửi cho tbp02, nên tbp01 không được thấy. Trước `0031` điều này suy
    // từ cây (tdv03 do tbp02 duyệt); giờ nó là lựa chọn lúc gửi duyệt.
    const id = await submitted('tdv03', 'tbp02');
    const tbp1 = (await pget('/policies/inbox?limit=200', 'tbp01')).body.items as { id: string }[];
    expect(tbp1.map((x) => x.id)).not.toContain(id);

    const tbp2 = (await pget('/policies/inbox?limit=200', 'tbp02')).body.items as { id: string }[];
    expect(tbp2.map((x) => x.id)).toContain(id);
  }, 90_000);
});

// =============================================================================
// NTF-12 — đổi cấu hình SLA
// =============================================================================

describe('NTF-12 Quản trị đổi SLA từ 14 ngày sang N ngày', () => {
  it('hồ sơ đang chờ được tính lại hạn theo quy tắc đã công bố, có ghi nhật ký', async () => {
    const id = await submitted();
    const before = await policyRow(id);

    const cfg = await pget('/sla/config', 'kt01');
    expect(cfg.body.days).toBe(14);
    expect(cfg.body.countsWeekends).toBe(true);

    const put = await pput('/sla/config', { days: 7 }, 'admin01');
    expect(put.status).toBe(200);
    expect(put.body.days).toBe(7);
    expect(put.body.recalculated).toBeGreaterThanOrEqual(1);

    const after = await policyRow(id);
    // Quy tắc: hạn = lúc BẮT ĐẦU CHỜ + N ngày. Không phải "hạn cũ trừ 7 ngày" —
    // hai cách chỉ trùng nhau khi SLA đổi đúng một lần.
    const days = (after.sla_due_at!.getTime() - after.sla_started_at!.getTime()) / 86_400_000;
    expect(days).toBeCloseTo(7, 5);
    expect(after.sla_started_at!.getTime()).toBe(before.sla_started_at!.getTime());

    const logged = await withAdminDb(async (c) => {
      const r = await c.query<{ payload: Record<string, unknown> }>(
        `SELECT payload FROM pol.outbox WHERE routing_key = 'sla.config_changed'
          ORDER BY seq DESC LIMIT 1`,
      );
      return r.rows[0]!.payload;
    });
    expect(logged['before']).toEqual({ days: 14 });
    expect(logged['after']).toEqual({ days: 7 });
    expect(logged['actorRole']).toBe('QUAN_TRI');

    // Hồ sơ chuyển bước SAU khi đổi cấu hình phải dùng số ngày MỚI ngay, không
    // chờ triển khai lại.
    const fresh = await submitted();
    const freshRow = await policyRow(fresh);
    expect(
      (freshRow.sla_due_at!.getTime() - freshRow.sla_started_at!.getTime()) / 86_400_000,
    ).toBeCloseTo(7, 5);

    await pput('/sla/config', { days: 14 }, 'admin01');
  }, 120_000);

  it('chỉ Quản trị hệ thống đổi được, và số ngày phải hợp lệ', async () => {
    expect((await pput('/sla/config', { days: 7 }, 'kt01')).status).toBe(403);
    expect((await pput('/sla/config', { days: 7 }, 'sa01')).status).toBe(403);

    const bad = await pput('/sla/config', { days: 0 }, 'admin01');
    expect(bad.status).toBe(400);
    expect(bad.body.field).toBe('days');
  }, 60_000);
});

// =============================================================================
// OPS-04 — sla-worker dọn dữ liệu hết vòng đời
// =============================================================================

describe('OPS-04 sla-worker gọi được sys.run_retention()', () => {
  it('chạy dưới role csbh_pol mà vẫn xoá được ở idn, cat, cus và pol', async () => {
    // Đây là phép kiểm quyền, không phải kiểm số lượng: hàm xoá ở BỐN schema mà
    // role csbh_pol chỉ có quyền trên MỘT. Không có SECURITY DEFINER thì lời gọi
    // dừng ở dòng đầu với lỗi 42501, và câu "sla-worker gọi mỗi ngày" trong bản
    // thiết kế là câu không thực hiện được.
    const r = await sla.runRetention();
    expect(r).toBeTypeOf('object');
    expect(Object.keys(r).length).toBeGreaterThan(0);
  }, 60_000);
});

/**
 * `0251` — dọn dữ liệu chạy THEO GIỜ ĐÃ CẤU HÌNH (`ops.cau_hinh_viec`), không còn
 * `setInterval` 24 giờ tính từ lúc khởi động. Chạy dưới role csbh_pol thật.
 */
describe('`0251` sla-worker dọn dữ liệu theo lịch', () => {
  const datLai = () =>
    withAdminDb(async (c) => {
      await c.query(`DELETE FROM ops.lan_chay WHERE viec = 'DON_DU_LIEU'`);
      await c.query(`UPDATE ops.cau_hinh_viec SET gio_chay = '03:00' WHERE viec = 'DON_DU_LIEU'`);
    });
  const lanChay = () =>
    withAdminDb(async (c) =>
      (
        await c.query<{ ket_qua: string; tu_dong: boolean; chi_tiet: string }>(
          `SELECT ket_qua, tu_dong, chi_tiet FROM ops.lan_chay WHERE viec = 'DON_DU_LIEU' ORDER BY id`,
        )
      ).rows,
    );
  beforeEach(datLai);
  afterAll(datLai);

  it('đến hạn → dọn, ghi MỘT lượt THÀNH CÔNG kèm số dòng đã xoá (cả doc.outbox)', async () => {
    const r = await sla.donDuLieuTheoLich(new Date('2026-11-06T03:05:00+07:00'));
    expect(r).not.toBeNull();
    expect(r).toHaveProperty('doc_outbox');
    const ds = await lanChay();
    expect(ds).toHaveLength(1);
    expect(ds[0]!.ket_qua).toBe('THANH_CONG');
    expect(ds[0]!.tu_dong).toBe(true);
    expect(JSON.parse(ds[0]!.chi_tiet)).toHaveProperty('thong_bao');
  }, 60_000);

  it('vừa dọn xong → nhịp kế tiếp KHÔNG dọn lại; mốc ngày sau → dọn', async () => {
    expect(await sla.donDuLieuTheoLich(new Date('2026-11-06T03:05:00+07:00'))).not.toBeNull();
    expect(await sla.donDuLieuTheoLich(new Date('2026-11-06T03:10:00+07:00'))).toBeNull();
    expect(await sla.donDuLieuTheoLich(new Date('2026-11-06T23:55:00+07:00'))).toBeNull();
    expect(await sla.donDuLieuTheoLich(new Date('2026-11-07T03:00:00+07:00'))).not.toBeNull();
    expect(await lanChay()).toHaveLength(2);
  }, 60_000);

  it('Quản trị dời giờ sang 22:00 → 03:05 sáng hôm sau đã dọn thì 22:00 tối nay mới dọn lại', async () => {
    expect(await sla.donDuLieuTheoLich(new Date('2026-11-06T03:05:00+07:00'))).not.toBeNull();
    await withAdminDb((c) => c.query(`UPDATE ops.cau_hinh_viec SET gio_chay = '22:00' WHERE viec = 'DON_DU_LIEU'`));
    expect(await sla.donDuLieuTheoLich(new Date('2026-11-06T21:59:00+07:00'))).toBeNull();
    expect(await sla.donDuLieuTheoLich(new Date('2026-11-06T22:00:00+07:00'))).not.toBeNull();
  }, 60_000);
});

describe('`0251` doc.outbox được dọn', () => {
  it('xoá sự kiện ĐÃ phát quá 30 ngày, GIỮ sự kiện chưa phát và sự kiện còn mới', async () => {
    await withAdminDb(async (c) => {
      const { rows } = await c.query<{ id: string; tag: string }>(`
        INSERT INTO doc.outbox (routing_key, payload, published_at) VALUES
          ('zztest.0251', '{"t":"cu"}', now() - interval '40 days'),
          ('zztest.0251', '{"t":"moi"}', now() - interval '2 days'),
          ('zztest.0251', '{"t":"chua"}', NULL)
        RETURNING id, payload->>'t' AS tag`);
      try {
        await c.query('SET ROLE csbh_pol');
        await c.query('SELECT sys.don_doc_outbox()');
        await c.query('RESET ROLE');
        const con = await c.query<{ tag: string }>(
          `SELECT payload->>'t' AS tag FROM doc.outbox WHERE id = ANY($1) ORDER BY 1`,
          [rows.map((r) => r.id)],
        );
        expect(con.rows.map((r) => r.tag)).toEqual(['chua', 'moi']);
      } finally {
        await c.query('RESET ROLE');
        await c.query(`DELETE FROM doc.outbox WHERE routing_key = 'zztest.0251'`);
      }
    });
  });
});

/**
 * `0192` — `OWNER_ROLE` dời sang `@csbh/domain-policy` thành `CHU_BUOC`.
 *
 * Bảng chung dày hơn bản cũ của sla-worker đúng một dòng: `YEU_CAU_CHINH_SUA →
 * TDV`. Chú thích ở `sla.service.ts` khẳng định dòng ấy không chạm tới đường SLA
 * vì ba nơi dùng đều tra bằng `status` của một hàng lấy từ tập `WAITING`.
 *
 * Đó là một SUY LUẬN, không phải một quan sát — nên nó phải có ca kiểm. Suy sai
 * ở đây thì hồ sơ *Yêu cầu chỉnh sửa* mọc ra hạn SLA và tự chuyển *Quá hạn duyệt*
 * sau 14 ngày, một hành vi `0155` đã cân nhắc và cố ý không làm.
 */
describe('`0192` bảng chủ bước dùng chung không đổi hành vi SLA', () => {
  it('`YEU_CAU_CHINH_SUA` có chủ bước nhưng KHÔNG có SLA', () => {
    expect(CHU_BUOC['YEU_CAU_CHINH_SUA']).toBe('TDV');
    expect(WAITING).not.toContain('YEU_CAU_CHINH_SUA');
  });

  it('vòng quét chỉ đọc trạng thái thuộc `WAITING`', () => {
    // Câu lệnh lọc `status = ANY($2)` với `$2 = WAITING`. Nới nó ra thành mọi
    // khoá của `CHU_BUOC` là kéo `YEU_CAU_CHINH_SUA` vào vòng quét.
    const ma = readFileSync('services/sla-worker/src/sla.service.ts', 'utf8');
    expect(ma).toContain('[...WAITING]');
    expect(ma).not.toContain('Object.keys(CHU_BUOC)');
  });

  it('mọi trạng thái chờ tra ra đúng người phụ trách', () => {
    // `0225` thêm trạng thái chờ thứ năm, `SA_SUA_BAN_CUNG` — thư nhắc hạn của
    // nó đi tới Sale Admin, như lượt làm bản cứng lần đầu.
    expect(WAITING.map((tt) => CHU_BUOC[tt])).toEqual([
      'TBP',
      'KE_TOAN',
      'SALE_ADMIN',
      'SALE_ADMIN',
      'KE_TOAN',
    ]);
  });
});
