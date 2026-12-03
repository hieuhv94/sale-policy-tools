# Đăng ký kinh doanh (ĐKKD) — Kế hoạch triển khai

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tách thông tin pháp nhân khỏi khách hàng thành thực thể *Đăng ký kinh doanh* dùng chung được giữa nhiều điểm bán (nhiều TDV), MST duy nhất ở cấp ĐKKD, tên hiển thị khách hàng theo công thức bản mềm ở mọi nơi.

**Architecture:** Bảng mới `cus.dang_ky_kinh_doanh` + `cus.dkkd_anh` trong service `customer`; `cus.customer.dkkd_id` (NOT NULL) trỏ tới nó và sáu cột pháp nhân rời khỏi `cus.customer`. Internal API `GET /internal/customers/:id` **giữ nguyên hình dạng** (JOIN ĐKKD) nên `policy`/`document`/`reporting`/`sla-worker` không đổi logic đọc; chỉ đổi nguồn *tên hiển thị*. Đường ĐKKD nằm dưới `/customers/dkkd/…` (gateway đã chuyển `/customers` sang `customer`). Sửa ĐKKD phát `dkkd.changed` mang `customerIds`; `reporting` nghe thêm `dkkd.#` để đồng bộ lại từng khách.

**Tech Stack:** NestJS 10 · Postgres 16 (SQL thuần, migration `.sql`) · RabbitMQ qua `@csbh/bus` · MinIO qua `document` · React + Vite (không thư viện component) · Vitest (tuần tự, Postgres thật).

**Spec:** `agents/KE-HOACH-DANG-KY-KINH-DOANH.md` (luật §3.1–3.14, phân quyền §6, vòng đời §7, ca kiểm §10 — mã ca A1…W10 dưới đây là mã ở đó).

## Global Constraints

- Mọi lệnh docker bọc `sg docker -c '…'`. **Demo bật thì không chạy gì dùng `compose.test.yml`** (kể cả `make typecheck`) — `make demo-down` trước.
- Chạy một tệp kiểm (gọi tắt **`KIEM <tệp>`**): `cd impl && sg docker -c 'make migrate seed' && sg docker -c 'docker compose -f deploy/compose.yml -f deploy/compose.test.yml run --rm -T test pnpm vitest run <tệp>'`. Cả bộ: `sg docker -c 'make test'`.
- **Mốc số ca: 4279** (P370). Sau mỗi việc, tổng số ca của `make test` **không được giảm** trừ ca gỡ có chủ ý (ghi tên vào nhật ký) — bài học P257 (mất 47 ca mà vẫn "xanh").
- Mỗi chặng: sửa ở nguồn · ca kiểm rồi **phá lại** (đỏ đúng tầng; ca xanh lúc phá thì ghi lý do) · YCNV (thân bài + Phụ lục B) + HDSD khi luật đổi · mã lỗi mới khai ở `apps/web/src/lib/loi.ts` cùng lượt (`tests/web/loi.test.tsx` quét) · mục `## P<số> — …` trong `agents/NHAT-KY-TRIEN-KHAI.md` kết bằng `**N/N xanh.**` · cập nhật mục trạng thái của `CLAUDE.md` · commit `P<số>: <không dấu>` + dòng `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`, nhánh hiện tại, **không push**.
- Chặng **P372–P375**, mã thay đổi **`0322`–`0325`**. Migration **`0146`–`0148`**.
- Tên hiển thị (luật 3.8), viết đúng: `Tên HKD/Công ty (Người phụ trách - Tên cơ sở y tế)` — dấu cách quanh `-`, **không** có tỉnh. Phần rỗng thì bỏ; rỗng cả hai thì bỏ cả ngoặc.
- MST lưu bản chuẩn: chỉ giữ chữ số (bỏ khoảng trắng, `.`, `-`). Tra MST chỉ khớp **đúng** bản chuẩn — không tiền tố, không gần đúng.
- **Không lộ khách đang hợp tác của TDV khác** qua ĐKKD: chỉ số lượng. Ngoại lệ duy nhất: `khachDaXoa` của tra MST (luật 3.14).
- `kh_ten_snap` và mọi bản in **vẫn là Tên HKD/Công ty**; mẫu `.docx` không đổi.
- Không thông báo/thư nào cho thao tác ĐKKD; có ghi nhật ký (audit nghe `#`).
- Mọi câu chữ tiếng Việt; không mã máy trên màn hình.

## Review Focus

1. **MST cũ trùng nhau sau khi chuẩn hoá** (`0108 456 721` vs `0108456721` ở hai khách khác nhau) — migration phải DỪNG và in danh sách, không gộp lặng lẽ. Ca ở Task 2.
2. **Tra MST khi gõ nhanh / sửa MST giữa chừng** — kết quả cũ về sau không được ghi đè khung gợi ý của MST mới (W2). Ca ở Task 9.
3. **ĐKKD của khách đang có hồ sơ `YEU_CAU_CHINH_SUA` bị TDV khác sửa** — hồ sơ ấy đọc sống, gửi lại thì chụp giá trị mới; hồ sơ đã gửi giữ ảnh chụp (B12/B13). Ca ở Task 8.
4. **Khách cuối cùng rời ĐKKD đúng lúc TDV khác gắn vào** — không mồ côi, không khách trỏ ĐKKD đã xoá, không 500 (C10). Ca ở Task 6.
5. **Tên hiển thị dài trên thẻ kanban/chuông ở khổ 390** — 2 dòng rồi `…`, không cuộn ngang, đủ chữ ở `title` (W9). Ca ở Task 11.

---

## Cấu trúc tệp

