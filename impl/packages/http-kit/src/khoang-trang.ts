/**
 * Gộp khoảng trắng của một MÃ do người gõ (`0321`) — mã khách hàng, mã hồ sơ.
 *
 * VÌ SAO: trình duyệt GỘP mọi dãy khoảng trắng khi vẽ chữ, nên `BN␣␣99` (hai dấu cách) và `BN 99` có NBSP chép từ
 * Excel đều hiện ra y hệt `BN 99`. Mã ấy nằm trong CSDL dài hơn thứ ai cũng nhìn thấy một ký tự, và mọi phép so
 * ĐÚNG TỪNG KÝ TỰ với nó đều hỏng mà không ai đọc ra vì sao — đo được trên production 26/11/2026: khách
 * `BN 99 - ( test )` lưu 17 ký tự, hộp *Xoá vĩnh viễn* (`0314`, phân biệt hoa thường) báo *"chưa khớp"* ở mọi lượt gõ.
 *
 * Sửa ở NGUỒN chứ không nới phép so: một ký tự vô hình không phải thứ người dùng chọn gõ, và mã còn đi ra tờ giấy,
 * tên tệp, bộ lọc báo cáo — chỗ nào cũng đọc nó như chuỗi người ta nhìn thấy.
 *
 * `\s` của JavaScript phủ dấu cách, tab, xuống dòng, NBSP (U+00A0), các dấu cách U+2000–U+200A, U+202F, U+205F, U+3000
 * và U+FEFF. Chữ hoa thường KHÔNG đụng — viết hoa hộ là đổi thứ người dùng vừa gõ mà không nói.
 *
 * Bản SQL của cùng phép này nằm ở migration `0145` (dọn dữ liệu cũ) — có ca đối chiếu hai bản.
 */
export function gopKhoangTrang(s: string): string {
  return s.replace(/\s+/g, ' ').trim();
}
