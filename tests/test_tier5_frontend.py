import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
APP_JS = ROOT / "www" / "js" / "app.js"
AI_AUDIO_JS = ROOT / "www" / "js" / "ai_audio.js"
CHAT_HISTORY_JS = ROOT / "www" / "js" / "chat_history.js"
STYLE_CSS = ROOT / "www" / "css" / "style.css"


def _run_node_vm(script: str) -> dict:
    proc = subprocess.run(
        ["node", "-e", script],
        cwd=str(ROOT),
        capture_output=True,
        text=True,
        timeout=20,
    )
    assert proc.returncode == 0, f"Node failed:\nSTDOUT:\n{proc.stdout}\nSTDERR:\n{proc.stderr}"
    lines = [ln.strip() for ln in proc.stdout.splitlines() if ln.strip()]
    assert lines, f"No JSON output from Node.\nSTDERR:\n{proc.stderr}"
    return json.loads(lines[-1])


def test_show_toast_escapes_xss_payload():
    script = f"""
const fs = require("fs");
const vm = require("vm");
const code = fs.readFileSync({json.dumps(str(APP_JS))}, "utf8");
const toastBox = {{
  innerHTML: "",
  classList: {{ remove() {{}}, add() {{}} }}
}};
const doc = {{
  addEventListener() {{}},
  getElementById(id) {{ return id === "toast-box" ? toastBox : null; }},
  querySelectorAll() {{ return []; }}
}};
const ctx = vm.createContext({{
  window: {{}},
  document: doc,
  localStorage: {{ getItem() {{ return null; }}, setItem() {{}} }},
  navigator: {{}},
  setTimeout,
  clearTimeout,
  console
}});
ctx.window = ctx;
vm.runInContext(code, ctx);
ctx.showToast('Err: <img src=x onerror="alert(1)">', "error");
console.log(JSON.stringify({{ html: toastBox.innerHTML }}));
"""
    res = _run_node_vm(script)
    html = res["html"]
    assert "<img" not in html
    assert "onerror=" not in html or "&quot;" in html
    assert "&lt;img" in html


def test_render_a4_html_validates_signature_data_uri():
    script = f"""
const fs = require("fs");
const vm = require("vm");
const code = fs.readFileSync({json.dumps(str(APP_JS))}, "utf8");
const a4Paper = {{ innerHTML: "" }};
const doc = {{
  addEventListener() {{}},
  getElementById(id) {{ return id === "a4-paper-content" ? a4Paper : null; }},
  querySelectorAll() {{ return []; }}
}};
const ctx = vm.createContext({{
  window: {{}},
  document: doc,
  localStorage: {{ getItem() {{ return null; }}, setItem() {{}} }},
  navigator: {{}},
  setTimeout,
  clearTimeout,
  console
}});
ctx.window = ctx;
vm.runInContext(code, ctx);
const res = vm.runInContext(`
  selectedTemplate = {{ title: "Ariza", basis: "MK", bodyTemplate: "" }};
  currentDocSignature = '" onerror="alert(1)';
  renderA4Html({{ to: "A", from: "B", pass: "AA123", phone: "90", extra: "X", amount: 0 }});
  const injectedHtml = document.getElementById("a4-paper-content").innerHTML;

  currentDocSignature = "javascript:alert(1)";
  renderA4Html({{ to: "A", from: "B", pass: "AA123", phone: "90", extra: "X", amount: 0 }});
  const jsUriHtml = document.getElementById("a4-paper-content").innerHTML;

  currentDocSignature = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==";
  renderA4Html({{ to: "A", from: "B", pass: "AA123", phone: "90", extra: "X", amount: 0 }});
  const validPngHtml = document.getElementById("a4-paper-content").innerHTML;

  ({{ injectedHtml, jsUriHtml, validPngHtml }});
`, ctx);
console.log(JSON.stringify(res));
"""
    res = _run_node_vm(script)
    assert "onerror=" not in res["injectedHtml"]
    assert "<img" not in res["injectedHtml"]
    assert "<img" not in res["jsUriHtml"]
    assert '<img src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUg=="' in res["validPngHtml"]


def test_render_chat_markdown_protects_inline_code_from_italic():
    script = f"""
const fs = require("fs");
const vm = require("vm");
const code = fs.readFileSync({json.dumps(str(APP_JS))}, "utf8");
const ctx = vm.createContext({{
  window: {{}},
  document: {{ addEventListener() {{}}, getElementById() {{ return null; }}, querySelectorAll() {{ return []; }} }},
  localStorage: {{ getItem() {{ return null; }}, setItem() {{}} }},
  navigator: {{}},
  setTimeout,
  clearTimeout,
  console
}});
ctx.window = ctx;
vm.runInContext(code, ctx);
const out = ctx.renderChatMarkdown("Matn: `a * b * c` va *kursiv* hamda **qalin**");
console.log(JSON.stringify({{ out }}));
"""
    res = _run_node_vm(script)
    out = res["out"]
    assert "<code>a * b * c</code>" in out
    assert "<em>kursiv</em>" in out
    assert "qalin</strong>" in out


