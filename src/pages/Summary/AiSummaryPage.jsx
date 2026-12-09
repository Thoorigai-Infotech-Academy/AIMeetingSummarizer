import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Check, Copy, Download, Sparkles } from "lucide-react";
import GlassCard from "@/components/common/GlassCard";
import MagneticButton from "@/components/common/MagneticButton";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import ErrorBanner from "@/components/common/ErrorBanner";
import EmptyState from "@/components/common/EmptyState";
import { summaryService } from "@/services/summaryService";
import { downloadTextFile } from "@/utils/formatters";
import { useToast } from "@/context/ToastContext";

export default function AiSummaryPage() {
  const [searchParams] = useSearchParams();
  const meetingId = searchParams.get("meetingId") || "latest";
  const { addToast } = useToast();

  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await summaryService.getSummary(meetingId);
      setSummary(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [meetingId]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const handleGenerate = async () => {
    setGenerating(true);
    setError(null);
    try {
      const data = await summaryService.generateSummary(meetingId);
      setSummary(data);
      addToast("AI summary generated via FastAPI + Gemini", "success");
    } catch (err) {
      setError(err.message);
      addToast(err.message, "error");
    } finally {
      setGenerating(false);
    }
  };

  const buildMarkdown = () => {
    if (!summary) return "";
    return [
      `# ${summary.title || "AI Meeting Summary"}`,
      `## Short Summary\n${summary.short_summary || ""}`,
      `## Overview\n${summary.overview || ""}`,
      `## Detailed Summary\n${summary.detailed_summary || ""}`,
      `## Key Discussion Points\n${(summary.key_points || []).map((x) => `- ${x}`).join("\n")}`,
      `## Important Decisions\n${(summary.decisions || []).map((x) => `- ${x}`).join("\n")}`,
      `## Main Topics\n${(summary.topics || []).map((x) => `- ${x}`).join("\n")}`,
      `## Meeting Highlights\n${(summary.highlights || []).map((x) => `- ${x}`).join("\n")}`,
    ].join("\n\n");
  };

  const handleCopy = async () => {
    const text = buildMarkdown();
    if (!text) return;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    addToast("Summary copied to clipboard", "success");
    setTimeout(() => setCopied(false), 1800);
  };

  const handleExport = () => {
    const text = buildMarkdown();
    if (!text) return;
    downloadTextFile(`meeting-summary-${meetingId}.md`, text, "text/markdown;charset=utf-8");
    addToast("Summary exported as Markdown", "success");
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: "1.65rem", letterSpacing: "-0.03em" }}>AI Meeting Summary</h1>
          <p style={{ margin: "0.2rem 0 0", fontSize: "0.86rem", color: "var(--text-secondary)" }}>
            Structured overview, key points, decisions, topics, and highlights from Gemini via FastAPI.
          </p>
        </div>

        <div style={{ display: "flex", gap: "0.55rem", flexWrap: "wrap" }}>
          <MagneticButton variant="primary" disabled={generating} onClick={handleGenerate}>
            <Sparkles size={15} />
            <span>{generating ? "Generating..." : "Generate Summary"}</span>
          </MagneticButton>
          <button type="button" onClick={handleCopy} disabled={!summary} className="mm-btn-ghost" style={{ height: 44 }}>
            {copied ? <Check size={15} /> : <Copy size={15} />}
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>
          <button type="button" onClick={handleExport} disabled={!summary} className="mm-btn-ghost" style={{ height: 44 }}>
            <Download size={15} />
            <span>Export .MD</span>
          </button>
        </div>
      </div>

      {error ? <ErrorBanner message={error} onRetry={loadSummary} /> : null}

      {loading || generating ? (
        <LoadingSpinner label={generating ? "Synthesizing meeting summary..." : "Loading AI summary..."} />
      ) : !summary ? (
        <EmptyState
          icon={Sparkles}
          title="No summary available yet"
          description="Click Generate Summary to request a structured summary from your FastAPI backend."
        />
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "1rem" }}>
          <GlassCard hero style={{ gridColumn: "1 / -1" }}>
            <h2 style={{ margin: "0 0 0.4rem", fontSize: "1.15rem" }}>Short Summary & Overview</h2>
            <p style={{ margin: "0 0 0.6rem", fontSize: "0.95rem" }}>{summary.short_summary}</p>
            <p style={{ margin: 0, fontSize: "0.86rem", opacity: 0.88 }}>{summary.overview}</p>
          </GlassCard>

          <GlassCard style={{ gridColumn: "1 / -1" }}>
            <h2 style={{ margin: "0 0 0.5rem", fontSize: "1.05rem" }}>Detailed Summary</h2>
            <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--text-secondary)", lineHeight: 1.65 }}>
              {summary.detailed_summary}
            </p>
          </GlassCard>

          <GlassCard>
            <h2 style={{ margin: "0 0 0.6rem", fontSize: "1.02rem" }}>Key Discussion Points</h2>
            <ul style={{ margin: 0, paddingLeft: "1.15rem", fontSize: "0.88rem", display: "grid", gap: "0.4rem" }}>
              {(summary.key_points || []).map((pt, i) => <li key={i}>{pt}</li>)}
            </ul>
          </GlassCard>

          <GlassCard>
            <h2 style={{ margin: "0 0 0.6rem", fontSize: "1.02rem" }}>Important Decisions</h2>
            <ul style={{ margin: 0, paddingLeft: "1.15rem", fontSize: "0.88rem", display: "grid", gap: "0.4rem" }}>
              {(summary.decisions || []).map((dec, i) => <li key={i}>{dec}</li>)}
            </ul>
          </GlassCard>

          <GlassCard>
            <h2 style={{ margin: "0 0 0.6rem", fontSize: "1.02rem" }}>Main Topics</h2>
            <ul style={{ margin: 0, paddingLeft: "1.15rem", fontSize: "0.88rem", display: "grid", gap: "0.4rem" }}>
              {(summary.topics || []).map((top, i) => <li key={i}>{top}</li>)}
            </ul>
          </GlassCard>

          <GlassCard>
            <h2 style={{ margin: "0 0 0.6rem", fontSize: "1.02rem" }}>Meeting Highlights</h2>
            <ul style={{ margin: 0, paddingLeft: "1.15rem", fontSize: "0.88rem", display: "grid", gap: "0.4rem" }}>
              {(summary.highlights || []).map((hl, i) => <li key={i}>{hl}</li>)}
            </ul>
          </GlassCard>
        </div>
      )}
    </div>
  );
}
