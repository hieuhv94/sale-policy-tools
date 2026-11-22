/**
 * QUY ĐỔI TIỀN ↔ PHẦN TRĂM GIÁ BÁN CÔNG TY (`0308`, YCNV §7.3, chốt 22/11).
 *
 * TDV được gõ Giá bán buôn và từng khoản CPBH theo phần trăm của Giá bán Công ty
 * thay vì tự bấm máy tính. Hai luật khách hàng chốt định hình cả tệp này:
 *
 *   1. *85%* là giá bán buôn **BẰNG** 85% giá Công ty, không phải mức giảm 85%.
 *   2. **Giá trị thật được lưu là SỐ TIỀN**, không phải phần trăm. Phần trăm chỉ là
 *      cách gõ và cách xem: giá Công ty đổi thì số tiền đứng yên, phần trăm tính lại.
 *
 * Luật 2 là lý do không có cột nào trong CSDL mang con số phần trăm, và là lý do hai
 * hàm dưới đây đi MỘT CHIỀU mỗi hàm: gõ % → ra tiền để lưu; có tiền → ra % để xem.
 * Không hàm nào giữ lại phần trăm người dùng đã gõ.
 *
 * Ở ĐÂY chứ không ở giao diện vì cùng lẽ `computeLine` (`0193`): phép làm tròn của
 * hai hàm này phải là đúng phép làm tròn của công thức Tỷ lệ CK — `divRoundHalfUp`
 * trên số nguyên. Một bản viết tay bằng số thực ở giao diện sẽ cho `12,345` ra
 * `12,34` ở chỗ này còn `12,35` ở cột Tỷ lệ CK ngay bên cạnh.
 */
import { divRoundHalfUp, type Rate2, type Vnd } from './money.js';

/**
 * Phần trăm (Rate2 — 85,00% là `8500`) của giá Công ty → số tiền đồng, làm tròn
 * tới đồng, nửa lên. Đây là con số được LƯU.
 */
export function tienTuPhanTram(phanTram: Rate2, giaCongTy: Vnd): Vnd {
  if (!Number.isInteger(phanTram) || phanTram < 0) {
    throw new RangeError('Phần trăm phải là số không âm, tối đa hai chữ số sau dấu phẩy');
  }
  if (giaCongTy <= 0n) throw new RangeError('Giá bán Công ty phải lớn hơn 0');
  return divRoundHalfUp(BigInt(phanTram) * giaCongTy, 10_000n);
}

/**
 * Số tiền → phần trăm của giá Công ty (Rate2), làm tròn hai chữ số sau dấu phẩy,
 * nửa lên. Chỉ để XEM — luôn tính lại từ số tiền đã lưu và giá Công ty HIỆN TẠI.
 */
export function phanTramTuTien(tien: Vnd, giaCongTy: Vnd): Rate2 {
  if (giaCongTy <= 0n) throw new RangeError('Giá bán Công ty phải lớn hơn 0');
  return Number(divRoundHalfUp(tien * 10_000n, giaCongTy));
}