| Tệp | Trách nhiệm |
|---|---|
| `impl/db/migrations/0146_dkkd_enum.sql` | `doc.owner_kind` + `doc.file_purpose` thêm `'DKKD'` (riêng tệp: giá trị enum mới không dùng được trong cùng transaction — `0225`) |
| `impl/db/migrations/0147_dang_ky_kinh_doanh.sql` | Bảng ĐKKD + ảnh, chép từ khách, gắn `dkkd_id`, chuyển tệp `GIAY_PHEP_KINH_DOANH`, DỪNG khi lệch (Task 2) |
| `impl/db/migrations/0148_khach_bo_cot_phap_nhan.sql` | Gỡ sáu cột + `uq_customer_id_number` + trigger/cột `registered_address`; dựng lại chỉ mục tìm kiếm (Task 3) |
| `impl/services/customer/src/dkkd/ten-hien-thi.ts` | `tenHienThi`, `chuanMst` — thuần (Task 1) |
| `impl/services/customer/src/dkkd/dkkd.service.ts` | tra MST, tạo trong transaction, sửa có khoá lạc quan, quyền, xoá khi hết khách, ảnh (Task 3–7) |
| `impl/services/customer/src/dkkd/dkkd.controller.ts` | `@Controller('customers/dkkd')` — đăng ký **trước** `CustomersController` ở module |
| `impl/services/customer/src/customers/customers.service.ts` | JOIN ĐKKD ở mọi đường đọc; `create` nhận `dkkd`; `update` chỉ trường điểm bán; `doiDkkd` |
| `impl/services/customer/src/internal.controller.ts` | `byId` JOIN, giữ hình dạng + `tenHienThi`; `dkkd/:id/nguoi-xem`, `dkkd/:id/nguoi-sua` cho `document` |
| `impl/services/document/src/files/files.service.ts` (+ `infra/clients.ts`) | `OwnerKind`/`Purpose` thêm `'DKKD'`; đọc/ghi hỏi `customer` (Task 7) |
| `impl/packages/bus/src/topology.ts` | `reporting` nghe thêm `dkkd.#` (Task 5) |
| `impl/tests/http/app.ts` | `thanKhachHang(over)`, `dkkdMoi(over)` — một chỗ dựng thân lập khách cho cả bộ kiểm (Task 3) |
| `impl/tests/http/dkkd.test.ts`, `dkkd-song-song.test.ts`, `ten-hien-thi.test.ts`, `tests/db/nang-cap-dkkd.test.ts`, `tests/web/dkkd.test.tsx` | ca kiểm |
| `impl/apps/web/src/lib/dkkd.ts` | kiểu `Dkkd`, `TraMst`, `goiTraMst` có chốt chống đua (Task 9) |
| `impl/apps/web/src/components/KhoiDkkd.tsx` | khối ĐKKD trong hộp lập/sửa khách (Task 10) |
| `impl/apps/web/src/components/DkkdKhachHang.tsx` | khối ĐKKD trang khách hàng + hộp *Sửa* + hộp *Đổi* (Task 11) |

---

## Chặng P372 (`0322`) — ĐKKD là nguồn dữ liệu pháp nhân (máy chủ `customer`)

### Task 1: `tenHienThi` và `chuanMst`

**Files:**
- Create: `impl/services/customer/src/dkkd/ten-hien-thi.ts`; export qua `impl/services/customer/src/testing.ts`
- Test: `impl/tests/http/ten-hien-thi.test.ts`

**Interfaces:**
- Produces:
  - `tenHienThi(k: { ten: string; nguoiPhuTrach: string | null; coSoYTe: string | null }): string`
  - `chuanMst(v: string): string` — giữ chữ số; `''` nếu không còn gì.

- [ ] **Step 1: Ca bảng (đỏ trước)** — `tenHienThi`:
  `{ten:'Hộ kinh doanh Nhà thuốc Minh Châu', nguoiPhuTrach:'Phạm Thu Hà', coSoYTe:'Nhà thuốc Minh Châu – Long Biên'}` → `'Hộ kinh doanh Nhà thuốc Minh Châu (Phạm Thu Hà - Nhà thuốc Minh Châu – Long Biên)'`;
  `nguoiPhuTrach: null` → `'… (Nhà thuốc Minh Châu – Long Biên)'`; `coSoYTe: '  '` → `'… (Phạm Thu Hà)'`; cả hai null → `'Hộ kinh doanh Nhà thuốc Minh Châu'`; `ten: '  A  '` → `'A'`.
  `chuanMst`: `'0108 456.721'`→`'0108456721'`, `'0108-456721-001'`→`'0108456721001'`, `' . '`→`''`.
- [ ] **Step 2:** `KIEM tests/http/ten-hien-thi.test.ts` → FAIL (không tìm thấy hàm).
- [ ] **Step 3:** Viết hai hàm.
- [ ] **Step 4:** `KIEM …` → PASS. Phá lại: bỏ `.trim()` phần rỗng → ca `'  '` đỏ.

### Task 2: Migration `0146` + `0147` — bảng ĐKKD, chép dữ liệu (chưa gỡ cột cũ)

**Files:**
- Create: `impl/db/migrations/0146_dkkd_enum.sql`, `impl/db/migrations/0147_dang_ky_kinh_doanh.sql`
- Test: `impl/tests/db/nang-cap-dkkd.test.ts` (theo khuôn `tests/db/nang-cap-giao-hang.test.ts`)

**Interfaces:**
- Produces (lược đồ, Task 3+ dùng):
  - `cus.dang_ky_kinh_doanh(id uuid pk, ten text not null, so_nha_phuong_xa text not null, nguoi_dai_dien text not null, chuc_danh text, dien_thoai text, ma_so_thue text, phien_ban int not null default 1, tao_luc timestamptz, tao_boi uuid, sua_luc timestamptz, sua_boi uuid)` — `tao_boi/sua_boi` của dòng nâng cấp = `tdv_user_id` của khách nguồn.
  - `uq_dkkd_mst` UNIQUE `(ma_so_thue) WHERE ma_so_thue IS NOT NULL`.
  - `cus.dkkd_anh(id uuid pk, dkkd_id uuid not null fk, file_name, object_key, size_bytes bigint, uploaded_by uuid, uploaded_at timestamptz)`.
  - `cus.customer.dkkd_id uuid NOT NULL REFERENCES cus.dang_ky_kinh_doanh(id)` + `ix_customer_dkkd`.
  - Enum: `doc.owner_kind` + `doc.file_purpose` có `'DKKD'`.

