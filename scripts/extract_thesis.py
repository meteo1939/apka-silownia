from __future__ import annotations

import json
import sys
from pathlib import Path

from docx import Document

PATH = Path(r"E:\Apka silownia\praca_inzynierska\FitQuest_praca_inzynierska.docx")
OUT = Path(r"C:\Users\matek\AppData\Local\Temp\opencode\fitquest-thesis")

sys.stdout.reconfigure(encoding="utf-8")


def main() -> None:
    doc = Document(PATH)
    OUT.mkdir(parents=True, exist_ok=True)

    rows = []
    for index, par in enumerate(doc.paragraphs):
        rows.append(
            {
                "index": index,
                "style": par.style.name if par.style else "",
                "text": par.text,
                "runs": [
                    {
                        "text": run.text,
                        "bold": run.bold,
                        "italic": run.italic,
                        "font": run.font.name,
                        "size": run.font.size.pt if run.font.size else None,
                    }
                    for run in par.runs
                ],
            }
        )

    (OUT / "paragraphs.json").write_text(
        json.dumps(rows, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    lines = []
    for row in rows:
        lines.append(f"{row['index']}\t[{row['style']}]\t{row['text']}")
    (OUT / "paragraphs.txt").write_text("\n".join(lines), encoding="utf-8")

    terms = [
        "monochrom",
        "Barlow",
        "5.04",
        "742",
        "211",
        "65,23",
        "65.23",
        "11,71",
        "11.71",
        "pomarańcz",
        "motyw",
        "test",
        "Playwright",
        "Cypress",
        "742 941",
        "211 291",
        "gzip",
        "Lighthouse",
        "czas budowania",
        "czas build",
        "3 walk",
        "pięciu motyw",
        "5 motyw",
    ]
    print("=== TERM MATCHES ===")
    for term in terms:
        hits = [row for row in rows if term.lower() in row["text"].lower()]
        print(f"\n## {term} ({len(hits)})")
        for row in hits:
            print(f"{row['index']}\t[{row['style']}]\t{row['text'][:500]}")

    print("\n=== TABLES ===")
    for ti, table in enumerate(doc.tables):
        print(f"=== TABLE {ti} rows={len(table.rows)} cols={len(table.columns)} ===")
        for ri, row in enumerate(table.rows):
            print(
                f"R{ri}: "
                + " | ".join(cell.text.strip().replace("\n", " / ")[:90] for cell in row.cells)
            )

    print("\n=== INLINE SHAPES ===")
    for i, shape in enumerate(doc.inline_shapes):
        print(i, shape.type, shape.width, shape.height)


if __name__ == "__main__":
    main()
