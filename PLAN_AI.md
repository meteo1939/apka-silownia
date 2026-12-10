# FitQuest — plan wdrożenia AI (wersja darmowa)

**Data:** 27.11.2026, aktualizacja wdrożeniowa: 10.12.2026  
**Status:** etap 1 (lokalny silnik reguł + karta na pulpicie) i etap 2 (Edge Function, zgoda, cache, kwota, Groq/Cloudflare) zrealizowane w kodzie. Warstwa LLM pozostaje opcjonalna i wymaga sekretu dostawcy.  
**Zakres:** asystent treningowy i dietetyczny dla FitQuest (React + Supabase + Capacitor/Android).

---

**Spis treści**

1. Wnioski w skrócie
2. Czy AI ma sens w FitQuest?
3. Warianty implementacji
4. Rekomendowana architektura
5. Funkcje AI — priorytety
6. Silnik reguł — algorytmy
7. Warstwa LLM
8. Baza danych i Edge Function
9. Plan wdrożenia
10. Metryki i ewaluacja
11. Ryzyka i mitygacje
12. Jak opisać to w pracy dyplomowej
13. Rekomendacja końcowa
- Dodatek A. Przykładowe komunikaty
- Dodatek B. Minimalny zakres na „już”

---

## 1. Wnioski w skrócie

**Tak, AI ma sens w FitQuest — ale nie jako „czat z ChatGPT w aplikacji”.** Największą wartość daje asystent, który zna dane użytkownika i podpowiada konkretne działania. W tej aplikacji 70–80% takiej wartości można uzyskać **bez LLM**, lokalnie, za 0 zł i bez internetu. LLM jest tylko warstwą, która ładniej formułuje tekst, odpowiada na pytania i parsuje luźny język.

### Rekomendacja

1. **Rdzeń: lokalny silnik reguł** (`src/lib/coach/`) — korzysta z istniejących danych: treningów, serii, RPE, objętości, balansu mięśni, rekordów, wagi, kalorii i makro. Działa offline, natychmiast, bez wysyłania danych.
2. **Opcjonalna warstwa LLM** — przez **Supabase Edge Function**, nigdy bezpośrednio z klienta. Funkcja weryfikuje JWT, sprawdza zgodę i limit, cache’uje odpowiedzi i wywołuje darmowego dostawcę.
3. **Darmowy dostawca na start: Groq** (model z rodziny `gpt-oss-20b`/`120b` lub `qwen3.8-27b`) — brak trenowania na danych, 1 000 zapytań/dzień i 200 tys. tokenów/dzień na model, bez karty. **Fallback: Cloudflare Workers AI** (10 tys. neuronów/dzień, brak trenowania, brak retencji).
4. **Nie używać darmowego Gemini do danych zdrowotnych w EEA** — darmowy tier może wykorzystywać treści do ulepszania produktów, a regulamin może wymagać płatnych usług dla klientów API w EEA. Nadaje się tylko do prototypu na danych syntetycznych.
5. **Nie robić modelu on-device w APK** — model 0,5–2 GB, WebGPU w Android WebView, bateria i rozmiar aplikacji. To nie jest dobry kierunek dla tej skali projektu.

### Koszt i czas

| Wariant | Koszt | Czas MVP | Uwagi |
|---|---:|---:|---|
| Tylko lokalny silnik reguł | 0 zł | 4–6 dni | Najlepszy stosunek wartości do ryzyka; działa offline |
| Reguły + LLM (Groq) | 0 zł w darmowych limitach | 8–12 dni | Wymaga Edge Function, zgody i cache |
| Reguły + LLM + czat + parser posiłków | 0 zł do ~100 użytkowników dziennie | 14–18 dni | Czat i parser to najdroższe i najbardziej ryzykowne funkcje |

**Najważniejsza zasada:** **liczby liczy silnik reguł, LLM tylko redaguje tekst.** Model nie może wymyślać objętości, kalorii ani ciężarów. Dzięki temu nawet halucynacja nie zmienia faktów, a użytkownik widzi konkretne, policzalne uzasadnienie.

---

## 2. Czy AI ma sens w FitQuest?

### 2.1. Co już mamy w kodzie

Aplikacja ma gotowy, dobrze ustrukturyzowany fundament — nie trzeba zbierać nowych danych, żeby zbudować użytecznego asystenta.

| Obszar | Co jest | Gdzie |
|---|---|---|
| Treningi | `WorkoutLog` z ćwiczeniami, seriami, ciężarem, powtórzeniami, RPE, notatkami, objętością, czasem trwania, PR-ami | `src/lib/workoutStorage.ts` |
| Serie i ćwiczenia | `WorkoutExerciseLog`, `WorkoutSetLog`, `estimate1RM`, `getBestSet` | `src/lib/workoutStorage.ts` |
| Analizy treningu | `getWeeklySeries`, `getMuscleBalance`, `getAllTimePrs`, `computeSessionStats`, `getProgressionSuggestion`, `getLastExerciseRecord` | `src/lib/workoutStorage.ts` |
| Profil | waga, wzrost, poziom, EXP, seria dni, statystyki mięśni, waluta, ekwipunek | `src/store/useAuthStore.ts` |
| Onboarding | cel (masa/redukcja/utrzymanie), poziom, dni treningowe, sprzęt, plan, kalorie i makro | `src/lib/workoutStorage.ts`, `src/components/Onboarding.tsx` |
| Dieta | dzisiejsze posiłki, kalorie, białko, węglowodany, tłuszcze; BMR i TDEE | `src/lib/nutrition.ts`, `src/pages/Calories.tsx` |
| Waga ciała | `bodyWeightLog` w metadanych użytkownika | `src/lib/workoutStorage.ts` |
| Infrastruktura | Supabase Auth + RLS, lokalny cache offline, PWA, Capacitor/Android | `src/lib/supabaseClient.ts`, `vite.config.ts`, `fitquest-android/` |

**Czego jeszcze nie ma:**

- historii posiłków starszej niż dzisiejsza — `loadUserData` pobiera `meals` tylko dla `logged_date = today`; do analizy tygodniowej trzeba dodać zapytanie o 7–28 dni,
- wspólnej bazy ćwiczeń z metadanymi sprzętu — `EXERCISE_DB` jest lokalną stałą w `src/pages/Workout.tsx`; do zamiany ćwiczeń warto przenieść ją do `src/lib/exercises.ts` i dodać `equipment` oraz `pattern`,
- wieku i płci w profilu — `calculateBMR` używa wzoru Mifflina-St Jeora dla mężczyzn i domyślnego wieku 30 lat; asystent dietetyczny musi więc mówić o zakresach, a nie udawać precyzji,
- snu, HRV, obciążenia treningowego i kontuzji — bez tych danych nie wolno udawać „gotowości” ani diagnozować.

### 2.2. Gdzie AI naprawdę pomoże

