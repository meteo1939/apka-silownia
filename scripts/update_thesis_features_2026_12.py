"""Aktualizacja pracy inzynierskiej po dodaniu planu na dzis, grywalizacji i asystenta diety.

Skrypt uruchamia sie raz na aktualnym pliku DOCX. Zmienia tresc istniejacych
akapitow, dodaje nowe akapity w miejscach oznaczonych przez sasiednie sekcje
oraz aktualizuje tabele. Nie dodaje nowych naglowkow, rysunkow ani tabel, wiec
spis tresci i spisy pozostaja strukturalnie bez zmian (odswiezane sa tylko
numery stron).
"""

from __future__ import annotations

import copy
import shutil
import sys
from pathlib import Path

from docx import Document
from docx.oxml.ns import qn

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(r"E:\Apka silownia")
DOCX = ROOT / "praca_inzynierska" / "FitQuest_praca_inzynierska.docx"
BACKUP = Path(r"C:\Users\matek\AppData\Local\Temp\opencode\FitQuest_praca_inzynierska.pre_features.docx")

doc = Document(DOCX)

if any(p.text.strip().startswith("Plan na dziś.") for p in doc.paragraphs):
    raise SystemExit("Dokument już zawiera nowe sekcje — przywróć kopię przed ponownym uruchomieniem.")


def set_text(par, text: str) -> None:
    rpr = None
    if par.runs and par.runs[0]._element.rPr is not None:
        rpr = copy.deepcopy(par.runs[0]._element.rPr)
    for run in list(par.runs):
        run._element.getparent().remove(run._element)
    run = par.add_run(text)
    if rpr is not None:
        run._element.insert(0, rpr)


def make_like(reference):
    p = doc.add_paragraph(style=reference.style)
    if reference._p.pPr is not None:
        p._p.insert(0, copy.deepcopy(reference._p.pPr))
    return p


def insert_after(reference, parts):
    if isinstance(parts, str):
        parts = [(parts, False)]
    p = make_like(reference)
    base_rpr = None
    if reference.runs and reference.runs[0]._element.rPr is not None:
        base_rpr = copy.deepcopy(reference.runs[0]._element.rPr)
    for text, bold in parts:
        run = p.add_run(text)
        if base_rpr is not None:
            run._element.insert(0, copy.deepcopy(base_rpr))
        run.bold = bold
    reference._p.addnext(p._p)
    return p


def insert_many(reference, blocks):
    last = reference
    for block in blocks:
        last = insert_after(last, block)
    return last


def find(prefix: str):
    target = " ".join(prefix.replace("\u00a0", " ").split())
    for par in doc.paragraphs:
        text = " ".join(par.text.replace("\u00a0", " ").split())
        if text.startswith(target):
            return par
    raise SystemExit(f"Nie znaleziono akapitu: {prefix}")


def set_cell(cell, text: str) -> None:
    p = cell.paragraphs[0]
    rpr = None
    if p.runs and p.runs[0]._element.rPr is not None:
        rpr = copy.deepcopy(p.runs[0]._element.rPr)
    for child in list(p._p):
        if child.tag != qn("w:pPr"):
            p._p.remove(child)
    for extra in cell.paragraphs[1:]:
        cell._tc.remove(extra._p)
    run = p.add_run(text)
    if rpr is not None:
        run._element.insert(0, rpr)


def append_row(table, values):
    template = copy.deepcopy(table.rows[-1]._tr)
    table._tbl.append(template)
    row = table.rows[-1]
    for cell, value in zip(row.cells, values):
        set_cell(cell, value)
    return row


def insert_row_before(table, before_idx, values):
    template = copy.deepcopy(table.rows[before_idx]._tr)
    table.rows[before_idx]._tr.addprevious(template)
    row = table.rows[before_idx]
    for cell, value in zip(row.cells, values):
        set_cell(cell, value)
    return row


def replace_rows(table, rows):
    template = copy.deepcopy(table.rows[1]._tr)
    for tr in list(table._tbl.findall(qn("w:tr")))[1:]:
        table._tbl.remove(tr)
    for values in rows:
        table._tbl.append(copy.deepcopy(template))
        row = table.rows[-1]
        for cell, value in zip(row.cells, values):
            set_cell(cell, value)


def row_by_first(table, value):
    for row in table.rows:
        if row.cells[0].text.strip() == value:
            return row
    raise SystemExit(f"Brak wiersza {value}")


BACKUP.parent.mkdir(parents=True, exist_ok=True)
shutil.copy2(DOCX, BACKUP)

# ---------------------------------------------------------------------------
# Wstęp i wymagania
# ---------------------------------------------------------------------------

set_text(find("Niniejsza praca ma na celu"), (
    "Niniejsza praca ma na celu zaprojektowanie i zaimplementowanie aplikacji webowo-mobilnej "
    "o nazwie FitQuest, łączącej funkcje dziennika treningowego, trackera kalorii i zaawansowanego "
    "systemu grywalizacji opartego na mechanikach RPG. Aplikacja umożliwia użytkownikowi rozwijanie "
    "wirtualnej postaci – gladiatora – poprzez wykonywanie realnych ćwiczeń siłowych, rywalizację "
    "na Arenie Gladiatorów oraz zdobywanie ekwipunku na Czarnym Rynku. W kolejnej iteracji dodano "
    "plan treningowy dopasowany do wybranych partii mięśni, rozbudowane mechaniki retencji graczy "
    "oraz opcjonalnego asystenta diety i treningu opartego na modelu językowym. Projekt dostępny jest "
    "zarówno w przeglądarce, jak i jako aplikacja hybrydowa na Androida."
))

set_text(find("Zakres niniejszej pracy obejmuje"), (
    "Zakres niniejszej pracy obejmuje: analizę istniejących rozwiązań, dobór technologii, projekt "
    "architektury systemu z bazą danych, implementację modułów aplikacji, mechanizmy retencji "
    "i opcjonalną warstwę AI oraz testy funkcjonalne. Rozdział pierwszy wprowadza w tematykę treningu "
    "siłowego, grywalizacji i mobilnych aplikacji fitness. Rozdział drugi charakteryzuje wymagania "
    "systemu. Rozdział trzeci opisuje technologie. Rozdział czwarty – implementację. Rozdział piąty – "
    "testy i wyniki."
))

