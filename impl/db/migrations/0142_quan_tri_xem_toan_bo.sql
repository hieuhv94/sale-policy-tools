-- `0313` — QUẢN TRỊ HỆ THỐNG XEM TOÀN BỘ (chốt 23/11/2026, `agents/KE-HOACH-XOA-VINH-VIEN.md` Q8).
--
-- ĐẢO nhánh `QUAN_TRI` của `0031` (*"ngoài luồng duyệt, không có phạm vi hồ sơ nào"*) và luật giao diện `0133`.
-- Lý do: Quản trị nhận việc DỌN dữ liệu thử (xoá vĩnh viễn, `0314`/`0315`), và họ phải nhìn được hồ sơ để biết mình
-- đang xoá đúng cái gì. Phạm vi ĐỌC bằng đúng Ban lãnh đạo: mọi người dùng. Việc vẫn đóng ở chỗ khác — Quản trị
-- không có trong `@Roles` của đường thao tác luồng, bình luận, xuất Excel, tải tệp — nên "đọc toàn bộ" không kéo
-- theo một quyền ghi nào. Người nhận thư/thông báo tính từ bốn cột người của hồ sơ, không từ phạm vi, nên Quản trị
-- vẫn không nhận gì.
CREATE OR REPLACE FUNCTION idn.scope_user_ids(p_user_id uuid)
RETURNS TABLE (user_id uuid) AS $$
DECLARE r idn.user_role;
BEGIN
  SELECT u.role INTO r FROM idn.app_user u WHERE u.id = p_user_id;
  IF r IS NULL THEN RETURN; END IF;

  -- Ban lãnh đạo và (từ `0313`) Quản trị: đọc toàn bộ, không giới hạn.
  IF r IN ('BAN_LANH_DAO', 'QUAN_TRI') THEN
    RETURN QUERY SELECT u.id FROM idn.app_user u;
  ELSE
    -- TDV, TBP, Kế toán, Sale Admin: CHÍNH MÌNH.
    --
    -- Không còn "cấp dưới của tôi" nữa. Việc "hồ sơ này của tôi" do bốn cột
    -- người trên `pol.policy` trả lời, và phía hồ sơ so id của tôi với cả bốn.
    RETURN QUERY SELECT p_user_id;
  END IF;
END $$ LANGUAGE plpgsql STABLE;