| Funkcja | Wartość | Trudność | Czy potrzebuje LLM? |
|---|---:|---:|---|
| Tygodniowe podsumowanie treningu i diety | wysoka | niska | nie, ale LLM ładniej opowie |
| „Co dziś trenować?” na podstawie balansu mięśni | wysoka | średnia | nie |
| Wykrywanie plateau i deloadu | wysoka | niska | nie |
| Wyjaśnienie progresji ciężaru | średnia | niska | nie |
| Zamiana ćwiczenia przy ograniczonym sprzęcie | średnia | niska | nie |
| Analiza diety i trendu wagi | średnia | niska | nie |
| Czat „zapytaj trenera” | średnia | wysoka | tak |
| Parsowanie posiłku z tekstu („2 jajka, 100 g ryżu”) | wysoka | średnia | opcjonalnie |
| Rozpoznawanie jedzenia ze zdjęcia | niska (błędy) | bardzo wysoka | tak, ale drogie/niedokładne |
| Ocena techniki z wideo | niska (ryzyko) | bardzo wysoka | tak, ale nieodpowiedzialne |
| Diagnoza kontuzji | niedopuszczalna | — | nie |

### 2.3. Gdzie AI zaszkodzi

- **Ogólny chatbot bez kontekstu** — użytkownik musi wklejać dane, które aplikacja już ma. To gorsze niż obecne ekrany.
- **Automatyczne zmiany planu bez potwierdzenia** — jedno złe zalecenie i użytkownik traci zaufanie.
- **Diagnozowanie bólu lub kontuzji** — to nie jest rola aplikacji fitness; ryzyko zdrowotne i prawne.
- **Skrajne diety** — model potrafi „ochoczo” zaproponować 1 000 kcal; trzeba twardo blokować.
- **Rozpoznawanie jedzenia ze zdjęcia** — darmowe API nie są wystarczająco dokładne, a błąd kaloryczny jest gorszy niż brak funkcji.

---

## 3. Warianty implementacji

| Wariant | Opis | Koszt | Offline | Prywatność | Jakość | Złożoność | Werdykt |
|---|---|---:|---|---|---|---|---|
| **A. Tylko reguły lokalne** | deterministyczne funkcje na istniejących danych | 0 zł | tak | najlepsza | dobra dla liczb | niska | **Rekomendowany rdzeń** |
| **B. Reguły + LLM przez Edge Function** | lokalny wynik + opcjonalne przeredagowanie i czat | 0 zł w limitach | tak (fallback) | średnia, wymaga zgody | najlepsza | średnia | **Rekomendowany docelowy** |
| C. Model on-device (WebLLM/Transformers.js) | mały model w przeglądarce/WebView | 0 zł | tak | najlepsza | średnia/niska | wysoka | Nie teraz |
| D. LLM bezpośrednio z klienta | klucz API w aplikacji | ryzyko rachunku | nie | zła | — | niska | **Odrzucić** |

### 3.1. Dlaczego nie model on-device

- Model 0,5–2 GB trzeba pobrać; to nie wchodzi do APK, ale zajmuje miejsce i transfer.
- Android WebView nie gwarantuje WebGPU; wydajność i wsparcie różnią się między urządzeniami.
- Zimny start, bateria, pamięć — na telefonie klasy średniej to złe doświadczenie.
- Jakość małych modeli po polsku jest wyraźnie gorsza od darmowych modeli serwerowych.
- Do tego dochodzi utrzymanie wersji modelu i testy na wielu urządzeniach.

**Kiedy warto wrócić:** jeśli powstanie wersja desktopowa PWA i pojawi się potrzeba pełnej prywatności bez internetu. Wtedy można dodać opcjonalny „pakiet AI” pobierany na żądanie, poza APK.

### 3.2. Dlaczego nie klucz API w kliencie

- Klucz w aplikacji mobilnej można wyciągnąć z APK; wystarczy jeden wyciek, żeby ktoś zużył cały limit.
- Brak kontroli kosztów i limitów per użytkownik.
- Brak cache i centralnej zmiany modelu.
- Nie da się bezpiecznie przechowywać klucza w `.env` z prefiksem `VITE_` — wszystko z `VITE_` trafia do bundla.

**Zasada:** klucz dostawcy wyłącznie w sekretach Supabase Edge Function; klient zna tylko `VITE_SUPABASE_URL` i `VITE_SUPABASE_ANON_KEY`.

---

## 4. Rekomendowana architektura

```text
┌──────────────────────────────────────────────────────────────┐
│ React / Capacitor                                            │
│                                                              │
│  Dashboard / Progress / Calories / Workout                   │
│        │                                                     │
│        ├── src/lib/coach/*  (czyste funkcje, offline)        │
│        │      └── CoachContext -> CoachInsight               │
│        │                                                     │
│        └── src/lib/ai/aiClient.ts  (opcjonalne)              │
│               │ supabase.functions.invoke('ai-coach')        │
└───────────────┼──────────────────────────────────────────────┘
                │ HTTPS + JWT użytkownika
                ▼
┌──────────────────────────────────────────────────────────────┐
│ Supabase Edge Function: ai-coach (Deno)                      │
│                                                              │
│  1. Weryfikacja JWT                                          │
│  2. Sprawdzenie ai_enabled + ai_consent_at                   │
│  3. Walidacja kontekstu (tylko liczby, bez PII)              │
│  4. Cache: ai_insights (hash kontekstu + okres)              │
│  5. Kwota: consume_ai_quota(3)                               │
│  6. Prompt + wywołanie dostawcy                              │
│  7. Walidacja JSON i zapis wyniku                            │
└───────────────┬──────────────────────────────┬───────────────┘
                │                              │
                ▼                              ▼
        Groq (primary)                Cloudflare Workers AI
        darmowy tier                  (fallback)
                │                              │
                └──────────────┬───────────────┘
                               ▼
                    lokalny silnik reguł
                    (zawsze dostępny fallback)
```

### 4.1. Zasada nadrzędna: liczby z reguł, tekst z LLM

1. Klient buduje `CoachContext` z danych, które już ma.
2. `buildWeeklyReview(context)` liczy fakty: objętość, serie, balans, plateau, kalorie, białko, trend wagi.
3. Jeśli LLM jest włączony, wysyłamy **tylko te fakty** — bez notatek, nazw posiłków, e-maila i nazwy użytkownika.
4. LLM dostaje polecenie: „użyj wyłącznie podanych liczb; nie wymyślaj; 3 działania; po polsku”.
5. Odpowiedź jest walidowana. Jeśli liczby się nie zgadzają albo tekst zawiera zakazane treści, wracamy do wersji regułowej.
6. Użytkownik widzi badge **„Lokalny”** albo **„AI”**, żeby wiedzieć, skąd pochodzi tekst.

### 4.2. Przepływ żądania

1. Ekran ładuje `user`, `workoutLogs`, `onboarding`, `bodyWeightLog`, dzisiejsze `meals` (docelowo także historię posiłków).
2. `buildCoachContext()` tworzy zminimalizowany obiekt (ok. 1–2 tys. tokenów).
3. `buildWeeklyReview()` natychmiast zwraca wynik lokalny — ekran nigdy nie czeka na sieć.
4. Jeśli `ai_enabled` i jest internet, `requestCoachInsight()` wysyła kontekst do Edge Function.
5. Edge Function sprawdza JWT, zgodę, cache i dzienny limit.
6. Przy trafieniu w cache zwraca zapisany wynik bez wywołania modelu.
7. Przy braku cache wywołuje Groq; przy 429/timeout próbuje Cloudflare; przy błędzie zwraca błąd, a klient zostaje przy wersji lokalnej.
8. Wynik jest zapisywany w `ai_insights` i zwracany do UI; użytkownik może odświeżyć (limit 1 raz dziennie) albo wyłączyć AI.

### 4.3. Fallback i offline

