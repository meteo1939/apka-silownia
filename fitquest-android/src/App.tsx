import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from './store/useAuthStore';
import { useTranslation } from './lib/translations';
import { ToastProvider } from './components/ToastProvider';
import { OfflineBanner } from './components/OfflineBanner';
import { CookieBanner } from './components/CookieBanner';
import { PwaUpdatePrompt } from './components/PwaUpdatePrompt';
import { ReminderWatcher } from './components/ReminderWatcher';
import { initWebVitals, trackEvent } from './lib/telemetry';
import './App.css';

const Login = lazy(() => import('./pages/Login').then(module => ({ default: module.Login })));
const ResetPassword = lazy(() => import('./pages/ResetPassword').then(module => ({ default: module.ResetPassword })));
const Dashboard = lazy(() => import('./pages/Dashboard').then(module => ({ default: module.Dashboard })));
const Workout = lazy(() => import('./pages/Workout').then(module => ({ default: module.Workout })));
const Progress = lazy(() => import('./pages/Progress').then(module => ({ default: module.Progress })));
const Leaderboard = lazy(() => import('./pages/Leaderboard').then(module => ({ default: module.Leaderboard })));
const Calories = lazy(() => import('./pages/Calories').then(module => ({ default: module.Calories })));
const Arena = lazy(() => import('./pages/Arena').then(module => ({ default: module.Arena })));
const Privacy = lazy(() => import('./pages/Privacy').then(module => ({ default: module.Privacy })));
const Cookies = lazy(() => import('./pages/Cookies').then(module => ({ default: module.Cookies })));
const Terms = lazy(() => import('./pages/Terms').then(module => ({ default: module.Terms })));

const LoadingScreen = () => (
  <div className="app-loading">
    <div className="app-spinner" />
    <p style={{ margin: 0, fontSize: 13 }}>Ładowanie...</p>
  </div>
);

const PageFallback = () => (
  <div className="container app-page page-fallback" role="status" aria-label="Ładowanie strony">
    <div className="skeleton skeleton-heading" />
    <div className="skeleton skeleton-subheading" />
    <div className="skeleton-grid">
      <div className="skeleton skeleton-card" />
      <div className="skeleton skeleton-card" />
      <div className="skeleton skeleton-card" />
      <div className="skeleton skeleton-card" />
    </div>
  </div>
);

const AnimatedRoutes = ({ isAuthenticated }: { isAuthenticated: boolean }) => {
  const location = useLocation();

  useEffect(() => {
    trackEvent('page_view', { path: location.pathname });
  }, [location.pathname]);

  return (
    <div key={location.pathname}>
      <main id="main-content" tabIndex={-1}>
      <Routes location={location}>
        <Route path="/" element={isAuthenticated ? <Dashboard /> : <Navigate to="/login" />} />
        <Route path="/login" element={!isAuthenticated ? <Login /> : <Navigate to="/" />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/workout" element={isAuthenticated ? <Workout /> : <Navigate to="/login" />} />
        <Route path="/progress" element={isAuthenticated ? <Progress /> : <Navigate to="/login" />} />
        <Route path="/calories" element={isAuthenticated ? <Calories /> : <Navigate to="/login" />} />
        <Route path="/arena" element={isAuthenticated ? <Arena /> : <Navigate to="/login" />} />
        <Route path="/leaderboard" element={isAuthenticated ? <Leaderboard /> : <Navigate to="/login" />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/cookies" element={<Cookies />} />
        <Route path="/terms" element={<Terms />} />
      </Routes>
      </main>
    </div>
  );
};

function App() {
  const { t, lang } = useTranslation();
  const { isAuthenticated, isLoading, initSession } = useAuthStore();
  const syncPendingMeals = useAuthStore(state => state.syncPendingMeals);

  useEffect(() => {
    initSession();
  }, [initSession]);

  useEffect(() => {
    initWebVitals();
  }, []);

  useEffect(() => {
    const handleOnline = () => { void syncPendingMeals(); };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [syncPendingMeals]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  if (isLoading) {
    return <LoadingScreen />;
  }

  return (
    <BrowserRouter>
      <ToastProvider>
        <a className="skip-link" href="#main-content">{t('common.skipToContent')}</a>
        <OfflineBanner />
        <Suspense fallback={<PageFallback />}>
          <AnimatedRoutes isAuthenticated={isAuthenticated} />
        </Suspense>
        <CookieBanner />
        <PwaUpdatePrompt />
        <ReminderWatcher />
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
