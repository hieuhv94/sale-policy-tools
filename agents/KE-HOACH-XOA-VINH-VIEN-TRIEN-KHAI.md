# Quản trị xoá vĩnh viễn — Kế hoạch triển khai

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Quản trị hệ thống xem được toàn bộ khách hàng + hồ sơ CSBH (chỉ xem) và *Xoá vĩnh viễn* một hồ sơ, hoặc một khách hàng cùng mọi hồ sơ của nó, khỏi CSDL nghiệp vụ và kho tệp — Nhật ký và bản sao lưu không đụng.

**Architecture:** Mỗi service xoá PHẦN CỦA MÌNH trong một transaction rồi phát một sự kiện `policy.purged` / `customer.purged` qua outbox sẵn có; `document`, `notification`, `reporting` nghe sự kiện ấy để dọn phần của chúng (tệp + object MinIO, thông báo/thư/nhắc, read-model). Hàng đợi tự thử lại nên việc dọn làm lại được; consumer nào gặp sự kiện muộn của đối tượng đã mất thì bỏ qua (reporting đã tự dọn khi `clients.policy()` trả rỗng — `sync.service.ts#refreshPolicy`). Xoá khách: `customer` gọi đường nội bộ của `policy` để xoá hết hồ sơ của khách TRƯỚC (khoá ngoại `pol.policy.customer_id → cus.customer`), rồi xoá dòng khách.

**Tech Stack:** NestJS 10 · Postgres 16 (SQL thuần, migration `.sql`) · RabbitMQ qua `@csbh/bus` · MinIO · React + Vite (không thư viện component) · Vitest (tuần tự, Postgres thật).

**Spec:** `agents/KE-HOACH-XOA-VINH-VIEN.md` (quyết định Q1–Q15). Mockup duyệt: https://claude.ai/artifact/R2st6HCNV5jXTjSQimfGkM

## Global Constraints

- Mọi lệnh docker bọc `sg docker -c '…'`. Demo bật thì KHÔNG chạy gì dùng `compose.test.yml` (kể cả `make typecheck`).
- Mỗi chặng: sửa ở nguồn · viết ca kiểm rồi **phá lại** (đỏ đúng tầng, ca xanh lúc phá thì ghi lý do) · đồng bộ YCNV (thân bài + Phụ lục B) + HDSD nếu luật đổi · mã lỗi mới khai ở `apps/web/src/lib/loi.ts` cùng lượt · mục `## P<số> — …` trong `agents/NHAT-KY-TRIEN-KHAI.md` kết bằng `**N/N xanh.**` · cập nhật `CLAUDE.md` · commit `P<số>: <không dấu>` + dòng `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`, nhánh hiện tại, **không push**.
- Chặng P361–P364, mã thay đổi `0313`–`0316`. Migration tiếp theo là `0142`.
- Nút ghi đúng **"Xoá vĩnh viễn"**. Gõ lại mã: **khớp đúng từng ký tự, PHÂN BIỆT hoa thường**, chỉ bỏ khoảng trắng hai đầu chỗ gõ (`goLai.trim() === ma`). Máy chủ so lại — giao diện xám nút chỉ là tiện lợi.
- **`aud.audit_log` không bị xoá dòng nào**, `trg_audit_immutable` không đổi. Mỗi lượt xoá thêm đúng một dòng nhật ký hành động `PURGED`, không chứa tên khách/giá (chỉ mã + người + lúc).
- **Bản sao lưu (CSDL, kho tệp `pgbackup/kho-tep/…`) không đụng.**
- Chỉ `QUAN_TRI` xoá; trên hồ sơ Quản trị chỉ xem + xoá: không thao tác luồng, không bình luận, không xuất Excel, không tải lên/gỡ tệp; không là người duyệt; không nhận thư/thông báo.
- Xoá hồ sơ: mọi trạng thái; chỉ khi không hồ sơ nào có `supersedes_id` = nó (Q6). CSBH cũ giữ *Hết hiệu lực* (Q5). Xoá khách: kéo theo MỌI hồ sơ của khách, không áp Q6.
- Mọi câu chữ tiếng Việt; không mã máy trên màn hình (trừ cột hành động của màn hình Nhật ký, như hiện nay).

