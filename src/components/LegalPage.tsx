import { Link } from 'react-router-dom';
import { ArrowLeft, Dumbbell, ShieldCheck } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useTranslation } from '../lib/translations';
import { LEGAL_CONTROLLER, LEGAL_EMAIL, LEGAL_UPDATED, LEGAL_VERSION, openCookieSettings } from '../lib/legal';
import { LegalLinks } from './LegalLinks';

type LegalKind = 'privacy' | 'cookies' | 'terms';

const STORAGE_ROWS = [
  ['sb-<ref>-auth-token', 'Supabase Auth', 'Sesja logowania i token odświeżania', 'Niezbędny', 'Do wylogowania lub wygaśnięcia sesji'],
  ['fitquest_workout_cache_<id>', 'FitQuest', 'Lokalna kopia historii treningów', 'Niezbędny do pracy offline', 'Do usunięcia konta lub wyczyszczenia danych'],
  ['fitquest_workout_pending_<id>', 'FitQuest', 'Treningi oczekujące na synchronizację', 'Niezbędny do pracy offline', 'Do czasu synchronizacji'],
  ['fitquest_active_workout_<id>', 'FitQuest', 'Aktywna sesja treningowa', 'Funkcjonalny', 'Maksymalnie 24 godziny'],
  ['fitquest_meta_cache_<id>', 'FitQuest', 'Onboarding, układ pulpitu, stan grywalizacji', 'Funkcjonalny', 'Do usunięcia konta lub wyczyszczenia danych'],
  ['fitquest_onboarding_dismissed_<id>', 'FitQuest', 'Informacja o zamknięciu onboardingu', 'Funkcjonalny', 'Trwały, do wyczyszczenia danych'],
  ['fitquest_diet_pref_<id>', 'FitQuest', 'Wybrana preferencja diety', 'Funkcjonalny', 'Trwały, do wyczyszczenia danych'],
  ['fitquest_cookie_consent_v1', 'FitQuest', 'Wybór dotyczący cookies i wersja dokumentu', 'Niezbędny', 'Do zmiany wyboru lub nowej wersji dokumentu'],
  ['fitquest_new_signup', 'FitQuest (sessionStorage)', 'Informacja o świeżej rejestracji w danej karcie', 'Funkcjonalny', 'Do zamknięcia karty'],
];

