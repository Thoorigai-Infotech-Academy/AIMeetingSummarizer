import asyncio
import hashlib
import os
import shutil
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import (
    APIRouter,
    Body,
    File,
    Form,
    Header,
    HTTPException,
    Query,
    UploadFile,
    WebSocket,
    WebSocketDisconnect,
)
from fastapi.responses import FileResponse, Response

from app.config import settings
from app.models.schemas import (
    ActionItemCreateRequest,
    ActionItemUpdateRequest,
    AuthLoginRequest,
    AuthRegisterRequest,
    ChangePasswordRequest,
    ChatRequest,
    DiarizationRunRequest,
    ForgotPasswordRequest,
    KnowledgeSearchRequest,
    MeetingUpdateRequest,
    ProfileUpdateRequest,
    ReportGenerateRequest,
    ScheduleCreateRequest,
    SpeakerRenameRequest,
    SpeakerRenameSimpleRequest,
    TextTranslateRequest,
    TranslateRequest,
)
from app.services.audio_processor import AudioEnhancementService
from app.services.diarization_service import diarization_service
from app.services.gemini_service import gemini_service
from app.services.local_db import local_store
from app.services.report_service import ReportExportService
from app.services.supabase_service import supabase_store
from app.services.whisper_service import whisper_service

router = APIRouter()

audio_service = AudioEnhancementService()
report_service = ReportExportService()
TEMP_AUDIO_ROOT = os.path.abspath("temp_audio")
LOCAL_AUDIO_ROOT = Path(settings.STORAGE_ROOT) / "audio"
LOCAL_AUDIO_ROOT.mkdir(parents=True, exist_ok=True)
MAX_UPLOAD_BYTES = 200 * 1024 * 1024  # 200 MB

# Persistent store dictionary backed by LocalJsonStore
LOCAL_DB: Dict[str, Any] = local_store.data


def _resolve_user_id(x_user_id: Optional[str], authorization: Optional[str]) -> str:
    if x_user_id and x_user_id.strip():
        return x_user_id.strip()
    if authorization and authorization.lower().startswith("bearer "):
        token = authorization.split(" ", 1)[1].strip()
        if token.startswith("mm-user-"):
            return token.removeprefix("mm-user-")
    return "demo-user"


def _format_ts(seconds: float) -> str:
    total = max(0, int(round(float(seconds or 0))))
    mins, secs = divmod(total, 60)
    hrs, mins = divmod(mins, 60)
    if hrs > 0:
        return f"{hrs:02d}:{mins:02d}:{secs:02d}"
    return f"{mins:02d}:{secs:02d}"


def _normalize_segment(seg: Dict[str, Any], idx: int = 0) -> Dict[str, Any]:
    start = float(seg.get("start_time", seg.get("start", 0.0)) or 0.0)
    end = float(seg.get("end_time", seg.get("end", start)) or start)
    spk_label = seg.get("speaker_label") or seg.get("speaker_id") or "SPEAKER_00"
    spk_name = seg.get("speaker_name") or seg.get("speaker") or spk_label
    return {
        **seg,
        "id": seg.get("id") or f"seg-{idx}",
        "speaker_label": spk_label,
        "speaker_name": spk_name,
        "speaker": spk_name,
        "start_time": round(start, 2),
        "end_time": round(end, 2),
        "timestamp": seg.get("timestamp") or f"{_format_ts(start)} - {_format_ts(end)}",
        "text": str(seg.get("text") or "").strip(),
    }


def _normalize_action(act: Dict[str, Any]) -> Dict[str, Any]:
    title_val = act.get("title") or act.get("task") or "Follow-up task"
    return {
        **act,
        "title": title_val,
        "task": act.get("task") or title_val,
        "description": act.get("description") or "",
        "assignee": act.get("assignee") or "Team",
        "deadline": act.get("deadline") or "TBD",
        "priority": str(act.get("priority") or "medium").lower(),
        "completed": bool(act.get("completed", False)),
    }


def _normalize_meeting(
    m: Dict[str, Any],
    segments: Optional[List[Dict[str, Any]]] = None,
    actions: Optional[List[Dict[str, Any]]] = None,
    audio_url: Optional[str] = None,
) -> Dict[str, Any]:
    segs = [_normalize_segment(s, i) for i, s in enumerate(segments or [])]
    acts = [_normalize_action(a) for a in (actions or [])]
    speakers = sorted({s.get("speaker_name") or s.get("speaker_label") for s in segs if s.get("text")})
    short_sum = m.get("short_summary") or m.get("overview") or ""
    detailed_sum = m.get("detailed_summary") or short_sum
    key_points = m.get("key_points") or []
    resolved_audio_url = audio_url or m.get("audio_url")
    if not resolved_audio_url and m.get("local_audio_filename"):
        resolved_audio_url = f"/api/v1/audio/files/{m['local_audio_filename']}"

    return {
        **m,
        "date": m.get("date") or m.get("created_at"),
        "short_summary": short_sum,
        "overview": short_sum,
        "summary_preview": short_sum[:180],
        "detailed_summary": detailed_sum,
        "key_points": key_points,
        "decisions": m.get("decisions") or key_points[:3],
        "topics": m.get("topics") or key_points[:4],
        "highlights": m.get("highlights") or key_points[:3],
        "participants": m.get("participants") or speakers or ["Speaker 1"],
        "participants_count": len(speakers) if speakers else int(m.get("participants_count") or 1),
        "transcript_segments": segs,
        "segments": segs,
        "action_items": acts,
        "audio_url": resolved_audio_url,
    }


def _compute_analytics(
    segments: List[Dict[str, Any]], duration: float, actions: List[Dict[str, Any]]
) -> Dict[str, Any]:
    speaker_time: Dict[str, float] = {}
    total_words = 0
    for s in segments:
        spk = s.get("speaker_name") or s.get("speaker_label", "Speaker 1")
        dur = max(0.2, float(s.get("end_time", 0.0)) - float(s.get("start_time", 0.0)))
        speaker_time[spk] = round(speaker_time.get(spk, 0.0) + dur, 2)
        total_words += len((s.get("text") or "").split())

    total_talk = sum(speaker_time.values()) or 1.0
    participation = [
        {
            "speaker": k,
            "name": k,
            "seconds": v,
            "percentage": round((v / total_talk) * 100, 1),
            "participation_pct": round((v / total_talk) * 100, 1),
        }
        for k, v in speaker_time.items()
    ]
    wpm = round((total_words / (duration / 60.0)), 1) if duration > 0 else 0
    return {
        "duration_seconds": duration,
        "total_words": total_words,
        "words_per_minute": wpm,
        "speaker_participation": participation,
        "action_items_count": len(actions),
        "productivity_score": min(100, int(65 + len(actions) * 5 + (10 if wpm > 90 else 0))),
    }


def _resolve_meeting_id(meeting_id: str, user_id: str) -> str:
    if meeting_id != "latest":
        return meeting_id
    if supabase_store.client:
        res = (
            supabase_store.client.table("meetings")
            .select("id")
            .eq("user_id", user_id)
            .order("created_at", desc=True)
            .limit(1)
            .execute()
        )
        if res.data:
            return res.data[0]["id"]
    user_meetings = [
        m for m in LOCAL_DB["meetings"].values() if m.get("user_id") == user_id
    ]
    if not user_meetings:
        raise HTTPException(status_code=404, detail="No meetings found yet. Upload or record a meeting first.")
    latest = sorted(user_meetings, key=lambda x: x.get("created_at", ""), reverse=True)[0]
    return latest["id"]