- [ ] **Step 1: Ca nâng cấp (đỏ trước)** — dựng CSDL ở lược đồ `0145`, nạp: khách đang hợp tác/đã xoá, MST có/NULL, `owner_title`/`phone` NULL, hồ sơ pháp lý đủ bốn loại (dòng `doc.stored_file` khớp `object_key`), hồ sơ ở nhiều trạng thái có `kh_*_snap`. Chạy `0146`–`0147`:
  - số ĐKKD = số khách; mỗi khách có `dkkd_id`; sáu trường khớp từng khách (MST đã `chuanMst`).
  - tệp `GIAY_PHEP_KINH_DOANH` → một dòng `cus.dkkd_anh` cùng `object_key`; dòng `cus.customer_document` ấy mất; `doc.stored_file` của nó thành `owner_kind='DKKD'`, `owner_id=<dkkd>`, `purpose='DKKD'`; ba loại kia không đổi.
  - bảng kê (`ban-ke`) của mọi bảng ngoài `cus.customer`, `cus.customer_document`, `doc.stored_file`, hai bảng mới: trước = sau.
  - chạy `0147` lần hai: không đổi gì.
  - **ca DỪNG**: hai khách MST `'0108 456 721'` và `'0108456721'` → migration ném lỗi có chuỗi `0108456721` và hai mã khách (Review Focus 1); dữ liệu không đổi.
- [ ] **Step 2:** `KIEM tests/db/nang-cap-dkkd.test.ts` → FAIL.
- [ ] **Step 3:** `0146`: hai `ALTER TYPE … ADD VALUE IF NOT EXISTS 'DKKD'`.
- [ ] **Step 4:** `0147`: kiểm trùng sau chuẩn hoá (khuôn `DO $$ … RAISE EXCEPTION` của `0141`, in `mst (mã khách, …)`) → tạo hai bảng → `INSERT … SELECT` một ĐKKD mỗi khách (giữ ánh xạ qua bảng tạm `customer_id → dkkd_id`) → `UPDATE cus.customer SET dkkd_id` → `SET NOT NULL` → chuyển tệp → khối `DO` đếm lại (số ĐKKD = số khách, số ảnh = số tệp loại cũ) ném nếu lệch. Viết để chạy lại được (`IF NOT EXISTS`, bỏ qua khách đã có `dkkd_id`).
- [ ] **Step 5:** `KIEM …` → PASS; `make test` → mốc 4279 + ca mới, xanh (mã cũ chưa đọc bảng mới nên không gì đổi). Phá lại: bỏ `chuanMst` ở `INSERT` → ca khớp MST đỏ; bỏ khối kiểm trùng → ca DỪNG đỏ.

### Task 3: Service `customer` đọc/ghi qua ĐKKD; gỡ sáu cột cũ

**Files:**
- Create: `impl/db/migrations/0148_khach_bo_cot_phap_nhan.sql`
- Create: `impl/services/customer/src/dkkd/dkkd.service.ts` (phần tạo + đọc), `dkkd.controller.ts` (rỗng route, đăng ký module)
- Modify: `impl/services/customer/src/customers/customers.service.ts` (mọi `SELECT`/`INSERT`/`UPDATE` chạm `name`, `id_number`, `street_ward`, `owner_name`, `owner_title`, `phone`, `registered_address`; `search`; `create`; `update`; gỡ `assertMstChuaDung`/`khachGiuMst`/`findByIdNumber` và route `kiem-tra-mst`), `customers.controller.ts` (validate thân mới), `internal.controller.ts` (`byId`, `cua-tdv`, `chuyen-tdv`), `giao-hang/giao-hang.service.ts` (`c.name` → JOIN), `customers/xoa-vinh-vien.service.ts` (đọc tên/mã qua JOIN)
- Modify: `impl/tests/http/app.ts` (+ hai helper); mọi tệp kiểm gọi `post('/customers')` hoặc chạm sáu cột bằng SQL (đo lúc viết kế hoạch: **19 tệp, 149 lượt gọi; 5 câu SQL**); `impl/scripts/seed-demo.ts`, `impl/scripts/*` khác ghi `cus.customer`
- Modify: `impl/apps/web/src/lib/loi.ts` (gỡ `CUSTOMER_ID_NUMBER_DUPLICATE`, `CUSTOMER_ID_NUMBER_RETIRED`; thêm mã dưới)
- Test: `impl/tests/http/dkkd.test.ts` (khối *tạo/gắn*), sửa `customer.test.ts`, `khach-hang-hai-o.test.ts`, `so-dien-thoai.test.ts`, `tinh-thanh.test.ts`

**Interfaces:**
- Consumes: `tenHienThi`, `chuanMst` (Task 1); bảng của Task 2.
- Produces:
  - `POST /customers` thân: `{ code, customerType, province, coSoYTe, nguoiPhuTrachMaHang, debtTerm, debtNote?, tdvUserId?, dkkd: { moi: DkkdVao } | { id: string } }`, với `DkkdVao = { ten, soNhaPhuongXa, nguoiDaiDien, chucDanh?, dienThoai?, maSoThue }` (MST bắt buộc ở bản MỚI). (`{ id, sua }` thêm ở Task 5.)
  - `PATCH /customers/:id` chỉ nhận trường điểm bán (+ `tdvUserId` của Quản trị như cũ); thân có `name`/`idNumber`/`streetWard`/`ownerName`/`ownerTitle`/`phone` → `400 CUSTOMER_FIELD_MOVED` (không lặng lẽ bỏ qua — một trình duyệt còn chạy bản cũ sẽ tưởng đã lưu).
  - `GET /customers/:id` trả thêm `tenHienThi` và `dkkd: { id, ten, soNhaPhuongXa, nguoiDaiDien, chucDanh, dienThoai, maSoThue, phienBan, soKhach, soKhachTdvKhac, suaLuc, suaBoiTen, suaDuoc }` (`suaDuoc` dựng ở Task 5; tới đó `false`).
  - Danh sách `GET /customers` mỗi dòng có `tenHienThi`, `province`, `maSoThue`, `dkkdId`; sắp theo `tenHienThi`.
  - Internal `byId`: **cùng mọi khoá cũ** (`name`=Tên HKD, `idNumber`, `streetWard`, `ownerName`, `ownerTitle`, `phone`, `registeredAddress`=`concat_ws(', ', so_nha_phuong_xa, province)`) + `tenHienThi` + `dkkdId`.
  - `DkkdService.taoTrongGiaoDich(c: PoolClient, v: DkkdVao, me: AuthUser): Promise<string>` — bắt `23505` theo tên `uq_dkkd_mst` → `409 DKKD_MST_DUPLICATE` kèm `dkkd` (tóm tắt).
  - Mã lỗi: `CUSTOMER_DKKD_REQUIRED`, `CUSTOMER_FIELD_MOVED`, `DKKD_MST_DUPLICATE`, `DKKD_NOT_FOUND`, `DKKD_TEN_REQUIRED`, `DKKD_SO_NHA_REQUIRED`, `DKKD_NGUOI_DAI_DIEN_REQUIRED`, `DKKD_MST_REQUIRED`, `DKKD_PHONE_INVALID` (luật `0223` dời sang).
  - Test helper: `dkkdMoi(over?: Partial<DkkdVao>): DkkdVao` (MST = `mstDuyNhat()`), `thanKhachHang(over?: Record<string, unknown>): Record<string, unknown>` (mặc định `dkkd: { moi: dkkdMoi() }`).

