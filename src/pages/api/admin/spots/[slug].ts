import type { APIRoute } from 'astro';
import { spots } from '../../../../data/spots';
import { requireAdmin } from '../../../../lib/auth/session';
import { getSpotImagesForAdmin } from '../../../../lib/media/adminImages';
import { buildMediaImagesFromSave, parseSavePayload } from '../../../../lib/media/savePayload';
import { writeSpotsSection } from '../../../../lib/spots/manifest';

export const prerender = false;

function spotOr404(slug: string) {
  return spots.find((s) => s.slug === slug);
}

export const GET: APIRoute = async ({ params, cookies, request }) => {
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

  const images = await getSpotImagesForAdmin(slug);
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

  const slug = params.slug ?? '';
  if (!spotOr404(slug)) {
    return new Response(JSON.stringify({ error: 'Invalid spot' }), {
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
    const images = await buildMediaImagesFromSave(rows, formData, `spots/${slug}`);
    await writeSpotsSection(slug, images);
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