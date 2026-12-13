import type { APIRoute } from 'astro';
import { put } from '@vercel/blob';
import { sectionsList } from '../../../data/gallery';
import { appendGalleryImages } from '../../../lib/gallery/manifest';
import { requireAdmin } from '../../../lib/auth/session';

export const prerender = false;

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const MAX_FILES_PER_REQUEST = 20;
const ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
]);

function safeFileName(name: string): string {
  const base = name.replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 120);
  return base || 'image';
}

export const POST: APIRoute = async ({ cookies, request }) => {
  try {
    await requireAdmin(cookies, request);
  } catch (response) {
    if (response instanceof Response) return response;
    throw response;
  }

  const token = import.meta.env.BLOB_READ_WRITE_TOKEN;
  if (!token) {
    return new Response(JSON.stringify({ error: 'Blob storage is not configured' }), {
      status: 500,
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
  if (files.length > MAX_FILES_PER_REQUEST) {
    return new Response(
      JSON.stringify({ error: `At most ${MAX_FILES_PER_REQUEST} files per upload` }),
      { status: 400, headers: { 'Content-Type': 'application/json' } },
    );
  }

  const captionRaw = formData.get('caption');
  const batchCaption =
    typeof captionRaw === 'string' && captionRaw.trim() ? captionRaw.trim() : undefined;

  const uploaded: { url: string; caption?: string; pathname: string }[] = [];

  for (const file of files) {
    if (!ALLOWED_TYPES.has(file.type)) {
      return new Response(JSON.stringify({ error: `Unsupported type: ${file.type}` }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (file.size > MAX_FILE_BYTES) {
      return new Response(JSON.stringify({ error: `File too large: ${file.name}` }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const pathname = `gallery/${sectionId}/${Date.now()}-${safeFileName(file.name)}`;
    const blob = await put(pathname, file, {
      access: 'public',
      token,
      contentType: file.type,
    });

    uploaded.push({
      url: blob.url,
      pathname: blob.pathname,
      ...(batchCaption ? { caption: batchCaption } : {}),
    });
  }

  await appendGalleryImages(
    sectionId,
    uploaded.map(({ url, caption }) => ({ url, caption })),
  );

  return new Response(JSON.stringify({ uploaded }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};