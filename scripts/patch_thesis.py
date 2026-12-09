import copy
import os
import re
import sys
from pathlib import Path

from docx import Document
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm
from docx.enum.text import WD_ALIGN_PARAGRAPH
from lxml import etree

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(r'E:\Apka silownia')
DOCX = ROOT / 'praca_inzynierska' / 'FitQuest_praca_inzynierska.docx'
SCREENS = Path(r'C:\Users\matek\AppData\Local\Temp\opencode\fitquest-thesis\screens')

doc = Document(DOCX)

# The script is designed to run once on the original backup. Running it on an
# already patched document would duplicate the new figures, list entries and
# bibliography items.
if any(p.text.strip().startswith('Rysunek 4.6.') for p in doc.paragraphs):
    raise SystemExit('Document already patched. Restore the backup first.')

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def set_para_text(paragraph, text):
    """Replace paragraph text while keeping the first run's character format."""
    rpr = None
    if paragraph.runs and paragraph.runs[0]._element.rPr is not None:
        rpr = copy.deepcopy(paragraph.runs[0]._element.rPr)
    for run in list(paragraph.runs):
        run._element.getparent().remove(run._element)
    run = paragraph.add_run(text)
    if rpr is not None:
        run._element.insert(0, rpr)


def make_para_like(reference, text, style=None):
    p = doc.add_paragraph(style=style or reference.style)
    if reference._p.pPr is not None:
        ppr = copy.deepcopy(reference._p.pPr)
        if p._p.pPr is not None:
            p._p.remove(p._p.pPr)
        p._p.insert(0, ppr)
    if style is not None:
        p.style = style
    run = p.add_run(text)
    if reference.runs and reference.runs[0]._element.rPr is not None:
        run._element.insert(0, copy.deepcopy(reference.runs[0]._element.rPr))
    return p


def insert_after(reference, text, style=None):
    p = make_para_like(reference, text, style)
    reference._p.addnext(p._p)
    return p


def set_cell_text(cell, text):
    p = cell.paragraphs[0]
    rpr = None
    if p.runs and p.runs[0]._element.rPr is not None:
        rpr = copy.deepcopy(p.runs[0]._element.rPr)
    for child in list(p._p):
        if child.tag != qn('w:pPr'):
            p._p.remove(child)
    for extra in cell.paragraphs[1:]:
        cell._tc.remove(extra._p)
    run = p.add_run(text)
    if rpr is not None:
        run._element.insert(0, rpr)


def add_row_clone(table, values, template_idx=-1):
    template = table.rows[template_idx]._tr
    new_tr = copy.deepcopy(template)
    table._tbl.append(new_tr)
    row = table.rows[-1]
    for cell, value in zip(row.cells, values):
        set_cell_text(cell, value)
    return row


def insert_row_clone_before(table, before_idx, values, template_idx=-1):
    template = table.rows[template_idx]._tr
    new_tr = copy.deepcopy(template)
    table.rows[before_idx]._tr.addprevious(new_tr)
    row = table.rows[before_idx]
    for cell, value in zip(row.cells, values):
        set_cell_text(cell, value)
    return row


def replace_table_rows(table, rows):
    template = copy.deepcopy(table.rows[1]._tr)
    for tr in list(table._tbl.findall(qn('w:tr')))[1:]:
        table._tbl.remove(tr)
    for values in rows:
        new_tr = copy.deepcopy(template)
        table._tbl.append(new_tr)
        row = table.rows[-1]
        for cell, value in zip(row.cells, values):
            set_cell_text(cell, value)


def add_bookmark(paragraph, name, bookmark_id):
    start = OxmlElement('w:bookmarkStart')
    start.set(qn('w:id'), str(bookmark_id))
    start.set(qn('w:name'), name)
    end = OxmlElement('w:bookmarkEnd')
    end.set(qn('w:id'), str(bookmark_id))
    paragraph._p.insert(0, start)
    paragraph._p.append(end)


def add_pageref_field(paragraph, anchor, page='0'):
    r = paragraph.add_run()
    fld = OxmlElement('w:fldChar')
    fld.set(qn('w:fldCharType'), 'begin')
    r._r.append(fld)

    r = paragraph.add_run()
    instr = OxmlElement('w:instrText')
    instr.set('{http://www.w3.org/XML/1998/namespace}space', 'preserve')
    instr.text = f' PAGEREF {anchor} \\h '
    r._r.append(instr)

    r = paragraph.add_run()
    fld = OxmlElement('w:fldChar')
    fld.set(qn('w:fldCharType'), 'separate')
    r._r.append(fld)

    paragraph.add_run(str(page))

    r = paragraph.add_run()
    fld = OxmlElement('w:fldChar')
    fld.set(qn('w:fldCharType'), 'end')
    r._r.append(fld)


# Snapshot the title page before any edits.
title_before = [etree.tostring(p._p) for p in doc.paragraphs[:19]]
title_text_before = [p.text for p in doc.paragraphs[:19]]

# ---------------------------------------------------------------------------
# Paragraph replacements
# ---------------------------------------------------------------------------

