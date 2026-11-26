/**
 * CUST-01 … CUST-17 — khách hàng do TDV tạo (YCNV muc 6.1).
 *
 * Hai service chạy thật cùng lúc: customer gọi identity để giải phạm vi dữ
 * liệu. Không có bản giả nào — đường token dịch vụ giữa các service được chạy
 * qua trong mọi test.
 *
 * Từ `0026` customer KHÔNG còn gọi catalog: ba mã phân loại (tỉnh · bệnh viện ·
 * kênh) đã rời khỏi phần mềm, và chúng là thứ duy nhất customer từng hỏi sang.
 *
 * CHƯA PHỦ: CUST-11 và CUST-12 (tải và kiểm file hồ sơ pháp lý). File do service
 * `document` giữ trên MinIO, service đó thuộc chặng P6.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { INestApplication } from '@nestjs/common';
import { createTestApp as createCustomerApp, CustomersService, UQ_MA_KHACH, XoaVinhVienKhachService } from '@csbh/customer/testing';
import {
  accessTokenFor,
  bootIdentityListening,
  clearAccountCache,
  clearScopeCache,
  http,
  mstDuyNhat,
  withAdminDb,
  bootPolicyListening,
  bootDocumentListening,
} from './app.js';

const SEED_PW = 'Test@1234';
const P = 'ZZCUS';

let identity: INestApplication;
let app: INestApplication;
let policyApp: INestApplication;
let restorePolicy: (() => void) | undefined;
let documentApp: INestApplication | undefined;
let restoreDocument: (() => void) | undefined;
let restoreIdentity: () => void;
const tok: Record<string, string> = {};

const post = async (path: string, body: object, who = 'tdv01') =>
  (await http(app)).post(path).set('Authorization', `Bearer ${tok[who]}`).send(body);
const patch = async (path: string, body: object, who = 'tdv01') =>
  (await http(app)).patch(path).set('Authorization', `Bearer ${tok[who]}`).send(body);
const get = async (path: string, who = 'tdv01') =>
  (await http(app)).get(path).set('Authorization', `Bearer ${tok[who]}`);
const del = async (path: string, who = 'tdv01') =>
  (await http(app)).delete(path).set('Authorization', `Bearer ${tok[who]}`);

let n = 0;
const code = () => `${P}-${++n}-${Date.now() % 100000}`;

const base = (over: Record<string, unknown> = {}) => ({
  code: code(),
  name: 'Nha thuoc Minh Chau',
  customerType: 1,
  // `0175` — địa chỉ đăng ký HAI Ô, và mã số thuế BẮT BUỘC + DUY NHẤT. Mỗi lượt
  // gọi `base()` phải mang một mã riêng, nếu không thì ca thứ hai của mọi khối
  // đỏ với `CUSTOMER_ID_NUMBER_DUPLICATE`.
  province: 'Hà Nội',
  streetWard: 'So 1 Lang Ha',
  idNumber: mstDuyNhat(),
  ownerName: 'Nguyen Van A',
  nguoiPhuTrachMaHang: 'Người phụ trách', coSoYTe: 'Cơ sở y tế',
  ...over, phone: '0900000000' });

const cleanup = () =>
  withAdminDb(async (c) => {
    // Gỡ nhãn kết thúc TRƯỚC khi xoá: trigger `trg_forbid_delete_rejected` chặn
    // xoá hồ sơ ở CẢ HAI trạng thái kết thúc (YCNV muc 4 và `DA_XOA` từ `0035`),
    // và tệp này cố ý dựng ra hồ sơ như vậy để kiểm nhánh "đã kết thúc" của việc
    // ngừng hợp tác.
    await c.query(
      `UPDATE pol.policy SET status = 'NHAP'
        WHERE code LIKE $1 AND status::text = 'DA_XOA'`,
      [`${P}%`],
    );
    await c.query(`DELETE FROM pol.policy WHERE code LIKE $1`, [`${P}%`]);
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
  // `0034`: ngừng hợp tác hỏi `policy` xem khách còn hồ sơ nào đang chờ, và
  // FAIL CLOSED nếu không hỏi được. Tệp này phải dựng policy dù nó kiểm về
  // khách hàng.
  const po = await bootPolicyListening();
  policyApp = po.app;
  restorePolicy = po.restore;
  // `0315` — xoá vĩnh viễn khách gọi `document` dọn tệp (của khách và của từng hồ sơ) TRƯỚC khi xoá dòng.
  const dc = await bootDocumentListening();
  documentApp = dc.app;
  restoreDocument = dc.restore;

  for (const u of ['tdv01', 'tdv02', 'kt01', 'sa01', 'admin01', 'bld01']) {
    tok[u] = await accessTokenFor(identity, u, SEED_PW);
  }
});

afterAll(async () => {
  await documentApp?.close();
  restoreDocument?.();
  await policyApp?.close();
  restorePolicy?.();
  await app?.close();
  await identity?.close();
  restoreIdentity?.();
  await cleanup();
});

describe('CUST-01 tạo khách hàng đủ trường bắt buộc', () => {
  it('201 và TDV phụ trách mặc định là người tạo', async () => {
    const r = await post('/customers', base());
    expect(r.status).toBe(201);

    const me = await withAdminDb(async (c) => {
      const q = await c.query<{ id: string }>(
        `SELECT id FROM idn.app_user WHERE username = 'tdv01'`,
      );
      return q.rows[0]!.id;
    });
    expect(r.body.tdvUserId).toBe(me);
  });

  it('thiếu trường bắt buộc thì 400 kèm tên trường', async () => {
    const r = await post('/customers', { code: code(), name: 'x' });
    expect(r.status).toBe(400);
    expect(r.body.field).toBe('customerType');
  });
});

describe('CUST-02 · CUST-03 mã khách hàng trùng', () => {
  it('trùng y hệt thì 409', async () => {
    const c = code();
    expect((await post('/customers', base({ code: c }))).status).toBe(201);
    const again = await post('/customers', base({ code: c }));
    expect(again.status).toBe(409);
    expect(again.body.code).toBe('CUSTOMER_CODE_DUPLICATE');
  });

  it('khác hoa thường hoặc thừa khoảng trắng vẫn bị chặn', async () => {
    const c = code();
    await post('/customers', base({ code: c }));
    const messy = await post('/customers', base({ code: `  ${c.toLowerCase()} ` }));
    expect(messy.status).toBe(409);
  });
});

describe('CUST-04 định dạng CCCD/MST', () => {
  it('9 chữ số bị từ chối kèm thông báo cụ thể', async () => {
    const r = await post('/customers', base({ idNumber: '123456789' }));
    expect(r.status).toBe(400);
    expect(r.body.field).toBe('idNumber');
    expect(r.body.message).toContain('chữ số');
  });

  it('có chữ cái cũng bị từ chối', async () => {
    const r = await post('/customers', base({ idNumber: '01234A6789' }));
    expect(r.status).toBe(400);
  });

  it('10, 12 và 13 chữ số đều hợp lệ', async () => {
    for (const v of ['0123456789', '012345678912', '0123456789123']) {
      const r = await post('/customers', base({ idNumber: v }));
      expect(r.status, `${v} đáng lẽ hợp lệ`).toBe(201);
    }
  });
});

/**
 * `0175` — MÃ SỐ THUẾ DUY NHẤT, chốt 05/09. **Đảo hẳn `CUST-05`.**
 *
 * Luật cũ cho trùng và chỉ cảnh báo, với đúng một lý do: *"một chủ hộ mở nhiều
 * điểm bán là chuyện có thật"*. `0154` lấy đi nhu cầu ấy — một khách, nhiều địa
 * chỉ — và `0175` thu địa chỉ ĐĂNG KÝ về một, đẩy nhiều điểm bán sang địa chỉ
 * GIAO HÀNG. Tới đây thì hai khách cùng mã số thuế thôi là một cách khai hợp lệ.
 */
describe('`0175` mã số thuế duy nhất', () => {
  it('trùng thì KHÔNG lập được, và câu lỗi nói ra khách hàng đang giữ', async () => {
    const mst = mstDuyNhat();
    const first = await post('/customers', base({ idNumber: mst, name: 'Ho kinh doanh A' }));
    expect(first.status).toBe(201);

    const second = await post('/customers', base({ idNumber: mst, name: 'Diem ban thu hai' }));
    expect(second.status).toBe(409);
    expect(second.body.code).toBe('CUSTOMER_ID_NUMBER_DUPLICATE');
    // Người vừa bị chặn cần biết hỏi ai — một chữ "đã tồn tại" trần thì không.
    expect(second.body.message).toContain(first.body.code);
    expect(second.body.field).toBe('idNumber');
  });

  it('MÃ SỐ THUẾ BẮT BUỘC lúc lập', async () => {
    const { idNumber: _bo, ...thieu } = base();
    const r = await post('/customers', thieu);
    expect(r.status).toBe(400);
    expect(r.body.field).toBe('idNumber');
  });

  it('`0311` khách ĐÃ XOÁ VẪN giữ chỗ mã số thuế — câu báo nói ra đã xoá và ai phụ trách', async () => {
    /*
     * ĐẢO ca `0175` *"khách đã ngừng KHÔNG giữ chỗ mã số thuế"* (chốt 23/11/2026: *"cùng mã số thuế
     * là cùng một pháp nhân"*). Khách quay lại thì KHÔI PHỤC đúng dòng cũ, không lập dòng thứ hai.
     *
     * Vẫn ĐẶT TRẠNG THÁI BẰNG SQL như bản cũ, cùng lý do: khách chưa có hồ sơ thì đường xoá thật xoá
     * HẲN dòng (`0034`), và ca kiểm sẽ xanh vì không còn dòng nào giữ mã — chứ không vì chỉ mục.
     */
    const mst = mstDuyNhat();
    const c = await post('/customers', base({ idNumber: mst }));
    await withAdminDb((db) =>
      db.query(`UPDATE cus.customer SET status = 'NGUNG_HOP_TAC' WHERE id = $1`, [c.body.id]),
    );

    const lai = await post('/customers', base({ idNumber: mst }));
    expect(lai.status, JSON.stringify(lai.body)).toBe(409);
    expect(lai.body.code).toBe('CUSTOMER_ID_NUMBER_RETIRED');
    expect(lai.body.field).toBe('idNumber');
    expect(lai.body.message).toContain(c.body.code);
    expect(lai.body.message).toContain('đã xoá');
    expect(lai.body.message).toContain('Khôi phục');
    expect(lai.body.khachHang).toMatchObject({ id: c.body.id, daXoa: true, tdvUserId: c.body.tdvUserId });
    // Tên người phụ trách — chỉ người ấy khôi phục được, nên người bị chặn cần biết hỏi ai.
    expect(typeof lai.body.khachHang.tdvTen).toBe('string');
    expect(lai.body.message).toContain(lai.body.khachHang.tdvTen);
  });

  it('`0311` chỉ mục mã số thuế phủ CẢ khách đã xoá — CSDL chặn kể cả khi phép kiểm ở service bị đi vòng', async () => {
    const mst = mstDuyNhat();
    const c = await post('/customers', base({ idNumber: mst }));
    const loi = await withAdminDb(async (db) => {
      await db.query(`UPDATE cus.customer SET status = 'NGUNG_HOP_TAC' WHERE id = $1`, [c.body.id]);
      try {
        await db.query(
          `INSERT INTO cus.customer (code, name, id_number, customer_type, owner_name, province, street_ward,
                                     tdv_user_id, created_by)
           SELECT $1, 'x', $2, 1, 'x', 'Hà Nội', 'x', tdv_user_id, tdv_user_id FROM cus.customer WHERE id = $3`,
          [code(), mst, c.body.id],
        );
        return null;
      } catch (e) {
        return e as { code?: string; constraint?: string };
      }
    });
    expect(loi?.code).toBe('23505');
    expect(loi?.constraint).toBe('uq_customer_id_number');
  });

  it('lượt SỬA gửi lại chính mã của mình thì không bị coi là trùng', async () => {
    // Biểu mẫu gửi lại mọi ô ở mỗi lượt sửa. Không trừ chính mình ra thì không
    // khách hàng nào sửa được gì nữa — kể cả sửa số điện thoại.
    const c = await post('/customers', base());
    const r = await patch(`/customers/${c.body.id}`, { idNumber: c.body.idNumber, phone: '0912345678' });
    expect(r.status, JSON.stringify(r.body)).toBe(200);
  });

  it('ô kiểm tra NGAY LÚC GÕ trả về đúng khách đang giữ', async () => {
    const mst = mstDuyNhat();
    const c = await post('/customers', base({ idNumber: mst, name: 'Ho kinh doanh C' }));

    const trung = await get(`/customers/kiem-tra-mst?mst=${mst}`);
    expect(trung.status).toBe(200);
    expect(trung.body.trung).toBe(true);
    expect(trung.body.khachHang.code).toBe(c.body.code);

    // `tru` = khách đang sửa: chính nó thì không tính là trùng.
    const tru = await get(`/customers/kiem-tra-mst?mst=${mst}&tru=${c.body.id}`);
    expect(tru.body.trung).toBe(false);

    const chua = await get(`/customers/kiem-tra-mst?mst=${mstDuyNhat()}`);
    expect(chua.body.trung).toBe(false);
  });
});

