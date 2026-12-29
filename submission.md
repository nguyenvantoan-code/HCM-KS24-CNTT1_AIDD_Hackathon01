# PHIẾU NỘP BÀI – HACKATHON 01

- **Mã đề:** 03
- **Họ và tên:Nguyễn Văn Toàn
- **Lớp:CNTT1
- **Link repository GitHub:https://github.com/nguyenvantoan-code/HCM-KS24-CNTT1_AIDD_Hackathon01
- **Hệ điều hành:** Windows
- **Phiên bản Java, Node.js:** Java 17 (`graalvm-jdk-17.0.12`), Node.js `v22.18.0`

---

## 1. Tài liệu chuẩn bị trước khi giao việc cho agent (mục 4.5)

Ghi đường dẫn các tệp quy ước dự án, đặc tả và kế hoạch trong repository (giảng viên chấm trực tiếp trên các tệp này). Ghi rõ tệp và mục chứa quyết định của bạn về trường hợp học viên vắng mặt (mục 4.3):

```text
- Quy ước dự án: `AGENTS.md`
- Tài liệu đặc tả: `docs/spec.md`
- Kế hoạch triển khai: `docs/plan.md`
- Quyết định về trường hợp học viên vắng mặt (mục 4.3): xem mục `4.2. Self-Decided Business Rule: Absentee Member` trong `docs/spec.md` (giữ nguyên chặn check-in/đổi lịch với lỗi 409, xử lý bằng thao tác Huỷ buổi với `cancelledBy = MEMBER`, phạt 100% giá buổi, hoàn 0đ, chuyển sang `CANCELLED` để tính vào báo cáo tháng).
```

---

## 2. Bằng chứng chạy thật – mục 4.1 (Thứ tự danh sách, lọc theo loại lớp, check-in)

Ghi đầu vào và kết quả chạy thật: ca thành công và ca lỗi (VD: thứ tự danh sách sau khi sửa, lọc loại lớp, loại sai, check-in đúng ngày, check-in khác ngày, check-in buổi không tồn tại).

```shell
curl.exe -s "http://localhost:8080/api/bookings"
curl.exe -s "http://localhost:8080/api/bookings?category=YOGA&status=BOOKED"
curl.exe -s "http://localhost:8080/api/bookings?category=SWIM"
curl.exe -s -X POST "http://localhost:8080/api/bookings/1/check-in"
curl.exe -s -X POST "http://localhost:8080/api/bookings/1/check-in"
curl.exe -s -X POST "http://localhost:8080/api/bookings/2/check-in"
curl.exe -s -X POST "http://localhost:8080/api/bookings/999/check-in"
```

```text
ORDER_TOP4: 18:2026-11-12:08:00:YOGA, 17:2026-11-20:18:00:FITNESS, 16:2026-11-28:09:00:BOXING, 22:2026-12-05:19:30:FITNESS
FILTER_YOGA_BOOKED: 1:2026-12-22:07:00:YOGA:BOOKED, 8:2026-12-25:19:00:YOGA:BOOKED, 9:2026-12-27:08:00:YOGA:BOOKED, 21:2026-12-30:12:00:YOGA:BOOKED
INVALID_CAT: {"error":"Invalid category filter"} [HTTP 400]
CHECKIN_1_OK: {"booking":{"id":1,...,"sessionDate":"2026-12-22","startTime":"07:00","status":"CHECKED_IN",...}} [HTTP 200]
CHECKIN_1_AGAIN: {"error":"Only BOOKED sessions can be checked in"} [HTTP 409]
CHECKIN_2_WRONG_DATE: {"error":"Check-in is only allowed on the session date"} [HTTP 409]
CHECKIN_999_NOT_FOUND: {"error":"Booking not found"} [HTTP 404]
```

---

## 3. Bằng chứng chạy thật – mục 4.2 (Đổi lịch và lịch sử)

Ghi các ca: đổi sang từng khung giờ (có ca làm tròn phí), trùng giờ HLV, buổi nối tiếp đúng giờ kết thúc, đổi lần 3, ngày hoặc giờ mới sai, buổi hôm nay, xem lịch sử.