set_text(find("Dziennik treningowy obejmuje bazę"), (
    "Dziennik treningowy obejmuje bazę 32 ćwiczeń z metadanymi sprzętu i złożoności, sześć planów "
    "(FBW, PPL, Upper/Lower, Bro Split, Trening w Domu, Trening z Hantlami), aktywną sesję, zapis "
    "serii, historię i analizę postępów. Sesja jest zapisywana lokalnie po każdej zmianie, a po "
    "zakończeniu trafia do tabeli workouts wraz z objętością, EXP i rekordami osobistymi. Widok "
    "treningu oferuje dodatkowo plan na dziś: użytkownik wybiera partie, a aplikacja układa "
    "deterministyczny plan lokalny, który może opcjonalnie dopracować model AI."
))

set_text(find("Grywalizacja opiera się na doświadczeniu"), (
    "Grywalizacja opiera się na doświadczeniu, poziomach, prestiżu, monetach, osiągnięciach i serii "
    "dni. EXP trafia do poziomu globalnego oraz do partii mięśniowych zaangażowanych w trening; próg "
    "awansu wynosi 100 × poziom. Prestiż i monety są przyznawane za walki, a osiągnięcia za pierwszy "
    "trening, dużą objętość, rekord osobisty i inne zdarzenia. Mechanizmy uzupełniają wyzwania "
    "tygodnia, miesięczny sezon, bonus dzienny z tarczami serii, tytuły oraz wyzwania 1 na 1 ze "
    "znajomym."
))

set_text(find("Ekwipunek obejmuje trzy sloty"), (
    "Ekwipunek obejmuje trzy sloty: broń, pancerz i akcesorium. Przedmioty powstają z 18 szablonów "
    "i mają rzadkość Common, Rare, Epic lub Legendary, która mnoży wartość statystyki. Czarny Rynek "
    "oferuje trzy skrzynie za monety, a założone przedmioty zwiększają statystyki bojowe na arenie. "
    "Bonusy z ekwipunku zwiększają również EXP z treningu i szansę na łup."
))

set_text(find("Moduł żywieniowy oblicza BMR"), (
    "Moduł żywieniowy oblicza BMR uproszczonym wzorem Mifflina-St Jeora, mnoży go przez współczynnik "
    "aktywności zależny od liczby dni treningowych i koryguje o nadwyżkę lub deficyt. Użytkownik "
    "zapisuje posiłki z bazy 54 produktów, a dziennik pokazuje kalorie oraz makroskładniki. Asystent "
    "diety proponuje posiłki na podstawie pozostałych makro, a parser opisu liczy kalorie i makro "
    "z tekstu; warstwa AI jest opcjonalna i zawsze ma lokalny fallback."
))

# Tabela 2.2 — nowe wymagania
requirements = doc.tables[1]
for values in [
    ("WF-29", "Plan na dziś: wybór partii mięśniowych, deterministyczny plan lokalny i opcjonalne dopracowanie AI z walidacją katalogu", "P1", "trening, AI"),
    ("WF-30", "Wyzwania tygodnia, skrzynia tygodnia i przepustka sezonowa z 30 poziomami", "P1", "grywalizacja"),
    ("WF-31", "Bonus dzienny, tarcze serii i wyzwanie 1 na 1 ze znajomym", "P2", "grywalizacja"),
    ("WF-32", "13 osiągnięć z rzadkością, wybierane tytuły, dywizje areny i bonusy ekwipunku", "P2", "grywalizacja, arena, ekwipunek"),
    ("WF-33", "Asystent diety: propozycje lokalne, preferencje i opcjonalne AI z walidacją katalogu", "P1", "żywienie, AI"),
    ("WF-34", "Szacowanie kalorii i makro z opisu posiłku oraz dodanie wyniku do dziennika", "P1", "żywienie"),
    ("WF-35", "Opcjonalny asystent AI z limitem 3 zapytań dziennie, zgodą i fallbackiem lokalnym", "P1", "AI, bezpieczeństwo"),
]:
    append_row(requirements, values)

# Tabela 2.3 — liczba testów
nonfunctional = doc.tables[2]
set_cell(row_by_first(nonfunctional, "WNF-06").cells[3], "TypeScript strict, ESLint, 98 testów jednostkowych, CI")

# ---------------------------------------------------------------------------
# 4.3 Model danych
# ---------------------------------------------------------------------------

set_text(find("Model danych opiera się"), (
    "Model danych opiera się na relacyjnej bazie PostgreSQL. Składa się z siedmiu tabel podstawowych: "
    "profiles, muscle_stats, workouts, meals, achievements, inventory i equipped_items. Tabela "
    "auth.users, zarządzana przez Supabase Auth, jest powiązana z tabelą profiles relacją jeden do "
    "jednego. Rysunek 4.2 przedstawia diagram encji. Poza modelem podstawowym migracje AI dodają dwie "
    "tabele pomocnicze: ai_usage (dzienny licznik zapytań) i ai_insights (cache analizy tygodnia)."
))

db_table = doc.tables[7]
set_cell(row_by_first(db_table, "profiles").cells[1], "id, username, height, weight, level, total_exp, coins, prestige, arena_fights_left, ai_enabled, ai_consent_at")
set_cell(row_by_first(db_table, "inventory").cells[1], "user_id, name, type, rarity, stat_boost_stat, stat_boost_value")
append_row(db_table, ("ai_usage", "user_id, usage_date, count", "dzienny licznik zapytań AI", "N:1 do profiles"))
append_row(db_table, ("ai_insights", "user_id, kind, period_key, context_hash, prompt_version, headline, summary, actions, expires_at", "cache analizy tygodnia", "N:1 do profiles"))

# ---------------------------------------------------------------------------
# 4.5 Stan, synchronizacja i AI
# ---------------------------------------------------------------------------

