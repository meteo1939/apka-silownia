# Uwagi do rozdziału 1

Dokument zbiera ustalenia z analizy pliku `rozdzial_1_naprawiony.docx` oraz zgodność rozdziału z rzeczywistą implementacją aplikacji FitQuest i wymaganiami przewodnika `Jak_pisac_prace_dr_L_Wieclaw_v3.8.docx`.

## 1. Poprawki merytoryczne wprowadzone w scalonej wersji pracy

W pliku `rozdzial_1_naprawiony.docx` nadal występują poniższe stwierdzenia w wersji pierwotnej. W scalonej wersji `FitQuest_praca_inzynierska.docx` zostały one poprawione. Przed oddaniem pracy należy korzystać wyłącznie ze scalonej wersji albo zaktualizować także plik źródłowy rozdziału 1.

| Miejsce | Wersja pierwotna | Stan faktyczny | Poprawka w scalonej wersji |
|---|---|---|---|
| Cel i zakres pracy, lista celów cząstkowych | „planami FBW, PPL, Upper/Lower, Bro Split” | Aplikacja ma sześć szablonów: FBW, PPL, Upper/Lower, Bro Split, Trening w Domu i Trening z Hantlami (`src/lib/onboarding.ts`) | „planami FBW, PPL, Upper/Lower, Bro Split oraz wariantami Trening w Domu i Trening z Hantlami” |
| Cel i zakres pracy, lista celów cząstkowych | „zbudowanie natywnej aplikacji Android z wykorzystaniem Capacitor 8” | Projekt jest aplikacją hybrydową: warstwa webowa działa w WebView, a Capacitor dostarcza powłokę i dostęp do API urządzenia | „zbudowanie hybrydowej aplikacji Android z wykorzystaniem Capacitor 8” |
| Cel i zakres pracy, lista celów cząstkowych | „implementację dwóch języków (PL/EN) i pięciu motywów wizualnych” | W interfejsie obowiązuje jeden monochromatyczny motyw. Nazwy pięciu motywów i kolumna motywu w bazie pozostały jako nieużywane pole techniczne | „implementację dwóch języków (PL/EN) i jednego spójnego motywu wizualnego” |
| 1.5. Historia rozwoju technologii webowych i mobilnych | „w natywnej powłoce urządzenia mobilnego” | Capacitor uruchamia aplikację webową w systemowym WebView, a nie w natywnie napisanym interfejsie | „w powłoce systemowej urządzenia mobilnego” |

Pozostałe dane liczbowe w rozdziale 1 są zgodne z aplikacją: 23 ćwiczenia w bazie, sześć grup mięśniowych (Chest, Back, Legs, Arms, Shoulders, Core) oraz cztery rzadkości przedmiotów (Common, Rare, Epic, Legendary).

## 2. Uwagi redakcyjne do rozpatrzenia

### 2.1. Brakujące odnośniki w części literaturowej

W rozdziale 1 występują odnośniki `[1]`–`[8]`, `[10]`, `[14]`–`[16]`. Pozycje `[9]`, `[11]`, `[17]` i `[18]` są w bibliografii, ale po raz pierwszy pojawiają się dopiero w rozdziałach 4–5 albo w podsumowaniu. W pracy inżynierskiej źródła te powinny zostać wykorzystane już w części literaturowej, w miejscach, do których merytorycznie należą:

- `[17]` – po zdaniu o czwartym czynniku ryzyka zgonów według WHO, w „Wstępie”;
- `[9]` – w podrozdziale 1.2, przy omówieniu grywalizacji w aplikacjach zdrowotnych;
- `[11]` i `[18]` – w podrozdziale 1.4, przy charakterystyce rynku aplikacji fitness.

Proponowane uzupełnienia zdań:

- „Według raportów Światowej Organizacji Zdrowia (WHO) niewystarczająca aktywność fizyczna stanowi czwarty główny czynnik ryzyka zgonów na świecie [...]. Wytyczne WHO podkreślają znaczenie regularnej aktywności fizycznej dla zdrowia publicznego [17].”
- „Przegląd badań Johnsona i współautorów wskazuje, że grywalizacja może wspierać zaangażowanie w interwencjach zdrowotnych, ale jej skuteczność zależy od sposobu zaprojektowania [9].”
- „Raporty branżowe wskazują, że rynek aplikacji fitness pozostaje w fazie wzrostu [11], [18].”

Nie należy dopisywać konkretnych wartości procentowych ani kwotowych, jeśli nie zostaną one zweryfikowane w raportach źródłowych.

### 2.2. Kolejność odnośników

W podrozdziale 1.2 odnośniki występują w kolejności `[5]`, `[7]`, `[6]`, `[8]`. Liczby nie rosną wraz z kolejnością pierwszego powołania, co utrudnia weryfikację bibliografii. Najprostsze rozwiązanie nie wymaga zmiany numeracji: wystarczy przenieść akapit o teorii autodeterminacji Deciego i Ryana za akapit z przeglądem Hamariego, Koivisto i Sarsy. Wtedy kolejność stanie się zgodna: `[5]`, `[6]`, `[7]`, `[8]`.

### 2.3. Nienumerowany podrozdział „Wnioski z analizy istniejących aplikacji”

