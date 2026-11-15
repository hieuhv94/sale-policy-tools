# Kế hoạch: Thông tin giao hàng có duyệt · hai ô khách hàng mới · mẫu CSBH mới

> **TRẠNG THÁI (15/11/2026): XONG cả bảy chặng P344–P350.** Mockup đã duyệt —
> https://claude.ai/artifact/JxSfnyqTkMNWqbfkjZinQ9 (nguồn `artifacts/thong-tin-giao-hang-mockup.html`, bản 3).
> Lệch so với kế hoạch: bỏ `deliveryAddresses` khỏi API ở P345 (không phải P344); đổi tên mẫu một lần ở P347; không
> thêm thẻ đếm ở dải thẻ Tổng quan (P349, lý do ở nhật ký); điểm xuất phát nâng cấp là `0136` (bản `1.5.1`), nên lượt
> nâng cấp áp cả `0137`. `VERSION` chưa nâng.
>
> Bảy chặng **P344–P350**, mã thay đổi **`0297`–`0303`**, tệp migration bắt đầu từ **`0138_`**.
> Cách chạy: tự làm từng chặng trong phiên (không chia tác tử), mỗi chặng đủ sáu bước của `CLAUDE.md`
> (sửa ở nguồn · ca kiểm + phá lại · đồng bộ YCNV/HDSD · khai `loi.ts` · nhật ký · commit).

## Mục đích

Khách hàng muốn **địa chỉ giao hàng thành một thông tin có kiểm soát**: mỗi điểm nhận hàng có người nhận
và số điện thoại, và mọi lượt thêm/sửa/xoá phải qua Trưởng bộ phận rồi Kế toán duyệt — vì đó là chỗ
hàng hoá (và công nợ) đi ra. Cùng lượt, tờ CSBH đổi cách gọi tên khách theo *cơ sở y tế + người phụ
trách mã hàng* thay vì người đại diện + MST.

**Thất bại dù vẫn chạy được** (anti-goal): một thông tin chưa duyệt lọt lên tờ CSBH; TDV xoá được một
địa chỉ đã duyệt mà không qua ai; nâng cấp VPS làm hỏng/đổi dữ liệu nào ngoài phần đã chốt xoá.

## Luật đã chốt (15/11, qua hai lượt hỏi + mockup)

**Thông tin giao hàng (TTGH)**
1. Một TTGH = *địa chỉ giao hàng* · *tên người nhận* · *SĐT người nhận*; **cả ba bắt buộc**, SĐT đúng 10
   chữ số (dùng lại `chuanSoDienThoai` của `0223`, lưu bản chuẩn).
2. Thêm · sửa · xoá đều phải duyệt, **TBP trước, Kế toán sau**. TDV chọn TBP + Kế toán ở mỗi lượt gửi, ô
   ghi chú không bắt buộc. Gửi đi qua hai bước: khai → **kiểm tra lại** → gửi.
3. Trạng thái của TTGH: `CHO_TBP` · `CHO_KT` · `DA_DUYET` · `KHONG_DUYET`.
4. **Sửa/xoá một TTGH đã duyệt**: bản đã duyệt **vẫn có hiệu lực** trong lúc chờ (vẫn in CSBH). Duyệt xong
   mới thay/xoá. Bị không duyệt → yêu cầu huỷ, TTGH ở lại `DA_DUYET`, **không để dấu gì trên dòng**.
5. `KHONG_DUYET` chỉ của TTGH **thêm mới** bị từ chối. TDV **sửa rồi gửi duyệt lại** ngay trên dòng ấy
   (đi lại từ TBP, như thêm mới), hoặc **xoá ngay không cần duyệt**, không thông báo ai.
6. Đang trong luồng (`CHO_TBP`/`CHO_KT`) → **khoá**: không sửa, không xoá, **không rút lại**.
7. Không duyệt: ghi chú **không bắt buộc**, chỉ đi trong thông báo + thư, **không hiện trên dòng**. Duyệt:
   có hộp xác nhận bày lại nội dung, không có ô ghi chú.
