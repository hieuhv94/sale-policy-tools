/**
 * `0322` — TÊN HIỂN THỊ của khách hàng và MÃ SỐ THUẾ CHUẨN (đăng ký kinh doanh, chốt 03/12/2026).
 *
 * Tệp thuần cho hai hàm của `customer/src/dkkd/ten-hien-thi.ts`. Vế đi hết đường (danh sách hồ sơ,
 * thư, file Excel) thêm ở `0324`.
 *
 * Luật 3.8 của bản thiết kế: `Tên HKD/Công ty (Người phụ trách - Tên cơ sở y tế)`, dấu cách quanh
 * gạch nối, KHÔNG có tỉnh; phần rỗng thì bỏ, rỗng cả hai thì bỏ cả ngoặc. Khách lập trước `0297`
 * mang hai ô ấy NULL — nên các nhánh rỗng là dữ liệu thật, không phải ca bịa.
 */
import { describe, expect, it } from 'vitest';
import { chuanMst, tenHienThi } from '../../services/customer/src/dkkd/ten-hien-thi.js';
import { docDkkdVao } from '../../services/customer/src/dkkd/dkkd.vao.js';
import { chuanMst as chuanMstWeb, loiMst } from '../../apps/web/src/lib/dkkd.js';

const TEN = 'Hộ kinh doanh Nhà thuốc Minh Châu';

describe('`0322` tenHienThi', () => {
  it.each([
    [
      'đủ ba phần',
      { ten: TEN, nguoiPhuTrach: 'Phạm Thu Hà', coSoYTe: 'Nhà thuốc Minh Châu – Long Biên' },
      'Hộ kinh doanh Nhà thuốc Minh Châu (Phạm Thu Hà - Nhà thuốc Minh Châu – Long Biên)',
    ],
    [
      'thiếu người phụ trách',
      { ten: TEN, nguoiPhuTrach: null, coSoYTe: 'Nhà thuốc Minh Châu – Long Biên' },
      'Hộ kinh doanh Nhà thuốc Minh Châu (Nhà thuốc Minh Châu – Long Biên)',
    ],
    [
      'tên cơ sở y tế chỉ có khoảng trắng',
      { ten: TEN, nguoiPhuTrach: 'Phạm Thu Hà', coSoYTe: '  ' },
      'Hộ kinh doanh Nhà thuốc Minh Châu (Phạm Thu Hà)',
    ],
    ['thiếu cả hai', { ten: TEN, nguoiPhuTrach: null, coSoYTe: null }, TEN],
    ['khoảng trắng thừa hai đầu', { ten: '  A  ', nguoiPhuTrach: ' B ', coSoYTe: null }, 'A (B)'],
  ])('%s', (_ten, vao, ra) => {
    expect(tenHienThi(vao)).toBe(ra);
  });
});

const CA_CHUAN_MST: [string, string][] = [
  ['0108 456.721', '0108456721'],
  ['0108-456721-001', '0108456721001'],
  ['  0108456721  ', '0108456721'],
  [' . ', ''],
];

describe('`0322` chuanMst — chỉ giữ chữ số', () => {
  it.each(CA_CHUAN_MST)('%j → %j', (vao, ra) => {
    expect(chuanMst(vao)).toBe(ra);
  });

  it('`0325` bản chép ở giao diện trả lời CÙNG câu trên cùng bảng ca', () => {
    for (const [vao, ra] of CA_CHUAN_MST) expect(chuanMstWeb(vao), JSON.stringify(vao)).toBe(ra);
  });
});

/**
 * `0325` — ô MST của giao diện (`loiMst`) và máy chủ (`docDkkdVao`) phải đồng ý MST nào HỢP LỆ. Lệch nhau là nút
 * Lưu sáng rồi máy chủ trả 400, hoặc nút xám với một MST máy chủ nhận.
 */
describe('`0325` luật MST hai bản', () => {
  const mayChu = (mst: string): string | null => {
    try {
      docDkkdVao({ ten: 'T', soNhaPhuongXa: 'S', nguoiDaiDien: 'N', maSoThue: mst });
      return null;
    } catch (e) {
      return (e as { getResponse(): { code: string } }).getResponse().code;
    }
  };
  it.each([
    '0108456721',
    '0108 456 721',
    '0108.456.721',
    '0108456721-001',
    '010845672101',
    '01084567',
    '01084567211',
    '01084567210012',
    '0108A56721',
    '+84108456721',
    '0108_456721',
  ])('%j', (mst) => {
    const may = mayChu(mst);
    const web = loiMst(mst);
    expect(web === null, `máy chủ: ${may}, giao diện: ${web}`).toBe(may === null);
    if (may !== null) expect(may).toBe('DKKD_MST_INVALID');
  });
});

describe('`0324` tên hiển thị đi tới MỌI chỗ hiển thị — ca quét mã nguồn', () => {
  it('không service nào dựng `customerName` từ `<x>.name` (Tên HKD) — phải là `tenHienThi`', async () => {
    const { readdirSync, readFileSync, statSync } = await import('node:fs');
    const { join } = await import('node:path');
    const tep: string[] = [];
    const di = (d: string) => {
      for (const t of readdirSync(d)) {
        const p = join(d, t);
        if (statSync(p).isDirectory()) di(p);
        else if (p.endsWith('.ts')) tep.push(p);
      }
    };
    for (const s of readdirSync('services')) {
      try {
        di(join('services', s, 'src'));
      } catch {
        /* service không có src */
      }
    }
    const sai = tep.filter((p) => /customerName:\s*\w+\??\.name\b/.test(readFileSync(p, 'utf8')));
    expect(sai).toEqual([]);
  });
});
