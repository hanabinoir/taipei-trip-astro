import { defineMiddleware } from 'astro:middleware';
import {
  adminDeniedStatus,
  getSessionUser,
  isAdminUser,
} from './lib/auth/session';

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;

  if (
    /^\/auth\/(login|callback|logout|me|set-password)\/?$/.test(pathname) ||
    /^\/api\/auth\/(login|callback|logout|me)\/?$/.test(pathname)
  ) {
    return next();
  }

  const needsAdmin =
    (pathname.startsWith('/admin') &&
      pathname !== '/admin/login' &&
      pathname !== '/admin/set-password') ||
    pathname.startsWith('/api/admin');

  if (!needsAdmin) {
    return next();
  }

  const user = await getSessionUser(context.cookies, context.request);

  if (!isAdminUser(user)) {
    if (pathname.startsWith('/api/')) {
      const status = adminDeniedStatus(user);
      const error = status === 403 ? 'Forbidden' : 'Unauthorized';
      return new Response(JSON.stringify({ error }), {
        status,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const params = new URLSearchParams();
    if (user) {
      params.set('error', 'forbidden');
    } else {
      params.set('returnTo', pathname + context.url.search);
    }
    return context.redirect(`/admin/login?${params.toString()}`);
  }

  context.locals.user = user;
  return next();
});