import os
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from pptx.oxml.ns import qn
from lxml import etree

BASE = r"E:\Apka silownia"
OUT = os.path.join(BASE, "prezentacja")
os.makedirs(OUT, exist_ok=True)

BG = RGBColor(0x0B, 0x0C, 0x0E)
SURFACE = RGBColor(0x16, 0x19, 0x1D)
SURFACE2 = RGBColor(0x22, 0x26, 0x2B)
BORDER = RGBColor(0x2C, 0x31, 0x37)
TEXT = RGBColor(0xEC, 0xEE, 0xF1)
MUTED = RGBColor(0x9A, 0xA3, 0xAD)
DIM = RGBColor(0x6E, 0x76, 0x80)
ACCENT = RGBColor(0xC8, 0xD0, 0xD8)
RED = RGBColor(0xCF, 0x6F, 0x6F)
GREEN = RGBColor(0x8F, 0xB8, 0x9A)

FONT = "Segoe UI"
FONT_SEMI = "Segoe UI Semibold"

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)
BLANK = prs.slide_layouts[6]
TOTAL = 12


def rgb(hexstr):
    return RGBColor.from_string(hexstr.replace("#", "").upper())


def add_rect(slide, x, y, w, h, fill=SURFACE, line=None, radius=0.05, shape=MSO_SHAPE.ROUNDED_RECTANGLE):
    shp = slide.shapes.add_shape(shape, Inches(x), Inches(y), Inches(w), Inches(h))
    shp.fill.solid()
    shp.fill.fore_color.rgb = fill
    if line is None:
        shp.line.fill.background()
    else:
        shp.line.color.rgb = line
        shp.line.width = Pt(0.75)
    shp.shadow.inherit = False
    if shape == MSO_SHAPE.ROUNDED_RECTANGLE:
        try:
            shp.adjustments[0] = radius
        except Exception:
            pass
    return shp


def add_line(slide, x1, y1, x2, y2, color=BORDER, width=1.0):
    ln = slide.shapes.add_connector(1, Inches(x1), Inches(y1), Inches(x2), Inches(y2))
    ln.line.color.rgb = color
    ln.line.width = Pt(width)
    return ln


def add_text(slide, text, x, y, w, h, size=14, color=TEXT, bold=False,
             font=FONT, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP,
             line=1.05, italic=False, spacing=None):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = 0
    tf.margin_right = 0
    tf.margin_top = 0
    tf.margin_bottom = 0
    tf.vertical_anchor = anchor
    p = tf.paragraphs[0]
    p.alignment = align
    p.line_spacing = line
    if spacing is not None:
        p.space_after = Pt(spacing)
    run = p.add_run()
    run.text = text
    run.font.name = font
    run.font.size = Pt(size)
    run.font.bold = bold
    run.font.italic = italic
    run.font.color.rgb = color
    return tb


def add_bullets(slide, items, x, y, w, h, size=13, color=TEXT, bullet_color=ACCENT,
                gap=6, line=1.05, indent=0.22):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = 0
    tf.margin_right = 0
    tf.margin_top = 0
    tf.margin_bottom = 0
    for i, item in enumerate(items):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.line_spacing = line
        p.space_after = Pt(gap)
        pPr = p._p.get_or_add_pPr()
        pPr.set("marL", str(int(Inches(indent))))
        pPr.set("indent", str(int(-Inches(indent))))
        buClr = etree.SubElement(pPr, qn("a:buClr"))
        srgb = etree.SubElement(buClr, qn("a:srgbClr"))
        srgb.set("val", str(bullet_color))
        buFont = etree.SubElement(pPr, qn("a:buFont"))
        buFont.set("typeface", "Arial")
        buChar = etree.SubElement(pPr, qn("a:buChar"))
        buChar.set("char", "•")
        run = p.add_run()
        run.text = item
        run.font.name = FONT
        run.font.size = Pt(size)
        run.font.color.rgb = color
    return tb


def add_chip(slide, text, x, y, w, h=0.32, fill=SURFACE2, color=TEXT, size=9.5, border=BORDER):
    shp = add_rect(slide, x, y, w, h, fill=fill, line=border, radius=0.5)
    tf = shp.text_frame
    tf.word_wrap = False
    tf.margin_left = Inches(0.10)
    tf.margin_right = Inches(0.10)
    tf.margin_top = 0
    tf.margin_bottom = 0
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    r = p.add_run()
    r.text = text
    r.font.name = FONT_SEMI
    r.font.size = Pt(size)
    r.font.color.rgb = color
    return shp


def add_bg(slide, color=BG):
    add_rect(slide, 0, 0, 13.333, 7.5, fill=color, line=None, shape=MSO_SHAPE.RECTANGLE)


def add_footer(slide, n):
    add_text(slide, "FitQuest", 0.55, 7.06, 1.4, 0.22, 9, DIM, True)
    add_text(slide, "Projekt inżynierski • 2026", 2.0, 7.06, 3.0, 0.22, 9, DIM)
    add_text(slide, f"{n:02d} / {TOTAL:02d}", 11.75, 7.06, 1.0, 0.22, 9, DIM, align=PP_ALIGN.RIGHT)


