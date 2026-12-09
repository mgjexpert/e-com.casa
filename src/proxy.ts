import { NextRequest, NextResponse } from 'next/server';
import {
  LANG_COOKIE_NAME,
  detectLanguage,
  normalizeLang,
} from '@/lib/i18n-detect';

const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365; // 1 year

export function proxy(request: NextRequest) {
  const existingCookie = normalizeLang(request.cookies.get(LANG_COOKIE_NAME)?.value);
  const response = NextResponse.next();

  if (existingCookie) {
    response.headers.set('x-ecom-lang', existingCookie);
    return response;
  }

  const detected = detectLanguage({
    country:
      request.headers.get('x-vercel-ip-country') ??
      request.headers.get('cf-ipcountry'),
    acceptLanguage: request.headers.get('accept-language'),
  });

  response.cookies.set(LANG_COOKIE_NAME, detected, {
    path: '/',
    maxAge: COOKIE_MAX_AGE_SECONDS,
    sameSite: 'lax',
    httpOnly: false,
  });
  response.headers.set('x-ecom-lang', detected);
  return response;
}

export const config = {
  matcher: [
    /*
     * Run on storefront pages; skip API routes, Next.js internals,
     * and static assets with file extensions.
     */
    '/((?!api|_next/static|_next/image|favicon\\.ico|icon\\.svg|robots\\.txt|sitemap\\.xml|.*\\..*).*)',
  ],
};
