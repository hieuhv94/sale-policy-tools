# Đăng ký kinh doanh (ĐKKD) — tài liệu thiết kế

> Trạng thái: **mockup đã duyệt 03/12/2026**, mọi câu hỏi đã chốt cùng ngày, tài liệu này chờ duyệt.
> Mockup: https://claude.ai/artifact/GgJjC85UXu74R21cvxAdRU — **link đã chết** (artifact bị xoá sau khi duyệt). Bản gốc
> 11 khung nằm ở thư mục nháp của phiên 03/12; mockup vẽ tiêu đề = *Tên cơ sở y tế*, đã bị luật 3.8 thay.
> Dự kiến: chặng `P372`…, mã thay đổi `0322`…, migration `0146`…

## 1. Vì sao

Một pháp nhân (một tờ giấy ĐKKD, một mã số thuế) có thể có **nhiều điểm bán**. Mỗi điểm bán do **một TDV
khác nhau** phụ trách và có **CSBH riêng** (giá, chiết khấu riêng). Ví dụ: Hộ kinh doanh Nhà thuốc Minh Châu có điểm
Cầu Giấy (TDV An), Hà Đông (TDV Bích), Bắc Ninh (TDV Nam).

Hiện hệ thống coi *khách hàng = pháp nhân* và bắt **MST duy nhất trên mọi khách, kể cả khách đã xoá** (`0175`,
`0311`, chỉ mục `cus.uq_customer_id_number`). TDV thứ hai **không lập được** khách cho điểm bán của mình.

Cách giải quyết: tách thông tin pháp nhân ra thành thực thể **Đăng ký kinh doanh**. Mỗi khách hàng (điểm bán) trỏ tới
**đúng một** ĐKKD; một ĐKKD có **nhiều** khách hàng. Luật MST duy nhất **chuyển từ khách hàng sang ĐKKD**.

