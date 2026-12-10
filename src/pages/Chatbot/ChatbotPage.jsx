import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Send, Trash2 } from "lucide-react";
import GlassCard from "@/components/common/GlassCard";
import MagneticButton from "@/components/common/MagneticButton";
import ChatMessage from "@/components/chatbot/ChatMessage";
import SuggestedPrompts from "@/components/chatbot/SuggestedPrompts";
import { chatbotService } from "@/services/chatbotService";
import { useToast } from "@/context/ToastContext";

export default function ChatbotPage() {
  const [searchParams] = useSearchParams();
  const meetingId = searchParams.get("meetingId") || "";
  const { addToast } = useToast();

  const [selectedMeetingId, setSelectedMeetingId] = useState(meetingId);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Hello! Ask questions about your meeting transcripts, action items, deadlines, or decisions.",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    },
  ]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    if (!selectedMeetingId) return;
    chatbotService
      .getHistory(selectedMeetingId)
      .then((res) => {
        if (Array.isArray(res?.messages) && res.messages.length) {
          setMessages(res.messages);
        }
      })
      .catch(() => {});
  }, [selectedMeetingId]);

  const sendQuestion = async (questionText) => {
    const q = (questionText ?? input).trim();
    if (!q || typing) return;

    const userMsg = {
      role: "user",
      text: q,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!questionText) setInput("");
    setTyping(true);

    try {
      const res = await chatbotService.ask({
        question: q,
        meetingId: selectedMeetingId || null,
        history: nextHistory,
      });
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: res?.answer || res?.response || "No answer returned by backend.",
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
    } catch (err) {
      addToast(`Chatbot error: ${err.message}`, "error");
    } finally {
      setTyping(false);
    }
  };

  const handleClear = async () => {
    try {
      await chatbotService.clearHistory(selectedMeetingId || null);
    } catch {
      // Ignore backend history clear error if offline
    }
    setMessages([
      {
        role: "assistant",
        text: "Conversation cleared. Ask a new question about your meetings.",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
    ]);
    addToast("Chat history cleared", "info");
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: "1.65rem", letterSpacing: "-0.03em" }}>AI Meeting Chatbot</h1>
          <p style={{ margin: "0.2rem 0 0", fontSize: "0.86rem", color: "var(--text-secondary)" }}>
            Context-aware Q&A across individual meetings or your entire workspace archive.
          </p>
        </div>

        <div style={{ display: "flex", gap: "0.55rem", alignItems: "center" }}>
          <input
            type="text"
            value={selectedMeetingId}
            onChange={(e) => setSelectedMeetingId(e.target.value)}
            placeholder="Optional Meeting ID context"
            className="mm-input"
            style={{ width: 210, height: 38, fontSize: "0.84rem" }}
          />
          <button type="button" onClick={handleClear} className="mm-btn-ghost" style={{ height: 38, fontSize: "0.82rem" }}>
            <Trash2 size={14} />
            <span>Clear</span>
          </button>
        </div>
      </div>

      <GlassCard style={{ display: "flex", flexDirection: "column", gap: "1rem", minHeight: "62vh" }}>
        <SuggestedPrompts onSelect={(q) => sendQuestion(q)} disabled={typing} />

        <div className="mm-scroll" style={{ flex: 1, maxHeight: "44vh", overflowY: "auto", display: "flex", flexDirection: "column", gap: "0.8rem", paddingRight: 4 }}>
          {messages.map((m, idx) => (
            <ChatMessage key={idx} message={m} />
          ))}
          {typing ? (
            <p style={{ margin: 0, fontSize: "0.84rem", color: "var(--mm-400)" }}>
              MeetMind AI is thinking...
            </p>
          ) : null}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendQuestion();
          }}
          style={{ display: "flex", gap: "0.6rem" }}
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about decisions, tasks, speakers, or deadlines..."
            className="mm-input"
          />
          <MagneticButton type="submit" variant="primary" disabled={typing || !input.trim()}>
            <Send size={16} />
            <span>Send</span>
          </MagneticButton>
        </form>
      </GlassCard>
    </div>
  );
}
