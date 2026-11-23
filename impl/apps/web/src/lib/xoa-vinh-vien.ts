/**
 * Phần thuần của hộp *Xoá vĩnh viễn* (`0316`, mockup duyệt 23/11/2026).
 *
 * `khopGoLaiPhanBiet` là BẢN CHÉP của `khopGoLai(nhap, dung, true)` bên `@csbh/http-kit` (`xac-nhan.ts`) — gói giao diện
 * không phụ thuộc `http-kit`. Máy chủ so lại đúng luật ấy; ở đây chỉ để xám nút và nói ra vì sao. Ca đối chiếu hai bản:
 * `tests/http/xoa-vinh-vien-giao-dien.test.ts`.
 */
export const khopGoLaiPhanBiet = (nhap: string, dung: string): boolean => nhap.trim() === dung;

export type GoiYGoLai = { khop: boolean; lech: boolean; cau: string };

/** Câu gợi ý ngay dưới ô gõ — đổi theo từng phím. */
export function goiYGoLai(nhap: string, dung: string, ten: string): GoiYGoLai {
  const go = nhap.trim();
  if (go === '') return { khop: false, lech: false, cau: 'Phân biệt chữ hoa và chữ thường.' };
  if (khopGoLaiPhanBiet(nhap, dung)) return { khop: true, lech: false, cau: 'Đúng mã — bấm Xoá vĩnh viễn.' };
  if (go.toLocaleLowerCase('vi') === dung.toLocaleLowerCase('vi')) {
    return { khop: false, lech: true, cau: 'Khác chữ hoa / chữ thường — phải gõ đúng từng ký tự.' };
  }
  return { khop: false, lech: true, cau: `Chưa khớp mã ${ten}.` };
}

/** Tham số trên địa chỉ danh sách sau một lượt xoá — danh sách đọc nó để nói ra *"Đã xoá vĩnh viễn …"*. */
export const THAM_SO_DA_XOA = 'daXoaVinhVien';