replacements = {
136: (
    'Analiza wymagań miała charakter iteracyjny. W trakcie implementacji niektóre założenia zostały zweryfikowane na podstawie działania prototypu. '
    'Przykładem jest rezygnacja z kilku niezależnych motywów kolorystycznych na rzecz jednego dopracowanego systemu wizualnego: ciemnej palety grafitowej '
    'z elektrycznym żółtym akcentem #faff69, inspirowanej identyfikacją ClickHouse. Ograniczenie palety poprawiło czytelność, kontrast i spójność wszystkich widoków. '
    'Podobnie rozszerzono liczbę planów treningowych z czterech do sześciu, dodając warianty dla osób ćwiczących w domu i z hantlami. '
    'Zmiany te nie zmieniły celu pracy, lecz poprawiły użyteczność rozwiązania.'
),
154: (
    'Wymagania WF-01, WF-02 i WF-03 obejmują rejestrację, logowanie i zarządzanie profilem. Wymagania WF-05 i WF-06 dotyczą wylogowania oraz ochrony tras '
    'wymagających zalogowania. Wymaganie WF-26 obejmuje reset hasła przez e-mail, a WF-27 samodzielne usunięcie konta wraz z danymi. Wymaganie WF-28 dotyczy '
    'instalowalnej wersji PWA. Wymaganie WF-04 dotyczy onboardingu, czyli krótkiego kreatora uruchamianego po pierwszej rejestracji. Kreator zbiera cel treningowy, '
    'poziom zaawansowania, liczbę dni treningowych w tygodniu i dostępny sprzęt, a następnie rekomenduje plan oraz wylicza cele kaloryczne i makroskładniki. '
    'Onboarding można pominąć; wtedy aplikacja nadal działa, ale nie ma dopasowanego planu ani spersonalizowanych celów żywieniowych.'
),
184: (
    'Personalizacja obejmuje wybór języka polskiego lub angielskiego, ikony bohatera, koloru obramowania avatara oraz układu pulpitu. Użytkownik może zmieniać '
    'kolejność sekcji i ukrywać te, które nie są dla niego istotne. Ustawienia są zapisywane w profilu oraz w pamięci lokalnej. Aplikacja nie oferuje wielu motywów '
    'kolorystycznych; obowiązuje jeden dopracowany motyw ciemny z grafitowym tłem i żółtym akcentem #faff69. Personalizacja dotyczy więc treści i układu, a nie palety barw. '
    'Wymagania WF-24 i WF-25 obejmują lokalizację i personalizację.'
),
191: (
    'Dostępność obejmuje kontrast tekstu, widoczny fokus klawiatury, etykiety ARIA, komunikaty dla czytników ekranu, link pomijający nawigację oraz respektowanie '
    'ustawienia prefers-reduced-motion. Interfejs nie może opierać się wyłącznie na kolorze: żółty akcent wskazuje najważniejsze działania, a czerwony jest zarezerwowany '
    'dla błędów i operacji destrukcyjnych. Tam, gdzie kolor pełni funkcję informacyjną, stosowane są dodatkowo ikony, etykiety lub wzorce. Atrybut lang dokumentu jest '
    'zgodny z wybranym językiem interfejsu.'
),
195: (
    'Kompatybilność obejmuje nowoczesne przeglądarki oparte na Chromium, Firefoksa i Safari oraz Android od wersji 7.0 (API 24). Wersja webowa jest instalowalna jako '
    'Progressive Web App i po pierwszym załadowaniu korzysta z precache\'u Workbox. Wersja Android jest budowana jako hybryda Capacitor, więc korzysta z WebView systemowego. '
    'Oznacza to, że aplikacja musi być testowana zarówno w przeglądarce, jak i w powłoce mobilnej, ponieważ różnice w obsłudze klawiatury, przewijania i bezpiecznych '
    'obszarów ekranu mogą wpływać na układ.'
),
311: (
    'Projekt opiera się na kilku założeniach, które należy uwzględnić przy ocenie rozwiązania. Pierwsze założenie dotyczy dostępu do internetu. Aplikacja może kontynuować '
    'aktywną sesję treningową bez połączenia, a zainstalowana PWA przechowuje powłokę aplikacji w precache\'u, ale rejestracja, logowanie i synchronizacja historii wymagają '
    'Supabase. Drugie założenie dotyczy wieku użytkownika. Profil nie przechowuje daty urodzenia, dlatego obliczenia BMR przyjmują wspólny stały wiek 30 lat w onboardingu '
    'i w widoku kalorii. Jest to uproszczenie, które należy rozwinąć w przyszłości.'
),
324: (
    'Piątym kryterium była krzywa uczenia się. Projekt był realizowany przez jedną osobę, więc technologie musiały być zrozumiałe i możliwe do opanowania w dostępnym czasie. '
    'Szóste kryterium dotyczyło kosztów. Wybrano rozwiązania open source oraz darmowy plan Supabase, który wystarcza do developmentu i testów. Siódmym kryterium była '
    'możliwość wdrożenia: aplikacja webowa może być hostowana jako statyczne pliki i instalowana jako PWA, a wersja Android jest budowana lokalnie przez Capacitor i Gradle '
    'do pliku debug APK.'
),
343: (
    'Wynikiem builda jest katalog dist zawierający index.html, pliki JavaScript, arkusz CSS, favicon, ikony PWA, fonty i manifest. W trakcie testów opisanych w rozdziale piątym '
    'łączny rozmiar artefaktów wyniósł 1 011 269 bajtów w 38 plikach, z czego zasoby w katalogu assets zajmowały 771 213 bajtów, a po kompresji gzip 218 756 bajtów, czyli '
    '28,4 procent. Największym wspólnym fragmentem jest jsx-runtime, a nie moduł tłumaczeń. Rozmiar jest akceptowalny dla aplikacji tego typu; w przyszłości można go zmniejszyć '
    'przez dalszy podział tłumaczeń i opisów ćwiczeń.'
),
346: (
    'React Router odpowiada za nawigację w aplikacji jednostronicowej. W projekcie wersja 7 obsługuje trasy /, /login, /reset-password, /workout, /progress, /calories, '
    '/arena i /leaderboard. Trasy wymagające sesji są chronione warunkiem isAuthenticated: użytkownik niezalogowany jest przekierowywany na ekran logowania, a zalogowany '
    'nie może ponownie wejść na ekran logowania. Trasa /reset-password jest publiczna, ponieważ link odzyskiwania hasła otwiera ją przed ustanowieniem nowej sesji [21].'
),
363: (
    'Konfiguracja Capacitora znajduje się w pliku fitquest-android/capacitor.config.ts. Zawiera identyfikator aplikacji com.fitquest.app, nazwę FitQuest i katalog zasobów '
    'dist. Projekt Android ma minSdkVersion 24, compileSdkVersion 36 i targetSdkVersion 36. Oznacza to wsparcie dla Androida 7.0 i nowszych oraz zgodność z aktualnymi '
    'wymaganiami Google [26].'
),
365: (
    'Proces wdrożenia obejmuje cztery kroki: npm run build, npx cap sync android, kompilację debug APK przez Gradle poleceniem gradlew assembleDebug oraz instalację '
    'i uruchomienie pakietu na urządzeniu. Katalog fitquest-android zawiera kopię kodu źródłowego i konfiguracji Capacitora. W projekcie utrzymywana jest zgodność plików '
    'między wersją webową a Androidem, co opisano w rozdziale czwartym.'
),
368: (
    'Paleta jest ciemna i opiera się na grafitowych powierzchniach. Tło ma kolor #0a0a0a, powierzchnie #1a1a1a i #242424, tekst #ffffff, a akcent #faff69. '
    'Żółty akcent jest zarezerwowany dla najważniejszych działań, postępu i elementów tożsamości, natomiast czerwień #ef4444 dla błędów, alertów i działań '
    'destrukcyjnych. Ograniczenie palety upraszcza hierarchię wizualną i zapewnia wysoki kontrast. Wersje rzadkości przedmiotów różnią się jasnością i etykietą, '
    'a nie wyłącznie odcieniem.'
),
369: (
    'Typografia wykorzystuje jeden rodzinny krój Inter Variable dla nagłówków, tekstu i dużych liczb oraz JetBrains Mono Variable dla liczników i danych technicznych. '
    'Oba kroje są hostowane lokalnie w formacie WOFF2 z zakresem latin i latin-ext, dzięki czemu polskie znaki diakrytyczne nie zależą od zewnętrznego CDN. Liczby są '
    'wyświetlane z tabularnymi cyframi, aby wartości w tabelach i paskach postępu nie przesuwały się przy zmianie.'
),
374: (
    'Vitest odpowiada za testy jednostkowe. Testy są uruchamiane w środowisku Node i obejmują logikę niezależną od DOM: układ pulpitu, onboarding, pluralizację, '
    'formatowanie dat, szacowanie 1RM, scalanie dziennika masy, statystyki sesji, progresję, dekodowanie treningów oraz obliczenia BMR i makroskładników. W chwili '
    'pisania pracy zestaw obejmuje 51 testów w pięciu plikach.'
),
375: (
    'Automatyczne testy end-to-end nie są częścią zestawu. Playwright wykorzystano pomocniczo do wykonania zrzutów interfejsu i pomiaru ładowania strony logowania, '
    'ale krytyczne przepływy wymagające sesji były sprawdzane manualnie według scenariuszy z rozdziału piątego. W przyszłości warto dodać Playwright lub Cypress oraz '
    'konto testowe w CI, aby zautomatyzować logowanie, zapis treningu i walkę.'
),
396: (
    'Warstwa prezentacji obejmuje strony Login, ResetPassword, Dashboard, Workout, Progress, Calories, Arena i Leaderboard oraz komponenty wielokrotnego użytku: nawigację, '
    'onboarding, wykresy, heatmapę, modale, powiadomienia i obsługę błędów. Strony są ładowane leniwie przez mechanizm React.lazy i Suspense, dzięki czemu początkowy ekran '
    'nie pobiera kodu wszystkich modułów. Router odpowiada za mapowanie adresów na widoki oraz za ochronę tras wymagających zalogowania.'
),
401: (
    'Warstwa lokalna wykorzystuje localStorage do przechowywania bufora historii treningów, kolejki zapisów oczekujących na synchronizację, aktywnej sesji treningowej oraz '
    'metadanych użytkownika. Dodatkowo vite-plugin-pwa generuje manifest i precache Workbox, dzięki czemu aplikacja jest instalowalna, a po pierwszym uruchomieniu może otworzyć '
    'powłokę bez ponownego pobierania wszystkich zasobów. Nie jest to pełny tryb offline dla operacji wymagających Supabase: posiłki, ekwipunek i walki nadal potrzebują sieci, '
    'ale trening może być kontynuowany i zapisany lokalnie.'
),
409: (
    'Katalog src/pages zawiera osiem stron odpowiadających trasom aplikacji. Login obsługuje logowanie, rejestrację i wysłanie linku resetującego hasło, ResetPassword pozwala '
    'ustawić nowe hasło, Dashboard pełni funkcję pulpitu z sekcjami podsumowującymi, Workout realizuje dziennik treningowy, Progress prezentuje historię i wykresy, Calories '
    'obsługuje dziennik żywieniowy, Arena symuluje walki, a Leaderboard prezentuje ranking. Strony są eksportowane jako nazwane komponenty i importowane dynamicznie w App.tsx.'
),
411: (
    'Katalog src/lib zawiera logikę niezależną od widoku. workoutStorage.ts odpowiada za model treningu, bufor lokalny, kodowanie szczegółów sesji, obliczanie statystyk, '
    'szacowanie 1RM i sugestie progresji. onboarding.ts zawiera metadane planów, rekomendację planu i obliczenia kaloryczne, a nutrition.ts wspólne funkcje BMR i makroskładników. '
    'dashboardLayout.ts definiuje sekcje pulpitu oraz operacje ich przesuwania i ukrywania. plural.ts odmienia rzeczowniki w języku polskim. translations.ts przechowuje słowniki '
    'polski i angielski oraz hook useTranslation. supabaseClient.ts tworzy pojedynczego klienta Supabase.'
),
413: (
    'Katalog supabase/migrations zawiera cztery migracje SQL. Pierwsza dodaje kolumnę details do tabeli workouts i indeks historii. Druga wykonuje utwardzenie bezpieczeństwa: '
    'odbiera prawo wykonania funkcji triggera rejestracji, dodaje indeksy kluczy obcych i optymalizuje polityki RLS. Trzecia ogranicza odczyt profili do właściciela rekordu. '
    'Czwarta dodaje kolumny protein, carbs i fat do tabeli meals, przenosi do nich makroskładniki ze starego formatu nazwy i tworzy funkcję delete_own_account. Migracje są '
    'wykonywane w projekcie Supabase i mogą być odtworzone na nowym środowisku.'
),
429: (
    'Tabela meals przechowuje nazwę posiłku, liczbę kalorii, datę dzienną oraz osobne kolumny protein, carbs i fat. Makroskładniki są zapisywane liczbowo, co upraszcza sumowanie '
    'i zapytania analityczne. Starsze rekordy oraz szkice offline mogą nadal zawierać sufiks Nazwa |P:xg,C:yg,F:zg; funkcja parseMacros odczytuje go jako format zgodności, '
    'a migracja przenosi wartości do kolumn. Nowe wpisy korzystają wyłącznie z kolumn, dzięki czemu nazwa posiłku pozostaje czytelna.'
),
437: (
    'Wylogowanie wywołuje signOut i czyści stan bieżącej sesji: profil, historię treningów, onboarding, dziennik masy ciała i układ pulpitu. Lokalne bufory treningów pozostają '
    'w localStorage, ale są kluczowane identyfikatorem użytkownika, więc po zalogowaniu innego konta nie są widoczne w interfejsie. Usunięcie konta dodatkowo czyści dane '
    'użytkownika w chmurze i kończy sesję.'
),
439: (
    'Tabela profiles ma osobne polityki. Odczyt jest dozwolony wyłącznie właścicielowi rekordu, wstawienie wymaga zgodności auth.uid() z id, a aktualizacja tego samego warunku. '
    'Samodzielne usunięcie konta realizuje funkcja delete_own_account, która działa jako SECURITY DEFINER, przyjmuje identyfikator wyłącznie z auth.uid() i usuwa najpierw '
    'rekordy zależne, a następnie profil i konto w auth.users. Funkcja jest dostępna tylko dla roli authenticated. Ranking w obecnej wersji korzysta z danych symulowanych, '
    'więc aplikacja nie potrzebuje publicznego odczytu profili innych osób. Ograniczenie odczytu do właściciela chroni wzrost, masę ciała, listę znajomych i pozostałe pola '
    'przed odczytem przy użyciu publicznego klucza anon.'
),
442: (
    'Mechanizmy bezpieczeństwa mają ograniczenia. Aplikacja nie oferuje uwierzytelniania dwuskładnikowego ani logowania przez dostawcę zewnętrznego. Reset hasła i samodzielne '
    'usunięcie konta są dostępne, ale ich pełne działanie zależy od konfiguracji dostawcy poczty i polityk projektu Supabase. Nie ma panelu administracyjnego. Hasło musi mieć '
    'co najmniej sześć znaków, co jest wymaganiem Supabase, ale nie jest silną polityką haseł. W przyszłości warto dodać dłuższe hasła, 2FA i skanowanie zależności.'
),
519: (
    'Ponieważ profil nie przechowuje daty urodzenia, obliczenia przyjmują stały wiek 30 lat. Wartość jest zdefiniowana jako DEFAULT_BMR_AGE i używana zarówno w onboardingu, '
    'jak i w widoku kalorii, dzięki czemu oba moduły dają identyczny wynik dla tych samych danych. Wzór jest uproszczony: nie uwzględnia płci, składu ciała ani poziomu tkanki tłuszczowej.'
),
523: (
    'Posiłek jest zapisywany w tabeli meals z nazwą, kaloriami, datą logged_date oraz kolumnami protein, carbs i fat. Nowe wpisy korzystają z kolumn liczbowych, dzięki czemu '
    'sumowanie makroskładników nie wymaga parsowania tekstu. Funkcja parseMacros obsługuje starszy format Nazwa |P:xg,C:yg,F:zg, a migracja przeniosła makroskładniki z nazw '
    'do kolumn. Rozwiązanie zachowuje zgodność wsteczną bez kompromisu w nowych danych.'
),
532: (
    'Aplikacja nie oferuje wielu motywów kolorystycznych. Obowiązuje jeden dopracowany motyw ciemny: grafitowe tło, białe teksty i elektryczny żółty akcent #faff69. Kolumna '
    'theme w tabeli profiles oraz nazwy motywów w pliku tłumaczeń pozostały jako ślad wcześniejszej wersji, ale selektor motywów nie jest wyświetlany, a atrybut data-theme nie '
    'jest ustawiany. Taki stan jest świadomą decyzją: jeden motyw upraszcza utrzymanie i zapewnia przewidywalny kontrast. W przyszłości można przywrócić motywy po przygotowaniu '
    'palet spełniających wymagania dostępności.'
),
540: (
    'Interfejs jest zbudowany na CSS z wykorzystaniem zmiennych. Plik src/index.css definiuje tokeny kolorów, typografii, odstępów, promieni i cieni. Paleta jest ciemna: tło '
    '#0a0a0a, powierzchnie #1a1a1a i #242424, tekst #ffffff, a akcent #faff69. Czerwień #ef4444 jest zarezerwowana dla błędów, alertów i działań destrukcyjnych, a zieleń, '
    'pomarańcz i błękit mają znaczenie semantyczne. Ograniczenie palety upraszcza hierarchię wizualną i ułatwia utrzymanie kontrastu.'
),
541: (
    'Typografia wykorzystuje Inter Variable dla nagłówków, tekstu i dużych liczb oraz JetBrains Mono Variable dla liczników i danych technicznych. Oba kroje są hostowane '
    'lokalnie jako pliki WOFF2 z zakresem latin i latin-ext, więc polskie znaki diakrytyczne działają bez zewnętrznego CDN i bez opóźnienia wynikającego z pobierania fontów. '
    'Liczby są wyświetlane z tabularnymi cyframi, aby wartości w tabelach i paskach postępu nie przesuwały się przy zmianie.'
),
545: (
    'Dostępność obejmuje widoczny fokus klawiatury, etykiety ARIA, komunikaty aria-live dla trybu offline, role dla ekranów ładowania i błędów oraz link pomijający nawigację. '
    'Ikony są wspierane etykietami tekstowymi, a przyciski ikonowe mają atrybuty aria-label. Kontrast tekstu i tła jest wysoki dzięki ciemnej palecie i żółtemu akcentowi. '
    'Wytyczne WCAG 2.2 wskazują, że interfejs powinien być postrzegalny, obsługiwalny, zrozumiały i solidny [25]; projekt spełnia te wymagania w zakresie objętym testami '
    'manualnymi, choć nie posiada formalnego audytu dostępności.'
),
546: (
    'Wydajność interfejsu jest wspierana przez podział kodu na trasy, komponenty ładowane leniwie i brak ciężkich bibliotek wykresów. Największym wspólnym fragmentem jest '
    'jsx-runtime o rozmiarze 267,17 kB (76,53 kB po gzip), a główny bundle index ma 187,46 kB (59,17 kB po gzip). Manifest PWA i precache Workbox obejmują 42 zasoby o łącznym '
    'rozmiarze 969,07 KiB. W przyszłości można podzielić tłumaczenia na część wspólną i część ładowaną per trasa, aby zmniejszyć początkowy transfer.'
),
548: (
    'Wersja Android jest budowana z tej samej aplikacji React przy użyciu Capacitor 8. Konfiguracja w pliku fitquest-android/capacitor.config.ts zawiera identyfikator '
    'com.fitquest.app, nazwę FitQuest i katalog zasobów dist. Projekt natywny ma minSdkVersion 24, compileSdkVersion 36 i targetSdkVersion 36, co oznacza wsparcie dla Androida '
    '7.0 i nowszych oraz zgodność z aktualnymi wymaganiami Google [26]. Ikona aplikacji, nazwa i ekran startowy zostały dostosowane do identyfikacji FitQuest.'
),
549: (
    'Proces budowy obejmuje cztery kroki. Najpierw npm run build tworzy produkcyjne pliki w katalogu dist. Następnie npx cap sync android kopiuje je do projektu Android i '
    'aktualizuje zależności natywne. Trzeci krok to kompilacja Gradle, wykonywana lokalnie poleceniem gradlew assembleDebug lub w CI. Czwarty krok to instalacja i uruchomienie '
    'APK na urządzeniu. Katalog fitquest-android zawiera kopię projektu webowego oraz katalog android z konfiguracją Gradle; kopia jest synchronizowana z głównym projektem.'
),
552: (
    'Wersja Android została skompilowana do debug APK o rozmiarze 4 605 423 bajtów. Kompilacja odbyła się lokalnie z użyciem JDK 21, Android SDK 36 i Gradle, a ten sam proces '
    'jest odtwarzany w GitHub Actions. APK nie był instalowany na fizycznym urządzeniu w ramach opisanych testów; weryfikacja obejmowała poprawność builda, lint i konfigurację '
    'manifestu. W przyszłości należy przeprowadzić testy na urządzeniu z Androidem 7, 10 i 14, sprawdzić bezpieczne obszary, klawiaturę ekranową, przewijanie i działanie przy braku sieci.'
),
555: (
    'Najważniejsze mechanizmy zostały zaprojektowane jako czytelne reguły: EXP zależy od liczby ćwiczeń, serii i objętości, poziom rośnie liniowo, arena mapuje partie mięśni na '
    'statystyki bojowe, a przedmioty mają rzadkość i mnożnik wartości. Dzięki temu system jest przewidywalny i możliwy do wyjaśnienia użytkownikowi. Jednocześnie aplikacja ma '
    'świadome ograniczenia: brak realnego multiplayera, brak pełnego kalendarza treningów, jeden dopracowany motyw ciemny i hybrydowa wersja Android.'
),
562: (
    'Automatyczne testy end-to-end nie są częścią zestawu. Playwright wykorzystano do wykonania zrzutów interfejsu i pomiaru ładowania strony logowania, ale scenariusze wymagające '
    'sesji były sprawdzane manualnie. W pracy inżynierskiej realizowanej jednoosobowo zdecydowano się na testy jednostkowe, testy funkcjonalne i weryfikację builda Android w CI. '
    'Ograniczenie to opisano w podrozdziale 5.7.'
),
566: (
    'Testy jednostkowe uruchamiano poleceniem npm test. Build produkcyjny uruchamiano poleceniem npm run build, a podgląd przez npm run preview -- --port 5176. Testy funkcjonalne '
    'przeprowadzono w przeglądarce Microsoft Edge w wersji 157, w widoku desktopowym 1366 × 768 oraz w widoku mobilnym 390 × 844. Kompilację Android wykonano lokalnie z JDK 21 '
    'i Android SDK 36, a workflow CI odtwarza lint, testy, build i debug APK. Dane testowe pochodziły z konta testowego i nie zawierały danych rzeczywistych użytkowników.'
),
569: (
    'Testy jednostkowe są realizowane przez Vitest w środowisku Node [27]. Obejmują pięć plików i 51 przypadków testowych. Wszystkie testy zakończyły się powodzeniem; czas '
    'wykonania wyniósł około 310 ms. Tabela 5.2 przedstawia zakres testów.'
),
596: (
    'Build produkcyjny został wykonany po usunięciu katalogu dist i pamięci kompilatora TypeScript, aby pomiar nie korzystał z ciepłego cache. Pełny build z kontrolą typów i budową '
    'Vite zajął 10,95 s, a sama faza Vite 0,97 s. Vite przetworzył 1799 modułów. Wynikowy katalog dist zawiera 1 011 269 bajtów w 38 plikach, z czego 771 213 bajtów przypada na '
    'zasoby w katalogu assets. Po kompresji gzip zasoby zajmują 218 756 bajtów, czyli 28,4 procent rozmiaru surowego. Tabela 5.4 podsumowuje pomiary.'
),
599: (
    'Największym wspólnym fragmentem jest jsx-runtime o rozmiarze 267,17 kB, który po kompresji zajmuje 76,53 kB. Główny bundle index ma 187,46 kB (59,17 kB gzip), a arkusz CSS '
    '87,89 kB (15,05 kB gzip). Kolejne miejsca zajmują strona pulpitu (40,23 kB), strona treningu (37,63 kB) i arena (26,84 kB). Podział na trasy działa: strony są ładowane jako '
    'osobne fragmenty, a ekran logowania nie pobiera kodu areny ani historii. Manifest PWA i precache obejmują 42 zasoby o łącznym rozmiarze 969,07 KiB.'
),
600: (
    'Pomiar ładowania strony logowania w lokalnym podglądzie wykazał 73 ms do zdarzenia DOMContentLoaded i 75 ms do zdarzenia load. Przeglądarka pobrała 12 zasobów o łącznym '
    'transferze 308 520 bajtów i 733 239 bajtach po dekompresji. Pomiar nie obejmował opóźnień sieciowych, throttlingu ani wolnego urządzenia. W warunkach rzeczywistych czas będzie '
    'dłuższy, szczególnie na mobilnym internecie. Wynik należy traktować jako dolną granicę, a nie jako benchmark produkcyjny.'
),
601: (
    'Testy jednostkowe wykonały 51 przypadków w około 310 ms, co pozwala uruchamiać je często podczas developmentu. Build 10,95 s jest akceptowalny dla projektu tej skali, a faza '
    'Vite poniżej sekundy świadczy o sprawnym przetwarzaniu modułów. Główną szansą na redukcję rozmiaru jest podział tłumaczeń i ładowanie słownika dopiero po wyborze języka. '
    'Drugą szansą jest zastąpienie pełnego słownika opisów ćwiczeń krótszymi kluczami i pobieranie opisów z bazy.'
),
602: (
    'Nie przeprowadzono testów pamięci ani profilowania renderowania. Aplikacja nie wykazywała widocznych spadków płynności podczas manualnych testów, ale brak pomiarów na urządzeniu '
    'mobilnym jest ograniczeniem. W przyszłości warto użyć Lighthouse i narzędzi deweloperskich przeglądarki do oceny LCP, INP i CLS oraz powtórzyć pomiar na fizycznym telefonie.'
),
611: (
    'Zidentyfikowano ograniczenia bezpieczeństwa. Hasło musi mieć co najmniej sześć znaków, ale nie ma wymogu wielkich liter, cyfr ani symboli. Aplikacja nie oferuje '
    'uwierzytelniania dwuskładnikowego, ale udostępnia reset hasła przez e-mail i samodzielne usunięcie konta. Sesja jest przechowywana w localStorage przez klienta Supabase, '
    'więc na urządzeniu współdzielonym istnieje ryzyko dostępu do sesji po odblokowaniu przeglądarki. Nie stosowano szyfrowania danych lokalnych. Są to typowe ograniczenia '
    'zakresu pracy inżynierskiej, które należy rozwinąć przed wdrożeniem produkcyjnym.'
),
617: (
    'Wymagania niefunkcjonalne również zostały pokryte. WNF-01 (wydajność) potwierdzają podział kodu, build 10,95 s i ładowanie strony logowania w 73–75 ms w lokalnym podglądzie. '
    'WNF-02 (responsywność) potwierdzają testy na 1366 i 390 pikselach oraz brak poziomego przewijania. WNF-03 (dostępność) potwierdzają widoczny fokus, etykiety ARIA, komunikaty '
    'aria-live, link pomijający nawigację i obsługa prefers-reduced-motion. WNF-04 (bezpieczeństwo) potwierdzają RLS, brak service_role w buildzie, odebranie uprawnień funkcji '
    'triggera oraz funkcja delete_own_account ograniczona do właściciela konta.'
),
618: (
    'WNF-05 (trwałość) potwierdzają Supabase, lokalny bufor z kolejką synchronizacji i precache PWA. WNF-06 (utrzymywalność) potwierdzają TypeScript strict, ESLint, podział na '
    'moduły, 51 testów jednostkowych i workflow CI. WNF-07 (kompatybilność) potwierdzają działanie w Chromium, konfiguracja Androida od API 24 oraz zbudowany debug APK; nie '
    'przeprowadzono testów na fizycznym urządzeniu. WNF-08 (prywatność) potwierdza ograniczenie odczytu profili do właściciela i brak zewnętrznych usług analitycznych. '
    'WNF-09 (skalowalność) potwierdzają indeksy, limity poziomów i walk oraz model JSONB. WNF-10 (koszt) potwierdza użycie open source i darmowego planu Supabase.'
),
620: (
    'Wyniki potwierdzają, że aplikacja realizuje cel pracy. Użytkownik może założyć konto, zresetować hasło, przejść onboarding, wybrać plan, zapisać trening, zdobyć doświadczenie, '
    'rozwinąć postać, stoczyć walkę, zdobyć ekwipunek, zapisać posiłek, sprawdzić postępy i usunąć konto. Dane są przechowywane w Supabase i chronione przez RLS. Aplikacja działa '
    'w przeglądarce jako instalowalna PWA, a wersja Android została zbudowana do debug APK.'
),
621: (
    'W stosunku do deklaracji z rozdziału pierwszego zaszły trzy świadome zmiany. Po pierwsze, zrezygnowano z pięciu motywów kolorystycznych na rzecz jednego dopracowanego motywu '
    'ciemnego z grafitowym tłem i żółtym akcentem #faff69; selektor motywów nie jest wyświetlany, a kolumna theme pozostała w schemacie jako ślad wcześniejszej wersji. Po drugie, '
    'liczba planów wzrosła z czterech do sześciu: cztery plany bazowe uzupełniono wariantami dla domu i hantli. Po trzecie, wersja Android jest hybrydą Capacitor, a nie aplikacją '
    'w pełni natywną; wykorzystuje WebView i tę samą bazę kodu co wersja webowa. Zmiany te nie zmieniają celu pracy, ale wymagają spójnego opisania w dokumentacji.'
),
622: (
    'Najważniejsze ograniczenia mają charakter zakresowy. Ranking korzysta z danych symulowanych, więc nie jest rzeczywistym rankingiem użytkowników. Arena jest symulacją lokalną, '
    'a nie multiplayerem. Szablony planów są punktem startowym sesji, a nie pełnym kalendarzem tygodniowym. Moduł żywieniowy przechowuje makroskładniki w kolumnach i obsługuje '
    'starszy format nazwy, ale nie oferuje historii dni. Obliczenia BMR przyjmują stały wiek 30 lat. Jeden motyw upraszcza interfejs, ale ogranicza personalizację wizualną.'
),
623: (
    'Ograniczenia techniczne dotyczą testów. Nie ma automatycznych testów end-to-end, więc regresje w przepływach wymagających sesji mogą pozostać niewykryte. Testy funkcjonalne '
    'były wykonywane manualnie przez jedną osobę, co zwiększa ryzyko przeoczenia. Wydajność mierzono lokalnie, bez throttlingu sieci i bez urządzenia mobilnego. Wersja Android '
    'została skompilowana do debug APK i zweryfikowana przez build oraz lint, ale nie była uruchamiana na fizycznym telefonie. Brak badania użyteczności z udziałem osób z zewnątrz '
    'uniemożliwia ocenę, czy onboarding i nawigacja są zrozumiałe dla szerokiej grupy użytkowników.'
),
627: (
    'Rozdział przedstawił strategię, środowisko i wyniki testów. 51 testów jednostkowych zakończyło się powodzeniem, build produkcyjny jest poprawny i zajmuje 10,95 s, a zasoby po '
    'kompresji mają 218 756 bajtów. Testy funkcjonalne potwierdziły działanie konta, resetu hasła, usuwania konta, treningu, areny, ekwipunku, żywienia, postępów, rankingu, trybu '
    'offline, instalacji PWA, języka i responsywności. Testy bezpieczeństwa potwierdziły, że klucz publiczny nie pozwala na odczyt profili, a funkcja triggera rejestracji nie jest '
    'dostępna dla klienta.'
),
634: (
    'Trzecim wynikiem jest zestaw mechanizmów jakości i bezpieczeństwa, które zostały nie tylko zaprojektowane, lecz także sprawdzone. Aplikacja ma 51 testów jednostkowych '
    'obejmujących logikę układu pulpitu, onboarding, pluralizację, moduł treningowy oraz obliczenia BMR i makroskładników. Build produkcyjny jest poprawny, a jego rozmiar po '
    'kompresji wynosi 218 756 bajtów. Testy funkcjonalne potwierdziły działanie konta, resetu hasła, usuwania konta, treningu, areny, ekwipunku, żywienia, postępów, rankingu, '
    'trybu offline, języka i responsywności. Kontrola bezpieczeństwa wykazała, że klucz publiczny anon nie pozwala na odczyt profili innych użytkowników, funkcja triggera '
    'rejestracji nie jest dostępna dla klienta, a w buildzie nie występuje klucz service_role. W trakcie prac wykryto i usunięto politykę publicznego odczytu profili, która '
    'pozwalała na pobranie danych antropometrycznych i listy znajomych. Był to błąd konfiguracji RLS, a nie błąd logiki aplikacji, co potwierdza, że polityki bezpieczeństwa '
    'wymagają niezależnego testowania, nawet jeśli korzysta się z dojrzałego dostawcy backendu.'
),
635: (
    'Czwartym wynikiem jest dokumentacja ograniczeń i świadomych decyzji zakresowych. Ranking korzysta z danych symulowanych, arena jest symulacją lokalną, a szablony planów są '
    'punktem wyjścia sesji, a nie pełnym kalendarzem tygodniowym. Moduł żywieniowy przechowuje makroskładniki w kolumnach i obsługuje starszy format nazwy, ale pokazuje wyłącznie '
    'bieżący dzień. Obliczenia podstawowej przemiany materii przyjmują stały wiek 30 lat. Aplikacja ma jeden dopracowany motyw ciemny, a wersja Android jest hybrydą Capacitor, '
    'nie aplikacją w pełni natywną. Ograniczenia te nie przekreślają celu pracy, ale wyznaczają granicę między rozwiązaniem inżynierskim a produktem gotowym do wdrożenia komercyjnego.'
),
636: (
    'W stosunku do deklaracji z rozdziału pierwszego zaszły trzy zmiany, które należy uznać za świadomą korektę zakresu. Po pierwsze, zrezygnowano z pięciu motywów kolorystycznych '
    'na rzecz jednego dopracowanego motywu ciemnego z grafitową paletą i żółtym akcentem. Po drugie, liczbę planów treningowych zwiększono z czterech do sześciu, dodając warianty '
    'dla osób ćwiczących w domu i z hantlami. Po trzecie, wersję Android opisano jako hybrydę Capacitor, a nie aplikację w pełni natywną. Zmiany te wynikają z rzeczywistego kształtu '
    'implementacji i zostały uwzględnione w rozdziałach drugim, trzecim, czwartym i piątym. Wprowadzenie ich do rozdziału pierwszego jest konieczne, aby cała praca była spójna.'
),
637: (
    'Odpowiadając na pytanie o cel pracy, można stwierdzić, że został on zrealizowany w zakresie funkcjonalnym i technicznym. Aplikacja umożliwia założenie konta, reset hasła, '
    'przeprowadzenie onboardingu, wybór planu, zapis treningu, zdobycie doświadczenia, rozwój postaci, walkę na arenie, zdobycie ekwipunku, zapis posiłku, analizę postępów i '
    'usunięcie konta. Dane są przechowywane w chmurze i chronione politykami RLS, a aplikacja działa w przeglądarce jako PWA oraz została zbudowana do debug APK na Androida. '
    'Jednocześnie praca nie dowodzi, że rozwiązanie poprawia regularność treningów w populacji użytkowników. Takie twierdzenie wymagałoby badania z udziałem grupy kontrolnej i '
    'dłuższej obserwacji. Wyniki mają charakter techniczny: potwierdzają poprawność implementacji i zgodność z wymaganiami, a nie skuteczność motywacyjną w skali społecznej.'
),
638: (
    'Perspektywy dalszego rozwoju są czytelne. Najważniejsze kierunki to zastąpienie symulowanego rankingu rzeczywistym rankingiem użytkowników, dodanie asynchronicznych walk '
    'weryfikowanych po stronie serwera, rozbudowa planów o kalendarz tygodniowy i przypomnienia oraz dodanie widoku historii dni w module żywieniowym. W warstwie jakości należy '
    'dodać automatyczne testy end-to-end, testy na fizycznych urządzeniach z różnymi wersjami Androida, audyt dostępności oraz skanowanie zależności pod kątem podatności. '
    'W warstwie bezpieczeństwa warto wdrożyć uwierzytelnianie dwuskładnikowe i dłuższą politykę haseł. Rozdzielenie tłumaczeń na mniejsze moduły zmniejszyłoby rozmiar '
    'początkowego transferu, a przeniesienie bazy ćwiczeń i planów do bazy danych umożliwiłoby ich rozwój bez publikowania nowej wersji aplikacji.'
),
}

