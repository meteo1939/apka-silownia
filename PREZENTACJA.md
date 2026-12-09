# FitQuest — tekst prezentacji na obronę pracy inżynierskiej

> **Wersja podstawowa:** 8–10 minut, w tym demo 4–5 minut.  
> **Wersja skrócona:** 4 minuty — sekcja 7.  
> **Zasada:** nie czytasz slajdów. Slajd pokazuje tezę, Ty ją wyjaśniasz, a demo jest dowodem.

---

## 1. Elevator pitch — 30 sekund

> Proszę Państwa, nazywam się **[imię i nazwisko]**. Chcę przedstawić **FitQuest** — aplikację, która łączy dziennik treningowy, kontrolę diety i mechanikę gry RPG.
>
> Zaczynam od pytania, które było punktem wyjścia pracy: **dlaczego ludzie przestają trenować, mimo że wiedzą, że trening jest dla nich dobry?** Jedną z ważnych przyczyn jest to, że postęp jest niewidoczny. FitQuest zamienia ten postęp w coś, co widać: poziom postaci, doświadczenie konkretnych partii mięśni, rekordy, rangę i wynik walki.
>
> To nie jest gra zamiast treningu. To **pętla motywacyjna wokół prawdziwych serii, kilogramów i kalorii**.

---

## 2. Propozycja slajdów

| # | Slajd | Co na nim jest | Czas |
|---|---|---|---|
| 1 | **FitQuest — trening, dieta, gra** | tytuł, problem, jedno zdanie o rozwiązaniu | 0:00–0:45 |
| 2 | **Jedna pętla, sześć modułów** | trenuj → zapisz → zobacz postęp → odbierz nagrodę → wróć | 0:45–2:15 |
| 3 | **Demo** | zrzuty lub żywa aplikacja: pulpit → trening → postępy → dieta → arena | 2:15–6:30 |
| 4 | **Jak to działa** | warstwy, przepływ zapisu treningu, Supabase + localStorage | 6:30–8:15 |
| 5 | **Bezpieczeństwo, offline, Android, jakość** | RLS, kolejka offline, PWA, Capacitor, testy, build | 8:15–9:15 |
| 6 | **Wyniki, ograniczenia, rozwój** | liczby, świadome ograniczenia, przyszłość, „dziękuję” | 9:15–10:00 |

**Wskazówka do slajdu 2:** nie wypisuj wszystkich funkcji. Pokaż pętlę i sześć kafelków: **Pulpit, Trening, Postępy, Dieta, Arena, Ranking**. Szczegóły zostaw na demo.

---

## 3. Scenariusz główny — 8–10 minut

### 3.1. Otwarcie — problem i obietnica (0:00–0:45)

**Mówisz:**

> Proszę Państwa, nazywam się **[imię i nazwisko]**. Przedstawiam **FitQuest** — aplikację, która łączy dziennik treningowy, kontrolę diety i grywalizację w stylu RPG.
>
> Problem: ludzie wiedzą, że powinni trenować, ale przestają, bo nie widzą postępu. FitQuest zamienia realne serie i kilogramy w widoczny rozwój postaci: doświadczenie partii mięśni, poziom bohatera i statystyki walki.
>
> To nie jest gra zamiast treningu. To **pętla motywacyjna wokół prawdziwego treningu**.

**Nie mów na tym etapie:** „to najlepsza aplikacja fitness”. Zamiast tego: „to spójna pętla, którą chcę Państwu pokazać”.

---

### 3.2. Problem i odpowiedź (0:45–1:30)

**Mówisz:**

> Widziałem trzy problemy: motywacja spada, gdy postęp jest niewidoczny; dane są rozproszone między aplikacjami; a wiele aplikacji fitness jest albo jałowych, albo przytłaczających.
>
> Odpowiedź to jedna pętla: **trenujesz → zapisujesz → widzisz postęp → dostajesz nagrodę → wracasz**. Wszystko w jednym miejscu, po polsku i po angielsku.
>
> Technicznie: **PWA**, czyli instalowalna aplikacja webowa, oraz Android przez **Capacitor**. Backend to **Supabase**: Auth, PostgreSQL i RLS, czyli reguły dostępu do wierszy. Bez własnego serwera aplikacyjnego.

**Wskaż slajd 2.**

> Sześć modułów: **Pulpit, Trening, Postępy, Dieta, Arena i Ranking**. Każdy odpowiada na inne pytanie: co dziś zrobić, co już zrobiłem, czy idę do przodu, co zjeść, czy trening przekłada się na siłę.

---

### 3.3. Co robi aplikacja — w jednym akapicie (1:30–2:15)

**Mówisz:**