def _load_meeting_detail_sync(meeting_id: str, user_id: str) -> Dict[str, Any]:
    resolved_id = _resolve_meeting_id(meeting_id, user_id)
    if supabase_store.client:
        res = (
            supabase_store.client.table("meetings")
            .select("*")
            .eq("id", resolved_id)
            .eq("user_id", user_id)
            .execute()
        )
        if res.data:
            m = res.data[0]
            segs = (
                supabase_store.client.table("transcript_segments")
                .select("*")
                .eq("meeting_id", resolved_id)
                .order("start_time")
                .execute()
                .data
            )
            acts = (
                supabase_store.client.table("action_items")
                .select("*")
                .eq("meeting_id", resolved_id)
                .execute()
                .data
            )
            signed_url = supabase_store.get_signed_audio_url(m.get("audio_storage_path", ""))
            norm_m = _normalize_meeting(m, segs or [], acts or [], signed_url)
            return {
                **norm_m,
                "meeting": norm_m,
                "segments": norm_m["segments"],
                "action_items": norm_m["action_items"],
                "audio_url": signed_url,
            }

    meeting = LOCAL_DB["meetings"].get(resolved_id)
    if not meeting or meeting.get("user_id") != user_id:
        raise HTTPException(status_code=404, detail="Meeting not found")
    segs = LOCAL_DB["segments"].get(resolved_id, [])
    acts = LOCAL_DB["actions"].get(resolved_id, [])
    norm_m = _normalize_meeting(meeting, segs, acts)
    return {
        **norm_m,
        "meeting": norm_m,
        "segments": norm_m["segments"],
        "action_items": norm_m["action_items"],
        "audio_url": norm_m.get("audio_url"),
    }


def _persist_meeting_sync(
    meeting_record: Dict[str, Any],
    segments: List[Dict[str, Any]],
    actions: List[Dict[str, Any]],
) -> None:
    meeting_id = meeting_record["id"]
    if supabase_store.client:
        supabase_store.client.table("meetings").insert(meeting_record).execute()
        if segments:
            seg_rows = [{**s, "meeting_id": meeting_id} for s in segments]
            supabase_store.client.table("transcript_segments").insert(seg_rows).execute()
        if actions:
            supabase_store.client.table("action_items").insert(actions).execute()

    LOCAL_DB["meetings"][meeting_id] = meeting_record
    LOCAL_DB["segments"][meeting_id] = segments
    LOCAL_DB["actions"][meeting_id] = actions
    local_store.save()


async def _run_full_audio_pipeline(
    file: UploadFile,
    title: str,
    language: str,
    denoise: bool,
    user_id: str,
) -> Dict[str, Any]:
    meeting_id = str(uuid.uuid4())
    temp_dir = os.path.join(TEMP_AUDIO_ROOT, meeting_id)
    os.makedirs(temp_dir, exist_ok=True)

    raw_ext = os.path.splitext(file.filename or "audio.webm")[1] or ".webm"
    raw_path = os.path.join(temp_dir, f"input{raw_ext}")
    clean_path = os.path.join(temp_dir, "enhanced.wav")

    try:
        await file.seek(0)
        bytes_written = 0
        with open(raw_path, "wb") as buf:
            while True:
                chunk = await file.read(1024 * 1024)
                if not chunk:
                    break
                bytes_written += len(chunk)
                if bytes_written > MAX_UPLOAD_BYTES:
                    raise HTTPException(status_code=413, detail="Uploaded audio exceeds limit")
                buf.write(chunk)

        if bytes_written == 0:
            raise HTTPException(status_code=400, detail="Uploaded audio file is empty")

        audio_meta = await asyncio.to_thread(
            audio_service.preprocess_audio, raw_path, clean_path, apply_denoise=denoise
        )
        enhanced_file = audio_meta.get("enhanced_path") or clean_path

        asr_result = await asyncio.to_thread(
            whisper_service.transcribe_file, enhanced_file, language=language
        )
        diarized_segments = await asyncio.to_thread(
            diarization_service.diarize_and_align,
            enhanced_file,
            asr_result.get("segments") or [],
        )
        ai_insights = await asyncio.to_thread(
            gemini_service.summarize_and_extract, diarized_segments, title=title
        )

        # Save local playable audio copy so Session Audio player works offline/local too
        local_audio_filename = f"{meeting_id}.wav"
        shutil.copy2(enhanced_file, LOCAL_AUDIO_ROOT / local_audio_filename)

        with open(enhanced_file, "rb") as f_clean:
            clean_bytes = f_clean.read()
        storage_path = await asyncio.to_thread(
            supabase_store.upload_private_audio,
            user_id,
            meeting_id,
            clean_bytes,
            "wav",
        )

        actions = [
            _normalize_action(
                {
                    "id": f"{meeting_id}-act-{idx}",
                    "meeting_id": meeting_id,
                    "user_id": user_id,
                    "title": item.get("task", ""),
                    "task": item.get("task", ""),
                    "assignee": item.get("assignee", "Team"),
                    "deadline": item.get("deadline", "TBD"),
                    "priority": item.get("priority", "Medium"),
                    "completed": False,
                }
            )
            for idx, item in enumerate(ai_insights.get("action_items", []))
        ]

        normalized_segments = [_normalize_segment(s, i) for i, s in enumerate(diarized_segments)]
        analytics = _compute_analytics(
            normalized_segments, float(audio_meta.get("duration_seconds", 0.0)), actions
        )

        meeting_record = {
            "id": meeting_id,
            "user_id": user_id,
            "title": title,
            "language": asr_result.get("detected_language") or language,
            "duration_seconds": audio_meta.get("duration_seconds", 0.0),
            "audio_storage_path": storage_path,
            "local_audio_filename": local_audio_filename,
            "audio_enhanced": denoise,
            "status": "completed",
            "short_summary": ai_insights.get("short_summary", ""),
            "detailed_summary": ai_insights.get("detailed_summary", ""),
            "key_points": ai_insights.get("key_points", []),
            "analytics": analytics,
            "created_at": datetime.now(timezone.utc).isoformat(),
        }

        await asyncio.to_thread(_persist_meeting_sync, meeting_record, normalized_segments, actions)
        norm_meeting = _normalize_meeting(meeting_record, normalized_segments, actions)

        return {
            "meeting_id": meeting_id,
            "id": meeting_id,
            "meeting": norm_meeting,
            "segments": normalized_segments,
            "action_items": actions,
        }
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Processing failed: {str(exc)}") from exc
    finally:
        shutil.rmtree(temp_dir, ignore_errors=True)


# ==============================================================================
# AUTH & PROFILE ROUTES (Used when Supabase Auth is not configured)
# ==============================================================================


