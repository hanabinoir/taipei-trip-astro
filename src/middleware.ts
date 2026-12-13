import { defineMiddleware } from 'astro:middleware';
import { getSessionUser, isAdminUser } from './lib/auth/session';

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;

  if (
    /^\/auth\/(login|callback|logout|me)\/?$/.test(pathname) ||
    /^\/api\/auth\/(login|callback|logout|me)\/?$/.test(pathname)
  ) {
    return next();
  }

  const needsAdmin =
    (pathname.startsWith('/admin') && pathname !== '/admin/login') ||
    pathname.startsWith('/api/admin');

  if (!needsAdmin) {
    return next();
  }

  const user = await getSessionUser(context.cookies, context.request);

  if (!isAdminUser(user)) {
    if (pathname.startsWith('/api/')) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const returnTo = encodeURIComponent(pathname + context.url.search);
    return context.redirect(`/admin/login?returnTo=${returnTo}`);
  }

  context.locals.user = user;
  return next();
});