ai_anchor = find("Obsługa błędów jest realizowana")
insert_many(ai_anchor, [
    ("Opcjonalna warstwa AI jest wydzielona do funkcji brzegowej ai-coach w środowisku Deno. Funkcja "
     "działa z verify_jwt: true, sprawdza zgodę użytkownika w profilu (ai_enabled, ai_consent_at) "
     "i egzekwuje dzienny limit przez funkcję RPC consume_ai_quota: trzy zapytania na użytkownika "
     "i sześćdziesiąt globalnie. Klucze dostawców są przechowywane wyłącznie jako sekrety Supabase. "
     "Głównym dostawcą jest Groq, a opcjonalnym fallbackiem Cloudflare Workers AI [35], [36]."),
    ("Funkcja obsługuje trzy rodzaje zapytań: weekly_review, workout_plan i meal_plan. Analiza tygodnia "
     "jest cache'owana w tabeli ai_insights na siedem dni, natomiast plany treningowe i posiłków nie są "
     "zapisywane, ponieważ zależą od bieżącego stanu dnia. Każda odpowiedź jest walidowana po stronie "
     "serwera i klienta; nazwy ćwiczeń i produktów muszą pochodzić z katalogów aplikacji, a makro "
     "posiłków jest przeliczane lokalnie. Przy błędzie dostawcy, braku klucza lub przekroczeniu limitu "
     "klient wraca do silnika lokalnego."),
    ("Stan grywalizacji jest przechowywany w user_metadata (klucz gamification) i buforowany lokalnie. "
     "Przy każdym odczycie jest normalizowany do bieżącego tygodnia i miesiąca, dzięki czemu wyzwania "
     "i sezon odnawiają się bez migracji bazy. Operacje na złocie, EXP i posiłkach są serializowane "
     "w kolejce, co zapobiega utracie nagród przy równoległych żądaniach."),
])

# ---------------------------------------------------------------------------
# 4.6 Moduł treningowy i plan na dziś
# ---------------------------------------------------------------------------

set_text(find("Baza ćwiczeń zawiera 23 pozycje"), (
    "Baza ćwiczeń zawiera 32 pozycje przypisane do sześciu grup: klatki piersiowej, pleców, nóg, ramion, "
    "barków i brzucha. Rozkład wynosi pięć ćwiczeń dla klatki, po sześć dla pleców, nóg, ramion, barków "
    "i trzy dla brzucha. Każde ćwiczenie ma nazwę, grupę mięśniową, opis techniczny, wymagany sprzęt "
    "(masa ciała, hantle lub pełna siłownia) oraz flagę ćwiczenia złożonego. Opisy są tłumaczone na "
    "język angielski razem z interfejsem. Baza jest stała w kodzie, więc wyszukiwanie i filtrowanie "
    "odbywa się lokalnie i nie wymaga zapytań do sieci."
))

training_anchor = find("Po zapisie trening trafia do historii")
insert_many(training_anchor, [
    [("Plan na dziś. ", True), (
        "Widok treningu pozwala wybrać partie mięśniowe, które użytkownik chce ćwiczyć danego dnia. "
        "Generator lokalny filtruje katalog po dostępnym sprzęcie (masa ciała, hantle, pełna siłownia), "
        "sortuje ćwiczenia złożone przed izolowanymi i dobiera od trzech do sześciu pozycji. Liczba "
        "serii zależy od poziomu (3 lub 4), a powtórzenia od celu (8 dla masy, 12 dla utrzymania, "
        "15 dla redukcji). Kolejne naciśnięcia przycisku obracają warianty, dzięki czemu plan nie jest "
        "za każdym razem identyczny.", False)],
    [("Algorytm lokalny. ", True), (
        "Generator korzysta z metadanych ćwiczeń: partii, wymaganego sprzętu i flagi ćwiczenia "
        "złożonego. Dla każdej wybranej partii buduje kolejkę kandydatów, a następnie przeplata partie, "
        "aby plan był zbalansowany. Ćwiczenia izolowane trafiają na koniec. Plan zawiera podsumowanie "
        "liczby ćwiczeń i serii oraz ostrzeżenie, że nie jest poradą medyczną.", False)],
    [("Opcjonalne AI. ", True), (
        "Jeżeli użytkownik wyraził zgodę i nie wyczerpał limitu, może poprosić model o dopracowanie "
        "planu. Do funkcji ai-coach trafia wyłącznie kontekst zagregowany: wybrane partie, cel, poziom, "
        "sprzęt, liczba dni treningowych oraz serie i dni od ostatniego treningu danej partii. Nie są "
        "wysyłane nazwa użytkownika, e-mail, notatki ani historia pojedynczych serii.", False)],
    [("Walidacja i rozpoczęcie. ", True), (
        "Odpowiedź modelu jest sprawdzana względem serwerowego katalogu ćwiczeń. Nieznana nazwa, zbyt "
        "duża liczba serii lub brak pokrycia wybranych partii powodują odrzucenie planu i powrót do "
        "wersji lokalnej. Zaakceptowany plan uruchamia sesję z identyfikatorem suggested_plan; "
        "ukończenie co najmniej 80% zaplanowanych serii jest liczone jako realizacja planu i prowadzi "
        "do osiągnięcia Plan Master.", False)],
])

# ---------------------------------------------------------------------------
# 4.7 Grywalizacja
# ---------------------------------------------------------------------------

set_text(find("Grywalizacja jest zbudowana z pięciu"), (
    "Grywalizacja obejmuje dziesięć powiązanych mechanizmów: doświadczenie, poziomy globalne "
    "i mięśniowe, prestiż, monety, osiągnięcia, wyzwania tygodnia, sezon, bonus dzienny, tarcze serii "
    "i wyzwania znajomych. Uzupełnia je ekwipunek, który wpływa na walkę i na nagrody z treningu. "
    "Mechanizmy mają wzmacniać regularność i poczucie postępu, a nie zastępować rzeczywistego treningu. "
    "W przeglądzie badań Johnson i współautorzy wskazują, że grywalizacja w aplikacjach zdrowotnych "
    "działa najlepiej, gdy nagrody są powiązane z realnym zachowaniem i gdy użytkownik widzi sensowny "
    "postęp [2]."
))

