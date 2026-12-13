import type { AstroCookies } from 'astro';
import { authStoreOptions } from './astro-cookies';
import { getAuth0Client } from './auth0-client';

export type SessionUser = {
  sub?: string;
  email?: string;
  name?: string;
  picture?: string;
  [claim: string]: unknown;
};

export async function getSessionUser(
  cookies: AstroCookies,
  request: Request,
): Promise<SessionUser | undefined> {
  try {
    const auth0 = getAuth0Client();
    const storeOptions = authStoreOptions(cookies, request);
    const user = await auth0.getUser(storeOptions);
    if (!user) return undefined;
    return user as SessionUser;
  } catch {
    return undefined;
  }
}

export function isAdminUser(user: SessionUser | undefined): boolean {
  if (!user) return false;

  const requiredRole = import.meta.env.AUTH0_ADMIN_ROLE;
  if (requiredRole) {
    const roles = user['https://taipei-trip/roles'] ?? user.roles;
    if (Array.isArray(roles)) {
      return roles.includes(requiredRole);
    }
    if (typeof roles === 'string') {
      return roles === requiredRole;
    }
    return false;
  }

  return Boolean(user.sub);
}

export async function requireAdmin(
  cookies: AstroCookies,
  request: Request,
): Promise<SessionUser> {
  const user = await getSessionUser(cookies, request);
  if (!isAdminUser(user)) {
    throw new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  return user;
}