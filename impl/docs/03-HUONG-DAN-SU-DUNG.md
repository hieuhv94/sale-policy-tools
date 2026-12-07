# Hướng dẫn sử dụng — phần mềm Chính sách bán hàng

Dành cho người dùng cuối. Viết theo **việc bạn cần làm**, không theo màn hình.

---

## 1. Đăng nhập

Mở địa chỉ phần mềm, nhập tên đăng nhập (hoặc email) và mật khẩu.

Muốn kiểm lại mật khẩu vừa gõ thì bấm **hình con mắt** ở mép phải ô `mới 25/09`: mật khẩu hiện ra,
bấm lần nữa thì ẩn lại. Mọi ô mật khẩu của phần mềm đều có nút này (đăng nhập, đổi mật khẩu, đặt mật
khẩu), và mỗi ô bật riêng.

- **Tài khoản mới**: bạn nhận một thư mời kèm liên kết kích hoạt. Bấm vào đó và **tự đặt mật khẩu**.
  Không ai — kể cả Quản trị hệ thống — đưa cho bạn một mật khẩu sẵn, vì hệ thống không tạo ra cái
  nào. Trước khi đi qua liên kết, tài khoản chưa đăng nhập được.
  Liên kết sống **72 giờ**; quá hạn thì đề nghị Quản trị hệ thống gửi lại. Mỗi lần gửi lại làm
  **liên kết cũ chết ngay** — luôn dùng thư mới nhất.
- Sai mật khẩu **5 lần** thì tài khoản bị khoá tạm; liên hệ Quản trị hệ thống.

### Đăng nhập bằng Google `mới 04/11`

Dưới nút **Đăng nhập** có nút **Đăng nhập bằng Google** (chữ "G" bốn màu). Bấm vào, Google hiện hộp
**chọn tài khoản** — chọn đúng tài khoản email công ty của bạn — rồi bạn vào thẳng phần mềm, không gõ
tên hay mật khẩu. Hộp chọn luôn hiện, kể cả khi trình duyệt chỉ đăng nhập một tài khoản Google, để
trên máy dùng chung bạn không vào nhầm tài khoản người khác.

- Tài khoản Google phải có **email trùng email Quản trị đã cấp cho bạn** trong phần mềm, và thuộc
  miền email của Công ty. Gmail cá nhân, hoặc email chưa được cấp tài khoản, **không vào được** — phần
  mềm không tự tạo tài khoản. Khi đó màn hình báo *"Không đăng nhập được bằng tài khoản Google
  này…"*; liên hệ Quản trị hệ thống.
- **Tài khoản mới**: không cần bấm liên kết trong thư mời — đăng nhập bằng Google lần đầu là tài khoản
  được kích hoạt luôn, và liên kết trong thư mời thôi dùng được. Lúc đó bạn **chưa có mật khẩu**; muốn
  có (để đăng nhập khi không dùng được Google) thì bấm **Quên mật khẩu?**.
- Tài khoản bị khoá tạm hay bị vô hiệu hoá thì đăng nhập Google cũng bị chặn, như đăng nhập mật khẩu.
- Ô đăng nhập lại khi **hết phiên** cũng có nút Google `sửa 05/11`. Ở đó Google mở trong một **cửa sổ
  nhỏ bật lên**, trang của bạn đứng yên nên mọi thứ đang nhập dở còn nguyên; chọn tài khoản xong cửa sổ
  nhỏ tự đóng. Trình duyệt chặn cửa sổ bật lên thì phần mềm báo ngay dưới ô — cho phép cửa sổ bật lên
  cho trang này, hoặc đăng nhập bằng mật khẩu.
- Không thấy nút Google nghĩa là tính năng chưa được bật trên máy chủ của bạn.

### Bao lâu phải đăng nhập lại

**Không phải đăng nhập lại chừng nào không có gì thay đổi.** Phiên được gia hạn mỗi lần bạn dùng phần
mềm, và nó sống qua cả việc đóng trình duyệt. Nghỉ liên tục **7 ngày** không mở phần mềm thì mới
phải đăng nhập lại.

Bảy ngày tính từ **lần dùng gần nhất**, không phải từ lần đăng nhập: mở phần mềm hàng tuần thì phiên
gia hạn liên tục và bạn không bao giờ gặp lại màn hình đăng nhập.

Bốn việc cắt phiên **ngay lập tức**, kể cả phiên đang mở ở máy khác:

| Việc | Vì sao |
|---|---|
| Bạn **đổi mật khẩu** | Nếu mật khẩu đã bị lộ thì đổi mật khẩu phải cắt được phiên của người đang dùng trộm |
| Quản trị **vô hiệu hoá** tài khoản | Có hiệu lực ngay ở lần gia hạn kế tiếp, không chờ |
| Bạn bấm **Đăng xuất** | Cắt cả chuỗi phiên, không riêng thiết bị đang bấm |
| Hệ thống phát hiện phiên bị **dùng lại bất thường** | Dấu hiệu token bị đánh cắp — cắt sạch, thà bắt đăng nhập lại |

> **Máy dùng chung**: phiên sống qua việc đóng trình duyệt, nên trên máy ở quầy hãy bấm **Đăng xuất**
> thay vì chỉ đóng cửa sổ.

Mỗi lần mở phần mềm, nó **kiểm tra phiên với máy chủ trước khi hiện màn hình** `sửa 21/08` — bạn sẽ
thấy dòng *"Đang kiểm tra phiên đăng nhập…"* trong chớp mắt. Phiên còn sống thì vào thẳng trang Tổng
quan; phiên đã hết hạn thì hiện **bảng đăng nhập, và chỉ bảng đăng nhập**.

> Trước đây phần mềm tin ngay phiên cũ lưu trên máy: nó dựng trang Tổng quan lên rồi mới phát hiện
> phiên đã chết, và bạn nhận một ô báo *phiên hết hạn* đè lên một trang trống mà mình chưa hề đăng
> nhập để vào. Nghỉ vài ngày rồi mở lại là gặp đúng cảnh ấy.
>
> Bước kiểm tra này còn lấy về **thông tin mới nhất** của tài khoản. Quản trị đổi vai trò hay đặt lại
> mật khẩu cho bạn thì có hiệu lực ngay lần mở tiếp theo, không phải đợi tới lần đăng nhập lại.
>
> Nếu **mất mạng hoặc máy chủ chưa sẵn sàng**, phần mềm vẫn cho bạn vào bằng thông tin đã lưu và
> không xoá phiên — một sự cố mạng vài giây không đáng để bắt bạn đăng nhập lại.

### Quên mật khẩu

Bấm **Quên mật khẩu?** ngay dưới nút Đăng nhập, nhập tên tài khoản hoặc email. Hệ thống gửi liên kết
đặt lại tới **email khai trong hệ thống** của tài khoản đó — không phải địa chỉ bạn vừa gõ, nếu hai
cái khác nhau.

- Liên kết đặt lại sống **2 giờ**, ngắn hơn thư mời: bạn đang ngồi trước máy, còn một liên kết sống
  lâu là một liên kết nằm lại trong hộp thư.
- Đặt lại xong, **mọi phiên đang mở đều bị đăng xuất** — kể cả phiên của người khác nếu mật khẩu cũ
  đã bị lộ.
- Màn hình luôn hiện *"Đã gửi, nếu tài khoản tồn tại"* dù tài khoản có thật hay không. Đó là chủ ý:
  nói khác đi là để người ngoài dò được danh sách tài khoản của công ty.
- Nhận được thư đặt lại mà **không phải bạn yêu cầu** thì cứ bỏ qua — mật khẩu hiện tại giữ nguyên.
  Nhận nhiều lần thì báo Quản trị hệ thống.
- Đang làm dở mà hết phiên: hệ thống hiện ô đăng nhập lại **đè lên màn hình cũ**. Đăng nhập xong,
  mọi thứ bạn đang nhập vẫn còn nguyên — không phải làm lại.
- Trong lúc ô đăng nhập lại đang hiện, **màn hình cũ bị che kín** `sửa 04/11` — không nhìn xuyên
  qua được, không bấm hay Tab vào được. Phiên đã hết thì dữ liệu trên đó (giá, công nợ, tên khách
  hàng) không được bày ra cho người chưa đăng nhập lại; máy để quên ở quầy là ai đi ngang cũng đọc
  được. Nội dung vẫn được GIỮ phía sau, chỉ là không hiện ra.
- **Đổi mật khẩu xong cũng gặp ô này**: đổi mật khẩu thu hồi mọi phiên, kể cả phiên của chính bạn.
  Đăng nhập lại bằng mật khẩu mới là vào tiếp.
- **Người khác đăng nhập vào ô này** (máy dùng chung): màn hình của người trước bị đóng hẳn, kể cả phần
  đang nhập dở, và người mới vào trang Tổng quan của mình. Chỉ khi **đúng bạn** đăng nhập lại thì mọi
  thứ mới còn nguyên.
- **Nhiều tab cùng mở** `sửa 05/11`:
  - Bấm *Đăng xuất* ở một tab thì **mọi tab** về màn hình đăng nhập ngay.
  - Hết phiên rồi đăng nhập lại ở một tab thì ô đăng nhập ở các tab kia **tự đóng** — không phải gõ lại.
  - Một tab để không lâu: lúc bạn **quay lại** tab ấy (hoặc cứ 5 phút một lần khi nó đang hiện), phần
    mềm hỏi lại máy chủ. Phiên đã bị thu hồi ở nơi khác (đổi mật khẩu, bị vô hiệu hoá) thì màn hình bị
    che ngay, không nằm lộ ra chờ bạn bấm gì.

## 2. Sáu vai trò, ai làm gì

| Vai trò | Việc trong luồng |
|---|---|
| **Trình dược viên (TDV)** | Lập khách hàng · lập hồ sơ CSBH · gửi duyệt · sửa khi bị trả lại |
| **Trưởng bộ phận (TBP)** | Ký số duyệt · trả lại để chỉnh sửa · từ chối hồ sơ |
| **Kế toán** | Tiếp nhận lần 1 · **xuất hợp đồng** · tiếp nhận lần 2 · yêu cầu in lại |
| **Sale Admin** | Bàn giao hồ sơ · quản lý mẫu hợp đồng |
| **Ban lãnh đạo** | **Chỉ xem** — báo cáo, hồ sơ, lịch sử của từng hồ sơ. Không có nút ghi ở bất kỳ đâu. **Không** vào *Nhật ký* hệ thống `sửa 21/08`. **Không nhận thư hay thông báo nào** `mới 07/11` — muốn biết tình hình thì mở phần mềm |
| **Quản trị hệ thống** | Danh mục sản phẩm, giá, người dùng. **Không** tham gia duyệt hồ sơ |

> **Kế toán chỉ thấy hồ sơ ĐÃ TỪNG TỚI BÀN MÌNH** `sửa 29/08`. Hồ sơ chỉ vào danh sách của bạn khi
> Trưởng bộ phận đã ký — trước đó nó chưa tới lượt bạn, dù tên bạn đã được chọn từ lúc gửi duyệt.
>
> Điều này đúng ở **mọi trạng thái**, không riêng *Chờ TBP duyệt*: Trưởng bộ phận trả hồ sơ về cho
> Trình dược viên thì bạn vẫn không thấy nó. Trước ngày 29/08 thì có — và đó là chỗ vừa sửa.
>
> Ngược lại, hồ sơ **bạn đã trả lại** ở L1 hay L2 thì bạn vẫn thấy ở mọi bước sau đó, vì bạn đã đọc
> và đã viết lý do cho nó.

> **Ba loại khách hàng** `mới 27/08` — nhãn trên màn hình hiện đủ cả số lẫn tên, vì con số là thứ
> quy định chiết khấu khai theo:
>
> | | |
> |---|---|
> | Loại 1 | Hộ kinh doanh của khách hàng |
> | Loại 2 | Hộ kinh doanh cộng tác |
> | Loại 3 | Hộ kinh doanh/ Công ty điểm trưng bày hàng |

> **Khách hàng là điểm bán, thông tin pháp lý ở Đăng ký kinh doanh** `mới 04/12` — tên HKD/Công ty, mã
> số thuế, số nhà/phường xã, người đại diện, chức danh, số điện thoại và ảnh giấy đăng ký kinh doanh
> nằm ở **Đăng ký kinh doanh**, dùng chung được giữa nhiều điểm bán của cùng một chủ. Mọi vai trò xem
> được khối *Đăng ký kinh doanh* trên trang khách hàng (bấm mắt xem ảnh, mũi tên tải về); **chỉ
> Trình dược viên có khách đang dùng đăng ký ấy mới sửa được**. Khách hàng hiện bằng **tên hiển thị**
> *Tên HKD/Công ty (Người phụ trách - Tên cơ sở y tế)* ở mọi màn hình. Chi tiết ở mục 5.

Bạn chỉ nhìn thấy dữ liệu **trong phạm vi của mình**: TDV thấy khách hàng mình phụ trách, Kế toán
thấy của các TDV thuộc mình, Sale Admin thấy toàn bộ nhánh bên dưới.

## 3. Bố cục màn hình

**Thanh bên trái** là toàn bộ điều hướng. Bạn chỉ thấy những mục thuộc vai trò của mình — Ban lãnh
đạo không có mục nào dẫn tới nút ghi, Quản trị hệ thống không có mục nào của luồng duyệt. Mục đang
mở được tô nền xanh.

Thứ tự các mục `sửa 29/08` theo đúng trình tự công việc, không theo tần suất dùng. Đây là thứ tự của
**năm vai trò trong luồng** — Trình dược viên · Trưởng bộ phận · Kế toán · Sale Admin · Ban lãnh đạo:

| | Mục | Vì sao đứng ở đây |
| --- | --- | --- |
| 1 | **Tổng quan** | mở phần mềm ra là thấy việc của mình hôm nay |
| 2 | **Khách hàng** | có khách trước, rồi mới có hồ sơ cho khách ấy |
| 3 | **Hồ sơ CSBH** | việc chính |
| 4 | **Sản phẩm** | phải tra khi lập và khi duyệt hồ sơ |
| 5 | **Chiết khấu** | cùng cụm tra cứu với Sản phẩm |
| 6 | **Thống kê** | nhìn lại cả kỳ — việc của cuối tháng, không phải của hôm nay |

**Quản trị hệ thống có thứ tự RIÊNG** `sửa 31/08, 06/11` — chín mục, và các mục chỉ họ thấy **không dồn ở
cuối** mà xen vào giữa; riêng *Vận hành* đứng cuối:

| | Mục | |
| --- | --- | --- |
| 1 | **Tổng quan** | |
| 2 | **Người dùng** | chỉ Quản trị |
| 3 | **Khách hàng** | |
| 4 | **Sản phẩm** | |
| 5 | **Chiết khấu** | |
| 6 | **Văn bản mẫu** | chỉ Quản trị |
| 7 | **Thống kê** | |
| 8 | **Nhật ký** | chỉ Quản trị |
| 9 | **Vận hành** `mới 06/11` | chỉ Quản trị — xem mục 12b |

> **Quản trị hệ thống xem toàn bộ hồ sơ** `sửa 23/11`. Mục *Hồ sơ CSBH* có trong menu của Quản trị (trước 23/11
> thì không), và trang khách hàng bày đủ *CSBH đang áp dụng* lẫn *Lịch sử CSBH*. Quản trị **chỉ xem**: không lập,
> không sửa, không ký hay trả lại, không bình luận, không xuất Excel, không tải tệp lên — mở xem tệp đính kèm thì
> được. Quản trị không có tên trong danh sách chọn người duyệt và không nhận thư hay thông báo của hồ sơ. Quyền mới
> có hiệu lực chậm nhất sau 60 giây với phiên đang mở.

### Xoá vĩnh viễn dữ liệu thử (Quản trị) `mới 23/11`

Dùng để dọn hồ sơ và khách hàng mà người dùng lập ra khi **tập làm trên hệ thật**. Khác hẳn nút *Xoá* của Trình dược
viên (giữ bản ghi để tra cứu): **Xoá vĩnh viễn** xoá hẳn khỏi hệ thống.

| | Hồ sơ CSBH | Khách hàng |
|---|---|---|
| Nút | **Xoá vĩnh viễn** ở đầu trang hồ sơ | **Xoá vĩnh viễn** ở đầu trang khách hàng |
| Xoá cùng | dòng sản phẩm, tệp (bản mềm, bản scan, tệp bình luận), bình luận, thông báo, dòng báo cáo | **mọi hồ sơ của khách** (như cột bên), tệp hồ sơ pháp lý, thông tin giao hàng |
| Điều kiện | mọi trạng thái; **chỉ phiên bản mới nhất** của khách — còn bản mới hơn thì hộp chỉ ra bản ấy để xoá trước | mọi trạng thái của khách (kể cả *Đã xoá*) |
| Sau khi xoá | CSBH cũ mà bản thử đã thay thế **vẫn Hết hiệu lực** | mã khách hàng **được trả lại**, lập lại được; mã số thuế trả lại khi đó là khách cuối cùng của đăng ký kinh doanh (đăng ký kinh doanh mất theo, `sửa 04/12`) |

Hộp thoại bày đủ thứ sẽ mất **trước** ô xác nhận — đọc kỹ để chắc mình đang ở đúng hồ sơ / đúng khách. Rồi **gõ lại
mã**, đúng từng ký tự **kể cả chữ hoa và chữ thường**; nút mới sáng. **Nhật ký giữ nguyên** (mọi dòng cũ của hồ sơ
hay khách ấy vẫn còn) và có thêm một dòng hành động `PURGED` ghi ai xoá, lúc nào.

> **Không lấy lại được trong phần mềm.** Xoá nhầm thì báo người vận hành máy chủ: đường duy nhất là bản sao lưu, và
> phục hồi sao lưu đưa **cả hệ thống** về thời điểm cũ. Thư đã gửi về hồ sơ ấy vẫn nằm trong hộp thư của người nhận.

**Cuối thanh bên** là **số phiên bản phần mềm** `mới 26/08`, ví dụ *Phiên bản 1.0.0*. Báo lỗi cho bộ
phận kỹ thuật thì chép luôn con số ấy vào — nó cho biết bạn đang chạy bản nào, và đó là câu hỏi đầu
tiên của người nhận báo lỗi. Đừng nhầm với cột *Phiên bản* trong hồ sơ: cột đó đếm bản CSBH thứ mấy
của một khách hàng, không liên quan gì tới phần mềm.

**Thanh trên cùng** có bốn thứ, từ phải sang: **thẻ tài khoản** (ảnh đại diện + **tên đăng nhập** của
bạn), **chuông thông báo** `mới 23/08`, **vai trò** của bạn, và nút đổi **giao diện sáng / tối**.

Thẻ hiện **tên đăng nhập** chứ không hiện họ tên: nó trả lời câu *"máy này đang chạy bằng tài khoản
nào"*, mà họ tên không trả lời được — hai tài khoản của cùng một người mang y hệt một cái tên. Họ tên
còn ở chữ viết tắt trên ảnh đại diện và ở màn hình *Thông tin tài khoản*.

Vai trò đứng **riêng bên trái**, không phải một dòng phụ dưới tên: nó quyết định bạn thấy gì trên mọi
màn hình, nên nó là câu trả lời cho *"vì sao menu của tôi không có mục kia"*, chứ không phải một chú
thích của cái tên.

> Dưới 640px viên vai trò ẩn đi cho vừa thanh — nhãn như *"Quản trị hệ thống"* quá dài cho màn hình
> điện thoại. Tên đăng nhập thì vẫn hiện.

### Chuông thông báo `mới 23/08` `sửa 10/09`

Cái chuông đứng sát trái thẻ tài khoản, và nó có **ba dạng**:

| Chuông | Nghĩa |
|---|---|
| **Con số đỏ** | Còn chừng ấy **việc** bạn chưa xem. Quá 99 thì ghi `99+` |
| **Chấm đỏ** `sửa 10/09` | Hết việc, nhưng còn **tin** chưa đọc |
| Không gì | Bạn đã đọc hết |

Hai dạng đầu **không bao giờ cùng xuất hiện**: còn việc thì bạn thấy con số, hết việc mới thấy chấm.
Chấm ở đây khác **chấm xanh** bên trái từng dòng trong bảng sổ xuống — chấm ấy nói *dòng này chưa
đọc*, không nói *có việc*.

Con số **chỉ đếm việc của bạn**. Tin — những chuyện xảy ra trên hồ sơ mà bạn không phải làm gì — thì
chỉ làm hiện dấu chấm. Trước 09/09 nó đếm cả hai, và với một Trình dược viên nhiều hồ sơ thì con số
ấy leo lên vài chục rồi đứng đó, thôi nói được điều gì.

**Quy tắc gọn một câu: mỗi email hệ thống gửi cho bạn là một thông báo ở đây, và không có gì khác.**
Không có loại thông báo nào chỉ hiện trên web mà không có thư, và không có lá thư nghiệp vụ nào
không để lại một dòng.

> Trừ **hai lá thư về tài khoản** — *kích hoạt tài khoản* và *đặt lại mật khẩu*. Chúng mang liên kết
> dùng một lần, và liên kết ấy chỉ được tồn tại trong hộp thư của bạn.

Bấm vào chuông thì sổ xuống **10 thông báo gần nhất**. Mỗi dòng có:

| Phần | Là gì |
|---|---|
| Dòng đậm | Bạn phải làm gì — *"Chỉnh sửa và gửi lại — Trưởng bộ phận trả lại"* |
| Dòng mờ | Mã và tên khách hàng, mã hồ sơ |
| Dòng nhỏ | *3 giờ trước* — rê chuột lên thì hiện ngày giờ đầy đủ |
| Chấm xanh bên trái | Dòng này bạn **chưa đọc** |
| **Dòng kẻ dọc xanh bên trái** `sửa 10/09` | Dòng này là **việc của bạn** — hồ sơ đang chờ chính bạn |

Hai dấu ấy nói hai chuyện khác nhau và có thể cùng xuất hiện: *chưa đọc* là bạn chưa nhìn thấy nó,
*việc của bạn* là bạn chưa làm xong. Đọc một thông báo không làm việc ấy biến mất.

