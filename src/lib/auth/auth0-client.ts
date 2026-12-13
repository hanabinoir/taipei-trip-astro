import {
  CookieTransactionStore,
  ServerClient,
  StatelessStateStore,
} from '@auth0/auth0-server-js';
import { astroCookieHandler } from './astro-cookies';
import type { AuthStoreOptions } from './types';

const DEFAULT_CALLBACK_PATH = '/auth/callback';

function getAuth0Secret(): string {
  const secret = import.meta.env.AUTH0_SECRET;
  if (!secret) {
    throw new Error('AUTH0_SECRET is not configured');
  }
  return secret;
}

/** App origin for logout redirects and fallbacks (matches Auth0 Allowed Logout URLs). */
export function getAuth0BaseUrl(): string {
  const explicit = import.meta.env.AUTH0_BASE_URL?.trim();
  if (explicit) {
    return explicit.replace(/\/$/, '');
  }

  const vercelUrl = import.meta.env.VERCEL_URL?.trim();
  if (vercelUrl) {
    const host = vercelUrl.replace(/^https?:\/\//, '').replace(/\/$/, '');
    return `https://${host}`;
  }

  if (import.meta.env.DEV) {
    return 'http://localhost:4321';
  }

  throw new Error(
    'AUTH0_BASE_URL is not configured. Set it in .env.local (e.g. http://localhost:4321).',
  );
}

export function resolveAuth0Origin(request: Request): string {
  try {
    const origin = new URL(request.url).origin;
    if (origin && origin !== 'null') {
      return origin;
    }
  } catch {
    /* use env fallback */
  }
  return getAuth0BaseUrl();
}

/** OAuth redirect URI — must match an Auth0 Allowed Callback URL exactly. */
export function resolveRedirectUri(request: Request): string {
  const fromEnv = import.meta.env.AUTH0_REDIRECT_URI?.trim();
  if (fromEnv) {
    return fromEnv;
  }

  const path =
    import.meta.env.AUTH0_CALLBACK_PATH?.trim() || DEFAULT_CALLBACK_PATH;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${resolveAuth0Origin(request)}${normalizedPath}`;
}

let client: ServerClient<AuthStoreOptions> | null = null;

export function getAuth0Client(): ServerClient<AuthStoreOptions> {
  if (client) return client;

  const domain = import.meta.env.AUTH0_DOMAIN;
  const clientId = import.meta.env.AUTH0_CLIENT_ID;
  const clientSecret = import.meta.env.AUTH0_CLIENT_SECRET;

  if (!domain || !clientId || !clientSecret) {
    throw new Error(
      'AUTH0_DOMAIN, AUTH0_CLIENT_ID, and AUTH0_CLIENT_SECRET must be set',
    );
  }

  const secret = getAuth0Secret();
  const redirectUri = `${getAuth0BaseUrl()}${DEFAULT_CALLBACK_PATH}`;

  client = new ServerClient<AuthStoreOptions>({
    domain,
    clientId,
    clientSecret,
    authorizationParams: { redirect_uri: redirectUri },
    transactionStore: new CookieTransactionStore(
      { secret },
      astroCookieHandler,
    ),
    stateStore: new StatelessStateStore({ secret }, astroCookieHandler),
  });

  return client;
}