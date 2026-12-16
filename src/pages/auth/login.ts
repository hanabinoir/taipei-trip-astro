import type { APIRoute } from 'astro';
import { isAdminUser } from '../../lib/auth/session';
import { createClient } from '../../lib/supabase';

export const prerender = false;

function safeReturnTo(value: string): string {
  if (value.startsWith('/admin') && !value.startsWith('//')) {
    return value;
  }
  return '/admin';
}

function redirectWithHeaders(headers: Headers, location: string): Response {
  headers.set('Location', location);
  return new Response(null, { status: 302, headers });
}

export const POST: APIRoute = async ({ cookies, request }) => {
  const headers = new Headers();
  const supabase = createClient({ request, cookies, responseHeaders: headers });

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return redirectWithHeaders(headers, '/admin/login?error=sign_in_failed');
  }

  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');
  const returnTo = safeReturnTo(String(formData.get('returnTo') ?? '/admin'));

  if (!email || !password) {
    return redirectWithHeaders(headers, '/admin/login?error=sign_in_failed');
  }

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return redirectWithHeaders(headers, '/admin/login?error=sign_in_failed');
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

  return redirectWithHeaders(headers, returnTo);
};