/**
 * @vitest-environment jsdom
 *
 * `0308` — NHẬP Giá bán buôn và CPBH theo phần trăm GIÁ BÁN CÔNG TY, và XEM bảng sản
 * phẩm theo số tiền hoặc phần trăm (YCNV §7.3, khách hàng chốt 22/11, mockup
 * https://claude.ai/artifact/F7RqooB4fTYVsknagTTN64).
 *
 * Hai luật khách hàng chốt là thứ các ca dưới đây canh:
 *   1. *85%* là BẰNG 85% giá Công ty, không phải mức giảm.
 *   2. Giá trị LƯU là SỐ TIỀN — giá Công ty đổi thì tiền đứng yên, phần trăm tính lại.
 */
import { chonMuc, docMuc } from './chon-co-go.js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemDongSanPham } from '@csbh/web/sua-ho-so-ui';
import { BangSanPham, type DongSanPham } from '@csbh/web/bang-san-pham';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
});

const phanHoi = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const xemTruoc = (companyPrice: string) => ({
  productId: 'sp-1', productCode: 'NC-MCG900', productName: 'Metabolic Care Gold 900g', companyPrice,
  threshold: '22.00', thresholdRate2: 2200, thresholdSource: 'RULE', ruleCode: 'QD-01',
});

/** Giá Công ty theo NGÀY ÁP DỤNG: từ 15/12/2026 giá lên 650.000 — để thử luật 2. */
const chanFetch = () => {
  const f = vi.fn((duong: unknown, _init?: RequestInit) => {
    const d = String(duong);
    if (d.includes('/threshold-preview')) {
      return Promise.resolve(phanHoi(200, xemTruoc(d.includes('2026-12-15') ? '650000' : '615000')));
    }
    if (d.includes('/catalog/products')) {
      return Promise.resolve(phanHoi(200, { items: [{ id: 'sp-1', code: 'NC-MCG900', name: 'Metabolic Care Gold 900g' }] }));
    }
    return Promise.resolve(phanHoi(200, {}));
  });
  vi.stubGlobal('fetch', f);
  return f;
};

const thanGhi = (f: ReturnType<typeof chanFetch>) => {
  const goi = f.mock.calls.find(([d, init]) => /\/lines/.test(String(d)) && init?.method && init.method !== 'GET');
  expect(goi, 'không có lượt ghi dòng nào').toBeDefined();
  return JSON.parse(String(goi![1]!.body)) as { wholesalePrice: string; cpbh: string[] };
};

const oBuon = () => screen.getByLabelText(/^Giá bán buôn/) as HTMLInputElement;
const oCpbh = (i: number) => screen.getByLabelText(new RegExp(`^CPBH ${i}`)) as HTMLInputElement;
/** Công tắc đơn vị NẰM CÙNG KHỐI với ô — tìm trong `.o-gia` của chính ô ấy. */
const nutDonVi = (o: HTMLElement, dv: 'tien' | 'phanTram') =>
  within(o.closest('.o-gia') as HTMLElement).getByRole('button', {
    name: dv === 'tien' ? 'Theo số tiền (đ)' : 'Theo phần trăm giá bán Công ty (%)',
  });
const quyDoi = (o: HTMLElement) => (o.closest('.o-gia') as HTMLElement).querySelector('.quy-doi')?.textContent;

const moVaChon = async () => {
  const f = chanFetch();
  render(<ThemDongSanPham hoSoId="hs-9" dong={() => undefined} xong={() => undefined} />);
  const nguoi = userEvent.setup();
  const o = screen.getByRole('combobox');
  await waitFor(async () => {
    expect((await docMuc(nguoi, o)).some((m) => /Metabolic/.test(m.nhan))).toBe(true);
  });
  await chonMuc(nguoi, o, 'sp-1');
  await waitFor(() => expect(nutDonVi(oBuon(), 'phanTram').hasAttribute('disabled')).toBe(false));
  return { f, nguoi };
};