def add_header(slide, eyebrow, title, n, title_size=29):
    add_text(slide, eyebrow.upper(), 0.55, 0.48, 8.8, 0.22, 9, MUTED, True)
    add_text(slide, title, 0.55, 0.78, 12.2, 0.9, title_size, TEXT, True, FONT_SEMI, line=0.95)
    add_line(slide, 0.55, 1.72, 12.78, 1.72, BORDER, 0.75)


def add_card_title(slide, title, x, y, w, size=15):
    add_text(slide, title, x, y, w, 0.38, size, TEXT, True, FONT_SEMI)


def add_metric(slide, value, label, x, y, w=2.6, h=1.25, size=25, color=TEXT):
    add_rect(slide, x, y, w, h, SURFACE, BORDER, 0.08)
    add_text(slide, value, x + 0.18, y + 0.18, w - 0.36, 0.5, size, color, True, FONT_SEMI)
    add_text(slide, label, x + 0.18, y + 0.72, w - 0.36, 0.35, 9.5, MUTED, line=1.0)


def add_arrow(slide, x, y, w=0.34, h=0.28, color=BORDER):
    shp = add_rect(slide, x, y, w, h, fill=color, line=None, shape=MSO_SHAPE.DOWN_ARROW)
    return shp


# ---------------------------------------------------------------- SLIDE 1
s = prs.slides.add_slide(BLANK)
add_bg(s)
add_rect(s, 0, 0, 13.333, 0.06, fill=RGBColor(0x2A, 0x30, 0x36), line=None, shape=MSO_SHAPE.RECTANGLE)

add_text(s, "PRACA INŻYNIERSKA  •  2026", 0.7, 0.62, 6.0, 0.25, 10, MUTED, True)
add_text(s, "Projekt systemu wspomagającego\ntrening siłowy z wykorzystaniem\nmechanizmów grywalizacji", 0.7, 1.02, 6.2, 2.2, 27, TEXT, True, FONT_SEMI, line=1.0)
add_text(s, "FitQuest — aplikacja webowo-mobilna", 0.7, 3.42, 5.9, 0.35, 15, ACCENT, True)
add_text(s, "Dziennik treningu, kontrola żywienia i rozwój postaci połączone w spójną pętlę: realny wysiłek → postęp → nagroda.", 0.7, 3.86, 5.5, 0.85, 11.5, MUTED, line=1.3)
add_line(s, 0.7, 4.95, 5.95, 4.95, BORDER, 0.75)
add_text(s, "AUTOR", 0.7, 5.12, 1.2, 0.22, 9, MUTED, True)
add_text(s, "Mateusz Kozieł", 0.7, 5.36, 2.7, 0.3, 13, TEXT, True, FONT_SEMI)
add_text(s, "PROMOTOR", 3.55, 5.12, 1.4, 0.22, 9, MUTED, True)
add_text(s, "magister inżynier\nŁukasz Hamera", 3.55, 5.36, 2.6, 0.62, 11.5, TEXT, True, FONT_SEMI, line=1.05)

# screenshot card
add_rect(s, 6.85, 0.85, 5.95, 4.55, SURFACE, BORDER, 0.04)
img = os.path.join(BASE, "praca_inzynierska", "assets", "dashboard_dark_desktop.png")
s.shapes.add_picture(img, Inches(7.02), Inches(1.02), width=Inches(5.6), height=Inches(3.92))
add_text(s, "Pulpit aplikacji — ciemny motyw grafitowy", 7.02, 5.02, 5.6, 0.22, 9, MUTED)
add_text(s, "Arena 2.0  •  plan tygodnia  •  dieta  •  gildie", 7.02, 5.55, 5.6, 0.3, 11, ACCENT, True, FONT_SEMI)

add_line(s, 0.7, 6.55, 12.6, 6.55, BORDER, 0.75)
add_text(s, "Aplikacja webowo-mobilna", 0.7, 6.72, 3.0, 0.25, 10, MUTED, True)
add_text(s, "React  •  TypeScript  •  Supabase  •  PWA  •  Capacitor", 3.5, 6.72, 8.0, 0.25, 10, TEXT)

# ---------------------------------------------------------------- SLIDE 2
s = prs.slides.add_slide(BLANK)
add_bg(s)
add_header(s, "01 • Problem i cel", "Regularność treningu rozpada się na kilku aplikacjach", 2, 27)
add_rect(s, 0.55, 2.0, 6.0, 3.95, SURFACE, BORDER, 0.05)
add_text(s, "PROBLEM", 0.85, 2.25, 2.0, 0.25, 9, RED, True)
add_card_title(s, "Codzienna praktyka jest rozproszona", 0.85, 2.6, 5.4, 15)
add_bullets(s, [
    "Trening, dieta i motywacja żyją w osobnych narzędziach.",
    "Brakuje czytelnego związku między wysiłkiem a postępem.",
    "Trudno utrzymać serię i wracać po przerwie.",
], 0.85, 3.12, 5.35, 2.35, 13.5, TEXT, RED, gap=10)
add_text(s, "Skutek: mniej regularności i słabsze wyniki.", 0.85, 5.35, 5.3, 0.3, 10, RED, True)

