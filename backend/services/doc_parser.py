import io
from pypdf import PdfReader
from docx import Document

MAX_CHARS = 18000

def extract_text_from_file(file_storage, max_chars: int = MAX_CHARS) -> str:
    """Yuklangan .pdf, .docx yoki .txt fayldan matn ajratib oladi."""
    if not file_storage or not file_storage.filename:
        return ""

    filename = file_storage.filename.lower()
    raw_bytes = file_storage.read()
    file_storage.seek(0)

    if not raw_bytes:
        return ""

    extracted = []
    if filename.endswith(".pdf"):
        reader = PdfReader(io.BytesIO(raw_bytes))
        for i, page in enumerate(reader.pages):
            txt = page.extract_text() or ""
            if txt.strip():
                extracted.append(f"--- {i + 1}-sahifa ---\n{txt.strip()}")
    elif filename.endswith(".docx"):
        doc = Document(io.BytesIO(raw_bytes))
        for p in doc.paragraphs:
            if p.text.strip():
                extracted.append(p.text.strip())
        for table in doc.tables:
            for row in table.rows:
                row_text = " | ".join(cell.text.strip() for cell in row.cells if cell.text.strip())
                if row_text:
                    extracted.append(row_text)
    elif filename.endswith(".txt"):
        extracted.append(raw_bytes.decode("utf-8", errors="replace").strip())
    else:
        raise ValueError("Faqat .pdf, .docx va .txt formatdagi hujjatlar qo'llab-quvvatlanadi.")

    full_text = "\n".join(extracted).strip()
    return full_text[:max_chars]