describe('CUST-06 loại khách hàng chỉ có ba giá trị', () => {
  it('giá trị 4 bị từ chối', async () => {
    const r = await post('/customers', base({ customerType: 4 }));
    expect(r.status).toBe(400);
    expect(r.body.field).toBe('customerType');
  });

  it('cả ba giá trị hợp lệ đều nhận', async () => {
    for (const t of [1, 2, 3]) {
      expect((await post('/customers', base({ customerType: t }))).status).toBe(201);
    }
  });
});

describe('CUST-07 — `0298` API khách hàng THÔI nhận địa chỉ giao hàng', () => {
  it('thân cũ còn gửi `deliveryAddresses` thì bị BỎ QUA, không ghi gì', async () => {
    /*
     * Địa chỉ giao hàng tự do (`0154`/`0175`) thay bằng THÔNG TIN GIAO HÀNG có luồng duyệt
     * (`giao-hang.test.ts`). Một bản giao diện cũ trong tab mở từ sáng vẫn gửi khoá này — nó phải
     * bị bỏ qua, không được lọt vào cột gộp mà tờ CSBH từng đọc.
     */
    const r = await post('/customers', base({ deliveryAddresses: ['Kho so 5, Bac Ninh'] }));
    expect(r.status).toBe(201);
    expect(r.body.registeredAddress).toBe('So 1 Lang Ha, Hà Nội');
    expect(r.body.deliveryAddresses).toEqual([]);
    const p2 = await patch(`/customers/${r.body.id}`, { deliveryAddresses: ['Kho X'] });
    expect(p2.status).toBe(200);
    expect(p2.body.deliveryAddresses).toEqual([]);
    const n = await withAdminDb((db) =>
      db.query(`SELECT count(*)::int AS n FROM cus.customer_address WHERE customer_id = $1`, [r.body.id]),
    );
    expect((n.rows[0] as { n: number }).n).toBe(0);
  });
});

/**
 * CUST-08 cũ — ba mã phân loại phải có trong danh mục. Luật ấy mất hiệu lực ở
 * `0026` cùng với chính ba trường: ngưỡng chiết khấu chỉ còn khớp theo nhóm sản
 * phẩm × loại khách hàng, và không chỗ nào khác trong phần mềm đọc tới chúng.
 *
 * Cái còn phải giữ là ĐƯỜNG CŨ KHÔNG GÃY: một biểu mẫu chưa kịp cập nhật gửi
 * kèm `provinceCode` thì khách hàng vẫn lập được, chỉ là trường ấy rơi mất.
 */
describe('0026 ba trường phân loại đã rời khỏi khách hàng', () => {
  it('gửi kèm provinceCode vẫn tạo được, và trường ấy không quay về', async () => {
    const r = await post('/customers', base({ provinceCode: 'HN', channelCode: 'NHA-THUOC' }));
    expect(r.status).toBe(201);
    expect(r.body.provinceCode).toBeUndefined();
    expect(r.body.channelCode).toBeUndefined();
  });
});

describe('CUST-09 công nợ là ĐIỀU KHOẢN thanh toán, không phải số tiền (`0138`)', () => {
  it('lưu mã điều khoản, trả về CÂU CHỮ đã dựng xong', async () => {
    /*
     * Trường `debt` trong câu trả lời là trường DẪN XUẤT: `customer` dựng sẵn
     * câu để `policy` và `document` chỉ thấy một chuỗi. Đó là lý do lượt đổi
     * `0138` không phải sửa một dòng logic nào ở hai service kia.
     */
    const r = await post('/customers', base({ debtTerm: 'GOI_DON_90' }));
    expect(r.status, JSON.stringify(r.body)).toBe(201);
    expect(r.body.debtTerm).toBe('GOI_DON_90');
    expect(r.body.debt).toBe('Thanh toán gối đơn, công nợ không quá 90 ngày');
  });

  it('*Khác* in ra ĐÚNG câu người dùng gõ', async () => {
    const r = await post(
      '/customers',
      base({ debtTerm: 'KHAC', debtNote: 'Trả trước 30%, còn lại sau 60 ngày' }),
    );
    expect(r.status, JSON.stringify(r.body)).toBe(201);
    expect(r.body.debt).toBe('Trả trước 30%, còn lại sau 60 ngày');
  });

  it('KHÔNG khai gì thì mặc định là phương án THẬN TRỌNG nhất', async () => {
    // `SAU_NHAN_HANG` — nó KHÔNG cho nợ. Đoán sai theo hướng ấy thì TDV sửa
    // lại; đoán sai theo hướng ngược lại là in ra một tờ CSBH cho nợ 90 ngày
    // mà không ai đồng ý.
    const r = await post('/customers', base());
    expect(r.status).toBe(201);
    expect(r.body.debt).toBe('Thanh toán sau khi nhận hàng');
  });
});

describe('CUST-10 đổi TDV phụ trách', () => {
  it('TDV tự chuyển khách của mình thì 403', async () => {
    const c = await post('/customers', base());
    const tdv02Id = await withAdminDb(async (x) => {
      const q = await x.query<{ id: string }>(
        `SELECT id FROM idn.app_user WHERE username = 'tdv02'`,
      );
      return q.rows[0]!.id;
    });
    const r = await patch(`/customers/${c.body.id}`, { tdvUserId: tdv02Id });
    expect(r.status).toBe(403);
    expect(r.body.code).toBe('REASSIGN_FORBIDDEN');
  });

  it('Quản trị hệ thống thì đổi được (`0031`)', async () => {
    // Quyền này chuyển từ Sale Admin sang Quản trị hệ thống. Rà lại thì KHÔNG
    // yêu cầu nghiệp vụ nào cấp nó cho Sale Admin — YCNV §6.1 chỉ nói "khách
    // hàng do TDV tạo", §2.5 liệt kê bảy đầu việc của Sale Admin mà không có
    // việc giao khách. Căn cứ duy nhất của lựa chọn cũ là Sale Admin đứng ở gốc
    // nhánh cây chứa TDV đó, và cây ấy đã bị gỡ.
    //
    // Quản trị hệ thống thay vào vì đây là vế sau của một việc hành chính họ đã
    // làm: vô hiệu hoá tài khoản TDV nghỉ việc rồi chuyển khách của người đó.
    const c = await post('/customers', base());
    const tdv02Id = await withAdminDb(async (x) => {
      const q = await x.query<{ id: string }>(
        `SELECT id FROM idn.app_user WHERE username = 'tdv02'`,
      );
      return q.rows[0]!.id;
    });
    const r = await patch(`/customers/${c.body.id}`, { tdvUserId: tdv02Id }, 'admin01');
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(r.body.tdvUserId).toBe(tdv02Id);
  });

  it('Sale Admin KHÔNG còn đổi được', async () => {
    const c = await post('/customers', base());
    const r = await patch(`/customers/${c.body.id}`, { tdvUserId: c.body.tdvUserId }, 'sa01');
    // 403 vì phạm vi (chưa có hồ sơ nào giao cho họ) — chặn sớm hơn cả phép kiểm
    // quyền, và đó là đúng thứ tự: không nói cho người ngoài phạm vi biết gì.
    expect(r.status).toBe(403);
  });
});

describe('CUST-13 không đính kèm giấy tờ nào', () => {
  it('vẫn tạo được — hệ thống không cấu hình giấy tờ bắt buộc', async () => {
    const r = await post('/customers', base());
    expect(r.status).toBe(201);
    const docs = await get(`/customers/${r.body.id}/documents`);
    expect(docs.status).toBe(200);
    expect(docs.body).toEqual([]);
  });
});

describe('CUST-14 phạm vi dữ liệu', () => {
  it('tdv02 không đọc được khách hàng của tdv01', async () => {
    const c = await post('/customers', base());
    const r = await get(`/customers/${c.body.id}`, 'tdv02');
    expect(r.status).toBe(403);
    expect(r.body.code).toBe('OUT_OF_SCOPE');
  });

  it('kt01 KHÔNG thấy khách chưa có hồ sơ nào giao cho mình (`0031`)', async () => {
    // Đảo ngược hoàn toàn so với bản cũ, và đây là thay đổi CÓ CHỦ Ý.
    //
    // Trước đây kt01 thấy mọi khách của mọi TDV dưới nhánh cây của mình — kể cả
    // khách vừa lập xong, chưa có hồ sơ nào. Giờ quyền xem khách hàng đi kèm
    // việc được giao một CSBH của khách ấy; chưa được giao thì chưa thấy.
    const c = await post('/customers', base());
    expect((await get(`/customers/${c.body.id}`, 'kt01')).status).toBe(403);
  });

  it('Quản trị hệ thống thấy MỌI khách — để còn đổi được TDV phụ trách', async () => {
    // Ngoại lệ có chủ ý: phạm vi hồ sơ của Quản trị rỗng theo thiết kế, nhưng
    // khách cần chuyển khi một TDV nghỉ việc thường là khách CHƯA có hồ sơ nào,
    // tức không đường nào khác với tới. Không mở đường này thì chức năng đổi TDV
    // phụ trách không dùng được, và những khách đó không còn ai nhìn thấy.
    const c = await post('/customers', base());
    expect((await get(`/customers/${c.body.id}`, 'admin01')).status).toBe(200);
  });

  it('Ban lãnh đạo đọc được toàn bộ nhưng không ghi được', async () => {
    const c = await post('/customers', base());
    expect((await get(`/customers/${c.body.id}`, 'bld01')).status).toBe(200);
    const w = await post('/customers', base(), 'bld01');
    expect(w.status).toBe(403);
  });

  it('danh sách chỉ trả khách trong phạm vi', async () => {
    await post('/customers', base());
    const mine = (await get('/customers?limit=200')).body.items as { tdvUserId: string }[];
    const theirs = (await get('/customers?limit=200', 'tdv02')).body.items as { id: string }[];
    expect(mine.length).toBeGreaterThan(0);
    const mineIds = new Set(mine.map((x) => (x as unknown as { id: string }).id));
    expect(theirs.every((t) => !mineIds.has(t.id))).toBe(true);
  });
});

describe('CUST-15 sửa khách hàng đang có CSBH hiệu lực', () => {
  it('sửa được thông tin liên hệ và nhật ký ghi giá trị trước/sau', async () => {
    const c = await post('/customers', base({ name: 'Ten cu' }));
    await withAdminDb((x) =>
      x.query(
        `INSERT INTO pol.policy (code, customer_id, status)
         VALUES ($1, $2, 'DANG_CO_HIEU_LUC')`,
        [`${P}-POL-${Date.now()}`, c.body.id],
      ),
    );

    const r = await patch(`/customers/${c.body.id}`, { name: 'Ten moi', debtTerm: 'GOI_DON_90' });
    expect(r.status).toBe(200);
    expect(r.body.name).toBe('Ten moi');

    const ev = await withAdminDb(async (x) => {
      const q = await x.query<{ payload: { before: { name: string }; after: { name: string } } }>(
        `SELECT payload FROM cus.outbox WHERE routing_key = 'customer.changed'
          ORDER BY created_at DESC LIMIT 1`,
      );
      return q.rows[0]!.payload;
    });
    expect(ev.before.name).toBe('Ten cu');
    expect(ev.after.name).toBe('Ten moi');
  });

  /*
   * Ca *"KHÔNG đổi được mã khách hàng — chặn ở tầng CSDL"* ĐÃ GỠ ở `0226`:
   * khách hàng chốt 28/09 cho TDV phụ trách sửa mã, và migration `0123` bỏ
   * trigger `trg_customer_code_immutable`. Khối `0226` ngay dưới thay nó.
   */
});

