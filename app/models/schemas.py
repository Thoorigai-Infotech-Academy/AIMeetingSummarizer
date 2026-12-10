from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any


class TranscriptSegment(BaseModel):
    id: Optional[str] = None
    speaker_label: str = "SPEAKER_00"
    speaker_name: Optional[str] = None
    start_time: float = 0.0
    end_time: float = 0.0
    text: str
    translated_text: Optional[str] = None
    language: str = "en"


class ActionItemCreateRequest(BaseModel):
    meeting_id: Optional[str] = None
    title: Optional[str] = None
    task: Optional[str] = None
    description: Optional[str] = ""
    assignee: str = "Unassigned"
    deadline: Optional[str] = "TBD"
    priority: str = "Medium"
    completed: bool = False


class ActionItemUpdateRequest(BaseModel):
    title: Optional[str] = None
    task: Optional[str] = None
    description: Optional[str] = None
    assignee: Optional[str] = None
    deadline: Optional[str] = None
    priority: Optional[str] = None
    completed: Optional[bool] = None


class ChatRequest(BaseModel):
    meeting_id: Optional[str] = None
    question: str
    history: List[Dict[str, Any]] = Field(default_factory=list)


class TranslateRequest(BaseModel):
    meeting_id: str
    target_language: str = Field(..., description="'ta' for Tamil or 'en' for English")


class TextTranslateRequest(BaseModel):
    text: str
    source_language: str = "auto"
    target_language: str = "en"
    mode: str = "transcript"


class SpeakerRenameRequest(BaseModel):
    speaker_label: str
    new_name: str


class SpeakerRenameSimpleRequest(BaseModel):
    name: str


class DiarizationRunRequest(BaseModel):
    num_speakers: Optional[int] = None


class ScheduleCreateRequest(BaseModel):
    title: str
    agenda: Optional[str] = ""
    scheduled_at: Optional[str] = None
    date: Optional[str] = None
    time: Optional[str] = "10:00"
    reminder: Optional[str] = "10m before"
    duration_minutes: int = 30
    participants: List[str] = Field(default_factory=list)


class KnowledgeSearchRequest(BaseModel):
    query: str
    limit: int = 10


class AuthLoginRequest(BaseModel):
    email: str
    password: str


class AuthRegisterRequest(BaseModel):
    name: Optional[str] = None
    email: str
    password: str


class ForgotPasswordRequest(BaseModel):
    email: str


class ChangePasswordRequest(BaseModel):
    new_password: str


class ProfileUpdateRequest(BaseModel):
    name: Optional[str] = None
    role: Optional[str] = None
    bio: Optional[str] = None


class ReportGenerateRequest(BaseModel):
    meeting_id: str
    format: str = "pdf"
    sections: Dict[str, Any] = Field(default_factory=dict)


class MeetingUpdateRequest(BaseModel):
    title: Optional[str] = None
    status: Optional[str] = None
    short_summary: Optional[str] = None
    detailed_summary: Optional[str] = None
