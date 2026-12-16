import type { APIRoute } from 'astro';
import { spots } from '../../../../../data/spots';
import { requireAdmin } from '../../../../../lib/auth/session';
import { migrateSpotExternalImages } from '../../../../../lib/media/migrateExternalImages';

export const prerender = false;

function spotOr404(slug: string) {
  return spots.find((s) => s.slug === slug);
}

export const POST: APIRoute = async ({ params, cookies, request }) => {
  try {
    await requireAdmin(cookies, request);
  } catch (response) {
    if (response instanceof Response) return response;
    throw response;
  }

  const slug = params.slug ?? '';
  if (!spotOr404(slug)) {
    return new Response(JSON.stringify({ error: 'Invalid spot' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const result = await migrateSpotExternalImages(slug);
    const status = result.errors.length > 0 ? 207 : 200;
    return new Response(
      JSON.stringify({
        migrated: result.migrated,
        skipped: result.skipped,
        errors: result.errors,
        images: result.images,
      }),
      { status, headers: { 'Content-Type': 'application/json' } },
    );
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Migrate failed';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};