```shell
curl.exe -s -X POST "http://localhost:8080/api/bookings/8/reschedule" -H "Content-Type: application/json" -d "{\"newDate\":\"2026-12-26\",\"newStartTime\":\"07:00\"}"
curl.exe -s -X POST "http://localhost:8080/api/bookings/8/reschedule" -H "Content-Type: application/json" -d "{\"newDate\":\"2026-12-26\",\"newStartTime\":\"12:00\"}"
curl.exe -s -X POST "http://localhost:8080/api/bookings/7/reschedule" -H "Content-Type: application/json" -d "{\"newDate\":\"2026-12-26\",\"newStartTime\":\"17:00\"}"
curl.exe -s -X POST "http://localhost:8080/api/bookings/5/reschedule" -H "Content-Type: application/json" -d "{\"newDate\":\"2026-12-23\",\"newStartTime\":\"10:00\"}"
curl.exe -s -X POST "http://localhost:8080/api/bookings/5/reschedule" -H "Content-Type: application/json" -d "{\"newDate\":\"2026-12-23\",\"newStartTime\":\"10:30\"}"
curl.exe -s -X POST "http://localhost:8080/api/bookings/9/reschedule" -H "Content-Type: application/json" -d "{\"newDate\":\"2026-12-28\",\"newStartTime\":\"10:00\"}"
curl.exe -s -X POST "http://localhost:8080/api/bookings/3/reschedule" -H "Content-Type: application/json" -d "{\"newDate\":\"2026-12-25\",\"newStartTime\":\"10:00\"}"
curl.exe -s -X POST "http://localhost:8080/api/bookings/2/reschedule" -H "Content-Type: application/json" -d "{\"newDate\":\"2026-12-22\",\"newStartTime\":\"10:00\"}"
curl.exe -s -X POST "http://localhost:8080/api/bookings/2/reschedule" -H "Content-Type: application/json" -d "{\"newDate\":\"2026-12-25\",\"newStartTime\":\"21:30\"}"
curl.exe -s "http://localhost:8080/api/bookings/8/reschedule-history"
```

```text
RESCHED_8_10PCT_ROUND: {"booking":{"id":8,...,"sessionDate":"2026-12-26","startTime":"07:00","rescheduleCount":1,"rescheduleFee":19000,...},"fee":19000} [HTTP 200]
RESCHED_8_20PCT: {"booking":{"id":8,...,"sessionDate":"2026-12-26","startTime":"12:00","rescheduleCount":2,"rescheduleFee":56000,...},"fee":37000} [HTTP 200]
RESCHED_7_30PCT_ROUND: {"booking":{"id":7,...,"sessionDate":"2026-12-26","startTime":"17:00","rescheduleCount":1,"rescheduleFee":53000,...},"fee":53000} [HTTP 200]
RESCHED_5_OVERLAP: {"error":"The trainer already has a session at the new time"} [HTTP 409]
RESCHED_5_BACKTOBACK: {"booking":{"id":5,...,"sessionDate":"2026-12-23","startTime":"10:30","endTime":"12:00","rescheduleCount":1,"rescheduleFee":22000},"fee":22000} [HTTP 200]
RESCHED_9_3RD_TIME: {"error":"Maximum reschedule limit (2) reached"} [HTTP 409]
RESCHED_3_TODAY: {"error":"Reschedule must be at least 1 day before the session"} [HTTP 409]
RESCHED_2_BAD_DATE: {"error":"newDate must be after today"} [HTTP 400]
RESCHED_2_BAD_TIME: {"error":"The session must start at 06:00 or later and end by 22:00"} [HTTP 400]
HISTORY_8: {"history":[{"id":1,"bookingId":8,"oldDate":"2026-12-25","oldStartTime":"19:00","newDate":"2026-12-26","newStartTime":"07:00","fee":19000,"rescheduledDate":"2026-12-22"},{"id":2,"bookingId":8,"oldDate":"2026-12-26","oldStartTime":"07:00","newDate":"2026-12-26","newStartTime":"12:00","fee":37000,"rescheduledDate":"2026-12-22"}]} [HTTP 200]
```

---

## 4. Bằng chứng chạy thật – mục 4.3 (Huỷ buổi và báo cáo)

Ghi các ca: MEMBER huỷ báo trước 1–2 ngày, huỷ đúng ngày tập, báo trước từ 3 ngày, GYM huỷ buổi đã đổi lịch, bên huỷ sai, huỷ buổi đã check-in, học viên vắng mặt (theo quyết định của bạn), báo cáo một tháng, báo cáo sai tham số.