## Review Focus

1. **Hồ sơ đang được người khác thao tác** (TBP bấm Ký, `sla-worker` chuyển *Quá hạn*) đúng lúc Quản trị xoá — lượt kia phải nhận lỗi rõ ràng (404/409), không 500, không dựng lại dòng. Ca kiểm ở Task 2.
2. **Bản cũ trỏ ngược `superseded_by_id`** tới bản đang xoá — phải gỡ trỏ trước, nếu không khoá ngoại làm lượt xoá 500. Ca kiểm ở Task 2.
3. **Sự kiện đến muộn** của hồ sơ đã xoá (outbox đã gửi trước lượt xoá, hàng đợi thử lại) — không được dựng lại `rpt.policy_row` hay `ntf.thong_bao`. Ca kiểm ở Task 3.
4. **Gõ lại mã với chữ hoa/thường khác, thừa khoảng trắng, mã của đối tượng KHÁC** — chỉ trường hợp thừa khoảng trắng hai đầu được qua. Ca kiểm ở Task 2 + Task 6.
5. **MinIO lỗi giữa chừng** khi dọn tệp — consumer ném lỗi để hàng đợi thử lại; lượt sau xoá nốt, không lỗi vì dòng đã mất một nửa. Ca kiểm ở Task 3.

---

## Cấu trúc tệp

| Tệp | Trách nhiệm |
|---|---|
| `impl/db/migrations/0142_quan_tri_xem_toan_bo.sql` | `idn.scope_user_ids`: `QUAN_TRI` đọc toàn bộ như `BAN_LANH_DAO` (Task 1) |
| `impl/db/migrations/0143_xoa_vinh_vien.sql` | `pol.forbid_delete_rejected` cho qua khi phiên mang cờ `csbh.xoa_vinh_vien` (Task 2) |
| `impl/packages/http-kit/src/xoa-vinh-vien.ts` | `maXoaVinhVienKhop(goLai, ma)` — luật so mã DUY NHẤT phía máy chủ (Task 2) |
| `impl/services/policy/src/policies/xoa-vinh-vien.service.ts` | Xem trước + xoá một hồ sơ / mọi hồ sơ của một khách (Task 2, 4) |
| `impl/services/policy/src/policies/xoa-vinh-vien.controller.ts` | `GET/POST /policies/:id/xoa-vinh-vien` (Task 2) |
| `impl/services/policy/src/internal.controller.ts` | thêm `POST /internal/policies/xoa-vinh-vien-theo-khach` (Task 4) |
| `impl/packages/bus/src/topology.ts` | `document` nghe thêm `policy.purged`, `customer.purged` (Task 3) |
| `impl/services/{reporting,notification,document}/…` | handler `*.purged` (Task 3, 4) |
| `impl/services/customer/src/customers/xoa-vinh-vien.service.ts` + route trong `customers.controller.ts` | `GET/POST /customers/:id/xoa-vinh-vien` (Task 4) |
| `impl/apps/web/src/lib/xoa-vinh-vien.ts` | bản chép `maXoaVinhVienKhop` cho giao diện (Task 6) |
| `impl/apps/web/src/components/XoaVinhVien.tsx` | `HopXoaVinhVienHoSo`, `HopXoaVinhVienKhach` (Task 6) |
| `impl/tests/http/xoa-vinh-vien-kit.ts` | `chupBangKe(ids)` — bảng kê chống xoá lan (Task 2) |
| `impl/tests/http/xoa-vinh-vien.test.ts`, `tests/web/xoa-vinh-vien.test.tsx`, `tests/http/quan-tri-xem.test.ts` | ca kiểm |

---

## Chặng P361 (`0313`) — Quản trị xem toàn bộ

### Task 1: Phạm vi đọc của Quản trị = toàn bộ, chỉ xem

