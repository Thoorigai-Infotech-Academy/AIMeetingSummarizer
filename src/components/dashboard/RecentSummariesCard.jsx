import { Link } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";
import GlassCard from "@/components/common/GlassCard";
import Badge from "@/components/common/Badge";
import EmptyState from "@/components/common/EmptyState";
import { formatDate } from "@/utils/formatters";

export default function RecentSummariesCard({ summaries = [] }) {
  return (
    <GlassCard style={{ display: "flex", flexDirection: "column", gap: "0.9rem" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Sparkles size={18} style={{ color: "var(--mm-accent-violet)" }} />
          <h2 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 600 }}>Recent AI Summaries</h2>
        </div>
        <Link to="/summary" style={{ fontSize: "0.82rem", color: "var(--mm-400)", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4 }}>
          <span>All summaries</span>
          <ArrowRight size={14} />
        </Link>
      </div>

      {summaries.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No AI summaries yet"
          description="Generate or fetch meeting summaries from your FastAPI backend."
        />
      ) : (
        <div style={{ display: "grid", gap: "0.75rem" }}>
          {summaries.slice(0, 4).map((item) => (
            <div
              key={item.id}
              style={{
                padding: "0.85rem 1rem",
                borderRadius: "var(--radius-md)",
                background: "rgba(255,255,255,0.03)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                <strong style={{ fontSize: "0.92rem" }}>{item.title}</strong>
                <Badge tone="violet">{item.language || "EN"}</Badge>
              </div>
              <p style={{ margin: "0.4rem 0", fontSize: "0.84rem", color: "var(--text-secondary)" }}>
                {item.shortSummary}
              </p>
              <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                {formatDate(item.createdAt)}
              </span>
            </div>
          ))}
        </div>
      )}
    </GlassCard>
  );
}