@router.post("/auth/register")
def auth_register(payload: AuthRegisterRequest):
    email = payload.email.strip().lower()
    if email in LOCAL_DB["users"]:
        raise HTTPException(status_code=400, detail="An account with this email already exists.")
    user_id = f"user-{uuid.uuid4().hex[:10]}"
    pwd_hash = hashlib.sha256(payload.password.encode("utf-8")).hexdigest()
    user_obj = {
        "id": user_id,
        "email": email,
        "name": (payload.name or email.split("@")[0]).strip(),
        "role": "Product & AI Lead",
        "bio": "",
        "password_hash": pwd_hash,
    }
    LOCAL_DB["users"][email] = user_obj
    local_store.save()
    public_user = {k: v for k, v in user_obj.items() if k != "password_hash"}
    return {"access_token": f"mm-user-{user_id}", "user": public_user}


@router.post("/auth/login")
def auth_login(payload: AuthLoginRequest):
    email = payload.email.strip().lower()
    pwd_hash = hashlib.sha256(payload.password.encode("utf-8")).hexdigest()
    existing = LOCAL_DB["users"].get(email)
    if existing:
        if existing.get("password_hash") != pwd_hash:
            raise HTTPException(status_code=401, detail="Invalid email or password.")
        public_user = {k: v for k, v in existing.items() if k != "password_hash"}
        return {"access_token": f"mm-user-{existing['id']}", "user": public_user}

    # Auto-provision local demo account on first login for frictionless testing
    user_id = "demo-user"
    user_obj = {
        "id": user_id,
        "email": email,
        "name": email.split("@")[0].replace(".", " ").title(),
        "role": "Product & AI Lead",
        "bio": "",
        "password_hash": pwd_hash,
    }
    LOCAL_DB["users"][email] = user_obj
    local_store.save()
    public_user = {k: v for k, v in user_obj.items() if k != "password_hash"}
    return {"access_token": f"mm-user-{user_id}", "user": public_user}