Po podrozdziale 1.4.6 występuje nagłówek trzeciego poziomu „Wnioski z analizy istniejących aplikacji” bez numeru. W spisie treści jest on widoczny na tym samym poziomie co podrozdziały 1.4.1–1.4.6, ale nie ma numeru, co wygląda niespójnie. Zgodnie z przewodnikiem każdy nagłówek powinien być numerowany. Proponowana zmiana:

- „1.4.7. Wnioski z analizy istniejących aplikacji”.

Jeżeli autor chce zachować ten fragment jako nieformalne zakończenie podrozdziału 1.4, można zamiast nagłówka użyć wyróżnionego akapitu bez stylu nagłówka. Wtedy zniknie on jednak ze spisu treści.

### 2.4. Typografia

W nagłówkach i części tekstu stosowany jest dywiz zamiast półpauzy. W polskiej typografii w takich konstrukcjach poprawna jest półpauza:

- „1. Część literaturowa – rys historyczny i aktualny stan wiedzy”,
- „1.1. Trening siłowy – historia i znaczenie dla zdrowia”,
- „Arena Gladiatorów – system symulowanej rywalizacji arenowej...”.

Nazwa „Mifflin-St Jeor” pozostaje z dywizem, ponieważ jest to nazwisko.

### 2.5. Nazewnictwo autorów

W podrozdziale 1.2 raz użyto pełnych imion: „Katie Seaborn i Deborah I. Fels”, podczas gdy pozostałe źródła są przywoływane tylko nazwiskami. Dla spójności proponuje się: „Seaborn i Fels wskazują...”.

## 3. Uwagi do bibliografii

1. Pozycja `[12]` – „Ionic Team: Cross-Platform Mobile Development in 2024. https://ionic.io/resources [dostęp: 2025]” – nie wskazuje konkretnego dokumentu (tytuł, autor, data publikacji, bezpośredni adres). Taka pozycja jest trudna do zweryfikowania. Należy zastąpić ją konkretnym artykułem lub dokumentacją, na przykład dokumentacją Capacitor `[15]`, albo usunąć i oprzeć wywód na `[13]` i `[15]`.
2. Pozycja `[18]` – „Statista: Fitness Apps – Worldwide Market Insights. https://www.statista.com [dostęp: czerwiec 2025]” – prowadzi do portalu, a nie do konkretnego raportu. Należy podać pełny tytuł raportu, rok i bezpośredni adres albo zastąpić pozycję innym źródłem.
3. Pozycja `[11]` nie zawiera adresu internetowego ani daty dostępu. Warto ją uzupełnić, jeśli jest źródłem internetowym.
4. Opisy aplikacji Strong, Jefit, MyFitnessPal, Habitica i Nike Run Club nie mają przypisów. W pracy literaturowej warto dodać odnośniki do oficjalnej dokumentacji producentów lub stron sklepów z aplikacjami. Alternatywnie można dodać jedno zdanie metodologiczne, że opisy opracowano na podstawie dokumentacji producentów i materiałów publikowanych w sklepach Google Play i App Store (z datą dostępu), ale rozwiązaniem mocniejszym są przypisy przy każdej aplikacji.
5. Daty dostępu „czerwiec 2025” są dopuszczalne, jeśli źródła były rzeczywiście wtedy czytane. Jeżeli nie, należy je ujednolicić z datą przygotowania pracy (listopad 2026). Nie należy zmieniać dat wyłącznie kosmetycznie.

## 4. Czego świadomie nie zmieniano

- **Teza pracy** – zgodnie z przewodnikiem (s. 9) w pracach inżynierskich o charakterze projektowym tezę pomija się. Brak tej sekcji jest więc poprawny.
- **Streszczenie i abstract** – przewodnik nie wymaga ich w przedstawionym układzie pracy; dokument kończy się podsumowaniem, bibliografią oraz spisami rysunków i tabel.
- **Tabela porównawcza aplikacji w 1.4.6** – zestawienie ma formę opisową. Dodanie tabeli 1.1 byłoby możliwe, ale wymagałoby rozszerzenia spisu tabel i nie jest konieczne do spełnienia wymagań pracy. Decyzja należy do autora.
- **Numeracja `[1]`–`[21]`** – została zachowana zgodnie z rozdziałem 1. Nowe pozycje mają numery od `[22]`. Nie należy jej zmieniać bez jednoczesnej aktualizacji wszystkich odwołań w rozdziałach 2–5.

## 5. Lista kontrolna przed oddaniem pracy

- [ ] Użyć scalonej wersji `FitQuest_praca_inzynierska.docx` albo zaktualizować `rozdzial_1_naprawiony.docx` o cztery poprawki z tabeli w punkcie 1.
- [ ] Dodać odnośniki `[9]`, `[11]`, `[17]`, `[18]` w rozdziałach 1.2, 1.4 i we „Wstępie”.
- [ ] Zdecydować, czy „Wnioski z analizy istniejących aplikacji” mają numer 1.4.7.
- [ ] Ujednolicić półpauzy w nagłówkach i tekście.
- [ ] Zweryfikować pozycje bibliograficzne `[11]`, `[12]` i `[18]`.
- [ ] Dodać źródła opisów aplikacji lub nota metodologiczna o ich pochodzeniu.
- [ ] Po każdej zmianie w plikach Markdown ponownie wygenerować `.docx` i odświeżyć pola spisu treści oraz spisów rysunków i tabel w programie Word (Ctrl+A, F9).
