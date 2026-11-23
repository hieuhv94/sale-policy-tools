/**
 * "Gõ lại tên của thứ sắp mất" — chốt chặn dùng chung cho mọi thao tác xoá.
 *
 * VÌ SAO Ở MÁY CHỦ chứ không chỉ là một hộp thoại đẹp: hộp thoại chặn bấm nhầm,
 * còn phép kiểm này là một phần của HỢP ĐỒNG. Ai gọi thẳng API — một script dọn
 * dữ liệu, một lần thử tay bằng curl, một màn hình viết sau này quên mất bước
 * xác nhận — vẫn phải nói ra đúng thứ mình định xoá. Đây cũng là nếp đã có sẵn:
 * vô hiệu hoá tài khoản đòi gõ lại từ `0032`, tệp này chỉ đem nó ra dùng chung.
 *
 * DÙNG MÃ NGHIỆP VỤ, KHÔNG DÙNG UUID. Mã sản phẩm, mã quy định, tên đăng nhập —
 * đó là những chuỗi hiện trên màn hình và gõ lại được. UUID thì không ai gõ,
 * người dùng sẽ sao chép, mà sao chép thì cũng phản xạ y như bấm nút: chốt chặn
 * biến thành một bước thừa mà vẫn không chặn được gì.
 *
 * So sau khi bỏ khoảng trắng hai đầu và không phân biệt hoa thường: người dùng
 * chép mã từ màn hình sang, và một chữ hoa lệch không phải là bấm nhầm.
 */
import { BadRequestException } from '@nestjs/common';

/**
 * Phép so DUY NHẤT của mọi lượt "gõ lại để xác nhận" — hàm thuần, để giao diện có bản chép đối chiếu được.
 *
 * `phanBietHoaThuong` (`0314`, chốt 23/11/2026 — Q15): XOÁ VĨNH VIỄN đòi khớp ĐÚNG TỪNG KÝ TỰ, kể cả hoa thường,
 * vì việc ấy không lùi được trong phần mềm; luật thường ở trên (không phân biệt) vẫn là mặc định cho mọi chỗ khác.
 * Khoảng trắng hai đầu chỗ gõ thì bỏ ở cả hai luật — dán từ chỗ khác hay kèm dấu cách thừa.
 */
export function khopGoLai(nhap: string | undefined, dung: string, phanBietHoaThuong = false): boolean {
  const go = (nhap ?? '').trim();
  return phanBietHoaThuong ? go === dung : go.toLocaleLowerCase('vi') === dung.trim().toLocaleLowerCase('vi');
}

export function xacNhanGoLai(
  nhap: string | undefined,
  dung: string,
  opts: { field?: string; viec: string; phanBietHoaThuong?: boolean },
): void {
  if (khopGoLai(nhap, dung, opts.phanBietHoaThuong === true)) return;
  throw new BadRequestException({
    code: 'CONFIRM_MISMATCH',
    field: opts.field ?? 'confirm',
    // Thông điệp nêu ĐÚNG chuỗi phải gõ. Giấu nó đi không thêm được chút an
    // toàn nào — người gọi đang nhìn thẳng vào bản ghi đó — mà lại biến một
    // chốt chặn chống bấm nhầm thành một câu đố.
    message: opts.phanBietHoaThuong
      ? `Gõ đúng "${dung}" — đúng từng ký tự, kể cả chữ hoa và chữ thường — để xác nhận ${opts.viec}.`
      : `Gõ đúng "${dung}" để xác nhận ${opts.viec}.`,
    expected: dung,
  });
}