**Files:**
- Create: `impl/db/migrations/0142_quan_tri_xem_toan_bo.sql`
- Modify: `impl/services/reporting/src/reports/reports.controller.ts` (hai đường `exports` + `exports/preview` bỏ `QUAN_TRI`)
- Modify: `impl/apps/web/src/lib/can.ts` (`hoSo` thêm `QUAN_TRI`; nút *Xuất Excel*, *Lập hồ sơ* gác theo vai trò, không theo `hoSo`)
- Modify: `impl/apps/web/src/pages/KhachHang.tsx` (gỡ hai khối *"Không khả dụng với vai trò của bạn"* `0133`)
- Modify: `impl/apps/web/src/pages/DanhSachHoSo.tsx`, `KanbanHoSo.tsx`/`lib/kanban.ts` (Quản trị không có *Việc của bạn*, không *Xuất Excel*)
- Modify: `impl/apps/web/src/lib/huong-dan.ts` (phần Quản trị: mục Hồ sơ CSBH chỉ xem)
- Test: `impl/tests/http/quan-tri-xem.test.ts`, `impl/tests/web/quyen.test.ts` (sửa ca `0133`)

**Interfaces:**
- Produces: `idn.scope_user_ids(QUAN_TRI)` trả mọi `app_user.id` (cùng nhánh `BAN_LANH_DAO`). Mọi service đọc phạm vi qua `ScopeClient.userIdsFor` không đổi mã.

- [ ] **Step 1: Ca kiểm HTTP (đỏ trước):** `admin01` — `GET /reports/policies` trả hồ sơ của tdv01 lẫn tdv02; `GET /policies/:id` 200 với hồ sơ bất kỳ; `GET /policies/:id/allowed-actions` = `[]`; `GET /files/:id/link` của bản mềm 200; `POST /policies/:id/binh-luan` 403; `POST /reports/exports` 403; `GET /reports/exports/preview` 403; `POST /files` (mọi `purpose`) 403; `GET /policies/:id/binh-luan/nguoi-nhac` không trả `admin01` cho TDV; danh sách chọn TBP/Kế toán (`/users/approvers?role=…`) không có `admin01`; một vòng duyệt đủ bước không tạo `ntf.thong_bao` nào cho `admin01`.
- [ ] **Step 2: Chạy** `bash kiem.sh tests/http/quan-tri-xem.test.ts` → FAIL (403 `OUT_OF_SCOPE`).
- [ ] **Step 3: Migration `0142`** — `CREATE OR REPLACE FUNCTION idn.scope_user_ids` đổi nhánh `QUAN_TRI` thành `RETURN QUERY SELECT u.id FROM idn.app_user u;` (gộp với nhánh Ban lãnh đạo, giữ chú thích ghi `0313` đảo `0133`). Xoá cache phạm vi: không cần (TTL 60 giây — `AUTH-15`), ghi vào HDSD.
- [ ] **Step 4: Chặn xuất Excel ở máy chủ** — `@Roles('TDV','TBP','KE_TOAN','SALE_ADMIN','BAN_LANH_DAO')` viết BẰNG CHỮ (SEC-13 đọc chuỗi) trên `POST exports`, `GET exports/preview`, `GET exports/:jobId`, `GET exports/:jobId/file`.
- [ ] **Step 5: Giao diện** — `QUYEN_XEM.hoSo` thêm `QUAN_TRI`; `can()` cho *Xuất Excel* thêm khoá riêng `xuatExcel` không có `QUAN_TRI`; `lib/kanban.ts` Quản trị dùng mức không có cột *Việc của bạn*; gỡ khối `0133` và cờ `xemDuocHoSo` ở `ChiTietKhachHang` (vẫn giữ cờ cho vai trò nào thật sự không xem được — hiện không còn ai).
- [ ] **Step 6: Ca giao diện** — Quản trị: menu có *Hồ sơ CSBH* (dãy con của `DIEU_HUONG`, ca `0169` vẫn xanh); trang hồ sơ không có nút thao tác luồng, không ô soạn bình luận, có danh sách bình luận; trang danh sách không có *Lập hồ sơ*, *Xuất Excel*; trang khách có *Lịch sử CSBH*.
- [ ] **Step 7: Chạy** `make test` → PASS (sửa các ca `0133` khẳng định ngược lại — chúng phải ĐẢO, ghi tên vào nhật ký).
- [ ] **Step 8: Phá lại** — trả nhánh `QUAN_TRI` về `RETURN;` (ca HTTP đỏ); bỏ `@Roles` mới ở `exports` (ca 403 đỏ); bỏ `QUAN_TRI` khỏi `hoSo` (ca menu đỏ).
- [ ] **Step 9: Tài liệu + commit** — YCNV mục 2.1 (đảo câu *"không có phạm vi hồ sơ nào"*), Phụ lục B; HDSD phần Quản trị; `KIEN-TRUC-CSBH.md` (phạm vi). `git commit -m "P361: quan tri xem toan bo khach hang va ho so CSBH, chi xem (0313)"`.

