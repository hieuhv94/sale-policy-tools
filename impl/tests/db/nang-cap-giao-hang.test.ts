/**
 * `0303` — NÂNG CẤP HỆ ĐANG CHẠY TRÊN VPS lên bản có thông tin giao hàng (migration `0138`–`0140`).
 *
 * Câu hỏi của ca này không phải *"migration mới có chạy không"* (bộ kiểm nào cũng chạy chúng trên CSDL trống),
 * mà *"chạy chúng trên DỮ LIỆU CỦA BẢN ĐANG CHẠY thì đổi ĐÚNG những gì đã chốt, và KHÔNG đổi gì khác"*. Nên:
 *
 *   1. dựng một CSDL RIÊNG ở đúng lược đồ bản đang chạy — `scripts/migrate.sh` với thư mục chỉ chứa
 *      migration tới `0136` (bản `1.5.1` — thẻ ở commit P341; `0137` của P342 đi CÙNG lượt nâng cấp này);
 *   2. nạp dữ liệu giống thật ở lược đồ ấy: khách 0/1/2 địa chỉ giao hàng, hồ sơ đã chụp nơi nhận hàng,
 *      ba mẫu mặc định do hệ thống nạp, hai mẫu Quản trị tự tải (một cái tên gần trùng mẫu mặc định);
 *   3. BẢNG KÊ trước (`chuyen-may.sh ban-ke` — số dòng + md5 nội dung mọi bảng, mọi sequence);
 *   4. chạy `migrate.sh` với ĐỦ thư mục — đúng thứ `./csbh cap-nhat` làm;
 *   5. bảng kê sau: bảng nào khác đi phải nằm trong danh sách đã chốt, và nội dung khác đúng kiểu đã chốt;
 *   6. chạy lần hai: không áp gì, bảng kê không đổi.
 */
