import io
import sys
import wave
import base64
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch, MagicMock

import pytest

ROOT_DIR = Path(__file__).resolve().parent.parent
BACKEND_DIR = ROOT_DIR / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

import app as flask_app
from services import ai_service


@pytest.fixture
def client():
    flask_app.app.config["TESTING"] = True
    with flask_app.app.test_client() as c:
        yield c


# ---------------------------------------------------------------------------
# normalize_text_for_tts
# ---------------------------------------------------------------------------

def test_normalize_strips_urls_markdown_and_emojis():
    raw = (
        "## ⚠️ **Diqqat!**\n"
        "- [Konstitutsiya](https://constitution.uz/oz) sahifasiga qarang.\n"
        "• Batafsil: https://lex.uz/docs/6445147 📄 `29-modda` > izoh"
    )
    out = ai_service.normalize_text_for_tts(raw, lang="uz")
    assert "https://" not in out
    assert "Konstitutsiya sahifasiga qarang." in out
    assert "**" not in out
    assert "#" not in out
    assert "`" not in out
    assert "⚠️" not in out
    assert "📄" not in out
    assert "29-modda izoh" in out


def test_normalize_uzbek_apostrophes_and_legal_abbreviations():
    raw = "O‘zR MJtK, JK, FK, MK, OK va FHDY organlari g’oya hamda oʻzbek qonunchiligi."
    out = ai_service.normalize_text_for_tts(raw, lang="uz")
    assert "O'zbekiston Respublikasi" in out
    assert "Ma'muriy javobgarlik to'g'risidagi kodeks" in out
    assert "Jinoyat kodeksi" in out
    assert "Fuqarolik kodeksi" in out
    assert "Mehnat kodeksi" in out
    assert "Oila kodeksi" in out
    assert "Fuqarolik holati dalolatnomalarini yozish" in out
    assert "g'oya" in out
    assert "o'zbek" in out


def test_normalize_english_does_not_expand_ok():
    out = ai_service.normalize_text_for_tts("Everything is OK under the law.", lang="en")
    assert "Everything is OK under the law." == out


def test_normalize_empty_or_symbols_only():
    assert ai_service.normalize_text_for_tts("") == ""
    assert ai_service.normalize_text_for_tts("📄 ⚠️ *** https://lex.uz") == ""


# ---------------------------------------------------------------------------
# split_tts_chunks
# ---------------------------------------------------------------------------

def test_split_tts_chunks_preserves_sentences_and_words():
    s1 = "Birinchi gap yuridik asos haqida."
    s2 = "Ikkinchi gap fuqarolarning huquqlari haqida."
    s3 = "Uchinchi gap amaliy tavsiya beradi."
    text = f"{s1} {s2} {s3}"
    chunks = ai_service.split_tts_chunks(text, max_chars=75)
    assert len(chunks) >= 2
    assert all(len(c) <= 75 for c in chunks)
    assert " ".join(chunks) == text


def test_split_tts_chunks_long_sentence_splits_on_word_boundaries():
    long_sent = " ".join(["qonunchilik"] * 30)
    chunks = ai_service.split_tts_chunks(long_sent, max_chars=80)
    assert len(chunks) > 1
    assert all(len(c) <= 80 for c in chunks)
    assert " ".join(chunks) == long_sent


def test_split_tts_chunks_empty():
    assert ai_service.split_tts_chunks("") == []
    assert ai_service.split_tts_chunks("   ") == []


# ---------------------------------------------------------------------------
# _pcm_to_wav & get_gemini_models
# ---------------------------------------------------------------------------

def test_pcm_to_wav_default_and_custom_rate():
    pcm = b"\x00\x01" * 100
    wav_default = ai_service._pcm_to_wav(pcm)
    assert wav_default.startswith(b"RIFF")
    with wave.open(io.BytesIO(wav_default), "rb") as wf:
        assert wf.getnchannels() == 1
        assert wf.getsampwidth() == 2
        assert wf.getframerate() == 24000

    wav_16k = ai_service._pcm_to_wav(pcm, mime_type="audio/L16;codec=pcm;rate=16000")
    with wave.open(io.BytesIO(wav_16k), "rb") as wf:
        assert wf.getframerate() == 16000


def test_get_gemini_models_excludes_invalid_model():
    models = ai_service.get_gemini_models()
    assert "gemini-3.5-flash-lite" not in models
    assert "gemini-2.5-flash" in models


# ---------------------------------------------------------------------------
# POST /api/speak & generate_speech_ai
# ---------------------------------------------------------------------------

def test_api_speak_empty_text_returns_400(client):
    resp = client.post("/api/speak", json={"text": "   ", "voice": "female", "lang": "uz"})
    assert resp.status_code == 400
    data = resp.get_json()
    assert data["success"] is False


