import { useNavigate } from "react-router-dom";
import { Bot, LogOut, Mic, Search, UploadCloud } from "lucide-react";
import Avatar from "@/components/common/Avatar";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";

export default function TopBar({ searchValue = "", onSearchChange, onToggleAssistant }) {
  const { user, logout } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    addToast("Signed out of MeetMind AI", "info");
    navigate("/login");
  };

  return (
    <header
      className="mm-glass"
      style={{
        padding: "0.7rem 1rem",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "0.85rem",
        flexWrap: "wrap",
      }}
    >
      <div style={{ position: "relative", flex: "1 1 240px", maxWidth: 400 }}>
        <Search
          size={16}
          style={{
            position: "absolute",
            left: 12,
            top: "50%",
            transform: "translateY(-50%)",
            color: "var(--text-muted)",
            pointerEvents: "none",
          }}
        />
        <input
          type="search"
          aria-label="Global workspace search"
          value={searchValue}
          onChange={(e) => onSearchChange?.(e.target.value)}
          placeholder="Search meetings, transcripts, summaries..."
          className="mm-input"
          style={{ height: 38, paddingLeft: "2.25rem", borderRadius: "var(--radius-pill)", fontSize: "0.86rem" }}
        />
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", flexWrap: "wrap" }}>
        <button
          type="button"
          onClick={() => navigate("/record")}
          className="mm-btn-primary"
          style={{ height: 36, padding: "0 0.95rem", fontSize: "0.82rem" }}
        >
          <Mic size={14} />
          <span>Record</span>
        </button>

        <button
          type="button"
          onClick={() => navigate("/upload")}
          className="mm-btn-ghost"
          style={{ height: 36, padding: "0 0.95rem", fontSize: "0.82rem" }}
        >
          <UploadCloud size={14} />
          <span>Upload</span>
        </button>

        <button
          type="button"
          aria-label="Toggle AI Assistant Panel"
          onClick={onToggleAssistant}
          className="mm-btn-ghost"
          style={{ height: 36, padding: "0 0.85rem", fontSize: "0.82rem" }}
        >
          <Bot size={15} style={{ color: "var(--mm-accent-violet)" }} />
          <span>AI Panel</span>
        </button>

        <button
          type="button"
          onClick={() => navigate("/profile")}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.55rem",
            background: "transparent",
            border: "none",
            color: "var(--text-primary)",
            cursor: "pointer",
            padding: "2px 6px",
            borderRadius: "var(--radius-pill)",
          }}
        >
          <Avatar name={user?.name || "Workspace User"} size={34} />
          <span style={{ fontSize: "0.85rem", fontWeight: 500 }}>{user?.name || "Workspace User"}</span>
        </button>

        <button
          type="button"
          aria-label="Sign out"
          onClick={handleLogout}
          className="mm-btn-ghost"
          style={{ height: 36, width: 36, padding: 0 }}
        >
          <LogOut size={15} />
        </button>
      </div>
    </header>
  );
}
