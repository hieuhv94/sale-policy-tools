/**
 * `0297` — hai ô bắt buộc mới của khách hàng: TÊN NGƯỜI PHỤ TRÁCH và TÊN CƠ SỞ Y TẾ.
 *
 * Khách hàng chốt 15/11/2026: bắt buộc; khách cũ trên VPS (cột NULL) bị buộc điền ở lần sửa kế
 * tiếp; Quản trị đổi TDV phụ trách thì KHÔNG bị chặn (họ không điền được tên người của khách).
 * Phía gửi duyệt CSBH nằm ở `policy.test.ts` (khối `0104`).
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { INestApplication } from '@nestjs/common';
import { mintServiceToken } from '@csbh/http-kit';
import { createTestApp as createCustomerApp } from '@csbh/customer/testing';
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

const P = 'ZZHAIO';
let identity: INestApplication;
let app: INestApplication;
let policyApp: INestApplication;
let restoreIdentity: () => void;
let restorePolicy: (() => void) | undefined;
const tok: Record<string, string> = {};

const goi = async (method: 'post' | 'patch' | 'get', path: string, body?: object, who = 'tdv01') => {
  const r = (await http(app))[method](path).set('Authorization', `Bearer ${tok[who]}`);
  return body ? r.send(body) : r;
};

let n = 0;
const than = (over: Record<string, unknown> = {}) => voiDkkd({
  code: `${P}-${++n}-${Date.now() % 100000}`,
  name: 'Nhà thuốc Hai Ô',
  customerType: 1,
  province: 'Hà Nội',
  streetWard: 'Số 1 Láng Hạ',
  idNumber: mstDuyNhat(),
  ownerName: 'Chủ hộ',
  nguoiPhuTrachMaHang: '  Nguyễn Văn Phúc  ',
  coSoYTe: 'Phòng khám Đa khoa Minh Châu',
  ...over,
});

/** Khách hợp lệ rồi đặt hai cột về NULL — đúng hình dạng khách lập trước 15/11/2026. */
const khachCu = async (): Promise<string> => {
  const r = await goi('post', '/customers', than());
  expect(r.status, JSON.stringify(r.body)).toBe(201);
  await withAdminDb((c) =>
    c.query(`UPDATE cus.customer SET nguoi_phu_trach_ma_hang = NULL, co_so_y_te = NULL WHERE id = $1`, [
      r.body.id,
    ]),
  );
  return r.body.id as string;
};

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
  for (const u of ['tdv01', 'tdv02', 'admin01']) tok[u] = await accessTokenFor(identity, u, 'Test@1234');
}, 60_000);

afterAll(async () => {
  await policyApp?.close();
  restorePolicy?.();
  await app?.close();
  await identity?.close();
  restoreIdentity?.();
  await cleanup();
});

describe('`0297` lập khách hàng — hai ô bắt buộc', () => {
  it('đủ hai ô thì lập được, và máy chủ cắt khoảng trắng', async () => {
    const r = await goi('post', '/customers', than());
    expect(r.status, JSON.stringify(r.body)).toBe(201);
    expect(r.body.nguoiPhuTrachMaHang).toBe('Nguyễn Văn Phúc');
    expect(r.body.coSoYTe).toBe('Phòng khám Đa khoa Minh Châu');
    const doc = await goi('get', `/customers/${r.body.id}`);
    expect(doc.body.nguoiPhuTrachMaHang).toBe('Nguyễn Văn Phúc');
  });

  for (const truong of ['nguoiPhuTrachMaHang', 'coSoYTe'] as const) {
    it(`thiếu ${truong} thì 400`, async () => {
      const b = than();
      delete (b as Record<string, unknown>)[truong];
      const r = await goi('post', '/customers', b);
      expect(r.status).toBe(400);
      expect(JSON.stringify(r.body)).toContain(truong);
    });
    it(`${truong} toàn khoảng trắng thì 400`, async () => {
      const r = await goi('post', '/customers', than({ [truong]: '   ' }));
      expect(r.status).toBe(400);
    });
  }
});

