import { createBrowserSupabaseClient } from './supabase-browser';

function authCallbackFailed(): void {
  window.location.replace('/admin/login?error=callback_failed');
}

function cleanAuthParamsFromUrl(): void {
  const path = window.location.pathname;
  const params = new URLSearchParams(window.location.search);
  params.delete('code');
  params.delete('type');
  const query = params.toString();
  window.history.replaceState(null, '', query ? `${path}?${query}` : path);
}

function redirectAfterSession(type: string | null): void {
  cleanAuthParamsFromUrl();
  if (type === 'invite' || type === 'recovery') {
    window.location.replace('/admin/set-password');
    return;
  }
  window.location.replace('/admin');
}

/**
 * Completes Supabase auth when tokens arrive in the URL fragment or PKCE ?code=
 * (default invite / confirmation links through supabase.co/auth/v1/verify).
 */
export async function completeAuthCallbackFromUrl(): Promise<void> {
  const url = new URL(window.location.href);
  const hashParams = new URLSearchParams(url.hash.replace(/^#/, ''));
  const type = hashParams.get('type') ?? url.searchParams.get('type');

  let supabase: ReturnType<typeof createBrowserSupabaseClient>;
  try {
    supabase = createBrowserSupabaseClient();
  } catch {
    authCallbackFailed();
    return;
  }

  const code = url.searchParams.get('code');
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      authCallbackFailed();
      return;
    }
    redirectAfterSession(type);
    return;
  }

  const accessToken = hashParams.get('access_token');
  if (accessToken) {
    const { error } = await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: hashParams.get('refresh_token') ?? '',
    });
    if (error) {
      authCallbackFailed();
      return;
    }
    redirectAfterSession(type);
    return;
  }

  authCallbackFailed();
}