8. Chỉ **TDV phụ trách** thêm/sửa/xoá. Chỉ **đúng TBP/KT được chọn** duyệt, đúng bước của mình. Sale
   Admin · Ban lãnh đạo · TBP/KT khác trong phạm vi: **thấy danh sách kèm trạng thái, không thao tác**.
   Quản trị: như hiện nay với trang khách hàng (xem, không thao tác TTGH).
9. TBP/KT được chọn **tự có quyền mở trang khách hàng ấy** (ghi `cus.customer_access` lúc gửi).
10. Đổi TDV phụ trách: yêu cầu đang chờ đi theo khách sang TDV mới (TTGH thuộc KHÁCH, không thuộc người).
11. Không SLA. Ban lãnh đạo không nhận thông báo (luật `0260` — lọc sẵn ở identity).
12. **Thông báo** (chuông + thư, cùng người nhận — luật `0096`):

    | Lúc | VIỆC | TIN |
    |---|---|---|
    | TDV gửi (thêm/sửa/xoá/gửi lại) | TBP được chọn | — (Kế toán chưa nhận gì) |
    | TBP duyệt | Kế toán được chọn | TDV |
    | TBP không duyệt | TDV nếu thêm mới | TDV nếu sửa/xoá |
    | KT duyệt | — | TDV, TBP |
    | KT không duyệt | TDV nếu thêm mới | TBP; TDV nếu sửa/xoá |
    | TDV xoá TTGH không duyệt | — | — |

13. **Việc của tôi** (Tổng quan): khối RIÊNG *Việc của tôi — Thông tin giao hàng*. TDV: mọi TTGH của khách
    mình đang có yêu cầu chờ + mọi TTGH `KHONG_DUYET`. TBP/KT: yêu cầu đang chờ chính mình. SA/BLĐ/QT:
    không có khối. Thẻ chỉ số thêm một ô đếm.
14. Danh sách trên trang khách hàng: dòng có việc lên trước (không duyệt, chờ duyệt), rồi đã duyệt theo
    ngày duyệt mới nhất.

**Khách hàng**
15. Hai ô mới **bắt buộc**: *Tên người phụ trách mã hàng*, *Tên cơ sở y tế* (chữ tự do, ≤ 200 ký tự).
    Lập khách: bắt buộc. Sửa khách: lượt lưu nào của TDV cũng đòi hai ô có giá trị (khách cũ bị buộc điền
    ở lần sửa kế tiếp). Khách cũ hiện `—`.
16. **Gửi duyệt CSBH bị chặn** khi khách thiếu một trong hai ô (cùng chốt chặn với MST — `0104`/`0134`:
    hai ô này in trên tờ CSBH). Hai ô **đóng băng** vào hồ sơ lúc gửi duyệt (`0101`), xoá cùng các
    `kh_*_snap` khi trả về TDV (`0224`).
17. Ô *Địa chỉ giao hàng* rời khỏi hộp lập/sửa khách hàng. API khách hàng **thôi nhận** `deliveryAddresses`.

**Tờ CSBH và hợp đồng**
18. Mẫu CSBH **đầy đủ và rút gọn**: *Tên khách hàng* = `Tên HKD/Công ty (Người phụ trách mã hàng - Tên cơ sở
    y tế) - Tỉnh/Thành phố`; không còn người đại diện, số nhà, MST. Dòng **Thông tin giao hàng** ngay
    TRƯỚC bảng sản phẩm, mỗi TTGH đã duyệt một dòng `địa chỉ - SĐT - người nhận`; không có cái nào thì để
    trống (**thôi rơi về địa chỉ đăng ký**).