for idx, text in replacements.items():
    set_para_text(doc.paragraphs[idx], text)

# Capture references before inserting paragraphs, because insertion shifts indices.
ref_342 = doc.paragraphs[342]
ref_375 = doc.paragraphs[375]
ref_436 = doc.paragraphs[436]
ref_439 = doc.paragraphs[439]
ref_452 = doc.paragraphs[452]
perf_546 = doc.paragraphs[546]

# ---------------------------------------------------------------------------
# New paragraphs
# ---------------------------------------------------------------------------

p_pwa = insert_after(ref_342,
    'Konfiguracja zawiera również plugin vite-plugin-pwa [32], który generuje manifest aplikacji i integruje Workbox [33]. Workbox tworzy precache 42 zasobów '
    'o łącznym rozmiarze 969,07 KiB, dodaje navigateFallback na index.html i usuwa nieaktualne cache. Dzięki temu aplikacja spełnia kryteria instalowalności PWA, '
    'a nowa wersja jest aktywowana automatycznie.')

p_ci = insert_after(ref_375,
    'Proces jakości jest odtwarzany w GitHub Actions [34]. Workflow CI uruchamia się przy pushu i pull requeście: w zadaniu web wykonuje npm ci, lint, testy i build '
    'na Node.js 22, a w zadaniu android synchronizuje Capacitor i buduje debug APK na JDK 21. Taki układ pozwala wykryć regresje zarówno w kodzie webowym, jak i w projekcie Android.')

