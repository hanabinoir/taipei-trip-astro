import type { AstroCookies } from 'astro';
import type { User } from '@supabase/supabase-js';
import { createClient } from '../supabase';

export type SessionUser = {
  id: string;
  email?: string;
  name?: string;
  app_metadata?: {
    roles?: string[];
    [key: string]: unknown;
  };
};

function mapUser(user: User): SessionUser {
  return {
    id: user.id,
    email: user.email,
    name:
      (typeof user.user_metadata?.full_name === 'string'
        ? user.user_metadata.full_name
        : undefined) ?? user.email,
    app_metadata: user.app_metadata,
  };
}

export async function getSessionUser(
  cookies: AstroCookies,
  request: Request,
  responseHeaders?: Headers,
): Promise<SessionUser | undefined> {
  try {
    const supabase = createClient({ request, cookies, responseHeaders });
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error || !user) return undefined;
    return mapUser(user);
  } catch {
    return undefined;
  }
}

function getUserRoles(user: SessionUser): string[] {
  const roles = user.app_metadata?.roles;
  if (Array.isArray(roles)) {
    return roles.filter((r): r is string => typeof r === 'string');
  }
  if (typeof roles === 'string') {
    return [roles];
  }
  return [];
}

function getRequiredAdminRole(): string {
  const fromMeta = import.meta.env.SUPABASE_ADMIN_ROLE;
  const fromProcess = import.meta.env.SSR ? process.env.SUPABASE_ADMIN_ROLE : undefined;
  const value = fromMeta ?? fromProcess;
  return typeof value === 'string' ? value.trim() : '';
}

export function isAdminUser(user: SessionUser | undefined): boolean {
  if (!user) return false;

  const requiredRole = getRequiredAdminRole();
  if (!requiredRole) {
    return false;
  }

  return getUserRoles(user).includes(requiredRole);
}

export function adminDeniedStatus(user: SessionUser | undefined): 401 | 403 {
  return user ? 403 : 401;
}

export async function requireAdmin(
  cookies: AstroCookies,
  request: Request,
): Promise<SessionUser> {
  const user = await getSessionUser(cookies, request);
  if (!isAdminUser(user)) {
    const status = adminDeniedStatus(user);
    throw new Response(JSON.stringify({ error: status === 403 ? 'Forbidden' : 'Unauthorized' }), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  return user;
}