import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { MediaImage } from '../../lib/media/types';
import { displayNameFromUrl } from '../../lib/media/displayName';

type MediaKind = 'gallery' | 'spot';

type MediaRow = {
  key: string;
  url?: string;
  file?: File;
  displayName: string;
  caption: string;
};

type Props = {
  kind: MediaKind;
  id: string;
};

function newKey(): string {
  return `row-${crypto.randomUUID()}`;
}

function imagesToRows(images: MediaImage[]): MediaRow[] {
  return images.map((img) => ({
    key: newKey(),
    url: img.url,
    displayName: img.displayName ?? displayNameFromUrl(img.url),
    caption: img.caption ?? '',
  }));
}

export default function MediaEditor({ kind, id }: Props) {
  const apiBase = kind === 'gallery' ? `/api/admin/gallery/${id}` : `/api/admin/spots/${id}`;

  const [rows, setRows] = useState<MediaRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const previewUrls = useMemo(() => {
    const map = new Map<string, string>();
    for (const row of rows) {
      if (row.file) {
        map.set(row.key, URL.createObjectURL(row.file));
      } else if (row.url) {
        map.set(row.key, row.url);
      }
    }
    return map;
  }, [rows]);

  useEffect(() => {
    return () => {
      for (const [key, url] of previewUrls) {
        const row = rows.find((r) => r.key === key);
        if (row?.file) URL.revokeObjectURL(url);
      }
    };
  }, [previewUrls, rows]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(apiBase, { credentials: 'same-origin' });
        const data = (await res.json()) as { images?: MediaImage[]; error?: string };
        if (!res.ok) {
          if (!cancelled) setError(data.error ?? 'Failed to load photos');
          return;
        }
        if (!cancelled) setRows(imagesToRows(data.images ?? []));
      } catch {
        if (!cancelled) setError('Failed to load photos');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [apiBase]);

  function updateRow(key: string, patch: Partial<MediaRow>) {
    setRows((prev) => prev.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  }

  function removeRow(key: string) {
    setRows((prev) => prev.filter((row) => row.key !== key));
  }

  function onAddFiles(fileList: FileList | null) {
    if (!fileList?.length) return;
    const added = Array.from(fileList).map((file) => ({
      key: newKey(),
      file,
      displayName: file.name,
      caption: '',
    }));
    setRows((prev) => [...prev, ...added]);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSaving(true);

    const payload = rows.map((row) => ({
      key: row.key,
      url: row.url,
      displayName: row.displayName,
      caption: row.caption,
    }));

    const formData = new FormData();
    formData.set('payload', JSON.stringify(payload));
    for (const row of rows) {
      if (row.file) {
        formData.set(`file:${row.key}`, row.file);
      }
    }

    try {
      const res = await fetch(apiBase, {
        method: 'POST',
        body: formData,
        credentials: 'same-origin',
      });
      const data = (await res.json()) as { images?: MediaImage[]; error?: string };
      if (!res.ok) {
        setError(data.error ?? 'Save failed');
        return;
      }
      setRows(imagesToRows(data.images ?? []));
      setSuccess('Changes saved.');
    } catch {
      setError('Save failed');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p className="media-editor-status">Loading photos…</p>;
  }

  return (
    <form className="media-editor" onSubmit={onSubmit}>
      {rows.length === 0 && <p className="media-editor-empty">No photos yet. Add images below.</p>}

      <ul className="media-editor-list">
        {rows.map((row) => {
          const thumb = previewUrls.get(row.key);
          return (
            <li key={row.key} className="media-editor-row">
              <div className="media-editor-thumb">
                {thumb ? (
                  <img src={thumb} alt="" />
                ) : (
                  <span className="media-editor-thumb-placeholder">—</span>
                )}
              </div>
              <label className="media-editor-field">
                <span>Filename</span>
                <input
                  type="text"
                  value={row.displayName}
                  disabled={saving}
                  onChange={(e) => updateRow(row.key, { displayName: e.target.value })}
                />
              </label>
              <label className="media-editor-field">
                <span>Caption (optional)</span>
                <input
                  type="text"
                  value={row.caption}
                  disabled={saving}
                  onChange={(e) => updateRow(row.key, { caption: e.target.value })}
                  placeholder="Description"
                />
              </label>
              <button
                type="button"
                className="media-editor-remove"
                disabled={saving}
                onClick={() => removeRow(row.key)}
              >
                Remove
              </button>
            </li>
          );
        })}
      </ul>

      <label className="media-editor-add">
        <span>Add images</span>
        <input
          type="file"
          accept="image/*"
          multiple
          disabled={saving}
          onChange={(e) => {
            onAddFiles(e.target.files);
            e.target.value = '';
          }}
        />
      </label>

      {error && <p className="media-editor-error">{error}</p>}
      {success && <p className="media-editor-success">{success}</p>}

      <button className="media-editor-submit" type="submit" disabled={saving}>
        {saving ? 'Saving…' : 'Submit changes'}
      </button>

      <style>{`
        .media-editor {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        .media-editor-status,
        .media-editor-empty {
          margin: 0;
          color: #64736d;
        }
        .media-editor-list {
          list-style: none;
          margin: 0;
          padding: 0;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .media-editor-row {
          display: grid;
          grid-template-columns: 88px 1fr 1fr auto;
          gap: 12px;
          align-items: end;
          padding: 12px;
          border: 1px solid #e3e9e5;
          border-radius: 10px;
          background: #fafcfb;
        }
        @media (max-width: 720px) {
          .media-editor-row {
            grid-template-columns: 1fr;
          }
        }
        .media-editor-thumb {
          width: 88px;
          height: 88px;
          border-radius: 8px;
          overflow: hidden;
          background: #eef3f0;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .media-editor-thumb img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .media-editor-thumb-placeholder {
          color: #94a39d;
          font-size: 1.25rem;
        }
        .media-editor-field {
          display: flex;
          flex-direction: column;
          gap: 6px;
          font-size: 0.85rem;
        }
        .media-editor-field span {
          font-weight: 600;
          color: #315d4a;
        }
        .media-editor-field input {
          padding: 10px 12px;
          border-radius: 8px;
          border: 1px solid #d0dcd6;
          font-size: 0.95rem;
        }
        .media-editor-remove {
          padding: 10px 14px;
          border-radius: 8px;
          border: 1px solid #e3e9e5;
          background: #fff;
          color: #991b1b;
          font-weight: 600;
          cursor: pointer;
        }
        .media-editor-remove:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .media-editor-add {
          display: flex;
          flex-direction: column;
          gap: 8px;
          font-size: 0.9rem;
          font-weight: 600;
          color: #315d4a;
        }
        .media-editor-error {
          margin: 0;
          padding: 12px;
          border-radius: 8px;
          background: #fef2f2;
          color: #991b1b;
        }
        .media-editor-success {
          margin: 0;
          padding: 12px;
          border-radius: 8px;
          background: #f0fdf4;
          color: #166534;
          font-weight: 600;
        }
        .media-editor-submit {
          align-self: flex-start;
          padding: 12px 24px;
          border: none;
          border-radius: 10px;
          background: #315d4a;
          color: #fff;
          font-weight: 600;
          font-size: 1rem;
          cursor: pointer;
        }
        .media-editor-submit:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
      `}</style>
    </form>
  );
}