- [ ] **Step 1: Ca kiểm (đỏ trước)** ở `dkkd.test.ts`: A1, A2, A3, A4, A5 (mỗi trường một ca, không có dòng nào được ghi — đếm ĐKKD trước/sau), A6, A7; G1 (lặp trên `COT_ANH_CHUP_KHACH` của `@csbh/policy/testing`, mỗi hàm lấy giá trị từ kết quả `byId` phải **khác `undefined`**); G2 (khách `street_ward='Số 12 …'`, `province='Hà Nội'` → `registeredAddress === 'Số 12 …, Hà Nội'`); F2 (tìm `Minh Châu` khớp tên HKD, tìm tên CSYT khớp, tìm `0108456721` trả hai khách dùng chung khi cả hai thuộc tdv01, chỉ một khi khách kia thuộc tdv02); F3 (`EXPLAIN` câu tìm trên 5.000 khách + 5.000 ĐKKD nạp tạm trong transaction rồi `ROLLBACK`: kế hoạch có `Bitmap Index Scan` trên cả `ix_customer_search` lẫn `ix_dkkd_search`); F4; F5 (`soKhach`/`soKhachTdvKhac` của `GET /customers/:id`: một khách → 1/0; ba khách, hai của tdv02, một đã xoá → 2/1 khi tdv01 đọc); `PATCH /customers/:id` với `ownerName` → `400 CUSTOMER_FIELD_MOVED`.
- [ ] **Step 2:** `KIEM tests/http/dkkd.test.ts` → FAIL.
- [ ] **Step 3: Migration `0148`** — gỡ trigger `tr_dung_dia_chi_dang_ky` + hàm, gỡ `registered_address`, `uq_customer_id_number`, `ix_customer_search`, sáu cột; dựng `ix_customer_search` mới trên `cus.customer` (`code || ' ' || coalesce(co_so_y_te,'') || ' ' || coalesce(nguoi_phu_trach_ma_hang,'')`) và `ix_dkkd_search` trên ĐKKD (`ten || ' ' || so_nha_phuong_xa || ' ' || coalesce(ma_so_thue,'')`), cả hai `gin_trgm_ops`.
- [ ] **Step 4: Service** — mọi đường đọc JOIN `cus.dang_ky_kinh_doanh d ON d.id = c.dkkd_id`; `search` dùng `c.<biểu thức> ILIKE $1 OR d.<biểu thức> ILIKE $1` (khớp đúng biểu thức chỉ mục). `create`: một transaction — `moi` → `taoTrongGiaoDich`; `id` → `SELECT … FOR SHARE` (404 `DKKD_NOT_FOUND`) → `INSERT cus.customer`. Sự kiện `customer.created` giữ nguyên, thêm `dkkdId` vào payload.
- [ ] **Step 5: Bộ kiểm cũ** — thêm hai helper; chuyển 149 lượt gọi + 5 câu SQL sang hình dạng mới (SQL chạm sáu cột → `UPDATE cus.dang_ky_kinh_doanh … WHERE id = (SELECT dkkd_id …)`). **Đếm số ca từng tệp trước và sau** (`vitest list` hoặc junit) — phải bằng nhau. Ca `0311` *"MST trùng khách đã xoá → `CUSTOMER_ID_NUMBER_RETIRED`"* và ca `0175` MST duy nhất giữa khách: **thay** bằng A3/A12 tương đương, ghi tên ca cũ vào nhật ký.
- [ ] **Step 6: `seed-demo.ts`** — mỗi lượt lập khách gửi `dkkd: { moi }`; SQL thô theo cột mới. Chạy `tests/db/bo-nap-demo.test.ts` → PASS.
- [ ] **Step 7:** `make test` → PASS, tổng ≥ 4279 + ca mới − ca thay (ghi số). Phá lại: G1 — bỏ `d.owner_title` khỏi `SELECT` của `byId` → G1 đỏ ở `kh_chuc_danh_dai_dien_snap`; G2 — đổi dấu ngăn `', '` → `' - '` → G2 đỏ; A3 — bỏ bắt `23505` → 500 thay 409.

### Task 4: Tra MST + dòng nhắc khách đã xoá

**Files:**
- Modify: `impl/services/customer/src/dkkd/dkkd.service.ts`, `dkkd.controller.ts`
- Modify: `impl/apps/web/src/lib/loi.ts` (nếu thêm mã)
- Test: `impl/tests/http/dkkd.test.ts` (khối *tra MST*)

**Interfaces:**
- Produces: `GET /customers/dkkd/tra-mst?mst=` `@Roles('TDV')` → `200 TraMst = { id, ten, soNhaPhuongXa, nguoiDaiDien, chucDanh, dienThoai, maSoThue, soKhach: number, khachDaXoa: { ma: string; tenHienThi: string; tdvTen: string | null }[] }` · `404 DKKD_NOT_FOUND` · `400 DKKD_MST_REQUIRED` khi `chuanMst(mst)` rỗng. Route khai **trước** mọi `@Get(':id')` của controller này.

