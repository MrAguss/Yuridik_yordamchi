import fcntl
import json
import os
import tempfile
import time
import uuid
from contextlib import contextmanager
from pathlib import Path
from threading import Lock

BASE_DIR = Path(__file__).resolve().parent.parent
RESOURCES_PATH = BASE_DIR / "data" / "admin_resources.json"
_LOCK = Lock()


def _parse_bool(val, default: bool = True) -> bool:
    if val is None:
        return default
    if isinstance(val, bool):
        return val
    if isinstance(val, str):
        return val.strip().lower() not in {"false", "0", "no", "off", ""}
    return bool(val)


def normalize_keywords(raw_keywords) -> list[str]:
    if raw_keywords is None:
        return []
    if isinstance(raw_keywords, str):
        return [k.strip() for k in raw_keywords.split(",") if k.strip()]
    if isinstance(raw_keywords, list):
        out = []
        for item in raw_keywords:
            if isinstance(item, str):
                s = item.strip()
                if s:
                    out.append(s)
            elif isinstance(item, (int, float)) and not isinstance(item, bool):
                s = str(item).strip()
                if s:
                    out.append(s)
        return out
    return []


def _ensure_file_unlocked():
    RESOURCES_PATH.parent.mkdir(parents=True, exist_ok=True)
    if not RESOURCES_PATH.exists():
        _write_all_unlocked([])


@contextmanager
def _locked_store():
    with _LOCK:
        RESOURCES_PATH.parent.mkdir(parents=True, exist_ok=True)
        lock_path = RESOURCES_PATH.with_suffix(".lock")
        with open(lock_path, "a+", encoding="utf-8") as lock_file:
            fcntl.flock(lock_file.fileno(), fcntl.LOCK_EX)
            try:
                yield
            finally:
                fcntl.flock(lock_file.fileno(), fcntl.LOCK_UN)


def _read_all_unlocked() -> list:
    _ensure_file_unlocked()
    try:
        data = json.loads(RESOURCES_PATH.read_text(encoding="utf-8"))
        if not isinstance(data, list):
            return []
        return data
    except Exception:
        return []


def _write_all_unlocked(items: list):
    RESOURCES_PATH.parent.mkdir(parents=True, exist_ok=True)
    payload = json.dumps(items, ensure_ascii=False, indent=2)
    fd, tmp_path = tempfile.mkstemp(
        dir=str(RESOURCES_PATH.parent),
        prefix=".tmp_resources_",
        suffix=".json",
    )
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as tmp_file:
            tmp_file.write(payload)
            tmp_file.flush()
            os.fsync(tmp_file.fileno())
        os.replace(tmp_path, RESOURCES_PATH)
    except Exception:
        try:
            os.unlink(tmp_path)
        except OSError:
            pass
        raise


def list_resources(active_only: bool = False) -> list:
    with _locked_store():
        data = _read_all_unlocked()
    if active_only:
        return [r for r in data if r.get("active", True)]
    return data


def create_resource(payload: dict) -> dict:
    raw_id = payload.get("id")
    if isinstance(raw_id, str) and raw_id.strip():
        res_id = raw_id.strip()
    else:
        res_id = f"RES-{int(time.time() * 1000)}-{uuid.uuid4().hex[:6]}"

    keywords = normalize_keywords(payload.get("keywords"))
    item = {
        "id": res_id,
        "title": str(payload.get("title") or "Nomsiz resurs").strip(),
        "category": str(payload.get("category") or "Konstitutsiya").strip(),
        "summary": str(payload.get("summary") or "").strip(),
        "content": str(payload.get("content") or "").strip(),
        "keywords": keywords,
        "fileName": str(payload.get("fileName") or "Admin Baza").strip(),
        "source_url": str(payload.get("source_url") or "https://lex.uz").strip(),
        "active": _parse_bool(payload.get("active"), default=True),
        "updatedAt": time.strftime("%Y-%m-%d %H:%M:%S"),
    }
    with _locked_store():
        items = _read_all_unlocked()
        items.insert(0, item)
        _write_all_unlocked(items)
    return item


def update_resource(res_id: str, payload: dict) -> dict | None:
    with _locked_store():
        items = _read_all_unlocked()
        for idx, item in enumerate(items):
            if item.get("id") != res_id:
                continue
            if "title" in payload and payload["title"] is not None:
                item["title"] = str(payload["title"]).strip()
            if "category" in payload and payload["category"] is not None:
                item["category"] = str(payload["category"]).strip()
            if "summary" in payload and payload["summary"] is not None:
                item["summary"] = str(payload["summary"]).strip()
            if "content" in payload and payload["content"] is not None:
                item["content"] = str(payload["content"]).strip()
            if "fileName" in payload and payload["fileName"]:
                item["fileName"] = str(payload["fileName"]).strip()
            if "source_url" in payload and payload["source_url"]:
                item["source_url"] = str(payload["source_url"]).strip()
            if "active" in payload and payload["active"] is not None:
                item["active"] = _parse_bool(payload["active"], default=True)
            if "keywords" in payload and payload["keywords"] is not None:
                item["keywords"] = normalize_keywords(payload["keywords"])
            item["updatedAt"] = time.strftime("%Y-%m-%d %H:%M:%S")
            items[idx] = item
            _write_all_unlocked(items)
            return item
    return None


def delete_resource(res_id: str) -> bool:
    with _locked_store():
        items = _read_all_unlocked()
        new_items = [r for r in items if r.get("id") != res_id]
        if len(new_items) == len(items):
            return False
        _write_all_unlocked(new_items)
        return True