set_text(find("Osiągnięcia są przyznawane"), (
    "Osiągnięcia są przyznawane za konkretne zdarzenia i mają cztery rzadkości: Common, Rare, Epic "
    "i Legendary. W aplikacji jest trzynaście odznak: First Steps, Early Bird, Night Owl, Heavy Lifter, "
    "Weekly Warrior, Streak 7, PR Hunter, Iron Month, Volume King, Plan Master, Streak 30, Century Club "
    "i Season Champion. Rzadkość wpływa na kolor oznaczenia, a część odznak odblokowuje tytuł wyświetlany "
    "przy nicku. Tytuł można wybrać w sekcji Osiągnięcia; pierwszy zdobyty tytuł jest ustawiany "
    "automatycznie. Osiągnięcia są zapisywane w tabeli achievements, a ich duplikaty blokuje unikalny "
    "indeks oraz kolejka przyznawania."
))

set_text(find("Seria dni jest liczona"), (
    "Seria dni jest liczona na podstawie daty logowania. Jeśli użytkownik zaloguje się następnego dnia, "
    "seria rośnie o jeden. Jeśli przerwa jest dłuższa niż jeden dzień, seria zostaje wyzerowana, chyba "
    "że użytkownik ma tarczę serii. Tarcza chroni jeden opuszczony dzień, jest zużywana automatycznie "
    "i można ją kupić za złoto (maksymalnie dwie). Kamienie milowe wynoszą 3, 7, 14, 30, 60, 100 i 365 "
    "dni. Postęp do kolejnego kamienia jest pokazywany na pulpicie."
))

gamification_anchor = find("Seria dni jest liczona")
insert_many(gamification_anchor, [
    [("Wyzwania tygodnia. ", True), (
        "Co tydzień aplikacja wybiera deterministycznie trzy zadania z puli dziesięciu. Są to między "
        "innymi liczba treningów, liczba serii, objętość, rekordy osobiste, liczba partii, aktywne dni, "
        "serie na brzuch lub nogi, treningi z planu oraz utrzymanie serii. Postęp jest liczony "
        "z ukończonych treningów w tygodniu od poniedziałku do niedzieli. Odebranie wyzwania przyznaje "
        "złoto i EXP, a ukończenie wszystkich trzech odblokowuje skrzynię tygodnia z rzadkim "
        "przedmiotem. Ten sam tydzień daje te same zadania na każdym urządzeniu.", False)],
    [("Przepustka sezonowa. ", True), (
        "Sezon trwa miesiąc kalendarzowy i ma trzydzieści poziomów. EXP sezonu pochodzi z zapisanych "
        "treningów; każdy poziom wymaga 200 punktów. Nagrody obejmują złoto oraz skrzynie na poziomach "
        "będących wielokrotnością pięciu, a poziom trzydziesty daje epicki przedmiot i dodatkowe złoto. "
        "Odebrane poziomy są zapisywane w stanie gry, a nowy miesiąc automatycznie resetuje listę. "
        "Dzięki temu użytkownik ma długoterminowy cel niezależny od pojedynczego treningu.", False)],
    [("Bonus dzienny i tarcze. ", True), (
        "Bonus dzienny działa w cyklu siedmiu dni. Kolejne dni dają rosnące złoto i EXP, a siódmy dzień "
        "— rzadki przedmiot i tarczę serii. Bonus można odebrać raz dziennie; przerwanie cyklu "
        "rozpoczyna go od nowa. Tarcze serii są drugim mechanizmem retencji: chronią ciągłość serii po "
        "jednym opuszczonym dniu i można je kupić za 150 złota, maksymalnie dwie.", False)],
    [("Wyzwanie ze znajomym. ", True), (
        "Użytkownik może wybrać znajomego i cel od trzech do pięciu treningów w bieżącym tygodniu. "
        "Postęp jest liczony z własnych treningów, a po osiągnięciu celu nagroda wynosi 120 złota i 120 "
        "EXP. Aplikacja przygotowuje treść wyzwania do skopiowania, ale nie wysyła wiadomości "
        "automatycznie. Wyzwanie jest zapisane w stanie gry i odnawia się w kolejnym tygodniu.", False)],
    [("Podsumowanie treningu. ", True), (
        "Po zakończeniu sesji modal podsumowania pokazuje nie tylko EXP, objętość i rekordy, lecz także "
        "rozbicie bonusu z ekwipunku, nowo ukończone wyzwania, zdobyte osiągnięcia i tytuły oraz postęp "
        "sezonu. Dzięki temu wszystkie mechaniki nagradzają ten sam realny wysiłek i są widoczne "
        "w jednym miejscu.", False)],
])

# ---------------------------------------------------------------------------
# 4.8 Arena i 4.9 Ekwipunek
# ---------------------------------------------------------------------------

arena_anchor = find("Limit walk jest przechowywany")
insert_after(arena_anchor, (
    "Dodatkowo prestiż jest mapowany na sześć dywizji areny: Brąz (0), Srebro (800), Złoto (2000), "
    "Platyna (4000), Diament (7000) i Mistrz (11 000). Dywizja jest wyświetlana nad listą przeciwników "
    "wraz z paskiem postępu do awansu. Ranga prestiżu pozostaje osobnym oznaczeniem w nagłówku areny, "
    "a dywizja porządkuje długoterminową progresję gracza."
))

equipment_anchor = find("Założenie przedmiotu aktualizuje")
insert_after(equipment_anchor, (
    "Założone przedmioty mają teraz także wpływ na trening. Każdy przedmiot dodaje procent EXP zależny "
    "od rzadkości: Common 1%, Rare 2%, Epic 3%, Legendary 5%, maksymalnie 15% łącznie. Ekwipunek "
    "zwiększa też szansę na łup po treningu z 30% do 33% oraz może wymusić co najmniej rzadki "
    "przedmiot. Bonus jest widoczny w nagłówku ekwipunku i w podsumowaniu sesji, a jego wartość jest "
    "doliczana przed zapisem EXP."
))

