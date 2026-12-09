import { Loader2 } from "lucide-react";

export default function LoadingSpinner({ label = "Loading...", fullHeight = false }) {
  return (
    <div
      role="status"
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "0.75rem",
        padding: "2.5rem 1rem",
        minHeight: fullHeight ? "55vh" : "180px",
        color: "var(--text-secondary)",
      }}
    >
      <Loader2
        size={28}
        style={{
          color: "var(--mm-accent)",
          animation: "spin 0.9s linear infinite",
        }}
      />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <span style={{ fontSize: "0.9rem", fontWeight: 500 }}>{label}</span>
    </div>
  );
}
