const TONES = {
  primary: { color: "#a5b4fc", bg: "rgba(91, 108, 255, 0.18)" },
  violet: { color: "#c4b5fd", bg: "rgba(139, 92, 246, 0.18)" },
  success: { color: "#4ade80", bg: "var(--status-success-bg)" },
  warning: { color: "#fbbf24", bg: "var(--status-warning-bg)" },
  danger: { color: "#f87171", bg: "var(--status-danger-bg)" },
  info: { color: "#38bdf8", bg: "var(--status-info-bg)" },
};

export default function Badge({ children, tone = "primary" }) {
  const style = TONES[tone] || TONES.primary;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "0.35rem",
        padding: "0.22rem 0.65rem",
        borderRadius: "var(--radius-pill)",
        fontSize: "0.75rem",
        fontWeight: 600,
        color: style.color,
        background: style.bg,
        border: `1px solid color-mix(in srgb, ${style.color} 30%, transparent)`,
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </span>
  );
}
