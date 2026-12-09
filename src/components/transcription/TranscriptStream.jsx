import EmptyState from "@/components/common/EmptyState";
import Badge from "@/components/common/Badge";
import { Radio } from "lucide-react";

const SPEAKER_COLORS = [
  "var(--speaker-1)",
  "var(--speaker-2)",
  "var(--speaker-3)",
  "var(--speaker-4)",
];

export default function TranscriptStream({ segments = [], highlightQuery = "" }) {
  const renderHighlighted = (text = "") => {
    if (!highlightQuery.trim()) return text;
    const q = highlightQuery.trim().toLowerCase();
    const idx = text.toLowerCase().indexOf(q);
    if (idx === -1) return text;
    return (
      <>
        {text.slice(0, idx)}
        <mark style={{ background: "rgba(91, 108, 255, 0.35)", color: "#fff", borderRadius: 3, padding: "0 2px" }}>
          {text.slice(idx, idx + q.length)}
        </mark>
        {text.slice(idx + q.length)}
      </>
    );
  };

  if (!segments.length) {
    return (
      <EmptyState
        icon={Radio}
        title="No transcript segments yet"
        description="Connect to the live transcription WebSocket stream or load a meeting transcript."
      />
    );
  }

  return (
    <div className="mm-scroll" style={{ display: "flex", flexDirection: "column", gap: "0.65rem", maxHeight: "56vh", overflowY: "auto" }}>
      {segments.map((seg, idx) => {
        const speakerLabel = seg.speaker || "Speaker 1";
        const color = SPEAKER_COLORS[idx % SPEAKER_COLORS.length];
        return (
          <div
            key={seg.id || idx}
            style={{
              padding: "0.85rem 1rem",
              borderRadius: "var(--radius-md)",
              background: "rgba(255,255,255,0.03)",
              border: "1px solid var(--border-subtle)",
              borderLeft: `3px solid ${color}`,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem", marginBottom: "0.3rem" }}>
              <span style={{ fontWeight: 600, fontSize: "0.84rem", color }}>{speakerLabel}</span>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                {seg.language ? <Badge tone="info">{seg.language}</Badge> : null}
                <span className="mm-mono" style={{ fontSize: "0.76rem", color: "var(--text-muted)" }}>
                  {seg.timestamp || "00:00"}
                </span>
              </div>
            </div>
            <p style={{ margin: 0, fontSize: "0.9rem", lineHeight: 1.55 }}>
              {renderHighlighted(seg.text || "")}
            </p>
          </div>
        );
      })}
    </div>
  );
}
