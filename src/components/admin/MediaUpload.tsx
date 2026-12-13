import { useState, type FormEvent } from 'react';
import { sectionsList } from '../../data/gallery';

type UploadedFile = {
  url: string;
  caption?: string;
  pathname: string;
};

export default function MediaUpload() {
  const [sectionId, setSectionId] = useState(sectionsList[0]?.id ?? '');
  const [caption, setCaption] = useState('');
  const [files, setFiles] = useState<FileList | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploaded, setUploaded] = useState<UploadedFile[]>([]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setUploaded([]);

    if (!files || files.length === 0) {
      setError('Choose at least one image.');
      return;
    }

    const formData = new FormData();
    formData.set('sectionId', sectionId);
    if (caption.trim()) {
      formData.set('caption', caption.trim());
    }
    for (const file of Array.from(files)) {
      formData.append('files', file);
    }

    setUploading(true);
    try {
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        body: formData,
        credentials: 'same-origin',
      });
      const data = (await res.json()) as {
        error?: string;
        uploaded?: UploadedFile[];
      };
      if (!res.ok) {
        setError(data.error ?? 'Upload failed');
        return;
      }
      setUploaded(data.uploaded ?? []);
      setFiles(null);
      setCaption('');
      const input = document.getElementById('gallery-files') as HTMLInputElement | null;
      if (input) input.value = '';
    } catch {
      setError('Upload failed');
    } finally {
      setUploading(false);
    }
  }

  return (
    <form className="upload-form" onSubmit={onSubmit}>
      <label className="field">
        <span>Gallery section</span>
        <select
          value={sectionId}
          onChange={(e) => setSectionId(e.target.value)}
          disabled={uploading}
        >
          {sectionsList.map((section) => (
            <option key={section.id} value={section.id}>
              {section.label}
            </option>
          ))}
        </select>
      </label>

      <label className="field">
        <span>Caption (optional, applied to all files in this batch)</span>
        <input
          type="text"
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          disabled={uploading}
          placeholder="Photo description"
        />
      </label>

      <label className="field">
        <span>Images</span>
        <input
          id="gallery-files"
          type="file"
          accept="image/*"
          multiple
          disabled={uploading}
          onChange={(e) => setFiles(e.target.files)}
        />
      </label>

      {error && <p className="upload-error">{error}</p>}

      <button className="submit-btn" type="submit" disabled={uploading}>
        {uploading ? 'Uploading…' : 'Upload'}
      </button>

      {uploaded.length > 0 && (
        <div className="upload-results">
          <p className="upload-success">Uploaded {uploaded.length} image(s)</p>
          <ul>
            {uploaded.map((item) => (
              <li key={item.pathname}>
                <a href={item.url} target="_blank" rel="noreferrer">
                  {item.pathname}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <style>{`
        .upload-form {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        .field {
          display: flex;
          flex-direction: column;
          gap: 8px;
          font-size: 0.9rem;
        }
        .field span {
          font-weight: 600;
          color: #315d4a;
        }
        .field select,
        .field input[type='text'],
        .field input[type='file'] {
          padding: 10px 12px;
          border-radius: 8px;
          border: 1px solid #d0dcd6;
          font-size: 1rem;
        }
        .upload-error {
          margin: 0;
          padding: 12px;
          border-radius: 8px;
          background: #fef2f2;
          color: #991b1b;
        }
        .submit-btn {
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
        .submit-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .upload-results ul {
          margin: 8px 0 0;
          padding-left: 1.25rem;
        }
        .upload-success {
          margin: 0;
          color: #166534;
          font-weight: 600;
        }
      `}</style>
    </form>
  );
}