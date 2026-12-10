from typing import Any, Optional
from supabase import Client, create_client
from app.config import settings

AUDIO_CONTENT_TYPES = {
    "wav": "audio/wav",
    "mp3": "audio/mpeg",
    "m4a": "audio/mp4",
    "mp4": "audio/mp4",
    "ogg": "audio/ogg",
    "webm": "audio/webm",
    "aac": "audio/aac",
    "flac": "audio/flac",
}


class SupabaseStore:
    def __init__(
        self,
        supabase_url: Optional[str] = None,
        service_role_key: Optional[str] = None,
        bucket_name: Optional[str] = None,
    ):
        self._client: Optional[Client] = None
        self._url = supabase_url if supabase_url is not None else getattr(settings, "SUPABASE_URL", None)
        self._key = (
            service_role_key
            if service_role_key is not None
            else getattr(settings, "SUPABASE_SERVICE_ROLE_KEY", None)
        )
        self._bucket = (
            bucket_name
            if bucket_name is not None
            else getattr(settings, "SUPABASE_STORAGE_BUCKET", "meeting-audio")
        )

    @property
    def client(self) -> Optional[Client]:
        if self._client is None and self._url and self._key:
            self._client = create_client(self._url, self._key)
        return self._client

    @staticmethod
    def _clean_segment(value: str) -> str:
        return value.strip().strip("/").replace("..", "")

    @staticmethod
    def _normalize_ext(ext: str) -> str:
        cleaned = (ext or "wav").strip().lstrip(".").lower()
        return cleaned or "wav"

    def upload_private_audio(
        self,
        user_id: str,
        meeting_id: str,
        file_bytes: bytes,
        ext: str = "wav",
    ) -> str:
        safe_user = self._clean_segment(user_id)
        safe_meeting = self._clean_segment(meeting_id)
        safe_ext = self._normalize_ext(ext)
        storage_path = f"{safe_user}/{safe_meeting}.{safe_ext}"

        if not self.client:
            return f"local://{storage_path}"

        content_type = AUDIO_CONTENT_TYPES.get(safe_ext, "application/octet-stream")
        self.client.storage.from_(self._bucket).upload(
            path=storage_path,
            file=file_bytes,
            file_options={"content-type": content_type, "upsert": "true"},
        )
        return storage_path

    def get_signed_audio_url(
        self,
        storage_path: Optional[str],
        expires_in: int = 3600,
    ) -> Optional[str]:
        if not self.client or not storage_path or storage_path.startswith("local://"):
            return None

        clean_path = storage_path.strip().lstrip("/")
        res: Any = self.client.storage.from_(self._bucket).create_signed_url(
            clean_path, expires_in
        )
        if isinstance(res, dict):
            return res.get("signedURL") or res.get("signedUrl") or res.get("signed_url")
        return getattr(res, "signed_url", None) or getattr(res, "signedURL", None)

    def delete_private_audio(self, storage_path: Optional[str]) -> None:
        if not self.client or not storage_path or storage_path.startswith("local://"):
            return

        clean_path = storage_path.strip().lstrip("/")
        self.client.storage.from_(self._bucket).remove([clean_path])


supabase_store = SupabaseStore()