import type { APIRoute } from 'astro';
import { authStoreOptions } from '../../lib/auth/astro-cookies';
import {
  getAuth0Client,
  resolveAuth0Origin,
} from '../../lib/auth/auth0-client';

export const prerender = false;

export const GET: APIRoute = async ({ cookies, request, redirect }) => {
  const auth0 = getAuth0Client();
  const storeOptions = authStoreOptions(cookies, request);
  const returnTo = `${resolveAuth0Origin(request)}/admin/login`;

  const logoutUrl = await auth0.logout({ returnTo }, storeOptions);
  return redirect(logoutUrl.href);
};