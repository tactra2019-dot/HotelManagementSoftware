import React, { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { translations, englishTextToKey, type TranslationKey } from '../i18n/translations';
import { settingsService } from '../services/api';
import { CurrentUser } from '../utils/authStorage';
import { DEFAULT_LANGUAGE, getUserLanguageStorageKey, LanguageCode, normalizeLanguage } from '../utils/language';
import { useUser } from './UserContext';

type SaveLanguageResult = {
  language: LanguageCode;
  source: 'api' | 'local';
};

type I18nContextType = {
  language: LanguageCode;
  t: (key: TranslationKey) => string;
  translateText: (text: string) => string;
  loadLanguageForUser: (user?: CurrentUser | null, options?: { forceApply?: boolean }) => Promise<LanguageCode>;
  saveLanguage: (language: LanguageCode) => Promise<SaveLanguageResult>;
};

const I18nContext = createContext<I18nContextType | undefined>(undefined);

const getSettingsLanguage = (payload: any) => normalizeLanguage(
  payload?.settings?.Language ??
  payload?.settings?.language ??
  payload?.settings?.regionalPreferences?.language ??
  payload?.data?.settings?.Language ??
  payload?.data?.Language ??
  payload?.Language ??
  payload?.language
);

const readLocalLanguage = (user: CurrentUser | null) => {
  const key = getUserLanguageStorageKey(user);
  return key ? normalizeLanguage(localStorage.getItem(key)) : DEFAULT_LANGUAGE;
};

const writeLocalLanguage = (user: CurrentUser | null, language: LanguageCode) => {
  const key = getUserLanguageStorageKey(user);
  if (key) {
    localStorage.setItem(key, language);
  }
};

const getKeyForRenderedText = (text: string): TranslationKey | undefined => {
  const trimmed = text.trim();
  if (!trimmed) return undefined;

  const englishKey = englishTextToKey[trimmed];
  if (englishKey) return englishKey;

  return (Object.keys(translations['vi-VN']) as TranslationKey[]).find((key) => translations['vi-VN'][key] === trimmed);
};

function I18nDomTranslator({ language, translateText }: { language: LanguageCode; translateText: (text: string) => string }) {
  useEffect(() => {
    if (typeof document === 'undefined') return;

    const translateNode = (node: Node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node.textContent || '';
        const translated = translateText(text);
        if (translated !== text) {
          node.textContent = translated;
        }
        return;
      }

      if (!(node instanceof HTMLElement)) return;

      if (node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement) {
        const placeholder = node.getAttribute('placeholder');
        if (placeholder) {
          const translatedPlaceholder = translateText(placeholder);
          if (translatedPlaceholder !== placeholder) {
            node.setAttribute('placeholder', translatedPlaceholder);
          }
        }
        return;
      }

      ['aria-label', 'title'].forEach((attribute) => {
        const value = node.getAttribute(attribute);
        if (!value) return;
        const translated = translateText(value);
        if (translated !== value) {
          node.setAttribute(attribute, translated);
        }
      });
    };

    const walk = (root: Node) => {
      translateNode(root);
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
      let currentNode = walker.nextNode();
      while (currentNode) {
        translateNode(currentNode);
        currentNode = walker.nextNode();
      }
    };

    walk(document.body);

    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach(walk);
        if (mutation.type === 'characterData') {
          translateNode(mutation.target);
        }
        if (mutation.type === 'attributes') {
          translateNode(mutation.target);
        }
      });
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['placeholder', 'aria-label', 'title'],
    });

    return () => observer.disconnect();
  }, [language, translateText]);

  return null;
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const { currentUser } = useUser();
  const [language, setLanguage] = useState<LanguageCode>(() => normalizeLanguage(localStorage.getItem('duaLeoLastLanguage') || DEFAULT_LANGUAGE));
  const activeLanguageUserKeyRef = useRef(getUserLanguageStorageKey(currentUser));

  useEffect(() => {
    activeLanguageUserKeyRef.current = getUserLanguageStorageKey(currentUser);
  }, [currentUser]);

  const applyLanguageForUser = useCallback((user: CurrentUser | null, nextLanguage: LanguageCode) => {
    if (getUserLanguageStorageKey(user) === activeLanguageUserKeyRef.current) {
      localStorage.setItem('duaLeoLastLanguage', nextLanguage);
      setLanguage(nextLanguage);
    }
  }, []);

  const loadLanguageForUser = useCallback(async (user = currentUser, options?: { forceApply?: boolean }) => {
    if (!user) {
      const lastLanguage = normalizeLanguage(localStorage.getItem('duaLeoLastLanguage') || DEFAULT_LANGUAGE);
      setLanguage(lastLanguage);
      return lastLanguage;
    }

    try {
      const response = await settingsService.getMySettings() as any;
      const loadedLanguage = getSettingsLanguage(response);
      writeLocalLanguage(user, loadedLanguage);
      localStorage.setItem('duaLeoLastLanguage', loadedLanguage);
      if (options?.forceApply) {
        setLanguage(loadedLanguage);
      } else {
        applyLanguageForUser(user, loadedLanguage);
      }
      return loadedLanguage;
    } catch (error) {
      console.warn('Language API failed, using user-specific local language', error);
      const localLanguage = readLocalLanguage(user);
      localStorage.setItem('duaLeoLastLanguage', localLanguage);
      if (options?.forceApply) {
        setLanguage(localLanguage);
      } else {
        applyLanguageForUser(user, localLanguage);
      }
      return localLanguage;
    }
  }, [applyLanguageForUser, currentUser]);

  const saveLanguage = useCallback(async (nextLanguage: LanguageCode) => {
    if (!currentUser) {
      throw new Error('A logged-in user is required to save language.');
    }

    const normalizedLanguage = normalizeLanguage(nextLanguage);

    try {
      await settingsService.updateMySettings({
        language: normalizedLanguage,
        Language: normalizedLanguage,
      });
      writeLocalLanguage(currentUser, normalizedLanguage);
      localStorage.setItem('duaLeoLastLanguage', normalizedLanguage);
      setLanguage(normalizedLanguage);
      return { language: normalizedLanguage, source: 'api' as const };
    } catch (error) {
      console.warn('Language API failed to save, using user-specific local language', error);
      writeLocalLanguage(currentUser, normalizedLanguage);
      localStorage.setItem('duaLeoLastLanguage', normalizedLanguage);
      setLanguage(normalizedLanguage);
      return { language: normalizedLanguage, source: 'local' as const };
    }
  }, [currentUser]);

  useEffect(() => {
    loadLanguageForUser(currentUser);
  }, [currentUser, loadLanguageForUser]);

  const t = useCallback((key: TranslationKey) => translations[language][key] || translations[DEFAULT_LANGUAGE][key] || key, [language]);

  const translateText = useCallback((text: string) => {
    const key = getKeyForRenderedText(text);
    if (!key) return text;

    const translated = t(key);
    const prefix = text.match(/^\s*/)?.[0] || '';
    const suffix = text.match(/\s*$/)?.[0] || '';
    return `${prefix}${translated}${suffix}`;
  }, [t]);

  const value = useMemo<I18nContextType>(() => ({
    language,
    t,
    translateText,
    loadLanguageForUser,
    saveLanguage,
  }), [language, loadLanguageForUser, saveLanguage, t, translateText]);

  return (
    <I18nContext.Provider value={value}>
      <I18nDomTranslator language={language} translateText={translateText} />
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (context === undefined) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return context;
}

export const useTranslation = useI18n;
export type { TranslationKey };
