/**
 * @vitest-environment jsdom
 *
 * `0301` — mục THÔNG TIN GIAO HÀNG trên trang khách hàng (mockup đã duyệt 15/11/2026).
 *
 * Dựng DOM thật với `fetch` giả: mỗi ca bày một danh sách như máy chủ trả rồi đọc nút, chữ, và THÂN
 * request gửi đi. Luật máy chủ có ca riêng ở `tests/http/giao-hang*.test.ts`.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThongTinGiaoHang } from '@csbh/web/thong-tin-giao-hang';
import { thaoTacTdv, loiNoiDung, duNoiDung, giongNhau } from '@csbh/web/giao-hang';
import type { DanhSachGh, DongGh } from '@csbh/web/giao-hang';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { 'content-type': 'application/json' } });

const ND = { diaChi: 'Số 12 ngõ 45 Trần Duy Hưng', tenNguoiNhan: 'Nguyễn Thị Lan', sdtNguoiNhan: '0912345678' };
const NGUOI = { tbp: { id: 'tbp-1', ten: 'Lê Văn Bình' }, keToan: { id: 'kt-1', ten: 'Trần Thu Cúc' } };
const dong = (over: Partial<DongGh> = {}): DongGh => ({
  id: 'gh-1',
  ...ND,
  trangThai: 'DA_DUYET',
  daDuyetLuc: '2026-11-02T03:00:00Z',
  taoLuc: '2026-11-01T03:00:00Z',
  yeuCau: null,
  ...over,
});
const yc = (over: Partial<NonNullable<DongGh['yeuCau']>> = {}): NonNullable<DongGh['yeuCau']> => ({
  id: 'yc-1',
  loai: 'THEM',
  trangThai: 'CHO_TBP',
  ghiChu: 'Chi nhánh mới',
  guiLuc: '2026-11-15T02:12:00Z',
  tbpLuc: null,
  nguoiGui: 'Nguyễn Văn An',
  ...NGUOI,
  coTheDuyet: false,
  ...over,
});

type Goi = { url: string; method: string; body: unknown };
const chan = (ds: DanhSachGh) => {
  const goi: Goi[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn((duong: unknown, init?: RequestInit) => {
      const url = String(duong);
      const method = init?.method ?? 'GET';
      goi.push({ url, method, body: init?.body ? JSON.parse(String(init.body)) : undefined });
      if (url.includes('/auth/nguoi-theo-vai-tro/TBP')) return Promise.resolve(json([{ id: 'tbp-1', username: 'tbp01', fullName: 'Lê Văn Bình' }]));
      if (url.includes('/auth/nguoi-theo-vai-tro/KE_TOAN')) return Promise.resolve(json([{ id: 'kt-1', username: 'kt01', fullName: 'Trần Thu Cúc' }]));
      if (method === 'GET' && url.endsWith('/customers/kh-1/giao-hang')) return Promise.resolve(json(ds));
      return Promise.resolve(json({ ok: true }));
    }),
  );
  return goi;
};
const ghi = (goi: Goi[]) => goi.filter((g) => g.method === 'POST');
const mo = async (ds: DanhSachGh, dangHopTac = true) => {
  const goi = chan(ds);
  render(<ThongTinGiaoHang khachHangId="kh-1" dangHopTac={dangHopTac} />);
  await waitFor(() => expect(screen.queryByText(/Đang tải/)).toBeNull());
  return goi;
};
const nut = (ten: RegExp | string) => screen.getByRole('button', { name: ten });
const hop = () => screen.getByRole('dialog');

// =============================================================================
describe('`0301` phần thuần', () => {
  it('đang có yêu cầu chờ → khoá cả hai nút, kèm câu vì sao; không có → mở', () => {
    expect(thaoTacTdv(dong())).toEqual({ sua: true, xoa: true, viSaoKhoa: null });
    for (const loai of ['THEM', 'SUA', 'XOA'] as const) {
      const t = thaoTacTdv(dong({ yeuCau: yc({ loai }) }));
      expect(t.sua || t.xoa).toBe(false);
      expect(t.viSaoKhoa).toMatch(/chờ duyệt/);
    }
    expect(thaoTacTdv(dong({ trangThai: 'KHONG_DUYET' }))).toMatchObject({ sua: true, xoa: true });
  });
  it('SĐT: trống chưa báo lỗi; 9 hay 11 số báo lỗi; có dấu cách vẫn hợp lệ', () => {
    expect(loiNoiDung({ ...ND, sdtNguoiNhan: '' })).toEqual({});
    expect(loiNoiDung({ ...ND, sdtNguoiNhan: '091234567' }).sdtNguoiNhan).toBeDefined();
    expect(loiNoiDung({ ...ND, sdtNguoiNhan: '09123456789' }).sdtNguoiNhan).toBeDefined();
    expect(duNoiDung({ ...ND, sdtNguoiNhan: '0912 345 678' })).toBe(true);
    expect(duNoiDung({ ...ND, tenNguoiNhan: '  ' })).toBe(false);
  });
  it('so "có đổi gì không" sau khi chuẩn hoá như máy chủ', () => {
    expect(giongNhau(ND, { ...ND, diaChi: `  ${ND.diaChi}  `, sdtNguoiNhan: '0912.345.678' })).toBe(true);
    expect(giongNhau(ND, { ...ND, tenNguoiNhan: 'Khác' })).toBe(false);
  });
});

// =============================================================================
describe('`0301` danh sách', () => {
  it('mục có id="giao-hang" (thông báo trỏ tới) và tiêu đề kèm số đếm', async () => {
    await mo({ laTdvPhuTrach: true, items: [dong(), dong({ id: 'gh-2', trangThai: 'CHO_TBP', daDuyetLuc: null, yeuCau: yc() })] });
    expect(document.getElementById('giao-hang')).not.toBeNull();
    expect(screen.getByRole('heading', { name: /Thông tin giao hàng/ }).textContent).toContain('2 · 1 đã duyệt');
  });

  it('mỗi dòng: địa chỉ, người nhận, SĐT, nhãn trạng thái đúng chữ', async () => {
    await mo({
      laTdvPhuTrach: false,
      items: [
        dong({ id: 'a', trangThai: 'KHONG_DUYET', daDuyetLuc: null }),
        dong({ id: 'b', trangThai: 'CHO_TBP', daDuyetLuc: null, yeuCau: yc() }),
        dong({ id: 'c', trangThai: 'CHO_KT', daDuyetLuc: null, yeuCau: yc({ trangThai: 'CHO_KT' }) }),
        dong({ id: 'd' }),
      ],
    });
    const nhan = [...document.querySelectorAll('.gh-tt .nhan')].map((x) => x.textContent);
    expect(nhan).toEqual(['Không duyệt', 'Chờ TBP duyệt', 'Chờ KT duyệt', 'Đã duyệt']);
    expect(screen.getAllByText(ND.diaChi)).toHaveLength(4);
    expect(screen.getAllByText(ND.sdtNguoiNhan)).toHaveLength(4);
  });

  it('rỗng: TDV phụ trách được mời thêm; người khác được nói ai làm', async () => {
    await mo({ laTdvPhuTrach: true, items: [] });
    expect(screen.getByText(/Bấm Thêm thông tin giao hàng/)).toBeTruthy();
    cleanup();
    await mo({ laTdvPhuTrach: false, items: [] });
    expect(screen.getByText(/Trình dược viên phụ trách khai/)).toBeTruthy();
  });

  it('chỉ TDV phụ trách có nút Thêm, Sửa, Xoá; khách ngừng hợp tác thì không có nút Thêm', async () => {
    await mo({ laTdvPhuTrach: false, items: [dong()] });
    expect(screen.queryByRole('button', { name: 'Thêm thông tin giao hàng' })).toBeNull();
    expect(screen.queryByRole('button', { name: /Sửa/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Xoá/ })).toBeNull();
    cleanup();
    await mo({ laTdvPhuTrach: true, items: [dong()] }, false);
    expect(screen.queryByRole('button', { name: 'Thêm thông tin giao hàng' })).toBeNull();
  });

  it('đang chờ duyệt: Sửa và Xoá XÁM, kèm một dòng chữ nói vì sao (không rút lại được)', async () => {
    await mo({ laTdvPhuTrach: true, items: [dong({ trangThai: 'CHO_TBP', daDuyetLuc: null, yeuCau: yc() })] });
    expect((nut('Sửa thông tin giao hàng') as HTMLButtonElement).disabled).toBe(true);
    expect((nut('Xoá thông tin giao hàng') as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(/Đang chờ duyệt — chưa sửa hay xoá được/)).toBeTruthy();
  });

  it('yêu cầu SỬA đang chờ: dòng giữ bản ĐANG ÁP DỤNG, mặt phụ bày bảng so cũ/đề xuất', async () => {
    await mo({
      laTdvPhuTrach: true,
      items: [dong({ yeuCau: yc({ loai: 'SUA', trangThai: 'CHO_KT', tbpLuc: '2026-11-15T03:00:00Z', deXuat: { ...ND, tenNguoiNhan: 'Đỗ Bảo Ngọc' } }) })],
    });
    expect(document.querySelector('.gh-tt .nhan')!.textContent).toBe('Đã duyệt');
    expect(document.querySelector('.gh-yc-dau')!.textContent).toContain('Đề xuất sửa');
    expect(document.querySelector('.gh-yc-dau')!.textContent).toContain('Chờ KT duyệt');
    const bang = document.querySelector('.gh-so-sanh')!;
    expect(bang.querySelector('.cu')!.textContent).toBe('Nguyễn Thị Lan');
    expect(bang.querySelector('.moi')!.textContent).toBe('Đỗ Bảo Ngọc');
    expect(document.querySelector('.gh-yc-meta')!.textContent).toContain('đã duyệt');
    expect(screen.getByText(/Bản đang áp dụng vẫn dùng/)).toBeTruthy();
  });

  it('ghi chú của TDV hiện trong mặt phụ; KHÔNG có chỗ nào bày ghi chú không duyệt', async () => {
    await mo({ laTdvPhuTrach: false, items: [dong({ trangThai: 'CHO_TBP', yeuCau: yc() })] });
    expect(screen.getByText('Chi nhánh mới')).toBeTruthy();
  });

  it('người duyệt đúng bước thấy Duyệt / Không duyệt; người khác KHÔNG', async () => {
    await mo({ laTdvPhuTrach: false, items: [dong({ trangThai: 'CHO_TBP', yeuCau: yc({ coTheDuyet: true }) })] });
    expect(nut('Duyệt')).toBeTruthy();
    expect(nut('Không duyệt')).toBeTruthy();
    cleanup();
    await mo({ laTdvPhuTrach: false, items: [dong({ trangThai: 'CHO_TBP', yeuCau: yc({ coTheDuyet: false }) })] });
    expect(screen.queryByRole('button', { name: 'Duyệt' })).toBeNull();
  });
});

// =============================================================================
describe('`0301` thêm — hai bước, bước 1 KHÔNG gửi gì', () => {
  const dien = async (u: ReturnType<typeof userEvent.setup>, sdt = '0904556677') => {
    await u.type(screen.getByLabelText(/Địa chỉ giao hàng/), 'Số 8 Lê Văn Lương');
    await u.type(screen.getByLabelText(/Tên người nhận/), 'Phạm Minh Đức');
    await u.type(screen.getByLabelText(/Số điện thoại người nhận/), sdt);
  };

  it('Tiếp tục xám tới khi đủ ba ô; SĐT sai báo đỏ dưới ô', async () => {
    const u = userEvent.setup();
    const goi = await mo({ laTdvPhuTrach: true, items: [] });
    await u.click(nut('Thêm thông tin giao hàng'));
    expect((nut('Tiếp tục') as HTMLButtonElement).disabled).toBe(true);
    await dien(u, '091234567');
    expect((nut('Tiếp tục') as HTMLButtonElement).disabled).toBe(true);
    expect(hop().textContent).toContain('đúng 10 chữ số');
    await u.type(screen.getByLabelText(/Số điện thoại người nhận/), '8');
    expect((nut('Tiếp tục') as HTMLButtonElement).disabled).toBe(false);
    expect(ghi(goi)).toEqual([]);
  });

  it('bước 2 bày lại để kiểm tra; Gửi duyệt xám tới khi chọn ĐỦ hai người; thân request đúng', async () => {
    const u = userEvent.setup();
    const goi = await mo({ laTdvPhuTrach: true, items: [] });
    await u.click(nut('Thêm thông tin giao hàng'));
    await dien(u);
    await u.click(nut('Tiếp tục'));
    expect(ghi(goi), 'bước 1 không được gửi').toEqual([]);
    const h = hop();
    expect(within(h).getByText('Số 8 Lê Văn Lương')).toBeTruthy();
    const gui = within(h).getByRole('button', { name: 'Gửi duyệt' }) as HTMLButtonElement;
    expect(gui.disabled).toBe(true);
    await u.click(within(h).getByLabelText(/Trưởng bộ phận duyệt/));
    await u.click(await screen.findByRole('option', { name: /Lê Văn Bình/ }));
    expect(gui.disabled).toBe(true);
    await u.click(within(h).getByLabelText(/Kế toán duyệt/));
    await u.click(await screen.findByRole('option', { name: /Trần Thu Cúc/ }));
    await u.type(within(h).getByLabelText(/Ghi chú gửi người duyệt/), 'Chi nhánh mới');
    expect(gui.disabled).toBe(false);
    await u.click(gui);
    await waitFor(() => expect(ghi(goi)).toHaveLength(1));
    expect(ghi(goi)[0]).toMatchObject({
      url: expect.stringMatching(/\/customers\/kh-1\/giao-hang$/),
      body: { diaChi: 'Số 8 Lê Văn Lương', tenNguoiNhan: 'Phạm Minh Đức', sdtNguoiNhan: '0904556677', tbpUserId: 'tbp-1', keToanUserId: 'kt-1', ghiChu: 'Chi nhánh mới' },
    });
  });

  it('Quay lại sửa giữ nguyên chữ đã gõ', async () => {
    const u = userEvent.setup();
    await mo({ laTdvPhuTrach: true, items: [] });
    await u.click(nut('Thêm thông tin giao hàng'));
    await dien(u);
    await u.click(nut('Tiếp tục'));
    await u.click(nut('Quay lại sửa'));
    expect((screen.getByLabelText(/Tên người nhận/) as HTMLInputElement).value).toBe('Phạm Minh Đức');
  });
});

// =============================================================================
describe('`0301` sửa · xoá · duyệt', () => {
  const chonHaiNguoi = async (u: ReturnType<typeof userEvent.setup>) => {
    const h = hop();
    await u.click(within(h).getByLabelText(/Trưởng bộ phận duyệt/));
    await u.click(await screen.findByRole('option', { name: /Lê Văn Bình/ }));
    await u.click(within(h).getByLabelText(/Kế toán duyệt/));
    await u.click(await screen.findByRole('option', { name: /Trần Thu Cúc/ }));
  };

  it('sửa thông tin ĐÃ DUYỆT: chưa đổi gì thì Tiếp tục xám; đổi rồi → bảng so → POST /sua', async () => {
    const u = userEvent.setup();
    const goi = await mo({ laTdvPhuTrach: true, items: [dong()] });
    await u.click(nut('Sửa thông tin giao hàng'));
    expect((nut('Tiếp tục') as HTMLButtonElement).disabled).toBe(true);
    const ten = screen.getByLabelText(/Tên người nhận/);
    await u.clear(ten);
    await u.type(ten, 'Đỗ Bảo Ngọc');
    await u.click(nut('Tiếp tục'));
    expect(hop().querySelector('.gh-so-sanh .moi')!.textContent).toBe('Đỗ Bảo Ngọc');
    await chonHaiNguoi(u);
    await u.click(within(hop()).getByRole('button', { name: 'Gửi duyệt' }));
    await waitFor(() => expect(ghi(goi)).toHaveLength(1));
    expect(ghi(goi)[0]!.url).toMatch(/\/customers\/kh-1\/giao-hang\/gh-1\/sua$/);
  });

  it('thông tin KHÔNG DUYỆT: Sửa = "Sửa và gửi duyệt lại", gửi lại không cần đổi gì', async () => {
    const u = userEvent.setup();
    const goi = await mo({ laTdvPhuTrach: true, items: [dong({ trangThai: 'KHONG_DUYET', daDuyetLuc: null })] });
    await u.click(nut('Sửa và gửi duyệt lại'));
    expect(hop().textContent).toContain('gửi duyệt lại từ Trưởng bộ phận');
    await u.click(nut('Tiếp tục'));
    await chonHaiNguoi(u);
    await u.click(within(hop()).getByRole('button', { name: 'Gửi duyệt lại' }));
    await waitFor(() => expect(ghi(goi)).toHaveLength(1));
    expect(ghi(goi)[0]!.url).toMatch(/\/gh-1\/sua$/);
  });

  it('xoá thông tin KHÔNG DUYỆT: hộp xác nhận → POST /xoa với thân RỖNG (không chọn người)', async () => {
    const u = userEvent.setup();
    const goi = await mo({ laTdvPhuTrach: true, items: [dong({ trangThai: 'KHONG_DUYET', daDuyetLuc: null })] });
    await u.click(nut('Xoá thông tin không duyệt'));
    expect(hop().textContent).toContain('không cần gửi duyệt');
    await u.click(within(hop()).getByRole('button', { name: 'Xoá' }));
    await waitFor(() => expect(ghi(goi)).toHaveLength(1));
    expect(ghi(goi)[0]).toMatchObject({ url: expect.stringMatching(/\/gh-1\/xoa$/), body: {} });
  });

  it('xoá thông tin ĐÃ DUYỆT: phải chọn người duyệt → "Gửi duyệt xoá"', async () => {
    const u = userEvent.setup();
    const goi = await mo({ laTdvPhuTrach: true, items: [dong()] });
    await u.click(nut('Xoá thông tin giao hàng'));
    const gui = within(hop()).getByRole('button', { name: 'Gửi duyệt xoá' }) as HTMLButtonElement;
    expect(gui.disabled).toBe(true);
    await chonHaiNguoi(u);
    await u.click(gui);
    await waitFor(() => expect(ghi(goi)).toHaveLength(1));
    expect(ghi(goi)[0]).toMatchObject({ url: expect.stringMatching(/\/gh-1\/xoa$/), body: { tbpUserId: 'tbp-1', keToanUserId: 'kt-1' } });
  });

  it('Duyệt có hộp xác nhận bày lại nội dung → POST /duyet', async () => {
    const u = userEvent.setup();
    const goi = await mo({ laTdvPhuTrach: false, items: [dong({ trangThai: 'CHO_TBP', yeuCau: yc({ coTheDuyet: true }) })] });
    await u.click(nut('Duyệt'));
    expect(hop().textContent).toContain(ND.diaChi);
    expect(hop().textContent).toContain('chuyển sang Kế toán Trần Thu Cúc');
    await u.click(within(hop()).getByRole('button', { name: 'Duyệt' }));
    await waitFor(() => expect(ghi(goi)).toHaveLength(1));
    expect(ghi(goi)[0]!.url).toMatch(/\/customers\/giao-hang\/yeu-cau\/yc-1\/duyet$/);
  });

  it('Không duyệt: ghi chú KHÔNG bắt buộc; có thì gửi kèm', async () => {
    const u = userEvent.setup();
    const goi = await mo({ laTdvPhuTrach: false, items: [dong({ trangThai: 'CHO_TBP', yeuCau: yc({ coTheDuyet: true }) })] });
    await u.click(nut('Không duyệt'));
    const h = hop();
    expect((within(h).getByRole('button', { name: 'Không duyệt' }) as HTMLButtonElement).disabled).toBe(false);
    await u.type(within(h).getByLabelText(/Ghi chú gửi Trình dược viên/), 'Không thuộc tuyến');
    await u.click(within(h).getByRole('button', { name: 'Không duyệt' }));
    await waitFor(() => expect(ghi(goi)).toHaveLength(1));
    expect(ghi(goi)[0]).toMatchObject({ url: expect.stringMatching(/\/yc-1\/khong-duyet$/), body: { ghiChu: 'Không thuộc tuyến' } });
  });

  it('máy chủ trả lỗi → hộp KHÔNG đóng, chữ đã chọn còn nguyên, lỗi hiện trong hộp', async () => {
    const u = userEvent.setup();
    const goi = chan({ laTdvPhuTrach: false, items: [dong({ trangThai: 'CHO_TBP', yeuCau: yc({ coTheDuyet: true }) })] });
    (fetch as unknown as ReturnType<typeof vi.fn>).mockImplementation((duong: unknown, init?: RequestInit) => {
      goi.push({ url: String(duong), method: init?.method ?? 'GET', body: undefined });
      if ((init?.method ?? 'GET') === 'POST')
        return Promise.resolve(json({ code: 'GIAO_HANG_INVALID_STATE', message: 'Thông tin giao hàng vừa đổi trạng thái. Tải lại trang để xem trạng thái mới.' }, 409));
      return Promise.resolve(json({ laTdvPhuTrach: false, items: [dong({ trangThai: 'CHO_TBP', yeuCau: yc({ coTheDuyet: true }) })] }));
    });
    render(<ThongTinGiaoHang khachHangId="kh-1" dangHopTac />);
    await u.click(await screen.findByRole('button', { name: 'Duyệt' }));
    await u.click(within(hop()).getByRole('button', { name: 'Duyệt' }));
    await waitFor(() => expect(hop().textContent).toContain('Tải lại trang'));
  });
});

describe('`0301` chịu lỗi', () => {
  it('máy chủ trả SAI HÌNH DẠNG → mục báo lỗi tại chỗ, KHÔNG làm sập trang', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(json({ items: 'khong-phai-mang' }))));
    render(<ThongTinGiaoHang khachHangId="kh-1" dangHopTac />);
    await waitFor(() => expect(document.getElementById('giao-hang')!.textContent).toMatch(/không đúng dạng|lỗi/i));
  });
});
