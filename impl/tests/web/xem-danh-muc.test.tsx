/**
 * @vitest-environment jsdom
 *
 * `0293` — người KHÔNG phải Quản trị có nút Xem ở bảng Sản phẩm và bảng Chiết khấu: thông tin cộng
 * lịch sử (giá của sản phẩm · thay đổi của quy định), CHỈ ĐỌC.
 *
 * Dựng cả TRANG (`TrangSanPham`, `TrangChietKhau`) dưới `PhienProvider` với một phiên có vai trò, vì
 * quyết định "nút nào hiện" nằm ở `can(role, 'quanTriDanhMuc')` của trang chứ không ở bảng.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PhienProvider } from '@csbh/web/auth';
import { TrangChietKhau, TrangSanPham } from '@csbh/web/trang-danh-muc';

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const dangNhapLa = (role: string) =>
  localStorage.setItem(
    'csbh:phien',
    JSON.stringify({
      accessToken: 'a',
      refreshToken: 'r',
      user: { id: 'u-1', username: 'u', fullName: 'Nguoi Dung', email: 'u@x.vn', role, mustChangePassword: false },
    }),
  );

const NHOM = [{ id: 'n1', code: 'SUA', name: 'Sữa nước' }];
const SAN_PHAM = [
  { id: 'sp-1', code: 'NC-GOLD-900', name: 'Nutricare Gold 900g', groupCode: 'SUA', status: 'DANG_AP_DUNG', price: '315000' },
  { id: 'sp-2', code: 'NC-CU-400', name: 'Nutricare Cũ 400g', groupCode: 'SUA', status: 'DA_VO_HIEU_HOA', price: null },
];
const GIA = [
  { priceType: 'GIA_BAN_CONG_TY', amount: '315000', effectiveFrom: '2026-10-01', createdAt: '2026-10-01T03:00:00Z' },
  { priceType: 'GIA_BAN_CONG_TY', amount: '300000', effectiveFrom: '2026-01-01', createdAt: '2026-01-01T03:00:00Z' },
];
const QUY_DINH = [
  { id: 'q1', isActive: true, code: 'CK-SUA-L1', productGroupCode: 'SUA', customerTypes: [1], effectiveFrom: '2026-01-01', thresholdRate2: 2500, specificity: 3 },
];
const LICH_SU = [
  { stt: '1', action: 'TAO', changedAt: '2026-11-08T03:00:00Z', before: null, after: { code: 'CK-SUA-L1', productGroupCode: 'SUA', customerTypes: [1], effectiveFrom: '2026-01-01', thresholdRate2: 2500, isActive: true } },
];

let daGoi: string[] = [];
const chanMang = (role: string) => {
  dangNhapLa(role);
  daGoi = [];
  vi.stubGlobal(
    'fetch',
    vi.fn((duong: unknown) => {
      const d = String(duong);
      daGoi.push(d);
      if (d.includes('/auth/me')) return Promise.resolve(json(JSON.parse(localStorage.getItem('csbh:phien')!).user));
      if (d.includes('/product-groups')) return Promise.resolve(json(NHOM));
      if (/\/products\/[^/?]+\/prices/.test(d)) return Promise.resolve(json(GIA));
      if (d.includes('/catalog/products')) return Promise.resolve(json({ items: SAN_PHAM, total: SAN_PHAM.length }));
      if (d.includes('/history')) return Promise.resolve(json(LICH_SU));
      if (d.includes('/discount-rules')) return Promise.resolve(json({ items: QUY_DINH, total: QUY_DINH.length }));
      return Promise.resolve(json({}));
    }),
  );
};
const dung = (ui: React.ReactElement) => render(<PhienProvider>{ui}</PhienProvider>);

const VAI_TRO_KHAC = ['TDV', 'TBP', 'KE_TOAN', 'SALE_ADMIN', 'BAN_LANH_DAO'];

describe('`0293` bảng Sản phẩm: nút Xem cho năm vai trò còn lại', () => {
  for (const vt of VAI_TRO_KHAC) {
    it(`${vt}: mỗi dòng có Xem, không có nút ghi nào`, async () => {
      chanMang(vt);
      dung(<TrangSanPham />);
      await waitFor(() => screen.getByRole('table'));
      expect(screen.getAllByRole('button', { name: 'Xem' })).toHaveLength(SAN_PHAM.length);
      expect(screen.queryByRole('button', { name: /^(Sửa|Xoá|Vô hiệu hoá)$/ })).toBeNull();
      expect(screen.queryByRole('button', { name: /Thêm sản phẩm|Nhập từ Excel/ })).toBeNull();
    });
  }

  it('Quản trị: KHÔNG có nút Xem, có Sửa như cũ', async () => {
    chanMang('QUAN_TRI');
    dung(<TrangSanPham />);
    await waitFor(() => screen.getByRole('table'));
    expect(screen.queryByRole('button', { name: 'Xem' })).toBeNull();
    expect(screen.getAllByRole('button', { name: 'Sửa' }).length).toBeGreaterThan(0);
  });

  it('bấm Xem → hộp mang mã vật tư, tên, nhóm, giá, trạng thái của ĐÚNG sản phẩm', async () => {
    chanMang('TDV');
    const nguoi = userEvent.setup();
    dung(<TrangSanPham />);
    await waitFor(() => screen.getByRole('table'));
    await nguoi.click(screen.getAllByRole('button', { name: 'Xem' })[0]!);
    const hop = screen.getByRole('dialog');
    expect(within(hop).getByRole('heading', { name: 'Sản phẩm NC-GOLD-900' })).toBeDefined();
    expect(hop.textContent).toContain('Nutricare Gold 900g');
    expect(hop.textContent).toContain('SUA');
    expect(hop.textContent).toContain('Đang áp dụng');
  });

  it('hộp bày LỊCH SỬ GIÁ của sản phẩm ấy, gọi đúng `/products/:id/prices`', async () => {
    chanMang('KE_TOAN');
    const nguoi = userEvent.setup();
    dung(<TrangSanPham />);
    await waitFor(() => screen.getByRole('table'));
    await nguoi.click(screen.getAllByRole('button', { name: 'Xem' })[0]!);
    const vung = await waitFor(() => within(screen.getByRole('dialog')).getByRole('region', { name: 'Lịch sử giá' }));
    expect(daGoi.some((d) => d.endsWith('/products/sp-1/prices'))).toBe(true);
    expect(within(vung).getAllByRole('row').length).toBe(GIA.length + 1);
  });

  it('hộp CHỈ ĐỌC: không ô nhập, không Lưu, chỉ Đóng; Đóng thì hộp biến mất', async () => {
    chanMang('TBP');
    const nguoi = userEvent.setup();
    dung(<TrangSanPham />);
    await waitFor(() => screen.getByRole('table'));
    await nguoi.click(screen.getAllByRole('button', { name: 'Xem' })[0]!);
    const hop = within(screen.getByRole('dialog'));
    expect(hop.queryAllByRole('textbox')).toHaveLength(0);
    expect(hop.queryByRole('button', { name: /Lưu|Xoá|Vô hiệu hoá/ })).toBeNull();
    await nguoi.click(hop.getByRole('button', { name: 'Đóng' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('sản phẩm chưa có giá: hộp ghi "—" ở ô giá, không vỡ', async () => {
    chanMang('SALE_ADMIN');
    const nguoi = userEvent.setup();
    dung(<TrangSanPham />);
    await waitFor(() => screen.getByRole('table'));
    await nguoi.click(screen.getAllByRole('button', { name: 'Xem' })[1]!);
    const hop = screen.getByRole('dialog');
    expect(hop.textContent).toContain('Đã vô hiệu hoá');
    expect(within(hop).getByText('—')).toBeDefined();
  });

  it('mô tả trang nói bấm con mắt để xem', async () => {
    chanMang('TDV');
    dung(<TrangSanPham />);
    await waitFor(() => screen.getByRole('table'));
    expect(screen.getByText(/con mắt/)).toBeDefined();
  });
});

describe('`0293` bảng Chiết khấu: nút Xem cho năm vai trò còn lại', () => {
  for (const vt of VAI_TRO_KHAC) {
    it(`${vt}: có Xem, không có nút ghi, hộp bày lịch sử thay đổi`, async () => {
      chanMang(vt);
      const nguoi = userEvent.setup();
      dung(<TrangChietKhau />);
      await waitFor(() => screen.getByRole('table'));
      expect(screen.queryByRole('button', { name: /^(Sửa|Vô hiệu hoá|Mở lại)$/ })).toBeNull();
      expect(screen.queryByRole('button', { name: /Thêm quy định/ })).toBeNull();
      await nguoi.click(screen.getByRole('button', { name: 'Xem' }));
      const hop = screen.getByRole('dialog');
      await waitFor(() => within(hop).getByRole('region', { name: 'Lịch sử thay đổi quy định' }));
      expect(hop.textContent).toContain('Tạo quy định');
    });
  }

  it('Quản trị: KHÔNG có Xem, có Sửa · Vô hiệu hoá', async () => {
    chanMang('QUAN_TRI');
    dung(<TrangChietKhau />);
    await waitFor(() => screen.getByRole('table'));
    expect(screen.queryByRole('button', { name: 'Xem' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Sửa' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Vô hiệu hoá' })).toBeDefined();
  });
});
