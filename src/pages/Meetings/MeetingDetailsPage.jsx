import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Bot, CheckSquare, Languages, Sparkles, Users } from "lucide-react";
import GlassCard from "@/components/common/GlassCard";
import Badge from "@/components/common/Badge";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import ErrorBanner from "@/components/common/ErrorBanner";
import TranscriptStream from "@/components/transcription/TranscriptStream";
import { meetingsService } from "@/services/meetingsService";
import { resolveBackendUrl } from "@/services/apiClient";
import { formatDate, formatDuration } from "@/utils/formatters";

export default function MeetingDetailsPage() {
  const { id } = useParams();
  const [meeting, setMeeting] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadDetails = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await meetingsService.getById(id);
      setMeeting(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  if (loading) return <LoadingSpinner label="Loading meeting details..." fullHeight />;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div>
        <Link to="/meetings" style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.85rem", color: "var(--mm-400)", textDecoration: "none", marginBottom: "0.5rem" }}>
          <ArrowLeft size={15} />
          <span>Back to Meetings</span>
        </Link>
        <h1 style={{ margin: 0, fontSize: "1.65rem" }}>
          {meeting?.title || `Meeting #${id}`}
        </h1>
        {meeting ? (
          <p style={{ margin: "0.25rem 0 0", fontSize: "0.85rem", color: "var(--text-secondary)" }}>
            {formatDate(meeting.date || meeting.created_at)} • Duration: {formatDuration(meeting.duration_seconds || 0)}
          </p>
        ) : null}
      </div>

      {error ? <ErrorBanner message={error} onRetry={loadDetails} /> : null}

      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.55rem" }}>
        <Link to={`/summary?meetingId=${id}`} className="mm-btn-ghost" style={{ textDecoration: "none", height: 38, fontSize: "0.84rem" }}>
          <Sparkles size={15} />
          <span>AI Summary</span>
        </Link>
        <Link to={`/speakers?meetingId=${id}`} className="mm-btn-ghost" style={{ textDecoration: "none", height: 38, fontSize: "0.84rem" }}>
          <Users size={15} />
          <span>Speakers</span>
        </Link>
        <Link to={`/action-items?meetingId=${id}`} className="mm-btn-ghost" style={{ textDecoration: "none", height: 38, fontSize: "0.84rem" }}>
          <CheckSquare size={15} />
          <span>Action Items</span>
        </Link>
        <Link to={`/chatbot?meetingId=${id}`} className="mm-btn-ghost" style={{ textDecoration: "none", height: 38, fontSize: "0.84rem" }}>
          <Bot size={15} />
          <span>Chat with Meeting</span>
        </Link>
        <Link to={`/translation?meetingId=${id}`} className="mm-btn-ghost" style={{ textDecoration: "none", height: 38, fontSize: "0.84rem" }}>
          <Languages size={15} />
          <span>Translate</span>
        </Link>
      </div>

      {meeting?.audio_url ? (
        <GlassCard>
          <h2 style={{ margin: "0 0 0.5rem", fontSize: "1rem" }}>Session Audio</h2>
          <audio controls src={resolveBackendUrl(meeting.audio_url)} style={{ width: "100%" }} />
        </GlassCard>
      ) : null}

      <GlassCard>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.65rem" }}>
          <h2 style={{ margin: 0, fontSize: "1.05rem" }}>Transcript</h2>
          <Badge tone="info">{meeting?.language || "Auto"}</Badge>
        </div>
        <TranscriptStream segments={meeting?.transcript_segments || []} />
      </GlassCard>
    </div>
  );
}
