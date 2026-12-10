import { useEffect, useRef, useState } from "react";
import { Check, Copy, Download, Mic, MicOff, Radio, Search, Square } from "lucide-react";
import GlassCard from "@/components/common/GlassCard";
import MagneticButton from "@/components/common/MagneticButton";
import Badge from "@/components/common/Badge";
import ErrorBanner from "@/components/common/ErrorBanner";
import TranscriptStream from "@/components/transcription/TranscriptStream";
import { useWebSocket } from "@/hooks/useWebSocket";
import { downloadTextFile } from "@/utils/formatters";
import { useToast } from "@/context/ToastContext";

export default function LiveTranscriptionPage() {
  const { connectionState, messages, lastError, connect, disconnect, sendPayload, clearMessages } =
    useWebSocket("/transcription/stream");
  const { addToast } = useToast();

  const [language, setLanguage] = useState("auto");
  const [searchTerm, setSearchTerm] = useState("");
  const [copied, setCopied] = useState(false);
  const [micStreaming, setMicStreaming] = useState(false);

  const mediaStreamRef = useRef(null);
  const chunkTimerRef = useRef(null);

  const stopMicCapture = () => {
    if (chunkTimerRef.current) {
      clearInterval(chunkTimerRef.current);
      chunkTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    setMicStreaming(false);
  };

  useEffect(() => {
    return () => stopMicCapture();
  }, []);

  const startMicChunkLoop = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      addToast("Microphone API unavailable in this browser.", "error");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      setMicStreaming(true);

      const recordSingleChunk = () => {
        if (!mediaStreamRef.current) return;
        const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
          ? "audio/webm;codecs=opus"
          : MediaRecorder.isTypeSupported("audio/webm")
            ? "audio/webm"
            : "";
        const rec = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
        const parts = [];
        rec.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) parts.push(ev.data);
        };
        rec.onstop = () => {
          if (parts.length > 0) {
            const blob = new Blob(parts, { type: rec.mimeType || "audio/webm" });
            sendPayload(blob);
          }
        };
        rec.start();
        setTimeout(() => {
          if (rec.state !== "inactive") rec.stop();
        }, 3500);
      };

      recordSingleChunk();
      chunkTimerRef.current = setInterval(recordSingleChunk, 3700);
    } catch (err) {
      addToast(`Microphone error: ${err.message}`, "error");
    }
  };

  const handleToggleStream = () => {
    if (connectionState === "connected" || connectionState === "connecting") {
      stopMicCapture();
      disconnect();
    } else {
      connect(`?lang=${encodeURIComponent(language)}`);
    }
  };

  const handleToggleMic = async () => {
    if (micStreaming) {
      stopMicCapture();
      addToast("Microphone streaming paused", "info");
    } else {
      if (connectionState !== "connected") {
        connect(`?lang=${encodeURIComponent(language)}`);
      }
      await startMicChunkLoop();
      addToast("Streaming live microphone audio to Faster-Whisper...", "success");
    }
  };

  const formattedTranscript = messages
    .map((m) => `[${m.timestamp || "LIVE"}] ${m.speaker || "Speaker"}: ${m.text || ""}`)
    .join("\n");

  const handleCopy = async () => {
    if (!formattedTranscript) return;
    try {
      await navigator.clipboard.writeText(formattedTranscript);
      setCopied(true);
      addToast("Transcript copied to clipboard", "success");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      addToast("Could not copy transcript", "error");
    }
  };

  const handleDownload = () => {
    if (!formattedTranscript) return;
    downloadTextFile(`transcript-${Date.now()}.txt`, formattedTranscript);
    addToast("Transcript downloaded", "success");
  };

  const visibleSegments = messages
    .filter((m) => Boolean(m.text))
    .filter((m) =>
      !searchTerm.trim() ? true : (m.text || "").toLowerCase().includes(searchTerm.trim().toLowerCase())
    );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: "1.65rem", letterSpacing: "-0.03em" }}>Live Transcription</h1>
          <p style={{ margin: "0.2rem 0 0", fontSize: "0.86rem", color: "var(--text-secondary)" }}>
            Stream real-time captions in English, Tamil, or mixed Tamil-English via FastAPI WebSocket.
          </p>
        </div>

        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
          {micStreaming ? <Badge tone="warning">Mic Live</Badge> : null}
          <Badge tone={connectionState === "connected" ? "success" : connectionState === "error" ? "danger" : "info"}>
            {connectionState}
          </Badge>
        </div>
      </div>

      {lastError ? <ErrorBanner title="WebSocket Stream Error" message={lastError} /> : null}

      <GlassCard style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem", alignItems: "center" }}>
          <select
            aria-label="Transcription language"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="mm-input"
            style={{ width: 210, height: 40 }}
          >
            <option value="auto">Mixed / Auto (EN + TA)</option>
            <option value="en">English (en)</option>
            <option value="ta">Tamil / தமிழ் (ta)</option>
            <option value="ta-en">Tamil-English Mixed</option>
          </select>

          <MagneticButton
            variant={connectionState === "connected" ? "ghost" : "primary"}
            onClick={handleToggleStream}
          >
            {connectionState === "connected" ? <Square size={15} /> : <Radio size={15} />}
            <span>{connectionState === "connected" ? "Disconnect Stream" : "Connect WebSocket"}</span>
          </MagneticButton>

          <MagneticButton
            variant={micStreaming ? "ghost" : "primary"}
            onClick={handleToggleMic}
          >
            {micStreaming ? <MicOff size={15} /> : <Mic size={15} />}
            <span>{micStreaming ? "Stop Mic Stream" : "Stream Mic Audio"}</span>
          </MagneticButton>
        </div>

        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <button type="button" onClick={handleCopy} disabled={!formattedTranscript} className="mm-btn-ghost" style={{ height: 38, fontSize: "0.82rem" }}>
            {copied ? <Check size={14} /> : <Copy size={14} />}
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>
          <button type="button" onClick={handleDownload} disabled={!formattedTranscript} className="mm-btn-ghost" style={{ height: 38, fontSize: "0.82rem" }}>
            <Download size={14} />
            <span>Download .TXT</span>
          </button>
          <button type="button" onClick={clearMessages} disabled={!messages.length} className="mm-btn-ghost" style={{ height: 38, fontSize: "0.82rem" }}>
            <span>Clear</span>
          </button>
        </div>
      </GlassCard>

      <GlassCard style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
        <div style={{ position: "relative", maxWidth: 360 }}>
          <Search size={15} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search live captions..."
            className="mm-input"
            style={{ height: 38, paddingLeft: "2.15rem", fontSize: "0.86rem" }}
          />
        </div>

        <TranscriptStream segments={visibleSegments} highlightQuery={searchTerm} />
      </GlassCard>
    </div>
  );
}