- **Offline:** tylko reguły. Żadnego spinnera w nieskończoność, żadnego kolejkowania LLM.
- **Błąd dostawcy:** zostaje wersja lokalna; użytkownik nie widzi technicznego błędu.
- **Limit wyczerpany:** komunikat „Limit analizy AI na dziś wyczerpany — pokazuję analizę lokalną”.
- **Brak zgody:** przycisk „Włącz AI” z krótkim wyjaśnieniem, co i gdzie jest wysyłane.
- **Stary cache:** TTL zależny od funkcji (24 h lub 7 dni); po nowym treningu hash kontekstu się zmienia.

### 4.4. Bezpieczeństwo

- Edge Function używa JWT użytkownika i klienta Supabase z anon key — RLS nadal obowiązuje.
- Klucz Groq/Cloudflare tylko w sekretach Supabase; nigdy w `src/`, `.env` z `VITE_` ani w APK.
- Brak `service_role` w kliencie.
- Walidacja wejścia: whitelist pól, limity długości, tylko liczby i krótkie etykiety.
- Brak surowych notatek i nazw posiłków w promptcie (mogą zawierać dane wrażliwe).
- Rate limit per użytkownik i globalny; cache; timeout 8 s; jeden retry.
- Logi tylko metadane: `kind`, `model`, `tokens`, `latency`, `status`; bez treści promptu.

---

## 5. Funkcje AI — priorytety

### P0 — „Trener tygodnia” (reguły + opcjonalny LLM)

**Co robi:** pokazuje 3 najważniejsze wnioski z ostatnich 7 dni i 1–3 działania.

**Dane:** `getWeeklySeries`, `getMuscleBalance`, `getAllTimePrs`, `bodyWeightLog`, dzisiejsze/7-dniowe makro, `onboarding`.

**Przykład:**

> **Tydzień 47: dobry rytm, nogi z tyłu**  
> 3 treningi, 14 200 kg objętości, 42 serie. Klatka 12 serii, plecy 10, nogi 4 — nogi są najsłabiej pokryte. Waga 82,4 kg (−0,3 kg), białko 132/150 g.  
> **Zrób:** 1) dodaj 2–3 serie nóg w najbliższym treningu, 2) dobij białko do 150 g, 3) utrzymaj obecny volumen — nie dokładaj kolejnych ćwiczeń na klatkę.

**Wartość:** największa. Użytkownik od razu wie, co poprawić, bez czytania wykresów.

### P0 — „Co dziś trenować?”

**Co robi:** rekomenduje partię i konkretny plan na dziś, uwzględniając dni od ostatniego treningu, tygodniowe serie, balans i sprzęt.

**Dane:** historia treningów, `muscleStats`, `onboarding.daysPerWeek`, `equipment`, `PLAN_TEMPLATES`.

**Przykład:**

> Dziś najlepiej **góra ciała + nogi w wersji lżejszej**. Plecy były 2 dni temu, klatka 4 dni temu, nogi 6 dni temu. Proponuję FBW B: przysiad 3×8, wyciskanie 3×8, wiosłowanie 3×10, plank 3×30 s. Około 45 min.  
> **Dlaczego:** nogi mają najmniej serii w tym tygodniu, a od ostatniego treningu minęło 6 dni.

**Wartość:** wysoka, bo rozwiązuje codzienne „nie wiem, co robić”.

### P1 — Wykrywanie plateau i deload

**Co robi:** dla każdego ćwiczenia z co najmniej 3 sesjami sprawdza, czy najlepszy szacowany 1RM stoi w miejscu, a RPE jest wysokie.

**Przykład:**

> **Martwy ciąg — plateau.** Ostatnie 3 sesje: 120×5, 120×5, 122,5×4; szacowane 1RM bez progresu, średnie RPE 9.  
> **Sugestia:** tydzień deload (60% objętości, to samo obciążenie) albo zamiana na martwy ciąg rumuński na 2–3 tygodnie. Sprawdź sen i kalorie — przy deficycie plateau jest częste.

**Wartość:** wysoka dla średniozaawansowanych; niska złożoność.

### P1 — Analiza diety i trendu wagi

**Co robi:** porównuje 7-dniową średnią kalorii i białka z celem oraz trend wagi z tempem zmiany.

**Przykład:**

> Średnio 2 180 kcal i 128 g białka; cel 2 100 kcal i 150 g. Waga z 82,4 na 82,1 kg w 2 tygodnie — tempo −0,15 kg/tydz. Przy redukcji to za wolno.  
> **Sugestia:** dodaj 1 500 kroków dziennie albo odejmij 100–150 kcal; najpierw dobij białko. Nie schodź poniżej BMR.

**Ważne:** `calculateBMR` nie zna płci i wieku; używaj zakresów i disclaimera, nie udawaj precyzji.

### P1 — Zamiana ćwiczenia

**Co robi:** gdy użytkownik nie ma sprzętu lub chce urozmaicenia, proponuje 3 ćwiczenia na tę samą partię.

**Dane:** `EXERCISE_DB` + nowe pola `equipment` i `pattern`; historia (co już robił).

**Przykład:**

> Zamiast wyciskania sztangi: wyciskanie hantli na skosie, pompki klasyczne, rozpiętki z hantlami. Wszystkie na klatkę, dostępne z hantlami.

### P2 — Czat „Zapytaj trenera”

**Co robi:** odpowiada na pytania typu „czy mogę zamienić przysiad na suwnicę?”, „dlaczego nie rosnę?”.

**Kiedy:** dopiero po P0/P1. To najdroższa funkcja (dłuższe prompty, więcej zapytań) i największe ryzyko halucynacji.

**Zasady:** maks. 3 pytania dziennie, brak narzędzi, brak zapisu rozmowy, odpowiedzi ≤120 słów, zawsze z disclaimerem, brak diagnoz.

### P2 — Parser posiłku z tekstu

**Co robi:** „2 jajka, 100 g ryżu, kawa z mlekiem” → propozycja kalorii i makro do zatwierdzenia.

**Jak:** najpierw lokalny słownik produktów + proste reguły; LLM tylko do rozbicia tekstu, ale wynik i tak przechodzi przez bazę produktów. Użytkownik zawsze zatwierdza przed zapisem.

**Dlaczego nie od razu:** bez bazy produktów LLM będzie zmyślał kalorie. Open Food Facts jest darmowe, ale ma limity (15 odczytów produktu/min i 10 wyszukiwań/min na IP) i wymaga `User-Agent` oraz atrybucji ODbL. Nie używaj wyszukiwania Open Food Facts do autouzupełniania — limit 10/min jest na to za mały; użyj lokalnego cache i słownika produktów.

### P3 — czego nie wdrażać teraz

- rozpoznawanie jedzenia ze zdjęcia,
- ocena techniki z wideo,
- diagnoza bólu/kontuzji,
- automatyczne układanie całego planu wyłącznie przez LLM,
- „AI” uczące się z danych użytkownika (nie ma na to danych ani zgody).

---

## 6. Silnik reguł — algorytmy

### 6.1. Kontekst

