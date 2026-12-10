import html
import io
from datetime import datetime
from typing import Any, Dict, List


class ReportExportService:
    """Generates formatted PDF (ReportLab), DOCX (python-docx), and TXT meeting reports."""

    @staticmethod
    def _speaker_label(seg: Dict[str, Any]) -> str:
        return str(seg.get("speaker_name") or seg.get("speaker_label") or seg.get("speaker") or "Speaker 1")

    @staticmethod
    def _escape_pdf_text(value: Any, default: str = "") -> str:
        text = default if value is None else str(value)
        safe = text.encode("latin-1", "replace").decode("latin-1")
        return html.escape(safe, quote=False).replace("\n", "<br/>")

    def generate_txt(
        self, meeting: Dict[str, Any], segments: List[Dict[str, Any]], actions: List[Dict[str, Any]]
    ) -> bytes:
        title = meeting.get("title") or "Untitled Meeting"
        created_at = meeting.get("created_at") or meeting.get("date") or ""
        duration = meeting.get("duration_seconds") or 0
        language = meeting.get("language") or "auto"

        lines = [
            "MEETMIND AI - MEETING INTELLIGENCE REPORT",
            "=" * 56,
            f"Title: {title}",
            f"Date: {created_at}",
            f"Duration: {duration}s | Language: {language}",
            "",
            "1. EXECUTIVE SUMMARY",
            "-" * 30,
            str(meeting.get("short_summary") or meeting.get("overview") or ""),
            "",
            "2. DETAILED NOTES",
            "-" * 30,
            str(meeting.get("detailed_summary") or ""),
            "",
            "3. KEY TAKEAWAYS",
            "-" * 30,
        ]
        for kp in meeting.get("key_points") or []:
            lines.append(f"- {kp}")

        lines.extend(["", "4. ACTION ITEMS", "-" * 30])
        for item in actions or []:
            status = "[DONE]" if item.get("completed") else "[OPEN]"
            task_text = item.get("task") or item.get("title") or ""
            lines.append(
                f"{status} {task_text} - Owner: {item.get('assignee') or 'Team'} "
                f"| Due: {item.get('deadline') or 'Next Sync'} ({item.get('priority') or 'Medium'})"
            )

        lines.extend(["", "5. SPEAKER-DIARIZED TRANSCRIPT", "-" * 30])
        for seg in segments or []:
            spk = self._speaker_label(seg)
            start = seg.get("start_time", 0)
            lines.append(f"[{start}s] {spk}: {str(seg.get('text') or '').strip()}")

        return "\n".join(lines).encode("utf-8")

    def generate_pdf(
        self, meeting: Dict[str, Any], segments: List[Dict[str, Any]], actions: List[Dict[str, Any]]
    ) -> bytes:
        from reportlab.lib import colors
        from reportlab.lib.pagesizes import A4
        from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
        from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

        buffer = io.BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=A4,
            rightMargin=36,
            leftMargin=36,
            topMargin=36,
            bottomMargin=36,
        )
        styles = getSampleStyleSheet()

        title_style = ParagraphStyle(
            "MeetTitle",
            parent=styles["Heading1"],
            fontName="Helvetica-Bold",
            fontSize=18,
            leading=22,
            textColor=colors.HexColor("#1E1B4B"),
            spaceAfter=6,
        )
        meta_style = ParagraphStyle(
            "MetaStyle",
            parent=styles["Normal"],
            fontName="Helvetica",
            fontSize=9.5,
            leading=13,
            textColor=colors.HexColor("#4B5563"),
            spaceAfter=10,
        )
        h2_style = ParagraphStyle(
            "SectionH2",
            parent=styles["Heading2"],
            fontName="Helvetica-Bold",
            fontSize=12.5,
            leading=16,
            textColor=colors.HexColor("#4338CA"),
            spaceBefore=12,
            spaceAfter=6,
        )
        body_style = ParagraphStyle(
            "Body",
            parent=styles["Normal"],
            fontName="Helvetica",
            fontSize=10,
            leading=14,
            textColor=colors.HexColor("#111827"),
            spaceAfter=6,
        )
        bullet_style = ParagraphStyle(
            "Bullet",
            parent=styles["Normal"],
            fontName="Helvetica",
            fontSize=10,
            leading=14,
            leftIndent=10,
            textColor=colors.HexColor("#111827"),
            spaceAfter=4,
        )
        cell_style = ParagraphStyle(
            "TableCell",
            parent=styles["Normal"],
            fontName="Helvetica",
            fontSize=8.8,
            leading=12,
            textColor=colors.HexColor("#1F2937"),
        )
        header_cell_style = ParagraphStyle(
            "TableHeader",
            parent=styles["Normal"],
            fontName="Helvetica-Bold",
            fontSize=9,
            leading=12,
            textColor=colors.white,
        )

        title = self._escape_pdf_text(meeting.get("title"), "Untitled Meeting")
        created_at = self._escape_pdf_text(meeting.get("created_at") or meeting.get("date"), "-")
        duration = self._escape_pdf_text(meeting.get("duration_seconds"), "0")
        language = self._escape_pdf_text(str(meeting.get("language") or "auto").upper())

        story: List[Any] = [
            Paragraph(f"MeetMind AI Report: {title}", title_style),
            Paragraph(
                f"<b>Date:</b> {created_at} &nbsp;|&nbsp; "
                f"<b>Duration:</b> {duration}s &nbsp;|&nbsp; "
                f"<b>Language:</b> {language}",
                meta_style,
            ),
            Spacer(1, 4),
            Paragraph("1. Executive Summary", h2_style),
            Paragraph(
                self._escape_pdf_text(meeting.get("short_summary") or meeting.get("overview"), "N/A"),
                body_style,
            ),
            Paragraph("2. Detailed Notes", h2_style),
            Paragraph(self._escape_pdf_text(meeting.get("detailed_summary"), "N/A"), body_style),
            Paragraph("3. Key Takeaways", h2_style),
        ]

        key_points = meeting.get("key_points") or []
        if key_points:
            for kp in key_points:
                story.append(Paragraph(f"- {self._escape_pdf_text(kp)}", bullet_style))
        else:
            story.append(Paragraph("No key takeaways recorded.", body_style))

        story.append(Paragraph("4. Action Items", h2_style))
        if actions:
            action_table_data = [
                [
                    Paragraph("Task", header_cell_style),
                    Paragraph("Owner", header_cell_style),
                    Paragraph("Deadline", header_cell_style),
                    Paragraph("Priority", header_cell_style),
                    Paragraph("Status", header_cell_style),
                ]
            ]
            for item in actions:
                status = "DONE" if item.get("completed") else "OPEN"
                task_text = item.get("task") or item.get("title") or ""
                action_table_data.append(
                    [
                        Paragraph(self._escape_pdf_text(task_text), cell_style),
                        Paragraph(self._escape_pdf_text(item.get("assignee") or "Team"), cell_style),
                        Paragraph(self._escape_pdf_text(item.get("deadline") or "Next Sync"), cell_style),
                        Paragraph(self._escape_pdf_text(item.get("priority") or "Medium"), cell_style),
                        Paragraph(self._escape_pdf_text(status), cell_style),
                    ]
                )

            action_table = Table(
                action_table_data,
                colWidths=[225, 95, 85, 65, 53],
                repeatRows=1,
            )
            action_table.setStyle(
                TableStyle(
                    [
                        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#4338CA")),
                        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F8FAFC")]),
                        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                        ("VALIGN", (0, 0), (-1, -1), "TOP"),
                        ("TOPPADDING", (0, 0), (-1, -1), 6),
                        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
                        ("LEFTPADDING", (0, 0), (-1, -1), 6),
                        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
                    ]
                )
            )
            story.append(action_table)
        else:
            story.append(Paragraph("No action items extracted.", body_style))

        story.append(Paragraph("5. Speaker-Diarized Transcript", h2_style))
        if segments:
            seg_table_data = [
                [
                    Paragraph("Time", header_cell_style),
                    Paragraph("Speaker", header_cell_style),
                    Paragraph("Transcript", header_cell_style),
                ]
            ]
            for seg in segments:
                start_val = seg.get("start_time", 0)
                end_val = seg.get("end_time")
                time_label = (
                    f"{start_val}s - {end_val}s" if end_val is not None else f"{start_val}s"
                )
                spk = self._speaker_label(seg)
                seg_text = str(seg.get("text") or "").strip()
                seg_table_data.append(
                    [
                        Paragraph(self._escape_pdf_text(time_label), cell_style),
                        Paragraph(self._escape_pdf_text(spk), cell_style),
                        Paragraph(self._escape_pdf_text(seg_text), cell_style),
                    ]
                )

            seg_table = Table(
                seg_table_data,
                colWidths=[78, 85, 360],
                repeatRows=1,
            )
            seg_table.setStyle(
                TableStyle(
                    [
                        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1E1B4B")),
                        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F8FAFC")]),
                        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#E2E8F0")),
                        ("VALIGN", (0, 0), (-1, -1), "TOP"),
                        ("TOPPADDING", (0, 0), (-1, -1), 5),
                        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
                        ("LEFTPADDING", (0, 0), (-1, -1), 6),
                        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
                    ]
                )
            )
            story.append(seg_table)
        else:
            story.append(Paragraph("No transcript segments available.", body_style))

        doc.build(story)
        pdf_bytes = buffer.getvalue()
        buffer.close()
        return pdf_bytes

    def generate_docx(
        self, meeting: Dict[str, Any], segments: List[Dict[str, Any]], actions: List[Dict[str, Any]]
    ) -> bytes:
        from docx import Document

        doc = Document()
        doc.add_heading(f"MeetMind AI Report: {meeting.get('title') or 'Untitled Meeting'}", level=1)
        doc.add_paragraph(
            f"Date: {meeting.get('created_at') or meeting.get('date') or '-'} | "
            f"Duration: {meeting.get('duration_seconds') or 0}s | "
            f"Language: {str(meeting.get('language') or 'auto').upper()}"
        )

        doc.add_heading("1. Executive Summary", level=2)
        doc.add_paragraph(str(meeting.get("short_summary") or meeting.get("overview") or ""))

        doc.add_heading("2. Detailed Notes", level=2)
        doc.add_paragraph(str(meeting.get("detailed_summary") or ""))

        doc.add_heading("3. Key Takeaways", level=2)
        for kp in meeting.get("key_points") or []:
            doc.add_paragraph(str(kp), style="List Bullet")

        doc.add_heading("4. Action Items", level=2)
        for item in actions or []:
            status = "[DONE]" if item.get("completed") else "[OPEN]"
            task_text = item.get("task") or item.get("title") or ""
            doc.add_paragraph(
                f"{status} {task_text} - Owner: {item.get('assignee') or 'Team'} "
                f"| Due: {item.get('deadline') or 'Next Sync'} ({item.get('priority') or 'Medium'})",
                style="List Bullet",
            )

        doc.add_heading("5. Speaker-Diarized Transcript", level=2)
        for seg in segments or []:
            doc.add_paragraph(
                f"[{seg.get('start_time', 0)}s] {self._speaker_label(seg)}: {str(seg.get('text') or '').strip()}"
            )

        out = io.BytesIO()
        doc.save(out)
        return out.getvalue()
