/**
 * @vitest-environment jsdom
 *
 * `0077` — bộ lọc CSBH dựng lại: chọn nhiều, và xuất Excel theo kết quả tìm.
 *
 * Ba thứ đợt này sửa, và cả ba đều là "dùng được hay không" chứ không phải lỗi:
 *
 *   1. **Không chọn được nhiều thứ.** Chỉ `status` nhận nhiều giá trị, và cũng
 *      chỉ qua liên kết — biểu mẫu không có cách nào chọn hai trạng thái.
 *   2. **Gõ tay những thứ có sẵn danh sách.** Mã khách hàng và nhóm sản phẩm là
 *      mã có thật trong danh mục; gõ sai một ký tự thì kết quả rỗng, và không có
 *      gì phân biệt "không có hồ sơ nào" với "bạn gõ sai mã".
 *   3. **Xuất Excel không theo bộ lọc.** Nút nằm ở trang *Báo cáo* và gửi lên
 *      `{}` — nó xuất cả phạm vi. Màn hình có bộ lọc thì không có nút nào.
 */
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ChonNhieu, locTuyChon } from '@csbh/web/chon-nhieu';
import { KHOA_NHAN_TU_LIEN_KET, KHOA_NHIEU, NHOM_TIEU_CHI } from '@csbh/web/ho-so-ui';
import { TINH_THANH } from '@csbh/web/danh-muc';
import {
  FILTER_KEYS,
  KHOA_NGOAI_MUC_92,
  KHOA_NHIEU_GIA_TRI,
} from '@csbh/reporting/testing';

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
});

// =============================================================================
// Ô chọn nhiều
// =============================================================================

const NHOM = [
  { gia: 'SUA', nhan: 'SUA — Sữa dinh dưỡng' },
  { gia: 'BOT', nhan: 'BOT — Bột ăn dặm' },
  { gia: 'NUOC', nhan: 'NUOC — Nước uống' },
];

