# Kế hoạch — Quản trị hệ thống XOÁ VĨNH VIỄN hồ sơ CSBH và khách hàng

> Trạng thái: **bản thiết kế, đủ quyết định — chờ duyệt** (23/11/2026). Chưa có mã nào. Sau khi duyệt: mockup giao diện → kế hoạch
> chặng → code. Mã thay đổi dự kiến `0313` trở đi.

## 1. Vì sao

Người dùng tập làm **ngay trên hệ thật** trong giai đoạn đầu, nên hồ sơ CSBH và khách hàng THỬ nằm lẫn với dữ liệu thật:
danh sách, Tổng quan, Thống kê, file Excel đều đếm cả chúng. Các đường xoá hiện có (`Đã xoá` của hồ sơ, `Đã xoá` của
khách) đều **giữ bản ghi** để tra cứu — đúng cho dữ liệu thật, sai cho dữ liệu thử. Quản trị hệ thống cần một đường
**dọn sạch** dữ liệu thử khỏi CSDL.

Đây là việc **dọn rác**, không phải một bước nghiệp vụ trong luồng duyệt.

## 2. Mục tiêu · không làm · không được để xảy ra

**Mục tiêu**
- Quản trị **xem được toàn bộ** khách hàng và hồ sơ CSBH (chỉ xem).
- Quản trị **Xoá vĩnh viễn** một hồ sơ CSBH, hoặc một khách hàng cùng MỌI hồ sơ của khách ấy, **từng cái một**.
- Xoá là **xoá sạch** dữ liệu ấy khỏi CSDL nghiệp vụ và kho tệp — **trừ Nhật ký**, giữ nguyên hoàn toàn (Q12).

**Không làm**
- Không lọc / đoán / đánh dấu dữ liệu thử tự động. Quản trị **tự nhận ra** bằng mã hồ sơ và mã khách hàng.
- Không xoá hàng loạt nhiều đối tượng một lượt (trừ việc xoá khách kéo theo hồ sơ của chính khách ấy).
- **Không đụng tới bản sao lưu** (CSDL lẫn kho tệp). Sao lưu là đường DUY NHẤT để lấy lại khi xoá nhầm.
- Không thu hồi thư đã gửi (không làm được).
- Không làm sống lại CSBH cũ (xem §4.4).

**Không được để xảy ra** (thất bại dù chạy được)
- Xoá lan sang hồ sơ hay khách hàng KHÁC đối tượng đã chọn.
- Xoá dở dang rồi không xoá tiếp được — còn mảnh dữ liệu mồ côi mà không ai thấy.
- Một sự kiện đang trên đường (outbox, hàng đợi) dựng lại dòng vừa xoá.
- Bản thật mất phần so sánh *Bổ sung / Chỉnh sửa / Tỷ lệ CK cũ* vì bản trước nó bị xoá.
- Lượt xoá không để lại dấu nào cho thấy nó đã xảy ra.

## 3. Quyết định đã chốt (khách hàng, 23/11/2026)

