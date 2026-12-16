import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
} from 'react';
import type { MediaImage } from '../../lib/media/types';
import {
  displayNameForEditor,
  displayNameFromUrl,
  normalizeDisplayName,
} from '../../lib/media/displayName';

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
    displayName: displayNameForEditor(img),
    caption: img.caption ?? '',
  }));
}

function storedFileName(row: MediaRow): string {
  if (row.file) return row.file.name;
  if (row.url) return displayNameFromUrl(row.url);
  return '—';
}

export default function MediaEditor({ kind, id }: Props) {
  const apiBase = kind === 'gallery' ? `/api/admin/gallery/${id}` : `/api/admin/spots/${id}`;

  const [rows, setRows] = useState<MediaRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [addDragActive, setAddDragActive] = useState(false);
  const addInputId = useId();
  const addDragDepth = useRef(0);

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

  function addFilesFromList(fileList: FileList | null) {
    if (saving || !fileList?.length) return;
    const images = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (images.length === 0) return;
    const added = images.map((file) => ({
      key: newKey(),
      file,
      displayName: normalizeDisplayName(file.name),
      caption: '',
    }));
    setRows((prev) => [...prev, ...added]);
  }

  function onAddDragEnter(e: DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (saving) return;
    addDragDepth.current += 1;
    setAddDragActive(true);
  }

  function onAddDragOver(e: DragEvent) {
    e.preventDefault();
    e.stopPropagation();
  }

  function onAddDragLeave(e: DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    addDragDepth.current -= 1;
    if (addDragDepth.current <= 0) {
      addDragDepth.current = 0;
      setAddDragActive(false);
    }
  }

  function onAddDrop(e: DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    addDragDepth.current = 0;
    setAddDragActive(false);
    addFilesFromList(e.dataTransfer.files);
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
              <div className="media-editor-fields">
                <label className="media-editor-field">
                  <span className="media-editor-field-label" title={storedFileName(row)}>
                    {storedFileName(row)}
                  </span>
                  <input
                    type="text"
                    placeholder="Display name"
                    value={row.displayName}
                    aria-label="Display name"
                    disabled={saving}
                    onChange={(e) => updateRow(row.key, { displayName: e.target.value })}
                  />
                </label>
                <label className="media-editor-field">
                  <span className="visually-hidden">Caption</span>
                  <input
                    type="text"
                    placeholder="Caption (optional)"
                    value={row.caption}
                    disabled={saving}
                    onChange={(e) => updateRow(row.key, { caption: e.target.value })}
                  />
                </label>
              </div>
              <button
                type="button"
                className="media-editor-remove"
                disabled={saving}
                aria-label="Remove photo"
                onClick={() => removeRow(row.key)}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M3 6h18" />
                  <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                  <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                  <line x1="10" x2="10" y1="11" y2="17" />
                  <line x1="14" x2="14" y1="11" y2="17" />
                </svg>
              </button>
            </li>
          );
        })}
      </ul>

      <label
        className={
          addDragActive
            ? 'media-editor-dropzone media-editor-dropzone-active'
            : 'media-editor-dropzone'
        }
        htmlFor={addInputId}
        onDragEnter={onAddDragEnter}
        onDragOver={onAddDragOver}
        onDragLeave={onAddDragLeave}
        onDrop={onAddDrop}
        aria-label="Add photos"
      >
        <span className="media-editor-dropzone-text">Drag or click to add photos</span>
        <input
          id={addInputId}
          className="visually-hidden"
          type="file"
          accept="image/*"
          multiple
          disabled={saving}
          onChange={(e) => {
            addFilesFromList(e.target.files);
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
          grid-template-columns: 88px 1fr auto;
          gap: 12px;
          align-items: center;
          padding: 12px;
          border: 1px solid #e3e9e5;
          border-radius: 10px;
          background: #fafcfb;
        }
        @media (max-width: 720px) {
          .media-editor-row {
            grid-template-columns: 88px 1fr auto;
          }
        }
        .media-editor-fields {
          display: flex;
          flex-direction: column;
          gap: 8px;
          min-width: 0;
        }
        .visually-hidden {
          position: absolute;
          width: 1px;
          height: 1px;
          padding: 0;
          margin: -1px;
          overflow: hidden;
          clip: rect(0, 0, 0, 0);
          white-space: nowrap;
          border: 0;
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
        .media-editor-field-label {
          font-weight: 600;
          color: #315d4a;
          font-size: 0.8rem;
          word-break: break-all;
          line-height: 1.35;
        }
        .media-editor-field input {
          width: 100%;
          box-sizing: border-box;
          padding: 10px 12px;
          border-radius: 8px;
          border: 1px solid #d0dcd6;
          font-size: 0.95rem;
        }
        .media-editor-remove {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 40px;
          height: 40px;
          padding: 0;
          border-radius: 8px;
          border: 1px solid #e3e9e5;
          background: #fff;
          color: #991b1b;
          cursor: pointer;
          flex-shrink: 0;
          transition: background 150ms ease, border-color 150ms ease;
        }
        .media-editor-remove:hover:not(:disabled) {
          background: #fef2f2;
          border-color: #fecaca;
        }
        .media-editor-remove:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .media-editor-dropzone {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 28px 20px;
          border: 2px dashed #d0dcd6;
          border-radius: 12px;
          background: #fafcfb;
          cursor: pointer;
          transition: border-color 150ms ease, background 150ms ease;
        }
        .media-editor-dropzone:hover {
          border-color: #94a39d;
          background: #eef3f0;
        }
        .media-editor-dropzone-active {
          border-color: #315d4a;
          background: #e8f0eb;
        }
        .media-editor-dropzone:has(input:disabled) {
          opacity: 0.6;
          pointer-events: none;
          cursor: not-allowed;
        }
        .media-editor-dropzone-text {
          font-size: 0.95rem;
          font-weight: 600;
          color: #315d4a;
          text-align: center;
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