describe('`0297` sửa khách hàng — khách cũ bị buộc điền', () => {
  // `0322` — số điện thoại rời sang ĐKKD; "sửa một ô khác" giờ là điều khoản công nợ (trường của điểm bán).
  it('khách cũ: sửa CHỈ điều khoản công nợ mà chưa điền hai ô thì 400, đúng ô đầu tiên', async () => {
    const id = await khachCu();
    const r = await goi('patch', `/customers/${id}`, { debtTerm: 'GOI_DON_90' });
    expect(r.status).toBe(400);
    expect(r.body.code).toBe('CUSTOMER_NGUOI_PHU_TRACH_REQUIRED');
    expect(r.body.field).toBe('nguoiPhuTrachMaHang');
  });

  it('khách cũ: điền một ô thì báo ô còn lại', async () => {
    const id = await khachCu();
    const r = await goi('patch', `/customers/${id}`, { nguoiPhuTrachMaHang: 'Lê Thị Tâm' });
    expect(r.status).toBe(400);
    expect(r.body.code).toBe('CUSTOMER_CO_SO_Y_TE_REQUIRED');
    expect(r.body.field).toBe('coSoYTe');
  });

  it('khách cũ: điền đủ hai ô thì lưu được', async () => {
    const id = await khachCu();
    const r = await goi('patch', `/customers/${id}`, { nguoiPhuTrachMaHang: 'Lê Thị Tâm', coSoYTe: 'Nhà thuốc Tâm' });
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(r.body.nguoiPhuTrachMaHang).toBe('Lê Thị Tâm');
    expect(r.body.coSoYTe).toBe('Nhà thuốc Tâm');
  });

  it('khách đã đủ: lượt sửa không gửi hai ô thì GIỮ NGUYÊN', async () => {
    const r0 = await goi('post', '/customers', than());
    const r = await goi('patch', `/customers/${r0.body.id}`, { debtTerm: 'GOI_DON_90' });
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(r.body.nguoiPhuTrachMaHang).toBe('Nguyễn Văn Phúc');
    expect(r.body.coSoYTe).toBe('Phòng khám Đa khoa Minh Châu');
  });

  it('khách đã đủ: gửi chuỗi RỖNG thì GIỮ NGUYÊN — không xoá được qua API', async () => {
    /*
     * `opt()` của `http-kit` coi `''` là VẮNG MẶT (cùng mọi ô tuỳ chọn khác của `PATCH`), nên
     * không có đường nào xoá trắng hai ô đã khai. Đó là chiều AN TOÀN của luật bắt buộc; biểu
     * mẫu còn chặn trước bằng nút Lưu xám.
     */
    const r0 = await goi('post', '/customers', than());
    const r = await goi('patch', `/customers/${r0.body.id}`, { coSoYTe: '' });
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(r.body.coSoYTe).toBe('Phòng khám Đa khoa Minh Châu');
  });

  it('khách đã đủ: gửi toàn KHOẢNG TRẮNG thì 400, không ghi', async () => {
    const r0 = await goi('post', '/customers', than());
    const r = await goi('patch', `/customers/${r0.body.id}`, { coSoYTe: '   ' });
    expect(r.status).toBe(400);
    expect(r.body.code).toBe('CUSTOMER_CO_SO_Y_TE_REQUIRED');
    const doc = await goi('get', `/customers/${r0.body.id}`);
    expect(doc.body.coSoYTe).toBe('Phòng khám Đa khoa Minh Châu');
  });

  it('Quản trị CHỈ đổi TDV phụ trách của khách cũ thiếu hai ô — KHÔNG bị chặn', async () => {
    const id = await khachCu();
    const r = await goi('patch', `/customers/${id}`, { tdvUserId: (await idNguoiDung())['tdv02'] }, 'admin01');
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(r.body.nguoiPhuTrachMaHang).toBeNull();
  });
});

describe('`0297` đường nội bộ trả hai ô cho `policy` và `document`', () => {
  it('`GET /internal/customers/:id` mang đủ hai ô (bẫy `0128`)', async () => {
    const r0 = await goi('post', '/customers', than());
    const r = await (await http(app))
      .get(`/internal/customers/${r0.body.id}`)
      .set('X-Service-Token', mintServiceToken('policy'));
    expect(r.status).toBe(200);
    expect(r.body.nguoiPhuTrachMaHang).toBe('Nguyễn Văn Phúc');
    expect(r.body.coSoYTe).toBe('Phòng khám Đa khoa Minh Châu');
  });
});
