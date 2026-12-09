import { FolderOpen } from "lucide-react";

export default function EmptyState({
  icon: Icon = FolderOpen,
  title = "Nothing here yet",
  description = "Records will appear here once created or synced from your backend.",
  action,
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        padding: "3rem 1.5rem",
        borderRadius: "var(--radius-lg)",
        border: "1px dashed var(--border-strong)",
        background: "rgba(18, 25, 46, 0.35)",
      }}
    >
      <div
        style={{
          width: 48,
          height: 48,
          borderRadius: 14,
          display: "grid",
          placeItems: "center",
          background: "rgba(91, 108, 255, 0.15)",
          color: "var(--mm-400)",
          marginBottom: "0.9rem",
        }}
      >
        <Icon size={24} />
      </div>
      <h3 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 600 }}>{title}</h3>
      <p style={{ margin: "0.35rem 0 1.2rem", maxWidth: 400, fontSize: "0.88rem", color: "var(--text-secondary)" }}>
        {description}
      </p>
      {action}
    </div>
  );
}
