/**
 * @vitest-environment jsdom
 *
 * `0291` — nút BIỂU TƯỢNG ở cột thao tác của các bảng, và chú thích hiện khi CHẠM trên cảm ứng.
 *
 * Hai thứ cần canh, vì cả hai đều là loại lỗi không ai thấy khi thử bằng chuột trên máy để bàn:
 *   1. TÊN NÚT KHÔNG MẤT khi chữ biến thành hình: `aria-label` giữ nguyên chữ cũ;
 *   2. cảm ứng KHÔNG có rê chuột nên `title` không bao giờ hiện — chú thích phải hiện lúc chạm.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, act, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NutThaoTac, CHU_THICH_CHAM_MS } from '@csbh/web/nut-thao-tac';
import { BieuTuongBut } from '@csbh/web/bieu-tuong';

/**
 * jsdom không có `PointerEvent`, nên `fireEvent.pointerDown` rơi về `Event` thường và mất
 * `pointerType`. Thiếu cái này thì mọi ca "chạm" đều thấy `undefined` và ca "chuột" cũng vậy.
 */
beforeAll(() => {
  class GiaPointerEvent extends MouseEvent {
    pointerType: string;
    constructor(type: string, init: MouseEventInit & { pointerType?: string } = {}) {
      super(type, init);
      this.pointerType = init.pointerType ?? '';
    }
  }
  (window as unknown as { PointerEvent: unknown }).PointerEvent = GiaPointerEvent;
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const dung = (p: Partial<React.ComponentProps<typeof NutThaoTac>> = {}) =>
  render(<NutThaoTac nhan="Sửa" hinh={<BieuTuongBut />} onClick={() => {}} {...p} />);
const nut = () => screen.getByRole('button');
const chamVao = (loai: string) => act(() => void fireEvent.pointerDown(nut(), { pointerType: loai }));

describe('`0291` NutThaoTac: tên nút', () => {
  it('KHÔNG có chữ nhìn thấy trong nút — chỉ có hình', () => {
    dung();
    expect(nut().textContent).toBe('');
    expect(nut().querySelector('svg')).not.toBeNull();
  });

  it('`aria-label` và `title` đều là chú thích khi không khai tên đầy đủ', () => {
    dung({ nhan: 'Xoá' });
    expect(nut().getAttribute('aria-label')).toBe('Xoá');
    expect(nut().getAttribute('title')).toBe('Xoá');
  });

  it('khai tên đầy đủ thì `aria-label` dài, còn `title` (chú thích) vẫn ngắn', () => {
    dung({ nhan: 'Gửi lại', tenDayDu: 'Gửi lại thư mời' });
    expect(screen.getByRole('button', { name: 'Gửi lại thư mời' }).getAttribute('title')).toBe('Gửi lại');
  });

  it('dùng lớp biểu tượng sẵn có để kích thước cảm ứng 44px do `app.css` lo, không thêm luật nào', () => {
    dung();
    expect(nut().className).toContain('nut-bieu-tuong');
    expect(nut().className).toContain('nut-bt-dong');
    expect(nut().className).not.toContain('nut-bt-xoa');
  });

  it('nút nguy hiểm thêm lớp đỏ khi rê chuột', () => {
    dung({ nguy: true });
    expect(nut().className).toContain('nut-bt-xoa');
  });

  it('`type="button"`: trong một <form> nó không được là nút GỬI', () => {
    dung();
    expect(nut().getAttribute('type')).toBe('button');
  });
});

describe('`0291` NutThaoTac: hành vi', () => {
  it('bấm gọi `onClick` đúng một lần', () => {
    const f = vi.fn();
    dung({ onClick: f });
    fireEvent.click(nut());
    expect(f).toHaveBeenCalledTimes(1);
  });

  it('`disabled` thì không gọi `onClick`', () => {
    const f = vi.fn();
    dung({ onClick: f, disabled: true });
    fireEvent.click(nut());
    expect(f).not.toHaveBeenCalled();
    expect((nut() as HTMLButtonElement).disabled).toBe(true);
  });

  it('CHẠM không chặn hành động: pointerdown cảm ứng rồi click vẫn gọi `onClick`', () => {
    const f = vi.fn();
    dung({ onClick: f });
    chamVao('touch');
    fireEvent.click(nut());
    expect(f).toHaveBeenCalledTimes(1);
  });
});

describe('`0291` chú thích khi CHẠM', () => {
  it('chạm bằng ngón tay → bong bóng mang chú thích NGẮN, vai trò status', () => {
    dung({ nhan: 'Gửi lại', tenDayDu: 'Gửi lại thư mời' });
    expect(screen.queryByRole('status')).toBeNull();
    chamVao('touch');
    const b = screen.getByRole('status');
    expect(b.textContent).toBe('Gửi lại');
  });

  it('bút cảm ứng cũng hiện', () => {
    dung();
    chamVao('pen');
    expect(screen.getByRole('status')).toBeDefined();
  });

  it('CHUỘT thì KHÔNG hiện: nó đã có `title` khi rê, bong bóng chỉ làm rối', () => {
    dung();
    chamVao('mouse');
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('không rõ loại con trỏ (chuỗi rỗng) cũng không hiện — chỉ `touch`/`pen` mới tính', () => {
    dung();
    chamVao('');
    expect(screen.queryByRole('status')).toBeNull();
  });

  it(`tự tắt sau ${CHU_THICH_CHAM_MS}ms, không sớm hơn`, () => {
    vi.useFakeTimers();
    dung();
    chamVao('touch');
    act(() => void vi.advanceTimersByTime(CHU_THICH_CHAM_MS - 1));
    expect(screen.queryByRole('status')).not.toBeNull();
    act(() => void vi.advanceTimersByTime(2));
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('chạm lại trong lúc đang hiện thì ĐẾM LẠI từ đầu, không tắt theo hẹn giờ cũ', () => {
    vi.useFakeTimers();
    dung();
    chamVao('touch');
    act(() => void vi.advanceTimersByTime(CHU_THICH_CHAM_MS - 300));
    chamVao('touch');
    act(() => void vi.advanceTimersByTime(500)); // quá hẹn giờ ĐẦU, chưa tới hẹn giờ thứ hai
    expect(screen.queryByRole('status')).not.toBeNull();
    act(() => void vi.advanceTimersByTime(CHU_THICH_CHAM_MS));
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('bong bóng nằm NGOÀI bảng (portal vào body): khung cuộn của bảng không cắt được nó', () => {
    render(
      <div className="khung-cuon">
        <table>
          <tbody>
            <tr>
              <td>
                <NutThaoTac nhan="Tải" hinh={<BieuTuongBut />} onClick={() => {}} />
              </td>
            </tr>
          </tbody>
        </table>
      </div>,
    );
    chamVao('touch');
    const b = screen.getByRole('status');
    expect(b.closest('table')).toBeNull();
    expect(b.closest('.khung-cuon')).toBeNull();
    expect(b.parentElement).toBe(document.body);
    expect(b.className).toContain('chu-thich-cham');
  });

  const dauNut = (r: Partial<DOMRect>) =>
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      left: 0, right: 0, width: 0, height: 0, top: 300, bottom: 340, x: 0, y: 0, toJSON: () => ({}), ...r,
    } as DOMRect);

  it('nút ở giữa màn hình: bong bóng nằm TRÊN nút, đúng tâm ngang', () => {
    dauNut({ left: 200, width: 40, top: 300, bottom: 340 });
    dung();
    chamVao('touch');
    const b = screen.getByRole('status') as HTMLElement;
    expect(b.style.left).toBe('220px');
    expect(b.style.top).toBe('300px');
    expect(b.className).not.toContain('chu-thich-cham-duoi');
  });

  it('nút sát ĐỈNH màn hình: bong bóng xuống DƯỚI nút, không bị thanh trên che', () => {
    dauNut({ left: 200, width: 40, top: 10, bottom: 50 });
    dung();
    chamVao('touch');
    const b = screen.getByRole('status') as HTMLElement;
    expect(b.className).toContain('chu-thich-cham-duoi');
    expect(b.style.top).toBe('50px');
  });

  it('nút sát mép TRÁI / PHẢI: tâm bong bóng bị kẹp lại, không văng ra ngoài màn hình', () => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
    dauNut({ left: 0, width: 20 });
    dung();
    chamVao('touch');
    expect((screen.getByRole('status') as HTMLElement).style.left).toBe('56px');
    cleanup();

    dauNut({ left: 380, width: 20 });
    dung();
    chamVao('touch');
    expect((screen.getByRole('status') as HTMLElement).style.left).toBe('334px');
  });

  it('gỡ nút khi đang hiện thì dọn hẹn giờ và bong bóng, không rò sang màn hình khác', () => {
    vi.useFakeTimers();
    const r = dung();
    chamVao('touch');
    r.unmount();
    expect(screen.queryByRole('status')).toBeNull();
    // Hẹn giờ cũ chạy sau khi gỡ không được ném lỗi `setState` trên component đã gỡ.
    expect(() => act(() => void vi.advanceTimersByTime(CHU_THICH_CHAM_MS * 2))).not.toThrow();
  });

  it('hai nút cạnh nhau: chạm nút nào hiện chú thích của nút ấy', () => {
    render(
      <>
        <NutThaoTac nhan="Tải" hinh={<BieuTuongBut />} onClick={() => {}} />
        <NutThaoTac nhan="Xoá" hinh={<BieuTuongBut />} onClick={() => {}} />
      </>,
    );
    act(() => void fireEvent.pointerDown(screen.getByRole('button', { name: 'Xoá' }), { pointerType: 'touch' }));
    expect(within(document.body).getByRole('status').textContent).toBe('Xoá');
  });
});

/**
 * Chốt chặn QUÉT MÃ NGUỒN: không cột thao tác nào được quay lại nút chữ. Thêm một nút mới vào một
 * trong các bảng này mà quên dùng `NutThaoTac` là đỏ ở đây, thay vì lặng lẽ làm bảng ấy lệch phong
 * cách với sáu bảng còn lại.
 */
describe('`0291` các bảng thao tác đều dùng NutThaoTac', () => {
  const goc = (p: string) => readFileSync(join(process.cwd(), 'apps/web/src', p), 'utf8');
  const CHU_CAM = ['Xem', 'Xem chi tiết', 'Sửa', 'Xoá', 'Vô hiệu hoá', 'Mở lại', 'Dùng lại', 'Kích hoạt lại', 'Tải', 'Gửi lại', 'Gửi lại thư mời'];
  const BANG: [string, string][] = [
    ['Người dùng', 'pages/NguoiDung.tsx'],
    ['Văn bản mẫu', 'pages/MauHopDong.tsx'],
    ['Sản phẩm', 'components/danh-muc/SanPham.tsx'],
    ['Sản phẩm (chỉ xem, `0293`)', 'pages/DanhMuc.tsx'],
    ['Nhóm sản phẩm', 'components/danh-muc/Nhom.tsx'],
    ['Chiết khấu', 'components/danh-muc/ChietKhau.tsx'],
    ['Sao lưu', 'components/van-hanh/SaoLuu.tsx'],
    ['Tệp log', 'components/van-hanh/TepLog.tsx'],
    ['Thư & hàng đợi', 'components/van-hanh/ThuHangDoi.tsx'],
    ['Lịch tự động', 'components/van-hanh/LichTuDong.tsx'],
  ];

  for (const [ten, tep] of BANG) {
    it(`${ten}: dùng NutThaoTac và không còn nút chữ ${CHU_CAM.slice(0, 3).join(' / ')}…`, () => {
      const s = goc(tep);
      expect(s, `${tep} phải dùng NutThaoTac`).toContain('<NutThaoTac');
      // Ngoại lệ có chủ ý: nút *Xem chi tiết* của SaoLuu nằm NGOÀI bảng (dải đầu thẻ, mở kết quả lượt
      // sao lưu tay), không phải cột thao tác của một dòng.
      const duocGiu = tep.endsWith('SaoLuu.tsx') ? ['Xem chi tiết'] : [];
      for (const chu of CHU_CAM.filter((c) => !duocGiu.includes(c))) {
        // `>\s*Chữ\s*</button>` — nút chữ cổ điển. Nút CÓ chữ trong hộp thoại (Huỷ, Lưu…) không khớp.
        expect(s, `${tep} còn nút chữ "${chu}"`).not.toMatch(new RegExp(`>\\s*${chu}\\s*</button>`));
      }
    });
  }

  it('bảng Sao lưu KHÔNG ghi chữ "mới nhất" cạnh nút Tải (khách hàng: người dùng tự hiểu)', () => {
    expect(goc('components/van-hanh/SaoLuu.tsx')).not.toMatch(/>\s*mới nhất\s*</);
  });

  it('bảng sản phẩm của hồ sơ: Sửa / Xoá / Thêm lại ở HÀNG đi qua NutThaoTac; thẻ điện thoại giữ nút chữ', () => {
    const s = goc('components/BangSanPham.tsx');
    expect(s.match(/<NutThaoTac/g)?.length).toBe(3);
    // Nhánh THẺ (điện thoại) vẫn còn nút chữ — đó là chủ ý, thẻ có thừa chỗ (`0267`).
    expect(s).toMatch(/>\s*Thêm lại\s*<\/button>/);
  });
});
