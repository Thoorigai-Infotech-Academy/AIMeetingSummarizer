import { useState } from "react";
import { useNavigate } from "react-router-dom";
import AudioUploader from "@/components/recording/AudioUploader";
import GlassCard from "@/components/common/GlassCard";
import { audioService } from "@/services/audioService";
import { useToast } from "@/context/ToastContext";

export default function AudioUploadPage() {
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [language, setLanguage] = useState("auto");
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleFileSubmit = async (file) => {
    setUploading(true);
    setProgress(0);
    try {
      const res = await audioService.uploadAudio(
        file,
        { title: title.trim() || file.name, language },
        (pct) => setProgress(pct)
      );
      addToast(`Uploaded "${file.name}"`, "success");
      if (res?.meeting_id) {
        navigate(`/meetings/${res.meeting_id}`);
      }
    } catch (err) {
      addToast(`Upload error: ${err.message}`, "error");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div>
        <h1 style={{ margin: 0, fontSize: "1.65rem", letterSpacing: "-0.03em" }}>Upload Audio</h1>
        <p style={{ margin: "0.2rem 0 0", fontSize: "0.86rem", color: "var(--text-secondary)" }}>
          Upload MP3, WAV, M4A, OGG, FLAC, or WebM meeting recordings for processing.
        </p>
      </div>

      <GlassCard style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "0.85rem" }}>
        <label style={{ display: "grid", gap: "0.35rem", fontSize: "0.84rem", color: "var(--text-secondary)" }}>
          <span>Meeting Title</span>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Optional custom title"
            className="mm-input"
          />
        </label>

        <label style={{ display: "grid", gap: "0.35rem", fontSize: "0.84rem", color: "var(--text-secondary)" }}>
          <span>Transcription Language Hint</span>
          <select value={language} onChange={(e) => setLanguage(e.target.value)} className="mm-input">
            <option value="auto">Auto Detect (EN / TA / Mixed)</option>
            <option value="en">English</option>
            <option value="ta">Tamil (தமிழ்)</option>
            <option value="ta-en">Tanglish (Tamil + English)</option>
          </select>
        </label>
      </GlassCard>

      <AudioUploader onFileSubmit={handleFileSubmit} uploading={uploading} progress={progress} />
    </div>
  );
}