# ---------------------------------------------------------------------------
# 4.10 Moduł żywieniowy
# ---------------------------------------------------------------------------

set_text(find("Baza produktów zawiera 31 pozycji"), (
    "Baza produktów zawiera 54 pozycje: pieczywo, zboża, mięsa, ryby, nabiał, warzywa, owoce, strączki, "
    "orzechy i tłuszcze. Każdy produkt ma kalorie oraz białko, węglowodany i tłuszcze na 100 g, "
    "domyślną porcję i listę aliasów używanych przez parser. Użytkownik może wyszukać produkt, podać "
    "masę porcji i dodać go do dziennika. Aplikacja przelicza wartości proporcjonalnie do masy. Dostępne "
    "są również trzy szybkie zestawy: Śniadanie Siłacza, Obiad Gladiatora i Białkowy Shake."
))

set_text(find("Dziennik pokazuje spożycie kalorii"), (
    "Dziennik pokazuje spożycie kalorii, pozostały limit oraz paski postępu białka, tłuszczów "
    "i węglowodanów. Przekroczenie limitu kalorii jest sygnalizowane kolorem czerwonym, zarezerwowanym "
    "w aplikacji wyłącznie dla błędów i działań destrukcyjnych. Lista posiłków pozwala usunąć pozycję, "
    "co koryguje licznik kalorii w profilu. Dzienny licznik jest wyrównywany przy ładowaniu danych na "
    "podstawie dzisiejszych posiłków, dzięki czemu resetuje się po zmianie daty. Zapis i usuwanie "
    "posiłków są serializowane, aby równoległe operacje nie zgubiły kalorii."
))

diet_anchor = find("Dziennik pokazuje spożycie kalorii")
insert_many(diet_anchor, [
    [("Asystent diety. ", True), (
        "Karta Plan posiłków pokazuje pozostałe kalorie i makro na podstawie celu z onboardingu oraz "
        "dzisiejszych posiłków. Użytkownik wybiera preferencję: zrównoważoną, wysokobiałkową, "
        "wegetariańską, wegańską lub niskowęglowodanową. Generator lokalny korzysta z szablonów posiłków "
        "i skaluje gramatury do pozostałego budżetu, zwracając dwie propozycje na najbliższy posiłek. "
        "Propozycje można dodać do dziennika jednym przyciskiem; makro jest wtedy zapisywane w kolumnach "
        "protein, carbs i fat.", False)],
    [("Liczenie z opisu. ", True), (
        "Drugi tryb pozwala opisać posiłek w naturalnym języku, na przykład „pierś z kurczaka 200 g, ryż "
        "biały 100 g, oliwa 10 g”. Parser dopasowuje polskie i angielskie aliasy produktów, rozpoznaje "
        "gramy, kilogramy, mililitry, sztuki, kromki, łyżki, szklanki i garści, a następnie sumuje "
        "kalorie i makro z katalogu. Wynik pokazuje dopasowane produkty oraz ostrzeżenie o nieznanych "
        "fragmentach. Obliczenia są deterministyczne i nie wymagają internetu.", False)],
    [("Opcjonalne AI w diecie. ", True), (
        "Przy włączonej zgodzie użytkownik może poprosić model o dwie alternatywne propozycje. Funkcja "
        "meal_plan otrzymuje wyłącznie cel, preferencję, pozostałe kalorie i makro oraz liczbę posiłków "
        "dnia; nie otrzymuje nazw posiłków ani notatek. Model może wybrać wyłącznie produkty z katalogu "
        "przekazanego w zapytaniu, a makro jest ponownie liczone po stronie klienta. Przy limicie, "
        "błędzie dostawcy lub odrzuceniu walidacji aplikacja wraca do propozycji lokalnych. Preferencja "
        "diety jest zapisywana lokalnie dla danego użytkownika.", False)],
])

# ---------------------------------------------------------------------------
# 4.11 Personalizacja pulpitu
# ---------------------------------------------------------------------------

set_text(find("Personalizacja obejmuje wybór języka"), (
    "Personalizacja obejmuje wybór języka polskiego lub angielskiego, ikony bohatera, koloru obramowania "
    "awatara oraz układu pulpitu. Układ pulpitu składa się z dziesięciu sekcji: seria, bonus dzienny, "
    "wyzwania tygodnia, sezon, wyzwanie ze znajomym, parametry życiowe, heatmapa, osiągnięcia, "
    "ekwipunek i mięśnie. Użytkownik może zmieniać kolejność sekcji, ukrywać je i przywracać domyślny "
    "układ. Funkcje normalizeDashboardLayout, moveSection, toggleSection i getWideSections dbają "
    "o poprawność kolejności i szerokości. Układ jest zapisywany lokalnie i przypisany do użytkownika."
))

# ---------------------------------------------------------------------------
# 4.14 Podsumowanie rozdziału
# ---------------------------------------------------------------------------

set_text(find("Rozdział przedstawił implementację aplikacji FitQuest"), (
    "Rozdział przedstawił implementację aplikacji FitQuest od architektury po poszczególne moduły. "
    "Aplikacja jest jednostronicową aplikacją React z backendem Supabase, buforem lokalnym i powłoką "
    "Capacitor dla Androida. Model danych obejmuje siedem tabel podstawowych oraz dwie tabele pomocnicze "
    "AI (ai_usage, ai_insights); każda tabela z danymi użytkownika jest chroniona polityką RLS. Trening "
    "jest zapisywany lokalnie, a następnie synchronizowany z chmurą; doświadczenie jest przyznawane "
    "dopiero po potwierdzeniu zapisu. Do tego dochodzą plan na dziś, mechanizmy retencji i asystent "
    "diety."
))

