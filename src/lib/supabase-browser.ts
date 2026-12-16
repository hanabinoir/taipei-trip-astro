import { createBrowserClient } from '@supabase/ssr';

function getPublishableKey(): string {
  const candidates = [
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

export function createBrowserSupabaseClient() {
  const url = import.meta.env.PUBLIC_SUPABASE_URL?.trim() ?? '';
  const key = getPublishableKey();
  if (!url || !key) {
    throw new Error('PUBLIC_SUPABASE_URL and PUBLIC_SUPABASE_PUBLISHABLE_KEY must be set');
  }
  return createBrowserClient(url, key);
}