p_reset = insert_after(ref_436,
    'Reset hasła rozpoczyna się od formularza logowania. Po podaniu adresu e-mail aplikacja wywołuje resetPasswordForEmail z przekierowaniem do trasy /reset-password. '
    'Supabase wysyła link, którego ważność i konfiguracja dostawcy poczty zależą od ustawień projektu. Po otwarciu linku klient odbiera zdarzenie PASSWORD_RECOVERY, pokazuje '
    'formularz nowego hasła i wywołuje updateUser. Formularz wymaga co najmniej sześciu znaków oraz zgodności obu pól, a po sukcesie przekierowuje do pulpitu. Komunikaty '
    'nie ujawniają, czy dany adres istnieje w bazie.')

# Account deletion details are inserted after the profile RLS paragraph.
p_delete = insert_after(ref_439,
    'Usunięcie konta jest dostępne w sekcji zagrożonej na pulpicie i wymaga potwierdzenia w oknie dialogowym. Akcja wywołuje funkcję RPC delete_own_account, która '
    'usuwa wszystkie dane użytkownika, profil oraz konto w auth.users. Po sukcesie klient czyści stan i przekierowuje na ekran logowania. Operacja jest nieodwracalna, '
    'dlatego interfejs wyraźnie ostrzega przed jej wykonaniem.')

