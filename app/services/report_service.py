from io import BytesIO
from typing import Any, Dict, List


class ReportExportService:
    @staticmethod
    def _text(meeting: Dict[str, Any], segments: List[Dict[str, Any]], actions: List[Dict[str, Any]]) -> str:
        lines = [
            meeting.get("title", "Meeting"),
            "",
            "Summary",
            meeting.get("detailed_summary") or meeting.get("short_summary", ""),
            "",
            "Transcript",
        ]
        lines.extend(
            f"[{segment.get('start_time', 0)}-{segment.get('end_time', 0)}] "
            f"{segment.get('speaker_name') or segment.get('speaker_label', 'Speaker 1')}: "
            f"{segment.get('text', '')}"
            for segment in segments
        )
        lines.extend(["", "Action Items"])
        lines.extend(
            f"- {item.get('task', '')} | {item.get('assignee', 'Team')} | "
            f"{item.get('deadline', 'TBD')} | {item.get('priority', 'Medium')}"
            for item in actions
        )
        return "\n".join(lines)

    def generate_txt(
        self, meeting: Dict[str, Any], segments: List[Dict[str, Any]], actions: List[Dict[str, Any]]
    ) -> bytes:
        return self._text(meeting, segments, actions).encode("utf-8")

    def generate_pdf(
        self, meeting: Dict[str, Any], segments: List[Dict[str, Any]], actions: List[Dict[str, Any]]
    ) -> bytes:
        from reportlab.lib.pagesizes import letter
        from reportlab.lib.utils import simpleSplit
        from reportlab.pdfgen import canvas

        output = BytesIO()
        pdf = canvas.Canvas(output, pagesize=letter)
        page_width, page_height = letter
        y = page_height - 48
        for line in self._text(meeting, segments, actions).splitlines():
            wrapped = simpleSplit(line, "Helvetica", 10, page_width - 96) or [""]
            for part in wrapped:
                if y < 48:
                    pdf.showPage()
                    y = page_height - 48
                pdf.drawString(48, y, part.encode("latin-1", "replace").decode("latin-1"))
                y -= 14
        pdf.save()
        return output.getvalue()

    def generate_docx(
        self, meeting: Dict[str, Any], segments: List[Dict[str, Any]], actions: List[Dict[str, Any]]
    ) -> bytes:
        from docx import Document

        document = Document()
        for line in self._text(meeting, segments, actions).splitlines():
            document.add_paragraph(line)
        output = BytesIO()
        document.save(output)
        return output.getvalue()