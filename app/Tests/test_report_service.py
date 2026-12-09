import unittest
from unittest.mock import patch

from reportlab.platypus import Paragraph

from app.services.report_service import ReportExportService


def _paragraph_text(flowables):
    for flowable in flowables:
        if isinstance(flowable, Paragraph):
            yield flowable.getPlainText()


class ReportExportServiceTests(unittest.TestCase):
    def test_pdf_report_includes_meeting_sections_and_escapes_markup(self):
        service = ReportExportService()
        meeting = {
            "title": "Project <Review>",
            "created_at": "2026-12-07T14:30:00+00:00",
            "duration_seconds": 2700,
            "language": "English",
            "short_summary": "Progress & upcoming work",
            "detailed_summary": "The team reviewed the project.",
            "key_points": ["Finish <dashboard>"],
        }
        segments = [
            {
                "start_time": 30,
                "speaker_name": "Team Lead",
                "text": "Let's complete integration.",
            }
        ]
        actions = [
            {
                "task": "Complete integration",
                "assignee": "Backend Team",
                "deadline": "12-12-2026",
                "priority": "High",
            }
        ]

        with patch("reportlab.platypus.SimpleDocTemplate.build") as build:
            service.generate_pdf(meeting, segments, actions)

        text = "\n".join(_paragraph_text(build.call_args.args[0]))
        for expected in (
            "AI MEETING SUMMARY REPORT",
            "Project <Review>",
            "07-12-2026",
            "2700 seconds",
            "Short Summary",
            "Progress & upcoming work",
            "Detailed Summary",
            "Key Points",
            "Finish <dashboard>",
            "Complete integration",
            "Meeting Transcript",
            "Team Lead (30 seconds):",
            "Let's complete integration.",
        ):
            with self.subTest(expected=expected):
                self.assertIn(expected, text)

    def test_pdf_report_generates_valid_pdf_for_empty_meeting(self):
        pdf = ReportExportService().generate_pdf({}, [], [])

        self.assertTrue(pdf.startswith(b"%PDF-"))
        self.assertIn(b"%%EOF", pdf[-20:])
