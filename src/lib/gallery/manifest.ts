import { get, put } from '@vercel/blob';
import type { MediaImage } from '../media/types';

const MANIFEST_PATHNAME = 'gallery/manifest.json';

export type GalleryManifest = Record<string, MediaImage[]>;

function blobToken(): string {
  const token = import.meta.env.BLOB_READ_WRITE_TOKEN;
  if (!token) {
    throw new Error('BLOB_READ_WRITE_TOKEN is not configured');
  }
  return token;
}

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

async function writeGalleryManifest(manifest: GalleryManifest): Promise<void> {
  await put(MANIFEST_PATHNAME, JSON.stringify(manifest, null, 2), {
    access: 'public',
    allowOverwrite: true,
    token: blobToken(),
    contentType: 'application/json',
  });
}

export async function writeGallerySection(
  sectionId: string,
  images: MediaImage[],
): Promise<GalleryManifest> {
  const manifest = await readGalleryManifest();
  manifest[sectionId] = images;
  await writeGalleryManifest(manifest);
  return manifest;
}

/** @deprecated Use writeGallerySection after admin save */
export async function appendGalleryImages(
  sectionId: string,
  entries: MediaImage[],
): Promise<GalleryManifest> {
  const manifest = await readGalleryManifest();
  const existing = manifest[sectionId] ?? [];
  manifest[sectionId] = [...existing, ...entries];
  await writeGalleryManifest(manifest);
  return manifest;
}

export function isGallerySectionManaged(manifest: GalleryManifest, sectionId: string): boolean {
  return Object.prototype.hasOwnProperty.call(manifest, sectionId);
}