# Raport Postępu Pracy Dyplomowej

**Autor:** Mateusz  
**Data:** Listopad 2026  
**Kierunek:** Informatyka

---

## 📌 Temat Pracy

**„Projekt i implementacja wieloplatformowej aplikacji mobilnej wspierającej aktywność fizyczną z wykorzystaniem mechanizmów grywalizacji"**

Aplikacja nosi nazwę **FitQuest** i łączy funkcjonalność tradycyjnego dziennika treningowego z mechanikami gier RPG (role-playing game), motywując użytkowników do regularnej aktywności fizycznej poprzez system progresji postaci, walki na arenie, zdobywania ekwipunku oraz rywalizacji w rankingu.

---

## ✅ Co zostało zrealizowane

### 1. Architektura i stos technologiczny
- Zbudowanie kompletnej aplikacji **SPA (Single Page Application)** w technologiach **React 19 + TypeScript + Vite**
- Zarządzanie stanem aplikacji przy użyciu biblioteki **Zustand** z synchronizacją z bazą danych
- Integracja z **Supabase** jako Backend-as-a-Service (BaaS): uwierzytelnianie JWT, baza danych PostgreSQL, Row Level Security (RLS)
- Wdrożenie wersji natywnej na **system Android** przy użyciu frameworka **Capacitor 8** (WebView-based hybrid app)
- Projekt responsywny (mobile-first) z pełną nawigacją desktopową i układem dwukolumnowym na szerokich ekranach
- Samodzielnie hostowane fonty (Inter, JetBrains Mono), manifest PWA i service worker w wersji webowej
- CI w GitHub Actions: lint, testy, build web oraz debugowy build APK

### 2. System uwierzytelniania i profilu użytkownika
- Rejestracja i logowanie przez Supabase Auth (e-mail + hasło)
- Przechowywanie danych profilu w chmurze: imię, waga, wzrost, pasek streaka, ustawienia motywu i języka
- Dialog potwierdzenia przy wylogowaniu (bezpieczne UX)
- Automatyczne przywracanie sesji po ponownym uruchomieniu aplikacji
- Reset hasła przez e-mail z dedykowanym ekranem `/reset-password`
- Samodzielne usunięcie konta i powiązanych danych (RPC `delete_own_account`) z potwierdzeniem w ustawieniach
- Etykiety formularzy powiązane z polami (`htmlFor`/`id`), autouzupełnianie i walidacja długości hasła

### 3. System grywalizacji RPG (Gamification Engine)
- **System EXP i poziomów per partia mięśniowa** – każda z 6 grup (Klatka, Plecy, Nogi, Ramiona, Barki, Brzuch) ma niezależny poziom i pasek postępu z wyświetlanym wskaźnikiem `X/Y EXP`
- **Algorytm skalowania progów:** $\text{EXP\_TO\_NEXT\_LEVEL} = 100 \times \text{level}$
- **System Prestiżu** – globalna waluta rang, zdobywana z walk na arenie
- **System monet (Coins)** – waluta in-game do zakupu skrzynek na Czarnym Rynku
- **Streak dzienny** – nagradzanie za regularne logowanie, kamienie milowe (3, 7, 14, 30, 60, 100, 365 dni)
- **System osiągnięć** – odblokowanie odznak za osiągnięte cele (np. „Pierwszy trening", „Gladiator")

### 4. Arena Gladiatorów – silnik walki turowej
- Proceduralny **matchmaking z radarem** – wizualny ekran skanowania z animacją, generujący 6 przeciwników podzielonych na kategorie trudności: Słaby (0.5× nagrody), Równy (1.0×), Silny (1.6×)
- **Algorytm walki turowej** uwzględniający: HP, Armor, Damage, szansę na unik (Dodge), szansę na cios krytyczny (Crit) oraz zarządzanie energią
- **Mapowanie statystyk mięśni na statystyki bojowe:** np. Nogi → Dodge, Ramiona → Crit, Klatka → Armor, Brzuch → HP
- Animacje walki: doskok (lunge), unik (dodge + rozmycie), błysk krytyczny (flash ekranu), wizualne cięcia (slash)
- Kolejkowanie zdarzeń wizualnych (asynchroniczny log walki)
- Limit 5 walk na dobę z automatycznym resetem po północy

### 5. Proceduralny system ekwipunku (Loot System)
- Generator losujący przedmioty z 3 slotów (Broń, Pancerz, Akcesorium) i 18 szablonów
- Cztery stopnie rzadkości: **Common, Rare, Epic, Legendary** z wagami probabilistycznymi
- Dynamiczny generator nazw z regułami gramatyki polskiej (dopasowanie końcówek przymiotnika do rodzaju rzeczownika)
- Przedmioty modyfikują statystyki bojowe gracza na Arenie
- **Animowany modal otwierania skrzyni** – 1.5-sekundowa sekwencja drżenia + pulsowania zamiast natywnego `alert()`

### 6. Tracker kalorii i makroskładników
- Automatyczne wyliczanie zapotrzebowania kalorycznego (BMR wg wzoru Mifflina-St Jeor, wspólny wiek domyślny 30 lat) oraz rozkładu makroskładników (białko: 2g/kg, tłuszcze: 1g/kg)
- Wyszukiwarka produktów z predefiniowanej bazy
- Formularz dodawania własnych posiłków
- Przyciski „szybkich zestawów" (np. Śniadanie Siłacza)
- Paski postępu makroskładników (białko / tłuszcze / węglowodany) z wartościami X/Y
- Makroskładniki zapisywane w kolumnach `protein`, `carbs`, `fat`; odczyt starszych wpisów przez parser sufiksu nazwy

