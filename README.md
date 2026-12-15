# FitQuest (Apka Siłownia) 🏋️‍♂️🎮

Nowoczesna, zoptymalizowana mobilnie aplikacja webowo-mobilna do treningu siłowego, łącząca śledzenie postępów z grywalizacją w stylu gier RPG. Zdobywaj punkty doświadczenia (EXP) dla poszczególnych partii mięśniowych, awansuj na kolejne poziomy, realizuj cele kaloryczne, kupuj epicki ekwipunek na Czarnym Rynku i walcz z gladiatorami na Arenie!

Projekt składa się z dwóch powiązanych części:
1. **Aplikacja Webowa** (`src/`) – zoptymalizowana dla urządzeń mobilnych aplikacja React + TypeScript.
2. **Aplikacja Mobilna Android** (`fitquest-android/`) – hybrydowa aplikacja Android wykorzystująca framework **Capacitor** i systemowy WebView do uruchamiania tej samej bazy kodu na telefonach.

---

## 🌟 Główne funkcje programu

- **🎮 Grywalizacja & Statystyki RPG**: Zbieraj punkty doświadczenia za każdy trening i rozwijaj wirtualnego bohatera.
- **🗓️ Pętla retencji**:
  - **Bonus dzienny** z 7-dniowym kalendarzem nagród (złoto, EXP, rzadki przedmiot) oraz **tarczami serii**, które chronią jeden opuszczony dzień.
  - **Wyzwania tygodnia** — 3 deterministycznie rotujące zadania liczone z ukończonych treningów; skrzynia tygodnia za komplet.
  - **Przepustka sezonowa** — 30 poziomów miesięcznych z nagrodami i skrzyniami na kamieniach milowych (EXP sezonu liczy się z treningów).
  - **Wyzwanie 1 na 1 ze znajomym** z celem treningowym, postępem i gotową treścią do skopiowania.
- **🏅 Osiągnięcia z rzadkością i tytułami**: 13 osiągnięć (Common → Legendary), opis warunków i wybierany **tytuł przy nicku** (np. „Łowca Rekordów”, „Mistrz Sezonu”).
- **⚔️ Arena 2.0 (serwerowa)**: Snapshoty graczy, seeded RNG, aktywne umiejętności (cios, mocny cios, blok, skupienie), MMR, tygodniowe awanse/spadki, miesięczne sezony, boss tygodnia, modyfikatory dnia, weekendowe bonusy, kontry głównych atutów, rewanże, replay i historia walk. Wyniki i nagrody liczy baza, nie klient.
- **🏅 Osiągnięcia z rzadkością i tytułami**: 13 osiągnięć (Common → Legendary), opis warunków i wybierany **tytuł przy nicku** (np. „Łowca Rekordów”, „Mistrz Sezonu”). Tytuły areny są widoczne przy nicku w rankingu.
- **🎁 Ekwipunek z realnym efektem**: założone przedmioty zwiększają EXP z treningu (do +15%) i szansę na łup (30% + bonus); podsumowanie treningu pokazuje rozbicie EXP i nowe osiągnięcia.
- **📈 Poziomy Mięśni (Statystyki)**: Każda partia ciała (Klatka, Plecy, Nogi, Ramiona, Barki, Brzuch) ma swój własny poziom oraz pasek postępu wraz z czytelnym wskaźnikiem EXP (np. `120/300`) oraz procentowym postępem.
- **🎁 Czarny Rynek (Sklep ze Skrzynkami)**:
  - Zakup losowego ekwipunku o zróżnicowanej rzadkości (Common, Rare, Epic, Legendary).
  - W pełni animowany proces otwierania skrzyń – 1.5-sekundowa sekwencja drżenia i pulsowania prezentu 🎁 przed ukazaniem wylosowanego przedmiotu.
