-- `0321` — MÃ KHÁCH HÀNG và MÃ HỒ SƠ thôi mang khoảng trắng vô hình (đo trên production 26/11/2026).
--
-- Khách `BN 99 - ( test )` nằm trong CSDL dài 17 ký tự: có một khoảng trắng thừa (hai dấu cách liền nhau, hoặc NBSP
-- chép từ Excel) mà trình duyệt vẽ thành một. Hộp *Xoá vĩnh viễn* đòi gõ lại ĐÚNG TỪNG KÝ TỰ (`0314`) nên Quản trị gõ
-- bao nhiêu lần cũng *"chưa khớp"*. Từ `0321` đường ghi gộp khoảng trắng (`gopKhoangTrang` ở `@csbh/http-kit`);
-- migration này dọn phần đã lỡ vào CSDL.
--
-- HÀM `public.gop_khoang_trang` là bản SQL của `gopKhoangTrang` — `tests/db/gop-khoang-trang.test.ts` đối chiếu hai bản
-- trên cùng một bảng ca. Liệt kê ký tự TƯỜNG MINH thay vì `[[:space:]]`: lớp ấy theo `LC_CTYPE` của cụm, và NBSP — đúng
-- thủ phạm hay gặp nhất — nằm ngoài nó ở locale `C`.
--
-- KHÔNG ĐỤNG: ảnh chụp `pol.policy.kh_ma_snap` (thứ đã đi ra tờ giấy lúc gửi — cùng lẽ với lượt đổi mã `0226`), nhật
-- ký, thông báo, tên tệp bản mềm đã lưu. CÓ ĐỤNG `rpt.policy_row` vì đó là bản chép SỐNG của hai mã, bộ lọc *mã khách
-- hàng* so trên nó.
--
-- DỪNG nếu gộp xong hai dòng thành trùng — hệ thống không chọn hộ được dòng nào giữ mã (cùng cách `0114`, `0141`).
CREATE OR REPLACE FUNCTION public.gop_khoang_trang(s text) RETURNS text
LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE AS $$
  SELECT btrim(regexp_replace(s, '[ \t\n\r\f\v\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]+', ' ', 'g'), ' ')
$$;

COMMENT ON FUNCTION public.gop_khoang_trang(text) IS
  'Bản SQL của gopKhoangTrang (http-kit, 0321): mọi dãy khoảng trắng (kể cả NBSP, tab) thành một dấu cách, cắt hai đầu.';

DO $$
DECLARE ds text;
BEGIN
  SELECT string_agg(t.ma, E'\n  ') INTO ds
    FROM (SELECT string_agg('"' || code || '"', ', ' ORDER BY code) AS ma
            FROM cus.customer
           GROUP BY upper(public.gop_khoang_trang(code)) HAVING count(*) > 1) t;
  IF ds IS NOT NULL THEN
    RAISE EXCEPTION E'Gộp khoảng trắng thì các mã khách hàng sau thành TRÙNG nhau, không dọn được.\n'
      'Sửa mã của một khách trong mỗi nhóm rồi chạy lại:\n  %', ds;
  END IF;

  SELECT string_agg(t.ma, E'\n  ') INTO ds
    FROM (SELECT string_agg('"' || code || '"', ', ' ORDER BY code) AS ma
            FROM pol.policy
           GROUP BY public.gop_khoang_trang(code) HAVING count(*) > 1) t;
  IF ds IS NOT NULL THEN
    RAISE EXCEPTION E'Gộp khoảng trắng thì các mã hồ sơ sau thành TRÙNG nhau, không dọn được.\n'
      'Sửa mã của một hồ sơ trong mỗi nhóm rồi chạy lại:\n  %', ds;
  END IF;
END $$;

UPDATE cus.customer SET code = public.gop_khoang_trang(code) WHERE code IS DISTINCT FROM public.gop_khoang_trang(code);
UPDATE pol.policy   SET code = public.gop_khoang_trang(code) WHERE code IS DISTINCT FROM public.gop_khoang_trang(code);
UPDATE rpt.policy_row
   SET code = public.gop_khoang_trang(code),
       customer_code = public.gop_khoang_trang(customer_code)
 WHERE code IS DISTINCT FROM public.gop_khoang_trang(code)
    OR customer_code IS DISTINCT FROM public.gop_khoang_trang(customer_code);
