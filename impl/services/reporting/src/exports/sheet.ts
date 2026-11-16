/**
 * Dựng file Excel danh sách hồ sơ (RPT-07).
 *
 * BA ĐIỀU DỄ LÀM SAI, và cả ba đều không lộ ra khi mở file bằng mắt:
 *
 *   1. **Tiền phải là SỐ, không phải chuỗi.** Ghi "1.234.567 đ" thì file mở ra
 *      đẹp nhưng không cộng được, không lọc được ">1 triệu", không vẽ được biểu
 *      đồ — tức là hỏng đúng thứ người ta xuất Excel để làm. Ghi số rồi đặt
 *      `numFmt` thì vừa đọc ra có dấu phân cách, vừa tính được.
 *   2. **Ngày phải là Date, không phải chuỗi.** Cùng lý do, cộng thêm một lý do
 *      riêng: chuỗi "07/08/2026" sắp xếp theo thứ tự chữ cái, nên tháng 12 nằm
 *      trước tháng 2.
 *   3. **Thứ tự cột phải cố định.** Người dùng dựng công thức tham chiếu cột E;
 *      chèn một cột vào giữa ở bản sau là làm hỏng file của họ trong im lặng.
 *      Danh sách dưới đây là hợp đồng, không phải chi tiết cài đặt.
 *
 *      `0081` GỠ hai cột ở GIỮA, và đó là một lần phá hợp đồng có chủ ý: mọi
 *      cột sau chúng dịch sang trái hai ô. Chấp nhận vì `0080` vừa đổi hẳn ý
 *      nghĩa của một dòng — từ một hồ sơ thành một mặt hàng — nên file cũ và
 *      file mới vốn đã không dùng chung công thức được nữa. Gộp hai lần phá vào
 *      cùng một đợt tốt hơn là rải ra hai lần.
 */
import ExcelJS from 'exceljs';

type Col = {
  header: string;
  key: string;
  width: number;
  kind?: 'money' | 'date' | 'datetime' | 'rate' | 'list' | 'co-khong' | 'trang-thai';
};

/** THỨ TỰ CỘT — hợp đồng với người dùng, chỉ được thêm vào CUỐI. */
export const COLUMNS: Col[] = [
  { header: 'Mã hồ sơ', key: 'code', width: 18 },
  { header: 'Phiên bản', key: 'versionNo', width: 10 },
  { header: 'Trạng thái', key: 'status', width: 22, kind: 'trang-thai' },
  { header: 'Mã khách hàng', key: 'customerCode', width: 16 },
  { header: 'Tên khách hàng', key: 'customerName', width: 30 },
  { header: 'Địa chỉ đăng ký', key: 'registeredAddress', width: 36 },
  { header: 'Mã số thuế', key: 'taxId', width: 16 },
  { header: 'Ngày áp dụng', key: 'appliedDate', width: 14, kind: 'date' },
  { header: 'Thời gian duyệt', key: 'approvedAt', width: 18, kind: 'datetime' },
  { header: 'Người đề nghị', key: 'requesterName', width: 24 },
  { header: 'TDV phụ trách', key: 'tdvName', width: 24 },
  /*
   * *Số dòng sản phẩm* và *Tổng giá thu về* ĐÃ GỠ (`0081`).
   *
   * Từ `0080` mỗi dòng bảng tính là một mặt hàng, nên hai con số của CẢ HỒ SƠ
   * lặp lại y nguyên trên mọi dòng của hồ sơ ấy — và cộng cả cột là cộng thừa
   * gấp mấy lần. `0080` phải viết hẳn một đoạn chú thích cảnh báo chuyện đó;
   * gỡ hai cột đi thì cái bẫy biến mất, không cần cảnh báo nữa.
   *
   * Không mất dữ liệu nào: số dòng là số dòng của hồ sơ trong file, còn tổng
   * giá thu về là tổng cột *Giá thu về* — Excel cộng hộ, chính xác hơn và không
   * nhân đôi.
   *
   * *Nhóm sản phẩm* và *Chiết khấu cao nhất (%)* ĐÃ GỠ (`0279`).
   *
   * Cũng là con số của CẢ HỒ SƠ (tập nhóm của mọi dòng · phép MAX trên mọi dòng)
   * lặp lại trên từng dòng sản phẩm. Phép MAX không bị cộng thừa như hai cột của
   * `0081` — lý do giữ nó ở đó — nhưng nó VẪN thừa: khối dòng đã có *Nhóm SP* và
   * *Chiết khấu (%)* của riêng từng dòng, và cột *Nhóm sản phẩm* liệt kê nhóm của
   * mọi dòng ngay cạnh một dòng chỉ thuộc một nhóm thì đọc như nhóm của dòng ấy.
   * Cột `max_discount` / `product_group_codes` ở `rpt.policy_row` GIỮ — bộ lọc và
   * danh sách hồ sơ vẫn dùng.
   */
  { header: 'Ngày tạo', key: 'createdAt', width: 18, kind: 'datetime' },
  /*
   * KHỐI DÒNG SẢN PHẨM (`0080`) — mỗi sản phẩm một DÒNG riêng.
   *
   * `0078` gộp tên các mặt hàng vào một ô. Đọc được, nhưng không lọc được, không
   * cộng được, không dựng được pivot — mà đó mới là việc người ta xuất Excel để
   * làm. Nay mỗi dòng của bảng tính là MỘT dòng sản phẩm của MỘT hồ sơ, và các
   * cột hồ sơ ở trên lặp lại trên mỗi dòng.
   *
   * Cả khối ĐỨNG CUỐI, sau mọi cột của hồ sơ.
   */
  { header: 'Mã sản phẩm', key: 'productCode', width: 16 },
  { header: 'Tên sản phẩm', key: 'productName', width: 40 },
  { header: 'Nhóm SP', key: 'groupCode', width: 16 },
  { header: 'Giá bán Công ty', key: 'companyPrice', width: 16, kind: 'money' },
  { header: 'Giá bán buôn', key: 'wholesalePrice', width: 16, kind: 'money' },
  { header: 'CPBH', key: 'cpbhTotal', width: 14, kind: 'money' },
  { header: 'Giá thu về', key: 'netPrice', width: 16, kind: 'money' },
  { header: 'Chiết khấu (%)', key: 'discountRate', width: 16, kind: 'rate' },
  { header: 'Ngưỡng (%)', key: 'threshold', width: 12, kind: 'rate' },
  { header: 'Vượt ngưỡng', key: 'overThreshold', width: 12, kind: 'co-khong' },
  /*
   * Tỉnh/Thành phố của địa chỉ đăng ký (`0295`) — cột của HỒ SƠ mà đứng sau khối dòng sản phẩm.
   *
   * Chỗ tự nhiên của nó là ngay sau *Địa chỉ đăng ký*, và đó đúng là chỗ hợp đồng ở đầu tệp cấm: chèn vào
   * đó là dịch mười bảy cột sau sang phải một ô, công thức người dùng trỏ vào cột H trở đi lặng lẽ đọc sai
   * cột. `0081` phá hợp đồng một lần vì ý nghĩa của DÒNG đổi; ở đây không có gì như thế để phá.
   */
  { header: 'Tỉnh/Thành phố', key: 'province', width: 18 },
];