@router.get("/auth/me")
def auth_me(
    x_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    uid = _resolve_user_id(x_user_id, authorization)
    for u in LOCAL_DB["users"].values():
        if u.get("id") == uid:
            return {k: v for k, v in u.items() if k != "password_hash"}
    return {
        "id": uid,
        "email": "demo@meetmind.ai",
        "name": "MeetMind User",
        "role": "Product & AI Lead",
        "bio": "",
    }


@router.patch("/auth/profile")
def auth_update_profile(
    payload: ProfileUpdateRequest,
    x_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    uid = _resolve_user_id(x_user_id, authorization)
    for u in LOCAL_DB["users"].values():
        if u.get("id") == uid:
            if payload.name is not None:
                u["name"] = payload.name
            if payload.role is not None:
                u["role"] = payload.role
            if payload.bio is not None:
                u["bio"] = payload.bio
            local_store.save()
            return {k: v for k, v in u.items() if k != "password_hash"}
    return {
        "id": uid,
        "name": payload.name or "MeetMind User",
        "role": payload.role or "Product & AI Lead",
        "bio": payload.bio or "",
    }


@router.post("/auth/forgot-password")
def auth_forgot_password(payload: ForgotPasswordRequest):
    return {"ok": True, "message": f"Password reset instructions prepared for {payload.email}"}


@router.post("/auth/change-password")
def auth_change_password(
    payload: ChangePasswordRequest,
    x_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    uid = _resolve_user_id(x_user_id, authorization)
    pwd_hash = hashlib.sha256(payload.new_password.encode("utf-8")).hexdigest()
    for u in LOCAL_DB["users"].values():
        if u.get("id") == uid:
            u["password_hash"] = pwd_hash
            local_store.save()
            break
    return {"ok": True}


# ==============================================================================
# AUDIO UPLOAD, RECORDING & ENHANCEMENT ROUTES
# ==============================================================================


@router.post("/meetings/process")
async def process_meeting_audio(
    file: UploadFile = File(...),
    title: str = Form("Team Sync Meeting"),
    language: str = Form("auto"),
    denoise: bool = Form(True),
    x_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    user_id = _resolve_user_id(x_user_id, authorization)
    return await _run_full_audio_pipeline(file, title, language, denoise, user_id)


@router.post("/audio/upload")
async def upload_audio_endpoint(
    file: UploadFile = File(...),
    title: str = Form("Uploaded Meeting"),
    language: str = Form("auto"),
    denoise: bool = Form(True),
    source: str = Form("upload"),
    x_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    """Frontend AudioUploadPage & AudioRecordingPage endpoint."""
    user_id = _resolve_user_id(x_user_id, authorization)
    resolved_title = title.strip() or (file.filename or "Meeting Recording")
    return await _run_full_audio_pipeline(file, resolved_title, language, denoise, user_id)


@router.post("/audio/enhance")
async def enhance_audio_endpoint(
    file: UploadFile = File(...),
    noise_reduction: bool = Form(True),
    normalize_rms: bool = Form(True),
    target_sample_rate: int = Form(16000),
):
    """Frontend AudioEnhancementPage standalone denoiser & normalizer."""
    job_id = str(uuid.uuid4())
    temp_dir = os.path.join(TEMP_AUDIO_ROOT, f"enh_{job_id}")
    os.makedirs(temp_dir, exist_ok=True)
    raw_ext = os.path.splitext(file.filename or "audio.wav")[1] or ".wav"
    raw_path = os.path.join(temp_dir, f"raw{raw_ext}")
    out_filename = f"enhanced_{job_id}.wav"
    out_path = LOCAL_AUDIO_ROOT / out_filename

    try:
        content = await file.read()
        if not content:
            raise HTTPException(status_code=400, detail="Uploaded audio file is empty")
        with open(raw_path, "wb") as f:
            f.write(content)

        meta = await asyncio.to_thread(
            audio_service.preprocess_audio,
            raw_path,
            str(out_path),
            apply_denoise=noise_reduction,
            normalize_rms=normalize_rms,
            target_sample_rate=target_sample_rate,
        )
        audio_url = f"/api/v1/audio/files/{out_filename}"
        return {
            **meta,
            "enhanced_audio_url": audio_url,
            "download_url": audio_url,
        }
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Audio enhancement failed: {exc}") from exc
    finally:
        shutil.rmtree(temp_dir, ignore_errors=True)


@router.get("/audio/files/{filename}")
def serve_local_audio(filename: str):
    safe_name = os.path.basename(filename)
    file_path = LOCAL_AUDIO_ROOT / safe_name
    if not file_path.is_file():
        raise HTTPException(status_code=404, detail="Audio file not found")
    return FileResponse(path=str(file_path), media_type="audio/wav", filename=safe_name)


# ==============================================================================
# MEETINGS CRUD
# ==============================================================================


@router.get("/meetings")
def list_meetings(
    limit: int = Query(default=50, ge=1, le=200),
    x_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    user_id = _resolve_user_id(x_user_id, authorization)
    items: List[Dict[str, Any]] = []

    if supabase_store.client:
        res = (
            supabase_store.client.table("meetings")
            .select("*")
            .eq("user_id", user_id)
            .order("created_at", desc=True)
            .limit(limit)
            .execute()
        )
        if res.data is not None:
            items = [_normalize_meeting(m) for m in res.data]
            return {"meetings": items, "items": items}

    user_meetings = [m for m in LOCAL_DB["meetings"].values() if m.get("user_id") == user_id]
    sorted_m = sorted(user_meetings, key=lambda x: x.get("created_at", ""), reverse=True)[:limit]
    items = [
        _normalize_meeting(
            m,
            LOCAL_DB["segments"].get(m["id"], []),
            LOCAL_DB["actions"].get(m["id"], []),
        )
        for m in sorted_m
    ]
    return {"meetings": items, "items": items}


@router.get("/meetings/{meeting_id}")
def get_meeting_detail(
    meeting_id: str,
    x_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    user_id = _resolve_user_id(x_user_id, authorization)
    return _load_meeting_detail_sync(meeting_id, user_id)


@router.patch("/meetings/{meeting_id}")
def update_meeting(
    meeting_id: str,
    payload: MeetingUpdateRequest,
    x_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    user_id = _resolve_user_id(x_user_id, authorization)
    detail = _load_meeting_detail_sync(meeting_id, user_id)
    resolved_id = detail["meeting"]["id"]
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}

    if supabase_store.client and updates:
        supabase_store.client.table("meetings").update(updates).eq("id", resolved_id).execute()

    if resolved_id in LOCAL_DB["meetings"]:
        LOCAL_DB["meetings"][resolved_id].update(updates)
        local_store.save()

    return _load_meeting_detail_sync(resolved_id, user_id)


@router.delete("/meetings/{meeting_id}")
def delete_meeting(
    meeting_id: str,
    x_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    user_id = _resolve_user_id(x_user_id, authorization)
    found_in_supabase = False
    if supabase_store.client:
        meeting_result = (
            supabase_store.client.table("meetings")
            .select("audio_storage_path")
            .eq("id", meeting_id)
            .eq("user_id", user_id)
            .execute()
        )
        if meeting_result.data:
            found_in_supabase = True
            audio_storage_path = meeting_result.data[0].get("audio_storage_path")
            supabase_store.client.table("action_items").delete().eq("meeting_id", meeting_id).execute()
            supabase_store.client.table("transcript_segments").delete().eq("meeting_id", meeting_id).execute()
            supabase_store.client.table("meetings").delete().eq("id", meeting_id).eq("user_id", user_id).execute()
            if audio_storage_path and not audio_storage_path.startswith("local://"):
                supabase_store.delete_private_audio(audio_storage_path)

    meeting = LOCAL_DB["meetings"].get(meeting_id)
    found_in_local = bool(meeting and meeting.get("user_id") == user_id)
    if found_in_local:
        local_audio = meeting.get("local_audio_filename")
        if local_audio and (LOCAL_AUDIO_ROOT / local_audio).exists():
            (LOCAL_AUDIO_ROOT / local_audio).unlink(missing_ok=True)
        LOCAL_DB["meetings"].pop(meeting_id, None)
        LOCAL_DB["segments"].pop(meeting_id, None)
        LOCAL_DB["actions"].pop(meeting_id, None)
        local_store.save()

    if not found_in_supabase and not found_in_local:
        raise HTTPException(status_code=404, detail="Meeting not found")

    return {"status": "deleted", "meeting_id": meeting_id}


# ==============================================================================
# TRANSCRIPTION & DIARIZATION ROUTES
# ==============================================================================


@router.get("/transcription/{meeting_id}")
def get_transcript(
    meeting_id: str,
    x_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    user_id = _resolve_user_id(x_user_id, authorization)
    detail = _load_meeting_detail_sync(meeting_id, user_id)
    return {
        "meeting_id": detail["meeting"]["id"],
        "language": detail["meeting"].get("language", "auto"),
        "segments": detail["segments"],
    }


@router.post("/transcription/{meeting_id}/transcribe")
def retranscribe_meeting(
    meeting_id: str,
    payload: Dict[str, Any] = Body(default={}),
    x_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    user_id = _resolve_user_id(x_user_id, authorization)
    detail = _load_meeting_detail_sync(meeting_id, user_id)
    resolved_id = detail["meeting"]["id"]
    local_audio = detail["meeting"].get("local_audio_filename")
    if not local_audio or not (LOCAL_AUDIO_ROOT / local_audio).is_file():
        raise HTTPException(status_code=400, detail="Source audio file is not available locally for re-transcription.")

    lang = payload.get("language", "auto")
    asr = whisper_service.transcribe_file(str(LOCAL_AUDIO_ROOT / local_audio), language=lang)
    diarized = diarization_service.diarize_and_align(
        str(LOCAL_AUDIO_ROOT / local_audio), asr.get("segments") or []
    )
    norm_segs = [_normalize_segment(s, i) for i, s in enumerate(diarized)]
    if resolved_id in LOCAL_DB["meetings"]:
        LOCAL_DB["segments"][resolved_id] = norm_segs
        LOCAL_DB["meetings"][resolved_id]["language"] = asr.get("detected_language") or lang
        local_store.save()
    return {"meeting_id": resolved_id, "segments": norm_segs}


def _build_diarization_payload(detail: Dict[str, Any]) -> Dict[str, Any]:
    segments = detail["segments"]
    speaker_durations: Dict[str, Dict[str, Any]] = {}
    turns: List[Dict[str, Any]] = []

    for s in segments:
        spk_id = s.get("speaker_label") or "SPEAKER_00"
        spk_name = s.get("speaker_name") or spk_id
        dur = max(0.2, float(s.get("end_time", 0.0)) - float(s.get("start_time", 0.0)))
        if spk_id not in speaker_durations:
            speaker_durations[spk_id] = {"id": spk_id, "name": spk_name, "seconds": 0.0}
        speaker_durations[spk_id]["name"] = spk_name
        speaker_durations[spk_id]["seconds"] += dur

        turns.append(
            {
                "speaker_id": spk_id,
                "speaker_name": spk_name,
                "timestamp": s.get("timestamp") or f"{_format_ts(s.get('start_time', 0))} - {_format_ts(s.get('end_time', 0))}",
                "text": s.get("text", ""),
            }
        )

    total_sec = sum(v["seconds"] for v in speaker_durations.values()) or 1.0
    speakers = [
        {
            "id": v["id"],
            "name": v["name"],
            "seconds": round(v["seconds"], 2),
            "participation_pct": round((v["seconds"] / total_sec) * 100, 1),
        }
        for v in speaker_durations.values()
    ]
    return {"meeting_id": detail["meeting"]["id"], "speakers": speakers, "turns": turns}


@router.get("/diarization/{meeting_id}")
def get_diarization_speakers(
    meeting_id: str,
    x_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    user_id = _resolve_user_id(x_user_id, authorization)
    detail = _load_meeting_detail_sync(meeting_id, user_id)
    return _build_diarization_payload(detail)


@router.post("/diarization/{meeting_id}/run")
def run_diarization_endpoint(
    meeting_id: str,
    payload: DiarizationRunRequest = Body(default=DiarizationRunRequest()),
    x_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    user_id = _resolve_user_id(x_user_id, authorization)
    detail = _load_meeting_detail_sync(meeting_id, user_id)
    resolved_id = detail["meeting"]["id"]
    local_audio = detail["meeting"].get("local_audio_filename")
    if local_audio and (LOCAL_AUDIO_ROOT / local_audio).is_file():
        updated = diarization_service.diarize_and_align(
            str(LOCAL_AUDIO_ROOT / local_audio), detail["segments"]
        )
        norm_segs = [_normalize_segment(s, i) for i, s in enumerate(updated)]
        if resolved_id in LOCAL_DB["segments"]:
            LOCAL_DB["segments"][resolved_id] = norm_segs
            local_store.save()
        detail = _load_meeting_detail_sync(resolved_id, user_id)
    return _build_diarization_payload(detail)


@router.patch("/diarization/{meeting_id}/speakers/{speaker_id}")
def rename_speaker_frontend(
    meeting_id: str,
    speaker_id: str,
    payload: SpeakerRenameSimpleRequest,
    x_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    user_id = _resolve_user_id(x_user_id, authorization)
    detail = _load_meeting_detail_sync(meeting_id, user_id)
    resolved_id = detail["meeting"]["id"]
    new_name = payload.name.strip()

    if supabase_store.client:
        supabase_store.client.table("transcript_segments").update(
            {"speaker_name": new_name}
        ).eq("meeting_id", resolved_id).eq("speaker_label", speaker_id).execute()

    for seg in LOCAL_DB["segments"].get(resolved_id, []):
        if seg.get("speaker_label") == speaker_id:
            seg["speaker_name"] = new_name
            seg["speaker"] = new_name
    local_store.save()
    return {"status": "updated", "speaker_id": speaker_id, "name": new_name}


@router.patch("/meetings/{meeting_id}/speakers")
def rename_speaker(
    meeting_id: str,
    payload: SpeakerRenameRequest,
    x_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    user_id = _resolve_user_id(x_user_id, authorization)
    detail = _load_meeting_detail_sync(meeting_id, user_id)
    resolved_id = detail["meeting"]["id"]

    if supabase_store.client:
        supabase_store.client.table("transcript_segments").update(
            {"speaker_name": payload.new_name}
        ).eq("meeting_id", resolved_id).eq("speaker_label", payload.speaker_label).execute()

    for seg in LOCAL_DB["segments"].get(resolved_id, []):
        if seg.get("speaker_label") == payload.speaker_label:
            seg["speaker_name"] = payload.new_name
            seg["speaker"] = payload.new_name
    local_store.save()
    return {
        "status": "updated",
        "speaker_label": payload.speaker_label,
        "new_name": payload.new_name,
    }


# ==============================================================================
# AI SUMMARY ROUTES
# ==============================================================================


@router.get("/summaries/{meeting_id}")
def get_meeting_summary(
    meeting_id: str,
    x_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    user_id = _resolve_user_id(x_user_id, authorization)
    detail = _load_meeting_detail_sync(meeting_id, user_id)
    m = detail["meeting"]
    return {
        "meeting_id": m["id"],
        "title": m.get("title"),
        "short_summary": m.get("short_summary", ""),
        "overview": m.get("overview", ""),
        "detailed_summary": m.get("detailed_summary", ""),
        "key_points": m.get("key_points", []),
        "decisions": m.get("decisions", []),
        "topics": m.get("topics", []),
        "highlights": m.get("highlights", []),
    }


@router.post("/summaries/{meeting_id}/generate")
def regenerate_meeting_summary(
    meeting_id: str,
    options: Dict[str, Any] = Body(default={}),
    x_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    user_id = _resolve_user_id(x_user_id, authorization)
    detail = _load_meeting_detail_sync(meeting_id, user_id)
    resolved_id = detail["meeting"]["id"]
    m = detail["meeting"]

    insights = gemini_service.summarize_and_extract(
        detail["segments"], title=m.get("title", "Meeting")
    )
    updates = {
        "short_summary": insights.get("short_summary", ""),
        "detailed_summary": insights.get("detailed_summary", ""),
        "key_points": insights.get("key_points", []),
    }
    if supabase_store.client:
        supabase_store.client.table("meetings").update(updates).eq("id", resolved_id).execute()

    if resolved_id in LOCAL_DB["meetings"]:
        LOCAL_DB["meetings"][resolved_id].update(updates)
        local_store.save()

    refreshed = _load_meeting_detail_sync(resolved_id, user_id)["meeting"]
    return {
        "meeting_id": resolved_id,
        "title": refreshed.get("title"),
        "short_summary": refreshed.get("short_summary", ""),
        "overview": refreshed.get("overview", ""),
        "detailed_summary": refreshed.get("detailed_summary", ""),
        "key_points": refreshed.get("key_points", []),
        "decisions": refreshed.get("decisions", []),
        "topics": refreshed.get("topics", []),
        "highlights": refreshed.get("highlights", []),
    }


# ==============================================================================
# ACTION ITEMS ROUTES (Full CRUD + Toggle)
# ==============================================================================


@router.get("/action-items")
def list_action_items(
    meeting_id: Optional[str] = Query(default=None),
    x_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    user_id = _resolve_user_id(x_user_id, authorization)
    if supabase_store.client:
        q = supabase_store.client.table("action_items").select("*").eq("user_id", user_id)
        if meeting_id:
            q = q.eq("meeting_id", meeting_id)
        res = q.execute()
        items = [_normalize_action(a) for a in (res.data or [])]
        return {"items": items, "action_items": items}

    all_items: List[Dict[str, Any]] = []
    for mid, acts in LOCAL_DB["actions"].items():
        if meeting_id and mid != meeting_id:
            continue
        for a in acts:
            if a.get("user_id") == user_id:
                all_items.append(_normalize_action(a))
    return {"items": all_items, "action_items": all_items}


@router.post("/action-items")
def create_action_item(
    payload: ActionItemCreateRequest,
    x_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    user_id = _resolve_user_id(x_user_id, authorization)
    mid = payload.meeting_id or "general"
    task_text = (payload.title or payload.task or "").strip()
    if not task_text:
        raise HTTPException(status_code=400, detail="Action item title is required")

    item = _normalize_action(
        {
            "id": f"{mid}-act-{uuid.uuid4().hex[:8]}",
            "meeting_id": mid,
            "user_id": user_id,
            "title": task_text,
            "task": task_text,
            "description": payload.description or "",
            "assignee": payload.assignee or "Unassigned",
            "deadline": payload.deadline or "TBD",
            "priority": payload.priority or "medium",
            "completed": payload.completed,
        }
    )
    if supabase_store.client and mid != "general":
        supabase_store.client.table("action_items").insert(item).execute()

    LOCAL_DB["actions"].setdefault(mid, []).insert(0, item)
    local_store.save()
    return item


@router.patch("/action-items/{item_id}")
def update_action_item(
    item_id: str,
    payload: ActionItemUpdateRequest,
    x_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    user_id = _resolve_user_id(x_user_id, authorization)
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    if "title" in updates and "task" not in updates:
        updates["task"] = updates["title"]
    if "task" in updates and "title" not in updates:
        updates["title"] = updates["task"]

    for acts in LOCAL_DB["actions"].values():
        for idx, a in enumerate(acts):
            if a.get("id") == item_id and a.get("user_id") == user_id:
                acts[idx] = _normalize_action({**a, **updates})
                if supabase_store.client:
                    supabase_store.client.table("action_items").update(updates).eq("id", item_id).execute()
                local_store.save()
                return acts[idx]

    if supabase_store.client:
        res = (
            supabase_store.client.table("action_items")
            .update(updates)
            .eq("id", item_id)
            .eq("user_id", user_id)
            .execute()
        )
        if res.data:
            return _normalize_action(res.data[0])

    raise HTTPException(status_code=404, detail="Action item not found")


@router.patch("/action-items/{item_id}/toggle")
def toggle_action_item(
    item_id: str,
    x_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    user_id = _resolve_user_id(x_user_id, authorization)
    for acts in LOCAL_DB["actions"].values():
        for a in acts:
            if a["id"] == item_id and a.get("user_id") == user_id:
                a["completed"] = not a["completed"]
                if supabase_store.client:
                    supabase_store.client.table("action_items").update(
                        {"completed": a["completed"]}
                    ).eq("id", item_id).eq("user_id", user_id).execute()
                local_store.save()
                return _normalize_action(a)

    raise HTTPException(status_code=404, detail="Action item not found")


@router.delete("/action-items/{item_id}")
def delete_action_item(
    item_id: str,
    x_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    user_id = _resolve_user_id(x_user_id, authorization)
    removed = False
    for mid, acts in LOCAL_DB["actions"].items():
        new_acts = [a for a in acts if not (a.get("id") == item_id and a.get("user_id") == user_id)]
        if len(new_acts) != len(acts):
            LOCAL_DB["actions"][mid] = new_acts
            removed = True
            break

    if supabase_store.client:
        res = (
            supabase_store.client.table("action_items")
            .delete()
            .eq("id", item_id)
            .eq("user_id", user_id)
            .execute()
        )
        if res.data:
            removed = True

    if not removed:
        raise HTTPException(status_code=404, detail="Action item not found")

    local_store.save()
    return {"status": "deleted", "id": item_id}


# ==============================================================================
# CHATBOT ROUTES (Single Meeting & Workspace-Wide Grounded Q&A)
# ==============================================================================


def _normalize_chat_history(history: List[Dict[str, Any]]) -> List[Dict[str, str]]:
    out: List[Dict[str, str]] = []
    for item in history:
        content = item.get("content") or item.get("text") or ""
        if content:
            out.append({"role": item.get("role", "user"), "content": str(content)})
    return out


@router.post("/meetings/chat")
def meeting_chatbot(
    payload: ChatRequest,
    x_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    user_id = _resolve_user_id(x_user_id, authorization)
    if not payload.meeting_id:
        raise HTTPException(status_code=400, detail="meeting_id is required")
    detail = _load_meeting_detail_sync(payload.meeting_id, user_id)
    answer = gemini_service.chat_with_meeting(
        question=payload.question,
        segments=detail["segments"],
        summary=detail["meeting"].get("detailed_summary", ""),
        history=_normalize_chat_history(payload.history),
    )
    return {"answer": answer}


@router.post("/chatbot/ask")
def chatbot_ask_frontend(
    payload: ChatRequest,
    x_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    user_id = _resolve_user_id(x_user_id, authorization)
    norm_hist = _normalize_chat_history(payload.history)

    if payload.meeting_id:
        detail = _load_meeting_detail_sync(payload.meeting_id, user_id)
        segments = detail["segments"]
        summary = detail["meeting"].get("detailed_summary", "")
        ctx_key = f"{user_id}:{detail['meeting']['id']}"
    else:
        # Aggregate across all user meetings for workspace-wide Q&A
        all_segments: List[Dict[str, Any]] = []
        summaries: List[str] = []
        for mid, m in LOCAL_DB["meetings"].items():
            if m.get("user_id") != user_id:
                continue
            summaries.append(f"Meeting '{m.get('title')}': {m.get('detailed_summary') or m.get('short_summary', '')}")
            for s in LOCAL_DB["segments"].get(mid, [])[:40]:
                all_segments.append({**s, "speaker_name": f"[{m.get('title')}] {s.get('speaker_name') or 'Speaker'}"})
        segments = all_segments
        summary = "\n".join(summaries) if summaries else "No meetings recorded yet."
        ctx_key = f"{user_id}:workspace"

    answer = gemini_service.chat_with_meeting(
        question=payload.question,
        segments=segments,
        summary=summary,
        history=norm_hist,
    )

    now_str = datetime.now().strftime("%H:%M")
    hist_list = LOCAL_DB["chat_history"].setdefault(ctx_key, [])
    hist_list.append({"role": "user", "text": payload.question, "timestamp": now_str})
    hist_list.append({"role": "assistant", "text": answer, "timestamp": now_str})
    LOCAL_DB["chat_history"][ctx_key] = hist_list[-50:]
    local_store.save()

    return {"answer": answer, "response": answer}


@router.get("/chatbot/history")
def chatbot_get_history(
    meeting_id: Optional[str] = Query(default=None),
    x_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    user_id = _resolve_user_id(x_user_id, authorization)
    ctx_key = f"{user_id}:{meeting_id or 'workspace'}"
    return {"messages": LOCAL_DB["chat_history"].get(ctx_key, [])}


@router.delete("/chatbot/history")
def chatbot_clear_history(
    meeting_id: Optional[str] = Query(default=None),
    x_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    user_id = _resolve_user_id(x_user_id, authorization)
    ctx_key = f"{user_id}:{meeting_id or 'workspace'}"
    LOCAL_DB["chat_history"].pop(ctx_key, None)
    local_store.save()
    return {"status": "cleared"}


# ==============================================================================
# TRANSLATION ROUTES (Meeting-Level & Arbitrary Text Tamil <-> English)
# ==============================================================================


def _persist_translation_sync(
    meeting_id: str,
    user_id: str,
    translated_summary: str,
    target_language: str,
    t_segs: List[str],
    existing_segments: List[Dict[str, Any]],
) -> List[Dict[str, Any]]:
    updated_segments: List[Dict[str, Any]] = []
    for idx, seg in enumerate(existing_segments):
        translated_text = t_segs[idx] if idx < len(t_segs) else seg.get("translated_text")
        updated_seg = {**seg, "translated_text": translated_text}
        updated_segments.append(updated_seg)

        if supabase_store.client and seg.get("id") is not None and idx < len(t_segs):
            supabase_store.client.table("transcript_segments").update(
                {"translated_text": translated_text}
            ).eq("id", seg["id"]).eq("meeting_id", meeting_id).execute()

    if supabase_store.client:
        supabase_store.client.table("meetings").update(
            {
                "translated_summary": translated_summary,
                "translated_language": target_language,
            }
        ).eq("id", meeting_id).eq("user_id", user_id).execute()

    if meeting_id in LOCAL_DB["meetings"] and LOCAL_DB["meetings"][meeting_id].get("user_id") == user_id:
        LOCAL_DB["meetings"][meeting_id]["translated_summary"] = translated_summary
        LOCAL_DB["meetings"][meeting_id]["translated_language"] = target_language
        LOCAL_DB["segments"][meeting_id] = updated_segments
        local_store.save()

    return updated_segments


@router.post("/meetings/translate")
def translate_meeting_content(
    payload: TranslateRequest,
    x_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    user_id = _resolve_user_id(x_user_id, authorization)
    detail = _load_meeting_detail_sync(payload.meeting_id, user_id)
    resolved_id = detail["meeting"]["id"]
    translated = gemini_service.translate_meeting(
        summary=detail["meeting"].get("detailed_summary", ""),
        segments=detail["segments"],
        target_language=payload.target_language,
    )
    t_segs = translated.get("translated_segments", [])
    translated_summary = translated.get("translated_summary", "")

    persisted_segments = _persist_translation_sync(
        meeting_id=resolved_id,
        user_id=user_id,
        translated_summary=translated_summary,
        target_language=payload.target_language,
        t_segs=t_segs,
        existing_segments=detail["segments"],
    )

    return {
        "translated_summary": translated_summary,
        "translated_language": payload.target_language,
        "segments": persisted_segments,
    }


@router.post("/translation/meetings/{meeting_id}")
def translate_meeting_frontend(
    meeting_id: str,
    payload: Dict[str, Any] = Body(...),
    x_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    target_lang = payload.get("target_language", "ta")
    return translate_meeting_content(
        TranslateRequest(meeting_id=meeting_id, target_language=target_lang),
        x_user_id=x_user_id,
        authorization=authorization,
    )


@router.post("/translation/translate")
def translate_text_frontend(payload: TextTranslateRequest):
    lines = [line for line in payload.text.splitlines()]
    fake_segments = [{"text": line} for line in lines]
    result = gemini_service.translate_meeting(
        summary=payload.text if payload.mode == "summary" else "",
        segments=[] if payload.mode == "summary" else fake_segments,
        target_language=payload.target_language,
    )
    if payload.mode == "summary":
        translated_text = result.get("translated_summary", "")
    else:
        translated_text = "\n".join(result.get("translated_segments", []))
    return {
        "translated_text": translated_text,
        "text": translated_text,
        "target_language": payload.target_language,
    }


# ==============================================================================
# REPORTS & EXPORT ROUTES (PDF, DOCX, TXT + Preview)
# ==============================================================================


@router.get("/reports/{meeting_id}/preview")
def get_report_preview(
    meeting_id: str,
    x_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    user_id = _resolve_user_id(x_user_id, authorization)
    detail = _load_meeting_detail_sync(meeting_id, user_id)
    m = detail["meeting"]
    return {
        "meeting_id": m["id"],
        "title": m.get("title"),
        "date": m.get("date"),
        "duration_seconds": m.get("duration_seconds", 0),
        "participants": m.get("participants", []),
        "summary": m.get("detailed_summary") or m.get("short_summary", ""),
        "decisions": m.get("decisions", []),
        "action_items": detail["action_items"],
    }


@router.post("/reports/generate")
def generate_report_frontend(
    payload: ReportGenerateRequest,
    x_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    return export_meeting_report(
        meeting_id=payload.meeting_id,
        fmt=payload.format,
        x_user_id=x_user_id,
        authorization=authorization,
    )


@router.get("/meetings/{meeting_id}/export/{fmt}")
def export_meeting_report(
    meeting_id: str,
    fmt: str,
    x_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    user_id = _resolve_user_id(x_user_id, authorization)
    detail = _load_meeting_detail_sync(meeting_id, user_id)
    meeting = detail["meeting"]
    segments = detail["segments"]
    actions = detail["action_items"]
    safe_title = "".join(c if c.isalnum() else "_" for c in meeting.get("title", "meeting"))

    normalized_fmt = fmt.lower()
    if normalized_fmt == "pdf":
        content = report_service.generate_pdf(meeting, segments, actions)
        return Response(
            content=content,
            media_type="application/pdf",
            headers={"Content-Disposition": f'attachment; filename="{safe_title}.pdf"'},
        )
    if normalized_fmt == "docx":
        content = report_service.generate_docx(meeting, segments, actions)
        return Response(
            content=content,
            media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            headers={"Content-Disposition": f'attachment; filename="{safe_title}.docx"'},
        )
    if normalized_fmt == "txt":
        content = report_service.generate_txt(meeting, segments, actions)
        return Response(
            content=content,
            media_type="text/plain; charset=utf-8",
            headers={"Content-Disposition": f'attachment; filename="{safe_title}.txt"'},
        )
    raise HTTPException(
        status_code=400, detail="Unsupported export format. Choose pdf, docx, or txt."
    )


# ==============================================================================
# ANALYTICS ROUTES
# ==============================================================================


@router.get("/analytics/overview")
def get_analytics_overview(
    range: str = Query(default="30d"),
    x_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    user_id = _resolve_user_id(x_user_id, authorization)
    user_meetings = [m for m in LOCAL_DB["meetings"].values() if m.get("user_id") == user_id]
    total_meetings = len(user_meetings)
    total_seconds = sum(float(m.get("duration_seconds") or 0.0) for m in user_meetings)
    total_hours = round(total_seconds / 3600.0, 2)
    total_transcripts = sum(
        1 for m in user_meetings if len(LOCAL_DB["segments"].get(m["id"], [])) > 0
    )

    user_actions: List[Dict[str, Any]] = []
    for acts in LOCAL_DB["actions"].values():
        for a in acts:
            if a.get("user_id") == user_id:
                user_actions.append(a)
    pending_actions = sum(1 for a in user_actions if not a.get("completed"))
    completed_actions = sum(1 for a in user_actions if a.get("completed"))
    completion_rate = (
        round((completed_actions / len(user_actions)) * 100, 1) if user_actions else 0
    )

    # Group activity series by date
    by_day: Dict[str, Dict[str, Any]] = {}
    for m in sorted(user_meetings, key=lambda x: x.get("created_at", "")):
        day = str(m.get("created_at", ""))[:10] or "Today"
        entry = by_day.setdefault(day, {"label": day, "date": day, "meetings": 0, "hours": 0.0})
        entry["meetings"] += 1
        entry["hours"] = round(entry["hours"] + float(m.get("duration_seconds") or 0) / 3600.0, 2)

    insights = []
    if total_meetings > 0:
        insights.append(f"Processed {total_meetings} meeting(s) totaling {total_hours} recording hours.")
    if user_actions:
        insights.append(f"{completion_rate}% of extracted action items are completed ({completed_actions}/{len(user_actions)}).")

    return {
        "total_meetings": total_meetings,
        "total_recording_hours": total_hours,
        "total_transcripts": total_transcripts,
        "pending_action_items": pending_actions,
        "meeting_frequency": round(total_meetings / 4.0, 1) if total_meetings else 0,
        "action_completion_rate": completion_rate,
        "activity_series": list(by_day.values()),
        "productivity_insights": insights,
    }


@router.get("/analytics/speakers")
def get_analytics_speakers(
    range: str = Query(default="30d"),
    x_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    user_id = _resolve_user_id(x_user_id, authorization)
    speaker_secs: Dict[str, float] = {}
    for mid, m in LOCAL_DB["meetings"].items():
        if m.get("user_id") != user_id:
            continue
        for s in LOCAL_DB["segments"].get(mid, []):
            spk = s.get("speaker_name") or s.get("speaker_label") or "Speaker 1"
            dur = max(0.2, float(s.get("end_time", 0.0)) - float(s.get("start_time", 0.0)))
            speaker_secs[spk] = round(speaker_secs.get(spk, 0.0) + dur, 2)

    total = sum(speaker_secs.values()) or 1.0
    speakers = [
        {
            "name": spk,
            "speaker": spk,
            "seconds": sec,
            "minutes": round(sec / 60.0, 1),
            "percentage": round((sec / total) * 100, 1),
        }
        for spk, sec in sorted(speaker_secs.items(), key=lambda x: x[1], reverse=True)
    ]
    return {"speakers": speakers}


# ==============================================================================
# KNOWLEDGE BASE ROUTES (GET + POST)
# ==============================================================================


def _execute_kb_search(query: str, user_id: str, limit: int = 20, filter_type: str = "all") -> List[Dict[str, Any]]:
    q = query.strip()
    q_lower = q.lower()
    matches: List[Dict[str, Any]] = []

    for mid, meeting in LOCAL_DB["meetings"].items():
        if meeting.get("user_id") != user_id:
            continue
        segs = LOCAL_DB["segments"].get(mid, [])
        hit_segments = [s for s in segs if q_lower and q_lower in (s.get("text") or "").lower()]
        summary_text = f"{meeting.get('title', '')} {meeting.get('short_summary', '')} {meeting.get('detailed_summary', '')}"
        summary_hit = (not q_lower) or (q_lower in summary_text.lower())

        if filter_type == "discussions" and q_lower and not hit_segments:
            continue
        if filter_type == "summaries" and q_lower and not summary_hit:
            continue

        if not q_lower or hit_segments or summary_hit:
            excerpt = (
                hit_segments[0].get("text")
                if hit_segments
                else (meeting.get("short_summary") or meeting.get("detailed_summary") or "")
            )
            matches.append(
                {
                    "id": mid,
                    "meeting_id": mid,
                    "title": meeting.get("title"),
                    "date": meeting.get("created_at"),
                    "created_at": meeting.get("created_at"),
                    "short_summary": meeting.get("short_summary"),
                    "summary": meeting.get("short_summary"),
                    "excerpt": excerpt,
                    "matching_segments": hit_segments[:3],
                }
            )
            if len(matches) >= limit:
                break
    return matches


@router.get("/knowledge-base/search")
def search_knowledge_base_get(
    q: str = Query(default=""),
    filter: str = Query(default="all"),
    x_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    user_id = _resolve_user_id(x_user_id, authorization)
    return {"results": _execute_kb_search(q, user_id, filter_type=filter)}


@router.post("/knowledge-base/search")
def search_knowledge_base_post(
    payload: KnowledgeSearchRequest,
    x_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    user_id = _resolve_user_id(x_user_id, authorization)
    return {"results": _execute_kb_search(payload.query, user_id, limit=payload.limit)}


@router.get("/knowledge-base/related/{meeting_id}")
def get_related_meetings(
    meeting_id: str,
    x_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    user_id = _resolve_user_id(x_user_id, authorization)
    related = [
        {
            "id": mid,
            "title": m.get("title"),
            "date": m.get("created_at"),
            "summary": m.get("short_summary", ""),
        }
        for mid, m in LOCAL_DB["meetings"].items()
        if m.get("user_id") == user_id and mid != meeting_id
    ]
    return {"results": related[:5]}


# ==============================================================================
# CALENDAR ROUTES (Both /calendar and /calendar/events)
# ==============================================================================


@router.get("/calendar")
@router.get("/calendar/events")
def get_scheduled_meetings(
    view: Optional[str] = Query(default=None),
    x_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    user_id = _resolve_user_id(x_user_id, authorization)
    if supabase_store.client:
        res = (
            supabase_store.client.table("scheduled_meetings")
            .select("*")
            .eq("user_id", user_id)
            .execute()
        )
        if res.data is not None:
            return {"events": res.data}
    items = [s for s in LOCAL_DB["schedules"] if s.get("user_id") == user_id]
    return {"events": items}


@router.post("/calendar")
@router.post("/calendar/events")
def create_scheduled_meeting(
    payload: ScheduleCreateRequest,
    x_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    user_id = _resolve_user_id(x_user_id, authorization)
    sched_str = payload.scheduled_at or f"{payload.date or ''}T{payload.time or '10:00'}"
    event = {
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "title": payload.title,
        "agenda": payload.agenda or "",
        "date": payload.date or sched_str[:10],
        "time": payload.time or "10:00",
        "reminder": payload.reminder or "10m before",
        "scheduled_at": sched_str,
        "duration_minutes": payload.duration_minutes,
        "participants": payload.participants,
    }
    if supabase_store.client:
        supabase_store.client.table("scheduled_meetings").insert(event).execute()
    LOCAL_DB["schedules"].append(event)
    local_store.save()
    return event


@router.delete("/calendar/events/{event_id}")
def delete_scheduled_meeting(
    event_id: str,
    x_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    user_id = _resolve_user_id(x_user_id, authorization)
    before = len(LOCAL_DB["schedules"])
    LOCAL_DB["schedules"] = [
        s for s in LOCAL_DB["schedules"] if not (s.get("id") == event_id and s.get("user_id") == user_id)
    ]
    if len(LOCAL_DB["schedules"]) == before:
        raise HTTPException(status_code=404, detail="Event not found")
    local_store.save()
    return {"status": "deleted", "id": event_id}


# ==============================================================================
# REAL-TIME WEBSOCKET STREAMING TRANSCRIPTION
# ==============================================================================


async def _handle_live_transcribe_ws(
    websocket: WebSocket,
    language: str = "auto",
) -> None:
    await websocket.accept()
    session_dir = os.path.join(TEMP_AUDIO_ROOT, f"live_{uuid.uuid4()}")
    os.makedirs(session_dir, exist_ok=True)
    chunk_index = 0
    try:
        while True:
            message = await websocket.receive()
            if message["type"] == "websocket.disconnect":
                break
            audio_bytes = message.get("bytes")
            if not audio_bytes:
                txt_msg = message.get("text")
                if txt_msg:
                    await websocket.send_json(
                        {
                            "chunk": chunk_index,
                            "speaker": "System",
                            "text": txt_msg,
                            "timestamp": datetime.now().strftime("%H:%M:%S"),
                        }
                    )
                continue

            chunk_index += 1
            chunk_path = os.path.join(session_dir, f"chunk_{chunk_index}.webm")
            try:
                with open(chunk_path, "wb") as f:
                    f.write(audio_bytes)
                text = await asyncio.to_thread(
                    whisper_service.transcribe_chunk, chunk_path, language=language
                )
                if text:
                    await websocket.send_json(
                        {
                            "chunk": chunk_index,
                            "speaker": "Live Speaker",
                            "language": language,
                            "text": text,
                            "timestamp": datetime.now().strftime("%H:%M:%S"),
                        }
                    )
            except Exception as exc:
                await websocket.send_json(
                    {"chunk": chunk_index, "error": f"Transcription error: {str(exc)}"}
                )
            finally:
                if os.path.exists(chunk_path):
                    os.remove(chunk_path)
    except WebSocketDisconnect:
        pass
    finally:
        shutil.rmtree(session_dir, ignore_errors=True)


@router.websocket("/ws/live-transcribe")
async def websocket_live_transcribe(
    websocket: WebSocket,
    language: str = "auto",
    x_user_id: Optional[str] = None,
):
    await _handle_live_transcribe_ws(websocket, language=language)