> Đây là lượt **đảo** câu chốt của `0311` (*"cùng mã số thuế là cùng một pháp nhân, nên không thể có 2 khách có cùng
> mã số thuế"*): nửa đầu vẫn đúng, nửa sau thôi đúng — một pháp nhân giờ có nhiều khách hàng. Ghi vào Phụ lục B.

## 2. Mục tiêu · không làm · phản mục tiêu

**Mục tiêu**
- Nhiều điểm bán dùng chung một ĐKKD; MST duy nhất ở cấp ĐKKD.
- Lập/sửa khách hàng: gắn ĐKKD bắt đầu bằng **ô MST** — MST đã có thì gợi ý *Dùng ĐKKD này*, chưa có thì khai để tạo
  mới. Đổi sang ĐKKD khác (đã có hoặc tạo mới).
- Mọi TDV có khách đang hợp tác gắn với ĐKKD đều **sửa được** ĐKKD đó; không ai ghi đè lặng lẽ thay đổi của người khác.
- Khối ĐKKD trên trang khách hàng có phần **ảnh giấy ĐKKD** riêng.
- Tiêu đề khách hàng = **Tên cơ sở y tế**.
- **Bộ ca kiểm phủ mọi thao tác trên ĐKKD của một hoặc nhiều TDV** (§10) — yêu cầu của khách hàng.

**Không làm**
- Không có menu / màn hình danh sách ĐKKD riêng; ĐKKD chỉ sống qua khách hàng.
- Không tìm ĐKKD theo tên — chỉ tra **đúng MST** (tránh lộ pháp nhân của khách TDV khác).
- **Không thông báo** (chuông/thư) khi ĐKKD dùng chung bị sửa — chỉ dòng *"Sửa lần cuối: <tên>, <giờ>"* (chốt 03/12).
- Không có luồng duyệt cho thay đổi ĐKKD.
- Không đổi mẫu văn bản (`.docx`): các khoá in (`ten_khach_hang`, MST, người đại diện…) giữ nguyên tên, chỉ đổi nguồn.

**Phản mục tiêu** (chạy được mà vẫn là hỏng)
- Một TDV lưu đè thay đổi của TDV khác mà không ai biết.
- Hồ sơ CSBH **đã gửi duyệt** đổi nội dung vì ĐKKD bị sửa sau đó (ảnh chụp `0101` phải giữ).
- TDV nhìn thấy danh sách / tên khách hàng của TDV khác qua ĐKKD dùng chung.
- ĐKKD mồ côi (không khách nào gắn) còn nằm lại, hoặc khách trỏ tới ĐKKD đã xoá.
- Một lượt *Lưu* để lại nửa việc (ĐKKD đã tạo/sửa mà khách không lưu được, hoặc ngược lại).

## 3. Luật đã chốt với khách hàng (03/12/2026)

1. Trường của **ĐKKD**: Tên Hộ kinh doanh/Tên Công ty · Số nhà, phường xã (theo ĐKKD) · Người đại diện · Chức danh
   người đại diện · Số điện thoại · Mã số thuế. Cộng một phần **ảnh chụp giấy ĐKKD**.
2. **Tỉnh/Thành phố thuộc điểm bán** (khách hàng), không thuộc ĐKKD. Hệ quả: dòng địa chỉ đăng ký in trên tờ CSBH ghép
   *Số nhà, phường xã* (ĐKKD) + *Tỉnh/TP* (điểm bán).
3. Khách hàng giữ: Mã KH · Loại KH · Tên cơ sở y tế · Tên người phụ trách · Tỉnh/TP · Công nợ · TDV phụ trách · Thông
   tin giao hàng · Hồ sơ pháp lý · CSBH. **Không còn ô SĐT riêng** (SĐT chuyển sang ĐKKD).
4. Mỗi khách hàng **đúng một** ĐKKD.
5. TDV tạo ĐKKD mới hoặc gắn ĐKKD đã có khi **lập** hoặc **sửa** khách hàng; ở bước nhập MST, nếu MST đã có (có thể do
   TDV khác tạo) thì hệ thống gợi ý áp luôn ĐKKD ấy.
6. **Hai (nhiều) TDV cùng sửa một ĐKKD là chấp nhận được.** Chỉ cần dòng *Sửa lần cuối*, không thông báo.
7. **Hồ sơ pháp lý của khách hàng giữ nguyên** (có thể chứa giấy tờ của người phụ trách), **bỏ loại *Giấy đăng ký kinh
   doanh*** khỏi ô chọn; tệp cũ loại ấy chuyển sang ảnh của ĐKKD lúc nâng cấp.
8. **TÊN HIỂN THỊ của khách hàng = `Tên HKD/Công ty (Người phụ trách - Tên cơ sở y tế)`** ở **mọi** chỗ hiển thị:
   tiêu đề lớn trang khách hàng, danh sách khách hàng, thẻ kanban + danh sách hồ sơ, Tổng quan, tiêu đề và thân thông
   báo/thư, cột *Tên khách hàng* của file Excel xuất (chốt 03/12 — lần hỏi đầu chốt *Tên cơ sở y tế*, lần hai đổi sang
   công thức của bản mềm **bỏ phần tỉnh**). Dòng phụ dưới tiêu đề trang khách hàng: *Mã KH · Tỉnh*. Bản in CSBH/hợp
   đồng **không đổi** (đã ghép công thức kèm tỉnh từ `0297`).
9. CSBH chụp thông tin ĐKKD lúc gửi duyệt như hiện nay; sửa ĐKKD không đổi CSBH đã gửi/đang hiệu lực.
10. Nâng cấp: MST đang duy nhất nên **mỗi khách hiện có thành một ĐKKD riêng**, không gộp gì.
11. Không có nút xoá ĐKKD; ĐKKD tồn tại khi còn ít nhất một khách gắn (kể cả khách đã xoá thường — MST vẫn giữ chỗ).
    ĐKKD tự biến mất khi khách cuối cùng đổi sang ĐKKD khác, bị xoá hẳn (`0034`) hoặc bị Quản trị *Xoá vĩnh viễn*.
12. Chỉ TDV phụ trách khách được **đổi** ĐKKD của khách đó; đổi được cả khi khách có CSBH hiệu lực.
13. Hai người cùng mở rồi cùng lưu: người lưu sau bị báo *"vừa được người khác sửa"*, thấy bảng so sánh, tải lại rồi
    sửa tiếp (khoá lạc quan).

14. **MST thuộc một ĐKKD có khách ĐÃ XOÁ: vẫn gợi ý *Dùng ĐKKD này* như thường, kèm dòng nhắc** — *"ĐKKD này có 1
    khách đã xoá: KH-0039, do Nguyễn Văn An phụ trách. Nếu đây là điểm bán cũ quay lại thì nhờ An khôi phục thay vì lập
    mới."* Thay luật chặn `CUSTOMER_ID_NUMBER_RETIRED` của `0311`. Lý do: chủ cũ mở điểm bán mới là việc hợp lệ, và chặn
    thì TDV mới bị kẹt (chỉ TDV phụ trách khách đã xoá khôi phục được) hoặc phải dùng lại mã khách cũ — trộn lịch sử CSBH
    của hai điểm bán. Cái giá đã nêu và được chấp nhận: TDV bỏ qua dòng nhắc trong trường hợp *điểm bán cũ quay lại* thì
    một điểm bán có hai mã khách, lịch sử tách đôi, không có nút gộp.

(Từ 2 tới 14: tôi đề xuất trong lúc hỏi đáp, khách hàng đồng ý.)

## 4. Mô hình dữ liệu (đề xuất — tên cột là quyết định của người làm)

```sql
CREATE TABLE cus.dang_ky_kinh_doanh (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ten              text NOT NULL,          -- Tên HKD/Công ty   (từ cus.customer.name)
  so_nha_phuong_xa text NOT NULL,          -- (từ street_ward)
  nguoi_dai_dien   text NOT NULL,          -- (từ owner_name)
  chuc_danh        text,                   -- (từ owner_title, luật 0223: lưu câu chữ)
  dien_thoai       text,                   -- (từ phone, luật 0223: 10 chữ số, lưu bản chuẩn)
  ma_so_thue       text,                   -- (từ id_number) NULL chỉ ở dòng nâng cấp từ khách thiếu MST
  phien_ban        integer NOT NULL DEFAULT 1,   -- khoá lạc quan
  tao_luc timestamptz NOT NULL DEFAULT now(), tao_boi uuid NOT NULL,
  sua_luc timestamptz NOT NULL DEFAULT now(), sua_boi uuid NOT NULL
);
CREATE UNIQUE INDEX uq_dkkd_mst ON cus.dang_ky_kinh_doanh (ma_so_thue) WHERE ma_so_thue IS NOT NULL;

ALTER TABLE cus.customer ADD COLUMN dkkd_id uuid REFERENCES cus.dang_ky_kinh_doanh(id);  -- NOT NULL sau khi chép
CREATE INDEX ix_customer_dkkd ON cus.customer (dkkd_id);

CREATE TABLE cus.dkkd_anh (               -- ảnh giấy ĐKKD, cùng hình cus.customer_document
  id uuid PRIMARY KEY, dkkd_id uuid NOT NULL REFERENCES cus.dang_ky_kinh_doanh(id),
  file_name text NOT NULL, object_key text NOT NULL, size_bytes bigint NOT NULL,
  uploaded_by uuid NOT NULL, uploaded_at timestamptz NOT NULL DEFAULT now()
);
```

- **Sáu cột cũ của `cus.customer` (`name`, `id_number`, `street_ward`, `owner_name`, `owner_title`, `phone`) GỠ HẲN**
  sau khi chép, cùng `uq_customer_id_number`. Giữ bản sao là dựng hai câu trả lời cho cùng một câu hỏi (`0085`).
- `registered_address` (cột dẫn xuất + trigger `tr_dung_dia_chi_dang_ky`, `0175`) không còn dựng được trong một bảng:
  tính trong câu `SELECT` = `concat_ws(', ', d.so_nha_phuong_xa, c.province)`. Gỡ cột + trigger hay giữ cột do trigger
  trên cả hai bảng dựng là việc của người làm; **chuỗi trả ra phải y như hôm nay** (ca §10-G2).
- `ix_customer_search` (GIN trigram, CUST-17) đang chứa `name`/`registered_address`/`id_number` — phải dựng lại sao
  cho tìm theo **Tên CSYT, Tên HKD, MST** vẫn đi chỉ mục (gợi ý: GIN trên cả hai bảng + `OR`).
- MST chuẩn hoá ở đường vào như hiện nay (khoảng trắng, dấu chấm); dùng chung một hàm cho tra, tạo, sửa.
- Thông tin giao hàng (`cus.giao_hang`), `cus.customer_access`, `cus.customer_document` không đổi.

## 5. API (đề xuất)

Mọi đường nằm ở service `customer`. Prefix là quyết định của người làm; **prefix mới thì sửa `gateway/routes.ts`**,
`tests/http/gateway.test.ts` quét decorator nên quên là đỏ.

| Đường | Ai | Việc |
|---|---|---|
| `GET …/dkkd/tra-mst?mst=` | TDV | Khớp **đúng** MST (sau chuẩn hoá) → tóm tắt ĐKKD + `soKhach` (đang hợp tác); không khớp → `404 DKKD_NOT_FOUND` (là câu trả lời, giao diện dùng `la404`). **Khai trước `:id`** (bẫy `0175`). Không trả tên/mã khách **đang hợp tác** nào; **ngoại lệ duy nhất** là `khachDaXoa: [{ ma, tenHienThi, tdvTen }]` cho dòng nhắc của luật 3.14 — cùng mức lộ mà `CUSTOMER_ID_NUMBER_RETIRED` đã có từ `0311`. |
| `POST /customers` | TDV | Thân thêm `dkkd: { id }` **hoặc** `dkkd: { moi: {…6 trường} }` **hoặc** `dkkd: { id, sua: {…, phienBan} }`. Một transaction cho cả ĐKKD lẫn khách. |
| `PATCH /customers/:id` | TDV phụ trách | Chỉ trường điểm bán (luật `0227`, `0312` giữ nguyên). |
| `PATCH …/dkkd/:id` | người sửa được (§6) | Sáu trường + `phienBan`. Lệch phiên bản → `409 DKKD_CONCURRENT_UPDATE` kèm bản hiện tại + người/giờ sửa cuối. Không đổi gì → 200, không tăng phiên bản. |
| `POST /customers/:id/doi-dkkd` | TDV phụ trách | `{ dkkdId }` hoặc `{ moi }`. Cùng transaction: gắn khách sang ĐKKD đích; ĐKKD cũ hết khách thì xoá (§7). |
| `GET/POST/DELETE …/dkkd/:id/anh` | đọc: §6 · ghi: người sửa được | Như *Hồ sơ pháp lý* (`0299`): tệp qua `document`, mục đích tệp **mới** `DKKD` (migration `ADD VALUE` riêng tệp — bẫy `0225`), đọc không được → **404 không 403**. |
| `GET /customers/:id` (+ internal) | như cũ | Trả thêm khối `dkkd { id, …6 trường, phienBan, soKhach, soKhachTdvKhac, suaLuc, suaBoiTen, suaDuoc }`. |

**Internal API (`customer/internal.controller#byId`) giữ nguyên HÌNH DẠNG** (`name`, `idNumber`, `streetWard`,
`ownerName`, `ownerTitle`, `phone`, `registeredAddress`…), chỉ đổi nguồn sang JOIN ĐKKD — lối `0138`/`0154`:
`policy`, `document`, `reporting`, `sla-worker` không phải sửa dòng logic nào. **Bẫy `0128`**: `SELECT` liệt kê từng
cột; thiếu một cột là `undefined` lặng lẽ ở ba service.

Mã lỗi mới (khai câu ở `apps/web/src/lib/loi.ts` cùng lượt — `0088`): `DKKD_NOT_FOUND`, `DKKD_MST_DUPLICATE` (kèm tóm
tắt ĐKKD đang giữ MST), `DKKD_CONCURRENT_UPDATE`, `NOT_DKKD_EDITOR`, `DKKD_SAME` (đổi sang chính nó),
`CUSTOMER_DKKD_REQUIRED`, cùng các mã *thiếu trường* của ĐKKD. `CUSTOMER_ID_NUMBER_DUPLICATE` /
`CUSTOMER_ID_NUMBER_RETIRED` **gỡ** (luật 3.14), cùng câu của chúng ở `loi.ts`.

## 6. Phân quyền

| Việc | Ai |
|---|---|
| **Sửa ĐKKD**, thêm/xoá ảnh | TDV phụ trách **ít nhất một khách ĐANG HỢP TÁC** gắn với ĐKKD. Chỉ có khách đã xoá → không (nhất quán `0312`). |
| **Đổi** ĐKKD của một khách | TDV phụ trách **chính khách đó**, khách đang hợp tác. TDV khác dùng chung ĐKKD → 403. |
| Tra MST | TDV (người lập khách). |
| **Đọc** ĐKKD + ảnh | Ai đọc được **ít nhất một** khách gắn với nó (TDV, TBP/KT/SA qua `customer_access`, Ban lãnh đạo, Quản trị). |
| Quản trị, Kế toán, Sale Admin, TBP, BLĐ | **Chỉ xem**, không nút nào — cùng lẽ `0227` (*chỉ TDV phụ trách sửa thông tin khách*). *(tôi tự quyết)* |

Quyền sửa là **dẫn xuất** từ bảng khách hàng, không lưu thành cột: đổi TDV phụ trách (Quản trị, `0085`, bàn giao lúc
vô hiệu hoá tài khoản) tự chuyển quyền sửa ĐKKD theo.

Khối ĐKKD chỉ cho biết **số lượng** khách dùng chung (*"Dùng chung cho 3 khách hàng, 2 khách do TDV khác phụ trách"*),
**không bao giờ** tên hay mã khách của TDV khác. *(tôi tự quyết)*

## 7. Vòng đời

- **Tạo**: chỉ qua lập khách hàng hoặc *Đổi → tạo mới*. Hai lượt tạo cùng MST song song (bấm đúp, hai TDV): `uq_dkkd_mst`
  chặn; lượt thua bắt `23505` **theo tên chỉ mục** (`0197`) → `409 DKKD_MST_DUPLICATE` kèm ĐKKD vừa tạo, giao diện
  chuyển sang gợi ý *Dùng ĐKKD này*.
- **Xoá ĐKKD** chỉ xảy ra khi khách cuối cùng rời nó: đổi ĐKKD, xoá hẳn khách chưa có hồ sơ (`0034`), *Xoá vĩnh viễn*
  (`0313`/`0315`). Cùng transaction, **khoá dòng ĐKKD `FOR UPDATE` trước**, đếm lại khách, xoá ảnh trên kho **trước**
  dòng và fail closed — đúng bài học `0317` (P365) và XVV-3/XVV-4. Xoá khách thường (`NGUNG_HOP_TAC`) **giữ** ĐKKD.
- **Gắn khách mới vào một ĐKKD đang bị xoá** (khe giữa hai lượt): khoá dòng ĐKKD cũng ở đường gắn; khách không bao giờ
  trỏ tới ĐKKD đã xoá (FK chặn ở đáy).
- **Khôi phục khách** (`0311`): ĐKKD vẫn còn vì khách đã xoá giữ liên kết; khách thấy giá trị ĐKKD mới nhất.

## 8. Ảnh hưởng tới phần còn lại

| Chỗ | Việc |
|---|---|
| `policy` — ảnh chụp `ANH_CHUP_KHACH` (13 cột) | Không đổi mã nếu internal API giữ hình dạng. `kh_ten_snap` = Tên HKD; `kh_dia_chi_dang_ky_snap` = số nhà (ĐKKD) + tỉnh (điểm bán). |
| `policy` — chốt gửi duyệt | Không đổi: từ `0297` MST là `de-trong` (không chặn); hai ô chặn là *Tên cơ sở y tế* + *Người phụ trách* — vẫn ở khách hàng. |
| `document` — bản mềm, hợp đồng | Không đổi mẫu. Ca kiểm đọc PDF/DOCX ra đúng chữ. |
| `reporting` | `rpt.policy_row` đồng bộ theo `customer.*`. **Sửa ĐKKD phát `customer.changed` cho TỪNG khách gắn** (cùng transaction, qua outbox). |
| Nhật ký (audit) | Sửa/đổi/tạo ĐKKD, thêm/xoá ảnh ghi nhật ký như sửa khách hàng. |
| **Tên hiển thị** (luật 3.8) | Dựng ở **MỘT hàm** trong `customer` (dữ liệu của nó), trả thêm trường `tenHienThi` ở API công khai, internal API và payload sự kiện. Đổi nguồn ở: `rpt.policy_row.customer_name` (+ `_norm`), `workflow.service` (`customerName: cus.name` ×2), `policies.service`, `sla-worker` (×3), bình luận, giao hàng (thư), `xuat-excel`/`exports/sheet.ts`, kanban, Tổng quan, `KhachHang.tsx` (tiêu đề + thẻ). **`kh_ten_snap` vẫn là Tên HKD** — nó là nguồn in, không phải tên hiển thị. Giao diện KHÔNG tự ghép lại chuỗi. |
| Hồ sơ pháp lý | Ô chọn còn ba loại (GPP · CCCD · Khác); máy chủ từ chối `GIAY_PHEP_KINH_DOANH` cho tệp **mới**. |
| Trang hồ sơ CSBH (*Thông tin chung*) | Không đổi nhãn; dữ liệu qua ảnh chụp/đọc sống như cũ. |
| `scripts/seed-demo.ts` | Lập ĐKKD trước khách; **ít nhất một ĐKKD dùng chung giữa hai TDV** (tdv01 + tdv02) để demo; `tests/db/bo-nap-demo.test.ts` đối chiếu cột SQL thô. **Lần thứ tư bộ nạp demo có thể bị quên** — đưa vào chặng. |
| Trang *Hướng dẫn* (TDV) | Chụp lại ảnh hộp lập khách + trang khách hàng. |
| Tài liệu | YCNV (thân bài + Phụ lục B, đảo `0311`) · HDSD · KIEN-TRUC (bảng mới — `tai-lieu-luoc-do.test.ts`). |

Khách cũ chưa khai *Người phụ trách* hoặc *Tên cơ sở y tế* (`0297`, NULL): bỏ phần rỗng — thiếu cả hai thì chỉ còn
*Tên HKD/Công ty*, thiếu một thì ngoặc chỉ còn phần có. Chuỗi dài (~80 ký tự): thẻ kanban, dòng chuông, thẻ danh sách
xuống tối đa **2 dòng** rồi cắt `…`, chuỗi đủ ở `title` + trình đọc màn hình. *(tôi tự quyết)*

## 9. Nâng cấp hệ thống đang chạy

Đi qua `./csbh cap-nhat` như mọi bản (sao lưu → kiểm nghiệm chồng riêng → migrate → dựng). Migration:

1. Tạo bảng; **mỗi khách → một ĐKKD** chép sáu trường (kể cả khách đã xoá); gắn `dkkd_id`; `SET NOT NULL`.
2. Khách MST NULL → ĐKKD MST NULL (chỉ mục phần cho phép).
3. Tệp `cus.customer_document` loại `GIAY_PHEP_KINH_DOANH` → chuyển sang `cus.dkkd_anh` của ĐKKD tương ứng (**cùng
   object, không chép byte**); mục đích tệp phía `document` đổi theo nếu quyền đọc tra theo mục đích.
4. Gỡ sáu cột cũ + chỉ mục cũ; dựng lại chỉ mục tìm kiếm.
5. **DỪNG** nếu đếm sau ≠ đếm trước (số ĐKKD ≠ số khách, số tệp chuyển ≠ số tệp loại ấy).
6. Chạy lần hai không đổi gì.

Sau migration này `lui-lai` không dùng được (luật hiện hành).

## 10. Ca kiểm

Mỗi ca: viết → xanh → **phá lại** đúng bản sửa → đỏ **ở đúng tầng** (CLAUDE.md). Ca nào xanh lúc phá thì ghi lý do.
Ca song song phải chạy **thật sự song song** — không `await` trong mảng `Promise.all` (bẫy `0197`). Mọi lượt lập khách
dùng `mstDuyNhat()`.

**A. Tạo / gắn — một TDV**
- A1 Lập khách + ĐKKD mới (MST chưa có) → đúng 1 ĐKKD + 1 khách; `tao_boi`/`sua_boi` = TDV.
- A2 Lập khách gắn ĐKKD đã có → không tạo ĐKKD thứ hai; `soKhach` = 2.
- A3 Lập khách gửi `moi` với MST đã có → `409 DKKD_MST_DUPLICATE` kèm tóm tắt; không gắn lặng lẽ.
- A4 MST chuẩn hoá: `0108 456.721` tra/khớp `0108456721`; lưu bản chuẩn.
- A5 Thiếu từng trường bắt buộc của ĐKKD mới → 400 mã riêng từng trường; không có gì được ghi.
- A6 SĐT ĐKKD không đủ 10 số → 400 (luật `0223` dời sang ĐKKD); chức danh ngoài danh sách lưu như *Khác*.
- A7 Khách không kèm ĐKKD → `400 CUSTOMER_DKKD_REQUIRED`.
- A8 Lập khách gắn ĐKKD + `sua` trong cùng lượt → một transaction; khách lỗi (mã trùng) thì ĐKKD **không** đổi.
- A9 Tra MST: khớp đúng → 200 + `soKhach`; tiền tố / một phần MST → 404 (không có tìm gần đúng).
- A10 Tra MST không trả tên/mã khách **đang hợp tác** nào của TDV khác (quét khoá JSON); `khachDaXoa` chỉ chứa khách đã xoá.
- A11 Tra MST bằng TBP/KT/SA/BLĐ/QT → 403.
- A12 ĐKKD chỉ còn khách **đã xoá** (của TDV khác): tra → 200 + `khachDaXoa` đủ mã, tên hiển thị, tên TDV; lập khách gắn
  ĐKKD ấy → 201; khách đã xoá **không đổi một trường nào** (vẫn `NGUNG_HOP_TAC`, vẫn TDV cũ, lịch sử CSBH nguyên).
- A13 ĐKKD có cả khách đang hợp tác lẫn đã xoá → `soKhach` chỉ đếm khách đang hợp tác, `khachDaXoa` vẫn đủ.
- A14 Sau A12, TDV cũ khôi phục khách đã xoá → ĐKKD có hai khách đang hợp tác, cả hai TDV sửa được.
- A15 Tên TDV tra hỏng (identity chậm) → vẫn 200, dòng nhắc thiếu tên chứ không chặn lượt tra (lối `0311`).

**B. Sửa — một và nhiều TDV**
- B1 TDV có khách đang hợp tác gắn ĐKKD sửa được → `GET /customers/:id` của **mọi** khách gắn thấy giá trị mới.
- B2 TDV không có khách nào gắn → `403 NOT_DKKD_EDITOR`.
- B3 TDV chỉ có khách **đã xoá** gắn → 403.
- B4 TBP, KT, SA, BLĐ, QT → 403 (SEC-13 quét cả đường mới).
- B5 Sửa MST sang số chưa dùng → được; sang MST của ĐKKD khác → `409 DKKD_MST_DUPLICATE`.
- B6 Khoá lạc quan: A và B đọc cùng `phienBan`, A lưu trước → B `409 DKKD_CONCURRENT_UPDATE` kèm bản hiện tại + người/giờ;
  B gửi lại với phiên bản mới → được.
- B7 Hai lượt sửa **thật sự song song** → đúng một 200, một 409; dữ liệu là của lượt thắng.
- B8 Lưu không đổi gì → 200, `phien_ban`/`sua_luc` không đổi.
- B9 *Sửa lần cuối* đúng người + giờ sau mỗi lượt đổi thật.
- B10 Sửa ĐKKD phát `customer.changed` cho **từng** khách gắn → `rpt.policy_row` của hồ sơ thuộc **cả hai TDV** cập nhật.
- B11 Sửa ĐKKD ghi đúng một dòng nhật ký.
- B12 Hồ sơ đã gửi duyệt (mỗi trạng thái của `CHUA_DUYET_XONG` ngoài `SUA_DUOC`, cộng `DANG_CO_HIEU_LUC`) của khách **TDV
  khác**: `kh_*_snap` giữ nguyên; bản mềm dựng lại vẫn in giá trị cũ.
- B13 Hồ sơ `NHAP` / `YEU_CAU_CHINH_SUA` của khách TDV khác đọc sống → thấy giá trị mới; gửi duyệt chụp giá trị mới.
- B14 Khách đã xoá vẫn chặn sửa trường điểm bán (`0312`), trong khi ĐKKD của nó vẫn sửa được bởi TDV có khách khác đang
  hợp tác.

**C. Đổi ĐKKD**
- C1 Đổi sang ĐKKD đã có → khách trỏ đích; ĐKKD cũ còn khách khác thì **giữ**.
- C2 Khách cuối cùng đổi đi → ĐKKD cũ + ảnh bị xoá (tệp trên kho trước dòng); MST cũ lập lại được.
- C3 Kho tệp lỗi giữa chừng → không đổi gì (fail closed), bấm lại xong.
- C4 *Tạo mới rồi đổi* một transaction; MST trùng → 409, khách vẫn gắn ĐKKD cũ.
- C5 Đổi sang chính ĐKKD đang gắn → `DKKD_SAME`.
- C6 TDV khác (cùng dùng ĐKKD) đổi ĐKKD của khách không phải của mình → 403.
- C7 Khách đã xoá → `409 CUSTOMER_RETIRED`.
- C8 Khách có CSBH hiệu lực + hồ sơ đang chờ duyệt → đổi được, ảnh chụp không đổi; hồ sơ Nháp đọc ĐKKD mới.
- C9 Hai khách cuối cùng của một ĐKKD **cùng đổi đi song song** → ĐKKD cũ xoá đúng một lần, cả hai 200.
- C10 Đổi đi (khách cuối) **song song với** TDV khác đang gắn khách mới vào ĐKKD ấy → hoặc gắn được và ĐKKD **không** bị
  xoá, hoặc `404 DKKD_NOT_FOUND`; không bao giờ khách trỏ ĐKKD đã xoá.
- C11 Đổi đi (khách cuối) **song song với** một lượt sửa ĐKKD cũ → lượt sửa 200 trước hoặc 404 sau; không lỗi 500.

**D. Xoá · khôi phục · xoá vĩnh viễn · đổi TDV**
- D1 Xoá khách thường (`NGUNG_HOP_TAC`) → ĐKKD giữ, MST vẫn giữ chỗ.
- D2 Xoá hẳn khách chưa có hồ sơ (`0034`) là khách cuối → ĐKKD + ảnh xoá; còn khách khác → giữ.
- D3 Khôi phục khách đã xoá → vẫn gắn ĐKKD cũ, thấy giá trị mới nhất.
- D4 *Xoá vĩnh viễn* khách cuối → ĐKKD + ảnh xoá, fail closed, làm lại được; còn khách khác → ĐKKD giữ nguyên.
- D5 Quản trị đổi TDV phụ trách → TDV mới sửa được ĐKKD; TDV cũ mất quyền nếu không còn khách nào gắn.
- D6 Vô hiệu hoá tài khoản TDV + bàn giao (`0085`) → như D5.

**E. Ảnh ĐKKD**
- E1 Tải ảnh: người sửa được → 201; người khác → 403; chỉ ảnh/PDF, giới hạn cỡ như hồ sơ pháp lý.
- E2 Đọc ảnh: TDV khác dùng chung · TBP/KT/SA có `customer_access` tới **một** khách gắn · BLĐ · QT → 200; người không
  đọc được khách nào gắn → **404**.
- E3 Xoá ảnh: người sửa được; người khác 403.
- E4 TDV B thấy ảnh TDV A vừa tải.
- E5 Tải ảnh đúng lúc ĐKKD bị xoá (đổi khách cuối) → không để tệp mồ côi trên kho.

**F. Hiển thị · tìm kiếm** (HTTP + `tests/web`)
- F1 `tenHienThi` (hàm thuần, bảng ca): đủ ba phần · thiếu người phụ trách · thiếu CSYT · thiếu cả hai · có khoảng
  trắng thừa; sửa ĐKKD / sửa điểm bán thì tên đổi ở **mọi** khách gắn.
- F2 Tìm theo Tên CSYT, Tên HKD, MST; MST dùng chung trả **mọi khách trong phạm vi** người tìm, không hơn.
- F3 Tìm vẫn đi chỉ mục (EXPLAIN trên dữ liệu đủ lớn).
- F4 Phạm vi: TDV chỉ thấy khách của mình dù ĐKKD dùng chung.
- F5 `soKhach` đếm khách đang hợp tác; `soKhachTdvKhac` đúng khi có/không có khách của TDV khác.
- F6 Nút *Sửa*/*Đổi*/*Thêm ảnh* chỉ hiện đúng người (cờ `suaDuoc` từ máy chủ, giao diện không tự suy).
- F7 Ô loại *Hồ sơ pháp lý* còn ba loại; máy chủ từ chối `GIAY_PHEP_KINH_DOANH` cho tệp mới.
- F8 Tên hiển thị đi tới **mọi** chỗ của luật 3.8: `rpt.policy_row`, tiêu đề + thân thư (Mailpit thật, đi hết đường —
  bẫy `0190`), dòng chuông, `sla-worker`, file Excel; **ca quét mã nguồn** cấm `customerName: …name` ở mọi service để
  một chỗ mới không lặng lẽ dùng lại Tên HKD; `kh_ten_snap` và bản in vẫn là Tên HKD (chiều ngược).

**G. Hồ sơ CSBH · bản in · đối chiếu**
- G1 Internal API trả **đủ** trường cho `ANH_CHUP_KHACH`: ca đối chiếu mọi `(c) => c.x` của 13 cột với khoá trả về (bẫy `0128`).
- G2 `registeredAddress` = `<số nhà ĐKKD>, <tỉnh điểm bán>` — đúng chuỗi như trước nâng cấp với cùng dữ liệu.
- G3 Bản mềm đầy đủ + rút gọn + hợp đồng in đúng Tên HKD, MST, người đại diện, chức danh, SĐT, địa chỉ — đọc chữ trong PDF.
- G4 Chốt gửi duyệt không đổi: khách nâng cấp với MST NULL vẫn gửi duyệt được (`0297`); thiếu Tên CSYT / Người phụ
  trách vẫn chặn.

**H. Nâng cấp dữ liệu**
- H1 Dựng CSDL ở lược đồ bản đang chạy, nạp dữ liệu giống thật (khách đang hợp tác/đã xoá, MST có/NULL, hồ sơ ở mọi
  trạng thái có ảnh chụp, hồ sơ pháp lý đủ bốn loại) → migrate → số ĐKKD = số khách, sáu trường khớp từng khách.
- H2 Tệp `GIAY_PHEP_KINH_DOANH` thành ảnh ĐKKD, cùng `object_key`; ba loại kia không đụng.
- H3 **Bảng kê trước/sau** (`ban-ke`) khớp ở mọi bảng ngoài phạm vi; `kh_*_snap` không đổi; bản in hồ sơ cũ không đổi.
- H4 Migration chạy lần hai không đổi gì; điều kiện DỪNG nổ khi đếm lệch (dựng một ca lệch).
- H5 Kiểm nghiệm 21 ca của `cap-nhat` vẫn xanh; một lượt diễn tập thật trên chồng cô lập, số đo vào nhật ký.

**I. Chốt chung**
- I1 SEC-13: mọi đường ghi mới khai `@Roles`; `bld01` nhận 403.
- I2 `loi.test.tsx`: mọi mã lỗi mới có câu ở `loi.ts`.
- I3 `gateway.test.ts`: đường mới được định tuyến.
- I4 `bo-nap-demo.test.ts`: cột SQL thô khớp `information_schema`; `make demo-mau` có ít nhất một ĐKKD dùng chung hai TDV.
- I5 `tai-lieu-luoc-do.test.ts`: KIEN-TRUC khai bảng mới, không còn khai sáu cột đã gỡ.

**W. Giao diện (`tests/web`)**
- W1 Hộp lập khách: gõ đủ MST → gọi tra (trễ ~400ms như `0175`); đã có → khung gợi ý; chưa có → mở ô tạo mới; gõ chưa đủ →
  không gọi.
- W2 **Đua kết quả**: gõ MST A rồi đổi sang B; kết quả của A về sau **không** ghi đè khung của B.
- W3 *Dùng ĐKKD này* → tóm tắt + *Sửa*/*Đổi*; *Đổi* → về ô MST rỗng.
- W4 *Lưu* xám khi chưa gắn ĐKKD hoặc ĐKKD mới thiếu trường; sáng khi đủ.
- W5 *Sửa* trong hộp lập hiện cảnh báo số khách dùng chung.
- W6 Hộp sửa ĐKKD nhận 409 → bảng so sánh *Vừa được lưu / Bạn đang sửa* + nút *Tải bản mới rồi sửa tiếp*.
- W7 Hộp đổi: ba nhánh (đã có · chưa có → *Tạo và đổi* · chính nó → nút xám).
- W8 Trang khách hàng: tiêu đề = `tenHienThi`, dòng phụ *Mã KH · Tỉnh*; khối ĐKKD; dòng *Dùng chung…*; *Sửa lần cuối*; khổ 390 không cuộn ngang; nút
  biểu tượng mới đủ vùng chạm (`cam-ung.test.ts`).
- W10 Khung gợi ý có dòng nhắc khách đã xoá khi `khachDaXoa` không rỗng (đủ mã + tên TDV), không có khi rỗng; nút
  *Dùng ĐKKD này* vẫn bấm được.
- W9 Danh sách khách hàng + thẻ kanban: dòng tên = `tenHienThi` (tối đa 2 dòng, cắt `…`, đủ chữ ở `title`), dòng phụ =
  Tỉnh · MST.

## 11. Những điểm tôi tự quyết (chưa ai hỏi tới — xem lại khi đọc)

- Quản trị và các vai trò ngoài TDV **chỉ xem** ĐKKD (§6).
- TDV chỉ có khách **đã xoá** gắn ĐKKD thì **không** sửa được ĐKKD.
- Gỡ hẳn sáu cột cũ của `cus.customer` thay vì giữ bản sao.
- Lưu ĐKKD không đổi gì thì không tăng phiên bản, không đổi *Sửa lần cuối*.
- Tên hiển thị thiếu phần nào thì bỏ phần ấy; chuỗi dài thì 2 dòng + `…` (§8).
- Sửa ĐKKD trong hộp lập khách đi **cùng transaction** với lượt lập (không phải hai lượt gọi rời).
- Đếm *dùng chung* chỉ tính khách đang hợp tác; khách đã xoá vẫn giữ liên kết (để ĐKKD và MST không mất).
- Dòng nhắc khách đã xoá hiện **mỗi khi** ĐKKD có khách đã xoá, không chỉ khi mọi khách đều đã xoá — rủi ro *lập trùng
  điểm bán cũ* có ở cả hai trường hợp.

## 12. Câu hỏi CHỜ CHỐT

- ~~Q1 — Tên hiển thị ở các chỗ khác~~ — **ĐÃ CHỐT 03/12**, xem luật 3.8.
- ~~Q2 — MST của một ĐKKD mà mọi khách gắn đều đã xoá~~ — **ĐÃ CHỐT 03/12**, xem luật 3.14.

Không còn câu hỏi mở.

## 13. Để lại cho người làm

Tên bảng/cột/đường, prefix API, cách dựng chỉ mục tìm kiếm, giữ hay gỡ cột `registered_address`, cách chia chặng
(gợi ý: lược đồ + migration + API ĐKKD → đổi/xoá/ảnh + tác động `policy`/`document`/`reporting` → giao diện → demo,
hướng dẫn, QA ảnh thật), mã phân trang/hiển thị — miễn giữ đúng §3, §6, §7 và bộ ca kiểm §10.
