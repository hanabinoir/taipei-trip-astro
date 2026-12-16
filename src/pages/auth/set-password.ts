import type { APIRoute } from 'astro';
import { isAdminUser } from '../../lib/auth/session';
import { createClient } from '../../lib/supabase';

export const prerender = false;

const MIN_PASSWORD_LENGTH = 6;

function redirectWithHeaders(headers: Headers, location: string): Response {
  headers.set('Location', location);
  return new Response(null, { status: 302, headers });
}

export const POST: APIRoute = async ({ cookies, request }) => {
  const headers = new Headers();
  const supabase = createClient({ request, cookies, responseHeaders: headers });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return redirectWithHeaders(headers, '/admin/login');
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return redirectWithHeaders(headers, '/admin/set-password?error=invalid');
  }

  const password = String(formData.get('password') ?? '');
  const confirm = String(formData.get('confirmPassword') ?? '');

  if (password.length < MIN_PASSWORD_LENGTH) {
    return redirectWithHeaders(headers, '/admin/set-password?error=weak');
  }
  if (password !== confirm) {
    return redirectWithHeaders(headers, '/admin/set-password?error=mismatch');
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    return redirectWithHeaders(headers, '/admin/set-password?error=update_failed');
  }

  const {
    data: { user: updatedUser },
  } = await supabase.auth.getUser();
  const sessionUser = updatedUser
    ? {
        id: updatedUser.id,
        email: updatedUser.email,
        app_metadata: updatedUser.app_metadata,
      }
    : undefined;

  if (!isAdminUser(sessionUser)) {
    await supabase.auth.signOut();
    return redirectWithHeaders(headers, '/admin/login?error=forbidden');
  }

  return redirectWithHeaders(headers, '/admin');
};