add_rect(s, 6.75, 2.0, 6.02, 3.95, SURFACE, BORDER, 0.05)
add_text(s, "CEL PROJEKTU", 7.05, 2.25, 2.3, 0.25, 9, ACCENT, True)
add_card_title(s, "Jedna spójna pętla zaangażowania", 7.05, 2.6, 5.4, 15)
add_bullets(s, [
    "Połączyć dziennik treningu, kontrolę żywienia i grywalizację RPG.",
    "Przełożyć realny wysiłek na rozwój wirtualnej postaci.",
    "Zapewnić web, Android, tryb offline i bezpieczny backend.",
], 7.05, 3.12, 5.35, 2.35, 13.5, TEXT, ACCENT, gap=10)
add_text(s, "Efekt: jedna pętla zamiast kilku aplikacji.", 7.05, 5.35, 5.3, 0.3, 10, ACCENT, True)

add_rect(s, 0.55, 6.12, 12.22, 0.62, SURFACE2, BORDER, 0.08)
add_text(s, "EFEKT", 0.8, 6.28, 1.0, 0.22, 9, ACCENT, True)
add_text(s, "spójna pętla: trening  →  postęp  →  nagroda  →  kolejny trening", 1.55, 6.24, 10.9, 0.3, 13, TEXT, True, FONT_SEMI)

# ---------------------------------------------------------------- SLIDE 3
s = prs.slides.add_slide(BLANK)
add_bg(s)
add_header(s, "02 • Aplikacja", "Trzy filary, jedna pętla zaangażowania", 3)
cards = [
    ("01", "TRENING", "32 ćwiczenia • 6 planów", "Aktywna sesja, serie, RPE, timer, historia, 1RM, rekordy i plan tygodnia. Zapis offline i kolejka synchronizacji."),
    ("02", "DIETA", "BMR / TDEE • 54 produkty", "Pierścienie kalorii i makro, woda, lista zakupów, przepisy, plan 7 dni, skaner EAN i zmiana celu."),
    ("03", "GRA", "EXP • Arena 2.0 • gildie", "Poziomy globalne i mięśniowe, prestiż, ekwipunek, sezony, ranking, walki ze znajomym i wspólne cele."),
]
for i, (num, title, sub, body) in enumerate(cards):
    x = 0.55 + i * 4.17
    add_rect(s, x, 2.0, 3.95, 3.15, SURFACE, BORDER, 0.05)
    add_text(s, num, x + 0.25, 2.22, 0.55, 0.3, 9, ACCENT, True)
    add_text(s, title, x + 0.25, 2.58, 3.4, 0.35, 20, TEXT, True, FONT_SEMI)
    add_text(s, sub, x + 0.25, 3.03, 3.4, 0.3, 10.5, ACCENT, True)
    add_text(s, body, x + 0.25, 3.45, 3.4, 1.5, 11.5, MUTED, line=1.3)
add_rect(s, 0.55, 5.38, 12.22, 0.62, SURFACE2, BORDER, 0.08)
add_text(s, "WSPÓLNY RDZEŃ", 0.8, 5.54, 1.8, 0.22, 9, ACCENT, True)
add_text(s, "profil  •  treningi  •  posiłki  •  ekwipunek  •  arena  •  gildie", 2.25, 5.5, 10.1, 0.3, 12, TEXT, True, FONT_SEMI)
add_text(s, "Platformy: przeglądarka (PWA)  •  Android (Capacitor)  •  Supabase jako backend", 0.55, 6.3, 12.2, 0.3, 11, MUTED)

# ---------------------------------------------------------------- SLIDE 4
s = prs.slides.add_slide(BLANK)
add_bg(s)
add_header(s, "03 • Architektura", "Klient lekki, serwer autorytatywny", 4)
# stack
stack = [
    ("React SPA / PWA", "strony • komponenty • routing • React.lazy"),
    ("Zustand", "stan globalny • akcje • synchronizacja"),
    ("Supabase Client", "zapytania • sesja • RPC"),
    ("Supabase", "Auth • PostgreSQL • RLS • SECURITY DEFINER"),
]
for i, (title, sub) in enumerate(stack):
    y = 1.95 + i * 1.08
    add_rect(s, 0.75, y, 4.55, 0.82, SURFACE, BORDER, 0.08)
    add_text(s, title, 0.98, y + 0.12, 4.1, 0.28, 13.5, TEXT, True, FONT_SEMI)
    add_text(s, sub, 0.98, y + 0.43, 4.1, 0.24, 9.5, MUTED)
    if i < 3:
        add_arrow(s, 2.9, y + 0.87, 0.26, 0.16, BORDER)
