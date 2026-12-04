/**
 * `0322` — NÂNG CẤP HỆ ĐANG CHẠY lên bản có ĐĂNG KÝ KINH DOANH (migration `0146`–`0149`).
 *
 * Cùng khuôn `nang-cap-giao-hang.test.ts`: dựng CSDL RIÊNG ở lược đồ bản đang chạy (mọi migration trước
 * `0146`), nạp dữ liệu giống thật, BẢNG KÊ trước → migrate đủ thư mục → bảng kê sau. Câu hỏi là *"đổi ĐÚNG những
 * gì đã chốt, và KHÔNG đổi gì khác"*:
 *
 *   - MỖI khách hàng (kể cả đã xoá) thành MỘT đăng ký kinh doanh mang đủ sáu trường pháp nhân, MST đã chuẩn
 *     hoá (chỉ chữ số) — luật 3.10 của bản thiết kế;
 *   - tệp hồ sơ pháp lý loại *Giấy đăng ký kinh doanh* chuyển sang ảnh của ĐKKD (CÙNG object, không chép byte),
 *     ba loại kia ở lại — luật 3.7;
 *   - MST trùng nhau SAU chuẩn hoá thì migration DỪNG và nói ra, không gộp lặng lẽ.
 *
 * `0148` (gỡ sáu cột cũ khỏi `cus.customer`) thêm vào danh sách ở việc 3 của kế hoạch.
 */