const PrivacyContent = () => (
  <>
    <p>
      Niniejsza polityka opisuje zasady przetwarzania danych osobowych w aplikacji FitQuest.
      Dokument dotyczy wersji aplikacji działającej w przeglądarce oraz w powłoce Android.
    </p>

    <div className="legal-callout">
      <ShieldCheck size={16} />
      <span>
        Administrator danych: {LEGAL_CONTROLLER}, kontakt: {LEGAL_EMAIL}. Przed publikacją aplikacji
        uzupełnij te dane.
      </span>
    </div>

    <h2>1. Jakie dane przetwarzamy</h2>
    <ul>
      <li>dane konta: adres e-mail, nazwa gladiatora, wzrost, masa ciała;</li>
      <li>dane treningowe: ćwiczenia, serie, ciężary, powtórzenia, RPE, notatki, objętość, rekordy;</li>
      <li>dane żywieniowe: nazwy posiłków, kalorie, białko, węglowodany i tłuszcze;</li>
      <li>dane grywalizacji: poziom, doświadczenie, monety, prestiż, osiągnięcia, tytuły, wyzwania, sezon, seria dni i tarcze;</li>
      <li>dane techniczne: identyfikator sesji, znaczniki czasu, informacje o błędach i dane zapisane lokalnie w przeglądarce.</li>
    </ul>

    <h2>2. Cele i podstawy prawne</h2>
    <ul>
      <li>świadczenie usługi (konto, trening, dieta, grywalizacja) — art. 6 ust. 1 lit. b RODO;</li>
      <li>bezpieczeństwo, zapobieganie nadużyciom i obsługa błędów — art. 6 ust. 1 lit. f RODO (prawnie uzasadniony interes);</li>
      <li>opcjonalny asystent AI — art. 6 ust. 1 lit. a RODO (zgoda użytkownika);</li>
      <li>obowiązki prawne, jeśli wystąpią — art. 6 ust. 1 lit. c RODO.</li>
    </ul>

    <h2>3. Asystent AI</h2>
    <p>
      AI jest domyślnie wyłączone. Po wyrażeniu zgody do dostawcy modelu wysyłane są wyłącznie
      zagregowane dane potrzebne do odpowiedzi: cel, poziom, sprzęt, partie mięśniowe, liczba serii,
      pozostałe kalorie i makro oraz preferencja diety. Nie wysyłamy adresu e-mail, nazwy użytkownika,
      notatek ani nazw posiłków. Zgodę można wyłączyć w ustawieniach; aplikacja wróci wtedy do
      lokalnego silnika reguł.
    </p>

    <h2>4. Odbiorcy danych</h2>
    <ul>
      <li>Supabase — uwierzytelnianie, baza PostgreSQL i funkcje brzegowe;</li>
      <li>Groq lub Cloudflare Workers AI — wyłącznie w przypadku włączonego AI i w zakresie opisanym wyżej;</li>
      <li>dostawca hostingu aplikacji oraz poczty e-mail obsługujący wiadomości transakcyjne.</li>
    </ul>
    <p>
      Jeżeli dostawca przetwarza dane poza EOG, odbywa się to na podstawie odpowiednich zabezpieczeń
      prawnych, takich jak standardowe klauzule umowne.
    </p>

    <h2>5. Okres przechowywania</h2>
    <p>
      Dane konta i treningów przechowujemy do momentu usunięcia konta. Dane lokalne w przeglądarce
      pozostają do wyczyszczenia danych witryny lub usunięcia konta. Kopie zapasowe i logi mogą być
      przechowywane przez ograniczony czas wynikający z konfiguracji dostawców.
    </p>

    <h2>6. Twoje prawa</h2>
    <ul>
      <li>dostęp do danych, sprostowanie, usunięcie lub ograniczenie przetwarzania;</li>
      <li>sprzeciw wobec przetwarzania opartego na prawnie uzasadnionym interesie;</li>
      <li>przenoszenie danych oraz wycofanie zgody na AI w dowolnym momencie;</li>
      <li>skarga do Prezesa Urzędu Ochrony Danych Osobowych.</li>
    </ul>
    <p>
      Konto możesz usunąć samodzielnie w ustawieniach aplikacji. Operacja usuwa profil, treningi,
      posiłki, osiągnięcia i ekwipunek.
    </p>

    <h2>7. Bezpieczeństwo</h2>
    <p>
      Dane są chronione przez polityki Row Level Security, sesje JWT i szyfrowane połączenia HTTPS.
      Hasła są obsługiwane przez Supabase Auth i nie są przechowywane w aplikacji w postaci jawnej.
    </p>

    <h2>8. Pliki cookies i pamięć lokalna</h2>
    <p>
      Aplikacja używa wyłącznie niezbędnych i funkcjonalnych technologii zapisu w przeglądarce.
      Szczegóły znajdują się w <Link to="/cookies">polityce cookies</Link>.
    </p>

    <h2>9. Zmiany polityki</h2>
    <p>
      Dokument może być aktualizowany wraz z rozwojem aplikacji. Data i wersja są widoczne na górze
      strony. Istotne zmiany będą komunikowane w aplikacji.
    </p>
  </>
);

