import { useState } from "react";
import { NavLink } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarDays, FolderKanban, LayoutDashboard, Menu, Mic, X } from "lucide-react";
import { NAV_SECTIONS } from "./Sidebar";

const PRIMARY_TABS = [
  { to: "/dashboard", label: "Home", icon: LayoutDashboard },
  { to: "/meetings", label: "Meetings", icon: FolderKanban },
  { to: "/record", label: "Record", icon: Mic },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
];

export default function MobileTabBar() {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="mm-mobile-bar">
      <AnimatePresence>
        {drawerOpen ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="mm-glass mm-scroll"
            style={{
              position: "fixed",
              left: 12,
              right: 12,
              bottom: 78,
              maxHeight: "65dvh",
              overflowY: "auto",
              zIndex: 60,
              padding: "1rem",
              boxShadow: "var(--shadow-popover)",
              background: "var(--bg-card-elevated)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
              <strong style={{ fontSize: "0.95rem" }}>All MeetMind AI Pages</strong>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setDrawerOpen(false)}
                style={{ background: "transparent", border: "none", color: "var(--text-secondary)", cursor: "pointer" }}
              >
                <X size={18} />
              </button>
            </div>
            {NAV_SECTIONS.map((sec) => (
              <div key={sec.title} style={{ marginBottom: "0.9rem" }}>
                <p style={{ margin: "0 0 0.3rem", fontSize: "0.7rem", textTransform: "uppercase", color: "var(--text-muted)" }}>
                  {sec.title}
                </p>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "0.35rem" }}>
                  {sec.items.map(({ to, label, icon: Icon }) => (
                    <NavLink
                      key={to}
                      to={to}
                      onClick={() => setDrawerOpen(false)}
                      style={({ isActive }) => ({
                        display: "flex",
                        alignItems: "center",
                        gap: "0.45rem",
                        padding: "0.5rem 0.65rem",
                        borderRadius: 10,
                        textDecoration: "none",
                        fontSize: "0.82rem",
                        color: isActive ? "#fff" : "var(--text-secondary)",
                        background: isActive ? "rgba(91, 108, 255, 0.25)" : "rgba(255,255,255,0.03)",
                      })}
                    >
                      <Icon size={15} />
                      <span>{label}</span>
                    </NavLink>
                  ))}
                </div>
              </div>
            ))}
          </motion.div>
        ) : null}
      </AnimatePresence>

      <nav
        aria-label="Mobile Navigation"
        className="mm-glass"
        style={{
          position: "fixed",
          left: 12,
          right: 12,
          bottom: 10,
          zIndex: 55,
          padding: "0.35rem",
          borderRadius: "var(--radius-pill)",
          background: "var(--bg-card-elevated)",
        }}
      >
        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 2 }}>
          {PRIMARY_TABS.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                style={({ isActive }) => ({
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 2,
                  padding: "0.4rem 0.2rem",
                  borderRadius: "var(--radius-pill)",
                  textDecoration: "none",
                  fontSize: "0.7rem",
                  fontWeight: isActive ? 600 : 400,
                  color: isActive ? "#fff" : "var(--text-secondary)",
                  background: isActive ? "rgba(91, 108, 255, 0.3)" : "transparent",
                })}
              >
                <Icon size={17} />
                <span>{label}</span>
              </NavLink>
            </li>
          ))}
          <li>
            <button
              type="button"
              onClick={() => setDrawerOpen((o) => !o)}
              style={{
                width: "100%",
                height: "100%",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 2,
                padding: "0.4rem 0.2rem",
                borderRadius: "var(--radius-pill)",
                border: "none",
                background: drawerOpen ? "rgba(139, 92, 246, 0.28)" : "transparent",
                color: drawerOpen ? "#fff" : "var(--text-secondary)",
                fontSize: "0.7rem",
                cursor: "pointer",
              }}
            >
              <Menu size={17} />
              <span>More</span>
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
}
