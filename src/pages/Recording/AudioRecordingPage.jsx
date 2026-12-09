import { useState } from "react";
import { useNavigate } from "react-router-dom";
import VoiceRecorder from "@/components/recording/VoiceRecorder";
import GlassCard from "@/components/common/GlassCard";
import { useAudioRecorder } from "@/hooks/useAudioRecorder";
import { audioService } from "@/services/audioService";
import { useToast } from "@/context/ToastContext";

export default function AudioRecordingPage() {
  const recorder = useAudioRecorder();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleUploadRecording = async (blob) => {
    setUploading(true);
    setProgress(0);
    try {
      const result = await audioService.saveRecording(
        blob,
        title.trim() || `Meeting Recording ${new Date().toLocaleString()}`,
        (pct) => setProgress(pct)
      );
      addToast("Recording uploaded to FastAPI backend", "success");
      if (result?.meeting_id) {
        navigate(`/meetings/${result.meeting_id}`);
      }
    } catch (err) {
      addToast(`Upload failed: ${err.message}`, "error");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div>
        <h1 style={{ margin: 0, fontSize: "1.65rem", letterSpacing: "-0.03em" }}>Audio Recording</h1>
        <p style={{ margin: "0.2rem 0 0", fontSize: "0.86rem", color: "var(--text-secondary)" }}>
          Record live meeting audio using browser MediaRecorder and send it to FastAPI.
        </p>
      </div>

      <GlassCard>
        <label style={{ display: "grid", gap: "0.35rem", fontSize: "0.84rem", color: "var(--text-secondary)" }}>
          <span>Session Title (Optional)</span>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Weekly Product Sync"
            className="mm-input"
          />
        </label>
      </GlassCard>

      <VoiceRecorder
        recorder={recorder}
        onUploadRecording={handleUploadRecording}
        uploading={uploading}
        uploadProgress={progress}
      />
    </div>
  );
}