describe('`0226` sửa mã khách hàng — chỉ TDV phụ trách', () => {
  /** Mã mới giữ tiền tố của tệp, để `cleanup()` còn dọn được. */
  const maMoi = () => `${code()}-MOI`;

  it('TDV phụ trách đổi được mã; nhật ký ghi mã trước và sau', async () => {
    const c = await post('/customers', base());
    const moi = maMoi();
    const r = await patch(`/customers/${c.body.id}`, { code: moi });
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(r.body.code).toBe(moi);

    const ev = await withAdminDb(async (x) => {
      const q = await x.query<{ payload: { before: { code: string }; after: { code: string } } }>(
        `SELECT payload FROM cus.outbox WHERE routing_key = 'customer.changed'
          ORDER BY created_at DESC LIMIT 1`,
      );
      return q.rows[0]!.payload;
    });
    expect(ev.before.code).toBe(c.body.code);
    expect(ev.after.code).toBe(moi);
  });

  it('mã lưu ĐÃ CẮT khoảng trắng hai đầu', async () => {
    const c = await post('/customers', base());
    const moi = maMoi();
    const r = await patch(`/customers/${c.body.id}`, { code: `  ${moi}  ` });
    expect(r.status).toBe(200);
    expect(r.body.code).toBe(moi);
  });

  it('Quản trị hệ thống KHÔNG đổi được mã — 403 NOT_OWNING_TDV (chốt 28/09)', async () => {
    const c = await post('/customers', base());
    const r = await patch(`/customers/${c.body.id}`, { code: maMoi() }, 'admin01');
    expect(r.status).toBe(403);
    expect(r.body.code).toBe('NOT_OWNING_TDV');
    expect((await get(`/customers/${c.body.id}`)).body.code, 'mã phải còn nguyên').toBe(c.body.code);
  });

  it('TDV KHÁC (không phụ trách) cũng không đổi được mã', async () => {
    // tdv02 không có trong phạm vi khách của tdv01 → chốt phạm vi trả lời trước.
    const c = await post('/customers', base());
    const r = await patch(`/customers/${c.body.id}`, { code: maMoi() }, 'tdv02');
    expect([403, 404]).toContain(r.status);
    expect((await get(`/customers/${c.body.id}`)).body.code).toBe(c.body.code);
  });

  it('gửi lại ĐÚNG mã đang có thì không phải đổi — không vướng khoá CSBH hiệu lực', async () => {
    // `0227` thay vế *"Quản trị vẫn sửa được ô khác"* của ca này: từ đó chỉ TDV
    // phụ trách sửa thông tin khách (khối `0227` bên dưới).
    const c = await post('/customers', base());
    await withAdminDb((x) =>
      x.query(`INSERT INTO pol.policy (code, customer_id, status) VALUES ($1, $2, 'DANG_CO_HIEU_LUC')`, [
        `${P}-POL-${++n}-${Date.now()}`,
        c.body.id,
      ]),
    );
    const r = await patch(`/customers/${c.body.id}`, { code: c.body.code, name: 'Ten sua kem ma cu' });
    expect(r.status, JSON.stringify(r.body)).toBe(200);
  });

  it('trùng mã khách khác — kể cả khác hoa thường và khoảng trắng — 409', async () => {
    const a = await post('/customers', base());
    const b = await post('/customers', base());
    const r = await patch(`/customers/${b.body.id}`, { code: ` ${String(a.body.code).toLowerCase()} ` });
    expect(r.status).toBe(409);
    expect(r.body.code).toBe('CUSTOMER_CODE_DUPLICATE');
  });

  it('mã toàn khoảng trắng — 400 CUSTOMER_CODE_REQUIRED', async () => {
    const c = await post('/customers', base());
    const r = await patch(`/customers/${c.body.id}`, { code: '   ' });
    expect(r.status).toBe(400);
    expect(r.body.code).toBe('CUSTOMER_CODE_REQUIRED');
  });

  it('mã cũ được GIẢI PHÓNG — khách hàng khác lập bằng đúng mã ấy được (chốt 28/09)', async () => {
    const c = await post('/customers', base());
    const cu = c.body.code as string;
    expect((await patch(`/customers/${c.body.id}`, { code: maMoi() })).status).toBe(200);
    const khac = await post('/customers', base({ code: cu }));
    expect(khac.status, JSON.stringify(khac.body)).toBe(201);
  });

  /** Gắn một hồ sơ ở `status` cho khách — mã mang tiền tố tệp để `cleanup()` dọn. */
  const coHoSo = (customerId: string, status: string) =>
    withAdminDb((x) =>
      x.query(
        `INSERT INTO pol.policy (code, customer_id, status) VALUES ($1, $2, $3::pol.policy_status)`,
        [`${P}-POL-${++n}-${Date.now()}`, customerId, status],
      ),
    );

  it('khách ĐANG CÓ CSBH hiệu lực — 409 CUSTOMER_CODE_LOCKED, mã giữ nguyên (bổ sung 28/09)', async () => {
    const c = await post('/customers', base());
    await coHoSo(c.body.id, 'DANG_CO_HIEU_LUC');
    const r = await patch(`/customers/${c.body.id}`, { code: maMoi() });
    expect(r.status).toBe(409);
    expect(r.body.code).toBe('CUSTOMER_CODE_LOCKED');
    expect(r.body.policies).toHaveLength(1);
    expect((await get(`/customers/${c.body.id}`)).body.code).toBe(c.body.code);
  });

  it('khóa MÃ, không khoá cả khách — các ô khác vẫn sửa được khi có CSBH hiệu lực', async () => {
    const c = await post('/customers', base());
    await coHoSo(c.body.id, 'DANG_CO_HIEU_LUC');
    const r = await patch(`/customers/${c.body.id}`, { code: c.body.code, name: 'Ten moi khi dang hieu luc' });
    expect(r.status, JSON.stringify(r.body)).toBe(200);
  });

  it('chỉ có hồ sơ ĐANG DUYỆT (chưa hiệu lực) — đổi được', async () => {
    // Yêu cầu nói *"đang có hiệu lực"*; hồ sơ đang duyệt giữ ảnh chụp mã lúc gửi.
    const c = await post('/customers', base());
    await coHoSo(c.body.id, 'CHO_TBP_DUYET');
    expect((await patch(`/customers/${c.body.id}`, { code: maMoi() })).status).toBe(200);
  });

  it('CSBH cũ đã HẾT hiệu lực — đổi được', async () => {
    const c = await post('/customers', base());
    await coHoSo(c.body.id, 'HET_HIEU_LUC');
    expect((await patch(`/customers/${c.body.id}`, { code: maMoi() })).status).toBe(200);
  });

  it('CSDL không còn trigger chặn đổi mã, và chỉ mục duy nhất còn đúng tên', async () => {
    const r = await withAdminDb(async (x) => ({
      trg: (await x.query(`SELECT 1 FROM pg_trigger WHERE tgname = 'trg_customer_code_immutable'`)).rowCount,
      idx: (await x.query(`SELECT 1 FROM pg_indexes WHERE schemaname = 'cus' AND indexname = $1`, [UQ_MA_KHACH])).rowCount,
    }));
    expect(r.trg).toBe(0);
    expect(r.idx, 'lượt UPDATE bắt 23505 theo TÊN này').toBe(1);
  });
});

describe('`0227` chỉ TDV phụ trách sửa thông tin khách hàng', () => {
  /*
   * Tới `0226` Kế toán, Sale Admin, TBP và Quản trị sửa được khách trong phạm
   * vi của mình — một danh sách từ bản đầu, không yêu cầu nghiệp vụ nào cấp
   * (YCNV 2.4 · 2.5 · 2.7). Khách hàng chốt 28/09: chỉ TDV phụ trách.
   *
   * Người thử phải THẤY được khách (cấp `cus.customer_access` như bước tiếp nhận
   * hồ sơ vẫn làm) — không thì họ bị chặn ở tầng PHẠM VI, và ca xanh vì một lý
   * do khác hẳn thứ nó muốn kiểm.
   */
  const choThay = async (customerId: string, username: string) => {
    await withAdminDb((x) =>
      x.query(
        `INSERT INTO cus.customer_access (customer_id, user_id)
         SELECT $1, id FROM idn.app_user WHERE username = $2 ON CONFLICT DO NOTHING`,
        [customerId, username],
      ),
    );
    await clearScopeCache();
  };

  for (const ai of ['kt01', 'sa01'] as const) {
    it(`${ai} THẤY khách nhưng KHÔNG sửa được — 403 NOT_OWNING_TDV`, async () => {
      const c = await post('/customers', base({ name: 'Ten goc' }));
      await choThay(c.body.id, ai);
      expect((await get(`/customers/${c.body.id}`, ai)).status, 'tiền đề: phải thấy được').toBe(200);

      const r = await patch(`/customers/${c.body.id}`, { name: `Ten do ${ai} sua` }, ai);
      expect(r.status).toBe(403);
      expect(r.body.code).toBe('NOT_OWNING_TDV');
      expect((await get(`/customers/${c.body.id}`)).body.name).toBe('Ten goc');
    });
  }

  it('Quản trị hệ thống thấy mọi khách nhưng KHÔNG sửa được thông tin', async () => {
    const c = await post('/customers', base({ name: 'Ten goc' }));
    const r = await patch(`/customers/${c.body.id}`, { name: 'Ten do Quan tri sua' }, 'admin01');
    expect(r.status).toBe(403);
    expect(r.body.code).toBe('NOT_OWNING_TDV');
  });

  it('Quản trị VẪN đổi được TDV phụ trách — lượt chỉ mang tdvUserId', async () => {
    const c = await post('/customers', base());
    const tdv02 = await withAdminDb(
      async (x) => (await x.query<{ id: string }>(`SELECT id FROM idn.app_user WHERE username = 'tdv02'`)).rows[0]!.id,
    );
    const r = await patch(`/customers/${c.body.id}`, { tdvUserId: tdv02 }, 'admin01');
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(r.body.tdvUserId).toBe(tdv02);
  });

  it('Quản trị đổi TDV KÈM một ô khác — bị chặn cả lượt, không ghi nửa chừng', async () => {
    const c = await post('/customers', base({ name: 'Ten goc' }));
    const tdv02 = await withAdminDb(
      async (x) => (await x.query<{ id: string }>(`SELECT id FROM idn.app_user WHERE username = 'tdv02'`)).rows[0]!.id,
    );
    const r = await patch(`/customers/${c.body.id}`, { tdvUserId: tdv02, name: 'Len theo' }, 'admin01');
    expect(r.status).toBe(403);
    const sau = (await get(`/customers/${c.body.id}`)).body;
    expect(sau.tdvUserId, 'TDV không được đổi khi cả lượt bị chặn').toBe(c.body.tdvUserId);
    expect(sau.name).toBe('Ten goc');
  });

  it('TDV phụ trách sửa được, như cũ', async () => {
    const c = await post('/customers', base());
    const r = await patch(`/customers/${c.body.id}`, { name: 'Ten moi cua TDV' });
    expect(r.status).toBe(200);
    expect(r.body.name).toBe('Ten moi cua TDV');
  });
});