p_pwa_layer = insert_after(ref_452,
    'Instalowalna PWA uzupełnia warstwę lokalną o cache powłoki aplikacji. Manifest zawiera nazwę FitQuest, kolory tła i motywu, ikony 192 i 512 pikseli oraz ikonę '
    'maskowalną, a tryb wyświetlania jest ustawiony na standalone. Workbox precache\'uje 42 zasoby i stosuje navigateFallback, więc po pierwszym uruchomieniu aplikacja '
    'otwiera się nawet przy słabym połączeniu. Cache nie zastępuje backendu: operacje wymagające Supabase nadal zwracają błąd sieci, który jest obsługiwany przez OfflineBanner.')

# ---------------------------------------------------------------------------
# Tables
# ---------------------------------------------------------------------------

# Table 2.2 - functional requirements: WF-26..WF-28
t = doc.tables[1]
for values in [
    ['WF-26', 'Reset hasła przez e-mail i ustawienie nowego hasła na dedykowanej trasie', 'P1', 'konto'],
    ['WF-27', 'Samodzielne usunięcie konta wraz z danymi użytkownika i potwierdzeniem operacji', 'P1', 'konto'],
    ['WF-28', 'Instalowalna aplikacja PWA z manifestem i pamięcią podręczną Workbox', 'P2', 'platforma'],
]:
    add_row_clone(t, values)

