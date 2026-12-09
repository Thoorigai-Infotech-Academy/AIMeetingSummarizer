import { useState } from "react";
import { Bot, Check, Copy, UserRound } from "lucide-react";

export default function ChatMessage({ message }) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === "user";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.text || "");
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div
      style={{
        display: "flex",
        gap: "0.7rem",
        alignItems: "flex-start",
        justifyContent: isUser ? "flex-end" : "flex-start",
      }}
    >
      {!isUser ? (
        <div
          style={{
            width: 34,
            height: 34,
            borderRadius: 10,
            background: "rgba(139, 92, 246, 0.22)",
            border: "1px solid rgba(139, 92, 246, 0.4)",
            display: "grid",
            placeItems: "center",
            flexShrink: 0,
            color: "#c4b5fd",
          }}
        >
          <Bot size={17} />
        </div>
      ) : null}

      <div
        style={{
          maxWidth: "min(680px, 85%)",
          padding: "0.85rem 1rem",
          borderRadius: "var(--radius-md)",
          background: isUser
            ? "linear-gradient(135deg, rgba(91, 108, 255, 0.34), rgba(139, 92, 246, 0.26))"
            : "rgba(255, 255, 255, 0.04)",
          border: "1px solid var(--border-subtle)",
        }}
      >
        <p style={{ margin: 0, fontSize: "0.9rem", lineHeight: 1.55, whiteSpace: "pre-wrap" }}>
          {message.text}
        </p>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem", marginTop: "0.45rem" }}>
          <span className="mm-mono" style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>
            {message.timestamp || ""}
          </span>
          {!isUser ? (
            <button
              type="button"
              onClick={handleCopy}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
                background: "transparent",
                border: "none",
                color: "var(--text-secondary)",
                fontSize: "0.75rem",
                cursor: "pointer",
              }}
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>
          ) : null}
        </div>
      </div>

      {isUser ? (
        <div
          style={{
            width: 34,
            height: 34,
            borderRadius: 10,
            background: "rgba(91, 108, 255, 0.22)",
            display: "grid",
            placeItems: "center",
            flexShrink: 0,
            color: "#a5b4fc",
          }}
        >
          <UserRound size={17} />
        </div>
      ) : null}
    </div>
  );
}