- **🍎 Tracker Kalorii i Makroskładników**:
  - **Asystent diety** — lokalny generator posiłków dopasowany do brakujących kalorii, białka, węglowodanów i tłuszczu, z preferencjami (zrównoważona, wysokobiałkowa, wegetariańska, wegańska, niskowęglowodanowa).
  - **Liczenie makro z opisu** — np. „pierś z kurczaka 200 g, ryż biały 100 g, oliwa 10 g” daje kalorie i makro bez ręcznego wpisywania; parser rozumie gramy, sztuki, kromki, łyżki i szklanki.
  - **Opcjonalne AI** — model wybiera produkty wyłącznie z katalogu aplikacji, a makro jest przeliczane lokalnie; przy błędzie lub limicie zostają propozycje lokalne.
  - Automatyczne wyliczanie zapotrzebowania na Białko (2g/kg), Tłuszcze (1g/kg) i Węglowodany.
  - Cele kalorii i makro pobierane z onboardingu (o ile został ukończony).
  - Wyszukiwarka produktów oraz kreator dodawania własnych posiłków.
  - **Kołowy wskaźnik dnia** — duży pierścień kalorii z liczbą pozostałych kcal w środku oraz trzy mniejsze pierścienie białka, węglowodanów i tłuszczu pokazujące brakującą ilość.
  - **Woda** — dziennik nawodnienia z celem wyliczanym z masy ciała, szybkim dodawaniem 250/500 ml i zapisem lokalnym.
  - **Lista zakupów** — generowana z planu 7 dni, z możliwością skopiowania.
  - **Skaner kodów kreskowych** — kamera lub ręczny EAN, produkt pobierany z Open Food Facts, gramatura i makro przeliczane lokalnie.
  - Makroskładniki są zapisywane w dedykowanych kolumnach `meals` (`protein`, `carbs`, `fat`), a stary format nazw z sufiksem `|P:..g,C:..g,F:..g` pozostaje obsługiwany jako fallback.
- **🏋️ Aktywna Sesja Treningowa**:
  - **Plan na dziś** — wybór partii mięśni, deterministyczny plan lokalny (sprzęt, poziom, cel, historia) i opcjonalne dopracowanie przez AI z walidacją katalogu ćwiczeń.
  - Wybór gotowych planów (FBW, PPL, Trening w Domu, Trening z Hantlami) lub pustej sesji z bazy ponad 30 ćwiczeń.
  - Licznik czasu sesji oraz konfigurowalny timer przerw (60/90/120/180 s) z paskiem „+30 s” i pominięciem.
  - Podpowiedzi poprzednich wyników i automatyczna progresja ciężaru/powtórzeń na podstawie ostatniego treningu.
  - Serie z ciężarem, powtórzeniami i RPE, notatki do ćwiczeń oraz notatka i RPE całej sesji.
  - Sesja jest zapisywana lokalnie i wznawiana po odświeżeniu strony (do 24 godzin).
- **📚 Historia Treningów i Wykresy** (`/progress`):
  - Pełna historia sesji z rozwijanymi szczegółami i możliwością usunięcia wpisu.
  - Wykresy objętości tygodniowej, częstotliwości treningów, balansu mięśni i trendu masy ciała.
  - Rekordy osobiste (PR) z szacowanym 1RM, seria tygodni z rzędu i statystyki łączne.
- **🗓️ Miesięczny Heatmap Treningów**:
  - Kalendarz w stylu GitHuba — każda kratka to jeden dzień, a intensywność elektrycznego żółtego odpowiada liczbie serii.
  - Widok miesięczny z numerami dni, nawigacją miesięcy i wyborem dnia oraz roczny pasek 12 miesięcy.
  - Kompaktowa wersja na pulpicie z linkiem do pełnych postępów.
- **🎯 Onboarding po Rejestracji**:
  - Krótki kreator: cel (masa/redukcja/utrzymanie), poziom, liczba dni treningowych i dostępny sprzęt.
  - Automatyczny dobór planu treningowego oraz wyliczenie kalorii i makroskładników.
  - Możliwość pominięcia i uzupełnienia konfiguracji później z pulpitu lub strony Postępów.