# right side
add_rect(s, 5.95, 1.95, 2.4, 1.45, SURFACE2, BORDER, 0.07)
add_text(s, "Pamięć lokalna", 6.15, 2.12, 2.0, 0.28, 12, TEXT, True, FONT_SEMI)
add_text(s, "localStorage\naktywna sesja\nkolejka offline", 6.15, 2.46, 2.0, 0.8, 9.5, MUTED, line=1.2)
add_rect(s, 8.68, 1.95, 3.9, 1.45, SURFACE2, BORDER, 0.07)
add_text(s, "Powłoka mobilna", 8.9, 2.12, 3.4, 0.28, 12, TEXT, True, FONT_SEMI)
add_text(s, "Capacitor 8 • Android WebView\nminSdk 24 • target 36", 8.9, 2.46, 3.4, 0.8, 9.5, MUTED, line=1.2)
add_rect(s, 5.95, 4.05, 6.63, 1.55, SURFACE, BORDER, 0.07)
add_text(s, "Zasady projektowe", 6.15, 4.22, 3.0, 0.28, 12, TEXT, True, FONT_SEMI)
add_bullets(s, [
    "Jednokierunkowy przepływ: widok → stan → dane.",
    "Operacje wymagające autorytetu: RPC, nie bezpośredni zapis.",
    "Ten sam model danych dla web i Android.",
], 6.15, 4.55, 6.2, 0.95, 9.5, MUTED, ACCENT, gap=2, line=1.0, indent=0.18)