| # | Quyết định |
|---|---|
| Q1 | Quản trị nhận ra dữ liệu thử bằng **mã hồ sơ CSBH** và **mã khách hàng**, tự nhớ; xoá **từng cái một** |
| Q2 | **Xoá sạch** dữ liệu ấy (ngoại trừ Nhật ký — xem Q12). Kiểm đủ ca để **không xoá nhầm** sang đối tượng khác |
| Q3 | Giữ **MỘT dòng** nhật ký cho mỗi lượt xoá: mã đã xoá, ai xoá, lúc nào — **không** nội dung. Chỉ hiện ở màn hình *Nhật ký* của Quản trị; không thông báo, không thư; không ai xoá được dòng ấy |
| Q4 | Hộp xác nhận bắt **gõ lại đúng mã** (mã hồ sơ, hoặc mã khách hàng) mới bấm được |
| Q5 | Xoá một CSBH đã **thay thế** CSBH thật của khách → CSBH thật trước đó **vẫn *Hết hiệu lực*** (không sống lại) |
| Q6 | **Chỉ xoá được phiên bản mới nhất** trong chuỗi của khách; bản cũ hơn phải đợi xoá hết các bản mới hơn |
| Q7 | Xoá khách hàng → **mọi CSBH của khách bị xoá theo** trong cùng lượt; hộp xác nhận **liệt kê** từng hồ sơ |
| Q8 | **Quản trị xem được toàn bộ** khách hàng và CSBH — **đảo `0133`** và YCNV mục 2.1 (*"Quản trị đứng ngoài luồng duyệt, không có phạm vi hồ sơ nào"*). Mục *Hồ sơ CSBH* trở lại menu Quản trị |
| Q9 | Nút ghi **"Xoá vĩnh viễn"**, nằm **ngay trên trang khách hàng và trang hồ sơ** (không màn hình riêng) |
| Q10 | Trên hồ sơ, Quản trị **chỉ xem và Xoá vĩnh viễn** — không bình luận, không xuất Excel, không thao tác luồng duyệt |
| Q11 | **Không xoá khỏi bản sao lưu** |
| Q12 | **Nhật ký GIỮ NGUYÊN** (chốt lại 23/11, đảo một nửa Q2): *"nhật ký là audit hệ thống nên cần giữ nguyên"*. Không xoá dòng nhật ký nào của hồ sơ/khách bị xoá — chúng vẫn mang nội dung cũ (phần trước/sau) và vẫn hiện ở *Nhật ký* của Quản trị. Khoá chống sửa nhật ký (YCNV mục 10) **không đổi** |
| Q13 | Ô gõ lại mã là **bước XÁC NHẬN**, không phải chỗ chọn đối tượng — đối tượng đã chọn sẵn vì nút nằm trên chính trang của nó (giải thích lại 23/11) |
| Q14 | Quản trị **mở xem được tệp đính kèm** (bản mềm, bản scan, hồ sơ pháp lý, tệp bình luận) — chỉ xem, không tải lên / gỡ |
| Q15 | Gõ lại mã **PHÂN BIỆT HOA THƯỜNG** — phải khớp đúng từng ký tự của mã |

## 4. Hành vi

### 4.1 Quyền xem của Quản trị (Q8, Q10)

- Phạm vi hồ sơ của Quản trị = **mọi hồ sơ** (hôm nay `scope_user_ids` rỗng → `403 OUT_OF_SCOPE`).
- Mục *Hồ sơ CSBH* trở lại menu; danh sách / Kanban / trang hồ sơ / *Lịch sử CSBH* trên trang khách đều hiện.
  Hai khối *"Không khả dụng với vai trò của bạn"* trên trang khách hàng (`0133`) gỡ.
- **Không có nút thao tác nào** ngoài *Xoá vĩnh viễn*: `allowed-actions` rỗng, không sửa dòng, không bình luận (ô
  soạn ẩn; máy chủ chặn), không *Xuất Excel* (nút ẩn; máy chủ chặn), không lập phiên bản mới.
- **Không nằm trong danh sách chọn người duyệt**, **không nhận thư / thông báo** của hồ sơ — Quản trị không phải một
  bàn duyệt (giữ nguyên các đường tra người nhận hiện có).
- **Xem được tệp đính kèm** (Q14): quyền ĐỌC tệp (`document#assertCanRead`, cả ba đường `meta`/`link`/`read`) mở cho
  Quản trị; quyền GHI (`assertCanWrite`) giữ nguyên — Quản trị không tải lên, không gỡ tệp.
- *Việc trên Tổng quan/Thống kê:* Quản trị đã có Thống kê; Tổng quan của Quản trị giữ như hiện nay (không thêm khối
  việc hồ sơ) — bên dựng quyết.

### 4.2 Xoá vĩnh viễn một hồ sơ CSBH

- Nút **Xoá vĩnh viễn** (kiểu nút nguy hiểm, viền + chữ đỏ như `0293`) trên trang hồ sơ, chỉ Quản trị thấy.
- **Mọi trạng thái** đều xoá được (Nháp, đang chờ ở một bàn, Đang có hiệu lực, Hết hiệu lực, Quá hạn duyệt, Đã xoá).
- **Điều kiện duy nhất (Q6):** không hồ sơ nào khác có `supersedes_id` trỏ tới hồ sơ này. Không thoả → nút vẫn bấm
  được nhưng hộp nói rõ *"còn phiên bản N (mã …) dựa trên hồ sơ này — xoá bản ấy trước"*, mã bấm được, không có ô gõ.