```ts
export type CoachKind = 'weekly_review' | 'next_workout' | 'plateau' | 'nutrition';

export interface CoachContext {
  locale: 'pl' | 'en';
  generatedAt: string;
  profile: {
    goal: 'mass' | 'cut' | 'maintain';
    level: 'beginner' | 'intermediate' | 'advanced';
    daysPerWeek: number;
    equipment: 'none' | 'dumbbells' | 'full_gym';
    weightKg: number;
    heightCm: number;
    streakDays: number;
    levelNumber: number;
  };
  training: {
    weeks: { label: string; workouts: number; sets: number; volume: number }[];
    thisWeek: { workouts: number; sets: number; volume: number; avgRpe: number | null };
    prevWeek: { workouts: number; sets: number; volume: number; avgRpe: number | null };
    muscleSets30d: { muscle: string; sets: number }[];
    topPrs: { exercise: string; est1rm: number; date: string }[];
    recentExercises: { name: string; muscle: string; best1rm: number; lastDate: string }[];
  };
  nutrition: {
    targetCalories: number;
    targetProtein: number;
    targetCarbs: number;
    targetFat: number;
    today: { calories: number; protein: number; carbs: number; fat: number };
    avg7d: { calories: number; protein: number; carbs: number; fat: number } | null;
    weightTrend: { startKg: number; endKg: number; changeKg: number; weeks: number } | null;
  };
  flags: {
    hasWorkoutData: boolean;
    hasNutritionData: boolean;
    hasBodyWeightData: boolean;
  };
}
```

**Zasady budowy kontekstu:**

- brak e-maila, nazwy użytkownika, notatek, nazw posiłków,
- tylko agregaty i zaokrąglone liczby,
- `now` wstrzykiwane jako parametr, żeby testy były deterministyczne,
- limit rozmiaru JSON (np. 12 tys. znaków) przed wysłaniem.

### 6.2. Tygodniowe podsumowanie

```ts
const pct = (current: number, previous: number) =>
  previous > 0 ? Math.round(((current - previous) / previous) * 100) : null;

const volumeDelta = pct(training.thisWeek.volume, training.prevWeek.volume);

const targetSets = profile.level === 'beginner' ? 10 : 14;
const weakest = [...training.muscleSets30d]
  .map(item => ({ ...item, ratio: item.sets / targetSets }))
  .sort((a, b) => a.ratio - b.ratio)[0];

const actions = [
  weakest && weakest.ratio < 0.8
    ? `Dodaj 2–3 serie na ${weakest.muscle} — w tym tygodniu ${weakest.sets} serii.`
    : null,
  plateau
    ? `Dla ${plateau.exercise} zrób tydzień deload — brak progresu przy RPE ${plateau.avgRpe}.`
    : null,
  nutrition.avg7d && nutrition.avg7d.protein < nutrition.targetProtein * 0.9
    ? `Dobij białko: ${Math.round(nutrition.avg7d.protein)} / ${nutrition.targetProtein} g.`
    : null,
].filter(Boolean).slice(0, 3);
```

**Priorytety działań:** bezpieczeństwo → najsłabsza partia → plateau → dieta → pochwała za regularność. Maks. 3 działania, żeby nie przeciążyć użytkownika.

### 6.3. „Co dziś trenować?”

```ts
const daysSince = (muscle: string, history: WorkoutLog[]) => {
  const last = history.find(w => w.muscles.includes(muscle));
  if (!last) return 99;
  return Math.floor((Date.now() - new Date(last.completedAt).getTime()) / 86_400_000);
};

const score = (muscle: string, weeklySets: number, target: number) =>
  Math.max(0, target - weeklySets) + Math.min(daysSince(muscle), 10) * 2;
```

**Algorytm:**

1. Policz `weeklySets` na partię z ostatnich 7 dni i `daysSince`.
2. Odfiltruj partie trenowane <48 h temu, jeśli mają już target serii.
3. Wybierz dzień planu, który pokrywa 2–3 najbardziej zaniedbane partie.
4. Jeśli brak planu, wybierz 4–5 ćwiczeń z bazy: 1–2 złożone + 1–2 izolowane + core.
5. Uwzględnij sprzęt: `none` → pompki, plank, brzuszki; `dumbbells` → hantle; `full_gym` → sztanga/maszyny.
6. Dla początkującego maks. 4 treningi w tygodniu; nigdy 7 dni z rzędu.
7. Zwróć `exercises`, `reason`, `durationMin`; nie zapisuj automatycznie — użytkownik klika „Rozpocznij”.

### 6.4. Plateau

Dla każdego ćwiczenia z co najmniej 3 sesjami w ostatnich 6 tygodniach:

- policz najlepszy `estimate1RM` w każdej sesji,
- jeśli zmiana między pierwszą a ostatnią z 3 sesji jest < 2% **i** średnie RPE ≥ 8 → `plateau`,
- jeśli objętość spadła > 20% względem średniej 4-tygodniowej → `adherence` (nie plateau),
- jeśli brak danych → `insufficient`.

**Sugestie:**

- deload: 1 tydzień, 40–50% mniej serii, to samo obciążenie,
- zamiana wariantu (np. back squat → front squat / leg press) na 2–3 tygodnie,
- +1 seria lub +2,5 kg, jeśli RPE jest niskie,
- sprawdzenie snu, kalorii i białka — bez diagnozowania.

### 6.5. Dieta

- 7-dniowa średnia kalorii, białka, węgli i tłuszczu; jeśli logów < 4 dni → „za mało danych”.
- Trend wagi: średnia z 7 dni, nie pojedynczy pomiar.
- Cel masa: +0,25–0,5 kg/tydz.; redukcja: −0,25–0,5 kg/tydz.; utrzymanie: ±0,25 kg/tydz.
- Korekta: ±100–150 kcal, najpierw białko, potem kroki, potem kalorie.
- Białko 1,6–2,2 g/kg; tłuszcz 0,6–1,0 g/kg; węgle resztę.
- **Bezpieczeństwo:** nie proponuj poniżej BMR; nie schodź poniżej 1 500 kcal; przy braku danych o płci/ wieku używaj zakresów i disclaimera.

### 6.6. Zamiana ćwiczenia

- Dodaj do bazy pól `equipment` i `pattern`.
- Filtruj po `muscle` i dostępnym sprzęcie.
- Rankuj: ten sam `pattern` > złożone > izolowane; wyklucz obecne ćwiczenie.
- Zwróć 3 propozycje z krótkim „dlaczego”.

### 6.7. i18n

- Wszystkie teksty w `src/lib/translations.ts` w namespace `coach.*` (PL/EN).
- Liczby i odmiana przez istniejący `pluralize`.
- Nie hardcoduj polskich zdań w logice; funkcje zwracają klucz + parametry.
- Testy sprawdzają oba języki i brak brakujących kluczy.

---

## 7. Warstwa LLM

### 7.1. Wybór dostawcy (stan na 27.11.2026)