describe('`0308` hộp thoại: công tắc đ | % — phần trăm của giá bán Công ty, lưu số tiền', () => {
  it('chưa chọn sản phẩm thì KHÔNG nhập theo % được — chưa có mốc 100%', async () => {
    chanFetch();
    render(<ThemDongSanPham hoSoId="hs-9" dong={() => undefined} xong={() => undefined} />);
    expect(nutDonVi(oBuon(), 'phanTram').hasAttribute('disabled')).toBe(true);
    expect(nutDonVi(oBuon(), 'tien').getAttribute('aria-pressed')).toBe('true');
  });

  it('Giá bán buôn 85% → GỬI 522.750 đồng (85% của 615.000 — "bằng", không phải "giảm")', async () => {
    const { f, nguoi } = await moVaChon();
    await nguoi.click(nutDonVi(oBuon(), 'phanTram'));
    await nguoi.type(oBuon(), '85');
    expect(quyDoi(oBuon())).toBe('= 522.750 đ');
    await nguoi.click(screen.getByRole('button', { name: /Xác nhận/ }));
    await waitFor(() => expect(thanGhi(f).wholesalePrice).toBe('522750'));
  });

  it('CPBH trộn đơn vị: 3% → 18.450 đ, khoản 2 gõ tiền 12.000 — gửi đi đều là SỐ TIỀN', async () => {
    const { f, nguoi } = await moVaChon();
    await nguoi.type(oBuon(), '522750');
    await nguoi.click(nutDonVi(oCpbh(1), 'phanTram'));
    await nguoi.type(oCpbh(1), '3');
    await nguoi.click(screen.getByRole('button', { name: /Thêm khoản chi phí/ }));
    await nguoi.click(nutDonVi(oCpbh(2), 'tien'));
    await nguoi.type(oCpbh(2), '12000');
    await nguoi.click(screen.getByRole('button', { name: /Xác nhận/ }));
    await waitFor(() => expect(thanGhi(f).cpbh).toEqual(['18450', '12000']));
  });

  it('khối xem trước ghi dạng GIÁ (PHẦN TRĂM): CPBH 30.450 đ (4,95%), Giá thu về 492.300 đ (80,05%)', async () => {
    const { nguoi } = await moVaChon();
    await nguoi.type(oBuon(), '522750');
    await nguoi.type(oCpbh(1), '18450');
    await nguoi.click(screen.getByRole('button', { name: /Thêm khoản chi phí/ }));
    await nguoi.type(oCpbh(2), '12000');
    const khoi = document.querySelector('.xem-truoc-dong') as HTMLElement;
    const o = (ten: string) => within(khoi).getByText(ten).nextElementSibling?.textContent?.replace(/\s+/g, ' ').trim();
    expect(o('CPBH')).toBe('30.450 đ (4,95%)');
    expect(o('Giá thu về')).toBe('492.300 đ (80,05%)');
    expect(o('Tỷ lệ CK')).toBe('19,95%');
  });

  it('quy đổi đứng NGANG cạnh ô: gõ tiền thì hiện phần trăm, không kèm chữ "giá Cty"', async () => {
    const { nguoi } = await moVaChon();
    await nguoi.type(oBuon(), '522750');
    expect(quyDoi(oBuon())).toBe('= 85,00%');
    // Ngang chứ không phải dòng dưới ô (`0306`): cùng khối `.o-gia` với ô nhập.
    expect(oBuon().closest('.o-gia')!.querySelector('.quy-doi')).not.toBeNull();
  });

  it('GIÁ CÔNG TY ĐỔI (đổi ngày áp dụng) → số tiền ĐỨNG YÊN, phần trăm TÍNH LẠI (chốt 22/11)', async () => {
    const { f, nguoi } = await moVaChon();
    await nguoi.click(nutDonVi(oBuon(), 'phanTram'));
    await nguoi.type(oBuon(), '85');
    await nguoi.tab();
    const ngay = screen.getByLabelText(/^Ngày áp dụng/) as HTMLInputElement;
    await nguoi.clear(ngay);
    await nguoi.type(ngay, '15/12/2026');
    // 522.750 / 650.000 = 80,4230…% → 80,42
    await waitFor(() => expect(oBuon().value).toBe('80,42'));
    expect(quyDoi(oBuon())).toBe('= 522.750 đ');
    await nguoi.click(screen.getByRole('button', { name: /Xác nhận/ }));
    await waitFor(() => expect(thanGhi(f).wholesalePrice).toBe('522750'));
  });

  it('phần trăm tối đa HAI chữ số sau dấu phẩy; gõ chấm cũng thành phẩy', async () => {
    const { nguoi } = await moVaChon();
    await nguoi.click(nutDonVi(oBuon(), 'phanTram'));
    await nguoi.type(oBuon(), '85.129');
    expect(oBuon().value).toBe('85,12');
  });

  it('rời ô thì ô hiện phần trăm TÍNH LẠI từ số tiền, đủ hai chữ số', async () => {
    const { nguoi } = await moVaChon();
    await nguoi.click(nutDonVi(oBuon(), 'phanTram'));
    await nguoi.type(oBuon(), '85');
    await nguoi.tab();
    expect(oBuon().value).toBe('85,00');
  });

  it('đổi đơn vị KHÔNG đổi số tiền đã gõ', async () => {
    const { f, nguoi } = await moVaChon();
    await nguoi.type(oBuon(), '500000');
    await nguoi.click(nutDonVi(oBuon(), 'phanTram'));
    expect(oBuon().value).toBe('81,30'); // 500.000 / 615.000 = 81,3008…%
    await nguoi.click(nutDonVi(oBuon(), 'tien'));
    await nguoi.click(screen.getByRole('button', { name: /Xác nhận/ }));
    await waitFor(() => expect(thanGhi(f).wholesalePrice).toBe('500000'));
  });

  it('NHỚ đơn vị đã chọn ở trình duyệt: mở hộp thoại lần sau theo đơn vị ấy', async () => {
    const { nguoi } = await moVaChon();
    await nguoi.click(nutDonVi(oBuon(), 'phanTram'));
    await nguoi.click(nutDonVi(oCpbh(1), 'phanTram'));
    cleanup();
    await moVaChon();
    expect(nutDonVi(oBuon(), 'phanTram').getAttribute('aria-pressed')).toBe('true');
    expect(nutDonVi(oCpbh(1), 'phanTram').getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByText(/^Giá bán buôn/).textContent).toContain('(Đơn vị %)');
  });
});

