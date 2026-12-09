import { useNavigate } from "react-router-dom";
import { AudioLines, Bot, Mic, Sparkles, UploadCloud } from "lucide-react";
import GlassCard from "@/components/common/GlassCard";
import MagneticButton from "@/components/common/MagneticButton";

export default function QuickActionsCard() {
  const navigate = useNavigate();

  return (
    <GlassCard swirl style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "1rem" }}>
      <div>
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.35rem",
            fontSize: "0.75rem",
            fontWeight: 600,
            color: "var(--mm-400)",
          }}
        >
          <Sparkles size={14} />
          Fast Capture Workflow
        </span>
        <h2 style={{ margin: "0.35rem 0 0.25rem", fontSize: "1.2rem", fontWeight: 700 }}>
          Start a Meeting Session
        </h2>
        <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--text-secondary)" }}>
          Record live audio, upload recordings, or clean noisy tracks before transcription.
        </p>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem" }}>
        <MagneticButton variant="primary" onClick={() => navigate("/record")}>
          <Mic size={16} />
          <span>Quick Recording</span>
        </MagneticButton>
        <MagneticButton variant="ghost" onClick={() => navigate("/upload")}>
          <UploadCloud size={16} />
          <span>Upload Audio</span>
        </MagneticButton>
        <MagneticButton variant="ghost" onClick={() => navigate("/audio-enhancement")}>
          <AudioLines size={16} />
          <span>Audio Cleanup</span>
        </MagneticButton>
        <MagneticButton variant="ghost" onClick={() => navigate("/chatbot")}>
          <Bot size={16} />
          <span>Ask AI</span>
        </MagneticButton>
      </div>
    </GlassCard>
  );
}