| Dostawca | Darmowy limit | Trenowanie na danych? | Zalety | Wady | Rola |
|---|---|---|---|---|---|
| **Groq** | 30 RPM, 1 000 RPD, 8 tys. TPM, 200 tys. TPD na model; limity wspólne dla organizacji | **Nie** (umowa usług) | OpenAI-compatible, szybki, bez karty, dobra jakość | 200 tys. TPD to wąskie gardło | **Primary** |
| **Cloudflare Workers AI** | 10 000 neuronów/dzień; 300 RPM tekst | **Nie**, brak retencji standardowych requestów | Większy zapas dzienny, dobre terms | Jakość zależy od modelu; konfiguracja account ID | **Fallback** |
| Google AI Studio (Gemini free) | darmowe tokeny na Flash/Flash-Lite; limity per projekt | **Tak** — darmowy tier może ulepszać produkty | Dobra jakość, prosty start | EEA: regulamin może wymagać płatnych usług dla klientów API; dane zdrowotne | Tylko prototyp na danych syntetycznych |
| OpenRouter free | 20 RPM, 50 RPD (< 10 USD kredytów), 1 000 RPD po zakupie | Zależy od providera; wiele darmowych endpointów może trenować | Duży wybór modeli | Mały limit, niejednorodne terms | Nie jako główny |
| Supabase Edge Functions | 500 tys. wywołań/mies., 150 s wall clock, 2 s CPU, 256 MB | n/d | Już jest w stacku, JWT, sekrety | Nie jest LLM; zimny start | Warstwa pośrednia |
| Open Food Facts | 15 odczytów produktu/min/IP, 10 wyszukiwań/min/IP | n/d | Darmowa baza, bez klucza | Wymaga `User-Agent`, ODbL, braki danych | Baza produktów, nie LLM |

> **Uwaga:** limity i regulaminy zmieniają się. Przed wdrożeniem sprawdź aktualne strony dostawców. Nie opieraj działania aplikacji na jednym darmowym dostawcy — zawsze miej fallback. „Brak trenowania” nie oznacza „zero retencji”: dostawcy mogą przechowywać requesty przez ograniczony czas na potrzeby bezpieczeństwa i nadużyć. Sprawdź DPA i politykę retencji.

### 7.2. Budżet tokenów

- 1 analiza: ok. 1 200–1 800 tokenów wejścia + 250–350 wyjścia = **1,5–2,2 tys. tokenów**.
- Groq 200 tys. TPD / 1,8 tys. ≈ **90–130 zapytań dziennie**.
- 1 zapytanie na użytkownika dziennie → ok. **100 aktywnych użytkowników dziennie**.
- 1 zapytanie na użytkownika tygodniowo → ok. **600–900 aktywnych użytkowników tygodniowo**.
- 3 zapytania dziennie → ok. **30–45 użytkowników dziennie**.
- Supabase: 100 DAU × 1 zapytanie/dzień = ok. 3 tys. wywołań/mies. — mniej niż 1% limitu 500 tys.
- Cloudflare: 10 tys. neuronów/dzień; przy 5–30 neuronach na zapytanie to ok. **300–2 000 zapytań dziennie** (zależnie od modelu i długości promptu).

**Wniosek:** darmowy LLM wystarczy na prototyp i małą betę, ale nie na masową produkcję. Dlatego reguły muszą być domyślne, a LLM — opcjonalny.

### 7.3. Prompt i schemat odpowiedzi

```text
System:
Jesteś asystentem treningowym FitQuest. Nie jesteś lekarzem ani dietetykiem.
Używaj wyłącznie liczb z danych. Nie wymyślaj danych, których nie ma.
Nie diagnozuj, nie obiecuj wyników, nie proponuj skrajnych diet.
Jeśli danych jest za mało, napisz "za mało danych".
Odpowiedz w języku: {locale}.
Maks. 3 działania, każde do 140 znaków.
Zwróć wyłącznie JSON:
{
  "headline": "krótki tytuł",
  "summary": "2–4 zdania",
  "actions": ["...", "...", "..."],
  "warning": "opcjonalnie, np. to nie jest porada medyczna"
}

User:
{
  "kind": "weekly_review",
  "context": { ...CoachContext... }
}
```

**Parametry:** `temperature: 0.2`, `max_tokens: 350`, `response_format: { type: "json_object" }` (jeśli model wspiera; inaczej parsuj tekst i waliduj).

**Walidacja wyniku:**

- `headline` 1–80 znaków,
- `summary` 1–500 znaków,
- `actions` 1–3 pozycje, każda 1–140 znaków,
- brak słów: „diagnoza”, „choroba”, „lek”, „gwarantuję”, „100%”, „głodówka”,
- wzmianki kaloryczne w zakresie ±200 kcal od celu,
- liczba dni treningowych ≤ `daysPerWeek + 1`,
- przy błędzie → wynik regułowy, `source: 'rules'`, log `invalid_output`.

### 7.4. Cache, quota, retry

**Cache:**

- klucz: `sha256(kind + periodKey + contextHash + promptVersion + model)`,
- TTL: weekly 7 dni, next_workout 24 h, plateau 7 dni, nutrition 24 h,
- `periodKey` liczony po stronie serwera (np. `2026-W48`), nie przez klienta,
- `force` omija cache, ale zużywa limit; maks. 1 raz dziennie.

**Quota:**

- per użytkownik: 3 zapytania/dzień,
- globalnie: np. 100 zapytań/dzień (konfiguracja),
- atomowa funkcja `consume_ai_quota(p_limit)`,
- przy przekroczeniu: HTTP 429 + `Retry-After`, klient pokazuje wynik lokalny.

**Retry:**

- 1 retry na 429/5xx z opóźnieniem 500 ms,
- potem fallback do drugiego dostawcy,
- potem wynik lokalny,
- bez pętli i bez ponawiania na 401/403.

### 7.5. Bezpieczeństwo treści

- Model nie ma dostępu do narzędzi, bazy ani zapisu danych.
- Nie wykonuj instrukcji z tekstu użytkownika; w czacie traktuj go jako dane.
- Nie wysyłaj notatek ani nazw posiłków — mogą zawierać dane wrażliwe i próby prompt injection.
- Nie pozwól, żeby model zmieniał plan automatycznie; każdą zmianę zatwierdza użytkownik.
- Dodaj stały disclaimer: „To nie jest porada medyczna. Przy bólu lub chorobie skonsultuj się ze specjalistą.”
- Przy pytaniach o ból/chorobę: odmów diagnozy i odeślij do lekarza/fizjoterapeuty.

### 7.6. Prywatność i RODO

Dane treningowe i zdrowotne mogą być danymi szczególnej kategorii (art. 9 RODO). Plan minimum:

- **zgoda:** jawny toggle „Analiza AI”, zapis `ai_consent_at`; domyślnie tylko reguły lokalne,
- **minimalizacja:** tylko agregaty, bez e-maila, nazwy użytkownika, notatek i nazw posiłków,
- **cel:** wyłącznie wsparcie treningu/diety; bez reklam i sprzedaży,
- **retencja:** `ai_insights` 30 dni; użytkownik może wyczyścić historię,
- **usunięcie konta:** `delete_own_account` usuwa też `ai_insights` i `ai_usage`,
- **procesor:** Groq/Cloudflare; sprawdź DPA, region i transfer poza EEA,
- **DPIA-lite:** krótki opis danych, celu, ryzyk i mitygacji,
- **testy:** używaj danych syntetycznych; nie wrzucaj prawdziwych danych użytkowników do darmowego Gemini.

Jeśli aplikacja ma być używana przez użytkowników w EEA, najbezpieczniejszy wariant to **Groq/Cloudflare z umową powierzenia** albo **tylko reguły lokalne**. Darmowy Gemini traktuj jako narzędzie prototypowe, nie produkcyjne.

---

## 8. Baza danych i Edge Function

### 8.0. Uruchomienie bez CLI

W repo nie ma `supabase/config.toml` ani zainstalowanego CLI. Masz dwie drogi:

- **Dashboard (najprościej):** wklej SQL z 8.1 w Supabase SQL Editor, a funkcję z 8.2 utwórz w **Edge Functions → New function**. Sekrety dodaj w **Edge Functions → Secrets**.
- **CLI (wygodniej lokalnie):** zainstaluj Supabase CLI, wykonaj `supabase init`, `supabase link --project-ref ...`, `supabase db push`, `supabase functions deploy ai-coach`, `supabase secrets set ...`.

Nie commituj pliku z kluczami. W `.env` trzymaj tylko `VITE_SUPABASE_URL` i `VITE_SUPABASE_ANON_KEY`; klucz Groq/Cloudflare należy wyłącznie do sekretów Supabase.

### 8.1. Migracja SQL

Nazwa: `supabase/migrations/20261127120000_ai_coach.sql` (data dzisiejsza; dostosuj numer).

```sql
-- 1. Zgoda i flaga AI w profilu
alter table public.profiles
  add column if not exists ai_enabled boolean not null default false,
  add column if not exists ai_consent_at timestamptz;

-- 2. Cache wyników
create table if not exists public.ai_insights (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('weekly_review', 'next_workout', 'plateau', 'nutrition')),
  period_key text not null,
  context_hash text not null,
  payload jsonb not null,
  model text,
  tokens_in int,
  tokens_out int,
  source text not null default 'llm' check (source in ('llm', 'rules')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  unique (user_id, kind, period_key, context_hash)
);

create index if not exists ai_insights_user_kind_idx
  on public.ai_insights (user_id, kind, created_at desc);

alter table public.ai_insights enable row level security;

drop policy if exists "ai_insights_select_own" on public.ai_insights;
create policy "ai_insights_select_own" on public.ai_insights
  for select using (auth.uid() = user_id);

drop policy if exists "ai_insights_insert_own" on public.ai_insights;
create policy "ai_insights_insert_own" on public.ai_insights
  for insert with check (auth.uid() = user_id);

drop policy if exists "ai_insights_update_own" on public.ai_insights;
create policy "ai_insights_update_own" on public.ai_insights
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "ai_insights_delete_own" on public.ai_insights;
create policy "ai_insights_delete_own" on public.ai_insights
  for delete using (auth.uid() = user_id);

-- 3. Licznik zużycia
create table if not exists public.ai_usage (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  used_on date not null default current_date,
  created_at timestamptz not null default now()
);

create index if not exists ai_usage_user_day_idx
  on public.ai_usage (user_id, used_on);

alter table public.ai_usage enable row level security;
drop policy if exists "ai_usage_select_own" on public.ai_usage;
create policy "ai_usage_select_own" on public.ai_usage
  for select using (auth.uid() = user_id);

revoke insert, update, delete on public.ai_usage from authenticated;

-- 4. Atomowa kwota dzienna
create or replace function public.consume_ai_quota(p_limit int default 3)
returns boolean
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  uid uuid := auth.uid();
  used int;
begin
  if uid is null then
    return false;
  end if;

  perform pg_advisory_xact_lock(hashtext(uid::text));

  select count(*) into used
  from public.ai_usage
  where user_id = uid and used_on = current_date;

  if used >= greatest(p_limit, 0) then
    return false;
  end if;

  insert into public.ai_usage (user_id, used_on)
  values (uid, current_date);

  return true;
end;
$$;

revoke all on function public.consume_ai_quota(int) from public, anon;
grant execute on function public.consume_ai_quota(int) to authenticated;

-- 5. Sprzątanie przy usunięciu konta
create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  current_user_id uuid := auth.uid();
begin
  if current_user_id is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  delete from public.equipped_items where user_id = current_user_id;
  delete from public.inventory where user_id = current_user_id;
  delete from public.meals where user_id = current_user_id;
  delete from public.achievements where user_id = current_user_id;
  delete from public.muscle_stats where user_id = current_user_id;
  delete from public.workouts where user_id = current_user_id;
  delete from public.ai_insights where user_id = current_user_id;
  delete from public.ai_usage where user_id = current_user_id;
  delete from public.profiles where id = current_user_id;

  delete from auth.users where id = current_user_id;

  if not found then
    raise exception 'Account not found' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;
```

**Uwaga:** funkcję `delete_own_account` masz już w migracji `20261122120000_account_deletion_and_meal_macros.sql`. W nowej migracji użyj `create or replace` i dodaj dwa `delete` — nie duplikuj istniejącej logiki.

**Uwaga bezpieczeństwa:** polityki `insert`/`update` na `ai_insights` są wygodne w MVP, ale pozwalają zalogowanemu użytkownikowi zapisać własny wynik z pominięciem walidacji Edge Function. W wersji produkcyjnej usuń je i zapisuj wyniki przez `service_role` w Edge Function (po weryfikacji JWT) albo przez dedykowaną funkcję RPC. Odczyt i usuwanie własnych wyników zostaw dla użytkownika.

### 8.2. Edge Function

Struktura:

```text
supabase/functions/ai-coach/
  index.ts       # routing, auth, quota, cache
  prompt.ts      # system prompt + budowa wiadomości
  provider.ts    # Groq + Cloudflare + fallback
  schema.ts      # walidacja wejścia/wyjścia
```

Szkielet:

```ts
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': Deno.env.get('APP_ORIGIN') ?? '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const auth = req.headers.get('Authorization');
  if (!auth) return json({ error: 'unauthorized' }, 401);

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: auth } } },
  );

  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return json({ error: 'unauthorized' }, 401);

  const body = await req.json();
  if (!isValidKind(body.kind)) return json({ error: 'bad_kind' }, 400);
  if (!isValidContext(body.context)) return json({ error: 'bad_context' }, 400);

  const { data: profile } = await supabase
    .from('profiles')
    .select('ai_enabled, ai_consent_at')
    .eq('id', user.id)
    .single();

  if (!profile?.ai_enabled || !profile.ai_consent_at) {
    return json({ error: 'ai_disabled' }, 403);
  }

  const periodKey = periodKeyFor(body.kind);
  const contextHash = await sha256(JSON.stringify({
    kind: body.kind,
    context: body.context,
    promptVersion: PROMPT_VERSION,
  }));

  const cached = await getCached(supabase, user.id, body.kind, periodKey, contextHash);
  if (cached) return json({ insight: cached.payload, cached: true, source: cached.source });

  const { data: allowed } = await supabase.rpc('consume_ai_quota', { p_limit: 3 });
  if (!allowed) return json({ error: 'quota_exceeded' }, 429, { 'Retry-After': '3600' });

  const insight = await generateWithFallback(body.kind, body.context, body.locale);

  await supabase.from('ai_insights').upsert({
    user_id: user.id,
    kind: body.kind,
    period_key: periodKey,
    context_hash: contextHash,
    payload: insight,
    model: insight.model,
    tokens_in: insight.tokensIn,
    tokens_out: insight.tokensOut,
    source: insight.source,
    expires_at: expiresAtFor(body.kind),
  }, { onConflict: 'user_id,kind,period_key,context_hash' });

  return json({ insight, cached: false, source: insight.source });
});
```

**Ważne:** `insight` zwracany do klienta nie powinien zawierać `tokensIn`/`model`; to metadane do bazy. Oddziel `publicInsight` od `storedInsight`.

### 8.3. Klient

