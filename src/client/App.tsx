import React, { useCallback, useEffect, useState } from 'react';
import { Toaster } from 'react-hot-toast';
import {
  AdminPanelModal,
  AuthModal,
  ChangeAdminCredentialsModal,
  DeviceThemeModal,
} from './components/Modals';
import {
  applyDeviceTheme,
  DeviceThemeId,
  getSavedDeviceTheme,
  getThemeToastStyle,
  hasChosenDeviceTheme,
  saveDeviceTheme,
} from './lib/themes';
import { HomePage } from './pages/HomePage';
import { StudioPage } from './pages/StudioPage';
import { AccountUser, BoardSummary } from './types';

export const App: React.FC = () => {
  const [pathname, setPathname] = useState(() => window.location.pathname);
  const [user, setUser] = useState<AccountUser | null>(null);
  const [boards, setBoards] = useState<BoardSummary[]>([]);
  const [coverRefreshMinutes, setCoverRefreshMinutes] = useState<number>(5);
  const [autoDeleteDays, setAutoDeleteDays] = useState<number | null>(null);

  const [deviceTheme, setDeviceTheme] = useState<DeviceThemeId>(() => {
    const initial = getSavedDeviceTheme();
    applyDeviceTheme(initial);
    return initial;
  });

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [themeModalOpen, setThemeModalOpen] = useState(false);
  const [isFirstThemePrompt, setIsFirstThemePrompt] = useState(false);
  const [adminModalOpen, setAdminModalOpen] = useState(false);

  const navigate = useCallback((nextPath: string) => {
    if (nextPath !== window.location.pathname) {
      window.history.pushState({}, '', nextPath);
    }
    setPathname(nextPath.split('?')[0]);
  }, []);

  useEffect(() => {
    const onPop = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const refreshBoards = useCallback(async () => {
    try {
      const res = await fetch('/api/boards');
      if (!res.ok) return;
      const data = await res.json();
      setBoards(data.boards || []);
      if (typeof data.coverRefreshMinutes === 'number') {
        setCoverRefreshMinutes(data.coverRefreshMinutes);
      }
      if ('autoDeleteDays' in data) {
        setAutoDeleteDays(data.autoDeleteDays ?? null);
      }
    } catch {
      // ignore transient network errors
    }
  }, []);

  const loadInitialState = useCallback(async () => {
    try {
      const [meRes, settingsRes] = await Promise.all([
        fetch('/api/auth/me'),
        fetch('/api/settings'),
      ]);
      const meData = await meRes.json();
      const loadedUser: AccountUser | null = meData.user || null;
      setUser(loadedUser);
      if (loadedUser && !loadedUser.mustChangeCredentials && !hasChosenDeviceTheme()) {
        setIsFirstThemePrompt(true);
        setThemeModalOpen(true);
      }
      if (settingsRes.ok) {
        const sData = await settingsRes.json();
        if (typeof sData.coverRefreshMinutes === 'number') {
          setCoverRefreshMinutes(sData.coverRefreshMinutes);
        }
        if ('autoDeleteDays' in sData) {
          setAutoDeleteDays(sData.autoDeleteDays ?? null);
        }
      }
    } catch {
      // ignore
    }
    await refreshBoards();
  }, [refreshBoards]);

  useEffect(() => {
    loadInitialState();
  }, [loadInitialState]);

  const handleAuthSuccess = async (loggedUser: AccountUser) => {
    setUser(loggedUser);
    setAuthModalOpen(false);
    await refreshBoards();
    if (!loggedUser.mustChangeCredentials && !hasChosenDeviceTheme()) {
      setIsFirstThemePrompt(true);
      setThemeModalOpen(true);
    }
  };

  const handleCredentialsChanged = (updatedUser: AccountUser) => {
    setUser(updatedUser);
    if (!hasChosenDeviceTheme()) {
      setIsFirstThemePrompt(true);
      setThemeModalOpen(true);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setAdminModalOpen(false);
    await refreshBoards();
  };

  const handleSelectTheme = (theme: DeviceThemeId) => {
    setDeviceTheme(theme);
    saveDeviceTheme(theme, true);
  };

  const boardMatch = pathname.startsWith('/d/')
    ? decodeURIComponent(pathname.slice('/d/'.length))
    : null;

  return (
    <>
      <Toaster
        position="bottom-right"
        toastOptions={{
          duration: 3600,
          style: getThemeToastStyle(deviceTheme),
        }}
      />

      {boardMatch ? (
        <StudioPage
          boardId={boardMatch}
          accountUser={user}
          deviceTheme={deviceTheme}
          onOpenAuth={() => {
            setAuthMode('login');
            setAuthModalOpen(true);
          }}
          onLogout={handleLogout}
          onOpenSettings={() => {
            setIsFirstThemePrompt(false);
            setThemeModalOpen(true);
          }}
          onNavigate={navigate}
        />
      ) : (
        <HomePage
          user={user}
          deviceTheme={deviceTheme}
          onOpenAuth={(mode) => {
            setAuthMode(mode);
            setAuthModalOpen(true);
          }}
          onLogout={handleLogout}
          onOpenSettings={() => {
            setIsFirstThemePrompt(false);
            setThemeModalOpen(true);
          }}
          onOpenAdmin={() => setAdminModalOpen(true)}
          boards={boards}
          coverRefreshMinutes={coverRefreshMinutes}
          onRefreshBoards={refreshBoards}
          onNavigate={navigate}
        />
      )}

      <AuthModal
        open={authModalOpen}
        initialMode={authMode}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={handleAuthSuccess}
      />

      <ChangeAdminCredentialsModal
        open={Boolean(user?.mustChangeCredentials)}
        onUpdated={handleCredentialsChanged}
      />

      <DeviceThemeModal
        open={themeModalOpen && !user?.mustChangeCredentials}
        isFirstLoginPrompt={isFirstThemePrompt}
        currentTheme={deviceTheme}
        onSelectTheme={handleSelectTheme}
        onClose={() => {
          saveDeviceTheme(deviceTheme, true);
          setIsFirstThemePrompt(false);
          setThemeModalOpen(false);
        }}
      />

      <AdminPanelModal
        open={adminModalOpen}
        user={user}
        boards={boards}
        coverRefreshMinutes={coverRefreshMinutes}
        autoDeleteDays={autoDeleteDays}
        onClose={() => setAdminModalOpen(false)}
        onRefreshBoards={refreshBoards}
        onUpdateRefreshMinutes={setCoverRefreshMinutes}
        onUpdateAutoDeleteDays={setAutoDeleteDays}
      />
    </>
  );
};