> FitQuest robi pięć rzeczy.
>
> **Prowadzi trening**: plan, ćwiczenia, serie, ciężar, powtórzenia i RPE, czyli ocenę wysiłku w skali 1–10. Pilnuje przerw i podpowiada progresję.
>
> **Liczy objętość, EXP, czyli punkty doświadczenia, i rekordy**. To z nich wynika poziom postaci i poziom każdej partii mięśni.
>
> **Pokazuje postępy**: heatmapę, objętość tygodniową, częstotliwość, rekordy 1RM, czyli szacowany ciężar na jedno powtórzenie, balans mięśni i masę ciała.
>
> **Pilnuje diety**: BMR, czyli podstawowa przemiana materii, TDEE, czyli całkowite dzienne zapotrzebowanie, kalorie i makro, baza produktów i własne posiłki.
>
> I **zamienia rozwój mięśni w statystyki walki** na Arenie oraz pozycję w rankingu.
>
> Jedna aplikacja, jedna pętla, jedna postać.

---

### 3.4. Demo — logowanie, onboarding, pulpit, trening (2:15–4:45)

> **Uwaga:** dokładna ścieżka kliknięć jest w sekcji 4. Tutaj masz narrację do demo.

**Mówisz:**

> Zamiast opowiadać o ekranach, pokażę je w kolejności użytkownika. Proszę patrzeć nie na animacje, ale na to, **skąd biorą się dane**.
>
> Logowanie obsługuje Supabase Auth. Rejestracja wymaga potwierdzenia e-maila, więc na demo korzystam z gotowego konta.
>
> Po pierwszym logowaniu jest onboarding: **cel, poziom, dni i sprzęt**. Na tej podstawie aplikacja dobiera plan oraz kalorie i makro. To **reguły deterministyczne**, nie ML — można je wytłumaczyć i przetestować.
>
> Pulpit to centrum dowodzenia: poziom, seria dni, złoto, prestiż i **sześć partii mięśni**, każda z osobnym poziomem i EXP. Niżej dane fizyczne, heatmapa, osiągnięcia, ekwipunek i Czarny Rynek.
>
> Wchodzę w Trening. Wybieram FBW. Dodaję przysiad, wpisuję ciężar i powtórzenia, zaliczam serię. Aplikacja uruchamia timer przerwy i podpowiada progresję na podstawie ostatniego treningu.
>
> Po zakończeniu widzę podsumowanie: objętość, serie, nowe rekordy i EXP. Trening trafia do historii.
>
> Najważniejszy detal: zapis najpierw idzie do Supabase. Dopiero po potwierdzeniu aplikacja przyznaje EXP i aktualizuje mięśnie. Jeśli sieć padnie, trening trafia do kolejki i synchronizuje się później. Idempotentny UUID chroni przed podwójnym EXP.

---

### 3.5. Demo — postępy, dieta, arena, ranking (4:45–6:30)

**Mówisz:**

> W Postępach widać efekty: treningi, objętość, serie, tygodnie z rzędu, heatmapę, objętość tygodniową, rekordy 1RM, balans mięśni i masę ciała. To odpowiedź na pytanie: **czy naprawdę idę do przodu?**
>
> Dieta: BMR z Mifflin-St Jeor, TDEE zależne od dni treningowych, +300 kcal na masę albo −400 na redukcję, minimum 1400. Makro z masy ciała. Baza **31 produktów**, własne produkty i trzy szybkie szablony posiłków.
>
> Arena: skanuję i dostaję **sześciu przeciwników** — dwóch słabych, dwóch równych, dwóch silnych. Statystyki wynikają z mięśni: brzuch daje HP, czyli punkty życia, plecy energię, ramiona obrażenia, nogi unik, barki szansę na cios krytyczny, klatka pancerz. Walka jest automatyczna, ale widoczna. Wygrana daje złoto i prestiż. Limit: **pięć walk dziennie**.
>
> Mówię wprost: **Arena to symulacja lokalna, nie multiplayer**.
>
> Ranking: prestiż, seria i mięśnie; globalny i znajomi. Ranking globalny jest symulowany — **90 wygenerowanych profili i 10 nazwanych**. To świadome ograniczenie, żeby przetestować interfejs bez multiplayera.
>
> Na koniec ustawienia: język, avatar, układ pulpitu, wylogowanie, usunięcie konta. Na telefonie dolna nawigacja, PWA i APK.

---

### 3.6. Jak to działa — architektura (6:30–8:15)

**Mówisz:**

