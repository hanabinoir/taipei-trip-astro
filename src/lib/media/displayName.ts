import type { MediaImage } from './types';

/** Admin editor: drop blob timestamp prefix and file extension from a label. */
export function normalizeDisplayName(raw: string): string {
  let name = raw.trim();
  if (!name) return '';
  name = name.replace(/^\d{10,}-/, '');
  const lastDot = name.lastIndexOf('.');
  if (lastDot > 0) {
    name = name.slice(0, lastDot);
  }
  return name;
}

export function displayNameForEditor(image: {
  url: string;
  displayName?: string;
}): string {
  const fromMeta = image.displayName?.trim();
  const source = fromMeta || displayNameFromUrl(image.url);
  return normalizeDisplayName(source);
}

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