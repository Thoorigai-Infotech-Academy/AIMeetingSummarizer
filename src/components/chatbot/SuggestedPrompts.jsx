import { Sparkles } from "lucide-react";

export const SUGGESTED_QUESTIONS = [
  "What were the main decisions?",
  "What tasks were assigned?",
  "Who discussed the project deadline?",
  "Summarize the previous meeting.",
  "What topics were discussed?",
];

export default function SuggestedPrompts({ onSelect, disabled = false }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
      {SUGGESTED_QUESTIONS.map((q) => (
        <button
          key={q}
          type="button"
          disabled={disabled}
          onClick={() => onSelect?.(q)}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.35rem",
            padding: "0.42rem 0.8rem",
            borderRadius: "var(--radius-pill)",
            background: "rgba(91, 108, 255, 0.12)",
            border: "1px solid rgba(91, 108, 255, 0.28)",
            color: "var(--text-primary)",
            fontSize: "0.8rem",
            cursor: disabled ? "not-allowed" : "pointer",
          }}
        >
          <Sparkles size={13} style={{ color: "var(--mm-400)" }} />
          <span>{q}</span>
        </button>
      ))}
    </div>
  );
}
