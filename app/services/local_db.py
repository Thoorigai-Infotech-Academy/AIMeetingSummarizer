import json
import os
from pathlib import Path
from threading import Lock
from typing import Any, Dict

from app.config import settings


class LocalJsonStore:
    """Thread-safe JSON persistence so meetings, segments, action items, chat, and calendar survive restarts."""

    def __init__(self, storage_root: str | None = None) -> None:
        self.root = Path(storage_root or settings.STORAGE_ROOT)
        self.root.mkdir(parents=True, exist_ok=True)
        (self.root / "audio").mkdir(parents=True, exist_ok=True)
        self.db_file = self.root / "meetmind_db.json"
        self._lock = Lock()
        self.data: Dict[str, Any] = self._load()

    def _default_state(self) -> Dict[str, Any]:
        return {
            "users": {},
            "meetings": {},
            "segments": {},
            "actions": {},
            "schedules": [],
            "chat_history": {},
        }

    def _load(self) -> Dict[str, Any]:
        if not self.db_file.exists():
            return self._default_state()
        try:
            raw = json.loads(self.db_file.read_text(encoding="utf-8"))
            base = self._default_state()
            base.update(raw)
            return base
        except Exception:
            return self._default_state()

    def save(self) -> None:
        with self._lock:
            tmp_file = self.db_file.with_suffix(".tmp")
            tmp_file.write_text(
                json.dumps(self.data, ensure_ascii=False, indent=2),
                encoding="utf-8",
            )
            os.replace(tmp_file, self.db_file)


local_store = LocalJsonStore()
