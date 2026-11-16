/**
 * @vitest-environment jsdom
 *
 * `0304` — XUẤT EXCEL HAI BƯỚC: chọn cột → xem trước toàn màn hình → tải (thay hộp xem trước 50 dòng của `0283`).
 *
 * Chạy trong jsdom với `fetch` giả: ca nào cũng ghi lại MỌI lượt gọi để khẳng định đúng câu hỏi đi lên máy chủ —
 * bản xem trước hỏi đủ dòng và đúng cột, lượt xuất mang đúng `cot`/`tatCaSanPham` người dùng vừa thấy.
 */
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NutXuatExcel } from '@csbh/web/nut-xuat-excel';
import {
  COT_XUAT,
  KHOA_NHO_COT,
  TAT_CA_COT,
  cuaSo,
  docCotDaNho,
  dongDangXem,
  ghiCotDaNho,
} from '@csbh/web/xuat-excel';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
});

const DONG = [
  { policyId: 'p1', code: 'CSBH-1', status: 'NHAP', customerName: 'Nhà thuốc A', productCode: 'SP-1', productName: 'Sữa Gold', netPrice: '535000', discountRate: '22.00', overThreshold: false },
  { policyId: 'p1', code: 'CSBH-1', status: 'NHAP', customerName: 'Nhà thuốc A', productCode: 'SP-2', productName: 'Bột ăn dặm', netPrice: '89000', discountRate: '8.00', overThreshold: false },
  { policyId: 'p2', code: 'CSBH-2', status: 'DANG_CO_HIEU_LUC', customerName: 'Nhà thuốc B', productCode: 'SP-3', productName: 'Sữa Mom', netPrice: '361000', discountRate: '24.80', overThreshold: true },
];
const XEM = { soHoSo: 2, soHoSoTrongFile: 2, soDong: 3, soDongTrongFile: 3, daCat: false, tran: 20000, dong: DONG };

type Vet = { xemTruoc: string[]; thanXuat: Record<string, unknown>[]; dem: string[] };
const chan = (xem: Record<string, unknown> = XEM, viecXong = true): Vet => {
  const vet: Vet = { xemTruoc: [], thanXuat: [], dem: [] };
  vi.stubGlobal(
    'fetch',
    vi.fn((duong: unknown, tuyChon?: { body?: string }) => {
      const d = String(duong);
      if (d.includes('/reports/policies/count')) {
        vet.dem.push(d);
        return Promise.resolve(json({ total: 128 }));
      }
      if (d.includes('/reports/exports/preview')) {
        vet.xemTruoc.push(d);
        return Promise.resolve(json(xem));
      }
      if (d.includes('/reports/exports') && tuyChon?.body !== undefined) {
        vet.thanXuat.push(JSON.parse(tuyChon.body));
        return Promise.resolve(json({ jobId: 'j1', status: 'CHO_XU_LY', rowCount: null, downloadUrl: null }));
      }
      if (d.endsWith('/file')) return Promise.resolve(new Response('xlsx'));
      return Promise.resolve(
        json(
          viecXong
            ? { jobId: 'j1', status: 'XONG', rowCount: 3, downloadUrl: '/reports/exports/j1/file' }
            : { jobId: 'j1', status: 'DANG_CHAY', rowCount: null, downloadUrl: null },
        ),
      );
    }),
  );
  return vet;
};

const moBuoc1 = async (boLoc: Record<string, string> = {}) => {
  const nguoi = userEvent.setup();
  render(<NutXuatExcel boLoc={boLoc} />);
  await nguoi.click(screen.getByRole('button', { name: 'Xuất Excel' }));
  await screen.findByRole('dialog', { name: 'Xuất Excel — chọn cột' });
  return nguoi;
};
const sangBuoc2 = async (nguoi: ReturnType<typeof userEvent.setup>) => {
  await nguoi.click(screen.getByRole('button', { name: /^Xem trước \(\d+ cột\)$/ }));
  await screen.findByRole('dialog', { name: 'Xuất Excel — xem trước' });
  await screen.findByRole('region', { name: 'Bản xem trước file Excel' });
};
const o = (nhan: string) =>
  screen.getByRole('checkbox', { name: new RegExp(`^${nhan.replace(/[()]/g, '\\$&')}`) }) as HTMLInputElement;

// ---------------------------------------------------------------------------------------------------------------