set_text(find("Najważniejsze mechanizmy zostały zaprojektowane"), (
    "Najważniejsze mechanizmy zostały zaprojektowane jako czytelne reguły: EXP zależy od liczby "
    "ćwiczeń, serii i objętości, poziom rośnie liniowo, arena mapuje partie mięśni na statystyki bojowe, "
    "a przedmioty mają rzadkość i mnożnik wartości. Plan na dziś łączy katalog ćwiczeń z opcjonalnym "
    "modelem, wyzwania i sezon domykają pętlę nagród, a asystent diety wykorzystuje ten sam mechanizm "
    "zgody i limitów AI. Dzięki temu system jest przewidywalny i możliwy do wyjaśnienia użytkownikowi. "
    "Jednocześnie aplikacja ma świadome ograniczenia: brak realnego multiplayera, brak pełnego "
    "kalendarza treningów, jeden dopracowany motyw ciemny i hybrydowa wersja Android."
))

# ---------------------------------------------------------------------------
# Rozdział 5 — testy
# ---------------------------------------------------------------------------

set_text(find("Testy jednostkowe są realizowane przez Vitest"), (
    "Testy jednostkowe są realizowane przez Vitest w środowisku Node [33]. Obejmują dziewięć plików "
    "i 98 przypadków testowych. Wszystkie testy zakończyły się powodzeniem; czas wykonania wyniósł około "
    "1,9 s. Tabela 5.2 przedstawia zakres testów."
))

test_table = doc.tables[12]
replace_rows(test_table, [
    ("dashboardLayout.test.ts", "8", "normalizacja, kolejność, widoczność i szerokość sekcji"),
    ("onboarding.test.ts", "12", "rekomendacja planu, makroskładniki, walidacja danych"),
    ("plural.test.ts", "8", "polskie formy liczby mnogiej i wyjątki 12–14"),
    ("workoutStorage.test.ts", "16", "1RM, statystyki sesji, rekordy, progresja, dekodowanie"),
    ("nutrition.test.ts", "7", "BMR, wiek domyślny, fallback, makra i format zgodności"),
    ("weeklyReview.test.ts", "6", "analiza tygodnia, reguły lokalne i fallback kontekstu"),
    ("planGenerator.test.ts", "7", "dobór ćwiczeń do partii, sprzęt, warianty i kontekst AI"),
    ("gamification.test.ts", "20", "wyzwania, sezon, bonus, tarcze, dywizje, ekwipunek, osiągnięcia"),
    ("diet.test.ts", "14", "katalog, cele, generator posiłków, parser opisu i walidacja AI"),
    ("razem", "98", "wszystkie testy zakończone powodzeniem w około 1,9 s"),
])

set_text(find("Testy modułu treningowego obejmują"), (
    "Testy modułu treningowego obejmują formatowanie daty, szacowanie 1RM wzorem Epleya, scalanie "
    "dziennika masy ciała, limit 366 wpisów, obliczanie statystyk sesji, wykrywanie rekordów osobistych, "
    "ignorowanie ćwiczeń bez ukończonych serii, sugestie progresji oraz dekodowanie danych w formacie "
    "nowym, starszym i awaryjnym. Testy planu sprawdzają dobór ćwiczeń do wybranych partii, filtrowanie "
    "sprzętu, warianty i walidację kontekstu AI. Testy grywalizacji obejmują normalizację tygodnia "
    "i sezonu, wyzwania, skrzynie, bonus dzienny, tarcze, dywizje, bonusy ekwipunku, osiągnięcia "
    "i wyzwania znajomych. Testy diety obejmują katalog, cele, generator posiłków, parser opisu "
    "i walidację odpowiedzi AI, a testy asystenta — analizę tygodnia i fallback."
))

scenario_table = doc.tables[13]
for values in [
    ("T-17", "Plan na dziś: wybór partii i sprzętu", "plan 3–6 ćwiczeń, start sesji, planId suggested_plan", "warianty i filtr sprzętu"),
    ("T-18", "Plan AI i fallback przy limicie", "plan z katalogu, walidacja, powrót do lokalnego przy 429", "wspólny limit 3/dzień"),
    ("T-19", "Wyzwania, sezon, bonus i tytuł", "odbiór nagród, zapis stanu, tytuł przy nicku", "stan w user_metadata"),
    ("T-20", "Asystent diety i parser opisu", "2 propozycje, 778 kcal z przykładu, dodanie i usunięcie posiłku", "preferencje i fallback AI"),
    ("T-21", "Wyzwanie ze znajomym", "postęp, kopia treści, nagroda", "brak automatycznych wiadomości"),
]:
    append_row(scenario_table, values)

set_text(find("Wyniki testów funkcjonalnych były zgodne"), (
    "Wyniki testów funkcjonalnych były zgodne z oczekiwaniami w zakresie objętym scenariuszami. "
    "Potwierdzono między innymi działanie planu na dziś, walidację planu AI i powrót do wersji lokalnej "
    "po wyczerpaniu limitu, zapis stanu wyzwań i sezonu, wybór tytułu oraz propozycje i parser diety. "
    "Nie stwierdzono błędów krytycznych, które uniemożliwiałyby korzystanie z aplikacji. Zaobserwowano "
    "ograniczenia opisane w podrozdziale 5.7."
))

set_text(find("Build produkcyjny został wykonany"), (
    "Build produkcyjny został wykonany po usunięciu katalogu dist i pamięci kompilatora TypeScript, aby "
    "pomiar nie korzystał z ciepłego cache. Pełny build z kontrolą typów i budową Vite zajął 21,92 s, "
    "a sama faza Vite 1,36 s. Vite przetworzył 1826 modułów. Wynikowy katalog dist zawiera 1 172 831 "
    "bajtów w 44 plikach, z czego 932 206 bajtów przypada na zasoby w katalogu assets. Po kompresji gzip "
    "zasoby zajmują 260 879 bajtów, czyli 28,0 procent rozmiaru surowego. Tabela 5.4 podsumowuje "
    "pomiary."
))

