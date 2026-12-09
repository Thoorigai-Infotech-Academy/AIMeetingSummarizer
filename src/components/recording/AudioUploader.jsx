import { useRef, useState } from "react";
import { FileAudio, UploadCloud, X } from "lucide-react";
import GlassCard from "@/components/common/GlassCard";
import MagneticButton from "@/components/common/MagneticButton";
import { formatFileSize, SUPPORTED_AUDIO_EXTENSIONS, validateAudioFile } from "@/utils/fileValidation";

export default function AudioUploader({
  onFileSubmit,
  uploading = false,
  progress = 0,
  submitLabel = "Upload & Process Audio",
}) {
  const inputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [validationError, setValidationError] = useState(null);

  const handleCandidateFile = (file) => {
    const check = validateAudioFile(file);
    if (!check.valid) {
      setSelectedFile(null);
      setValidationError(check.error);
      return;
    }
    setValidationError(null);
    setSelectedFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) handleCandidateFile(dropped);
  };

  return (
    <GlassCard style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div
        role="button"
        tabIndex={0}
        aria-label="Drag and drop audio file or click to browse"
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        style={{
          padding: "2rem 1.25rem",
          borderRadius: "var(--radius-md)",
          border: dragActive ? "2px solid var(--mm-accent)" : "2px dashed var(--border-strong)",
          background: dragActive ? "rgba(91, 108, 255, 0.12)" : "rgba(12, 17, 32, 0.55)",
          textAlign: "center",
          cursor: "pointer",
          transition: "border-color 0.2s ease, background-color 0.2s ease",
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept={SUPPORTED_AUDIO_EXTENSIONS.join(",")}
          style={{ display: "none" }}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleCandidateFile(f);
          }}
        />
        <UploadCloud size={32} style={{ color: "var(--mm-400)", margin: "0 auto 0.6rem" }} />
        <p style={{ margin: 0, fontWeight: 600, fontSize: "0.95rem" }}>
          Drag and drop an audio file here, or click to select
        </p>
        <p style={{ margin: "0.3rem 0 0", fontSize: "0.8rem", color: "var(--text-muted)" }}>
          Supported formats: {SUPPORTED_AUDIO_EXTENSIONS.join(", ")} (Max 250 MB)
        </p>
      </div>

      {validationError ? (
        <p role="alert" style={{ margin: 0, fontSize: "0.84rem", color: "#fca5a5" }}>
          {validationError}
        </p>
      ) : null}

      {selectedFile ? (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0.75rem 1rem",
            borderRadius: "var(--radius-sm)",
            background: "rgba(255,255,255,0.04)",
            border: "1px solid var(--border-subtle)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", minWidth: 0 }}>
            <FileAudio size={18} style={{ color: "var(--mm-400)", flexShrink: 0 }} />
            <div style={{ minWidth: 0 }}>
              <p style={{ margin: 0, fontSize: "0.88rem", fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis" }}>
                {selectedFile.name}
              </p>
              <span style={{ fontSize: "0.76rem", color: "var(--text-muted)" }}>
                {formatFileSize(selectedFile.size)}
              </span>
            </div>
          </div>

          <button
            type="button"
            aria-label="Remove selected file"
            onClick={() => setSelectedFile(null)}
            style={{ background: "transparent", border: "none", color: "var(--text-secondary)", cursor: "pointer" }}
          >
            <X size={16} />
          </button>
        </div>
      ) : null}

      {uploading ? (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", marginBottom: 6 }}>
            <span>Uploading file...</span>
            <span className="mm-mono">{progress}%</span>
          </div>
          <div style={{ height: 8, borderRadius: 999, background: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
            <div
              style={{
                width: `${progress}%`,
                height: "100%",
                background: "linear-gradient(90deg, var(--mm-accent), var(--mm-accent-violet))",
                transition: "width 200ms ease",
              }}
            />
          </div>
        </div>
      ) : null}

      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <MagneticButton
          variant="primary"
          disabled={!selectedFile || uploading}
          onClick={() => selectedFile && onFileSubmit?.(selectedFile)}
        >
          <UploadCloud size={16} />
          <span>{uploading ? `Processing (${progress}%)...` : submitLabel}</span>
        </MagneticButton>
      </div>
    </GlassCard>
  );
}
