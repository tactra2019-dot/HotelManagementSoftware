import { CurrentUser } from './authStorage';

export const SUPPORTED_LANGUAGES = ['en-US', 'vi-VN'] as const;

export type LanguageCode = typeof SUPPORTED_LANGUAGES[number];

export const DEFAULT_LANGUAGE: LanguageCode = 'en-US';

export const normalizeLanguage = (value: unknown): LanguageCode => {
  const language = String(value || '').trim().toLowerCase();

  if (language === 'vi' || language === 'vi-vn') {
    return 'vi-VN';
  }

  if (language === 'en' || language === 'en-us') {
    return 'en-US';
  }

  return DEFAULT_LANGUAGE;
};

export const getUserLanguageStorageKey = (currentUser: CurrentUser | null) => {
  const userKey = currentUser?.UserID || currentUser?.Username;
  return userKey ? `duaLeoLanguage_${userKey}` : null;
};