```shell
curl.exe -s -X POST "http://localhost:8080/api/bookings/4/cancel" -H "Content-Type: application/json" -d "{\"cancelledBy\":\"MEMBER\"}"
curl.exe -s -X POST "http://localhost:8080/api/bookings/3/cancel" -H "Content-Type: application/json" -d "{\"cancelledBy\":\"MEMBER\"}"
curl.exe -s -X POST "http://localhost:8080/api/bookings/19/cancel" -H "Content-Type: application/json" -d "{\"cancelledBy\":\"MEMBER\"}"
curl.exe -s -X POST "http://localhost:8080/api/bookings/9/cancel" -H "Content-Type: application/json" -d "{\"cancelledBy\":\"GYM\"}"
curl.exe -s -X POST "http://localhost:8080/api/bookings/2/cancel" -H "Content-Type: application/json" -d "{\"cancelledBy\":\"COACH\"}"
curl.exe -s -X POST "http://localhost:8080/api/bookings/11/cancel" -H "Content-Type: application/json" -d "{\"cancelledBy\":\"MEMBER\"}"
curl.exe -s -X POST "http://localhost:8080/api/bookings/3/check-in"
curl.exe -s -X POST "http://localhost:8080/api/bookings/14/cancel" -H "Content-Type: application/json" -d "{\"cancelledBy\":\"MEMBER\"}"
curl.exe -s "http://localhost:8080/api/reports/monthly?month=2026-12"
curl.exe -s "http://localhost:8080/api/reports/monthly?month=2026-13"
```

```text
CANCEL_4_MEMBER_1DAY: {"booking":{"id":4,"status":"CANCELLED","cancelFee":66000,"refundAmount":154000,"cancelledBy":"MEMBER","cancelledDate":"2026-12-22",...}} [HTTP 200]
CANCEL_3_MEMBER_SAMEDAY: {"booking":{"id":3,"status":"CANCELLED","cancelFee":150000,"refundAmount":150000,"cancelledBy":"MEMBER","cancelledDate":"2026-12-22",...}} [HTTP 200]
CANCEL_19_MEMBER_3PLUS: {"booking":{"id":19,"status":"CANCELLED","cancelFee":0,"refundAmount":250000,"cancelledBy":"MEMBER","cancelledDate":"2026-12-22",...}} [HTTP 200]
CANCEL_9_GYM_RESCHED: {"booking":{"id":9,"status":"CANCELLED","rescheduleFee":45000,"cancelFee":0,"refundAmount":195000,"cancelledBy":"GYM","cancelledDate":"2026-12-22",...}} [HTTP 200]
CANCEL_2_BAD_BY: {"error":"cancelledBy must be MEMBER or GYM"} [HTTP 400]
CANCEL_11_CHECKED_IN: {"error":"Only BOOKED sessions can be cancelled"} [HTTP 409]
CHECKIN_CANCELLED_3: {"error":"Only BOOKED sessions can be checked in"} [HTTP 409]
CANCEL_14_ABSENTEE: {"booking":{"id":14,"sessionDate":"2026-12-19","status":"CANCELLED","cancelFee":250000,"refundAmount":0,"cancelledBy":"MEMBER","cancelledDate":"2026-12-22",...}} [HTTP 200]
REPORT_2026_12: {"categories":[{"checkedInCount":2,"cancelledCount":2,"category":"YOGA","revenue":415000},{"checkedInCount":0,"cancelledCount":3,"category":"BOXING","revenue":316000},{"checkedInCount":3,"cancelledCount":3,"category":"FITNESS","revenue":960000}],"month":"2026-12"} [HTTP 200]
REPORT_BAD_MONTH: {"error":"month is not a valid year-month"} [HTTP 400]
```

---

## 5. Phản biện mã agent – mục 4.4 (`sample-agent.diff`)

