import unittest
from types import SimpleNamespace

from app.services.speaker_diarization import AdvancedDiarizationService, SpeakerTurn


class FakeAnnotation:
    def __init__(self, tracks):
        self.tracks = tracks

    def itertracks(self, yield_label=False):
        return iter(self.tracks)


class AdvancedDiarizationServiceTests(unittest.TestCase):
    def test_extracts_exclusive_annotation_tracks(self):
        annotation = FakeAnnotation(
            [(SimpleNamespace(start=1.25, end=2.5), "track_1", "SPEAKER_00")]
        )
        output = SimpleNamespace(
            exclusive_speaker_diarization=annotation,
            speaker_diarization=FakeAnnotation([]),
        )

        turns = AdvancedDiarizationService._extract_raw_turns(output)

        self.assertEqual(turns, [(1.25, 2.5, "SPEAKER_00")])

    def test_assigns_speaker_with_the_most_temporal_overlap(self):
        segments = [{"start": 2.0, "end": 4.0, "text": "hello"}]
        turns = [
            SpeakerTurn("SPEAKER_00", 1.0, 2.5, 1.5),
            SpeakerTurn("SPEAKER_01", 2.5, 4.0, 1.5),
        ]

        enriched = AdvancedDiarizationService.assign_speakers_to_transcript(segments, turns)

        self.assertEqual(enriched[0]["speaker"], "SPEAKER_01")
        self.assertEqual(enriched[0]["speaker_overlap_sec"], 1.5)
