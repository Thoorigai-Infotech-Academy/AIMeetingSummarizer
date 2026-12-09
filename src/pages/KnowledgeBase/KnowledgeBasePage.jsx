import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, Search } from "lucide-react";
import GlassCard from "@/components/common/GlassCard";
import Badge from "@/components/common/Badge";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import ErrorBanner from "@/components/common/ErrorBanner";
import EmptyState from "@/components/common/EmptyState";
import { knowledgeBaseService } from "@/services/knowledgeBaseService";
import { formatDate } from "@/utils/formatters";

export default function KnowledgeBasePage() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all"); // all | discussions | summaries
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const runSearch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await knowledgeBaseService.search({ query, filter });
      setRecords(Array.isArray(res) ? res : res?.results || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [query, filter]);

  useEffect(() => {
    runSearch();
  }, [runSearch]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div>
        <h1 style={{ margin: 0, fontSize: "1.65rem", letterSpacing: "-0.03em" }}>Knowledge Base</h1>
        <p style={{ margin: "0.2rem 0 0", fontSize: "0.86rem", color: "var(--text-secondary)" }}>
          Search past meeting discussions, AI summaries, and related sessions.
        </p>
      </div>

      <GlassCard style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ position: "relative", flex: "1 1 260px", maxWidth: 460 }}>
          <Search size={16} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search discussions, decisions, summaries..."
            className="mm-input"
            style={{ paddingLeft: "2.25rem" }}
          />
        </div>

        <div style={{ display: "flex", gap: "0.4rem" }}>
          {[
            { id: "all", label: "All" },
            { id: "discussions", label: "Discussions" },
            { id: "summaries", label: "Summaries" },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={filter === f.id ? "mm-btn-primary" : "mm-btn-ghost"}
              style={{ height: 36, fontSize: "0.82rem" }}
            >
              {f.label}
            </button>
          ))}
        </div>
      </GlassCard>

      {error ? <ErrorBanner message={error} onRetry={runSearch} /> : null}

      {loading ? (
        <LoadingSpinner label="Searching knowledge base..." />
      ) : records.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No knowledge base entries found"
          description="Try another search query or connect the FastAPI knowledge base endpoint."
        />
      ) : (
        <div style={{ display: "grid", gap: "0.8rem" }}>
          {records.map((rec) => (
            <GlassCard key={rec.id} hoverLift>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", marginBottom: 6 }}>
                <Link to={`/meetings/${rec.id}`} style={{ fontSize: "1.02rem", fontWeight: 600, color: "var(--text-primary)", textDecoration: "none" }}>
                  {rec.title}
                </Link>
                <Badge tone="primary">{formatDate(rec.date)}</Badge>
              </div>
              <p style={{ margin: 0, fontSize: "0.86rem", color: "var(--text-secondary)" }}>
                {rec.excerpt || rec.summary}
              </p>
            </GlassCard>
          ))}
        </div>
      )}
    </div>
  );
}