> Jak to działa pod spodem? **React i TypeScript**, routing i leniwe ładowanie tras. Stanem zarządza **Zustand**. Logika domenowa jest w `src/lib`: statystyki sesji, 1RM, progresja, plan, kalorie, makro, tłumaczenia. Dzięki temu można ją testować bez przeglądarki.
>
> Dane: **Supabase** — Auth, PostgreSQL i RLS — oraz **localStorage**: bufor historii, kolejka treningów, aktywna sesja i metadane. Nie ma własnego serwera. Android to **Capacitor i WebView**, czyli systemowa przeglądarka w aplikacji — a więc hybryda, nie natywny Kotlin.
>
> Zapis treningu: **upsert**, czyli zapis wstawiający albo aktualizujący rekord, do tabeli `workouts`. Sukces → EXP, poziomy, osiągnięcia. Błąd → kolejka i synchronizacja później. EXP tylko po potwierdzeniu zapisu. To jest sedno: **lokalnie szybko, w chmurze bezpiecznie, bez podwójnego naliczania**.
>
> Model: **siedem tabel**. Szczegóły sesji w `jsonb`, czyli formacie JSON w PostgreSQL. **23 ćwiczenia i 6 planów** w kodzie. Bezpieczeństwo: RLS porównuje `auth.uid()` z właścicielem; klient ma tylko `anon`; `service_role` nie występuje w aplikacji; jest reset hasła i usuwanie konta.
>
> Jakość: **51 testów w 5 plikach**, lint, build i CI, czyli automatyczna weryfikacja w GitHub Actions. Build **10,95 s**, Vite **0,97 s**. Katalog builda `dist` to **1,01 MB w 38 plikach**, **219 kB po gzipie**. PWA: **42 zasoby, 969 KiB**. APK: **4,6 MB**.

**Pokaż diagram lub slajd:**

```text
React + TypeScript (strony, komponenty, routing)
                  ↓
            Zustand (stan)
                  ↓
     src/lib (logika domenowa, testy)
                  ↓
   Supabase (Auth + PostgreSQL + RLS)
   localStorage (cache, kolejka, sesja)
                  ↑
        Capacitor / WebView (Android)
```

---

### 3.7. Wyniki, ograniczenia i zamknięcie (8:15–10:00)

**Mówisz:**

> Co się udało? Spójna pętla od rejestracji po ranking, **51 testów**, lint i build, PWA i APK, pełna dokumentacja w pracy.
>
> Co jest ograniczeniem? **Arena i ranking są symulowane**. **Android to hybryda WebView**. **Pełny offline dotyczy treningów**, nie diety i areny. **BMR ma stały wiek 30 lat**. Nie ma testów E2E, testów na fizycznym urządzeniu ani badań z użytkownikami.
>
> To decyzje zakresowe, nie ukryte wady — wszystkie są opisane w rozdziale 5.
>
> Co dalej? Prawdziwy **async multiplayer** z weryfikacją serwerową, kalendarz planów, kody kreskowe, Health Connect, testy E2E i urządzeniowe. W perspektywie asystent AI: najpierw lokalne reguły, opcjonalnie LLM przez Edge Function, bez klucza w kliencie.
>
> Najważniejsze, co udało się osiągnąć, to spójna pętla: **trening → zapis → postęp → nagroda → powrót**. Liczby są prawdziwe, nagrody wirtualne, dane chronione.
>
> Dziękuję. Czekam na pytania.

---

## 4. Demo krok po kroku

### 4.1. Przygotowanie przed wejściem

**Jeśli konto demo jeszcze nie istnieje:** załóż je dzień wcześniej, potwierdź e-mail, ukończ onboarding, zapisz dwa treningi z różnymi ćwiczeniami, dodaj jeden posiłek, wykonaj jedną walkę na Arenie i ustaw język polski. Rejestracja na żywo wymaga potwierdzenia e-maila, więc nie rób jej w trakcie prezentacji.

- [ ] Konto testowe jest **potwierdzone e-mailem** i ma ukończony onboarding.
- [ ] Konto ma **2–3 zapisane treningi**, posiłek, co najmniej jedną walkę i trochę złota.
- [ ] Język ustawiony na **polski**, motyw ciemny, zoom przeglądarki **110%**.
- [ ] Otwarta tylko karta z aplikacją; powiadomienia systemowe wyłączone.
- [ ] Internet działa, a w telefonie jest hotspot awaryjny.
- [ ] W drugiej karcie otwarty **PDF pracy** na rysunkach **4.6–4.11**.
- [ ] W telefonie zainstalowany **APK** albo otwarta wersja PWA.
- [ ] Nagrany **60–90-sekundowy backup** demo (na wypadek awarii sieci).
- [ ] **Nie zakładaj konta na żywo** — rejestracja wymaga potwierdzenia e-maila.
- [ ] **Nie usuwaj konta** na demo — to operacja nieodwracalna.

### 4.2. Ścieżka demo

