import GlassCard from "@/components/common/GlassCard";
import Badge from "@/components/common/Badge";
import { formatDate, formatDuration } from "@/utils/formatters";

export default function ReportPreview({ reportData }) {
  if (!reportData) return null;

  return (
    <GlassCard style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.75rem" }}>
        <div>
          <Badge tone="primary">Report Preview</Badge>
          <h3 style={{ margin: "0.4rem 0 0.2rem", fontSize: "1.2rem" }}>
            {reportData.title || "Untitled Meeting Report"}
          </h3>
          <p style={{ margin: 0, fontSize: "0.82rem", color: "var(--text-secondary)" }}>
            Date: {formatDate(reportData.date)} • Duration: {formatDuration(reportData.duration_seconds || 0)}
          </p>
        </div>
      </div>

      <div>
        <h4 style={{ margin: "0 0 0.3rem", fontSize: "0.9rem", color: "var(--mm-400)" }}>Participants & Speakers</h4>
        <p style={{ margin: 0, fontSize: "0.86rem", color: "var(--text-secondary)" }}>
          {(reportData.participants || []).join(", ") || "Not specified"}
        </p>
      </div>

      <div>
        <h4 style={{ margin: "0 0 0.3rem", fontSize: "0.9rem", color: "var(--mm-400)" }}>AI Summary</h4>
        <p style={{ margin: 0, fontSize: "0.88rem", lineHeight: 1.55 }}>
          {reportData.summary || "Summary will appear once fetched from the backend."}
        </p>
      </div>

      <div>
        <h4 style={{ margin: "0 0 0.3rem", fontSize: "0.9rem", color: "var(--mm-400)" }}>Key Decisions</h4>
        <ul style={{ margin: 0, paddingLeft: "1.1rem", fontSize: "0.86rem", color: "var(--text-secondary)" }}>
          {(reportData.decisions || []).length ? (
            reportData.decisions.map((d, i) => <li key={i}>{d}</li>)
          ) : (
            <li>No decisions recorded yet.</li>
          )}
        </ul>
      </div>

      <div>
        <h4 style={{ margin: "0 0 0.3rem", fontSize: "0.9rem", color: "var(--mm-400)" }}>Action Items</h4>
        <ul style={{ margin: 0, paddingLeft: "1.1rem", fontSize: "0.86rem", color: "var(--text-secondary)" }}>
          {(reportData.action_items || []).length ? (
            reportData.action_items.map((a, i) => (
              <li key={i}>
                {typeof a === "string" ? a : `${a.title || a.task} — ${a.assignee || "Unassigned"}`}
              </li>
            ))
          ) : (
            <li>No action items recorded yet.</li>
          )}
        </ul>
      </div>
    </GlassCard>
  );
}
