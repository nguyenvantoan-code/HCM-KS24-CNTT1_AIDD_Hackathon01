# FitSlot Booking – Project Rules & Agent Conventions

## 1. System & Environment Constraints
- **System Date (`TODAY`):** Always read from `fitslot.today` (`FITSLOT_TODAY` in `.env`, default `2026-12-22`). Never use `LocalDate.now()` or hardcode dates.
- **Database:** MySQL 8 (`fitslot_db`), managed via Spring Data JPA (`spring.jpa.hibernate.ddl-auto=update`). Any new table (e.g., reschedule history) MUST be defined as a JPA `@Entity` so it is automatically created when `database/init.sql` resets the database. Do NOT require manual SQL execution outside `init.sql`.
- **Forbidden Edits:**
  - Never modify `fitslot-booking/.env` or commit it to Git.
  - Never modify `sample-agent.diff`.
  - Never hardcode sample IDs, trainer IDs, dates, or prices from `init.sql` (grading runs against a different dataset with the same schema).

## 2. API & Error Handling Standards
- **Error Response Format:** All `4xx` errors MUST return JSON `{ "error": "<clear message>" }` via `GlobalExceptionHandler` and `ApiException`.
- **HTTP Status Codes:**
  - `400 Bad Request`: Missing, malformed, or invalid input (invalid enum, bad date/time format, time out of `[06:00, 22:00]`, minute not `00`/`30`, `newDate <= TODAY`, `newDate > sessionDate + 7 days`, `newDate` & `newStartTime` identical to current booking, invalid `cancelledBy`, missing/invalid `month`).
  - `404 Not Found`: Booking ID does not exist.
  - `409 Conflict`: Business rule or state violation (acting on `CHECKED_IN` or `CANCELLED` booking, check-in on wrong date, reschedule on `sessionDate <= TODAY`, reschedule count >= 2, trainer time overlap).

## 3. Financial & Time Rules
- **Currency:** Integer VND (`int`).
- **Rounding to Nearest 1,000 VND:**
  - Remainder `>= 500` rounds up (`((amount + 500) / 1000) * 1000` for non-negative integers).
  - Remainder `< 500` truncates down (e.g., `18,500 -> 19,000`; `37,000 -> 37,000`).
- **Operating Hours & Overlap:**
  - Gym hours: `06:00` to `22:00`. `startTime` minute must be `00` or `30`. `endTime = startTime + trainer.sessionMinutes` must be `<= 22:00`.
  - Overlap check applies ONLY to `BOOKED` and `CHECKED_IN` bookings of the same trainer on the same date (`CANCELLED` bookings do not hold slots).
  - Back-to-back sessions (`endA == startB` or `endB == startA`, e.g., `09:00` end and `09:00` start) do NOT overlap.

## 4. Code & Git Hygiene
- All new classes, methods, fields, tables, and columns MUST have meaningful English names.
- Preserve existing working features (`GET /api/trainers`, `POST /api/bookings`, status filtering, trainer overlap check).
- Never commit `.env`, `backend/build/`, `backend/.gradle/`, or `frontend/node_modules/`.
- Verify changes by running real API calls (`curl.exe`), checking MySQL state, building frontend (`npm run build`), and testing in the browser.
