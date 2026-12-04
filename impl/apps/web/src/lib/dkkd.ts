/**
 * `0325` — ĐĂNG KÝ KINH DOANH ở giao diện: kiểu dữ liệu, bản chép luật MST, và phép TRA MST chống đua.
 *
 * Tệp THUẦN (không React, không `fetch`): `tests/http/` đối chiếu `chuanMst`/`loiMst` với bản gốc ở máy chủ
 * (`services/customer/src/dkkd/ten-hien-thi.ts`, `dkkd.vao.ts`) — hai bản lệch nhau là giao diện cho Lưu rồi máy chủ
 * trả 400, hoặc giao diện chặn một MST máy chủ nhận (lối `0205`, `0223`).
 */

/** Một ĐKKD — khớp `tomTatDkkd` của máy chủ. */
export type Dkkd = {
  id: string;
  ten: string;
  soNhaPhuongXa: string;
  nguoiDaiDien: string;
  chucDanh: string | null;
  dienThoai: string | null;
  /** Bản CHUẨN (chỉ chữ số). `null` chỉ ở dữ liệu cũ chưa từng khai. */
  maSoThue: string | null;
  /** Khoá lạc quan (luật 3.13) — gửi kèm lượt sửa. */
  phienBan: number;
};

/** Khối `dkkd` của `GET /customers/:id`. */
export type DkkdCuaKhach = Dkkd & {
  /** Khách ĐANG HỢP TÁC dùng ĐKKD này (kể cả khách đang xem). */
  soKhach: number;
  /** …trong đó do TDV KHÁC phụ trách (so với TDV phụ trách khách đang xem). */
  soKhachTdvKhac: number;
  suaLuc: string;
  suaBoiTen: string | null;
  /** Cờ của MÁY CHỦ — không tự suy từ vai trò (F6). */
  suaDuoc: boolean;
};

/** Sáu trường gửi lên khi tạo hoặc sửa (luật 3.1). */
export type DkkdVao = {
  ten: string;
  soNhaPhuongXa: string;
  nguoiDaiDien: string;
  chucDanh: string | null;
  dienThoai: string | null;
  maSoThue: string;
};

/** Khách đã xoá đang gắn ĐKKD — dòng nhắc luật 3.14, ngoại lệ DUY NHẤT được lộ tên khách. */
export type KhachDaXoa = { ma: string; tenHienThi: string; tdvTen: string | null };

/** Kết quả `GET /customers/dkkd/tra-mst` (404 = chưa có). */
export type TraMst = Dkkd & { soKhach: number; khachDaXoa: KhachDaXoa[] };

/**
 * Trạng thái khối ĐKKD trong hộp lập/sửa khách hàng.
 *
 *   `nhap`     — chưa đủ chữ số để tra.
 *   `dang-tra` — đang đợi máy chủ trả lời cho `mst`.
 *   `da-co`    — MST đã có ĐKKD: gợi ý *Dùng đăng ký kinh doanh này*.
 *   `moi`      — chưa có: khai năm ô còn lại để tạo mới. `traLoi` — tra HỎNG (mạng), không biết có hay chưa:
 *                vẫn cho khai, máy chủ chốt lại lúc Lưu (`409 DKKD_MST_DUPLICATE` → khối chuyển sang `da-co`).
 *   `da-gan`   — đã chọn một ĐKKD có sẵn; `sua` — đang mở ô để sửa nó cùng lượt Lưu.
 */
export type TrangThaiGan =
  | { loai: 'nhap' }
  | { loai: 'dang-tra'; mst: string }
  | { loai: 'da-co'; mst: string; kq: TraMst }
  | { loai: 'moi'; mst: string; traLoi?: true }
  | { loai: 'da-gan'; dkkd: Dkkd; sua: boolean };

/** Bản chép của `chuanMst` máy chủ — chỉ giữ chữ số. */
export function chuanMst(v: string): string {
  return v.replace(/\D/g, '');
}

/** Độ dài hợp lệ sau chuẩn hoá — cùng bảng `DO_DAI_MST` của `dkkd.vao.ts`. */
export const DO_DAI_MST = [10, 12, 13] as const;
/** Ít nhất bấy nhiêu chữ số thì mới tra — MST ngắn nhất là 10. */
export const MST_TOI_THIEU = 10;

/**
 * Câu lỗi của ô MST, hoặc `null` khi hợp lệ — cùng luật `docDkkdVao` của máy chủ (chữ cái/ký tự lạ là gõ SAI, không
 * lặng lẽ bỏ đi; độ dài 10, 12 hay 13 chữ số). Rỗng trả `null`: ô trống là CHƯA gõ, nút Lưu xám vì thiếu chứ không
 * vì sai — câu đỏ dưới một ô chưa ai đụng là báo lỗi trước khi người ta kịp làm gì.
 */
