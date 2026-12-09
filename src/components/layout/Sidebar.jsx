import { NavLink } from "react-router-dom";
import {
  AudioLines,
  BookOpen,
  Bot,
  CalendarDays,
  ChartNoAxesColumn,
  CheckSquare,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  Languages,
  LayoutDashboard,
  Mic,
  Radio,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  UserRound,
  Users,
} from "lucide-react";

export const NAV_SECTIONS = [
  {
    title: "Workspace",
    items: [
      { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { to: "/meetings", label: "Meetings", icon: FolderKanban },
      { to: "/calendar", label: "Calendar", icon: CalendarDays },
      { to: "/knowledge-base", label: "Knowledge Base", icon: BookOpen },
    ],
  },
  {
    title: "Capture & Audio",
    items: [
      { to: "/record", label: "Record Audio", icon: Mic },
      { to: "/upload", label: "Upload Audio", icon: UploadCloud },
      { to: "/live-transcription", label: "Live Transcription", icon: Radio },
      { to: "/audio-enhancement", label: "Audio Cleanup", icon: AudioLines },
    ],
  },
  {
    title: "AI Intelligence",
    items: [
      { to: "/summary", label: "AI Summary", icon: Sparkles },
      { to: "/speakers", label: "Speakers", icon: Users },
      { to: "/action-items", label: "Action Items", icon: CheckSquare },
      { to: "/chatbot", label: "Meeting Chatbot", icon: Bot },
      { to: "/translation", label: "Translation", icon: Languages },
    ],
  },
  {
    title: "Insights & System",
    items: [
      { to: "/analytics", label: "Analytics", icon: ChartNoAxesColumn },
      { to: "/reports", label: "Reports", icon: FileSpreadsheet },
      { to: "/profile", label: "Profile", icon: UserRound },
      { to: "/settings", label: "Settings & Security", icon: ShieldCheck },
    ],
  },
];

export default function Sidebar() {
  return (
    <aside
      aria-label="Primary Sidebar"
      className="mm-glass mm-scroll mm-desktop-sidebar"
      style={{
        width: 256,
        minWidth: 256,
        height: "calc(100dvh - 28px)",
        position: "sticky",
        top: 14,
        display: "flex",
        flexDirection: "column",
        padding: "1.15rem 0.75rem",
        overflowY: "auto",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "0.7rem", padding: "0.2rem 0.65rem 1.15rem" }}>
        <div
          style={{
            width: 38,
            height: 38,
            borderRadius: 12,
            background: "linear-gradient(135deg, var(--mm-accent), var(--mm-accent-violet))",
            display: "grid",
            placeItems: "center",
            boxShadow: "0 8px 20px -6px rgba(91, 108, 255, 0.7)",
          }}
        >
          <FileText size={19} color="#fff" />
        </div>
        <div>
          <span style={{ display: "block", fontWeight: 700, fontSize: "1.05rem", letterSpacing: "-0.02em" }}>
            MeetMind AI
          </span>
          <span style={{ display: "block", fontSize: "0.72rem", color: "var(--text-muted)" }}>
            Ultimate Edition
          </span>
        </div>
      </div>

      <nav style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}>
        {NAV_SECTIONS.map((section) => (
          <div key={section.title}>
            <p
              style={{
                margin: "0 0 0.35rem 0.65rem",
                fontSize: "0.7rem",
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: "0.06em",
                color: "var(--text-muted)",
              }}
            >
              {section.title}
            </p>
            <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: "2px" }}>
              {section.items.map(({ to, label, icon: Icon }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    style={({ isActive }) => ({
                      display: "flex",
                      alignItems: "center",
                      gap: "0.7rem",
                      padding: "0.55rem 0.75rem",
                      borderRadius: "var(--radius-sm)",
                      textDecoration: "none",
                      fontSize: "0.88rem",
                      fontWeight: isActive ? 600 : 400,
                      color: isActive ? "#ffffff" : "var(--text-secondary)",
                      background: isActive
                        ? "linear-gradient(90deg, rgba(91, 108, 255, 0.25), rgba(139, 92, 246, 0.12))"
                        : "transparent",
                      borderLeft: isActive ? "3px solid var(--mm-accent)" : "3px solid transparent",
                      transition: "background-color 0.2s ease, color 0.2s ease",
                    })}
                  >
                    <Icon size={17} />
                    <span>{label}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
}