19. **Hợp đồng**: giữ tên bên mua như cũ; chỉ dòng *Nơi nhận hàng* đổi sang cùng định dạng ở 18.
20. Ảnh chụp hồ sơ chỉ lấy TTGH `DA_DUYET` (kể cả cái đang có đề xuất sửa/xoá — bản cũ còn hiệu lực).

**Nâng cấp VPS**
21. Xoá mọi địa chỉ giao hàng cũ (`cus.customer_address` loại `NHAN_HANG`, cột gộp `delivery_address` về
    rỗng); **không** xuất Excel. Ảnh chụp trên hồ sơ CSBH đã gửi **giữ nguyên**.
22. Migration **vô hiệu hoá** hai mẫu CSBH mặc định cũ và mẫu hợp đồng mặc định cũ; phần mềm nạp ba mẫu
    mới mang **tên mới** lúc khởi động (bộ nạp idempotent theo `(kind, name)`). Mẫu Quản trị tự tải lên
    không bị đụng.
23. Đi qua `./csbh cap-nhat`. Sau bản này `lui-lai` không dùng được — phải phục hồi bản sao lưu.
24. **Có ca kiểm riêng cho migration** (P350) và một lượt diễn tập `cap-nhat` thật trên chồng cô lập.

## Thiết kế kỹ thuật (quyết định của tôi)

**Chỗ ở**: TTGH thuộc service **`customer`** (dữ liệu của khách; quyền xem khách đã ở đây). Thông báo đi
qua `cus.outbox` → bus → `notification`, như `customer.handover`.

**Lược đồ** (`0139_thong_tin_giao_hang.sql`, schema `cus`):
- `cus.giao_hang` — `id`, `customer_id` (FK, cascade), `dia_chi` text (≤500, cấm `\n` như `0154`),
  `ten_nguoi_nhan` text (≤200), `sdt_nguoi_nhan` text (`^\d{10}$`), `trang_thai cus.giao_hang_tt`
  (`CHO_TBP|CHO_KT|DA_DUYET|KHONG_DUYET`), `da_duyet_luc` timestamptz, `tao_luc`.
  Với TTGH đã duyệt, ba cột chữ là **bản đang áp dụng**.
- `cus.giao_hang_yeu_cau` — `id`, `giao_hang_id` (FK), `loai` (`THEM|SUA|XOA`), `trang_thai`
  (`CHO_TBP|CHO_KT|DA_DUYET|KHONG_DUYET`), ba cột đề xuất (chỉ `SUA`), `ghi_chu`, `tdv_user_id`
  (người gửi), `tbp_user_id`, `ke_toan_user_id`, `gui_luc`, `tbp_luc`, `kt_luc`, `ly_do_khong_duyet`.
  Chỉ mục phần **duy nhất** `(giao_hang_id) WHERE trang_thai IN ('CHO_TBP','CHO_KT')` — chốt luật 6 ở CSDL
  (hai lượt bấm song song).
  `cus.giao_hang.trang_thai` của TTGH thêm mới đi theo yêu cầu; của TTGH đã duyệt giữ `DA_DUYET`.
- Xoá dữ liệu cũ: `DELETE FROM cus.customer_address WHERE kind='NHAN_HANG'` — trigger gộp tự đưa
  `delivery_address` về rỗng (kiểm bằng ca P350, không tin).

**Máy trạng thái thuần** `services/customer/src/giao-hang/luong.ts`:
`buocKe(yc, hanhDong, vaiTro, userId) → { trangThaiYc, trangThaiGh, apDung: 'THAY'|'XOA'|'TAO'|null }` cho
`TBP_DUYET · TBP_KHONG · KT_DUYET · KT_KHONG`; và `nguoiNhan(su, loai)` trả bảng ở luật 12. Hai hàm thuần
→ ca kiểm thuần phủ đủ tổ hợp.

**API** (`giao-hang.controller.ts`, đường dưới `/customers/:id/giao-hang`; khai TRƯỚC `@Get(':id')`):
- `GET /customers/:id/giao-hang` — danh sách + yêu cầu đang chờ (đề xuất, người gửi/duyệt, ghi chú TDV),
  cờ `coTheDuyet` theo người đọc. Quyền: `assertInScope`.