# ---------------------------------------------------------------- SLIDE 5
s = prs.slides.add_slide(BLANK)
add_bg(s)
add_header(s, "04 • Trening", "Od planu do rekordu — także bez internetu", 5)
add_rect(s, 0.55, 1.95, 7.15, 4.55, SURFACE, BORDER, 0.04)
add_bullets(s, [
    "32 ćwiczenia z metadanymi sprzętu, partii i złożoności.",
    "6 planów: FBW, PPL, Upper/Lower, Bro Split, Dom, Hantle.",
    "Aktywna sesja: serie, ciężar, powtórzenia, RPE i timer przerw.",
    "Zapis lokalny po każdej zmianie + kolejka synchronizacji offline.",
    "Historia, szacowany 1RM, rekordy osobiste i sugestie progresji.",
    "Plan na dziś oraz kalendarz planu tygodnia z wyborem planu.",
], 0.85, 2.22, 6.55, 3.95, 13.5, TEXT, ACCENT, gap=13, line=1.15)
metrics = [("32", "ćwiczenia"), ("6", "planów"), ("7", "dni planu"), ("24 h", "odtwarzanie sesji")]
for i, (v, l) in enumerate(metrics):
    add_metric(s, v, l, 8.05 + (i % 2) * 2.35, 2.0 + (i // 2) * 1.55, 2.15, 1.25)
add_rect(s, 8.05, 5.25, 4.5, 1.2, SURFACE2, BORDER, 0.07)
add_text(s, "Offline-first", 8.25, 5.4, 2.0, 0.28, 11, ACCENT, True, FONT_SEMI)
add_text(s, "Trening zapisany bez sieci trafia do kolejki i synchronizuje się po powrocie połączenia.", 8.25, 5.7, 4.05, 0.55, 9.5, MUTED, line=1.15)

# ---------------------------------------------------------------- SLIDE 6
s = prs.slides.add_slide(BLANK)
add_bg(s)
add_header(s, "05 • Dieta", "Liczysz to, co jesz — bez tabelki w Excelu", 6)
add_rect(s, 0.55, 1.95, 7.15, 4.55, SURFACE, BORDER, 0.04)
add_bullets(s, [
    "BMR Mifflin-St Jeor + TDEE; cel: masa, utrzymanie lub deficyt.",
    "54 produkty, porcje, przepisy i plan posiłków na 7 dni.",
    "Pierścienie kalorii, białka, węglowodanów i tłuszczu.",
    "Dziennik wody, lista zakupów i skaner kodów EAN (Open Food Facts).",
    "Przełącznik celu natychmiast przelicza kalorie i makro.",
    "Produkt spoza bazy można dodać ręcznie.",
    "Lista zakupów generowana z planu siedmiu dni.",
], 0.85, 2.22, 6.55, 3.9, 13, TEXT, ACCENT, gap=11, line=1.12)
# goal switch illustration
add_text(s, "ZMIANA CELU", 8.05, 2.0, 2.0, 0.25, 9, MUTED, True)
chips = [("Masa", 8.05, 2.35, 1.0), ("Utrzymanie", 9.12, 2.35, 1.45), ("Deficyt", 10.64, 2.35, 1.1)]
for text, x, y, w in chips:
    add_chip(s, text, x, y, w, 0.36, SURFACE2, TEXT, 9.5)
add_metric(s, "54", "produkty w bazie", 8.05, 3.05, 2.15, 1.25)
add_metric(s, "3", "cele do wyboru", 10.35, 3.05, 2.15, 1.25)
add_rect(s, 8.05, 4.55, 4.45, 1.7, SURFACE2, BORDER, 0.07)
add_text(s, "Pierścienie dnia", 8.25, 4.7, 2.2, 0.28, 11, ACCENT, True, FONT_SEMI)
add_text(s, "Kalorie • białko • węglowodany • tłuszcze\nz brakującą ilością w środku.", 8.25, 5.0, 4.0, 0.45, 9.5, MUTED, line=1.15)
for text, x, w in [("Kcal", 8.25, 0.62), ("Białko", 8.95, 0.78), ("Węgle", 9.81, 0.78), ("Tłuszcz", 10.67, 0.92)]:
    add_chip(s, text, x, 5.62, w, 0.3, SURFACE, MUTED, 8.5)

# ---------------------------------------------------------------- SLIDE 7
s = prs.slides.add_slide(BLANK)
add_bg(s)
add_header(s, "06 • Grywalizacja", "Trening, który rozwija postać", 7)
items = [
    ("EXP", "poziom globalny + 6 partii mięśni", "100 × poziom → awans"),
    ("10 rang", "od Osiłka do Żywej Legendy", "prestiż 0–18 000"),
    ("13 osiągnięć", "odznaki i tytuły przy nicku", "Common → Legendary"),
    ("Wyzwania", "3 zadania co tydzień", "złoto + EXP + skrzynia"),
    ("Sezon", "30 poziomów, miesięczny reset", "nagrody co 5 poziomów"),
    ("Ekwipunek", "18 szablonów • 4 rzadkości", "broń • pancerz • akcesorium"),
]
for i, (title, sub, detail) in enumerate(items):
    x = 0.55 + (i % 3) * 4.17
    y = 2.0 + (i // 3) * 1.62
    add_rect(s, x, y, 3.95, 1.36, SURFACE, BORDER, 0.07)
    add_text(s, title, x + 0.22, y + 0.18, 3.5, 0.32, 15, TEXT, True, FONT_SEMI)
    add_text(s, sub, x + 0.22, y + 0.58, 3.5, 0.3, 10.5, MUTED, line=1.1)
    add_text(s, detail, x + 0.22, y + 1.0, 3.5, 0.25, 9, ACCENT, True)
add_rect(s, 0.55, 5.65, 12.2, 0.72, SURFACE2, BORDER, 0.08)
add_text(s, "Seria dni  •  bonus dzienny  •  tarcze  •  skrzynia tygodnia  •  tytuły", 0.8, 5.84, 11.7, 0.3, 12, ACCENT, True, FONT_SEMI)

# ---------------------------------------------------------------- SLIDE 8
s = prs.slides.add_slide(BLANK)
add_bg(s)
add_header(s, "07 • Arena 2.0", "Rywalizacja 1 na 1 liczona po stronie serwera", 8, 27)
add_rect(s, 0.55, 1.95, 7.05, 4.55, SURFACE, BORDER, 0.04)
add_bullets(s, [
    "Walki na snapshotach: 5 dziennie, realny gracz, bot, boss lub znajomy.",
    "MMR / Elo, dywizje, tygodniowe awanse i spadki.",
    "Aktywne umiejętności: cios, mocny cios, blok, skupienie.",
    "Modyfikatory dnia, kontry, statusy i deterministyczny replay.",
    "Zadania, sklep z tytułami i walka ze znajomym.",
], 0.85, 2.2, 6.45, 3.9, 13.5, TEXT, ACCENT, gap=13, line=1.15)
# flow
add_text(s, "AUTORYTET SERWERA", 8.0, 2.0, 4.2, 0.25, 9, MUTED, True)
flow = [("Klient", "akcja"), ("RPC", "SECURITY DEFINER"), ("PostgreSQL", "wynik / MMR"), ("Replay", "stan walki")]
for i, (title, sub) in enumerate(flow):
    y = 2.35 + i * 0.83
    add_rect(s, 8.0, y, 4.55, 0.62, SURFACE2, BORDER, 0.1)
    add_text(s, title, 8.2, y + 0.10, 1.8, 0.26, 12, TEXT, True, FONT_SEMI)
    add_text(s, sub, 9.85, y + 0.14, 2.5, 0.24, 9.5, MUTED)
    if i < 3:
        add_arrow(s, 10.05, y + 0.64, 0.22, 0.14, BORDER)
add_chip(s, "5 walk / dzień", 8.0, 5.82, 1.55, 0.38, SURFACE2, TEXT, 9.5)
add_chip(s, "6 dywizji", 9.7, 5.82, 1.2, 0.38, SURFACE2, TEXT, 9.5)
add_chip(s, "1v1 realny rywal", 11.05, 5.82, 1.5, 0.38, SURFACE2, TEXT, 9.5)

# ---------------------------------------------------------------- SLIDE 9
s = prs.slides.add_slide(BLANK)
add_bg(s)
add_header(s, "08 • Społeczność i ekonomia", "Rywalizacja, znajomi i wspólne cele", 9)
cards = [
    ("Ranking", "Rzeczywiste profile, prestiż, seria, mięśnie i MMR. Tytuły przy nicku.", "RPC: leaderboard_entries"),
    ("Znajomi", "Wyszukiwarka graczy, feed aktywności i prawdziwe walki na snapshotach.", "RPC: friend_activity"),
    ("Gildie", "Wspólny cel 20 treningów, członkowie, role i ranking gildii.", "RPC: guild_state"),
]
for i, (title, body, detail) in enumerate(cards):
    x = 0.55 + i * 4.17
    add_rect(s, x, 2.0, 3.95, 2.45, SURFACE, BORDER, 0.06)
    add_text(s, title, x + 0.25, 2.22, 3.4, 0.35, 17, TEXT, True, FONT_SEMI)
    add_text(s, body, x + 0.25, 2.7, 3.4, 1.0, 11.5, MUTED, line=1.3)
    add_text(s, detail, x + 0.25, 3.85, 3.4, 0.25, 9, ACCENT, True)
add_rect(s, 0.55, 4.8, 12.2, 1.45, SURFACE2, BORDER, 0.06)
add_text(s, "UCZCIWA EKONOMIA", 0.8, 4.98, 2.6, 0.25, 9, GREEN, True)
add_text(s, "Monety i prestiż przez RPC  •  trigger ochronny  •  dzienne limity  •  reward_claims", 0.8, 5.32, 11.6, 0.3, 13, TEXT, True, FONT_SEMI)
add_text(s, "Nagrody są idempotentne, a klient nie może dowolnie zmienić salda.", 0.8, 5.7, 11.5, 0.25, 10, MUTED)

# ---------------------------------------------------------------- SLIDE 10
s = prs.slides.add_slide(BLANK)
add_bg(s)
add_header(s, "09 • Bezpieczeństwo i jakość", "Zaufanie i regresje pod kontrolą", 10, 27)
add_rect(s, 0.55, 1.95, 6.1, 3.55, SURFACE, BORDER, 0.04)
add_text(s, "BEZPIECZEŃSTWO", 0.85, 2.18, 2.5, 0.25, 9, ACCENT, True)
add_bullets(s, [
    "RLS: profil widzi wyłącznie właściciel.",
    "Ranking, arena i gildie przez SECURITY DEFINER.",
    "Trigger economy + RPC + idempotentne nagrody.",
    "Brak service_role w kodzie klienta.",
], 0.85, 2.55, 5.55, 2.4, 13, TEXT, ACCENT, gap=12, line=1.12)
add_text(s, "Klient nie zapisuje bezpośrednio wyników areny, nagród ani salda.", 0.85, 4.85, 5.5, 0.35, 9.5, MUTED, line=1.15)
metrics = [("103", "testy jednostkowe"), ("11", "plików testowych"), ("4 + 6", "E2E publiczne + opcjonalne"), ("4,96:1", "min. kontrast")]
for i, (v, l) in enumerate(metrics):
    add_metric(s, v, l, 6.95 + (i % 2) * 2.95, 1.95 + (i // 2) * 1.55, 2.7, 1.25)
add_rect(s, 6.95, 5.35, 5.65, 1.0, SURFACE2, BORDER, 0.06)
add_text(s, "Jakość w CI", 7.15, 5.48, 2.0, 0.26, 10.5, ACCENT, True, FONT_SEMI)
add_text(s, "lint • testy • coverage • kontrast • build • bundle • E2E • debug APK", 7.15, 5.78, 5.2, 0.35, 9.2, MUTED, line=1.1)

# ---------------------------------------------------------------- SLIDE 11
s = prs.slides.add_slide(BLANK)
add_bg(s)
add_header(s, "10 • Wyniki", "Co już działa", 11)
metric_data = [("103", "testy"), ("10,01 s", "build"), ("300,6 kB", "assets gzip")]
for i, (v, l) in enumerate(metric_data):
    add_metric(s, v, l, 0.55 + i * 2.6, 1.95, 2.35, 1.18, 21)
add_text(s, "PWA: 65 zasobów w precache", 0.55, 3.2, 7.4, 0.2, 9, MUTED, True)
add_rect(s, 0.55, 3.42, 7.55, 3.2, SURFACE, BORDER, 0.04)
add_bullets(s, [
    "Konto, onboarding, reset hasła i usunięcie konta.",
    "Trening, plan tygodnia, offline i rekordy osobiste.",
    "Dieta: pierścienie, woda, lista zakupów, EAN i zmiana celu.",
    "Arena 2.0, walka ze znajomym, ranking i gildie.",
    "PWA z banerem aktualizacji oraz debug APK na Androida.",
], 0.85, 3.65, 6.95, 2.7, 12, TEXT, ACCENT, gap=7, line=1.08)
add_rect(s, 8.35, 1.95, 4.4, 4.75, SURFACE, BORDER, 0.04)
mobile = os.path.join(BASE, "praca_inzynierska", "assets", "dashboard_dark_mobile.png")
s.shapes.add_picture(mobile, Inches(9.55), Inches(2.15), width=Inches(1.95), height=Inches(4.22))
add_text(s, "Pulpit mobilny", 8.55, 6.4, 4.0, 0.22, 9, MUTED, align=PP_ALIGN.CENTER)

# ---------------------------------------------------------------- SLIDE 12
s = prs.slides.add_slide(BLANK)
add_bg(s)
add_header(s, "11 • Podsumowanie", "FitQuest — spójny system, nie lista funkcji", 12, 27)
add_rect(s, 0.55, 2.0, 6.0, 3.7, SURFACE, BORDER, 0.05)
add_text(s, "OSIĄGNIĘTY CEL", 0.85, 2.22, 2.4, 0.25, 9, GREEN, True)
add_bullets(s, [
    "Jedna aplikacja łączy trening, dietę i grywalizację RPG.",
    "Realny wysiłek przekłada się na rozwój postaci i rywalizację.",
    "Web, PWA i Android korzystają z jednego modelu danych.",
], 0.85, 2.58, 5.35, 2.7, 12.5, TEXT, GREEN, gap=10, line=1.15)
add_text(s, "Zakres: trening • dieta • gra • społeczność", 0.85, 5.0, 5.35, 0.3, 9.5, MUTED, True)
add_rect(s, 6.78, 2.0, 6.0, 3.7, SURFACE, BORDER, 0.05)
add_text(s, "DALSZY ROZWÓJ", 7.08, 2.22, 2.4, 0.25, 9, ACCENT, True)
add_bullets(s, [
    "Powiadomienia push po stronie serwera.",
    "Testy na fizycznych urządzeniach Android.",
    "Rozbudowa katalogów ćwiczeń, produktów i sezonów.",
], 7.08, 2.58, 5.35, 2.7, 12.5, TEXT, ACCENT, gap=10, line=1.15)
add_text(s, "Kolejne kroki: push • Android • content", 7.08, 5.0, 5.35, 0.3, 9.5, MUTED, True)
add_rect(s, 0.55, 5.95, 12.22, 0.7, SURFACE2, BORDER, 0.08)
add_text(s, "FitQuest  •  trening  •  dieta  •  gra  •  społeczność", 0.8, 6.12, 8.4, 0.3, 13, TEXT, True, FONT_SEMI)
add_text(s, "Dziękuję  /  Questions?", 10.0, 6.12, 2.5, 0.3, 12, ACCENT, True, FONT_SEMI, align=PP_ALIGN.RIGHT)

notes = [
    'Dzień dobry. Przedstawiam pracę inżynierską zatytułowaną „Projekt systemu wspomagającego trening siłowy z wykorzystaniem mechanizmów grywalizacji”. Autorem pracy jest Mateusz Kozieł, a promotorem magister inżynier Łukasz Hamera. Efektem projektu jest FitQuest — aplikacja webowo-mobilna, która łączy dziennik treningu, kontrolę żywienia i rozwój postaci w jedną spójną pętlę: od realnego wysiłku, przez postęp, po nagrodę i motywację do kolejnego treningu.',
    'Punktem wyjścia jest codzienny problem: trening, dieta i motywacja są rozproszone między osobnymi narzędziami, przez co trudniej utrzymać regularność i wrócić po przerwie. Celem projektu było więc połączenie tych obszarów w jedną pętlę zaangażowania, w której wysiłek przekłada się na mierzalny postęp i nagrodę w aplikacji. Ważnym wymaganiem było też zapewnienie wersji webowej i mobilnej, działania offline oraz bezpiecznego backendu. Efektem jest jedna spójna aplikacja zamiast kilku niezależnych narzędzi.',
    'FitQuest opiera się na trzech filarach: treningu, diecie i grze. Moduł treningowy prowadzi przez sesje, plany i rekordy, dieta pomaga kontrolować kalorie, makra i wodę, a warstwa grywalizacji zamienia te dane w doświadczenie, poziomy i wyposażenie postaci. Wszystkie filary korzystają z jednego modelu danych i jednego backendu Supabase, więc postęp z treningu od razu zasila rozwój postaci. Całość działa w przeglądarce jako PWA oraz na Androidzie dzięki Capacitorowi.',
    'Architektura jest warstwowa i celowo prosta: po stronie klienta mamy aplikację React SPA/PWA, zarządzanie stanem w Zustandzie oraz klienta Supabase, a po stronie serwera autentykację i bazę PostgreSQL z politykami RLS. Klient jest lekki i odpowiada głównie za prezentację oraz zapis lokalny, natomiast operacje wymagające zaufania — arena, nagrody, ekonomia i gildie — przechodzą przez funkcje RPC z uprawnieniami SECURITY DEFINER. Pamięć lokalna obsługuje aktywną sesję treningową i kolejkę synchronizacji offline. Dzięki temu ten sam model danych obsługuje zarówno wersję webową, jak i aplikację Android.',
    'Moduł treningowy to serce aplikacji. Użytkownik ma do dyspozycji 32 ćwiczenia z metadanymi, 6 planów treningowych oraz plan tygodnia, a aktywna sesja pozwala zapisywać serie, ciężar, powtórzenia, RPE i przerwy. Każda zmiana jest od razu zapisywana lokalnie, więc trening nie ginie nawet bez internetu — po odzyskaniu połączenia trafia do kolejki synchronizacji. Historia, szacowany ciężar maksymalny, rekordy osobiste i sugestie progresji pomagają śledzić wyniki, a ukończone treningi zasilają doświadczenie i poziomy mięśni.',
    'Moduł dietetyczny liczy zapotrzebowanie metodą Mifflin-St Jeor, uwzględnia TDEE i wybrany cel: masę, utrzymanie albo deficyt. Użytkownik prowadzi dziennik kalorii i makroskładników w formie pierścieni, zapisuje spożycie wody, korzysta z listy zakupów, przepisów i planu posiłków na siedem dni oraz może zeskanować kod EAN produktu z bazy Open Food Facts. W bazie znajdują się 54 produkty, a produkty spoza bazy można dodać ręcznie. Zmiana celu natychmiast przelicza kalorie i makra, dzięki czemu plan pozostaje aktualny po zmianie masy ciała.',
    'Grywalizacja jest tu mechanizmem wspierającym regularność, a nie ozdobą interfejsu. Za treningi i inne działania użytkownik zdobywa EXP, który rozwija poziom globalny oraz poziomy sześciu partii mięśni, przechodzi przez kolejne rangi prestiżu i odblokowuje osiągnięcia. Dodatkowo dostępne są wyzwania tygodniowe, miesięczny sezon z 30 poziomami, ekwipunek w czterech rzadkościach, seria dni, bonus dzienny i tarcze. Nagrody wynikają z realnej aktywności zapisanej w systemie, więc gra wzmacnia nawyk treningu, a nie tylko zachęca do klikania.',
    'Arena 2.0 to rywalizacja jeden na jeden, w której wynik jest liczony po stronie serwera. Klient wysyła intencję akcji, a funkcja RPC zapisuje przebieg walki i zwraca klientowi gotowy stan oraz deterministyczny replay, dzięki czemu nie może lokalnie zmienić wyniku. System obsługuje pięć walk dziennie, MMR i dywizje z tygodniowymi awansami i spadkami, aktywne umiejętności, modyfikatory dnia, statusy oraz walkę z rzeczywistym graczem, botem, bossem lub znajomym. Dostępne są też zadania i sklep z tytułami, a wszystko jest powiązane z postępem postaci.',
    'Warstwa społeczna opiera się na rzeczywistych danych użytkowników. Ranking pokazuje profile, prestiż, serię, rozwój mięśni i MMR, a znajomi mają feed aktywności oraz możliwość walki na snapshotach. Gildie pozwalają realizować wspólny cel dwudziestu treningów, zarządzać rolami i śledzić ranking gildii. Ekonomia jest chroniona w bazie danych: monety i prestiż przechodzą wyłącznie przez RPC, podlegają dziennym limitom i triggerowi ochronnemu, a nagrody są idempotentne, więc klient nie może dowolnie zmienić salda.',
    'Bezpieczeństwo i jakość są w projekcie traktowane jako element architektury. Polityki RLS ograniczają dostęp do profilu wyłącznie do właściciela, a operacje wymagające podwyższonych uprawnień — ranking, arena i gildie — działają przez funkcje SECURITY DEFINER, przy czym klucz service_role nie występuje w kodzie klienta. Jakość pilnuje zestaw 103 testów jednostkowych w 11 plikach, testy E2E Playwright, audyt kontrastu i budżet bundla, uruchamiane w CI. Dzięki temu każda zmiana przechodzi przez powtarzalną bramkę jakości przed zbudowaniem aplikacji i debug APK.',
    'Zbudowana wersja przechodzi wszystkie założone sprawdzenia: 103 testy, build w 10,01 sekundy, 300,6 kilobajta zasobów gzip i 65 pozycji w precache PWA. Z perspektywy użytkownika działają konto, onboarding, reset hasła i usunięcie konta, trening z planem tygodnia, tryb offline i rekordy, pełna dieta z listą zakupów, skanerem EAN i zmianą celu oraz Arena 2.0, ranking i gildie. Dostępna jest też instalowalna PWA z banerem aktualizacji i zbudowany debug APK dla Androida.',
    'Podsumowując, cel pracy został osiągnięty: FitQuest łączy trening, dietę i grywalizację w jedną spójną aplikację webowo-mobilną z bezpiecznym backendem. Realny wysiłek przekłada się na rozwój postaci i rywalizację, a web, PWA i Android korzystają z tego samego modelu danych. W dalszym rozwoju planuję powiadomienia push po stronie serwera, testy na fizycznych urządzeniach Android oraz rozbudowę katalogów ćwiczeń, produktów i sezonów. Dziękuję za uwagę i zapraszam do pytań.',
]
for idx, (slide, note) in enumerate(zip(prs.slides, notes), 1):
    tf = slide.notes_slide.notes_text_frame
    tf.clear()
    p0 = tf.paragraphs[0]
    r0 = p0.add_run()
    r0.text = f"SLAJD {idx}/12 \u2014 NOTATKI PRELEGENTA"
    r0.font.name = "Calibri"
    r0.font.size = Pt(12)
    r0.font.bold = True
    r0.font.color.rgb = RGBColor(0x1F, 0x3A, 0x5F)
    p1 = tf.add_paragraph()
    r1 = p1.add_run()
    r1.text = note
    r1.font.name = "Calibri"
    r1.font.size = Pt(14)
    r1.font.color.rgb = RGBColor(0x1F, 0x1F, 0x1F)

prs.core_properties.title = "FitQuest — prezentacja projektu inżynierskiego"
prs.core_properties.subject = "Trening siłowy, dieta i grywalizacja RPG w aplikacji webowo-mobilnej"
prs.core_properties.keywords = "FitQuest, React, Supabase, PWA, Android, grywalizacja, Arena 2.0"

prs.save(os.path.join(OUT, "FitQuest_prezentacja.pptx"))
print("saved", os.path.join(OUT, "FitQuest_prezentacja.pptx"))