---

## Chặng P362 (`0314`) — Xoá vĩnh viễn một hồ sơ (máy chủ)

### Task 2: Đường xoá vĩnh viễn hồ sơ ở `policy`

**Files:**
- Create: `impl/db/migrations/0143_xoa_vinh_vien.sql`
- Create: `impl/packages/http-kit/src/xoa-vinh-vien.ts` (+ export ở `index.ts`)
- Create: `impl/services/policy/src/policies/xoa-vinh-vien.service.ts`, `xoa-vinh-vien.controller.ts` (đăng ký ở `app.module.ts`)
- Create: `impl/tests/http/xoa-vinh-vien-kit.ts`, `impl/tests/http/xoa-vinh-vien.test.ts`
- Modify: `impl/apps/web/src/lib/loi.ts` (mã mới)

**Interfaces:**
- Produces:
  - `maXoaVinhVienKhop(goLai: string, ma: string): boolean` — `goLai.trim() === ma`.
  - `GET /policies/:id/xoa-vinh-vien` (`@Roles('QUAN_TRI')`) → `{ id, code, status, versionNo, khachHang: { id, code, name }, thayThe: { id, code } | null, moiHon: { id, code, versionNo, status }[], soDong, soTep, soBinhLuan }`.
  - `POST /policies/:id/xoa-vinh-vien` body `{ ma: string }` → `200 { ok: true, id, code }`.
  - Lỗi: `404 POLICY_NOT_FOUND` · `409 POLICY_HAS_NEWER_VERSION` (`moiHon` như trên) · `400 PURGE_CODE_MISMATCH`.
  - `XoaVinhVienService.xoaMotHoSo(c: PoolClient, policyId: string, actorId: string): Promise<{ id: string; code: string; customerId: string }>` — xoá TRONG transaction truyền vào, KHÔNG kiểm Q6 (Task 4 dùng lại).
  - Sự kiện `policy.purged`, payload qua `kemNguCanh`: `{ entity: 'policy', id, policyId, customerId, policyCode, customerCode, action: 'PURGED', actorId, at }` — KHÔNG `before`/`after`.
  - `BANG_XOA_HO_SO: readonly { bang: string; khoa: string }[]` (export, cho ca quét lược đồ).
  - Test kit: `chupBangKe(db, giu: { policyIds: string[]; customerIds: string[] }): Promise<Map<string, string>>` — với mỗi bảng ở §5 bản thiết kế, `count|md5(string_agg(t::text,'|' ORDER BY t::text))` của các dòng KHÔNG thuộc id cần xoá.

