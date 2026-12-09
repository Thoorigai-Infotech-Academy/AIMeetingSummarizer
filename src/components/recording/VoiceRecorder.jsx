import { Mic, Pause, Play, RotateCcw, Square, UploadCloud } from "lucide-react";
import GlassCard from "@/components/common/GlassCard";
import MagneticButton from "@/components/common/MagneticButton";
import { formatDuration } from "@/utils/formatters";

export default function VoiceRecorder({
  recorder,
  onUploadRecording,
  uploading = false,
  uploadProgress = 0,
}) {
  const {
    status,
    duration,
    audioBlob,
    audioUrl,
    error,
    levels,
    startRecording,
    pauseRecording,
    resumeRecording,
    stopRecording,
    resetRecording,
  } = recorder;

  return (
    <GlassCard swirl style={{ display: "flex", flexDirection: "column", gap: "1.25rem", padding: "1.5rem" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
          <span
            className={status === "recording" ? "mm-live-dot" : ""}
            style={{
              width: 12,
              height: 12,
              borderRadius: "50%",
              background: status === "recording" ? "#ef4444" : status === "paused" ? "#f59e0b" : "#677396",
              color: "#ef4444",
            }}
          />
          <strong style={{ fontSize: "1rem", textTransform: "capitalize" }}>
            {status === "idle" ? "Ready to Record" : `Recorder: ${status}`}
          </strong>
        </div>

        <div className="mm-mono" style={{ fontSize: "1.85rem", fontWeight: 700, letterSpacing: "0.04em" }}>
          {formatDuration(duration)}
        </div>
      </div>

      {/* Waveform Visualizer */}
      <div
        aria-label="Audio level waveform"
        style={{
          height: 92,
          borderRadius: "var(--radius-md)",
          background: "rgba(7, 10, 19, 0.65)",
          border: "1px solid var(--border-subtle)",
          padding: "0 1rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 4,
        }}
      >
        {levels.map((level, idx) => (
          <span
            key={idx}
            style={{
              flex: 1,
              height: `${Math.max(12, level)}%`,
              borderRadius: 999,
              background:
                status === "recording"
                  ? "linear-gradient(180deg, #38bdf8, #8b5cf6)"
                  : "rgba(154, 165, 196, 0.35)",
              transition: "height 110ms ease",
            }}
          />
        ))}
      </div>

      {error ? (
        <p role="alert" style={{ margin: 0, color: "#fca5a5", fontSize: "0.86rem" }}>
          {error}
        </p>
      ) : null}

      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem" }}>
        {status === "idle" || status === "stopped" ? (
          <MagneticButton variant="primary" onClick={startRecording}>
            <Mic size={16} />
            <span>{status === "stopped" ? "Record Again" : "Start Recording"}</span>
          </MagneticButton>
        ) : null}

        {status === "recording" ? (
          <MagneticButton variant="ghost" onClick={pauseRecording}>
            <Pause size={16} />
            <span>Pause</span>
          </MagneticButton>
        ) : null}

        {status === "paused" ? (
          <MagneticButton variant="primary" onClick={resumeRecording}>
            <Play size={16} />
            <span>Resume</span>
          </MagneticButton>
        ) : null}

        {status === "recording" || status === "paused" ? (
          <MagneticButton variant="ghost" onClick={stopRecording}>
            <Square size={16} />
            <span>Stop</span>
          </MagneticButton>
        ) : null}

        {audioBlob ? (
          <>
            <MagneticButton variant="primary" disabled={uploading} onClick={() => onUploadRecording?.(audioBlob)}>
              <UploadCloud size={16} />
              <span>{uploading ? `Uploading ${uploadProgress}%...` : "Upload to FastAPI"}</span>
            </MagneticButton>
            <MagneticButton variant="ghost" disabled={uploading} onClick={resetRecording}>
              <RotateCcw size={16} />
              <span>Reset</span>
            </MagneticButton>
          </>
        ) : null}
      </div>

      {audioUrl ? (
        <div>
          <p style={{ margin: "0 0 0.4rem", fontSize: "0.82rem", color: "var(--text-secondary)" }}>
            Recorded Audio Preview:
          </p>
          <audio controls src={audioUrl} style={{ width: "100%" }} />
        </div>
      ) : null}
    </GlassCard>
  );
}
