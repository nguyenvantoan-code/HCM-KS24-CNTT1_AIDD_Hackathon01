# FitSlot Booking – Functional & Technical Specification

## 1. Scope & Out of Scope
### In Scope
- Fix booking list sorting and add class category filtering + check-in (`4.1`).
- Implement session rescheduling with tiered fees and persistent MySQL history (`4.2`).
- Implement session cancellation with time-based penalties, self-decided absentee rule, and monthly revenue report (`4.3`).
- Update React frontend (`frontend/src/`) to support all new features without breaking existing booking creation or status filtering.

### Out of Scope
- Authentication, user accounts, or role-based access control.
- Modifying `POST /api/bookings` business rules (except ensuring it remains compatible).
- Changing trainer, member name, or session price during rescheduling.
- Editing `sample-agent.diff`, `.env`, or `database/init.sql`.

---

## 2. Feature 4.1: List Ordering, Category Filter & Check-in
### 2.1. `GET /api/bookings`
- **Query params:** `status` (optional: `BOOKED`, `CHECKED_IN`, `CANCELLED`), `category` (optional: `YOGA`, `BOXING`, `FITNESS`). Both filters can be combined.
- **Validation:** Invalid `status` or invalid `category` → `400 { "error": "..." }`.
- **Sorting (always applied, with or without filters):**
  1. `sessionDate` ASC
  2. `startTime` ASC
  3. `id` ASC
- **Frontend:** Add category dropdown (`All`, `YOGA`, `BOXING`, `FITNESS`) alongside existing status filter.

### 2.2. `POST /api/bookings/{id}/check-in`
- **Rules:**
  - Booking not found → `404`.
  - `status != BOOKED` → `409`.
  - `sessionDate != TODAY` → `409`.
  - Valid → update `status = CHECKED_IN`, return `200 { "booking": ... }`.
- **Frontend:** Add **Check-in** button on booking rows (enabled/visible for `BOOKED` sessions).

---

## 3. Feature 4.2: Rescheduling & History
### 3.1. Database Table (`reschedule_histories`)
JPA entity `RescheduleHistory` storing:
- `id` (PK)
- `booking_id` (FK → `bookings.id`)
- `old_date`, `old_start_time`
- `new_date`, `new_start_time`
- `fee` (int, VND)
- `rescheduled_date` (DATE, set to `TODAY`)

### 3.2. `POST /api/bookings/{id}/reschedule`
- **Request body:** `{ "newDate": "YYYY-MM-DD", "newStartTime": "HH:mm" }`
- **Validation & Edge Cases:**
  - Booking not found → `404`.
  - `status != BOOKED` (`CHECKED_IN` or `CANCELLED`) → `409`.
  - `currentSessionDate <= TODAY` (today or past session) → `409`.
  - `rescheduleCount >= 2` → `409`.
  - `newDate` invalid format/non-existent date, or `newDate <= TODAY`, or `newDate > currentSessionDate.plusDays(7)` → `400`.
  - `newStartTime` invalid `HH:mm`, minute not in `{00, 30}`, `< 06:00`, or `newStartTime + trainer.sessionMinutes > 22:00` → `400`.
  - `newDate == currentSessionDate` AND `newStartTime == currentStartTime` → `400`.
  - Trainer overlap with any other `BOOKED` or `CHECKED_IN` booking of the same trainer on `newDate` (excluding current booking ID; back-to-back `end == start` allowed) → `409`.
- **Fee Calculation (based on `newStartTime` and `booking.price`, rounded to nearest 1,000 VND):**
  - `newStartTime < 12:00`: `10%`
  - `12:00 <= newStartTime < 17:00`: `20%`
  - `newStartTime >= 17:00`: `30%`
- **Update & Response:**
  - Update `sessionDate = newDate`, `startTime = newStartTime`, `rescheduleCount += 1`, `rescheduleFee += fee`.
  - Insert record into `reschedule_histories`.
  - Return `200 { "booking": ..., "fee": <int>, "history": [...] }`.
- **History Endpoint:** `GET /api/bookings/{id}/reschedule-history` (404 if booking not found) → `200 { "history": [...] }`.
- **Frontend:** Add **Đổi lịch** button/modal and **Lịch sử đổi lịch** viewer per booking (persists across page reload).

