import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Lottie from "lottie-react";
import { motion } from "framer-motion";
import { ArrowRight, Bot, CheckCircle2, FileText, Mic, ShieldCheck, Sparkles, Users } from "lucide-react";
import MagneticButton from "@/components/common/MagneticButton";
import GlassCard from "@/components/common/GlassCard";

const FEATURES = [
  {
    icon: Mic,
    title: "Live Recording & Streaming",
    desc: "Capture browser audio with MediaRecorder and stream real-time captions in English, Tamil, and mixed speech.",
  },
  {
    icon: Users,
    title: "Pyannote Speaker Diarization",
    desc: "Separate Speaker 1, Speaker 2, and Speaker 3 turns with participation metrics and custom labels.",
  },
  {
    icon: Sparkles,
    title: "Structured Gemini Summaries",
    desc: "Extract overviews, key discussion points, decisions, highlights, and smart action items via FastAPI.",
  },
  {
    icon: Bot,
    title: "Meeting Knowledge Chatbot",
    desc: "Query individual sessions or your full meeting history with suggested prompts and instant copy.",
  },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const [pulseAnim, setPulseAnim] = useState(null);

  useEffect(() => {
    fetch("/animations/ai-pulse.json")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setPulseAnim(data))
      .catch(() => {});
  }, []);

  return (
    <div className="mm-ambient-bg" style={{ minHeight: "100dvh", padding: "1.5rem clamp(1rem, 4vw, 3.5rem) 4rem" }}>
      <header
        style={{
          maxWidth: 1280,
          margin: "0 auto 3rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "1rem",
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.7rem" }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              background: "linear-gradient(135deg, var(--mm-accent), var(--mm-accent-violet))",
              display: "grid",
              placeItems: "center",
            }}
          >
            <FileText size={20} color="#fff" />
          </div>
          <span style={{ fontWeight: 700, fontSize: "1.15rem", letterSpacing: "-0.02em" }}>MeetMind AI</span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "1.1rem" }}>
          <Link to="/login" style={{ color: "var(--text-secondary)", textDecoration: "none", fontWeight: 500, fontSize: "0.92rem" }}>
            Sign In
          </Link>
          <Link to="/register" style={{ color: "var(--text-primary)", textDecoration: "none", fontWeight: 600, fontSize: "0.92rem" }}>
            Sign Up
          </Link>
        </div>
      </header>

      <section
        style={{
          maxWidth: 1280,
          margin: "0 auto",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
          gap: "2rem",
          alignItems: "center",
        }}
      >
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55 }}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.45rem",
              padding: "0.35rem 0.85rem",
              borderRadius: "var(--radius-pill)",
              background: "rgba(91, 108, 255, 0.16)",
              border: "1px solid rgba(91, 108, 255, 0.35)",
              fontSize: "0.8rem",
              fontWeight: 600,
              color: "#c7d2fe",
              marginBottom: "1rem",
            }}
          >
            <Sparkles size={14} />
            Ultimate Meeting Intelligence Workspace
          </span>

          <h1 style={{ margin: "0 0 1rem", fontSize: "clamp(2.1rem, 4.5vw, 3.4rem)", lineHeight: 1.1, letterSpacing: "-0.035em" }}>
            Turn Every Meeting Into{" "}
            <span style={{ background: "linear-gradient(135deg, #60a5fa, #a78bfa)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
              Clear Decisions & Action
            </span>
          </h1>

          <p style={{ margin: "0 0 1.75rem", fontSize: "1.02rem", color: "var(--text-secondary)", maxWidth: 560 }}>
            Record audio, stream bilingual transcripts, identify speakers, generate structured summaries, export reports, and query your meeting knowledge base through FastAPI.
          </p>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.85rem" }}>
            <MagneticButton variant="primary" onClick={() => navigate("/login", { state: { from: "/dashboard" } })}>
              <span>Open Dashboard</span>
              <ArrowRight size={17} />
            </MagneticButton>
            <MagneticButton variant="ghost" onClick={() => navigate("/login", { state: { from: "/record" } })}>
              <Mic size={17} />
              <span>Record Session</span>
            </MagneticButton>
          </div>
        </motion.div>

        <GlassCard hero style={{ padding: "2rem", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: "0.85rem" }}>
          {pulseAnim ? (
            <div style={{ width: 132, height: 132 }}>
              <Lottie animationData={pulseAnim} loop />
            </div>
          ) : (
            <Sparkles size={52} style={{ color: "#e0e7ff" }} />
          )}
          <h2 style={{ margin: 0, fontSize: "1.35rem" }}>Ready for FastAPI + Gemini + Pyannote</h2>
          <p style={{ margin: 0, fontSize: "0.88rem", color: "rgba(255,255,255,0.85)", maxWidth: 380 }}>
            Configure <code className="mm-mono">VITE_API_BASE_URL</code> and <code className="mm-mono">VITE_WS_BASE_URL</code> to connect live backend endpoints.
          </p>
          <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", justifyContent: "center", marginTop: "0.4rem", fontSize: "0.8rem" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
              <CheckCircle2 size={15} /> WebSocket Captions
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
              <ShieldCheck size={15} /> Protected Routes
            </span>
          </div>
        </GlassCard>
      </section>

      <section
        style={{
          maxWidth: 1280,
          margin: "3.5rem auto 0",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
          gap: "1.1rem",
        }}
      >
        {FEATURES.map(({ icon: Icon, title, desc }) => (
          <GlassCard key={title} hoverLift style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                background: "rgba(91, 108, 255, 0.16)",
                color: "var(--mm-400)",
                display: "grid",
                placeItems: "center",
              }}
            >
              <Icon size={20} />
            </div>
            <h3 style={{ margin: 0, fontSize: "1.02rem" }}>{title}</h3>
            <p style={{ margin: 0, fontSize: "0.86rem", color: "var(--text-secondary)" }}>{desc}</p>
          </GlassCard>
        ))}
      </section>
    </div>
  );
}