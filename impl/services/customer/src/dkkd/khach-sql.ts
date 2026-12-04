/**
 * `0322` — khách hàng đọc KÈM đăng ký kinh doanh: MỘT chỗ khai phép nối và các cột.
 *
 * Sáu trường pháp nhân rời `cus.customer` (`0148`) nhưng mọi đường đọc của service này vẫn trả về dòng mang TÊN
 * CỘT CŨ (`name`, `id_number`, `street_ward`, `owner_name`, `owner_title`, `phone`, `registered_address`) — nhờ bí
 * danh ở đây. `Row`, `toDto` và hình dạng của internal API (`policy`/`document`/`reporting` đọc nó) vì thế không
 * đổi — lối `0138`/`0154`: đổi NGUỒN, giữ TÊN.
 *
 * `registered_address` dựng bằng ĐÚNG phép ghép của trigger `tr_dung_dia_chi_dang_ky` đã gỡ ở `0148` — số nhà của
 * ĐKKD, tỉnh của điểm bán (luật 3.2). Chuỗi này đi vào ảnh chụp `kh_dia_chi_dang_ky_snap` và lên tờ giấy.
 */
export const KHACH_TU = `cus.customer c JOIN cus.dang_ky_kinh_doanh d ON d.id = c.dkkd_id`;

export const KHACH_COT = `c.*,
       d.ten AS name, d.ma_so_thue AS id_number, d.so_nha_phuong_xa AS street_ward,
       d.nguoi_dai_dien AS owner_name, d.chuc_danh AS owner_title, d.dien_thoai AS phone,
       btrim(concat_ws(', ', nullif(btrim(d.so_nha_phuong_xa), ''), nullif(btrim(c.province), ''))) AS registered_address,
       d.phien_ban AS dkkd_phien_ban, d.sua_luc AS dkkd_sua_luc, d.sua_boi AS dkkd_sua_boi`;

/**
 * Biểu thức tìm — PHẢI khớp từng ký tự (bỏ bí danh) với `ix_customer_search` (`0151`) / `ix_dkkd_search` (`0148`).
 *
 * `0329` — TỈNH của điểm bán trở lại biểu thức. Trước `0148` chỉ mục cũ chứa `registered_address` (số nhà + tỉnh), nên ô
 * *"Tìm theo tên, địa chỉ hoặc mã số thuế"* tìm được theo tỉnh; `0148` dựng lại chỉ mục mà quên vế ấy — gõ *Hà Nội* ra
 * danh sách rỗng. Lượt soát toàn nhánh ĐKKD tìm ra.
 */
const bieuThucKhach = (a: string) =>
  `(${a}.code || ' ' || coalesce(${a}.co_so_y_te, '') || ' ' || coalesce(${a}.nguoi_phu_trach_ma_hang, '') || ' ' || coalesce(${a}.province, ''))`;
const bieuThucDkkd = (a: string) => `(${a}.ten || ' ' || ${a}.so_nha_phuong_xa || ' ' || coalesce(${a}.ma_so_thue, ''))`;

/**
 * Điều kiện TỪ KHOÁ trên dòng `c` (khách) của `KHACH_TU`, với tham số `p` (vd. `'$2'`) là chuỗi `%…%`.
 *
 * HAI câu con `IN (…)`, mỗi câu trên MỘT bảng — KHÔNG viết `c.<biểu thức> ILIKE p OR d.<biểu thức> ILIKE p`: một
 * `OR` trải qua hai vế của phép nối thì Postgres chỉ lọc được SAU khi nối, không chỉ mục trigram nào dùng được, và
 * CUST-17 thành quét toàn bảng (đo được ở lượt viết đầu — ca `EXPLAIN` F3 ở `tests/http/dkkd.test.ts`).
 */
export const dieuKienTuKhoa = (p: string) =>
  `(c.id IN (SELECT tk.id FROM cus.customer tk WHERE ${bieuThucKhach('tk')} ILIKE ${p})
    OR c.dkkd_id IN (SELECT td.id FROM cus.dang_ky_kinh_doanh td WHERE ${bieuThucDkkd('td')} ILIKE ${p}))`;
