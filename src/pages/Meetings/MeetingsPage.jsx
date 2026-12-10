import { useCallback, useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { FolderKanban, Mic, Plus } from "lucide-react";
import MeetingCard from "@/components/meetings/MeetingCard";
import MagneticButton from "@/components/common/MagneticButton";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import ErrorBanner from "@/components/common/ErrorBanner";
import EmptyState from "@/components/common/EmptyState";
import { meetingsService } from "@/services/meetingsService";

export default function MeetingsPage() {
  const { searchQuery = "" } = useOutletContext() || {};
  const navigate = useNavigate();
  const [meetings, setMeetings] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadMeetings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await meetingsService.list();
      setMeetings(Array.isArray(res) ? res : res?.items || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMeetings();
  }, [loadMeetings]);

  const visible = meetings.filter((m) => {
    const matchesStatus = statusFilter === "all" || m.status === statusFilter;
    const matchesQuery =
      !searchQuery.trim() ||
      m.title?.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
      m.overview?.toLowerCase().includes(searchQuery.trim().toLowerCase());
    return matchesStatus && matchesQuery;
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: "1.65rem", letterSpacing: "-0.03em" }}>Meetings</h1>
          <p style={{ margin: "0.2rem 0 0", fontSize: "0.86rem", color: "var(--text-secondary)" }}>
            Browse all recorded, uploaded, and scheduled meetings.
          </p>
        </div>

        <MagneticButton variant="primary" onClick={() => navigate("/record")}>
          <Mic size={16} />
          <span>New Recording</span>
        </MagneticButton>
      </div>

      <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
        {["all", "completed", "processing", "upcoming"].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={statusFilter === st ? "mm-btn-primary" : "mm-btn-ghost"}
            style={{ height: 36, padding: "0 1rem", fontSize: "0.82rem", textTransform: "capitalize" }}
          >
            {st}
          </button>
        ))}
      </div>

      {error ? <ErrorBanner message={error} onRetry={loadMeetings} /> : null}

      {loading ? (
        <LoadingSpinner label="Loading meetings..." />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No meetings match your filter"
          description="Start a new recording or upload an audio file to create a meeting record."
          action={
            <MagneticButton variant="primary" onClick={() => navigate("/upload")}>
              <Plus size={16} />
              <span>Upload Audio</span>
            </MagneticButton>
          }
        />
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))", gap: "1rem" }}>
          {visible.map((meeting) => (
            <MeetingCard key={meeting.id} meeting={meeting} />
          ))}
        </div>
      )}
    </div>
  );
}