# Table 2.3 - non-functional criteria
t = doc.tables[2]
set_cell_text(t.rows[3].cells[3], 'fokus, skip link, lang, ARIA, aria-live, prefers-reduced-motion')
set_cell_text(t.rows[5].cells[3], 'lokalny bufor, kolejka synchronizacji i precache PWA')
set_cell_text(t.rows[6].cells[3], 'TypeScript strict, ESLint, 51 testów jednostkowych, CI')
set_cell_text(t.rows[7].cells[3], 'Chromium, Firefox, Safari, API 24, zbudowany debug APK')

# Table 3.1 - technology stack
t = doc.tables[4]
set_cell_text(t.rows[8].cells[3], 'tokeny, ciemna paleta grafitowa z akcentem #faff69, responsywność')
for values in [
    ['PWA', 'vite-plugin-pwa', '2.0', 'manifest, precache Workbox i instalacja'],
    ['CI', 'GitHub Actions', '—', 'lint, testy, build oraz debug APK'],
    ['fonty', 'Inter Variable, JetBrains Mono', '—', 'self-hosted pliki WOFF2'],
]:
    add_row_clone(t, values)

# Table 4.1 - project structure
t = doc.tables[6]
set_cell_text(t.rows[1].cells[0], 'src/pages')
set_cell_text(t.rows[1].cells[1], 'Login, ResetPassword, Dashboard, Workout, Progress, Calories, Arena, Leaderboard')
set_cell_text(t.rows[3].cells[1], 'workoutStorage, onboarding, nutrition, dashboardLayout, plural, translations, supabaseClient')
set_cell_text(t.rows[5].cells[1], 'cztery migracje SQL')
set_cell_text(t.rows[5].cells[2], 'schemat, RLS, indeksy, utwardzenie bezpieczeństwa i makra posiłków')
set_cell_text(t.rows[7].cells[1], 'ikony, favicon, manifest, fonty i ikony PWA')
set_cell_text(t.rows[7].cells[2], 'zasoby statyczne i PWA')
set_cell_text(t.rows[8].cells[2], 'artefakt wdrożeniowy z precache PWA')
add_row_clone(t, ['.github/workflows', 'ci.yml', 'lint, testy, build i debug APK w GitHub Actions'])