- [ ] **Step 1: Ca (đỏ trước):** A9 (đúng → 200; `'0108456'` khi chỉ có `0108456721` → 404), A10 (quét JSON trả về: không khoá nào chứa mã/tên của khách đang hợp tác; `khachDaXoa` chỉ khách `NGUNG_HOP_TAC`), A11 (TBP/KT/SA/BLĐ/QT → 403), A12, A13, A14, A15 (thay `identity.ten` ném → vẫn 200, `tdvTen: null`).
- [ ] **Step 2:** `KIEM …` → FAIL.
- [ ] **Step 3:** Cài; `tdvTen` tra một lượt `identity.ten(ids)` cho mọi khách đã xoá, lỗi thì `null` (lối `khachGiuMst` cũ).
- [ ] **Step 4:** `KIEM …` → PASS. Phá lại: bỏ điều kiện `status = 'NGUNG_HOP_TAC'` khi dựng `khachDaXoa` (khách đang hợp tác lọt vào) → A10 đỏ; dùng `LIKE $1 || '%'` → A9 đỏ.
- [ ] **Step 5: Tài liệu + commit** — YCNV: mục khách hàng (ĐKKD, MST duy nhất ở ĐKKD, đảo `0311` + `0175`), Phụ lục B (ba dòng: tách ĐKKD · tỉnh thuộc điểm bán · luật 3.14); `KIEN-TRUC-CSBH.md` (bảng mới, gỡ sáu cột — `tests/db/tai-lieu-luoc-do.test.ts` phải xanh, I5); nhật ký `## P372`; `CLAUDE.md`. `git commit -m "P372: dang ky kinh doanh tach khoi khach hang, MST duy nhat o DKKD, tra MST (0322)"`.

---

## Chặng P373 (`0323`) — Sửa · đổi · vòng đời · ảnh

### Task 5: Sửa ĐKKD — quyền, khoá lạc quan, sự kiện

**Files:**
- Modify: `impl/services/customer/src/dkkd/dkkd.service.ts`, `dkkd.controller.ts`, `customers/customers.service.ts` (`create` nhận `{ id, sua }`)
- Modify: `impl/packages/bus/src/topology.ts` (`reporting: [..., 'dkkd.#']`), `impl/services/reporting/src/reports/sync.service.ts` (`dkkd.*` → `refreshCustomer` cho từng `customerIds`)
- Test: `impl/tests/http/dkkd.test.ts` (khối *sửa*), `impl/tests/http/dkkd-song-song.test.ts`

**Interfaces:**
- Produces:
  - `DkkdService.nguoiSuaDuoc(dkkdId: string): Promise<string[]>` — `tdv_user_id` của khách `status <> 'NGUNG_HOP_TAC'` gắn ĐKKD.
  - `PATCH /customers/dkkd/:id` `@Roles('TDV')`, thân `DkkdVao & { phienBan: number }` → `200 Dkkd` · `403 NOT_DKKD_EDITOR` · `404 DKKD_NOT_FOUND` · `409 DKKD_MST_DUPLICATE` · `409 DKKD_CONCURRENT_UPDATE` kèm `hienTai: Dkkd & { suaBoiTen }`.
  - `UPDATE … SET …, phien_ban = phien_ban + 1, sua_luc = now(), sua_boi = $me WHERE id = $1 AND phien_ban = $2` — 0 dòng thì đọc lại để phân biệt 404 / 409; không đổi trường nào → 200, không `UPDATE`.
  - Sự kiện outbox `dkkd.changed` payload (`kemNguCanh`) `{ entity: 'dkkd', id, dkkdId, customerIds: string[], action: 'UPDATED', before, after, actorId, at }`.
  - `suaDuoc` trong `GET /customers/:id` = `me.id ∈ nguoiSuaDuoc(dkkdId)`.
  - `POST /customers` thêm nhánh `dkkd: { id, sua: DkkdVao & { phienBan } }` — sửa và lập khách **cùng transaction** (A8).

- [ ] **Step 1: Ca (đỏ trước):** B1–B11, B14, D5, D6, A8. B6/B7 ở `dkkd-song-song.test.ts`: B7 dựng hai lời gọi **trước** rồi `Promise.all([p1, p2])` (không `await` trong mảng — bẫy `0197`), đúng một 200 + một 409. B10: sau `pumpOnce()` + reporting app, `rpt.policy_row.tax_id` của hồ sơ tdv01 **và** tdv02 đổi.
- [ ] **Step 2:** `KIEM tests/http/dkkd.test.ts tests/http/dkkd-song-song.test.ts` → FAIL.
- [ ] **Step 3:** Cài như Interfaces; quyền kiểm **trong** transaction sau `FOR UPDATE` dòng ĐKKD.
- [ ] **Step 4:** `KIEM …` → PASS; `tests/http/security.test.ts` (SEC-13, I1) xanh. Phá lại: bỏ `AND phien_ban = $2` → B6 đỏ; đếm cả khách đã xoá trong `nguoiSuaDuoc` → B3 đỏ; bỏ binding `dkkd.#` → B10 đỏ.

### Task 6: Đổi ĐKKD và xoá ĐKKD khi hết khách

**Files:**
- Modify: `impl/services/customer/src/dkkd/dkkd.service.ts` (`xoaNeuHetKhach`), `customers/customers.service.ts` (`doiDkkd`, nhánh xoá hẳn của `ngungHopTac`), `customers/xoa-vinh-vien.service.ts`, `customers.controller.ts`
- Test: `impl/tests/http/dkkd.test.ts` (khối *đổi/vòng đời*), `impl/tests/http/dkkd-song-song.test.ts`

**Interfaces:**
- Consumes: `taoTrongGiaoDich` (Task 3), đường nội bộ xoá tệp của `document` `POST /internal/files/xoa-vinh-vien` (`0313`).
- Produces:
  - `POST /customers/:id/doi-dkkd` `@Roles('TDV')` thân `{ dkkdId: string } | { moi: DkkdVao }` → `200 { id, dkkdId, dkkdCuDaXoa: boolean }` · `403 NOT_OWNING_TDV` · `409 CUSTOMER_RETIRED` · `400 DKKD_SAME` · `404 DKKD_NOT_FOUND` · `409 DKKD_MST_DUPLICATE`.
  - `DkkdService.xoaNeuHetKhach(c: PoolClient, dkkdId: string): Promise<boolean>` — đã giữ `FOR UPDATE` dòng ĐKKD; đếm khách (mọi trạng thái) = 0 → xoá tệp ảnh qua `document` (**trước** dòng, lỗi thì ném — fail closed) → xoá `cus.dkkd_anh` + dòng ĐKKD → outbox `dkkd.purged`.
  - Thứ tự khoá cố định ở **mọi** đường chạm hai ĐKKD: khoá theo `id` tăng dần (chống deadlock C9).
  - `customer.changed` cho khách vừa đổi (reporting đồng bộ).

