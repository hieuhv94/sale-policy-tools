/**
 * @vitest-environment jsdom
 *
 * `0302` — khối *Việc của tôi — Thông tin giao hàng* ở Tổng quan, TÁCH khỏi hộp việc hồ sơ CSBH.
 * Máy chủ chọn việc theo vai trò (`tests/http/giao-hang.test.ts`); ở đây canh chỗ đứng và cách bày.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { ViecGiaoHang, tomTat, type MucViecGh } from '@csbh/web/viec-giao-hang';
import { KHOI_THEO_VAI_TRO } from '@csbh/web/tong-quan';
import { BoDinhTuyen } from '@csbh/web/router';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const json = (b: unknown) => new Response(JSON.stringify(b), { status: 200, headers: { 'content-type': 'application/json' } });
const muc = (over: Partial<MucViecGh> = {}): MucViecGh => ({
  id: 'gh-1',
  customerId: 'kh-1',
  customerCode: 'KH-00123',
  customerName: 'Nhà thuốc Minh Châu',
  diaChi: 'Số 8 Lê Văn Lương',
  tenNguoiNhan: 'Phạm Minh Đức',
  sdtNguoiNhan: '0904556677',
  trangThaiGh: 'CHO_TBP',
  yeuCauId: 'yc-1',
  loai: 'THEM',
  trangThaiYc: 'CHO_TBP',
  guiLuc: '2026-11-15T02:12:00Z',
  tenNguoiNhanMoi: null,
  sdtNguoiNhanMoi: null,
  capNhatLuc: '2026-11-15T02:12:00Z',
  ...over,
});
const mo = (items: MucViecGh[]) => {
  const f = vi.fn(() => Promise.resolve(json({ items, total: items.length })));
  vi.stubGlobal('fetch', f);
  render(
    <BoDinhTuyen>
      <ViecGiaoHang />
    </BoDinhTuyen>,
  );
  return f;
};

describe('`0302` chỗ đứng trên Tổng quan', () => {
  it('ba vai trò có việc (TDV, TBP, Kế toán) có khối, NGAY SAU hộp việc hồ sơ; vai trò khác không', () => {
    for (const v of ['TDV', 'TBP', 'KE_TOAN'] as const) {
      const ds = KHOI_THEO_VAI_TRO[v];
      expect(ds.indexOf('viec-giao-hang'), v).toBe(ds.indexOf('hop-viec') + 1);
    }
    for (const v of ['SALE_ADMIN', 'BAN_LANH_DAO', 'QUAN_TRI'] as const) {
      expect(KHOI_THEO_VAI_TRO[v], v).not.toContain('viec-giao-hang');
    }
  });

  it('hai khối Việc của tôi có tên phân biệt được', async () => {
    const ma = (await import('node:fs')).readFileSync('apps/web/src/pages/TongQuan.tsx', 'utf8');
    expect(ma).toContain('tieuDe="Việc của tôi — Hồ sơ CSBH"');
  });
});

describe('`0302` khối việc thông tin giao hàng', () => {
  it('gọi đúng đường máy chủ, có phân trang', async () => {
    const f = mo([muc()]);
    await waitFor(() => expect(f).toHaveBeenCalled());
    expect(String(f.mock.calls[0]![0])).toMatch(/\/customers\/giao-hang\/viec\?limit=\d+&offset=0/);
  });

  it('mỗi dòng: mã + tên khách, loại yêu cầu, trạng thái, liên kết tới mục #giao-hang của khách', async () => {
    mo([muc(), muc({ id: 'gh-2', trangThaiGh: 'KHONG_DUYET', loai: null, trangThaiYc: null, yeuCauId: null, guiLuc: null })]);
    await waitFor(() => expect(screen.getAllByText('Nhà thuốc Minh Châu')).toHaveLength(2));
    const lien = [...document.querySelectorAll('a.viec-lien')].map((a) => a.getAttribute('href'));
    expect(lien.every((h) => h?.endsWith('/khach-hang/kh-1#giao-hang'))).toBe(true);
    const nhan = [...document.querySelectorAll('.viec-gh .nhan')].map((x) => x.textContent);
    expect(nhan).toEqual(['Chờ TBP duyệt', 'Không duyệt']);
    expect(screen.getAllByText('Thêm mới')).toHaveLength(2);
  });

  it('rỗng thì nói ra, không để khối trống câm', async () => {
    mo([]);
    await waitFor(() => expect(screen.getByText(/Không có thông tin giao hàng nào đang chờ/)).toBeTruthy());
  });

  it('đề xuất SỬA tóm tắt cái đổi; còn lại tóm tắt bằng địa chỉ', () => {
    expect(tomTat(muc({ loai: 'SUA', tenNguoiNhanMoi: 'Đỗ Bảo Ngọc', sdtNguoiNhanMoi: '0987111333' }))).toBe(
      'Đổi người nhận: Đỗ Bảo Ngọc · 0987111333',
    );
    expect(tomTat(muc())).toBe('Số 8 Lê Văn Lương');
    expect(tomTat(muc({ loai: 'XOA' }))).toBe('Số 8 Lê Văn Lương');
  });
});
