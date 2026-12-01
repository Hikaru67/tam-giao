# Sprint FE-07 — Cải thiện UX/UI sau review

**Mục tiêu sprint:** Sửa các điểm UX/UI phát hiện khi review giao diện 3 app (2026-12-01) trước khi mở beta: điều hướng
mobile và lối vào an toàn, đăng nhập nhân viên quán, màn gợi ý ghép đôi, hiệu quả làm việc của chuyên viên trên admin.

**Demo cuối sprint:** Mobile có tab bar và nút an toàn luôn hiện trong giai đoạn hẹn hò; nhân viên quán ghép thiết bị
bằng QR; màn gợi ý mở đầu bằng ảnh + nhận xét chuyên viên; admin có tổng quan kèm số liệu và bảng ghép đôi dễ đọc.

**Nguồn:** review UX/UI 2026-12-01 (admin + partner xem trực tiếp; mobile đánh giá qua code so với `design/stitch/*`,
cần xác nhận lại bằng ảnh chụp trên máy thật ở FE-S7-08).

**Nhóm chạy song song:** (01, 02, 03, 06, 08) → (04 sau 03; 05, 07 sau BE-S8-01)

---

### FE-S7-01 · Thêm tab bar mobile và lối vào Trung tâm an toàn cố định

| Module | Lớp | Ưu tiên | Ước lượng | Phụ thuộc | Song song với | Trạng thái |
|---|---|---|---|---|---|---|
| mobile | presentation | P0 | 2d | FE-S6 | FE-S7-02, FE-S7-03, FE-S7-06, FE-S7-08 | DONE |

**Mục tiêu:** Hiện `(main)` chỉ là một `Stack`; màn chủ chỉ có nút sang Hộp thư và Cài đặt. Trung tâm an toàn chỉ vào
được từ màn chat, voucher và lịch hẹn chỉ vào được qua card theo ngữ cảnh. Người dùng đang đi hẹn gặp sự cố phải mở chat
mới thấy nút khẩn cấp.

**Phạm vi**
- Trong: tab bar theo thiết kế `g_i_gh_p_i_c_quy_n` (Ghép đôi · Hẹn hò · Hộp thư · Hồ sơ/Cài đặt); tab "Hẹn hò" gom lịch
  hẹn + voucher; nút an toàn nổi (hoặc mục cố định trên header) hiện khi match ở `DATING`/`MET` và trong ngày có lịch hẹn
  đã xác nhận, mở `(main)/safety`; badge số tin chưa đọc trên tab Hộp thư nếu API đã có dữ liệu; giữ deep link cũ hoạt động.
- Ngoài: Tab "Tư vấn viên" trong thiết kế (BE chưa có chat với chuyên viên — FE-D6).

**Tiêu chí nghiệm thu**
- [ ] AC1: Given user `ACTIVE`, When mở app, Then thấy tab bar và chuyển được giữa các tab mà không mất trạng thái màn.
- [ ] AC2: Given match `DATING` hoặc có lịch hẹn `CONFIRMED` hôm nay, When ở bất kỳ tab nào, Then nút an toàn hiện và mở
  Trung tâm an toàn trong 1 chạm.
- [ ] AC3: Given user chưa `ACTIVE` (onboarding/verification), Then không hiện tab bar.
- [ ] AC4: Deep link tới chat, lịch hẹn, voucher vẫn mở đúng màn (test FE-S6-03 vẫn pass).

**Test bắt buộc:** render layout tab với API giả (MSW) cho từng trạng thái match; test điều kiện hiện nút an toàn; cập
nhật flow Maestro FE-S6-01 nếu đổi đường đi.

**File dự kiến:** `apps/mobile/app/(main)/**`, `apps/mobile/src/features/{match,dates,vouchers,inbox,safety}/**`,
`packages/ui-mobile/src/**` (component tab/nút nổi), `apps/mobile/e2e/**`.

**Contract / Event:** Không có.

**Ghi chú:** Ưu tiên cao nhất của sprint vì liên quan an toàn người dùng.

---

### FE-S7-02 · Ghép thiết bị nhân viên quán bằng mã QR

