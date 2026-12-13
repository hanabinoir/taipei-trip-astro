import type { APIRoute } from 'astro';

export const prerender = false;

/** @deprecated Use /auth/callback in Auth0 Allowed Callback URLs */
export const GET: APIRoute = async ({ redirect, url }) => {
  const target = new URL('/auth/callback', url.origin);
  target.search = url.search;
  return redirect(target.pathname + target.search);
};