### 7. Dziennik treningowy
- Wybór spośród gotowych planów treningowych (FBW, PPL, itp.) z modalnym podglądem ćwiczeń
- Baza 23+ ćwiczeń podzielonych na partie mięśniowe z opisami technicznymi
- Dodawanie serii z wagą i powtórzeniami; usuwanie przyciskiem kosza
- Przyznawanie EXP konkretnym partiom mięśniowym po zatwierdzeniu treningu

### 8. Tablica wyników (Leaderboard)
- Ranking globalny z 100+ graczami (w tym dane rzeczywistego użytkownika)
- Trzy kategorie rankingu: Prestiż, Streak, Suma Poziomów Mięśni
- Widok „Znajomi" z możliwością dodawania graczy po nazwie użytkownika

### 9. Personalizacja i lokalizacja (i18n)
- **Jeden spójny ciemny motyw glassmorphism**: głębokie tło `#050708` z rozmytymi poświatami, półprzezroczyste karty z efektem blur, limonkowy akcent `#d4ff3f` oraz cyan `#6ee7f5` i bursztyn `#ffb16e` jako akcenty wtórne; czerwień wyłącznie dla błędów i pasków HP
- **Własny silnik tłumaczeń** bez zewnętrznych bibliotek – obsługa języka **polskiego** 🇵🇱 i **angielskiego** 🇬🇧
- Tłumaczenia dynamiczne: nazwy przedmiotów, opisy ćwiczeń, logi walk na arenie
- Preferencje zapisywane w profilu użytkownika w bazie danych Supabase
- Panel ustawień jako nakładkowe okno (overlay) otwierane ikoną ⚙️ w nagłówku

### 10. Optymalizacje mobilne i dostępność (UX/Android)
- Eliminacja domyślnych podświetleń tapnięcia (`-webkit-tap-highlight-color: transparent`)
- Blokada niezamierzonego zaznaczania tekstu (`user-select: none`) z wyjątkiem pól formularzy
- Ukrywanie paska nawigacji podczas przewijania w dół (animacja `translateY`)
- Obsługa `viewport-fit=cover` i `env(safe-area-inset-*)` dla notchy i pasków systemowych
- Link „Przejdź do treści”, widoczny focus, etykiety ARIA, poprawny kontrast tekstu pomocniczego (`#a0a0a0`)
- Ograniczenie animacji przy `prefers-reduced-motion`
- Kompilacja i synchronizacja natywna z Capacitorem (`npx cap sync android`)
- Marka aplikacji w Androidzie: żółta ikona, ciemny splash i motyw bez paska akcji

---

## ✅ Zamknięte pozycje z wcześniejszej listy

- **Testy jednostkowe** – 51 testów Vitest dla planów, BMR/makro, formatowania liczby mnogiej, kolejności pulpitu i magazynu treningów; CI uruchamia je przy każdym pushu
- **Tryb offline** – kolejka lokalna treningów z automatyczną synchronizacją po powrocie sieci; PWA cache'uje powłokę aplikacji
- **Ekran onboardingu** – kreator celu, poziomu, liczby dni i sprzętu z automatycznym doborem planu
- **Dokumentacja techniczna** – README, raport, `DESIGN.md`, migracje SQL i komentarze w kluczowej logice

## 🔲 Co pozostało do zrealizowania

- **Powiadomienia push** – przypomnienia o codziennym treningu (Capacitor Local Notifications)
- **Prawdziwy multiplayer** – zastąpienie symulowanego rankingu danymi czasu rzeczywistego z bazy Supabase (Realtime subscriptions)
- **Rozbudowa bazy produktów kalorii** – integracja z zewnętrznym API (np. Open Food Facts)
- **Dalsze pokrycie testami** – silnik walki, generator przedmiotów i przepływy uwierzytelniania (testy integracyjne)
- **Diagramy UML** – ERD bazy danych, diagram klas i sekwencji walki
- **Publikacja w Google Play Store** – podpisanie APK i przesłanie aplikacji do sklepu

---

## 📸 Zrzuty ekranu

### Arena – ekran skanowania / matchmaking

![Ekran skanowania radaru na arenie – wyszukiwanie przeciwników](file:///C:/Users/matek/.gemini/antigravity/brain/893c27f0-4860-4c18-a971-888160e0e001/media__1779311317875.png)

*Wizualny radar wyszukujący gladiatorów w pobliżu poziomu gracza wraz z terminalową konsolą logów skanowania.*

---

### Arena – potwierdzenie znalezienia przeciwnika

![Potwierdzone wykrycie sygnatur gladiatorów przez radar](file:///C:/Users/matek/.gemini/antigravity/brain/893c27f0-4860-4c18-a971-888160e0e001/media__1779311387127.png)

*Konsola radaru wypisuje logi operacji skanowania w czasie rzeczywistym przed wyświetleniem listy przeciwników.*

---

## 🛠️ Stos technologiczny

| Warstwa | Technologia |
|---|---|
| Frontend (UI) | React 19, TypeScript, Vite 8 |
| Zarządzanie stanem | Zustand 5 |
| Nawigacja (SPA) | React Router DOM 7 |
| Backend / Auth / DB | Supabase (PostgreSQL + JWT + RLS) |
| Natywna platforma mobilna | Capacitor 8 (Android) |
| Ikony | Lucide React |
| Styl | CSS Variables (własny design system) |
| Fonty | Inter Variable, JetBrains Mono Variable (self-hosted) |
| Testy | Vitest 5, ESLint 9 |
| CI/CD | GitHub Actions |
| PWA | Vite PWA (Workbox) |
| Repozytorium | GitHub (`meteo1939/apka-silownia`) |

---

*Dokument wygenerowany na potrzeby zaliczenia postępu prac nad pracą dyplomową – wrzesień 2026.*
