import { useState } from "react";
import { Check, Copy, Download, Languages } from "lucide-react";
import GlassCard from "@/components/common/GlassCard";
import MagneticButton from "@/components/common/MagneticButton";
import { translationService } from "@/services/translationService";
import { downloadTextFile } from "@/utils/formatters";
import { useToast } from "@/context/ToastContext";

export default function TranslationPage() {
  const { addToast } = useToast();
  const [direction, setDirection] = useState("ta-en"); // ta-en | en-ta
  const [mode, setMode] = useState("transcript"); // transcript | summary
  const [sourceText, setSourceText] = useState("");
  const [translatedText, setTranslatedText] = useState("");
  const [translating, setTranslating] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleTranslate = async (e) => {
    e.preventDefault();
    if (!sourceText.trim()) return;
    setTranslating(true);
    try {
      const [sourceLanguage, targetLanguage] = direction.split("-");
      const res = await translationService.translateText({
        text: sourceText.trim(),
        sourceLanguage,
        targetLanguage,
        mode,
      });
      setTranslatedText(res?.translated_text || res?.text || "");
      addToast("Translation completed", "success");
    } catch (err) {
      addToast(`Translation failed: ${err.message}`, "error");
    } finally {
      setTranslating(false);
    }
  };

  const handleCopy = async () => {
    if (!translatedText) return;
    await navigator.clipboard.writeText(translatedText);
    setCopied(true);
    addToast("Translated text copied", "success");
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div>
        <h1 style={{ margin: 0, fontSize: "1.65rem", letterSpacing: "-0.03em" }}>Bilingual Translation</h1>
        <p style={{ margin: "0.2rem 0 0", fontSize: "0.86rem", color: "var(--text-secondary)" }}>
          Translate meeting transcripts and AI summaries between Tamil (தமிழ்) and English.
        </p>
      </div>

      <GlassCard style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", alignItems: "center" }}>
        <select value={direction} onChange={(e) => setDirection(e.target.value)} className="mm-input" style={{ width: 220, height: 40 }}>
          <option value="ta-en">Tamil → English</option>
          <option value="en-ta">English → Tamil (தமிழ்)</option>
        </select>

        <select value={mode} onChange={(e) => setMode(e.target.value)} className="mm-input" style={{ width: 200, height: 40 }}>
          <option value="transcript">Meeting Transcript</option>
          <option value="summary">AI Summary</option>
        </select>
      </GlassCard>

      <form onSubmit={handleTranslate} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))", gap: "1rem" }}>
        <GlassCard style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          <strong style={{ fontSize: "0.92rem" }}>Source Text</strong>
          <textarea
            rows={8}
            value={sourceText}
            onChange={(e) => setSourceText(e.target.value)}
            placeholder="Paste transcript lines or meeting summary here..."
            className="mm-input mm-textarea"
          />
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <MagneticButton type="submit" variant="primary" disabled={translating || !sourceText.trim()}>
              <Languages size={16} />
              <span>{translating ? "Translating..." : "Translate"}</span>
            </MagneticButton>
          </div>
        </GlassCard>

        <GlassCard style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <strong style={{ fontSize: "0.92rem" }}>Translated Output</strong>
            <div style={{ display: "flex", gap: "0.45rem" }}>
              <button type="button" onClick={handleCopy} disabled={!translatedText} className="mm-btn-ghost" style={{ height: 34, fontSize: "0.78rem" }}>
                {copied ? <Check size={13} /> : <Copy size={13} />}
                <span>{copied ? "Copied" : "Copy"}</span>
              </button>
              <button
                type="button"
                disabled={!translatedText}
                onClick={() => downloadTextFile(`translation-${direction}.txt`, translatedText)}
                className="mm-btn-ghost"
                style={{ height: 34, fontSize: "0.78rem" }}
              >
                <Download size={13} />
                <span>Download</span>
              </button>
            </div>
          </div>

          <textarea
            readOnly
            rows={8}
            value={translatedText}
            placeholder="Translated output from backend will appear here..."
            className="mm-input mm-textarea"
          />
        </GlassCard>
      </form>
    </div>
  );
}
