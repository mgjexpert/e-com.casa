'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { LANGUAGES_UI, type Lang } from '@/lib/i18n';
import { LANG_COOKIE_NAME } from '@/lib/i18n-detect';

export function writeLanguageCookie(lang: Lang): void {
  if (typeof document === 'undefined') return;
  document.cookie = `${LANG_COOKIE_NAME}=${encodeURIComponent(lang)}; path=/; max-age=31536000; SameSite=Lax`;
}

interface LanguageState {
  lang: Lang;
  manual: boolean;
  /** Manual or explicit language selection: updates Zustand, localStorage, cookie & <html lang>. */
  setLang: (lang: Lang) => void;
  /** Apply first-visit auto-detected language without marking it as a manual override. */
  applyDetectedLang: (lang: Lang) => void;
  /** Cycle through every language in LANGUAGES_UI order (wraps around). */
  toggle: () => void;
}

/**
 * UI language preference. Persisted to localStorage under 'ecom-language' and
 * mirrored to the `e-com-casa-lang` cookie so Next.js proxy & client stay in sync.
 * `skipHydration` keeps the first client render identical to SSR ('en') —
 * the persisted or geo/browser-detected value is applied after mount by <LanguageBoot/>.
 */
export const useLanguage = create<LanguageState>()(
  persist(
    (set, get) => ({
      lang: 'en',
      manual: false,
      setLang: (lang) => {
        set({ lang, manual: true });
        writeLanguageCookie(lang);
        if (typeof document !== 'undefined') {
          document.documentElement.lang = lang;
        }
      },
      applyDetectedLang: (lang) => {
        set({ lang, manual: false });
        writeLanguageCookie(lang);
        if (typeof document !== 'undefined') {
          document.documentElement.lang = lang;
        }
      },
      toggle: () => {
        const codes = LANGUAGES_UI.map((l) => l.code);
        const next = codes[(codes.indexOf(get().lang) + 1) % codes.length] ?? 'en';
        get().setLang(next);
      },
    }),
    {
      name: 'ecom-language',
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
    }
  )
);
