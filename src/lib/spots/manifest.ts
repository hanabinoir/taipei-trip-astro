import { get, put } from '@vercel/blob';
import type { MediaImage } from '../media/types';

const MANIFEST_PATHNAME = 'spots/manifest.json';

export type SpotsManifest = Record<string, MediaImage[]>;

function blobToken(): string {
  const token = import.meta.env.BLOB_READ_WRITE_TOKEN;
  if (!token) {
    throw new Error('BLOB_READ_WRITE_TOKEN is not configured');
  }
  return token;
}

export async function readSpotsManifest(): Promise<SpotsManifest> {
  try {
    const result = await get(MANIFEST_PATHNAME, {
      access: 'public',
      token: import.meta.env.BLOB_READ_WRITE_TOKEN,
    });
    if (!result || result.statusCode !== 200 || !result.stream) {
      return {};
    }
    const text = await new Response(result.stream).text();
    const parsed = JSON.parse(text) as SpotsManifest;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

async function writeSpotsManifest(manifest: SpotsManifest): Promise<void> {
  await put(MANIFEST_PATHNAME, JSON.stringify(manifest, null, 2), {
    access: 'public',
    allowOverwrite: true,
    token: blobToken(),
    contentType: 'application/json',
  });
}

export async function writeSpotsSection(slug: string, images: MediaImage[]): Promise<SpotsManifest> {
  const manifest = await readSpotsManifest();
  manifest[slug] = images;
  await writeSpotsManifest(manifest);
  return manifest;
}

export function isSpotManaged(manifest: SpotsManifest, slug: string): boolean {
  return Object.prototype.hasOwnProperty.call(manifest, slug);
}