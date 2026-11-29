import { useMemo, useState } from "react";
import {
  CalendarOff,
  Check,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Plus,
  RotateCcw,
} from "lucide-react";

const WEEKDAYS_SHORT = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const WEEKDAYS_FULL = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const HOURS = Array.from({ length: 14 }, (_, i) => i + 7); // 7:00 AM to 8:00 PM

function toDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function toMinutes(timeStr) {
  if (!timeStr) return -1;
  const [h, m] = timeStr.split(":").map(Number);
  return h * 60 + (m || 0);
}

function formatHourLabel(hour) {
  const period = hour >= 12 ? "PM" : "AM";
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:00 ${period}`;
}

export default function TutorScheduleCalendar({
  availability = [],
  sessions = [],
  incomingRequests = [],
  updatingRequest = null,
  onAcceptRequest,
  onQuickBreak,
  onQuickOpenSlot,
  onDayOff,
  dayOffBackups = {},
  onRestoreDayOff,
}) {
  const initialDate = useMemo(() => {
    const firstPending = incomingRequests.find(
      (r) => r.status === "pending" && r.preferred_date
    );
    if (firstPending) {
      return new Date(`${firstPending.preferred_date}T00:00:00`);
    }
    return new Date();
  }, [incomingRequests]);

  const [selectedDate, setSelectedDate] = useState(() => toDateKey(initialDate));
  const [viewMonth, setViewMonth] = useState(
    () => new Date(initialDate.getFullYear(), initialDate.getMonth(), 1)
  );

  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const bookedDates = useMemo(() => {
    const set = new Set();
    sessions.forEach((s) => {
      if (s.status === "scheduled" && s.session_date) set.add(s.session_date);
    });
    return set;
  }, [sessions]);

  const pendingDates = useMemo(() => {
    const set = new Set();
    incomingRequests.forEach((r) => {
      if (r.status === "pending" && r.preferred_date) set.add(r.preferred_date);
    });
    return set;
  }, [incomingRequests]);

  const selectedDayName = useMemo(() => {
    const d = new Date(`${selectedDate}T00:00:00`);
    return WEEKDAYS_FULL[d.getDay()];
  }, [selectedDate]);

  const dayAvailability = useMemo(
    () => availability.filter((a) => a.available_day === selectedDayName),
    [availability, selectedDayName]
  );

  const daySessions = useMemo(
    () =>
      sessions.filter(
        (s) => s.status === "scheduled" && s.session_date === selectedDate
      ),
    [sessions, selectedDate]
  );

  const dayPending = useMemo(
    () =>
      incomingRequests.filter(
        (r) => r.status === "pending" && r.preferred_date === selectedDate
      ),
    [incomingRequests, selectedDate]
  );

  const monthLabel = viewMonth.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const selectedLabel = new Date(`${selectedDate}T00:00:00`).toLocaleDateString(
    "en-US",
    { weekday: "short", month: "short", day: "numeric" }
  );

  const calendarCells = [];
  for (let i = 0; i < firstDayOfWeek; i++) {
    calendarCells.push(null);
  }
  for (let d = 1; d <= daysInMonth; d++) {
    calendarCells.push(new Date(year, month, d));
  }

  return (
    <div className="schedule-card cal-card">
      <div className="cal-header">
        <div>
          <h3>Schedule Calendar</h3>
          <p>{selectedLabel} · 1-hour slots</p>
        </div>
        <div className="cal-nav">
          <button
            type="button"
            className="cal-nav-btn"
            onClick={() => setViewMonth(new Date(year, month - 1, 1))}
            aria-label="Previous month"
          >
            <ChevronLeft size={15} />
          </button>
          <span className="cal-month-label">{monthLabel}</span>
          <button
            type="button"
            className="cal-nav-btn"
            onClick={() => setViewMonth(new Date(year, month + 1, 1))}
            aria-label="Next month"
          >
            <ChevronRight size={15} />
          </button>
        </div>
      </div>

      <div className="cal-grid">
        {WEEKDAYS_SHORT.map((w) => (
          <span key={w} className="cal-weekday">
            {w}
          </span>
        ))}
        {calendarCells.map((cell, idx) => {
          if (!cell) return <span key={`empty-${idx}`} className="cal-empty" />;
          const key = toDateKey(cell);
          const isSelected = key === selectedDate;
          const hasBooked = bookedDates.has(key);
          const hasPending = pendingDates.has(key);

          return (
            <button
              key={key}
              type="button"
              className={`cal-day ${isSelected ? "selected" : ""}`}
              onClick={() => setSelectedDate(key)}
            >
              <span>{cell.getDate()}</span>
              {(hasBooked || hasPending) && (
                <span className="cal-dots">
                  {hasPending && <i className="cal-dot pending" />}
                  {hasBooked && <i className="cal-dot booked" />}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="cal-legend-row">
        <div className="cal-legend">
          <span>
            <i className="cal-dot available" /> Available
          </span>
          <span>
            <i className="cal-dot break" /> Break
          </span>
          <span>
            <i className="cal-dot pending" /> Pending
          </span>
          <span>
            <i className="cal-dot booked" /> Booked
          </span>
        </div>

        <div className="cal-day-actions">
          {dayAvailability.length > 0 && onDayOff ? (
            <button
              type="button"
              className="cal-dayoff-btn"
              onClick={() => onDayOff(selectedDayName)}
              title={`Clear all open slots on ${selectedDayName}`}
            >
              <CalendarOff size={13} />
              Day off
            </button>
          ) : (
            <>
              {dayOffBackups?.[selectedDayName]?.length > 0 &&
                onRestoreDayOff && (
                  <button
                    type="button"
                    className="cal-restore-btn"
                    onClick={() => onRestoreDayOff(selectedDayName)}
                    title={`Restore previous slots for ${selectedDayName}`}
                  >
                    <RotateCcw size={13} />
                    Restore {selectedDayName.slice(0, 3)}
                  </button>
                )}
              {onQuickOpenSlot && (
                <button
                  type="button"
                  className="cal-open-btn"
                  onClick={() => onQuickOpenSlot(selectedDayName, null)}
                  title={`Add open hours for ${selectedDayName}`}
                >
                  <Plus size={13} />
                  Open {selectedDayName.slice(0, 3)}
                </button>
              )}
            </>
          )}
        </div>
      </div>

      <div className="timeline-list">
        {HOURS.map((hour) => {
          const slotStart = hour * 60;
          const slotEnd = (hour + 1) * 60;

          const booked = daySessions.find(
            (s) =>
              toMinutes(s.start_time) < slotEnd &&
              toMinutes(s.end_time) > slotStart
          );

          const pending = dayPending.find(
            (r) =>
              toMinutes(r.preferred_start_time) < slotEnd &&
              toMinutes(r.preferred_end_time) > slotStart
          );

          const isAvailable = dayAvailability.some(
            (a) =>
              toMinutes(a.start_time) <= slotStart &&
              toMinutes(a.end_time) >= slotEnd
          );

          const earliestAvail = dayAvailability.length
            ? Math.min(...dayAvailability.map((a) => toMinutes(a.start_time)))
            : -1;
          const latestAvail = dayAvailability.length
            ? Math.max(...dayAvailability.map((a) => toMinutes(a.end_time)))
            : -1;
          const isBreak =
            !isAvailable &&
            !booked &&
            !pending &&
            earliestAvail !== -1 &&
            slotStart >= earliestAvail &&
            slotEnd <= latestAvail;

          const isPendingStart =
            pending && Math.floor(toMinutes(pending.preferred_start_time) / 60) === hour;

          return (
            <div
              key={hour}
              className={`timeline-row ${
                booked
                  ? "is-booked"
                  : pending
                    ? "is-pending"
                    : isAvailable
                      ? "is-available"
                      : isBreak
                        ? "is-break"
                        : "is-off"
              }`}
            >
              <span className="timeline-hour">{formatHourLabel(hour)}</span>
              <div className="timeline-slot">
                {booked ? (
                  <span className="timeline-text">
                    Booked · {booked.tutee_name || "Student"}
                  </span>
                ) : pending ? (
                  <div className="timeline-pending-row">
                    <span className="timeline-text">
                      {pending.subject} · {pending.tutee_name || "Student"}
                    </span>
                    {isPendingStart && (
                      <button
                        type="button"
                        className="timeline-accept-btn"
                        onClick={() => onAcceptRequest(pending.id)}
                        disabled={updatingRequest !== null}
                      >
                        <Check size={12} />
                        {updatingRequest === pending.id ? "..." : "Accept"}
                      </button>
                    )}
                  </div>
                ) : isAvailable ? (
                  <div className="timeline-pending-row">
                    <span className="timeline-text muted-avail">Open slot</span>
                    {onQuickBreak && (
                      <button
                        type="button"
                        className="timeline-break-btn"
                        onClick={() => onQuickBreak(selectedDayName, hour)}
                        title="Set this hour as a break"
                      >
                        <Coffee size={11} />
                        Break
                      </button>
                    )}
                  </div>
                ) : isBreak ? (
                  <div className="timeline-pending-row">
                    <span className="timeline-break-label">
                      <Coffee size={12} />
                      Break / Time off
                    </span>
                    {onQuickOpenSlot && (
                      <button
                        type="button"
                        className="timeline-open-btn"
                        onClick={() => onQuickOpenSlot(selectedDayName, hour)}
                        title="Re-open this hour"
                      >
                        <Plus size={11} />
                        Open
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="timeline-pending-row">
                    <span className="timeline-text muted-off">—</span>
                    {onQuickOpenSlot && (
                      <button
                        type="button"
                        className="timeline-open-btn"
                        onClick={() => onQuickOpenSlot(selectedDayName, hour)}
                        title="Open this hour"
                      >
                        <Plus size={11} />
                        Open
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