build_table = doc.tables[14]
replace_rows(build_table, [
    ("build", "czas pełnego builda", "21,92 s"),
    ("build", "faza Vite", "1,36 s"),
    ("build", "liczba przetworzonych modułów", "1826"),
    ("build", "rozmiar katalogu dist", "1 172 831 B (44 pliki)"),
    ("build", "rozmiar assets", "932 206 B"),
    ("build", "assets po kompresji gzip", "260 879 B (28,0%)"),
    ("build", "jsx-runtime (wspólny fragment)", "301,40 kB / 87,96 kB gzip"),
    ("build", "index", "187,41 kB / 59,75 kB gzip"),
    ("build", "CSS", "132,10 kB / 22,33 kB gzip"),
    ("build", "Dashboard / Workout / Arena", "67,32 / 46,58 / 28,44 kB"),
    ("build", "Calories / aiClient / diet", "32,58 / 23,78 / 14,3 kB"),
    ("Android", "debug APK", "4 605 423 B (4,39 MiB)"),
    ("PWA", "precache Workbox", "48 wpisów, 1126,53 KiB"),
    ("ładowanie", "DOMContentLoaded", "690 ms"),
    ("ładowanie", "load", "699 ms"),
    ("ładowanie", "transfer", "327 347 B"),
    ("ładowanie", "liczba zasobów", "15"),
    ("ładowanie", "rozmiar po dekompresji", "811 866 B"),
])

set_text(find("Największym wspólnym fragmentem jest jsx-runtime"), (
    "Największym wspólnym fragmentem jest jsx-runtime o rozmiarze 301,40 kB, który po kompresji zajmuje "
    "87,96 kB. Główny bundle index ma 187,41 kB (59,75 kB gzip), a arkusz CSS 132,10 kB (22,33 kB gzip). "
    "Kolejne miejsca zajmują strona pulpitu (67,32 kB), strona treningu (46,58 kB), strona diety "
    "(32,58 kB) i arena (28,44 kB). Podział na trasy działa: strony są ładowane jako osobne fragmenty, "
    "a ekran logowania nie pobiera kodu areny ani historii. Manifest PWA i precache obejmują 48 zasobów "
    "o łącznym rozmiarze 1126,53 KiB."
))

set_text(find("Pomiar ładowania strony logowania"), (
    "Pomiar ładowania strony logowania w lokalnym podglądzie wykazał 690 ms do zdarzenia "
    "DOMContentLoaded i 699 ms do zdarzenia load. Przeglądarka pobrała 15 zasobów o łącznym transferze "
    "327 347 bajtów i 811 866 bajtach po dekompresji. Pomiar nie obejmował opóźnień sieciowych, "
    "throttlingu ani wolnego urządzenia. W warunkach rzeczywistych czas będzie dłuższy, szczególnie na "
    "mobilnym internecie. Wynik należy traktować jako dolną granicę, a nie jako benchmark produkcyjny."
))

set_text(find("Testy jednostkowe wykonały 51 przypadków"), (
    "Testy jednostkowe wykonały 98 przypadków w około 1,9 s, co pozwala uruchamiać je często podczas "
    "developmentu. Build 21,92 s jest akceptowalny dla projektu tej skali, a faza Vite 1,36 s świadczy "
    "o sprawnym przetwarzaniu modułów. Główną szansą na redukcję rozmiaru jest podział tłumaczeń "
    "i ładowanie słownika dopiero po wyborze języka. Drugą szansą jest zastąpienie pełnego słownika "
    "opisów ćwiczeń krótszymi kluczami i pobieranie opisów z bazy."
))

set_text(find("WNF-05 (trwałość)"), (
    "WNF-05 (trwałość) potwierdzają Supabase, lokalny bufor z kolejką synchronizacji i precache PWA. "
    "WNF-06 (utrzymywalność) potwierdzają TypeScript, ESLint, podział na moduły, 98 testów jednostkowych "
    "i workflow CI. WNF-07 (kompatybilność) potwierdzają działanie w Chromium, konfiguracja Androida od "
    "API 24 oraz zbudowany debug APK; nie przeprowadzono testów na fizycznym urządzeniu. WNF-08 "
    "(prywatność) potwierdza ograniczenie odczytu profili do właściciela, brak zewnętrznych usług "
    "analitycznych oraz wysyłanie do modelu wyłącznie zagregowanych liczb. WNF-09 (skalowalność) "
    "potwierdzają indeksy, limity poziomów i walk oraz model JSONB. WNF-10 (koszt) potwierdza użycie "
    "open source i darmowego planu Supabase."
))

set_text(find("Wyniki potwierdzają, że aplikacja realizuje cel pracy"), (
    "Wyniki potwierdzają, że aplikacja realizuje cel pracy. Użytkownik może założyć konto, zresetować "
    "hasło, przejść onboarding, wybrać plan lub ułożyć plan na dziś, zapisać trening, zdobyć "
    "doświadczenie, rozwinąć postać, odebrać wyzwanie, awansować w sezonie, stoczyć walkę, zdobyć "
    "ekwipunek, zapisać posiłek lub opisać go tekstem, sprawdzić postępy i usunąć konto. Dane są "
    "przechowywane w Supabase i chronione przez RLS. Aplikacja działa w przeglądarce jako instalowalna "
    "PWA, a wersja Android została zbudowana do debug APK."
))

set_text(find("Najważniejsze ograniczenia mają charakter zakresowy"), (
    "Najważniejsze ograniczenia mają charakter zakresowy. Ranking korzysta z danych symulowanych, więc "
    "nie jest rzeczywistym rankingiem użytkowników. Arena jest symulacją lokalną, a nie multiplayerem. "
    "Szablony planów są punktem startowym sesji, a nie pełnym kalendarzem tygodniowym. Warstwa AI "
    "korzysta z darmowych limitów dostawcy, więc może być chwilowo niedostępna; aplikacja zawsze wraca "
    "do wyniku lokalnego. Parser żywieniowy opiera się na katalogu i nie rozpoznaje dań spoza listy "
    "aliasów, dlatego przewidziano ręczny formularz. Moduł żywieniowy przechowuje makroskładniki "
    "w kolumnach i obsługuje starszy format nazwy, ale nie oferuje historii dni. Obliczenia BMR "
    "przyjmują stały wiek 30 lat. Jeden motyw upraszcza interfejs, ale ogranicza personalizację "
    "wizualną."
))

