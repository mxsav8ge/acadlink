import { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

const COLORS = {
  ink: "#163f5a",
  muted: "#6b8298",
  blue: "#0787bd",
  border: "#dce8f1",
  green: "#16a34a",
  amber: "#f59e0b",
  booked: "#2563eb",
  dark: "#0f172a",
};

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const HOURS = Array.from({ length: 14 }, (_, index) => index + 7);

function parseDate(value) {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function dateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function timeInMinutes(value) {
  const [hours, minutes] = String(value || "").slice(0, 5).split(":").map(Number);
  return Number.isFinite(hours) && Number.isFinite(minutes)
    ? hours * 60 + minutes
    : -1;
}

function formatHour(hour) {
  const suffix = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 || 12;
  return `${displayHour}:00 ${suffix}`;
}

function overlapsHour(item, hour, startKey, endKey) {
  const start = timeInMinutes(item[startKey]);
  const end = timeInMinutes(item[endKey]);
  return start >= 0 && end > start && start < (hour + 1) * 60 && end > hour * 60;
}

function Marker({ color }) {
  return <View style={[styles.marker, { backgroundColor: color }]} />;
}

function CalendarTab({
  availability,
  sessions,
  requests,
  dayOffBackups,
  onAcceptRequest,
  onDayOff,
  onRestoreDayOff,
  onQuickBreak,
  onQuickOpenSlot,
  busy,
}) {
  const initialRequest = requests.find((request) => request.status === "pending");
  const initialDate = parseDate(initialRequest?.preferred_date) || new Date();
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [displayMonth, setDisplayMonth] = useState(
    new Date(initialDate.getFullYear(), initialDate.getMonth(), 1),
  );
  const selectedKey = dateKey(selectedDate);
  const selectedDay = DAY_NAMES[selectedDate.getDay()];
  const daySlots = availability.filter((slot) => slot.available_day === selectedDay);
  const canRestore = Boolean(dayOffBackups[selectedDay]?.length);
  const monthStart = new Date(displayMonth.getFullYear(), displayMonth.getMonth(), 1);
  const daysInMonth = new Date(
    displayMonth.getFullYear(),
    displayMonth.getMonth() + 1,
    0,
  ).getDate();
  const firstDayOffset = monthStart.getDay();
  const calendarDays = Array.from(
    { length: Math.ceil((firstDayOffset + daysInMonth) / 7) * 7 },
    (_, index) => {
      const dayNumber = index - firstDayOffset + 1;
      return dayNumber > 0 && dayNumber <= daysInMonth ? dayNumber : null;
    },
  );
  const datesWithMarkers = (dayNumber) => {
    const date = new Date(displayMonth.getFullYear(), displayMonth.getMonth(), dayNumber);
    const key = dateKey(date);
    const hasPending = requests.some(
      (request) => request.status === "pending" && request.preferred_date === key,
    );
    const hasBooked = sessions.some(
      (session) => session.status === "scheduled" && session.session_date === key,
    );
    return { hasPending, hasBooked };
  };
  const pendingForDate = requests.filter(
    (request) => request.status === "pending" && request.preferred_date === selectedKey,
  );
  const bookedForDate = sessions.filter(
    (session) => session.status === "scheduled" && session.session_date === selectedKey,
  );
  const dayStart = daySlots.length
    ? Math.min(...daySlots.map((slot) => timeInMinutes(slot.start_time)))
    : -1;
  const dayEnd = daySlots.length
    ? Math.max(...daySlots.map((slot) => timeInMinutes(slot.end_time)))
    : -1;

  function changeMonth(offset) {
    const nextMonth = new Date(
      displayMonth.getFullYear(),
      displayMonth.getMonth() + offset,
      1,
    );
    setDisplayMonth(nextMonth);
  }

  function selectDay(dayNumber) {
    const date = new Date(displayMonth.getFullYear(), displayMonth.getMonth(), dayNumber);
    setSelectedDate(date);
  }

  return (
    <View style={styles.stack}>
      <View style={styles.card}>
        <View style={styles.monthHeader}>
          <View style={styles.monthCopy}>
            <Text style={styles.calendarTitle}>Schedule Calendar</Text>
            <Text style={styles.subtitle}>
              {selectedDate.toLocaleDateString("en-US", {
                weekday: "short",
                month: "short",
                day: "numeric",
              })}{" "}
              · 1-hour slots
            </Text>
          </View>
          <View style={styles.monthNav}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Previous month"
              onPress={() => changeMonth(-1)}
              style={styles.monthNavButton}
            >
              <Text style={styles.monthNavText}>‹</Text>
            </Pressable>
            <Text style={styles.monthTitle}>
              {displayMonth.toLocaleDateString("en-US", {
                month: "long",
                year: "numeric",
              })}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Next month"
              onPress={() => changeMonth(1)}
              style={styles.monthNavButton}
            >
              <Text style={styles.monthNavText}>›</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.calendarGrid}>
          {WEEKDAYS.map((day) => (
            <Text key={day} style={styles.weekday}>
              {day}
            </Text>
          ))}
          {calendarDays.map((dayNumber, index) => {
            if (!dayNumber) {
              return <View key={`empty-${index}`} style={styles.dayCell} />;
            }
            const date = new Date(
              displayMonth.getFullYear(),
              displayMonth.getMonth(),
              dayNumber,
            );
            const selected = dateKey(date) === selectedKey;
            const markers = datesWithMarkers(dayNumber);
            return (
              <Pressable
                key={dateKey(date)}
                accessibilityRole="button"
                accessibilityLabel={date.toLocaleDateString("en-PH", {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                })}
                accessibilityState={{ selected }}
                onPress={() => selectDay(dayNumber)}
                style={styles.dayCell}
              >
                <View
                  style={[
                    styles.dayNumber,
                    selected && styles.dayNumberSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.dayNumberText,
                      selected && styles.dayNumberTextSelected,
                    ]}
                  >
                    {dayNumber}
                  </Text>
                </View>
                <View style={styles.dayMarkers}>
                  {markers.hasPending && <Marker color={COLORS.amber} />}
                  {markers.hasBooked && <Marker color={COLORS.booked} />}
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.legendRow}>
          <View style={styles.legend}>
            <View style={styles.legendItem}>
              <Marker color={COLORS.green} />
              <Text style={styles.legendText}>Available</Text>
            </View>
            <View style={styles.legendItem}>
              <Marker color="#94a3b8" />
              <Text style={styles.legendText}>Break</Text>
            </View>
            <View style={styles.legendItem}>
              <Marker color={COLORS.amber} />
              <Text style={styles.legendText}>Pending</Text>
            </View>
            <View style={styles.legendItem}>
              <Marker color={COLORS.booked} />
              <Text style={styles.legendText}>Booked</Text>
            </View>
          </View>
          <View style={styles.dayActions}>
            {daySlots.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => onDayOff(selectedDay)}
                disabled={busy}
                style={styles.dayOffButton}
              >
                <Text style={styles.dayOffButtonText}>Day off</Text>
              </Pressable>
            ) : (
              <>
                {canRestore && (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => onRestoreDayOff(selectedDay)}
                    disabled={busy}
                    style={styles.restoreButton}
                  >
                    <Text style={styles.restoreButtonText}>
                      Restore {selectedDay.slice(0, 3)}
                    </Text>
                  </Pressable>
                )}
                <Pressable
                  accessibilityRole="button"
                  onPress={() => onQuickOpenSlot(selectedDay)}
                  style={styles.openDayButton}
                >
                  <Text style={styles.openDayButtonText}>
                    Open {selectedDay.slice(0, 3)}
                  </Text>
                </Pressable>
              </>
            )}
          </View>
        </View>

        <ScrollView
          style={styles.timeline}
          contentContainerStyle={styles.timelineContent}
          nestedScrollEnabled
          showsVerticalScrollIndicator
        >
          {HOURS.map((hour) => {
            const booking = bookedForDate.find((session) =>
              overlapsHour(session, hour, "start_time", "end_time"),
            );
            const request = pendingForDate.find((item) =>
              overlapsHour(item, hour, "preferred_start_time", "preferred_end_time"),
            );
            const showAccept =
              request &&
              Math.floor(timeInMinutes(request.preferred_start_time) / 60) === hour;
            const isAvailable = daySlots.some((slot) =>
              timeInMinutes(slot.start_time) <= hour * 60 &&
              timeInMinutes(slot.end_time) >= (hour + 1) * 60,
            );
            const isBreak =
              !isAvailable &&
              !booking &&
              !request &&
              dayStart >= 0 &&
              hour * 60 >= dayStart &&
              (hour + 1) * 60 <= dayEnd;
            const state = booking
              ? "booked"
              : request
                ? "pending"
                : isAvailable
                  ? "available"
                  : isBreak
                    ? "break"
                    : "open";
            return (
              <View key={hour} style={styles.timelineRow}>
                <Text style={styles.timeLabel}>{formatHour(hour)}</Text>
                <View style={[styles.timeSlot, styles[`timeSlot_${state}`]]}>
                  <Text
                    style={[
                      styles.timeSlotTitle,
                      styles[`timeSlotTitle_${state}`],
                    ]}
                  >
                    {booking
                      ? `Booked · ${booking.tutee_name || "Student"}`
                      : request
                        ? `${request.subject} · ${request.tutee_name || "Student"}`
                        : isAvailable
                          ? "Open slot"
                          : isBreak
                            ? "Break / Time off"
                            : "—"}
                  </Text>
                  {showAccept && (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => onAcceptRequest(request.id)}
                      disabled={busy}
                      style={styles.acceptButton}
                    >
                      <Text style={styles.acceptButtonText}>Accept</Text>
                    </Pressable>
                  )}
                  {!booking && !request && (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={
                        isAvailable
                          ? `Block a break at ${formatHour(hour)}`
                          : `Open a slot at ${formatHour(hour)}`
                      }
                      onPress={() =>
                        (isAvailable ? onQuickBreak : onQuickOpenSlot)(selectedDay, hour)
                      }
                      style={styles.slotAction}
                    >
                      <Text style={styles.slotActionText}>
                        {isAvailable ? "Break" : "Open"}
                      </Text>
                    </Pressable>
                  )}
                </View>
              </View>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
}

export default function TutorScheduleCalendar(props) {
  return <CalendarTab {...props} />;
}

const styles = StyleSheet.create({
  stack: {},
  card: {
    gap: 10,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    backgroundColor: "#fff",
  },
  monthHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 4,
  },
  monthCopy: {
    gap: 2,
  },
  calendarTitle: { color: COLORS.dark, fontSize: 15, fontWeight: "700" },
  subtitle: { color: "#64748b", fontSize: 12 },
  monthTitle: {
    minWidth: 108,
    color: "#334155",
    fontSize: 12,
    fontWeight: "600",
    textAlign: "center",
  },
  monthNav: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  monthNavButton: {
    width: 26,
    height: 26,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 7,
    backgroundColor: "#fff",
  },
  monthNavText: { color: "#475569", fontSize: 21, lineHeight: 24 },
  calendarGrid: { flexDirection: "row", flexWrap: "wrap" },
  weekday: {
    width: "14.2857%",
    paddingVertical: 4,
    color: "#94a3b8",
    fontSize: 10,
    fontWeight: "600",
    textAlign: "center",
  },
  dayCell: {
    width: "14.2857%",
    height: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  dayNumber: {
    width: 29,
    height: 29,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
  },
  dayNumberSelected: { backgroundColor: COLORS.dark },
  dayNumberText: { color: "#334155", fontSize: 12, fontWeight: "500" },
  dayNumberTextSelected: { color: "#fff", fontWeight: "700" },
  dayMarkers: {
    position: "absolute",
    bottom: 0,
    flexDirection: "row",
    justifyContent: "center",
    gap: 3,
  },
  marker: { width: 5, height: 5, borderRadius: 3 },
  legendRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
  },
  legend: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 10,
  },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  legendText: { color: "#64748b", fontSize: 10 },
  dayActions: { flexDirection: "row", alignItems: "center", gap: 5 },
  dayOffButton: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: "#fff1f1",
  },
  dayOffButtonText: { color: "#b42318", fontSize: 10, fontWeight: "600" },
  restoreButton: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: "#f0fdf4",
  },
  restoreButtonText: { color: "#15803d", fontSize: 10, fontWeight: "600" },
  openDayButton: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: "#eff6ff",
  },
  openDayButtonText: { color: "#1d4ed8", fontSize: 10, fontWeight: "600" },
  timeline: { maxHeight: 320, paddingRight: 4 },
  timelineContent: { gap: 4 },
  timelineRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  timeLabel: {
    width: 60,
    color: "#64748b",
    fontSize: 10,
    fontVariant: ["tabular-nums"],
    textAlign: "right",
  },
  timeSlot: {
    minHeight: 34,
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderRadius: 8,
    borderColor: "transparent",
    backgroundColor: "#fafafa",
  },
  timeSlot_available: { borderColor: "#dcfce7", backgroundColor: "#f0fdf4" },
  timeSlot_pending: { borderColor: "#fde68a", backgroundColor: "#fffbeb" },
  timeSlot_booked: { borderColor: "#bfdbfe", backgroundColor: "#eff6ff" },
  timeSlot_break: { borderColor: "#e2e8f0", backgroundColor: "#f8fafc" },
  timeSlotTitle: { flex: 1, color: "#cbd5e1", fontSize: 11 },
  timeSlotTitle_available: { color: "#15803d" },
  timeSlotTitle_pending: { color: "#92400e", fontWeight: "600" },
  timeSlotTitle_booked: { color: "#1d4ed8", fontWeight: "600" },
  timeSlotTitle_break: { color: "#64748b" },
  slotAction: { paddingHorizontal: 6, paddingVertical: 4 },
  slotActionText: { color: "#1d4ed8", fontSize: 10, fontWeight: "600" },
  acceptButton: {
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: COLORS.green,
  },
  acceptButtonText: { color: "#fff", fontSize: 10, fontWeight: "600" },
});
