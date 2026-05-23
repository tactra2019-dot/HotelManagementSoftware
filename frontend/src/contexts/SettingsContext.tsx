import React, { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { settingsService } from '../services/api';
import { CurrentUser } from '../utils/authStorage';
import { normalizeCurrency, SupportedCurrency } from '../utils/currency';
import { normalizeLanguage } from '../utils/language';
import { useUser } from './UserContext';

export type NotificationPreferences = {
  bookingAlerts: boolean;
  paymentAlerts: boolean;
  supportAlerts: boolean;
  housekeepingAlerts: boolean;
};

export type UserSettings = {
  HotelName: string;
  Email: string;
  Phone: string;
  Address: string;
  Currency: SupportedCurrency;
  Language: string;
  Theme: string;
  DefaultRoomPrice: number;
  Notifications: NotificationPreferences;
  baseCurrency: SupportedCurrency;
  defaultBaseRate: number;
};

type SaveSettingsResult = {
  settings: UserSettings;
  source: 'api' | 'local';
  response?: any;
};

type SettingsContextType = {
  settings: UserSettings;
  baseCurrency: SupportedCurrency;
  defaultBaseRate: number;
  isSettingsLoading: boolean;
  reloadSettings: () => Promise<UserSettings>;
  saveSettings: (payload: Record<string, any>) => Promise<SaveSettingsResult>;
};

const defaultNotifications: NotificationPreferences = {
  bookingAlerts: true,
  paymentAlerts: true,
  supportAlerts: true,
  housekeepingAlerts: true,
};

const defaultSettings: UserSettings = {
  HotelName: '',
  Email: '',
  Phone: '',
  Address: '',
  Currency: 'USD',
  Language: 'en-US',
  Theme: 'light',
  DefaultRoomPrice: 150,
  Notifications: defaultNotifications,
  baseCurrency: 'USD',
  defaultBaseRate: 150,
};

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

const normalizeNotifications = (value: any): NotificationPreferences => {
  let parsed = value;
  if (typeof value === 'string') {
    try {
      parsed = JSON.parse(value);
    } catch {
      parsed = {};
    }
  }

  return {
    bookingAlerts: Boolean(parsed?.bookingAlerts ?? parsed?.booking ?? defaultNotifications.bookingAlerts),
    paymentAlerts: Boolean(parsed?.paymentAlerts ?? parsed?.payment ?? defaultNotifications.paymentAlerts),
    supportAlerts: Boolean(parsed?.supportAlerts ?? parsed?.support ?? defaultNotifications.supportAlerts),
    housekeepingAlerts: Boolean(
      parsed?.housekeepingAlerts ?? parsed?.housekeeping ?? parsed?.maintenance ?? defaultNotifications.housekeepingAlerts
    ),
  };
};

export const getUserSettingsStorageKey = (currentUser: CurrentUser | null) => {
  const userKey = currentUser?.UserID || currentUser?.Username;
  return userKey ? `duaLeoSettings_${userKey}` : null;
};

export const normalizeUserSettings = (data: any): UserSettings => {
  const currency = normalizeCurrency(
    data?.baseCurrency ?? data?.Currency ?? data?.currency ?? data?.regionalPreferences?.currency
  );
  const defaultBaseRate = Number(data?.defaultBaseRate ?? data?.DefaultRoomPrice ?? data?.defaultRoomPrice ?? 150);

  return {
    HotelName: data?.HotelName ?? data?.hotelName ?? data?.profile?.hotelName ?? '',
    Email: data?.Email ?? data?.email ?? data?.profile?.email ?? '',
    Phone: data?.Phone ?? data?.phone ?? data?.profile?.phone ?? '',
    Address: data?.Address ?? data?.address ?? data?.profile?.address ?? '',
    Currency: currency,
    Language: normalizeLanguage(data?.Language ?? data?.language ?? data?.regionalPreferences?.language),
    Theme: String(data?.Theme ?? data?.theme ?? data?.regionalPreferences?.theme ?? 'light'),
    DefaultRoomPrice: Number.isFinite(defaultBaseRate) && defaultBaseRate > 0 ? defaultBaseRate : 150,
    Notifications: normalizeNotifications(data?.Notifications ?? data?.notificationPreferences ?? data?.notifications),
    baseCurrency: currency,
    defaultBaseRate: Number.isFinite(defaultBaseRate) && defaultBaseRate > 0 ? defaultBaseRate : 150,
  };
};

const getSettingsFromResponse = (payload: any) => payload?.settings ?? payload?.data?.settings ?? payload?.data ?? payload;

const readLocalSettings = (currentUser: CurrentUser | null) => {
  const localKey = getUserSettingsStorageKey(currentUser);
  if (!localKey) return null;

  const saved = localStorage.getItem(localKey);
  if (!saved) return null;

  try {
    return normalizeUserSettings(JSON.parse(saved));
  } catch (error) {
    console.error('Failed to parse user settings from localStorage', error);
    localStorage.removeItem(localKey);
    return null;
  }
};

const writeLocalSettings = (currentUser: CurrentUser | null, settings: UserSettings) => {
  const localKey = getUserSettingsStorageKey(currentUser);
  if (localKey) {
    localStorage.setItem(localKey, JSON.stringify(settings));
  }
};

const buildFallbackSettings = (currentSettings: UserSettings, payload: Record<string, any>) => normalizeUserSettings({
  ...currentSettings,
  ...payload,
  Currency: payload.baseCurrency ?? payload.currency ?? payload.Currency ?? currentSettings.Currency,
  DefaultRoomPrice: payload.defaultBaseRate ?? payload.defaultRoomPrice ?? payload.DefaultRoomPrice ?? currentSettings.DefaultRoomPrice,
  Notifications: payload.notificationPreferences ?? payload.notifications ?? payload.Notifications ?? currentSettings.Notifications,
});

const isAuthoritativeSettingsError = (error: any) => {
  const errorCode = String(error?.error || error?.code || '').toLowerCase();
  return ['forbidden', 'validationerror', 'unauthorized'].includes(errorCode);
};

export function SettingsProvider({ children }: { children: ReactNode }) {
  const { currentUser } = useUser();
  const [settings, setSettings] = useState<UserSettings>(defaultSettings);
  const [isSettingsLoading, setIsSettingsLoading] = useState(false);
  const activeUserSettingsKeyRef = useRef(getUserSettingsStorageKey(currentUser));

  useEffect(() => {
    activeUserSettingsKeyRef.current = getUserSettingsStorageKey(currentUser);
  }, [currentUser]);

  const applySettingsForUser = useCallback((user: CurrentUser | null, nextSettings: UserSettings) => {
    if (getUserSettingsStorageKey(user) === activeUserSettingsKeyRef.current) {
      setSettings(nextSettings);
    }
  }, []);

  const reloadSettings = useCallback(async () => {
    if (!currentUser) {
      setSettings(defaultSettings);
      setIsSettingsLoading(false);
      return defaultSettings;
    }

    setIsSettingsLoading(true);
    try {
      const response = await settingsService.getMySettings() as any;
      const normalized = normalizeUserSettings(getSettingsFromResponse(response));
      applySettingsForUser(currentUser, normalized);
      writeLocalSettings(currentUser, normalized);
      return normalized;
    } catch (error) {
      console.warn('Settings API failed, using user-specific local settings', error);
      const localSettings = readLocalSettings(currentUser) || defaultSettings;
      applySettingsForUser(currentUser, localSettings);
      return localSettings;
    } finally {
      if (getUserSettingsStorageKey(currentUser) === activeUserSettingsKeyRef.current) {
        setIsSettingsLoading(false);
      }
    }
  }, [applySettingsForUser, currentUser]);

  const saveSettings = useCallback(async (payload: Record<string, any>) => {
    if (!currentUser) {
      throw new Error('A logged-in user is required to save settings.');
    }

    try {
      const response = await settingsService.updateMySettings(payload) as any;
      const normalized = normalizeUserSettings(getSettingsFromResponse(response));
      setSettings(normalized);
      writeLocalSettings(currentUser, normalized);

      return {
        settings: normalized,
        source: 'api' as const,
        response,
      };
    } catch (error) {
      if (isAuthoritativeSettingsError(error)) {
        console.warn('Settings API rejected the save request', error);
        throw error;
      }

      console.warn('Settings API failed to save, using user-specific local settings', error);
      const fallback = buildFallbackSettings(settings, payload);
      writeLocalSettings(currentUser, fallback);
      setSettings(fallback);

      return {
        settings: fallback,
        source: 'local' as const,
      };
    }
  }, [currentUser, settings]);

  useEffect(() => {
    let isActive = true;

    const loadForCurrentUser = async () => {
      const loadedSettings = await reloadSettings();
      if (!isActive) return;
      setSettings(loadedSettings);
    };

    loadForCurrentUser();

    return () => {
      isActive = false;
    };
  }, [reloadSettings]);

  const value = useMemo<SettingsContextType>(() => ({
    settings,
    baseCurrency: settings.baseCurrency,
    defaultBaseRate: settings.defaultBaseRate,
    isSettingsLoading,
    reloadSettings,
    saveSettings,
  }), [isSettingsLoading, reloadSettings, saveSettings, settings]);

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
}
