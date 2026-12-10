import { useCallback, useEffect, useState } from "react";
import { CalendarDays, Plus } from "lucide-react";
import GlassCard from "@/components/common/GlassCard";
import MagneticButton from "@/components/common/MagneticButton";
import Badge from "@/components/common/Badge";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import ErrorBanner from "@/components/common/ErrorBanner";
import EmptyState from "@/components/common/EmptyState";
import { calendarService } from "@/services/calendarService";
import { formatDate } from "@/utils/formatters";
import { useToast } from "@/context/ToastContext";

export default function CalendarPage() {
  const { addToast } = useToast();
  const [viewMode, setViewMode] = useState("month"); // month | week
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("10:00");
  const [participants, setParticipants] = useState("");
  const [reminder, setReminder] = useState("10m before");

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await calendarService.listEvents({ view: viewMode });
      setEvents(Array.isArray(res) ? res : res?.events || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [viewMode]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const handleSchedule = async (e) => {
    e.preventDefault();
    if (!title.trim() || !date) return;
    try {
      const created = await calendarService.createEvent({
        title: title.trim(),
        date,
        time,
        participants: participants.split(",").map((s) => s.trim()).filter(Boolean),
        reminder,
      });
      setEvents((prev) => [created, ...prev]);
      setTitle("");
      setDate("");
      setParticipants("");
      addToast("Meeting scheduled", "success");
    } catch (err) {
      addToast(err.message, "error");
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: "1.65rem", letterSpacing: "-0.03em" }}>Meeting Calendar</h1>
          <p style={{ margin: "0.2rem 0 0", fontSize: "0.86rem", color: "var(--text-secondary)" }}>
            Schedule upcoming meetings, manage participants, and set reminders.
          </p>
        </div>

        <div style={{ display: "flex", gap: "0.4rem" }}>
          {["month", "week"].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setViewMode(m)}
              className={viewMode === m ? "mm-btn-primary" : "mm-btn-ghost"}
              style={{ height: 36, fontSize: "0.82rem", textTransform: "capitalize" }}
            >
              {m} View
            </button>
          ))}
        </div>
      </div>

      <GlassCard>
        <form onSubmit={handleSchedule} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "0.75rem", alignItems: "end" }}>
          <label style={{ display: "grid", gap: 4, fontSize: "0.8rem", color: "var(--text-secondary)" }}>
            <span>Meeting Title *</span>
            <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Sprint Demo" className="mm-input" style={{ height: 40 }} />
          </label>
          <label style={{ display: "grid", gap: 4, fontSize: "0.8rem", color: "var(--text-secondary)" }}>
            <span>Date *</span>
            <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className="mm-input" style={{ height: 40 }} />
          </label>
          <label style={{ display: "grid", gap: 4, fontSize: "0.8rem", color: "var(--text-secondary)" }}>
            <span>Time</span>
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="mm-input" style={{ height: 40 }} />
          </label>
          <label style={{ display: "grid", gap: 4, fontSize: "0.8rem", color: "var(--text-secondary)" }}>
            <span>Participants (comma-separated)</span>
            <input type="text" value={participants} onChange={(e) => setParticipants(e.target.value)} placeholder="Maya, Liam" className="mm-input" style={{ height: 40 }} />
          </label>
          <label style={{ display: "grid", gap: 4, fontSize: "0.8rem", color: "var(--text-secondary)" }}>
            <span>Reminder</span>
            <select value={reminder} onChange={(e) => setReminder(e.target.value)} className="mm-input" style={{ height: 40 }}>
              <option value="10m before">10m before</option>
              <option value="30m before">30m before</option>
              <option value="1h before">1h before</option>
            </select>
          </label>
          <MagneticButton type="submit" variant="primary" style={{ height: 40 }}>
            <Plus size={15} />
            <span>Schedule</span>
          </MagneticButton>
        </form>
      </GlassCard>

      {error ? <ErrorBanner message={error} onRetry={loadEvents} /> : null}

      {loading ? (
        <LoadingSpinner label="Loading scheduled meetings..." />
      ) : events.length === 0 ? (
        <EmptyState icon={CalendarDays} title="No scheduled meetings" description="Add an event above to schedule your next meeting." />
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(270px, 1fr))", gap: "0.85rem" }}>
          {events.map((ev, i) => (
            <GlassCard key={ev.id || i} hoverLift>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <Badge tone="info">{ev.time || "Scheduled"}</Badge>
                <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>{formatDate(ev.date)}</span>
              </div>
              <h3 style={{ margin: "0 0 0.3rem", fontSize: "1rem" }}>{ev.title}</h3>
              <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                Reminder: {ev.reminder || "10m before"}
              </p>
            </GlassCard>
          ))}
        </div>
      )}
    </div>
  );
}
