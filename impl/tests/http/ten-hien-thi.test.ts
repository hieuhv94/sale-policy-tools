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

describe('`0322` chuanMst — chỉ giữ chữ số', () => {
  it.each([
    ['0108 456.721', '0108456721'],
    ['0108-456721-001', '0108456721001'],
    ['  0108456721  ', '0108456721'],
    [' . ', ''],
  ])('%j → %j', (vao, ra) => {
    expect(chuanMst(vao)).toBe(ra);
  });
});
