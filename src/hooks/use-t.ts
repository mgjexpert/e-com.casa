'use client';

import { createElement, Fragment, useEffect, type ReactNode } from 'react';
import { useLanguage, writeLanguageCookie } from '@/lib/language-store';
import { translate, type Lang } from '@/lib/i18n';
import {
  langFromAcceptLanguage,
  normalizeLang,
  readCookieLang,
} from '@/lib/i18n-detect';

function readManualStoredLang(): Lang | null {
  try {
    const raw = window.localStorage.getItem('ecom-language');
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { state?: { lang?: string; manual?: boolean } };
    if (parsed?.state?.manual === false) return null;
    return normalizeLang(parsed?.state?.lang);
  } catch {
    return null;
  }
}

/**
 * Rehydrates the persisted manual language preference once after mount (SSR-safe),
 * or applies the first-visit geo/browser-detected language from the `e-com-casa-lang`
 * cookie / `navigator.languages`, and keeps `<html lang>` in sync.
 */
export function LanguageBoot() {
  const lang = useLanguage((s) => s.lang);

  useEffect(() => {
    const manual = readManualStoredLang();
    if (manual) {
      const persist = useLanguage.persist;
      if (persist && !persist.hasHydrated()) {
        void persist.rehydrate();
      }
      writeLanguageCookie(manual);
      document.documentElement.lang = manual;
      return;
    }

    const fromCookie = readCookieLang(document.cookie);
    const browserHeader =
      typeof navigator !== 'undefined'
        ? (Array.isArray(navigator.languages) && navigator.languages.length > 0
            ? navigator.languages.join(',')
            : navigator.language)
        : null;
    const detected = fromCookie ?? langFromAcceptLanguage(browserHeader) ?? 'en';

    useLanguage.getState().applyDetectedLang(detected);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  return null;
}

/**
 * Thin provider wrapper around `<LanguageBoot />` for declarative layout usage.
 */
export function I18nProvider({ children }: { children: ReactNode }) {
  return createElement(Fragment, null, createElement(LanguageBoot), children);
}

/**
 * Returns a translate function bound to the active language.
 * usage: const t = useT(); t('card.addToCart')
 */
export function useT() {
  const lang = useLanguage((s) => s.lang);
  return (key: string, vars?: Record<string, string | number>) => translate(lang, key, vars);
}
