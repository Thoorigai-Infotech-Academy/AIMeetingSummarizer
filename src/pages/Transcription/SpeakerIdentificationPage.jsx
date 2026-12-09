import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Edit3, RefreshCw, Users } from "lucide-react";
import GlassCard from "@/components/common/GlassCard";
import MagneticButton from "@/components/common/MagneticButton";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import ErrorBanner from "@/components/common/ErrorBanner";
import EmptyState from "@/components/common/EmptyState";
import { diarizationService } from "@/services/diarizationService";
import { useToast } from "@/context/ToastContext";

const COLORS = ["#60a5fa", "#a78bfa", "#34d399", "#fbbf24"];

export default function SpeakerIdentificationPage() {
  const [searchParams] = useSearchParams();
  const meetingId = searchParams.get("meetingId") || "latest";
  const { addToast } = useToast();

  const [speakers, setSpeakers] = useState([]);
  const [turns, setTurns] = useState([]);
  const [selectedSpeaker, setSelectedSpeaker] = useState("all");
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState(null);

  const loadDiarization = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await diarizationService.getSpeakers(meetingId);
      setSpeakers(data?.speakers || []);
      setTurns(data?.turns || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [meetingId]);

  useEffect(() => {
    loadDiarization();
  }, [loadDiarization]);

  const handleRunDiarization = async () => {
    setRunning(true);
    try {
      const data = await diarizationService.runDiarization(meetingId);
      setSpeakers(data?.speakers || speakers);
      setTurns(data?.turns || turns);
      addToast("Pyannote speaker diarization updated", "success");
    } catch (err) {
      addToast(`Diarization failed: ${err.message}`, "error");
    } finally {
      setRunning(false);
    }
  };

  const handleRename = async (speakerId, currentName) => {
    const updated = window.prompt("Enter custom speaker label:", currentName);
    if (!updated || !updated.trim()) return;
    try {
      await diarizationService.renameSpeaker(meetingId, speakerId, updated.trim());
      setSpeakers((prev) => prev.map((s) => (s.id === speakerId ? { ...s, name: updated.trim() } : s)));
      addToast("Speaker label updated", "success");
    } catch (err) {
      addToast(err.message, "error");
    }
  };

  const filteredTurns = turns.filter((t) => selectedSpeaker === "all" || t.speaker_id === selectedSpeaker);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: "1.65rem", letterSpacing: "-0.03em" }}>Speaker Identification</h1>
          <p style={{ margin: "0.2rem 0 0", fontSize: "0.86rem", color: "var(--text-secondary)" }}>
            Speaker diarization, participation share, and label editing backed by Pyannote Audio.
          </p>
        </div>

        <MagneticButton variant="primary" disabled={running} onClick={handleRunDiarization}>
          <RefreshCw size={15} />
          <span>{running ? "Analyzing..." : "Run Diarization"}</span>
        </MagneticButton>
      </div>

      {error ? <ErrorBanner message={error} onRetry={loadDiarization} /> : null}

      {loading ? (
        <LoadingSpinner label="Loading speaker segments..." />
      ) : speakers.length === 0 && turns.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No speaker diarization data available"
          description="Connect your FastAPI Pyannote diarization endpoint to view speaker turns and statistics."
        />
      ) : (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "0.85rem" }}>
            {speakers.map((sp, idx) => {
              const color = COLORS[idx % COLORS.length];
              return (
                <GlassCard key={sp.id || idx} style={{ borderTop: `3px solid ${color}` }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <strong style={{ fontSize: "0.98rem", color }}>{sp.name || `Speaker ${idx + 1}`}</strong>
                    <button
                      type="button"
                      aria-label={`Rename ${sp.name || `Speaker ${idx + 1}`}`}
                      onClick={() => handleRename(sp.id, sp.name || `Speaker ${idx + 1}`)}
                      style={{ background: "transparent", border: "none", color: "var(--text-secondary)", cursor: "pointer" }}
                    >
                      <Edit3 size={14} />
                    </button>
                  </div>
                  <p className="mm-mono" style={{ margin: "0.5rem 0 0.25rem", fontSize: "1.35rem", fontWeight: 700 }}>
                    {sp.participation_pct ?? 0}%
                  </p>
                  <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                    Speaking time share
                  </span>
                </GlassCard>
              );
            })}
          </div>

          <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => setSelectedSpeaker("all")}
              className={selectedSpeaker === "all" ? "mm-btn-primary" : "mm-btn-ghost"}
              style={{ height: 34, fontSize: "0.8rem" }}
            >
              All Speakers
            </button>
            {speakers.map((sp, idx) => (
              <button
                key={sp.id || idx}
                type="button"
                onClick={() => setSelectedSpeaker(sp.id)}
                className={selectedSpeaker === sp.id ? "mm-btn-primary" : "mm-btn-ghost"}
                style={{ height: 34, fontSize: "0.8rem" }}
              >
                {sp.name || `Speaker ${idx + 1}`}
              </button>
            ))}
          </div>

          <GlassCard style={{ display: "grid", gap: "0.6rem" }}>
            {filteredTurns.map((turn, i) => (
              <div
                key={i}
                style={{
                  padding: "0.7rem 0.9rem",
                  borderRadius: "var(--radius-sm)",
                  background: "rgba(255,255,255,0.03)",
                  border: "1px solid var(--border-subtle)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", marginBottom: 4 }}>
                  <strong>{turn.speaker_name || turn.speaker_id}</strong>
                  <span className="mm-mono" style={{ color: "var(--text-muted)" }}>{turn.timestamp || ""}</span>
                </div>
                <p style={{ margin: 0, fontSize: "0.88rem" }}>{turn.text}</p>
              </div>
            ))}
          </GlassCard>
        </>
      )}
    </div>
  );
}