1. **Logowanie — `/login`**
   - Pokaż nagłówek `Witaj ponownie, Gladiatorze.` i przycisk `Wejdź na Arenę`.
   - Powiedz: „Supabase Auth, sesja JWT, hasło minimum 6 znaków. Rejestracja wymaga potwierdzenia e-maila, dlatego korzystam z gotowego konta.”
   - Wspomnij o `Nie pamiętasz hasła?` i trasie `/reset-password` — bez klikania, żeby nie tracić czasu.

2. **Onboarding — modal `Skonfiguruj swoją postać`**
   - Jeśli konto nie ma onboardingu: pokaż kroki `Jaki masz cel?`, `Twoje doświadczenie`, `Ile dni w tygodniu?`, `Sprzęt`, `Twój plan jest gotowy`.
   - Wskaż `Masa` / `Redukcja` / `Utrzymanie` oraz `Bez sprzętu` / `Hantle` / `Pełna siłownia`.
   - Powiedz: „To reguły deterministyczne: sprzęt, poziom i liczba dni wybierają plan; z tych samych danych liczę kalorie i makro.”
   - Jeśli onboarding jest już ukończony, pomiń i powiedz: „Na tym koncie onboarding jest już zapisany; widać go w ustawieniach i można go powtórzyć.”

3. **Pulpit — `/` (nawigacja: `Dashboard`)**
   - Wskaż kolejno: `Poziom`, `Seria dni`, `Złoto`, `Prestiż`.
   - Wskaż `Statystyki Mięśni` — sześć partii, każda z własnym poziomem i EXP.
   - Wskaż `Dane Fizyczne` — waga, wzrost, BMI, BMR, TDEE.
   - Wskaż `Seria Treningowa`, `Kalendarz treningów`, `Osiągnięcia`, `Ekwipunek Bojowy`, `Czarny Rynek`.
   - Powiedz: „To jest cała pętla w pigułce: trening zasila mięśnie, mięśnie zasilają postać, postać zasila Arenę.”

4. **Trening — `/workout` (nawigacja: `Workout`)**
   - Pokaż `Dziennik Treningowy`, `Wybierz Plan Treningowy`, `Szybki start`, `Ostatni trening`.
   - Wskaż plany: `Push, Pull, Legs (PPL)`, `Full Body Workout (FBW)`, `Góra / Dół (Upper/Lower)`, `Trening Klatki i Bicepsa`, `Trening w Domu`, `Trening z Hantlami`.
   - Kliknij plan (np. FBW) → `Aktywna sesja`.
   - Kliknij `Dodaj Ćwiczenie`, wpisz `Przysiad`, dodaj.
   - Wpisz ciężar i powtórzenia, kliknij `Zalicz serię`.
   - Pokaż timer `Przerwa`, `+30 s`, `Pomiń`.
   - Wskaż `Sugestia` / `Spróbuj ... kg` i wyjaśnij, że wynika z ostatniego treningu.
   - Kliknij `Zakończ` → `Podsumowanie sesji`: `Objętość`, `Nowe rekordy`, `Zapisz trening`.
   - Po zapisie wskaż `Historia treningów` i `Szczegóły`.

5. **Postępy — `/progress` (nawigacja: `Progress`)**
   - Wskaż `Treningi`, `Objętość`, `Serie`, `Tygodnie z rzędu`.
   - Pokaż `Kalendarz treningów` (heatmapa) i `Objętość tygodniowa`.
   - Pokaż `Rekordy osobiste` i `Szac. 1RM`.
   - Pokaż `Balans mięśni` i `Masa ciała` / `Dodaj wagę`.
   - Powiedz: „To nie są dane z czapki — wszystko pochodzi z zapisanych sesji.”

6. **Dieta — `/calories` (nawigacja: `Diet`)**
   - Wskaż `Licznik Kalorii`, `Zapotrzebowanie (BMR)`, `Pozostało`.
   - Pokaż paski `Białko`, `Tłuszcze`, `Węglowodany`.
   - Pokaż `Szybkie szablony posiłków` (`Śniadanie Siłacza`, `Obiad Gladiatora`, `Shake`).
   - Wpisz produkt w `Wyszukaj produkt w bazie...` (np. `Pierś z kurczaka`), dodaj porcję.
   - Wskaż `Historia dzisiejszych posiłków`.
   - Powiedz: „BMR to Mifflin-St Jeor z domyślnym wiekiem 30 lat; makro liczę z masy ciała i celu.”

7. **Arena — `/arena` (nawigacja: `Arena`)**
   - Kliknij `Skanuj Arenę`.
   - Pokaż sześciu przeciwników i etykiety `Słaby`, `Równy`, `Silny` oraz mnożniki `0.5x`, `1.0x`, `1.6x`.
   - Kliknij `Walcz` przy wybranym przeciwniku.
   - Pokaż log walki, `PŻ`, `Energia`, `UNIK!`, `BLOK!`, `KRYTYCZNE UDERZENIE!`.
   - Po wyniku pokaż `ZWYCIĘSTWO!`, `Złoto`, `Prestiż`.
   - Powiedz: „Limit to pięć walk dziennie; to symulacja lokalna, nie multiplayer.”

