import { get, put } from '@vercel/blob';
import type { ImageData } from '../../data/gallery';

const MANIFEST_PATHNAME = 'gallery/manifest.json';

export type GalleryManifest = Record<string, ImageData[]>;

export async function readGalleryManifest(): Promise<GalleryManifest> {
  try {
    const result = await get(MANIFEST_PATHNAME, {
      access: 'public',
      token: import.meta.env.BLOB_READ_WRITE_TOKEN,
    });
    if (!result || result.statusCode !== 200 || !result.stream) {
      return {};
    }
    const text = await new Response(result.stream).text();
    const parsed = JSON.parse(text) as GalleryManifest;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export async function appendGalleryImages(
  sectionId: string,
  entries: ImageData[],
): Promise<GalleryManifest> {
  const token = import.meta.env.BLOB_READ_WRITE_TOKEN;
  if (!token) {
    throw new Error('BLOB_READ_WRITE_TOKEN is not configured');
  }

  const manifest = await readGalleryManifest();
  const existing = manifest[sectionId] ?? [];
  manifest[sectionId] = [...existing, ...entries];

  await put(MANIFEST_PATHNAME, JSON.stringify(manifest, null, 2), {
    access: 'public',
    allowOverwrite: true,
    token,
    contentType: 'application/json',
  });

  return manifest;
}