- Hộp xác nhận bày: mã, khách hàng, phiên bản, trạng thái, số dòng sản phẩm, số tệp, số bình luận; câu cảnh báo
  *"Không lấy lại được trong phần mềm"*; ô **gõ lại mã hồ sơ** (Q4) — **đúng từng ký tự, phân biệt hoa thường** (Q15) mới sáng
  nút. *Lựa chọn của tôi:* bỏ khoảng trắng HAI ĐẦU chỗ gõ trước khi so (dán từ chỗ khác hay kèm dấu cách thừa), không
  bỏ gì khác. Máy chủ so lại đúng luật ấy — giao diện xám nút chỉ là tiện lợi.
- Xoá hồ sơ đang **Đang có hiệu lực**: khách thành **không có CSBH hiệu lực** (CSBH trước đó đã *Hết hiệu lực* và
  giữ nguyên — Q5). Hộp nói ra điều ấy.
- Xong → về danh sách hồ sơ, thanh nổi *"Đã xoá vĩnh viễn hồ sơ …"*.

### 4.3 Xoá vĩnh viễn một khách hàng (Q7)

- Nút **Xoá vĩnh viễn** trên trang khách hàng, chỉ Quản trị thấy, ở **mọi trạng thái** của khách (đang hợp tác hay
  *Đã xoá*). Nút *Xoá* thường của TDV giữ nguyên.
- Hộp liệt kê **mọi hồ sơ** của khách (mã bấm được + nhãn trạng thái), số tệp hồ sơ pháp lý, số thông tin giao hàng;
  ô **gõ lại mã khách hàng**.
- Xoá theo **mọi hồ sơ của khách** (không áp Q6 — cả chuỗi biến mất cùng lúc nên không bản nào mất phần so sánh).
- Mã khách hàng và mã số thuế **được trả lại** (dòng biến mất) — lập lại được.

### 4.4 Thứ KHÔNG đổi theo

- CSBH thật đã *Hết hiệu lực* vì bị bản thử thay thế: **giữ *Hết hiệu lực*** (Q5).
- Số dãy mã hồ sơ (`pol.policy_code_seq`) không lùi.
- Thư đã gửi, tệp trong bản sao lưu: còn nguyên (Q11).
- **Mọi dòng nhật ký** — của chính đối tượng lẫn của đối tượng khác có nhắc tới nó: giữ nguyên (Q12).

## 5. Bản đồ dữ liệu phải xoá

Xoá theo **id**, không theo mã (mã sửa được — `0198`, `0226`). Một hồ sơ = một `pol.policy.id`; một khách = một
`cus.customer.id` + mọi `pol.policy.id` của nó.

| Phần | Bảng / chỗ | Khoá |
|---|---|---|
| policy | `pol.policy`, `pol.policy_line`, `pol.policy_event`, `pol.policy_attachment`, `pol.policy_impact`, `pol.sla_reminder`, `pol.binh_luan`, `pol.binh_luan_cam_xuc`, `pol.binh_luan_tep` — **`pol.outbox` KHÔNG dọn** (P365: dòng chưa gửi là nguồn của nhật ký, Q12; `purged` đi sau chúng theo `seq`) | `policy_id` |
| customer | `cus.customer`, `cus.customer_address`, `cus.customer_document`, `cus.customer_access`, `cus.giao_hang`, `cus.giao_hang_yeu_cau` — **`cus.outbox` KHÔNG dọn** (P365, như trên) | `customer_id` |
| document | `doc.stored_file` + **object trong MinIO** (bản mềm `BAN_CSBH`, scan, hồ sơ pháp lý, tệp bình luận, giấy tờ `HO_SO`), `doc.outbox` | theo tệp gắn với hồ sơ/khách |
| notification | `ntf.thong_bao`, `ntf.sent_mail`, `ntf.reminder`, `ntf.dead_letter` (payload nhắc tới) | `policy_id` / `customer_id` |
| reporting | `rpt.policy_row`, `rpt.policy_line` | `policy_id` |

Danh sách trên là **từ lược đồ hôm nay**; bên dựng đối chiếu lại với `information_schema` (cột nào mang `policy_id` /
`customer_id` / `entity_id`) và **thêm một ca kiểm** quét lược đồ: cột mới mang hai khoá ấy mà không có trong danh sách
xoá thì đỏ — để bảng thêm sau này không lặng lẽ thành chỗ sót.

