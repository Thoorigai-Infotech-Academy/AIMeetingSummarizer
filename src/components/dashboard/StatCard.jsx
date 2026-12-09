import { ArrowUpRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import GlassCard from "@/components/common/GlassCard";

export default function StatCard({ title, value, subtitle, to = "/meetings", hero = false }) {
  const navigate = useNavigate();

  return (
    <GlassCard
      hero={hero}
      hoverLift={!hero}
      style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: 148 }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "0.5rem" }}>
        <h2 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 600 }}>{title}</h2>
        <button
          type="button"
          aria-label={`Open ${title}`}
          onClick={() => navigate(to)}
          style={{
            width: 34,
            height: 34,
            borderRadius: "50%",
            display: "grid",
            placeItems: "center",
            cursor: "pointer",
            border: hero ? "none" : "1px solid var(--border-strong)",
            background: hero ? "#ffffff" : "rgba(255,255,255,0.04)",
            color: hero ? "#2b1d78" : "var(--text-primary)",
          }}
        >
          <ArrowUpRight size={17} />
        </button>
      </div>

      <p
        className="mm-mono"
        style={{
          margin: "0.9rem 0 0.35rem",
          fontSize: "2.35rem",
          fontWeight: 700,
          lineHeight: 1.05,
          letterSpacing: "-0.04em",
        }}
      >
        {value}
      </p>

      <p
        style={{
          margin: 0,
          fontSize: "0.8rem",
          color: hero ? "rgba(248, 250, 255, 0.82)" : "var(--text-secondary)",
        }}
      >
        {subtitle}
      </p>
    </GlassCard>
  );
}
