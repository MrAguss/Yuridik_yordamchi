import re
import sys
import unittest
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
BACKEND_DIR = ROOT_DIR / "backend"
WWW_DIR = ROOT_DIR / "www"

if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app import app as flask_app  # noqa: E402


class TestSmoke(unittest.TestCase):
    def setUp(self):
        flask_app.config["TESTING"] = True
        self.client = flask_app.test_client()

    def test_health_endpoint(self):
        resp = self.client.get("/api/health")
        self.assertEqual(resp.status_code, 200)
        data = resp.get_json()
        self.assertTrue(data.get("success"))
        self.assertEqual(data.get("status"), "running")

    def test_static_index_serving(self):
        resp = self.client.get("/")
        self.assertEqual(resp.status_code, 200)
        self.assertIn(b"<!DOCTYPE html", resp.data)

    def test_static_js_serving_and_traversal_blocked(self):
        resp = self.client.get("/js/app.js")
        self.assertEqual(resp.status_code, 200)
        self.assertIn(b"DOMContentLoaded", resp.data)

        traversal = self.client.get("/../backend/app.py")
        self.assertEqual(traversal.status_code, 404)

    def test_deleted_files_removed(self):
        for rel_path in [
            "backend/data/books_index.json",
            "import_sources",
            "scripts/import_data.js",
            "package.json",
        ]:
            self.assertFalse((ROOT_DIR / rel_path).exists(), f"{rel_path} should be deleted")

    def test_no_references_to_removed_symbols(self):
        forbidden_patterns = [
            r"\bbooks_index\b",
            r"\bget_resource\b",
            r"\bimport_sources\b",
            r"\bimport_data\b",
            r"LawsDB\.(templates|sosGuides|search)\b",
            r"QuizModule\.(startQuiz|selectAnswer|nextQuestion|prevQuestion|startTimer|stopTimer|formatTime|finishQuiz|getCurrentState|fetchFromBackend)\b",
            r"\bsanitizeFIO\b",
            r"\btoggleTheme\b",
        ]
        combined = re.compile("|".join(forbidden_patterns))
        scan_roots = [BACKEND_DIR, WWW_DIR, ROOT_DIR / "README.md"]
        for target in scan_roots:
            files = [target] if target.is_file() else [
                p for p in target.rglob("*")
                if p.is_file() and p.suffix in {".py", ".js", ".html", ".css", ".json", ".md"}
            ]
            for file_path in files:
                text = file_path.read_text(encoding="utf-8", errors="ignore")
                match = combined.search(text)
                self.assertIsNone(
                    match,
                    f"Removed symbol reference {match.group(0) if match else ''} found in {file_path}",
                )

    def test_preserved_js_symbols_exist(self):
        laws_db = (WWW_DIR / "js" / "laws_db.js").read_text(encoding="utf-8")
        for key in ["constitution:", "codes:", "textbooks:"]:
            self.assertIn(key, laws_db)

        quiz_mod = (WWW_DIR / "js" / "quiz_module.js").read_text(encoding="utf-8")
        self.assertIn("questionBank:", quiz_mod)


if __name__ == "__main__":
    unittest.main()