> **Dòng kẻ dọc là chỗ DUY NHẤT nói ra việc của bạn** `sửa 10/09`. Trước 10/09 mỗi tiêu đề còn mở
> đầu bằng chữ *Cần bạn xử lý* hoặc *Để bạn biết*; hai nhãn ấy đã bỏ để tiêu đề ngắn lại và đọc lướt
> nhanh hơn. Cách đọc thay cho chúng: dòng có kẻ dọc là **việc**, còn tiêu đề thì tự nói ra — việc
> của bạn viết như một mệnh lệnh (*"Duyệt bản mềm"*), còn tin thì viết như một lời kể (*"Trưởng bộ
> phận đã ký, hồ sơ sang Kế toán duyệt bản mềm"*).
>
> Dòng việc **không tô nền** `sửa 10/09` — chỉ một đường kẻ mảnh màu xanh ở mép trái. Hộp thông báo
> vì thế không còn màu cảnh báo nào: không việc nào ở đây là sự cố.

**Bấm vào một dòng thì tới đúng chỗ mà liên kết trong email dẫn tới**, và dòng đó thành đã đọc. Dòng
**không** có dòng kẻ dọc mở *Lịch sử hồ sơ* thay vì mở hồ sơ — ở đó không có nút nào cho bạn bấm,
còn lịch sử thì trả lời đúng câu *"từ lúc tôi rời tay, hồ sơ này đã đi qua những đâu"*. Thông báo bàn
giao khách hàng mở danh sách khách hàng.

> Cái chuông là **sổ việc đã xảy ra**, không phải danh sách việc tồn đọng. Bạn mở một thông báo rồi
> chưa kịp làm thì nó vẫn thành *đã đọc*. Danh sách việc còn phải làm nằm ở màn hình **Tổng quan**.

Chân bảng có **Xem tất cả** → trang *Thông báo* đầy đủ, phân trang và lọc được **chỉ chưa đọc**. Nút
**Đánh dấu đã đọc hết** chỉ hiện khi còn dòng chưa đọc.

Đóng bảng bằng cách bấm ra ngoài, bấm lại vào chuông, hoặc nhấn **Esc**.

> Thông báo giữ **6 tháng gần nhất**, cùng cửa sổ với *Nhật ký hệ thống*. Con số trên chuông tự làm
> mới **mỗi 30 giây**; chuyển sang tab khác thì nó dừng và hỏi lại ngay khi bạn quay về.

### Menu tài khoản

Bấm vào **thẻ tài khoản** ở thanh trên cùng thì sổ xuống ba dòng:

| Dòng | Là gì |
|---|---|
| `ten@nutricare.com.vn` | Email của tài khoản đang đăng nhập — **chỉ để đọc**, không bấm được |
| **Thông tin tài khoản** | Mở màn hình *Thông tin của tôi*: sửa tên, email, đổi mật khẩu |
| **Đăng xuất** | Cắt phiên |

Đóng lại bằng cách bấm ra ngoài, bấm lại vào thẻ tên, hoặc nhấn **Esc**.

> **Vì sao Đăng xuất không còn bày sẵn.** Trước đây nó là một nút đứng ngay cạnh thẻ tên — tức là sát
> ngay chỗ người ta bấm để vào xem thông tin của mình. Bấm trượt một lần là mất phiên **và mất cả
> biểu mẫu đang nhập dở**. Giờ nó cần hai cú bấm có chủ ý.
>
> Dòng email ở trên cùng trả lời câu hỏi hay gặp nhất trên máy dùng chung ở quầy: *"máy này đang đăng
> nhập bằng tài khoản nào?"*

### Chân trang `mới 05/11`

Dưới cùng mọi màn hình là một dòng chữ nhỏ: bản quyền của Công ty, câu nói phần mềm là tài sản của
Công ty và chỉ dành cho người được cấp tài khoản, và **số phiên bản** đang chạy. Báo lỗi thì đọc kèm
số phiên bản này. Màn hình đăng nhập có dòng bản quyền và số phiên bản `sửa 05/11` — không đăng nhập
được thì vẫn đọc được số ấy cho Quản trị.

### Trang Hướng dẫn `mới 09/11`

Mục **Hướng dẫn** ở **cuối thanh bên của mọi vai trò**. Mỗi người **chỉ thấy phần của vai trò mình**
(không có nút chuyển sang vai trò khác) cộng một phần chung cho mọi người dùng.

- **Phần vai trò**: bạn làm gì và không làm gì, một ngày làm việc điển hình, rồi **hướng dẫn từng
  trang** theo thứ tự menu của vai trò ấy. Mỗi trang có: mục đích, các khối trên trang, từng thao tác
  kèm **ảnh chụp màn hình thật**, và những câu hỏi hay gặp. Nút **Mở trang này** dẫn tới đúng trang đang
  được mô tả.
- **Phần chung**: đăng nhập và tài khoản, làm quen với màn hình, luồng duyệt một hồ sơ, khi gặp lỗi.
- **Cả sáu vai trò đã viết đủ từng bước và có ảnh.** Trang nào sau này thêm mà chưa viết xong sẽ ghi rõ
  *"đang được biên soạn"* chứ không để trống.
- Trang này **chỉ đọc**: không gọi máy chủ, nên mở được cả khi hệ thống đang bận.

### Nút biểu tượng ở cột thao tác `mới 11/11`

Ở cột thao tác của các bảng (Người dùng, Văn bản mẫu, Sản phẩm, Nhóm sản phẩm, Chiết khấu, Sao lưu, Tệp
log, Thư & hàng đợi, Lịch tự động, và bảng sản phẩm của hồ sơ) nút là **biểu tượng**, không còn chữ:

| Biểu tượng | Việc |
|---|---|
| Mắt | Xem · Xem chi tiết |
| Bút | Sửa |
| Thùng rác | Xoá |
| Vòng tròn gạch chéo | Vô hiệu hoá |
| Mũi tên quay lại | Mở lại · Dùng lại · Kích hoạt lại · Thêm lại |
| Mũi tên xuống | Tải |
| Máy bay giấy | Gửi lại (thư mời, hoặc thư trong hàng đợi) |

**Rê chuột** vào biểu tượng để xem tên. **Trên điện thoại và máy cảm ứng**, chạm vào biểu tượng thì tên
hiện ngay cạnh trong chừng hai giây, và việc đó vẫn được làm như bình thường (Xoá và Vô hiệu hoá vẫn
hỏi xác nhận trước). Ở bảng sản phẩm của hồ sơ, khi màn hình hẹp bảng đổi thành thẻ và nút trong thẻ
vẫn là **chữ**. Bản sao lưu mới nhất không có nút Xoá, và hàng đó không ghi chữ "mới nhất" nữa.

### Hộp thoại `sửa 29/09`

Hộp thoại (khung bật lên giữa màn hình — thêm sản phẩm, sửa khách hàng, xác nhận xoá…) **không đóng
khi bấm ra ngoài**: một cú bấm lệch khỏi mép hộp không làm mất những gì đang gõ dở. Đóng bằng **nút
trong hộp** — *Huỷ*, *Đóng* hoặc *Xong* tuỳ hộp; hộp nào cũng có một nút như thế — hoặc phím **Esc**.

Chuông thông báo và menu tài khoản là **menu thả xuống**, không phải hộp thoại: chúng vẫn đóng khi bấm
ra ngoài.

### Ô bắt buộc và ô tuỳ chọn

Mọi biểu mẫu nhập liệu đều đánh dấu ô phải điền bằng **dấu sao đỏ** ngay sau nhãn, và có một dòng
nhắc *"Trường có dấu \* là bắt buộc"* ở đầu biểu mẫu. Ô không có dấu sao thì bỏ trống được.

**Chưa điền đủ ô bắt buộc thì nút Lưu / Tạo mờ đi và không bấm được.** Bạn không phải bấm thử rồi
đọc thông báo lỗi để biết mình còn thiếu gì.

Chú ý riêng với **ô ngày**: nó thường có sẵn ngày hôm nay, nhìn như đã điền. Nếu bạn xoá trắng nó
thì ô đó thành trống và nút Lưu tắt — gõ lại ngày là bấm được.

### Phân trang

**Mọi danh sách trong phần mềm hiện tối đa 20 dòng một trang.** Dưới mỗi danh sách dài hơn thế có
thanh *Trang X / Y · N mục* kèm hai nút **← Trước** và **Sau →**. Danh sách ngắn hơn 20 dòng thì
không có thanh nào — không cần.

- **Gõ vào ô tìm kiếm hoặc đổi bộ lọc thì quay về trang 1.** Nếu không, bạn sẽ đứng ở trang 7 của kết
  quả cũ và nhìn một màn hình trắng.
- **Ô tìm kiếm luôn tìm trên toàn bộ**, không phải chỉ trong 20 dòng đang hiện.
- **Xoá dòng cuối cùng của trang cuối** thì phần mềm tự lùi bạn về trang trước.

Ba thứ **không** phân trang, và đó là chủ ý: bảng *Sản phẩm* bên trong một hồ sơ CSBH, lịch sử giá
của một sản phẩm, và tệp đính kèm của một hồ sơ. Chúng là nội dung của **một** hồ sơ chứ không phải
danh sách để duyệt — và bản A4 in ra phải khớp đúng bản trên màn hình.

### Giao diện sáng và tối

Nút hình mặt trăng (hoặc mặt trời) ở thanh trên cùng, và ở góc trên bên phải màn hình đăng nhập.

- **Chưa bấm lần nào** thì phần mềm **đi theo cài đặt của máy bạn**. Máy để chế độ tối — kể cả loại
  tự chuyển tối vào buổi tối — thì phần mềm tối theo, không cần làm gì.
- **Bấm một lần** là bạn chọn tay, và lựa chọn đó **thắng cài đặt của máy** theo cả hai chiều. Nó
  được nhớ trên chính máy này cho những lần sau.

Lựa chọn giao diện là **của riêng từng máy**, không đi theo tài khoản: cùng một người đăng nhập ở
máy bàn và ở điện thoại có thể để hai giao diện khác nhau.

### Khi có lỗi `mới 22/08`

Phần mềm báo lỗi ở **bốn chỗ**, và chỗ nào là theo việc bạn phải làm tiếp:

| Bạn thấy | Nghĩa là | Việc phải làm |
|---|---|---|
| **Hộp thoại giữa màn hình** | Thao tác vừa bấm không thành | Đọc câu lỗi, bấm *Đóng*, làm theo câu ấy |
| **Thanh nhỏ ở góc dưới bên phải** | Một việc phụ hỏng, dữ liệu của bạn không mất gì | Thường chỉ cần bấm lại sau vài giây; thanh tự tắt |
| **Dòng đỏ ngay dưới một ô** | Đúng ô đó chưa hợp lệ | Sửa ngay ô đang đứng, không cần bấm gì khác |
| **Khối đỏ ở lại trên trang** | Không tải được dữ liệu để dựng màn hình | Bấm *Thử lại*; nếu vẫn vậy thì báo Quản trị hệ thống |

Mọi câu lỗi đều nói **việc gì vừa hỏng và làm gì tiếp** — phần mềm **không bày mã lỗi hay mã tra
cứu nào** `sửa 05/11`. Cần báo lỗi cho Quản trị hệ thống thì nói **bạn đang làm gì, lúc mấy giờ**:
Quản trị tìm ra đúng lượt bấm của bạn ở màn hình *Nhật ký* theo tên tài khoản và thời gian.

> **Lỗi mạng khác lỗi dữ liệu.** Mất kết nối thì phần mềm nói rõ *"dữ liệu bạn đã nhập vẫn được giữ
> nguyên"* — đóng hộp thoại và bấm lại là xong, **không phải nhập lại từ đầu**.

### Nhật ký hệ thống `sửa 22/08`

Màn hình *Nhật ký* của Quản trị hệ thống tra được **6 tháng gần nhất**, mở ra mặc định là **tháng
này**. Sáu ô lọc: từ ngày · đến ngày · người thực hiện · hành động · đối tượng · địa chỉ IP.

- Cột **Người thực hiện** hiện họ tên, dòng nhỏ dưới là tên đăng nhập và vai trò. Dòng cũ ghi trước
  ngày 22/08 để trống ô này — phần mềm **không tra bù** tên hiện tại vào một việc của quá khứ.
- Bấm **Xem thay đổi** ở những dòng có sửa dữ liệu để đọc giá trị **trước và sau**, kèm lý do.
- Bấm **mã tra cứu** để xem cả chuỗi: một thao tác của bạn thường sinh ra nhiều dòng ở nhiều phần
  khác nhau của hệ thống, và mã này nối chúng lại.
- **Không có nút xuất file.** Nhật ký đọc tại chỗ; đó là lý do bộ lọc ở trên đầy đủ tới vậy.

**Phần mềm không nói bừa khi chưa hỏi được máy chủ** `mới 22/08`. Trước đây vài chỗ tra hỏng mà màn
hình vẫn trả lời dứt khoát — *"khách hàng chưa có CSBH nào"*, *"không có mục nào khớp"* — trong khi
sự thật chỉ là lượt gọi ấy hỏng. Nay những chỗ đó nói đúng là chưa tra được, kèm nút thử lại.

## 4. Trang tổng quan

**Đăng nhập xong bạn vào đây**, dù trước đó thanh địa chỉ đang ở màn hình nào. Mở lại một tab cũ đang
đứng ở *Người dùng* rồi đăng nhập cũng vào trang tổng quan, không rơi vào giữa một màn hình con mà
vai trò của bạn có thể không xem được.

Hai ngoại lệ:

- **Liên kết trong thư báo.** Bấm *Mở hồ sơ* hay *Xem lịch sử hồ sơ* trong email rồi đăng nhập thì bạn vào
  thẳng hồ sơ đó, không bị đưa về đây — bạn bấm vào nó vì cần đúng nó.
- **Phiên hết hạn giữa chừng.** Ô đăng nhập lại hiện đè lên — và che kín — màn hình cũ, và đăng nhập
  xong bạn ở nguyên chỗ đang làm với mọi thứ đang gõ dở còn nguyên.

Màn hình đầu tiên sau khi đăng nhập. **Nội dung khác nhau theo vai trò** — bạn chỉ thấy những con
số thuộc phần việc của mình.

### Dải thẻ

Hàng thẻ trên cùng đếm hồ sơ. **Bấm được vào mọi thẻ, không trừ cái nào** — mở ra danh sách hồ sơ đã
lọc sẵn đúng bằng con số vừa bấm.

| Vai trò | Thẻ bạn thấy |
|---|---|
| **Trình dược viên** | Yêu cầu chỉnh sửa · **Sắp quá hạn · Quá hạn** · Đang chờ · Đang có hiệu lực |
| **Trưởng bộ phận** | Chờ TBP duyệt · **Sắp quá hạn · Quá hạn** · Đang chờ · Đang có hiệu lực |
| **Kế toán** | Chờ KT duyệt L1 · KT duyệt bản cứng · **Sắp quá hạn · Quá hạn** · Đang chờ · Đang có hiệu lực |
| **Sale Admin** | Trình ký · Lỗi bản cứng · **Sắp quá hạn · Quá hạn** · Đang chờ · Đang có hiệu lực |
| **Ban lãnh đạo** | **Cả 11 trạng thái** |
| **Quản trị hệ thống** | Không có — xem giải thích bên dưới |

Cố ý **không** bày cho bạn bước của người khác thành thẻ riêng: một Trình dược viên nhìn ô "KT duyệt
bản cứng: 7" thì không làm được gì với con số ấy.

**Thẻ *Đang chờ*** gộp đúng phần ấy lại thành một số: hồ sơ trong phạm vi của bạn đang chạy trong
luồng nhưng **hiện không cần bạn làm gì**. Nó trả lời câu "hồ sơ tôi gửi vẫn đang đi chứ" mà không
bắt bạn đọc bốn ô của bốn người khác.

Thẻ này **không** kèm dòng đếm *"trong đó N sắp quá hạn"* như các ô đếm việc khác — theo đúng định
nghĩa của nó, đây là phần không cần bạn làm gì. Bấm vào thì vẫn thấy: danh sách mở ra có cột
*Hạn xử lý* đánh dấu từng hồ sơ.

**Hai thẻ của Sale Admin** trông giống nhau nhưng là hai việc khác hẳn:

| Thẻ | Nghĩa |
|---|---|
| **Trình ký** | Kế toán vừa nhận bản mềm. In, trình Ban lãnh đạo ký, nhận lại, scan, tải lên (bước B8). |
| **Lỗi bản cứng** | Kế toán nhận bản cứng rồi **bắt in lại** (B10C) — hồ sơ mang trạng thái **Sale Admin sửa bản cứng** `mới 28/09`. Bản scan cũ **vẫn còn** để bạn đối chiếu xem bản giấy hỏng ở đâu — in xong thì **gỡ nó và tải bản mới lên**. Thẻ mang màu **tím mận** của trạng thái ấy; bấm vào là danh sách lọc đúng trạng thái đó. |

> **Nút *Bàn giao* xám cho tới khi có bản scan** `mới 29/08`. Chưa tải bản scan lên thì nút không bấm
> được, và màn hình ghi rõ *"Chưa bàn giao được: hồ sơ chưa có bản scan"*. Tải tệp lên ở khối *Tệp
> đính kèm* là nút dùng được ngay — không phải tải lại trang.
>
> Máy chủ vẫn chặn như trước nếu ai đó gọi thẳng API; cái mới chỉ là bạn biết trước thay vì bấm rồi
> mới nhận lỗi.

> **Chưa có BẢN MỀM thì bấm *Bàn giao* sẽ tạo nó trước** `mới 31/08`. Nút không xám — hệ thống mở
> luôn hộp chọn văn bản mẫu, bạn xem trước rồi bấm *Lưu bản mềm*; lưu xong nó hỏi xác nhận bàn giao
> ngay, không bắt bấm lại từ đầu.
>
> Hai thứ thiếu, hai cách xử khác nhau, và khác vì lý do thật: **bản scan** là việc ngoài phần mềm —
> phải in, trình ký, scan — nên nút xám và màn hình bảo bạn đi làm. **Bản mềm** thì phần mềm dựng
> được ngay, nên nó dựng luôn thay vì bắt bạn đi tìm một nút khác.
>
> Bàn giao cho Kế toán là bàn giao **cả hai bản**: bản mềm để họ đọc và đối chiếu, bản cứng đã ký để
> lưu.

**Thẻ *Sắp quá hạn*** đếm hồ sơ còn dưới 24 giờ là tới hạn, **ở bất kỳ bước nào** trong phạm vi của
bạn — không riêng bước bạn phụ trách. **Trong phạm vi của bạn**, chữ ấy là chữ quan trọng: Kế toán
chỉ thấy hồ sơ đã từng tới bàn mình, nên những hồ sơ chưa qua chữ ký Trưởng bộ phận cũng không nằm
trong thẻ này của họ. Con số trên thẻ và số dòng mở ra khi bấm vào luôn bằng nhau, ở mọi vai trò. Người đang giữ hồ sơ
chính là người đã không xử lý suốt 13 ngày qua, nên ai liên quan cũng cần thấy để còn gọi nhắc. Ô tô **đỏ** vì đây là thứ sắp mất hẳn, không
phải một việc tồn đọng. Các ô đếm việc khác có thêm dòng *"trong đó N sắp quá hạn"* để biết chỗ nào
đang gấp.

**Thẻ *Quá hạn*** đứng ngay cạnh, và hai thẻ nói hai chuyện khác nhau:

| Thẻ | Nghĩa | Làm gì được |
|---|---|---|
| **Sắp quá hạn** | Còn dưới 24 giờ | Còn cứu được — xử lý ngay, hoặc gọi cho người đang giữ |
| **Quá hạn** | Đã chết, hệ thống xoá sau 3 ngày | Không bấm được gì. Lập một CSBH mới cho khách hàng đó |

Thẻ *Quá hạn* **không** gộp vào ô đếm việc của bước: ô đếm việc nói việc phải **làm**, thẻ này nói
việc phải **làm lại**. Ba ngày ấy là cửa sổ duy nhất để biết mình vừa mất gì trước khi hồ sơ rời khỏi
mọi màn hình.

### Yêu cầu cập nhật

> **Chưa mở ở phiên bản này** `sửa 24/10`. Khối *Yêu cầu cập nhật*, khối cảnh báo lệch trên trang hồ
> sơ và nút **Tự động cập nhật** mô tả dưới đây sẽ có ở phiên bản sau. Trong lúc chờ: hồ sơ *Nháp* và
> *Yêu cầu chỉnh sửa* **nhận giá và ngưỡng mới của danh mục khi bạn bấm Gửi duyệt**; hồ sơ đã gửi
> duyệt giữ nguyên số đã đóng băng như mọi khi.

Có ở bốn vai trò trong luồng: **TDV, Trưởng bộ phận, Sale Admin, Kế toán**. Khối này đứng **ngay sau
*Việc của tôi***, và chỉ hiện khi có việc — không có gì lệch thì nó biến mất hẳn khỏi màn hình.

Mỗi trang **tối đa 5 hồ sơ**, như *Việc của tôi*: trên trang Tổng quan chúng chỉ là hai trong nhiều
khối, và hai mươi dòng mỗi khối đẩy mọi thứ còn lại xuống dưới tầm mắt.

Nó liệt kê những hồ sơ mà nội dung trên hồ sơ **đã khác với danh mục hiện tại** — cả hồ sơ **đã gửi
duyệt** (cho tới cả hồ sơ *đang có hiệu lực*) lẫn hồ sơ **còn sửa được** (*Nháp*, *Yêu cầu chỉnh
sửa*) `mới 11/09`. Việc phải làm của hai loại ngược nhau, và khối nói ra cả hai: hồ sơ trong luồng
duyệt thì **giữ nguyên số đã đóng băng**, hồ sơ còn sửa được thì mở ra bấm **Tự động cập nhật**.

**Mỗi hồ sơ một dòng.** Dòng ấy cho biết mã hồ sơ, trạng thái, **lệch loại gì** và bao nhiêu điểm
lệch — đủ để quét cả danh sách mà không phải đọc số. **Bấm vào một dòng** thì nó mở ra: lệch ở sản
phẩm nào, **từ đâu sang đâu**, kèm liên kết mở hồ sơ. Bấm lần nữa thì gấp lại.

Ba loại lệch, phân biệt bằng nhãn màu — nhãn hiện ngay trên dòng gấp lại:

| Nhãn | Nghĩa |
|---|---|
| **Giá** | Giá bán Công ty của sản phẩm đã đổi |
| **QĐ chiết khấu** | Quy định chiết khấu áp cho dòng đó đã đổi — **ngưỡng khác**, hoặc **quy định khác dù ngưỡng bằng nhau** `sửa 29/09` (hai cột hiện ngưỡng kèm mã, ví dụ *15,00% (CK-A) → 15,00% (CK-B)*) — hoặc **đã bị vô hiệu hoá** (khi đó ngưỡng về rỗng, trừ khi còn quy định rộng hơn phủ) |
| **Sản phẩm** | Sản phẩm **đã bị vô hiệu hoá**, hoặc **đã bị xoá** khỏi danh mục |

Chi tiết dựng thành **bảng bốn cột** — *Lệch ở · Sản phẩm · Trên hồ sơ · Đã cập nhật* — để con
số cũ và mới nằm thẳng cột mà so, thay vì trôi trên một dòng chữ.

Nhãn **Sản phẩm** tô đỏ, hai nhãn kia thì không — và đó là chủ ý. Lệch vài đồng là chuyện để cân
nhắc; còn một CSBH đang có hiệu lực cho mặt hàng không còn bán nữa là **một điều khoản không thực
hiện được**.

Vì sao cần: hồ sơ đã gửi duyệt thì đóng băng số, và đó là chủ ý — không ai được sửa một văn bản đang
chờ chữ ký. Hệ quả là hồ sơ nằm trên bàn bạn có thể mang con số đã lỗi thời mà không có gì trên bảng
sản phẩm nói ra điều đó.

**Cùng cảnh báo ấy hiện ngay trên màn hình hồ sơ**, ở khối vàng **phía trên bảng dòng sản phẩm** —
nên mở hồ sơ thẳng từ thư báo hay từ hộp việc thì vẫn thấy, không phải ghé qua trang tổng quan trước.
Khối chỉ hiện khi hồ sơ đó thật sự lệch.

**Khối ấy hiện cả khi bạn mở hồ sơ ra SỬA** `mới 10/09`. Hồ sơ ở *Nháp* hoặc *Yêu cầu chỉnh sửa* thì
khối mang thêm nút **Tự động cập nhật**:

| | Hồ sơ đang trong luồng duyệt | Hồ sơ còn sửa được |
|---|---|---|
| Khối chênh lệch | Có | Có |
| Nút *Tự động cập nhật* | **Không** — không ai sửa văn bản đang chờ chữ ký | **Có**, và chỉ TDV đang phụ trách thấy |

Bấm nút thì bảng sản phẩm lấy số mới của danh mục, và khối chênh lệch **biến mất**. Cụ thể:

- **Đổi**: Giá bán Công ty · ngưỡng (QĐCK) · Tỷ lệ CK tính lại theo hai số đó.
- **KHÔNG đổi**: Giá bán buôn và các khoản **CPBH** — đó là con số bạn nhập.

> **Mặt hàng đã bị vô hiệu hoá thì nút RÚT LUÔN nó khỏi hồ sơ** `mới 11/09`. Một mặt hàng không còn
> bán thì việc phải làm chỉ có một, nên phần mềm làm luôn và **nói ra tên** những dòng vừa rút. Dòng
> thừa kế từ bản CSBH trước vẫn nằm lại trong bảng với nhãn *Đã xoá* để người duyệt thấy được, và chỉ
> biến mất hẳn khi hồ sơ có hiệu lực — bấm *Thêm lại* nếu bạn muốn giữ.
>
> **Lượt Gửi duyệt thì KHÔNG tự rút.** Đó là lúc hồ sơ rời tay bạn, và một mặt hàng biến mất khỏi văn
> bản ở đúng khoảnh khắc ấy thì không ai kịp thấy. Ở đó phần mềm dừng lại và nêu đích danh mặt hàng.

> **Dòng nào không lấy được số mới thì ở lại trong khối**, kèm đúng lý do của nó — sản phẩm đã bị xoá
> khỏi danh mục, hoặc chưa khai giá tại *Ngày áp dụng* của dòng. Bấm xong, phần mềm **nói ra tên
> những mặt hàng ấy** ngay dưới bảng chênh lệch `mới 11/09` — nút không chặn cả lượt vì một dòng
> hỏng, dòng nào lấy được thì lấy. Những dòng còn lại phải tự xử: rút dòng khỏi hồ sơ, hoặc đổi *Ngày
> áp dụng* của chính dòng ấy. Để nguyên thì lượt **Gửi duyệt** sẽ dừng lại và nêu đích danh chúng.

> **Phiên bản mới cũng thấy được lượt đổi giá** `mới 11/09`. Dòng thừa kế từ bản CSBH trước giữ
> nguyên *Ngày áp dụng* của nó — thường là một ngày đã qua — và tới `11/09` phần mềm đối chiếu dòng
> ấy với bảng giá của đúng ngày ấy, tức không bao giờ tìm ra được lượt đổi giá nào. Hệ quả: bản đang
> hiệu lực báo *giá đã đổi*, còn bản mới bạn vừa lập thì nói không có gì, nút *Tự động cập nhật*
> không áp được gì, và bản mới đi hết luồng duyệt với giá cũ.
>
> Từ nay phép đối chiếu lấy **ngày muộn hơn giữa *Ngày áp dụng* của dòng và hôm nay**. *Ngày áp dụng*
> của dòng **không đổi**; chỉ những con số đến từ danh mục được đối chiếu lại. Dòng
> đề ngày trong **tương lai** vẫn dùng bảng giá của đúng ngày ấy.

> **Mở *Sửa* một sản phẩm thì Giá bán Công ty là giá HIỆN TẠI** `mới 12/09` — không phải con số đang
> nằm trên dòng. Cùng luật ngày ở trên, áp cho cả lượt **Thêm sản phẩm**, lượt **Sửa**, và hộp thoại
> **xem trước** (bốn con số hiện ngay khi bạn chọn sản phẩm).
>
> Vì sao đáng để ý: trước `12/09`, bấm *Tự động cập nhật* rồi **sửa một ghi chú** của chính dòng ấy là
> giá tụt về con số cũ — lượt cập nhật biến mất mà không có gì báo. Giờ mọi lượt sửa một dòng đều lấy
> lại giá hiện hành, nên hai thao tác ấy không còn giẫm lên nhau.
>
> ***Ngày áp dụng* của dòng vẫn giữ nguyên** khi bạn sửa — nó là ngày bạn khai, phần mềm không dời.

> **Không có thư báo cho việc này.** Danh mục đổi thì phần mềm **không** gửi email cho ai — kể cả với
> CSBH đang có hiệu lực. Hai chỗ trên đây là nơi duy nhất bạn biết, nên hãy nhìn trang Tổng quan mỗi
> sáng và đọc khối vàng trước khi ký.

**Khối không có nút nào**, và đó là chủ ý. Việc phải làm tuỳ tình huống: trả lại để người lập sửa,
cứ duyệt tiếp vì chênh lệch không đáng kể, hay lập một CSBH mới. Phần mềm không đoán hộ.

Ba trạng thái **kết thúc** — *Hết hiệu lực*, *Đã xoá* — không xuất hiện ở đây: không ai làm gì được
với chênh lệch của chúng nữa.

### Việc của tôi

Khối **đầu tiên** dưới dải thẻ: hồ sơ **đang chờ chính bạn** xử lý, sắp theo hạn gần nhất trước. Hồ
sơ còn dưới 24 giờ có vạch đỏ bên trái. Không thấy hồ sơ nào nghĩa là bạn không còn việc — không phải
hệ thống lỗi.

**Mỗi trang tối đa 5 hồ sơ.**

Với **Trình dược viên**, danh sách này gồm cả hồ sơ **Nháp** chưa gửi duyệt, không chỉ hồ sơ bị trả
lại — hồ sơ bạn đang viết dở cũng là việc của bạn. Vì vậy dải thẻ không còn ô *Nháp* riêng: một con số
ở trên rồi lại chính danh sách ấy ở dưới là bắt bạn đọc hai lần cùng một chuyện.

**Kế toán** thấy **một danh sách duy nhất** `sửa 21/08` gồm cả *Tiếp nhận lần 1* lẫn *Tiếp nhận lần
2*, xếp chung theo hạn gần nhất trước. Mỗi dòng có nhãn trạng thái riêng màu nên nhìn là biết dòng
đó thuộc lần nào.

> **Vì sao gộp lại.** Trước đây đây là hai danh sách tách rời dùng chung một thanh phân trang — nên
> một trang có thể toàn hồ sơ lần 1 trong khi lần 2 nằm ở trang sau, và nửa dưới báo *"không có hồ
> sơ nào chờ tiếp nhận lần 2"* dù thật ra vẫn còn. Gộp lại thì thứ tự theo hạn đúng trên toàn danh
> sách, và việc gấp nhất luôn nằm ở đầu bất kể nó thuộc lần nào.

### Việc của tôi — Thông tin giao hàng `mới 15/11`

Ngay dưới hộp việc hồ sơ (khối ấy giờ tên **Việc của tôi — Hồ sơ CSBH**) là một khối **riêng** cho thông tin
giao hàng, ở ba vai trò có việc với nó:

| Vai trò | Thấy gì |
|---|---|
| Trình dược viên | Mọi thông tin giao hàng của khách mình phụ trách **đang chờ duyệt**, cộng mọi cái **Không duyệt** (đứng đầu — việc của bạn là sửa-gửi lại hoặc xoá) |
| Trưởng bộ phận | Yêu cầu đang **chờ chính bạn** duyệt |
| Kế toán | Yêu cầu đang **chờ chính bạn** duyệt (sau khi Trưởng bộ phận đã duyệt) |

Mỗi dòng: mã và tên khách, loại yêu cầu (*Thêm mới* · *Đề xuất sửa* · *Đề xuất xoá*), trạng thái, và địa chỉ —
với đề xuất sửa thì nói thẳng cái đổi. Bấm vào là mở trang khách hàng, ngay mục *Thông tin giao hàng*. Mỗi trang
10 dòng.

### Từng vai trò còn thấy gì thêm

- **Trưởng bộ phận và Kế toán** — bảng **hồ sơ theo từng trình dược viên** `sửa 21/08`, đứng cuối
  trang. Bấm một dòng là ra đúng danh sách hồ sơ của người đó.
- **Sale Admin** — cảnh báo đỏ khi **chưa có mẫu hợp đồng nào đang áp dụng** (lúc đó Kế toán không
  xuất được hợp đồng, và chỉ bạn sửa được), cùng bảng hồ sơ theo từng trình dược viên.
- **Ban lãnh đạo** — sức khoẻ luồng duyệt, hồ sơ đang tắc ở bước nào, top 5 trình dược viên. Không
  có nút ghi nào. Khối *Hoạt động gần đây* đã gỡ `sửa 21/08` cùng lượt với mục menu *Nhật ký* —
  chuyện một hồ sơ đã đi qua tay ai thì *Lịch sử hồ sơ* trong chính hồ sơ ấy kể.
- **Quản trị hệ thống** — thư hỏng chưa xử lý, số người dùng, số tài khoản chưa kích hoạt hoặc đang
  bị khoá, số sản phẩm đang áp dụng, hoạt động hôm nay và nhật ký gần đây.

> **Ban lãnh đạo và Quản trị hệ thống không có hồ sơ nào ở trang này** — cả hai đều đứng ngoài luồng
> duyệt. Riêng Quản trị còn không có con số hồ sơ nào, vì hồ sơ không thuộc phạm vi dữ liệu của vai
> trò đó. Màn hình sẽ nói rõ điều này thay vì để trống.

Dòng *"Số liệu tính lúc HH:MM"* dưới tiêu đề là mốc đọc số. Các con số đến từ bảng tổng hợp, có thể
trễ vài giây so với thực tế; riêng danh sách *Việc của tôi* thì luôn đọc thẳng dữ liệu gốc.

## 5. Lập khách hàng (TDV)

`sửa 04/12` — hộp *Lập khách hàng* có **hai nhóm**: **Đăng ký kinh doanh** (thông tin pháp nhân, theo giấy đăng ký
kinh doanh) rồi **Điểm bán** (mã khách hàng, loại khách hàng, **tên cơ sở y tế**, **tên người phụ trách**,
**Tỉnh/Thành phố**, công nợ). Một khách hàng trong phần mềm là **một điểm bán**; nhiều điểm bán của cùng một hộ kinh
doanh/công ty — mỗi điểm một Trình dược viên, một CSBH riêng — **dùng chung một đăng ký kinh doanh**.

### Đăng ký kinh doanh `mới 04/12`

Sáu thông tin của một đăng ký kinh doanh: **Tên Hộ kinh doanh/Tên Công ty** · **Số nhà, Phường xã** *(theo đăng ký kinh
doanh)* · **Người đại diện** · *Chức danh người đại diện* · *Số điện thoại* · **Mã số thuế** (in đậm là bắt buộc), cộng
phần **ảnh giấy đăng ký kinh doanh**. Mỗi khách hàng gắn **đúng một** đăng ký kinh doanh; **mã số thuế không trùng giữa
hai đăng ký kinh doanh**.

**Gõ mã số thuế TRƯỚC.** Gõ đủ số (10, 12 hoặc 13 chữ số; dấu cách, dấu chấm, gạch nối gõ kèm được) là phần mềm tự kiểm
tra:

| Kết quả | Màn hình | Bạn làm gì |
|---|---|---|
| **Đã có** đăng ký kinh doanh với mã số thuế này (có thể do Trình dược viên khác tạo) | Khung *"Đăng ký kinh doanh này đã có trong hệ thống"* bày tên, địa chỉ, người đại diện, số điện thoại và **số khách hàng đang dùng** | Bấm **Dùng đăng ký kinh doanh này** — không gõ lại năm ô kia |
| **Chưa có** | *"Chưa có đăng ký kinh doanh nào với mã số thuế này"* và năm ô để khai | Khai rồi *Lập khách hàng* — đăng ký kinh doanh được tạo cùng lúc |
| Chưa kiểm tra được (mất kết nối) | Câu báo chưa kiểm được, năm ô vẫn mở | Khai tiếp; lúc lưu phần mềm kiểm lại |

Nút *Lập khách hàng* xám cho tới khi khách đã gắn được một đăng ký kinh doanh (đã bấm *Dùng*, hoặc đã khai đủ năm ô).

- **Đăng ký kinh doanh có khách đã xoá** — khung gợi ý kèm một dòng nhắc: *"ĐKKD này có 1 khách đã xoá: KH-0039 — …, do
  Nguyễn Văn An phụ trách. Nếu đây là điểm bán cũ quay lại thì nhờ Nguyễn Văn An khôi phục thay vì lập mới."* Vẫn dùng
  được — chủ cũ mở điểm bán **mới** là việc bình thường. Nhưng nếu đó **đúng là điểm bán cũ quay lại** thì khôi phục khách
  cũ, đừng lập mới: lập mới là một điểm bán có hai mã khách và lịch sử CSBH bị tách đôi.
- **Đã gắn rồi** thì khung đổi thành tóm tắt kèm hai nút: **Sửa** (mở năm ô cùng mã số thuế để sửa ngay trong lượt lập —
  hộp nói rõ *"Đăng ký này đang dùng cho N khách hàng. Bấm Lưu là sửa cho cả N"*) và **Đổi** (về ô mã số thuế trống để
  gắn đăng ký khác).
- **Người khác vừa tạo** đăng ký kinh doanh cùng mã số thuế trong lúc bạn đang khai: bấm *Lập khách hàng* thì khung tự
  chuyển sang gợi ý *Dùng đăng ký kinh doanh này*, không lập trùng.
- **Ảnh giấy đăng ký kinh doanh** `sửa 04/12` thêm **ngay trong hộp**, cùng năm ô của đăng ký kinh doanh (khi tạo mới,
  hoặc khi bấm *Sửa* đăng ký đã gắn). **Chọn ảnh là ảnh tải lên ngay** và hiện thành thẻ ảnh thu nhỏ ghi *Chưa lưu* —
  bấm con mắt để xem to, bấm ✕ để bỏ. Ảnh chỉ vào đăng ký kinh doanh khi bấm *Lập khách hàng*; bấm *Huỷ* hoặc đóng hộp
  thì ảnh vừa tải bị xoá. Trong lúc ảnh còn đang tải, nút lưu tạm xám. Ảnh vừa tải chỉ **chính bạn** xem được cho tới
  khi lưu; bỏ dở (đóng trình duyệt) thì phần mềm tự xoá sau 24 giờ. Ảnh không vào được đăng ký kinh doanh lúc lưu thì
  khách hàng vẫn đã lập — hộp lỗi nói rõ tệp nào để bạn thêm lại ở hộp *Sửa đăng ký kinh doanh*.

**Trên trang khách hàng** khối **Đăng ký kinh doanh** nằm ngay dưới khối thông tin điểm bán, trên *Thông tin giao
hàng*: sáu thông tin, phần **ảnh giấy đăng ký kinh doanh** — **chỉ xem và tải** `sửa 04/12`, thêm hay gỡ ảnh làm trong
hộp *Sửa đăng ký kinh doanh* — và cuối khối hai dòng:

- *"Dùng chung cho 3 khách hàng, 2 khách do trình dược viên khác phụ trách. Sửa ở đây là sửa cho cả 3."* — chỉ hiện khi
  có từ hai khách hàng **đang hợp tác** dùng chung. Phần mềm chỉ nói **số lượng**, không bày tên hay mã khách của
  Trình dược viên khác. Vế *"Sửa ở đây là sửa cho cả 3"* `sửa 04/12` chỉ hiện với người **có nút Sửa**; người chỉ xem
  (Trưởng bộ phận, Kế toán, Sale Admin, Ban lãnh đạo, Quản trị) chỉ thấy vế đầu.
- *"Sửa lần cuối: Trần Thị Bích · 02/12/2026 14:20"*. Sửa đăng ký kinh doanh **không gửi thư hay thông báo** cho ai.

| Nút | Ai thấy |
|---|---|
| **Sửa** (cả thêm/gỡ ảnh, trong hộp *Sửa*) | **Mọi Trình dược viên phụ trách ít nhất một khách đang hợp tác** dùng đăng ký kinh doanh này — kể cả khi khách đang xem là của người khác |
| **Đổi đăng ký kinh doanh** | Chỉ **Trình dược viên phụ trách chính khách này**, khách đang hợp tác |
| (không nút nào) | Trưởng bộ phận, Kế toán, Sale Admin, Ban lãnh đạo, Quản trị — **chỉ xem** |

**Sửa đăng ký kinh doanh** sửa cho **mọi khách hàng dùng chung**. Ảnh giấy đăng ký kinh doanh nằm cuối hộp: bấm dấu ✕
trên ảnh đã có là đánh dấu **sẽ gỡ** (bấm *Giữ lại* để đổi ý); chọn ảnh mới là ảnh **tải lên ngay** và hiện thẻ *Chưa
lưu* xem được (bấm ✕ trên thẻ ấy để bỏ). Đăng ký kinh doanh chỉ đổi khi bấm *Lưu*; *Huỷ* thì ảnh vừa tải bị xoá. **CSBH đã gửi duyệt và CSBH đang có hiệu lực giữ
nguyên** thông tin đã chụp lúc gửi; hồ sơ *Nháp* hoặc đang bị trả về thì đọc thông tin mới, gửi duyệt là chụp thông tin
mới. Mã số thuế chỉ sửa khi gõ nhầm, và không được trùng đăng ký kinh doanh khác.

> **Hai người cùng sửa.** Bạn mở hộp *Sửa*, trong lúc đó một Trình dược viên khác lưu trước: bấm *Lưu* thì phần mềm
> **không ghi đè** mà báo *"Trần Thị Bích vừa lưu thay đổi cho đăng ký kinh doanh này lúc 10:42. Bản của bạn chưa được
> lưu."*, kèm bảng **Vừa được lưu / Bạn đang sửa** cho những ô khác nhau. Bấm **Tải bản mới rồi sửa tiếp**, xem lại,
> sửa rồi lưu.

**Đổi đăng ký kinh doanh** — gõ mã số thuế của đăng ký mới: đã có thì **Đổi sang đăng ký này**; chưa có thì khai năm ô
rồi **Tạo và đổi sang đăng ký này**; gõ đúng mã số thuế đang gắn thì phần mềm báo *"Đây là đăng ký đang gắn."*. Đổi
được cả khi khách đang có CSBH hiệu lực — CSBH ấy giữ nguyên thông tin cũ.

**Đăng ký kinh doanh không có nút xoá.** Nó tự mất (cùng ảnh của nó) khi **khách cuối cùng** — kể cả khách đã xoá —
rời nó: đổi sang đăng ký khác, bị xoá hẳn (khách chưa có hồ sơ nào), hoặc bị Quản trị *Xoá vĩnh viễn*. Khi ấy mã số
thuế dùng lại được.

### Tên hiển thị của khách hàng `mới 04/12`

Mọi chỗ nhắc tới một khách hàng — **tiêu đề trang khách hàng**, danh sách khách hàng, thẻ kanban và bảng danh sách hồ
sơ, Tổng quan, tiêu đề và nội dung **thông báo/thư**, cột *Tên khách hàng* của **file Excel** — dùng chung một tên:

> **Tên Hộ kinh doanh/Tên Công ty (Tên người phụ trách - Tên cơ sở y tế)**
> ví dụ *Hộ kinh doanh Nhà thuốc Minh Châu (Phạm Thu Hà - Nhà thuốc Minh Châu – Long Biên)*

Thiếu phần nào thì bỏ phần ấy; thiếu cả hai thì chỉ còn tên HKD/Công ty. Dưới tiêu đề trang khách hàng là *Mã khách hàng
· Tỉnh/Thành phố*. Tên dài thì thẻ danh sách và kanban cắt sau **hai dòng** bằng dấu *…* — rê chuột (hoặc giữ ngón tay)
để đọc đủ. **Tờ CSBH và hợp đồng không đổi**: vẫn in dòng *Tên khách hàng* như trước.

Thẻ ở danh sách khách hàng `sửa 04/12`: dòng đầu là **mã khách hàng**, rồi tên hiển thị, rồi *Tỉnh/Thành phố · MST*.
Loại khách hàng thôi hiện trên thẻ — xem ở khối thông tin của trang khách hàng.

Ô tìm của danh sách khách hàng `sửa 04/12` khớp **mã khách hàng, tên HKD/Công ty, tên cơ sở y tế, tên người phụ
trách, số nhà/phường xã, Tỉnh/Thành phố và mã số thuế**. Mã số thuế gõ có dấu cách hay dấu chấm (*0108 456.721*) vẫn
tìm ra. Danh sách khách ở bước đầu của **Lập hồ sơ CSBH** cũng hiện **tên hiển thị** — hai điểm bán chung một đăng ký
kinh doanh chỉ phân biệt được bằng tên ấy.

### Các ô của điểm bán

- **Tên cơ sở y tế và Tên người phụ trách** `mới 15/11` — **bắt buộc**; cùng tên HKD/Công ty của đăng ký kinh doanh
  chúng dựng nên **tên hiển thị** của khách (`sửa 04/12`) và dòng *Tên khách hàng* trên tờ CSBH: *Tên khách hàng
  (Người phụ trách - Tên cơ sở y tế) \- Tỉnh/Thành phố*. Khách hàng lập **trước 15/11** chưa có hai ô này: trang khách hàng hiện dấu gạch,
  mở *Sửa* ra thấy hai ô trống và nút *Lưu* xám cho tới khi điền đủ — kể cả khi bạn chỉ định sửa số điện
  thoại. **Hồ sơ CSBH của khách ấy cũng không gửi duyệt được** tới khi điền (xem *Gửi duyệt*).

- **Mã khách hàng sửa được** `sửa 28/09` — **chỉ Trình dược viên phụ trách** khách hàng ấy, và **chỉ
  khi khách chưa có CSBH đang có hiệu lực**. Người khác mở *Sửa* thấy ô mã xám kèm một câu nói vì
  sao; khách đang có CSBH hiệu lực thì ô mã cũng xám và ghi rõ mã CSBH ấy. Hồ sơ CSBH **đã gửi
  duyệt** vẫn giữ mã cũ — đó là mã in trên tờ giấy đã gửi. Mã cũ được giải phóng: khách hàng khác
  lập bằng đúng mã ấy được.
- **Khoảng trắng thừa trong mã được gộp** `sửa 26/11` — gõ (hoặc dán từ Excel) mã có hai dấu cách liền
  nhau thì phần mềm lưu thành một dấu cách, đúng như màn hình hiển thị. Mã hồ sơ CSBH cũng vậy. Nhờ đó
  khi phải gõ lại mã để xác nhận (ví dụ *Xoá vĩnh viễn*), gõ đúng thứ nhìn thấy là khớp.
- **Số điện thoại, chức danh người đại diện, mã số thuế, số nhà/phường xã** `sửa 04/12` — **rời khỏi khách hàng**, nằm
  ở *Đăng ký kinh doanh* (xem trên). Luật của từng ô giữ nguyên: số điện thoại tuỳ chọn nhưng điền thì đúng 10 chữ số;
  chức danh chọn *Giám đốc*, *Chủ hộ kinh doanh* hoặc **Khác (tự nhập)**.
  > Lịch sử: `05/09` cấm hai khách hàng trùng mã số thuế (*"cùng mã số thuế là cùng một pháp nhân"*), `23/11` giữ chỗ cả
  > với khách đã xoá. Từ `04/12` một pháp nhân có **nhiều điểm bán**, nên mã số thuế thôi là của khách hàng — nó là của
  > **đăng ký kinh doanh**, và vẫn không trùng giữa hai đăng ký kinh doanh.
- **Tỉnh/Thành phố thuộc điểm bán** `sửa 04/12`, không thuộc đăng ký kinh doanh — hai điểm bán của cùng một hộ kinh
  doanh có thể ở hai tỉnh. Dòng địa chỉ đăng ký in trên tờ CSBH ghép *Số nhà, Phường xã* của đăng ký kinh doanh với
  tỉnh này.
- **Nhãn ô Tỉnh/Thành phố** `sửa 12/11` đọc *Tỉnh/Thành phố (theo phân cách hành chính cũ)* — nói thẳng danh sách là 63 đơn vị trước sáp nhập.
  Từ `11/11` phần **trong ngoặc đơn** của hai nhãn *(theo phân cách hành chính cũ)* ở ô Tỉnh/Thành phố và *(theo đăng ký kinh doanh)* ở ô Số nhà, Phường xã — hiện **đậm và màu đỏ** để không bị đọc lướt.
- **Tỉnh/Thành phố là ô CHỌN, không gõ tay** `sửa 19/09` — bấm vào ô là sổ xuống **63 tỉnh, thành
  phố theo danh sách CŨ**, xếp A–Z. **Gõ để tìm** `sửa 12/11`: bấm vào ô rồi gõ vài chữ, danh sách thu hẹp ngay — gõ **không dấu** (*ha noi*) vẫn ra *Hà Nội*. Chữ gõ chỉ để tìm, không bao giờ thành giá trị: phải chọn một tên trong danh sách. Bàn phím: ↑ ↓ di chuyển, Enter chọn, Esc đóng danh sách.
  > Danh sách cũ chứ không phải 34 đơn vị sau sáp nhập: ô này khai địa chỉ **theo giấy đăng ký kinh
  > doanh**, mà giấy tờ của khách hàng vẫn mang tên cũ.
  >
  > Tên viết **ngắn** — *Hà Nội*, *Hồ Chí Minh*, *Bắc Ninh* — vì chuỗi này nối với *Số nhà, Phường
  > xã* thành dòng địa chỉ in trên bản CSBH.
  >
  > **Khách hàng cũ có tên tỉnh không nằm trong danh sách** (ví dụ *TP Hồ Chí Minh*) thì ô chọn vẫn
  > bày giá trị ấy ra, kèm chữ *giá trị cũ, phải chọn lại*, và **không lưu được cho tới khi chọn
  > lại** — kể cả khi bạn chỉ định sửa số điện thoại. Chọn đúng tên trong danh sách rồi bấm *Lưu*.
  > Hồ sơ CSBH đã gửi duyệt của khách hàng ấy **không đổi theo**: chúng giữ nguyên địa chỉ lúc gửi.
- **Loại khách hàng thì sửa được** — xem ngay dưới đây.

Loại khách hàng hiện trong khối thông tin ở màn hình chi tiết `sửa 04/12`. (Từ `0023` tới `04/12` nó còn hiện cạnh mã
trên từng thẻ ở danh sách — vì loại quyết định ngưỡng chiết khấu; khách hàng chốt bỏ khỏi thẻ.)

Khối thông tin trên màn hình chi tiết bày **năm ô của điểm bán** `sửa 04/12`: *Tên cơ sở y tế* · *Tên người phụ
trách* · *Tỉnh/Thành phố* · *Công nợ* · *Loại khách hàng*. Mã số thuế, số nhà, người đại diện, chức danh và số điện
thoại nằm ở khối **Đăng ký kinh doanh** ngay dưới. (Từ `15/11` tới `04/12` khối này có mười ô.)

**Địa chỉ giao hàng thôi là một ô của khối này** `sửa 15/11` — xem *Thông tin giao hàng* ngay dưới.
Đoạn sau là cách hiển thị CŨ, giữ để đối chiếu: ~~**Địa chỉ giao hàng hiện thêm một ô — chỉ khi có** `mới 05/09`, mỗi địa chỉ một dòng. Không khai thì
ô ấy không xuất hiện: để trống nghĩa là *"giao tới địa chỉ đăng ký"*, nên một ô ghi dấu gạch sẽ nói
rằng khách hàng thiếu một thông tin mà họ không hề thiếu.~~

### Thông tin giao hàng `mới 15/11`

Thay ô *Địa chỉ giao hàng* cũ. Mỗi **thông tin giao hàng** gồm **địa chỉ giao hàng**, **tên người nhận** và **số
điện thoại người nhận** (cả ba bắt buộc, số điện thoại đúng 10 chữ số). Mục *Thông tin giao hàng* nằm trên trang
khách hàng, ngay dưới khối thông tin và trên *CSBH đang áp dụng* — **không** nằm trong hộp *Sửa khách hàng*.

**Trình dược viên phụ trách** khách hàng:

1. Bấm **Thêm thông tin giao hàng**, điền ba ô, bấm **Tiếp tục**.
2. Phần mềm bày lại thông tin để bạn **kiểm tra**; chọn **Trưởng bộ phận** và **Kế toán** duyệt, ghi chú nếu cần,
   bấm **Gửi duyệt**. Bấm *Quay lại sửa* nếu thấy sai.
3. Thông tin đi **Trưởng bộ phận → Kế toán**. Trạng thái trên từng dòng: *Chờ TBP duyệt* · *Chờ KT duyệt* · *Đã duyệt*
   · *Không duyệt*.

| Việc | Cách làm |
|---|---|
| **Sửa** một thông tin đã duyệt | Bút chì trên dòng → sửa → kiểm tra → gửi duyệt. **Bản cũ vẫn dùng** cho tới khi Kế toán duyệt bản sửa; dòng hiện bảng *Đang áp dụng / Đề xuất* |
| **Xoá** một thông tin đã duyệt | Thùng rác → chọn người duyệt → *Gửi duyệt xoá*. Thông tin vẫn dùng tới khi Kế toán duyệt xoá |
| Thông tin **Không duyệt** | Sửa rồi **gửi duyệt lại** ngay trên dòng ấy (đi lại từ Trưởng bộ phận), hoặc **xoá ngay** — không cần ai duyệt |
| Đang **chờ duyệt** | Không sửa, không xoá, không rút lại được — nút xám kèm một dòng nói vì sao. Gõ nhầm thì nhờ người duyệt bấm *Không duyệt* |

Đề xuất sửa hoặc xoá bị từ chối thì thông tin **ở lại Đã duyệt** như cũ. Ghi chú của người duyệt (nếu có) chỉ đi
trong **thông báo và thư** gửi bạn, không hiện trên dòng.

**Trưởng bộ phận và Kế toán** được chọn nhận thông báo, mở trang khách hàng (bấm từ thông báo hoặc từ *Việc của
tôi*), xem nội dung — với yêu cầu sửa là bảng so *Đang áp dụng / Đề xuất* — rồi bấm **Duyệt** (có hộp xác nhận)
hoặc **Không duyệt** (ô ghi chú không bắt buộc). Kế toán chỉ nhận việc sau khi Trưởng bộ phận đã duyệt.

**Sale Admin, Ban lãnh đạo** và người khác xem được khách hàng thấy danh sách kèm trạng thái, không có nút nào.

**Thông báo** — trên chuông và qua thư, cùng người nhận. Dòng *có việc* mang kẻ dọc xanh và tính vào con số trên
chuông, như thông báo hồ sơ CSBH. Bấm vào là mở trang khách hàng, ngay mục *Thông tin giao hàng*.

| Lúc | Có việc | Để biết |
|---|---|---|
| TDV gửi (thêm · sửa · xoá · gửi lại) | Trưởng bộ phận được chọn — *Duyệt thông tin giao hàng — …* | — |
| Trưởng bộ phận duyệt | Kế toán được chọn | TDV |
| Trưởng bộ phận không duyệt | TDV, nếu là thêm mới — *Xem lại thông tin giao hàng không được duyệt — …* | TDV, nếu là sửa/xoá |
| Kế toán duyệt | — | TDV, Trưởng bộ phận |
| Kế toán không duyệt | TDV, nếu là thêm mới | Trưởng bộ phận; TDV nếu là sửa/xoá |

Người vừa bấm không nhận thư về việc chính mình làm; Ban lãnh đạo không nhận thông báo nào; xoá một thông tin *Không
duyệt* không báo cho ai.

**Trên tờ CSBH** chỉ in thông tin **Đã duyệt**, mỗi cái một dòng *địa chỉ - SĐT - người nhận*, ngay trước bảng sản
phẩm; chưa có cái nào thì dòng ấy để trống. Hồ sơ đã gửi duyệt giữ thông tin giao hàng lúc gửi.

> **Nâng cấp ngày 15/11**: địa chỉ giao hàng nhập theo cách cũ (chưa qua duyệt, không có người nhận) **bị xoá**.
> Trình dược viên khai lại từng thông tin giao hàng và gửi duyệt.

### Nhiều địa chỉ cho một khách hàng `mới 29/08`

> **Đoạn này là lịch sử** `sửa 15/11`: địa chỉ đăng ký thành hai ô từ 05/09, địa chỉ giao hàng thành *Thông tin
> giao hàng* ở trên. Giữ để đối chiếu hồ sơ cũ.

Cả *Địa chỉ đăng ký* và *Địa chỉ giao hàng* đều thêm được **nhiều dòng**: bấm **Thêm địa chỉ đăng ký**
hoặc **Thêm địa chỉ giao hàng** trong hộp *Lập* / *Sửa khách hàng*, và mỗi dòng có nút **Xoá** riêng.

| | |
| --- | --- |
| Bắt buộc | **Ít nhất một** địa chỉ đăng ký. Nút *Xoá* biến mất khi chỉ còn một dòng |
| Tối đa | 50 dòng mỗi loại |
| Thứ tự | Đúng thứ tự trên biểu mẫu, và **đó là thứ tự in ra giấy** |
| Ô trống | Bấm *Thêm* rồi đổi ý thì cứ để trống — ô trống bị bỏ đi lúc lưu, không thành một dòng trắng |
| Dán từ Word | Địa chỉ có ký tự xuống dòng được **gộp thành một dòng**, không báo lỗi |

**Tờ CSBH và hợp đồng in đủ mọi địa chỉ**, mỗi cái một dòng.

**Thẻ ở danh sách khách hàng** chỉ hiện địa chỉ đầu kèm *+2 địa chỉ khác*. Thẻ ấy để bạn nhận ra đúng
khách cần tìm; muốn xem đủ thì mở khách ra rồi bấm *Sửa*.

> **Vì sao có tính năng này**: trước ngày 29/08, một chủ hộ mở nhiều điểm bán phải lập **nhiều khách
> hàng** cùng mã số thuế, mỗi bản một địa chỉ — nên lịch sử CSBH của cùng một người bị cắt làm nhiều
> mảnh. Giờ đó là **một khách hàng**.

> `sửa 04/12` — thẻ danh sách thôi in địa chỉ: dòng phụ là *Tỉnh/Thành phố · MST* (xem *Tên hiển thị*). Đoạn dưới là
> lịch sử.
>
> **Địa chỉ đăng ký không còn trong khối ấy** `sửa 29/08`, nhưng **không mất khỏi hệ thống**. Nó vẫn
> bắt buộc lúc lập khách hàng, vẫn sửa được trong hộp *Sửa*, vẫn **in trên tờ CSBH và hợp đồng**, và
> vẫn hiện ngay dưới tên khách trên **từng thẻ ở danh sách** — chỗ ấy giữ, vì hai khách trùng tên chỉ
> phân biệt được bằng địa chỉ. Ô tìm kiếm vẫn tìm theo địa chỉ.

**Sửa khách hàng** — nút *Sửa* ở màn hình chi tiết, **chỉ Trình dược viên đang phụ trách** khách
hàng ấy thấy và dùng được `sửa 28/09`. Kế toán, Sale Admin, Trưởng bộ phận và Ban lãnh đạo **chỉ
xem**; thấy thông tin sai thì báo Trình dược viên phụ trách. Quản trị hệ thống cũng không sửa thông
tin khách hàng — việc duy nhất của họ ở đây là **Đổi TDV phụ trách**.

Hộp *Sửa* chỉ sửa **các ô của điểm bán** `sửa 04/12`; đăng ký kinh doanh hiện ở đầu hộp dưới dạng tóm tắt (tên, mã số
thuế). Sửa hay đổi đăng ký kinh doanh thì dùng hai nút ở khối **Đăng ký kinh doanh** trên trang khách hàng. Từ trang
hồ sơ CSBH (hồ sơ bị trả về) cũng vậy: hộp *Sửa thông tin khách hàng* có liên kết sang trang khách hàng.

**Lập hồ sơ ngay từ đây** `mới 21/08` — nút **Lập hồ sơ CSBH** ở góc trên bên phải màn hình chi tiết
khách hàng. Bấm vào là sang thẳng bước xác nhận **lập phiên bản mới** với khách hàng ấy **đã chọn sẵn**,
không phải sang mục Hồ sơ CSBH rồi gõ lại tên khách.

> Nút chỉ hiện với **Trình dược viên đang phụ trách** khách hàng đó, và chỉ khi khách **chưa bị xoá**
> — đúng bằng những trường hợp máy chủ cho phép lập.

### Lịch sử CSBH `mới 21/08`

Dưới khối *CSBH đang áp dụng* là bảng **mọi phiên bản CSBH** khách hàng này từng có — không chỉ bản
đang hiệu lực:

| Cột | Nội dung |
|---|---|
| Mã hồ sơ · Phiên bản · Trạng thái | Bấm mã để mở chính hồ sơ đó |
| Có hiệu lực từ | Lúc kế toán tiếp nhận lần 2 — thời điểm CSBH bắt đầu có giá trị |
| Hết hiệu lực lúc · Bị thay bởi | **Thời điểm bản mới thay bản này**, và mã của bản mới ấy |

Hai cột cuối luôn đi cùng nhau: có mốc thì phải có bản đã thay. Chúng hiện **cả giờ** chứ không chỉ
ngày, vì hai phiên bản thay nhau trong cùng một ngày là chuyện thường — bản mới có hiệu lực đúng lúc
bản cũ chết.

> **Một CSBH không có ngày hết hạn.** Cột *Hết hiệu lực* để trống ở bản mới nhất là đúng: nó chỉ hết
> hiệu lực khi phiên bản kế tiếp được duyệt xong, và có thể không bao giờ. Muốn biết **ai** thao tác
> ở từng mốc thì mở hồ sơ đó ra xem *Lịch sử hồ sơ*.

> **Bảng chỉ gồm hồ sơ bạn xem được** — nhưng nhận bàn giao một khách hàng là nhận **luôn toàn bộ
> hồ sơ** của khách ấy `sửa 21/08`, nên lịch sử của khách không còn bị cắt ngắn sau một lần đổi tay.

### Hồ sơ pháp lý `sửa 20/08`

**Ba loại** `sửa 04/12`: *Giấy GPP* · *Căn cước công dân* · *Khác*. **Giấy đăng ký kinh doanh** thôi tải vào đây —
nó vào phần **ảnh giấy đăng ký kinh doanh** của khối *Đăng ký kinh doanh*, dùng chung cho mọi điểm bán; giấy đăng ký
kinh doanh đã tải từ trước được chuyển sang đó lúc nâng cấp. Hồ sơ pháp lý giữ những giấy tờ của riêng điểm bán, ví dụ
giấy tờ của người phụ trách. (Trước `04/12` có bốn loại.)
Hiển thị giống hệt phần *File SCAN bản cứng* của
hồ sơ: mỗi giấy tờ một **thẻ có ảnh thu nhỏ**, rê chuột hiện **con mắt** để xem và **mũi tên xuống**
để tải, dấu **✕** ở góc để gỡ. Thêm bằng **vùng kéo thả** ở cuối hàng; chọn xong file thì phần mềm
hỏi *loại giấy tờ* rồi mới tải lên.

**Chỉ Trình dược viên phụ trách khách hàng ấy** mới thêm và gỡ được. Người khác vẫn xem và tải bình
thường, chỉ không thấy dấu ✕ và vùng kéo thả.

> **"Người khác" nghĩa là ai** `sửa 28/08` — **mọi người mở được trang khách hàng này**: Trưởng bộ
> phận, Kế toán và Sale Admin đã được giao một hồ sơ CSBH của khách, Ban lãnh đạo, và Quản trị hệ
> thống.
>
> Trước 28/08 câu trên đúng trên màn hình mà sai ở máy chủ: khối *Hồ sơ pháp lý* hiện với mọi vai
> trò, nhưng chỉ Trình dược viên phụ trách mở được tệp — người khác bấm vào thì báo *ngoài phạm vi
> dữ liệu*. Trưởng bộ phận duyệt một hồ sơ mà không đọc được giấy phép kinh doanh của chính khách
> hàng ấy.

> Trước 20/08 mọi vai trò ghi đều tải lên được, cho mọi khách trong phạm vi của mình. Giấy tờ pháp lý
> là thứ TDV xin của khách và mang về — ba vai trò kia không cầm bản gốc bao giờ.
>
> **Gỡ giấy tờ** là việc mới. Trước đó tải nhầm là nằm lại vĩnh viễn, và cách duy nhất để sửa là tải
> thêm bản đúng rồi để hai bản cạnh nhau — người đọc sau không biết bản nào dùng được.

> **Gỡ là XOÁ HẲN** `sửa 28/08` — tệp mất khỏi kho lưu trữ, không khôi phục được. Tới 28/08 nó chỉ
> biến khỏi màn hình còn bản thân tệp vẫn nằm lại và vẫn tải về được bằng đường dẫn cũ.

> **Ba ô Tỉnh/thành · Bệnh viện–điểm bán · Kênh bán đã bỏ.** Ngưỡng chiết khấu chỉ phụ thuộc nhóm sản
> phẩm và loại khách hàng, nên ba ô ấy không còn ảnh hưởng tới bất kỳ con số nào. Dữ liệu đã nhập của
> chúng không còn nữa; muốn lọc theo địa bàn thì dùng ô **Địa chỉ đăng ký**.

### Đổi loại khách hàng

Ô *Loại khách hàng* nằm ngay trong hộp thoại *Sửa*. Chọn loại khác thì một khối vàng hiện ra nói rõ
hệ quả — nó chỉ hiện khi bạn thật sự đổi giá trị.

| Hồ sơ | Sau khi đổi loại |
|---|---|
| Đã lập, bất kể trạng thái nào — kể cả **Nháp** và **Yêu cầu chỉnh sửa** | **Giữ nguyên** ngưỡng đã chụp lúc lập |
| Lập **từ đây về sau** | Dùng ngưỡng của loại mới |

Muốn một hồ sơ đang sửa dùng ngưỡng mới: mở hồ sơ ra, bấm **Sửa** ở từng dòng sản phẩm rồi lưu lại.
Đó là đường duy nhất — hệ thống **không** tự tính lại, và đó là cố ý: một con số trong hồ sơ đang mở
mà tự đổi dưới tay người đang xem, không do thao tác nào của họ, là thứ khó tin hơn hẳn.

Hồ sơ đã gửi duyệt thì khoá sửa, nên không có đường nào làm nó đổi số.

**Đổi trình dược viên phụ trách** — nút riêng, chỉ Sale Admin và Quản trị. Đây không phải đổi một
cái tên: **phạm vi nhìn thấy đổi theo**. Người cũ thôi thấy khách hàng này và mọi hồ sơ của họ,
người mới thấy ngay.

### Xoá một khách hàng

Nút **Xoá** trên màn hình chi tiết khách hàng. **Chỉ Trình dược viên phụ trách chính khách
đó** bấm được — không phải Kế toán, không phải Sale Admin, và cũng không phải Quản trị hệ thống dù
họ nhìn thấy mọi khách hàng. Quan hệ với khách hàng là việc của người phụ trách họ.

**Điều kiện duy nhất:** khách **không còn CSBH nào đang chờ**. Còn một bản Nháp cũng không được —
xử lý xong hoặc xoá hồ sơ đó trước. Màn hình liệt kê từng hồ sơ đang chặn kèm **nhãn trạng thái**, và
**bấm vào mã hồ sơ là mở thẳng trang của hồ sơ ấy** `sửa 23/11` — hộp thoại tự đóng.

Hồ sơ **Quá hạn duyệt không chặn** `sửa 23/11`: nó đã kết thúc, và xoá khách hàng sẽ chuyển nó sang
*Đã xoá* ngay trong cùng lượt (trước đây nó chặn tới 3 ngày, mà không ai thao tác được gì lên nó).

Hộp thoại hỏi máy chủ trước rồi mới nói hậu quả, vì hậu quả khác nhau:

| Khách hàng | Bấm xong thì sao |
|---|---|
| **Chưa có hồ sơ CSBH nào** | Bản ghi bị **xoá hẳn**, **không khôi phục được**. Hộp thoại có cảnh báo đỏ *"Không khôi phục được"*, và nút là **Xoá hẳn** `sửa 23/11` |
| **Đã có hồ sơ** | Bản ghi **giữ lại để tra cứu**, đánh dấu **Đã xoá**, và **khôi phục được** về sau `sửa 23/11`. Mọi CSBH **Đang có hiệu lực** chuyển sang **Hết hiệu lực**; hồ sơ **Quá hạn duyệt** chuyển sang **Đã xoá** `sửa 23/11`. Hộp thoại liệt kê trước từng hồ sơ sẽ đổi, mã nào cũng bấm được |

Sau khi xoá: khách **biến khỏi ô chọn lúc lập hồ sơ** và không lập CSBH mới được. Trong **danh sách
khách hàng** họ **bị ẩn** `sửa 23/11` — tích ô **Xem tất cả** để thấy lại (xem ngay dưới); hồ sơ cũ của
họ vẫn tra lại được. Việc cho hết hiệu lực có vết trong **lịch sử của từng hồ sơ**.

**Mã số thuế** `sửa 04/12`: xoá khách (thường) thì khách vẫn gắn đăng ký kinh doanh của mình, nên mã số thuế **vẫn giữ
chỗ** ở đăng ký ấy. Người lập khách mới gõ đúng mã số thuế ấy sẽ được gợi ý **dùng lại** đăng ký kinh doanh kèm **dòng
nhắc khách đã xoá** (xem *Đăng ký kinh doanh*) — không còn bị chặn như từ `23/11` tới `04/12`. Khách bị **xoá hẳn**
(chưa từng có hồ sơ) mà là khách cuối cùng của đăng ký kinh doanh thì đăng ký ấy mất theo, mã số thuế dùng lại được.

### Ô *Xem tất cả* trên danh sách khách hàng `mới 23/11`

Danh sách khách hàng **mặc định ẩn khách đã xoá**, kể cả trong kết quả tìm kiếm. Dòng đếm phía trên danh
sách nói ra phần bị ẩn: *"12 khách hàng · đang ẩn 3 khách hàng đã xoá"*.

| Làm gì | Thấy gì |
|---|---|
| Tích ô **Xem tất cả** (chú thích ngay cạnh) | Khách đã xoá hiện lại, thẻ nhạt hơn và mang nhãn xám **Đã xoá** cạnh tên |
| Bỏ tích | Về mặc định |
| Tìm một từ khoá chỉ khớp khách đã xoá | Ô trống nói *"Không có khách hàng đang hợp tác nào khớp — có N khách hàng đã xoá khớp"*, kèm nút **Bật Xem tất cả** |

Ô **nhớ theo trình duyệt**: tích rồi thì lần sau mở trang vẫn tích, trên đúng máy và trình duyệt ấy. Ô
chọn khách lúc **lập hồ sơ CSBH** thì luôn ẩn khách đã xoá — họ không lập CSBH được.

### Khôi phục một khách hàng đã xoá `mới 23/11`

Mở khách đã xoá (tích **Xem tất cả** để thấy họ trong danh sách). Đầu trang có dải ghi chú nêu **ngày
xoá** và hệ quả. Nút **Khôi phục** chỉ hiện với **Trình dược viên phụ trách** khách ấy — người khác thấy
dải ghi chú nói ai khôi phục được. Quản trị cũng không khôi phục được (cùng luật với *Xoá*).

Bấm **Khôi phục**, hộp xác nhận nói ra:

- Khách trở lại **Đang hợp tác**: hiện lại trong danh sách, chọn được lúc lập hồ sơ, sửa và xoá được như
  trước.
- Trong lúc khách *Đã xoá*, trang khách **không có nút Sửa** `mới 23/11` — không sửa được thông tin của một
  khách đã xoá; khôi phục trước rồi sửa. Quản trị vẫn đổi được **TDV phụ trách** của khách đã xoá.
- **CSBH cũ không có hiệu lực lại.** Các hồ sơ đã chuyển *Hết hiệu lực* lúc xoá vẫn *Hết hiệu lực* — hộp
  liệt kê chúng, mã nào cũng bấm được.
- Muốn áp dụng chính sách cho khách này thì lập **hồ sơ CSBH mới** và đi lại luồng duyệt từ đầu.

Bấm **Khôi phục** trong hộp: trang đổi sang khách đang hợp tác, kèm dải xanh *"Đã khôi phục khách
hàng"* và nút **Lập hồ sơ CSBH**. Lượt khôi phục có vết trong *Nhật ký* (hành động `RESTORED`).

> Vì sao CSBH cũ không tự có hiệu lực lại: *Hết hiệu lực* là trạng thái kết thúc. Cho nó sống lại là có
> một chính sách có hiệu lực mà không ai duyệt lần thứ hai — trong khi giá, quy định chiết khấu và chính
> khách hàng có thể đã đổi trong lúc khách bị xoá.

> **Vì sao bản ghi vẫn còn sau khi bấm Xoá.** Hồ sơ CSBH trỏ vào khách hàng bằng khoá ngoại; xoá
> hẳn dòng là mất luôn tên khách trên mọi hồ sơ cũ, kể cả hồ sơ đã ký. Nhãn *Đã xoá* nói đúng điều
> người dùng vừa làm, còn bản ghi ở lại là để lịch sử đọc được.

> Vì sao ca đầu xoá hẳn mà ca sau chỉ đánh dấu: khách chưa có hồ sơ nào là khách vừa lập nhầm — gõ
> sai mã, tạo trùng, chọn nhầm loại. Không có lịch sử nào để giữ, và một bản ghi như thế nằm lại
> trong mọi danh sách mãi mãi thì không ai giải thích được nó là gì.

## 6. Lập hồ sơ CSBH (TDV)

*Hồ sơ CSBH* → **Lập hồ sơ** → chọn khách hàng → thêm từng dòng sản phẩm.

Hồ sơ tạo ra ở trạng thái **Nháp** ngay sau khi chọn khách hàng, rồi bạn thêm dòng sản phẩm trên
màn hình chi tiết. Mỗi lần thêm một dòng, hệ thống tính và hiện ngay **giá thu về** và **tỷ lệ chiết
khấu** của dòng đó — không phải nhập hết rồi mới biết.

### Mỗi khách hàng chỉ có MỘT hồ sơ đang xử lý `sửa 25/09`

Một khách hàng chỉ có **một** hồ sơ CSBH chưa duyệt xong tại một thời điểm — dù hồ sơ ấy đang là bản
Nháp, đang bị trả về, hay đang nằm ở bất kỳ bàn duyệt nào. (Trước `25/09` luật này chỉ áp cho bản
Nháp.)

| Hồ sơ của khách đang ở | Có chặn lập hồ sơ mới không |
|---|---|
| *Nháp* | **Chặn** — nút **Mở bản Nháp đang có** đưa bạn vào soạn tiếp |
| *Yêu cầu chỉnh sửa* · *Chờ TBP duyệt* · *Chờ KT duyệt L1* · *SA đang xử lý* · *SA sửa bản cứng* · *KT duyệt bản cứng* | **Chặn** — màn hình nói mã hồ sơ ấy, nút **Mở hồ sơ đang xử lý** đưa bạn tới đó |
| *Đang có hiệu lực* · *Hết hiệu lực* · *Đã xoá* · *Quá hạn duyệt* | Không chặn |

Nên một khách có nhiều nhất **hai** hồ sơ còn sống cùng lúc: CSBH đang hiệu lực, và bản thay thế đang
đi luồng duyệt.

Chỗ trống ra khi hồ sơ đang xử lý **đi hết luồng** (thành *Đang có hiệu lực*) hoặc **bị xoá**:

| Bạn làm gì | Kết quả |
|---|---|
| Đợi hồ sơ ấy được duyệt xong | Nó có hiệu lực; lập phiên bản mới cho cùng khách được ngay |
| **Xoá** hồ sơ ấy (khi nó còn ở *Nháp* hoặc *Yêu cầu chỉnh sửa*) | Lập hồ sơ mới được ngay (mục 6.6) |

Hồ sơ bị **trả về** thì việc của bạn là **sửa rồi gửi lại chính nó** — không lập thêm một bản bên
cạnh.

### Mã hồ sơ — hệ thống đề xuất, bạn sửa được `mới 10/09`

Ô **Mã hồ sơ** ở bước lập đã điền sẵn một mã hệ thống đề xuất. Cứ để nguyên là xong; muốn đặt mã
khác thì gõ đè lên.

Sau khi lập, mã vẫn sửa được **chừng nào hồ sơ còn ở *Nháp***: mở hồ sơ ra, bấm **biểu tượng bút chì
✎ ngay cạnh mã** ở đầu trang, sửa, rồi bấm **dấu tick ✓** để lưu. Bấm `Esc` hoặc dấu ✕ để bỏ.

| Điều cần biết | |
|---|---|
| **Mã không được trùng** | Mã đã có hồ sơ khác dùng thì phần mềm từ chối ngay, cả lúc lập lẫn lúc sửa |
| **Mã của hồ sơ *Đã xoá* vẫn bị giữ chỗ** | Hồ sơ ấy còn trong nhật ký và báo cáo, nên mã của nó không dùng lại được |
| **Trừ bản *Nháp* bạn xoá đi** | Bản Nháp xoá là xoá hẳn, không để lại vết — nên lấy lại đúng mã ấy được |
| **Hồ sơ đã gửi duyệt thì khoá mã** | Kể cả khi bị trả về ở *Yêu cầu chỉnh sửa*: mã ấy đã đi vào thư đã gửi và vào tên tệp bản mềm |
| **Không gõ được** `" \ / : * ? < > \|` | Mã hồ sơ trở thành tên tệp khi bạn tải bản mềm về, và những ký tự này phá tên tệp |

Với mỗi dòng bạn nhập **Giá bán buôn** và các khoản **CPBH**. Hệ thống tự tính:

> **Giá thu về** = Giá bán buôn − (tổng các khoản CPBH)
> **Tỷ lệ chiết khấu** = 1 − Giá thu về / Giá bán Công ty

**Nhập theo số tiền hoặc theo phần trăm** `mới 22/11` — ô **Giá bán buôn** và mỗi ô **CPBH** có công
tắc **đ | %** ngay bên phải. Chọn **%** thì gõ phần trăm **của Giá bán Công ty**:

| Bạn gõ | Nghĩa là | Với Giá bán Công ty 615.000 đ |
|---|---|---|
| Giá bán buôn **85** (%) | giá bán buôn **bằng** 85% Giá bán Công ty — không phải giảm 85% | 522.750 đ |
| CPBH **3** (%) | khoản chi phí bằng 3% Giá bán Công ty | 18.450 đ |

- Cạnh ô hiện ngay giá trị quy đổi: gõ % thì thấy số tiền (`= 522.750 đ`), gõ tiền thì thấy phần trăm
  (`= 85,00%`).
- Mỗi ô chọn đơn vị riêng — trong một dòng có thể nhập giá bán buôn theo %, CPBH 1 theo %, CPBH 2 theo
  tiền. Phần mềm nhớ đơn vị bạn chọn gần nhất cho lần mở sau (trên trình duyệt đang dùng).
- Phần trăm gõ tối đa hai chữ số sau dấu phẩy; số tiền quy ra làm tròn tới đồng.
- **Phần mềm luôn lưu SỐ TIỀN, không lưu phần trăm.** Giá bán Công ty đổi — bạn đổi Ngày áp dụng, hay
  phần mềm tra lại giá lúc gửi duyệt — thì số tiền giữ nguyên, phần trăm hiện ra được tính lại theo giá
  mới. Mở lại một dòng để sửa vì thế có thể thấy `84,99` chỗ bạn đã gõ `85`.
- Chưa chọn sản phẩm thì chưa có Giá bán Công ty, nên chỉ nhập được theo tiền.

**Giá bán Công ty của sản phẩm hiện ngay trên ô Giá bán buôn** `mới 26/08` `sửa 09/09`, ngay khi bạn
chọn sản phẩm. Đó là con số mà tỷ lệ chiết khấu tính ngược từ đó — trước đây phải mở màn hình *Danh
mục* ở một tab khác để tra. Con số này lấy **theo Ngày áp dụng bạn vừa gõ**, không phải giá hôm nay:
đổi ngày thì nó đổi theo, đúng bằng con số hệ thống sẽ chụp vào dòng.

**Bốn con số hiện ngay trong hộp thoại, trước khi bạn bấm *Xác nhận*** `mới 09/09`. Ngay dưới các ô
CPBH có một khối nhỏ, **bốn ô nằm trên cùng một hàng** `sửa 20/09` — trước ngày ấy chúng xếp thành
hai hàng hai cột. Màn hình hẹp thì khối tự về hai hàng, điện thoại thì mỗi ô một dòng:

| Ô | Là gì |
|---|---|
| **CPBH** | Tổng các khoản chi phí bạn vừa gõ, kèm phần trăm Giá bán Công ty trong ngoặc: `30.450 đ (4,95%)` `sửa 22/11` |
| **Giá thu về** | Giá bán buôn − tổng CPBH, kèm phần trăm: `492.300 đ (80,05%)` `sửa 22/11` |
| **Tỷ lệ CK** | Tỷ lệ chiết khấu của dòng này. **Đỏ** nếu vượt ngưỡng |
| **QĐCK** | Ngưỡng của quy định chiết khấu đang phủ sản phẩm này. Bấm vào con số để xem quy định `sửa 12/11` |

Đây đúng bốn cột bạn sẽ thấy trong bảng sau khi thêm dòng, với **đúng những con số ấy** — khối này
không ước lượng, nó chạy chính phép tính mà hệ thống sẽ ghi. Khối chỉ hiện khi đã chọn sản phẩm và
đã gõ giá bán buôn; thiếu một trong hai thì chưa có gì để tính.

**Ô ngày gõ theo `dd/mm/yyyy`** `sửa 20/09` — gõ tám chữ số, phần mềm tự chèn dấu gạch: `20092026`
thành `20/09/2026`. Bên phải ô có nút lịch mở bộ chọn ngày của trình duyệt cho ai quen bấm.

> **Vì sao đổi.** Trước `20/09` đây là ô ngày sẵn có của trình duyệt, và **lối viết của nó do ngôn
> ngữ trình duyệt quyết định** — máy để tiếng Anh thì nó hiện `09/20/2026`, tức tháng đứng trước.
> Không thiết lập nào trong phần mềm đổi được điều đó, nên ô ngày giờ do phần mềm tự vẽ.
>
> Gõ một ngày không có thật — `31/02/2026` chẳng hạn — thì chữ vẫn nằm trong ô để bạn thấy mình gõ
> gì, nhưng nút *Lưu dòng* (hoặc *Xác nhận*) xám cho tới khi sửa lại.
>
> Nút lịch **vắng mặt trên trình duyệt quá cũ** (Safari dưới 16, Firefox dưới 101). Ô gõ vẫn dùng
> bình thường.

**Gõ số tiền thì gõ số trần**, không cần dấu chấm — `1000000`. Trong lúc con trỏ còn ở trong ô, ô
hiện đúng những chữ số bạn gõ và con số đã phân nhóm hiện ở **dòng nhỏ ngay dưới ô** (`1.000.000`)
để bạn soát nhanh mình đang gõ mấy số 0; rời ô là chính ô hiện số đã phân nhóm. `sửa 22/08`
**Các ô CPBH không có dòng nhỏ ấy** — rời ô thì ô vẫn hiện số đã phân nhóm. `sửa 21/11`

> Trước đây ô tự chèn dấu chấm ngay giữa lúc gõ, và nó **hỏng khi bật bộ gõ tiếng Việt**: bộ gõ giữ
> bộ đệm riêng cho chữ đang gõ, ô nhập chèn thêm ký tự vào giữa là bộ đệm lệch, lượt sửa kế tiếp của
> bộ gõ ăn nhầm chữ số — gõ đủ bảy phím mà số tiền ra thiếu hoặc thừa số. Giờ ô không đụng vào chữ
> bạn đang gõ nữa, nên bật hay tắt bộ gõ cũng cho ra cùng một con số.

**Số khoản CPBH tuỳ từng dòng.** Biểu mẫu mở sẵn một ô; bấm *+ Thêm khoản chi phí* để có thêm, bấm
*Bớt* để bỏ ô thừa. Không phải mọi sản phẩm đều có bốn khoản, và gõ số 0 vào những ô không dùng chỉ
làm bản in dài thêm mấy cột số 0.

Trên bản in, số cột CPBH lấy theo **dòng nhiều khoản nhất**; dòng ít khoản hơn để **ô trống** — ô
trống nghĩa là dòng ấy không có khoản đó, khác với số 0 nghĩa là khoản đó bằng không.

**Nội dung của từng khoản** `mới 08/11`. Mỗi khoản là một khung gồm ô **số tiền** và ô **Nội dung**
— một câu ngắn nói chi phí ấy phục vụ việc gì ("hỗ trợ trưng bày tại quầy", "quà tặng kèm khi mua
thùng"). Ô Nội dung **không bắt buộc**, tối đa 200 ký tự. Bấm *Bớt* là bỏ cả số tiền lẫn nội dung của
khoản ấy.

- Trên bảng sản phẩm, khoản có nội dung mang **dấu ?** ngay cạnh con số của nó; rê chuột (hoặc bấm,
  chạm) để đọc. Khoản không có nội dung thì không có dấu.
- Nội dung **không in ra bản mềm**, và **sửa riêng nội dung không làm dòng thành *Chỉnh sửa***.
- Lập phiên bản mới thì nội dung **đi theo khoản** như số tiền.

**Sửa một dòng đã thêm**: bấm *Sửa* ở cột cuối bảng. Đổi được giá bán buôn và các khoản chi phí.
**Sản phẩm thì không đổi được** — muốn đổi sản phẩm thì xoá dòng rồi thêm dòng mới, vì đó là hai
việc khác nhau.

> **Hai nút *Sửa* và *Xoá* chỉ hiện khi con trỏ chuột đi vào dòng** `mới 27/08`. Cột cuối bảng
> trông trống cho tới lúc ấy, và đó là chủ ý — hai nút lặp ở mọi dòng thì chúng nặng ngang phần số
> liệu bạn đang đọc. Đi bằng bàn phím thì nút hiện ra khi tiêu điểm vào dòng; trên máy tính bảng và
> điện thoại thì nút hiện sẵn, vì ở đó không có thao tác rê chuột nào.
>
> Luật này áp cho các bảng có cột thao tác: sản phẩm, nhóm sản phẩm, chiết khấu, văn bản mẫu, người
> dùng, thư hỏng. **Riêng bảng sản phẩm trong hồ sơ CSBH thì nút luôn hiện, dưới dạng biểu tượng bút
> và thùng rác** `sửa 07/11` — xem *Sửa hồ sơ*.

**Giá bán Công ty** và **ngưỡng chiết khấu** lấy từ danh mục, bạn không nhập được — và chúng được
**đóng băng** vào hồ sơ — nhưng chỉ **từ lúc bấm Gửi duyệt**.

> **Hồ sơ Nháp không tự đổi số sau lưng bạn** `sửa 10/09`. Còn ở *Nháp* hay *Yêu cầu chỉnh sửa* thì
> hồ sơ giữ nguyên con số bạn đã nhập. Danh mục đổi trong lúc ấy thì phần mềm **bày ra** khối *Số
> trên hồ sơ này đã lệch so với danh mục hiện tại* ở ngay trên bảng sản phẩm, kèm nút **Tự động cập
> nhật** — bấm là lấy số mới, không bấm thì thôi.
>
> Trước 10/09 việc này chạy ngầm: cứ mở hồ sơ ra là giá và ngưỡng bị lấy lại, không có gì nói rằng
> vừa có thứ gì đổi.
>
> **Dù bạn có bấm hay không, lúc *Gửi duyệt* hệ thống vẫn lấy lại lần cuối rồi mới đóng băng.** Nên
> hồ sơ không bao giờ vào luồng duyệt với số cũ.
>
> **Giá lấy theo *Ngày áp dụng của chính dòng ấy*, không phải ngày hôm nay** `sửa 07/09`. Dòng áp
> dụng từ 01/09 mang bảng giá của 01/09, kể cả khi bạn lập nó từ tháng 8. Sửa ngày áp dụng của một
> dòng thì **chính dòng ấy** tính lại theo bảng giá của ngày mới; các dòng khác không đổi — nên một
> hồ sơ hoàn toàn có thể gồm ba mặt hàng theo bảng giá tháng 9 cộng một mặt hàng theo bảng giá
> tháng 10.
>
> **Giá bán buôn và các khoản CPBH không bao giờ bị thay.** Đó là con số bạn nhập; chỉ Giá bán Công
> ty và ngưỡng — hai thứ lấy từ danh mục — mới được làm mới.
>
> **Gửi duyệt bị chặn nếu có dòng không lấy được giá.** Sản phẩm đã vô hiệu hoá, hoặc chưa khai giá
> tại ngày áp dụng của dòng. Hệ thống nói rõ sản phẩm nào; xoá dòng đó hoặc sửa **ngày áp dụng của
> chính dòng ấy** rồi gửi lại. Mở hồ sơ ra xem thì vẫn xem được bình thường.

Hồ sơ **đã gửi duyệt** thì không bao giờ tự đổi số — xem *Yêu cầu cập nhật* ở mục 4.

### Hai màu trong bảng dòng sản phẩm

Màu nằm trên **chính con số ở cột Tỷ lệ CK**, không phủ nền cả dòng: những ô còn lại của dòng là số
bình thường và vẫn phải đọc được như số bình thường:

| Dấu hiệu | Nghĩa | Có chặn không |
|---|---|---|
| Tỷ lệ CK màu **đỏ** | **Vượt ngưỡng** — tỷ lệ chiết khấu cao hơn ngưỡng cho phép | Không. Chỉ được đánh dấu để người duyệt nhìn thấy |
| Tỷ lệ CK màu **vàng** | **Chưa có quy định chiết khấu** phủ sản phẩm này với loại khách hàng của khách hàng, nên dòng **không có ngưỡng nào để đối chiếu** | Không. Báo Quản trị hệ thống nếu cần một ngưỡng cho sản phẩm này |

Dòng vừa vượt ngưỡng vừa thiếu quy định thì con số là **đỏ** — vượt ngưỡng là thứ phải xử lý trước.

**Không nhớ màu nghĩa là gì thì bấm dấu `?`** ngay cạnh con số. Rê chuột cũng được; trên điện thoại
thì bấm. Nó nói đủ lý do, và nói **cả hai** khi cả hai cùng đúng: vượt ngưỡng bao nhiêu so với ngưỡng
nào, hay không tìm thấy quy định chiết khấu nào áp dụng.

Dấu `?` chỉ hiện ở dòng có màu — thấy nó là biết dòng ấy có chuyện, không thấy là dòng bình thường.

**Bạn được báo trước, không phải sau.** Ngay khi chọn sản phẩm trong hộp thoại thêm dòng, nếu không
quy định nào khớp thì một khối vàng hiện ra kèm **đúng con số ngưỡng sẽ dùng**. Báo trước vì ngưỡng
đóng băng vào hồ sơ ngay lúc bấm Lưu; biết sau thì phải xoá dòng, nhờ Quản trị khai quy định, rồi
nhập lại từ đầu.

Sản phẩm **không có cả quy định lẫn mặc định** thì vẫn thêm dòng được. Dòng ấy đơn giản là không có
ngưỡng nào để đối chiếu: cột *Tỷ lệ CK* vẫn tính đủ, chỉ là không bao giờ bị đánh dấu vượt ngưỡng.

### Xem bảng theo số tiền hoặc phần trăm `mới 22/11`

Ngay trên bảng sản phẩm có nút **Xem theo: Số tiền | Phần trăm**. Mọi vai trò dùng được; phần mềm nhớ
lựa chọn trên trình duyệt đang dùng.

- **Đơn vị ghi trong ngoặc cạnh tên cột**, ô chỉ ghi con số: *Giá bán Công ty (đ)*, *Tỷ lệ CK (%)*,
  *Tỷ lệ CK cũ (%)*, *QĐCK (%)* luôn như vậy; *Giá bán buôn*, *CPBH*, từng *CPBH n* và *Giá thu về*
  đổi giữa **(đ)** và **(%)** theo nút.
- Ở chế độ **Phần trăm**, mỗi con số là phần trăm **Giá bán Công ty của chính dòng ấy**, làm tròn hai
  chữ số sau dấu phẩy. Giá bán Công ty vẫn ghi bằng tiền — nó là mốc 100%.
- Nút chỉ đổi cách xem, không đổi dữ liệu. **Bản in và file Excel vẫn ghi số tiền.**

### Cột Ngày áp dụng `mới 07/09`

**Mỗi sản phẩm có ngày áp dụng của riêng nó.** Ô đầu tiên trong hộp thoại *Thêm sản phẩm* — trước cả
ô chọn sản phẩm. Trên màn hình nó là cột **ngay sau *Tên sản phẩm*** `sửa 07/11`; trên bản in nó vẫn
là cột đầu tiên, bên trái *Mã sản phẩm*.

Ô ấy đứng trước ô chọn sản phẩm vì **giá bán Công ty và ngưỡng chiết khấu tra theo chính ngày này**:
gõ ngày rồi mới chọn sản phẩm thì con số hiện ra bên dưới đúng là con số sẽ được lưu.

- Điền sẵn **hôm nay**; đổi được, kể cả sang một ngày trong quá khứ.
- **Sửa ngày của một dòng** thì bấm *Sửa* ở chính dòng ấy — dòng đó tính lại giá và ngưỡng theo bảng
  giá của ngày mới, các dòng khác không đổi.
- Một hồ sơ **được phép có nhiều ngày khác nhau**: ba mặt hàng cũ áp dụng từ 01/09 cộng một mặt hàng
  mới áp dụng từ 01/10 là chuyện bình thường.

> **Hồ sơ CSBH không còn ngày áp dụng chung** `sửa 07/09`. Trước lượt này có một ô *Thời gian áp
> dụng* ở đầu màn hình hồ sơ và một dòng cùng tên trên bản in; cả hai biến mất, và ngày đi vào bảng
> sản phẩm. Bản CSBH in ra vẫn nói đủ — nó nói theo từng dòng.

### Cột Trạng thái và cột Tỷ lệ CK cũ `mới 07/09`

Hai cột trả lời một câu duy nhất: **bản CSBH này khác bản đang hiệu lực ở chỗ nào.**

| Trạng thái | Nghĩa |
|---|---|
| **Bổ sung** | Mặt hàng **mới**, chưa có trong CSBH đang hiệu lực |
| **Chỉnh sửa** | Mặt hàng đã có, và **một dữ liệu nào đó của nó đã khác** bản đang hiệu lực |
| **Đang áp dụng** | Mặt hàng đã có, **để nguyên** như bản đang hiệu lực |
| **Đã xoá** `mới 08/09` | Mặt hàng đã có, và bạn **vừa rút** nó khỏi phiên bản này |

Màu nhãn nói **tình trạng của mặt hàng** `sửa 08/09` — chàm là *Bổ sung*, hổ phách là *Chỉnh sửa*,
**xanh** là *Đang áp dụng*, **xám** là *Đã xoá*. Cùng quy ước với nhãn trạng thái ở màn hình **Danh
mục sản phẩm**.

- Trạng thái **tự cập nhật**: bạn không chọn nó ở đâu cả. Thêm một dòng là *Bổ sung*; sửa giá bán
  buôn, một khoản CPBH hay ngày áp dụng của một dòng thừa kế là *Chỉnh sửa*.
- **Ghi chú KHÔNG tính vào đó** `sửa 21/09`. Sửa mỗi ghi chú thì dòng vẫn là *Đang áp dụng*: bốn
  trường kia đi ra bản CSBH đem ký, còn ghi chú là lời nhắn của bạn cho người duyệt. Đổi lại, lượt
  sửa ghi chú **không để dấu vết nào trên bảng** — ghi chú cũ chỉ còn đọc được ở mục *Lịch sử*.
- ***Giá bán Công ty* khác bản trước cũng là *Chỉnh sửa*** `mới 12/09`, kể cả khi bạn không gõ gì.
  Nó đổi ở hai lượt: bạn bấm **Tự động cập nhật**, hoặc bạn **Gửi duyệt** (lúc ấy phần mềm chụp lại
  lần cuối). Giá đổi thì tỷ lệ chiết khấu đổi theo, nên cột **Tỷ lệ CK cũ** hiện ra để bạn và người
  duyệt đặt hai con số cạnh nhau mà so. Chỉ **ngưỡng chiết khấu** đổi một mình thì dòng vẫn là *Đang
  áp dụng*.
- **Sửa nhầm rồi sửa trả lại đúng như cũ thì dòng quay về *Đang áp dụng*** — nó được tính ra từ hai
  bản, không phải một dấu đóng vào rồi ở lại.
- Ở **phiên bản đầu tiên** của một khách hàng, mọi dòng là *Bổ sung*: chưa có bản nào trước để so.
- **Tỷ lệ CK cũ** chỉ hiện ở dòng *Chỉnh sửa* — đó là tỷ lệ chiết khấu của chính mặt hàng ấy trong
  phiên bản trước, để đặt cạnh con số mới mà so. Dòng *Đang áp dụng* có tỷ lệ cũ bằng đúng tỷ lệ mới,
  và dòng *Bổ sung* thì không có tỷ lệ cũ nào.

> **Ô nào vừa đổi thì có một DẤU TAM GIÁC bên cạnh** `mới 12/09` `sửa 21/09`. Dấu **xanh hướng lên**
> nghĩa là con số mới **lớn hơn** con số ở phiên bản trước, **đỏ hướng xuống** nghĩa là nhỏ hơn.
> **Rê chuột vào dấu** — hoặc bấm vào nó, hoặc Tab tới nó — thì hiện ra **giá trị ở phiên bản trước**.
> Rời chuột, bấm ra chỗ khác, hay bấm sang một dấu khác thì nó đóng lại; **không bao giờ có hai ô
> chữ cùng mở**.
>
> Có dấu ở mọi cột số vừa đổi: Ngày áp dụng · Giá bán Công ty · Giá bán buôn · CPBH (cả tổng lẫn
> từng khoản) · Giá thu về · Tỷ lệ CK · QĐCK.
>
> **Dấu tròn hổ phách** thay cho tam giác khi không có chuyện lớn hay bé — thường là một khoản CPBH
> vừa được thêm vào, trước đó không có gì để so. Rê vào vẫn hiện giá trị cũ.
>
> **Tỷ lệ CK và Giá thu về cũng có dấu** khi bạn đổi giá bán buôn hoặc CPBH — chúng tính ra từ hai
> con số ấy, nên đổi một cái là đổi cả ba. Đó thường là con số bạn cần nhất.
>
> **CPBH tính theo TỪNG KHOẢN**: đổi từ `5.000` sang `3.000 + 2.000` là một thay đổi thật, mà tổng
> thì vẫn thế — khi ấy hai ô khoản có dấu, còn ô *CPBH* tổng thì không, vì nó đúng là không đổi.
>
> **Trên điện thoại** (màn hình hẹp, bảng chuyển thành thẻ) dấu vẫn đủ như thế, ngay cạnh từng con số.
>
> **Bản in không có dấu này** — nó là đường tra ngược của người duyệt trên màn hình, cùng loại với
> cột *QĐCK*.

> **Hai cột này không in ra hai mẫu hồ sơ mặc định.** Chúng phục vụ người **đang duyệt**, không phải
> tờ giấy đem ký. Muốn in thì Quản trị hệ thống tích chúng trong tập cột của một mẫu riêng — chúng có
> sẵn trong danh mục cột.

### Rút một mặt hàng khỏi phiên bản mới `mới 08/09`

Phiên bản mới chép sẵn mọi mặt hàng của bản đang hiệu lực. Nếu có mặt hàng **không tiếp tục** cho
khách hàng này nữa, bấm **Xoá** trên dòng đó.

**Dòng KHÔNG biến mất ngay.** Nó mờ đi, gạch ngang tên sản phẩm và chuyển sang trạng thái **Đã xoá**,
rồi **đi cùng hồ sơ suốt luồng duyệt** — để Trưởng bộ phận, Kế toán và Sale Admin nhìn thấy khách
hàng đang mất mặt hàng nào trước khi ký. Dòng chỉ **mất hẳn khi hồ sơ sang *Đang có hiệu lực***.

**Bấm nhầm thì thêm lại được.** Trên dòng mờ có nút **Thêm lại**, thay chỗ hai nút *Sửa* và *Xoá*.
Dòng quay về **nguyên số cũ** — thêm lại là hoàn tác lượt xoá, không phải hoàn tác những lần bạn đã
sửa dòng đó. Chỉ làm được khi hồ sơ còn ở **Nháp** hoặc **Yêu cầu chỉnh sửa**.

- **Mặt hàng vừa thêm trong chính phiên bản này** (*Bổ sung*) thì xoá là **mất hẳn ngay** — nó chưa
  bao giờ nằm trong CSBH của khách, nên không có gì để ai xem.
- **Bản mềm, hợp đồng và báo cáo không hiện dòng đã xoá.** Chỉ màn hình hồ sơ bày nó ra.
- **Rút hết mọi dòng thì không gửi duyệt được** — hồ sơ phải còn ít nhất một mặt hàng.
- **Mặt hàng đã bị Quản trị vô hiệu hoá trong danh mục**: hồ sơ sẽ **không gửi duyệt được** chừng nào
  còn giữ nó (phần mềm không cho cam kết bán thứ đã ngừng bán). Cách xử lý là **rút nó ra**. Nếu bạn
  đã rút rồi lại cần đưa về, phải dùng nút **Thêm lại** — đường *Thêm sản phẩm* không chọn được mặt
  hàng đã vô hiệu hoá.

### Cột Ghi chú

Ô chữ tự do cho **riêng một dòng sản phẩm** — "giá theo thoả thuận tháng 8", "khách yêu cầu đóng
thùng 12". Nhập trong hộp thoại thêm hoặc sửa dòng, tối đa 500 ký tự.

- **Trên màn hình, ghi chú là một biểu tượng bong bóng chữ cạnh tên sản phẩm**, không còn là một cột
  `sửa 07/11`. Rê chuột vào biểu tượng là đọc được cả đoạn; bấm (hoặc chạm, trên máy tính bảng) thì ô
  chữ ở lại cho tới khi bấm lần nữa, bấm ra ngoài hoặc nhấn Esc. Dòng không có ghi chú thì không có
  biểu tượng. Trên điện thoại, ghi chú vẫn hiện nguyên văn trong thẻ của dòng.

- Ghi chú **in ra bản CSBH A4**, ở cột cuối của bảng dòng sản phẩm — **bản in không đổi**. Người duyệt
  và người ký đều đọc được nó.
- **Xoá sạch ô rồi Lưu là xoá ghi chú.** Hộp thoại sửa dòng gửi lên toàn bộ nội dung dòng, nên bỏ
  trống ô nghĩa là bạn vừa bỏ ghi chú đi.
- Ghi chú **đi theo dòng sang phiên bản mới** của hồ sơ, trừ khi chính dòng ấy được nhập lại.

### Cột QĐCK `sửa 07/09`

Ô này hiện **ngưỡng phần trăm** của đúng quy định chiết khấu đã chi phối dòng đó — con số đọc được
ngay cạnh *Tỷ lệ CK* ở cùng hàng. Ô trống nghĩa là không có quy định nào — đúng những dòng có Tỷ lệ
CK màu vàng.

**Bấm vào con số ngưỡng** `sửa 12/11` để mở hộp **thông tin quy định**: mã, phạm vi áp dụng, ngưỡng, ngày hiệu lực,
trạng thái và **Lịch sử thay đổi**. Dấu `?` cạnh con số đã bỏ — mã quy định nằm trong hộp ấy (và trong tên của nút
cho trình đọc màn hình). Hộp **chỉ để đọc** và đọc **danh mục hiện tại**, nên nó nói thêm dòng hồ sơ này ghi ngưỡng
bao nhiêu; quy định đã **đổi tên** từ lúc hồ sơ đóng băng thì hộp nói rõ hồ sơ ghi mã cũ nào (hộp tra theo khoá
riêng của quy định nên không bị lạc).

Dùng để làm gì: biết ngay quy định nào chi phối dòng này, nó đã đổi những gì và từ lúc nào, mà không phải sang
mục **Chiết khấu** để lọc. Đó là câu trả lời cho *"vì sao dòng này ngưỡng 25% mà dòng kia 30%"*.

**Bấm vào tên sản phẩm** `mới 12/11` để mở hộp **thông tin sản phẩm** kèm **Lịch sử giá**; hộp nói dòng hồ sơ ghi giá
bán Công ty bao nhiêu và có trùng giá hiện hành không. Cũng chỉ để đọc.

Nếu khách hàng **đã có CSBH đang hiệu lực**, hệ thống hỏi lại một câu và bạn bấm **Lập phiên bản
mới** `sửa 07/09`. Phiên bản mới **chép sẵn toàn bộ sản phẩm cũ** — bạn không cần nhập lại — và từ
`08/09` bạn **rút bớt được** một mặt hàng, xem *Rút một mặt hàng khỏi phiên bản mới* ngay dưới.

> **Trước 07/09 ở đây có hai nút** — *Bổ sung* và *Chỉnh sửa*. Chúng dẫn tới cùng một việc, nên
> chúng chỉ bắt bạn trả lời trước một câu mà bạn chỉ biết câu trả lời sau khi mở hồ sơ ra, và rất
> thường là cả hai. Việc phân loại ấy giờ nằm ở **cột *Trạng thái* của từng dòng sản phẩm** — xem
> ngay dưới.

### Gửi duyệt `sửa 29/08`

Bấm **Gửi duyệt** thì hộp thoại mở ra, và bạn chọn **hai** người:

1. **Trưởng bộ phận duyệt** — người sẽ ký số. Chỉ người bạn chọn nhìn thấy hồ sơ này trong hộp việc
   của họ; Trưởng bộ phận khác không thấy, và cũng không mở được.
2. **Kế toán tiếp nhận** — người nhận **cả lần 1 và lần 2**, và là người xuất hợp đồng.

> **Không còn ô chọn văn bản mẫu ở đây** `sửa 29/08`, và không còn bản xem trước. Bản mềm CSBH là
> việc của **Sale Admin** ở bước B8 — họ chọn mẫu ngay lúc mở bản mềm ra in. Hồ sơ không gắn với một
> mẫu nào, nên bạn không phải quyết một chuyện mà bạn không phải người in.
>
> Kéo theo, lượt gửi duyệt về lại **MỘT bước**: bước hai của bản 27/08 sinh ra chỉ để đọc bản xem
> trước, và không còn bản xem trước thì nó chỉ là một cú bấm thừa.

> **Tiếp nhận lần 1 chỉ hỏi Sale Admin ở lượt ĐẦU** `mới 27/08`. Hồ sơ đi vòng thứ hai thì người ấy
> đã có, và hộp tiếp nhận không còn ô chọn nào — bấm *Xác nhận* là xong.

Nút *Xác nhận* khoá tới khi đã chọn cả hai ô người. Ô chọn rỗng nghĩa là chưa có tài khoản vai trò
đó nào đang hoạt động — màn hình nói thẳng điều đó thay vì để bạn bấm vào một ô câm.

Bấm **Xác nhận** là hồ sơ đi. Đây là **lần cuối nội dung còn sửa được**: giá, ngưỡng **và thông tin
khách hàng** đóng băng ngay lúc ấy, và mọi chỉnh sửa sau đó đều phải đi một vòng trả lại. Hồ sơ bị
trả về thì thông tin khách hàng thôi đóng băng cho tới lượt gửi lại `mới 28/09` — xem *Sửa hồ sơ*.

> **Gửi LẠI sau khi bị trả về thì KHÔNG chọn lại người** `mới 27/08`. Trưởng bộ phận và Kế toán đã
> chọn từ lượt gửi đầu và giữ nguyên qua mọi vòng trả lại — hộp gửi lại không còn ô nào. Muốn đổi
> người thì đó là việc của Quản trị hệ thống (bàn giao), không phải một hệ quả phụ của lượt gửi lại.
>
> Lý do: phạm vi đọc một hồ sơ tính theo bốn cột người trên chính hồ sơ ấy. Chọn một Trưởng bộ phận
> khác là **xoá người vừa trả hồ sơ về khỏi phạm vi** — họ vẫn nhận thư báo nhưng mở ra thì nhận
> *"không có quyền"*.

> **Thiếu thông tin thì chưa gửi được** `mới 24/08`. Bấm *Gửi duyệt* mà hồ sơ hoặc khách hàng còn
> trống một trường sẽ in ra bản CSBH thì phần mềm **chặn lại và kể tên từng mục**:
>
> | Mục còn thiếu | Sửa ở đâu |
> |---|---|
> | **Tên người phụ trách** `mới 15/11` | Màn hình *Khách hàng* → mở khách hàng của hồ sơ → Sửa |
> | **Tên cơ sở y tế** `mới 15/11` | Như trên |
>
> **Mã số thuế thôi bị chặn** `sửa 15/11`: dòng *Tên khách hàng* của hai mẫu CSBH mặc định không in mã số
> thuế nữa, nên không còn ô trắng nào để lo (mã số thuế vẫn bắt buộc lúc lập khách hàng).
>
> Trước 15/11 chỉ còn **một** mục `sửa 07/09`. *Chức danh người đại diện* và *Số điện thoại* thôi bị chặn từ
> `01/09`: hai mẫu hồ sơ mặc định không in chúng nữa, nên chặn là bắt điền một thứ không xuất hiện
> trên tờ giấy nào — hai trường vẫn ở hồ sơ khách hàng và vẫn nên điền. *Thời gian áp dụng* rời khỏi
> danh sách ở `07/09` vì lý do khác hẳn: nó **không còn là một trường của hồ sơ**, mà là ngày của
> từng dòng sản phẩm — không bao giờ trống được.
>
> Chặn ở đây chứ không ở lúc xem, vì đây là lúc bạn còn sửa được: hồ sơ vẫn là bản nháp và bản CSBH
> chưa đi đâu cả. Sửa xong quay lại bấm *Gửi duyệt* là đi tiếp — không phải lập hồ sơ khác.
>
> **Những mục do các bước sau sinh ra thì KHÔNG bị đòi**: *Ngày TBP ký*, *Kế toán*, *Sale Admin*,
> *Ngày KT nhận lần 1* và *lần 2*, *Ngày hiệu lực*, *Khối chữ ký số*. Chúng còn trống trên bản A4
> lúc bạn gửi là **đúng** — chưa tới lượt ai điền chúng.
>
> **Ngày áp dụng của một dòng** thì luôn có: hộp thoại *Thêm sản phẩm* điền sẵn hôm nay, và bỏ trống
> ô ấy cũng vẫn ra hôm nay — máy chủ điền.

Hồ sơ bị trả lại rồi gửi lại thì **không phải chọn lại gì** — người duyệt giữ nguyên, và không có
văn bản mẫu nào để chọn.

> **Bị trả lại vì sai thông tin khách hàng thì sửa được** `mới 24/08`. Tên, địa chỉ, công nợ… in
> trên bản CSBH được chụp lại ở **mỗi lượt gửi duyệt**. Nên cách chữa là: mở màn hình khách hàng,
> sửa cho đúng, quay lại hồ sơ và **gửi lại** — bản CSBH mang số mới. Không phải lập hồ sơ khác.
>
> Gửi lại cũng **huỷ chữ ký số** của Trưởng bộ phận: hồ sơ đi lại toàn bộ vòng duyệt và phải được
> ký lại, đúng như quy trình. Dấu ký cũ vẫn nằm trong *Lịch sử hồ sơ*.

> **Chọn xong là không đổi được.** Hệ thống **không có** chức năng giao lại một hồ sơ cho người
> khác. Chọn nhầm người thì hồ sơ nằm ở hộp việc của người đó và không ai gỡ ra được — người lập
> không sửa được, người đáng lẽ phải nhận thì không nhìn thấy hồ sơ để mà nhận, Quản trị hệ thống
> cũng không có nút nào. Đọc kỹ hai ô chọn trước khi bấm *Tiếp tục*.
>
> Đổi người phụ trách chỉ xảy ra ở đúng hai chỗ: **lúc chọn người** trong luồng, và **lúc vô hiệu
> hoá tài khoản** (chuyển toàn bộ hồ sơ của người đó).

**Sửa hồ sơ** chỉ làm được khi hồ sơ ở **Nháp** hoặc **Yêu cầu chỉnh sửa**. Lúc đó bảng *Sản phẩm*
có thêm cột **Thao tác** ở cuối bảng, với hai nút **biểu tượng** ở từng dòng `sửa 07/11`: **bút** là
*Sửa*, **thùng rác** là *Xoá* (rê chuột vào thì hiện chữ; thùng rác đổi đỏ). Hai nút **luôn hiện**,
không cần rê chuột. Cột này đứng cuối như mọi cột, không ghim: bảng rộng thì kéo sang phải tới nó.

> **Bảng sản phẩm trên màn hình** `sửa 07/11` — **chỉ là cách hiển thị trên web, bản in (bản mềm)
> không đổi**:
>
> - **Tên sản phẩm** là cột **đầu tiên** và **đứng yên khi cuộn ngang** — kéo sang phải xem giá, tỷ lệ
>   chiết khấu mà vẫn thấy dòng ấy là sản phẩm nào. Đây là cột duy nhất đứng yên.
> - **Mã sản phẩm** là dòng chữ nhỏ **ngay dưới tên**, không còn là một cột riêng.
> - Cột tên **rộng vừa đúng tên dài nhất** trong bảng, nên tên nằm gọn một dòng; tên dài quá khoảng
>   35 ký tự thì mới xuống dòng.
> - Thứ tự còn lại: **Ngày áp dụng** · Giá bán Công ty · Giá bán buôn · CPBH · từng khoản CPBH · Giá thu
>   về · Tỷ lệ CK · Tỷ lệ CK cũ · QĐCK · Trạng thái — **Ghi chú** thành biểu tượng cạnh tên (xem *Cột
>   Ghi chú*).
>
> Bản in giữ nguyên thứ tự *Ngày áp dụng* · *Mã sản phẩm* · *Tên sản phẩm* · … và đủ cột *Ghi chú*.
> Hồ sơ đã gửi đi thì không sửa được nữa — muốn sửa phải chờ người duyệt trả lại.

> **Sửa thông tin khách hàng ngay trên trang hồ sơ** `mới 28/09`. Cũng ở hai trạng thái ấy, khối
> *Thông tin chung* có nút **Sửa** ở **ngang hàng tiêu đề, bên phải** `sửa 29/09` — mở đúng biểu mẫu của trang Khách hàng (tên,
> người đại diện, chức danh, địa chỉ, số điện thoại, mã số thuế, công nợ…). Bấm *Lưu* là khối cập nhật
> ngay. Mã hồ sơ **không** sửa ở đây — nó chỉ sửa được ở *Nháp*, bằng bút chì cạnh tiêu đề.
>
> **Hồ sơ bị trả về thì thông tin khách hàng thôi đóng băng.** Lúc gửi duyệt, thông tin khách hàng
> được chụp vào hồ sơ; khi Trưởng bộ phận hoặc Kế toán trả hồ sơ về, ảnh chụp ấy bị bỏ, và trang hồ sơ
> hiện thông tin **hiện tại** của khách hàng — với bạn và với cả người duyệt mở hồ sơ trong lúc bạn
> sửa. Bấm *Gửi lại* là thông tin được chụp lại lần nữa.

> **Không còn nút *Sửa ngày áp dụng*** `sửa 07/09`: ngày áp dụng thuộc về **từng sản phẩm**, và sửa
> nó đi chung đường với giá bán buôn — bấm *Sửa* ở chính dòng ấy.

### Lập phiên bản mới ngay từ trang hồ sơ `mới 08/09`

Mở một CSBH **đang có hiệu lực** của khách hàng bạn phụ trách, bấm **Lập phiên bản mới** ở dải nút
trên cùng — không cần vào trang khách hàng nữa.

- Nút chỉ hiện ở hồ sơ **Đang có hiệu lực**, và chỉ với **Trình dược viên**.
- Bản mới **chép sẵn toàn bộ sản phẩm** của bản hiện tại; bạn chỉ sửa phần cần đổi.
- **CSBH hiện tại vẫn có hiệu lực** cho tới khi bản mới được duyệt xong.
- Bấm xong là màn hình chuyển thẳng sang hồ sơ nháp vừa lập.

> **Nếu khách hàng đang có một hồ sơ chưa duyệt xong** `sửa 25/09` — bản Nháp, hoặc bản đang đi
> luồng duyệt — nút ấy **không lập gì cả**: hộp thoại mở ra nói mã và trạng thái hồ sơ đó, kèm nút mở
> thẳng nó. Mỗi khách chỉ một hồ sơ đang xử lý (mục 6). Trước `25/09` bản đang duyệt chỉ sinh một cảnh
> báo và vẫn lập được bản thứ hai; giờ thì không.

Cách cũ vẫn dùng được: **Hồ sơ CSBH → Lập hồ sơ → chọn khách hàng**.

### Đọc lý do hồ sơ bị trả về `sửa 08/09, 25/09`

Hồ sơ bị trả về mang một khối **Lý do gần nhất** ngay dưới khối thông tin. Từ `08/09` khối ấy nói đủ
**bốn vế**, dòng nhỏ phía trên câu lý do:

> **Trưởng bộ phận trả lại để chỉnh sửa** — Trần Thị B · từ bước Chờ TBP duyệt · 08/09/2026 10:20
>
> Thiếu chữ ký chủ hộ ở trang 2.

- **Việc gì** — bốn hành động khác nhau đều kèm lý do: TBP *trả lại*, TBP *hoàn duyệt*, Kế toán
  *không tiếp nhận lần 1*, Kế toán *không tiếp nhận lần 2*. Cùng một câu *"thiếu chứng từ"* từ hai
  bàn khác nhau là hai việc phải làm khác nhau.
- **Ai** — tên người đã bấm. Vai trò không ghi riêng vì tên hành động đã nói (*"Kế toán không tiếp
  nhận lần 1"*).
- **Từ bước nào** — bước hồ sơ đang đứng **lúc bị trả về**, không phải bước hiện tại.
- **Lúc nào**.

Khối này **chỉ hiện khi lý do còn là việc phải làm** `sửa 25/09`:

- hồ sơ đang **Yêu cầu chỉnh sửa** — Trình dược viên sửa theo lý do;
- hồ sơ đang **Sale Admin sửa bản cứng** `sửa 28/09`, tức Kế toán vừa **Yêu cầu in lại** — Sale Admin
  tải lên bản cứng mới theo lý do (dòng trên cùng ghi *Kế toán yêu cầu in lại bản cứng · từ bước KT duyệt bản cứng*).

Sửa xong và gửi lại, hoặc Sale Admin bàn giao lại, thì khối **biến mất**. Muốn xem đủ mọi lần trả về
thì mở **Lịch sử** ở cuối trang.

**Xoá hồ sơ** — nút riêng, **chỉ Trình dược viên đang phụ trách hồ sơ**, và chỉ ở **ba trạng thái**:
**Nháp**, **Yêu cầu chỉnh sửa** (tức là cả ba đường bị trả về — TBP yêu cầu chỉnh sửa, Kế toán không
tiếp nhận L1, Kế toán không tiếp nhận L2) và **Quá hạn duyệt** `sửa 23/11`. Phải **gõ lại mã hồ sơ**
để xác nhận, vì xoá không lùi được.

Hai kết cục, hệ thống tự chọn — bạn không phải quyết định:

| Hồ sơ đang ở | Bấm *Xoá hồ sơ* thì |
|---|---|
| **Nháp** (chưa gửi duyệt) | Biến mất hẳn, không để lại dòng lịch sử nào |
| **Yêu cầu chỉnh sửa** | Chuyển sang **Đã xoá** — hồ sơ ở lại, giữ nguyên lịch sử và lý do trả lại, tra cứu được, nhưng không đi tiếp được nữa |
| **Quá hạn duyệt** `sửa 23/11` | Chuyển sang **Đã xoá** ngay — đúng việc hệ thống sẽ tự làm sau 3 ngày, chỉ là sớm hơn. Lịch sử giữ nguyên; Trưởng bộ phận, Kế toán và người đã xử lý hồ sơ nhận thư báo |

Sự khác nhau nằm ở chỗ **đã có ai khác đọc hồ sơ chưa**. Bản nháp chưa gửi thì chưa ai ngoài bạn
nhìn thấy, nên giữ lại một dòng "đã xoá" cho mỗi lần lập nhầm chỉ làm rác lịch sử. Hồ sơ bị trả lại
thì đã qua tay người khác, họ đã đọc và đã viết lý do — xoá sạch dấu vết là làm biến mất luôn phần
việc của họ. **Người đã trả hồ sơ lại sẽ nhận thư báo** khi bạn xoá, vì họ đang chờ một bản sửa sẽ
không bao giờ tới.

**Xoá hồ sơ bị trả lại** là để dọn màn hình: hồ sơ bạn đã quyết định không theo đuổi nữa vẫn nằm
đếm trong thẻ *Yêu cầu chỉnh sửa* trên trang tổng quan của bạn. Xoá xong nó rời khỏi thẻ đó.

> **Trạng thái *Từ chối* đã bỏ** `sửa 29/08`. Trưởng bộ phận không còn nút ấy — muốn dừng hẳn một hồ
> sơ thì họ **trả lại**, rồi bạn tự **Xoá**. Hồ sơ cũ đang ở *Từ chối* nay mang nhãn *Đã xoá*, lý do
> Trưởng bộ phận đã ghi vẫn tra cứu được trong nhật ký.

> **Nó KHÔNG biến mất khỏi báo cáo.** Tỷ lệ trả lại và từ chối đếm theo **thời điểm hồ sơ bị từ
> chối**, không theo trạng thái hiện tại — nên xoá ở đây không làm con số của bạn đẹp lên. Lịch sử
> hồ sơ cũng giữ nguyên, kể cả lý do Trưởng bộ phận đã ghi.

**Xoá hồ sơ quá hạn** `sửa 23/11` là để khỏi đợi: hồ sơ quá hạn không ai duyệt tiếp được nữa, và
trước đây nó nằm thêm 3 ngày trên màn hình của bạn cho tới lúc hệ thống tự xoá. Nếu hệ thống đã tự
xoá trước khi bạn bấm thì hồ sơ đã ở *Đã xoá* — nút biến mất, không có gì ghi hai lần.

Ở **mọi trạng thái khác** thì không ai xoá được, kể cả bạn và kể cả Quản trị hệ thống: hồ sơ đã gửi
đi đang nằm trên bàn người khác, còn **Đã xoá**, **Hết hiệu lực** và **Đang có hiệu lực** thì phải
giữ lại dấu vết.

## 7. Luồng duyệt — 10 bước

```
TDV lập  →  Gửi duyệt  →  TBP ký số  →  Kế toán tiếp nhận L1  →  xuất hợp đồng
   →  Sale Admin bàn giao  →  Kế toán tiếp nhận L2  →  ĐANG CÓ HIỆU LỰC
```

Ở mỗi bước, người phụ trách nhận **email** kèm liên kết mở thẳng hồ sơ — **đúng một thư cho một
lần bấm nút**. Trước 19/08, lần Trưởng bộ phận ký số sinh hai thư về cùng một giây cho kế toán, vì
hệ thống ghi thêm một bước trung gian *TBP đã ký số* mà không ai nhìn thấy. Bước ấy đã bỏ: ký xong
là hồ sơ sang thẳng *Chờ KT duyệt L1*.

**Ai nhận hồ sơ ở bước sau là do người ở bước trước chọn**, không phải do một cấu hình nhân sự nào:

| Bước | Người đang cầm hồ sơ chọn |
|---|---|
| Gửi duyệt | Trưởng bộ phận duyệt · Kế toán tiếp nhận |
| Kế toán tiếp nhận L1 | Sale Admin xử lý |
| Kế toán tiếp nhận L2 | *không chọn* — về đúng người đã nhận L1 |

Hồ sơ chỉ nằm trong hộp việc của **đúng người được chọn**, và cũng chỉ người đó mở được. Đồng nghiệp
cùng vai trò không thấy, không mở.

**Trả lại và từ chối**

- **Trả lại chỉnh sửa** (TBP hoặc Kế toán): hồ sơ về tay TDV, **bắt buộc nhập lý do**. Sửa xong đi
  lại từ đầu vòng duyệt.
- **Hoàn duyệt** (chỉ Trưởng bộ phận) `mới 07/09`: **rút lại chữ ký của chính mình** sau khi đã ký.
  Làm được ở **các bước sau chữ ký** — *Chờ KT duyệt L1*, *Sale Admin đang xử lý*, *Sale Admin sửa
  bản cứng* `thêm 28/09`, *Chờ KT duyệt bản cứng* — và **bắt buộc nhập lý do**. Hồ sơ về *Yêu cầu chỉnh sửa* cho Trình dược viên, chữ ký bị
  xoá, và vòng duyệt đi lại từ đầu.

  > **Ở bước *Chờ TBP duyệt* thì không có nút này** — ở đó bạn đã có *Trả lại chỉnh sửa*, làm đúng
  > việc ấy. Hồ sơ **đang có hiệu lực** cũng không: muốn đổi thì lập phiên bản mới.
  >
  > **Ba người được báo**: Trình dược viên, Kế toán và Sale Admin. Khác *Trả lại chỉnh sửa* ở bước
  > duyệt (chỉ báo TDV), vì lúc hoàn duyệt hồ sơ **đang nằm trên bàn người khác** và việc họ đang làm
  > vừa bị rút đi.
- **Đã xoá**: hồ sơ đóng vĩnh viễn. **Không ai xoá được** dòng của nó, kể cả Quản
  trị hệ thống.
- **Đã xoá**: hồ sơ bị trả lại mà người lập quyết định bỏ hẳn, không sửa lại nữa. Cũng là trạng thái
  đóng vĩnh viễn và không ai xoá được — xem *Xoá hồ sơ* ở mục 6.

### Màu của trạng thái

Mỗi trạng thái một màu riêng, dùng chung ở **cả nhãn trong bảng hồ sơ lẫn vạch màu bên trái thẻ tổng
quan** — quen một chỗ là đọc được chỗ kia.

Bốn bước chờ đi thành một **chuỗi** theo đúng thứ tự hồ sơ đi qua, nên nhìn dải thẻ là biết đoạn nào
đang tắc:

| Chờ TBP duyệt | Chờ KT duyệt L1 | Sale Admin đang xử lý | KT duyệt bản cứng |
|---|---|---|---|
| chàm | lam | xanh ngọc | mòng két |

**Sale Admin sửa bản cứng** `mới 28/09` mang màu **tím mận** — ngoài chuỗi ấy, vì nó là vòng QUAY
LẠI từ *KT duyệt bản cứng*, không phải một bước tiếp theo.

Còn lại:

| Màu | Trạng thái |
|---|---|
| Ô liu (vàng lục) `sửa 21/09` | Nháp |
| Xanh lá | Đang có hiệu lực |
| Hổ phách | Yêu cầu chỉnh sửa |
| Tím mận `mới 28/09` | Sale Admin sửa bản cứng · và thẻ *Lỗi bản cứng* của Sale Admin (trước `28/09` thẻ này tô hổ phách) |
| Đỏ | Quá hạn duyệt |
| **Xám đá** | Hết hiệu lực · Đã xoá |
| Cam | thẻ *Sắp quá hạn* — không phải trạng thái |

Hai trạng thái in đậm **cố ý dùng chung màu**: *Hết hiệu lực* và *Đã xoá* đều đã rời khỏi luồng và
không đòi ai làm gì.

> **Nháp đổi từ nâu xám sang ô liu** `sửa 21/09`. Màu cũ đọc ra xám, nên nó trông cùng nhóm với *Hết
> hiệu lực* và *Đã xoá* — trong khi Nháp là hồ sơ **còn đang soạn**, việc của bạn chưa xong. Ô liu nằm
> gần hổ phách của *Yêu cầu chỉnh sửa* nhất, và đó là chủ ý chấp nhận được: cả hai đều là hồ sơ đang
> chờ chính Trình dược viên.

Thẻ *Đang chờ* **không có màu**: theo đúng định nghĩa nó là phần không cần bạn làm gì.

### Đầu màn hình hồ sơ

Mã hồ sơ ở góc trên bên trái, **nhãn trạng thái ngay cạnh nó** `sửa 19/09`, và **các nút thao tác ở
góc trên bên phải ngang hàng với cả hai**. Dưới đó là **một thẻ *Thông tin chung*** `gộp 19/09` —
trước ngày ấy là hai thẻ *Hồ sơ* và *Khách hàng* nằm cạnh nhau — mỗi ô một nhãn riêng, **nhãn ở
dòng trên, giá trị ở dòng dưới** `sửa 25/09`, đúng như khối thông tin ở trang khách hàng; hai cột
trên màn hình rộng, một cột trên điện thoại.

**Mười ba ô, luôn đủ và luôn đúng chỗ** `sửa 29/09` — trước ngày ấy vài ô chỉ hiện khi có dữ liệu,
nên các ô phía sau xô lệch và *Mã khách hàng* lúc bên trái lúc bên phải giữa các CSBH. Giờ ô nào
thiếu dữ liệu thì ghi rõ, không biến mất. Đọc theo cặp, **không khoảng trống nào chen giữa khối**
`sửa 29/09` — tên pháp nhân đi cặp với mã khách hàng, và ô lẻ (*Loại khách hàng*) nằm cuối, giống
trang khách hàng:

| Bên trái | Bên phải |
|---|---|
| **Phiên bản** — bản CSBH thứ mấy của khách hàng này | **Ngày soạn thảo** — lúc bản nháp ra đời |
| **Người đề nghị** — TDV đã **gửi** hồ sơ đi duyệt | **Có hiệu lực** — ngày giờ có hiệu lực, hoặc *Chưa có hiệu lực* |
| **Mã khách hàng** — bấm vào mở màn hình khách hàng | **Tên Hộ kinh doanh/Tên Công ty** |
| **Người đại diện** | **Chức danh người đại diện** `mới 29/09` |
| **Số nhà, Phường xã** | **Tỉnh/Thành phố** |
| **Địa chỉ giao hàng** — mỗi địa chỉ một dòng, hoặc *Giao tới địa chỉ đăng ký* | **Công nợ** |
| **Loại khách hàng** — quyết định ngưỡng chiết khấu | |

> **Không còn ô *Trạng thái khách hàng*** `bỏ 29/09`. Khách đã ngừng hợp tác thì trang hồ sơ không nói
> điều ấy nữa — bấm vào *Mã khách hàng* để xem ở trang khách hàng.

> **Ba nhãn đổi tên vì thẻ đã gộp** `19/09`. *Mã* · *Loại* · *Trạng thái* trước đây đọc ra được nghĩa
> nhờ đứng dưới chữ *Khách hàng*; gộp một thẻ thì chỗ dựa ấy không còn, và *Mã* đứng cạnh *Phiên bản*
> trong khi mã hồ sơ nằm ngay phía trên. Giờ mỗi nhãn tự nói ra nó thuộc về ai.
>
> **Trạng thái của HỒ SƠ không còn trong thẻ** — nó lên cạnh mã hồ sơ, cùng một nhãn màu như trước.

> **Hồ sơ gửi trước 06/09 hiện cả địa chỉ ở ô *Số nhà, Phường xã*, ô *Tỉnh/Thành phố* để gạch**
> `sửa 29/09`. Lượt gửi duyệt của chúng chỉ giữ địa chỉ ở dạng một dòng, và phần mềm bày đúng thứ đã
> được giữ chứ không tự cắt ra hai ô.
> Hồ sơ còn đang đi trong luồng sẽ có hai ô ngay ở lượt gửi lại tiếp theo; hồ sơ đã có hiệu lực thì
> giữ nguyên một ô — đó là thông tin đã đóng băng trên một tờ giấy đã ký.

> **Tên và công nợ ở thẻ này là số LÚC GỬI DUYỆT, không phải số hôm nay** `sửa 24/08`. Hồ sơ đã gửi
> duyệt thì thông tin khách hàng in trên bản CSBH được **giữ nguyên** — sửa hồ sơ khách hàng về sau
> không làm đổi một tờ giấy đã đưa đi ký. Thẻ này hiện đúng con số ấy để **màn hình và bản mềm luôn
> nói cùng một điều**.
>
> Muốn xem công nợ **hiện tại** thì bấm vào **Mã** để sang màn hình khách hàng.
>
> Hồ sơ còn *Nháp* thì chưa có gì được giữ, nên thẻ hiện số hiện tại — đúng quãng người lập còn
> đang cân nhắc. *Loại khách hàng* và nhãn *đã ngừng hợp tác* luôn là tin của hôm nay.
>
> `bổ sung 06/09`: **người đại diện, hai ô địa chỉ đăng ký và địa chỉ giao hàng cũng theo luật này** —
> giữ nguyên như lúc gửi duyệt. Đổi địa chỉ khách hàng không làm đổi một hồ sơ đã đưa đi ký.

Các mốc ngày tháng nằm ở những ô riêng chứ không nối nhau trên một dòng: chúng cách nhau hàng tuần ở
hồ sơ soạn dần, và đọc nhầm mốc nào cũng ra một ngày trông hợp lý.

> Câu trên nói *"ba mốc"* và kể tên *ngày áp dụng* cho tới `19/09`. Ô ấy rời khỏi đây từ `07/09`, khi
> ngày áp dụng chuyển xuống **từng dòng sản phẩm** — xem mục *Cột Ngày áp dụng*.

### Ai đã duyệt

Ngay dưới hai thẻ ấy là dải **đã duyệt**: mỗi bước đã đi qua một ô, ghi **tên người duyệt** và
**thời điểm**.

| Ô | Nghĩa |
|---|---|
| Trưởng bộ phận ký | Người **thật sự đặt bút** — khác người được phân công nếu có duyệt thay |
| Chờ KT duyệt L1 | Kế toán tiếp nhận lần 1 |
| Sale Admin bàn giao | Bàn giao bản cứng |
| KT duyệt bản cứng | Kế toán tiếp nhận lần 2 — CSBH có hiệu lực từ đây |

**Chỉ hiện bước đã xảy ra.** Hồ sơ còn ở *Nháp* thì không có dải này; hồ sơ vừa được ký thì có một ô.
Bày sẵn bốn ô rỗng chờ điền là bốn dòng chữ không nói gì.

Thời điểm đi **kèm** tên chứ không tách: biết ai ký mà không biết ký lúc nào thì vẫn phải mở *Lịch sử*
ra mới biết hồ sơ nằm đó bao lâu — và đó thường là câu hỏi tiếp theo. Muốn xem đủ mọi bước, kể cả các
bước bị trả lại, thì mở *Lịch sử* ở cuối màn hình.

### Nút thao tác

Các nút thao tác nằm ở **góc trên bên phải, ngang hàng với mã hồ sơ** — không phải dưới đáy trang.
Người mở màn hình này phần lớn là để ký; bắt họ cuộn qua bảng sản phẩm, tệp đính kèm và nhóm nút tải
văn bản mới tới được việc của mình là đặt việc chính ở xa nhất.

Chúng chỉ hiện **những việc bạn làm được ở bước hiện tại** — không phải mọi việc của bước ấy. Trưởng
bộ phận mở một hồ sơ đang chờ mình thấy hai nút *Ký số duyệt · Trả lại chỉnh sửa*;
Trình dược viên mở đúng hồ sơ đó **không thấy nút nào**, vì lúc này việc không thuộc về họ.

Nhóm nút biến mất hẳn khi bạn không có việc gì, không hiện ra rồi báo lỗi khi bấm. **Ban lãnh đạo**
và **Quản trị hệ thống** không bao giờ thấy nó — cả hai đứng ngoài luồng duyệt (Quản trị xem được hồ sơ từ 23/11,
nhưng chỉ xem).

*Xoá hồ sơ* **không** nằm trong nhóm này: nó ở cuối trang, tách khỏi các nút của luồng duyệt, để
không ai bấm nhầm nó khi đang định ký.

**Luật này áp cho MỌI nút trên màn hình hồ sơ**, không riêng dải *Thao tác*:

| Nút | Chỉ hiện khi |
|---|---|
| *Sửa hồ sơ* | Hồ sơ ở *Nháp* hoặc *Yêu cầu chỉnh sửa*, và bạn là TDV phụ trách |
| *Xoá hồ sơ* | Hồ sơ ở *Nháp*, *Yêu cầu chỉnh sửa* hoặc *Quá hạn duyệt* (`sửa 23/11`), và bạn là TDV phụ trách |
| *Tải tệp lên* | Hồ sơ đang nhận được đúng loại tệp ấy — *Hồ sơ* ở bước nháp, *Bản scan* ở bước Sale Admin |
| *Gỡ* tệp | Hồ sơ ở *Nháp*, *Yêu cầu chỉnh sửa*, *Sale Admin đang xử lý* hoặc *Sale Admin sửa bản cứng* |
| *Xuất hợp đồng (PDF)* | Kế toán đã tiếp nhận lần 1 |

Hộp thoại *Tải tệp lên* cũng không hỏi loại tệp khi chỉ có một loại hợp lệ — một ô chọn với đúng một
lựa chọn dùng được không phải lựa chọn.

Hệ quả với hồ sơ **Quá hạn duyệt**: mở ra thì **không còn nút nào cả** — trừ *Xoá hồ sơ* với TDV
phụ trách (`sửa 23/11`).

### Ai nhận thư khi hồ sơ đổi trạng thái

**Hai nhóm, hai lá thư khác nhau.** **Ban lãnh đạo không nằm trong nhóm nào** `mới 07/11` — vai trò này
không nhận bất kỳ thư hay thông báo nào của phần mềm, kể cả cái chuông.

| Nhóm | Nhận gì | Liên kết trong thư dẫn tới |
|---|---|---|
| Người **phải xử lý** bước tiếp theo | Thư chính | **Hồ sơ** — mở ra là bấm nút được ngay |
| Người **đã từng thao tác** lên hồ sơ nhưng giờ không có việc | Thư *để biết* | **Lịch sử hồ sơ** |

Nhóm thứ hai là điểm khác so với trước: hồ sơ đi tiếp thì mọi người đã đi qua nó đều được báo, không
chỉ người đang cầm nó. Trường hợp rõ nhất là **Trưởng bộ phận đã bị thay**: người thứ nhất trả hồ sơ
về, người lập sửa rồi gửi cho một Trưởng bộ phận khác — người thứ nhất không còn liên quan tới hồ sơ
theo bất kỳ ô nào trên màn hình, nhưng họ đã đọc nó và đã viết lý do trả lại, nên họ vẫn được báo.

Thư *để biết* nói thẳng ở thân thư rằng bạn **không phải xử lý gì**, và liên kết của nó mở **lịch
sử** chứ không mở hồ sơ: mở hồ sơ ra bạn chẳng có nút nào bấm được, còn thứ bạn muốn biết là hồ sơ đã
đi qua những đâu từ lúc bạn rời tay.

Bốn nhóm **không** nhận thư *để biết*: người vừa nhận thư chính (nhận hai thư cho một sự kiện là cách
nhanh nhất khiến người ta ngừng đọc cả hai), người **vừa bấm nút** (họ vừa nhìn thấy kết quả trên
màn hình), tài khoản **đã bị vô hiệu hoá**, và **Sale Admin** `mới 27/08`.

> **Sale Admin nhận thư theo BƯỚC, không theo việc có tên trên hồ sơ** `mới 27/08`. Họ **rời hẳn
> luồng** sau khi bàn giao bản cứng — khác ba vai trò kia, vốn còn có thể nhận lại hồ sơ ở vòng sau —
> nên mọi lá thư gửi họ *vì họ còn tên trên hồ sơ* đều là thư không dẫn tới việc gì.
>
> Sale Admin vẫn nhận **đủ** thư ở ba bước sinh ra việc cho mình: *Kế toán tiếp nhận lần 1* (việc bắt
> đầu), *Kế toán yêu cầu in lại* (việc quay lại), *Kế toán tiếp nhận lần 2* (kết quả việc vừa làm) —
> cộng thư **nhắc sắp quá hạn** và **quá hạn** khi hồ sơ đang nằm ở bước của họ.

### Đọc thư và thông báo `sửa 10/09`

Mỗi lần hồ sơ chuyển bước, phần mềm gửi thư và ghi một dòng vào **chuông thông báo**. Thân thư liệt
kê: mã và tên khách hàng · mã hồ sơ · **Loại thay đổi** · trạng thái · bước đang duyệt · thời điểm ·
lý do (khi có) · liên kết mở hồ sơ.

**Mọi thư CSBH của một khách hàng nằm chung một luồng** `sửa 07/12` — **mọi phiên bản**, không riêng một hồ
sơ. Chủ đề thư giữ nguyên — `[CSBH] KH-0078 — Nhà thuốc Hạ Long Xanh (Phạm Thu Hà - Quầy Bãi Cháy)` — nên hộp
thư (Gmail, Outlook) gộp chúng thành một cuộc hội thoại. Chủ đề **không mang mã hồ sơ**: **dòng đầu thân thư**
nói hồ sơ nào và việc của bước (*Cần bạn xử lý: Hồ sơ CSBH-2026-000123 — Phiên bản 4: Duyệt và ký số — …*), hộp
thư hiện nó ngay cạnh chủ đề; trên chuông nó là tiêu đề của dòng thông báo. Khách đổi tên thì luồng vẫn giữ chủ
đề cũ, tên mới ở dòng *Tên khách hàng* trong thư.

**Thư thông tin giao hàng** của một khách chung **một luồng riêng** `mới 07/12`, chủ đề `[CSBH] Thông tin giao
hàng — <mã khách> <tên>`; việc cần làm (*Duyệt…*, *Kế toán đã duyệt…*) ở dòng đầu thân thư.

**Dòng đầu thư nói bạn phải làm gì, không nói ai vừa làm gì** `mới 09/09`. Cùng một bước gửi cho bạn
và cho đồng nghiệp hai câu khác nhau, vì với hai người đó là hai chuyện khác nhau:

| Bạn đọc thấy | Nghĩa |
|---|---|
| *Cần bạn xử lý: Duyệt bản mềm — Trưởng bộ phận đã ký* | Một **mệnh lệnh**: hồ sơ đang chờ **chính bạn**. Liên kết mở thẳng hồ sơ, nơi có nút để bấm |
| *Trưởng bộ phận đã ký, hồ sơ sang Kế toán duyệt bản mềm* | Một **lời kể**: bạn **không phải làm gì**. Liên kết mở *Lịch sử hồ sơ*, và thân thư nói rõ điều đó |
| **Dừng xử lý:** *Trưởng bộ phận hoàn duyệt — hồ sơ đã rời bàn bạn* | Bạn **đang làm dở** và việc ấy vừa bị rút đi |
| **Sắp quá hạn:** *…* | Còn **một ngày**. Lá sau đó (*đã quá hạn duyệt*) chỉ để báo tin: hồ sơ đã chết, không duyệt tiếp được nữa |

> **Hai nhãn *Cần bạn xử lý* và *Để bạn biết* đã bỏ khỏi tiêu đề** `sửa 10/09`. Cách phân biệt là
> **cách viết**: việc của bạn gọi thẳng tên việc phải làm, tin thì kể lại chuyện vừa xảy ra. Trong
> hộp thư, dòng đầu thư bậc việc mở bằng *Cần bạn xử lý:* `sửa 22/11`, và thư bậc tin có một dòng
> nói rõ *"Thư này chỉ để bạn biết — bạn KHÔNG phải xử lý gì ở bước này"*.

Câu của **việc** mang thêm **loại thay đổi** ở đầu — *Phiên bản 4: Duyệt và ký số*. Nó đứng đầu vì
trong hàng đợi của bạn mọi hồ sơ đều là cùng một việc, còn *CSBH mới* hay *Phiên bản 4* thì khác
nhau ở từng hồ sơ.

> **Sale Admin** chỉ nhận thư khi đó là việc của họ hoặc khi hồ sơ vừa rời bàn họ `sửa 27/08`.

**Loại thay đổi** `mới 08/09` cho biết ngay hồ sơ này là gì:

| Dòng trong thư | Nghĩa | Việc của người duyệt |
|---|---|---|
| **CSBH mới** — khách hàng chưa có CSBH nào trước đó | Đây là CSBH **đầu tiên** của khách hàng | Không có bản nào để đối chiếu |
| **Phiên bản n** — chỉnh sửa/bổ sung, thay thế CSBH đang hiệu lực | Bản này sẽ **thay thế** CSBH khách hàng đang được hưởng | Soi xem nó đổi gì so với bản cũ — cột *Trạng thái* của từng dòng sản phẩm nói ra điều đó |

Con số *n* là số lần CSBH của khách hàng ấy được lập lại: *Phiên bản 4* nghĩa là đã có ba lần thay
thế trước đó. Từ 09/09 nó lên **dòng đầu** ở dạng ngắn — *Phiên bản 4: …* — nên nhìn thấy ngay ở
đoạn xem trước của thư và trên chuông, không phải mở ra mới biết.

### Thư báo CSBH hết hiệu lực

Một CSBH đang hiệu lực mất hiệu lực theo **hai đường**, và cả hai giờ đều có thư báo.

| Đường | Ai nhận thư |
|---|---|
| **Có phiên bản mới** được duyệt xong | Người của **bản cũ** mà **không còn tên trong bản mới** |
| **Khách hàng ngừng hợp tác** | Trưởng bộ phận và Kế toán của hồ sơ — trừ chính TDV vừa bấm nút, và trừ Sale Admin `sửa 27/08` |

Ở đường thứ nhất, thư thường **không được gửi**, và đó là đúng: cùng một Trình dược viên, cùng một
Trưởng bộ phận, cùng một Kế toán giữ cả hai phiên bản thì cả bốn người vừa nhận lá *CSBH bắt đầu có
hiệu lực* của bản mới rồi. Gửi thêm một lá nữa cho chính họ là hai thư trong một giây.

Lá thư ấy sinh ra cho đúng ca hiếm mà nó có ích: **người đã ký bản cũ nhưng không tham gia bản mới**
— Trưởng bộ phận đã duyệt phiên bản trước, hoặc người phụ trách cũ sau khi khách hàng đổi Trình dược
viên. Không có thư thì chính sách họ từng ký hết hiệu lực trong im lặng.

Thư của đường thứ nhất chỉ luôn **phiên bản thay thế** ở cuối. Thư của đường thứ hai **không có**
dòng đó — ở đấy không có bản nào thay thế cả, và gợi ý ngược lại là bắt người đọc đi tìm một hồ sơ
không tồn tại.

### Bình luận trên hồ sơ `mới 07/11`

Khối **Bình luận** nằm ngay trên *Lịch sử*. Ai mở được hồ sơ thì đọc và viết được bình luận — TDV,
Trưởng bộ phận, Kế toán (từ khi Trưởng bộ phận đã ký), Sale Admin và Ban lãnh đạo. Quản trị hệ thống
không thấy khối này. Mỗi phiên bản có luồng bình luận riêng: lập phiên bản mới thì luồng mới trống,
luồng của bản cũ vẫn đọc được ở bản cũ.

**Viết.** Gõ vào ô ở cuối khối rồi nhấn **Enter** (hoặc bấm **Gửi**); **Shift + Enter** để xuống
dòng. Trên điện thoại, Enter là xuống dòng — bấm nút **Gửi**. Bình luận là chữ thường: không in đậm,
không định dạng; địa chỉ web bắt đầu bằng `http://` hoặc `https://` tự thành liên kết, bấm vào mở ở
tab mới. Tối đa 5.000 ký tự.

**Nhắc tên.** Gõ **@** rồi vài chữ của tên hoặc email: danh sách người có thể nhắc hiện ra — chỉ
những người **đứng tên trên hồ sơ này** (TDV, Trưởng bộ phận, Kế toán khi đã tới lượt, Sale Admin),
trừ chính bạn. Dùng ↑ ↓ để chọn, **Enter** để chèn, **Esc** để đóng. Người được nhắc nhận một thông
báo trên chuông. Ban lãnh đạo không có trong danh sách và không nhận thông báo bình luận. Một bình
luận nhắc tối đa 20 người.

**Trả lời.** Rê chuột vào một bình luận (trên điện thoại các nút luôn hiện) và bấm biểu tượng
**Trả lời**: ô trả lời mở ngay cuối luồng ấy. Chỉ trả lời được bình luận gốc, không trả lời được một
phản hồi. Luồng dài chỉ hiện **3 phản hồi mới nhất**; bấm *Xem N phản hồi trước* để mở thêm từng đợt
20, mở hết thì có *Thu gọn*. Người viết bình luận gốc nhận thông báo khi có phản hồi mới.

**Sửa và xoá.** Bấm **⋯** (*Thao tác khác*) trên bình luận **của chính bạn**: *Sửa* mở ô sửa tại chỗ,
lưu xong bình luận mang nhãn *Đã sửa*; *Xoá bình luận* hỏi lại trước, rồi mọi người thấy *"Bình luận
này đã bị xoá"* thay cho nội dung — các phản hồi vẫn giữ, tệp đính kèm bị xoá khỏi hệ thống, không
khôi phục được. Không ai sửa hay xoá được bình luận của người khác. Mục *Sao chép liên kết* trong cùng
menu cho một đường dẫn mở thẳng tới bình luận ấy.

**Cảm xúc.** Bấm biểu tượng mặt cười dưới bình luận để thả một trong sáu cảm xúc 👍 ❤️ 🎉 👀 🚀 😄;
bấm lại ô cảm xúc của mình để gỡ. Rê chuột vào một ô để xem ai đã thả.

**Tệp đính kèm.** Bấm biểu tượng **kẹp giấy** hoặc kéo tệp thả vào ô soạn. Nhận ảnh JPG, PNG, WebP,
tệp PDF, Word (`.docx`) và Excel (`.xlsx`); tối đa **5 tệp**, mỗi tệp **10MB**. Đang tải lên thì nút
Gửi xám; tải hỏng thì bấm *Thử lại* hoặc gỡ tệp. Ảnh hiện ô xem nhỏ, bấm vào để xem lớn; tệp khác bấm
vào để xem hoặc tải về. Muốn gỡ một tệp đã gửi thì *Sửa* bình luận và bấm ✕ trên tệp ấy.

> Tệp đã tải lên mà **không gửi trong 24 giờ** bị hệ thống dọn đi — để tệp trong ô qua ngày rồi mới
> gửi thì phải tải lên lại.

**Tự cập nhật.** Bình luận mới của người khác tự hiện ra, chậm nhất khoảng **15 giây**, không cần tải
lại trang (dòng *Tự cập nhật · … trước* ở đầu khối cho biết lần gần nhất). Nếu bạn đang cuộn lên đọc
bình luận cũ, phần mềm không tự cuộn mà hiện nút **N bình luận mới** — bấm để xuống.

**Không lưu nháp.** Chữ đang gõ dở **không được lưu**: tải lại trang là mất. Trình duyệt hỏi lại trước
khi bạn rời trang hoặc tải lại khi ô còn chữ, và phần mềm hỏi lại trước khi chuyển sang màn hình khác.

**Thông báo bình luận** chỉ có trên **chuông**, không gửi thư. Bấm vào thông báo là mở thẳng hồ sơ và
cuộn tới đúng bình luận. Bình luận hiện trên màn hình của bạn thì thông báo của nó **tự thành đã đọc**.
Nếu bạn không còn quyền xem hồ sơ (đổi người duyệt, đổi TDV phụ trách), thông báo chỉ còn tiêu đề và
khối bình luận báo *"Bạn không còn quyền xem hồ sơ này"*.

### Lịch sử hồ sơ

**Mục cuối cùng** của màn hình hồ sơ, gập sẵn — bấm vào thanh *Lịch sử* thì sổ ra; mũi tên ở **mép
phải** thanh cho biết đang gập hay đang mở. Nó liệt kê
**toàn bộ** các bước hồ sơ đã đi qua, cũ nhất trước: thời điểm, việc gì, chuyển từ trạng thái nào
sang trạng thái nào, ai làm, và lý do nếu bước đó có.

> Trước đây mục này tên là *Nhật ký* và nằm ở một màn hình riêng, vào bằng một liên kết nhỏ dưới mã
> hồ sơ. Đổi tên vì phần mềm còn một *Nhật ký* nữa — nhật ký kiểm toán toàn hệ thống của Quản trị —
> và hai thứ khác hẳn phạm vi mà trùng tên thì luôn phải hỏi lại đang nói cái nào.
>
> Địa chỉ cũ **vẫn dùng được**: liên kết trong những lá thư *để biết* đã gửi đi vẫn mở đúng nơi.

- **Có cả những bước không ai bấm** — hệ thống tự chuyển sang Kế toán sau khi Trưởng bộ phận ký, tự
  đánh dấu quá hạn, bàn giao khi một tài khoản bị vô hiệu hoá. Chúng ghi người thực hiện là *Hệ
  thống*.
- **Lịch sử chỉ ghi thêm** — không dòng nào sửa hay xoá được, kể cả bởi Quản trị hệ thống.
- **Có cả dòng TẢI XUỐNG BẢN CỨNG** `sửa 20/08`: *Tải bản scan bản cứng* và *Tải tệp đính kèm* —
  kèm người tải và thời điểm.
  Chúng không phải bước duyệt nên không có mũi tên chuyển trạng thái — chỉ nói ai đã lấy văn bản ra
  khỏi hệ thống, lúc hồ sơ đang ở trạng thái nào.
  > **Xem thì không ghi.** Mở tệp bằng nút *Xem* không để lại dòng nào — một dòng cho mỗi lần liếc
  > màn hình sẽ dìm chết những dòng nói về bước duyệt. Chỉ bấm *Tải xuống* mới ghi.
  > **Bản mềm CSBH và hợp đồng không ghi gì cả** `sửa 20/08`, kể cả lượt tải: chúng là thứ mở ra
  > đọc, mỗi hồ sơ vài lần một buổi, và phần mềm dựng lại chúng bất cứ lúc nào từ dữ liệu hồ sơ. Bản
  > scan thì khác — nó mang chữ ký khách hàng, và *"ai đã lấy nó ra khỏi hệ thống"* là một câu hỏi
  > kiểm soát thật.
  >
  > Hai loại dòng *Tải bản mềm CSBH* và *Tải bản hợp đồng* ghi trước 20/08 đã **xoá hẳn**: phần mềm
  > chưa bàn giao nên chúng đều là dấu vết của bản demo và của các lượt chạy thử.
- **Đọc được ở mọi trạng thái**, kể cả hồ sơ đã *Đã xoá* hay *Hết hiệu lực*. Đó chính là
  lúc cần nó nhất: không còn màn hình nào khác nói chuyện gì đã xảy ra.
- Phạm vi xem **giống hệt** phạm vi mở hồ sơ: thấy hồ sơ thì đọc được lịch sử của nó, không thấy thì
  không.

### Xem tệp không cần tải về

Mục **File SCAN bản cứng** liệt kê tệp đính kèm của hồ sơ. Mỗi tệp có **hai nút**: *Xem* và *Tải xuống*. *Xem* mở tệp ngay trong phần mềm — PDF và
ảnh hiện thẳng trong một hộp, có nút **Đóng** luôn nhìn thấy và nút *Tải xuống* nếu bạn vẫn cần bản
về máy.

Tệp Word, Excel và các định dạng khác **không xem trực tiếp được** — trình duyệt chỉ mở sẵn được PDF
và ảnh. Hộp xem nói thẳng điều đó thay vì bày một khung trắng.

> **Hộp xem tự khớp theo hình dáng tệp** `sửa 21/08`. Trước đây hộp có một cỡ cố định cho mọi thứ,
> nên tờ A4 ngang thành một dải bẹp kẹp giữa hai vệt xám, còn ảnh chụp thì nằm lọt thỏm. Nay hộp
> mang đúng hình của thứ bên trong: bản mềm khổ ngang thì hộp rộng ra, ảnh dọc thì hộp cao lên, và
> hộp giãn tới hết chỗ màn hình cho phép.
>
> Với **ảnh** thì phần mềm đo đúng kích thước thật của tệp. Với **bản mềm và hợp đồng** thì nó lấy
> khổ giấy của mẫu bạn đang chọn — đổi mẫu dọc sang mẫu ngang là thấy hộp đổi hình theo. Riêng
> **bản scan dạng PDF** bạn tải lên thì phần mềm chưa đọc được khổ trang, nên nó dựng khung theo A4
> dọc; scan lệch khổ thì dùng thanh phóng to của trình xem PDF như bình thường.

**Xem bản mềm** là một nút ở **góc trên bên phải**, ngang hàng với mã hồ sơ — và từ `29/08` **chỉ
Sale Admin thấy nó**. Bấm vào thì hộp mở ra hỏi bạn chọn văn bản mẫu; chọn xong bấm *Xem* là bản CSBH
hiện ra. Dưới bản xem có nút *Tải xuống* và *Đóng*.

> **Bốn vai trò kia mất nút này** `sửa 29/08`: Trình dược viên, Trưởng bộ phận, Kế toán và **Ban lãnh
> đạo**. Bản mềm không phải văn bản đi qua luồng duyệt — nó là **thao tác in của Sale Admin ở bước
> B8**, để có bản cứng đem trình ký. Người duyệt đọc **bảng dữ liệu ngay trên màn hình hồ sơ**, vốn
> đã có đủ mười ba mục mà bản CSBH in ra.
>
> Với Ban lãnh đạo đó là nút duy nhất trên trang này, nên dải thao tác của họ giờ rỗng — đúng như
> vai trò chỉ-đọc.

> **Chọn mẫu ở MỖI lượt in** `sửa 29/08`, kể cả với hồ sơ đã có hiệu lực. Hồ sơ không gắn với một mẫu
> nào nữa: mẫu là bố cục của **tờ giấy bạn đang in**, không phải một tính chất của hồ sơ.
>
> **Cái phải biết**: một hồ sơ đã ký, in lại hôm nay, **có thể ra một tờ giấy khác** hôm nó được ký,
> nếu Quản trị đã thêm hoặc vô hiệu mẫu ở giữa. Và **vô hiệu hết mẫu thì không hồ sơ nào in được**.
> Bản có giá trị pháp lý là **bản cứng đã ký và đã scan** đang nằm trong hồ sơ, không phải bản mềm
> dựng lại.
>
> **Hợp đồng cũng hỏi chọn mẫu** mỗi lượt xuất, đúng như trước.

Câu hỏi chọn mẫu — cả ở bản mềm lẫn ở mọi lượt xuất hợp đồng — là một **ô chọn** `sửa 27/08`, kèm
nút *Xem*. Ô mở ra **rỗng**: phần mềm không chọn hộ bạn, và nút *Xem* chỉ mở khoá sau khi bạn chọn.
Trước đó mỗi mẫu là một cái nút xếp dọc — đọc được khi có ba mẫu, nhưng danh mục mẫu chỉ dài thêm, và
tới mẫu thứ mười thì nút *Đóng* bị đẩy xuống dưới tầm nhìn.

> Ô chọn này giống hệt ô **Mẫu** ở đoạn ngay dưới, và giống là có chủ ý: cùng một câu hỏi thì nên
> cùng một hình dạng.

Sau khi đã xem, trên bản đang xem có ô **Mẫu** để đổi sang mẫu khác mà không phải đóng hộp ra chọn
lại — ô này chỉ hiện khi có từ hai mẫu trở lên. Đổi bao nhiêu lần cũng được và không lần nào bị tính
là một lượt tải.

**Bản xem PHỦ KÍN MÀN HÌNH** `sửa 20/09` — bấm vào một tệp PDF hoặc ảnh là nó mở ra chiếm trọn khung
nhìn: **không còn khung hộp nào bọc quanh tài liệu**, không viền, không lề. Chỉ còn một dải mỏng trên
cùng ghi tên tệp, và hàng nút *Đóng · Tải xuống* ở dưới.

> **Vì sao bỏ hẳn cái khung.** Bản `30/08` đã cao gần bằng màn hình, nhưng bề rộng của nó suy ra từ
> **khổ giấy** — nên một tờ A4 dọc trên màn hình 16:9 chỉ dùng được khoảng hai phần ba bề ngang, phần
> còn lại là hai vệt trống hai bên. Nới bề rộng ở kiểu cũ không chữa được điều đó: nó chỉ kéo dài hai
> vệt trống ấy ra. Chỗ duy nhất còn lại là bỏ khung.
>
> Thoát bằng nút **Đóng**, hoặc phím **Esc**. Không còn mép nào để bấm ra ngoài — đó là lý do nút
> *Đóng* vẫn ở đó.

> **Ảnh vẫn không bị kéo giãn** `giữ từ 30/08` — khung nền phủ kín màn hình, nhưng tấm ảnh chỉ lớn
> tới **cỡ thật** của tệp. Một bản scan nhỏ mở ra vẫn nhỏ, nằm giữa màn hình: kéo giãn nó ra cho đầy
> chỗ chỉ làm ảnh mờ đi chứ không cho bạn thêm chi tiết nào. PDF thì khác — nó phóng bao nhiêu cũng
> nét, nên nó lấy hết chỗ.

> **Tệp Word, Excel giữ hộp thoại nhỏ như cũ** — ở đó không có tài liệu nào để bày, chỉ một câu nhắn
> tải về. Phủ kín màn hình cho ba dòng chữ là bắt bạn thoát khỏi một trang trống.

#### Phóng to trong hộp xem `mới 01/09`

**Xem ẢNH** `sửa 20/09` — ngay trên khung chỉ có một dòng hướng dẫn: *"Lăn chuột để phóng to hoặc
thu nhỏ, kéo để di chuyển ảnh."* **Không còn nút nào.**

- **Lăn chuột** trên tấm ảnh để phóng to, tối đa **6 lần** cỡ vừa khung; lăn ngược để thu nhỏ.
- Ảnh đã phóng to thì **kéo bằng chuột** để di chuyển tới chỗ muốn xem. Trên điện thoại thì kéo bằng
  ngón tay.
- **Lăn ngược hết cỡ** là ảnh về đúng cỡ vừa khung **và về giữa** — kể cả khi bạn đã kéo nó lệch đi.

Không thu nhỏ xuống dưới cỡ vừa khung được: dưới mức ấy ảnh nhỏ hơn khung và chỉ còn viền trống.

> **Ba nút cũ đã bỏ hết** `sửa 20/09` — `+`, `−`, và ô phần trăm kiêm nút *về cỡ vừa khung*. Ở cỡ vừa
> khung, tức trạng thái mọi tấm ảnh mở ra, hai trong ba nút ấy vốn đã xám. Lăn chuột làm được mọi việc
> chúng làm, kể cả việc đưa ảnh về giữa.
>
> Cái mất, nói thẳng: màn hình **thôi cho biết đang phóng bao nhiêu phần trăm**, và lăn quá tay thì
> phải lăn ngược chứ không bấm một lần được nữa.

**Xem PDF** — dùng **thanh công cụ của chính trình xem PDF** trong trình duyệt (hiện ở mép khung khi
bạn rê chuột vào), hoặc **`Ctrl` + lăn chuột**. Phần mềm cố ý không thêm nút riêng: điều khiển trình
xem ấy từ bên ngoài thì phải nạp lại cả tài liệu, và bạn mất chỗ đang đọc.

> **Không còn hỏi khổ giấy nữa** `sửa 20/08`. Khổ giấy nằm sẵn trong file mẫu mà Quản trị soạn: mẫu
> ngang thì bản mềm ra ngang. Hỏi riêng khổ giấy là bắt bạn ghép hai mảnh mà phần mềm ghép được —
> bạn chọn *bản trình bày*, còn khổ giấy đi theo nó. Tên mẫu trong ô chọn có kèm nhãn khổ giấy để
> biết trước mình sắp in ra tờ nằm ngang hay tờ đứng.

Mục **Hợp đồng** đứng riêng, chỉ Kế toán và Sale Admin thấy và chỉ sau khi tiếp nhận lần 1. Nó cũng
là **một nút duy nhất** `sửa 20/08` — *Xuất hợp đồng* — và nó mở đúng hộp xem như trên: chọn mẫu
hợp đồng trước, rồi xem, rồi tải. Trước đây có hai nút, trong đó nút xuất tải thẳng về máy: nghĩa là đường duy nhất để
biết hợp đồng trông thế nào lại là đường không cho nhìn trước, nên người ta tải, mở ra, thấy sai
mẫu, rồi tải lại — mỗi lượt là một dòng trong *Lịch sử*.

> **Vì sao nên xem thay vì tải.** Mỗi lần tải là một bản sao nằm lại trong thư mục tải xuống của
> máy bạn, ngoài tầm kiểm soát của phần mềm. Mở ra đối chiếu rồi đóng thì không để lại gì.

**Hạn xử lý**: mỗi bước chờ có hạn **14 ngày**, tính cả thứ bảy và chủ nhật.

| Lúc nào | Việc gì | Thư tới ai |
|---|---|---|
| Còn **24 giờ** tới hạn | **Đúng một** thư *"Nhắc: hồ sơ sắp quá hạn duyệt"*, và hồ sơ vào thẻ **Sắp quá hạn** | **Chỉ người phải thao tác** |
| Hết hạn | Thư *"Hồ sơ đã quá hạn duyệt"*, rồi hồ sơ chuyển *Quá hạn duyệt* | Người phụ trách bước ấy · TDV lập hồ sơ · mọi người đã tác động |
| **3 ngày sau đó** | Thư *"Hồ sơ quá hạn đã bị hệ thống xoá"*, hồ sơ chuyển *Đã xoá* | TDV lập hồ sơ · người phụ trách bước hồ sơ chết ở đó |

Hệ thống quét **5 phút một lần**, nên thư đi trong vòng tối đa 5 phút kể từ mốc trên.

> ### Quá hạn là hết — hồ sơ không cứu được nữa
>
> Từ khi hồ sơ chuyển *Quá hạn duyệt*, **không ai duyệt tiếp được nữa**, kể cả đúng người ở
> đúng bước. Mở hồ sơ ra thì **dải nút Thao tác trống rỗng** — không có nút nào để bấm, kể cả nút
> đính kèm tệp hay nút gỡ tệp; chỉ **TDV phụ trách** còn nút **Xoá hồ sơ** `sửa 23/11`. Việc phải làm
> là **lập một CSBH mới** cho khách hàng đó.
>
> Ba ngày sau, hệ thống tự chuyển nó sang *Đã xoá* (TDV phụ trách xoá được ngay, khỏi đợi). **Nội dung và lịch sử còn nguyên** — tra lại
> được mãi mãi bằng bộ lọc trạng thái ở màn hình Hồ sơ — nhưng nó rời khỏi mọi thẻ đếm việc.
>
> Vì vậy **24 giờ cuối là cơ hội cuối**, và đó là lý do có thẻ *Sắp quá hạn*.

Chỉ bốn trạng thái chờ mới có hạn — hồ sơ ở *Nháp* hay *Yêu cầu chỉnh sửa* nằm trên bàn TDV nên không
bao giờ quá hạn.

Mỗi lần hồ sơ sang bước chờ mới thì **đồng hồ chạy lại từ đầu**, và lần chờ mới có thư nhắc riêng của
nó — kể cả khi nó bắt đầu ngay trong ngày hồ sơ vừa bị trả lại.

## 8. Hiệu lực

Ba điều dễ hiểu nhầm:

1. **Mỗi khách hàng chỉ có đúng một CSBH còn hiệu lực.**
2. **CSBH không có ngày hết hạn.** Nó chỉ hết hiệu lực khi CSBH mới của cùng khách hàng được duyệt
   xong — hai việc đó xảy ra cùng lúc, không có khoảnh khắc nào khách hàng không có chính sách.
3. Hiệu lực chuyển **đúng lúc Kế toán tiếp nhận lần 2**, không phải lúc TBP ký.

## 9. Xuất hợp đồng (Kế toán và Sale Admin)

Mở hồ sơ → **Xuất hợp đồng (PDF)**. File sinh ở máy chủ, trộn dữ liệu hồ sơ vào mẫu do Sale Admin
tải lên.

- **Không có nút In.** Muốn in thì tải PDF về rồi in — như vậy bản in ở mọi máy giống hệt nhau.
- Hệ thống **không lưu** file hợp đồng. Bấm lại là sinh lại từ dữ liệu **hiện tại** của hồ sơ. Nếu
  địa chỉ khách hàng vừa đổi thì bản mới mang địa chỉ mới — đúng theo thiết kế.
- Trưởng bộ phận **không** thấy nút này.

### Mẫu hợp đồng (Quản trị hệ thống) `sửa 20/08`

*Mẫu hợp đồng* — file Word có ô trống, được trộn dữ liệu hồ sơ vào lúc Kế toán xuất hợp đồng. Nó
nằm ở **thẻ thứ hai của màn hình *Văn bản mẫu***, cùng chỗ với mẫu hồ sơ CSBH.

> **Đổi chủ.** Trước 20/08 mục này thuộc Sale Admin. Sale Admin không mất gì trong công việc hằng
> ngày: họ vẫn xuất hợp đồng và vẫn chọn mẫu nào lúc xuất — chỉ không tải mẫu lên nữa.

Cách làm **giống hệt thẻ mẫu hồ sơ** (mục 13.0): chọn file → soát bảng ánh xạ → chọn cột bảng sản
phẩm → **Lưu**. Khác đúng một chỗ: mẫu hợp đồng **không có mục bắt buộc nào**, vì muc 11.1 chỉ nói
về bản CSBH A4.

> **Bảng sản phẩm của hợp đồng cũng do hệ thống dựng** `sửa 20/08`. Trước đó nó là một bảng vẽ tay
> bốn cột với nhóm khoá `san_pham.`; giờ đặt `{{bang_san_pham}}` và **chọn cột** như mẫu hồ sơ. Cùng
> một cách làm cho cả hai loại mẫu, và tập cột đổi được mà không phải vẽ lại bảng.

> **Không có mẫu nào thì mọi lần bấm *Xuất hợp đồng* đều hỏng** — và Kế toán không vào được mục này
> để sửa. Màn hình hiện cảnh báo đỏ khi rơi vào tình trạng đó, và khi bạn xoá **mẫu cuối cùng** thì
> hộp xác nhận bắt gõ lại tên mẫu.

Có sẵn một file mẫu hợp đồng để sửa: `templates/mau-hop-dong-a4-doc.docx` trong bộ mã.

### Xem và tải văn bản trên màn hình hồ sơ

Mở một hồ sơ:

- **Xem bản mềm** — nút ở góc trên bên phải, **chỉ Sale Admin** `sửa 29/08`. Chọn văn bản mẫu, xem,
  rồi tải nếu cần.
- **Xuất hợp đồng** — chỉ Kế toán và Sale Admin, và chỉ sau tiếp nhận lần 1. Cũng mở ra xem trước,
  có ô chọn mẫu hợp đồng.

### Bản mềm và File SCAN bản cứng

**HAI KHỐI RIÊNG** `sửa 01/09`, vì chúng là hai thứ khác nhau và vào hồ sơ ở hai thời điểm khác
nhau. Thứ tự giữa chúng đúng bằng thứ tự chúng xuất hiện:

> **Tên khối đổi ở `07/09`**: *Bản cứng* → ***File SCAN bản cứng***. Tên cũ gọi tên **tờ giấy**,
> trong khi thứ nằm dưới nó là một danh sách **file**. Chữ *bản cứng* ở mọi chỗ khác của phần mềm —
> bước *KT duyệt bản cứng*, việc *Sale Admin bàn giao bản cứng*, khối *Bản cứng* của màn hình Thống
> kê — vẫn nói về tờ giấy ấy và **không đổi**.

| Khối | Là gì | Ai đưa vào | Lúc nào |
|---|---|---|---|
| **Bản mềm** `mới 31/08` | Bản CSBH A4 hệ thống dựng từ một mẫu | Sale Admin | Bước *Sale Admin đang xử lý* hoặc *Sale Admin sửa bản cứng* |
| **File SCAN bản cứng** `đổi tên 07/09` | File scan của bản giấy đã ký | Sale Admin | Bước *Sale Admin đang xử lý* hoặc *Sale Admin sửa bản cứng* |

### Bản mềm và bản cứng của phiên bản trước `mới 07/09`

Khi bạn mở một hồ sơ **sửa đổi/bổ sung chưa duyệt xong**, dưới hai khối trên có thêm một khối **chỉ
để đối chiếu**: bản mềm và file scan đã lưu ở **phiên bản ngay trước đó** — bản mà hồ sơ này thay
thế.

- Khối nói rõ nó thuộc hồ sơ nào; **bấm vào mã hồ sơ** là sang xem bản cũ.
- **Xem và tải được, không sửa được**: không có vùng kéo thả, không có dấu ✕. Đó là tờ giấy của một
  phiên bản đã ký.
- Hiện **suốt thời gian hồ sơ còn đang được làm** `sửa 07/09`: lúc còn *Nháp*, lúc bị trả lại để
  sửa, và cả bốn bước duyệt. **Trình dược viên đối chiếu được ngay trong lúc soạn** — sửa cho khớp
  rồi mới gửi thì đỡ một vòng trả lại. Khối chỉ tắt khi hồ sơ đã xong: có hiệu lực, quá hạn, đã xoá.
- Phiên bản **đầu tiên** của một khách hàng không có gì để so, nên cũng không có khối.
- Phiên bản trước **chưa từng tới bước Sale Admin** thì khối vẫn hiện và nói rõ là chưa có tệp nào —
  chứ không biến mất, vì biến mất đọc ra như phần mềm không có tính năng này.

> **Ai xem được:** ai mở được hồ sơ mới thì xem được khối này — kể cả khi họ **không** có tên trên hồ
> sơ cũ. Đó là lý do khối tồn tại: người duyệt phiên bản mới rất có thể không phải người đã duyệt
> phiên bản cũ.
>
> Quyền mở ra **đúng một mức**: xem và tải, chỉ hai loại tệp ấy. Không ai gỡ được tệp của một hồ sơ
> đã ký qua khối này.

> **Khối *Giấy tờ hồ sơ* đã bỏ** `sửa 01/09`. Trước đó Trình dược viên đính được giấy tờ kèm theo
> vào hồ sơ CSBH lúc còn *Nháp*; khách hàng chốt bỏ mục ấy, và cùng lượt ấy dòng *File đính kèm*
> cũng ra khỏi hai mẫu hồ sơ mặc định.
>
> Tệp đã đính ở hồ sơ cũ **không mất** — chúng còn nguyên trong hệ thống, chỉ là không màn hình nào
> bày ra nữa. Giấy tờ pháp lý của khách hàng là chuyện khác và **vẫn nguyên**: nó ở hồ sơ khách hàng
> và vẫn hiện ngay trên trang hồ sơ CSBH, ở khối *Hồ sơ pháp lý của khách hàng*.

#### Bản mềm `mới 31/08`

Khối này **không nhận tệp từ máy bạn**. Nó có một nút **Tạo bản mềm**: bấm vào thì hộp chọn văn bản
mẫu mở ra, bạn chọn mẫu, xem trước cả tờ giấy, rồi bấm **Lưu bản mềm**.

> **Chỉ mẫu hồ sơ ĐẦY ĐỦ dùng được ở đây.** Bản mềm đã lưu là bản bạn đem trình ký và bàn giao cho
> Kế toán, nên nó phải mang đủ cột — kể cả giá thu về và tỷ lệ chiết khấu. Mẫu *rút gọn* là bản đưa
> khách hàng, và nó không có mặt trong ô chọn của hộp này.

> **Lưu xong là ĐÓNG BĂNG.** Quản trị sửa mẫu hay vô hiệu hoá mẫu về sau đều không đụng tới bản đã
> lưu — nó là một tệp PDF nằm trong hồ sơ, y như bản scan. Đây là chỗ khác hẳn nút *Xem bản mềm* ở
> góc trên bên phải: nút ấy dựng lại tờ giấy mỗi lần bấm, chọn được cả mẫu rút gọn, và không lưu gì.

> **Lưu được nhiều bản.** Kế toán yêu cầu in lại thì bạn dựng bản mới; bản cũ ở lại làm vết. Tên tệp
> mang mã hồ sơ và mốc thời gian nên nhìn là biết cái nào mới.

**Chỉ Sale Admin tạo và gỡ được bản mềm.** Vai trò khác thấy khối, xem và tải xuống bình thường.

#### Hai khối này nằm ở đâu trên trang `sửa 01/09`

Cuộn từ trên xuống, trang hồ sơ có bảy mục theo thứ tự này:

*Hồ sơ* → *Khách hàng* → *Sản phẩm* → *Hồ sơ pháp lý của khách hàng* → **Bản mềm** → **File SCAN bản cứng** →
*Lịch sử*

> *Bản mềm* và *File SCAN bản cứng* nằm gần cuối, ngay trên *Lịch sử*, vì chúng là **kết quả của vòng duyệt** —
> chúng chỉ có sau khi hồ sơ đã đi qua chữ ký Trưởng bộ phận và tới bàn Sale Admin. Đọc từ trên xuống
> là đọc đúng chiều hồ sơ đi.

> **Vì sao tách hai khối.** Trước đó cả hai nằm chung một khối tên *Bản cứng*, nên người mở một hồ
> sơ **Nháp** ra là thấy vùng kéo thả nằm dưới đúng cái tiêu đề ấy — đọc ra là *"tôi đang tải bản
> cứng lên lúc hồ sơ còn nháp"*, một câu vô lý: bản cứng là bản giấy đã ký, nó chưa tồn tại cho tới
> khi Sale Admin trình ký xong ở bước B8.

Khối nào **chưa có tệp** vẫn hiện, kèm một câu nói ai đưa vào và lúc nào — để câu hỏi *"bản cứng
đâu"* luôn có chỗ trả lời.

### Hồ sơ pháp lý của khách hàng `mới 29/08`

Khối **thứ ba**, nằm dưới hai khối trên: giấy phép kinh doanh, chứng chỉ hành nghề… của **khách
hàng**, không phải của hồ sơ này. Trước đây muốn xem chúng phải rời trang, mở khách hàng ra, rồi quay
lại — ba lần chuyển màn hình giữa lúc đang đọc một hồ sơ chờ chữ ký của mình.

| | |
| --- | --- |
| Ai thấy | Mọi vai trò mở được hồ sơ này |
| Làm được gì | **Xem và tải về** |
| Không làm được gì | Thêm, gỡ — kể cả Trình dược viên phụ trách |

> **Sửa thì sang trang khách hàng.** Liên kết nằm ngay ở ô *Mã khách hàng* phía trên đầu trang. Ở đó
> việc thêm và gỡ giấy tờ có đủ ngữ cảnh; trang hồ sơ là chỗ đọc một hồ sơ CSBH.
>
> Nhãn khối ghi rõ *"của khách hàng"* để không lẫn với hai khối tệp ở dưới — chúng khác hẳn nhau:
> *Bản mềm* và *File SCAN bản cứng* đi theo một hồ sơ, còn giấy tờ pháp lý thuộc về khách hàng và dùng chung
> cho mọi hồ sơ của họ.

**Lập phiên bản mới thì giấy tờ hồ sơ ĐI THEO** `sửa 28/08` — y như dòng sản phẩm. Bản mới nhận một
bản sao riêng của từng tệp, nên gỡ giấy tờ ở bản cũ không đụng gì tới bản mới. Đi theo đúng những
giấy tờ bản cũ **đang có**: thứ đã gỡ thì không quay lại.

> `sửa 01/09` — luật này **vẫn chạy ở máy chủ**, nhưng từ khi khối *Giấy tờ hồ sơ* bị bỏ thì không
> hồ sơ mới nào có giấy tờ để mà chép sang. Nó chỉ còn ý nghĩa với hồ sơ lập trước ngày ấy.

**Gỡ tệp khỏi hồ sơ là XOÁ HẲN** `sửa 28/08`, giống hồ sơ pháp lý của khách hàng — kể cả bản cứng
Sale Admin gỡ ra để thay bản in lại.

> **Bản cứng thì KHÔNG đi theo**, và đó là chủ ý: nó là tờ giấy đã ký của phiên bản *cũ*. Bản mới
> phải được in, trình ký và scan lại từ đầu.
>
> Trước 28/08 bản mới thừa kế đủ mọi dòng sản phẩm mà không mang theo tờ giấy nào — nên nó *trông
> như* đã đầy đủ, và người duyệt mở ra mới thấy trống.

Mỗi tệp là một **thẻ có ảnh thu nhỏ** `sửa 20/08`. Rê chuột lên thẻ thì hiện hai nút ở giữa: **con
mắt** để xem ngay trong phần mềm, **mũi tên xuống** để tải về. Dấu **✕** ở góc trên bên phải là gỡ
tệp.

> Tệp ở đây gần như luôn là bản scan giấy tờ, mà người ta nhận ra chúng bằng cách nhìn chứ không
> bằng cách đọc tên `IMG_4821.jpg`. Ảnh thì hiện chính nó; PDF và Word hiện đuôi file.

Thêm tệp bằng **vùng kéo thả** ở cuối hàng: kéo file vào, hoặc bấm vào giữa để chọn từ máy.

**Ai làm được gì** `sửa 20/08`:

| Việc | Ai |
|---|---|
| Xem và tải | Mọi vai trò đọc được hồ sơ |
| Thêm và gỡ **bản cứng đã scan** | **Chỉ Sale Admin** |
| Thêm và gỡ **giấy tờ của hồ sơ** | **Chỉ Trình dược viên**, và chỉ khi hồ sơ còn sửa được |

> Trước 20/08 cả bốn vai trò trong luồng đều tải lên và gỡ được. Bản scan là bản giấy có chữ ký
> khách hàng, do chính Sale Admin in ra, trình ký rồi scan lại — không ai khác cầm nó trong tay, nên
> không ai khác có gì để mà tải lên. Ai không có quyền thì **không thấy dấu ✕ và không thấy vùng kéo
> thả**; thẻ vẫn xem và tải bình thường.
>
> Luật này đọc **theo từng khối** `sửa 23/08`. Ở bước *Sale Admin đang xử lý*, Sale Admin thấy vùng
> kéo thả và dấu ✕ trong khối *File SCAN bản cứng*, nhưng **không** thấy dấu ✕ trên giấy tờ Trình dược viên đã
> đính từ lúc lập.

Mỗi tệp tối đa **20MB**. Đường tải cấp riêng cho từng người và **hết hạn sau vài phút**; hết hạn thì
mở lại hồ sơ để lấy đường mới. Gỡ tệp chỉ gỡ khỏi hồ sơ.

## 10. Tìm kiếm và bộ lọc

### 10a. Hai cách xem danh sách: Kanban và Bảng `sửa 06/11`

Trang *Hồ sơ CSBH* mở ở dạng **Kanban**: mỗi trạng thái một cột, xếp theo đúng thứ tự luồng duyệt (*Nháp* →
*Yêu cầu chỉnh sửa* → *Chờ TBP duyệt* → … → *Đã xoá*). Mỗi thẻ là một hồ sơ — bấm vào để mở. Kanban **không kéo
thả**: đổi trạng thái hồ sơ vẫn bằng các nút thao tác trên trang hồ sơ. Nút **Kanban | Bảng** ở góc trên đổi sang
dạng bảng như trước; phần mềm nhớ lựa chọn trên máy của bạn.

Cột hiện ra **tuỳ vai trò**:

| Mức | Nghĩa |
|---|---|
| **Việc của bạn** | cột tô viền xanh — hồ sơ đang chờ chính bạn xử lý (Trình dược viên: *Nháp*, *Yêu cầu chỉnh sửa*; Trưởng bộ phận: *Chờ TBP duyệt*; Kế toán: *Chờ KT duyệt L1*, *KT duyệt bản cứng*; Sale Admin: hai bước của Sale Admin). Không gập được |
| **Mở sẵn** | các bước bạn cần theo dõi |
| **Gập** | dải hẹp chỉ có tên và số hồ sơ — bấm vào để mở; nút ở đầu một cột đang mở để gập nó lại |

**Cột không có hồ sơ nào thì ẩn**; dòng chữ phía trên bảng ghi tên các cột đang ẩn vì trống. Cột bạn tự gập hay
mở được nhớ trên máy; nút **Về bộ cột mặc định** trả lại bộ cột theo vai trò. Mỗi cột hiện 20 hồ sơ, bấm **Tải
thêm** để xem tiếp. Bộ lọc bên dưới áp cho **mọi cột**; lọc theo *Trạng thái* thì chỉ còn các cột được chọn.

### 10b. Ô *Xem tất cả* — hồ sơ đã kết thúc mặc định ẩn `mới 23/11`

Danh sách hồ sơ — cả Kanban lẫn Bảng — mặc định **không hiện** hồ sơ **Hết hiệu lực**, **Quá hạn duyệt** và
**Đã xoá**: chúng không còn chờ ai, và không ai làm gì được với chúng nữa. Dòng đếm phía trên nói ra phần bị
ẩn, ví dụ *"23 hồ sơ khớp điều kiện · đang ẩn 9 hồ sơ đã kết thúc"*.

Muốn thấy chúng:

| Cách | Kết quả |
|---|---|
| Tích ô **Xem tất cả** (cùng hàng với dòng đếm, chú thích ngay cạnh) | Hiện đủ mọi trạng thái; ở dạng Kanban mọc thêm ba cột ấy |
| Chọn đích danh trong ô **Trạng thái** của bộ lọc, ví dụ *Đã xoá* | Hiện **đúng** các trạng thái đã chọn. Ô *Xem tất cả* xám đi và nói vì sao |
| Chọn **Hạn xử lý = Đã quá hạn** | Hiện hồ sơ *Quá hạn duyệt* — thẻ *Quá hạn* trên Tổng quan mở đúng như thế |

Ô *Xem tất cả* được **nhớ cùng bộ lọc** khi bạn chuyển màn hình rồi quay lại, nhưng nó **không phải một
điều kiện lọc**: nút *Bộ lọc* không đếm nó, và *Xoá bộ lọc* không bỏ nó. **Xuất Excel** xuất đúng những gì
đang hiện. Trang Tổng quan, Thống kê và các báo cáo tổng hợp **không** ẩn gì.


*Hồ sơ CSBH* → **Bộ lọc** — **11 tiêu chí** `sửa 21/08` (`sửa 12/11` thêm *Tỷ lệ chiết khấu*, `sửa 14/11` thêm *Tỉnh/Thành phố*), kết hợp được với nhau. Từ `14/11` các ô xếp thành **bốn hàng**, mỗi hàng một nhóm tiêu chí; từ `sửa 15/11` các hàng **không ghi tên nhóm**, chỉ có đường kẻ mảnh ngăn giữa hai hàng (cột *Nhóm* dưới đây để dễ tra):

| Nhóm | Tiêu chí | Cách nhập |
|---|---|---|
| **Thời gian** | Áp dụng từ / đến · Duyệt từ / đến | Chọn ngày |
| **Khách hàng** | **Mã khách hàng** | **Chọn nhiều** — gõ mã hoặc tên để tìm |
| | Tên khách hàng | Gõ chữ, tìm gần đúng |
| | **Tỉnh/Thành phố** `mới 14/11` | **Chọn nhiều** — gõ tên tỉnh để tìm |
| **Sản phẩm** | **Tên sản phẩm** | **Chọn nhiều** — gõ tên để tìm |
| | **Nhóm sản phẩm** | **Chọn nhiều** |
| | **Tỷ lệ chiết khấu** `mới 12/11` | Hai số **Từ** và **Đến** (%), nhập một đầu cũng được |
| **Xử lý** | **TDV phụ trách** | **Chọn nhiều** |
| | **Trạng thái** | **Chọn nhiều** |
| | Hạn xử lý | Chọn một |

**Tỉnh/Thành phố** `mới 14/11` là tỉnh trong **địa chỉ đăng ký** của khách hàng (địa chỉ theo giấy đăng ký
kinh doanh — không phải địa chỉ giao hàng). Danh sách có **đủ 63 tỉnh, thành phố**, giống ô *Tỉnh/Thành phố*
khi lập khách hàng. Chọn *Hà Nội* và *Hải Phòng* là ra hồ sơ của mọi khách hàng ở một trong hai nơi ấy. Khách
hàng sửa địa chỉ đăng ký thì hồ sơ của họ lọc theo tỉnh mới ngay.

**Sáu tiêu chí chọn được nhiều thứ cùng lúc** `mới 21/08`. Gõ vài chữ, danh sách hiện ra, bấm để
chọn — mỗi thứ đã chọn thành một **thẻ** bấm vào là gỡ. Chọn ba khách hàng thì ra hồ sơ của **cả
ba**; thêm hai trạng thái thì ra hồ sơ của ba khách hàng ấy **và** đang ở một trong hai trạng thái.
Trong một ô là *hoặc*, giữa hai ô là *và*. Danh sách gợi ý hiện **ngay dưới ô đang gõ** `sửa 12/11` (trước đó nó che mất chính ô ấy); phím **↑ ↓** di chuyển trong danh sách, **Enter** chọn mục đang tô, **Esc** đóng. **Gõ không dấu vẫn tìm ra** `sửa 14/11` — `ha noi` ra *Hà Nội*, `cho tbp` ra *Chờ TBP duyệt* — và mục có một **từ bắt đầu** bằng chữ bạn gõ đứng trước: gõ `ha` thì *Hà Giang, Hà Nam, Hà Nội…* lên đầu, *Đồng Tháp* xuống sau.

**Tỷ lệ chiết khấu theo khoảng** `mới 12/11`. Gõ *Từ 20* và *Đến 25* để tìm hồ sơ có **ít nhất một sản phẩm** chiết khấu từ 20% đến 25%; hai đầu đều tính cả giá trị biên. Chỉ gõ *Từ 20* là từ 20% trở lên, chỉ gõ *Đến 10* là tới 10%. Gõ dấu phẩy (*22,5*) như quen. Số đầu lớn hơn số cuối thì ô báo lỗi và chưa lọc.

**Tên sản phẩm, Nhóm sản phẩm và Tỷ lệ chiết khấu cùng nói về MỘT sản phẩm** `sửa 12/11`. Chọn *nhóm SUA* và *từ 20%* là tìm hồ sơ có **một sản phẩm vừa thuộc nhóm SUA vừa chiết khấu từ 20%** — không phải hồ sơ có một sản phẩm SUA nào đó và một sản phẩm khác chiết khấu 20%. Trước `12/11`, nhóm và tên sản phẩm chỉ cần đúng ở hai sản phẩm khác nhau của cùng một hồ sơ; nay chúng phải đúng ở cùng một dòng. Các tiêu chí còn lại (ngày, khách hàng, TDV, trạng thái, hạn xử lý) nói về cả hồ sơ.

> **Vì sao chọn thay vì gõ.** Mã khách hàng và nhóm sản phẩm là mã có thật trong danh mục. Trước đây
> phải nhớ và gõ đúng; gõ sai một ký tự thì kết quả rỗng, và không có gì phân biệt *"không có hồ sơ
> nào"* với *"bạn gõ sai mã"*.
>
> **Ô chọn TDV phụ trách chỉ liệt kê những người có hồ sơ trong phạm vi của bạn** — nên chọn ai
> trong đó cũng chắc chắn ra kết quả.
>
> Ba tiêu chí cũ đã bỏ: **địa chỉ đăng ký**, **mã số thuế**, và **người đề nghị** (gộp vào *TDV phụ
> trách*).

Ô **Hạn xử lý** đứng cuối nhóm *Xử lý*, ngay sau *Trạng thái*:

| Chọn | Ra hồ sơ nào |
|---|---|
| — tất cả — | Không lọc theo hạn |
| **Sắp quá hạn (dưới 24 giờ)** | Còn dưới 24 giờ là tới hạn, và vẫn đang chờ ai đó xử lý |
| **Đã quá hạn** | Đã quá hạn — không duyệt tiếp được nữa, hệ thống xoá sau 3 ngày. Chọn mục này là chọn đích danh hồ sơ *Quá hạn duyệt*, nên chúng hiện ra dù chưa tích *Xem tất cả* |

Đây cũng là chỗ hai thẻ *Sắp quá hạn* và *Quá hạn* trên trang Tổng quan dẫn tới: bấm thẻ rồi mở *Bộ
lọc* ra là thấy đúng ô này đang được chọn, và đổi sang nửa kia bằng một cú chọn.

- **Tên khách hàng** tìm kiểu *"có chứa"* và **không phân biệt dấu**: gõ `minh chau` ra "Minh Châu".
  Đây là ô cho lúc bạn chưa biết mình đang tìm ai; biết rồi thì dùng ô *Mã khách hàng* ở trên, chính
  xác hơn và chọn được nhiều người.
- **Tên sản phẩm** thì ngược lại — nó khớp **đúng sản phẩm bạn chọn**, không phải "có chứa". Muốn
  gom nhiều mặt hàng cùng dòng thì gõ từ khoá chung rồi chọn hết những gì hiện ra, hoặc lọc theo
  *Nhóm sản phẩm*.
- **Thời gian duyệt** là lúc hồ sơ **có hiệu lực** (sau bước tiếp nhận L2), không phải lúc TBP ký.
  Hồ sơ đang chờ chưa có thời gian duyệt nên không lọt vào kết quả lọc theo tiêu chí này.
- Điều kiện lọc **được giữ trong phiên làm việc**: chuyển màn hình rồi quay lại vẫn còn. Bấm
  **Xoá bộ lọc** để về danh sách đầy đủ.
- Trên điện thoại, bộ lọc nằm trong tấm trượt lên từ đáy màn hình.

**Xuất Excel** nằm ở góc trên bên phải màn hình này `mới 21/08` — xem mục 11.

Cột cuối bảng là **Hạn xử lý**: hồ sơ nào còn **dưới 24 giờ** là tới hạn mang nhãn đỏ *Sắp quá hạn*,
còn lại để trống. Đây là cột thay cho *Số dòng* — số dòng sản phẩm là thứ phải mở hồ sơ ra mới dùng
được, còn nhãn này quyết định thứ tự xử lý ngay trên danh sách.

Nhãn ấy dùng đúng một định nghĩa với thẻ *Sắp quá hạn* trên trang Tổng quan, nên bấm vào thẻ rồi đếm
số dòng có nhãn đỏ sẽ ra đúng con số vừa bấm — kể cả với Kế toán, vốn không thấy hồ sơ ở lượt *Chờ
TBP duyệt* đầu tiên: cả hai chỗ đều bỏ qua đúng những hồ sơ ấy.

## 11. Thống kê và xuất Excel

### Màn hình *Thống kê* `sửa 22/08`

Trang này trước mang tên *Báo cáo* và bày lại chính những con số của trang **Tổng quan**. Từ 22/08
nó trả lời một câu hỏi khác hẳn:

| Bạn muốn biết | Mở màn hình |
|---|---|
| Bây giờ có bao nhiêu hồ sơ đang chờ, cái nào sắp quá hạn | **Tổng quan** |
| Tuần vừa rồi làm được bao nhiêu, quý này so với quý trước | **Thống kê** |

Đầu màn hình là **bốn nút nhịp**: Tuần · Tháng · Quý · Năm. Mở lên là đã đúng nhịp của vai trò bạn —
trình dược viên theo tháng, Trưởng bộ phận, Kế toán và Sale Admin theo tuần, Ban lãnh đạo theo quý —
đổi lúc nào cũng được bằng một cú bấm.

**Toàn biểu đồ, không có bảng số** `sửa 23/08`. Sáu dạng hình, mỗi dạng trả lời một câu: đường
(*đang lên hay đang xuống*), cột chồng (*cơ cấu đổi thế nào*), phễu (*rơi rụng ở bước nào*), thanh
xếp hạng (*ai nhiều nhất*), phân tán (*ai lệch khỏi đám đông*), thanh ngưỡng (*còn cách hạn bao
xa*).

Hình xếp **hai cột** để so được bằng mắt mà không phải cuộn. Dưới mỗi hình là **chú thích màu**;
muốn biết từng chỉ số tính theo mốc nào thì mở khối **Cách tính** ở cuối trang — *"tháng này có bao
nhiêu CSBH"* là câu chưa đủ nghĩa, vì **lập** trong tháng, **gửi duyệt** trong tháng và **có hiệu
lực** trong tháng là ba con số khác nhau.

**Kỳ đang chạy** phủ một dải mờ trên đường, và cột của nó nhạt hơn. Nó chưa đủ ngày, nên điểm cuối
luôn thấp hơn thực tế — không đánh dấu thì mọi đường đều trông như đang rơi ở đoạn cuối.

### Theo dõi từng trình dược viên `mới 23/08`

Có ở **Ban lãnh đạo** (toàn công ty) và **Trưởng bộ phận** (những người đã gửi hồ sơ tới bàn bạn).

- **Xếp hạng** — mỗi dòng một người: số hồ sơ, nhãn xu hướng, và đường nhỏ sáu kỳ gần nhất. Nhãn xu
  hướng so *trung bình 3 kỳ đã đóng gần nhất với 3 kỳ trước đó*, lệch từ 15% mới đổi nhãn; **kỳ đang
  chạy không tham gia phép so**.
- **Bấm một dòng** để lọc cả màn hình theo người đó, bấm lại để bỏ chọn. Không mở màn hình mới.
- **Phân tán** (Ban lãnh đạo) — trục ngang số CSBH có hiệu lực, trục dọc tỷ lệ bị trả lại. Vùng xanh
  nhạt là nơi nên nằm.
- **Cơ cấu chất lượng** (Trưởng bộ phận) — mỗi thanh là **100% hồ sơ của người đó**: ký thẳng · trả
  lại 1 lần · trả lại từ 2 lần · từ chối · đang xử lý. Xếp theo phần *ký thẳng* giảm dần.
- **Số ngày sửa lại** (Trưởng bộ phận) — từ lúc bạn trả lại tới lúc TDV gửi lại. Quãng này ăn thẳng
  vào hạn 14 ngày của chính hồ sơ ấy.

> Bốn chỉ số hiệu quả — số CSBH có hiệu lực, tỷ lệ bị trả lại, số ngày duyệt, tổng giá thu về — đo
> **việc chạy hồ sơ CSBH**, **không đo doanh số bán hàng**. Phần mềm không có dữ liệu bán hàng.

Vài điều nên biết khi đọc con số:

- **Kỳ cắt theo giờ Việt Nam.** Hồ sơ có hiệu lực lúc 23:30 ngày cuối tháng thuộc tháng ấy. Tuần bắt
  đầu **thứ Hai**, nhãn ghi kèm khoảng ngày (*Tuần 34 · 17/08–23/08*).
- **Hồ sơ nhập từ dữ liệu cũ bị loại** khỏi mọi con số, vì chúng không đi qua luồng duyệt nên không
  có mốc nào để tính vào kỳ. Số bị loại ghi ngay dưới bảng.
- **Ban lãnh đạo** có thêm bảng *Chiết khấu bình quân theo nhóm sản phẩm* — sáu kỳ gần nhất, kèm số
  dòng vượt ngưỡng của từng nhóm.
- **Quản trị hệ thống** không thấy con số hồ sơ nào, vì hồ sơ không thuộc phạm vi dữ liệu của vai
  trò này — mọi ô sẽ là 0 và đọc ra nghĩa sai. Thay vào đó là **hoạt động của hệ thống theo kỳ**,
  đếm từ nhật ký, trong cửa sổ **6 tháng** gần nhất.

Địa chỉ cũ `/bao-cao` vẫn mở được và dẫn tới đúng màn hình này.

### Xuất Excel `sửa 21/08`

Nút **Xuất Excel** nằm ở màn hình **Hồ sơ CSBH**, góc trên bên phải — không phải ở trang Thống kê.

**Xuất Excel đi hai bước: chọn cột, rồi xem trước toàn bộ file** `sửa 16/11`. Bấm nút chưa tải gì.

**Bước 1 — chọn cột.** Hộp thoại liệt kê mọi cột của file, chia hai nhóm *Thông tin hồ sơ* (13 cột) và *Dòng
sản phẩm* (10 cột); nút **Chọn cả nhóm** / **Bỏ cả nhóm** bật hoặc tắt cả nhóm. **Mã hồ sơ** và **Tên sản phẩm**
luôn có, không bỏ tích được. Phần mềm **nhớ lần chọn trước** của bạn trên trình duyệt đó — lần đầu tích đủ cột.
Chân hộp ghi số hồ sơ khớp bộ lọc và số cột đã chọn. Ô **Thêm mọi sản phẩm trong CSBH** cũng nằm ở bước này:

- **Mặc định**: chỉ những **dòng sản phẩm khớp tiêu chí về sản phẩm** (tên, nhóm, tỷ lệ chiết khấu). Lọc *nhóm SUA* và *20–25%* thì file chỉ có các dòng sản phẩm nhóm SUA chiết khấu 20–25%.
- **Tích ô**: file có **mọi dòng** của các hồ sơ khớp, kể cả dòng không khớp. Hồ sơ nào hiện ra vẫn là hồ sơ nào — ô tích chỉ đổi số dòng.

Bộ lọc không có tiêu chí nào về sản phẩm thì hai cách cho cùng một file, nên ô tích **mờ đi** kèm câu nói vì sao.

**File chỉ có các cột đã tích**, theo **thứ tự cố định** của file; cột bỏ tích thì các cột sau dồn sang trái.
Công thức Excel bạn dựng theo vị trí cột (cột E, cột H…) trên file đủ cột sẽ lệch khi bỏ bớt cột.

**Bước 2 — xem trước phủ kín màn hình.** Bấm **Xem trước (N cột)** mở bản xem trước với **mọi dòng** của file
(không chỉ vài chục dòng đầu), đúng các cột đã chọn. Dòng trên cùng ghi *số hồ sơ · số dòng sản phẩm · số cột*;
dòng dưới cùng ghi *"Đang xem dòng a–b / N"*. Tiêu đề cột đứng yên khi cuộn dọc; cuộn ngang thì cả bảng trôi
theo. Ô viết như trong file: trạng thái bằng chữ, tiền có dấu chấm, chiết khấu vượt ngưỡng tô đỏ.

- **Tải file Excel (N dòng)**: máy chủ dựng file rồi tải về luôn, đúng như bản xem trước. **Giữ màn hình mở** vài giây tới khi file tự tải xuống — đóng giữa chừng thì lượt tải bị bỏ, không có chỗ nào lấy lại file ấy; muốn có file thì bấm Xuất Excel lại.
- **Chọn lại cột**: về bước 1, giữ nguyên lựa chọn. Đổi cột hay ô tích là bản xem trước làm lại từ đầu.

**Trần 20.000 dòng** `sửa 16/11`: bộ lọc ra nhiều hơn thì màn hình nói tổng số dòng thật, còn **bản xem trước và
file chỉ gồm 20.000 dòng đầu** (theo thứ tự mới lập trước); nút tải vẫn bấm được. Muốn đủ thì thu hẹp bộ lọc rồi
xuất thành nhiều lần. Dòng thứ 20.000 rơi vào giữa một hồ sơ thì hồ sơ ấy chỉ có một phần sản phẩm trong file.

Đặt ở màn hình này vì đó là màn hình có bộ lọc: số dòng trong file là số dòng sản phẩm của đúng kết quả bạn đang
xem. Cột tiền là **số** nên cộng và lọc được ngay trong Excel; cột *Trạng thái* ghi chữ (*Đang có hiệu lực*…)
`sửa 16/11` — trước đó file ghi mã máy.

**Tên file** `sửa 21/08` có dạng `CSBH_20260821_143012.xlsx` — chữ số là **ngày tháng và giờ phút
giây lúc file được dựng**, theo giờ Việt Nam. Năm đứng trước nên xếp thư mục tải về theo tên là ra
đúng thứ tự thời gian, và hai lần xuất cách nhau vài giây vẫn là hai file khác tên.

**Mỗi sản phẩm là một dòng riêng** `sửa 21/08`. Hồ sơ có 5 mặt hàng chiếm 5 dòng trong file; các
cột thông tin hồ sơ (mã hồ sơ, khách hàng, trạng thái…) **lặp lại y nguyên** trên cả 5 dòng, còn
khối cột cuối là số liệu của **riêng dòng đó**:

| Cột | Nội dung |
|---|---|
| Mã sản phẩm · Tên sản phẩm · Nhóm SP | Mặt hàng của dòng này |
| Giá bán Công ty · Giá bán buôn · CPBH · Giá thu về | Bốn con số của riêng dòng |
| Chiết khấu (%) · Ngưỡng (%) · Vượt ngưỡng | Chiết khấu của dòng và ngưỡng áp cho nó |

> **Bỏ hai cột *Số dòng sản phẩm* và *Tổng giá thu về*** `sửa 21/08`. Chúng là con số của cả hồ sơ
> nên lặp lại y nguyên trên mọi dòng của hồ sơ ấy, và cộng cả cột là cộng thừa gấp mấy lần. Không
> mất gì: số dòng là số dòng của hồ sơ trong file, còn tổng giá thu về là tổng cột *Giá thu về* —
> để Excel cộng hộ thì chính xác hơn.
>
> **Bỏ hai cột cấp hồ sơ *Nhóm sản phẩm* và *Chiết khấu cao nhất (%)*** `sửa 12/11`. Cả hai tổng hợp trên MỌI dòng của hồ sơ rồi lặp lại trên từng dòng, trong khi khối cuối đã có *Nhóm SP* và *Chiết khấu (%)* của riêng dòng ấy — cột cấp hồ sơ chỉ gây đọc nhầm. Muốn chiết khấu cao nhất của hồ sơ: lọc theo mã hồ sơ rồi lấy giá trị lớn nhất của cột *Chiết khấu (%)*.

> Hồ sơ **chưa nhập sản phẩm nào** (Nháp mới lập) vẫn có một dòng trong file, các ô sản phẩm để
> trống — để không hồ sơ nào biến mất khỏi báo cáo mà bạn không biết.

> Khối cột này đứng **ở cuối**. Thứ tự 16 cột cũ giữ nguyên để công thức Excel bạn đã dựng trên file
> cũ không hỏng — điều này chỉ còn đúng khi bạn **tích đủ cột** (`16/11`, xem bước 1 ở trên).

**Cột Tỉnh/Thành phố** `mới 14/11` là cột **cuối cùng** của file, ngay sau *Vượt ngưỡng* — tỉnh trong địa
chỉ đăng ký của khách hàng, lặp lại trên mọi dòng của hồ sơ như các cột khách hàng khác. Nó đứng cuối chứ
không đứng cạnh *Địa chỉ đăng ký* vì cùng lý do trên: mọi cột có từ trước giữ nguyên vị trí.

Vì vậy **số dòng trong file lớn hơn số hồ sơ**: màn hình ghi *"58 hồ sơ khớp điều kiện"* còn nút ghi
*"Tải file Excel (312 dòng)"* — 312 là số dòng sản phẩm của 58 hồ sơ đó.

File kết xuất **chỉ người bấm xuất tải được**, và hết hạn lưu sau 24 giờ.

## 12. Người dùng (Quản trị hệ thống)

*Người dùng* — hai thẻ: **Người dùng** và **Hệ thống**.

### Tìm tài khoản

Ô tìm phía trên bảng khớp **họ tên**, không cần gõ dấu — gõ `do thi huong` ra "Đỗ Thị Hường".

Nó **không khớp tên tài khoản và không khớp email**, và đó là chủ ý: một ô tìm ăn cả email biến màn
hình quản trị thành chỗ tra địa chỉ thư của cả công ty. Cần tìm theo tên tài khoản thì cột *Tài
khoản* đứng ngay cạnh cột *Họ tên*, đọc theo hàng là ra.

Nhãn thẻ **không còn con số đếm**. Danh sách do máy chủ cắt trang nên con số duy nhất màn hình biết
là tổng *sau khi lọc* — dán nó lên nhãn thẻ thì nó tụt xuống mỗi lần bạn gõ vào ô tìm. Tổng vẫn nói
ra, ở thanh phân trang dưới bảng.

### Biểu mẫu tạo tài khoản chỉ có bốn ô

Họ tên, tên tài khoản, email, vai trò — **giống hệt nhau cho cả sáu vai trò**. Không có ô "Trưởng bộ
phận quản lý", không có ô "cấp trên": người dùng không quản lý lẫn nhau.

Việc *ai xử lý hồ sơ của ai* quyết định trên **từng hồ sơ**, lúc chuyển tay: Trình dược viên chọn
Trưởng bộ phận và Kế toán ngay ở bước Gửi duyệt, Kế toán chọn Sale Admin ở bước Tiếp nhận lần 1.

> Trước đây hai ô ấy nằm ở đây, và chúng đẻ ra một kiểu hỏng im lặng: gán nhầm một Kế toán vào ô
> người duyệt thì hồ sơ đi vào ngõ cụt — người đó không có thao tác *Ký số duyệt* nào để làm, hồ sơ
> đứng im tới lúc quá hạn và không màn hình nào nói vì sao. Bỏ trống ô ấy còn tệ hơn: Trình dược viên
> không gửi được hồ sơ nào cả, mà chỉ biết điều đó ở lần gửi đầu tiên.

### Không còn thứ tự bắt buộc, nhưng vẫn nên dựng theo thứ tự

Tạo tài khoản nào trước cũng được. Nhưng Trình dược viên chỉ **gửi** được hồ sơ khi đã có ít nhất một
Trưởng bộ phận và một Kế toán **đã kích hoạt tài khoản** để chọn — tài khoản mới tạo mà chưa đi qua
liên kết trong thư mời thì chưa xuất hiện trong ô chọn.

Nên dựng theo thứ tự này để không phải quay lại: **Trưởng bộ phận → Kế toán → Sale Admin → Trình
dược viên**.

### Sửa, vô hiệu hoá, gửi lại thư mời

- **Sửa** — bấm **Xem** rồi **Sửa thông tin** (nút chỉ hiện ở tài khoản **chưa kích hoạt**).
  - Tài khoản **chưa kích hoạt** sửa được **họ tên, tên tài khoản, email và vai trò**. Bấm
    **Lưu và gửi thư mời mới**: thư mời cũ **chết ngay** và hệ thống gửi một thư mới tới email đang có
    trong ô — kể cả khi bạn chỉ sửa họ tên. Dùng khi gõ sai email lúc tạo.
  - Tài khoản **đã kích hoạt** chỉ đổi được **họ tên**. **Vai trò, tên tài khoản và email khoá** từ
    lúc kích hoạt: hồ sơ ghi thẳng tên người xử lý lên chính nó, nên đổi vai trò là bỏ rơi đúng những
    hồ sơ đang chờ người đó; email là nơi nhận thư đặt lại mật khẩu. Cần đổi vai trò thì **vô hiệu
    hoá tài khoản cũ** (kèm bàn giao, xem dưới) rồi **tạo tài khoản mới**.
- **Vô hiệu hoá** chặn đăng nhập trong vòng một phút, kể cả khi người đó đang mở phần mềm. Đi qua
  **ba cửa** — xem mục dưới. Không có chức năng **xoá** người dùng: nhật ký kiểm toán tham chiếu tới
  tài khoản, xoá đi là mất dấu vết. Vô hiệu hoá là cách duy nhất để một tài khoản ngừng hoạt động.
- **Gửi lại thư mời** chỉ hiện với tài khoản chưa kích hoạt, và làm liên kết cũ chết ngay.

### Vô hiệu hoá: gõ lại tên, và bàn giao hồ sơ

Hộp thoại vô hiệu hoá hỏi ba thứ, theo thứ tự:

1. **Tài khoản này đang giữ bao nhiêu hồ sơ và bao nhiêu khách hàng** — hệ thống tự đếm và hiện ra
   ngay khi mở hộp thoại, kèm mã của tối đa 20 hồ sơ và 20 khách. *"Vô hiệu hoá tài khoản này sẽ
   chuyển 14 hồ sơ và 9 khách hàng"* là một câu khác hẳn *"vô hiệu hoá tài khoản này"*, và bạn phải
   đọc được câu thứ nhất trước khi quyết định.
2. **Người nhận bàn giao** — **bắt buộc** nếu còn hồ sơ **hoặc còn khách hàng**, và phải **cùng vai
   trò**, đang hoạt động, đã kích hoạt. Không chọn thì **không vô hiệu hoá được**.
3. **Gõ lại tên đăng nhập** của người bị vô hiệu hoá. Chỉ khác khoảng trắng hay chữ hoa thì vẫn
   nhận — chép từ màn hình sang là chuyện bình thường; cái cần chặn là bấm nhầm dòng.

   Tên đăng nhập chứ không phải họ tên: **họ tên không duy nhất**. Hai người trùng tên trong cùng một
   danh sách là chuyện bình thường, nên gõ đúng họ tên không chứng minh được bạn đang nhìn đúng dòng
   — mà đó là toàn bộ việc phép xác nhận này phải làm.

> **Vì sao bàn giao là bắt buộc.** Hồ sơ ghi thẳng id người xử lý lên chính nó. Vô hiệu hoá mà không
> chuyển giao là để lại những hồ sơ **không ai nhìn thấy và không ai thao tác được** — chúng không
> nằm trong hộp việc của ai, không lọt vào phạm vi của ai, và chỉ lộ ra khi có người đi tìm một hồ
> sơ cụ thể rồi không thấy đâu.

**Chuyển những hồ sơ nào**: mọi hồ sơ **chưa kết thúc** mà người đó đang giữ ở vai trò của mình —
kể cả bản **Nháp**, và kể cả hồ sơ **Đang có hiệu lực** (người phụ trách nó là người nhận thư khi
giá hoặc quy định chiết khấu đổi). Hồ sơ **Đã xoá** và **Hết hiệu lực** thì không, vì không ai còn
phải làm gì với chúng — trừ khi chúng thuộc một khách hàng vừa đổi tay, xem ngay dưới.

**Khách hàng đi cùng hồ sơ** — chỉ với Trình dược viên, vì *TDV phụ trách* là liên kết duy nhất giữa
khách hàng và người. Chuyển **mọi** khách của người đó, **kể cả khách chưa có hồ sơ nào**: đó chính
là loại khách dễ mồ côi nhất — không hồ sơ nào trỏ tới nên không đường nào khác với tới, và người
duy nhất còn nhìn thấy thì vừa bị khoá tài khoản. Vì thế một TDV chỉ có khách mà chưa lập hồ sơ nào
**cũng phải chọn người nhận**.

**Hồ sơ của một khách hàng đi theo khách hàng ấy** `mới 21/08` — **mọi** hồ sơ, kể cả
*Hết hiệu lực*. Người tiếp quản một khách hàng cần đọc được lịch sử chính sách của khách đó; và
không cho họ đọc thì màn hình *Hồ sơ CSBH* vẫn **bày hồ sơ ra** (nó tính phạm vi theo TDV phụ trách
khách hàng) trong khi bấm vào lại báo *không có quyền*. Chỉ hồ sơ **Đã xoá** đứng ngoài.

> Điều này áp dụng cho **cả hai** đường đổi tay: bàn giao lúc vô hiệu hoá tài khoản, và đổi *TDV phụ
> trách* của một khách hàng ở màn hình khách hàng.

**Người nhận được báo bằng email** `mới 21/08`: **một** lá thư cho cả lượt bàn giao, nói bạn vừa
được bàn giao bao nhiêu khách hàng và từ ai, kèm danh sách mã và tên khách. Thư không kể hồ sơ —
số hồ sơ phải xử lý thì *Việc của tôi* trên trang Tổng quan nói chính xác và luôn cập nhật.

**Trạng thái không đổi.** Chuyển giao là đổi người, không phải một bước của luồng duyệt: hồ sơ đang
ở *Chờ TBP duyệt* thì vẫn ở đó, chỉ là chờ một Trưởng bộ phận khác.

**Có vết trong lịch sử của từng hồ sơ.** Mở một hồ sơ vừa đổi tay ra là thấy dòng *Chuyển giao* kèm
lý do, đúng chỗ với các bước duyệt khác — không phải đi tìm trong nhật ký hệ thống.

**Bật lại** thì không hỏi gì: nó không làm hồ sơ nào kẹt — nhưng nó **không** trả lại hồ sơ hay
khách hàng nào. Bàn giao là một chiều.

### Không có mật khẩu mặc định

Tạo tài khoản **không đặt mật khẩu**. Hệ thống gửi thư mời tới địa chỉ đã khai, và **liên kết trong
thư đó là đường duy nhất** để tài khoản có mật khẩu. Trước khi người dùng đi qua liên kết, tài khoản
không đăng nhập được bằng bất cứ gì.

Nghĩa là bạn **không phải bàn giao mật khẩu** cho ai qua tin nhắn, giấy tờ hay lời nói — thứ vốn là
chỗ rò rỉ thường xuyên nhất. Đổi lại, **địa chỉ email phải đúng**: gõ nhầm thì thư mời đi vào hộp
thư của người khác, và người đó đặt được mật khẩu cho tài khoản. Đọc kỹ ô email trước khi bấm Tạo.

Liên kết hết hạn sau **72 giờ**; hết hạn thì bấm **Gửi lại thư mời**.

### Email phải thuộc tên miền của công ty `mới 26/08`

Hệ thống chỉ gửi thư tới những **tên miền đã khai lúc cài đặt** — thường là tên miền của công ty.
Nhập một địa chỉ ngoài danh sách đó thì màn hình báo lỗi ngay dưới ô *Email*, **kể ra các tên miền
đang được phép**, và **không tạo tài khoản nào**.

Đây là chốt chặn có ích chứ không phải phiền hà: tài khoản chỉ nhận được mật khẩu qua thư mời, nên
một địa chỉ không nhận được thư là một tài khoản không bao giờ dùng được — mà nó vẫn chiếm mất tên
đăng nhập và địa chỉ ấy.

Hai điều dễ nhầm:

- **Miền con thì được**. Khai `nutricare.vn` thì `an@hn.nutricare.vn` vẫn tạo được.
- **`nutricare.com.vn` KHÔNG phải miền con của `nutricare.vn`.** Đó là hai tên miền khác nhau, mỗi
  cái phải khai riêng.

Cần mở tài khoản cho một địa chỉ ngoài tên miền công ty — nhân sự thuê ngoài chẳng hạn — thì báo bộ
phận kỹ thuật **khai thêm tên miền ấy** vào cấu hình nhận thư. Không có đường vòng nào khác, và
không nên có: một tài khoản không nhận được thư của hệ thống thì cũng không đặt lại được mật khẩu
khi quên.

### Hạn xử lý và thư hỏng `sửa 06/11`

Thẻ *Hệ thống* của trang này đã **dời sang trang Vận hành**, thẻ *Thư & hàng đợi* — xem mục 12b.
Trang *Người dùng* giờ chỉ còn danh sách tài khoản.

## 12b. Vận hành (Quản trị hệ thống) `mới 06/11`

Trang để trông coi phần mềm mà **không cần vào máy chủ**: hệ thống có ổn không, ổ đĩa còn bao nhiêu,
bản sao lưu nằm đâu, log ghi gì. Sáu thẻ:

| Thẻ | Dùng để |
| --- | --- |
| **Sức khoẻ** | Mở ra là thấy: danh sách **việc cần chú ý** (mỗi dòng có nút *Xem* dẫn tới đúng thẻ để xử lý), bốn ô số, và bảng thành phần. Không có việc gì thì trang nói *"Mọi thứ đang hoạt động bình thường"*. Tự làm mới mỗi 15 giây; nhãn thẻ đếm số việc cần chú ý |
| **Ổ đĩa** | Mức dùng của ổ dữ liệu và ổ bản sao ngoài, đường 30 ngày, dự báo *"đầy sau khoảng N ngày"*, cỡ theo hạng mục. **Một ngưỡng cảnh báo** (mặc định 80%) — vượt ngưỡng thì mọi Quản trị nhận **một lá thư** và một thông báo ở chuông, chỉ lúc vừa vượt, không lặp mỗi giờ. Bản sao ngoài nằm cùng ổ với dữ liệu thì trang nói ra: hỏng ổ là mất cả hai |
| **Sao lưu** | Hai khối — *Cơ sở dữ liệu* và *Kho tệp* (bản scan, bản mềm, giấy tờ, văn bản mẫu). Mỗi khối có **lịch tự động** sửa ngay tại chỗ (tần suất, giờ chạy, giữ tối đa bao nhiêu bản), nút **Sao lưu ngay**, và danh sách bản: **Tải** (chỉ bản cơ sở dữ liệu) và **Xoá** (tuỳ chọn xoá cả bản ở bản sao ngoài) |
| **Tệp log** | Xem log **hôm nay** của một thành phần (lọc lỗi / cảnh báo, hoặc theo mã tra cứu ở mọi thành phần — bấm mã là mở *Nhật ký* lọc đúng mã ấy); danh sách tệp nén mỗi ngày: tải, xoá, và lịch nén + số tệp giữ lại (mặc định 30) |
| **Thư & hàng đợi** | Thư gửi hỏng (nút *Gửi lại*), sự kiện chờ gửi đi và sự kiện xử lý hỏng theo từng phần, **hạn xử lý hồ sơ** (đơn vị: ngày) |
| **Lịch tự động** | Mọi việc định kỳ một chỗ — lịch, số bản giữ, lần chạy cuối, kết quả, nút *Sửa* — và lịch sử các lượt chạy, có nút *Xem chi tiết* khi lượt ấy có ghi lại |

Ba điều nên biết:

- **Giảm số bản giữ lại thì không xoá gì lúc bấm Lưu.** Lượt chạy kế tiếp mới dọn phần thừa, cũ
  nhất trước, và chỉ sau khi bản mới đã ghi xong. Muốn có chỗ trống ngay thì bấm *Xoá* từng bản.
- **Bản mới nhất không xoá được** — luôn còn ít nhất một bản để phục hồi. Đang có lượt sao lưu cùng
  loại chạy thì cũng không xoá được; đợi lượt ấy xong.
- **Nút *Sao lưu ngay* có lúc xám**, kèm dòng *"Máy chủ chưa sẵn sàng nhận lệnh"*: phần nhận lệnh
  trên máy chủ đang tắt. **Sao lưu theo lịch vẫn chạy bình thường**; báo người vận hành máy chủ.

Mọi lượt tải, xoá, sửa lịch, sửa ngưỡng, bấm *Sao lưu ngay* đều ghi vào **Nhật ký**. **Phục hồi**
dữ liệu từ một bản sao lưu **không làm trên trang này** — đó là việc của người vận hành máy chủ.

## 13. Sản phẩm, Chiết khấu, Văn bản mẫu

Ba mục menu riêng. **Sản phẩm** và **Chiết khấu** mọi vai trò vào được — vai trò không phải Quản trị
thấy đúng bảng dữ liệu, ở dạng chỉ đọc. **Văn bản mẫu** chỉ Quản trị hệ thống thấy.

### 13.0. Văn bản mẫu — ba thẻ `sửa 30/08`

Màn hình có **ba thẻ**: *Hồ sơ mẫu đầy đủ* · *Hồ sơ mẫu rút gọn* · *Mẫu hợp đồng*. Cùng một cách làm
việc — tải `.docx` lên, ánh xạ ô trống, lưu — nên chúng ở cùng một chỗ. Phần dưới nói về hai thẻ đầu;
thẻ *Mẫu hợp đồng* xem mục 9.

**Bốn mẫu có sẵn từ lúc cài đặt** `sửa 25/11` — mỗi thẻ một mẫu, riêng thẻ *Hồ sơ mẫu rút gọn* có hai
(khổ ngang và khổ A4 dọc, cùng nội dung); tên kết thúc bằng *(bản mặc định …)*.
Bạn không phải làm gì để có chúng, và không phải chạy lệnh nào. Sửa được: tải bản của mình lên rồi vô
hiệu hoá bản mặc định. Vô hiệu hoá xong nó **nằm im**, không tự hiện lại ở lần khởi động sau.

#### Hai thẻ *Hồ sơ mẫu* `sửa 30/08`

Bản mềm CSBH **sinh từ một mẫu Word do Quản trị hệ thống tải lên**, không dựng cứng trong phần mềm.
Hai thẻ này là chỗ quản mẫu ấy.

**Đầy đủ và rút gọn khác nhau HAI chuyện** `sửa 20/09` — trước ngày ấy chỉ khác một: số cột của bảng
sản phẩm, và **mục bắt buộc**. Mọi luật còn lại giống hệt: cùng ô `{{bang_san_pham}}`, cùng người
quản lý.

> **Mẫu rút gọn được miễn mục *Ngày TBP ký*** `mới 20/09`. Khách hàng bỏ hai dòng ngày duyệt màu xanh
> khỏi tờ rút gọn — dòng *Ký ngày* dưới Trưởng bộ phận và dòng *Tiếp nhận L1* dưới Kế toán — nên mẫu
> rút gọn còn **năm** mục bắt buộc thay vì sáu. Bản đầy đủ giữ nguyên cả sáu, và hai dòng ấy vẫn in
> trên tờ đầy đủ.
>
> Màn hình *Thêm mẫu* mở từ thẻ nào thì bày đúng danh sách bắt buộc của thẻ ấy.

| | Cột của bảng sản phẩm | Dùng khi nào |
| --- | --- | --- |
| **Đầy đủ** | đủ mười: STT · Mã sản phẩm · Tên sản phẩm · Giá bán Công ty · Giá bán buôn · CPBH · từng khoản CPBH · Giá thu về · Tỷ lệ CK · Ghi chú | bản nội bộ, để duyệt |
| **Rút gọn** | sáu: STT · Mã sản phẩm · Tên sản phẩm · Giá bán Công ty · Giá bán buôn · CPBH | bản đưa khách hàng |

Bản rút gọn **không in** giá thu về, tỷ lệ chiết khấu và từng khoản CPBH — ba con số ấy là phép tính
ngược ra mức chiết khấu, thứ Công ty dùng để duyệt chứ không đưa cho bên mua.

> **Cột tự chọn theo thẻ** `mới 30/08`. Mở trang *Thêm mẫu* từ thẻ nào thì ô chọn cột đã tích sẵn
> đúng tập cột của thẻ ấy. Vẫn sửa được nếu bạn muốn khác đi.

> **Sale Admin thấy CẢ HAI trong một ô chọn.** Ba thẻ ở đây là ba danh sách rời của người QUẢN mẫu;
> còn lúc in bản mềm thì Sale Admin chọn giữa mọi mẫu hồ sơ, đầy đủ hay rút gọn đều được — cả hai là
> bản trình bày hợp lệ của cùng một hồ sơ.

**Bốn thao tác** `sửa 28/08`: **Thêm mẫu** ở góc trên bên phải; **Xem**, **Vô hiệu hoá** và **Dùng
lại** ở từng dòng. Cột *Trạng thái* nói mẫu nào đang dùng được.

**Xem** `mới 28/08` mở hộp *Chi tiết mẫu*, chỉ đọc:

| Hiện gì | Để làm gì |
| --- | --- |
| **Cột của bảng sản phẩm** | Mẫu này in bảng đủ mười cột hay chỉ vài cột — khác biệt lớn nhất giữa bản dùng nội bộ và bản đưa khách hàng |
| **Ô trống và nguồn dữ liệu** | Từng ô `{{…}}` trên file lấy dữ liệu từ đâu |
| Nút **Tải file .docx** | Lấy chính file gốc về để sửa trong Word rồi tải lên thành mẫu mới |

> Trước 28/08 mẫu đã lưu là một **hộp đen**: bảng chỉ hiện tên, khổ giấy, ngày sửa, trạng thái, và
> thao tác duy nhất là vô hiệu hoá. Muốn biết một mẫu ánh xạ ra sao thì không có đường nào.
>
> **Xem được cả mẫu đã vô hiệu hoá**, và đó là chủ ý: nếu lỡ vô hiệu hết mẫu, đường duy nhất để có
> lại là tải một `.docx` lên — mà file duy nhất trong tầm tay bạn là file lấy về từ chính đây.

> **Không xoá được mẫu nữa** `sửa 23/08`. Xoá một mẫu là lấy đi một cách in của **mọi** hồ sơ, kể cả
> hồ sơ đã ký từ năm ngoái — và người bấm xoá không có màn hình nào cho biết mình vừa làm gì.
>
> **Vô hiệu hoá làm đúng phần việc bạn cần**: mẫu biến khỏi ô chọn, không ai chọn nó nữa. Nó **không
> xoá dòng nào**, nên bấm *Dùng lại* là mọi thứ như cũ — không mất gì.
>
> Vô hiệu hoá đòi **gõ lại tên mẫu**; *Dùng lại* thì không đòi gì, vì nó không phá huỷ gì.

> **Không sửa được mẫu.** Muốn đổi câu chữ thì *Tải file .docx* về, sửa trong Word, thêm mẫu mới rồi
> vô hiệu mẫu cũ. Sửa thẳng một mẫu đang dùng thì bản in hôm nay và bản in hôm qua khác nhau mà không
> chỗ nào ghi lại — thêm mẫu mới thì bản cũ vẫn còn đó để đối chiếu.
>
> **Tên mẫu không được trùng** `mới 28/08`, tính cả mẫu đã vô hiệu hoá. Ô chọn chỉ hiện đúng một cột
> — cái tên — nên hai mẫu trùng tên là hai dòng người chọn không phân biệt được. Hệ quả khi làm theo
> đoạn trên: bản mới phải mang **tên khác** bản cũ, ví dụ thêm *v2* ở cuối.

> **Hệ thống không tự tạo mẫu nào** `mới 28/08`. Trước đó nó dựng sẵn một mẫu mỗi khổ giấy lúc khởi
> động, nên vô hiệu hoá mẫu cuối cùng của một khổ thì hôm sau có một mẫu bạn không hề tạo xuất hiện
> trong danh sách.
>
> Đổi lại: **không còn mẫu nào thì không in được bản mềm của bất kỳ hồ sơ nào** — kể cả hồ sơ đã có
> hiệu lực. Gửi duyệt thì vẫn chạy bình thường `sửa 29/08`: người gửi không chọn mẫu nên họ không
> phụ thuộc vào danh sách này. Danh sách mẫu trống là việc phải xử lý, không phải việc hệ thống tự
> lo.
>
> **Sửa lại `30/08`:** hệ thống có sẵn mẫu mặc định ngay từ lúc cài, nên danh sách chỉ trống khi bạn
> đã tự vô hiệu hoá hết. Câu *"hệ thống không tự tạo mẫu"* vẫn đúng ở chỗ nó vốn nhắm tới: nó **nạp**
> ba file bàn giao mở ra xem được, chứ không **dựng** một mẫu bằng mã; và vô hiệu hoá rồi thì nó
> không tự hiện lại.

> **Không còn ban hành, không còn nháp.** Mọi mẫu trong danh sách đều dùng được ngay — lưu được là
> dùng được. Mọi phép kiểm dồn về lúc bấm *Lưu*, tức là lúc bạn còn đang mở file Word ra và sửa thêm
> một ô trống là xong.

**Trang thêm mẫu** làm một lượt, không có bước nào ở giữa:

1. **Chọn file `.docx`.** Phần mềm đọc ô trống ngay và **đoán sẵn** trường dữ liệu cho từng ô — khoá
   viết bằng tiếng Việt trùng luôn tên trường, nên phần lớn mẫu ánh xạ xong trước khi bạn chạm vào.
2. **Soát bảng ánh xạ** hiện ngay dưới ô chọn tệp. Ô nào phần mềm không đoán được thì tự chọn.
3. **Chọn cột của bảng sản phẩm** `mới 20/08` — xem dưới.
4. **Lưu** ở góc trên bên phải. Nó hỏi lại một lần, vì mẫu không sửa được sau khi lưu.

> **Ai chọn mẫu nào, và lúc nào** `sửa 29/08`. **Mẫu hồ sơ CSBH**: **Sale Admin** chọn ở từng lượt
> mở bản mềm — không ai khác thấy nút ấy, và hồ sơ không gắn với một mẫu nào. **Mẫu hợp đồng**: Kế
> toán hoặc Sale Admin chọn ở từng lượt xuất. Hai loại mẫu giờ theo cùng một lối: mẫu là bố cục của
> tờ giấy đang in, không phải tính chất của hồ sơ.

Hướng dẫn đặt khoá nằm ở cột bên phải và **tự cuộn trong hộp của nó**, không kéo cả trang — nút *Lưu*
luôn ở trong tầm mắt.

- **Khoá viết bằng tiếng Việt**, một nhóm `ho_so.` cho tất cả: `{{ho_so.ten_khach_hang}}`,
  `{{ho_so.cong_no}}`, `{{ho_so.ngay_ap_dung}}`, `{{ho_so.nguoi_de_nghi}}`.
- **Tên, địa chỉ và mã số thuế Công ty gõ thẳng vào file** `sửa 20/08`. Ba giá trị ấy giống nhau ở
  mọi hồ sơ nên không còn khoá nào cho chúng — một ô trống cho một giá trị không bao giờ đổi chỉ
  thêm đúng một bước có thể quên.
- **Định dạng không phải chọn** `sửa 20/08`. Tiền ra kiểu tiền, ngày ra `31/12/2026`, phần trăm hai
  chữ số — đi theo từng trường, không theo từng mẫu.
- **Khối chữ ký số**: `{{ho_so.chu_ky_so_TBP}}` in ra hai dòng — *TBP đã ký số* và ngày ký ở dòng
  dưới. Hồ sơ chưa ký thì chỗ ấy để **trống**.
- **Bảng sản phẩm KHÔNG vẽ trong Word.** Đặt ô `{{bang_san_pham}}` ở chỗ muốn có bảng; phần mềm thay
  nó bằng cả cái bảng, với **đúng số cột CPBH của từng hồ sơ**.
  > **Bề rộng cột TỰ CO GIÃN theo nội dung** `sửa 01/09`. Mỗi cột rộng vừa đủ cho ô dài nhất của
  > chính nó ở **hồ sơ đang in**: danh mục toàn tên ngắn thì cột *Tên sản phẩm* hẹp lại và nhường
  > chỗ cho cột tiền, và ngược lại. Mục tiêu là **không cột số nào phải xuống dòng**.
  >
  > Hai cột chữ — *Tên sản phẩm* và *Ghi chú* — có mức trần: quá dài thì chúng xuống dòng chứ không
  > kéo cả bảng theo. Bạn **không chỉnh được bề rộng này trong Word**: phần mềm dựng cả cái bảng,
  > nên nó cũng quyết bề rộng.
  >
  > Hệ quả: hai bản CSBH của hai khách hàng khác nhau in ra có thể có lưới cột không khớp nhau. Bảng
  > nào cũng đọc được, chỉ là đặt cạnh nhau thì đường kẻ dọc không thẳng hàng.
- **Phông chữ Times New Roman** `mới 27/08` cho mọi file phần mềm sinh ra. Bản in ra từ máy chủ dùng
  **Liberation Serif** — phông thay thế cùng số đo, vì Times New Roman là phông có bản quyền và
  không cài sẵn trên máy chủ Linux. Chữ nằm đúng chỗ ấy, chỉ khác nét; mở file bằng Word trên máy
  bạn thì ra đúng Times New Roman.
- **Lưu bị chặn nếu thiếu mục bắt buộc.** Bản A4 phải có đủ **7 mục** `sửa 01/09` ở phần *Yêu cầu
  hiển thị file*; thông báo **kể tên từng mục còn thiếu** `sửa 24/08`, và bảng hướng dẫn bên phải
  gắn sẵn dấu *bắt buộc* vào đúng những mục ấy — không phải tải file lên rồi mới biết. (Trước 20/08 là 13 — mục *thông tin công ty* rời
  khỏi danh sách cùng lúc với khoá của nó, và giờ do người soạn tự chịu trách nhiệm.)
  > **Ba mục nữa rời danh sách** `mới 01/09`: *Số hồ sơ*, *Tên khách hàng* và *File đính kèm* — khách
  > hàng đã bỏ cả ba khỏi tờ mẫu của họ. Bạn **vẫn đặt ô được** nếu muốn in chúng; hệ thống chỉ thôi
  > đòi.
  >
  > **Dòng *Tên khách hàng* trên tờ giấy nối NĂM PHẦN** `sửa 07/09`:
  >
  > > *Tên người đại diện* – *Tên Hộ kinh doanh/Tên Công ty* – *Số nhà/Phường xã* –
  > > *Tỉnh thành phố* – *Mã số thuế*
  >
  > Từ `01/09` tới `07/09` dòng ấy chỉ có ba phần và **không mang tên pháp nhân** — hai cái tên khi
  > ấy tranh một chỗ. Giờ chuỗi có chỗ cho cả hai. Địa chỉ in thành **hai phần** chứ không một ô gộp,
  > nên bảng nguồn có thêm hai mục *Số nhà, Phường xã* và *Tỉnh/Thành phố*; mục *Địa chỉ đăng ký* gộp
  > **vẫn còn** cho mẫu nào muốn một ô đầy đủ.
  >
  > **Hồ sơ gửi duyệt trước `06/09` in ra hai chỗ trống** ở phần địa chỉ — lượt gửi của chúng chỉ giữ
  > địa chỉ ở dạng một dòng. Phần mềm không lấy địa chỉ hôm nay điền vào, vì đó là sửa nội dung một tờ
  > đã ký.
  > **Bỏ ép *Trạng thái* và *Thời gian duyệt*** `mới 24/08`. Hai mục ấy **còn đổi** trong lúc hồ sơ
  > đi qua luồng duyệt: bản mềm xem ở bước Trưởng bộ phận ký sẽ in ra *Chờ kế toán duyệt lần 1* và
  > một ô *Thời gian duyệt* trống — ép mẫu phải có chúng là ép in ra một câu sai. Bạn **vẫn đặt ô
  > được** nếu muốn, và ba mẫu soạn sẵn kèm phần mềm vẫn in cả hai.
- **Bốn mẫu mặc định** `sửa 25/11` — *Hồ sơ mẫu đầy đủ (bản mặc định 25/11/2026)*, *Hồ sơ mẫu
  rút gọn (bản mặc định 25/11/2026)*, *Hồ sơ mẫu rút gọn A4 dọc (bản mặc định 25/11/2026)* (nội dung giống y hệt bản rút gọn,
  khổ A4 dọc) và *Hợp đồng (bản mặc định)*. Hai mẫu hồ sơ đổi tên ngày 15/11 vì nội dung đổi
  (dòng *Tên khách hàng* mới và dòng *Thông tin giao hàng* trước bảng sản phẩm); hai bản tên cũ được **vô hiệu hoá
  tự động** khi nâng cấp — mẫu bạn tự tải lên không bị đụng. Chúng nạp **lúc hệ thống khởi động**, không
  cần `make demo-mau` lẫn `./csbh nap-danh-muc`. Vô hiệu hoá một mẫu mặc định thì nó **nằm im**,
  không mọc lại ở lần khởi động sau.
- **Cỡ chữ ba mẫu hồ sơ mặc định** `mới 25/11` — mọi chữ 12pt kể cả bảng sản phẩm, riêng dòng *GIẤY ĐỀ NGHỊ CHÍNH
  SÁCH KHÁCH HÀNG* 16pt. Bảng nhiều cột thì cột *Tên sản phẩm* và *Ghi chú* xuống dòng trước để các con số giữ trọn
  trên một dòng. Khối chữ ký luôn nằm trọn trên một trang.
- **Bộ file mẫu soạn sẵn** ở `templates/default/` của bộ mã: `ho-so-day-du.docx`,
  `ho-so-rut-gon.docx`, `ho-so-rut-gon-a4-doc.docx`, `hop-dong.docx` — đúng bốn file phần mềm tự nạp. Tải một mẫu về từ màn hình
  *Văn bản mẫu*, sửa câu chữ trong Word, rồi tải lên thành mẫu mới; **tên mẫu phải khác** vì hệ
  thống cấm hai mẫu trùng tên trong cùng một loại.
- **Khối chữ ký của hai mẫu hồ sơ** `sửa 05/09`: nằm trên **một dòng**, **không kẻ ô**, và giữa
  chức danh với tên có **khoảng trống để ký tay** sau khi in.

  | Mẫu | Các ô |
  |---|---|
  | **Đầy đủ** | *Kế toán* · *Trưởng bộ phận* · *Người đề nghị* |
  | **Rút gọn** | *Phó Giám đốc* · *Kế toán* · *Trưởng bộ phận* · *Người đề nghị* |

  Ô *Phó Giám đốc* chỉ có chức danh và chỗ ký: hệ thống không có trường tên cho Ban lãnh đạo.
  > **Bản đầy đủ chứa được ít hơn khoảng hai dòng sản phẩm trên trang một** so với trước — đó là chỗ
  > khoảng trống ký tay chiếm. Hồ sơ dài hơn thì khối chữ ký sang trang sau, như mọi văn bản dài ra.
  >
  > Soạn mẫu riêng thì nhớ: **đừng đặt bảng chữ ký ngay sau đoạn `{{bang_san_pham}}`**. Word gộp hai
  > bảng nằm liền nhau làm một, và khối chữ ký sẽ thừa hưởng đường kẻ của bảng sản phẩm. Chừa một
  > dòng trống giữa hai chỗ ấy.

##### Chọn cột của bảng sản phẩm `mới 20/08`

Mỗi mẫu tự khai muốn hiện cột nào. Đây là cách soạn **"bản đầy đủ cho nội bộ"** và **"bản gọn đưa
khách hàng"** mà không cần ai lập trình — người xem chọn mẫu nào thì được bảng ấy.

| Cột | Ghi chú |
|---|---|
| STT · Mã sản phẩm · Giá bán Công ty · Giá bán buôn · **CPBH** · Giá thu về · Tỷ lệ CK · Ghi chú | Tuỳ chọn |
| **Tên sản phẩm** | **Không tắt được** — bảng giá phải nói nó đang nói về mặt hàng nào |
| **Từng khoản CPBH** | Một lựa chọn duy nhất, bật thì hiện **hết** CPBH1…CPBHn |

> **Cột CPBH tắt được** `sửa 21/08`. CPBH là chi phí **nội bộ**: bản đưa khách hàng thì tắt cả
> *CPBH* lẫn *từng khoản CPBH*, bản lưu nội bộ thì bật. Đổi lại, phần mềm **không còn tự bảo
> đảm** mục *CPBH* của muc 11.1 có mặt trên bản A4 — bạn soạn mẫu, bạn quyết.

> *Từng khoản CPBH* không tách ra chọn lẻ được: số cột bằng dòng nhiều khoản nhất của **từng hồ sơ**,
> mà bạn khai tập cột lúc soạn mẫu — trước khi biết hồ sơ nào sẽ dùng nó.

> Bỏ bớt cột làm bảng hẹp lại và **vừa khổ dọc dễ hơn nhiều**. Đủ mười cột thì gần như phải dùng A4
> ngang.

> Đây **không phải** mẫu hợp đồng — nó là **thẻ bên cạnh**, cùng màn hình, cùng người quản lý. Khác
> nhau ở luật: mẫu hồ sơ có mục bắt buộc theo muc 11.1, mẫu hợp đồng thì không có mục nào.

### 13.1. Sản phẩm

Quản trị hệ thống thấy **hai thẻ**: *Sản phẩm* và *Nhóm sản phẩm*. Vai trò khác chỉ thấy bảng sản
phẩm, ở dạng chỉ đọc.

Phía trên bảng có **ô tìm** và **ô chọn nhóm sản phẩm**, dùng chung hoặc riêng.

- Ô tìm khớp **tên sản phẩm** — đúng như nhãn của nó ghi. Nó **không khớp mã vật tư**; mã đã nằm ở
  cột đầu bảng và lọc theo nhóm thu hẹp nhanh hơn.
- **Không cần gõ dấu**: gõ `sua` ra "Sữa", gõ `dem` ra "Metacare Đêm", gõ `duong` ra "Đường".
- Khớp theo **chuỗi con**, nên nhớ mỗi chữ giữa tên cũng tìm được: gõ `care` ra cả "Nutricare Gold"
  lẫn "Metacare Đêm".

> Cả hai ô lọc chạy **ở máy chủ, trên toàn bộ danh mục**. Trước đây màn hình chỉ tải 200 sản phẩm
> đầu rồi lọc tại chỗ, nên vượt con số ấy là gõ đúng tên một mặt hàng có thật vẫn ra "không tìm
> thấy" — mà không gì báo cho bạn biết mình chỉ đang tìm trong một phần.

**Thẻ Sản phẩm** — thêm, sửa tên, **nhóm** và trạng thái, đặt giá, nhập hàng loạt từ Excel.

- **Đổi nhóm sản phẩm** `mới 29/09` ở hộp thoại *Sửa*. Nhóm là thứ quy định chiết khấu khai theo,
  nên đổi nhóm là đổi quy định áp cho sản phẩm: mọi hồ sơ CSBH chứa sản phẩm mà **ngưỡng hoặc quy
  định** khác đi sẽ hiện trong khối *Yêu cầu cập nhật* của người phụ trách. Hồ sơ đã gửi duyệt giữ
  nguyên ngưỡng đã đóng băng; hồ sơ còn sửa được thì bấm **Tự động cập nhật** để lấy quy định mới.

- **Mã vật tư không sửa được** sau khi tạo. Hồ sơ CSBH đã lập đóng băng mã này.
- **Vô hiệu hoá** chỉ chặn hồ sơ **lập mới**. Hồ sơ cũ giữ nguyên sản phẩm và giá đã đóng băng.
  Nhưng nó **không im lặng**: mọi CSBH đang hiệu lực còn chứa sản phẩm ấy hiện ngay trong khối *Yêu
  cầu cập nhật* của người phụ trách, kèm một lá thư tới từng Trình dược viên. Vì thế hộp thoại bắt
  bạn **gõ lại mã vật tư** để xác nhận — đây là thao tác phá huỷ duy nhất của sản phẩm, vì không có
  đường xoá hẳn. Đổi tên hay **bật lại** thì không đòi gì.
- **Giá bán Công ty bắt buộc ngay khi tạo** `mới 26/08`. Không còn nút *Giá* riêng ở từng dòng: giá
  nằm trong chính biểu mẫu *Thêm sản phẩm*, và sửa được ở nút *Sửa*. Trước đó sản phẩm tạo xong chưa
  có giá thì chưa lập được hồ sơ với nó — một trạng thái nửa vời mà chỉ Quản trị chữa được.
- **Ngày áp dụng luôn là hôm nay** `mới 26/08`. Màn hình không còn ô chọn ngày; đổi giá là đổi ngay.
  Lịch sử giá vẫn giữ đủ mọi mốc cũ và hiện ở cuối hộp thoại *Sửa*, kèm nhãn **Đang áp dụng** ở dòng
  đang có hiệu lực.

> **Sản phẩm vừa tạo đã có một dòng trong lịch sử giá**, đề ngày hôm nay — đó là giá bạn nhập lúc tạo,
> không phải một lần đổi giá do hệ thống tự ghi. Mở hộp thoại *Sửa* ra xem thì **không có gì được
> ghi**; chỉ bấm *Lưu* mới ghi, và chỉ khi con số thật sự khác.

**Sửa giá nhiều lần trong cùng một ngày thì lịch sử giữ đủ mọi lần** `mới 27/08`. Mỗi lần một dòng,
cột *Ghi lúc* cho biết lần nào trước lần nào; giá đang dùng là **lần cuối cùng**, và nó mang nhãn
*Đang áp dụng*. Khung lịch sử **tự cuộn** khi dài, để ô xác nhận và nút *Lưu* luôn nằm trong tầm
nhìn.
- **Mọi lượt Sửa đều phải gõ lại mã vật tư** `mới 26/08`, không riêng lúc vô hiệu hoá. Màn hình này
  giờ đổi được cả giá — con số đóng băng vào mọi hồ sơ gửi duyệt từ lúc ấy — nên không còn thao tác
  nhẹ nào ở đây.
- Danh mục chỉ có **một loại giá: Giá bán Công ty**. Giá bán buôn KHÔNG khai ở đây — người đề nghị
  nhập nó trên từng dòng của từng hồ sơ, vì nó khác nhau theo khách hàng.
- **Cột *Giá bán Công ty* hiện trên bảng sản phẩm của mọi vai trò** `mới 26/08`, không riêng Quản
  trị. Trình dược viên tra giá một mặt hàng không phải mở màn hình lập hồ sơ ra nữa.
- **Trạng thái có màu** `mới 26/08`: xanh là *Đang áp dụng*, đỏ là *Đã vô hiệu hoá*.
### Nhập danh mục từ Excel `sửa 26/08`

Cách dùng chỉ có một, và làm đúng thứ tự này thì không sai được:

1. Bấm **Nhập từ Excel**, rồi bấm **Tải file mẫu**.
2. Sửa ngay trên file vừa tải — file đã chứa **toàn bộ danh mục hiện tại**.
3. Chọn lại file ấy, bấm **Xem trước**.
4. Đọc bảng thay đổi, gõ `GHI DE` rồi bấm **Ghi đè danh mục**.

**File có 5 cột**, và cột cuối chỉ để xem:

| Cột | Sửa được | Ý nghĩa |
| --- | --- | --- |
| `ma_vat_tu` | | Mã đã có thì **cập nhật**, mã mới thì **thêm**. Không sửa được mã của sản phẩm đã có |
| `ten_vat_tu` | có | |
| `nhom_sp` | có | Chỉ **mã** nhóm. Xem các mã đang có ở trang *Nhom san pham* của chính file |
| `gia_ban_cong_ty` | có | **Bắt buộc, không được để trống** `sửa 26/08`. Áp dụng **từ hôm nay** |
| `dang_co_hieu_luc` | có | **Ô chọn** — bấm vào để xổ *Đang bán* / *Ngừng bán*. **Không được để trống** |

### Ngừng bán sản phẩm qua file `mới 26/08`

Có **hai cách**, và cả hai đều hiện trong bảng xem trước trước khi ghi:

1. **Đổi ô *đang có hiệu lực* thành *Ngừng bán*** — cách nên dùng, vì nó nói rõ ý định.
2. **Bỏ hẳn dòng ấy khỏi file** — sản phẩm không có dòng nào trong file cũng thành ngừng bán.

Đổi ô về *Đang bán* trên một sản phẩm đang ngừng thì **bán lại**.

> **Cách thứ hai dễ xảy ra ngoài ý muốn.** Lọc rồi chép phần đang hiện, sắp xếp rồi xoá nhầm, dán đè
> một vùng ngắn hơn — cả ba đều làm mất dòng mà trông y hệt một quyết định ngừng bán. Vì thế bảng xem
> trước tách riêng khối **“Ngừng bán — vắng mặt trong file”** và **liệt kê đủ**; đọc kỹ khối ấy trước
> khi gõ xác nhận. Không cố ý thì bấm *Chọn tệp khác* và kiểm lại file.

**Ngừng bán không phải xoá.** Sản phẩm vẫn còn trong danh mục và trong mọi hồ sơ CSBH đã lập; nó chỉ
biến khỏi ô chọn lúc lập hồ sơ mới, và mọi CSBH đang hiệu lực chứa nó sẽ hiện trong khối *Yêu cầu
cập nhật* của Trình dược viên phụ trách. Danh mục **không có đường xoá sản phẩm** ở bất kỳ đâu.

**Bảng xem trước liệt kê THAY ĐỔI, không liệt kê nội dung file**: bao nhiêu dòng thêm mới, bao nhiêu
dòng sửa và sửa ô nào (*cũ → mới*), bao nhiêu dòng không đổi. Sản phẩm đổi giá **quá 50%** được nêu
riêng ở đầu bảng — gõ thừa một số 0 là chuyện thường, và ghi xong thì không lùi lại được.

**Ghi đè xong không có đường lùi.** Muốn giữ một bản danh mục trước khi sửa thì tải file mẫu về và
cất lại — đó chính là ảnh chụp đầy đủ.

Phần mềm kiểm theo thứ tự, và **gom hết lỗi cùng loại vào một lần trả lời** để bạn sửa một lượt:
đủ cột → ô đọc được không → ô bắt buộc còn trống không → mã nhóm đã có chưa → trong file có dòng
trùng nhau không → file có thiếu sản phẩm nào không.

Vài chỗ hay hỏi:

- **Mã vật tư toàn số là hợp lệ.** Giá gõ `12.500`, `12,500` hay `12 500` đều đọc được — dấu chấm và
  dấu phẩy là dấu **nghìn**.
- **Ô *đang có hiệu lực* để trống là lỗi**, không phải ngừng bán. Dòng sản phẩm mới bạn gõ thêm vào
  cuối file luôn trống ô này — nhớ chọn một giá trị cho nó.
- **Ô giá cũng không được để trống** `sửa 26/08`. Nếu danh mục còn sản phẩm cũ chưa từng đặt giá thì
  file tải về sẽ trống ô ấy, và lượt nhập đầu tiên buộc bạn điền giá cho chúng — chúng vốn không lập
  được hồ sơ nào.
- **Trùng tên** chỉ bị chặn khi file tạo thêm một cái trùng **mới**. Danh mục đang có hai sản phẩm
  cùng tên thì giữ nguyên được, không phải đi sửa tên mới nhập lại được.
- **Nhập lại lần thứ hai trong cùng ngày** thì giá của lượt sau đè lượt trước, không báo lỗi.
- Sau lượt nhập đổi giá, mọi CSBH đang hiệu lực chứa sản phẩm ấy sẽ hiện trong khối *Yêu cầu cập
  nhật* của Trình dược viên phụ trách. Đó là hành vi đúng, không phải lỗi.

**Thẻ Nhóm sản phẩm** — mỗi sản phẩm phải thuộc một nhóm, và quy định chiết khấu cũng khai theo
nhóm. **Làm thẻ này trước** nếu danh mục còn trống: chưa có nhóm nào thì nút *Tạo sản phẩm* bên thẻ
kia không bấm được. Không xoá được nhóm đang có sản phẩm; chuyển sản phẩm sang nhóm khác trước.
Xoá nhóm đòi **gõ lại mã nhóm** — mã chứ không phải tên, vì hai nhóm trùng tên là chuyện có thật.

### 13.2. Chiết khấu

**Quy định chiết khấu** — ngưỡng để cảnh báo khi lập hồ sơ. Bỏ trống một ô nghĩa là *mọi giá trị*
của ô đó. Nhiều quy định cùng khớp một tình huống là bình thường: **quy định cụ thể hơn thắng**.
Vượt ngưỡng **không bị chặn**, chỉ được đánh dấu cho người duyệt nhìn thấy.

Đây là **nguồn ngưỡng duy nhất**. Sản phẩm không còn ô "ngưỡng mặc định" nào — sản phẩm nào không
được quy định nào phủ thì dòng hồ sơ của nó không có ngưỡng để đối chiếu.

**Thứ tự phân xử khi nhiều quy định cùng khớp:**

1. **Cụ thể hơn thắng** — nhóm sản phẩm (2 điểm) mạnh hơn loại khách hàng (1 điểm).
2. **Mới hơn thắng** — chỉ dùng tới khi hai dòng bằng điểm, mà bằng điểm nghĩa là trùng phạm vi.

**Không có bước thứ ba.** Hệ thống **từ chối** khi bạn khai một quy định trùng đúng phạm vi *và*
đúng ngày hiệu lực với một dòng đã có — thông báo chỉ ra hai cách đi tiếp: sửa ngưỡng của dòng đang
có, hoặc khai **ngày hiệu lực muộn hơn** để đè lên. Dòng cũ **không bị ghi đè**.

Lưu ý **ô để trống cũng tính là trùng**: hai dòng cùng bỏ trống ô nhóm sản phẩm đều nói *"mọi nhóm"*,
nên chúng trùng nhau.

**Một quy định áp cho NHIỀU loại khách** `sửa 12/11`. Ô *Loại khách hàng* là **ba ô tích**: tích loại
1 và 3 là một quy định, một mã, một ngưỡng cho cả hai loại. **Không tích loại nào hoặc tích đủ cả ba
đều nghĩa là *mọi loại*** — hệ thống chỉ có ba loại nên hai cách ấy là một câu; câu dưới ô nói thẳng
điều đó. Quy định cho một **tập** loại cụ thể hơn *mọi loại* nên thắng ở những loại nằm trong tập.
Trùng nhau tính theo **từng loại**: quy định loại 1 và 3 đã có cho nhóm và ngày ấy thì khai thêm quy
định loại 3 (hoặc loại 2 và 3) bị từ chối, vì hai dòng cùng áp cho loại 3; khai loại 2 thì được.

**Mã quy định do bạn đặt.** Ô *Mã quy định* đứng đầu biểu mẫu *Thêm quy định*. Đặt mã đọc được và
nói lên phạm vi — ví dụ `CK-SUA-L1` — vì đây là thứ sẽ hiện lại ở cột *Id* và ở cột *QĐCK* của từng
dòng hồ sơ.

- **Trùng mã thì không tạo được.** Mã **không phân biệt hoa thường** và bỏ qua khoảng trắng thừa:
  `CK-01`, `ck-01` và ` CK-01 ` là một mã.
- Thông báo lỗi phân biệt rõ **trùng mã** với **trùng phạm vi** — hai chuyện khác nhau, hai cách sửa
  khác nhau.
- **Mã sửa được** `sửa 11/11`. Mã chỉ là **tên** của quy định — hệ thống giữ một khoá riêng mà bạn
  không thấy, nên đổi mã không làm đứt lịch sử hay liên kết nào. Mở **Sửa**, gõ mã mới ở ô *Mã quy
  định*. Mã mới vẫn không được trùng mã nào khác (kể cả quy định đã vô hiệu hoá).
- **Hồ sơ đã lập vẫn ghi mã CŨ.** Mỗi dòng hồ sơ chụp lại mã lúc gửi duyệt, giống như chụp ngưỡng:
  đổi tên quy định không viết lại một tờ giấy đã đóng băng. Muốn biết mã cũ từng là quy định nào,
  xem **Lịch sử thay đổi** ở cuối hộp *Sửa* (đọc theo khoá riêng nên liền một mạch qua mọi lần đổi
  tên).
- **Đổi tên không làm hồ sơ nào thành "lệch"** `sửa 11/11`. Mỗi dòng hồ sơ ghi cả **khoá riêng** của
  quy định lẫn mã lúc đó, nên hệ thống vẫn biết đó là *cùng một quy định* dù tên đã đổi: đổi tên
  một mình không đưa hồ sơ vào khối *Yêu cầu cập nhật*. Khối ấy chỉ báo khi **ngưỡng** đổi, hoặc
  khi dòng hồ sơ nay thuộc một quy định **khác** (ví dụ đổi nhóm sản phẩm, hay quy định cũ bị vô
  hiệu hoá và quy định rộng hơn thế chỗ). Hồ sơ vẫn hiện tên cũ cho tới khi bạn bấm *Tự động cập
  nhật* (khi hồ sơ còn sửa được) hoặc lập phiên bản mới.

**Không xoá, chỉ vô hiệu hoá** `sửa 11/11`. Quy định **không còn nút Xoá**: hồ sơ đã lập ghi lại mã của
nó, nên quy định phải còn đó để mã ấy tra lại được. Thay vào đó:

- **Vô hiệu hoá** — nút ở cuối dòng, đòi **gõ lại mã quy định** như lệnh xoá trước đây. Quy định
  ngừng được dùng cho hồ sơ **lập từ lúc đó**: hồ sơ ấy rơi về quy định rộng hơn nếu có, không có
  thì dòng sản phẩm không có ngưỡng để đối chiếu. Hồ sơ đã lập **không đổi**.
- **Mở lại** — nút thay chỗ *Vô hiệu hoá* ở dòng đã tắt, bấm là xong, không hỏi. Có thể bị từ chối nếu
  trong lúc đó đã có quy định khác cùng nhóm, cùng loại khách, cùng ngày hiệu lực đang áp dụng — tắt
  hoặc sửa dòng kia trước.
- Quy định **đã vô hiệu hoá không chiếm phạm vi**: bạn khai được quy định thay thế đúng phạm vi và
  ngày ấy. Nhưng **mã của nó vẫn giữ chỗ**, không ai dùng lại được.
- Dòng đã tắt vẫn **sửa được** (đổi mã, ngưỡng, ngày…) và vẫn tắt cho tới khi bạn mở lại.
- Bảng có thêm cột **Trạng thái** và ô lọc **Trạng thái** (*Tất cả* · *Đang áp dụng* · *Đã vô hiệu
  hoá*); dòng đã tắt mờ đi và nằm sau các dòng đang áp dụng.

**Lịch sử thay đổi** `mới 11/11`. Cuối hộp *Sửa* có bảng chỉ đọc, mới nhất ở trên: mỗi lần **tạo**, **sửa**,
**vô hiệu hoá**, **mở lại** là một dòng, kèm giờ ghi và những giá trị đã đổi dạng *cũ → mới* (mã,
nhóm sản phẩm, loại khách hàng, ngưỡng, ngày hiệu lực). Sửa mà không đổi giá trị nào thì không ghi
dòng nào. Quy định có từ trước có sẵn một dòng *Tạo quy định* mang trạng thái lúc bản mới được cài.

**Ô tìm theo mã (Id)** `mới 11/11`. Đầu bảng *Chiết khấu* có ô *Tìm theo mã quy định (Id)*, giống ô tìm của
bảng sản phẩm: gõ một đoạn mã là ra các dòng khớp, **không cần gõ đủ, không phân biệt hoa thường, gõ không dấu
cũng ra**. Ô này còn khớp **mã đã từng dùng**: quy định đã đổi tên vẫn tìm được bằng tên cũ — đúng thứ bạn cần
khi một hồ sơ cũ ghi mã cũ mà bảng không còn dòng mang mã ấy. Kết hợp được với ba ô lọc bên cạnh.

**Người không phải Quản trị cũng xem được** `mới 11/11`. Ở bảng *Chiết khấu* và bảng *Sản phẩm*, mỗi dòng có
nút **con mắt**: bấm để mở hộp thông tin kèm **Lịch sử thay đổi** của quy định, hoặc **Lịch sử giá** của sản
phẩm. Hộp **chỉ để đọc** — không ô nhập, không nút ghi, chỉ *Đóng* — và máy chủ cũng không cho họ ghi. Quản trị
không có nút này vì hộp *Sửa* của họ đã chứa sẵn lịch sử.

**Cột Id và hai ô lọc.** Mã hiện ở cột *Id*, chữ **đậm, cỡ bằng cả bảng, màu chữ chính** `sửa 11/11` (trước đây nhỏ và xám nhạt nên dễ bị đọc lướt). Phía trên bảng có **hai ô chọn** — *Nhóm sản phẩm* và
*Loại khách hàng* — thay cho ô gõ tự do trước đây.

Hai ô ấy **giữ lại cả quy định chung**: chọn nhóm SUA thì danh sách gồm cả dòng riêng của SUA lẫn
dòng áp cho *mọi nhóm sản phẩm*, vì dòng chung ấy vẫn đang áp cho sản phẩm nhóm SUA. Giấu nó đi là
đưa ra một bức tranh thiếu đúng dòng đang có hiệu lực.

> Ô gõ tự do cũ khớp cả mã, cả phạm vi, cả con số ngưỡng đang hiện — nhưng nó chỉ tìm trong **200
> dòng đầu**, nên vượt con số đó là gõ đúng mã vẫn ra "không tìm thấy". Hai ô chọn lọc trên **toàn
> bộ** bảng quy định.

Cột **"Độ cụ thể"** đã bỏ. Nó là con số nội bộ để xếp thứ tự ưu tiên; cột *Áp dụng cho* ngay bên
cạnh đã nói rõ dòng nào hẹp hơn dòng nào, và câu hỏi *"hồ sơ này lấy ngưỡng từ đâu"* giờ trả lời
bằng cột *Id* cộng cột *QĐCK*.

- **Sửa được cả *nhóm sản phẩm* và *loại khách hàng*** `sửa 12/11`, cùng ngưỡng và ngày hiệu lực. Chỉ
  **mã quy định** là không sửa được. Đổi nhóm hoặc loại khách là đổi **thứ tự ưu tiên** (quy định cụ
  thể hơn thắng quy định chung); đổi vào đúng phạm vi và đúng ngày của một quy định khác thì hệ thống
  từ chối. Hộp *Sửa* cũng là ba ô tích, đặt sẵn đúng tập đang có.
- **Sửa được cả ngày hiệu lực**, không chỉ ngưỡng. Dời sang ngày khác thì quy định bắt đầu ăn từ
  ngày mới — hồ sơ đã lập không đổi. Dời trúng ngày của một quy định khác **cùng phạm vi** thì hệ
  thống từ chối: hai dòng như vậy không phân xử được.
- **Quy định vô thời hạn**, không có ngày kết thúc. Có hiệu lực từ ngày khai cho tới khi bị xoá,
  hoặc cho tới khi một quy định cụ thể hơn khớp và thắng nó.
- **Sửa và xoá không làm đổi hồ sơ đã lập.** Mỗi dòng hồ sơ giữ ngưỡng đã chụp lúc lập; thay đổi ở
  đây chỉ áp dụng cho hồ sơ lập **từ đây về sau**.
- Muốn một quy định thôi áp dụng thì **xoá dòng**, hoặc khai một dòng cụ thể hơn đè lên. Xoá **không**
  làm đổi hồ sơ đã lập — mỗi dòng hồ sơ giữ ngưỡng đã chụp lúc lập.
- **Xoá đòi gõ lại mã quy định.** Và xoá **không im lặng**: mọi CSBH đã gửi duyệt còn dùng ngưỡng của
  quy định ấy hiện ngay trong khối *Yêu cầu cập nhật*, với ngưỡng mới là **rỗng** — không quy định
  nào phủ nữa, và cả trên màn hình từng hồ sơ. **Không có thư báo** — chênh lệch chỉ hiện trên màn
  hình.

> **Danh mục tra cứu đã bỏ.** Khối tỉnh/thành · bệnh viện · kênh bán dưới bảng quy định không còn:
> ngưỡng chỉ khớp theo **nhóm sản phẩm × loại khách hàng**, và ba danh mục ấy không còn ô nào để điền
> vào.

### 13.3. Văn bản mẫu (chỉ Quản trị hệ thống)

Xem **13.0** ở trên: một màn hình, hai thẻ — *Mẫu hồ sơ CSBH* và *Mẫu hợp đồng*.

> **Người ký đã gỡ khỏi phần mềm.** Yêu cầu cho chức năng này chưa đủ rõ: chưa xác định người ký
> dùng ở đâu trong luồng và ai gán cho hồ sơ nào. Sẽ dựng lại sau khi chốt yêu cầu.

## 14. Dùng trên điện thoại

Toàn bộ luồng duyệt làm được trên điện thoại, kể cả bước ký số của Trưởng bộ phận.

Dưới 1024px thanh bên **thu lại thành ngăn kéo**: chạm nút ba gạch ở góc trái thanh trên cùng để mở,
chạm ra ngoài hoặc chạm dấu X để đóng. Chọn một mục xong thì nó tự đóng.

Bảng dòng sản phẩm dưới 640px chuyển thành **thẻ**, mỗi sản phẩm một thẻ. **Không cột nào bị bỏ** —
bốn ô CPBH gấp vào dòng *CPBH*, chạm vào để mở.

Ô nhập tiền gọi **bàn phím số**. Xoay ngang máy giữa lúc đang gõ không làm mất nội dung.

Thanh trên cùng dưới 640px **giữ tên đăng nhập** và bỏ viên vai trò — nhãn như *"Quản trị hệ thống"*
quá dài cho bề ngang ấy. Muốn xem vai trò thì mở **menu tài khoản ▸ Thông tin tài khoản**.

## 15. Khi gặp lỗi

- **"Không kết nối được máy chủ"** — lỗi mạng. **Dữ liệu bạn đã nhập vẫn còn nguyên**, bấm *Thử lại*.
- **"Dữ liệu vừa được người khác thay đổi"** — hai người thao tác cùng lúc. Tải lại rồi làm lại.
- **"Bạn thao tác quá nhanh"** — chờ một lát rồi thử lại.
- Báo lỗi cho Quản trị hệ thống: nói **bạn đang làm gì và lúc mấy giờ**, kèm **số phiên bản** ở chân
  trang. Phần mềm không bày mã lỗi `sửa 05/11`; Quản trị tìm lượt bấm của bạn trong *Nhật ký*.

## 16. Những gì hệ thống **không** làm

Nói trước để khỏi đi tìm:

- **Không có nghiệp vụ thu hồi** hồ sơ đã duyệt. Muốn thay đổi thì lập phiên bản mới.
- **Không lưu file hợp đồng** — không tra được "những hợp đồng nào đã ký". Dấu vết duy nhất là mốc
  *đã xuất hợp đồng lúc nào, ai xuất* trên hồ sơ.
- **Không tích hợp hệ thống kế toán.** Công nợ là một **điều khoản thanh toán** chọn trong ba `sửa 27/08`, không phải số dư lấy từ hệ thống kế toán.
- **Không cảnh báo giấy tờ pháp lý hết hạn.**
- **Nhập dữ liệu CSBH cũ từ Excel** đang hoãn sang giai đoạn 2.
- **Báo hồ sơ lệch khi giá hoặc chiết khấu đổi** (*Yêu cầu cập nhật*, mục 4) hoãn sang phiên bản sau `sửa 24/10`.


---

## Ô chọn có gõ để tìm `sửa 12/11`

Các ô chọn có danh sách **dài hoặc tăng theo dữ liệu** đều cho gõ để tìm, giống ô *Tỉnh/Thành phố* ở mục 5: *Sản phẩm* (hộp thêm sản phẩm vào CSBH), *Nhóm sản phẩm* (bộ lọc và biểu mẫu ở Sản phẩm · Chiết khấu · Danh mục), *Trình dược viên*, *Người nhận bàn giao*, người duyệt khi gửi duyệt, *Người thực hiện* · *Hành động* · *Đối tượng* ở Nhật ký, *Văn bản mẫu* và *Trường dữ liệu* khi soạn mẫu. Gõ không dấu vẫn ra tên có dấu; mã hoặc tên đều tìm được. Những ô chỉ có vài lựa chọn cố định (Loại khách hàng, Vai trò, Công nợ, Chức danh, Hạn xử lý…) vẫn là ô chọn thường.
