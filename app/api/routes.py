import asyncio
import os
import shutil
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from fastapi import (
    APIRouter,
    File,
    Form,
    Header,
    HTTPException,
    UploadFile,
    WebSocket,
    WebSocketDisconnect,
)
from fastapi.responses import Response

from app.models.schemas import (
    ChatRequest,
    KnowledgeSearchRequest,
    ScheduleCreateRequest,
    SpeakerRenameRequest,
    TranslateRequest,
)
from app.services.audio_processor import AudioEnhancementService
from app.services.diarization_service import diarization_service
from app.services.gemini_service import gemini_service
from app.services.report_service import ReportExportService
from app.services.supabase_service import supabase_store
from app.services.whisper_service import whisper_service

router = APIRouter()

audio_service = AudioEnhancementService()
report_service = ReportExportService()
TEMP_AUDIO_ROOT = os.path.abspath("temp_audio")
MAX_UPLOAD_BYTES = 200 * 1024 * 1024  # 200 MB

LOCAL_DB: Dict[str, Any] = {
    "meetings": {},
    "segments": {},
    "actions": {},
    "schedules": [],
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
        {"speaker": k, "seconds": v, "percentage": round((v / total_talk) * 100, 1)}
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


def _load_meeting_detail_sync(meeting_id: str, user_id: str) -> Dict[str, Any]:
    if supabase_store.client:
        res = (
            supabase_store.client.table("meetings")
            .select("*")
            .eq("id", meeting_id)
            .eq("user_id", user_id)
            .execute()
        )
        if res.data:
            m = res.data[0]
            segs = (
                supabase_store.client.table("transcript_segments")
                .select("*")
                .eq("meeting_id", meeting_id)
                .order("start_time")
                .execute()
                .data
            )
            acts = (
                supabase_store.client.table("action_items")
                .select("*")
                .eq("meeting_id", meeting_id)
                .execute()
                .data
            )
            signed_url = supabase_store.get_signed_audio_url(m.get("audio_storage_path", ""))
            return {
                "meeting": m,
                "segments": segs or [],
                "action_items": acts or [],
                "audio_url": signed_url,
            }

    meeting = LOCAL_DB["meetings"].get(meeting_id)
    if not meeting or meeting.get("user_id") != user_id:
        raise HTTPException(status_code=404, detail="Meeting not found")
    return {
        "meeting": meeting,
        "segments": LOCAL_DB["segments"].get(meeting_id, []),
        "action_items": LOCAL_DB["actions"].get(meeting_id, []),
        "audio_url": None,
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


@router.post("/meetings/process")
async def process_meeting_audio(
    file: UploadFile = File(...),
    title: str = Form("Team Sync Meeting"),
    language: str = Form("auto"),
    denoise: bool = Form(True),
    x_user_id: str = Header(default="demo-user"),
):
    """
    End-to-end pipeline:
    Audio Enhancement -> Faster-Whisper Multilingual ASR -> Pyannote Speaker Diarization
    -> Gemini Summarization & Action Items -> Supabase Private Storage & DB.
    """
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

        with open(enhanced_file, "rb") as f_clean:
            clean_bytes = f_clean.read()
        storage_path = await asyncio.to_thread(
            supabase_store.upload_private_audio,
            x_user_id,
            meeting_id,
            clean_bytes,
            "wav",
        )

        actions = [
            {
                "id": f"{meeting_id}-act-{idx}",
                "meeting_id": meeting_id,
                "user_id": x_user_id,
                "task": item.get("task", ""),
                "assignee": item.get("assignee", "Team"),
                "deadline": item.get("deadline", "TBD"),
                "priority": item.get("priority", "Medium"),
                "completed": False,
            }
            for idx, item in enumerate(ai_insights.get("action_items", []))
        ]

        analytics = _compute_analytics(
            diarized_segments, float(audio_meta.get("duration_seconds", 0.0)), actions
        )

        meeting_record = {
            "id": meeting_id,
            "user_id": x_user_id,
            "title": title,
            "language": asr_result.get("detected_language") or language,
            "duration_seconds": audio_meta.get("duration_seconds", 0.0),
            "audio_storage_path": storage_path,
            "audio_enhanced": denoise,
            "status": "completed",
            "short_summary": ai_insights.get("short_summary", ""),
            "detailed_summary": ai_insights.get("detailed_summary", ""),
            "key_points": ai_insights.get("key_points", []),
            "analytics": analytics,
            "created_at": datetime.now(timezone.utc).isoformat(),
        }

        await asyncio.to_thread(_persist_meeting_sync, meeting_record, diarized_segments, actions)

        return {
            "meeting": meeting_record,
            "segments": diarized_segments,
            "action_items": actions,
        }
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Processing failed: {str(exc)}") from exc
    finally:
        shutil.rmtree(temp_dir, ignore_errors=True)


@router.get("/meetings")
def list_meetings(x_user_id: str = Header(default="demo-user")):
    if supabase_store.client:
        res = (
            supabase_store.client.table("meetings")
            .select("*")
            .eq("user_id", x_user_id)
            .order("created_at", desc=True)
            .execute()
        )
        if res.data is not None:
            return {"meetings": res.data}
    user_meetings = [m for m in LOCAL_DB["meetings"].values() if m.get("user_id") == x_user_id]
    return {"meetings": sorted(user_meetings, key=lambda x: x["created_at"], reverse=True)}


@router.get("/meetings/{meeting_id}")
def get_meeting_detail(meeting_id: str, x_user_id: str = Header(default="demo-user")):
    return _load_meeting_detail_sync(meeting_id, x_user_id)


@router.delete("/meetings/{meeting_id}")
def delete_meeting(meeting_id: str, x_user_id: str = Header(default="demo-user")):
    found_in_supabase = False
    if supabase_store.client:
        meeting_result = (
            supabase_store.client.table("meetings")
            .select("audio_storage_path")
            .eq("id", meeting_id)
            .eq("user_id", x_user_id)
            .execute()
        )
        if meeting_result.data:
            found_in_supabase = True
            audio_storage_path = meeting_result.data[0].get("audio_storage_path")
            supabase_store.client.table("action_items").delete().eq("meeting_id", meeting_id).execute()
            supabase_store.client.table("transcript_segments").delete().eq("meeting_id", meeting_id).execute()
            supabase_store.client.table("meetings").delete().eq("id", meeting_id).eq("user_id", x_user_id).execute()

            if audio_storage_path and not audio_storage_path.startswith("local://"):
                supabase_store.delete_private_audio(audio_storage_path)

    meeting = LOCAL_DB["meetings"].get(meeting_id)
    found_in_local = bool(meeting and meeting.get("user_id") == x_user_id)
    if found_in_local:
        LOCAL_DB["meetings"].pop(meeting_id, None)
        LOCAL_DB["segments"].pop(meeting_id, None)
        LOCAL_DB["actions"].pop(meeting_id, None)

    if not found_in_supabase and not found_in_local:
        raise HTTPException(status_code=404, detail="Meeting not found")

    return {"status": "deleted", "meeting_id": meeting_id}


@router.patch("/meetings/{meeting_id}/speakers")
def rename_speaker(
    meeting_id: str,
    payload: SpeakerRenameRequest,
    x_user_id: str = Header(default="demo-user"),
):
    """Module 05: Rename auto-detected SPEAKER_00 labels to real attendee names."""
    _load_meeting_detail_sync(meeting_id, x_user_id)

    if supabase_store.client:
        supabase_store.client.table("transcript_segments").update(
            {"speaker_name": payload.new_name}
        ).eq("meeting_id", meeting_id).eq("speaker_label", payload.speaker_label).execute()

    for seg in LOCAL_DB["segments"].get(meeting_id, []):
        if seg.get("speaker_label") == payload.speaker_label:
            seg["speaker_name"] = payload.new_name
    return {
        "status": "updated",
        "speaker_label": payload.speaker_label,
        "new_name": payload.new_name,
    }


@router.patch("/action-items/{item_id}/toggle")
def toggle_action_item(item_id: str, x_user_id: str = Header(default="demo-user")):
    for acts in LOCAL_DB["actions"].values():
        for a in acts:
            if a["id"] == item_id:
                if a.get("user_id") != x_user_id:
                    raise HTTPException(status_code=404, detail="Action item not found")
                a["completed"] = not a["completed"]
                if supabase_store.client:
                    supabase_store.client.table("action_items").update(
                        {"completed": a["completed"]}
                    ).eq("id", item_id).eq("user_id", x_user_id).execute()
                return a

    if supabase_store.client:
        res = (
            supabase_store.client.table("action_items")
            .select("*")
            .eq("id", item_id)
            .eq("user_id", x_user_id)
            .execute()
        )
        if res.data:
            row = res.data[0]
            new_state = not bool(row.get("completed", False))
            updated = (
                supabase_store.client.table("action_items")
                .update({"completed": new_state})
                .eq("id", item_id)
                .eq("user_id", x_user_id)
                .execute()
            )
            return updated.data[0] if updated.data else {**row, "completed": new_state}

    raise HTTPException(status_code=404, detail="Action item not found")


@router.post("/meetings/chat")
def meeting_chatbot(payload: ChatRequest, x_user_id: str = Header(default="demo-user")):
    """Module 08: Meeting Chatbot grounded in transcript & summary."""
    detail = _load_meeting_detail_sync(payload.meeting_id, x_user_id)
    answer = gemini_service.chat_with_meeting(
        question=payload.question,
        segments=detail["segments"],
        summary=detail["meeting"].get("detailed_summary", ""),
        history=payload.history,
    )
    return {"answer": answer}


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

    return updated_segments


@router.post("/meetings/translate")
def translate_meeting_content(
    payload: TranslateRequest, x_user_id: str = Header(default="demo-user")
):
    """Module 09: Bidirectional Tamil <-> English translation."""
    detail = _load_meeting_detail_sync(payload.meeting_id, x_user_id)
    translated = gemini_service.translate_meeting(
        summary=detail["meeting"].get("detailed_summary", ""),
        segments=detail["segments"],
        target_language=payload.target_language,
    )
    t_segs = translated.get("translated_segments", [])
    translated_summary = translated.get("translated_summary", "")

    persisted_segments = _persist_translation_sync(
        meeting_id=payload.meeting_id,
        user_id=x_user_id,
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


@router.get("/meetings/{meeting_id}/export/{fmt}")
def export_meeting_report(
    meeting_id: str, fmt: str, x_user_id: str = Header(default="demo-user")
):
    """Module 11: Export PDF, DOCX, or TXT report."""
    detail = _load_meeting_detail_sync(meeting_id, x_user_id)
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


@router.post("/knowledge-base/search")
def search_knowledge_base(
    payload: KnowledgeSearchRequest, x_user_id: str = Header(default="demo-user")
):
    """Module 12: Cross-meeting knowledge base search."""
    q = payload.query.strip()
    if not q:
        return {"results": []}
    q_lower = q.lower()
    pattern = f"%{q}%"

    if supabase_store.client:
        user_meetings_res = (
            supabase_store.client.table("meetings")
            .select("id, title, created_at, short_summary, detailed_summary")
            .eq("user_id", x_user_id)
            .execute()
        )
        user_meetings = {
            m["id"]: m for m in (user_meetings_res.data or []) if m.get("id")
        }
        if not user_meetings:
            return {"results": []}

        meeting_ids = list(user_meetings.keys())
        seg_hits_res = (
            supabase_store.client.table("transcript_segments")
            .select("*")
            .in_("meeting_id", meeting_ids)
            .ilike("text", pattern)
            .execute()
        )
        hits_by_meeting: Dict[str, List[Dict[str, Any]]] = {}
        for seg in seg_hits_res.data or []:
            mid = seg.get("meeting_id")
            if mid:
                hits_by_meeting.setdefault(mid, []).append(seg)

        results = []
        for mid, meeting in user_meetings.items():
            summary_hit = (
                q_lower in (meeting.get("detailed_summary") or "").lower()
                or q_lower in (meeting.get("short_summary") or "").lower()
                or q_lower in (meeting.get("title") or "").lower()
            )
            seg_hits = hits_by_meeting.get(mid, [])
            if summary_hit or seg_hits:
                results.append({
                    "meeting_id": mid,
                    "title": meeting.get("title"),
                    "created_at": meeting.get("created_at"),
                    "short_summary": meeting.get("short_summary"),
                    "matching_segments": seg_hits[:3],
                })
                if len(results) >= payload.limit:
                    break
        return {"results": results}

    matches = []
    for mid, meeting in LOCAL_DB["meetings"].items():
        if meeting.get("user_id") != x_user_id:
            continue
        segs = LOCAL_DB["segments"].get(mid, [])
        hit_segments = [s for s in segs if q_lower in (s.get("text") or "").lower()]
        summary_hit = (
            q_lower in (meeting.get("detailed_summary") or "").lower()
            or q_lower in (meeting.get("short_summary") or "").lower()
            or q_lower in (meeting.get("title") or "").lower()
        )
        if hit_segments or summary_hit:
            matches.append({
                "meeting_id": mid,
                "title": meeting.get("title"),
                "created_at": meeting.get("created_at"),
                "short_summary": meeting.get("short_summary"),
                "matching_segments": hit_segments[:3],
            })
            if len(matches) >= payload.limit:
                break
    return {"results": matches}


@router.get("/calendar")
def get_scheduled_meetings(x_user_id: str = Header(default="demo-user")):
    """Module 13: Calendar & Reminders."""
    if supabase_store.client:
        res = (
            supabase_store.client.table("scheduled_meetings")
            .select("*")
            .eq("user_id", x_user_id)
            .execute()
        )
        if res.data is not None:
            return {"events": res.data}
    items = [s for s in LOCAL_DB["schedules"] if s.get("user_id") == x_user_id]
    return {"events": items}


@router.post("/calendar")
def create_scheduled_meeting(
    payload: ScheduleCreateRequest, x_user_id: str = Header(default="demo-user")
):
    event = {
        "id": str(uuid.uuid4()),
        "user_id": x_user_id,
        "title": payload.title,
        "agenda": payload.agenda,
        "scheduled_at": payload.scheduled_at,
        "duration_minutes": payload.duration_minutes,
        "participants": payload.participants,
    }
    if supabase_store.client:
        supabase_store.client.table("scheduled_meetings").insert(event).execute()
    LOCAL_DB["schedules"].append(event)
    return event


@router.websocket("/ws/live-transcribe")
async def websocket_live_transcribe(
    websocket: WebSocket,
    language: str = "auto",
    x_user_id: Optional[str] = None,
):
    """Module 03: Real-time streaming audio chunk transcription over WebSocket."""
    await websocket.accept()
    session_dir = os.path.join(TEMP_AUDIO_ROOT, f"live_{uuid.uuid4()}")
    os.makedirs(session_dir, exist_ok=True)
    chunk_index = 0
    try:
        while True:
            audio_bytes = await websocket.receive_bytes()
            chunk_index += 1
            chunk_path = os.path.join(session_dir, f"chunk_{chunk_index}.webm")
            try:
                with open(chunk_path, "wb") as f:
                    f.write(audio_bytes)
                text = await asyncio.to_thread(
                    whisper_service.transcribe_chunk, chunk_path, language=language
                )
                if text:
                    await websocket.send_json({"chunk": chunk_index, "text": text})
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