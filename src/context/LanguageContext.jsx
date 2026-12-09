import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { LANGUAGES, LANGUAGE_MAP, TRANSLATIONS } from '../i18n/translations';

const LANG_STORAGE_KEY = 'plantrip_user_lang_v1';

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    return saved && LANGUAGE_MAP[saved] ? saved : 'en';
  });

  const setLanguage = useCallback((code) => {
    const next = (code || 'en').trim();
    if (!LANGUAGE_MAP[next]) return;
    localStorage.setItem(LANG_STORAGE_KEY, next);
    setLanguageState(next);
  }, []);

  useEffect(() => {
    const info = LANGUAGE_MAP[language] || LANGUAGE_MAP.en;
    document.documentElement.lang = info.code;
    document.documentElement.dir = info.dir;
  }, [language]);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === LANG_STORAGE_KEY && e.newValue && LANGUAGE_MAP[e.newValue]) {
        setLanguageState(e.newValue);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const t = useCallback(
    (key, fallback) => {
      const dict = TRANSLATIONS[language] || TRANSLATIONS.en;
      return dict[key] ?? TRANSLATIONS.en[key] ?? fallback ?? key;
    },
    [language]
  );

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        languages: LANGUAGES,
        currentLanguage: LANGUAGE_MAP[language] || LANGUAGE_MAP.en,
        t,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
