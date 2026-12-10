import { useCallback, useEffect, useState } from "react";
import GlassCard from "@/components/common/GlassCard";
import ActivityChart from "@/components/analytics/ActivityChart";
import SpeakerParticipationChart from "@/components/analytics/SpeakerParticipationChart";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import ErrorBanner from "@/components/common/ErrorBanner";
import { analyticsService } from "@/services/analyticsService";

export default function AnalyticsPage() {
  const [range, setRange] = useState("30d");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [overview, setOverview] = useState({
    totalRecordingHours: 0,
    meetingFrequency: 0,
    actionCompletionRate: 0,
    productivityInsights: [],
    activitySeries: [],
  });
  const [speakerStats, setSpeakerStats] = useState([]);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ov, sp] = await Promise.all([
        analyticsService.getOverview(range),
        analyticsService.getSpeakerStats(range),
      ]);
      setOverview({
        totalRecordingHours: ov?.total_recording_hours ?? 0,
        meetingFrequency: ov?.meeting_frequency ?? 0,
        actionCompletionRate: ov?.action_completion_rate ?? 0,
        productivityInsights: ov?.productivity_insights || [],
        activitySeries: ov?.activity_series || [],
      });
      setSpeakerStats(Array.isArray(sp) ? sp : sp?.speakers || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: "1.65rem", letterSpacing: "-0.03em" }}>Analytics</h1>
          <p style={{ margin: "0.2rem 0 0", fontSize: "0.86rem", color: "var(--text-secondary)" }}>
            Meeting hours, weekly/monthly trends, speaker participation, and task completion rate.
          </p>
        </div>

        <div style={{ display: "flex", gap: "0.4rem" }}>
          {["7d", "30d", "90d"].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={range === r ? "mm-btn-primary" : "mm-btn-ghost"}
              style={{ height: 35, padding: "0 0.9rem", fontSize: "0.82rem", textTransform: "uppercase" }}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {error ? <ErrorBanner message={error} onRetry={loadAnalytics} /> : null}

      {loading ? (
        <LoadingSpinner label="Loading analytics charts..." />
      ) : (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "0.9rem" }}>
            <GlassCard hero>
              <span style={{ fontSize: "0.82rem", opacity: 0.85 }}>Total Meeting Hours</span>
              <p className="mm-mono" style={{ margin: "0.45rem 0 0", fontSize: "2rem", fontWeight: 700 }}>
                {overview.totalRecordingHours}h
              </p>
            </GlassCard>
            <GlassCard>
              <span style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>Meeting Frequency</span>
              <p className="mm-mono" style={{ margin: "0.45rem 0 0", fontSize: "2rem", fontWeight: 700 }}>
                {overview.meetingFrequency}/wk
              </p>
            </GlassCard>
            <GlassCard>
              <span style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>Action Item Completion</span>
              <p className="mm-mono" style={{ margin: "0.45rem 0 0", fontSize: "2rem", fontWeight: 700 }}>
                {overview.actionCompletionRate}%
              </p>
            </GlassCard>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))", gap: "1rem" }}>
            <ActivityChart data={overview.activitySeries} title="Weekly & Monthly Meeting Statistics" />
            <SpeakerParticipationChart data={speakerStats} />
          </div>

          <GlassCard>
            <h2 style={{ margin: "0 0 0.5rem", fontSize: "1.02rem" }}>Productivity Insights</h2>
            {overview.productivityInsights.length ? (
              <ul style={{ margin: 0, paddingLeft: "1.15rem", fontSize: "0.88rem", color: "var(--text-secondary)" }}>
                {overview.productivityInsights.map((ins, i) => <li key={i}>{ins}</li>)}
              </ul>
            ) : (
              <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--text-muted)" }}>
                Insights will populate automatically when backend analytics data is available.
              </p>
            )}
          </GlassCard>
        </>
      )}
    </div>
  );
}
