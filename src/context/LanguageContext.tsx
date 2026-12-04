import React, { createContext, useContext, useState, useEffect } from 'react';

export type Language = 'EN' | 'HI';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

// Only keys the UI actually uses. Components that need Hindi pick their own strings with .
const translations: Record<Language, Record<string, string>> = {
  EN: {
    navHome: 'Home',
    reserveSession: 'Book Appointment',
    bookSession: 'Book a Session',
    quickBookBtn: 'Book Now',
  },
  HI: {
    navHome: 'होम',
    reserveSession: 'अपॉइंटमेंट बुक करें',
    bookSession: 'सेशन बुक करें',
    quickBookBtn: 'अभी बुक करें',
  },
};

const LanguageContext = createContext<LanguageContextType>({
  language: 'EN',
  setLanguage: () => {},
  t: (key: string) => key
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem('remove_lang');
    return saved === 'HI' ? 'HI' : 'EN';
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('remove_lang', lang);
  };

  const t = (key: string): string => {
    return translations[language][key] || translations.EN[key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