describe('`0034` CUST-16 ngừng hợp tác — một nút thay cho hai', () => {
  /*
   * Khối này thay `CUST-16 xoá khách hàng đã có hồ sơ CSBH` cũ (2 ca).
   *
   * Bản cũ kiểm một thao tác `DELETE` thuần: có hồ sơ thì 409, không có thì xoá.
   * Nó bỏ ngỏ đúng tình huống hay gặp nhất — khách hàng NGỪNG GIAO DỊCH — vì
   * `cus.customer` khi ấy không có cột trạng thái nào, nên khách đã có hồ sơ thì
   * nằm mãi trong danh sách và CSBH của họ "Đang có hiệu lực" vĩnh viễn.
   *
   * Giờ MỘT thao tác, MỘT điều kiện (không hồ sơ nào đang chờ), và hệ thống tự
   * chọn kết cục theo lịch sử của khách.
   */
  const idTdv = (u: string) =>
    withAdminDb(async (c) => {
      const r = await c.query<{ id: string }>(`SELECT id FROM idn.app_user WHERE username = $1`, [
        u,
      ]);
      return r.rows[0]!.id;
    });

  /** Cắm một hồ sơ ở trạng thái bất kỳ cho khách này. */
  const themHoSo = async (customerId: string, status: string): Promise<string> => {
    const code = `${P}-HS-${Math.random().toString(36).slice(2, 10)}`;
    await withAdminDb((x) =>
      x.query(
        `INSERT INTO pol.policy (code, customer_id, status, tdv_user_id)
         VALUES ($1,$2,$3::pol.policy_status,$4)`,
        [code, customerId, status, tok['tdv01'] ? null : null],
      ),
    );
    return code;
  };

  const trangThaiKhach = (id: string) =>
    withAdminDb(async (c) => {
      const r = await c.query<{ s: string }>(
        `SELECT status::text AS s FROM cus.customer WHERE id = $1`,
        [id],
      );
      return r.rows[0]?.s ?? null;
    });

  const trangThaiHoSo = (code: string) =>
    withAdminDb(async (c) => {
      const r = await c.query<{ s: string }>(
        `SELECT status::text AS s FROM pol.policy WHERE code = $1`,
        [code],
      );
      return r.rows[0]?.s ?? null;
    });

  // --- Nhánh CHẶN -----------------------------------------------------------

  for (const st of [
    'NHAP',
    'YEU_CAU_CHINH_SUA',
    'CHO_TBP_DUYET',
    'CHO_KT_L1',
    'SA_DANG_XU_LY',
    'SA_SUA_BAN_CUNG',
    'CHO_KT_L2',
    // `QUA_HAN_DUYET` RỜI danh sách chặn ở `0310` — xem khối hồ sơ quá hạn bên dưới.
  ]) {
    it(`còn hồ sơ ở ${st} thì CHẶN, và khách vẫn nguyên trạng`, async () => {
      // Kể cả `NHAP`: bản nháp chưa chờ ai duyệt, nhưng nó vẫn là việc đang dở
      // của chính người lập. Ngừng hợp tác khi còn nháp là để lại một hồ sơ trỏ
      // vào khách hàng không còn giao dịch.
      const c = await post('/customers', base());
      const code = await themHoSo(c.body.id as string, st);

      const r = await del(`/customers/${c.body.id}`);
      expect(r.status, `${st}: ${JSON.stringify(r.body)}`).toBe(409);
      expect(r.body.code).toBe('CUSTOMER_HAS_PENDING_POLICY');
      expect((r.body.policies as { code: string }[]).some((x) => x.code === code)).toBe(true);

      expect(await trangThaiKhach(c.body.id as string)).toBe('DANG_HOP_TAC');
      expect(await trangThaiHoSo(code)).toBe(st);
    });
  }

  // --- Nhánh XOÁ HẲN --------------------------------------------------------

  it('chưa có hồ sơ nào thì XOÁ HẲN dòng', async () => {
    // Đây là ca lập nhầm: gõ sai mã KH, tạo trùng, chọn nhầm loại khách. Một bản
    // ghi như thế bị "ngừng hợp tác" sẽ nằm lại trong mọi danh sách mãi mãi.
    const c = await post('/customers', base());
    const r = await del(`/customers/${c.body.id}`);
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(r.body.deleted).toBe(true);
    expect(await trangThaiKhach(c.body.id as string)).toBeNull();
  });

  // --- Nhánh GIỮ LẠI --------------------------------------------------------

  it('có CSBH đang hiệu lực: khách GIỮ LẠI, hồ sơ chuyển HẾT HIỆU LỰC', async () => {
    const c = await post('/customers', base());
    const code = await themHoSo(c.body.id as string, 'DANG_CO_HIEU_LUC');

    const r = await del(`/customers/${c.body.id}`);
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(r.body.deleted).toBe(false);
    expect(r.body.expired).toBe(1);

    expect(await trangThaiKhach(c.body.id as string)).toBe('NGUNG_HOP_TAC');
    expect(await trangThaiHoSo(code)).toBe('HET_HIEU_LUC');
  });

  it('không thể có HAI CSBH hiệu lực để mà phải hết hiệu lực cả hai', async () => {
    // Ca này ban đầu tôi viết là "nhiều CSBH hiệu lực thì hết hiệu lực tất cả",
    // và nó KHÔNG dựng được: `uq_policy_active_per_customer` là một unique index
    // riêng phần, chặn ngay ở tầng CSDL, và tắt trigger không tắt được index.
    //
    // Giữ lại ca này để nói ra điều đó. Vòng lặp trong `ngung-hop-tac.controller`
    // vẫn viết theo kiểu nhiều dòng — đúng, vì nó đọc từ một câu truy vấn trả về
    // tập hợp — nhưng bất biến thật nằm ở đây, và nếu ai gỡ index kia thì ca này
    // đỏ trước khi hồ sơ hỏng.
    const c = await post('/customers', base());
    await themHoSo(c.body.id as string, 'DANG_CO_HIEU_LUC');
    await expect(themHoSo(c.body.id as string, 'DANG_CO_HIEU_LUC')).rejects.toMatchObject({
      constraint: 'uq_policy_active_per_customer',
    });
  });

  // `DA_XOA` nằm trong danh sách này từ `0035`, và đó là nửa quan trọng của việc
  // thêm một trạng thái kết thúc: quên nó ở `KET_THUC` thì hồ sơ người lập đã tự
  // bỏ vẫn bị đếm là "đang chờ", nên khách hàng không xoá được nữa — mà cũng
  // không thao tác nào đưa hồ sơ đó đi tiếp được. Một ngõ cụt kín.
  for (const st of ['HET_HIEU_LUC', 'DA_XOA']) {
    it(`chỉ có hồ sơ ${st} (đã kết thúc): giữ lại khách, KHÔNG hết hiệu lực gì`, async () => {
      const c = await post('/customers', base());
      const code = await themHoSo(c.body.id as string, st);

      const r = await del(`/customers/${c.body.id}`);
      expect(r.status, `${st}: ${JSON.stringify(r.body)}`).toBe(200);
      expect(r.body.deleted, 'còn hồ sơ thì không xoá dòng khách').toBe(false);
      expect(r.body.expired).toBe(0);
      expect(await trangThaiKhach(c.body.id as string)).toBe('NGUNG_HOP_TAC');
      expect(await trangThaiHoSo(code)).toBe(st);
    });
  }

  // --- `0310` hồ sơ QUÁ HẠN DUYỆT: không chặn, chuyển Đã xoá cùng lượt -------------------

  const nhatKy = (code: string) =>
    withAdminDb(async (x) => {
      const r = await x.query<{ action: string; reason: string | null; from_status: string; to_status: string }>(
        `SELECT e.action, e.reason, e.from_status::text, e.to_status::text
           FROM pol.policy_event e JOIN pol.policy p ON p.id = e.policy_id
          WHERE p.code = $1 ORDER BY e.seq`,
        [code],
      );
      return r.rows;
    });

  it('`0310` chỉ có hồ sơ QUÁ HẠN: KHÔNG chặn — khách giữ lại, hồ sơ sang Đã xoá NGAY, có vết và có sự kiện', async () => {
    const c = await post('/customers', base());
    const code = await themHoSo(c.body.id as string, 'QUA_HAN_DUYET');

    const r = await del(`/customers/${c.body.id}`);
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    // Còn hồ sơ (dù vừa xoá) thì giữ dòng khách — hồ sơ trỏ vào nó bằng khoá ngoại.
    expect(r.body.deleted).toBe(false);
    expect(r.body.expired).toBe(0);
    expect(r.body.discarded).toBe(1);
    expect(await trangThaiKhach(c.body.id as string)).toBe('NGUNG_HOP_TAC');
    expect(await trangThaiHoSo(code)).toBe('DA_XOA');

    const dong = (await nhatKy(code)).find((x) => x.action === 'CUSTOMER_RETIRED_DISCARD');
    expect(dong).toMatchObject({ from_status: 'QUA_HAN_DUYET', to_status: 'DA_XOA', reason: 'Khách hàng ngừng hợp tác' });

    // Sự kiện là thứ `reporting` đồng bộ lại theo — thiếu là danh sách hồ sơ ghi *Quá hạn duyệt* mãi.
    const ev = await withAdminDb(async (x) =>
      (
        await x.query<{ routing_key: string; payload: Record<string, unknown> }>(
          `SELECT o.routing_key, o.payload FROM pol.outbox o JOIN pol.policy p ON p.id::text = o.payload->>'policyId'
            WHERE p.code = $1`,
          [code],
        )
      ).rows,
    );
    expect(ev.map((e) => e.routing_key)).toEqual(['policy.discarded']);
    expect(ev[0]!.payload).toMatchObject({ action: 'CUSTOMER_RETIRED_DISCARD', toStatus: 'DA_XOA' });
  });

  it('`0310` quá hạn + đang hiệu lực: cả hai cùng xử lý trong MỘT lượt', async () => {
    const c = await post('/customers', base());
    const quaHan = await themHoSo(c.body.id as string, 'QUA_HAN_DUYET');
    const hieuLuc = await themHoSo(c.body.id as string, 'DANG_CO_HIEU_LUC');
    const r = await del(`/customers/${c.body.id}`);
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(r.body).toMatchObject({ expired: 1, discarded: 1, deleted: false });
    expect(await trangThaiHoSo(quaHan)).toBe('DA_XOA');
    expect(await trangThaiHoSo(hieuLuc)).toBe('HET_HIEU_LUC');
  });

  it('`0310` quá hạn + một hồ sơ còn dở: VẪN chặn, và hồ sơ quá hạn KHÔNG bị xoá dở chừng', async () => {
    const c = await post('/customers', base());
    const quaHan = await themHoSo(c.body.id as string, 'QUA_HAN_DUYET');
    const nhap = await themHoSo(c.body.id as string, 'NHAP');
    const r = await del(`/customers/${c.body.id}`);
    expect(r.status).toBe(409);
    expect(r.body.code).toBe('CUSTOMER_HAS_PENDING_POLICY');
    const chan = (r.body.policies as { code: string }[]).map((x) => x.code);
    expect(chan).toEqual([nhap]);
    expect(await trangThaiHoSo(quaHan)).toBe('QUA_HAN_DUYET');
    expect(await trangThaiKhach(c.body.id as string)).toBe('DANG_HOP_TAC');
  });

  it('`0310` xem trước liệt kê hồ sơ quá hạn RIÊNG, và MỌI hồ sơ đi kèm id để giao diện mở được', async () => {
    const c = await post('/customers', base());
    const quaHan = await themHoSo(c.body.id as string, 'QUA_HAN_DUYET');
    const hieuLuc = await themHoSo(c.body.id as string, 'DANG_CO_HIEU_LUC');
    const r = await get(`/customers/${c.body.id}/ngung-hop-tac`);
    expect(r.status).toBe(200);
    expect(r.body.dangCho).toEqual([]);
    expect(r.body.quaHan).toEqual([expect.objectContaining({ code: quaHan, status: 'QUA_HAN_DUYET' })]);
    expect(r.body.dangHieuLuc).toEqual([expect.objectContaining({ code: hieuLuc })]);
    for (const x of [...r.body.quaHan, ...r.body.dangHieuLuc] as { id: string }[]) {
      expect(x.id).toMatch(/^[0-9a-f-]{36}$/);
    }

    const c2 = await post('/customers', base());
    const nhap = await themHoSo(c2.body.id as string, 'NHAP');
    const r2 = await get(`/customers/${c2.body.id}/ngung-hop-tac`);
    expect(r2.body.dangCho).toEqual([expect.objectContaining({ code: nhap, status: 'NHAP' })]);
    expect(r2.body.dangCho[0].id).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('ghi vết vào nhật ký CỦA CHÍNH HỒ SƠ', async () => {
    const c = await post('/customers', base());
    const code = await themHoSo(c.body.id as string, 'DANG_CO_HIEU_LUC');
    await del(`/customers/${c.body.id}`);

    const nk = await withAdminDb(async (x) => {
      const r = await x.query<{ action: string; reason: string; from_status: string; to_status: string }>(
        `SELECT e.action, e.reason, e.from_status::text, e.to_status::text
           FROM pol.policy_event e JOIN pol.policy p ON p.id = e.policy_id
          WHERE p.code = $1`,
        [code],
      );
      return r.rows;
    });
    const dong = nk.find((x) => x.action === 'CUSTOMER_RETIRED');
    expect(dong, 'phải có dòng CUSTOMER_RETIRED').toBeDefined();
    expect(dong!.from_status).toBe('DANG_CO_HIEU_LUC');
    expect(dong!.to_status).toBe('HET_HIEU_LUC');
    // KHÁC `policy.superseded`: ở đây không có bản mới nào thay thế.
    expect(dong!.reason).toContain('ngừng hợp tác');
  });

  // --- Quyền -----------------------------------------------------------------

  it('ngừng hai lần thì 409', async () => {
    const c = await post('/customers', base());
    await themHoSo(c.body.id as string, 'HET_HIEU_LUC');
    expect((await del(`/customers/${c.body.id}`)).status).toBe(200);
    const lai = await del(`/customers/${c.body.id}`);
    expect(lai.status).toBe(409);
    expect(lai.body.code).toBe('CUSTOMER_ALREADY_RETIRED');
  });

  it('TDV KHÁC không ngừng được, dù cùng vai trò', async () => {
    // Chặt hơn phạm vi đọc: quyết định về quan hệ với khách hàng thuộc người
    // phụ trách họ, không thuộc bất kỳ ai nhìn thấy được họ.
    const c = await post('/customers', base());
    const r = await del(`/customers/${c.body.id}`, 'tdv02');
    expect(r.status).toBe(403);
    expect(await trangThaiKhach(c.body.id as string)).toBe('DANG_HOP_TAC');
  });

  it('bốn vai trò còn lại và cả Quản trị đều KHÔNG ngừng được', async () => {
    // Quản trị thấy MỌI khách hàng (`0031`) và đổi được TDV phụ trách — nhưng
    // ngừng hợp tác là quyết định nghiệp vụ, không phải việc hành chính.
    const c = await post('/customers', base());
    for (const who of ['kt01', 'sa01', 'bld01', 'admin01']) {
      const r = await del(`/customers/${c.body.id}`, who);
      expect(r.status, `${who} đáng lẽ bị chặn`).toBe(403);
    }
    expect(await trangThaiKhach(c.body.id as string)).toBe('DANG_HOP_TAC');
  });

  // --- Sau khi ngừng ---------------------------------------------------------

  it('khách đã xoá BIẾN KHỎI ô chọn lập hồ sơ; danh sách thường ẨN họ trừ khi `xemTatCa=1` (`0311`)', async () => {
    /*
     * Bản `0034` khẳng định danh sách thường VẪN hiện họ. `0311` đảo vế ấy (chốt 23/11/2026) — nhưng
     * lý do cũ (*hồ sơ cũ của họ phải tra lại được*) vẫn đúng, nên họ không biến khỏi mọi màn hình:
     * `xemTatCa=1` đưa họ về, kèm trạng thái để giao diện gắn nhãn *Đã xoá*.
     */
    const c = await post('/customers', base());
    await themHoSo(c.body.id as string, 'HET_HIEU_LUC');
    await del(`/customers/${c.body.id}`);

    const chon = (await get('/customers?limit=200&forNewPolicy=true')).body.items as {
      id: string;
    }[];
    expect(chon.map((x) => x.id)).not.toContain(c.body.id);

    const thuong = (await get('/customers?limit=200')).body.items as { id: string }[];
    expect(thuong.map((x) => x.id)).not.toContain(c.body.id);

    const tatCa = (await get('/customers?limit=200&xemTatCa=1')).body.items as { id: string; status: string }[];
    expect(tatCa.find((x) => x.id === c.body.id)?.status).toBe('NGUNG_HOP_TAC');
  });

  it('xem trước nói đúng ba con số TRƯỚC khi bấm', async () => {
    const c = await post('/customers', base());
    await themHoSo(c.body.id as string, 'DANG_CO_HIEU_LUC');
    const r = await get(`/customers/${c.body.id}/ngung-hop-tac`);
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(r.body.seXoaHan).toBe(false);
    expect(r.body.dangCho).toEqual([]);
    expect(r.body.dangHieuLuc).toHaveLength(1);
  });

  it('xem trước với khách chưa có hồ sơ nói rõ là sẽ XOÁ HẲN', async () => {
    const c = await post('/customers', base());
    const r = await get(`/customers/${c.body.id}/ngung-hop-tac`);
    expect(r.body.seXoaHan).toBe(true);
  });

  it('xem trước cũng chỉ TDV phụ trách gọi được', async () => {
    const c = await post('/customers', base());
    expect((await get(`/customers/${c.body.id}/ngung-hop-tac`, 'tdv02')).status).toBe(403);
  });

  // --- `0311` ẨN KHÁCH ĐÃ XOÁ · KHÔI PHỤC · MÃ SỐ THUẾ KHÔNG GIẢI PHÓNG --------------------------------

  /** Khách đã có một CSBH hiệu lực rồi bị xoá — đúng hình dạng thật của một khách *Đã xoá*. */
  const khachDaXoa = async (over: Record<string, unknown> = {}) => {
    const c = await post('/customers', base(over));
    const hs = await themHoSo(c.body.id as string, 'DANG_CO_HIEU_LUC');
    const r = await del(`/customers/${c.body.id}`);
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    return { kh: c.body as { id: string; code: string; idNumber: string; tdvUserId: string }, hs };
  };

  it('`0311` danh sách mặc định ẨN khách đã xoá và `soAn` đếm họ — cùng từ khoá', async () => {
    const ten = `Nha thuoc An ${Math.random().toString(36).slice(2, 8)}`;
    const conHopTac = await post('/customers', base({ name: ten }));
    const { kh } = await khachDaXoa({ name: ten });
    const q = encodeURIComponent(ten);

    const macDinh = await get(`/customers?q=${q}&limit=200`);
    expect(macDinh.status).toBe(200);
    expect((macDinh.body.items as { id: string }[]).map((x) => x.id)).toEqual([conHopTac.body.id]);
    expect(macDinh.body.total).toBe(1);
    expect(macDinh.body.soAn).toBe(1);

    const tatCa = await get(`/customers?q=${q}&limit=200&xemTatCa=1`);
    expect((tatCa.body.items as { id: string }[]).map((x) => x.id).sort()).toEqual(
      [conHopTac.body.id, kh.id].sort(),
    );
    expect(tatCa.body.total).toBe(2);
    // Đã hiện hết thì không có gì đang ẩn.
    expect(tatCa.body.soAn).toBe(0);
  });

  it('`0311` từ khoá CHỈ khớp khách đã xoá: trang rỗng nhưng `soAn` vẫn nói ra có một khách bị ẩn', async () => {
    // Đúng ca giao diện cần nhất: không có dòng nào để mang con số về, nên nó phải là câu đếm RIÊNG.
    const ten = `Nha thuoc Rieng ${Math.random().toString(36).slice(2, 8)}`;
    await khachDaXoa({ name: ten });
    const r = await get(`/customers?q=${encodeURIComponent(ten)}`);
    expect(r.body.items).toEqual([]);
    expect(r.body.total).toBe(0);
    expect(r.body.soAn).toBe(1);
  });

  it('`0311` `soAn` theo PHẠM VI: khách đã xoá của TDV khác không được đếm', async () => {
    const ten = `Nha thuoc Pham Vi ${Math.random().toString(36).slice(2, 8)}`;
    await khachDaXoa({ name: ten });
    const r = await get(`/customers?q=${encodeURIComponent(ten)}`, 'tdv02');
    expect(r.body.items).toEqual([]);
    expect(r.body.soAn).toBe(0);
  });

  it('`0311` ô chọn lập hồ sơ LUÔN ẩn khách đã xoá, kể cả gửi kèm `xemTatCa=1`', async () => {
    const { kh } = await khachDaXoa();
    const r = await get('/customers?limit=200&forNewPolicy=true&xemTatCa=1');
    expect((r.body.items as { id: string }[]).map((x) => x.id)).not.toContain(kh.id);
  });

  it('`0311` `xemTatCa` chỉ nhận `1` — giá trị lạ trả 400 nói đúng ô, không lặng lẽ coi như tắt', async () => {
    const r = await get('/customers?xemTatCa=true');
    expect(r.status).toBe(400);
    expect(r.body.field).toBe('xemTatCa');
  });

  it('`0311` DTO mang `retiredAt`: có ngày khi đã xoá', async () => {
    const { kh } = await khachDaXoa();
    const r = await get(`/customers/${kh.id}`);
    expect(r.body.status).toBe('NGUNG_HOP_TAC');
    expect(r.body.retiredAt).toBeTruthy();
  });

  it('`0311` KHÔI PHỤC: TDV phụ trách đưa khách về Đang hợp tác — hiện lại ở danh sách và ô chọn lập hồ sơ', async () => {
    const { kh } = await khachDaXoa();
    const r = await post(`/customers/${kh.id}/khoi-phuc`, {});
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(r.body.status).toBe('DANG_HOP_TAC');
    expect(r.body.retiredAt).toBeNull();
    expect(await trangThaiKhach(kh.id)).toBe('DANG_HOP_TAC');

    const thuong = (await get('/customers?limit=200')).body.items as { id: string }[];
    expect(thuong.map((x) => x.id)).toContain(kh.id);
    const chon = (await get('/customers?limit=200&forNewPolicy=true')).body.items as { id: string }[];
    expect(chon.map((x) => x.id)).toContain(kh.id);
    // Khôi phục xong thì xoá lại được — nút *Xoá* trở lại cùng hành vi cũ.
    expect((await get(`/customers/${kh.id}/ngung-hop-tac`)).status).toBe(200);
  });

  it('`0311` KHÔI PHỤC không đụng hồ sơ: CSBH hết hiệu lực lúc xoá VẪN hết hiệu lực', async () => {
    const { kh, hs } = await khachDaXoa();
    expect(await trangThaiHoSo(hs)).toBe('HET_HIEU_LUC');
    await post(`/customers/${kh.id}/khoi-phuc`, {});
    expect(await trangThaiHoSo(hs)).toBe('HET_HIEU_LUC');
  });

  it('`0311` KHÔI PHỤC ghi đúng MỘT sự kiện `customer.changed` hành động `RESTORED`, có trước và sau', async () => {
    const { kh } = await khachDaXoa();
    await withAdminDb((db) => db.query(`DELETE FROM cus.outbox`));
    await post(`/customers/${kh.id}/khoi-phuc`, {});
    const ev = await withAdminDb(async (db) =>
      (await db.query<{ routing_key: string; payload: Record<string, unknown> }>(
        `SELECT routing_key, payload FROM cus.outbox WHERE payload->>'id' = $1`,
        [kh.id],
      )).rows,
    );
    expect(ev).toHaveLength(1);
    expect(ev[0]!.routing_key).toBe('customer.changed');
    expect(ev[0]!.payload['action']).toBe('RESTORED');
    expect((ev[0]!.payload['before'] as { status: string }).status).toBe('NGUNG_HOP_TAC');
    expect((ev[0]!.payload['after'] as { status: string }).status).toBe('DANG_HOP_TAC');
  });

  it('`0311` KHÔI PHỤC: TDV khác, Kế toán, Sale Admin, Ban lãnh đạo, Quản trị đều KHÔNG làm được', async () => {
    const { kh } = await khachDaXoa();
    for (const who of ['tdv02', 'kt01', 'sa01', 'bld01', 'admin01']) {
      const r = await post(`/customers/${kh.id}/khoi-phuc`, {}, who);
      expect(r.status, `${who} đáng lẽ bị chặn`).toBe(403);
    }
    expect(await trangThaiKhach(kh.id)).toBe('NGUNG_HOP_TAC');
  });

  it('`0311` KHÔI PHỤC một khách đang hợp tác → 409 `CUSTOMER_NOT_RETIRED`', async () => {
    const c = await post('/customers', base());
    const r = await post(`/customers/${c.body.id}/khoi-phuc`, {});
    expect(r.status).toBe(409);
    expect(r.body.code).toBe('CUSTOMER_NOT_RETIRED');
  });

  it('`0311` KHÔI PHỤC chốt trạng thái ở LƯỢT GHI: khách đổi trạng thái giữa lúc đọc và lúc ghi → 409, không ghi sự kiện', async () => {
    /*
     * Vặn đúng khe giữa câu `SELECT` và câu `UPDATE`: lượt đọc trả dòng còn `NGUNG_HOP_TAC`, rồi một
     * lượt khôi phục khác "chen vào" trước khi câu ghi chạy. Thiếu `AND status = 'NGUNG_HOP_TAC'` ở
     * câu ghi thì lượt này ghi đè và để lại dòng nhật ký thứ hai.
     */
    const { kh } = await khachDaXoa();
    const svc = app.get(CustomersService);
    const db = (svc as unknown as { db: { one: (...a: unknown[]) => Promise<unknown> } }).db;
    const goc = db.one.bind(db);
    const spy = vi.spyOn(db, 'one').mockImplementationOnce(async (...a: unknown[]) => {
      const dong = await goc(...a);
      await withAdminDb((x) =>
        x.query(`UPDATE cus.customer SET status = 'DANG_HOP_TAC', retired_at = NULL WHERE id = $1`, [kh.id]),
      );
      return dong;
    });
    await withAdminDb((x) => x.query(`DELETE FROM cus.outbox`));
    try {
      const r = await post(`/customers/${kh.id}/khoi-phuc`, {});
      expect(r.status, JSON.stringify(r.body)).toBe(409);
      expect(r.body.code).toBe('CUSTOMER_NOT_RETIRED');
    } finally {
      spy.mockRestore();
    }
    const ev = await withAdminDb(async (x) =>
      (await x.query(`SELECT 1 FROM cus.outbox WHERE payload->>'id' = $1`, [kh.id])).rows,
    );
    expect(ev).toHaveLength(0);
  });

  it('`0311` ô kiểm MST lúc gõ: khách đã xoá trả `daXoa`, id, người phụ trách và TÊN người ấy', async () => {
    const { kh } = await khachDaXoa();
    const r = await get(`/customers/kiem-tra-mst?mst=${kh.idNumber}`, 'tdv02');
    expect(r.status).toBe(200);
    expect(r.body.trung).toBe(true);
    expect(r.body.khachHang).toMatchObject({ id: kh.id, code: kh.code, daXoa: true, tdvUserId: kh.tdvUserId });
    expect(typeof r.body.khachHang.tdvTen).toBe('string');
    expect(r.body.khachHang.tdvTen.length).toBeGreaterThan(0);
  });

  it('`0311` ô kiểm MST: khách ĐANG hợp tác vẫn trả `daXoa: false` và không tra tên', async () => {
    const c = await post('/customers', base());
    const r = await get(`/customers/kiem-tra-mst?mst=${c.body.idNumber}`);
    expect(r.body.khachHang.daXoa).toBe(false);
    expect(r.body.khachHang.tdvTen).toBeUndefined();
  });

  it('`0311` SỬA mã số thuế sang mã của khách đã xoá cũng bị chặn', async () => {
    const { kh } = await khachDaXoa();
    const c = await post('/customers', base());
    const r = await patch(`/customers/${c.body.id}`, { idNumber: kh.idNumber });
    expect(r.status).toBe(409);
    expect(r.body.code).toBe('CUSTOMER_ID_NUMBER_RETIRED');
  });

  it('`0311` khách bị xoá HẲN (chưa có hồ sơ) TRẢ LẠI mã số thuế — dòng của họ không còn', async () => {
    const mst = mstDuyNhat();
    const c = await post('/customers', base({ idNumber: mst }));
    const x = await del(`/customers/${c.body.id}`);
    expect(x.body.deleted).toBe(true);
    const lai = await post('/customers', base({ idNumber: mst }));
    expect(lai.status, JSON.stringify(lai.body)).toBe(201);
  });

  it('`0312` khách ĐÃ XOÁ không sửa được thông tin — 409 `CUSTOMER_RETIRED`, dữ liệu đứng yên', async () => {
    const { kh } = await khachDaXoa();
    const r = await patch(`/customers/${kh.id}`, { phone: '0911111111' });
    expect(r.status, JSON.stringify(r.body)).toBe(409);
    expect(r.body.code).toBe('CUSTOMER_RETIRED');
    expect(r.body.message).toContain('Khôi phục');
    expect((await get(`/customers/${kh.id}`)).body.phone).not.toBe('0911111111');
  });

  it('`0312` người ĐỌC ĐƯỢC mà không phụ trách sửa khách đã xoá vẫn nhận 403 — chốt "đã xoá" đứng SAU chốt người', async () => {
    /*
     * Kế toán được cấp quyền đọc qua `cus.customer_access` (đường thật: đã xử lý một CSBH của khách). Bản đầu ca
     * này dùng tdv02 và XANH cả khi đảo thứ tự hai chốt — tdv02 bị chặn sớm hơn nữa ở chốt PHẠM VI
     * (`OUT_OF_SCOPE`), chưa tới hai chốt đang xét. Người phải ở trong phạm vi thì câu hỏi mới là thứ tự.
     */
    const { kh } = await khachDaXoa();
    await withAdminDb((db) =>
      db.query(
        `INSERT INTO cus.customer_access (customer_id, user_id)
         SELECT $1, id FROM idn.app_user WHERE username = 'kt01' ON CONFLICT DO NOTHING`,
        [kh.id],
      ),
    );
    expect((await get(`/customers/${kh.id}`, 'kt01')).status).toBe(200);
    const r = await patch(`/customers/${kh.id}`, { phone: '0911111111' }, 'kt01');
    expect(r.status, JSON.stringify(r.body)).toBe(403);
    expect(r.body.code).toBe('NOT_OWNING_TDV');
  });

  it('`0312` Quản trị VẪN đổi được TDV phụ trách của khách đã xoá — đường để người khác khôi phục', async () => {
    const { kh } = await khachDaXoa();
    const tdv02Id = await idTdv('tdv02');
    const r = await patch(`/customers/${kh.id}`, { tdvUserId: tdv02Id }, 'admin01');
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(r.body.tdvUserId).toBe(tdv02Id);
    expect(r.body.status).toBe('NGUNG_HOP_TAC');
    // Và người mới phụ trách khôi phục được ngay.
    expect((await post(`/customers/${kh.id}/khoi-phuc`, {}, 'tdv02')).status).toBe(200);
  });

  it('`0312` khôi phục xong thì sửa lại được như thường', async () => {
    const { kh } = await khachDaXoa();
    await post(`/customers/${kh.id}/khoi-phuc`, {});
    const r = await patch(`/customers/${kh.id}`, { phone: '0911111111' });
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(r.body.phone).toBe('0911111111');
  });

  it('`0311` khôi phục xong thì mã số thuế lại là của khách đang hợp tác — báo trùng thường, không còn "đã xoá"', async () => {
    const { kh } = await khachDaXoa();
    await post(`/customers/${kh.id}/khoi-phuc`, {});
    const r = await post('/customers', base({ idNumber: kh.idNumber }));
    expect(r.status).toBe(409);
    expect(r.body.code).toBe('CUSTOMER_ID_NUMBER_DUPLICATE');
  });
});

describe('CUST-17 tìm khách hàng', () => {
  it('tìm theo tên, địa chỉ đăng ký và mã số thuế', async () => {
    // Mã cố định `'5566778899'` KHÔNG dùng được nữa (`0175`): mã số thuế duy
    // nhất, và một hằng gõ tay là một lượt chạy thứ hai đỏ với 409.
    const mst = mstDuyNhat();
    await post(
      '/customers',
      base({ name: 'Hieu thuoc Kim Lien', streetWard: 'Ngo 12 Kim Lien', idNumber: mst }),
    );

    for (const q of ['Kim Lien', 'Ngo 12', mst]) {
      const r = await get(`/customers?q=${encodeURIComponent(q)}`);
      expect(r.status).toBe(200);
      expect((r.body.items as unknown[]).length, `tìm "${q}" phải ra kết quả`).toBeGreaterThan(0);
    }
  });

  it('KHÔNG tồn tại trường "Tên mã khách" ở bất kỳ đâu', async () => {
    const r = await post('/customers', base());
    expect(Object.keys(r.body)).not.toContain('tenMaKhach');
    expect(Object.keys(r.body)).not.toContain('customerShortName');

    const cols = await withAdminDb(async (x) => {
      const q = await x.query<{ column_name: string }>(
        `SELECT column_name FROM information_schema.columns
          WHERE table_schema = 'cus' AND table_name = 'customer'`,
      );
      return q.rows.map((c) => c.column_name);
    });
    expect(cols).not.toContain('short_name');
    expect(cols).not.toContain('ten_ma_khach');
  });
});

describe('AD-02 customer không đọc chéo schema khác', () => {
  it('role csbh_cus không SELECT được cat.product hay idn.app_user', async () => {
    for (const table of ['cat.product', 'idn.app_user']) {
      const err = await withAdminDb(async (c) => {
        await c.query(`SET ROLE csbh_cus`);
        try {
          await c.query(`SELECT 1 FROM ${table} LIMIT 1`);
          return undefined;
        } catch (e) {
          return e as { code?: string };
        } finally {
          await c.query(`RESET ROLE`);
        }
      });
      expect(err?.code, `csbh_cus đáng lẽ không đọc được ${table}`).toBe('42501');
    }
  });
});

describe('`0138` luật HAI CHIỀU của ô ghi rõ nội dung — qua đường HTTP thật', () => {
  /*
   * Hàm thuần `loiDieuKhoan` đã có ca riêng ở `dieu-khoan-no.test.ts`. Ba ca
   * dưới đây đi đường thật để chứng minh service GỌI nó — một luật đúng mà
   * không ai gọi thì không chặn được gì.
   */
  it('chọn *Khác* mà bỏ trống thì 400, và lỗi chỉ vào ĐÚNG ô', async () => {
    const r = await post('/customers', base({ debtTerm: 'KHAC' }));
    expect(r.status, JSON.stringify(r.body)).toBe(400);
    expect(r.body.code).toBe('DEBT_NOTE_REQUIRED');
    expect(r.body.field).toBe('debtNote');
  });

  it('chọn phương án 1 mà VẪN gõ nội dung thì cũng 400', async () => {
    // Chiều thứ hai. Không chặn thì dòng vừa gõ không đi đâu cả, mà người gõ
    // tin rằng nó có.
    const r = await post(
      '/customers',
      base({ debtTerm: 'SAU_NHAN_HANG', debtNote: 'ghi thêm' }),
    );
    expect(r.status, JSON.stringify(r.body)).toBe(400);
    expect(r.body.code).toBe('DEBT_NOTE_NOT_ALLOWED');
  });

  it('mã điều khoản LẠ bị chặn ở cửa', async () => {
    const r = await post('/customers', base({ debtTerm: 'GOI_DON_120' }));
    expect(r.status).toBe(400);
  });

  it('đổi từ *Khác* sang phương án 1 thì phần gõ tay BIẾN MẤT', async () => {
    /*
     * `debt_note` KHÔNG dùng `coalesce` trong câu `UPDATE` (`0138`). Dùng thì nó
     * nằm im trong CSDL — vô hại cho tới ngày ai đó đổi ngược về *Khác* và thấy
     * nội dung của lần trước hiện ra như thể vừa gõ.
     */
    const c = await post('/customers', base({ debtTerm: 'KHAC', debtNote: 'Trả sau 45 ngày' }));
    expect(c.status, JSON.stringify(c.body)).toBe(201);

    const u = await patch(`/customers/${c.body.id}`, { debtTerm: 'SAU_NHAN_HANG' });
    expect(u.status, JSON.stringify(u.body)).toBe(200);
    expect(u.body.debtNote).toBeNull();
    expect(u.body.debt).toBe('Thanh toán sau khi nhận hàng');
  });
});

describe('OPS-07 phân trang', () => {
  it('mặc định trả tối đa 50 dòng kèm tổng số', async () => {
    for (let i = 0; i < 3; i++) await post('/customers', base());
    const r = await get('/customers');
    expect(r.status).toBe(200);
    expect(r.body.limit).toBe(50);
    expect(r.body.offset).toBe(0);
    expect(Array.isArray(r.body.items)).toBe(true);
    expect(r.body.items.length).toBeLessThanOrEqual(50);
    // Tổng phải là tổng THẬT của cả tập, không phải số dòng trang này.
    expect(r.body.total).toBeGreaterThanOrEqual(r.body.items.length);
  });

  it('limit và offset cắt đúng, không trùng không sót', async () => {
    for (let i = 0; i < 5; i++) await post('/customers', base());
    const p1 = (await get('/customers?limit=2&offset=0')).body;
    const p2 = (await get('/customers?limit=2&offset=2')).body;
    expect(p1.items).toHaveLength(2);
    expect(p2.items).toHaveLength(2);
    const ids1 = (p1.items as { id: string }[]).map((x) => x.id);
    const ids2 = (p2.items as { id: string }[]).map((x) => x.id);
    expect(ids1.some((id) => ids2.includes(id))).toBe(false);
    expect(p1.total).toBe(p2.total);
  });

  it('limit vượt trần bị từ chối — không có đường lấy cả bảng', async () => {
    const r = await get('/customers?limit=100000');
    expect(r.status).toBe(400);
    expect(r.body.field).toBe('limit');
  });

  it('limit và offset không hợp lệ đều bị chặn', async () => {
    expect((await get('/customers?limit=0')).status).toBe(400);
    expect((await get('/customers?limit=abc')).status).toBe(400);
    expect((await get('/customers?offset=-1')).status).toBe(400);
  });
});

/**
 * 0023 — loại khách hàng SỬA ĐƯỢC.
 *
 * Trước đây chỉ đặt được lúc lập, vì nó quyết định ngưỡng chiết khấu. Lý do ấy
 * không đủ: khách hàng có đổi hạng thật, và cách duy nhất còn lại là lập một
 * khách hàng mới với mã mới — tức là cắt đôi lịch sử CSBH của cùng một khách.
 */
describe('0023 sửa loại khách hàng', () => {
  it('đổi được từ loại 1 sang loại 3', async () => {
    const kh = await post('/customers', base({ customerType: 1 }));
    expect(kh.status).toBe(201);

    const r = await patch(`/customers/${kh.body.id}`, { customerType: 3 });
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(r.body.customerType).toBe(3);
    expect((await get(`/customers/${kh.body.id}`)).body.customerType).toBe(3);
  });

  it('giá trị ngoài 1..3 thì 400, và KHÔNG ghi gì', async () => {
    const kh = await post('/customers', base({ customerType: 2 }));
    const r = await patch(`/customers/${kh.body.id}`, { customerType: 4 });
    expect(r.status).toBe(400);
    expect(r.body.field).toBe('customerType');
    expect((await get(`/customers/${kh.body.id}`)).body.customerType).toBe(2);
  });

  it('không gửi trường này thì loại GIỮ NGUYÊN', async () => {
    // `coalesce($n, customer_type)` — sửa tên không được kéo theo loại về mặc
    // định. Giao diện cũng chỉ gửi trường này khi ô thật sự đổi giá trị.
    const kh = await post('/customers', base({ customerType: 3 }));
    const r = await patch(`/customers/${kh.body.id}`, { name: 'Ten moi' });
    expect(r.status).toBe(200);
    expect(r.body.customerType).toBe(3);
    expect(r.body.name).toBe('Ten moi');
  });

  it('danh sách khách hàng trả kèm loại — màn hình cần nó để hiện', async () => {
    const kh = await post('/customers', base({ customerType: 2 }));
    const ds = await get('/customers?limit=200');
    const co = (ds.body.items as { id: string; customerType: number }[]).find(
      (x) => x.id === kh.body.id,
    );
    expect(co?.customerType).toBe(2);
  });

  it('đổi loại đi vào nhật ký kèm giá trị TRƯỚC và SAU', async () => {
    // CUST-15. Không có dòng này thì sáu tháng sau không ai trả lời được vì sao
    // khách này từng lấy ngưỡng của loại 1.
    const kh = await post('/customers', base({ customerType: 1 }));
    await patch(`/customers/${kh.body.id}`, { customerType: 2 });
    const ev = await withAdminDb(async (c) => {
      const r = await c.query<{ payload: { before: { customerType: number }; after: { customerType: number } } }>(
        `SELECT payload FROM cus.outbox WHERE routing_key = 'customer.changed'
           AND payload->>'id' = $1 ORDER BY created_at DESC LIMIT 1`,
        [kh.body.id],
      );
      return r.rows[0]?.payload;
    });
    expect(ev?.before.customerType).toBe(1);
    expect(ev?.after.customerType).toBe(2);
  });
});

// =============================================================================
// `0069` — hồ sơ pháp lý: chỉ TDV phụ trách khách hàng ấy
// =============================================================================

describe('`0069` hồ sơ pháp lý chỉ của TDV phụ trách', () => {
  /*
   * Tới `0068` mọi vai trò GHI đều tải lên được, cho mọi khách trong phạm vi của
   * mình — Trưởng bộ phận, Kế toán, Sale Admin.
   *
   * Giấy tờ pháp lý là thứ TDV xin của khách và mang về. Ba vai trò kia không
   * cầm bản gốc bao giờ, nên họ tải lên được nghĩa là không ai biết bản trên hệ
   * thống đến từ đâu.
   */
  const giayTo = (i: number) => ({
    kind: 'GIAY_PHEP_KINH_DOANH',
    fileName: `giay-phep-${i}.pdf`,
    objectKey: `phap_ly/0069-${i}-${Date.now()}.pdf`,
    sizeBytes: '2048',
  });

  /** Ba vai trò GHI khác — `tbp01` không có token trong tệp này. */
  const NGUOI_KHAC = ['kt01', 'sa01'];

  it('TDV phụ trách thêm được; ba vai trò kia đều 403', async () => {
    const c = await post('/customers', base());
    expect(c.status).toBe(201);

    for (const who of NGUOI_KHAC) {
      const r = await post(`/customers/${c.body.id}/documents`, giayTo(1), who);
      expect(r.status, `${who} không được thêm giấy tờ`).toBe(403);
      /*
       * HAI mã lỗi đều đúng, và thứ tự giữa chúng là chi tiết cài đặt.
       *
       * Khách vừa lập thì kế toán và Sale Admin còn NGOÀI PHẠM VI — họ chỉ thấy
       * khách của những hồ sơ mình đã xử lý — nên phép kiểm phạm vi nổ trước và
       * trả `OUT_OF_SCOPE`. Xử xong một hồ sơ của khách ấy thì họ vào được phạm
       * vi, và lúc đó mới tới `NOT_OWNING_TDV`.
       *
       * Khẳng định đúng một mã là buộc chặt ca này vào thứ tự hai phép kiểm —
       * đảo thứ tự vì lý do khác là ca đỏ mà chẳng có gì hỏng.
       */
      expect(['OUT_OF_SCOPE', 'NOT_OWNING_TDV']).toContain(r.body.code);
    }
    expect((await post(`/customers/${c.body.id}/documents`, giayTo(2), 'tdv01')).status).toBe(201);
  });

  it('`0069` GỠ được — và cũng chỉ TDV phụ trách', async () => {
    /*
     * Đường xoá này CHƯA TỪNG CÓ. Giấy tờ tải nhầm nằm lại vĩnh viễn, và cách
     * duy nhất để sửa là tải thêm bản đúng rồi để hai bản cạnh nhau — người đọc
     * sau không biết bản nào dùng được.
     */
    const c = await post('/customers', base());
    const t = await post(`/customers/${c.body.id}/documents`, giayTo(3), 'tdv01');
    expect(t.status).toBe(201);

    for (const who of NGUOI_KHAC) {
      expect((await del(`/customers/${c.body.id}/documents/${t.body.id}`, who)).status, who).toBe(403);
    }
    expect((await del(`/customers/${c.body.id}/documents/${t.body.id}`, 'tdv01')).status).toBe(200);

    const con = await get(`/customers/${c.body.id}/documents`);
    expect((con.body as { id: string }[]).some((x) => x.id === t.body.id)).toBe(false);
  });

  it('danh sách trả kèm `objectKey` — màn hình cần nó để nối với file thật', () => {
    // Dòng ở `customer` mang mã để GỠ và mang loại giấy tờ; file bên `document`
    // mang mã để XEM và TẢI. Không có `objectKey` thì màn hình phải chọn một
    // trong hai việc.
    return post('/customers', base())
      .then((c) => post(`/customers/${c.body.id}/documents`, giayTo(4), 'tdv01').then(() => c))
      .then((c) => get(`/customers/${c.body.id}/documents`))
      .then((r) => {
        expect(r.status).toBe(200);
        expect((r.body as { objectKey?: string }[])[0]?.objectKey).toBeDefined();
      });
  });
});

/**
 * `0175` — ĐỊA CHỈ ĐĂNG KÝ HAI Ô CHỈ MỘT, NƠI NHẬN HÀNG VẪN NHIỀU (chốt 05/09).
 *
 * `0154` cho CẢ HAI loại địa chỉ là danh sách. Khách hàng thu vế đăng ký về một,
 * tách làm hai ô theo giấy đăng ký kinh doanh; vế nhận hàng giữ nguyên, và nó là
 * chỗ "nhiều điểm bán" chuyển sang.
 */
describe('`0175` địa chỉ đăng ký hai ô, nơi nhận hàng nhiều dòng', () => {
  it('hai ô nối lại thành cột GỘP mà `policy` và `document` đọc', async () => {
    /*
     * Cột gộp là vế đi ra giấy, và nó do TRIGGER dựng — không dòng mã nào trong
     * service ghi vào nó. Ca này là ca duy nhất chứng minh phép nối ấy: đổi thứ
     * tự hai mảnh, hay đổi dấu ngăn, đều đỏ ở đây.
     */
    const c = await post(
      '/customers',
      base({ province: 'Hải Phòng', streetWard: 'So 9 Le Loi, Ngo Quyen' }),
    );
    expect(c.status).toBe(201);
    const r = await get(`/customers/${c.body.id}`);
    expect(r.body.province).toBe('Hải Phòng');
    expect(r.body.streetWard).toBe('So 9 Le Loi, Ngo Quyen');
    expect(r.body.registeredAddress).toBe('So 9 Le Loi, Ngo Quyen, Hải Phòng');
  });

  it('thiếu một trong hai ô thì TỪ CHỐI, mỗi ô một mã lỗi riêng', async () => {
    // Hai mã chứ không một: câu lỗi phải chỉ đúng vào ô còn trống, và giao diện
    // đưa nó xuống ngay dưới ô ấy (`loi.ts`).
    const { province: _p, ...thieuTinh } = base();
    const a = await post('/customers', thieuTinh);
    expect(a.status).toBe(400);
    expect(a.body.field).toBe('province');

    const { streetWard: _s, ...thieuSoNha } = base();
    const b = await post('/customers', thieuSoNha);
    expect(b.status).toBe(400);
    expect(b.body.field).toBe('streetWard');
  });

  it('gửi CHUỖI RỖNG ở lượt sửa cũng bị từ chối — khác hẳn vắng mặt', async () => {
    /*
     * Hai trạng thái, hai nghĩa: vắng mặt = không đụng tới, chuỗi rỗng = cố ý
     * xoá. Gộp chúng lại thì một lượt sửa số điện thoại xoá mất địa chỉ, hoặc
     * người dùng xoá trắng ô mà hệ thống im lặng giữ giá trị cũ.
     */
    const c = await post('/customers', base());
    const r = await patch(`/customers/${c.body.id}`, { province: '  ' });
    expect(r.status).toBe(400);
    expect(r.body.code).toBe('CUSTOMER_PROVINCE_REQUIRED');

    const giu = await patch(`/customers/${c.body.id}`, { phone: '0911111111' });
    expect(giu.status).toBe(200);
    expect(giu.body.province).toBe('Hà Nội');
  });

  it('KHÔNG còn đường nào ghi địa chỉ ĐĂNG KÝ vào bảng địa chỉ', async () => {
    /*
     * Ràng buộc `chi_noi_nhan_hang`. Bảng ấy giờ chỉ chứa nơi nhận hàng; một
     * dòng `DANG_KY` lọt vào là một địa chỉ không màn hình nào bày ra và không
     * cột gộp nào đọc — vô hình, và lớn dần.
     */
    const c = await post('/customers', base());
    await expect(
      withAdminDb((db) =>
        db.query(
          `INSERT INTO cus.customer_address (customer_id, kind, address, stt)
           VALUES ($1, 'DANG_KY', 'Len lut', 1)`,
          [c.body.id],
        ),
      ),
    ).rejects.toThrow();
  });

  /*
   * Bốn ca *nơi nhận hàng* của `0154` (nhiều dòng · mảng rỗng · ô trống · xuống dòng) GỠ ở `0298`:
   * API không còn đường ghi địa chỉ giao hàng. Luật tương đương của thông tin giao hàng (chuẩn hoá
   * xuống dòng, bắt buộc từng ô) ở `giao-hang.test.ts`.
   */

  it('xoá khách hàng thì địa chỉ đi theo, không để lại dòng mồ côi', async () => {
    // `ON DELETE CASCADE`. Không có nó thì mỗi khách bị xoá để lại vài dòng
    // trỏ vào một khoá không còn tồn tại — vô hình, và lớn dần.
    const c = await post('/customers', base());
    // Ghi thẳng bằng SQL: API thôi ghi bảng này từ `0298`, nhưng ràng buộc CASCADE vẫn phải đúng.
    await withAdminDb((db) =>
      db.query(
        `INSERT INTO cus.customer_address (customer_id, kind, address, stt)
         VALUES ($1, 'NHAN_HANG', 'A', 1), ($1, 'NHAN_HANG', 'B', 2)`,
        [c.body.id],
      ),
    );
    await withAdminDb((db) => db.query(`DELETE FROM cus.customer WHERE id = $1`, [c.body.id]));
    const con = await withAdminDb((db) =>
      db.query(`SELECT count(*)::int AS n FROM cus.customer_address WHERE customer_id = $1`, [
        c.body.id,
      ]),
    );
    expect((con.rows[0] as { n: number }).n).toBe(0);
  });
});

/**
 * `0205` — TỈNH/THÀNH PHẢI NẰM TRONG 63 TÊN (khách hàng chốt 19/09).
 *
 * Bảng từ vựng và hàm chuẩn hoá có ca kiểm riêng ở `tinh-thanh.test.ts`; khối
 * này hỏi vế còn lại — **máy chủ có thật sự chốt không**, và nó ghi xuống chuỗi
 * nào. Ô chọn của giao diện là chốt chặn của TRÌNH DUYỆT; `POST /customers` vẫn
 * là một đường HTTP mà bộ nạp demo và mọi ca kiểm ở đây đi thẳng vào.
 */
describe('`0205` tỉnh/thành chọn trong 63 tên', () => {
  it('tên ngoài danh sách thì TỪ CHỐI, cả lượt lập lẫn lượt sửa', async () => {
    const a = await post('/customers', base({ province: 'TP Hồ Chí Minh' }));
    expect(a.status).toBe(400);
    expect(a.body.code).toBe('CUSTOMER_PROVINCE_UNKNOWN');
    // `field` phải có: giao diện đưa câu lỗi xuống ngay dưới ô chọn (`loi.ts`).
    expect(a.body.field).toBe('province');

    const c = await post('/customers', base());
    expect(c.status).toBe(201);
    const b = await patch(`/customers/${c.body.id}`, { province: 'Thành phố Hà Nội' });
    expect(b.status).toBe(400);
    expect(b.body.code).toBe('CUSTOMER_PROVINCE_UNKNOWN');
  });

  it('CHUỖI RỖNG vẫn ra câu *phải điền*, không ra câu *không có trong danh sách*', async () => {
    /*
     * Hai mã, hai việc phải làm khác nhau, và thứ tự hai phép kiểm là thứ duy
     * nhất giữ chúng khỏi trộn vào nhau: ô trống thì người dùng chưa chọn gì,
     * còn tên lạ thì họ đang giữ một giá trị cũ phải chọn lại. Gộp một mã là
     * `0175` mất đúng câu lỗi nó vừa dựng ra.
     */
    const c = await post('/customers', base());
    const r = await patch(`/customers/${c.body.id}`, { province: '  ' });
    expect(r.status).toBe(400);
    expect(r.body.code).toBe('CUSTOMER_PROVINCE_REQUIRED');
  });

  it('dạng TỔ HỢP (NFD) lưu xuống thành bản NFC của bảng', async () => {
    /*
     * Đi HẾT ĐƯỜNG, không hỏi hàm thuần: `chuanTinhThanh` trả về bản của bảng,
     * nhưng câu trả lời ấy chỉ có nghĩa nếu service ghi **giá trị trả về** chứ
     * không ghi lại chuỗi gửi lên. Hai chuyện ấy cách nhau một dòng, và không
     * ca thuần nào phân biệt được.
     *
     * Đọc thẳng CSDL chứ không đọc DTO: chỗ phải đúng là cột, vì cột gộp
     * `registered_address` do trigger dựng từ chính nó rồi đi ra tờ giấy.
     */
    const nfd = 'Đà Nẵng'.normalize('NFD');
    expect(nfd).not.toBe('Đà Nẵng');
    const c = await post('/customers', base({ province: nfd }));
    expect(c.status).toBe(201);

    const r = await withAdminDb((db) =>
      db.query<{ province: string; registered_address: string }>(
        `SELECT province, registered_address FROM cus.customer WHERE id = $1`,
        [c.body.id],
      ),
    );
    expect(r.rows[0]!.province).toBe('Đà Nẵng');
    expect(r.rows[0]!.registered_address.endsWith('Đà Nẵng')).toBe(true);
  });
});


/**
 * `0223` — SỐ ĐIỆN THOẠI ĐÚNG 10 CHỮ SỐ (khách hàng chốt 27/09).
 *
 * `base()` luôn đè `phone: '0900000000'` SAU `...over` (dòng cuối của nó), nên
 * các ca ở đây gửi số điện thoại bằng cách sửa đè lên thân đã dựng, không qua
 * `over` — qua `over` là ca kiểm lặng lẽ gửi đúng số hợp lệ kia.
 */
describe('`0223` số điện thoại đúng 10 chữ số', () => {
  const voiSdt = (phone: string) => ({ ...base(), phone });

  it('9 và 11 chữ số, hoặc có chữ cái, thì TỪ CHỐI — cả lượt lập lẫn lượt sửa', async () => {
    for (const sai of ['090123456', '09012345678', '09O1234567']) {
      const a = await post('/customers', voiSdt(sai));
      expect(a.status, sai).toBe(400);
      expect(a.body.code, sai).toBe('CUSTOMER_PHONE_INVALID');
      // `field` phải có: giao diện đưa câu lỗi xuống ngay dưới ô (`loi.ts`).
      expect(a.body.field, sai).toBe('phone');
    }
    const c = await post('/customers', base());
    expect(c.status).toBe(201);
    const b = await patch(`/customers/${c.body.id}`, { phone: '0912 345 67' });
    expect(b.status).toBe(400);
    expect(b.body.code).toBe('CUSTOMER_PHONE_INVALID');
  });

  it('dấu cách, chấm, gạch ngang được bỏ qua — và CSDL giữ bản CHUẨN', async () => {
    /*
     * Đọc thẳng CSDL: chỗ phải đúng là cột, vì nó bị đóng băng vào hồ sơ
     * (`kh_dien_thoai_snap`) và in ra tờ CSBH. Kiểm rồi ghi nguyên chuỗi gửi
     * lên là giữ ba lối viết cho một số.
     */
    const c = await post('/customers', voiSdt('0912.345-678'));
    expect(c.status, JSON.stringify(c.body)).toBe(201);
    const b = await patch(`/customers/${c.body.id}`, { phone: '0987 654 321' });
    expect(b.status).toBe(200);
    const r = await withAdminDb((db) =>
      db.query<{ phone: string }>(`SELECT phone FROM cus.customer WHERE id = $1`, [c.body.id]),
    );
    expect(r.rows[0]!.phone).toBe('0987654321');
  });
});

/**
 * `0315` — QUẢN TRỊ XOÁ VĨNH VIỄN MỘT KHÁCH HÀNG cùng MỌI hồ sơ của khách (`KE-HOACH-XOA-VINH-VIEN.md` Q7). Khách
 * hàng xóm (cùng TDV, trùng tên) phải còn nguyên.
 */
describe('`0315` Quản trị xoá vĩnh viễn một khách hàng', () => {
  /** Khách có chuỗi ba phiên bản (Hết hiệu lực → Đang có hiệu lực → Nháp), một hồ sơ pháp lý, một thông tin giao hàng. */
  const khachThu = async (ten = 'Nha thuoc Thu Xoa') => {
    const c = await post('/customers', base({ name: ten }));
    expect(c.status, JSON.stringify(c.body)).toBe(201);
    const kh = c.body as { id: string; code: string; idNumber: string };
    const ids = await withAdminDb(async (db) => {
      const tdv = (await db.query<{ id: string }>(`SELECT id FROM idn.app_user WHERE username='tdv01'`)).rows[0]!.id;
      const them = async (v: number, st: string, truoc: string | null) =>
        (
          await db.query<{ id: string }>(
            `INSERT INTO pol.policy (code, customer_id, status, tdv_user_id, version_no, supersedes_id)
             VALUES ($1, $2, $3::pol.policy_status, $4, $5, $6) RETURNING id`,
            [`${P}-XVV-${Math.random().toString(36).slice(2, 10)}`, kh.id, st, tdv, v, truoc],
          )
        ).rows[0]!.id;
      const v1 = await them(1, 'HET_HIEU_LUC', null);
      const v2 = await them(2, 'DANG_CO_HIEU_LUC', v1);
      await db.query(`UPDATE pol.policy SET superseded_by_id = $1 WHERE id = $2`, [v2, v1]);
      const v3 = await them(3, 'NHAP', v2);
      await db.query(
        `INSERT INTO cus.customer_document (customer_id, kind, file_name, object_key, size_bytes, uploaded_by)
         VALUES ($1, 'GPKD', 'gpkd.pdf', $2, 1, $3)`,
        [kh.id, `phap_ly/${kh.id}.pdf`, tdv],
      );
      await db.query(
        `INSERT INTO cus.giao_hang (customer_id, dia_chi, ten_nguoi_nhan, sdt_nguoi_nhan, trang_thai)
         VALUES ($1, '1 Lang Ha', 'Nguoi nhan', '0900000000', 'DA_DUYET')`,
        [kh.id],
      );
      // Tệp hồ sơ pháp lý của khách ở `document` — lượt xoá vĩnh viễn phải dọn cả nó.
      await db.query(
        `INSERT INTO doc.stored_file (owner_kind, owner_id, purpose, object_key, file_name, content_type, size_bytes, sha256, uploaded_by)
         VALUES ('CUSTOMER', $1, 'PHAP_LY', $2, 'gpkd.pdf', 'application/pdf', 1, repeat('0', 64), $3)`,
        [kh.id, `phap_ly/${kh.id}.pdf`, tdv],
      );
      return [v3, v2, v1];
    });
    return { kh, ids };
  };
  const xem = (id: string, who = 'admin01') => get(`/customers/${id}/xoa-vinh-vien`, who);
  const xoa = (id: string, ma: string, who = 'admin01') => post(`/customers/${id}/xoa-vinh-vien`, { ma }, who);
  const dem = (sql: string, p: unknown[]) =>
    withAdminDb(async (db) => Number((await db.query<{ n: string }>(sql, p)).rows[0]!.n));

  it('xem trước liệt kê MỌI hồ sơ (mới nhất trước), số tệp pháp lý và thông tin giao hàng', async () => {
    const { kh, ids } = await khachThu();
    const r = await xem(kh.id);
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(r.body).toMatchObject({ id: kh.id, code: kh.code, soTepPhapLy: 1, soGiaoHang: 1 });
    expect((r.body.hoSo as { id: string }[]).map((x) => x.id)).toEqual(ids);
    expect(r.body.hoSo[0]).toMatchObject({ status: 'NHAP', versionNo: 3 });
  });

  it('xoá khách + mọi hồ sơ + mọi bảng con; khách hàng xóm (cùng TDV, trùng tên) còn nguyên; sự kiện chỉ mang mã', async () => {
    const hangXom = await khachThu('Nha thuoc Trung Ten');
    const { kh, ids } = await khachThu('Nha thuoc Trung Ten');
    await withAdminDb((db) => db.query(`DELETE FROM cus.outbox`));
    const r = await xoa(kh.id, kh.code);
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(r.body).toMatchObject({ ok: true, id: kh.id, code: kh.code, soHoSo: 3 });

    expect(await dem(`SELECT count(*) AS n FROM cus.customer WHERE id = $1`, [kh.id])).toBe(0);
    expect(await dem(`SELECT count(*) AS n FROM pol.policy WHERE id = ANY($1::uuid[])`, [ids])).toBe(0);
    for (const bang of ['cus.customer_document', 'cus.giao_hang', 'cus.customer_access', 'cus.customer_address']) {
      expect(await dem(`SELECT count(*) AS n FROM ${bang} WHERE customer_id = $1`, [kh.id]), bang).toBe(0);
    }
    expect(await dem(`SELECT count(*) AS n FROM doc.stored_file WHERE owner_id = $1`, [kh.id]), 'tệp pháp lý').toBe(0);
    expect(await dem(`SELECT count(*) AS n FROM doc.stored_file WHERE owner_id = $1`, [hangXom.kh.id])).toBe(1);
    // Hàng xóm: khách, ba hồ sơ, hồ sơ pháp lý, giao hàng còn đủ.
    expect(await dem(`SELECT count(*) AS n FROM pol.policy WHERE id = ANY($1::uuid[])`, [hangXom.ids])).toBe(3);
    expect(await dem(`SELECT count(*) AS n FROM cus.customer_document WHERE customer_id = $1`, [hangXom.kh.id])).toBe(1);
    expect((await get(`/customers/${hangXom.kh.id}`)).status).toBe(200);

    const ev = await withAdminDb(async (db) =>
      (await db.query<{ routing_key: string; payload: Record<string, unknown> }>(
        `SELECT routing_key, payload FROM cus.outbox WHERE payload->>'customerId' = $1`, [kh.id],
      )).rows,
    );
    expect(ev.map((e) => e.routing_key)).toEqual(['customer.purged']);
    expect(ev[0]!.payload).toMatchObject({ entity: 'customer', id: kh.id, customerCode: kh.code, action: 'PURGED' });
    expect(new Set(ev[0]!.payload['policyIds'] as string[])).toEqual(new Set(ids));
    expect(ev[0]!.payload['before']).toBeUndefined();
    const polEv = await dem(
      `SELECT count(*) AS n FROM pol.outbox WHERE routing_key = 'policy.purged' AND payload->>'customerId' = $1`, [kh.id],
    );
    expect(polEv).toBe(3);
  }, 60_000);

  it('mã khách hàng và mã số thuế được TRẢ LẠI — lập lại được ngay', async () => {
    const { kh } = await khachThu();
    expect((await xoa(kh.id, kh.code)).status).toBe(200);
    const lai = await post('/customers', base({ code: kh.code, idNumber: kh.idNumber }));
    expect(lai.status, JSON.stringify(lai.body)).toBe(201);
  });

  it('gõ lại mã khác hoa thường / mã khác → 400, không xoá gì', async () => {
    const { kh, ids } = await khachThu();
    for (const sai of [kh.code.toLowerCase(), 'KH-KHAC']) {
      const r = await xoa(kh.id, sai);
      expect(r.status, sai).toBe(400);
      expect(r.body.code).toBe('CONFIRM_MISMATCH');
    }
    expect(await dem(`SELECT count(*) AS n FROM pol.policy WHERE id = ANY($1::uuid[])`, [ids])).toBe(3);
  });

  it('khách ĐÃ XOÁ (ngừng hợp tác) cũng xoá vĩnh viễn được', async () => {
    const { kh } = await khachThu();
    await withAdminDb((db) => db.query(`UPDATE cus.customer SET status = 'NGUNG_HOP_TAC' WHERE id = $1`, [kh.id]));
    expect((await xoa(kh.id, kh.code)).status).toBe(200);
  });

  it('chỉ Quản trị: năm vai trò kia 403 ở cả xem trước lẫn xoá', async () => {
    const { kh } = await khachThu();
    for (const who of ['tdv01', 'tbp01', 'kt01', 'sa01', 'bld01']) {
      if (!tok[who]) tok[who] = await accessTokenFor(identity, who, SEED_PW);
      expect((await xem(kh.id, who)).status, who).toBe(403);
      expect((await xoa(kh.id, kh.code, who)).status, who).toBe(403);
    }
  });

  it('LÀM LẠI ĐƯỢC: lượt xoá dòng khách hỏng sau khi hồ sơ đã mất → 500, khách còn 0 hồ sơ; bấm lại → 200', async () => {
    const { kh, ids } = await khachThu();
    const svc = app.get(XoaVinhVienKhachService);
    const db = (svc as unknown as { db: { tx: (...a: unknown[]) => Promise<unknown> } }).db;
    const spy = vi.spyOn(db, 'tx').mockRejectedValueOnce(new Error('giả lập hỏng giữa chừng'));
    try {
      expect((await xoa(kh.id, kh.code)).status).toBe(500);
    } finally {
      spy.mockRestore();
    }
    expect(await dem(`SELECT count(*) AS n FROM pol.policy WHERE id = ANY($1::uuid[])`, [ids])).toBe(0);
    expect(await dem(`SELECT count(*) AS n FROM cus.customer WHERE id = $1`, [kh.id])).toBe(1);
    const lai = await xoa(kh.id, kh.code);
    expect(lai.status, JSON.stringify(lai.body)).toBe(200);
    expect(lai.body.soHoSo).toBe(0);
  });

  it('khách không có → 404', async () => {
    const id = '00000000-0000-4000-8000-000000000000';
    expect((await xem(id)).status).toBe(404);
    expect((await xoa(id, 'X')).status).toBe(404);
  });
});

describe('`0315` soát cuối — M-4: xoá vĩnh viễn khách GIỮ sự kiện chưa gửi (nguồn của nhật ký, Q12)', () => {
  it('`customer.created` chưa gửi còn nguyên, `customer.purged` đứng cuối', async () => {
    const c = await post('/customers', base({ name: 'Nha thuoc Giu Outbox' }));
    expect(c.status, JSON.stringify(c.body)).toBe(201);
    const kh = c.body as { id: string; code: string };
    const khoa = () =>
      withAdminDb(async (db) =>
        (await db.query<{ routing_key: string }>(
          `SELECT routing_key FROM cus.outbox WHERE payload->>'customerId' = $1 OR payload->>'id' = $1 ORDER BY seq`, [kh.id],
        )).rows.map((r) => r.routing_key),
      );
    const truoc = await khoa();
    expect(truoc.length).toBeGreaterThan(0);
    const r = await post(`/customers/${kh.id}/xoa-vinh-vien`, { ma: kh.code }, 'admin01');
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(await khoa()).toEqual([...truoc, 'customer.purged']);
  });
});

/**
 * `0321` — mã khách hàng GỘP khoảng trắng lúc lưu. Dựng lại đúng ca trên production 26/11/2026: khách lập với mã có hai
 * dấu cách / NBSP, màn hình vẽ ra `… 99 - ( test )`, Quản trị gõ lại đúng thứ nhìn thấy mà hộp *Xoá vĩnh viễn* báo
 * *"chưa khớp"* mãi.
 */
describe('`0321` mã khách hàng gộp khoảng trắng', () => {
  it('lập với hai dấu cách + NBSP thì lưu mã ĐÚNG NHƯ HIỂN THỊ, và Quản trị gõ lại thứ nhìn thấy là xoá được', async () => {
    const goc = code();
    const c = await post('/customers', base({ code: `${goc}  99 - ( test )` }));
    expect(c.status, JSON.stringify(c.body)).toBe(201);
    const thay = `${goc} 99 - ( test )`;
    expect(c.body.code).toBe(thay);
    const r = await post(`/customers/${c.body.id}/xoa-vinh-vien`, { ma: thay }, 'admin01');
    expect(r.status, JSON.stringify(r.body)).toBe(200);
  });

  it('sửa mã với tab / dấu cách đôi thì lưu bản đã gộp', async () => {
    const c = await post('/customers', base());
    const goc = code();
    const r = await patch(`/customers/${c.body.id}`, { code: `${goc}\t-  MOI` });
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(r.body.code).toBe(`${goc} - MOI`);
  });
});