8. **Ranking — `/leaderboard` (nawigacja: `Rankings`)**
   - Pokaż `Hall of Sławy`, `Twoja pozycja`, `Globalny` / `Znajomi`.
   - Przełącz kategorie `Prestiż`, `Seria`, `Mięśnie`.
   - Wskaż `Dodaj Znajomego`.
   - Powiedz: „Ranking globalny jest symulowany — 90 profili wygenerowanych i 10 nazwanych; to celowo, żeby przetestować interfejs bez multiplayera.”

9. **Ustawienia i mobile — `/` → `Ustawienia Aplikacji`**
   - Pokaż `Wybierz Język` (PL/EN), `Personalizacja pulpitu`, `Wyloguj się`, `Usuń konto`.
   - Na telefonie pokaż dolną nawigację i układ jednokolumnowy.
   - Jeśli masz czas: pokaż zainstalowaną PWA lub APK.
   - Powiedz: „To ta sama baza kodu: web, PWA i Android przez Capacitor.”

---

## 5. Jak działa aplikacja — szczegóły do odpowiedzi

### 5.1. Architektura w jednym akapicie

FitQuest to jednostronicowa aplikacja React + TypeScript budowana przez Vite. Routing obsługuje React Router, stan — Zustand, a logika domenowa jest wydzielona do `src/lib`. Warstwa danych to Supabase (Auth, PostgreSQL, RLS) oraz `localStorage` (bufor historii, kolejka treningów, aktywna sesja, metadane). Wersja Android to Capacitor 8 uruchamiający tę samą aplikację w systemowym WebView. Nie ma własnego serwera aplikacyjnego.

### 5.2. Przepływ zapisu treningu — najlepszy szczegół techniczny

1. Użytkownik kończy sesję i klika `Zapisz trening`.
2. `Workout` oblicza statystyki: objętość, serie, partie mięśni, EXP, rekordy.
3. `saveWorkout` wywołuje `saveWorkoutLog`.
4. `saveWorkoutLog` próbuje wykonać upsert w tabeli `workouts`.
5. **Sukces:** rekord trafia do historii, EXP i poziomy mięśni są aktualizowane, osiągnięcia są sprawdzane, a widok dostaje podsumowanie.
6. **Błąd:** rekord trafia do lokalnej kolejki z flagą `pendingSync`; `OfflineBanner` pokazuje liczbę oczekujących.
7. Po powrocie sieci trening jest ponawiany. Idempotentny identyfikator sesji (UUID) zapobiega duplikatom.
8. EXP jest przyznawany **tylko po potwierdzeniu zapisu** — nie lokalnie „na wiarę”.

To rozwiązanie jest prostsze niż pełna kolejka wielu typów operacji, ale oznacza, że tylko treningi są w pełni odporne na brak sieci. Posiłki, ekwipunek i walki wymagają połączenia — i tak jest opisane w pracy.

### 5.3. Model danych

| Tabela | Rola |
|---|---|
| `profiles` | profil, poziom, EXP, seria, złoto, prestiż, walki, język, znajomi |
| `muscle_stats` | poziom i EXP sześciu partii mięśni |
| `workouts` | nagłówek sesji + `details jsonb` (ćwiczenia, serie, RPE, notatki, PR) |
| `meals` | posiłki, kalorie, data, białko, węglowodany, tłuszcze |
| `achievements` | zdobyte osiągnięcia |
| `inventory` | przedmioty: nazwa, typ, rzadkość, statystyka, wartość |
| `equipped_items` | trzy sloty: broń, pancerz, akcesorium |

Dodatkowo: 23 ćwiczenia i 6 planów w kodzie, 31 produktów w bazie żywieniowej, 18 szablonów przedmiotów i 4 rzadkości.

### 5.4. Bezpieczeństwo

- Supabase Auth: rejestracja, logowanie, reset hasła, sesja JWT.
- RLS na każdej tabeli: `auth.uid()` = właściciel rekordu.
- Profil czytany tylko przez właściciela; ranking nie potrzebuje publicznego odczytu profili.
- Klient używa tylko klucza `anon`; `service_role` nie występuje w aplikacji.
- Trigger `handle_new_user` tworzy profil i sześć rekordów `muscle_stats`; bezpośrednie wywołanie funkcji triggera odebrano rolom `public`, `anon` i `authenticated`.
- `delete_own_account` działa jako `SECURITY DEFINER`, przyjmuje ID wyłącznie z `auth.uid()` i usuwa dane zależne, profil i konto.
- Ograniczenia: brak 2FA, minimum 6 znaków hasła, brak panelu administracyjnego, brak audytu zewnętrznego.