# Table 4.2 - database columns
t = doc.tables[7]
set_cell_text(t.rows[1].cells[1], 'id, username, height, weight, level, total_exp, coins, prestige, arena_fights_left')
set_cell_text(t.rows[4].cells[1], 'user_id, name, calories, protein, carbs, fat, logged_date')

# Table 5.1 - test environment
t = doc.tables[11]
for values in [
    ['kompilacja Android', 'JDK 21.0.8, Android SDK 36, Gradle'],
    ['PWA', 'Chromium, manifest i precache Workbox'],
    ['CI', 'GitHub Actions, Node.js 22, JDK 21'],
]:
    add_row_clone(t, values)

# Table 5.2 - unit tests
t = doc.tables[12]
insert_row_clone_before(t, 5, ['nutrition.test.ts', '7', 'BMR, wiek domyślny, fallback, makra i format zgodności'])
set_cell_text(t.rows[6].cells[1], '51')
set_cell_text(t.rows[6].cells[2], 'wszystkie testy zakończone powodzeniem w około 310 ms')

# Table 5.3 - functional scenarios
t = doc.tables[13]
for values in [
    ['T-14', 'Reset hasła przez e-mail i ustawienie nowego hasła', 'link i formularz nowego hasła, przekierowanie do pulpitu', 'dostarczenie zależy od SMTP Supabase'],
    ['T-15', 'Usunięcie konta z potwierdzeniem', 'dane i konto usunięte, sesja zakończona', 'RPC delete_own_account'],
    ['T-16', 'Instalacja PWA i precache', 'aplikacja instalowalna, 42 zasoby w cache', 'Chromium, manifest i Workbox'],
]:
    add_row_clone(t, values)

# Table 5.4 - build and loading metrics
t = doc.tables[14]
replace_table_rows(t, [
    ['build', 'czas pełnego builda', '10,95 s'],
    ['build', 'faza Vite', '0,97 s'],
    ['build', 'liczba przetworzonych modułów', '1799'],
    ['build', 'rozmiar katalogu dist', '1 011 269 B (38 plików)'],
    ['build', 'rozmiar assets', '771 213 B'],
    ['build', 'assets po kompresji gzip', '218 756 B (28,4%)'],
    ['build', 'jsx-runtime (wspólny fragment)', '267,17 kB / 76,53 kB gzip'],
    ['build', 'index', '187,46 kB / 59,17 kB gzip'],
    ['build', 'CSS', '87,89 kB / 15,05 kB gzip'],
    ['build', 'Dashboard / Workout / Arena', '40,23 / 37,63 / 26,84 kB'],
    ['Android', 'debug APK', '4 605 423 B (4,39 MiB)'],
    ['PWA', 'precache Workbox', '42 wpisy, 969,07 KiB'],
    ['ładowanie', 'DOMContentLoaded', '73 ms'],
    ['ładowanie', 'load', '75 ms'],
    ['ładowanie', 'transfer', '308 520 B'],
    ['ładowanie', 'liczba zasobów', '12'],
    ['ładowanie', 'rozmiar po dekompresji', '733 239 B'],
])

