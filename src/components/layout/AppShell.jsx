import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import TopBar from "./TopBar";
import MobileTabBar from "./MobileTabBar";
import AssistantDrawer from "./AssistantDrawer";

export default function AppShell() {
  const [searchQuery, setSearchQuery] = useState("");
  const [assistantOpen, setAssistantOpen] = useState(false);

  return (
    <div className="mm-ambient-bg" style={{ minHeight: "100dvh" }}>
      <div className="mm-shell-layout">
        <Sidebar />

        <div className="mm-main-column">
          <TopBar
            searchValue={searchQuery}
            onSearchChange={setSearchQuery}
            onToggleAssistant={() => setAssistantOpen((prev) => !prev)}
          />

          <main style={{ flex: 1, minWidth: 0 }}>
            <Outlet context={{ searchQuery, setSearchQuery }} />
          </main>
        </div>

        <AssistantDrawer open={assistantOpen} onClose={() => setAssistantOpen(false)} />
      </div>

      <MobileTabBar />
    </div>
  );
}
