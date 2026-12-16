import type { APIRoute } from 'astro';
import { createClient } from '../../lib/supabase';

export const prerender = false;

function redirectWithHeaders(headers: Headers, location: string): Response {
  headers.set('Location', location);
  return new Response(null, { status: 302, headers });
}

export const GET: APIRoute = async ({ cookies, request }) => {
  const headers = new Headers();
  const supabase = createClient({ request, cookies, responseHeaders: headers });
  await supabase.auth.signOut();
  return redirectWithHeaders(headers, '/admin/login');
};