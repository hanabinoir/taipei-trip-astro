import type { APIRoute } from 'astro';
import { sectionsList } from '../../../data/gallery';
import { appendGalleryImages } from '../../../lib/gallery/manifest';
import { requireAdmin } from '../../../lib/auth/session';
import { buildMediaImagesFromSave, parseSavePayload } from '../../../lib/media/savePayload';

export const prerender = false;

/** @deprecated Prefer POST /api/admin/gallery/[sectionId] */
export const POST: APIRoute = async ({ cookies, request }) => {
  try {
    await requireAdmin(cookies, request);
  } catch (response) {
    if (response instanceof Response) return response;
    throw response;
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

  const sectionId = String(formData.get('sectionId') ?? '');
  const section = sectionsList.find((s) => s.id === sectionId);
  if (!section) {
    return new Response(JSON.stringify({ error: 'Invalid gallery section' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const files = formData.getAll('files').filter((f): f is File => f instanceof File);
  if (files.length === 0) {
    return new Response(JSON.stringify({ error: 'No files provided' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const captionRaw = formData.get('caption');
  const batchCaption =
    typeof captionRaw === 'string' && captionRaw.trim() ? captionRaw.trim() : undefined;

  const rows = files.map((file, index) => ({
    key: `legacy-${index}`,
    displayName: file.name,
    caption: batchCaption,
  }));

  for (let i = 0; i < files.length; i++) {
    formData.set(`file:legacy-${i}`, files[i]!);
  }

  try {
    const parsed = parseSavePayload(rows);
    const images = await buildMediaImagesFromSave(parsed, formData, `gallery/${sectionId}`);
    await appendGalleryImages(sectionId, images);
    return new Response(
      JSON.stringify({
        uploaded: images.map((img) => ({
          url: img.url,
          caption: img.caption,
          pathname: img.url,
        })),
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Upload failed';
    return new Response(JSON.stringify({ error: message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};