- **🏆 Tablica Wyników (Leaderboard)**: Prawdziwe profile z bazy, ranking prestiżu, serii, mięśni i MMR areny, tytuły przy nicku oraz feed ostatnich treningów znajomych.
- **👥 Gildie**: Tworzenie gildii, kod zaproszenia, członkowie, wspólny cel tygodniowy, ranking gildii i widok aktywności.
- **🛡️ Ekonomia serwerowa**: Monety i prestiż są chronione triggerem przed bezpośrednią edycją z klienta; wydawanie waliduje RPC, a dzienne dopłaty mają limit.
- **📊 Telemetria i jakość**: Opcjonalny endpoint `VITE_TELEMETRY_URL`, lokalny bufor zdarzeń, raportowanie błędów, Web Vitals, Playwright E2E, coverage i budżet rozmiaru.
- **🎨 Spójny ciemny interfejs i nawigacja**:
  - Ciemny motyw **graphite**: grafitowe tło, półprzezroczyste karty z subtelnym rozmyciem i cieniami, stonowane stalowe akcenty (`#9aa3ad`) oraz chłodny błękit i ciepły taupe jako akcenty wtórne. Czerwień wyłącznie dla alertów, błędów i pasków HP.
  - **Nawigacja pływająca**: desktopowy pill-nav u góry i mobilny pasek unoszący się nad dołem ekranu, oba ze szkłem i podświetleniem aktywnej sekcji.
  - **Odświeżona hierarchia**: skrót „Dzisiaj”, pierścienie kalorii i makro, awatary bohatera, oprawa dywizji areny, sticky panel akcji walki, szkielety ładowania i spójne promienie kart.
  - Responsywny układ: dwukolumnowy pulpit na szerokich ekranach, szerokości stron ograniczone dla czytelności.
  - Samodzielne hostowane fonty Inter i JetBrains Mono, obsługa `prefers-reduced-motion`, widoczny focus i link „Przejdź do treści”.
- **🌍 Lokalizacja (i18n)**:
  - Obsługa języków: **Polski** 🇵🇱 (domyślny) oraz **Angielski** 🇬🇧 z dynamicznym tłumaczeniem interfejsu, nazw ekwipunku, ćwiczeń oraz logów z walk na arenie.
  - Zapisywanie preferencji języka bezpośrednio w chmurze Supabase w profilu użytkownika.
- **🔐 Bezpieczeństwo i Logowanie**:
  - Integracja z bazą **Supabase Auth & Database**.
  - Zabezpieczenie przed przypadkowym wylogowaniem (modal z pytaniem *"Czy na pewno chcesz się wylogować?"*).
  - Reset hasła przez e-mail (`/reset-password`) oraz samodzielne usunięcie konta z poziomu ustawień (funkcja RPC `delete_own_account`).
  - **Dokumenty prawne**: polityka prywatności, polityka cookies i regulamin pod `/privacy`, `/cookies`, `/terms`, z bannerem zgody i linkami w ustawieniach oraz na ekranie logowania. Dane administratora są zdefiniowane w `src/lib/legal.ts` (opcjonalnie nadpisywane przez `VITE_LEGAL_CONTROLLER` i `VITE_LEGAL_EMAIL`).
  - **Brandowany mail resetu hasła**: responsywny szablon HTML w `supabase/email-templates/reset-password.html` z linkiem jednorazowym i instrukcją bezpieczeństwa.
  - Polityki RLS ograniczające odczyt profilu i danych treningowych do właściciela.
- **📲 PWA i offline**:
  - Manifest, ikony instalacyjne i service worker (Vite PWA) dla wersji webowej.
  - Cache powłoki aplikacji i fontów; treningi zapisują się lokalnie i synchronizują po powrocie sieci.
- **✅ Jakość**:
  - Testy jednostkowe logiki (plany, BMR/makro, formatowanie liczby mnogiej, kolejność pulpitu, magazyn treningów) w Vitest.
  - GitHub Actions: lint, testy, build web oraz debugowy build APK Androida.

---

## 🛠️ Stos Technologiczny