- [ ] **Step 1: Ca kiểm (đỏ trước)** trong `xoa-vinh-vien.test.ts`, mỗi ca dựng ít nhất HAI hồ sơ cạnh nhau (cùng khách bản cũ hơn + khách khác):
  - `xoá được ở mọi trạng thái` — bảng phủ `STATUSES` (dựng trạng thái bằng SQL như ca `0310`), mỗi trạng thái: 200, mọi bảng trong `BANG_XOA_HO_SO` về 0 dòng cho id ấy, `chupBangKe` trước = sau.
  - `bản giữa bị chặn` — 409 `POLICY_HAS_NEWER_VERSION`, `moiHon[0].code` = bản mới; xoá bản mới xong thì bản giữa 200.
  - `CSBH cũ giữ Hết hiệu lực` — bản cũ `status = 'HET_HIEU_LUC'`, `superseded_by_id IS NULL`.
  - `gõ lại mã`: `'CSBH-…'` khác hoa thường → 400; mã hồ sơ khác → 400; `'  <mã>  '` → 200.
  - `nhật ký giữ nguyên`: số dòng `aud.audit_log WHERE entity_id = id` sau ≥ trước; thêm đúng một dòng `action='PURGED'` có `before_data IS NULL AND after_data IS NULL` (sau `pumpOnce()` + audit app).
  - `đúng lúc người khác thao tác`: thay `clients.*` (như ca `0310`) để chuyển hồ sơ giữa lúc đọc và lúc ghi → lượt xoá vẫn xoá đúng hồ sơ (khoá `FOR UPDATE`), lượt thao tác sau nhận 404.
  - `chỉ Quản trị`: năm vai trò kia 403 ở cả GET lẫn POST.
  - `khoá forbid_delete_rejected vẫn chặn đường khác`: `DELETE FROM pol.policy WHERE id=<DA_XOA>` bằng role `csbh_pol` không cờ → lỗi `restrict_violation`.
  - `ca quét lược đồ`: mọi cột `policy_id` trong schema `pol`/`ntf`/`rpt` + `owner_id` của `doc.stored_file` phải nằm trong `BANG_XOA_HO_SO` ∪ bảng của consumer (Task 3) — bảng mới thêm sau này mà quên là đỏ.
- [ ] **Step 2: Chạy** `bash kiem.sh tests/http/xoa-vinh-vien.test.ts` → FAIL (404 route).
- [ ] **Step 3: Migration `0143`** — `pol.forbid_delete_rejected()`: `IF current_setting('csbh.xoa_vinh_vien', true) IS NOT NULL AND current_setting('csbh.xoa_vinh_vien', true) <> '' THEN RETURN OLD; END IF;` trước phép kiểm cũ; giữ tên hàm, chú thích ghi `0314`.
- [ ] **Step 4: `maXoaVinhVienKhop`** ở `http-kit`.
- [ ] **Step 5: `XoaVinhVienService`** — `xemTruoc(id)`; `xoa(id, ma, me)`: trong một transaction — `SELECT … FOR UPDATE` dòng hồ sơ (404 nếu không có) → so mã (400) → Q6 (`SELECT … WHERE supersedes_id = $1`, 409) → `xoaMotHoSo`. `xoaMotHoSo`: `SET LOCAL csbh.xoa_vinh_vien = '<id>'` → `UPDATE pol.policy SET superseded_by_id = NULL WHERE superseded_by_id = $1` → xoá các bảng `pol.*` không có `ON DELETE CASCADE` (đối chiếu `information_schema` lúc viết) → `DELETE FROM pol.outbox WHERE published_at IS NULL AND (payload->>'policyId' = $1 OR payload->>'id' = $1)` → `DELETE FROM pol.policy WHERE id = $1` → `INSERT` outbox `policy.purged`. Customer code lấy từ `kh_ma_snap` hoặc hỏi `clients.customer` TRƯỚC transaction.
- [ ] **Step 6: Controller** — `@Roles('QUAN_TRI')` viết bằng chữ; validate `{ ma: str(1, 100) }`.
- [ ] **Step 7: `loi.ts`** — `POLICY_HAS_NEWER_VERSION: { dang: 'hop-thoai', tuMayChu: true }`, `PURGE_CODE_MISMATCH: { dang: 'o-nhap', truong: 'ma', tuMayChu: true }`.
- [ ] **Step 8: Chạy** → PASS; **phá lại**: bỏ `SET LOCAL` (ca `DA_XOA` đỏ) · bỏ gỡ `superseded_by_id` (ca CSBH cũ đỏ 500) · bỏ Q6 (ca bản giữa đỏ) · so mã bằng `toLowerCase` (ca hoa thường đỏ) · bỏ `FOR UPDATE` (ca đồng thời đỏ hoặc ghi lý do xanh) · thêm `before` vào payload (ca nhật ký đỏ).

