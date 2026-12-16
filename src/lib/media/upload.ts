export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_FILES_PER_REQUEST = 20;
export const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
]);

export function safeFileName(name: string): string {
  const base = name.replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 120);
  return base || 'image';
}

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return `Unsupported type: ${file.type}`;
  }
  if (file.size > MAX_FILE_BYTES) {
    return `File too large: ${file.name}`;
  }
  return null;
}