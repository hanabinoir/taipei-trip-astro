import type { CookieHandler, CookieSerializeOptions } from '@auth0/auth0-server-js';
import type { AuthStoreOptions } from './types';

function parseCookieHeader(header: string | null): Record<string, string> {
  if (!header) return {};
  const out: Record<string, string> = {};
  for (const part of header.split(';')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const name = trimmed.slice(0, eq);
    const value = trimmed.slice(eq + 1);
    out[name] = decodeURIComponent(value);
  }
  return out;
}

export const astroCookieHandler: CookieHandler<AuthStoreOptions> = {
  setCookie(name, value, options, storeOptions) {
    if (!storeOptions) return;
    const astroOpts = toAstroCookieOptions(options);
    storeOptions.cookies.set(name, value, astroOpts);
  },

  getCookie(name, storeOptions) {
    if (!storeOptions) return undefined;
    const fromAstro = storeOptions.cookies.get(name)?.value;
    if (fromAstro !== undefined) return fromAstro;
    return parseCookieHeader(storeOptions.request.headers.get('cookie'))[name];
  },

  getCookies(storeOptions) {
    if (!storeOptions) return {};
    const parsed = parseCookieHeader(storeOptions.request.headers.get('cookie'));
    return { ...parsed };
  },

  deleteCookie(name, storeOptions, options) {
    if (!storeOptions) return;
    storeOptions.cookies.delete(name, toAstroCookieOptions(options));
  },
};

function toAstroCookieOptions(options?: CookieSerializeOptions) {
  if (!options) return undefined;
  return {
    path: options.path ?? '/',
    domain: options.domain,
    maxAge: options.maxAge,
    expires: options.expires,
    httpOnly: options.httpOnly,
    secure: options.secure,
    sameSite: options.sameSite,
  };
}

export function authStoreOptions(
  cookies: AstroCookies,
  request: Request,
): AuthStoreOptions {
  return { cookies, request };
}