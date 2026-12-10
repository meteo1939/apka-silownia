import type { CoachEquipment, CoachMuscle } from './coach/types';

export interface ExerciseDefinition {
  name: string;
  muscle: CoachMuscle;
  desc: string;
  /** Minimalny sprzęt potrzebny do wykonania ćwiczenia. */
  equipment: CoachEquipment;
  compound?: boolean;
}

/**
 * Wspólny katalog ćwiczeń dla dziennika treningowego i generatora planów.
 * Kolejność jest stabilna — dzięki temu podpowiedzi są powtarzalne.
 */
export const EXERCISE_DB: ExerciseDefinition[] = [
  // Klatka piersiowa
  { name: 'Wyciskanie sztangi leżąc', muscle: 'Chest', desc: 'Klasyczne ćwiczenie budujące siłę i masę klatki piersiowej.', equipment: 'full_gym', compound: true },
  { name: 'Pompki klasyczne', muscle: 'Chest', desc: 'Podstawowe ćwiczenie kalisteniczne angażujące klatkę piersiową i tricepsy.', equipment: 'none', compound: true },
  { name: 'Rozpiętki z hantlami', muscle: 'Chest', desc: 'Izolowane ćwiczenie rozciągające włókna mięśniowe klatki piersiowej.', equipment: 'dumbbells' },
  { name: 'Wyciskanie hantli na skosie dodatnim', muscle: 'Chest', desc: 'Kładzie nacisk na górną część mięśni piersiowych.', equipment: 'dumbbells', compound: true },
  { name: 'Pompki na podwyższeniu', muscle: 'Chest', desc: 'Łatwiejsza wersja pompek z rękami na podwyższeniu — dobra na start i naukę techniki.', equipment: 'none' },

  // Plecy
  { name: 'Podciąganie na drążku', muscle: 'Back', desc: 'Królewskie ćwiczenie na szerokość pleców (najszerszy grzbietu).', equipment: 'full_gym', compound: true },
  { name: 'Wiosłowanie sztangą w opadzie', muscle: 'Back', desc: 'Doskonałe ćwiczenie budujące grubość i gęstość pleców.', equipment: 'full_gym', compound: true },
  { name: 'Ściąganie drążka wyciągu górnego', muscle: 'Back', desc: 'Świetna alternatywa dla podciągania, pozwalająca kontrolować ciężar.', equipment: 'full_gym', compound: true },
  { name: 'Martwy ciąg klasyczny', muscle: 'Back', desc: 'Złożone ćwiczenie angażujące cały tył ciała, prostowniki grzbietu oraz pośladki.', equipment: 'full_gym', compound: true },
  { name: 'Wiosłowanie australijskie', muscle: 'Back', desc: 'Wiosłowanie w podporze o niską poprzeczkę — buduje plecy bez sztangi.', equipment: 'none', compound: true },
  { name: 'Superman', muscle: 'Back', desc: 'Izometryczne unoszenie rąk i nóg w leżeniu przodem wzmacnia prostowniki grzbietu.', equipment: 'none' },

  // Nogi
  { name: 'Przysiad ze sztangą', muscle: 'Legs', desc: 'Fundament treningu nóg, buduje uda (czworogłowe) oraz pośladki.', equipment: 'full_gym', compound: true },
  { name: 'Martwy ciąg rumuński', muscle: 'Legs', desc: 'Skupia się na tylnej taśmie ud (dwugłowe) oraz pośladkach.', equipment: 'full_gym', compound: true },
  { name: 'Wypychanie ciężaru na suwnicy', muscle: 'Legs', desc: 'Bezpieczne wyciskanie nogami pozwalające przetrenować uda bez obciążania kręgosłupa.', equipment: 'full_gym', compound: true },
  { name: 'Wspięcia na palce stojąc', muscle: 'Legs', desc: 'Ćwiczenie izolowane na rozwój mięśni łydek.', equipment: 'dumbbells' },
  { name: 'Przysiad z masą ciała', muscle: 'Legs', desc: 'Podstawowy przysiad bez obciążenia, uczący wzorca ruchu i budujący wytrzymałość nóg.', equipment: 'none', compound: true },
  { name: 'Przysiad bułgarski', muscle: 'Legs', desc: 'Jednonóż przysiad z nogą na podwyższeniu — silnie angażuje uda i pośladki.', equipment: 'none', compound: true },

  // Ramiona
  { name: 'Uginanie przedramion z hantlami', muscle: 'Arms', desc: 'Podstawowe ćwiczenie na rozwój bicepsów z supinacją nadgarstka.', equipment: 'dumbbells' },
  { name: 'Prostowanie ramion na wyciągu (triceps)', muscle: 'Arms', desc: 'Izolowane ćwiczenie angażujące głowę boczną i przyśrodkową tricepsa.', equipment: 'full_gym' },
  { name: 'Uginanie młotkowe z hantlami', muscle: 'Arms', desc: 'Angażuje biceps oraz mięsień ramienno-promieniowy przedramienia.', equipment: 'dumbbells' },
  { name: 'Wyciskanie francuskie', muscle: 'Arms', desc: 'Jedno z najlepszych ćwiczeń na masę tricepsów (tzw. skull crusher).', equipment: 'dumbbells' },
  { name: 'Pompki diamentowe', muscle: 'Arms', desc: 'Pompki z dłońmi ułożonymi w romb — mocno angażują triceps.', equipment: 'none', compound: true },
  { name: 'Pompki na krzesłach (dipy)', muscle: 'Arms', desc: 'Wersja dipów z obciążeniem masy ciała na triceps.', equipment: 'none', compound: true },

  // Barki
  { name: 'Wyciskanie żołnierskie', muscle: 'Shoulders', desc: 'Złożone ćwiczenie budujące potężne, silne obręcze barkowe.', equipment: 'dumbbells', compound: true },
  { name: 'Wznosy hantli bokiem', muscle: 'Shoulders', desc: 'Izoluje boczny akton barku, dając efekt szerokich ramion.', equipment: 'dumbbells' },
  { name: 'Wznosy hantli w opadzie tułowia', muscle: 'Shoulders', desc: 'Angażuje tylny akton barku, poprawiając postawę.', equipment: 'dumbbells' },
  { name: 'Face Pulls', muscle: 'Shoulders', desc: 'Doskonałe ćwiczenie na zdrowie barków i wzmocnienie tyłu barku na wyciągu.', equipment: 'full_gym' },
  { name: 'Pompki w podporze (pike)', muscle: 'Shoulders', desc: 'Pompki w kształcie litery V, przenoszące ciężar na barki.', equipment: 'none', compound: true },
  { name: 'Unoszenie ramion w leżeniu przodem', muscle: 'Shoulders', desc: 'Unoszenie prostych ramion w leżeniu przodem wzmacnia tylny akton barku.', equipment: 'none' },

  // Brzuch
  { name: 'Skłony tułowia (brzuszki)', muscle: 'Core', desc: 'Podstawowe ćwiczenie wzmacniające mięsień prosty brzucha.', equipment: 'none' },
  { name: 'Plank (Deska)', muscle: 'Core', desc: 'Izometryczne ćwiczenie stabilizujące głębokie mięśnie brzucha i korpusu.', equipment: 'none' },
  { name: 'Wznosy nóg w zwisie', muscle: 'Core', desc: 'Wymagające ćwiczenie silnie angażujące dolne partie brzucha.', equipment: 'full_gym' },
];
