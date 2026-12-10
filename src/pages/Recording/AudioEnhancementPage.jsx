import { useState } from "react";
import { AudioLines, CheckCircle2 } from "lucide-react";
import AudioUploader from "@/components/recording/AudioUploader";
import GlassCard from "@/components/common/GlassCard";
import Badge from "@/components/common/Badge";
import { audioEnhancementService } from "@/services/audioEnhancementService";
import { resolveBackendUrl } from "@/services/apiClient";
import { useToast } from "@/context/ToastContext";

export default function AudioEnhancementPage() {
  const { addToast } = useToast();
  const [noiseReduction, setNoiseReduction] = useState(true);
  const [normalizeRms, setNormalizeRms] = useState(true);
  const [sampleRate, setSampleRate] = useState(16000);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState(null);

  const handleEnhance = async (file) => {
    setProcessing(true);
    setProgress(0);
    setResult(null);
    try {
      const res = await audioEnhancementService.enhanceAudio(
        file,
        { noiseReduction, normalizeRms, sampleRate },
        (pct) => setProgress(pct)
      );
      setResult({
        beforeName: file.name,
        beforeSizeKb: Math.round(file.size / 1024),
        afterUrl: resolveBackendUrl(res?.enhanced_audio_url || res?.download_url || null),
        afterSampleRate: res?.sample_rate || sampleRate,
        statusMessage: res?.status || "Noise reduced and RMS normalized",
      });
      addToast("Audio enhancement completed", "success");
    } catch (err) {
      addToast(`Audio enhancement failed: ${err.message}`, "error");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div>
        <h1 style={{ margin: 0, fontSize: "1.65rem", letterSpacing: "-0.03em" }}>Audio Enhancement</h1>
        <p style={{ margin: "0.2rem 0 0", fontSize: "0.86rem", color: "var(--text-secondary)" }}>
          Clean background noise, normalize loudness, and prepare 16kHz mono audio via FastAPI.
        </p>
      </div>

      <GlassCard style={{ display: "flex", flexWrap: "wrap", gap: "1.25rem", alignItems: "center" }}>
        <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: "0.88rem", cursor: "pointer" }}>
          <input type="checkbox" checked={noiseReduction} onChange={(e) => setNoiseReduction(e.target.checked)} />
          <span>Spectral Noise Reduction</span>
        </label>

        <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: "0.88rem", cursor: "pointer" }}>
          <input type="checkbox" checked={normalizeRms} onChange={(e) => setNormalizeRms(e.target.checked)} />
          <span>RMS Volume Normalization</span>
        </label>

        <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.86rem" }}>
          <span>Sample Rate:</span>
          <select value={sampleRate} onChange={(e) => setSampleRate(Number(e.target.value))} className="mm-input" style={{ width: 130, height: 36 }}>
            <option value={16000}>16,000 Hz</option>
            <option value={24000}>24,000 Hz</option>
            <option value={44100}>44,100 Hz</option>
          </select>
        </label>
      </GlassCard>

      <AudioUploader
        onFileSubmit={handleEnhance}
        uploading={processing}
        progress={progress}
        submitLabel="Enhance Audio"
      />

      {result ? (
        <GlassCard style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <CheckCircle2 size={18} style={{ color: "var(--status-success)" }} />
            <strong style={{ fontSize: "0.98rem" }}>Before & After Preprocessing Summary</strong>
            <Badge tone="success">{result.afterSampleRate} Hz</Badge>
          </div>
          <p style={{ margin: 0, fontSize: "0.86rem", color: "var(--text-secondary)" }}>
            Input: <strong>{result.beforeName}</strong> ({result.beforeSizeKb} KB) • Status: {result.statusMessage}
          </p>
          {result.afterUrl ? (
            <audio controls src={result.afterUrl} style={{ width: "100%" }} />
          ) : null}
        </GlassCard>
      ) : null}
    </div>
  );
}
