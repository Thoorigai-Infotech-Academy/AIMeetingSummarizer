import { Link } from "react-router-dom";
import { Calendar, Clock, FileText, Users } from "lucide-react";
import GlassCard from "@/components/common/GlassCard";
import Badge from "@/components/common/Badge";
import { formatDate, formatDuration } from "@/utils/formatters";

export default function MeetingCard({ meeting }) {
  const statusTone =
    meeting.status === "completed" ? "success" : meeting.status === "processing" ? "warning" : "info";

  return (
    <GlassCard hoverLift style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "0.85rem" }}>
      <div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem", marginBottom: "0.5rem" }}>
          <Badge tone={statusTone}>{meeting.status || "ready"}</Badge>
          <span style={{ fontSize: "0.78rem", color: "var(--text-muted)", display: "inline-flex", alignItems: "center", gap: 4 }}>
            <Calendar size={13} />
            {formatDate(meeting.date || meeting.created_at)}
          </span>
        </div>

        <h3 style={{ margin: "0 0 0.35rem", fontSize: "1.05rem", fontWeight: 600 }}>{meeting.title}</h3>
        <p style={{ margin: 0, fontSize: "0.84rem", color: "var(--text-secondary)" }}>
          {meeting.overview || "Meeting session ready for transcription, diarization, and AI summarization."}
        </p>
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingTop: "0.65rem", borderTop: "1px solid var(--border-subtle)" }}>
        <div style={{ display: "flex", gap: "0.85rem", fontSize: "0.78rem", color: "var(--text-secondary)" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
            <Clock size={13} />
            {formatDuration(meeting.duration_seconds || 0)}
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
            <Users size={13} />
            {meeting.participants_count || 0}
          </span>
        </div>

        <Link
          to={`/meetings/${meeting.id}`}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
            fontSize: "0.84rem",
            fontWeight: 600,
            color: "var(--mm-400)",
            textDecoration: "none",
          }}
        >
          <FileText size={14} />
          <span>Details</span>
        </Link>
      </div>
    </GlassCard>
  );
}