set_text(find("Rozdział przedstawił strategię, środowisko i wyniki testów"), (
    "Rozdział przedstawił strategię, środowisko i wyniki testów. 98 testów jednostkowych zakończyło się "
    "powodzeniem, build produkcyjny jest poprawny i zajmuje 21,92 s, a zasoby po kompresji mają 260 879 "
    "bajtów. Testy funkcjonalne potwierdziły działanie konta, treningu, planu na dziś, areny, "
    "ekwipunku, żywienia, asystenta diety, wyzwań, sezonu, postępów i trybu offline. Testy "
    "bezpieczeństwa potwierdziły, że klucz publiczny nie pozwala na odczyt profili, a funkcja triggera "
    "rejestracji nie jest dostępna dla klienta."
))

# ---------------------------------------------------------------------------
# Podsumowanie
# ---------------------------------------------------------------------------

set_text(find("Trzecim wynikiem jest zestaw mechanizmów"), (
    "Trzecim wynikiem jest zestaw mechanizmów jakości i bezpieczeństwa, które zostały nie tylko "
    "zaprojektowane, lecz także sprawdzone. Aplikacja ma 98 testów jednostkowych obejmujących logikę "
    "układu pulpitu, onboarding, pluralizację, moduł treningowy, plan na dziś, grywalizację, dietę oraz "
    "obliczenia BMR i makroskładników. Build produkcyjny jest poprawny, a jego rozmiar po kompresji "
    "wynosi 260 879 bajtów. Testy funkcjonalne potwierdziły działanie konta, resetu hasła, usuwania "
    "konta, treningu, planu AI, areny, ekwipunku, żywienia, asystenta diety, wyzwań, sezonu, postępów, "
    "rankingu, trybu offline, języka i responsywności. Kontrola bezpieczeństwa wykazała, że klucz "
    "publiczny anon nie pozwala na odczyt profili innych użytkowników, funkcja triggera rejestracji nie "
    "jest dostępna dla klienta, a w buildzie nie występuje klucz service_role. W trakcie prac wykryto "
    "i usunięto politykę publicznego odczytu profili, która pozwalała na pobranie danych "
    "antropometrycznych i listy znajomych. Był to błąd konfiguracji RLS, a nie błąd logiki aplikacji, co "
    "potwierdza, że polityki bezpieczeństwa wymagają niezależnego testowania, nawet jeśli korzysta się "
    "z dojrzałego dostawcy backendu."
))

set_text(find("Odpowiadając na pytanie o cel pracy"), (
    "Odpowiadając na pytanie o cel pracy, można stwierdzić, że został on zrealizowany w zakresie "
    "funkcjonalnym i technicznym. Aplikacja umożliwia założenie konta, reset hasła, przeprowadzenie "
    "onboardingu, wybór planu lub ułożenie planu na dziś, zapis treningu, zdobycie doświadczenia, rozwój "
    "postaci, walkę na arenie, zdobycie ekwipunku, zapis posiłku lub oszacowanie go z opisu, analizę "
    "postępów i usunięcie konta. Dane są przechowywane w chmurze i chronione politykami RLS, a aplikacja "
    "działa w przeglądarce jako PWA oraz została zbudowana do debug APK na Androida. Jednocześnie praca "
    "nie dowodzi, że rozwiązanie poprawia regularność treningów w populacji użytkowników. Takie "
    "twierdzenie wymagałoby badania z udziałem grupy kontrolnej i dłuższej obserwacji. Wyniki mają "
    "charakter techniczny: potwierdzają poprawność implementacji i zgodność z wymaganiami, a nie "
    "skuteczność motywacyjną w skali społecznej."
))

# ---------------------------------------------------------------------------
# Bibliografia
# ---------------------------------------------------------------------------

bibliography = doc.paragraphs[-1]
# Wstawiamy po ostatnim wpisie bibliografii, przed nagłówkiem spisu rysunków.
last_bib = None
for par in doc.paragraphs:
    if par.style.name == "Bibliografia" and par.text.strip().startswith("[34]"):
        last_bib = par
        break
if last_bib is None:
    raise SystemExit("Nie znaleziono końca bibliografii")
insert_after(last_bib, "[35] Groq, \"Groq API documentation,\" Groq. [Online]. Available: https://console.groq.com/docs [dostęp: grudzień 2026].")
insert_after(find("[35] Groq"), "[36] Supabase Inc., \"Edge Functions documentation,\" Supabase. [Online]. Available: https://supabase.com/docs/guides/functions [dostęp: grudzień 2026].")

# ---------------------------------------------------------------------------
# Tabela 4.1 — struktura katalogów
# ---------------------------------------------------------------------------

structure = doc.tables[6]
set_cell(row_by_first(structure, "src/components").cells[1],
         "Navigation, Onboarding, Charts, WorkoutHeatmap, Modal, ToastProvider, OfflineBanner, ErrorBoundary, PlanSuggestCard, MealSuggestCard, DailyBonusCard, QuestCard, SeasonPassCard, ChallengeCard")
set_cell(row_by_first(structure, "src/lib").cells[1],
         "workoutStorage, onboarding, nutrition, foods, exercises, dashboardLayout, plural, translations, coach, plan, gamification, diet, ai, supabaseClient")
set_cell(row_by_first(structure, "supabase/migrations").cells[1],
         "siedem migracji SQL")
insert_before_index = next(
    idx for idx, row in enumerate(structure.rows)
    if row.cells[0].text.strip() == "fitquest-android"
)
insert_row_before(structure, insert_before_index,
                  ("supabase/functions", "ai-coach (Deno Edge Function)", "opcjonalny asystent AI: analiza, plan treningu i posiłków"))

doc.save(DOCX)
print(f"Zapisano {DOCX}")
print(f"Kopia zapasowa: {BACKUP}")
print(f"Akapity: {len(doc.paragraphs)}, tabele: {len(doc.tables)}")
