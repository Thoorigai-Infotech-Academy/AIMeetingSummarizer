from datetime import datetime
from html import escape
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
        from reportlab.lib.enums import TA_CENTER
        from reportlab.lib.pagesizes import A4
        from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
        from reportlab.lib.units import inch
        from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer

        output = BytesIO()
        doc = SimpleDocTemplate(
            output,
            pagesize=A4,
            rightMargin=0.65 * inch,
            leftMargin=0.65 * inch,
            topMargin=0.6 * inch,
            bottomMargin=0.6 * inch,
        )
        styles = getSampleStyleSheet()
        title_style = ParagraphStyle(
            "MeetingReportTitle",
            parent=styles["Title"],
            alignment=TA_CENTER,
            textColor="#17365D",
            spaceAfter=16,
        )
        section_style = ParagraphStyle(
            "MeetingReportSection",
            parent=styles["Heading2"],
            textColor="#17365D",
            keepWithNext=True,
            spaceBefore=10,
            spaceAfter=6,
        )
        body_style = styles["BodyText"]
        story = [Paragraph("AI MEETING SUMMARY REPORT", title_style)]

        def paragraph(value: Any, style: Any = body_style) -> Paragraph:
            return Paragraph(escape(self._pdf_text(value)), style)

        story.append(Paragraph("Meeting Details", section_style))
        details = (
            ("Title", meeting.get("title") or "N/A"),
            ("Date", self._meeting_date(meeting)),
            ("Duration", self._meeting_duration(meeting)),
            ("Language", meeting.get("language") or "N/A"),
        )
        story.extend(
            Paragraph(
                f"<b>{label}:</b> {escape(self._pdf_text(value))}",
                body_style,
            )
            for label, value in details
        )
        story.append(Spacer(1, 7))

        for heading, content in (
            ("Short Summary", meeting.get("short_summary") or "N/A"),
            ("Detailed Summary", meeting.get("detailed_summary") or "N/A"),
        ):
            story.extend([Paragraph(heading, section_style), paragraph(content), Spacer(1, 7)])

        story.append(Paragraph("Key Points", section_style))
        key_points = meeting.get("key_points") or []
        if key_points:
            story.extend(paragraph(f"- {point}") for point in key_points)
        else:
            story.append(paragraph("N/A"))
        story.append(Spacer(1, 7))

        story.append(Paragraph("Action Items", section_style))
        if actions:
            for item in actions:
                details = (
                    ("Task", item.get("task") or "N/A"),
                    ("Assignee", item.get("assignee") or "Unassigned"),
                    ("Deadline", item.get("deadline") or "TBD"),
                    ("Priority", item.get("priority") or "Medium"),
                )
                story.extend(
                    Paragraph(
                        f"<b>{label}:</b> {escape(self._pdf_text(value))}",
                        body_style,
                    )
                    for label, value in details
                )
                story.append(Spacer(1, 6))
        else:
            story.append(paragraph("N/A"))

        story.append(Paragraph("Meeting Transcript", section_style))
        if segments:
            for segment in segments:
                speaker = segment.get("speaker_name") or segment.get("speaker_label") or "Speaker"
                story.append(
                    Paragraph(
                        f"<b>{escape(self._pdf_text(speaker))} "
                        f"({escape(self._pdf_text(segment.get('start_time', 0)))} seconds):</b> "
                        f"{escape(self._pdf_text(segment.get('text') or ''))}",
                        body_style,
                    )
                )
        else:
            story.append(paragraph("N/A"))

        doc.build(story)
        return output.getvalue()

    @staticmethod
    def _pdf_text(value: Any) -> str:
        return str(value).encode("latin-1", "replace").decode("latin-1")

    @staticmethod
    def _meeting_date(meeting: Dict[str, Any]) -> str:
        value = meeting.get("date") or meeting.get("created_at")
        if not value:
            return "N/A"
        try:
            parsed = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
            return parsed.strftime("%d-%m-%Y")
        except ValueError:
            return str(value)

    @staticmethod
    def _meeting_duration(meeting: Dict[str, Any]) -> str:
        value = meeting.get("duration_seconds")
        if value is not None:
            try:
                return f"{float(value):g} seconds"
            except (TypeError, ValueError):
                pass
        return str(meeting.get("duration") or "N/A")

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