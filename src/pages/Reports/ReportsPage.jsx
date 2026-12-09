import { useEffect, useState } from "react";
import { FileDown, FileSpreadsheet, FileText } from "lucide-react";
import GlassCard from "@/components/common/GlassCard";
import MagneticButton from "@/components/common/MagneticButton";
import ReportPreview from "@/components/reports/ReportPreview";
import { meetingsService } from "@/services/meetingsService";
import { reportsService } from "@/services/reportsService";
import { useToast } from "@/context/ToastContext";

export default function ReportsPage() {
  const { addToast } = useToast();
  const [meetings, setMeetings] = useState([]);
  const [selectedMeetingId, setSelectedMeetingId] = useState("");
  const [format, setFormat] = useState("pdf"); // pdf | docx | txt
  const [preview, setPreview] = useState(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    meetingsService
      .list()
      .then((res) => {
        const list = Array.isArray(res) ? res : res?.items || [];
        setMeetings(list);
        if (list.length > 0) {
          setSelectedMeetingId(String(list[0].id));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedMeetingId) return;
    reportsService
      .getPreview(selectedMeetingId)
      .then((data) => setPreview(data))
      .catch(() => setPreview(null));
  }, [selectedMeetingId]);

  const handleExport = async (e) => {
    e.preventDefault();
    if (!selectedMeetingId) {
      addToast("Select a meeting first", "error");
      return;
    }
    setExporting(true);
    try {
      const blob = await reportsService.generateReport({
        meetingId: selectedMeetingId,
        format,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `meetmind-report-${selectedMeetingId}.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      addToast(`Exported ${format.toUpperCase()} report`, "success");
    } catch (err) {
      addToast(`Report export failed: ${err.message}`, "error");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div>
        <h1 style={{ margin: 0, fontSize: "1.65rem", letterSpacing: "-0.03em" }}>Reports & Exports</h1>
        <p style={{ margin: "0.2rem 0 0", fontSize: "0.86rem", color: "var(--text-secondary)" }}>
          Export complete meeting reports in PDF (ReportLab), DOCX (python-docx), or TXT formats.
        </p>
      </div>

      <GlassCard>
        <form onSubmit={handleExport} style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", alignItems: "end" }}>
          <label style={{ display: "grid", gap: 4, fontSize: "0.82rem", color: "var(--text-secondary)", flex: "1 1 220px" }}>
            <span>Select Meeting</span>
            <select value={selectedMeetingId} onChange={(e) => setSelectedMeetingId(e.target.value)} className="mm-input" style={{ height: 42 }}>
              <option value="">Choose a meeting...</option>
              {meetings.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>
          </label>

          <label style={{ display: "grid", gap: 4, fontSize: "0.82rem", color: "var(--text-secondary)", width: 170 }}>
            <span>Export Format</span>
            <select value={format} onChange={(e) => setFormat(e.target.value)} className="mm-input" style={{ height: 42 }}>
              <option value="pdf">PDF (.pdf)</option>
              <option value="docx">Word (.docx)</option>
              <option value="txt">Plain Text (.txt)</option>
            </select>
          </label>

          <MagneticButton type="submit" variant="primary" disabled={exporting || !selectedMeetingId}>
            <FileDown size={16} />
            <span>{exporting ? "Generating..." : `Download ${format.toUpperCase()}`}</span>
          </MagneticButton>
        </form>
      </GlassCard>

      <ReportPreview reportData={preview} />
    </div>
  );
}