describe('`0308` bảng: Xem theo Số tiền | Phần trăm, đơn vị trong ngoặc cạnh tên cột', () => {
  const dong = (p: Partial<DongSanPham> = {}): DongSanPham => ({
    id: 'd1', productId: 'sp-1', productCode: 'SP-01', productName: 'Nutricare Gold',
    companyPrice: '100000', wholesalePrice: '90000', cpbh: ['3000', '1000'], cpbhTotal: '4000',
    netPrice: '86000', discountRate: '14.00', threshold: '30.00', overThreshold: false, ruleCode: 'QD-1',
    ...p,
  });
  const tieuDe = () =>
    [...(screen.getByRole('table').querySelectorAll('thead th') as NodeListOf<HTMLElement>)].map((t) => t.textContent);
  const oCua = (ten: string) => {
    const i = tieuDe().indexOf(ten);
    expect(i, `không có cột "${ten}"`).toBeGreaterThanOrEqual(0);
    return (screen.getByRole('table').querySelector('tbody tr') as HTMLElement).children[i]!.textContent;
  };

  it('mặc định SỐ TIỀN: cột tiền ghi (đ), cột tỷ lệ ghi (%), ô chỉ có con số', () => {
    render(<BangSanPham dong={[dong()]} />);
    expect(tieuDe()).toEqual(expect.arrayContaining([
      'Giá bán Công ty (đ)', 'Giá bán buôn (đ)', 'CPBH (đ)', 'CPBH 1 (đ)', 'CPBH 2 (đ)', 'Giá thu về (đ)',
      'Tỷ lệ CK (%)', 'Tỷ lệ CK cũ (%)', 'QĐCK (%)', 'Tên sản phẩm', 'Ngày áp dụng', 'Trạng thái',
    ]));
    expect(oCua('Giá bán buôn (đ)')).toBe('90.000');
    expect(oCua('Tỷ lệ CK (%)')).toBe('14,00');
  });

  it('bấm PHẦN TRĂM: bốn cột tiền đổi sang % của giá Công ty CÙNG DÒNG; giá Công ty vẫn (đ)', async () => {
    render(<BangSanPham dong={[dong()]} />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Phần trăm' }));
    expect(oCua('Giá bán Công ty (đ)')).toBe('100.000');
    expect(oCua('Giá bán buôn (%)')).toBe('90,00');
    expect(oCua('CPBH (%)')).toBe('4,00');
    expect(oCua('CPBH 1 (%)')).toBe('3,00');
    expect(oCua('CPBH 2 (%)')).toBe('1,00');
    expect(oCua('Giá thu về (%)')).toBe('86,00');
    expect(oCua('Tỷ lệ CK (%)')).toBe('14,00');
  });

  it('phần trăm tính theo giá Công ty của TỪNG DÒNG, làm tròn hai chữ số', async () => {
    render(<BangSanPham dong={[dong({ companyPrice: '615000', wholesalePrice: '522750' })]} />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Phần trăm' }));
    expect(oCua('Giá bán buôn (%)')).toBe('85,00');
    expect(oCua('CPBH 1 (%)')).toBe('0,49'); // 3.000 / 615.000 = 0,4878…%
  });

  it('thẻ (điện thoại) theo cùng nút: nhãn mang đơn vị, số theo cách xem', async () => {
    render(<BangSanPham dong={[dong()]} />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Phần trăm' }));
    const the = document.querySelector('.the-san-pham .the') as HTMLElement;
    const dd = (dt: string) => within(the).getByText(dt).nextElementSibling?.textContent;
    expect(dd('Giá bán buôn (%)')).toBe('90,00');
    expect(dd('Giá bán Công ty (đ)')).toBe('100.000');
    expect(dd('Tỷ lệ CK (%)')).toBe('14,00');
  });

  it('NHỚ cách xem ở trình duyệt', async () => {
    render(<BangSanPham dong={[dong()]} />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Phần trăm' }));
    cleanup();
    render(<BangSanPham dong={[dong()]} />);
    expect(screen.getByRole('button', { name: 'Phần trăm' }).getAttribute('aria-pressed')).toBe('true');
    expect(tieuDe()).toContain('Giá bán buôn (%)');
  });
});
