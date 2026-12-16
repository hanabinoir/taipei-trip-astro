import { put } from '@vercel/blob';
import type { MediaImage } from './types';
import { displayNameFromUrl, withDisplayNames } from './displayName';
import { ALLOWED_IMAGE_TYPES, MAX_FILE_BYTES, safeFileName } from './upload';
import { getGalleryImagesForAdmin, getSpotImagesForAdmin } from './adminImages';
import { writeGallerySection } from '../gallery/manifest';
import { writeSpotsSection } from '../spots/manifest';

export type MigrateResult = {
  images: MediaImage[];
  migrated: number;
  skipped: number;
  errors: string[];
};

export function isBlobHostedUrl(url: string): boolean {
  try {
    const { hostname } = new URL(url);
    return hostname.endsWith('.blob.vercel-storage.com');
  } catch {
    return false;
  }
}

function assertFetchableUrl(url: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`Invalid URL: ${url}`);
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`Unsupported protocol: ${parsed.protocol}`);
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '::1' ||
    host.endsWith('.localhost') ||
    host.startsWith('10.') ||
    host.startsWith('192.168.') ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host)
  ) {
    throw new Error(`Blocked host: ${host}`);
  }
  return parsed;
}

async function downloadImage(
  url: string,
): Promise<{ body: ArrayBuffer; contentType: string }> {
  assertFetchableUrl(url);
  const res = await fetch(url, {
    redirect: 'follow',
    headers: { Accept: 'image/*' },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const contentType = res.headers.get('content-type')?.split(';')[0]?.trim() ?? '';
  if (!contentType || !ALLOWED_IMAGE_TYPES.has(contentType)) {
    throw new Error(`Unsupported content-type: ${contentType || 'unknown'}`);
  }
  const body = await res.arrayBuffer();
  if (body.byteLength > MAX_FILE_BYTES) {
    throw new Error(`File too large (${body.byteLength} bytes)`);
  }
  if (body.byteLength === 0) {
    throw new Error('Empty response');
  }
  return { body, contentType };
}

export async function migrateExternalImagesToBlob(
  images: MediaImage[],
  blobPathPrefix: string,
): Promise<MigrateResult> {
  const token = import.meta.env.BLOB_READ_WRITE_TOKEN;
  if (!token) {
    throw new Error('Blob storage is not configured');
  }

  const next: MediaImage[] = [];
  let migrated = 0;
  let skipped = 0;
  const errors: string[] = [];

  for (const image of images) {
    if (isBlobHostedUrl(image.url)) {
      next.push(image);
      skipped += 1;
      continue;
    }

    try {
      const { body, contentType } = await downloadImage(image.url);
      const urlBase = displayNameFromUrl(image.url);
      const pathname = `${blobPathPrefix}/${Date.now()}-${safeFileName(urlBase)}`;
      const blob = await put(pathname, body, {
        access: 'public',
        token,
        contentType,
      });
      next.push({
        url: blob.url,
        ...(image.caption ? { caption: image.caption } : {}),
        ...(image.displayName ? { displayName: image.displayName } : {}),
      });
      migrated += 1;
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Migrate failed';
      errors.push(`${image.url}: ${message}`);
      next.push(image);
    }
  }

  return {
    images: withDisplayNames(next),
    migrated,
    skipped,
    errors,
  };
}

export async function migrateGallerySectionExternalImages(sectionId: string): Promise<MigrateResult> {
  const images = await getGalleryImagesForAdmin(sectionId);
  const result = await migrateExternalImagesToBlob(images, `gallery/${sectionId}`);
  await writeGallerySection(sectionId, result.images);
  return result;
}

export async function migrateSpotExternalImages(slug: string): Promise<MigrateResult> {
  const images = await getSpotImagesForAdmin(slug);
  const result = await migrateExternalImagesToBlob(images, `spots/${slug}`);
  await writeSpotsSection(slug, result.images);
  return result;
}