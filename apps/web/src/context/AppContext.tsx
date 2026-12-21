import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiGet, apiPatch, apiPost, clearSession, getToken, setToken } from '../services/api';
import { ExchangeRate, NotificationsResponse, Preferences, User } from '../types';

const DEFAULT_PREFERENCES: Preferences = { theme: 'light', pageSize: 10, displayCurrency: 'base' };

interface AppContextValue {
  user: User | null;
  preferences: Preferences;
  unreadCount: number;
  exchangeRate: ExchangeRate | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  savePreferences: (patch: Partial<Preferences>) => Promise<void>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [preferences, setPreferences] = useState<Preferences>(DEFAULT_PREFERENCES);
  const [unreadCount, setUnreadCount] = useState(0);
  const [exchangeRate, setExchangeRate] = useState<ExchangeRate | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const me = await apiGet<User>('/auth/me');
    setUser(me);
  }, []);

  const refreshNotifications = useCallback(async () => {
    try {
      const data = await apiGet<NotificationsResponse>('/notifications');
      setUnreadCount(data.unreadCount);
    } catch {
      // keep the previous count
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function boot() {
      if (!getToken()) {
        setLoading(false);
        return;
      }
      try {
        const [me, prefs, notifs] = await Promise.all([
          apiGet<User>('/auth/me'),
          apiGet<Preferences>('/preferences'),
          apiGet<NotificationsResponse>('/notifications'),
        ]);
        if (cancelled) return;
        setUser(me);
        setPreferences(prefs);
        setUnreadCount(notifs.unreadCount);
      } catch {
        clearSession();
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void boot();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', preferences.theme);
  }, [preferences.theme]);

  useEffect(() => {
    if (!user || preferences.displayCurrency !== 'second') return;
    let cancelled = false;
    apiGet<ExchangeRate>('/integrations/exchange-rate')
      .then((rate) => {
        if (!cancelled) setExchangeRate(rate);
      })
      .catch(() => {
        // keep whatever rate we already have
      });
    return () => {
      cancelled = true;
    };
  }, [user, preferences.displayCurrency]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await apiPost<{ token: string; user: User }>('/auth/login', { email, password });
    setToken(res.token);
    setUser(res.user);
    try {
      const [prefs, notifs] = await Promise.all([
        apiGet<Preferences>('/preferences'),
        apiGet<NotificationsResponse>('/notifications'),
      ]);
      setPreferences(prefs);
      setUnreadCount(notifs.unreadCount);
    } catch {
      // defaults are fine
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiPost('/auth/logout');
    } catch {
      // ignore logout errors
    }
    clearSession();
    setUser(null);
    setPreferences(DEFAULT_PREFERENCES);
    setUnreadCount(0);
    setExchangeRate(null);
  }, []);

  const savePreferences = useCallback(async (patch: Partial<Preferences>) => {
    const updated = await apiPatch<Preferences>('/preferences', patch);
    setPreferences(updated);
  }, []);

  const value = useMemo(
    () => ({ user, preferences, unreadCount, exchangeRate, loading, login, logout, refreshUser, refreshNotifications, savePreferences }),
    [user, preferences, unreadCount, exchangeRate, loading, login, logout, refreshUser, refreshNotifications, savePreferences],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
