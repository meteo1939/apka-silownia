"""Odswieza numery stron w cache'owanym spisie tresci na podstawie PDF.

Spis tresci w DOCX jest polem TOC z zapisanymi wpisami (hiperlinki + numery
stron). Po zmianie ukladu trzeba podmienic numery stron, inaczej PDF pokaze
stary spis. Skrypt mapuje tytuly wpisow na zakladki PDF (outline) i podmienia
ostatni numer w kazdym akapicie spisu.

Usage:
    py scripts/update_toc_pages.py <docx> <pdf>
"""

import re
import sys
import unicodedata
from pathlib import Path

import pymupdf
from docx import Document
from docx.oxml.ns import qn

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

DASHES = "\u2010\u2011\u2012\u2013\u2014\u2015\u2212"


def norm(text: str) -> str:
    text = unicodedata.normalize("NFKC", text)
    text = text.translate({ord(ch): "-" for ch in DASHES})
    text = text.replace("\u00a0", " ")
    return re.sub(r"\s+", " ", text).strip().lower()


def toc_paragraphs(doc):
    sdt = doc.element.body.find(".//" + qn("w:sdt"))
    if sdt is None:
        return []
    content = sdt.find(qn("w:sdtContent"))
    if content is None:
        return []
    return content.findall(qn("w:p"))


def paragraph_text(par) -> str:
    return "".join(node.text or "" for node in par.iter(qn("w:t")))


def paragraph_title(par) -> str:
    for hyperlink in par.iter(qn("w:hyperlink")):
        tooltip = hyperlink.get(qn("w:tooltip"))
        if tooltip:
            return tooltip
    text = paragraph_text(par).strip()
    return re.sub(r"\s*\d+\s*$", "", text).strip()


def set_page_number(par, page: int) -> bool:
    targets = [node for node in par.iter(qn("w:t")) if (node.text or "").strip().isdigit()]
    if not targets:
        return False
    target = targets[-1]
    target.text = str(page)
    target.set(qn("xml:space"), "preserve")
    return True


def main() -> None:
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    docx_path = Path(sys.argv[1]).resolve()
    pdf_path = Path(sys.argv[2]).resolve()

    doc = Document(docx_path)
    pdf = pymupdf.open(pdf_path)

    outline = {}
    for _level, title, page in pdf.get_toc():
        outline.setdefault(norm(title), page)

    entries = toc_paragraphs(doc)
    updated = 0
    missing = []
    for par in entries:
        title = paragraph_title(par)
        page = outline.get(norm(title))
        if page is None:
            missing.append(title)
            continue
        if set_page_number(par, page):
            updated += 1

    doc.save(docx_path)
    print(f"PDF pages: {pdf.page_count}, TOC entries: {len(entries)}")
    print(f"TOC page numbers updated: {updated}")
    if missing:
        print(f"UNMATCHED ({len(missing)}):")
        for title in missing:
            print(f"  {title[:100]}")
        raise SystemExit(1)


if __name__ == "__main__":
    main()
