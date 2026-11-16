/**
 * `0304` — XUẤT EXCEL CHỌN CỘT: đối chiếu giao diện ↔ máy chủ, và phép chuẩn hoá danh sách cột.
 *
 * Tệp thuần: không dựng ứng dụng, không chạm CSDL (cùng lối `tieu-de-cot.test.ts`).
 *
 * Gói giao diện chép danh sách cột (`COT_XUAT`) vì nó không được phụ thuộc mã service. Bản chép chỉ đúng chừng
 * nào có một ca giữ nó khỏi trôi: tên trên ô tích phải là TÊN CỘT người dùng sẽ thấy trong file, và thứ tự trong
 * hộp chọn phải là thứ tự file — người dùng tích theo thứ tự ấy và mong thấy cùng thứ tự ở bản xem trước.
 */
import { describe, expect, it } from 'vitest';
import ExcelJS from 'exceljs';
import { STATUSES } from '@csbh/domain-policy';
import {
  buildSheet,
  chuanCot,
  COLUMNS,
  COT_LUON_CO,
  EXPORT_MAX_ROWS,
  NHAN_TRANG_THAI_FILE,
} from '@csbh/reporting/testing';
import { COT_LUON_CO as COT_LUON_CO_WEB, COT_XUAT, TRAN_DONG, chuanTapCot } from '@csbh/web/xuat-excel';
import { NHAN_TRANG_THAI } from '@csbh/web/format';

describe('`0304` danh sách cột: giao diện khớp máy chủ từng vị trí', () => {
  it('cùng khoá, cùng THỨ TỰ, cùng tên cột', () => {
    expect(COT_XUAT.map((c) => c.khoa)).toEqual(COLUMNS.map((c) => c.key));
    expect(COT_XUAT.map((c) => c.nhan)).toEqual(COLUMNS.map((c) => c.header));
  });

  it('hai cột luôn có là CÙNG hai cột ở hai bên, và là Mã hồ sơ + Tên sản phẩm (chốt 16/11)', () => {
    expect([...COT_LUON_CO_WEB]).toEqual([...COT_LUON_CO]);
    expect([...COT_LUON_CO]).toEqual(['code', 'productName']);
  });

  it('trần dòng ở giao diện = trần của máy chủ', () => {
    expect(TRAN_DONG).toBe(EXPORT_MAX_ROWS);
    expect(EXPORT_MAX_ROWS).toBe(20_000);
  });

  it('nhãn trạng thái trong FILE = nhãn trên màn hình, và phủ đủ mọi trạng thái', () => {
    expect(NHAN_TRANG_THAI_FILE).toEqual(NHAN_TRANG_THAI);
    expect(Object.keys(NHAN_TRANG_THAI_FILE).sort()).toEqual([...STATUSES].sort());
  });

  it('hai nhóm của hộp chọn: 13 cột hồ sơ, 10 cột dòng sản phẩm', () => {
    expect(COT_XUAT.filter((c) => c.nhom === 'ho-so')).toHaveLength(13);
    expect(COT_XUAT.filter((c) => c.nhom === 'san-pham')).toHaveLength(10);
  });
});

describe('`0304` chuẩn hoá danh sách cột — máy chủ (`chuanCot`) và giao diện (`chuanTapCot`)', () => {
  const tatCa = COLUMNS.map((c) => c.key);

  it('không gửi gì là ĐỦ cột — lời gọi cũ giữ nguyên file', () => {
    expect(chuanCot(undefined)).toEqual(tatCa);
    expect(chuanCot(null)).toEqual(tatCa);
  });

  it.each<[string, unknown, string[]]>([
    ['xếp theo thứ tự FILE, không theo thứ tự gửi', ['netPrice', 'taxId'], ['code', 'taxId', 'productName', 'netPrice']],
    ['thêm lại hai cột luôn có', ['province'], ['code', 'productName', 'province']],
    ['mảng rỗng = chỉ hai cột luôn có', [], ['code', 'productName']],
    ['chuỗi query cách dấu phẩy, có khoảng trắng và ô rỗng', ' status, ,groupCode ', ['code', 'status', 'productName', 'groupCode']],
    ['trùng khoá thì một lần', ['status', 'status'], ['code', 'status', 'productName']],
  ])('%s', (_ten, vao, ra) => {
    expect(chuanCot(vao)).toEqual(ra);
    // Giao diện cho cùng câu trả lời với mọi tập khoá hợp lệ.
    const ds = Array.isArray(vao) ? (vao as string[]) : String(vao).split(',').map((x) => x.trim());
    expect(chuanTapCot(ds)).toEqual(ra);
  });

  it.each<[string, unknown]>([
    ['khoá lạ', ['khongCo']],
    ['cờ máy có trong SELECT mà không phải cột file', ['sapQuaHan']],
    ['phần tử không phải chuỗi', ['code', 3]],
    ['không phải mảng cũng không phải chuỗi', { code: true }],
  ])('máy chủ NÉM với %s — không lặng lẽ bỏ', (_ten, vao) => {
    expect(() => chuanCot(vao)).toThrow();
  });

  it('giao diện BỎ khoá lạ (bộ nhớ trình duyệt của bản cũ) thay vì ném', () => {
    expect(chuanTapCot(['khongCo', 'taxId'])).toEqual(['code', 'taxId', 'productName']);
  });
});

describe('`0304` dựng file theo cột đã chọn', () => {
  const dong = {
    code: 'CSBH-1',
    status: 'DANG_CO_HIEU_LUC',
    customerName: 'Nhà thuốc A',
    productName: 'Sữa Gold',
    netPrice: '535000',
    discountRate: '22.00',
    overThreshold: true,
  };
  const doc = async (buf: Buffer) => {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buf as unknown as ArrayBuffer);
    return wb.worksheets[0]!;
  };

  it('tiêu đề đúng các cột đã chọn, định dạng đi theo CỘT ĐÃ CHỌN chứ không theo vị trí gốc', async () => {
    const ws = await doc(await buildSheet([dong], chuanCot(['discountRate', 'netPrice', 'status'])));
    expect((ws.getRow(1).values as unknown[]).slice(1)).toEqual([
      'Mã hồ sơ',
      'Trạng thái',
      'Tên sản phẩm',
      'Giá thu về',
      'Chiết khấu (%)',
    ]);
    expect(ws.getColumn(4).numFmt).toBe('#,##0');
    expect(ws.getColumn(5).numFmt).toBe('0.00');
    expect(ws.getRow(2).getCell(4).value).toBe(535000);
    expect(ws.getRow(2).getCell(5).value).toBe(22);
  });

  it('trạng thái ghi CHỮ tiếng Việt, không mã máy', async () => {
    const ws = await doc(await buildSheet([dong], chuanCot(['status'])));
    expect(ws.getRow(2).getCell(2).value).toBe('Đang có hiệu lực');
  });

  it('không truyền cột thì đủ cột như trước', async () => {
    const ws = await doc(await buildSheet([dong]));
    expect((ws.getRow(1).values as unknown[]).slice(1)).toEqual(COLUMNS.map((c) => c.header));
  });
});
