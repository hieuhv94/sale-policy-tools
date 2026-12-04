-- 0149 — `0324`: dòng read-model ĐÃ CÓ mang TÊN HIỂN THỊ (luật 3.8), không đợi sự kiện kế tiếp.
--
-- `reporting` ghi `customer_name = tenHienThi` từ `0324`, nhưng chỉ ở lượt ĐỒNG BỘ LẠI một dòng (sự kiện hồ sơ, khách
-- hàng, ĐKKD). Hồ sơ không ai đụng tới sau nâng cấp — phần lớn CSBH đang hiệu lực — sẽ hiện tên HKD trần ở danh sách
-- hồ sơ, kanban, Tổng quan và file Excel mãi mãi. Lối `0137` (chép tỉnh cho dòng cũ): sửa thẳng ở đây.
--
-- BẢN SQL THỨ HAI của `tenHienThi` (`services/customer/src/dkkd/ten-hien-thi.ts`) — migration không gọi được TypeScript.
-- `tests/db/ten-hien-thi-sql.test.ts` so `public.ten_hien_thi` với hàm TypeScript trên cùng bảng ca. Hàm giữ lại sau
-- migration chỉ để ca kiểm ấy gọi được; MÃ ỨNG DỤNG KHÔNG ĐƯỢC GỌI NÓ — nguồn của tên hiển thị vẫn là `customer`.
--
-- Cắt khoảng trắng: `String.prototype.trim` bỏ cả tab, xuống dòng và NBSP; `btrim(x)` mặc định chỉ bỏ dấu cách — nên
-- khai đủ tập ký tự.

CREATE OR REPLACE FUNCTION public.ten_hien_thi(ten text, nguoi text, csyt text) RETURNS text
LANGUAGE sql IMMUTABLE AS $$
  SELECT btrim(ten, E' \t\n\r\u00a0')
         || CASE WHEN p.ds = '' THEN '' ELSE ' (' || p.ds || ')' END
    FROM (SELECT concat_ws(' - ',
                   nullif(btrim(coalesce(nguoi, ''), E' \t\n\r\u00a0'), ''),
                   nullif(btrim(coalesce(csyt, ''), E' \t\n\r\u00a0'), '')) AS ds) p
$$;

UPDATE rpt.policy_row r
   SET customer_name      = x.ten,
       customer_name_norm = sys.khong_dau(x.ten)
  FROM (SELECT c.id, public.ten_hien_thi(d.ten, c.nguoi_phu_trach_ma_hang, c.co_so_y_te) AS ten
          FROM cus.customer c
          JOIN cus.dang_ky_kinh_doanh d ON d.id = c.dkkd_id) x
 WHERE x.id = r.customer_id
   AND (r.customer_name IS DISTINCT FROM x.ten OR r.customer_name_norm IS DISTINCT FROM sys.khong_dau(x.ten));