---

## 4. Feature 4.3: Cancellation, Absentee Rule & Monthly Report
### 4.1. `POST /api/bookings/{id}/cancel`
- **Request body:** `{ "cancelledBy": "MEMBER" | "GYM" }`
- **Validation & Edge Cases:**
  - Booking not found → `404`.
  - `status != BOOKED` → `409`.
  - `cancelledBy` missing or not `MEMBER`/`GYM` → `400`.
- **Fee & Refund Calculation:**
  - Let `daysBefore = ChronoUnit.DAYS.between(TODAY, sessionDate)`.
  - If `cancelledBy == GYM`:
    - `cancelFee = 0`
    - `refundAmount = booking.price + booking.rescheduleFee`
  - If `cancelledBy == MEMBER`:
    - `daysBefore >= 3`: `cancelFee = 0`
    - `daysBefore == 1 || daysBefore == 2`: `cancelFee = roundTo1000(booking.price * 30 / 100)`
    - `daysBefore == 0` (same day): `cancelFee = roundTo1000(booking.price * 50 / 100)`
    - `daysBefore < 0` (absentee / past session – see Section 4.2): `cancelFee = booking.price` (100% penalty)
    - `refundAmount = booking.price - cancelFee` (previously paid `rescheduleFee` is NOT refunded).
- **Update & Response:**
  - Set `status = CANCELLED`, `cancelFee`, `refundAmount`, `cancelledBy`, `cancelledDate = TODAY`.
  - Return `200 { "booking": ... }`.

### 4.2. Self-Decided Business Rule: Absentee Member (`sessionDate < TODAY` and `status == BOOKED`)
- **Question:** How should the system handle a past session (`sessionDate < TODAY`) that is still `BOOKED` (member never checked in, e.g., booking `#14` on `2026-12-19`)?
- **Decision:** Keep check-in (`409`) and reschedule (`409`) blocked for past sessions. Handle absentee sessions through **Cancel (`POST /api/bookings/{id}/cancel`)**:
  - When `cancelledBy = MEMBER` and `sessionDate < TODAY` (`daysBefore < 0`), charge **100% penalty** (`cancelFee = booking.price`, `refundAmount = 0`) and set `status = CANCELLED`, `cancelledDate = TODAY`.
  - When `cancelledBy = GYM`, apply the standard gym cancellation rule (`cancelFee = 0`, `refundAmount = price + rescheduleFee`).
- **Rationale:**
  1. Reuses existing `BookingStatus` (`BOOKED`, `CHECKED_IN`, `CANCELLED`) without introducing an extra enum state that would complicate monthly report definitions.
  2. Fair business logic: a member who misses a session without prior notice forfeits 100% of the session fee.
  3. Allows the receptionist to close out stale `BOOKED` sessions so their revenue is accurately reflected in the monthly report.
- **Verification Case:** Cancelling booking `#14` (`sessionDate = 2026-12-19 < 2026-12-22`, `price = 250000`, `status = BOOKED`) with `cancelledBy = "MEMBER"` transitions it to `CANCELLED` with `cancelFee = 250000`, `refundAmount = 0`, `cancelledDate = "2026-12-22"`.

### 4.3. `GET /api/reports/monthly?month=YYYY-MM`
- **Validation:** Missing or invalid `YYYY-MM` (e.g., `2026-13`, `2026-1`, `abc`) → `400`.
- **Logic:**
  - Filter bookings where `sessionDate` falls in `month`.
  - Group by all 3 categories (`YOGA`, `BOXING`, `FITNESS`), returning `0` for categories with no matching bookings.
  - For each category:
    - `checkedInCount`: count of `CHECKED_IN` bookings.
    - `cancelledCount`: count of `CANCELLED` bookings.
    - `revenue`: sum of `(price + rescheduleFee - refundAmount)` for `CHECKED_IN` and `CANCELLED` bookings only (`BOOKED` is excluded).
- **Frontend:** Add **Huỷ buổi** button/modal and **Báo cáo tháng** section/view.