| STT | Đoạn mã lỗi | Hậu quả khi chạy thật (ví dụ bằng dữ liệu mẫu) | Cách sửa đúng |
|---|---|---|---|
| 1 | Trong `BookingService.checkInBooking`: `Booking booking = bookingRepository.findById(bookingId).orElse(null); if (booking == null \|\| booking.getStatus() != BookingStatus.BOOKED) { throw new ApiException(HttpStatus.CONFLICT, ...); }` | Gộp chung trường hợp không tìm thấy với sai trạng thái nên khi check-in buổi không tồn tại sẽ trả về mã `409 Conflict` thay vì `404 Not Found`. **Ví dụ:** `POST /api/bookings/999/check-in` (ID `999` không có trong 22 buổi mẫu) trả về `409` thay vì `404`. | Dùng `findBooking(bookingId)` (hoặc `.orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Booking not found"))`) để trả `404` trước, sau đó mới kiểm tra `booking.getStatus() != BookingStatus.BOOKED` để trả `409`. |
| 2 | Trong `BookingService.rescheduleBooking`: `bookingRepository.findByTrainerIdAndSessionDate(trainer.getId(), newDate).stream()...` | Truy vấn mọi buổi của HLV trong ngày mới kể cả buổi đã `CANCELLED`, dẫn đến chặn nhầm lịch trống dù buổi `CANCELLED` không giữ giờ. **Ví dụ:** Đổi buổi `#7` (HLV `#6` Dang Mai Linh, ngày `2026-12-28 07:00`) sang `2026-12-26 18:00` bị báo lỗi `409` trùng giờ với buổi `#6` (HLV `#6`, `2026-12-26 18:00`) mặc dù buổi `#6` đang ở trạng thái `CANCELLED`. | Dùng `bookingRepository.findByTrainerIdAndSessionDateAndStatusIn(trainer.getId(), newDate, ACTIVE_STATUSES)` để chỉ kiểm tra trùng với các buổi `BOOKED` và `CHECKED_IN`. |
| 3 | Trong `BookingService.rescheduleBooking`: `int fee = Math.round(booking.getPrice() * percent / 100 / 1000) * 1000;` | Các toán hạng đều là `int` nên phép chia số nguyên `/ 1000` cắt bỏ phần lẻ trước khi `Math.round` chạy, làm sai quy tắc làm tròn lên khi phần lẻ `>= 500` đồng. **Ví dụ:** Đổi buổi `#8` (giá `185.000`, `BOOKED`) sang `07:00` (`10%`): `185000 * 10 / 100 = 18500`, chia nguyên `18500 / 1000 = 18`, trả về phí `18.000` đồng thay vì `19.000` đồng. | Dùng phép tính số thực hoặc cộng nửa bước trước khi chia nguyên: `((booking.getPrice() * percent / 100) + 500) / 1000 * 1000` (hoặc `(int) Math.round((booking.getPrice() * percent / 100.0) / 1000.0) * 1000`). |

---

## 6. Git, phạm vi sửa và build (mục 4.5)

Dán kết quả `git log --oneline`, `git diff --stat <commit đầu> HEAD`, `git status` và `npm run build` (trong `frontend/`). Ghi 1–2 câu nhận xét: có tệp nào bị sửa ngoài phạm vi không.

```text
git log --oneline:
14dfdd2 feat(4.2,4.3): add reschedule with history, cancellation, absentee rule and monthly report
6bd5527 feat(4.1): fix booking ordering, add category filter and check-in
509e4a7 docs: add project rules, spec, plan and review sample-agent.diff
339350b chore: initial starter-kit

git diff --stat 339350b HEAD:
 AGENTS.md                                          |  32 +++
 docs/plan.md                                       |  47 +++++
 docs/spec.md                                       | 114 ++++++++++
 .../com/fitslot/controller/BookingController.java  |  36 +++-
 .../com/fitslot/controller/ReportController.java   |  23 ++
 .../java/com/fitslot/dto/CancelBookingRequest.java |   8 +
 .../com/fitslot/dto/RescheduleBookingRequest.java  |  12 ++
 .../java/com/fitslot/model/RescheduleHistory.java  |  61 ++++++
 .../com/fitslot/repository/BookingRepository.java  |   2 +-
 .../repository/RescheduleHistoryRepository.java    |   9 +
 .../java/com/fitslot/service/BookingService.java   | 207 +++++++++++++++++-
 fitslot-booking/frontend/src/App.jsx               | 233 ++++++++++++++++++++-
 fitslot-booking/frontend/src/api/bookingsApi.js    |  41 +++-
 submission.md                                      |  81 +++++--
 14 files changed, 882 insertions(+), 24 deletions(-)

npm run build (frontend/):
vite v5.4.21 building for production...
✓ 32 modules transformed.
dist/index.html                   0.41 kB │ gzip:  0.28 kB
dist/assets/index-D5ARogeF.css    0.97 kB │ gzip:  0.47 kB
dist/assets/index-s6LN3grF.js   152.06 kB │ gzip: 48.61 kB
✓ built in 465ms

git status:
On branch main
nothing to commit, working tree clean (không có .env, build/, .gradle/, node_modules/).

Nhận xét phạm vi sửa: Tất cả thay đổi chỉ nằm trong tài liệu chuẩn bị (AGENTS.md, docs/spec.md, docs/plan.md), submission.md và các tệp nguồn Backend/Frontend phục vụ 4.1–4.3. Không có tệp nào bị sửa ngoài phạm vi (sample-agent.diff, .env, database/init.sql giữ nguyên).
```
