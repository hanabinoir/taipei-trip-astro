import type { APIRoute } from 'astro';
import { getSessionUser, isAdminUser } from '../../lib/auth/session';

export const prerender = false;

export const GET: APIRoute = async ({ cookies, request }) => {
  const user = await getSessionUser(cookies, request);
  if (!user || !isAdminUser(user)) {
    return new Response(JSON.stringify({ user: null }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  return new Response(JSON.stringify({ user }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};