| Module | Lớp | Ưu tiên | Ước lượng | Phụ thuộc | Song song với | Trạng thái |
|---|---|---|---|---|---|---|
| admin, partner | presentation | P0 | 1.5d | FE-S5-05, FE-S5-06 | FE-S7-01, FE-S7-03, FE-S7-06, FE-S7-08 | DONE |

**Mục tiêu:** Lần đăng nhập đầu, partner PWA bắt nhân viên gõ mã nhân viên dạng UUID (36 ký tự) — nhân viên quán gần như
chắc chắn gõ sai. Cho phép ghép thiết bị một lần bằng QR, sau đó chỉ cần PIN.

**Phạm vi**
- Trong: admin (mục nhân viên của quán) có nút "Mã ghép thiết bị" hiện QR chứa `staffId` (không chứa PIN/bí mật);
  partner màn đăng nhập có nút "Quét mã ghép" dùng lại camera/decoder của màn quét voucher, quét xong điền sẵn và ghi nhớ
  `staffId` (cơ chế `staff-id-store` hiện có), chỉ còn nhập PIN; giữ ô nhập tay làm phương án dự phòng (thu gọn).
- Ngoài: Mã nhân viên ngắn thay UUID (cần đổi BE — chỉ làm nếu PO yêu cầu).

**Tiêu chí nghiệm thu**
- [ ] AC1: Given admin mở chi tiết nhân viên, When bấm "Mã ghép thiết bị", Then hiện QR mã hoá `staffId` của nhân viên đó.
- [ ] AC2: Given partner chưa có `staffId` đã nhớ, When quét QR hợp lệ, Then ô mã nhân viên được điền và ẩn, chỉ còn PIN.
- [ ] AC3: Given QR không phải định dạng ghép thiết bị, Then báo lỗi rõ ràng, không điền gì.
- [ ] AC4: Nhập tay UUID vẫn dùng được.

**Test bắt buộc:** unit parse payload QR (hợp lệ / sai định dạng / không phải UUID); render màn đăng nhập với camera giả;
cập nhật Playwright partner FE-S6-02.

**File dự kiến:** `apps/admin/src/features/partners/**`, `apps/partner/src/features/{auth,scan}/**`,
`apps/admin/e2e/**`, `apps/partner/e2e/**`.

**Contract / Event:** Không có (payload QR định nghĩa trong partner, ví dụ `tamgiao-staff:<uuid>`).

**Ghi chú:** `staffId` không phải bí mật (đăng nhập vẫn cần PIN + thiết bị), nhưng không đưa PIN vào QR.

---

### FE-S7-03 · Làm lại bố cục màn gợi ý ghép đôi

| Module | Lớp | Ưu tiên | Ước lượng | Phụ thuộc | Song song với | Trạng thái |
|---|---|---|---|---|---|---|
| mobile | presentation | P1 | 1.5d | FE-S4-01 | FE-S7-01, FE-S7-02, FE-S7-06, FE-S7-08 | DONE |

**Mục tiêu:** Màn quan trọng nhất của sản phẩm đang xếp đếm ngược + các dòng lưu ý trước, ảnh nhỏ cuộn ngang sau; nút
quyết định nằm cuối nội dung. Thiết kế `g_i_gh_p_i_c_quy_n` mở đầu bằng ảnh lớn có tên, tuổi đè lên ảnh.

**Phạm vi**
- Trong: ảnh lớn đầu màn (ảnh đầu tiên, vuốt xem ảnh khác, chấm chỉ số ảnh) với tên, tuổi, nơi sống, nghề nghiệp đè lên;
  đếm ngược gọn ở header kèm thanh tiến trình như thiết kế; "Bỏ qua" / "Đồng ý kết nối" cố định ở đáy màn (tôn trọng
  safe-area); dòng lưu ý độc quyền dời xuống ngay trên nút; giữ nguyên bottom sheet xác nhận và luồng hết hạn hiện có.
- Ngoài: % tương hợp và "3 trụ cột" (FE-D6); khối nhận xét chuyên viên (FE-S7-04).

