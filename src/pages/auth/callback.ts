import type { APIRoute } from 'astro';
import type { EmailOtpType } from '@supabase/supabase-js';
import { isAdminUser } from '../../lib/auth/session';
import { createClient } from '../../lib/supabase';

export const prerender = false;

function redirectWithHeaders(headers: Headers, location: string): Response {
  headers.set('Location', location);
  return new Response(null, { status: 302, headers });
}

export const GET: APIRoute = async ({ cookies, request }) => {
  const headers = new Headers();
  const url = new URL(request.url);
  const tokenHash = url.searchParams.get('token_hash');
  const type = url.searchParams.get('type') as EmailOtpType | null;

  const supabase = createClient({ request, cookies, responseHeaders: headers });

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (error) {
      return redirectWithHeaders(headers, '/admin/login?error=callback_failed');
    }
  } else {
    return redirectWithHeaders(headers, '/admin/login?error=callback_failed');
  }

  if (type === 'invite') {
    return redirectWithHeaders(headers, '/admin/set-password');
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const sessionUser = user
    ? {
        id: user.id,
        email: user.email,
        app_metadata: user.app_metadata,
      }
    : undefined;

  if (!isAdminUser(sessionUser)) {
    await supabase.auth.signOut();
    return redirectWithHeaders(headers, '/admin/login?error=forbidden');
  }

  return redirectWithHeaders(headers, '/admin');
};