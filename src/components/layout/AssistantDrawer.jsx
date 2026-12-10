import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bot, Send, X } from "lucide-react";
import { chatbotService } from "@/services/chatbotService";

export default function AssistantDrawer({ open, onClose }) {
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Ask me about decisions, action items, or speakers across your meetings.",
    },
  ]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);

  const handleSend = async (e) => {
    e.preventDefault();
    const trimmed = prompt.trim();
    if (!trimmed || sending) return;

    const nextHistory = [...messages, { role: "user", text: trimmed }];
    setMessages(nextHistory);
    setPrompt("");
    setError(null);
    setSending(true);

    try {
      const data = await chatbotService.ask({ question: trimmed, history: nextHistory });
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: data?.answer || "Response received from backend." },
      ]);
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <AnimatePresence>
      {open ? (
        <motion.aside
          aria-label="Quick AI Assistant"
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 24 }}
          transition={{ duration: 0.28 }}
          className="mm-glass"
          style={{
            width: 320,
            minWidth: 300,
            display: "flex",
            flexDirection: "column",
            padding: "1rem",
            gap: "0.75rem",
            background: "var(--bg-card-elevated)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <Bot size={18} style={{ color: "var(--mm-accent-violet)" }} />
              <strong style={{ fontSize: "0.95rem" }}>MeetMind Copilot</strong>
            </div>
            <button
              type="button"
              aria-label="Close AI Copilot"
              onClick={onClose}
              style={{ background: "transparent", border: "none", color: "var(--text-secondary)", cursor: "pointer" }}
            >
              <X size={17} />
            </button>
          </div>

          <div className="mm-scroll" style={{ flex: 1, maxHeight: "62vh", overflowY: "auto", display: "flex", flexDirection: "column", gap: "0.6rem" }}>
            {messages.map((m, idx) => (
              <div
                key={idx}
                style={{
                  padding: "0.65rem 0.8rem",
                  borderRadius: 12,
                  fontSize: "0.84rem",
                  background: m.role === "user" ? "rgba(91, 108, 255, 0.24)" : "rgba(255, 255, 255, 0.04)",
                  border: "1px solid var(--border-subtle)",
                  alignSelf: m.role === "user" ? "flex-end" : "stretch",
                }}
              >
                {m.text}
              </div>
            ))}
            {error ? (
              <p style={{ margin: 0, fontSize: "0.8rem", color: "#fca5a5" }}>
                Backend unavailable: {error}
              </p>
            ) : null}
          </div>

          <form onSubmit={handleSend} style={{ display: "flex", gap: "0.45rem" }}>
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ask a meeting question..."
              className="mm-input"
              style={{ height: 38, fontSize: "0.84rem" }}
            />
            <button type="submit" disabled={sending} className="mm-btn-primary" style={{ height: 38, width: 38, padding: 0 }}>
              <Send size={15} />
            </button>
          </form>
        </motion.aside>
      ) : null}
    </AnimatePresence>
  );
}