/**
 * Nhãn trạng thái trong file (`0304`). Tới `0303` file ghi thẳng MÃ MÁY (`DANG_CO_HIEU_LUC`) — lộ ra khi bản xem
 * trước bắt đầu bày đúng những gì file có, vì màn hình không được bày mã máy. Bản chép của
 * `NHAN_TRANG_THAI` ở `apps/web/src/lib/format.ts` (`reporting` không phụ thuộc gói giao diện); có ca đối chiếu
 * hai bản và đối chiếu với `STATUSES` ở `tests/http/xuat-excel-cot.test.ts`.
 */
export const NHAN_TRANG_THAI_FILE: Record<string, string> = {
  NHAP: 'Nháp',
  CHO_TBP_DUYET: 'Chờ TBP duyệt',
  CHO_KT_L1: 'Chờ KT duyệt L1',
  SA_DANG_XU_LY: 'Sale Admin đang xử lý',
  SA_SUA_BAN_CUNG: 'Sale Admin sửa bản cứng',
  CHO_KT_L2: 'KT duyệt bản cứng',
  DANG_CO_HIEU_LUC: 'Đang có hiệu lực',
  HET_HIEU_LUC: 'Hết hiệu lực',
  YEU_CAU_CHINH_SUA: 'Yêu cầu chỉnh sửa',
  QUA_HAN_DUYET: 'Quá hạn duyệt',
  DA_XOA: 'Đã xoá',
};

const MONEY_FMT = '#,##0';
const RATE_FMT = '0.00';
const DATE_FMT = 'dd/mm/yyyy';
const DATETIME_FMT = 'dd/mm/yyyy hh:mm';