- [ ] **Step 1: Ca (đỏ trước):** C1–C11, D1–D4. C3: thay client `document` ném một lần → 5xx/503, khách vẫn gắn ĐKKD cũ, ĐKKD cũ còn; gọi lại → 200. C9–C11 ở `dkkd-song-song.test.ts`.
- [ ] **Step 2:** `KIEM …` → FAIL.
- [ ] **Step 3:** Cài; đường gắn (lập khách với `{id}`, đổi sang `{dkkdId}`) cũng `FOR UPDATE` dòng ĐKKD đích rồi kiểm còn tồn tại.
- [ ] **Step 4:** `KIEM …` → PASS. Phá lại: bỏ `FOR UPDATE` ở đường gắn → C10 đỏ (hoặc ghi lý do nếu xanh); xoá dòng trước tệp → C3 đỏ; quên gọi `xoaNeuHetKhach` ở `xoa-vinh-vien` → D4 đỏ.

### Task 7: Ảnh ĐKKD + hồ sơ pháp lý còn ba loại

**Files:**
- Modify: `impl/services/document/src/files/files.service.ts` (`OwnerKind`, `Purpose`, `MIME[DKKD]` = như `PHAP_LY`, nhánh `assertCanRead`/`assertCanAccess` cho `DKKD`), `files.controller.ts` (`purpose` `oneOf` thêm `'DKKD'`), `infra/clients.ts` (`dkkdViewers`, `dkkdEditors`)
- Modify: `impl/services/customer/src/internal.controller.ts` (`GET dkkd/:id/nguoi-xem`, `GET dkkd/:id/nguoi-sua`), `dkkd/dkkd.service.ts` + `dkkd.controller.ts` (ảnh), `customers/customers.service.ts` (`attachDocument` từ chối `GIAY_PHEP_KINH_DOANH`)
- Test: `impl/tests/http/dkkd.test.ts` (khối *ảnh*), `impl/tests/http/document.test.ts` (nhánh `DKKD`)

**Interfaces:**
- Produces:
  - `GET /customers/dkkd/:id/anh` (mọi vai trò đọc được, §6) → `{ id, fileName, objectKey, sizeBytes, uploadedBy, uploadedByTen, uploadedAt }[]`; `POST /customers/dkkd/:id/anh` `@Roles('TDV')` thân `{ fileName, objectKey, sizeBytes }`; `DELETE /customers/dkkd/:id/anh/:anhId` `@Roles('TDV')`.
  - Internal: `nguoi-xem` = hợp của `tdv_user_id` + `cus.customer_access.user_id` của **mọi** khách gắn; `nguoi-sua` = `nguoiSuaDuoc`.
  - `document`: `ownerKind='DKKD'` đọc → `QUAN_TRI` qua như nhánh `CUSTOMER`; còn lại giao `nguoi-xem` ∩ phạm vi; không có → **404** (lối `0299`). Ghi → `me.id ∈ nguoi-sua`.
  - `POST /customers/:id/documents` với `kind: 'GIAY_PHEP_KINH_DOANH'` → `400 DOCUMENT_KIND_MOVED`.

- [ ] **Step 1: Ca (đỏ trước):** E1–E5, F7 (máy chủ).
- [ ] **Step 2:** `KIEM …` → FAIL.
- [ ] **Step 3:** Cài.
- [ ] **Step 4:** `KIEM …` → PASS. Phá lại: nhánh đọc `DKKD` trả 403 thay 404 → E2 đỏ; `nguoi-xem` chỉ lấy khách đầu → E2 (TBP có quyền ở khách thứ hai) đỏ.
- [ ] **Step 5: Tài liệu + commit** — YCNV (quyền sửa/đổi/xoá ĐKKD, vòng đời) + Phụ lục B; HDSD phần TDV (dời sang Task 12 phần ảnh màn hình); nhật ký `## P373`; `CLAUDE.md`. `git commit -m "P373: sua, doi DKKD dung chung, khoa lac quan, anh DKKD, xoa khi het khach (0323)"`.

---

## Chặng P374 (`0324`) — Tên hiển thị khắp nơi

### Task 8: `tenHienThi` thay Tên HKD ở mọi chỗ hiển thị

**Files:**
- Modify: `impl/services/reporting/src/reports/sync.service.ts` (`customer_name` = `cus.tenHienThi`, `customer_name_norm` theo), `infra/clients.ts` (kiểu)
- Modify: `impl/services/policy/src/policies/workflow.service.ts` (2 chỗ `customerName: cus.name`), `policies.service.ts:1018`, `binh-luan/binh-luan.service.ts#tenKhach`, `infra/clients.ts` (kiểu `CustomerInfo` + `tenHienThi`)
- Modify: `impl/services/sla-worker/src/sla.service.ts` (3 chỗ `cus?.name`), `impl/services/customer/src/giao-hang/giao-hang.service.ts:153,513`
- Modify: `impl/services/reporting/src/exports/sheet.ts` (cột *Tên khách hàng* đọc `customerName` — đã là `tenHienThi` sau đồng bộ; kiểm), `impl/apps/web/src/lib/xuat-excel.ts` (bản chép `COLUMNS` nếu đổi nhãn — ca `tests/http/xuat-excel-cot.test.ts`)
- Test: `impl/tests/http/ten-hien-thi.test.ts` (thêm khối đi hết đường)

**Interfaces:**
- Consumes: `tenHienThi` trong internal `byId` (Task 3).
- Produces: `rpt.policy_row.customer_name` = tên hiển thị; mọi `MailEvent.customerName` = tên hiển thị. `kh_ten_snap` **không đổi**.