### Task 3: Consumer dọn phần của mình khi có `policy.purged`

**Files:**
- Modify: `impl/packages/bus/src/topology.ts` (`document: ['policy.rejected', 'policy.purged', 'customer.purged']`)
- Modify: `impl/services/reporting/src/reports/sync.service.ts` (`policy.purged` đi cùng nhánh `policy.deleted`; xoá cả `rpt.policy_line`)
- Modify: `impl/services/notification/src/notify/*` (handler `policy.purged`: KHÔNG gửi thư; `DELETE` `ntf.thong_bao`, `ntf.sent_mail`, `ntf.reminder` theo `policy_id`; `ntf.dead_letter` theo `payload->>'policyId'`/`'id'`)
- Modify: `impl/services/document/src/…/consumer` (handler `policy.purged`: mọi `doc.stored_file` `owner_kind='POLICY' AND owner_id=$1` — xoá object MinIO (bỏ qua `NoSuchKey`) rồi xoá dòng; lỗi MinIO khác thì ném để hàng đợi thử lại)
- Test: `impl/tests/http/xoa-vinh-vien.test.ts` (thêm khối)

**Interfaces:**
- Consumes: sự kiện `policy.purged` (Task 2).
- Produces: `BANG_DON_THEO_HO_SO` ở mỗi service (export qua `testing.ts`) cho ca quét lược đồ Task 2.

- [ ] **Step 1: Ca kiểm (đỏ trước):** hồ sơ có bản mềm + scan + tệp bình luận + thông báo + thư đã gửi + nhắc hạn + dòng read-model → xoá → sau `pumpOnce()` và các consumer: 0 dòng ở mọi bảng, `storage.statObject` từng key → không tồn tại; hồ sơ hàng xóm còn đủ (bảng kê). **Sự kiện muộn**: phát lại một `policy.tbp_sign` cũ của hồ sơ đã xoá → không mọc `rpt.policy_row`, không mọc `ntf.thong_bao`. **MinIO lỗi**: thay `storage.removeObject` ném một lần → handler ném; gọi lại handler → xong, không lỗi khi dòng đã mất.
- [ ] **Step 2: Chạy** → FAIL.
- [ ] **Step 3: Ba handler** như phần Files; notification phải chặn TRƯỚC nhánh dựng thư (sự kiện không có `recipients`).
- [ ] **Step 4: Chạy** → PASS; **phá lại** từng handler (mỗi lượt một bảng đỏ); bỏ binding `policy.purged` của `document` (ca tệp đỏ).
- [ ] **Step 5: Tài liệu + commit** — YCNV (mục 4 xoá + mục 10: xoá vĩnh viễn KHÔNG đụng nhật ký, Phụ lục B), `KIEN-TRUC-CSBH.md` (khoá `forbid_delete_rejected` + sự kiện `*.purged`). `git commit -m "P362: xoa vinh vien mot ho so CSBH, cac service don phan cua minh qua su kien (0314)"`.

---

## Chặng P363 (`0315`) — Xoá vĩnh viễn một khách hàng (máy chủ)

### Task 4: Đường xoá vĩnh viễn khách ở `customer` + xoá hồ sơ theo khách ở `policy`

**Files:**
- Modify: `impl/services/policy/src/internal.controller.ts` (route nội bộ)
- Create: `impl/services/customer/src/customers/xoa-vinh-vien.service.ts`; Modify: `customers.controller.ts` (route — khai TRƯỚC `@Get(':id')` nếu là GET con đường chung), `infra/policy.client.ts`
- Modify: notification + document handler cho `customer.purged`
- Test: `impl/tests/http/xoa-vinh-vien.test.ts` (khối khách)

