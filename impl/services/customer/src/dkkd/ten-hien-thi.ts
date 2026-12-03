/**
 * `0322` — hai luật thuần của ĐĂNG KÝ KINH DOANH (chốt 03/12/2026).
 *
 * `tenHienThi` là chỗ DUY NHẤT ghép tên hiển thị của một khách hàng. Mọi màn hình, thư, chuông và
 * file Excel đọc chuỗi này qua API của `customer` (`tenHienThi`); không service hay màn hình nào tự
 * ghép lại — hai bản ghép là hai câu trả lời cho cùng một câu hỏi (`0085`).
 *
 * KHÔNG phải dòng *Tên khách hàng* của tờ CSBH: bản in ghép thêm tỉnh (`0297`) từ ảnh chụp, và
 * `kh_ten_snap` vẫn là Tên HKD/Công ty.
 */

export type NguonTenHienThi = {
  /** Tên Hộ kinh doanh/Tên Công ty — của đăng ký kinh doanh. */
  ten: string;
  /** Tên người phụ trách — của điểm bán; NULL ở khách lập trước `0297`. */
  nguoiPhuTrach: string | null;
  /** Tên cơ sở y tế — của điểm bán; NULL ở khách lập trước `0297`. */
  coSoYTe: string | null;
};

/** `Tên HKD/Công ty (Người phụ trách - Tên cơ sở y tế)`; phần rỗng bỏ, rỗng cả hai thì bỏ ngoặc. */
export function tenHienThi(k: NguonTenHienThi): string {
  const ten = k.ten.trim();
  const trong = [k.nguoiPhuTrach, k.coSoYTe]
    .map((x) => (x ?? '').trim())
    .filter((x) => x !== '');
  return trong.length === 0 ? ten : `${ten} (${trong.join(' - ')})`;
}

/**
 * Mã số thuế CHUẨN: chỉ giữ chữ số (bỏ khoảng trắng, dấu chấm, gạch nối).
 *
 * Một hàm cho cả ba đường — tra, tạo, sửa — và cho lượt nâng cấp `0147` (bản SQL ở đó viết
 * `regexp_replace(…, '\D', '', 'g')`, cùng nghĩa). Tra MST chỉ khớp ĐÚNG chuỗi này.
 */
export function chuanMst(v: string): string {
  return v.replace(/\D/g, '');
}