- **Frontend**: [React 19](https://react.dev/), [TypeScript](https://www.typescriptlang.org/), [Vite](https://vitejs.dev/)
- **Zarządzanie Stanem**: [Zustand](https://zustand-demo.pmnd.rs/) (reaktywny, zsynchronizowany stan postaci)
- **Nawigacja**: [React Router DOM](https://reactrouter.com/) (SPA)
- **Backend / Baza Danych / Auth**: [Supabase](https://supabase.com/) (zabezpieczone RLS, tabela użytkowników, ekwipunku i statystyk)
- **Natywny Port Mobilny**: [Capacitor 8](https://capacitorjs.com/)
- **Ikony**: [Lucide React](https://lucide.dev/)

---

## 🚀 Uruchomienie lokalne (Development)

Upewnij się, że masz zainstalowane środowisko **[Node.js](https://nodejs.org/en/)** (zalecana wersja 22 LTS). Do builda Androida potrzebne są JDK 21 i Android SDK 36.

### 1. Klonowanie i instalacja zależności
```bash
git clone https://github.com/meteo1939/apka-silownia.git
cd apka-silownia
npm install
```

### 2. Konfiguracja zmiennych środowiskowych
Stwórz plik `.env` w głównym folderze oraz w folderze `fitquest-android/` i uzupełnij dane Supabase:
```env
VITE_SUPABASE_URL=twoj-adres-supabase
VITE_SUPABASE_ANON_KEY=twoj-klucz-anon-supabase
```

### 3. Uruchomienie serwera deweloperskiego
```bash
npm run dev
```
Aplikacja będzie dostępna pod adresem: `http://localhost:5173/`.

Opcjonalnie ustaw `VITE_APP_URL` (publiczny adres aplikacji), aby link resetujący hasło prowadził do właściwej domeny:
```env
VITE_APP_URL=https://twoja-domena.pl
```

Opcjonalny endpoint telemetrii (zbiera anonimowe zdarzenia strony, błędy i Web Vitals; bez e-maila i nicku):
```env
VITE_TELEMETRY_URL=https://twoj-endpoint.example/events
```

#### Szablon maila resetu hasła
Gotowy, responsywny szablon znajduje się w `supabase/email-templates/reset-password.html`.

1. W Supabase otwórz **Authentication → Email Templates → Reset Password**.
2. Ustaw temat: `Zmiana hasła w FitQuest`.
3. Wklej zawartość pliku `reset-password.html` jako treść wiadomości. Szablon używa zmiennej `{{ .ConfirmationURL }}` i wyświetla adres e-mail konta.
4. W **Authentication → URL Configuration** ustaw **Site URL** oraz dodaj `https://twoja-domena.pl/reset-password` do **Redirect URLs**.
5. Wyślij testową wiadomość na prawdziwą skrzynkę. Domyślny SMTP Supabase ma limity i bywa oznaczany jako spam — dla produkcji skonfiguruj własny SMTP (np. Resend, Postmark, SES).

### 4. Migracje Supabase (zalecane)
Aplikacja działa od razu, zapisując szczegóły sesji w istniejącej kolumnie `workouts.muscles` (z prefiksem `__fitquest:`). Aby korzystać z czystej kolumny `details jsonb`, strukturalnych makro i usuwania konta, uruchom migracje z katalogu `supabase/migrations/`:

```bash
# W Supabase SQL Editor wklej kolejno zawartość plików:
supabase/migrations/20261113090000_workout_details.sql
supabase/migrations/20261117182000_security_hardening.sql
supabase/migrations/20261118120000_profiles_select_own.sql
supabase/migrations/20261122120000_account_deletion_and_meal_macros.sql
supabase/migrations/20261209140000_ai_coach.sql
supabase/migrations/20261210130000_ai_coach_hardening.sql
supabase/migrations/20261210131000_ai_quota_user_param.sql
supabase/migrations/20261211090000_duels.sql
supabase/migrations/20261211091000_duels_rls.sql
supabase/migrations/20261211100000_reward_claims.sql
supabase/migrations/20261211110000_arena_foundation.sql
supabase/migrations/20261211111000_arena_battles.sql
supabase/migrations/20261211112000_arena_progression.sql
supabase/migrations/20261211120000_leaderboard_social.sql
supabase/migrations/20261211121000_guilds.sql
supabase/migrations/20261211122000_economy.sql
supabase/migrations/20261211123000_arena_friends.sql
supabase/migrations/20261211124000_profiles_owner_only.sql
supabase/migrations/20261211125000_security_hardening_catalogs.sql
```

Migracje dodają kolumnę `details`, indeksy, polityki RLS, kolumny makro, funkcję `delete_own_account()`, tabele i limity opcjonalnego asystenta AI, backend wyzwań 1v1, server-side claim ledger dla nagród dziennych, sezonowych i duelowych, serwerową Arenę 2.0 (snapshoty, walki, MMR, sezony, sklep i zadania), prawdziwy ranking i feed znajomych, gildie, ekonomię serwerową oraz walki ze znajomymi na snapshotach. Ostatnia migracja przywraca odczyt profilu wyłącznie właścicielowi — ranking, wyszukiwarka i feed korzystają z RPC `SECURITY DEFINER`. Migracje nie usuwają danych istniejących użytkowników (poza świadomym usunięciem własnego konta).

### 5. Opcjonalny asystent AI (plan darmowy, bez ryzyka naliczeń)

Karta **Trener AI** na pulpicie działa od razu w trybie lokalnym: silnik reguł liczy analizę z danych w aplikacji, bez internetu, bez klucza i bez wysyłania czegokolwiek. Warstwa LLM jest opcjonalna i wymaga świadomej zgody użytkownika. Ten sam mechanizm obsługuje **plan treningowy** na wybrane partie oraz **asystenta diety** na stronie Kalorii (`kind: weekly_review | workout_plan | meal_plan`).

**Co jest potrzebne, aby włączyć LLM:**

1. Darmowe konto **Groq** (`https://console.groq.com`) i klucz API. **Nie dodawaj karty ani nie włączaj billing.**
2. Sekret Supabase Edge Function o nazwie `GROQ_API_KEY` (Dashboard → Edge Functions → Secrets). Klucz nigdy nie trafia do kodu, `.env` z prefiksem `VITE_` ani APK. Domyślny model to `openai/gpt-oss-20b`; można go zmienić sekretem `GROQ_MODEL`.
3. Opcjonalny fallback **Cloudflare Workers AI**: sekrety `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` oraz opcjonalnie `CLOUDFLARE_MODEL`.
4. Opcjonalne limity: `AI_USER_DAILY_LIMIT` (domyślnie 3) i `AI_GLOBAL_DAILY_LIMIT` (domyślnie 60).

Edge Function `ai-coach` jest już wdrożona z `verify_jwt: true`. Bez sekretu `GROQ_API_KEY` aplikacja nadal działa: po zgodzie użytkownika funkcja zwraca `provider_unavailable`, a klient pokazuje wynik lokalny.

Konfiguracja została sprawdzona end-to-end: model zwraca polską analizę, drugie identyczne wywołanie analizy tygodnia trafia do cache, a czwarte zapytanie danego dnia kończy się `429` i powrotem do silnika lokalnego. Plany treningowe i posiłki nie są cache'owane — każde zapytanie zużywa jeden limit.

**Dlaczego to nie generuje kosztów po przekroczeniu limitu:**

- dostawcy są używani wyłącznie w planie darmowym, bez metody płatności i bez włączonego billingu,
- po wyczerpaniu limitu Groq/Cloudflare zwracają błąd (np. HTTP 429), a nie fakturę,
- dodatkowo działa twarda kwota: 3 zapytania AI na użytkownika dziennie (analiza, plan treningu lub posiłki — wspólny licznik), 60 dziennie globalnie i cache analizy tygodnia na 7 dni,
- przy błędzie, braku internetu lub braku klucza aplikacja wraca do lokalnego silnika reguł.

Free tier nie daje gwarancji SLA, a limity dostawców mogą się zmienić. Jeśli kiedykolwiek dodasz kartę lub włączysz billing u dostawcy, naliczenia staną się możliwe — dlatego tego nie robimy.

**Prywatność:** do modelu trafiają tylko zagregowane liczby (treningi, serie, objętość, masa, kalorie, białko, BMI, pozostałe makro i preferencja diety). Bez e-maila, nazwy użytkownika, notatek, nazw posiłków ani danych kontaktowych. AI jest domyślnie wyłączone i wymaga zapisanej zgody (`ai_consent_at`).

### 6. Grywalizacja i stan gry
Wyzwania tygodnia, przepustka sezonowa, bonus dzienny, tarcze serii i wyzwania znajomych zapisują się w `user_metadata` (z lokalnym cache i synchronizacją). Nagrody dzienne, sezonowe i duelowe są zatwierdzane po stronie bazy przez RPC i tabelę `reward_claims`; postęp treningowy liczy się z tabeli `workouts`. Wyzwania 1v1 korzystają z tabeli `duels` i funkcji `send_duel`, `respond_duel`, `list_duels`, `claim_duel`. Ekwipunek zwiększa EXP i szansę na łup bez zmiany schematu.

### 6a. Arena 2.0 (serwerowa)
Arena korzysta z tabel `arena_profiles`, `arena_snapshots`, `arena_battles`, `arena_season_history`, `arena_purchases` i `arena_reward_claims`. Klient wysyła tylko akcję (`strike`, `heavy`, `block`, `focus`); obrażenia, kryty, bloki, MMR, nagrody i limit walk są liczone w `SECURITY DEFINER` RPC. Start walki jest idempotentny przez `request_key`, a zakończenie nie może zostać powtórzone.

- **PvP na snapshotach:** matchmaking bierze realnych graczy o podobnym MMR i uzupełnia listę botami treningowymi. Walka zapisuje seed i pełny replay.
- **Aktywne umiejętności:** cios, mocny cios, blok i skupienie; energia i garda są częścią stanu walki.
- **Sezony i dywizje:** bilans tygodnia daje awans lub spadek, sezon miesięczny ma nagrody za dywizję i miejsce, a ranking jest liczony osobno dla każdej dywizji.
- **Boss i modyfikatory:** deterministyczny modyfikator dnia oraz tygodniowy boss z gwarantowaną epicką nagrodą.
- **Nagrody i sklep:** pierwsza wygrana dnia, serie 3/5/10, złoto, prestiż, MMR i kosmetyczne tytuły widoczne przy nicku.
- **Zadania areny:** wygrane, seria, liczba walk i boss; odbiór przez `arena_claim_quest`.
- **Dostępność:** tryb ograniczonych animacji, log `aria-live`, liczby HP obok pasków i auto-rozwiązanie walki.
- **Statystyki mięśni w Arenie:** panel pokazuje poziom, EXP, aktualny bonus bojowy (HP, DMG, ARM, unik, energia, kryt), najmocniejszą partię i sugerowany focus z przejściem do planu treningu.
- **Społeczność:** prawdziwy ranking profili, feed aktywności znajomych, wyszukiwanie graczy, gildie z kodem zaproszenia i wspólnym celem tygodniowym.
- **Walka ze znajomym:** wybór znajomego w Arenie i prawdziwy pojedynek 1v1 na jego snapshotcie (MMR, nagrody i wynik po stronie serwera).
- **Ekonomia:** trigger blokuje bezpośrednią zmianę monet/prestiżu przez klienta; `economy_spend_coins` waliduje zakupy, a `economy_add_coins`/`economy_add_prestige` mają dzienny limit.
- **Telemetria:** opcjonalny `VITE_TELEMETRY_URL`, lokalny bufor zdarzeń, raport błędów i Web Vitals.

### 7. Testy i kontrola jakości
```bash
npm run lint
npm test
npm run test:coverage
npm run test:e2e
npm run a11y:contrast
npm run build
npm run bundle:check
```
Testy E2E korzystają z Playwright. Publiczne scenariusze działają od razu; scenariusze zalogowane wymagają `E2E_EMAIL` i `E2E_PASSWORD`. Build generuje również manifest PWA i service worker (`dist/manifest.webmanifest`, `dist/sw.js`), a `bundle:check` pilnuje budżetu rozmiaru.

---

## 📱 Uruchomienie wersji dla Androida

Główny katalog `src/` jest źródłem prawdy dla wersji webowej. Projekt Android ma własną kopię w `fitquest-android/src`; przed buildem APK zsynchronizuj zmienione pliki źródłowe i style.

### 1. Zbudowanie plików webowych i synchronizacja Capacitora
Z poziomu głównego folderu lub `fitquest-android/`:
```bash
# Wejdź do folderu Androida
cd fitquest-android

# Zainstaluj zależności
npm install

# Skompiluj aplikację React
npm run build

# Zsynchronizuj zasoby z platformą Android
npx cap sync android
```

### 2. Kompilacja i uruchomienie w Android Studio
- Otwórz **Android Studio**.
- Wybierz **Open...** i wskaż folder `fitquest-android/android`.
- Podłącz urządzenie z debugowaniem USB lub uruchom emulator i kliknij **Run** (zielony trójkąt).

Build z terminala (Windows, JDK 21 i Android SDK w `ANDROID_HOME`):
```powershell
cd fitquest-android/android
.\gradlew.bat assembleDebug
```
APK trafia do `fitquest-android/android/app/build/outputs/apk/debug/app-debug.apk`.