### 5.5. Offline, PWA i Android

- Aktywna sesja jest zapisywana w `localStorage` po każdej zmianie i przywracana, jeśli ma mniej niż 24 godziny.
- Kolejka treningów oczekujących na synchronizację jest kluczowana identyfikatorem użytkownika.
- Workbox precache'uje 42 zasoby (969,07 KiB); manifest PWA pozwala zainstalować aplikację.
- Cache nie zastępuje backendu: posiłki, ekwipunek i arena nadal wymagają sieci.
- Android: Capacitor 8, `com.fitquest.app`, `minSdkVersion 24`, `compileSdkVersion 36`, `targetSdkVersion 36`; APK debug 4 605 423 B.
- To hybryda WebView, nie natywny port. Zaleta: jedna baza kodu. Wada: zależność od WebView i brak natywnych API.

### 5.6. Testy i wyniki

| Obszar | Wynik |
|---|---|
| Testy jednostkowe | 51 przypadków w 5 plikach, wszystkie przechodzą |
| Lint / build | przechodzą |
| Build produkcyjny | 10,95 s; faza Vite 0,97 s |
| `dist` | 1 011 269 B w 38 plikach |
| Gzip | 218 756 B |
| PWA | 42 zasoby, 969,07 KiB |
| Android | APK debug 4 605 423 B; `lintDebug` 0 błędów i 15 ostrzeżeń; `assembleDebug` przechodzi |
| Testy manualne | 13 scenariuszy funkcjonalnych, m.in. rejestracja, onboarding, trening, offline, arena, dieta, ranking, responsywność |

To pomiary z pracy; najnowszy build był szybszy, ale w prezentacji trzymam się wartości udokumentowanych.

Czego nie ma: testów E2E, pomiaru pokrycia kodu, testów na fizycznym urządzeniu i badań z rzeczywistymi użytkownikami. To ograniczenia opisane w rozdziale 5.7.

---

## 6. Q&A — pytania, które mogą paść