import { execFile } from 'node:child_process';
import { copyFileSync, mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const run = promisify(execFile);
const DB = 'csbh_nc_dkkd';
const DB_DUNG = 'csbh_nc_dkkd_dung';
const envCho = (db: string) => ({
  ...process.env,
  PGHOST: process.env.PGHOST ?? 'postgres',
  PGUSER: 'postgres',
  PGPASSWORD: process.env.PG_PASSWORD ?? 'csbh_dev_pw',
  PGDATABASE: db,
});
const MIG = 'db/migrations';
/** Migration ĐẦU TIÊN của lượt này — mọi tệp trước nó là lược đồ bản đang chạy. */
const DAU_BAN_MOI = '0146_';

const psql = async (sql: string, db = DB) =>
  (await run('psql', ['-X', '-v', 'ON_ERROR_STOP=1', '-d', db, '-tAc', sql], { env: envCho(db) })).stdout.trim();

const migrate = async (thuMuc: string, db = DB) => {
  const r = await run('sh', ['scripts/migrate.sh'], {
    env: { ...envCho(db), MIGRATIONS_DIR: thuMuc },
    maxBuffer: 16 << 20,
  });
  return r.stdout;
};

const banKe = async (): Promise<Map<string, string>> => {
  const d = mkdtempSync(join(tmpdir(), 'nc-'));
  await run('sh', ['scripts/chuyen-may.sh', 'ban-ke', d], { env: envCho(DB), maxBuffer: 64 << 20 });
  const m = new Map<string, string>();
  for (const dong of readFileSync(join(d, 'csdl.txt'), 'utf8').split('\n').slice(1)) {
    const [ten, ...con] = dong.split('|');
    if (ten) m.set(ten, con.join('|'));
  }
  return m;
};

/** Thư mục migration chỉ gồm lược đồ bản đang chạy. */
const thuMucCu = () => {
  const cu = mkdtempSync(join(tmpdir(), 'mig-cu-'));
  const tep = readdirSync(MIG).filter((t) => t.endsWith('.sql'));
  expect(tep.some((t) => t.startsWith(DAU_BAN_MOI)), 'không thấy migration đầu của bản mới').toBe(true);
  for (const t of tep.filter((x) => x < DAU_BAN_MOI)) copyFileSync(join(MIG, t), join(cu, t));
  return cu;
};

const taoDb = async (db: string) => {
  await psql(`DROP DATABASE IF EXISTS ${db} WITH (FORCE)`, 'postgres');
  await psql(`CREATE DATABASE ${db}`, 'postgres');
};

const TDV1 = 'aaaaaaaa-0000-0000-0000-000000000001';
const TDV2 = 'aaaaaaaa-0000-0000-0000-000000000002';
const K = (n: number) => `11111111-0000-0000-0000-00000000000${n}`;

let truoc: Map<string, string>;
let sau: Map<string, string>;
let lanDau = '';

beforeAll(async () => {
  await taoDb(DB);
  await migrate(thuMucCu());

  await psql(`
    INSERT INTO cus.customer (id, code, name, customer_type, owner_name, owner_title, phone, tdv_user_id, created_by,
                              province, street_ward, id_number, status, co_so_y_te, nguoi_phu_trach_ma_hang)
    VALUES ('${K(1)}', 'NC-1', 'Hộ kinh doanh Minh Châu', 2, 'Nguyễn Minh Châu', 'Chủ hộ kinh doanh', '0912888123',
            '${TDV1}', '${TDV1}', 'Hà Nội', 'Số 12 Trần Duy Hưng', '0100000001', 'DANG_HOP_TAC', 'Nhà thuốc Minh Châu', 'Phúc'),
           ('${K(2)}', 'NC-2', 'Công ty TNHH An Bình', 1, 'Đỗ Quang Huy', NULL, NULL,
            '${TDV2}', '${TDV2}', 'Bắc Ninh', 'Số 2 Lý Thái Tổ', '0100 000.002', 'DANG_HOP_TAC', NULL, NULL),
           ('${K(3)}', 'NC-3', 'Nhà thuốc Đã Xoá', 2, 'Chủ C', 'Giám đốc', '0900000003',
            '${TDV1}', '${TDV1}', 'Hải Phòng', 'Số 3 Lạch Tray', '0100000003', 'NGUNG_HOP_TAC', 'NT C', 'C'),
           ('${K(4)}', 'NC-4', 'Quầy thuốc Không MST', 3, 'Chủ D', NULL, NULL,
            '${TDV2}', '${TDV2}', 'Hưng Yên', 'Thôn 4', NULL, 'DANG_HOP_TAC', NULL, NULL);
    INSERT INTO cus.customer_document (customer_id, kind, file_name, object_key, size_bytes, uploaded_by)
    VALUES ('${K(1)}', 'GIAY_PHEP_KINH_DOANH', 'dkkd-1.jpg', 'phap-ly/1', 11, '${TDV1}'),
           ('${K(1)}', 'CHUNG_CHI_HANH_NGHE', 'gpp-1.pdf', 'phap-ly/2', 12, '${TDV1}'),
           ('${K(3)}', 'GIAY_PHEP_KINH_DOANH', 'dkkd-3.pdf', 'phap-ly/3', 13, '${TDV1}'),
           ('${K(2)}', 'GIAY_TO_TUY_THAN', 'cccd-2.jpg', 'phap-ly/4', 14, '${TDV2}');
    INSERT INTO doc.stored_file (object_key, file_name, content_type, size_bytes, sha256, owner_kind, owner_id, purpose, uploaded_by)
    VALUES ('phap-ly/1', 'dkkd-1.jpg', 'image/jpeg', 11, repeat('a', 64), 'CUSTOMER', '${K(1)}', 'PHAP_LY', '${TDV1}'),
           ('phap-ly/2', 'gpp-1.pdf', 'application/pdf', 12, repeat('b', 64), 'CUSTOMER', '${K(1)}', 'PHAP_LY', '${TDV1}'),
           ('phap-ly/3', 'dkkd-3.pdf', 'application/pdf', 13, repeat('c', 64), 'CUSTOMER', '${K(3)}', 'PHAP_LY', '${TDV1}'),
           ('phap-ly/4', 'cccd-2.jpg', 'image/jpeg', 14, repeat('d', 64), 'CUSTOMER', '${K(2)}', 'PHAP_LY', '${TDV2}');
    INSERT INTO pol.policy (code, customer_id, kh_ten_snap, kh_ma_so_thue_snap, kh_nguoi_dai_dien_snap)
    VALUES ('NC-HS-1', '${K(1)}', 'Hộ kinh doanh Minh Châu', '0100000001', 'Nguyễn Minh Châu');
    -- 0149: dòng read-model đồng bộ TRƯỚC nâng cấp mang tên HKD trần.
    INSERT INTO rpt.policy_row (policy_id, code, version_no, status, created_at, customer_id, customer_code,
                                customer_name, customer_name_norm, tdv_user_id)
    VALUES ('22222222-0000-0000-0000-000000000001', 'NC-HS-1', 1, 'NHAP', now(), '${K(1)}', 'NC-1',
            'Hộ kinh doanh Minh Châu', sys.khong_dau('Hộ kinh doanh Minh Châu'), '${TDV1}'),
           ('22222222-0000-0000-0000-000000000002', 'NC-HS-2', 1, 'NHAP', now(), '${K(2)}', 'NC-2',
            'Công ty TNHH An Bình', sys.khong_dau('Công ty TNHH An Bình'), '${TDV2}');
  `);

  truoc = await banKe();
  lanDau = await migrate(MIG);
  sau = await banKe();
}, 300_000);

afterAll(async () => {
  await psql(`DROP DATABASE IF EXISTS ${DB} WITH (FORCE)`, 'postgres');
  await psql(`DROP DATABASE IF EXISTS ${DB_DUNG} WITH (FORCE)`, 'postgres');
});

describe('`0322` nâng cấp lên đăng ký kinh doanh', () => {
  it('áp ĐÚNG các migration mới, theo thứ tự', () => {
    const ap = [...lanDau.matchAll(/áp dụng (\S+\.sql)/g)].map((m) => m[1]);
    expect(ap).toEqual([
      '0146_dkkd_enum.sql',
      '0147_dang_ky_kinh_doanh.sql',
      '0148_khach_bo_cot_phap_nhan.sql',
      '0149_rpt_ten_hien_thi.sql',
      '0150_tep_tam.sql',
      '0151_tim_khach_theo_tinh.sql',
    ]);
  });

  it('bảng kê: CHỈ những bảng đã chốt đổi; mọi bảng và sequence khác KHỚP từng byte', () => {
    const DOI = new Set([
      'cus.customer', // thêm dkkd_id
      'cus.customer_document', // dòng Giấy ĐKKD rời đi
      'doc.stored_file', // tệp Giấy ĐKKD đổi chủ sang ĐKKD
      'rpt.policy_row', // `0149` — tên hiển thị cho dòng đã đồng bộ trước nâng cấp
      'sys.schema_migration',
    ]);
    const MOI = new Set(['cus.dang_ky_kinh_doanh', 'cus.dkkd_anh']);
    const lech: string[] = [];
    for (const [ten, gt] of truoc) {
      if (DOI.has(ten)) continue;
      if (sau.get(ten) !== gt) lech.push(`${ten}: ${gt} → ${sau.get(ten)}`);
    }
    expect(lech, lech.join('\n')).toEqual([]);
    expect([...sau.keys()].filter((k) => !truoc.has(k)).sort()).toEqual([...MOI].sort());
  });

  it('MỖI khách (kể cả đã xoá, kể cả thiếu MST) thành MỘT ĐKKD mang đủ sáu trường; MST đã chuẩn hoá', async () => {
    expect(await psql(`SELECT count(*) FROM cus.dang_ky_kinh_doanh`)).toBe('4');
    expect(await psql(`SELECT count(DISTINCT dkkd_id) FROM cus.customer`)).toBe('4');
    const r = await psql(`
      SELECT string_agg(c.code || ':' || d.ten || ':' || d.so_nha_phuong_xa || ':' || d.nguoi_dai_dien || ':'
                        || coalesce(d.chuc_danh, '-') || ':' || coalesce(d.dien_thoai, '-') || ':'
                        || coalesce(d.ma_so_thue, '-') || ':' || (d.tao_boi = c.tdv_user_id) || ':' || d.phien_ban,
                        '|' ORDER BY c.code)
        FROM cus.customer c JOIN cus.dang_ky_kinh_doanh d ON d.id = c.dkkd_id`);
    expect(r.split('|')).toEqual([
      'NC-1:Hộ kinh doanh Minh Châu:Số 12 Trần Duy Hưng:Nguyễn Minh Châu:Chủ hộ kinh doanh:0912888123:0100000001:true:1',
      'NC-2:Công ty TNHH An Bình:Số 2 Lý Thái Tổ:Đỗ Quang Huy:-:-:0100000002:true:1',
      'NC-3:Nhà thuốc Đã Xoá:Số 3 Lạch Tray:Chủ C:Giám đốc:0900000003:0100000003:true:1',
      'NC-4:Quầy thuốc Không MST:Thôn 4:Chủ D:-:-:-:true:1',
    ]);
  });

  it('`0148` dkkd_id BẮT BUỘC; sáu cột pháp nhân + địa chỉ gộp + chỉ mục MST cũ ĐÃ GỠ khỏi khách hàng', async () => {
    expect(
      await psql(`SELECT is_nullable FROM information_schema.columns
                   WHERE table_schema = 'cus' AND table_name = 'customer' AND column_name = 'dkkd_id'`),
    ).toBe('NO');
    expect(
      await psql(`SELECT count(*) FROM information_schema.columns
                   WHERE table_schema = 'cus' AND table_name = 'customer'
                     AND column_name IN ('name', 'id_number', 'street_ward', 'owner_name', 'owner_title', 'phone',
                                         'registered_address')`),
    ).toBe('0');
    expect(await psql(`SELECT count(*) FROM pg_indexes WHERE indexname = 'uq_customer_id_number'`)).toBe('0');
    expect(await psql(`SELECT count(*) FROM pg_trigger WHERE tgname = 'tr_dung_dia_chi_dang_ky'`)).toBe('0');
  });

  it('MST duy nhất ở ĐKKD bằng chỉ mục uq_dkkd_mst', async () => {
    expect(await psql(`SELECT indexdef FROM pg_indexes WHERE indexname = 'uq_dkkd_mst'`)).toMatch(
      /UNIQUE INDEX uq_dkkd_mst ON cus\.dang_ky_kinh_doanh USING btree \(ma_so_thue\) WHERE \(ma_so_thue IS NOT NULL\)/,
    );
  });

  it('tệp *Giấy đăng ký kinh doanh* thành ảnh ĐKKD — CÙNG object; ba loại kia ở lại với khách', async () => {
    expect(
      await psql(`SELECT string_agg(c.code || ':' || a.object_key || ':' || a.file_name || ':' || a.size_bytes, '|' ORDER BY c.code)
                    FROM cus.dkkd_anh a JOIN cus.customer c ON c.dkkd_id = a.dkkd_id`),
    ).toBe('NC-1:phap-ly/1:dkkd-1.jpg:11|NC-3:phap-ly/3:dkkd-3.pdf:13');
    expect(
      await psql(`SELECT string_agg(kind || ':' || object_key, '|' ORDER BY object_key) FROM cus.customer_document`),
    ).toBe('CHUNG_CHI_HANH_NGHE:phap-ly/2|GIAY_TO_TUY_THAN:phap-ly/4');
    // Chủ của tệp đọc NGƯỢC về mã khách: ĐKKD → khách gắn với nó; CUSTOMER → chính khách ấy.
    expect(
      await psql(`SELECT string_agg(f.object_key || ':' || f.owner_kind || ':' || f.purpose || ':' ||
                                    CASE WHEN f.owner_kind = 'DKKD'
                                         THEN (SELECT c.code FROM cus.customer c WHERE c.dkkd_id = f.owner_id)
                                         ELSE (SELECT c.code FROM cus.customer c WHERE c.id = f.owner_id) END,
                                    '|' ORDER BY f.object_key)
                    FROM doc.stored_file f`),
    ).toBe('phap-ly/1:DKKD:DKKD:NC-1|phap-ly/2:CUSTOMER:PHAP_LY:NC-1|phap-ly/3:DKKD:DKKD:NC-3|phap-ly/4:CUSTOMER:PHAP_LY:NC-2');
  });

  it('`0149` dòng read-model CŨ mang tên hiển thị (và bản không dấu) ngay sau nâng cấp — không đợi sự kiện', async () => {
    expect(
      await psql(`SELECT customer_code, customer_name, customer_name_norm FROM rpt.policy_row ORDER BY customer_code`),
    ).toBe(
      [
        'NC-1|Hộ kinh doanh Minh Châu (Phúc - Nhà thuốc Minh Châu)|ho kinh doanh minh chau (phuc - nha thuoc minh chau)',
        // Khách thiếu cả hai ô: tên hiển thị = tên HKD, dòng không đổi.
        'NC-2|Công ty TNHH An Bình|cong ty tnhh an binh',
      ].join('\n'),
    );
  });

  it('ẢNH CHỤP trên hồ sơ đã gửi GIỮ NGUYÊN', async () => {
    expect(
      await psql(`SELECT kh_ten_snap || ':' || kh_ma_so_thue_snap || ':' || kh_nguoi_dai_dien_snap FROM pol.policy WHERE code = 'NC-HS-1'`),
    ).toBe('Hộ kinh doanh Minh Châu:0100000001:Nguyễn Minh Châu');
  });

  it('chạy LẦN HAI: không áp gì, bảng kê không đổi', async () => {
    expect(await migrate(MIG)).not.toMatch(/áp dụng \S+\.sql/);
    expect([...(await banKe()).entries()]).toEqual([...sau.entries()]);
  });
});

describe('`0322` MST TRÙNG SAU CHUẨN HOÁ thì DỪNG', () => {
  it('nói ra MST và hai mã khách, không ghi nhận 0147, không đổi dữ liệu', async () => {
    await taoDb(DB_DUNG);
    await migrate(thuMucCu(), DB_DUNG);
    await psql(
      `INSERT INTO cus.customer (code, name, customer_type, owner_name, tdv_user_id, created_by, province, street_ward, id_number)
       VALUES ('DG-1', 'A', 1, 'A', '${TDV1}', '${TDV1}', 'Hà Nội', 'x', '0108 456 721'),
              ('DG-2', 'B', 1, 'B', '${TDV2}', '${TDV2}', 'Hà Nội', 'y', '0108456721')`,
      DB_DUNG,
    );
    const loi = await migrate(MIG, DB_DUNG).then(
      () => '',
      (e: { stdout?: string; stderr?: string }) => `${e.stdout ?? ''}${e.stderr ?? ''}`,
    );
    expect(loi).toMatch(/0108456721/);
    expect(loi).toMatch(/DG-1/);
    expect(loi).toMatch(/DG-2/);
    expect(await psql(`SELECT count(*) FROM sys.schema_migration WHERE filename LIKE '0147%'`, DB_DUNG)).toBe('0');
    expect(await psql(`SELECT string_agg(id_number, ',' ORDER BY code) FROM cus.customer`, DB_DUNG)).toBe(
      '0108 456 721,0108456721',
    );
  }, 300_000);
});
