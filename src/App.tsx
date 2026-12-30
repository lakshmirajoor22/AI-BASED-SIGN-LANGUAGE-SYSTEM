import { useCallback, useEffect, useState } from 'react';
import { AppShell } from './components/AppShell';
import { LandingPage } from './pages/LandingPage';
import { AuthPages } from './pages/AuthPages';
import { DashboardPage } from './pages/DashboardPage';
import { RecognitionPage } from './pages/RecognitionPage';
import { DictionaryPage } from './pages/DictionaryPage';
import { HistoryPage } from './pages/HistoryPage';
import { ProfilePage } from './pages/ProfilePage';
import { AdminPage } from './pages/AdminPage';
import { ArchitecturePage } from './pages/ArchitecturePage';
import { api } from './services/api';
import type { PageRoute, SignEntry, User } from './types';

interface ToastState {
  message: string;
  type: 'success' | 'error';
}

export default function App() {
  const [route, setRoute] = useState<PageRoute>('home');
  // Bearer token held strictly in JS/React memory (never localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [signs, setSigns] = useState<SignEntry[]>([]);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem('signspeak_theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('signspeak_theme', theme);
    } catch {}
  }, [theme]);

  const loadSigns = useCallback(() => {
    api
      .getSigns()
      .then((res) => setSigns(res.signs))
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadSigns();
  }, [loadSigns]);

  const notify = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const navigate = useCallback((next: PageRoute) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleAuthSuccess = useCallback(
    (newToken: string, newUser: User) => {
      setToken(newToken);
      setUser(newUser);
      navigate(newUser.role === 'ADMIN' ? 'admin' : 'dashboard');
    },
    [navigate]
  );

  const handleLogout = useCallback(() => {
    api.logout().catch(() => {});
    setToken(null);
    setUser(null);
    notify('You have been signed out.', 'success');
    navigate('home');
  }, [navigate, notify]);

  const toggleTheme = useCallback(() => {
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  }, []);

  const renderPage = () => {
    switch (route) {
      case 'home':
        return (
          <LandingPage
            onNavigate={navigate}
            theme={theme}
            onToggleTheme={toggleTheme}
            signCount={signs.length || 16}
          />
        );
      case 'login':
      case 'register':
        return (
          <AuthPages
            mode={route}
            onNavigate={navigate}
            onAuthSuccess={handleAuthSuccess}
            onNotify={notify}
          />
        );
      case 'dashboard':
        return (
          <DashboardPage user={user} token={token} signs={signs} onNavigate={navigate} />
        );
      case 'recognition':
        return (
          <RecognitionPage
            user={user}
            token={token}
            signs={signs}
            onNavigate={navigate}
            onNotify={notify}
          />
        );
      case 'dictionary':
        return <DictionaryPage signs={signs} onNavigate={navigate} />;
      case 'history':
        return (
          <HistoryPage user={user} token={token} onNavigate={navigate} onNotify={notify} />
        );
      case 'profile':
        return (
          <ProfilePage
            user={user}
            token={token}
            theme={theme}
            onToggleTheme={toggleTheme}
            onUserUpdated={setUser}
            onLogout={handleLogout}
            onNavigate={navigate}
            onNotify={notify}
          />
        );
      case 'admin':
        return (
          <AdminPage
            user={user}
            token={token}
            signs={signs}
            onSignsChanged={loadSigns}
            onAuthSuccess={handleAuthSuccess}
            onNavigate={navigate}
            onNotify={notify}
          />
        );
      case 'architecture':
        return <ArchitecturePage onNotify={notify} />;
      default:
        return null;
    }
  };

  return (
    <>
      <AppShell
        route={route}
        onNavigate={navigate}
        user={user}
        onLogout={handleLogout}
        theme={theme}
        onToggleTheme={toggleTheme}
      >
        {renderPage()}
      </AppShell>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-lg text-sm font-medium shadow-lg border transition-all ${
            toast.type === 'error'
              ? 'bg-rose-600 text-white border-rose-700'
              : 'bg-slate-900 text-white border-slate-700 dark:bg-white dark:text-slate-900 dark:border-slate-200'
          }`}
        >
          {toast.message}
        </div>
      )}
    </>
  );
}
