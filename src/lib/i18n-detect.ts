import type { Lang } from './i18n';

export const LANG_COOKIE_NAME = 'e-com-casa-lang';

export const SUPPORTED_LANGS: readonly Lang[] = ['en', 'pt', 'fr', 'de', 'es', 'it', 'nl'];

const SUPPORTED_SET = new Set<string>(SUPPORTED_LANGS);

const COUNTRY_TO_LANG: Record<string, Lang> = {
  // Portuguese-speaking countries (PT, BR, Lusophone Africa & Timor)
  PT: 'pt',
  BR: 'pt',
  AO: 'pt',
  MZ: 'pt',
  CV: 'pt',
  GW: 'pt',
  ST: 'pt',
  TL: 'pt',
  // Spanish
  ES: 'es',
  // French
  FR: 'fr',
  MC: 'fr',
  LU: 'fr',
  // German
  DE: 'de',
  AT: 'de',
  LI: 'de',
  // Italian
  IT: 'it',
  SM: 'it',
  VA: 'it',
  // Dutch
  NL: 'nl',
  // English
  GB: 'en',
  IE: 'en',
  US: 'en',
  CA: 'en',
  AU: 'en',
  NZ: 'en',
};

export function isSupportedLang(value: string | null | undefined): value is Lang {
  if (!value) return false;
  return SUPPORTED_SET.has(value.trim().toLowerCase());
}

export function normalizeLang(value: string | null | undefined): Lang | null {
  if (!value) return null;
  const normalized = value.trim().toLowerCase();
  return SUPPORTED_SET.has(normalized) ? (normalized as Lang) : null;
}

export function langFromCountry(country: string | null | undefined): Lang | null {
  if (!country) return null;
  const code = country.trim().toUpperCase();
  return COUNTRY_TO_LANG[code] ?? null;
}

export function langFromAcceptLanguage(header: string | null | undefined): Lang | null {
  if (!header) return null;
  const entries = header
    .split(',')
    .map((part, index) => {
      const [rawTag, ...params] = part.trim().split(';');
      const primary = (rawTag ?? '').trim().toLowerCase().split('-')[0];
      let q = 1;
      for (const param of params) {
        const [k, v] = param.trim().split('=');
        if (k?.toLowerCase() === 'q' && v !== undefined) {
          const parsed = Number.parseFloat(v);
          if (Number.isFinite(parsed)) q = parsed;
        }
      }
      return { primary, q, index };
    })
    .filter((entry) => entry.primary.length > 0 && entry.q > 0)
    .sort((a, b) => b.q - a.q || a.index - b.index);

  for (const entry of entries) {
    if (isSupportedLang(entry.primary)) return entry.primary;
  }
  return null;
}

export function detectLanguage(input: {
  cookieLang?: string | null;
  country?: string | null;
  acceptLanguage?: string | null;
}): Lang {
  const fromCookie = normalizeLang(input.cookieLang);
  if (fromCookie) return fromCookie;

  const fromCountry = langFromCountry(input.country);
  if (fromCountry) return fromCountry;

  const fromAccept = langFromAcceptLanguage(input.acceptLanguage);
  if (fromAccept) return fromAccept;

  return 'en';
}

export function readCookieLang(cookieHeader: string | null | undefined): Lang | null {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key !== LANG_COOKIE_NAME) continue;
    const rawValue = part.slice(idx + 1).trim();
    try {
      return normalizeLang(decodeURIComponent(rawValue));
    } catch {
      return normalizeLang(rawValue);
    }
  }
  return null;
}