@pytest.mark.parametrize(
    "lang,voice,expected_voice_id",
    [
        ("uz", "female", "uz-UZ-MadinaNeural"),
        ("uz", "male", "uz-UZ-SardorNeural"),
        ("ru", "female", "ru-RU-SvetlanaNeural"),
        ("ru", "male", "ru-RU-DmitryNeural"),
        ("en", "female", "en-US-JennyNeural"),
        ("en", "male", "en-US-GuyNeural"),
    ],
)
def test_api_speak_edge_tts_voice_selection(client, lang, voice, expected_voice_id):
    captured = {}

    async def fake_stream_chunks(chunks, voice_id):
        captured["chunks"] = chunks
        captured["voice_id"] = voice_id
        return b"ID3-FAKE-MP3-AUDIO-BYTES"

    with patch.object(ai_service, "_edge_tts_stream_chunks", side_effect=fake_stream_chunks):
        resp = client.post(
            "/api/speak",
            json={"text": "O‘zR Konstitutsiyasi 29-modda.", "voice": voice, "lang": lang},
        )

    assert resp.status_code == 200
    data = resp.get_json()
    assert data["success"] is True
    assert data["engine"] == "edge-tts"
    assert data["mime_type"] == "audio/mpeg"
    assert base64.b64decode(data["audio_base64"]) == b"ID3-FAKE-MP3-AUDIO-BYTES"
    assert captured["voice_id"] == expected_voice_id


def test_api_speak_falls_back_to_gemini_when_edge_tts_fails(client):
    pcm_samples = b"\x00\x00" * 400
    fake_inline = SimpleNamespace(data=pcm_samples, mime_type="audio/L16;codec=pcm;rate=22050")
    fake_part = SimpleNamespace(inline_data=fake_inline)
    fake_resp = SimpleNamespace(candidates=[SimpleNamespace(content=SimpleNamespace(parts=[fake_part]))])

    mock_client = MagicMock()
    mock_client.models.generate_content.return_value = fake_resp

    with patch.object(ai_service, "_synthesize_edge_tts", side_effect=RuntimeError("offline")), \
         patch.object(ai_service, "get_gemini_keys", return_value=["fake-key-1"]), \
         patch.object(ai_service.genai, "Client", return_value=mock_client):
        resp = client.post(
            "/api/speak",
            json={"text": "O'zR MJtK bo'yicha tushuntirish.", "voice": "male", "lang": "uz"},
        )

    assert resp.status_code == 200
    data = resp.get_json()
    assert data["success"] is True
    assert data["engine"] == "gemini-tts"
    assert data["mime_type"] == "audio/wav"
    wav_bytes = base64.b64decode(data["audio_base64"])
    assert wav_bytes.startswith(b"RIFF")
    with wave.open(io.BytesIO(wav_bytes), "rb") as wf:
        assert wf.getframerate() == 22050

    call_kwargs = mock_client.models.generate_content.call_args.kwargs
    assert call_kwargs["model"] == "gemini-2.5-flash-preview-tts"
    assert "Read the following Uzbek legal text clearly, naturally" in call_kwargs["contents"]


def test_api_speak_all_engines_fail_returns_clear_message(client):
    with patch.object(ai_service, "_synthesize_edge_tts", side_effect=RuntimeError("network error")), \
         patch.object(ai_service, "get_gemini_keys", return_value=[]):
        resp = client.post(
            "/api/speak",
            json={"text": "Salom dunyo.", "voice": "female", "lang": "uz"},
        )

    assert resp.status_code == 200
    data = resp.get_json()
    assert data["success"] is False
    assert data["audio_base64"] == ""
    assert "GEMINI_API_KEY_1" not in data["message"]
    assert "edge-tts" in data["message"]


def test_api_speak_non_dict_json_returns_400_with_message(client):
    resp = client.post("/api/speak", data="123", content_type="application/json")
    assert resp.status_code == 400
    data = resp.get_json()
    assert data["success"] is False
    assert data["audio_base64"] == ""
    assert isinstance(data.get("message"), str) and len(data["message"]) > 0


def test_api_speak_non_string_text_returns_400_with_message(client):
    resp = client.post("/api/speak", json={"text": 123, "voice": "female", "lang": "uz"})
    assert resp.status_code == 400
    data = resp.get_json()
    assert data["success"] is False
    assert data["audio_base64"] == ""
    assert isinstance(data.get("message"), str) and len(data["message"]) > 0


def test_generate_speech_ai_retries_edge_tts_on_transient_failure():
    calls = {"count": 0}

    def flaky_edge_tts(chunks, voice, lang):
        calls["count"] += 1
        if calls["count"] == 1:
            raise RuntimeError("WebSocket 1006 disconnect")
        return b"ID3-RETRY-SUCCEEDED"

    with patch.object(ai_service, "_synthesize_edge_tts", side_effect=flaky_edge_tts), \
         patch.object(ai_service.time, "sleep") as mock_sleep:
        result = ai_service.generate_speech_ai("O'zR Konstitutsiyasi 29-modda.", voice="female", lang="uz")

    assert calls["count"] == 2
    mock_sleep.assert_called_once()
    assert result["success"] is True
    assert result["engine"] == "edge-tts"
    assert base64.b64decode(result["audio_base64"]) == b"ID3-RETRY-SUCCEEDED"

