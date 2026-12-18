"""Inspect the Spanish download or install an explicitly supplied PDF byte for byte."""
import argparse
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
from tempfile import TemporaryDirectory

from pypdf import PdfReader


ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / "scripts/brochure-pdfs.json"
DESTINATION = ROOT / "public/downloads/DigitalFace-Brochure-ES.pdf"


def check_source(data):
    if not data.startswith(b"%PDF-") or not data.rstrip().endswith(b"%%EOF"):
        raise ValueError("Expected a complete PDF")
    reader = PdfReader(BytesIO(data), strict=True)
    if reader.is_encrypted or not reader.pages:
        raise ValueError("Expected a readable PDF with at least one page")
    language = str(reader.root_object.get("/Lang", "")).lower()
    if language and language.split("-")[0] != "es":
        raise ValueError(f"Expected a Spanish PDF, got {language}")
    for number, page in enumerate(reader.pages, 1):
        if page.mediabox.width <= 0 or page.mediabox.height <= 0 or not page.get("/Contents"):
            raise ValueError(f"Invalid page {number}")
    return len(reader.pages)


def install(data, digest):
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    edition = manifest["es"]
    if edition["source"] != "manual" or edition["file"] != DESTINATION.name:
        raise ValueError("The manifest must identify the manual Spanish download")
    edition["sha256"] = digest
    with TemporaryDirectory(dir=MANIFEST.parent) as temp:
        stage = Path(temp)
        pdf = stage / DESTINATION.name
        pdf.write_bytes(data)
        if sha256(pdf.read_bytes()).hexdigest() != digest:
            raise OSError("The staged copy differs from the approved PDF")
        updated = stage / MANIFEST.name
        updated.write_bytes((json.dumps(manifest, indent=2) + "\n").encode("utf-8"))
        previous = stage / "previous.pdf"
        if DESTINATION.exists():
            previous.write_bytes(DESTINATION.read_bytes())
        pdf.replace(DESTINATION)
        try:
            updated.replace(MANIFEST)
        except OSError:
            if previous.exists():
                previous.replace(DESTINATION)
            else:
                DESTINATION.unlink()
            raise


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--install", type=Path, metavar="APPROVED_PDF")
    args = parser.parse_args()
    data = (args.install or DESTINATION).read_bytes()
    pages = check_source(data)
    digest = sha256(data).hexdigest()
    if args.install:
        lock = MANIFEST.with_suffix(".json.lock")
        lock.touch(exist_ok=False)
        try:
            install(data, digest)
        finally:
            lock.unlink()
    print(f"{DESTINATION.name} | {pages} pages | {len(data):,} bytes | SHA-256 {digest}")