export function loiMst(go: string): string | null {
  if (/[^\d\s.\-]/.test(go)) return 'Mã số thuế chỉ gồm chữ số (được có dấu cách, dấu chấm, gạch nối).';
  const mst = chuanMst(go);
  if (mst === '') return null;
  if (!(DO_DAI_MST as readonly number[]).includes(mst.length)) {
    return `Mã số thuế phải gồm ${DO_DAI_MST.join(', ')} chữ số.`;
  }
  return null;
}

/** Sáu ô rỗng của một ĐKKD mới, MST đã gõ sẵn. */
export const dkkdVaoRong = (maSoThue = ''): DkkdVao => ({
  ten: '',
  soNhaPhuongXa: '',
  nguoiDaiDien: '',
  chucDanh: null,
  dienThoai: null,
  maSoThue,
});

/** Năm trường bắt buộc của ĐKKD đã điền và MST hợp lệ — điều kiện để nút Lưu sáng ở nhánh tạo mới / sửa. */
export const duDkkdVao = (v: DkkdVao): boolean =>
  v.ten.trim() !== '' &&
  v.soNhaPhuongXa.trim() !== '' &&
  v.nguoiDaiDien.trim() !== '' &&
  chuanMst(v.maSoThue) !== '' &&
  loiMst(v.maSoThue) === null;

/** Kết quả một lượt tra: có ĐKKD, chưa có (`null`), hoặc tra hỏng (`'loi'`). */
export type KetQuaTra = TraMst | null | 'loi';

/** Trạng thái khối sau một lượt tra về. */
export const sauTra = (kq: KetQuaTra, mst: string): TrangThaiGan =>
  kq === 'loi' ? { loai: 'moi', mst, traLoi: true } : kq === null ? { loai: 'moi', mst } : { loai: 'da-co', mst, kq };

/**
 * Bộ TRA MST chống đua (Review Focus 2, ca W2).
 *
 * `goi(mst, signal)` hỏi máy chủ, trả `TraMst` hoặc `null` (404 — chưa có), ném khi hỏng. Bộ tra:
 *
 *   - ĐỢI `tre` ms sau lượt gõ cuối (lối `0175`) — mười chữ số không thành mười lượt gọi;
 *   - MST chuẩn hoá chưa đủ `MST_TOI_THIEU` chữ số thì KHÔNG gọi — nhưng vẫn huỷ lượt đang chờ;
 *   - lượt mới HUỶ lượt trước (`AbortController`) VÀ chỉ báo `xong` cho lượt MỚI NHẤT — huỷ thôi không đủ, vì
 *     `goi` có thể đã trả về và đang nằm trong hàng vi tác vụ lúc lượt mới tới; số thứ tự lượt mới là chốt thật.
 *
 * `tra` trả `true` khi đã hẹn một lượt gọi (khối chuyển sang *đang tra*), `false` khi MST chưa tra được (khối về
 * *nhập*) — gõ tới chữ số thứ 11 của một MST 13 số thì gợi ý của 10 số đầu phải TẮT, không đứng lại.
 *
 * `huy()` cho lúc dỡ component.
 */
export function taoTraMst(
  goi: (mst: string, signal: AbortSignal) => Promise<TraMst | null>,
  tre = 400,
): { tra: (mstGo: string, xong: (kq: KetQuaTra, mst: string) => void) => boolean; huy: () => void } {
  let luot = 0;
  let hen: ReturnType<typeof setTimeout> | null = null;
  let dangGoi: AbortController | null = null;

  const huy = () => {
    luot += 1;
    if (hen !== null) clearTimeout(hen);
    hen = null;
    dangGoi?.abort();
    dangGoi = null;
  };

  const tra = (mstGo: string, xong: (kq: KetQuaTra, mst: string) => void): boolean => {
    huy();
    const mst = chuanMst(mstGo);
    if (mst.length < MST_TOI_THIEU || loiMst(mstGo) !== null) return false;
    const cuaToi = luot;
    hen = setTimeout(() => {
      hen = null;
      const ac = new AbortController();
      dangGoi = ac;
      goi(mst, ac.signal).then(
        (kq) => {
          if (cuaToi === luot) xong(kq, mst);
        },
        () => {
          // Lượt bị huỷ cũng rơi vào đây — chỉ lượt MỚI NHẤT được nói là hỏng.
          if (cuaToi === luot) xong('loi', mst);
        },
      );
    }, tre);
    return true;
  };

  return { tra, huy };
}