- `POST /customers/:id/giao-hang` (THEM) · `POST …/:ghId/sua` (SUA, hoặc GỬI LẠI khi `KHONG_DUYET`) ·
  `POST …/:ghId/xoa` (XOA khi `DA_DUYET`; xoá thẳng khi `KHONG_DUYET`) — thân có `tbpUserId`,
  `keToanUserId`, `ghiChu`. Chỉ TDV phụ trách. Kiểm vai trò người được chọn qua identity.
- `POST /customers/giao-hang/yeu-cau/:ycId/duyet` · `…/khong-duyet` (`ghiChu?`). Chỉ người được chọn đúng bước.
- `GET /customers/giao-hang/viec` — cho khối Tổng quan (luật 13), phân trang.
- Nội bộ: `internal.controller` trả thêm `giaoHang: {diaChi, sdt, tenNguoiNhan}[]` (chỉ `DA_DUYET`) và
  hai ô mới cho `policy`/`document`.

**Mã lỗi mới** (khai ở `loi.ts`): `GIAO_HANG_NOT_FOUND`, `GIAO_HANG_LOCKED` (đang trong luồng),
`GIAO_HANG_INVALID_STATE`, `GIAO_HANG_NOT_APPROVER`, `GIAO_HANG_APPROVER_ROLE` (người chọn sai vai trò),
`GIAO_HANG_UNCHANGED` (gửi sửa mà không đổi gì), `GIAO_HANG_DIA_CHI_REQUIRED` …, `CUSTOMER_NGUOI_PHU_TRACH_REQUIRED`,
`CUSTOMER_CO_SO_Y_TE_REQUIRED`. Tên cuối cùng chốt ở chặng, đồng bộ `loi.ts`.

**Sự kiện**: `giao_hang.gui` · `giao_hang.tbp_duyet` · `giao_hang.tbp_khong` · `giao_hang.kt_duyet` ·
`giao_hang.kt_khong` — thân mang id ba người, mã/tên khách, loại, ba ô (cũ/mới), ghi chú. Binding của
hàng đợi notification thêm `giao_hang.#`; audit ghi nhật ký (kiểm binding audit).

**Ảnh chụp** (`0140_giao_hang_anh_chup.sql`): `pol.policy` thêm `kh_nguoi_phu_trach_snap`,
`kh_co_so_y_te_snap`; `kh_noi_nhan_hang_snap` **đổi nghĩa** — chuỗi đã định dạng
`địa chỉ - SĐT - người nhận`, mỗi TTGH một dòng `\n`. Ảnh chụp cũ giữ nguyên (là địa chỉ trần — đúng với
tờ đã gửi). Vào `ANH_CHUP_KHACH` (`0224`) nên được xoá khi trả về.

**Mẫu**: khoá mới `ho_so.ten_khach_hang_csbh` (chuỗi luật 18, dựng ở `document`) và
`ho_so.thong_tin_giao_hang`; `ho_so.noi_nhan_hang` thôi rơi về địa chỉ đăng ký. Ba `.docx` mặc định sinh
lại bằng `scripts/tao-mau-ho-so.ts`, tên mới; migration `0141_mau_mac_dinh_giao_hang.sql` vô hiệu hoá ba
mẫu mặc định cũ theo `(kind, name)` cũ (chỉ những dòng do bộ nạp tạo — có cột nhận diện? kiểm ở chặng;
nếu không có thì theo đúng tên cũ). `NHOM_TRUONG`: hai ô khách mới → `chan-moi`; `thong_tin_giao_hang` →
`de-trong`.

## Chặng