**`aud.audit_log` KHÔNG nằm trong danh sách** (Q12) — và có ca kiểm khẳng định số dòng nhật ký của đối tượng đã xoá
**không giảm**. `aud.forbid_mutation` (`trg_audit_immutable`) không đổi một dòng.

### Khoá chống xoá phải mở có kiểm soát

- `pol.forbid_delete_rejected` — cấm xoá hồ sơ ở trạng thái kết thúc (`DA_XOA`…). Đây là khoá NGHIỆP VỤ, không phải
  khoá nhật ký.

Mở bằng **một lối có kiểm soát duy nhất**, không tắt trigger. Hướng tôi đề xuất (bên dựng chốt cách làm): trigger cho
qua khi phiên mang cờ `SET LOCAL csbh.xoa_vinh_vien = '<id lượt xoá>'`, cờ ấy chỉ đặt trong đường xoá vĩnh viễn của
`policy`. Mọi đường khác vẫn bị chặn như cũ — có ca kiểm chứng minh.

## 6. Ràng buộc kỹ thuật & cách chống rủi ro

1. **Nhiều service, nhiều schema** (policy, customer, document, notification, reporting — `audit` KHÔNG xoá gì, Q12). Không có transaction
   chung. Thiết kế phải **làm lại được** (idempotent): một lượt xoá có id riêng; mỗi phần xoá theo id và không lỗi khi
   không còn gì; bấm lại (hoặc hệ thống tự thử lại) thì xoá tiếp phần sót. Quản trị phải **thấy** khi một lượt chưa
   xong (bên dựng chọn cách: trạng thái lượt xoá, hoặc trang tự báo).
2. **Thứ tự:** đánh dấu đối tượng "đang xoá" TRƯỚC (để không ai thao tác thêm, không sự kiện mới phát ra), xoá các phần
   phụ, xoá dòng gốc SAU CÙNG. Dòng nhật ký Q3 ghi khi bắt đầu, và nói ra nếu chưa xong.
3. **Sự kiện đang trên đường:** outbox của hồ sơ/khách bị xoá phải dọn; consumer (reporting, notification, audit, sla)
   gặp sự kiện của đối tượng không còn tồn tại thì **bỏ qua**, không dựng lại dòng. `sla-worker` không được chạm hồ sơ
   đang xoá.
4. **Người khác đang mở / đang thao tác** trên hồ sơ lúc xoá: lượt của họ nhận lỗi rõ ràng (404 hoặc mã riêng), không
   500, không dựng lại dữ liệu.
5. **Kho tệp:** xoá object trong MinIO SAU khi dòng `doc.stored_file` đã gỡ khỏi mọi chỗ tham chiếu; xoá object hỏng thì
   ghi lại để lượt sau xoá tiếp (không chặn cả lượt). Bản chụp kho tệp trong sao lưu (liên kết cứng, `0250`) **không
   đụng**.
6. **Quyền:** chỉ `QUAN_TRI`; Ban lãnh đạo và mọi vai trò khác 403. Gác ở cả service lẫn giao diện; **SEC-13** (quét
   mọi đường ghi) phải phủ đường mới.

## 7. Rủi ro đã nêu với khách hàng

| # | Rủi ro | Xử lý |
|---|---|---|
| R1 | Không lùi được trong phần mềm | Chấp nhận; lấy lại = phục hồi sao lưu, tức đưa **cả hệ thống** về thời điểm cũ |
| R2 | Dữ liệu thử còn trong các bản sao lưu cũ | Chấp nhận (Q11) — sao lưu là đường duy nhất để lấy lại |
| R3 | Thư đã gửi không thu hồi được | Chấp nhận |
| R4 | ~~Mở một lối qua khoá chống sửa nhật ký~~ — **hết** vì Q12 | Nhật ký giữ nguyên. Hệ quả: nội dung dữ liệu thử còn trong phần trước/sau của các dòng nhật ký cũ (chỉ Quản trị xem) |
| R5 | Xoá dở dang giữa nhiều service | Làm lại được (§6.1), Quản trị thấy lượt chưa xong |
| R6 | Quản trị thấy toàn bộ giá và chiết khấu | Khách hàng chốt (Q8) |
| R7 | Quản trị **mở nhầm trang** (tưởng khách thử, thật ra khách thật) rồi tự gõ đúng mã của trang ấy — bước gõ mã (Q13) chống bấm nhầm, KHÔNG chống nhầm đối tượng | Hộp bày đủ tên khách, trạng thái, danh sách hồ sơ sắp mất TRƯỚC ô gõ; dòng nhật ký Q3 + nhật ký cũ còn nguyên cho biết đã xoá gì để tìm trong sao lưu |

