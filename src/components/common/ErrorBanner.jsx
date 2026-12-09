import { AlertTriangle, RefreshCw } from "lucide-react";

export default function ErrorBanner({
  title = "Backend Connection Unavailable",
  message = "Could not reach the FastAPI server. Verify VITE_API_BASE_URL is running.",
  onRetry,
}) {
  return (
    <div
      role="alert"
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "1rem",
        padding: "1rem 1.25rem",
        borderRadius: "var(--radius-md)",
        background: "var(--status-danger-bg)",
        border: "1px solid rgba(239, 68, 68, 0.35)",
        color: "#fecaca",
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem" }}>
        <AlertTriangle size={20} style={{ color: "var(--status-danger)", flexShrink: 0, marginTop: 2 }} />
        <div>
          <p style={{ margin: 0, fontWeight: 600, fontSize: "0.92rem", color: "#fff" }}>{title}</p>
          <p style={{ margin: "0.2rem 0 0", fontSize: "0.84rem", opacity: 0.9 }}>{message}</p>
        </div>
      </div>
      {onRetry ? (
        <button type="button" onClick={onRetry} className="mm-btn-ghost" style={{ height: 36, fontSize: "0.84rem" }}>
          <RefreshCw size={14} />
          Retry
        </button>
      ) : null}
    </div>
  );
}