**Tiêu chí nghiệm thu**
- [ ] AC1: Given gợi ý `OFFERED` có ảnh, Then ảnh + tên/tuổi là khối đầu tiên và chiếm phần lớn màn hình đầu.
- [ ] AC2: Given đang cuộn ở bất kỳ vị trí nào, Then hai nút quyết định luôn hiện ở đáy.
- [ ] AC3: Given gợi ý hết hạn, Then nút bị khoá và khối hết hạn hiện như hiện tại (AC1 của FE-S4-01 vẫn pass).
- [ ] AC4: Given không có ảnh, Then hiện placeholder cùng kích thước khối ảnh, không vỡ bố cục.

**Test bắt buộc:** cập nhật `match-home-screen.native-test.tsx` cho thứ tự khối, nút cố định, trạng thái hết hạn, không ảnh.

**File dự kiến:** `apps/mobile/src/features/match/**`, `packages/ui-mobile/src/**` (nếu cần component ảnh carousel).

**Contract / Event:** Không có.

**Ghi chú:** Không hiển thị các câu chữ cần pháp lý theo FE-D5 ("CCCD & VNeID Độc thân", "Bảo chứng vàng").

---

### FE-S7-04 · Hiển thị lời nhắn của chuyên viên trên gợi ý ghép đôi

| Module | Lớp | Ưu tiên | Ước lượng | Phụ thuộc | Song song với | Trạng thái |
|---|---|---|---|---|---|---|
| mobile, admin | presentation | P1 | 1d | FE-S7-03 | FE-S7-05, FE-S7-07 | DONE |

**Mục tiêu:** Khối "Chuyên viên mai mối" trong thiết kế là yếu tố tạo niềm tin chính, khác biệt với app quẹt. BE đã có
sẵn: admin nhập `staffNote` khi đề xuất (`POST /admin/matches`, tối đa `MATCH_STAFF_NOTE_MAX_LENGTH`) và `GET /me/match`
trả `staffNote` cho người trong cặp — nhưng mobile chưa hiển thị. Ngoài ra nhãn bên admin ("Ghi chú đề xuất", placeholder
"nhận định hoặc lời nhắn") không nói rõ người dùng sẽ đọc được → rủi ro chuyên viên ghi nhận xét nội bộ.