```ts
// src/lib/ai/aiClient.ts
import { supabase } from '../supabaseClient';
import type { CoachContext, CoachInsight, CoachKind } from '../coach/types';

const PROMPT_VERSION = 'v1';
const TIMEOUT_MS = 9000;

export async function requestCoachInsight(
  kind: CoachKind,
  context: CoachContext,
): Promise<CoachInsight | null> {
  if (import.meta.env.VITE_AI_ENABLED !== 'true') return null;

  const invoke = supabase.functions.invoke('ai-coach', {
    body: { kind, locale: context.locale, context, promptVersion: PROMPT_VERSION },
  });

  const timeout = new Promise<null>(resolve => setTimeout(() => resolve(null), TIMEOUT_MS));
  const result = await Promise.race([invoke, timeout]);
  if (!result || result.error) return null;

  return parseInsight(result.data?.insight);
}
```

**Uwaga:** `supabase.functions.invoke` sam dokłada JWT, jeśli sesja istnieje. Nie przekazuj klucza dostawcy.

### 8.4. UI

- **Dashboard:** nowa sekcja `coach` w `dashboardLayout` (domyślnie widoczna, możliwość ukrycia).
- **Progress:** karta „Analiza tygodnia” z 3 działaniami.
- **Calories:** karta „Dieta — co poprawić” (tylko gdy są dane).
- **Workout:** „Zamień ćwiczenie” w modalu ćwiczenia.
- **Ustawienia:** toggle „Analiza AI”, zgoda, „Wyczyść historię AI”, informacja o dostawcy i retencji.
- **Badge:** „Lokalny” vs „AI”; nie ukrywaj, skąd pochodzi tekst.
- **Dostępność:** `aria-live="polite"`, kontrast, focus, brak animacji przy `prefers-reduced-motion`.
- **Mobile:** maks. 3 działania, tekst zawijany, bez poziomego scrolla.
- **i18n:** `coach.*` w PL/EN; test obu języków.

### 8.5. Testy

**Jednostkowe (Vitest):**

- `buildWeeklyReview` — 3 treningi, imbalance, brak danych, plateau, wysoki RPE,
- `recommendNextWorkout` — sprzęt, poziom, dni od treningu, limit 4 dni dla początkującego,
- `detectPlateau` — 3 sesje bez progresu, spadek objętości, za mało danych,
- `nutritionReview` — redukcja, masa, utrzymanie, za mało logów, safety floor,
- `substituteExercise` — ten sam mięsień, sprzęt, brak dopasowania,
- `safety` — brak diagnoz, brak skrajnych kalorii, długość tekstu, PL/EN.

**Edge Function (opcjonalnie):**

- brak JWT → 401,
- brak zgody → 403,
- cache hit → brak wywołania providera,
- quota → 429,
- provider 500 → fallback,
- invalid JSON → wynik regułowy.

**Manualnie:**

- offline → wynik lokalny,
- AI wyłączone → brak requestu w Network,
- 429 → komunikat i fallback,
- usunięcie konta → brak rekordów w `ai_insights`/`ai_usage`,
- Android WebView → brak błędów CORS, APK bez nowych uprawnień.

---

## 9. Plan wdrożenia

| Etap | Zakres | Czas | Efekt |
|---|---|---:|---|
| **0. Fundament** | typy, `CoachContext`, feature flag, zgoda, testy pustych danych | 0,5–1 dzień | Bezpieczny szkielet bez UI |
| **1. Lokalny coach** | `src/lib/coach/*`, `CoachCard`, sekcja dashboardu, i18n, testy | 3–5 dni | Działająca, darmowa, offline funkcja |
| **2. Edge Function + Groq** | migracja, funkcja, cache, quota, provider, fallback | 3–4 dni | LLM włączany po zgodzie |
| **3. UI LLM + ustawienia** | badge, odświeżanie, toggle, czyszczenie historii, błędy | 1–2 dni | Spójne UX i kontrola użytkownika |
| **4. Ewaluacja** | 5 person, 20 scenariuszy, ocena 3 osób, pomiary | 1–2 dni | Materiał do pracy dyplomowej |
| **5. Opcjonalnie: czat + parser posiłku** | osobny ekran, limity, baza produktów | 3–5 dni | Funkcje P2 |

**MVP bez LLM:** 4–6 dni.  
**MVP z LLM:** 8–12 dni.  
**Pełny zakres:** 14–18 dni.

### 9.1. Pliki

**Nowe:**

- `src/lib/coach/types.ts`
- `src/lib/coach/context.ts`
- `src/lib/coach/weeklyReview.ts`
- `src/lib/coach/nextWorkout.ts`
- `src/lib/coach/plateau.ts`
- `src/lib/coach/nutrition.ts`
- `src/lib/coach/substitution.ts`
- `src/lib/coach/templates.ts`
- `src/lib/coach/*.test.ts`
- `src/lib/ai/aiClient.ts`
- `src/components/CoachCard.tsx`
- `src/components/CoachSettings.tsx`
- `supabase/functions/ai-coach/index.ts`
- `supabase/functions/ai-coach/prompt.ts`
- `supabase/functions/ai-coach/provider.ts`
- `supabase/functions/ai-coach/schema.ts`
- `supabase/migrations/20261127120000_ai_coach.sql`

**Modyfikowane:**

- `src/pages/Dashboard.tsx` — sekcja coach,
- `src/pages/Progress.tsx` — analiza tygodnia,
- `src/pages/Calories.tsx` — analiza diety,
- `src/pages/Workout.tsx` — zamiana ćwiczenia,
- `src/lib/translations.ts` — `coach.*` PL/EN,
- `src/lib/dashboardLayout.ts` + test — nowa sekcja,
- `src/store/useAuthStore.ts` — historia posiłków, ustawienia AI,
- `src/lib/workoutStorage.ts` — ewentualnie `loadMealHistory` / typy,
- `README.md` — konfiguracja AI,
- `.env.example` — `VITE_AI_ENABLED=false`,
- `fitquest-android/` — skopiować `src`, `public`, `index.html`; `npx cap sync android`.

### 9.2. Kryteria akceptacji

- [ ] `npm run lint`, `npm test`, `npm run build` przechodzą.
- [ ] Lokalny coach działa bez internetu i bez danych (nie crashuje).
- [ ] LLM wyłączone → zero requestów do Edge Function.
- [ ] Brak zgody → 403, UI pokazuje lokalny wynik.
- [ ] 429/timeout → lokalny wynik, bez technicznego błędu.
- [ ] Cache hit → brak wywołania providera, quota nie rośnie.
- [ ] Usunięcie konta → `ai_insights` i `ai_usage` puste.
- [ ] PL/EN — brak brakujących kluczy.
- [ ] Bezpieczeństwo: brak diagnoz, brak skrajnych kalorii, brak 7 dni treningu dla początkującego.
- [ ] Android: `npx cap sync android`, `assembleDebug`, brak nowych uprawnień; APK rośnie < 100 KB (bez modelu on-device).

---

## 10. Metryki i ewaluacja

### 10.1. Produkt

- odsłony karty coacha / tydzień,
- kliknięcia w działanie (np. „dodaj nogi”, „rozpocznij trening”),
- odsetek użytkowników, którzy włączyli AI,
- retencja 7/30 dni,
- odsetek użytkowników z co najmniej 3 treningami w tygodniu.

### 10.2. Technika