| Pytanie | Odpowiedź |
|---|---|
| **Dlaczego React, a nie aplikacja natywna?** | Jedna baza kodu dla web, PWA i Androida; React + TypeScript daje szybki development i dobry ekosystem. Tradeoff: WebView zamiast natywnych komponentów. Nie potrzebuję tu czujników ani push, więc hybryda wystarcza. |
| **Dlaczego Supabase, a nie własny backend?** | Supabase daje Auth, PostgreSQL i RLS bez pisania serwera — to duża oszczędność dla projektu jednoosobowego. Tradeoff: vendor lock-in i logika gry po stronie klienta. W przyszłości można dodać Edge Functions. |
| **Jakie dane są w chmurze, a jakie lokalnie?** | W Supabase: profil, treningi, posiłki, osiągnięcia, ekwipunek, statystyki mięśni. Lokalnie: aktywna sesja, kolejka oczekujących treningów, onboarding, dziennik masy ciała i układ pulpitu. |
| **Jak chronisz dane użytkownika?** | RLS porównuje `auth.uid()` z właścicielem rekordu; klient ma tylko `anon`; `service_role` nie występuje w aplikacji; jest reset hasła i usuwanie konta. Brak 2FA i audytu zewnętrznego — to ograniczenia. |
| **Co się stanie, gdy internet padnie w trakcie treningu?** | Aktywna sesja jest w `localStorage`; po zakończeniu trening trafia do kolejki jako pending. Po powrocie sieci jest synchronizowany, a EXP przyznawany dopiero po potwierdzeniu zapisu. Idempotentny UUID chroni przed duplikatem. |
| **Jak liczysz EXP?** | `EXP = ćwiczenia × 20 + serie × 10 + floor(objętość / 1000)`. Przykład: 4 ćwiczenia, 12 serii, 6000 kg → 80 + 120 + 6 = 206 EXP. Poziom rośnie liniowo: próg to 100 × poziom. |
| **Jak liczysz 1RM?** | Wzór Epleya: `ciężar × (1 + powtórzenia / 30)`, zaokrąglony do 0,1 kg. Dla ćwiczeń z masą ciała (ciężar 0) rekord nie jest tworzony. |
| **Jak działa progresja ciężaru?** | Bierze ostatni trening z danym ćwiczeniem. Jeśli wszystkie serie osiągnęły cel, dodaje 5 kg dla nóg i pleców, 2,5 kg dla klatki i barków, 1,25 kg dla ramion, 0 kg dla brzucha; zaokrągla do 0,25 kg. W przeciwnym razie każe powtórzyć ciężar. |
| **Jak dobierasz plan treningowy?** | Deterministyczne reguły: brak sprzętu → plan domowy; hantle → plan z hantlami; pełna siłownia → zależnie od poziomu i liczby dni: FBW, PPL, Upper/Lower lub Bro Split. To nie ML, więc można to wytłumaczyć i przetestować. |
| **Jak liczysz kalorie?** | Mifflin-St Jeor z domyślnym wiekiem 30 lat; współczynnik aktywności 1,375 / 1,55 / 1,725 zależnie od dni; +300 kcal na masę, −400 na redukcję; minimum 1400 kcal. Białko 1,8–2,2 g/kg, tłuszcze 0,9–1,0 g/kg, węglowodany uzupełniają bilans. |
| **Dlaczego wiek 30 lat?** | Profil nie przechowuje daty urodzenia. Wiek 30 jest wspólną stałą `DEFAULT_BMR_AGE` dla onboardingu i widoku kalorii, więc oba moduły dają ten sam wynik. To uproszczenie — przyszłościowo można dodać datę urodzenia. |
| **Czy Arena to multiplayer?** | Nie. To lokalna symulacja walki: sześciu przeciwników w trzech kategoriach trudności, statystyki z poziomów mięśni i ekwipunku, automatyczna walka z logiem. Limit 5 walk dziennie. Prawdziwy multiplayer to przyszłość. |
| **Czy ranking jest prawdziwy?** | Ranking globalny jest symulowany: 90 wygenerowanych profili i 10 nazwanych. Lista znajomych pozwala dodać nicki. To świadome ograniczenie, żeby przetestować interfejs bez wdrażania multiplayera. |
| **Czy testy są wystarczające?** | 51 testów jednostkowych obejmuje logikę domenową; przepływy sprawdzałem manualnie (13 scenariuszy), a bezpieczeństwo przez RLS i próbę odczytu bez logowania. Nie ma testów E2E ani testów na fizycznym urządzeniu — to opisane ograniczenie. |
| **Jak wypada wydajność?** | Build 10,95 s, Vite 0,97 s, `dist` 1,01 MB, 219 kB po gzipie, PWA 42 zasoby. Ładowanie logowania lokalnie: 73 ms DOMContentLoaded i 75 ms load — to dolna granica, bez throttlingu. |
| **Dlaczego Android to WebView, a nie Kotlin?** | Capacitor pozwala użyć tej samej aplikacji React i dostarczyć APK bez utrzymywania dwóch codebase’ów. Wada: wydajność i zależność od WebView. W pracy nazywam to hybrydą, nie portem natywnym. |
| **Czy aplikacja jest dostępna?** | Jest widoczny focus, etykiety ARIA, link „Przejdź do treści”, obsługa `prefers-reduced-motion` i wysoki kontrast. Nie ma formalnego audytu WCAG — to przyszły krok. |
| **Czy jest AI?** | W wersji 1.0 nie. Plan w `PLAN_AI.md` zakłada najpierw lokalny silnik reguł, a opcjonalnie LLM przez Supabase Edge Function. Klucz API nie może być w kliencie; dane zdrowotne wymagają zgody, cache i limitów. |
| **Co było najtrudniejsze?** | Pogodzenie lokalnego zapisu z naliczaniem EXP tylko raz oraz bezpieczeństwo RLS. Dużo pracy zajęło też dopracowanie responsywnego UI i build Android bez Android Studio. |
| **Co byś poprawił w kolejnej wersji?** | Prawdziwy async multiplayer z weryfikacją serwerową, kalendarz planów, kody kreskowe, Health Connect, testy E2E, testy na urządzeniach, podział store’a i leniwe ładowanie tłumaczeń. |
| **Czy to jest gotowe produkcyjnie?** | To dopracowane MVP/demo, nie produkt komercyjny. Brak realnych użytkowników, monitoringu, pełnych testów urządzeń i audytu prawnego. Nadaje się do dalszego rozwoju i obrony jako praca inżynierska. |

---

## 7. Wariant 4-minutowy

**0:00–0:30 — otwarcie**

> FitQuest to aplikacja, która łączy dziennik treningowy, dietę i grę RPG. Problem: ludzie przestają trenować, bo nie widzą postępu. Rozwiązanie: każdy zapisany trening daje EXP partiom mięśni, a te przekładają się na statystyki walki. To pętla motywacyjna wokół prawdziwego treningu, nie gra zamiast treningu.

**0:30–1:00 — co robi**

> Sześć modułów: Pulpit, Trening, Postępy, Dieta, Arena, Ranking. Trening zapisuje serie, ciężar, powtórzenia i RPE; aplikacja liczy objętość, EXP i rekordy. Dieta liczy BMR, TDEE i makro. Arena zamienia poziomy mięśni w HP, energię, obrażenia, unik, szansę na cios krytyczny i pancerz. Ranking porównuje prestiż, serię i mięśnie.

**1:00–2:30 — demo**

