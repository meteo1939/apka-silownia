from docx import Document

PATH = r"E:\Apka silownia\praca_inzynierska\FitQuest_praca_inzynierska.docx"


def main() -> None:
    doc = Document(PATH)
    print(
        "paragraphs",
        len(doc.paragraphs),
        "tables",
        len(doc.tables),
        "sections",
        len(doc.sections),
        "inline_shapes",
        len(doc.inline_shapes),
    )

    print("\n=== HEADINGS ===")
    for i, par in enumerate(doc.paragraphs):
        text = par.text.strip()
        if not text:
            continue
        style = par.style.name if par.style else ""
        if style.lower().startswith("heading") or "tytu" in style.lower():
            print(f"{i}\t[{style}]\t{text[:140]}")

    print("\n=== KEY PARAGRAPHS ===")
    for i in [203, 375, 426, 626, 680, 681, 1022, 1029, 1030, 1034, 1387, 1401, 1402]:
        par = doc.paragraphs[i]
        print(f"--- {i} [{par.style.name}] ---")
        print(par.text)
        print("runs:", [(run.text[:40], run.bold, run.italic) for run in par.runs][:12])

    print("\n=== TABLES ===")
    for ti, table in enumerate(doc.tables):
        print(f"=== TABLE {ti} rows={len(table.rows)} cols={len(table.columns)} ===")
        for row in table.rows[:4]:
            print(" | ".join(cell.text.strip().replace("\n", " / ")[:70] for cell in row.cells))


if __name__ == "__main__":
    main()
