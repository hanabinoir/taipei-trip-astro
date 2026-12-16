import { createServerClient, parseCookieHeader } from '@supabase/ssr';
import type { AstroCookies } from 'astro';

function getSupabaseUrl(): string {
  const fromMeta = import.meta.env.PUBLIC_SUPABASE_URL;
  const fromProcess = import.meta.env.SSR ? process.env.PUBLIC_SUPABASE_URL : undefined;
  const value = fromMeta ?? fromProcess;
  return typeof value === 'string' ? value.trim() : '';
}

function getSupabasePublishableKey(): string {
  const candidates = import.meta.env.SSR
    ? [
        import.meta.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY,
        import.meta.env.PUBLIC_SUPABASE_KEY,
        import.meta.env.SUPABASE_KEY,
        process.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY,
        process.env.PUBLIC_SUPABASE_KEY,
        process.env.SUPABASE_KEY,
      ]
    : [
        import.meta.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY,
        import.meta.env.PUBLIC_SUPABASE_KEY,
        import.meta.env.SUPABASE_KEY,
      ];
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim()) {
      return candidate.trim();
    }
  }
  return '';
}

export function createClient({
  request,
  cookies,
  responseHeaders,
}: {
  request: Request;
  cookies: AstroCookies;
  responseHeaders?: Headers;
}) {
  const supabaseUrl = getSupabaseUrl();
  const supabasePublishableKey = getSupabasePublishableKey();

  if (!supabaseUrl || !supabasePublishableKey) {
    throw new Error(
      'PUBLIC_SUPABASE_URL and PUBLIC_SUPABASE_PUBLISHABLE_KEY must be set',
    );
  }

  return createServerClient(supabaseUrl, supabasePublishableKey, {
    cookies: {
      getAll() {
        return parseCookieHeader(request.headers.get('Cookie') ?? '');
      },
      setAll(cookiesToSet, cacheHeaders) {
        cookiesToSet.forEach(({ name, value, options }) =>
          cookies.set(name, value, options),
        );
        if (responseHeaders && cacheHeaders) {
          Object.entries(cacheHeaders).forEach(([key, value]) =>
            responseHeaders.set(key, value),
          );
        }
      },
    },
  });
}