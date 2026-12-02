import json
import time
from pathlib import Path
from threading import Lock

BASE_DIR = Path(__file__).resolve().parent.parent
RESOURCES_PATH = BASE_DIR / "data" / "admin_resources.json"
_LOCK = Lock()


def _ensure_file():
    RESOURCES_PATH.parent.mkdir(parents=True, exist_ok=True)
    if not RESOURCES_PATH.exists():
        RESOURCES_PATH.write_text("[]", encoding="utf-8")


def list_resources(active_only: bool = False) -> list:
    _ensure_file()
    with _LOCK:
        try:
            data = json.loads(RESOURCES_PATH.read_text(encoding="utf-8"))
            if not isinstance(data, list):
                data = []
        except Exception:
            data = []
    if active_only:
        return [r for r in data if r.get("active", True)]
    return data


def _save_all(items: list):
    _ensure_file()
    with _LOCK:
        RESOURCES_PATH.write_text(
            json.dumps(items, ensure_ascii=False, indent=2),
            encoding="utf-8"
        )


def get_resource(res_id: str) -> dict | None:
    for r in list_resources():
        if r.get("id") == res_id:
            return r
    return None


def create_resource(payload: dict) -> dict:
    items = list_resources()
    now_ms = int(time.time() * 1000)
    res_id = payload.get("id") or f"RES-{now_ms}"
    keywords = payload.get("keywords") or []
    if isinstance(keywords, str):
        keywords = [k.strip() for k in keywords.split(",") if k.strip()]

    item = {
        "id": res_id,
        "title": (payload.get("title") or "Nomsiz resurs").strip(),
        "category": (payload.get("category") or "Konstitutsiya").strip(),
        "summary": (payload.get("summary") or "").strip(),
        "content": (payload.get("content") or "").strip(),
        "keywords": keywords,
        "fileName": (payload.get("fileName") or "Admin Baza").strip(),
        "source_url": (payload.get("source_url") or "https://lex.uz").strip(),
        "active": bool(payload.get("active", True)),
        "updatedAt": time.strftime("%Y-%m-%d %H:%M:%S"),
    }
    items.insert(0, item)
    _save_all(items)
    return item


def update_resource(res_id: str, payload: dict) -> dict | None:
    items = list_resources()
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
            item["active"] = bool(payload["active"])
        if "keywords" in payload and payload["keywords"] is not None:
            kw = payload["keywords"]
            if isinstance(kw, str):
                kw = [k.strip() for k in kw.split(",") if k.strip()]
            item["keywords"] = kw
        item["updatedAt"] = time.strftime("%Y-%m-%d %H:%M:%S")
        items[idx] = item
        _save_all(items)
        return item
    return None


def delete_resource(res_id: str) -> bool:
    items = list_resources()
    new_items = [r for r in items if r.get("id") != res_id]
    if len(new_items) == len(items):
        return False
    _save_all(new_items)
    return True