def test_handle_chat_submit_session_switch_race():
    script = f"""
const fs = require("fs");
const vm = require("vm");
const chCode = fs.readFileSync({json.dumps(str(CHAT_HISTORY_JS))}, "utf8");
const appCode = fs.readFileSync({json.dumps(str(APP_JS))}, "utf8");

const store = {{}};
const localStorage = {{
  getItem(k) {{ return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; }},
  setItem(k, v) {{ store[k] = String(v); }},
  removeItem(k) {{ delete store[k]; }}
}};

function makeEl(tag) {{
  return {{
    tagName: tag,
    className: "",
    innerHTML: "",
    textContent: "",
    value: "",
    children: [],
    scrollTop: 0,
    scrollHeight: 100,
    classList: {{ add() {{}}, remove() {{}}, toggle() {{}} }},
    appendChild(c) {{ this.children.push(c); }},
    querySelector(sel) {{
      if (sel === ".ai-text") return this._aiText || (this._aiText = makeEl("div"));
      if (sel === ".ai-actions") return this._aiActions || (this._aiActions = makeEl("div"));
      if (sel === ".copy-trigger") return this._copy || (this._copy = makeEl("button"));
      return null;
    }},
    focus() {{}}
  }};
}}

const chatInput = makeEl("input");
chatInput.value = "Savol A";
const chatMessages = makeEl("div");
const els = {{
  "chat-input": chatInput,
  "chat-messages": chatMessages
}};

const doc = {{
  addEventListener() {{}},
  getElementById(id) {{ return els[id] || null; }},
  querySelectorAll() {{ return []; }},
  createElement(tag) {{ return makeEl(tag); }}
}};

let resolveAsk;
const ctx = vm.createContext({{
  window: {{}},
  document: doc,
  localStorage,
  navigator: {{}},
  setTimeout,
  clearTimeout,
  console,
  AIAudioManager: {{
    askLegalQuestion() {{
      return new Promise((r) => {{ resolveAsk = r; }});
    }},
    typeText(el, txt, cb) {{ el.textContent = txt; if (cb) cb(); }}
  }}
}});
ctx.window = ctx;
vm.runInContext(chCode, ctx);
vm.runInContext(appCode, ctx);

ctx.ChatHistory.init();
const sessionA = localStorage.getItem("lexpro_active_chat_id");

const submitPromise = ctx.handleChatSubmit({{ preventDefault() {{}} }});
ctx.ChatHistory.newChat();
const sessionB = localStorage.getItem("lexpro_active_chat_id");

resolveAsk({{ success: true, answer: "Javob A", sources: [] }});
submitPromise.then(() => {{
  const sessions = JSON.parse(localStorage.getItem("lexpro_chat_sessions_v1"));
  const sA = sessions.find(s => s.id === sessionA);
  const sB = sessions.find(s => s.id === sessionB);
  console.log(JSON.stringify({{
    sessionA,
    sessionB,
    sAMsgs: sA.messages.map(m => m.role + ":" + m.text),
    sBMsgs: sB.messages.map(m => m.role + ":" + m.text)
  }}));
}});
"""
    res = _run_node_vm(script)
    assert res["sessionA"] != res["sessionB"]
    assert res["sAMsgs"] == ["user:Savol A", "ai:Javob A"]
    assert res["sBMsgs"] == []


def test_ai_audio_toggle_pause_during_loading_does_not_corrupt_state():
    script = f"""
const fs = require("fs");
const vm = require("vm");
const code = fs.readFileSync({json.dumps(str(AI_AUDIO_JS))}, "utf8");
const speechCalls = [];
const ctx = vm.createContext({{
  window: {{
    location: {{ protocol: "http:", origin: "http://127.0.0.1:5000", hostname: "127.0.0.1", port: "5000" }},
    speechSynthesis: {{
      speaking: false,
      paused: false,
      cancel() {{ speechCalls.push("cancel"); }},
      pause() {{ speechCalls.push("pause"); }},
      resume() {{ speechCalls.push("resume"); }},
      speak() {{ speechCalls.push("speak"); }},
      getVoices() {{ return []; }}
    }}
  }},
  localStorage: {{ getItem() {{ return null; }} }},
  fetch() {{ return new Promise(() => {{}}); }},
  AbortController: class {{ abort() {{}} }},
  Audio: class {{ play() {{ return Promise.resolve(); }} pause() {{}} }},
  SpeechSynthesisUtterance: class {{}},
  setTimeout,
  clearTimeout,
  console
}});
ctx.window.window = ctx.window;
vm.runInContext(code + "\\nglobalThis.AIAudioManager = AIAudioManager;", ctx);
const states = [];
ctx.AIAudioManager.playSpeech("Salom dunyo", (s) => states.push(s));
ctx.AIAudioManager.togglePause((s) => states.push("toggle:" + s));
console.log(JSON.stringify({{
  states,
  isPlaying: ctx.AIAudioManager.isPlaying,
  speechCalls
}}));
ctx.AIAudioManager.stop();
process.exit(0);
"""
    res = _run_node_vm(script)
    assert res["isPlaying"] is False
    assert "resume" not in res["speechCalls"]
    assert "toggle:playing" not in res["states"]
    assert "loading" in res["states"]