describe('`0077` ô chọn nhiều', () => {
  it('chọn hai mục thì trả về CẢ HAI giá trị', async () => {
    const nguoi = userEvent.setup();
    const doi = vi.fn();
    const { rerender } = render(
      <ChonNhieu id="t" nhan="Nhóm sản phẩm" giaTri={[]} nguon={NHOM} doi={doi} />,
    );

    await nguoi.click(screen.getByLabelText('Nhóm sản phẩm'));
    await nguoi.click(await screen.findByRole('option', { name: /Sữa dinh dưỡng/ }));
    expect(doi).toHaveBeenLastCalledWith(['SUA']);

    // Thành phần không tự giữ giá trị — trang cha giữ. Vẽ lại với giá trị mới,
    // đúng như trang cha làm sau khi nhận `doi`.
    rerender(<ChonNhieu id="t" nhan="Nhóm sản phẩm" giaTri={['SUA']} nguon={NHOM} doi={doi} />);
    await nguoi.click(screen.getByLabelText('Nhóm sản phẩm'));
    await nguoi.click(await screen.findByRole('option', { name: /Bột ăn dặm/ }));
    expect(doi).toHaveBeenLastCalledWith(['SUA', 'BOT']);
  });

  it('mục ĐÃ CHỌN không hiện lại trong danh sách', async () => {
    const nguoi = userEvent.setup();
    render(
      <ChonNhieu id="t" nhan="Nhóm sản phẩm" giaTri={['SUA']} nguon={NHOM} doi={() => undefined} />,
    );
    await nguoi.click(screen.getByLabelText('Nhóm sản phẩm'));
    // Chọn lại thứ đang chọn là một thao tác không làm gì cả — bày nó ra là mời
    // người dùng bấm một nút vô nghĩa.
    expect(screen.queryByRole('option', { name: /Sữa dinh dưỡng/ })).toBeNull();
    expect(await screen.findByRole('option', { name: /Bột ăn dặm/ })).toBeDefined();
  });

  it('bấm chip thì gỡ ĐÚNG một giá trị, giữ nguyên phần còn lại', async () => {
    const nguoi = userEvent.setup();
    const doi = vi.fn();
    render(
      <ChonNhieu
        id="t"
        nhan="Nhóm sản phẩm"
        giaTri={['SUA', 'BOT', 'NUOC']}
        nguon={NHOM}
        doi={doi}
      />,
    );
    await nguoi.click(screen.getByRole('button', { name: /Bỏ .*Bột ăn dặm/ }));
    expect(doi).toHaveBeenCalledWith(['SUA', 'NUOC']);
  });

  it('chip hiện NHÃN, không hiện mã trần', () => {
    render(
      <ChonNhieu id="t" nhan="Nhóm sản phẩm" giaTri={['SUA']} nguon={NHOM} doi={() => undefined} />,
    );
    // Danh sách nạp sẵn nên tra được nhãn ngay, không phải gọi thêm lượt mạng
    // nào chỉ để biết chip hiện chữ gì.
    expect(screen.getByRole('button', { name: /Bỏ/ }).textContent).toContain('Sữa dinh dưỡng');
  });

  it('mũi tên ↓ ↑ di chuyển mục đang tô, Enter chọn ĐÚNG mục đang tô (`0284`)', async () => {
    const nguoi = userEvent.setup();
    const doi = vi.fn();
    render(<ChonNhieu id="t" nhan="Nhóm sản phẩm" giaTri={[]} nguon={NHOM} doi={doi} />);
    const o = screen.getByLabelText('Nhóm sản phẩm');
    await nguoi.click(o);
    const tomDau = () => screen.getAllByRole('option').findIndex((x) => x.getAttribute('aria-selected') === 'true');
    expect(tomDau(), 'mặc định tô mục đầu — Enter ngay vẫn chọn mục đầu như trước').toBe(0);
    await nguoi.keyboard('{ArrowDown}{ArrowDown}');
    expect(tomDau()).toBe(2);
    // `aria-activedescendant` trỏ đúng mục đang tô, để trình đọc màn hình đọc được.
    expect(o.getAttribute('aria-activedescendant')).toBe(screen.getAllByRole('option')[2]!.id);
    await nguoi.keyboard('{ArrowUp}');
    expect(tomDau()).toBe(1);
    await nguoi.keyboard('{Enter}');
    expect(doi).toHaveBeenLastCalledWith(['BOT']);
  });

  it('mũi tên không vượt khỏi hai đầu danh sách', async () => {
    const nguoi = userEvent.setup();
    render(<ChonNhieu id="t" nhan="Nhóm sản phẩm" giaTri={[]} nguon={NHOM} doi={() => undefined} />);
    await nguoi.click(screen.getByLabelText('Nhóm sản phẩm'));
    await nguoi.keyboard('{ArrowUp}{ArrowUp}');
    expect(screen.getAllByRole('option')[0]!.getAttribute('aria-selected')).toBe('true');
    await nguoi.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}');
    expect(screen.getAllByRole('option')[2]!.getAttribute('aria-selected')).toBe('true');
  });

  it('danh sách gợi ý bám ô NHẬP, không che nó (`0284`)', () => {
    /*
     * jsdom không dàn trang nên không đo được vị trí; hai điều kiện sau là thứ giữ vị trí đúng:
     *   1. ô nhập và danh sách chung MỘT khung định vị (`.chon-nhieu-o`), không phải khung `.truong` có cả
     *      nhãn và thẻ đã chọn;
     *   2. luật `.chon-nhieu-ds` có `top` tường minh. Thiếu nó thì danh sách đứng ở vị trí TĨNH — trong
     *      container flex là ĐỈNH container, chồng lên chính ô đang gõ (đo trên Chrome thật: danh sách ở
     *      y=316, ô nhập ở y=335).
     */
    render(
      <ChonNhieu id="t" nhan="Nhóm sản phẩm" giaTri={['SUA']} nguon={NHOM} doi={() => undefined} />,
    );
    screen.getByLabelText('Nhóm sản phẩm').focus();
    const o = screen.getByLabelText('Nhóm sản phẩm');
    fireEvent.focus(o);
    const ds = document.querySelector('.chon-nhieu-ds');
    expect(ds, 'danh sách phải hiện khi ô được chọn').not.toBeNull();
    expect(ds!.parentElement).toBe(o.parentElement);
    expect(o.parentElement!.className).toContain('chon-nhieu-o');
    // Nhãn và thẻ đã chọn nằm NGOÀI khung định vị.
    expect(o.parentElement!.querySelector('label, .chon-nhieu-chip')).toBeNull();

    const css = readFileSync('apps/web/src/styles/app.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const luat = (ten: string) => new RegExp(`(?:^|\\n)${ten.replace('.', '\\.')}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? '';
    expect(luat('.chon-nhieu-o')).toMatch(/position:\s*relative/);
    expect(luat('.chon-nhieu-ds')).toMatch(/\btop:\s*calc\(100%/);
  });

  it('BÀN PHÍM chọn được: Tab tới ô, gõ, rồi Enter', async () => {
    /*
     * Dựng bằng `<div onClick>` thì bàn phím không tới được, và đó là kiểu hỏng
     * không ai thấy cho tới khi có người không dùng chuột — cùng lý do đã ghi ở
     * `VungTaiLen.tsx`.
     */
    const nguoi = userEvent.setup();
    const doi = vi.fn();
    render(<ChonNhieu id="t" nhan="Nhóm sản phẩm" giaTri={[]} nguon={NHOM} doi={doi} />);

    await nguoi.tab();
    expect(document.activeElement).toBe(screen.getByLabelText('Nhóm sản phẩm'));
    await nguoi.keyboard('nuoc{Enter}');
    expect(doi).toHaveBeenCalledWith(['NUOC']);
  });

  it('Tab sang ô KHÁC thì danh sách gập lại, không để hai cái cùng xoè', async () => {
    /*
     * Tìm ra bằng cách đo trong Chrome thật, không phải bằng suy luận. Bản đầu
     * chỉ nghe `mousedown`, nên với chuột thì mọi thứ trông ổn — cú bấm vào ô
     * sau đã dọn hộ ô trước. Đi bằng bàn phím thì không có cú bấm nào, và hai
     * danh sách chồng lên nhau.
     */
    const nguoi = userEvent.setup();
    render(
      <>
        <ChonNhieu id="a" nhan="Nhóm sản phẩm" giaTri={[]} nguon={NHOM} doi={() => undefined} />
        <ChonNhieu id="b" nhan="Trạng thái" giaTri={[]} nguon={NHOM} doi={() => undefined} />
      </>,
    );

    await nguoi.click(screen.getByLabelText('Nhóm sản phẩm'));
    await waitFor(() => expect(document.querySelectorAll('.chon-nhieu-ds')).toHaveLength(1));

    // Tab một nhịp đi VÀO danh sách đang xoè — đúng thứ tự người dùng bàn phím
    // cần: mở ra rồi đi tiếp là tới các mục chọn được.
    await nguoi.tab();
    expect((document.activeElement as HTMLElement).className).toBe('chon-nhieu-muc');

    // Rời hẳn sang ô kia.
    screen.getByLabelText('Trạng thái').focus();
    await waitFor(() => {
      const ds = document.querySelectorAll('.chon-nhieu-ds');
      expect(ds.length, 'hai danh sách cùng xoè').toBe(1);
    });
    // Và cái đang xoè là của ô ĐANG có tiêu điểm, không phải ô vừa rời.
    expect(document.querySelector('#b')?.getAttribute('aria-expanded')).toBe('true');
    expect(document.querySelector('#a')?.getAttribute('aria-expanded')).toBe('false');
  });

  it('nguồn ở MÁY CHỦ: chưa gõ thì chưa gọi mạng, và KHÔNG mở hộp rỗng', async () => {
    /*
     * Hai chuyện trong một ca, vì chúng cùng một nguyên nhân — chưa có gì để bày.
     *
     * Không gọi mạng: danh mục khách hàng và sản phẩm có thể lên hàng nghìn
     * dòng, nạp sẵn cả danh mục là một lượt tải lớn cho một ô có thể không ai
     * đụng tới.
     *
     * Không mở hộp: bản `0077` mở một khung chứa đúng một dòng chữ *"Gõ vài chữ
     * để tìm"* — nói lại điều mà chỗ gợi ý trong ô nhập đã nói, và che mất ô ngay
     * bên dưới (`0078`).
     */
    const nguoi = userEvent.setup();
    const tim = vi.fn(() => Promise.resolve([{ gia: 'KH01', nhan: 'KH01 — Nhà thuốc A' }]));
    render(<ChonNhieu id="t" nhan="Mã khách hàng" giaTri={[]} nguon={tim} doi={() => undefined} />);

    await nguoi.click(screen.getByLabelText('Mã khách hàng'));
    expect(tim).not.toHaveBeenCalled();
    expect(document.querySelector('.chon-nhieu-ds'), 'mở một hộp rỗng').toBeNull();
    expect(screen.queryByText(/Gõ vài chữ/)).toBeNull();
  });

  it('nguồn NẠP SẴN thì vẫn mở ngay — không có gì phải chờ gõ', async () => {
    // Vế đối chứng của ca trên: quy tắc là "chưa có gì để bày thì đừng bày", chứ
    // không phải "luôn bắt gõ trước". Danh sách nạp sẵn thì bày được ngay.
    const nguoi = userEvent.setup();
    render(
      <ChonNhieu id="t" nhan="Nhóm sản phẩm" giaTri={[]} nguon={NHOM} doi={() => undefined} />,
    );
    await nguoi.click(screen.getByLabelText('Nhóm sản phẩm'));
    await waitFor(() => expect(document.querySelector('.chon-nhieu-ds')).not.toBeNull());
  });

  it('nguồn ở MÁY CHỦ: gõ xong mới hỏi, và hỏi MỘT lần cho cả từ khoá', async () => {
    vi.useFakeTimers();
    try {
      const tim = vi.fn(() => Promise.resolve([{ gia: 'KH01', nhan: 'KH01 — Nhà thuốc A' }]));
      render(
        <ChonNhieu id="t" nhan="Mã khách hàng" giaTri={[]} nguon={tim} doi={() => undefined} />,
      );
      const o = screen.getByLabelText('Mã khách hàng');
      // Gõ theo từng phím là năm lượt mạng cho một từ khoá năm chữ, và bốn lượt
      // đầu đều vô ích.
      for (const ch of ['n', 'ha', 'nha ', 'nha t']) {
        fireEvent.change(o, { target: { value: ch } });
        vi.advanceTimersByTime(100);
      }
      expect(tim).not.toHaveBeenCalled();
      vi.advanceTimersByTime(300);
      expect(tim).toHaveBeenCalledTimes(1);
      expect(tim).toHaveBeenCalledWith('nha t');
    } finally {
      vi.useRealTimers();
    }
  });
});

// Xuất Excel: dời sang `tests/web/xuat-excel.test.tsx` (`0304`).

// =============================================================================
// Đối chiếu hai chiều: biểu mẫu ↔ máy chủ
// =============================================================================

describe('`0077` biểu mẫu lọc khớp đúng danh sách tiêu chí của máy chủ', () => {
  it('không tiêu chí nào có ở một bên mà thiếu ở bên kia', () => {
    /*
     * Phép đối chiếu này CHƯA TỪNG CÓ, và chỗ trống ấy đã có người nhận ra:
     * chú thích ở `reports.controller.ts` nói *"màn hình dựng form từ đây"*, còn
     * màn hình thì chép tay danh sách. Hai bên lệch nhau thì hoặc có một ô lọc
     * mà máy chủ bỏ qua trong im lặng, hoặc có một tiêu chí không ô nào chạm
     * tới — và không lỗi nào trong hai lỗi đó làm màn hình đỏ lên.
     */
    const mayChu = [...FILTER_KEYS, ...KHOA_NGOAI_MUC_92].sort();
    expect([...KHOA_NHAN_TU_LIEN_KET].sort()).toEqual(mayChu);
  });

  it('ô chọn nhiều ở giao diện khớp đúng `KHOA_NHIEU_GIA_TRI` của máy chủ', () => {
    // Lệch chiều nào cũng hỏng: một ô cho chọn nhiều mà máy chủ hiểu là một giá
    // trị thì kết quả rỗng; một tiêu chí máy chủ nhận nhiều mà giao diện chỉ cho
    // gõ một thì cả khả năng ấy không ai với tới.
    expect([...KHOA_NHIEU].sort()).toEqual([...KHOA_NHIEU_GIA_TRI].sort());
  });

  it('ba tiêu chí đã bỏ không còn dấu vết nào ở biểu mẫu', () => {
    for (const bo of ['address', 'taxId', 'requesterId']) {
      expect(KHOA_NHAN_TU_LIEN_KET, `${bo} vẫn còn`).not.toContain(bo);
    }
  });
});

// =============================================================================
// `0295` — Tỉnh/Thành phố, và bốn nhóm tiêu chí
// =============================================================================

describe('`0295` bốn nhóm tiêu chí, Tỉnh/Thành phố ở nhóm Khách hàng', () => {
  const khoaCua = (ten: string) =>
    NHOM_TIEU_CHI.find((n) => n.ten === ten)!.tieuChi.map((t) => t.khoa);

  it('bốn nhóm, đúng thứ tự và đúng ô đã duyệt ở mockup', () => {
    expect(NHOM_TIEU_CHI.map((n) => n.ten)).toEqual(['Thời gian', 'Khách hàng', 'Sản phẩm', 'Xử lý']);
    expect(khoaCua('Thời gian')).toEqual(['appliedFrom', 'appliedTo', 'approvedFrom', 'approvedTo']);
    expect(khoaCua('Khách hàng')).toEqual(['customerCode', 'customerName', 'province']);
    // Tỷ lệ chiết khấu là con số của MỘT dòng sản phẩm (`0283`) — đứng cạnh tên và nhóm sản phẩm.
    expect(khoaCua('Sản phẩm')).toEqual(['productName', 'productGroupCode', 'discountFrom']);
    expect(khoaCua('Xử lý')).toEqual(['tdvUserId', 'status', 'han']);
  });

  it('thứ tự ô trên biểu mẫu khớp ĐÚNG thứ tự `FILTER_KEYS` của máy chủ', () => {
    /*
     * Ca đối chiếu cũ so hai TẬP (`sort()` rồi `toEqual`) nên đảo chỗ hai ô vẫn xanh. Từ `0295` thứ tự là
     * một quyết định đã duyệt, và máy chủ khai cùng thứ tự ấy — hai bản phải đi cùng nhau. Khoá thứ hai của
     * một ô khoảng (`discountTo`) không có ô riêng nên rời khỏi phép so.
     */
    const bieuMau = NHOM_TIEU_CHI.flatMap((n) => n.tieuChi.map((t) => t.khoa));
    expect(bieuMau).toEqual(FILTER_KEYS.filter((k) => k !== 'discountTo'));
  });

  it('mỗi nhóm có đúng số ô bằng số cột nó khai — không ô trống giữa hàng', () => {
    for (const n of NHOM_TIEU_CHI) expect(n.tieuChi, n.ten).toHaveLength(n.cot);
  });

  it('Tỉnh/Thành phố là ô CHỌN NHIỀU, và máy chủ nhận nhiều giá trị cho nó', () => {
    const tinh = NHOM_TIEU_CHI.flatMap((n) => n.tieuChi).find((t) => t.khoa === 'province')!;
    expect(tinh.kieu).toBe('nhieu');
    // Không `tim`: 63 tên nạp sẵn từ danh sách cố định, không hỏi máy chủ (chốt 14/11/2026).
    expect(tinh.tim).toBeUndefined();
    expect(KHOA_NHIEU).toContain('province');
    expect(KHOA_NHIEU_GIA_TRI as readonly string[]).toContain('province');
  });

  it('nguồn của ô là ĐỦ 63 tên của `TINH_THANH`, giá trị bằng nhãn', () => {
    const nguon = readFileSync('apps/web/src/pages/DanhSachHoSo.tsx', 'utf8');
    expect(nguon).toMatch(/TUY_CHON_TINH: TuyChon\[\] = TINH_THANH\.map\(\(t\) => \(\{ gia: t, nhan: t \}\)\)/);
    expect(nguon).toMatch(/province: TUY_CHON_TINH/);
    expect(TINH_THANH).toHaveLength(63);
  });

  it('CSS: nhóm khai đúng số cột, và khổ điện thoại vẫn gập về MỘT cột', () => {
    /*
     * `.luoi-loc.o-nhom-3` đặc hơn luật `.luoi-loc { 1fr }` của khối điện thoại — quên kể tên hai lớp nhóm ở
     * khối ấy thì nhóm ba ô giữ ba cột trên màn hình 390px, và không gì đỏ ở trình duyệt máy để bàn.
     */
    const css = readFileSync('apps/web/src/styles/app.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(css).toMatch(/\.luoi-loc\.o-nhom-4 \{ grid-template-columns: repeat\(4, minmax\(0, 1fr\)\); \}/);
    expect(css).toMatch(/\.luoi-loc\.o-nhom-3 \{ grid-template-columns: repeat\(3, minmax\(0, 1fr\)\); \}/);
    const dienThoai = css.slice(css.indexOf('@media (max-width: 639px) {'));
    const khoi = dienThoai.slice(0, dienThoai.indexOf('.the-so {'));
    expect(khoi).toMatch(/\.luoi-loc\.o-nhom-3,\s*\.luoi-loc\.o-nhom-4 \{ grid-template-columns: 1fr; \}/);
  });
});

describe('`0296` nhóm tiêu chí KHÔNG có tên nhìn thấy được', () => {
  /*
   * Khách hàng chốt 15/11: bỏ tên từng nhóm (*Thời gian* · *Khách hàng*…) — *"không cần thiết"*. Bốn hàng
   * giữ nguyên; tên nhóm chỉ còn ở `aria-label` cho trình đọc màn hình. Trang này không có ca dựng DOM nào
   * (nó cần cả phiên đăng nhập lẫn máy chủ), nên ca đọc mã nguồn — đã bỏ chú thích để chữ trong đó không
   * làm ca xanh hay đỏ nhầm.
   */
  const tsx = readFileSync('apps/web/src/pages/DanhSachHoSo.tsx', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const css = readFileSync('apps/web/src/styles/app.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

  it('không `<legend>`, không lớp tên nhóm, không chữ `{n.ten}` dựng ra thành nội dung', () => {
    expect(tsx).not.toMatch(/<legend/);
    expect(tsx).not.toMatch(/ten-nhom-loc/);
    expect(tsx).not.toMatch(/>\s*\{n\.ten\}\s*</);
    expect(css).not.toMatch(/\.ten-nhom-loc/);
  });

  it('tên nhóm vẫn còn cho trình đọc màn hình', () => {
    expect(tsx).toMatch(/<div className="nhom-loc" role="group" aria-label=\{n\.ten\}/);
  });

  it('cột tên 7.5rem bên trái gỡ theo — lưới ô không còn bị đẩy lề', () => {
    expect(css).not.toMatch(/\.nhom-loc > \.luoi-loc \{ margin-left/);
  });
});

describe('`0295` ô chọn nhiều lọc danh sách nạp sẵn: bỏ dấu, khớp đầu từ trước', () => {
  const TINH = TINH_THANH.map((t) => ({ gia: t, nhan: t }));

  it('gõ KHÔNG dấu vẫn ra tên có dấu', () => {
    expect(locTuyChon(TINH, 'ha noi').map((t) => t.gia)).toEqual(['Hà Nội']);
    expect(locTuyChon(TINH, 'dak lak').map((t) => t.gia)).toEqual(['Đắk Lắk']);
    // `đ` không tách ra bằng NFD — `boDau` thay tay, và ô này dùng chính hàm ấy.
    // Lâm Đồng cũng có một TỪ bắt đầu bằng "dong" — khớp đầu từ, đúng chỗ của nó.
    expect(locTuyChon(TINH, 'dong').map((t) => t.gia)).toEqual(['Đồng Nai', 'Đồng Tháp', 'Lâm Đồng']);
  });

  it('khớp ĐẦU TỪ đứng trước khớp giữa từ — gõ "ha" thì Hà Giang lên trước Đồng Tháp', () => {
    const ra = locTuyChon(TINH, 'ha').map((t) => t.gia);
    expect(ra.indexOf('Hà Giang')).toBeLessThan(ra.indexOf('Đồng Tháp'));
    expect(ra.slice(0, 4)).toEqual(['Hà Giang', 'Hà Nam', 'Hà Nội', 'Hà Tĩnh']);
    // Khớp giữa từ vẫn có mặt — chỉ xuống sau.
    expect(ra).toContain('Đồng Tháp');
  });

  it('chữ rỗng thì trả nguyên danh sách, đúng thứ tự nguồn', () => {
    expect(locTuyChon(TINH, '  ')).toEqual(TINH);
  });

  it('gõ trong ô thật: "ha noi" hiện đúng Hà Nội, chọn được nhiều tỉnh', async () => {
    const nguoi = userEvent.setup();
    const doi = vi.fn();
    const { rerender } = render(
      <ChonNhieu id="t" nhan="Tỉnh/Thành phố" giaTri={[]} nguon={TINH} doi={doi} />,
    );
    await nguoi.type(screen.getByLabelText('Tỉnh/Thành phố'), 'ha noi');
    const lua = await screen.findAllByRole('option');
    expect(lua.map((o) => o.textContent)).toEqual(['Hà Nội']);
    await nguoi.click(lua[0]!);
    expect(doi).toHaveBeenLastCalledWith(['Hà Nội']);

    rerender(<ChonNhieu id="t" nhan="Tỉnh/Thành phố" giaTri={['Hà Nội']} nguon={TINH} doi={doi} />);
    await nguoi.type(screen.getByLabelText('Tỉnh/Thành phố'), 'ho chi');
    await nguoi.click(await screen.findByRole('option', { name: 'Hồ Chí Minh' }));
    expect(doi).toHaveBeenLastCalledWith(['Hà Nội', 'Hồ Chí Minh']);
  });
});