**Interfaces:**
- Consumes: `XoaVinhVienService.xoaMotHoSo` (Task 2), `maXoaVinhVienKhop` (Task 2).
- Produces:
  - `POST /internal/policies/xoa-vinh-vien-theo-khach` (service-only) body `{ customerId, actorId }` → `{ hoSo: { id, code }[] }` — xoá MỌI hồ sơ của khách theo thứ tự `version_no DESC` trong MỘT transaction, mỗi hồ sơ một `policy.purged`.
  - `GET /customers/:id/xoa-vinh-vien` (`@Roles('QUAN_TRI')`) → `{ id, code, name, status, hoSo: { id, code, status, versionNo }[], soTepPhapLy, soGiaoHang }`.
  - `POST /customers/:id/xoa-vinh-vien` body `{ ma }` → `200 { ok: true, id, code, soHoSo }`. Lỗi `404 CUSTOMER_NOT_FOUND`, `400 PURGE_CODE_MISMATCH`.
  - Sự kiện `customer.purged`: `{ entity: 'customer', id, customerId, customerCode, policyIds, action: 'PURGED', actorId, at }`.

- [ ] **Step 1: Ca kiểm (đỏ trước):** khách có 3 phiên bản (Nháp · Đang có hiệu lực · Hết hiệu lực), 2 tệp pháp lý, 1 thông tin giao hàng có yêu cầu chờ duyệt, thông báo giao hàng → xoá → khách + 3 hồ sơ + mọi bảng về 0, object MinIO mất; khách khác cùng TDV và khách trùng tên còn nguyên (bảng kê); mã khách và MST lập lại được (201); gõ mã khác hoa thường 400; khách *Đã xoá* (`NGUNG_HOP_TAC`) cũng xoá được; năm vai trò kia 403; **làm lại được**: thay lượt xoá dòng khách ném lỗi sau khi `policy` đã xoá hồ sơ → 500, khách còn với 0 hồ sơ; gọi lại → 200.
- [ ] **Step 2: Chạy** → FAIL.
- [ ] **Step 3: `policy` route nội bộ** dùng lại `xoaMotHoSo` theo vòng lặp.
- [ ] **Step 4: `customer` service** — so mã → gọi `policy` (fail closed: lỗi thì ném, không xoá khách) → transaction: xoá bảng `cus.*` không cascade, `cus.outbox` chưa gửi của khách, `cus.customer`, `INSERT` outbox `customer.purged`.
- [ ] **Step 5: Handler `customer.purged`** — document: `owner_kind='CUSTOMER' AND owner_id=$1`; notification: `ntf.*` theo `customer_id`.
- [ ] **Step 6: Chạy** → PASS; **phá lại**: xoá khách trước hồ sơ (khoá ngoại 500, ca đỏ) · bỏ handler customer của document (ca tệp pháp lý đỏ) · so mã `toLowerCase` (đỏ).
- [ ] **Step 7: Tài liệu + commit** — YCNV mục 6.1 + Phụ lục B. `git commit -m "P363: xoa vinh vien khach hang keo theo moi ho so (0315)"`.

---

## Chặng P364 (`0316`) — Giao diện, hướng dẫn, QA

### Task 5: Bộ nạp demo có dữ liệu thử để xoá

**Files:** Modify `impl/scripts/seed-demo.ts`.

- [ ] **Step 1:** Thêm khách `KH-TEST-07` (tdv01) với 3 phiên bản như mockup (Hết hiệu lực · Đang có hiệu lực · Nháp) qua đường API thật; in số trong dòng `seed-demo: xong`.
- [ ] **Step 2:** `tests/db/bo-nap-demo.test.ts` vẫn xanh.

### Task 6: Nút và hộp *Xoá vĩnh viễn*