> Na pulpicie widać poziom, serię dni, złoto, prestiż i sześć partii mięśni. Wchodzę w Trening, wybieram FBW, dodaję przysiad, zaliczam serię, pokazuję timer przerwy i podpowiedź progresji. Zapisuję trening — najpierw do Supabase, dopiero potem EXP. W Postępach pokazuję heatmapę, objętość, rekordy i balans mięśni. W Diecie — BMR, makro i dziennik. Na Arenie skanuję przeciwników i pokazuję walkę oraz nagrody.

**2:30–3:30 — architektura**

> React + TypeScript, Zustand, logika w `src/lib`, Supabase Auth/Postgres/RLS i localStorage. Nie ma własnego serwera. Zapis treningu jest lokalnie pierwszy: sukces → EXP; błąd → kolejka i synchronizacja później. Idempotentny UUID chroni przed podwójnym EXP. Android to Capacitor/WebView, czyli hybryda.

**3:30–4:00 — wyniki i zamknięcie**

> 51 testów, lint i build przechodzą, PWA ma 42 zasoby, APK ma 4,6 MB. Ograniczenia: Arena i ranking są symulowane, offline dotyczy treningów, BMR ma stały wiek 30 lat, nie ma E2E ani testów na urządzeniu. Najważniejsze, co udało się zrobić, to spójna pętla: trening → zapis → postęp → nagroda → powrót. Dziękuję.

---

## 8. Fallback — co zrobić, gdy demo nie wyjdzie

### 8.1. Nie można się zalogować

1. Nie debuguj na żywo dłużej niż 20–30 sekund.
2. Powiedz: „Z powodów środowiskowych pokażę interfejs na zrzutach z pracy — mechanika jest ta sama.”
3. Otwórz PDF na **rysunkach 4.6–4.11** i przejdź przez nie w kolejności: pulpit, trening, dieta, postępy, arena, mobilny pulpit.
4. Jeśli masz nagranie — odtwórz je jako backup.

### 8.2. Nie działa internet lub Supabase

- Pokaż PWA/APK z cache'owaną powłoką; jeśli dane się nie ładują, przejdź na zrzuty.
- Powiedz: „To dobra okazja, żeby pokazać, że trening jest lokalnie pierwszy — ale bez bazy nie przyznam EXP.”
- Nie obiecuj, że „za chwilę zadziała”. Przejdź do slajdów.

### 8.3. Nie ma czasu

- Pomiń onboarding i ustawienia.
- Zostań przy: pulpit → trening → podsumowanie → postępy → arena.
- Dietę i ranking pokaż jednym zdaniem, jeśli czas nie pozwala.

### 8.4. Bezpieczne zdania

- „To **świadome ograniczenie zakresu**, opisane w rozdziale 5.7.”
- „W tej wersji Arena jest **symulacją lokalną**; nie twierdzę, że to multiplayer.”
- „Ranking jest **symulowany**, żeby przetestować interfejs bez wdrażania multiplayera.”
- „Android to **hybryda Capacitor/WebView**, nie natywny Kotlin.”
- „**Nie mam wyników badań z rzeczywistymi użytkownikami** — to ograniczenie pracy.”
- „**Liczby liczy silnik reguł**; LLM byłby tylko warstwą tekstową.”
- „To **MVP/demo**, nie produkt komercyjny.”

### 8.5. Czego nie mówić

- Nie mów „w pełni natywna aplikacja Android”.
- Nie mów „multiplayer” o Arenie.
- Nie mów „prawdziwi użytkownicy”, jeśli ich nie było.
- Nie mów „100% offline” — tylko treningi są w pełni offline.
- Nie mów „AI jest w aplikacji” — jest plan, nie implementacja.
- Nie mów „gotowe produkcyjnie”.

---

## 9. Checklista przed wejściem

- [ ] Imię i nazwisko, tytuł pracy, promotor — sprawdzone.
- [ ] Slajdy 1–6 gotowe; slajd 3 ma zrzuty lub żywe demo.
- [ ] Konto testowe potwierdzone; onboarding ukończony; 2–3 treningi, posiłek, walka, złoto.
- [ ] Język PL, motyw ciemny, zoom 110%, powiadomienia wyłączone.
- [ ] Internet + hotspot; Supabase osiągalne.
- [ ] PDF pracy otwarty na rysunkach 4.6–4.11.
- [ ] Backup 60–90 s nagrania.
- [ ] APK lub PWA na telefonie.
- [ ] Woda, timer, pilot do slajdów.
- [ ] Plan B: jeśli demo padnie, przechodzisz na zrzuty bez przepraszania przez pięć minut.

---

## 10. Jedno zdanie, które warto zapamiętać

> **FitQuest zamienia prawdziwy trening w widoczny postęp, a postęp w powód, żeby wrócić jutro.**
