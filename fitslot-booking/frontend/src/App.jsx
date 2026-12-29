import { useEffect, useState } from "react";
import {
  cancelBooking,
  checkInBooking,
  createBooking,
  fetchBookings,
  fetchHealth,
  fetchMonthlyReport,
  fetchRescheduleHistory,
  fetchTrainers,
  rescheduleBooking,
} from "./api/bookingsApi";

const INITIAL_FORM = {
  trainerId: "1",
  memberName: "",
  sessionDate: "2026-12-24",
  startTime: "09:00",
};

const STATUS_LABELS = {
  BOOKED: "Đã đặt",
  CHECKED_IN: "Đã đến tập",
  CANCELLED: "Đã huỷ",
};

const CATEGORY_LABELS = {
  YOGA: "Yoga",
  BOXING: "Boxing",
  FITNESS: "Thể hình",
};

const money = (value) => `${Number(value || 0).toLocaleString("vi-VN")} VND`;

export default function App() {
  const [today, setToday] = useState("...");
  const [trainers, setTrainers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [filters, setFilters] = useState({ status: "", category: "" });
  const [banner, setBanner] = useState(null);
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [rescheduleForm, setRescheduleForm] = useState({ newDate: "", newStartTime: "" });
  const [historyModal, setHistoryModal] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelledBy, setCancelledBy] = useState("MEMBER");
  const [reportMonth, setReportMonth] = useState("2026-12");
  const [reportData, setReportData] = useState(null);

  async function refreshList(nextFilters = filters) {
    try {
      const [healthData, bookingsData] = await Promise.all([fetchHealth(), fetchBookings(nextFilters)]);
      setToday(healthData.today);
      setBookings(bookingsData.bookings);
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  useEffect(() => {
    refreshList();
    fetchTrainers()
      .then((data) => setTrainers(data.trainers))
      .catch((err) => setBanner({ type: "err", text: err.message }));
    loadReport("2026-12");
  }, []);

  async function loadReport(month = reportMonth, showNotice = false) {
    try {
      const data = await fetchMonthlyReport(month);
      setReportData(data);
      if (showNotice) {
        setBanner({ type: "ok", text: `Đã tải báo cáo tháng ${month}` });
      }
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  async function handleCreate(event) {
    event.preventDefault();
    try {
      const data = await createBooking({ ...form, trainerId: Number(form.trainerId) });
      setBanner({ type: "ok", text: `Đã đặt buổi #${data.booking.id}` });
      setForm(INITIAL_FORM);
      await refreshList();
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  function changeFilter(field, value) {
    const next = { ...filters, [field]: value };
    setFilters(next);
    refreshList(next);
  }

  async function handleCheckIn(bookingId) {
    try {
      await checkInBooking(bookingId);
      setBanner({ type: "ok", text: `Đã check-in buổi #${bookingId}` });
      await refreshList();
      await loadReport();
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  function openReschedule(booking) {
    setRescheduleTarget(booking);
    setRescheduleForm({ newDate: booking.sessionDate, newStartTime: booking.startTime });
  }

  async function handleRescheduleSubmit(event) {
    event.preventDefault();
    if (!rescheduleTarget) return;
    try {
      const data = await rescheduleBooking(rescheduleTarget.id, rescheduleForm);
      setBanner({
        type: "ok",
        text: `Đã đổi lịch buổi #${rescheduleTarget.id} (phí lần này: ${money(data.fee)})`,
      });
      setRescheduleTarget(null);
      await refreshList();
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  async function handleViewHistory(booking) {
    try {
      const data = await fetchRescheduleHistory(booking.id);
      setHistoryModal({ booking, history: data.history || [] });
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  async function handleCancelSubmit(event) {
    event.preventDefault();
    if (!cancelTarget) return;
    try {
      const data = await cancelBooking(cancelTarget.id, cancelledBy);
      setBanner({
        type: "ok",
        text: `Đã huỷ buổi #${cancelTarget.id} (phạt: ${money(data.booking.cancelFee)}, hoàn: ${money(data.booking.refundAmount)})`,
      });
      setCancelTarget(null);
      await refreshList();
      await loadReport();
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  return (
    <div>
      <h1>FitSlot</h1>
      <div className="meta">Quản lý đặt buổi tập với huấn luyện viên · Ngày hệ thống: {today}</div>

      {banner && <div className={`banner ${banner.type}`}>{banner.text}</div>}

      <div className="card">
        <h3>Đặt buổi tập</h3>
        <form className="form-grid" onSubmit={handleCreate}>
          <select value={form.trainerId} onChange={(e) => setForm({ ...form, trainerId: e.target.value })}>
            {trainers.map((trainer) => (
              <option key={trainer.id} value={trainer.id}>
                {trainer.name} - {CATEGORY_LABELS[trainer.category]} ({money(trainer.sessionPrice)}, {trainer.sessionMinutes} phút)
              </option>
            ))}
          </select>
          <input
            placeholder="Tên học viên"
            value={form.memberName}
            onChange={(e) => setForm({ ...form, memberName: e.target.value })}
          />
          <span />
          <label>
            Ngày tập <input type="date" value={form.sessionDate} onChange={(e) => setForm({ ...form, sessionDate: e.target.value })} />
          </label>
          <label>
            Giờ bắt đầu <input type="time" step="1800" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
          </label>
          <button type="submit">Đặt buổi</button>
        </form>
      </div>

      <div className="card">
        <div className="filter-row">
          <select value={filters.status} onChange={(e) => changeFilter("status", e.target.value)}>
            <option value="">Tất cả trạng thái</option>
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <select value={filters.category} onChange={(e) => changeFilter("category", e.target.value)}>
            <option value="">Tất cả loại lớp</option>
            {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>
        <table>
          <thead>
            <tr>
              <th>ID</th><th>Huấn luyện viên</th><th>Loại</th><th>Học viên</th><th>Ngày</th><th>Giờ</th><th>Giá buổi</th><th>Đổi lịch</th><th>Trạng thái</th><th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((booking) => (
              <tr key={booking.id}>
                <td>{booking.id}</td>
                <td>{booking.trainer?.name}</td>
                <td>{CATEGORY_LABELS[booking.trainer?.category]}</td>
                <td>{booking.memberName}</td>
                <td>{booking.sessionDate}</td>
                <td>{booking.startTime} - {booking.endTime}</td>
                <td>{money(booking.price)}</td>
                <td>
                  {booking.rescheduleCount > 0
                    ? `${booking.rescheduleCount} lần (${money(booking.rescheduleFee)})`
                    : "0"}
                </td>
                <td><span className={`badge ${booking.status}`}>{STATUS_LABELS[booking.status] || booking.status}</span></td>
                <td>
                  <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                    {booking.status === "BOOKED" && (
                      <>
                        <button type="button" className="sm" onClick={() => handleCheckIn(booking.id)}>
                          Check-in
                        </button>
                        <button type="button" className="sm secondary" onClick={() => openReschedule(booking)}>
                          Đổi lịch
                        </button>
                        <button type="button" className="sm danger" onClick={() => { setCancelTarget(booking); setCancelledBy("MEMBER"); }}>
                          Huỷ buổi
                        </button>
                      </>
                    )}
                    <button type="button" className="sm secondary" onClick={() => handleViewHistory(booking)}>
                      Lịch sử
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {rescheduleTarget && (
        <div className="modal-backdrop" onClick={() => setRescheduleTarget(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Đổi lịch buổi #{rescheduleTarget.id} ({rescheduleTarget.memberName})</h3>
              <button type="button" className="sm secondary" onClick={() => setRescheduleTarget(null)}>Đóng</button>
            </div>
            <form className="form-grid" onSubmit={handleRescheduleSubmit}>
              <label>
                Ngày mới{" "}
                <input
                  type="date"
                  value={rescheduleForm.newDate}
                  onChange={(e) => setRescheduleForm({ ...rescheduleForm, newDate: e.target.value })}
                />
              </label>
              <label>
                Giờ mới{" "}
                <input
                  type="time"
                  step="1800"
                  value={rescheduleForm.newStartTime}
                  onChange={(e) => setRescheduleForm({ ...rescheduleForm, newStartTime: e.target.value })}
                />
              </label>
              <div style={{ display: "flex", gap: "8px", alignItems: "end" }}>
                <button type="submit">Xác nhận đổi</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {historyModal && (
        <div className="modal-backdrop" onClick={() => setHistoryModal(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Lịch sử đổi lịch buổi #{historyModal.booking.id}</h3>
              <button type="button" className="sm secondary" onClick={() => setHistoryModal(null)}>Đóng</button>
            </div>
            {historyModal.history.length === 0 ? (
              <p>Chưa có lịch sử đổi lịch nào được ghi nhận trong hệ thống.</p>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Lần</th><th>Ngày cũ</th><th>Giờ cũ</th><th>Ngày mới</th><th>Giờ mới</th><th>Phí</th><th>Ngày thực hiện</th>
                  </tr>
                </thead>
                <tbody>
                  {historyModal.history.map((item, idx) => (
                    <tr key={item.id}>
                      <td>{idx + 1}</td>
                      <td>{item.oldDate}</td>
                      <td>{item.oldStartTime}</td>
                      <td>{item.newDate}</td>
                      <td>{item.newStartTime}</td>
                      <td>{money(item.fee)}</td>
                      <td>{item.rescheduledDate}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {cancelTarget && (
        <div className="modal-backdrop" onClick={() => setCancelTarget(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Huỷ buổi #{cancelTarget.id} ({cancelTarget.memberName} – {cancelTarget.sessionDate})</h3>
              <button type="button" className="sm secondary" onClick={() => setCancelTarget(null)}>Đóng</button>
            </div>
            <form className="form-grid" onSubmit={handleCancelSubmit}>
              <label style={{ gridColumn: "span 2" }}>
                Bên huỷ{" "}
                <select value={cancelledBy} onChange={(e) => setCancelledBy(e.target.value)}>
                  <option value="MEMBER">MEMBER (Học viên huỷ / vắng mặt)</option>
                  <option value="GYM">GYM (Phòng tập huỷ)</option>
                </select>
              </label>
              <div style={{ display: "flex", gap: "8px", alignItems: "end" }}>
                <button type="submit" className="danger">Xác nhận huỷ</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="card">
        <h3>Báo cáo doanh thu theo tháng</h3>
        <div className="filter-row" style={{ display: "flex", gap: "8px", alignItems: "center" }}>
          <input
            type="month"
            value={reportMonth}
            onChange={(e) => setReportMonth(e.target.value)}
          />
          <button type="button" onClick={() => loadReport(reportMonth, true)}>Xem báo cáo</button>
        </div>
        {reportData && (
          <table>
            <thead>
              <tr>
                <th>Loại lớp</th><th>Số buổi đã tập (CHECKED_IN)</th><th>Số buổi bị huỷ (CANCELLED)</th><th>Doanh thu</th>
              </tr>
            </thead>
            <tbody>
              {reportData.categories.map((row) => (
                <tr key={row.category}>
                  <td>{CATEGORY_LABELS[row.category] || row.category}</td>
                  <td>{row.checkedInCount}</td>
                  <td>{row.cancelledCount}</td>
                  <td>{money(row.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