def test_ai_audio_play_rejection_notifies_and_stops_cleanly():
    script = f"""
const fs = require("fs");
const vm = require("vm");
const code = fs.readFileSync({json.dumps(str(AI_AUDIO_JS))}, "utf8");
const toasts = [];
const ctx = vm.createContext({{
  window: {{
    location: {{ protocol: "http:", origin: "http://127.0.0.1:5000", hostname: "127.0.0.1", port: "5000" }}
  }},
  localStorage: {{ getItem() {{ return null; }} }},
  showToast(msg, type) {{ toasts.push({{ msg, type }}); }},
  fetch() {{
    return Promise.resolve({{
      ok: true,
      json: () => Promise.resolve({{ success: true, audio_base64: "AAAA", mime_type: "audio/mpeg" }})
    }});
  }},
  AbortController: class {{ abort() {{}} }},
  Audio: class {{
    play() {{
      const err = new Error("Autoplay blocked");
      err.name = "NotAllowedError";
      return Promise.reject(err);
    }}
    pause() {{}}
  }},
  setTimeout,
  clearTimeout,
  console
}});
ctx.window.window = ctx.window;
vm.runInContext(code + "\\nglobalThis.AIAudioManager = AIAudioManager;", ctx);
const states = [];
ctx.AIAudioManager.playSpeech("Salom", (s) => states.push(s)).then(() => {{
  console.log(JSON.stringify({{
    states,
    isPlaying: ctx.AIAudioManager.isPlaying,
    hasAudio: ctx.AIAudioManager.currentAudio !== null,
    toasts
  }}));
}});
"""
    res = _run_node_vm(script)
    assert res["isPlaying"] is False
    assert res["hasAudio"] is False
    assert res["states"][-1] == "stopped"
    assert len(res["toasts"]) == 1
    assert res["toasts"][0]["type"] == "warn"


def test_ai_audio_type_text_clears_previous_interval():
    script = f"""
const fs = require("fs");
const vm = require("vm");
const code = fs.readFileSync({json.dumps(str(AI_AUDIO_JS))}, "utf8");
const ctx = vm.createContext({{
  window: {{ location: {{ protocol: "http:", origin: "http://127.0.0.1:5000", hostname: "127.0.0.1", port: "5000" }} }},
  localStorage: {{ getItem() {{ return null; }} }},
  setInterval,
  clearInterval,
  setTimeout,
  clearTimeout,
  console
}});
ctx.window.window = ctx.window;
vm.runInContext(code + "\\nglobalThis.AIAudioManager = AIAudioManager;", ctx);
const el = {{ innerHTML: "", textContent: "" }};
ctx.AIAudioManager.typeText(el, "A".repeat(150));
ctx.AIAudioManager.typeText(el, "B".repeat(30));
setTimeout(() => {{
  console.log(JSON.stringify({{ html: el.innerHTML }}));
}}, 750);
"""
    res = _run_node_vm(script)
    assert res["html"] == "B" * 30


def test_ai_audio_split_speech_chunks_nested_parens_links():
    script = f"""
const fs = require("fs");
const vm = require("vm");
const code = fs.readFileSync({json.dumps(str(AI_AUDIO_JS))}, "utf8");
const ctx = vm.createContext({{
  window: {{ location: {{ protocol: "http:", origin: "http://127.0.0.1:5000", hostname: "127.0.0.1", port: "5000" }} }},
  localStorage: {{ getItem() {{ return null; }} }},
  console
}});
ctx.window.window = ctx.window;
vm.runInContext(code + "\\nglobalThis.AIAudioManager = AIAudioManager;", ctx);
const c1 = ctx.AIAudioManager.splitSpeechChunks("Qarang: [O'zR Qonuni (2024)](https://lex.uz/docs/123(1)) batafsil.");
const c2 = ctx.AIAudioManager.splitSpeechChunks("[Wiki](https://en.wikipedia.org/wiki/Law_(disambiguation)) matn.");
console.log(JSON.stringify({{ c1, c2 }}));
"""
    res = _run_node_vm(script)
    assert res["c1"] == ["Qarang: O'zR Qonuni (2024) batafsil."]
    assert res["c2"] == ["Wiki matn."]


def test_dark_mode_divide_stone_100_css_rule_exists():
    css = STYLE_CSS.read_text(encoding="utf-8")
    assert "body.dark-mode .divide-stone-100 > :not([hidden]) ~ :not([hidden])" in css