- [ ] **Step 1: Ca (đỏ trước):** F1 (sửa ĐKKD / sửa CSYT → `rpt.policy_row.customer_name` của mọi hồ sơ của mọi khách gắn đổi), F8 — gửi duyệt một hồ sơ, đọc **Mailpit thật** (lối `0190`): tiêu đề `[CSBH] … — Hộ kinh doanh … (… - …)`; nhắc hạn `sla-worker` cùng; thư giao hàng cùng; file Excel cột *Tên khách hàng* cùng. **Ca quét mã nguồn**: không tệp `.ts` nào trong `services/*/src` khớp `/customerName:\s*\w+\??\.name\b/`. **Chiều ngược**: `kh_ten_snap` của hồ sơ vừa gửi = Tên HKD; bản mềm dựng bằng `document` thật có chữ Tên HKD ở dòng *Tên khách hàng* như cũ. B12, B13, G3, G4.
- [ ] **Step 2:** `KIEM tests/http/ten-hien-thi.test.ts` → FAIL.
- [ ] **Step 3:** Đổi nguồn ở mọi chỗ trong Files.
- [ ] **Step 4:** `make test` → PASS (ca cũ khẳng định tiêu đề thư chứa Tên HKD phải **đổi** theo — ghi tên). Phá lại: trả một chỗ `sla-worker` về `cus?.name` → ca quét + ca thư nhắc đỏ; đổi `kh_ten_snap` sang `tenHienThi` → chiều ngược đỏ.
- [ ] **Step 5: Tài liệu + commit** — YCNV (luật tên hiển thị) + Phụ lục B; nhật ký `## P374`; `CLAUDE.md`. `git commit -m "P374: ten hien thi khach hang theo cong thuc ban mem o moi man hinh, thu va file Excel (0324)"`.

---

## Chặng P375 (`0325`) — Giao diện, demo, tài liệu

### Task 9: Phần thuần giao diện `lib/dkkd.ts`

**Files:**
- Create: `impl/apps/web/src/lib/dkkd.ts`
- Modify: `impl/apps/web/src/components/SuaKhachHang.tsx` (kiểu `KhachHangDayDu` thêm `tenHienThi`, `dkkd`; bỏ sáu trường cũ)
- Test: `impl/tests/web/dkkd.test.tsx` (khối thuần)

**Interfaces:**
- Produces:
  - Kiểu `Dkkd`, `DkkdVao`, `TraMst` khớp máy chủ (Task 3–5).
  - `type TrangThaiGan = { loai: 'nhap' } | { loai: 'dang-tra'; mst: string } | { loai: 'da-co'; mst: string; kq: TraMst } | { loai: 'moi'; mst: string } | { loai: 'da-gan'; dkkd: Dkkd; sua: boolean }`.
  - `taoTraMst(goi: (mst: string, signal: AbortSignal) => Promise<TraMst | null>): (mst: string, xong: (kq: TraMst | null, mst: string) => void) => void` — huỷ lượt trước bằng `AbortController`, chỉ gọi `xong` cho MST **mới nhất**; trễ 400ms (lối `0175`); MST < 10 chữ số sau `chuanMst` (bản chép giao diện, có ca đối chiếu với `@csbh/customer` như `0205`) thì không gọi.

- [ ] **Step 1: Ca (đỏ trước):** W2 dựng bằng `goi` giả trả chậm cho MST A, nhanh cho MST B → `xong` chỉ nhận B; gõ chưa đủ → `goi` không được gọi; ca đối chiếu `chuanMst` hai bản trên cùng bảng ca của Task 1.
- [ ] **Step 2:** `KIEM tests/web/dkkd.test.tsx` → FAIL.
- [ ] **Step 3:** Cài.
- [ ] **Step 4:** `KIEM …` → PASS. Phá lại: bỏ kiểm "MST mới nhất" → W2 đỏ.

### Task 10: Khối ĐKKD trong hộp lập/sửa khách hàng

**Files:**
- Create: `impl/apps/web/src/components/KhoiDkkd.tsx`
- Modify: `impl/apps/web/src/components/SuaKhachHang.tsx` (bỏ sáu ô pháp nhân; khối *Đăng ký kinh doanh* đứng đầu, nhóm *Điểm bán* sau — đúng mockup đã duyệt; nút *Lưu* xám khi chưa gắn hoặc ĐKKD mới thiếu trường)
- Test: `impl/tests/web/dkkd.test.tsx`, sửa `tests/web/sua-khach-hang.test.tsx`

**Interfaces:**
- Consumes: `TrangThaiGan`, `taoTraMst` (Task 9); `POST /customers` thân của Task 3/5.
- Produces: `<KhoiDkkd giaTri={TrangThaiGan} doi={(t: TrangThaiGan) => void} dkkdVao={DkkdVao} doiVao={(v: DkkdVao) => void} />`.

Câu chữ cố định (từ mockup duyệt): tiêu đề *"Đăng ký kinh doanh"*; mô tả *"Nhập mã số thuế trước. Nếu đăng ký kinh doanh đã có trong hệ thống, bạn dùng lại luôn."*; khung *"Đăng ký kinh doanh này đã có trong hệ thống"* + nút *"Dùng đăng ký kinh doanh này"*; *"Chưa có đăng ký kinh doanh nào với mã số thuế này. Khai thông tin bên dưới để tạo mới."*; cảnh báo sửa *"Đăng ký này đang dùng cho N khách hàng. Bấm Lưu là sửa cho cả N; CSBH đã gửi duyệt giữ nguyên thông tin cũ."*; dòng nhắc luật 3.14 *"ĐKKD này có N khách đã xoá: <mã>, do <TDV> phụ trách. Nếu đây là điểm bán cũ quay lại thì nhờ <TDV> khôi phục thay vì lập mới."*

- [ ] **Step 1: Ca (đỏ trước):** W1, W3, W4, W5, W10; `409 DKKD_MST_DUPLICATE` lúc Lưu (người khác vừa tạo) → khối tự chuyển sang *da-co* với ĐKKD trong lỗi.
- [ ] **Step 2:** `KIEM tests/web` → FAIL.
- [ ] **Step 3:** Cài bằng thành phần sẵn có ở `Chung.tsx` (`Truong`, `Nhan`, `BaoLoi`); không thư viện mới.
- [ ] **Step 4:** `KIEM tests/web` → PASS. Phá lại: *Lưu* không xét ĐKKD → W4 đỏ.

