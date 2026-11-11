/**
 * Nút BIỂU TƯỢNG ở cột thao tác của một bảng (`0291`).
 *
 * Thay cho các nút chữ *Xem · Sửa · Xoá · Vô hiệu hoá · Mở lại · Tải · Gửi lại…* — cột thao tác hẹp
 * lại, dòng không còn nhảy độ cao khi một ô có hai nút và ô kia một.
 *
 * TÊN NÚT KHÔNG MẤT. `aria-label` mang tên đầy đủ (mặc định chính là chú thích), nên trình đọc màn
 * hình và mọi ca kiểm tìm theo `getByRole('button', { name })` vẫn thấy đúng chữ cũ. Chú thích hiện
 * ra bằng hai đường, vì hai loại thiết bị cần hai thứ khác nhau:
 *
 *   - CHUỘT: thuộc tính `title` — hộp gợi ý của trình duyệt, không bị khung cuộn của bảng cắt.
 *   - CẢM ỨNG: một bong bóng nhỏ hiện ngay khi CHẠM (`pointerdown` loại `touch`/`pen`), tự tắt sau
 *     ~1,8 giây. Cảm ứng không có rê chuột nên `title` không bao giờ hiện, và một biểu tượng không
 *     chú thích là một câu đố. Bong bóng vẽ bằng `position: fixed` qua `createPortal` — đặt trong ô
 *     bảng thì khung `overflow` của bảng cắt mất nó ở dòng đầu và dòng cuối.
 *
 * Chạm KHÔNG chặn hành động: nút vẫn chạy như mọi nút. Hai thao tác nguy hiểm (*Xoá*, *Vô hiệu
 * hoá*) đều đi qua hộp xác nhận ở chỗ gọi, nên chạm nhầm không làm mất gì.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/** Bong bóng sống bao lâu sau khi chạm. Đủ để đọc một hai chữ, không nấn ná che nội dung. */
export const CHU_THICH_CHAM_MS = 1800;

export function NutThaoTac({
  nhan,
  tenDayDu,
  hinh,
  nguy = false,
  disabled = false,
  onClick,
}: {
  /** Chú thích ngắn: hiện trong `title` và trong bong bóng chạm. */
  nhan: string;
  /** Tên cho trình đọc màn hình khi dài hơn chú thích (vd. *Gửi lại thư mời* → chú thích *Gửi lại*). */
  tenDayDu?: string | undefined;
  hinh: ReactNode;
  /** Thao tác phá huỷ: rê vào thì đỏ (cùng lớp `nut-bt-xoa` của thùng rác ở bảng sản phẩm). */
  nguy?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  const nut = useRef<HTMLButtonElement>(null);
  const hen = useRef<number | undefined>(undefined);
  const [cham, datCham] = useState<{ x: number; y: number; duoi: boolean } | null>(null);

  useEffect(() => () => window.clearTimeout(hen.current), []);

  const hien = (e: React.PointerEvent) => {
    // Chuột đã có `title`; chỉ cảm ứng và bút mới cần bong bóng.
    if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
    const el = nut.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const rong = window.innerWidth;
    datCham({
      // Giữ bong bóng trong màn hình: nút sát mép thì bong bóng không văng ra ngoài.
      x: Math.min(Math.max(r.left + r.width / 2, 56), Math.max(rong - 56, 56)),
      // Nút ở sát đỉnh thì bong bóng xuống DƯỚI nút, không bị che bởi thanh trên.
      duoi: r.top < 56,
      y: r.top < 56 ? r.bottom : r.top,
    });
    window.clearTimeout(hen.current);
    hen.current = window.setTimeout(() => datCham(null), CHU_THICH_CHAM_MS);
  };

  return (
    <>
      <button
        ref={nut}
        type="button"
        className={`nut-bieu-tuong nut-bt-dong${nguy ? ' nut-bt-xoa' : ''}`}
        aria-label={tenDayDu ?? nhan}
        title={nhan}
        disabled={disabled}
        onPointerDown={hien}
        onClick={onClick}
      >
        {hinh}
      </button>
      {cham &&
        createPortal(
          <span
            className={`chu-thich-cham${cham.duoi ? ' chu-thich-cham-duoi' : ''}`}
            style={{ left: cham.x, top: cham.y }}
            role="status"
          >
            {nhan}
          </span>,
          document.body,
        )}
    </>
  );
}