import { execFile } from 'node:child_process';
import { copyFileSync, mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const run = promisify(execFile);
const DB = 'csbh_nc_giao_hang';
const ENV = {
  ...process.env,
  PGHOST: process.env.PGHOST ?? 'postgres',
  PGUSER: 'postgres',
  PGPASSWORD: process.env.PG_PASSWORD ?? 'csbh_dev_pw',
  PGDATABASE: DB,
};
const MIG = 'db/migrations';
/**
 * Migration ĐẦU TIÊN chưa có trên VPS — mọi tệp trước nó là lược đồ bản `1.5.1` đang chạy. `0137` (P342, bộ lọc
 * tỉnh) chưa được đóng gói nên đi CÙNG lượt nâng cấp này; ca kiểm phải bắt đầu từ đúng chỗ máy thật đang đứng.
 */
const DAU_BAN_MOI = '0137_';

const psql = async (sql: string, db = DB) =>
  (await run('psql', ['-X', '-v', 'ON_ERROR_STOP=1', '-d', db, '-tAc', sql], { env: ENV })).stdout.trim();

const migrate = async (thuMuc: string) => {
  const r = await run('sh', ['scripts/migrate.sh'], { env: { ...ENV, MIGRATIONS_DIR: thuMuc }, maxBuffer: 16 << 20 });
  return r.stdout;
};

const banKe = async (): Promise<Map<string, string>> => {
  const d = mkdtempSync(join(tmpdir(), 'nc-'));
  await run('sh', ['scripts/chuyen-may.sh', 'ban-ke', d], { env: ENV, maxBuffer: 64 << 20 });
  const m = new Map<string, string>();
  for (const dong of readFileSync(join(d, 'csdl.txt'), 'utf8').split('\n').slice(1)) {
    const [ten, ...con] = dong.split('|');
    if (ten) m.set(ten, con.join('|'));
  }
  return m;
};

const HE_THONG = '00000000-0000-0000-0000-000000000000';
let truoc: Map<string, string>;
let sau: Map<string, string>;
let lanDau = '';

beforeAll(async () => {
  await psql(`DROP DATABASE IF EXISTS ${DB} WITH (FORCE)`, 'postgres');
  await psql(`CREATE DATABASE ${DB}`, 'postgres');

  // 1. Lược đồ bản đang chạy.
  const cu = mkdtempSync(join(tmpdir(), 'mig-cu-'));
  const tep = readdirSync(MIG).filter((t) => t.endsWith('.sql'));
  expect(tep.some((t) => t.startsWith(DAU_BAN_MOI)), 'không thấy migration đầu của bản mới').toBe(true);
  for (const t of tep.filter((x) => x < DAU_BAN_MOI)) copyFileSync(join(MIG, t), join(cu, t));
  await migrate(cu);

  // 2. Dữ liệu giống thật ở lược đồ cũ.
  await psql(`
    INSERT INTO cus.customer (id, code, name, customer_type, owner_name, tdv_user_id, created_by, province, street_ward, id_number)
    VALUES ('11111111-0000-0000-0000-000000000001', 'NC-1', 'Nhà thuốc Hai Kho', 1, 'Chủ A', gen_random_uuid(), gen_random_uuid(), 'Hà Nội', 'Số 1 Láng Hạ', '0100000001'),
           ('11111111-0000-0000-0000-000000000002', 'NC-2', 'Nhà thuốc Một Kho', 1, 'Chủ B', gen_random_uuid(), gen_random_uuid(), 'Bắc Ninh', 'Số 2 Lý Thái Tổ', '0100000002'),
           ('11111111-0000-0000-0000-000000000003', 'NC-3', 'Nhà thuốc Không Kho', 2, 'Chủ C', gen_random_uuid(), gen_random_uuid(), 'Hải Phòng', 'Số 3 Lạch Tray', '0100000003');
    INSERT INTO cus.customer_address (customer_id, kind, address, stt)
    VALUES ('11111111-0000-0000-0000-000000000001', 'NHAN_HANG', 'Kho A, KCN Quế Võ', 1),
           ('11111111-0000-0000-0000-000000000001', 'NHAN_HANG', 'Kho B, KCN Tiên Sơn', 2),
           ('11111111-0000-0000-0000-000000000002', 'NHAN_HANG', 'Kho C, Từ Sơn', 1);
    INSERT INTO pol.policy (code, customer_id, kh_noi_nhan_hang_snap, kh_ten_snap)
    VALUES ('NC-HS-1', '11111111-0000-0000-0000-000000000001', E'Kho A, KCN Quế Võ\\nKho B, KCN Tiên Sơn', 'Nhà thuốc Hai Kho');
    INSERT INTO doc.stored_file (id, object_key, file_name, content_type, size_bytes, sha256, owner_kind, purpose, uploaded_by)
    SELECT ('22222222-0000-0000-0000-00000000000' || i)::uuid, 'mau/' || i, 'mau' || i || '.docx', 'application/zip', 100,
           repeat('a', 64), 'TEMPLATE', 'MAU_HD', '${HE_THONG}'
      FROM generate_series(1, 7) i;
    INSERT INTO doc.contract_template (name, file_id, kind, updated_by)
    VALUES ('Hồ sơ mẫu đầy đủ (bản mặc định)', '22222222-0000-0000-0000-000000000001', 'HO_SO', '${HE_THONG}'),
           ('Hồ sơ mẫu rút gọn (bản mặc định)', '22222222-0000-0000-0000-000000000002', 'HO_SO_RUT_GON', '${HE_THONG}'),
           ('Hợp đồng (bản mặc định)', '22222222-0000-0000-0000-000000000003', 'HOP_DONG', '${HE_THONG}'),
           ('Mẫu riêng của Quản trị', '22222222-0000-0000-0000-000000000004', 'HO_SO', gen_random_uuid()),
           ('Hồ sơ mẫu rút gọn (bản mặc định) — sửa', '22222222-0000-0000-0000-000000000005', 'HO_SO_RUT_GON', gen_random_uuid()),
           -- 0144: bản 11/2026 do hệ thống nạp bị vô hiệu; mẫu trùng tên của Quản trị (loại khác) thì không.
           ('Hồ sơ mẫu rút gọn A4 dọc (bản mặc định 11/2026)', '22222222-0000-0000-0000-000000000006', 'HO_SO_RUT_GON', '${HE_THONG}'),
           ('Hồ sơ mẫu đầy đủ (bản mặc định 11/2026)', '22222222-0000-0000-0000-000000000007', 'HO_SO', gen_random_uuid());
  `);

  // 3–5. Bảng kê → nâng cấp → bảng kê.
  truoc = await banKe();
  lanDau = await migrate(MIG);
  sau = await banKe();
}, 300_000);

afterAll(async () => {
  await psql(`DROP DATABASE IF EXISTS ${DB} WITH (FORCE)`, 'postgres');
});

describe('`0303` nâng cấp CSDL bản đang chạy', () => {
  it('áp ĐÚNG những migration chưa có trên VPS, theo thứ tự', () => {
    const ap = [...lanDau.matchAll(/áp dụng (\S+\.sql)/g)].map((m) => m[1]);
    expect(ap).toEqual([
      '0137_rpt_tinh_thanh.sql',
      '0138_khach_hang_co_so_y_te.sql',
      '0139_thong_tin_giao_hang.sql',
      '0140_mau_csbh_giao_hang.sql',
      /*
       * `0311` — `VERSION` chưa nâng từ lượt giao hàng, nên lượt `cap-nhat` kế tiếp mang thêm chỉ mục mã số thuế
       * phủ cả khách đã xoá. Chỉ đổi CHỈ MỤC, không đổi dòng dữ liệu nào — bảng kê dưới không cần thêm bảng. Dữ
       * liệu VPS có khách đã xoá trùng mã số thuế với khách đang hợp tác thì migration này DỪNG (ca riêng ở
       * `customer.test.ts` không với tới được; xem `0141_…sql`).
       */
      '0141_mst_duy_nhat_ca_khach_da_xoa.sql',
      // `0313` — phạm vi đọc của Quản trị: chỉ thay một HÀM, không đổi dòng dữ liệu nào.
      '0142_quan_tri_xem_toan_bo.sql',
      // `0314` — khoá `forbid_delete_rejected` thêm lối có kiểm soát: chỉ thay một HÀM.
      '0143_xoa_vinh_vien.sql',
      // `0319` — vô hiệu hoá ba mẫu CSBH mặc định 11/2026.
      '0144_mau_csbh_chu_12.sql',
      // `0321` — gộp khoảng trắng trong mã: dữ liệu mẫu ở đây mã sạch nên không dòng nào đổi; thêm một HÀM `public`.
      '0145_gop_khoang_trang_ma.sql',
      // `0322` — đăng ký kinh doanh: thêm hai bảng, chép một ĐKKD mỗi khách, gắn `dkkd_id` (ca riêng: `nang-cap-dkkd.test.ts`).
      '0146_dkkd_enum.sql',
      '0147_dang_ky_kinh_doanh.sql',
      '0148_khach_bo_cot_phap_nhan.sql',
      // `0324` — tên hiển thị cho dòng read-model đồng bộ trước nâng cấp (bảng `rpt.policy_row` đã ở danh sách đổi).
      '0149_rpt_ten_hien_thi.sql',
      // `0328` — chủ tệp TAM (ảnh ĐKKD tải lên trước khi lưu): chỉ thêm một giá trị enum.
      '0150_tep_tam.sql',
      // `0329` — chỉ mục tìm khách mang lại tỉnh: dựng lại một chỉ mục, không đụng dữ liệu.
      '0151_tim_khach_theo_tinh.sql',
    ]);
  });

  it('bảng kê: CHỈ những bảng đã chốt đổi; mọi bảng và sequence khác KHỚP từng byte', () => {
    const DOI = new Set([
      'cus.customer', // hai cột mới (NULL) + cột gộp nơi nhận hàng về rỗng
      'cus.customer_address', // xoá hết NHAN_HANG
      'pol.policy', // hai cột ảnh chụp mới (NULL)
      'doc.contract_template', // vô hiệu hoá hai mẫu CSBH mặc định cũ
      'sys.schema_migration', // tám dòng ghi nhận (bốn của giao hàng + `0141`–`0144`)
      'rpt.policy_row', // `0137` thêm cột tỉnh (read-model, dựng lại được)
    ]);
    const MOI = new Set(['cus.giao_hang', 'cus.giao_hang_yeu_cau', 'cus.dang_ky_kinh_doanh', 'cus.dkkd_anh']);
    const lech: string[] = [];
    for (const [ten, gt] of truoc) {
      if (DOI.has(ten)) continue;
      if (sau.get(ten) !== gt) lech.push(`${ten}: ${gt} → ${sau.get(ten)}`);
    }
    expect(lech, lech.join('\n')).toEqual([]);
    const themBang = [...sau.keys()].filter((k) => !truoc.has(k));
    expect(themBang.sort()).toEqual([...MOI].sort());
    // Hai bảng mới RỖNG — nâng cấp không bịa thông tin giao hàng nào (chốt: xoá hết, TDV khai lại).
    for (const t of ['cus.giao_hang', 'cus.giao_hang_yeu_cau']) expect(sau.get(t)!.split('|')[0], t).toBe('0');
    // `0322` — một ĐKKD mỗi khách (ba khách mẫu), không ảnh nào (mẫu không có hồ sơ pháp lý).
    expect(sau.get('cus.dang_ky_kinh_doanh')!.split('|')[0]).toBe('3');
    expect(sau.get('cus.dkkd_anh')!.split('|')[0]).toBe('0');
  });

  it('địa chỉ giao hàng tự do XOÁ HẾT; cột gộp về rỗng; địa chỉ đăng ký NGUYÊN', async () => {
    expect(await psql(`SELECT count(*) FROM cus.customer_address`)).toBe('0');
    expect(await psql(`SELECT count(*) FROM cus.customer WHERE coalesce(delivery_address, '') <> ''`)).toBe('0');
    // `0322` — địa chỉ đăng ký thôi là cột (`0148`): số nhà ở ĐKKD, tỉnh ở điểm bán — đọc ghép như service đọc.
    expect(
      await psql(`SELECT d.so_nha_phuong_xa || ', ' || c.province FROM cus.customer c
                    JOIN cus.dang_ky_kinh_doanh d ON d.id = c.dkkd_id WHERE c.code = 'NC-1'`),
    ).toBe('Số 1 Láng Hạ, Hà Nội');
  });

  it('ẢNH CHỤP trên hồ sơ đã gửi GIỮ NGUYÊN nơi nhận hàng lúc gửi', async () => {
    expect(await psql(`SELECT kh_noi_nhan_hang_snap FROM pol.policy WHERE code = 'NC-HS-1'`)).toBe(
      'Kho A, KCN Quế Võ\nKho B, KCN Tiên Sơn',
    );
    expect(await psql(`SELECT kh_nguoi_phu_trach_snap IS NULL AND kh_co_so_y_te_snap IS NULL FROM pol.policy WHERE code = 'NC-HS-1'`)).toBe('t');
  });

  it('khách cũ: hai ô mới NULL (lần sửa kế tiếp buộc điền), mọi trường khác nguyên', async () => {
    expect(await psql(`SELECT count(*) FROM cus.customer WHERE nguoi_phu_trach_ma_hang IS NULL AND co_so_y_te IS NULL`)).toBe('3');
    expect(await psql(`SELECT string_agg(c.code || ':' || d.ten || ':' || d.ma_so_thue, ',' ORDER BY c.code)
                         FROM cus.customer c JOIN cus.dang_ky_kinh_doanh d ON d.id = c.dkkd_id`)).toBe(
      'NC-1:Nhà thuốc Hai Kho:0100000001,NC-2:Nhà thuốc Một Kho:0100000002,NC-3:Nhà thuốc Không Kho:0100000003',
    );
  });

  it('mẫu: ĐÚNG hai mẫu CSBH mặc định cũ do HỆ THỐNG nạp bị vô hiệu; hợp đồng và mẫu Quản trị nguyên', async () => {
    const r = await psql(
      `SELECT string_agg(name || '=' || (vo_hieu_hoa_luc IS NOT NULL), '|') FROM doc.contract_template`,
    );
    expect(r.split('|').sort()).toEqual(
      [
        'Hồ sơ mẫu đầy đủ (bản mặc định)=true',
        'Hồ sơ mẫu rút gọn (bản mặc định) — sửa=false',
        'Hồ sơ mẫu rút gọn (bản mặc định)=true',
        'Hồ sơ mẫu rút gọn A4 dọc (bản mặc định 11/2026)=true',
        'Hồ sơ mẫu đầy đủ (bản mặc định 11/2026)=false',
        'Hợp đồng (bản mặc định)=false',
        'Mẫu riêng của Quản trị=false',
      ].sort(),
    );
  });

  it('chạy LẦN HAI: không áp gì, bảng kê không đổi', async () => {
    const ra = await migrate(MIG);
    expect(ra).not.toMatch(/áp dụng \S+\.sql/);
    const lai = await banKe();
    expect([...lai.entries()]).toEqual([...sau.entries()]);
  });
});
