/**
 * Phần thuần của việc NHẬP và XEM theo phần trăm giá bán Công ty (`0308`, YCNV §7.3).
 *
 * Phép quy đổi (làm tròn) KHÔNG ở đây — nó là `tienTuPhanTram` / `phanTramTuTien` của
 * `@csbh/domain-policy`, cùng chỗ với `computeLine`, để phần trăm hiện ra dùng đúng
 * phép làm tròn của cột Tỷ lệ CK. Tệp này chỉ lo phần của GIAO DIỆN: đọc chữ người
 * gõ, in ra chữ, và nhớ đơn vị người dùng chọn.
 *
 * Luật đã chốt, đọc trước khi sửa: **giá trị lưu là số tiền**. Không hàm nào ở đây
 * trả về một phần trăm để lưu, và đơn vị đã chọn chỉ nhớ ở TRÌNH DUYỆT — máy chủ
 * không biết một con số được gõ theo đơn vị nào.
 */
import { formatRate2, phanTramTuTien, tienTuPhanTram, type Rate2 } from '@csbh/domain-policy';

export type DonViGia = 'tien' | 'phanTram';

/**
 * Lọc chữ người gõ vào ô phần trăm: chỉ giữ chữ số và MỘT dấu thập phân (gõ chấm
 * hay phẩy đều thành phẩy), cắt ở hai chữ số sau dấu — luật làm tròn toàn hệ thống
 * (YCNV §7). Cắt chứ không làm tròn: đang gõ dở `85,1` mà ô tự nhảy số là ô giật.
 */
export function locPhanTram(s: string): string {
  const chuan = s.replace(/\./g, ',').replace(/[^\d,]/g, '');
  const i = chuan.indexOf(',');
  if (i < 0) return chuan;
  return `${chuan.slice(0, i)},${chuan.slice(i + 1).replace(/,/g, '').slice(0, 2)}`;
}

/** Chữ đã lọc → Rate2 (`85,5` → `8550`). Rỗng (hoặc chỉ một dấu phẩy) → `null`. */
export function docPhanTram(s: string): Rate2 | null {
  const t = locPhanTram(s);
  if (t === '' || t === ',') return null;
  const [nguyen = '', le = ''] = t.split(',');
  return Number(nguyen || '0') * 100 + Number((le + '00').slice(0, 2));
}

/** Rate2 → chữ có ĐỦ hai chữ số sau dấu phẩy, không kèm `%` (`8500` → `85,00`). */
export const hienPhanTram = (r: Rate2): string =>
  // `formatRate2` cắt phần nguyên bằng `Math.trunc`, nên `-50` ra `0,50` — mất dấu
  // trừ ở đúng ca giá thu về âm. Tách dấu ra trước.
  r < 0 ? `-${formatRate2(-r)}` : formatRate2(r);

/**
 * Số tiền (chuỗi chữ số, như mọi ô tiền của giao diện) → phần trăm của giá Công ty,
 * dạng chữ `85,00`. `null` khi không có gì để tính: chưa có số tiền, hoặc chưa có
 * giá Công ty (chưa chọn sản phẩm) — không có mốc 100% thì không có phần trăm nào.
 */
export function phanTramCua(tien: string | null | undefined, giaCongTy: string | null | undefined): string | null {
  if (!tien || !/^-?\d+$/.test(tien) || !giaCongTy || !/^\d+$/.test(giaCongTy) || giaCongTy === '0') return null;
  return hienPhanTram(phanTramTuTien(BigInt(tien), BigInt(giaCongTy)));
}

/** Phần trăm người gõ → số tiền ĐỂ LƯU, dạng chuỗi chữ số. Rỗng → `''`. */
export function tienCuaPhanTram(phanTram: Rate2 | null, giaCongTy: string): string {
  if (phanTram === null) return '';
  return tienTuPhanTram(phanTram, BigInt(giaCongTy)).toString();
}

/*
 * NHỚ ĐƠN VỊ — chỉ ở trình duyệt, chỉ là tiện ích của người dùng (YCNV §7.3: *"ô mở
 * lại để sửa hiện theo đơn vị người dùng chọn gần nhất"*). Mọi lượt đọc/ghi bọc
 * `try`: cửa sổ riêng tư hoặc trình duyệt chặn bộ nhớ thì rơi về mặc định *tiền*.
 */
export const KHOA_DON_VI = {
  giaBanBuon: 'csbh:don-vi:gia-ban-buon',
  cpbh: 'csbh:don-vi:cpbh',
  bangSanPham: 'csbh:xem-bang-san-pham',
} as const;

export function docDonVi(khoa: string): DonViGia {
  try {
    return localStorage.getItem(khoa) === 'phanTram' ? 'phanTram' : 'tien';
  } catch {
    return 'tien';
  }
}

export function ghiDonVi(khoa: string, v: DonViGia): void {
  try {
    localStorage.setItem(khoa, v);
  } catch {
    /* Không nhớ được thì lần sau mở ra theo tiền — không ảnh hưởng dữ liệu. */
  }
}