| Chặng | Mã | Việc | Ca kiểm chính |
|---|---|---|---|
| **P344** | `0297` | Hai ô khách hàng: migration `0138`, service (lập/sửa bắt buộc, `internal.controller`), giao diện biểu mẫu + khối thông tin, ảnh chụp + chốt gửi duyệt CSBH (`policy`), bỏ `deliveryAddresses` khỏi API và biểu mẫu | HTTP: lập thiếu → 400; sửa khách cũ thiếu → 400; gửi duyệt khách thiếu → 409; snap đóng băng + xoá khi trả về. Web: ô bắt buộc, khối hiện `—` |
| **P345** | `0298` | TTGH: lược đồ `0139`, máy trạng thái thuần, API đủ đường, quyền, `customer_access`, outbox, xoá địa chỉ cũ | Thuần: mọi tổ hợp hành động × trạng thái × vai trò. HTTP: mỗi luật 1–10 một ca + chiều âm (sai người, sai bước, đang khoá, song song hai lượt gửi → một 409) |
| **P346** | `0299` | Thông báo: `notification` rẽ `giao_hang.*`, bậc VIỆC/TIN, câu chữ, thư, binding | Mỗi dòng bảng luật 12 một ca qua Mailpit + chuông; BLĐ không nhận; ghi chú chỉ ở thư/chuông |
| **P347** | `0300` | Tờ CSBH + hợp đồng: snap TTGH, khoá mẫu mới, ba `.docx` mới, migration `0141` vô hiệu mẫu cũ | Đọc nội dung `.docx` (khoá, thứ tự, dòng trước bảng); dựng PDF qua Gotenberg; khách 0/1/n TTGH; TTGH chờ duyệt không in |
| **P348** | `0301` | Giao diện trang khách hàng: mục TTGH, hai bước gửi, sửa-gửi lại, xoá, duyệt/không duyệt, bỏ ô cũ khỏi biểu mẫu | `tests/web`: từng vai trò thấy đúng nút; khoá khi chờ; hộp hai bước không gửi ở bước 1; SĐT sai thì nút xám; cảm ứng 44px |
| **P349** | `0302` | Tổng quan: khối *Việc của tôi — Thông tin giao hàng* + ô đếm | HTTP `viec` theo vai trò; web: khối có/không theo vai trò, tách khỏi khối CSBH |
| **P350** | `0303` | Nâng cấp VPS: ca kiểm migration (lược đồ bản đang chạy + dữ liệu giống thật → migrate → `ban-ke` đối chiếu), chạy hai lần, diễn tập `cap-nhat` trên chồng cô lập, `seed-demo`, HDSD + ảnh *Hướng dẫn*, `04-TRIEN-KHAI` §8 | Bảng kê khớp trừ đúng ba thay đổi đã chốt; ảnh chụp hồ sơ cũ không đổi; mẫu Quản trị không đổi; migration lần hai không đổi gì; 21 ca kiểm nghiệm xanh |

Mỗi chặng chạy `make test` đầy đủ (hạ demo trước — `CLAUDE.md`), bật lại demo khi cần QA ảnh thật.

## Những gì cần để ý (từ nhật ký cũ)

- `internal.controller` của `customer` liệt kê từng cột — thêm ô mới phải thêm ở đó (bẫy `0128`).
- `notify.service` liệt kê từng trường của `MailEvent` (bẫy `0190`) — TTGH có khung thư RIÊNG như
  `banGiao`, không đi qua `MailEvent`.
- Chú thích trong template literal SQL **không dùng backtick**; không gõ `*/` trong docstring.
- Bộ nạp demo (`seed-demo.ts`) phải theo kịp mọi luật mới (lần thứ ba nó bị bỏ quên — `0197`).
- Đụng `deploy/*.yml` (binding hàng đợi nằm ở `@csbh/bus`, không ở compose) thì dựng thật.
- Ca kiểm migration phải chạy trên lược đồ của **bản đang chạy trên VPS** (`1.5.1`), không phải lược đồ
  hiện tại trừ đi một tệp.