# Table 5.5 - security controls: split the old combined row
t = doc.tables[15]
set_cell_text(t.rows[8].cells[0], '2FA')
set_cell_text(t.rows[8].cells[1], 'przegląd funkcji')
set_cell_text(t.rows[8].cells[2], 'brak uwierzytelniania dwuskładnikowego')
set_cell_text(t.rows[8].cells[3], 'ograniczenie')
for values in [
    ['reset hasła', 'przegląd formularza i przepływu', 'resetPasswordForEmail i trasa /reset-password', 'zgodne'],
    ['usunięcie konta', 'przegląd RPC i modala', 'delete_own_account tylko dla zalogowanego użytkownika', 'zgodne'],
]:
    add_row_clone(t, values)

# Table 5.6 - requirement coverage
t = doc.tables[16]
set_cell_text(t.rows[19].cells[3], 'spełnione')
for values in [
    ['WF-26', 'reset hasła przez e-mail', 'T-14', 'spełnione'],
    ['WF-27', 'usunięcie konta przez RPC', 'T-15', 'spełnione'],
    ['WF-28', 'manifest i precache PWA', 'T-16', 'spełnione'],
]:
    add_row_clone(t, values)

# ---------------------------------------------------------------------------
# Figures 4.6-4.11 at the end of section 4.12
# ---------------------------------------------------------------------------

gallery_intro = make_para_like(perf_546,
    'Rysunki 4.6–4.11 przedstawiają interfejs finalnej wersji aplikacji. Pulpit desktopowy (4.6) grupuje parametry życiowe, heatmapę, osiągnięcia i ekwipunek; '
    'widok treningu (4.7) pokazuje wybór planu treningowego oraz historię sesji; dziennik kalorii (4.8) zestawia limit, makroskładniki i szybkie zestawy; postępy '
    '(4.9) zawierają heatmapę i wykresy; arena (4.10) prezentuje skanowanie przeciwników; pulpit mobilny (4.11) potwierdza układ jednokolumnowy i dolną nawigację.')

figures = [
    ('4.6', 'Pulpit aplikacji w widoku desktopowym', 'dashboard-desktop.png', 15.2),
    ('4.7', 'Wybór planu treningowego i historia sesji', 'workout-desktop.png', 15.2),
    ('4.8', 'Dziennik kalorii z podsumowaniem makroskładników', 'calories-desktop.png', 15.2),
    ('4.9', 'Moduł postępów z heatmapą aktywności', 'progress-desktop.png', 15.2),
    ('4.10', 'Arena Gladiatorów — skanowanie przeciwników', 'arena-desktop.png', 15.2),
    ('4.11', 'Pulpit aplikacji w widoku mobilnym', 'dashboard-mobile.png', 6.3),
]

heading_413 = next(p for p in doc.paragraphs if p.text.strip() == '4.13. Wersja Android')._p
heading_413.addprevious(gallery_intro._p)

bookmark_id = 9000
for number, caption, filename, width_cm in figures:
    image_p = doc.add_paragraph()
    image_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    image_p.paragraph_format.keep_with_next = True
    image_p.paragraph_format.space_before = Cm(0.15)
    image_p.paragraph_format.space_after = Cm(0.05)
    run = image_p.add_run()
    run.add_picture(str(SCREENS / filename), width=Cm(width_cm))

    caption_p = doc.add_paragraph(style='Legenda')
    caption_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    caption_p.paragraph_format.keep_with_next = True
    caption_p.add_run(f'Rysunek {number}. {caption}')
    add_bookmark(caption_p, f'_Ref_fig_f4_{number.split(".")[1]}', bookmark_id)
    bookmark_id += 1

    source_p = doc.add_paragraph(style='Źródło')
    source_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    source_p.add_run('Źródło: opracowanie własne (zrzut ekranu aplikacji)')

    heading_413.addprevious(image_p._p)
    heading_413.addprevious(caption_p._p)
    heading_413.addprevious(source_p._p)

# ---------------------------------------------------------------------------
# Bibliography [32]-[34]
# ---------------------------------------------------------------------------

bib_heading = next(p for p in doc.paragraphs if p.style.name == 'Heading 1' and p.text.strip() == 'Spis rysunków')
bib_entries = [
    '[32] Vite PWA Team: Vite PWA Plugin Documentation. https://vite-pwa-org.netlify.app/ [dostęp: listopad 2026].',
    '[33] Google: Workbox Documentation. https://developer.chrome.com/docs/workbox/ [dostęp: listopad 2026].',
    '[34] GitHub: GitHub Actions Documentation. https://docs.github.com/actions [dostęp: listopad 2026].',
]
bib_ref = next(p for p in doc.paragraphs if p.text.strip().startswith('[31]'))
for entry in bib_entries:
    bib_ref = insert_after(bib_ref, entry, style='Bibliografia')

# ---------------------------------------------------------------------------
# Figure list entries
# ---------------------------------------------------------------------------

list_heading = next(p for p in doc.paragraphs if p.style.name == 'Heading 1' and p.text.strip() == 'Spis tabel')
list_ref = next(p for p in doc.paragraphs if p.style.name == 'List Entry' and p.text.startswith('Rysunek 4.5'))
for number, caption, _filename, _width in figures:
    p = make_para_like(list_ref, f'Rysunek {number}. {caption}', style='List Entry')
    p.add_run().add_tab()
    add_pageref_field(p, f'_Ref_fig_f4_{number.split(".")[1]}')
    list_heading._p.addprevious(p._p)

# ---------------------------------------------------------------------------
# Save and verify
# ---------------------------------------------------------------------------

doc.save(DOCX)

# Reload for verification.
check = Document(DOCX)
title_after = [etree.tostring(p._p) for p in check.paragraphs[:19]]
assert title_before == title_after, 'Title page paragraphs changed!'
assert title_text_before == [p.text for p in check.paragraphs[:19]], 'Title page text changed!'

stale_terms = [
    'monochrom', 'Barlow', '5,04', '742 941', '736 375', '211 291', '211 kB',
    '65,23', '11,71', '186,99', '59,58', '262,66', '75,64', '1797', '44 test',
    '44 przypad', '44 testy', '245 ms', '84 ms', '85 ms', '165 501', '574 064',
    '25 lat', 'trzy migracje', 'nie została skompilowana', 'nie były częścią środowiska',
    'height_cm', 'weight_kg', 'meal_date',
]
found = []
for i, p in enumerate(check.paragraphs):
    low = p.text.lower()
    for term in stale_terms:
        if term.lower() in low:
            found.append((i, term, p.text[:150]))
for table in check.tables:
    for row in table.rows:
        for cell in row.cells:
            low = cell.text.lower()
            for term in stale_terms:
                if term.lower() in low:
                    found.append(('table', term, cell.text[:150]))

print('Saved', DOCX)
print('Title paragraphs unchanged:', len(title_after))
print('Paragraphs:', len(check.paragraphs))
print('Tables:', len(check.tables))
print('Stale terms found:', len(found))
for item in found:
    print('STALE', item)
print('Figure bookmarks:', sum(1 for p in check.paragraphs if p.text.startswith('Rysunek 4.') and p.style.name == 'Legenda' and any(n.startswith('_Ref_fig') for n in p._p.xpath('.//w:bookmarkStart/@w:name'))))
print('List entries:', [(p.text, p.style.name) for p in check.paragraphs if p.style.name == 'List Entry'][:20])
