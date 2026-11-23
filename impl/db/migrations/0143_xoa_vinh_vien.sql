-- `0314` — QUẢN TRỊ XOÁ VĨNH VIỄN hồ sơ CSBH (chốt 23/11/2026, `agents/KE-HOACH-XOA-VINH-VIEN.md`).
--
-- `pol.forbid_delete_rejected` (`0035`, `0155`) cấm xoá dòng hồ sơ `DA_XOA`: hồ sơ đã kết thúc phải nằm lại để tra
-- cứu. Xoá vĩnh viễn DỮ LIỆU THỬ là ngoại lệ có chủ ý — và là ngoại lệ DUY NHẤT: trigger cho qua khi và chỉ khi phiên
-- mang cờ `csbh.xoa_vinh_vien` (đặt bằng `SET LOCAL` trong đúng một hàm của `policy`, `XoaVinhVienService`, nên cờ chết
-- cùng transaction). Mọi đường khác — kể cả `DELETE` thẳng bằng role service — vẫn bị chặn như cũ; có ca kiểm.
--
-- KHÔNG đụng `aud.forbid_mutation` / `trg_audit_immutable`: xoá vĩnh viễn KHÔNG xoá dòng nhật ký nào (Q12).
CREATE OR REPLACE FUNCTION pol.forbid_delete_rejected() RETURNS trigger AS $$
BEGIN
  IF coalesce(current_setting('csbh.xoa_vinh_vien', true), '') <> '' THEN
    RETURN OLD;
  END IF;
  IF OLD.status::text = 'DA_XOA' THEN
    RAISE EXCEPTION 'Ho so o trang thai % khong the xoa (0035)', OLD.status
      USING ERRCODE = 'restrict_violation';
  END IF;
  RETURN OLD;
END $$ LANGUAGE plpgsql;

COMMENT ON FUNCTION pol.forbid_delete_rejected() IS
  'Chặn xoá hồ sơ ở trạng thái kết thúc DA_XOA (0035). Ngoại lệ DUY NHẤT: phiên mang cờ csbh.xoa_vinh_vien — '
  'xoá vĩnh viễn dữ liệu thử của Quản trị (0314). Tên hàm nhắc TU_CHOI — trạng thái ấy đã bỏ ở 0155.';
