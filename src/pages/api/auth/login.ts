import type { APIRoute } from 'astro';

export const prerender = false;

export const GET: APIRoute = async ({ redirect, url }) => {
  const target = new URL('/auth/login', url.origin);
  target.search = url.search;
  return redirect(target.pathname + target.search);
};