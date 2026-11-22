/**
 * @vitest-environment jsdom
 *
 * `0294` — bảng sản phẩm CỦA HỒ SƠ: bấm tên sản phẩm hoặc con số ở cột QĐCK mở hộp thông tin (chỉ
 * đọc); dấu `?` cạnh con số QĐCK đã bỏ.
 *
 * Hộp đọc danh mục HIỆN TẠI qua API; mỗi ca dựng `fetch` giả theo đường gọi và đòi cả đường gọi lẫn
 * những gì hộp bày ra. Phần khó nằm ở chỗ tra QUY ĐỊNH: theo KHOÁ khi dòng có khoá (đổi tên quy định
 * không làm hộp mất nó), theo MÃ khi không — và "không tìm thấy" là một câu trả lời, không phải lỗi.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BangSanPham, type DongSanPham } from '@csbh/web/bang-san-pham';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const ID_QD = '0b4e277c-200a-4126-9da5-586fde3613ae';

const dong = (p: Partial<DongSanPham> = {}): DongSanPham => ({
  id: 'd1',
  productId: 'sp-1',
  productCode: 'NC-GOLD-900',
  productName: 'Nutricare Gold 900g',
  companyPrice: '315000',
  wholesalePrice: '290000',
  cpbh: ['3000'],
  cpbhTotal: '3000',
  netPrice: '287000',
  discountRate: '8.89',
  threshold: '12.00',
  overThreshold: false,
  thresholdSource: 'RULE',
  ruleCode: 'CK-SUA-L1',
  ruleId: ID_QD,
  ...p,
});

type Tra = Record<string, () => Response | Promise<Response>>;
let daGoi: string[] = [];
/** `tra` khớp theo ĐUÔI đường dẫn (bỏ chuỗi truy vấn); đường lạ trả 404 để ca nào quên khai thì đỏ. */
const chan = (tra: Tra) => {
  daGoi = [];
  vi.stubGlobal(
    'fetch',
    vi.fn((duong: unknown) => {
      const d = String(duong);
      daGoi.push(d);
      const khoa = Object.keys(tra).find((k) => d.includes(k));
      return Promise.resolve(khoa ? tra[khoa]!() : json({ code: 'NOT_FOUND' }, 404));
    }),
  );
};

const SP = { id: 'sp-1', code: 'NC-GOLD-900', name: 'Nutricare Gold 900g', groupCode: 'SUA', status: 'DANG_AP_DUNG', price: '320000' };
const GIA = [
  { priceType: 'GIA_BAN_CONG_TY', amount: '320000', effectiveFrom: '2026-11-01', createdAt: '2026-11-01T03:00:00Z' },
  { priceType: 'GIA_BAN_CONG_TY', amount: '315000', effectiveFrom: '2026-01-01', createdAt: '2026-01-01T03:00:00Z' },
];
const QD = {
  id: ID_QD,
  code: 'CK-SUA-L1',
  productGroupCode: 'SUA',
  customerTypes: [1],
  effectiveFrom: '2026-01-01',
  thresholdRate2: 1200,
  isActive: true,
  specificity: 3,
};
const LS = [
  { stt: '1', action: 'TAO', changedAt: '2026-11-08T03:00:00Z', before: null, after: { code: 'CK-SUA-L1', productGroupCode: 'SUA', customerTypes: [1], effectiveFrom: '2026-01-01', thresholdRate2: 1200, isActive: true } },
];

const hop = () => screen.getByRole('dialog');

