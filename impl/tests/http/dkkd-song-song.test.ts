/**
 * `0323` — ĐĂNG KÝ KINH DOANH: các lượt chạy SONG SONG (ca B7, và C9–C11 thêm ở việc 6).
 *
 * Mỗi ca dựng các lời gọi TRƯỚC rồi mới `Promise.all([…])` — không `await` trong mảng (bẫy `0197`: một
 * `Promise.all` không tự làm hai việc chạy song song nếu mỗi phần tử đã chờ xong lúc dựng mảng).
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { INestApplication } from '@nestjs/common';
import { createTestApp as createCustomerApp } from '@csbh/customer/testing';
import {
  accessTokenFor,
  bootDocumentListening,
  bootIdentityListening,
  clearAccountCache,
  clearScopeCache,
  http,
  mstDuyNhat,
  withAdminDb,
} from './app.js';

const P = 'ZZDKSS';
let identity: INestApplication;
let app: INestApplication;
let restoreIdentity: () => void;
let documentApp: INestApplication | undefined;
let restoreDocument: (() => void) | undefined;
const tok: Record<string, string> = {};

let n = 0;
const thanKhach = (over: Record<string, unknown> = {}) => ({
  code: `${P}-${++n}-${Date.now() % 100000}`,
  customerType: 2,
  province: 'Hà Nội',
  nguoiPhuTrachMaHang: 'Phạm Thu Hà',
  coSoYTe: 'Điểm bán song song',
  dkkd: {
    moi: {
      ten: `${P} Hộ kinh doanh ${n}`,
      soNhaPhuongXa: 'Số 1',
      nguoiDaiDien: 'Người đại diện',
      maSoThue: mstDuyNhat(),
    },
  },
  ...over,
});

const cleanup = () =>
  withAdminDb(async (c) => {
    await c.query(`DELETE FROM cus.outbox`);
    await c.query(`DELETE FROM cus.customer WHERE code LIKE $1`, [`${P}%`]);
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
  app = await createCustomerApp();
  // ĐKKD hết khách xoá ảnh qua `document` (fail closed) — thiếu nó thì mọi lượt đổi khách cuối trả 500.
  const dc = await bootDocumentListening();
  documentApp = dc.app;
  restoreDocument = dc.restore;
  for (const u of ['tdv01', 'tdv02']) tok[u] = await accessTokenFor(identity, u, 'Test@1234');
});

afterAll(async () => {
  await documentApp?.close();
  restoreDocument?.();
  await app?.close();
  await identity?.close();
  restoreIdentity?.();
  await cleanup();
});

describe('`0323` hai TDV cùng lưu một ĐKKD', () => {
  it('B7 hai lượt sửa THẬT SỰ song song cùng phiên bản → đúng một 200, một 409; dữ liệu là của lượt thắng', async () => {
    const a = await (await http(app)).post('/customers').set('Authorization', `Bearer ${tok['tdv01']}`).send(thanKhach());
    const b = await (await http(app))
      .post('/customers')
      .set('Authorization', `Bearer ${tok['tdv02']}`)
      .send(thanKhach({ dkkd: { id: a.body.dkkdId } }));
    expect([a.status, b.status]).toEqual([201, 201]);
    const d = (await (await http(app)).get(`/customers/${a.body.id}`).set('Authorization', `Bearer ${tok['tdv01']}`))
      .body.dkkd;
    const than = (nguoi: string) => ({
      ten: d.ten, soNhaPhuongXa: d.soNhaPhuongXa, nguoiDaiDien: nguoi, chucDanh: d.chucDanh,
      dienThoai: d.dienThoai, maSoThue: d.maSoThue, phienBan: d.phienBan,
    });
    const agentA = await http(app);
    const agentB = await http(app);
    const p1 = agentA.patch(`/customers/dkkd/${d.id}`).set('Authorization', `Bearer ${tok['tdv01']}`).send(than('Của tdv01'));
    const p2 = agentB.patch(`/customers/dkkd/${d.id}`).set('Authorization', `Bearer ${tok['tdv02']}`).send(than('Của tdv02'));
    const [r1, r2] = await Promise.all([p1, p2]);
    expect([r1.status, r2.status].sort()).toEqual([200, 409]);
    const thang = r1.status === 200 ? 'Của tdv01' : 'Của tdv02';
    const thua = r1.status === 200 ? r2 : r1;
    expect(thua.body.code).toBe('DKKD_CONCURRENT_UPDATE');
    const sau = await withAdminDb(async (c) =>
      (await c.query<{ nguoi_dai_dien: string; phien_ban: number }>(
        `SELECT nguoi_dai_dien, phien_ban FROM cus.dang_ky_kinh_doanh WHERE id = $1`, [d.id],
      )).rows[0]!,
    );
    expect(sau).toEqual({ nguoi_dai_dien: thang, phien_ban: d.phienBan + 1 });
  });
});

describe('`0323` đổi ĐKKD song song với các lượt khác', () => {
  const lap = async (over: Record<string, unknown> = {}, who = 'tdv01') =>
    (await http(app)).post('/customers').set('Authorization', `Bearer ${tok[who]}`).send(thanKhach(over));
  const conDkkd = (id: string) =>
    withAdminDb(async (c) => (await c.query(`SELECT 1 FROM cus.dang_ky_kinh_doanh WHERE id = $1`, [id])).rowCount === 1);

  it('C9 hai khách cuối cùng của một ĐKKD CÙNG đổi đi → ĐKKD cũ xoá đúng một lần, cả hai 200', async () => {
    const k1 = await lap();
    const k2 = await lap({ dkkd: { id: k1.body.dkkdId } }, 'tdv02');
    const dich = await lap();
    const a1 = await http(app);
    const a2 = await http(app);
    const p1 = a1.post(`/customers/${k1.body.id}/doi-dkkd`).set('Authorization', `Bearer ${tok['tdv01']}`).send({ dkkdId: dich.body.dkkdId });
    const p2 = a2.post(`/customers/${k2.body.id}/doi-dkkd`).set('Authorization', `Bearer ${tok['tdv02']}`).send({ dkkdId: dich.body.dkkdId });
    const [r1, r2] = await Promise.all([p1, p2]);
    expect([r1.status, r2.status]).toEqual([200, 200]);
    expect([r1.body.dkkdCuDaXoa, r2.body.dkkdCuDaXoa].filter(Boolean)).toHaveLength(1);
    expect(await conDkkd(k1.body.dkkdId)).toBe(false);
  });

  it('C10 khách cuối đổi đi SONG SONG với lượt gắn khách mới vào ĐKKD ấy → không bao giờ trỏ ĐKKD đã xoá', async () => {
    const k1 = await lap();
    const dich = await lap();
    const a1 = await http(app);
    const a2 = await http(app);
    const pDoi = a1.post(`/customers/${k1.body.id}/doi-dkkd`).set('Authorization', `Bearer ${tok['tdv01']}`).send({ dkkdId: dich.body.dkkdId });
    const pGan = a2.post('/customers').set('Authorization', `Bearer ${tok['tdv02']}`).send(thanKhach({ dkkd: { id: k1.body.dkkdId } }));
    const [rDoi, rGan] = await Promise.all([pDoi, pGan]);
    expect(rDoi.status).toBe(200);
    expect([201, 404]).toContain(rGan.status);
    if (rGan.status === 201) {
      expect(await conDkkd(k1.body.dkkdId)).toBe(true);
      expect(rDoi.body.dkkdCuDaXoa).toBe(false);
    } else {
      expect(rGan.body.code).toBe('DKKD_NOT_FOUND');
      expect(await conDkkd(k1.body.dkkdId)).toBe(false);
    }
    const treo = await withAdminDb(async (c) =>
      (await c.query(`SELECT 1 FROM cus.customer c LEFT JOIN cus.dang_ky_kinh_doanh d ON d.id = c.dkkd_id WHERE d.id IS NULL`)).rowCount,
    );
    expect(treo).toBe(0);
  });

  it('C11 khách cuối đổi đi SONG SONG với lượt sửa ĐKKD cũ → sửa 200 trước hoặc 404 sau, không bao giờ 500', async () => {
    const k1 = await lap();
    const dich = await lap();
    const d = (await (await http(app)).get(`/customers/${k1.body.id}`).set('Authorization', `Bearer ${tok['tdv01']}`)).body.dkkd;
    const a1 = await http(app);
    const a2 = await http(app);
    const pDoi = a1.post(`/customers/${k1.body.id}/doi-dkkd`).set('Authorization', `Bearer ${tok['tdv01']}`).send({ dkkdId: dich.body.dkkdId });
    const pSua = a2.patch(`/customers/dkkd/${d.id}`).set('Authorization', `Bearer ${tok['tdv01']}`).send({
      ten: d.ten, soNhaPhuongXa: d.soNhaPhuongXa, nguoiDaiDien: 'Sửa đúng lúc đổi', chucDanh: d.chucDanh,
      dienThoai: d.dienThoai, maSoThue: d.maSoThue, phienBan: d.phienBan,
    });
    const [rDoi, rSua] = await Promise.all([pDoi, pSua]);
    expect(rDoi.status).toBe(200);
    expect([200, 403, 404]).toContain(rSua.status);
  });
});