### Task 11: Trang khách hàng, hộp Sửa/Đổi ĐKKD, danh sách, kanban

**Files:**
- Create: `impl/apps/web/src/components/DkkdKhachHang.tsx` (`KhoiDkkdTrang`, `HopSuaDkkd`, `HopDoiDkkd`)
- Modify: `impl/apps/web/src/pages/KhachHang.tsx` (tiêu đề `tenHienThi`, dòng phụ *Mã KH · Tỉnh*; khối ĐKKD sau khối điểm bán, trước *Thông tin giao hàng*; thẻ danh sách: tên = `tenHienThi`, phụ = *Tỉnh · MST*), `components/HoSoPhapLy.tsx` (`NHAN_LOAI` bỏ `GIAY_PHEP_KINH_DOANH` khỏi ô chọn, giữ nhãn để tệp cũ — nếu còn — vẫn đọc được), `components/KanbanHoSo.tsx` + `pages/DanhSachHoSo.tsx` (tên 2 dòng + `…` + `title`), `styles/app.css` (lớp mới; nút biểu tượng mới phóng ở khối `pointer: coarse` — `tests/web/cam-ung.test.ts`)
- Test: `impl/tests/web/dkkd.test.tsx`, sửa `tests/web/thong-tin-khach-hang.test.tsx`, `khach-da-xoa.test.tsx`

**Interfaces:**
- Consumes: `GET /customers/:id` (`dkkd`, `tenHienThi`), `PATCH /customers/dkkd/:id`, `POST /customers/:id/doi-dkkd`, ảnh (Task 7) qua `VungTaiLen` sẵn có.
- Produces: không gì cho task khác.

Câu chữ cố định: dòng chân khối *"Dùng chung cho N khách hàng, M khách do trình dược viên khác phụ trách. Sửa ở đây là sửa cho cả N."* (M = 0 thì bỏ vế sau; N = 1 thì không có dòng); *"Sửa lần cuối: <tên> · <dd/mm/yyyy HH:mm>"*; xung đột *"<tên> vừa lưu thay đổi cho đăng ký kinh doanh này lúc <HH:mm>. Bản của bạn chưa được lưu."* + bảng *Vừa được lưu / Bạn đang sửa* + nút *"Tải bản mới rồi sửa tiếp"*; hộp đổi: nút *"Đổi sang đăng ký này"* / *"Tạo và đổi sang đăng ký này"*, khối *"Sau khi đổi"* ba ý như mockup.

- [ ] **Step 1: Ca (đỏ trước):** W6, W7, W8, W9, F5, F6 (nút chỉ khi `suaDuoc`; *Đổi* chỉ TDV phụ trách khách), F7 (giao diện), Review Focus 5 (thẻ kanban với tên 90 ký tự: lớp cắt 2 dòng có mặt + `title` đủ chữ).
- [ ] **Step 2:** `KIEM tests/web` → FAIL.
- [ ] **Step 3:** Cài.
- [ ] **Step 4:** `KIEM tests/web` → PASS; `pnpm build:web` → gói chính dưới trần 250KB (FE-38). Phá lại: tự suy `suaDuoc` từ vai trò thay vì cờ máy chủ → F6 đỏ.

### Task 12: Bộ nạp demo, Hướng dẫn, tài liệu, QA thật, diễn tập nâng cấp

**Files:**
- Modify: `impl/scripts/seed-demo.ts` (ĐKKD dùng chung: ít nhất một ĐKKD gắn một khách tdv01 + một khách tdv02 + một khách đã xoá; một ĐKKD có ảnh), `impl/apps/web/src/lib/huong-dan.ts` + ảnh `apps/web/public/huong-dan/tdv/` (chụp lại hộp lập khách + trang khách hàng — Chrome không giao diện + CDP trên `make demo-mau`, như P312)
- Modify: `agents/YEU-CAU-NGHIEP-VU-CSBH.md` (soát toàn bộ ba chặng), `impl/docs/03-HUONG-DAN-SU-DUNG.md` (TDV: lập khách bằng MST, dùng chung, sửa/đổi, ảnh; Quản trị: chỉ xem ĐKKD), `impl/docs/04-TRIEN-KHAI.md` (nâng cấp có thể DỪNG ở `0147` khi MST trùng sau chuẩn hoá — cách gỡ)
- Test: `impl/tests/db/bo-nap-demo.test.ts` (I4)

- [ ] **Step 1: Ca (đỏ trước):** I4 — sau `seed-demo`, `SELECT dkkd_id FROM cus.customer GROUP BY dkkd_id HAVING count(DISTINCT tdv_user_id) >= 2` có ít nhất một dòng.
- [ ] **Step 2:** Cài bộ nạp; `sg docker -c 'make demo-down'`, `make test` → PASS; rồi `make demo && make demo-mau` chạy hết.
- [ ] **Step 3: QA ảnh thật** — ba khổ 1440/768/390, tài khoản tdv01 và tdv02 trên cùng ĐKKD: lập khách bằng MST đã có (thấy dòng nhắc khi có khách đã xoá), sửa ở tdv01 rồi lưu bản cũ ở tdv02 (thấy hộp xung đột), đổi khách cuối cùng đi (ĐKKD cũ biến mất), không khổ nào cuộn ngang; dán số đo vào nhật ký.
- [ ] **Step 4: Diễn tập nâng cấp (H5)** — chồng cô lập từ ảnh bản đang chạy + dữ liệu giống thật → `./csbh cap-nhat` → kiểm nghiệm 21 ca xanh, `ban-ke` khớp ngoài phạm vi; ghi thời gian và số đo.
- [ ] **Step 5: Tài liệu + commit** — HDSD, `04-TRIEN-KHAI`, nhật ký `## P375` (kết `**N/N xanh.**`), `CLAUDE.md` (mục *XONG — ĐĂNG KÝ KINH DOANH* + chỉ tới hai tài liệu). `git commit -m "P375: giao dien dang ky kinh doanh, ten hien thi, bo nap demo dung chung DKKD, huong dan (0325)"`.
