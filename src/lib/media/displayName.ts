import type { MediaImage } from './types';

export function displayNameFromUrl(url: string): string {
  try {
    const pathname = new URL(url).pathname;
    const base = pathname.split('/').pop() ?? url;
    return decodeURIComponent(base);
  } catch {
    const withoutQuery = url.split('?')[0] ?? url;
    const base = withoutQuery.split('/').pop() ?? url;
    return base;
  }
}

export function withDisplayNames(
  images: { url: string; caption?: string; displayName?: string }[],
): MediaImage[] {
  return images.map((img) => ({
    ...img,
    displayName: img.displayName?.trim() || displayNameFromUrl(img.url),
  }));
}