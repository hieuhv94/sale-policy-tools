/**
 * `0149` — bản SQL `public.ten_hien_thi` (migration nâng cấp read-model) trả lời ĐÚNG như `tenHienThi` của TypeScript.
 *
 * Hai bản của luật 3.8 là chuyện bất đắc dĩ: migration không gọi được TypeScript, mà dòng read-model đã đồng bộ trước
 * nâng cấp phải mang tên hiển thị ngay (không đợi sự kiện). Lệch nhau là ngay sau nâng cấp danh sách hồ sơ hiện một
 * kiểu tên, rồi tới lượt đồng bộ kế tiếp lại đổi sang kiểu kia. Lối `0049` (`sys.khong_dau` ↔ `norm`).
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Client } from 'pg';
import { admin } from './helpers';
import { tenHienThi } from '../../services/customer/src/dkkd/ten-hien-thi.js';

let c: Client;
beforeAll(async () => {
  c = admin();
  await c.connect();
});
afterAll(async () => {
  await c.end();
});

const CA: { ten: string; nguoiPhuTrach: string | null; coSoYTe: string | null }[] = [
  { ten: 'Hộ kinh doanh Nhà thuốc Minh Châu', nguoiPhuTrach: 'Phạm Thu Hà', coSoYTe: 'Nhà thuốc Minh Châu – Long Biên' },
  { ten: 'HKD A', nguoiPhuTrach: null, coSoYTe: 'CSYT' },
  { ten: 'HKD A', nguoiPhuTrach: 'Hà', coSoYTe: null },
  { ten: 'HKD A', nguoiPhuTrach: null, coSoYTe: null },
  { ten: 'HKD A', nguoiPhuTrach: '', coSoYTe: '   ' },
  { ten: '  HKD A  ', nguoiPhuTrach: ' B ', coSoYTe: null },
  { ten: '\tHKD A\n', nguoiPhuTrach: ' B ', coSoYTe: '\tC\r\n' },
  { ten: 'Công ty (cũ) - A', nguoiPhuTrach: 'X - Y', coSoYTe: 'Z (chi nhánh)' },
];

describe('`0149` public.ten_hien_thi ↔ tenHienThi', () => {
  it.each(CA)('%j', async (k) => {
    const r = await c.query<{ t: string }>(`SELECT public.ten_hien_thi($1, $2, $3) AS t`, [k.ten, k.nguoiPhuTrach, k.coSoYTe]);
    expect(r.rows[0]!.t).toBe(tenHienThi(k));
  });
});