**Phạm vi**
- Trong: mobile màn gợi ý và màn chờ phản hồi hiển thị khối "Lời nhắn từ chuyên viên Tâm Giao" ngay dưới khối ảnh khi
  `staffNote` khác `null`; admin đổi nhãn/placeholder/chú thích ô ghi chú thành lời nhắn gửi cả hai người (ví dụ "Lời nhắn
  gửi hai bạn — cả hai người dùng sẽ đọc được") và hiện xem trước.
- Ngoài: Tên/ảnh chuyên viên (DTO chưa có — ghi "Việc phát sinh đề xuất" nếu PO muốn); chat với chuyên viên (FE-D6).

**Tiêu chí nghiệm thu**
- [ ] AC1: Given match có `staffNote`, When user mở gợi ý hoặc màn chờ, Then thấy đúng nội dung lời nhắn.
- [ ] AC2: Given `staffNote = null`, Then không hiện khối (không để khoảng trống).
- [ ] AC3: Admin: nhãn và chú thích nói rõ lời nhắn hiển thị cho cả hai người dùng.

**Test bắt buộc:** render mobile có/không lời nhắn; test copy admin; Playwright admin đề xuất có lời nhắn.

**File dự kiến:** `apps/mobile/src/features/match/**`, `apps/admin/src/features/matching/**`, `apps/admin/e2e/**`.

**Contract / Event:** Không có (dùng `staffNote` hiện có).

**Ghi chú:** Không hiển thị `score` / `commonPoints` dù DTO đã có — vẫn theo FE-D6 cho tới khi PO chốt.

---

### FE-S7-05 · Thêm số liệu vào trang Tổng quan admin và badge sidebar

| Module | Lớp | Ưu tiên | Ước lượng | Phụ thuộc | Song song với | Trạng thái |
|---|---|---|---|---|---|---|
| admin | presentation | P1 | 1.5d | BE-S8-01 | FE-S7-04, FE-S7-07 | DONE |

**Mục tiêu:** Trang Tổng quan hiện chỉ lặp lại 9 mục của menu, không có số nào. Chuyên viên cần biết ngay việc gấp:
hồ sơ chờ duyệt, báo cáo khẩn sắp quá SLA, gợi ý sắp hết hạn.

**Phạm vi**
- Trong: hàng thẻ chỉ số đầu trang (hồ sơ eKYC chờ duyệt, báo cáo khẩn đang mở + báo cáo cũ nhất so với
  `SAFETY_RESPONSE_SLA_MINUTES`, gợi ý sắp hết hạn trong `OFFER_EXPIRY_REMINDER_HOURS`, cặp đang tìm hiểu); mỗi thẻ bấm vào
  mở đúng màn đã lọc sẵn; badge số trên sidebar cho eKYC và báo cáo; tự làm mới định kỳ; chỉ hiện chỉ số thuộc quyền của
  vai trò đang đăng nhập.
- Ngoài: Biểu đồ, tỷ lệ đạt chuẩn theo tuần (chưa có dữ liệu).

**Tiêu chí nghiệm thu**
- [ ] AC1: Given có hồ sơ chờ duyệt, Then thẻ và badge sidebar hiện đúng số; bấm vào mở hàng chờ eKYC.
- [ ] AC2: Given có báo cáo khẩn đã chờ quá SLA, Then thẻ chuyển màu cảnh báo.
- [ ] AC3: Given vai trò không có quyền kiểm duyệt, Then không thấy thẻ/badge báo cáo.

**Test bắt buộc:** render với MSW cho từng vai trò và ngưỡng SLA; Playwright kiểm tra số trên thẻ.

**File dự kiến:** `apps/admin/src/features/{dashboard,layout}/**`, `apps/admin/e2e/**`.

**Contract / Event:** Dùng `GET /admin/dashboard` (BE-S8-01).

**Ghi chú:** Ngưỡng SLA lấy từ `@tamgiao/contracts/constants` (F2).

---

### FE-S7-06 · Làm gọn bảng theo dõi ghép đôi trên admin

| Module | Lớp | Ưu tiên | Ước lượng | Phụ thuộc | Song song với | Trạng thái |
|---|---|---|---|---|---|---|
| admin | presentation | P1 | 1d | FE-S4-07 | FE-S7-01, FE-S7-02, FE-S7-03, FE-S7-08 | DONE |

**Mục tiêu:** Bảng hiện khó đọc nhanh: badge trạng thái bị xuống 2 dòng, thời hạn dạng `13:55 2/12/26` phải tự nhẩm, mã
ID thô chiếm chỗ.

**Phạm vi**
- Trong: badge không xuống dòng; cột thời hạn hiện thời gian còn lại ("còn 23 giờ", "còn 45 phút"), tô cảnh báo khi còn
  dưới `OFFER_EXPIRY_REMINDER_HOURS`, giờ tuyệt đối đưa vào tooltip; mặc định sắp xếp theo hạn gần nhất; mã ID rút gọn
  vào tooltip/nút sao chép; định dạng ngày đủ 4 chữ số năm.
- Ngoài: Thao tác hàng loạt.

**Tiêu chí nghiệm thu**
- [ ] AC1: Ở bề rộng 1280px, không badge nào xuống dòng.
- [ ] AC2: Given gợi ý còn dưới ngưỡng nhắc, Then cột thời hạn hiện màu cảnh báo.
- [ ] AC3: Given nhiều cặp, Then hàng hết hạn sớm nhất ở trên cùng.

**Test bắt buộc:** unit format thời gian còn lại (dùng clock giả); render bảng với MSW.

**File dự kiến:** `apps/admin/src/features/matching/**`, `packages/ui-web/src/**` (nếu sửa Badge).

**Contract / Event:** Không có.

**Ghi chú:** —

---

### FE-S7-07 · Nâng cấp hàng chờ thẩm định eKYC

| Module | Lớp | Ưu tiên | Ước lượng | Phụ thuộc | Song song với | Trạng thái |
|---|---|---|---|---|---|---|
| admin | presentation | P1 | 1.5d | BE-S8-01, FE-S3-06 | FE-S7-04, FE-S7-05 | TODO |

**Mục tiêu:** Hàng chờ hiện là danh sách chữ + dropdown trạng thái. Thiết kế `web_admin_th_m_nh_ekyc…` có thẻ hồ sơ với
ảnh, tuổi, thời gian chờ, badge cảnh báo và tab kèm số đếm, giúp chuyên viên chọn hồ sơ ưu tiên nhanh.

**Phạm vi**
- Trong: thẻ hồ sơ trong danh sách (ảnh đại diện qua presigned URL, tuổi, nghề nghiệp, thời gian đã chờ, badge cảnh báo
  eKYC/khác biệt ngoại hình); tab trạng thái (Chờ duyệt · Chờ bổ sung · Đã duyệt · Đã từ chối) kèm số đếm từ BE-S8-01
  thay dropdown; mặc định hồ sơ chờ lâu nhất lên đầu.
- Ngoài: Đổi màn chi tiết thẩm định.

**Tiêu chí nghiệm thu**
- [ ] AC1: Given có hồ sơ chờ, Then mỗi thẻ hiện ảnh, tuổi, thời gian chờ; hồ sơ có cảnh báo có badge.
- [ ] AC2: Then tab hiện đúng số đếm từng trạng thái.
- [ ] AC3: Ảnh hồ sơ không cache đĩa, dùng presigned URL (F5).

**Test bắt buộc:** render danh sách với MSW (có/không ảnh, có cảnh báo); cập nhật Playwright duyệt eKYC.

**File dự kiến:** `apps/admin/src/features/kyc/**`, `apps/admin/e2e/**`.

**Contract / Event:** Số đếm từ `GET /admin/dashboard` (BE-S8-01). Nếu danh sách chưa trả ảnh đại diện/tuổi → ghi vào
"Việc phát sinh đề xuất", không tự đổi BE.

**Ghi chú:** —

---

### FE-S7-08 · Hoàn thiện chất lượng hiển thị mobile

| Module | Lớp | Ưu tiên | Ước lượng | Phụ thuộc | Song song với | Trạng thái |
|---|---|---|---|---|---|---|
| mobile | presentation | P2 | 2d | FE-S6 | FE-S7-01, FE-S7-02, FE-S7-03, FE-S7-06 | DONE |

**Mục tiêu:** App chỉ dùng vòng xoay khi tải, chưa giới hạn phóng chữ, chưa khoá giao diện sáng, chưa có phản hồi rung.
Đồng thời xác nhận lại review bằng ảnh chụp trên máy thật (review 2026-12-01 chưa xem được mobile trực tiếp).

**Phạm vi**
- Trong: component skeleton trong `ui-mobile`, dùng cho thẻ gợi ý, hộp thư, chat, danh sách lịch hẹn; khoá giao diện sáng
  (`userInterfaceStyle: light`) cho tới khi có dark mode; giới hạn `maxFontSizeMultiplier` cho tiêu đề/đếm ngược và kiểm
  tra màn chính ở cỡ chữ hệ thống lớn nhất; rung nhẹ (`expo-haptics`) khi đồng ý kết nối, gửi tin, check-in; rà nhãn
  trình đọc màn hình cho các nút chỉ có icon; ảnh chụp 14 màn so với `design/stitch/*` đính kèm báo cáo.
- Ngoài: Dark mode đầy đủ.

**Tiêu chí nghiệm thu**
- [ ] AC1: Các màn danh sách/hồ sơ hiện skeleton khi tải lần đầu, không còn vòng xoay giữa màn trống.
- [ ] AC2: Ở cỡ chữ hệ thống lớn nhất, màn gợi ý, chat, lịch hẹn không bị chữ tràn/che nút.
- [ ] AC3: Máy bật dark mode vẫn hiển thị giao diện sáng đúng màu.
- [ ] AC4: Mọi nút chỉ có icon có `accessibilityLabel`.

**Test bắt buộc:** render skeleton trong trạng thái loading; test có nhãn cho nút icon; ảnh chụp trên emulator/máy thật.

**File dự kiến:** `packages/ui-mobile/src/**`, `apps/mobile/src/features/**`, `apps/mobile/app.config.ts`,
`apps/mobile/package.json` (thêm `expo-haptics`).

**Contract / Event:** Không có.

**Ghi chú:** Cần emulator/simulator hoặc bật Device hub để chụp màn hình.