**Files:**
- Create: `impl/apps/web/src/lib/xoa-vinh-vien.ts` (`maXoaVinhVienKhop` bản chép), `impl/apps/web/src/components/XoaVinhVien.tsx`
- Modify: `impl/apps/web/src/pages/ChiTietHoSo.tsx`, `impl/apps/web/src/pages/KhachHang.tsx`, `impl/apps/web/src/lib/can.ts` (khoá `xoaVinhVien: ['QUAN_TRI']`), `impl/apps/web/src/styles/app.css`, `impl/apps/web/package.json` (export `./xoa-vinh-vien`)
- Test: `impl/tests/web/xoa-vinh-vien.test.tsx`, `impl/tests/http/xoa-vinh-vien.test.ts` (ca đối chiếu bản chép ↔ `http-kit`)

**Interfaces:**
- Consumes: hai cặp GET/POST của Task 2, Task 4.
- Produces: `HopXoaVinhVienHoSo({ hoSoId, dong, xong })`, `HopXoaVinhVienKhach({ khachHangId, dong, xong })`.

- [ ] **Step 1: Ca giao diện (đỏ trước):** nút *Xoá vĩnh viễn* chỉ hiện với `QUAN_TRI` (và chỉ trên trang chi tiết, không trên dòng danh sách); hộp hồ sơ bày khách/trạng thái/phiên bản/số dòng-tệp-bình luận, câu *"Không lấy lại được trong phần mềm"*, *"khách sẽ không còn CSBH đang hiệu lực"* khi trạng thái là *Đang có hiệu lực*; nút xám tới khi gõ đúng; gõ đúng chữ khác hoa thường → gợi ý *"Khác chữ hoa / chữ thường — phải gõ đúng từng ký tự."*; `moiHon` khác rỗng → không ô gõ, liệt kê phiên bản mới hơn (mã là liên kết), nút *Đóng*; bấm xoá → `POST` đúng đường, rời về danh sách, thanh nổi *"Đã xoá vĩnh viễn hồ sơ …"*; hộp khách liệt kê mọi hồ sơ (liên kết + `Nhan`), số tệp pháp lý, số thông tin giao hàng, *"Mã khách hàng và mã số thuế được trả lại"*; khổ < 640px hộp trượt từ đáy, ô nhập `font-size: 16px`, nút cao ≥ 44px (ca quét CSS như `0266`).
- [ ] **Step 2: Chạy** `roi.sh`/`kiem.sh tests/web/xoa-vinh-vien.test.tsx` → FAIL.
- [ ] **Step 3: Component + gắn vào hai trang** theo mockup; dùng `HopThoai`, `Nhan`, `Lien`, lớp nút `nut-canh-bao` (viền đỏ) cho nút mở và nút nguy hiểm đặc cho nút xác nhận.
- [ ] **Step 4: Chạy** → PASS; **phá lại**: bỏ vế vai trò (đỏ) · so `toLowerCase` ở bản chép (ca đối chiếu đỏ) · bỏ nhánh `moiHon` (đỏ).

### Task 7: Hướng dẫn + QA thật + chốt chặng

- [ ] **Step 1:** `lib/huong-dan.ts` phần Quản trị: trang *Hồ sơ CSBH (chỉ xem)*, bước *Xoá vĩnh viễn hồ sơ*, *Xoá vĩnh viễn khách hàng* kèm ảnh `public/huong-dan/quan-tri/xoa-vinh-vien-ho-so.png`, `xoa-vinh-vien-khach.png` (chụp bằng Chrome không giao diện + CDP trên `make demo-mau`); `tests/web/huong-dan.test.tsx` xanh.
- [ ] **Step 2: QA thật** 1440/768/390: không cuộn ngang; xoá `KH-TEST-07` qua gateway → kiểm CSDL 0 dòng mọi bảng, MinIO mất object, Nhật ký có dòng `PURGED` và dòng cũ còn; ảnh ở `workspace/qa-p364/`.
- [ ] **Step 3:** `make test` đầy đủ → PASS; YCNV/HDSD cập nhật phần giao diện; nhật ký P364; `CLAUDE.md`. `git commit -m "P364: giao dien xoa vinh vien cho Quan tri, huong dan va QA (0316)"`.
