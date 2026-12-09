# FitQuest (Apka Siłownia) 🏋️‍♂️🎮

Nowoczesna, zoptymalizowana mobilnie aplikacja webowo-mobilna do treningu siłowego, łącząca śledzenie postępów z grywalizacją w stylu gier RPG. Zdobywaj punkty doświadczenia (EXP) dla poszczególnych partii mięśniowych, awansuj na kolejne poziomy, realizuj cele kaloryczne, kupuj epicki ekwipunek na Czarnym Rynku i walcz z gladiatorami na Arenie!

Projekt składa się z dwóch powiązanych części:
1. **Aplikacja Webowa** (`src/`) – zoptymalizowana dla urządzeń mobilnych aplikacja React + TypeScript.
2. **Aplikacja Mobilna Android** (`fitquest-android/`) – hybrydowa aplikacja Android wykorzystująca framework **Capacitor** i systemowy WebView do uruchamiania tej samej bazy kodu na telefonach.

---

## 🌟 Główne funkcje programu

- **🎮 Grywalizacja & Statystyki RPG**: Zbieraj punkty doświadczenia za każdy trening i rozwijaj wirtualnego bohatera.
- **📈 Poziomy Mięśni (Statystyki)**: Każda partia ciała (Klatka, Plecy, Nogi, Ramiona, Barki, Brzuch) ma swój własny poziom oraz pasek postępu wraz z czytelnym wskaźnikiem EXP (np. `120/300`) oraz procentowym postępem.
- **⚔️ Arena Gladiatorów (Matchmaking & Walka)**:
  - Ekran skanowania z dynamicznym radarem wyszukującym pretendentów.
  - Wybór spośród **6 przeciwników** podzielonych na kategorie trudności: **Słaby** (0.5x nagrody), **Równy** (1.0x nagrody), **Silny** (1.6x nagrody).
  - Wizualne starcia z animacjami doskoku (lunge), uników (dodge) i efektów cięć.
- **🎁 Czarny Rynek (Sklep ze Skrzynkami)**:
  - Zakup losowego ekwipunku o zróżnicowanej rzadkości (Common, Rare, Epic, Legendary).
  - W pełni animowany proces otwierania skrzyń – 1.5-sekundowa sekwencja drżenia i pulsowania prezentu 🎁 przed ukazaniem wylosowanego przedmiotu.
- **🍎 Tracker Kalorii i Makroskładników**:
  - Automatyczne wyliczanie zapotrzebowania na Białko (2g/kg), Tłuszcze (1g/kg) i Węglowodany.
  - Cele kalorii i makro pobierane z onboardingu (o ile został ukończony).
  - Wyszukiwarka produktów oraz kreator dodawania własnych posiłków.
  - Makroskładniki są zapisywane w dedykowanych kolumnach `meals` (`protein`, `carbs`, `fat`), a stary format nazw z sufiksem `|P:..g,C:..g,F:..g` pozostaje obsługiwany jako fallback.
- **🏋️ Aktywna Sesja Treningowa**:
  - Wybór gotowych planów (FBW, PPL, Trening w Domu, Trening z Hantlami) lub pustej sesji z bazy ponad 23 ćwiczeń.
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
- **🏆 Tablica Wyników (Leaderboard)**: Ranking prestiżu z trzema kryteriami i widokiem znajomych.
- **🎨 Spójny ciemny interfejs i nawigacja**:
  - Ciemny motyw **glassmorphism**: głębokie tło z rozmytymi poświatami, półprzezroczyste karty z blur, limonkowe akcenty (`#d4ff3f`) oraz cyan i bursztyn jako akcenty wtórne. Czerwień wyłącznie dla alertów, błędów i pasków HP.
  - **Nawigacja pływająca**: desktopowy pill-nav u góry i mobilny pasek unoszący się nad dołem ekranu, oba ze szkłem i podświetleniem aktywnej sekcji.
  - Responsywny układ: dwukolumnowy pulpit na szerokich ekranach, szerokości stron ograniczone dla czytelności.
  - Samodzielne hostowane fonty Inter i JetBrains Mono, obsługa `prefers-reduced-motion`, widoczny focus i link „Przejdź do treści”.
- **🌍 Lokalizacja (i18n)**:
  - Obsługa języków: **Polski** 🇵🇱 (domyślny) oraz **Angielski** 🇬🇧 z dynamicznym tłumaczeniem interfejsu, nazw ekwipunku, ćwiczeń oraz logów z walk na arenie.
  - Zapisywanie preferencji języka bezpośrednio w chmurze Supabase w profilu użytkownika.
- **🔐 Bezpieczeństwo i Logowanie**:
  - Integracja z bazą **Supabase Auth & Database**.
  - Zabezpieczenie przed przypadkowym wylogowaniem (modal z pytaniem *"Czy na pewno chcesz się wylogować?"*).
  - Reset hasła przez e-mail (`/reset-password`) oraz samodzielne usunięcie konta z poziomu ustawień (funkcja RPC `delete_own_account`).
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

### 4. Migracje Supabase (zalecane)
Aplikacja działa od razu, zapisując szczegóły sesji w istniejącej kolumnie `workouts.muscles` (z prefiksem `__fitquest:`). Aby korzystać z czystej kolumny `details jsonb`, strukturalnych makro i usuwania konta, uruchom migracje z katalogu `supabase/migrations/`:

```bash
# W Supabase SQL Editor wklej kolejno zawartość plików:
supabase/migrations/20261113090000_workout_details.sql
supabase/migrations/20261117182000_security_hardening.sql
supabase/migrations/20261118120000_profiles_select_own.sql
supabase/migrations/20261122120000_account_deletion_and_meal_macros.sql
```

Migracje dodają kolumnę `details`, indeksy, polityki RLS, kolumny makro oraz funkcję `delete_own_account()`. Nie usuwają danych istniejących użytkowników (poza świadomym usunięciem własnego konta).

### 5. Testy i kontrola jakości
```bash
npm run lint
npm test
npm run build
```
Build generuje również manifest PWA i service worker (`dist/manifest.webmanifest`, `dist/sw.js`).

---

## 📱 Uruchomienie wersji dla Androida

Wszystkie zmiany w kodzie React są w pełni kompatybilne i synchronizowane z wersją mobilną w folderze `fitquest-android/`.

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