describe('`0294` tên sản phẩm là nút mở hộp thông tin', () => {
  it('ở BẢNG: tên là nút có `title`; ở THẺ điện thoại cũng vậy', () => {
    render(<BangSanPham dong={[dong()]} />);
    const nut = within(screen.getByRole('table')).getByRole('button', { name: 'Nutricare Gold 900g' });
    expect(nut.getAttribute('title')).toBe('Xem thông tin sản phẩm');
    const the = within(document.querySelector('.the-san-pham') as HTMLElement).getByRole('button', {
      name: 'Nutricare Gold 900g',
    });
    expect(the.getAttribute('title')).toBe('Xem thông tin sản phẩm');
  });

  it('bấm → hộp mang mã, tên, nhóm, giá, trạng thái, và tải ĐÚNG `/products/:id`', async () => {
    chan({ '/products/sp-1/prices': () => json(GIA), '/catalog/products/sp-1': () => json(SP) });
    const nguoi = userEvent.setup();
    render(<BangSanPham dong={[dong()]} />);
    await nguoi.click(within(screen.getByRole('table')).getByRole('button', { name: 'Nutricare Gold 900g' }));
    await waitFor(() => expect(within(hop()).getByRole('heading', { name: 'Sản phẩm NC-GOLD-900' })).toBeDefined());
    await waitFor(() => expect(hop().textContent).toContain('SUA'));
    expect(hop().textContent).toContain('Nutricare Gold 900g');
    expect(hop().textContent).toContain('Đang áp dụng');
    expect(daGoi.some((d) => d.endsWith('/catalog/products/sp-1'))).toBe(true);
  });

  it('hộp bày LỊCH SỬ GIÁ của đúng sản phẩm', async () => {
    chan({ '/products/sp-1/prices': () => json(GIA), '/catalog/products/sp-1': () => json(SP) });
    const nguoi = userEvent.setup();
    render(<BangSanPham dong={[dong()]} />);
    await nguoi.click(within(screen.getByRole('table')).getByRole('button', { name: 'Nutricare Gold 900g' }));
    const vung = await waitFor(() => within(hop()).getByRole('region', { name: 'Lịch sử giá' }));
    expect(within(vung).getAllByRole('row')).toHaveLength(GIA.length + 1);
  });

  it('nói dòng hồ sơ ghi giá nào và so với giá hiện hành: KHÁC → nói khác', async () => {
    chan({ '/products/sp-1/prices': () => json(GIA), '/catalog/products/sp-1': () => json(SP) });
    const nguoi = userEvent.setup();
    render(<BangSanPham dong={[dong({ companyPrice: '315000' })]} />);
    await nguoi.click(within(screen.getByRole('table')).getByRole('button', { name: 'Nutricare Gold 900g' }));
    const ghi = await waitFor(() => within(hop()).getByRole('note'));
    expect(ghi.textContent).toContain('315.000');
    expect(ghi.textContent).toContain('khác với giá hiện hành');
  });

  it('…TRÙNG giá hiện hành thì nói trùng', async () => {
    chan({ '/products/sp-1/prices': () => json(GIA), '/catalog/products/sp-1': () => json(SP) });
    const nguoi = userEvent.setup();
    render(<BangSanPham dong={[dong({ companyPrice: '320000' })]} />);
    await nguoi.click(within(screen.getByRole('table')).getByRole('button', { name: 'Nutricare Gold 900g' }));
    const ghi = await waitFor(() => within(hop()).getByRole('note'));
    expect(ghi.textContent).toContain('trùng với giá hiện hành');
  });

  it('mở ngay với "Đang tải" rồi mới có nội dung; có nút Đóng ở mọi giai đoạn', async () => {
    let xong: (r: Response) => void = () => {};
    chan({
      '/products/sp-1/prices': () => json(GIA),
      '/catalog/products/sp-1': () => new Promise<Response>((r) => (xong = r)),
    });
    const nguoi = userEvent.setup();
    render(<BangSanPham dong={[dong()]} />);
    await nguoi.click(within(screen.getByRole('table')).getByRole('button', { name: 'Nutricare Gold 900g' }));
    expect(hop()).toBeDefined();
    expect(within(hop()).getByRole('button', { name: 'Đóng' })).toBeDefined();
    xong(json(SP));
    await waitFor(() => expect(hop().textContent).toContain('SUA'));
  });

  it('lỗi tải (404) → hộp ở lại, báo lỗi, đóng được', async () => {
    chan({ '/catalog/products/sp-1': () => json({ code: 'PRODUCT_NOT_FOUND' }, 404) });
    const nguoi = userEvent.setup();
    render(<BangSanPham dong={[dong()]} />);
    await nguoi.click(within(screen.getByRole('table')).getByRole('button', { name: 'Nutricare Gold 900g' }));
    await waitFor(() => expect(within(hop()).getByText(/Không tìm thấy sản phẩm/)).toBeDefined());
    await nguoi.click(within(hop()).getByRole('button', { name: 'Đóng' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('CHỈ ĐỌC: không ô nhập, không Lưu/Xoá; mở sản phẩm khác không dính dữ liệu cũ', async () => {
    chan({
      '/products/sp-2/prices': () => json(GIA),
      '/catalog/products/sp-2': () => json({ ...SP, id: 'sp-2', code: 'NC-KHAC', name: 'Khac', groupCode: 'BOT' }),
      '/products/sp-1/prices': () => json(GIA),
      '/catalog/products/sp-1': () => json(SP),
    });
    const nguoi = userEvent.setup();
    render(<BangSanPham dong={[dong(), dong({ id: 'd2', productId: 'sp-2', productCode: 'NC-KHAC', productName: 'Khac' })]} />);
    const bang = screen.getByRole('table');
    await nguoi.click(within(bang).getByRole('button', { name: 'Nutricare Gold 900g' }));
    await waitFor(() => expect(hop().textContent).toContain('SUA'));
    expect(within(hop()).queryAllByRole('textbox')).toHaveLength(0);
    expect(within(hop()).queryByRole('button', { name: /Lưu|Xoá|Vô hiệu hoá/ })).toBeNull();
    await nguoi.click(within(hop()).getByRole('button', { name: 'Đóng' }));
    await nguoi.click(within(bang).getByRole('button', { name: 'Khac' }));
    await waitFor(() => expect(hop().textContent).toContain('BOT'));
    expect(hop().textContent).not.toContain('Nutricare Gold 900g');
  });

  it('dòng có ghi chú vẫn giữ biểu tượng ghi chú cạnh tên (hai thứ cùng sống trong một ô)', () => {
    render(<BangSanPham dong={[dong({ note: 'giao thang 12' })]} />);
    const o = within(screen.getByRole('table')).getByRole('rowheader');
    expect(within(o).getByRole('button', { name: 'Nutricare Gold 900g' })).toBeDefined();
    expect(o.querySelector('.dau-ghi-chu, [aria-label^="Ghi chú"]')).not.toBeNull();
  });
});

describe('`0294` con số QĐCK là nút mở hộp quy định; dấu ? đã bỏ', () => {
  const bamQd = async (nguoi: ReturnType<typeof userEvent.setup>) =>
    nguoi.click(within(screen.getByRole('table')).getByRole('button', { name: /Xem quy định chiết khấu/ }));

  it('KHÔNG còn dấu `?` trong ô QĐCK ở cả bảng lẫn thẻ', () => {
    render(<BangSanPham dong={[dong()]} />);
    for (const goc of [screen.getByRole('table'), document.querySelector('.the-san-pham') as HTMLElement]) {
      // `0308` — ô không kèm `%`: tiêu đề cột *QĐCK (%)* đã nói đơn vị.
      const o = within(goc).getAllByText('12,00')[0]!.closest('button') as HTMLElement;
      expect(o.className).toContain('lien-xem');
      expect(o.parentElement?.querySelector('.dau-hoi[aria-label^="Quy định chiết khấu"]')).toBeNull();
    }
  });

  it('nút mang mã ở `aria-label` và `title`', () => {
    render(<BangSanPham dong={[dong()]} />);
    const nut = within(screen.getByRole('table')).getByRole('button', { name: /Xem quy định chiết khấu CK-SUA-L1/ });
    expect(nut.getAttribute('title')).toContain('CK-SUA-L1');
    expect(nut.textContent).toBe('12,00');
  });

  it('dòng KHÔNG có quy định → không có nút QĐCK nào', () => {
    render(<BangSanPham dong={[dong({ ruleCode: null, ruleId: null, thresholdSource: 'KHONG_CO', threshold: null })]} />);
    expect(screen.queryByRole('button', { name: /Xem quy định chiết khấu/ })).toBeNull();
  });

  it('có khoá → tra THEO KHOÁ (`/discount-rule/:id`), không gọi danh sách; hộp bày thông tin + lịch sử', async () => {
    chan({ [`/discount-rule/${ID_QD}`]: () => json(QD), '/discount-rules/CK-SUA-L1/history': () => json(LS) });
    const nguoi = userEvent.setup();
    render(<BangSanPham dong={[dong()]} />);
    await bamQd(nguoi);
    await waitFor(() => expect(within(hop()).getByRole('heading', { name: 'Quy định CK-SUA-L1' })).toBeDefined());
    await waitFor(() => expect(hop().textContent).toContain('12,00%'));
    expect(hop().textContent).toContain('nhóm SUA');
    expect(daGoi.some((d) => d.includes(`/discount-rule/${ID_QD}`))).toBe(true);
    expect(daGoi.some((d) => /discount-rules\?/.test(d))).toBe(false);
    await waitFor(() => expect(within(hop()).getByRole('region', { name: 'Lịch sử thay đổi quy định' })).toBeDefined());
  });

  it('quy định ĐÃ ĐỔI TÊN: hộp mở theo khoá, nói mã hồ sơ ghi là mã CŨ, và lịch sử tra theo mã HIỆN TẠI', async () => {
    chan({
      [`/discount-rule/${ID_QD}`]: () => json({ ...QD, code: 'CK-MOI' }),
      '/discount-rules/CK-MOI/history': () => json(LS),
    });
    const nguoi = userEvent.setup();
    render(<BangSanPham dong={[dong({ ruleCode: 'CK-SUA-L1' })]} />);
    await bamQd(nguoi);
    const ghi = await waitFor(() => within(hop()).getByRole('note'));
    expect(ghi.textContent).toContain('đổi tên');
    expect(ghi.textContent).toContain('CK-SUA-L1');
    expect(within(hop()).getByRole('heading', { name: /Quy định CK-MOI/ })).toBeDefined();
    expect(daGoi.some((d) => d.endsWith('/discount-rules/CK-MOI/history'))).toBe(true);
    expect(daGoi.some((d) => d.endsWith('/discount-rules/CK-SUA-L1/history'))).toBe(false);
  });

  it('chưa đổi tên → KHÔNG có câu "đổi tên"; vẫn nói dòng hồ sơ ghi ngưỡng bao nhiêu', async () => {
    chan({ [`/discount-rule/${ID_QD}`]: () => json(QD), '/history': () => json([]) });
    const nguoi = userEvent.setup();
    render(<BangSanPham dong={[dong({ threshold: '15.00' })]} />);
    await bamQd(nguoi);
    const ghi = await waitFor(() => within(hop()).getByRole('note'));
    expect(ghi.textContent).not.toContain('đổi tên');
    expect(ghi.textContent).toContain('15,00%');
  });

  it('quy định ĐÃ VÔ HIỆU HOÁ vẫn mở được và nói rõ trạng thái', async () => {
    chan({ [`/discount-rule/${ID_QD}`]: () => json({ ...QD, isActive: false }), '/history': () => json([]) });
    const nguoi = userEvent.setup();
    render(<BangSanPham dong={[dong()]} />);
    await bamQd(nguoi);
    await waitFor(() => expect(hop().textContent).toContain('Đã vô hiệu hoá'));
  });

  it('không có khoá (dòng cũ) → rơi về tra THEO MÃ, chỉ nhận mã KHỚP HỆT (không phải chuỗi con)', async () => {
    chan({
      '/discount-rules?': () =>
        json({
          items: [
            { ...QD, id: 'x1', code: 'CK-SUA-L1-V2' },
            { ...QD, id: 'x2', code: 'ck-sua-l1', thresholdRate2: 777 },
          ],
          total: 2,
        }),
      '/history': () => json([]),
    });
    const nguoi = userEvent.setup();
    render(<BangSanPham dong={[dong({ ruleId: null })]} />);
    await bamQd(nguoi);
    await waitFor(() => expect(hop().textContent).toContain('7,77%'));
    expect(daGoi.some((d) => d.includes('q=CK-SUA-L1'))).toBe(true);
    expect(hop().textContent).not.toContain('CK-SUA-L1-V2');
  });

  it('không có khoá và không có mã khớp → "Không tìm thấy quy định này", đóng được', async () => {
    chan({ '/discount-rules?': () => json({ items: [{ ...QD, id: 'x1', code: 'CK-KHAC' }], total: 1 }) });
    const nguoi = userEvent.setup();
    render(<BangSanPham dong={[dong({ ruleId: null })]} />);
    await bamQd(nguoi);
    await waitFor(() => expect(within(hop()).getByText('Không tìm thấy quy định này trong danh mục.')).toBeDefined());
    await nguoi.click(within(hop()).getByRole('button', { name: 'Đóng' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('khoá không còn (404) → hộp báo lỗi, không sập', async () => {
    chan({ [`/discount-rule/${ID_QD}`]: () => json({ code: 'RULE_NOT_FOUND' }, 404) });
    const nguoi = userEvent.setup();
    render(<BangSanPham dong={[dong()]} />);
    await bamQd(nguoi);
    await waitFor(() => expect(within(hop()).getByText(/Không tìm thấy quy định chiết khấu/)).toBeDefined());
    expect(within(hop()).getByRole('button', { name: 'Đóng' })).toBeDefined();
  });

  it('hộp quy định CHỈ ĐỌC và không đè hộp sản phẩm: mở một hộp thì hộp kia không có mặt', async () => {
    chan({ [`/discount-rule/${ID_QD}`]: () => json(QD), '/history': () => json([]) });
    const nguoi = userEvent.setup();
    render(<BangSanPham dong={[dong()]} />);
    await bamQd(nguoi);
    await waitFor(() => expect(hop().textContent).toContain('12,00%'));
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    expect(within(hop()).queryAllByRole('textbox')).toHaveLength(0);
    expect(within(hop()).queryByRole('button', { name: /Lưu|Vô hiệu hoá|Mở lại|Sửa/ })).toBeNull();
  });

  it('dòng khác có khoá khác → hộp tra khoá CỦA DÒNG ĐÓ', async () => {
    const ID2 = '11111111-2222-3333-4444-555555555555';
    chan({
      [`/discount-rule/${ID_QD}`]: () => json(QD),
      [`/discount-rule/${ID2}`]: () => json({ ...QD, id: ID2, code: 'CK-BOT', productGroupCode: 'BOT' }),
      '/history': () => json([]),
    });
    const nguoi = userEvent.setup();
    render(<BangSanPham dong={[dong(), dong({ id: 'd2', productId: 'sp-2', productCode: 'B', productName: 'B', ruleId: ID2, ruleCode: 'CK-BOT' })]} />);
    const nut = within(screen.getByRole('table')).getAllByRole('button', { name: /Xem quy định chiết khấu/ });
    await nguoi.click(nut[1]!);
    await waitFor(() => expect(hop().textContent).toContain('nhóm BOT'));
    expect(daGoi.some((d) => d.includes(`/discount-rule/${ID2}`))).toBe(true);
    expect(daGoi.some((d) => d.includes(`/discount-rule/${ID_QD}`))).toBe(false);
  });
});
