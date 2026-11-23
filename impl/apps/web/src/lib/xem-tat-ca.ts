/**
 * Ô *Xem tất cả* của danh sách hồ sơ (`0310`, mockup duyệt 23/11/2026).
 *
 * Mặc định danh sách ẨN ba trạng thái đã kết thúc — Hết hiệu lực · Quá hạn duyệt · Đã xoá. Luật ẩn chạy
 * Ở MÁY CHỦ (`buildDanhSach` bên `reporting`) cho danh sách, số đếm và file Excel; bản chép ở đây chỉ để
 * giao diện biết hai chuyện máy chủ không trả lời hộ được:
 *
 *   - dạng KANBAN dựng cột nào (mỗi cột hỏi máy chủ bằng `status=<cột>`, tức một trạng thái ĐÍCH DANH —
 *     máy chủ sẽ không ẩn gì, nên chính giao diện phải không dựng ba cột ấy);
 *   - ô đang xám vì bộ lọc đã chọn đích danh, và câu chú thích nói gì.
 *
 * `tests/http/xem-tat-ca.test.ts` đối chiếu bản này với bản máy chủ trên cùng một bảng ca.
 */
import type { Status } from '@csbh/domain-policy';

export const TRANG_THAI_KET_THUC: readonly Status[] = ['HET_HIEU_LUC', 'QUA_HAN_DUYET', 'DA_XOA'];

/** Khoá của cờ trong bộ lọc — lưu cùng bộ lọc của phiên, đi kèm lượt xuất Excel. */
export const KHOA_XEM_TAT_CA = 'xemTatCa';

type BoLoc = Record<string, string | undefined>;

/** Bản chép của `anKetThuc` bên `reporting/filter.ts` — xem chú thích ở đó. */
export function anKetThuc(f: BoLoc): boolean {
  return f[KHOA_XEM_TAT_CA] !== '1' && !f['status'] && f['han'] !== 'QUA_HAN';
}

/**
 * Ô đang bị bộ lọc QUYẾT ĐỊNH thay (xám, coi như đã tích): `null` khi người dùng tự bật tắt được, còn
 * không thì là câu chú thích nói vì sao.
 */
export function boLocQuyetDinh(f: BoLoc): string | null {
  if (f['status']) return 'Ô Trạng thái của bộ lọc đang chọn đích danh — hiện đúng các trạng thái đã chọn';
  if (f['han'] === 'QUA_HAN') return 'Ô Hạn xử lý đang lọc hồ sơ đã quá hạn — hiện đúng các hồ sơ ấy';
  return null;
}

export function chuThichXemTatCa(f: BoLoc): string {
  return (
    boLocQuyetDinh(f) ??
    (f[KHOA_XEM_TAT_CA] === '1'
      ? 'Đang hiện cả hồ sơ Hết hiệu lực, Quá hạn duyệt và Đã xoá'
      : 'Bật để hiện cả hồ sơ Hết hiệu lực, Quá hạn duyệt và Đã xoá')
  );
}

/**
 * Các trạng thái dạng KANBAN được dựng thành cột, theo đúng ngữ nghĩa `locTrangThai` của `cotHien`:
 * mảng rỗng là "mọi trạng thái". Ô *Trạng thái* có giá trị thì nó thắng; không thì bỏ ba trạng thái kết
 * thúc khi đang ẩn.
 */
export function trangThaiCotKanban(f: BoLoc, luong: readonly Status[]): string[] {
  if (f['status']) return f['status'].split(',');
  if (anKetThuc(f)) return luong.filter((s) => !TRANG_THAI_KET_THUC.includes(s));
  return [];
}