const asDate = (v: unknown): Date | null => {
  if (v instanceof Date) return v;
  if (typeof v === 'string' && v) {
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
};

/**
 * NGƯỜI DÙNG CHỌN CỘT (`0304`, chốt 16/11/2026) — file chỉ có những cột đã tích.
 *
 * Đây là lần thứ hai hợp đồng *"thứ tự cột cố định"* ở đầu tệp bị nới, và nới có chủ ý (khách hàng chấp nhận
 * khi được nêu): bỏ bớt cột thì các cột sau DỒN SANG TRÁI, công thức trỏ theo vị trí cột lệch. Phần CÒN GIỮ của
 * hợp đồng là THỨ TỰ: các cột đã chọn luôn đứng theo thứ tự của `COLUMNS`, không theo thứ tự người gọi gửi lên —
 * hai lượt tích cùng một tập cột ra hai file giống hệt nhau.
 *
 * Hai cột LUÔN CÓ: *Mã hồ sơ* (không có nó thì dòng không truy về được hồ sơ nào) và *Tên sản phẩm* (mỗi dòng
 * là một mặt hàng — `0080`). Người gọi bỏ chúng ra thì chúng vẫn được thêm lại, không báo lỗi: giao diện khoá
 * hai ô ấy, nên tới được đây thiếu chúng chỉ là một lời gọi cũ hoặc gõ tay.
 */
export const COT_LUON_CO: readonly string[] = ['code', 'productName'];

export class CotKhongHopLe extends Error {
  constructor(readonly khoa: string) {
    super(`cột không có: ${khoa}`);
  }
}

/**
 * Chuẩn hoá danh sách cột người gọi gửi lên. `undefined` (không gửi gì) là ĐỦ cột — đường cũ và mọi lời gọi
 * không biết tới việc chọn cột giữ nguyên file. Nhận mảng (thân JSON) hoặc chuỗi cách nhau bằng dấu phẩy (query).
 * Khoá lạ thì NÉM, không lặng lẽ bỏ: một khoá gõ sai mà bị bỏ qua là người dùng nhận một file thiếu cột họ đã tích.
 */
export function chuanCot(v: unknown): string[] {
  if (v === undefined || v === null) return COLUMNS.map((c) => c.key);
  const ds = Array.isArray(v) ? v : typeof v === 'string' ? v.split(',') : null;
  if (ds === null) throw new CotKhongHopLe(String(v));
  const tap = new Set<string>(COT_LUON_CO);
  for (const x of ds) {
    if (typeof x !== 'string') throw new CotKhongHopLe(String(x));
    const k = x.trim();
    if (k === '') continue;
    if (!COLUMNS.some((c) => c.key === k)) throw new CotKhongHopLe(k);
    tap.add(k);
  }
  return COLUMNS.filter((c) => tap.has(c.key)).map((c) => c.key);
}

export async function buildSheet(
  rows: Record<string, unknown>[],
  cot: readonly string[] = COLUMNS.map((c) => c.key),
): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'CSBH Nutricare';
  wb.created = new Date();
  const ws = wb.addWorksheet('Ho so CSBH');
  const cotChon = COLUMNS.filter((c) => cot.includes(c.key));

  ws.columns = cotChon.map((c) => ({ header: c.header, key: c.key, width: c.width }));
  ws.getRow(1).font = { bold: true };
  // Dòng tiêu đề đứng yên khi cuộn — danh sách 5000 dòng mà không có nó thì đến
  // dòng thứ 40 đã không ai biết cột nào là cột nào.
  ws.views = [{ state: 'frozen', ySplit: 1 }];

  for (const r of rows) {
    const cells: Record<string, unknown> = {};
    for (const c of cotChon) {
      const v = r[c.key];
      switch (c.kind) {
        case 'money':
          // Cột tiền lưu dạng chuỗi vì là bigint trong Postgres. Số tiền của hệ
          // này nằm rất xa 2^53 nên Number() an toàn — nhưng phải chuyển ở đây,
          // vì exceljs ghi nguyên chuỗi thành ô văn bản mà không báo gì.
          cells[c.key] = v === null || v === undefined ? null : Number(v);
          break;
        case 'rate':
          cells[c.key] = v === null || v === undefined ? null : Number(v);
          break;
        case 'date':
        case 'datetime':
          cells[c.key] = asDate(v);
          break;
        case 'list':
          cells[c.key] = Array.isArray(v) ? v.join(', ') : (v ?? null);
          break;
        /*
         * Boolean ghi thành CHỮ, không thành `TRUE`/`FALSE` (`0080`).
         *
         * `Có`/`—` đọc được ngay và lọc được bằng bộ lọc của Excel; `TRUE` thì
         * người đọc phải nhớ cột này hỏi điều gì mới suy ra nghĩa. Ô trống dành
         * cho hồ sơ chưa có dòng sản phẩm nào — khác hẳn với "không vượt".
         */
        case 'trang-thai':
          cells[c.key] = typeof v === 'string' ? (NHAN_TRANG_THAI_FILE[v] ?? v) : (v ?? null);
          break;
        case 'co-khong':
          cells[c.key] = v === null || v === undefined ? null : v ? 'Có' : '—';
          break;
        default:
          cells[c.key] = v ?? null;
      }
    }
    ws.addRow(cells);
  }

  for (const [i, c] of cotChon.entries()) {
    const col = ws.getColumn(i + 1);
    if (c.kind === 'money') col.numFmt = MONEY_FMT;
    if (c.kind === 'rate') col.numFmt = RATE_FMT;
    if (c.kind === 'date') col.numFmt = DATE_FMT;
    if (c.kind === 'datetime') col.numFmt = DATETIME_FMT;
  }

  return Buffer.from(await wb.xlsx.writeBuffer());
}
