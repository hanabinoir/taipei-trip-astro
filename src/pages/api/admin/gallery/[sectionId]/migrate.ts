import type { APIRoute } from 'astro';
import { sectionsList } from '../../../../../data/gallery';
import { requireAdmin } from '../../../../../lib/auth/session';
import { migrateGallerySectionExternalImages } from '../../../../../lib/media/migrateExternalImages';

export const prerender = false;

function sectionOr404(sectionId: string) {
  return sectionsList.find((s) => s.id === sectionId);
}

export const POST: APIRoute = async ({ params, cookies, request }) => {
  try {
    await requireAdmin(cookies, request);
  } catch (response) {
    if (response instanceof Response) return response;
    throw response;
  }

  const sectionId = params.sectionId ?? '';
  if (!sectionOr404(sectionId)) {
    return new Response(JSON.stringify({ error: 'Invalid gallery section' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const result = await migrateGallerySectionExternalImages(sectionId);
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