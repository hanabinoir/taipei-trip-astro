import type { APIRoute } from 'astro';
import { sectionsList } from '../../../../data/gallery';
import { requireAdmin } from '../../../../lib/auth/session';
import { getGalleryImagesForAdmin } from '../../../../lib/media/adminImages';
import { buildMediaImagesFromSave, parseSavePayload } from '../../../../lib/media/savePayload';
import { writeGallerySection } from '../../../../lib/gallery/manifest';

export const prerender = false;

function sectionOr404(sectionId: string) {
  return sectionsList.find((s) => s.id === sectionId);
}

export const GET: APIRoute = async ({ params, cookies, request }) => {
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

  const images = await getGalleryImagesForAdmin(sectionId);
  return new Response(JSON.stringify({ images }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};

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

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid form data' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const payloadRaw = formData.get('payload');
  if (typeof payloadRaw !== 'string') {
    return new Response(JSON.stringify({ error: 'Missing payload' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let rows;
  try {
    rows = parseSavePayload(JSON.parse(payloadRaw));
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Invalid payload';
    return new Response(JSON.stringify({ error: message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const images = await buildMediaImagesFromSave(rows, formData, `gallery/${sectionId}`);
    await writeGallerySection(sectionId, images);
    return new Response(JSON.stringify({ images }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Save failed';
    return new Response(JSON.stringify({ error: message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};