## 8. Ca kiểm bắt buộc (Q2 — "tránh xoá nhầm")

Mỗi ca dựng **ít nhất hai** đối tượng cạnh nhau (cùng khách, khách khác, cùng TDV) và khẳng định đối tượng KHÔNG chọn
còn nguyên **từng byte** (dùng lại cách *bảng kê* của `0246`/`0303`: số dòng + md5 nội dung của mọi bảng liên quan,
trước và sau, chỉ phần của đối tượng đã chọn được phép đổi).

- Xoá hồ sơ: hồ sơ cùng khách (bản cũ hơn), hồ sơ khách khác, hồ sơ cùng mã khác hoa thường — còn nguyên.
- Xoá khách: khách khác cùng TDV, khách trùng tên, hồ sơ của khách khác — còn nguyên.
- Q6: bản giữa bị chặn; xoá bản mới nhất xong thì bản giữa xoá được.
- Q5: CSBH cũ giữ *Hết hiệu lực* sau khi xoá bản thay thế.
- Đủ mọi trạng thái hồ sơ (bảng phủ `STATUSES`, như ca của `0310`).
- Mọi bảng trong §5 về 0 dòng cho đối tượng đã xoá; object MinIO biến mất; **ca quét lược đồ** (§5).
- Nhật ký (Q12): số dòng nhật ký của đối tượng **không giảm**, nội dung không đổi; thêm đúng MỘT dòng *Xoá vĩnh viễn*; dòng ấy không xoá được.
- Khoá `forbid_delete_rejected`: mọi đường khác ngoài lối có kiểm soát vẫn bị chặn (gồm `DELETE` trực tiếp bằng role service).
- Làm lại được: giả lập hỏng giữa chừng (một service chết / MinIO lỗi) → lượt sau xoá nốt, không lỗi.
- Sự kiện muộn: phát một sự kiện của hồ sơ đã xoá → không dòng nào mọc lại ở reporting/notification/audit.
- Gõ sai mã → không xoá; gõ đúng chữ nhưng **khác hoa thường → không xoá** (Q15), cả ở giao diện lẫn máy chủ; thừa
  khoảng trắng hai đầu → vẫn khớp.
- Quyền: mọi vai trò khác 403; Quản trị xem được (kể cả đọc tệp — Q14) nhưng mọi đường thao tác/bình luận/xuất
  Excel/tải lên/gỡ tệp 403.
- Q8: Quản trị thấy mọi hồ sơ ở danh sách, đếm, Kanban; không nằm trong ô chọn người duyệt; không nhận thông báo.
- Mỗi ca phá lại theo luật repo.

## 9. Đồng bộ tài liệu

YCNV (mục 2.1 vai trò Quản trị · mục 4 trạng thái/xoá · mục 10 nhật ký — ghi rõ xoá vĩnh viễn KHÔNG đụng nhật ký · Phụ lục B), HDSD
(phần Quản trị), trang *Hướng dẫn* của Quản trị (kèm ảnh), `KIEN-TRUC-CSBH.md` (khoá `forbid_delete_rejected`, phạm vi Quản trị),
`loi.ts` cho mọi mã lỗi mới.

## 10. Để bên dựng quyết

- Cách đặt lối có kiểm soát qua khoá `forbid_delete_rejected` (§5) — giữ ràng buộc "một lối duy nhất, có ca kiểm".
- Cơ chế điều phối nhiều service (đồng bộ qua HTTP nội bộ từ một service chủ, hay sự kiện) — giữ ràng buộc §6.
- Hình thức báo "lượt xoá chưa xong".
- Mã lỗi và câu chữ (khai ở `loi.ts`).
- Chia chặng (gợi ý: P-a quyền xem của Quản trị · P-b xoá hồ sơ · P-c xoá khách · P-d giao diện + hướng dẫn).

## 11. Còn mở

Không còn điểm nào cần khách hàng trả lời (Q14, Q15 chốt 23/11). Mockup giao diện làm sau khi bản này được duyệt.
