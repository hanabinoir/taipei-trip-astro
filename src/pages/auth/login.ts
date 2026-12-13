import type { APIRoute } from 'astro';
import { authStoreOptions } from '../../lib/auth/astro-cookies';
import { getAuth0Client, resolveRedirectUri } from '../../lib/auth/auth0-client';

export const prerender = false;

export const GET: APIRoute = async ({ cookies, request, redirect }) => {
  const auth0 = getAuth0Client();
  const storeOptions = authStoreOptions(cookies, request);
  const redirectUri = resolveRedirectUri(request);

  const authorizationUrl = await auth0.startInteractiveLogin(
    {
      authorizationParams: {
        connection: 'Username-Password-Authentication',
        redirect_uri: redirectUri,
      },
    },
    storeOptions,
  );

  return redirect(authorizationUrl.href);
};