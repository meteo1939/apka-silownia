"""Refresh cached PAGEREF values in the thesis from an exported PDF.

The DOCX stores cached page numbers for the table of contents, the figure list
and the table list. LibreOffice keeps those cached values when it exports the
PDF, so the values must be recomputed whenever the layout changes.

Usage:
    py scripts/update_pagerefs.py <docx> <pdf>

The script maps heading entries through the PDF outline and figure/table
captions through a normalized text search of the PDF pages.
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


def field_entries(doc):
    """Yield (anchor, title, paragraph, instr_element) for every PAGEREF."""
    for instr in doc.element.body.iter(qn("w:instrText")):
        instruction = instr.text or ""
        if "PAGEREF" not in instruction:
            continue
        parts = instruction.split()
        if len(parts) < 2:
            continue
        anchor = parts[1]
        paragraph = instr.getparent()
        while paragraph is not None and paragraph.tag != qn("w:p"):
            paragraph = paragraph.getparent()
        if paragraph is None:
            continue
        title_parts = []
        for node in paragraph.iter():
            if node is instr:
                break
            if node.tag == qn("w:t"):
                title_parts.append(node.text or "")
        title = "".join(title_parts)
        yield anchor, title, paragraph, instr


def set_field_result(paragraph, instr, value: str) -> bool:
    nodes = list(paragraph.iter())
    index = nodes.index(instr)
    seen_separate = False
    targets = []
    for node in nodes[index + 1 :]:
        if node.tag == qn("w:fldChar"):
            kind = node.get(qn("w:fldCharType"))
            if kind == "separate":
                seen_separate = True
                continue
            if kind == "end":
                break
        if seen_separate and node.tag == qn("w:t"):
            targets.append(node)
    if not targets:
        return False
    targets[0].text = value
    targets[0].set(qn("xml:space"), "preserve")
    for extra in targets[1:]:
        extra.text = ""
    return True


def main():
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    docx_path = Path(sys.argv[1]).resolve()
    pdf_path = Path(sys.argv[2]).resolve()

    doc = Document(docx_path)
    pdf = pymupdf.open(pdf_path)

    outline = {}
    for level, title, page in pdf.get_toc():
        outline.setdefault(norm(title), page)

    # Build a normalized text index once. PDF text can break a caption across
    # lines, so pages and captions are compared with collapsed whitespace.
    page_texts = [norm(page.get_text("text")) for page in pdf]

    def find_caption(title: str):
        target = norm(title)
        hits = [pno + 1 for pno, text in enumerate(page_texts) if target in text]
        return hits[0] if hits else None

    updates = []
    missing = []
    unchanged = 0
    for anchor, title, paragraph, instr in field_entries(doc):
        clean_title = title.strip()
        if anchor.startswith("_Ref_fig_") or anchor.startswith("_Ref_tab_"):
            page = find_caption(clean_title)
        else:
            page = outline.get(norm(clean_title))
        if page is None:
            missing.append((anchor, clean_title))
            continue
        if set_field_result(paragraph, instr, str(page)):
            updates.append((anchor, clean_title, page))
        else:
            unchanged += 1

    doc.save(docx_path)

    print(f"PDF pages: {pdf.page_count}, outline entries: {len(pdf.get_toc())}")
    print(f"PAGEREF fields updated: {len(updates)}; without result text: {unchanged}")
    for anchor, title, page in updates:
        print(f"  {anchor:22} {page:>3}  {title[:70]}")
    if missing:
        print(f"UNMATCHED ({len(missing)}):")
        for anchor, title in missing:
            print(f"  {anchor:22}      {title[:80]}")
        raise SystemExit(1)


if __name__ == "__main__":
    main()
