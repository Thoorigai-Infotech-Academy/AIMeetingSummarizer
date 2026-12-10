import { useCallback, useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { Calendar, Clock, Sparkles } from "lucide-react";
import StatCard from "@/components/dashboard/StatCard";
import QuickActionsCard from "@/components/dashboard/QuickActionsCard";
import RecentSummariesCard from "@/components/dashboard/RecentSummariesCard";
import ActivityChart from "@/components/analytics/ActivityChart";
import GlassCard from "@/components/common/GlassCard";
import Badge from "@/components/common/Badge";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import ErrorBanner from "@/components/common/ErrorBanner";
import EmptyState from "@/components/common/EmptyState";
import { analyticsService } from "@/services/analyticsService";
import { meetingsService } from "@/services/meetingsService";
import { formatDate, formatDuration } from "@/utils/formatters";

export default function DashboardPage() {
  const { searchQuery = "" } = useOutletContext() || {};
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [overview, setOverview] = useState({
    totalMeetings: 0,
    totalRecordingHours: 0,
    totalTranscripts: 0,
    pendingActionItems: 0,
    activitySeries: [],
  });
  const [recentMeetings, setRecentMeetings] = useState([]);
  const [upcomingMeetings, setUpcomingMeetings] = useState([]);
  const [recentSummaries, setRecentSummaries] = useState([]);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsRes, meetingsRes] = await Promise.all([
        analyticsService.getOverview("30d"),
        meetingsService.list({ limit: 12 }),
      ]);

      const list = Array.isArray(meetingsRes) ? meetingsRes : meetingsRes?.items || [];
      setOverview({
        totalMeetings: statsRes?.total_meetings ?? list.length,
        totalRecordingHours: statsRes?.total_recording_hours ?? 0,
        totalTranscripts: statsRes?.total_transcripts ?? 0,
        pendingActionItems: statsRes?.pending_action_items ?? 0,
        activitySeries: statsRes?.activity_series || [],
      });

      setRecentMeetings(list.filter((m) => m.status !== "upcoming").slice(0, 5));
      setUpcomingMeetings(list.filter((m) => m.status === "upcoming").slice(0, 4));
      setRecentSummaries(
        list
          .filter((m) => m.summary_preview || m.overview)
          .map((m) => ({
            id: m.id,
            title: m.title,
            shortSummary: m.summary_preview || m.overview,
            language: m.language || "EN",
            createdAt: m.date || m.created_at,
          }))
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const filteredRecent = recentMeetings.filter((m) =>
    !searchQuery.trim() ? true : m.title?.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  if (loading) return <LoadingSpinner label="Syncing workspace analytics..." fullHeight />;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div>
        <h1 style={{ margin: 0, fontSize: "clamp(1.5rem, 2.5vw, 2.05rem)", letterSpacing: "-0.03em" }}>
          Dashboard
        </h1>
        <p style={{ margin: "0.2rem 0 0", fontSize: "0.88rem", color: "var(--text-secondary)" }}>
          Real-time overview of recordings, transcripts, action items, and AI summaries.
        </p>
      </div>

      {error ? (
        <ErrorBanner
          title="Could Not Load Dashboard Metrics"
          message={`${error} — Connect FastAPI endpoints /analytics/overview and /meetings to populate live metrics.`}
          onRetry={loadDashboard}
        />
      ) : null}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
          gap: "0.9rem",
        }}
      >
        <StatCard
          hero
          title="Total Meetings"
          value={overview.totalMeetings}
          subtitle="Recorded & imported sessions"
          to="/meetings"
        />
        <StatCard
          title="Total Recording Hours"
          value={`${overview.totalRecordingHours}h`}
          subtitle="Cumulative audio duration"
          to="/analytics"
        />
        <StatCard
          title="Total Transcripts"
          value={overview.totalTranscripts}
          subtitle="Generated & streamed captions"
          to="/live-transcription"
        />
        <StatCard
          title="Pending Action Items"
          value={overview.pendingActionItems}
          subtitle="Open follow-up tasks"
          to="/action-items"
        />
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          gap: "1rem",
        }}
      >
        <ActivityChart data={overview.activitySeries} title="Productivity & Meeting Activity" />
        <QuickActionsCard />
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          gap: "1rem",
        }}
      >
        <GlassCard style={{ display: "flex", flexDirection: "column", gap: "0.8rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 600 }}>Recent Meetings</h2>
            <Link to="/meetings" style={{ fontSize: "0.82rem", color: "var(--mm-400)", textDecoration: "none" }}>
              View all
            </Link>
          </div>

          {filteredRecent.length === 0 ? (
            <EmptyState
              title="No recent meetings found"
              description="Record audio, upload a file, or start your FastAPI backend."
            />
          ) : (
            <div style={{ display: "grid", gap: "0.6rem" }}>
              {filteredRecent.map((m) => (
                <Link
                  key={m.id}
                  to={`/meetings/${m.id}`}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "0.75rem",
                    padding: "0.75rem 0.9rem",
                    borderRadius: "var(--radius-sm)",
                    background: "rgba(255,255,255,0.03)",
                    border: "1px solid var(--border-subtle)",
                    textDecoration: "none",
                    color: "var(--text-primary)",
                  }}
                >
                  <div>
                    <strong style={{ display: "block", fontSize: "0.9rem" }}>{m.title}</strong>
                    <span style={{ fontSize: "0.76rem", color: "var(--text-muted)" }}>
                      {formatDate(m.date || m.created_at)} • <Clock size={12} style={{ display: "inline", verticalAlign: "-1px" }} />{" "}
                      {formatDuration(m.duration_seconds || 0)}
                    </span>
                  </div>
                  <Badge tone="primary">{m.status || "ready"}</Badge>
                </Link>
              ))}
            </div>
          )}
        </GlassCard>

        <GlassCard style={{ display: "flex", flexDirection: "column", gap: "0.8rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 600 }}>Upcoming Meetings</h2>
            <Link to="/calendar" style={{ fontSize: "0.82rem", color: "var(--mm-400)", textDecoration: "none" }}>
              Calendar
            </Link>
          </div>

          {upcomingMeetings.length === 0 ? (
            <EmptyState
              icon={Calendar}
              title="No upcoming sessions scheduled"
              description="Schedule a new meeting from the Calendar page."
            />
          ) : (
            <div style={{ display: "grid", gap: "0.6rem" }}>
              {upcomingMeetings.map((u) => (
                <div
                  key={u.id}
                  style={{
                    padding: "0.75rem 0.9rem",
                    borderRadius: "var(--radius-sm)",
                    background: "rgba(255,255,255,0.03)",
                    border: "1px solid var(--border-subtle)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <div>
                    <strong style={{ display: "block", fontSize: "0.9rem" }}>{u.title}</strong>
                    <span style={{ fontSize: "0.76rem", color: "var(--text-secondary)" }}>
                      {formatDate(u.date || u.scheduled_at)}
                    </span>
                  </div>
                  <Badge tone="info">Scheduled</Badge>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>

      <RecentSummariesCard summaries={recentSummaries} />
    </div>
  );
}