const CookiesContent = () => (
  <>
    <p>
      Aplikacja FitQuest wykorzystuje pamięć lokalną przeglądarki (localStorage i sessionStorage) oraz
      mechanizm sesji Supabase. Nie stosujemy reklamowych ani analitycznych plików cookies.
    </p>

    <div className="legal-callout">
      <ShieldCheck size={16} />
      <span>
        Używamy tylko technologii niezbędnych do działania aplikacji i zapamiętania wyborów
        użytkownika. Nie przekazujemy danych z pamięci lokalnej do sieci reklamowych.
      </span>
    </div>

    <h2>1. Czym są cookies i pamięć lokalna</h2>
    <p>
      Cookies to małe pliki zapisywane przez przeglądarkę. localStorage i sessionStorage działają
      podobnie, ale przechowują dane po stronie przeglądarki i nie są automatycznie wysyłane z każdym
      żądaniem HTTP. Aplikacja używa ich do utrzymania sesji, pracy offline i zapamiętania ustawień.
    </p>

    <h2>2. Wykaz technologii</h2>
    <div className="legal-table-wrap">
      <table className="legal-table">
        <thead>
          <tr>
            <th>Klucz / plik</th>
            <th>Dostawca</th>
            <th>Cel</th>
            <th>Kategoria</th>
            <th>Okres</th>
          </tr>
        </thead>
        <tbody>
          {STORAGE_ROWS.map(row => (
            <tr key={row[0]}>
              {row.map(cell => <td key={cell}>{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>

    <h2>3. Zgoda i zarządzanie</h2>
    <p>
      Przy pierwszej wizycie wyświetlamy banner, w którym możesz zaakceptować wszystkie używane
      technologie albo wybrać tylko niezbędne. Ponieważ aplikacja nie używa cookies marketingowych,
      oba wybory pozwalają korzystać z pełnej funkcjonalności. Wybór zapisujemy w kluczu
      fitquest_cookie_consent_v1.
    </p>
    <p>
      Możesz w każdej chwili usunąć dane witryny w ustawieniach przeglądarki. Spowoduje to wylogowanie
      i utratę lokalnego bufora treningów; dane w chmurze pozostaną dostępne po ponownym logowaniu.
    </p>
    <button type="button" className="btn btn-secondary" onClick={openCookieSettings}>
      Zmień wybór cookies
    </button>

    <h2>4. Cookies podmiotów trzecich</h2>
    <p>
      Supabase może zapisywać techniczne dane sesji w ramach swojej infrastruktury uwierzytelniania.
      Aplikacja nie osadza reklam, pikseli śledzących ani zewnętrznych narzędzi analitycznych.
    </p>

    <h2>5. Kontakt</h2>
    <p>
      Pytania dotyczące cookies i prywatności kieruj na adres: {LEGAL_EMAIL}.
    </p>
  </>
);

const TermsContent = () => (
  <>
    <p>
      Regulamin określa zasady korzystania z aplikacji FitQuest — projektu inżynierskiego
      udostępnianego w wersji webowej i Android.
    </p>

    <h2>1. Charakter usługi</h2>
    <p>
      FitQuest wspiera planowanie treningu siłowego, kontrolę żywienia i grywalizację. Aplikacja nie
      jest wyrobem medycznym, nie zastępuje lekarza, fizjoterapeuty ani dietetyka. Treści generowane
      przez AI mają charakter informacyjny i wymagają zdrowego rozsądku.
    </p>

    <h2>2. Konto</h2>
    <p>
      Do korzystania z funkcji zapisu potrzebne jest konto. Użytkownik odpowiada za bezpieczeństwo
      hasła i dostęp do skrzynki e-mail. Konto można usunąć w ustawieniach; operacja jest nieodwracalna.
    </p>

    <h2>3. Zasady korzystania</h2>
    <ul>
      <li>nie próbuj obejść limitów AI, polityk RLS ani zabezpieczeń funkcji brzegowych;</li>
      <li>nie publikuj treści bezprawnych, obraźliwych ani cudzych danych bez zgody;</li>
      <li>nie wykorzystuj aplikacji do automatycznego generowania spamu lub ataków;</li>
      <li>korzystaj z aplikacji zgodnie z prawem i zasadami bezpieczeństwa treningu.</li>
    </ul>

    <h2>4. Treści użytkownika</h2>
    <p>
      Użytkownik zachowuje prawa do swoich notatek, posiłków i treningów. Udostępnia je wyłącznie w
      zakresie potrzebnym do działania aplikacji i synchronizacji z bazą.
    </p>

    <h2>5. Odpowiedzialność</h2>
    <p>
      Aplikacja jest dostarczana w stanie „tak jak jest”, bez gwarancji nieprzerwanej dostępności.
      Administrator nie odpowiada za skutki treningu podjętego wbrew zaleceniom medycznym ani za
      decyzje podjęte wyłącznie na podstawie sugestii AI. Usługi zewnętrzne mogą mieć własne limity i
      przerwy w działaniu.
    </p>

    <h2>6. Zmiany regulaminu</h2>
    <p>
      Regulamin może się zmieniać wraz z rozwojem aplikacji. Aktualna wersja jest zawsze dostępna pod
      tym adresem, a data widnieje na górze dokumentu.
    </p>

    <h2>7. Kontakt</h2>
    <p>Pytania dotyczące regulaminu: {LEGAL_EMAIL}.</p>
  </>
);

export const LegalPage = ({ kind }: { kind: LegalKind }) => {
  const { t, lang } = useTranslation();
  const user = useAuthStore(state => state.user);
  const backTo = user ? '/' : '/login';

  const title = kind === 'privacy'
    ? t('legal.privacyTitle')
    : kind === 'cookies'
      ? t('legal.cookiesTitle')
      : t('legal.termsTitle');

  return (
    <div className="container app-page page-legal page-transition">
      <header className="legal-topbar">
        <Link to={backTo} className="nav-logo" aria-label="FitQuest">
          <span className="nav-logo-icon"><Dumbbell size={17} /></span>
          <span>FitQuest</span>
        </Link>
        <Link to={backTo} className="btn btn-ghost legal-back">
          <ArrowLeft size={15} /> {t('legal.back')}
        </Link>
      </header>

      <article className="card legal-card">
        <span className="eyebrow">{t('legal.eyebrow')}</span>
        <h1 className="legal-title">{title}</h1>
        <p className="legal-meta">
          {t('legal.version')} {LEGAL_VERSION} · {t('legal.updated')} {LEGAL_UPDATED}
        </p>

        {lang === 'en' && (
          <div className="legal-callout">
            <ShieldCheck size={16} />
            <span>
              This document is provided in Polish. For an English translation or questions, contact
              {' '}{LEGAL_EMAIL}.
            </span>
          </div>
        )}

        <div className="legal-content">
          {kind === 'privacy' && <PrivacyContent />}
          {kind === 'cookies' && <CookiesContent />}
          {kind === 'terms' && <TermsContent />}
        </div>

        <footer className="legal-footer">
          <LegalLinks compact />
          <span>{t('legal.footerNote')}</span>
        </footer>
      </article>
    </div>
  );
};
