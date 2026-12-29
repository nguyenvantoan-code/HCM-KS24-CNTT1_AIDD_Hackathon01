# FitSlot Booking – Implementation Plan

## Step 1: Project Rules, Spec, Plan & Diff Review
- Create `AGENTS.md`, `docs/spec.md`, `docs/plan.md`.
- Review `sample-agent.diff` (read-only) and document the 3 business-rule bugs in `submission.md` Section 5.
- Update `submission.md` Section 1 with document paths and absentee rule location.
- **Verification:** Confirm all 3 docs exist, `sample-agent.diff` is unmodified (`git diff sample-agent.diff` empty).

## Step 2: Feature 4.1 – List Ordering, Category Filter & Check-in
- **Backend:**
  - Fix `BookingRepository` / `BookingService.listBookings` to sort by `sessionDate ASC, startTime ASC, id ASC`.
  - Add optional `category` filter (`YOGA`, `BOXING`, `FITNESS`) to `GET /api/bookings` with `400` on invalid value, combinable with `status`.
  - Add `POST /api/bookings/{id}/check-in` enforcing `404` (not found), `409` (`status != BOOKED` or `sessionDate != TODAY`).
- **Frontend:**
  - Add category filter dropdown and **Check-in** action button.
- **Verification:**
  - `curl.exe` tests: `GET /api/bookings` order (`#18` first), `GET /api/bookings?category=YOGA&status=BOOKED`, `GET /api/bookings?category=SWIM` (`400`), `POST /api/bookings/1/check-in` (`200`), `POST /api/bookings/2/check-in` (`409`), `POST /api/bookings/999/check-in` (`404`).
  - Browser check: filter & check-in persist after reload.
  - Record evidence in `submission.md` Section 2 & `git commit`.

## Step 3: Feature 4.2 – Rescheduling & History
- **Backend:**
  - Add `RescheduleHistory` JPA entity & repository (`reschedule_histories` table).
  - Add `POST /api/bookings/{id}/reschedule` and `GET /api/bookings/{id}/reschedule-history` with all validations, overlap check, fee tiers (`10%`, `20%`, `30%`), and 1,000 VND rounding.
- **Frontend:**
  - Add **Đổi lịch** modal/form and **Lịch sử đổi lịch** viewer.
- **Verification:**
  - `curl.exe` tests: reschedule `#8` to `07:00` (`10%` of `185,000` = `18,500` → `19,000`), `12:00` (`20%`), `17:00` (`30%`), back-to-back `#5` to `2026-12-23 10:30` (`200`), overlap `#5` to `2026-12-23 10:00` (`409`), 3rd reschedule on `#9` (`409`), today session `#3` (`409`), invalid date/time (`400`), history retrieval (`200`).
  - Browser check: reschedule & view history after page reload.
  - Record evidence in `submission.md` Section 3 & `git commit`.

## Step 4: Feature 4.3 – Cancellation, Absentee Rule & Monthly Report
- **Backend:**
  - Add `POST /api/bookings/{id}/cancel` with `MEMBER` (`0%`, `30%`, `50%`, `100%` absentee) and `GYM` (`0` fee, full refund including `rescheduleFee`) logic.
  - Add `GET /api/reports/monthly?month=YYYY-MM` returning all 3 categories (`YOGA`, `BOXING`, `FITNESS`).
- **Frontend:**
  - Add **Huỷ buổi** modal/action and **Báo cáo tháng** view.
- **Verification:**
  - `curl.exe` tests: `MEMBER` cancel `1-2` days before (`#4`), same day (`#3`), `>= 3` days (`#2`), `GYM` cancel rescheduled booking (`#9`: refund `195,000`), absentee `#14` (`cancelFee = 250,000`, `refundAmount = 0`), invalid `cancelledBy` (`400`), cancel `CHECKED_IN` (`409`), monthly report `2026-12` (`200`), invalid month (`400`).
  - Browser check: cancel & view monthly report.
  - Record evidence in `submission.md` Section 4 & `git commit`.

## Step 5: Full Integration Check, Clean Reset & Finalize
- Stop backend, reload `database/init.sql`, restart backend (`.\gradlew.bat bootRun`) to verify `RescheduleHistory` table auto-creates and all features work on fresh data.
- Run `npm run build` in `frontend/` and test end-to-end in browser (no console errors, existing `POST /api/bookings` works).
- Run `git log --oneline`, `git diff --stat <first-commit> HEAD`, `git status` and update `submission.md` Section 6.
- Commit and push to GitHub.