describe('`0304` bước 1 — hộp chọn cột', () => {
  it('bấm Xuất Excel KHÔNG tải và KHÔNG hỏi bản xem trước — chỉ mở hộp chọn cột', async () => {
    const vet = chan();
    await moBuoc1({ status: 'NHAP' });
    expect(vet.xemTruoc).toHaveLength(0);
    expect(vet.thanXuat).toHaveLength(0);
    // Con số hồ sơ khớp bộ lọc, hỏi theo ĐÚNG bộ lọc.
    expect(await screen.findByText('128')).toBeDefined();
    expect(vet.dem[0]).toContain('status=NHAP');
  });

  it('hai nhóm, đủ 23 cột theo thứ tự file; lần đầu tích ĐỦ', async () => {
    chan();
    await moBuoc1();
    const hop = screen.getByRole('dialog');
    expect(within(hop).getByRole('group', { name: 'Thông tin hồ sơ' })).toBeDefined();
    expect(within(hop).getByRole('group', { name: 'Dòng sản phẩm' })).toBeDefined();
    const nhan = [...hop.querySelectorAll('.luoi-cot-xuat input')].map((x) => x.id.replace('cot-xuat-', ''));
    // Trong từng nhóm, thứ tự là thứ tự file.
    const theoNhom = [...COT_XUAT.filter((c) => c.nhom === 'ho-so'), ...COT_XUAT.filter((c) => c.nhom === 'san-pham')].map((c) => c.khoa);
    expect(nhan).toEqual(theoNhom);
    expect([...hop.querySelectorAll<HTMLInputElement>('.luoi-cot-xuat input')].every((x) => x.checked)).toBe(true);
    expect(screen.getByRole('button', { name: 'Xem trước (23 cột)' })).toBeDefined();
  });

  it('Mã hồ sơ và Tên sản phẩm LUÔN CÓ: tích sẵn, không bỏ được, có nhãn chữ "luôn có"', async () => {
    chan();
    await moBuoc1();
    for (const t of ['Mã hồ sơ', 'Tên sản phẩm']) {
      expect(o(t).checked).toBe(true);
      expect(o(t).disabled).toBe(true);
      expect(o(t).closest('label')!.textContent).toContain('luôn có');
    }
    // Mọi ô khác bỏ được.
    expect(o('Mã sản phẩm').disabled).toBe(false);
  });

  it('bỏ cả nhóm vẫn giữ cột luôn có; chọn cả nhóm bật lại đủ', async () => {
    chan();
    const nguoi = await moBuoc1();
    const nhomSp = screen.getByRole('group', { name: 'Dòng sản phẩm' });
    await nguoi.click(within(nhomSp).getByRole('button', { name: 'Bỏ cả nhóm' }));
    expect(o('Tên sản phẩm').checked).toBe(true);
    expect(o('Giá thu về').checked).toBe(false);
    expect(within(nhomSp).getByText('1/10')).toBeDefined();
    expect(screen.getByRole('button', { name: 'Xem trước (14 cột)' })).toBeDefined();
    await nguoi.click(within(nhomSp).getByRole('button', { name: 'Chọn cả nhóm' }));
    expect(o('Giá thu về').checked).toBe(true);
    expect(screen.getByRole('button', { name: 'Xem trước (23 cột)' })).toBeDefined();
  });

  it('NHỚ lần chọn trước: lần mở sau thấy lại đúng bộ cột đã xem', async () => {
    const vet = chan();
    const nguoi = await moBuoc1();
    await nguoi.click(o('Mã số thuế'));
    await nguoi.click(o('Ngưỡng (%)'));
    await sangBuoc2(nguoi);
    expect(JSON.parse(localStorage.getItem(KHOA_NHO_COT)!)).not.toContain('taxId');
    cleanup();
    await moBuoc1();
    expect(o('Mã số thuế').checked).toBe(false);
    expect(o('Ngưỡng (%)').checked).toBe(false);
    expect(o('Giá thu về').checked).toBe(true);
    expect(vet.xemTruoc).toHaveLength(1);
  });

  it('Huỷ thì đóng, không lưu lựa chọn, không gọi gì thêm', async () => {
    const vet = chan();
    const nguoi = await moBuoc1();
    await nguoi.click(o('Mã số thuế'));
    await nguoi.click(screen.getByRole('button', { name: 'Huỷ' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(localStorage.getItem(KHOA_NHO_COT)).toBeNull();
    expect(vet.xemTruoc).toHaveLength(0);
  });

  it('ô "Thêm mọi sản phẩm" ở bước 1: tắt khi không có tiêu chí sản phẩm, kèm câu nói vì sao', async () => {
    chan();
    await moBuoc1({ status: 'NHAP' });
    const tich = screen.getByRole('checkbox', { name: /Thêm mọi sản phẩm trong CSBH/ }) as HTMLInputElement;
    expect(tich.disabled).toBe(true);
    expect(screen.getByText(/không có tiêu chí về sản phẩm/)).toBeDefined();
  });
});

// ---------------------------------------------------------------------------------------------------------------

describe('`0304` bước 2 — xem trước toàn màn hình', () => {
  it('hỏi ĐỦ dòng (limit = trần) và ĐÚNG các cột đã chọn, theo thứ tự file', async () => {
    const vet = chan();
    const nguoi = await moBuoc1({ productGroupCode: 'SUA' });
    await nguoi.click(o('Mã số thuế'));
    await sangBuoc2(nguoi);
    const q = new URL(vet.xemTruoc[0]!, 'http://x').searchParams;
    expect(q.get('limit')).toBe('20000');
    expect(q.get('productGroupCode')).toBe('SUA');
    expect(q.get('cot')!.split(',')).toEqual(TAT_CA_COT.filter((k) => k !== 'taxId'));
    expect(q.has('tatCaSanPham')).toBe(false);
  });

  it('phủ kín màn hình; tiêu đề cột = các cột đã chọn, đúng thứ tự file, cộng cột số thứ tự', async () => {
    chan();
    const nguoi = await moBuoc1();
    for (const n of ['Thông tin hồ sơ', 'Dòng sản phẩm']) {
      await nguoi.click(within(screen.getByRole('group', { name: n })).getByRole('button', { name: 'Bỏ cả nhóm' }));
    }
    await nguoi.click(o('Trạng thái'));
    await nguoi.click(o('Giá thu về'));
    await sangBuoc2(nguoi);
    expect(screen.getByRole('dialog').className).toContain('hop-thoai-toan-man');
    const th = [...document.querySelectorAll('.bang-xuat-toan thead th')].map((x) => x.textContent);
    expect(th).toEqual(['#', 'Mã hồ sơ', 'Trạng thái', 'Tên sản phẩm', 'Giá thu về']);
  });

  it('ô viết như file: trạng thái là CHỮ, tiền có dấu chấm, chiết khấu vượt ngưỡng tô đỏ', async () => {
    chan();
    await sangBuoc2(await moBuoc1());
    expect(screen.getByText('Đang có hiệu lực')).toBeDefined();
    expect(screen.queryByText('DANG_CO_HIEU_LUC')).toBeNull();
    expect(screen.getByText('535.000')).toBeDefined();
    const vuot = screen.getByText(/24,8/);
    expect(vuot.className).toContain('vuot');
    expect(screen.getByText(/^22/).className).not.toContain('vuot');
  });

  it('đầu màn hình nói số hồ sơ · số dòng · số cột', async () => {
    chan();
    await sangBuoc2(await moBuoc1());
    expect(document.querySelector('.xuat-toan .xuat-tong')!.textContent).toMatch(/2 hồ sơ · 3 dòng\s+sản phẩm · 23 cột/);
    expect(screen.getByRole('button', { name: 'Tải file Excel (3 dòng)' })).toBeDefined();
  });

  it('Tải: lượt xuất mang đúng bộ lọc + `cot` đang thấy; xong thì tự tải file', async () => {
    const vet = chan();
    const nguoi = await moBuoc1({ productGroupCode: 'SUA' });
    await nguoi.click(o('Mã số thuế'));
    await sangBuoc2(nguoi);
    await nguoi.click(screen.getByRole('button', { name: /Tải file Excel/ }));
    await waitFor(() => expect(vet.thanXuat).toHaveLength(1));
    expect(vet.thanXuat[0]).toEqual({ productGroupCode: 'SUA', cot: TAT_CA_COT.filter((k) => k !== 'taxId') });
    expect(await screen.findByRole('button', { name: /Đã dựng xong/ }, { timeout: 3000 })).toBeDefined();
  });

  it('TÍCH "mọi sản phẩm" ở bước 1: bản xem trước và lượt xuất cùng mang cờ', async () => {
    const vet = chan();
    const nguoi = await moBuoc1({ productGroupCode: 'SUA' });
    await nguoi.click(screen.getByRole('checkbox', { name: /Thêm mọi sản phẩm trong CSBH/ }));
    await sangBuoc2(nguoi);
    expect(vet.xemTruoc[0]).toContain('tatCaSanPham=1');
    await nguoi.click(screen.getByRole('button', { name: /Tải file Excel/ }));
    await waitFor(() => expect(vet.thanXuat).toHaveLength(1));
    expect(vet.thanXuat[0]).toHaveProperty('tatCaSanPham', true);
  });

  it('đang dựng: nút khoá, nói GIỮ MÀN HÌNH MỞ — không hứa dựng tiếp khi đóng', async () => {
    chan(XEM, false);
    const nguoi = await moBuoc1();
    await sangBuoc2(nguoi);
    await nguoi.click(screen.getByRole('button', { name: /Tải file Excel/ }));
    const bao = await screen.findByText(/Giữ màn hình này mở, file sẽ tự tải xuống khi xong/);
    expect(bao).toBeDefined();
    expect((screen.getByRole('button', { name: 'Đang dựng file…' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: 'Chọn lại cột' }) as HTMLButtonElement).disabled).toBe(true);
    const nguon = readFileSync('apps/web/src/components/NutXuatExcel.tsx', 'utf8');
    expect(nguon, 'câu hứa cũ đã quay lại').not.toMatch(/file vẫn được dựng tiếp/);
  });

  it('Chọn lại cột: về bước 1 GIỮ lựa chọn; đổi cột rồi xem lại thì hỏi lại với cột mới', async () => {
    const vet = chan();
    const nguoi = await moBuoc1();
    await nguoi.click(o('Mã số thuế'));
    await sangBuoc2(nguoi);
    await nguoi.click(screen.getByRole('button', { name: 'Chọn lại cột' }));
    await screen.findByRole('dialog', { name: 'Xuất Excel — chọn cột' });
    expect(o('Mã số thuế').checked).toBe(false);
    await nguoi.click(o('Phiên bản'));
    await sangBuoc2(nguoi);
    expect(vet.xemTruoc).toHaveLength(2);
    expect(new URL(vet.xemTruoc[1]!, 'http://x').searchParams.get('cot')).not.toContain('versionNo');
  });

  it('QUÁ TRẦN: nói tổng thật, bản xem trước và file chỉ 20.000 dòng đầu, nút tải VẪN bấm được', async () => {
    chan({ ...XEM, soDong: 23518, soDongTrongFile: 20000, soHoSo: 2140, soHoSoTrongFile: 1820, daCat: true });
    await sangBuoc2(await moBuoc1());
    const bao = screen.getByRole('alert');
    expect(bao.textContent).toMatch(/Bộ lọc ra 23\.518 dòng, vượt trần 20\.000 dòng/);
    expect(bao.textContent).toMatch(/chỉ gồm 20\.000 dòng đầu/);
    expect(document.querySelector('.xuat-toan .xuat-tong')!.textContent).toMatch(/1\.820 hồ sơ · 20\.000 dòng/);
    const nut = screen.getByRole('button', { name: 'Tải file Excel (20.000 dòng)' }) as HTMLButtonElement;
    expect(nut.disabled).toBe(false);
  });

  it('không hồ sơ nào: nói ra, không bảng, nút tải khoá', async () => {
    chan({ ...XEM, soHoSo: 0, soHoSoTrongFile: 0, soDong: 0, soDongTrongFile: 0, dong: [] });
    const nguoi = await moBuoc1({ status: 'DA_XOA' });
    await nguoi.click(screen.getByRole('button', { name: /^Xem trước/ }));
    expect(await screen.findByText(/Không có hồ sơ nào khớp bộ lọc/)).toBeDefined();
    expect(screen.queryByRole('table')).toBeNull();
    expect((screen.getByRole('button', { name: 'Tải file Excel' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('bản xem trước hỏng thì có nút Thử lại', async () => {
    vi.stubGlobal('fetch', vi.fn((d: unknown) =>
      Promise.resolve(String(d).includes('count') ? json({ total: 1 }) : json({ code: 'INTERNAL' }, 500)),
    ));
    const nguoi = await moBuoc1();
    await nguoi.click(screen.getByRole('button', { name: /^Xem trước/ }));
    expect(await screen.findByRole('button', { name: /Thử lại/ })).toBeDefined();
  });

  it('CHỈ VẼ phần nhìn thấy: 5.000 dòng thì DOM chỉ có vài chục hàng, thanh cuộn vẫn đủ dài', async () => {
    const nhieu = Array.from({ length: 5000 }, (_, i) => ({ ...DONG[0], productName: `SP ${i + 1}` }));
    chan({ ...XEM, soDong: 5000, soDongTrongFile: 5000, dong: nhieu });
    await sangBuoc2(await moBuoc1());
    const hang = document.querySelectorAll('.bang-xuat-toan tbody tr:not(.dem-cuon)');
    expect(hang.length).toBeLessThan(60);
    expect(hang.length).toBeGreaterThan(0);
    const dem = document.querySelector<HTMLElement>('.bang-xuat-toan tbody tr.dem-cuon');
    expect(dem, 'hàng đệm cuối giữ chiều dài thanh cuộn').not.toBeNull();
    // Cuộn tới giữa: dòng 2.500 có mặt, dòng 1 thì không.
    const khung = document.querySelector<HTMLElement>('.bang-xuat-toan')!;
    Object.defineProperty(khung, 'clientHeight', { value: 680, configurable: true });
    await act(async () => {
      khung.scrollTop = 2499 * 34;
      fireEvent.scroll(khung);
    });
    expect(screen.getByText('SP 2500')).toBeDefined();
    expect(screen.queryByText('SP 1')).toBeNull();
    expect(document.querySelector('.xuat-toan-chan')!.textContent).toMatch(/Đang xem dòng 2\.500–2\.519 \/ 5\.000/);
  });

  it('cuộn ngang KHÔNG khoá cột nào (chốt 16/11) — chỉ tiêu đề đứng yên khi cuộn dọc', () => {
    const css = readFileSync('apps/web/src/styles/app.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const khoi = [...css.matchAll(/([^{}]*\.bang-xuat-toan[^{}]*)\{([^}]*)\}/g)];
    expect(khoi.length).toBeGreaterThan(0);
    for (const [, chon, than] of khoi) {
      if (/sticky/.test(than!)) {
        expect(chon, 'chỉ `thead th` được dính').toMatch(/thead th/);
        expect(than, 'dính theo chiều dọc, không theo `left`').not.toMatch(/\bleft\s*:/);
      }
    }
    // Hàng cao cố định — phép tính cửa sổ dòng dựa vào nó.
    expect(css).toMatch(/\.bang-xuat-toan tbody tr\s*\{\s*height:\s*34px/);
  });

  it('tải file đi qua `taiVe`, KHÔNG phải một thẻ neo trỏ vào API', () => {
    const nguon = readFileSync('apps/web/src/components/NutXuatExcel.tsx', 'utf8');
    expect(nguon).toContain('taiVe(');
    expect(nguon).not.toMatch(/href=\{`?\$\{GOC_API\}/);
  });
});

// ---------------------------------------------------------------------------------------------------------------

describe('`0304` phần thuần', () => {
  it('nhớ cột: lần đầu đủ; dữ liệu hỏng/khoá lạ/bị chặn thì rơi về đủ hoặc lọc sạch', () => {
    expect(docCotDaNho()).toEqual([...TAT_CA_COT]);
    localStorage.setItem(KHOA_NHO_COT, 'không phải json');
    expect(docCotDaNho()).toEqual([...TAT_CA_COT]);
    localStorage.setItem(KHOA_NHO_COT, JSON.stringify({ a: 1 }));
    expect(docCotDaNho()).toEqual([...TAT_CA_COT]);
    localStorage.setItem(KHOA_NHO_COT, JSON.stringify(['taxId', 'cotDaGo']));
    expect(docCotDaNho()).toEqual(['code', 'taxId', 'productName']);
    const chet = { getItem: () => { throw new Error('SecurityError'); }, setItem: () => { throw new Error('QuotaExceeded'); } };
    expect(docCotDaNho(chet)).toEqual([...TAT_CA_COT]);
    expect(() => ghiCotDaNho(['code'], chet)).not.toThrow();
  });

  it.each([
    [0, 680, 34, 5000, { dau: 0, cuoi: 32 }],
    [34 * 100, 680, 34, 5000, { dau: 88, cuoi: 132 }],
    [34 * 4990, 680, 34, 5000, { dau: 4978, cuoi: 5000 }],
    [0, 0, 34, 3, { dau: 0, cuoi: 3 }],
    [0, 680, 34, 0, { dau: 0, cuoi: 0 }],
  ])('cửa sổ dòng cuộn %i, khung %i → %o', (doc, cao, h, tong, ra) => {
    expect(cuaSo(doc, cao, h, tong)).toEqual(ra);
  });

  it('dòng đang xem: đầu, giữa, cuối, rỗng', () => {
    expect(dongDangXem(0, 680, 34, 5000)).toEqual({ tu: 1, den: 20 });
    expect(dongDangXem(34 * 4990, 680, 34, 5000)).toEqual({ tu: 4991, den: 5000 });
    expect(dongDangXem(0, 680, 34, 3)).toEqual({ tu: 1, den: 3 });
    expect(dongDangXem(0, 680, 34, 0)).toEqual({ tu: 0, den: 0 });
  });
});
