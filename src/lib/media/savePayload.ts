import { put } from '@vercel/blob';
import type { MediaImage } from './types';
import { withDisplayNames } from './displayName';
import { MAX_FILES_PER_REQUEST, safeFileName, validateImageFile } from './upload';

export type SavePayloadRow = {
  key: string;
  url?: string;
  displayName?: string;
  caption?: string;
};

function trimOptional(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

export function parseSavePayload(raw: unknown): SavePayloadRow[] {
  if (!Array.isArray(raw)) {
    throw new Error('Invalid payload');
  }
  return raw.map((row) => {
    if (!row || typeof row !== 'object') {
      throw new Error('Invalid payload row');
    }
    const r = row as Record<string, unknown>;
    const key = String(r.key ?? '');
    if (!key) throw new Error('Each row requires a key');
    return {
      key,
      url: typeof r.url === 'string' && r.url ? r.url : undefined,
      displayName: typeof r.displayName === 'string' ? r.displayName : undefined,
      caption: typeof r.caption === 'string' ? r.caption : undefined,
    };
  });
}

export async function buildMediaImagesFromSave(
  rows: SavePayloadRow[],
  formData: FormData,
  blobPathPrefix: string,
): Promise<MediaImage[]> {
  const token = import.meta.env.BLOB_READ_WRITE_TOKEN;
  if (!token) {
    throw new Error('Blob storage is not configured');
  }

  const newFileRows = rows.filter((row) => !row.url);
  if (newFileRows.length > MAX_FILES_PER_REQUEST) {
    throw new Error(`At most ${MAX_FILES_PER_REQUEST} new files per save`);
  }

  const images: MediaImage[] = [];

  for (const row of rows) {
    const caption = trimOptional(row.caption);
    const displayNameInput = trimOptional(row.displayName);

    if (row.url) {
      images.push({
        url: row.url,
        ...(caption ? { caption } : {}),
        ...(displayNameInput ? { displayName: displayNameInput } : {}),
      });
      continue;
    }

    const file = formData.get(`file:${row.key}`);
    if (!(file instanceof File)) {
      throw new Error(`Missing file for new row ${row.key}`);
    }
    const validationError = validateImageFile(file);
    if (validationError) {
      throw new Error(validationError);
    }

    const pathname = `${blobPathPrefix}/${Date.now()}-${safeFileName(file.name)}`;
    const blob = await put(pathname, file, {
      access: 'public',
      token,
      contentType: file.type,
    });

    images.push({
      url: blob.url,
      displayName: displayNameInput || safeFileName(file.name),
      ...(caption ? { caption } : {}),
    });
  }

  return withDisplayNames(images);
}