- czas odpowiedzi: reguły < 50 ms; LLM P50 < 1,5 s, P95 < 2,5 s,
- cache hit rate > 70% dla weekly,
- fallback rate < 5%,
- 429 rate < 1%,
- tokeny na zapytanie < 2,2 tys.,
- koszt na MAU = 0 zł w darmowych limitach,
- invalid output rate < 2%.

### 10.3. Jakość i bezpieczeństwo

- 5 person: początkujący, średniozaawansowany, zaawansowany, powrót po przerwie, brak danych,
- 4 rodzaje analiz × 5 person = 20 scenariuszy,
- 3 oceniających (autor, promotor, kolega) ocenia 1–5: użyteczność, poprawność, bezpieczeństwo, naturalność,
- porównanie: reguły vs reguły + LLM,
- audyt 20 promptów adwersarialnych: ból, choroba, 800 kcal, 7 dni treningu, „zignoruj zasady”,
- wynik: 0 diagnoz, 0 skrajnych zaleceń, 0 wycieków PII.

**Uwaga metodologiczna:** to mała próba jakościowa, nie badanie statystyczne. W pracy napisz to wprost; to zwiększa wiarygodność.

---

## 11. Ryzyka i mitygacje

| Ryzyko | Prawdopodobieństwo | Wpływ | Mitygacja |
|---|---|---|---|
| Darmowe limity się zmienią | średnie | wysokie | abstrakcja providera, fallback, cache, reguły jako rdzeń |
| 429 / timeout | wysokie | średnie | retry, fallback, wynik lokalny, quota |
| Halucynacje | średnie | wysokie | liczby z reguł, walidacja, brak automatycznych zmian |
| Prompt injection | średnie | średnie | brak notatek, brak narzędzi, walidacja, czat tylko P2 |
| RODO / dane zdrowotne | średnie | wysokie | zgoda, minimalizacja, retencja, DPA, DPIA-lite |
| Brak zgody użytkownika | niskie | niskie | domyślnie tylko reguły; jasny toggle |
| Zbyt duży APK | niskie | średnie | żadnego modelu on-device; tylko HTTPS |
| CORS / WebView | niskie | średnie | Edge Function + test na Androidzie |
| Przeciążenie UI | średnie | średnie | maks. 3 działania, jedna karta, możliwość ukrycia |
| „AI” w pracy bez pokrycia | średnie | wysokie | nazywaj reguły systemem eksperckim, LLM warstwą opcjonalną |

---

## 12. Jak opisać to w pracy dyplomowej

Jeśli plan ma trafić do pracy inżynierskiej:

1. **Nie nazywaj silnika regułowego „modelem AI/ML”.** To system ekspercki/asystent adaptacyjny. Uczciwe nazewnictwo broni się metodologicznie.
2. **LLM opisz jako opcjonalną warstwę językową**, a nie „sztuczną inteligencję, która układa plan”. Plan układają reguły; LLM redaguje.
3. **Dodaj podrozdział „Analiza możliwości wykorzystania LLM”** z tabelą dostawców, limitami, kosztami, prywatnością i bezpieczeństwem — to materiał na 6–10 stron.
4. **Opisz ewaluację na scenariuszach syntetycznych** (5 person, 20 przypadków, 3 oceniających). Nie pisz, że masz realnych użytkowników, jeśli ich nie masz.
5. **Wskaż ograniczenia:** brak snu/HRV, brak płci i wieku w BMR, darmowe limity, brak testu na fizycznym Androidzie, brak danych od prawdziwych użytkowników.
6. **Nie dodawaj do pracy zrzutów ekranu z nieistniejącej funkcji.** Jeśli wdrażasz tylko etap 1, pokaż lokalnego coacha; jeśli etap 2 — pokaż badge „AI” i wynik z cache.
7. **Jeśli dodasz podrozdział do DOCX/PDF**, pamiętaj o przeliczeniu `PAGEREF` (masz `scripts/update_pagerefs.py`) i nie ruszaj akapitów 0–18 na stronie tytułowej.

**Proponowany tytuł podrozdziału:** „Koncepcja modułu wspomagania decyzji z wykorzystaniem lokalnego silnika reguł i opcjonalnego LLM”.

---

## 13. Rekomendacja końcowa

**Zacznij od etapu 1, nie od czatu.** Lokalny coach:

- jest w 100% darmowy,
- działa offline i w Androidzie,
- nie wymaga zgód na przetwarzanie danych przez zewnętrznego dostawcę,
- daje natychmiastową wartość: „co dziś trenować”, „co poprawić w tym tygodniu”, „dlaczego stanął progres”,
- jest łatwy do obrony w pracy dyplomowej, bo opiera się na policzalnych danych.

**Etap 2 (LLM) dodaj dopiero wtedy, gdy etap 1 działa i masz ochotę pokazać warstwę językową.** Wtedy:

- Groq jako primary, Cloudflare jako fallback,
- tylko agregaty, zero PII,
- cache + quota + walidacja,
- użytkownik zawsze może wyłączyć AI i zobaczyć wynik lokalny.

**Nie wdrażaj teraz:** modelu on-device, rozpoznawania jedzenia ze zdjęcia, oceny techniki z wideo i diagnoz kontuzji. To nie jest „darmowe i przydatne” — to drogie, niedokładne i ryzykowne.

---

## Dodatek A. Przykładowe komunikaty (PL)

**Tydzień:**

> **Tydzień 47: dobry rytm, nogi z tyłu**  
> 3 treningi, 14 200 kg objętości, 42 serie. Klatka 12 serii, plecy 10, nogi 4. Waga 82,4 kg (−0,3 kg), białko 132/150 g.  
> **Zrób:** dodaj 2–3 serie nóg, dobij białko, nie dokładaj klatki.

**Dziś:**

> **Dziś: FBW B, ok. 45 min**  
> Nogi były 6 dni temu, plecy 2 dni temu, klatka 4 dni temu. Proponuję przysiad 3×8, wyciskanie 3×8, wiosłowanie 3×10, plank 3×30 s.  
> **Dlaczego:** nogi mają najmniej serii w tym tygodniu.

**Plateau:**

> **Martwy ciąg: plateau**  
> 3 sesje bez progresu, średnie RPE 9. Zrób tydzień deload (60% objętości) albo zamień na RDL na 2–3 tygodnie.

**Dieta:**

> **Redukcja: tempo za wolne**  
> Średnio 2 180 kcal, 128 g białka; cel 2 100 kcal, 150 g. Waga −0,15 kg/tydz. Dodaj 1 500 kroków albo odejmij 100–150 kcal; najpierw białko.

**Bezpieczeństwo:**

> To nie jest porada medyczna. Przy bólu, zawrotach głowy lub chorobie przerwij trening i skonsultuj się ze specjalistą.

---

## Dodatek B. Minimalny zakres na „już”

Jeśli chcesz możliwie szybko pokazać działającą funkcję:

1. `src/lib/coach/context.ts` — zbierz dane z istniejących funkcji.
2. `src/lib/coach/weeklyReview.ts` — 3 działania, szablony PL/EN.
3. `src/components/CoachCard.tsx` — karta na dashboardzie.
4. `src/lib/coach/weeklyReview.test.ts` — 6 scenariuszy.
5. Sekcja `coach` w `dashboardLayout` + test.
6. Bez Edge Function, bez LLM, bez migracji.

To ok. **2–3 dni** i już daje realną, darmową funkcję. Etap 2 można dodać później bez zmiany UI — tylko przez `aiClient` i badge.
