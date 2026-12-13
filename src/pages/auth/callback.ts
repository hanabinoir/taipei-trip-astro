import type { APIRoute } from 'astro';
import { authStoreOptions } from '../../lib/auth/astro-cookies';
import { getAuth0Client } from '../../lib/auth/auth0-client';

export const prerender = false;

export const GET: APIRoute = async ({ cookies, request, redirect }) => {
  const auth0 = getAuth0Client();
  const storeOptions = authStoreOptions(cookies, request);
  const callbackUrl = new URL(request.url);

  try {
    await auth0.completeInteractiveLogin(callbackUrl, storeOptions);
  } catch {
    return redirect('/admin/login?error=callback_failed');
  }

  return redirect('/admin');
};