import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import { Load, useAction, useCan, useGet } from './ui';

export interface MediaItem {
  id: string;
  baseName: string;
  originalName: string;
  widths: number[];
  width: number;
  height: number;
  altEn: string;
  altPt: string;
  credit: string;
  license: string;
  sourceUrl: string;
  captionEn: string;
  captionPt: string;
  category: string;
}

export const thumb = (m: MediaItem) => `/uploads/${m.baseName}-${m.widths[0]}.webp`;

export function UploadForm() {
  const upload = useAction((body: FormData) => api('/admin/media', { method: 'POST', body }), 'Image uploaded');
  return (
    <form
      className="panel grid gap-3 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const data = new FormData(form);
        /* Text fields go before the file so the server receives them with it. */
        upload.mutate(data, { onSuccess: () => form.reset() });
      }}
    >
      <label className="sm:col-span-2"><span className="label">Image (JPEG, PNG, WebP or AVIF, up to 10 MB)</span>
        <input className="field" type="file" name="file" accept="image/jpeg,image/png,image/webp,image/avif" required />
      </label>
      <label><span className="label">Alt text (English): describe the picture</span><input className="field" name="altEn" maxLength={250} /></label>
      <label><span className="label">Alt text (Portuguese)</span><input className="field" name="altPt" maxLength={250} /></label>
      <label><span className="label">Credit / photographer</span><input className="field" name="credit" maxLength={250} /></label>
      <label><span className="label">Licence</span><input className="field" name="license" maxLength={120} /></label>
      <label><span className="label">Caption (English, optional)</span><input className="field" name="captionEn" maxLength={300} /></label>
      <label><span className="label">Caption (Portuguese, optional)</span><input className="field" name="captionPt" maxLength={300} /></label>
      <label><span className="label">Category</span><input className="field" name="category" maxLength={60} placeholder="for example seafood" /></label>
      <div className="sm:col-span-2"><button className="btn btn-primary" disabled={upload.isPending}>{upload.isPending ? 'Uploading…' : 'Upload'}</button></div>
    </form>
  );
}

export function MediaField({ value, onChange, label }: { value: string; onChange: (id: string) => void; label: string }) {
  const [open, setOpen] = useState(false);
  const can = useCan();
  const ref = useRef<HTMLDialogElement>(null);
  const media = useGet<MediaItem[]>('/admin/media', open || Boolean(value));
  const selected = media.data?.find((m) => m.id === value);

  useEffect(() => {
    if (open) ref.current?.showModal();
  }, [open]);

  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex flex-wrap items-center gap-3">
        {selected ? <img src={thumb(selected)} alt={selected.altEn} className="h-16 w-24 object-cover" /> : <span className="text-sm text-slate-600">{value ? 'Selected' : 'None'}</span>}
        <button type="button" className="btn btn-outline btn-sm" onClick={() => setOpen(true)}>Choose</button>
        {value && <button type="button" className="btn btn-outline btn-sm" onClick={() => onChange('')}>Remove</button>}
      </div>
      {open && (
        <dialog ref={ref} onClose={() => setOpen(false)} className="m-auto max-h-[85vh] w-[min(60rem,95vw)] rounded-sm p-5 backdrop:bg-black/50" aria-label="Media library">
          <div className="mb-4 flex justify-between">
            <h2 className="text-xl">Media library</h2>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => ref.current?.close()}>Close</button>
          </div>
          {/* The dialog may sit inside the editor form, so uploading is offered in its own dialog-safe area. */}
          {can('media.manage') && <p className="mb-3 text-sm">Upload new images on the <a className="link" href="/admin/media" target="_blank" rel="noreferrer">Media page</a>, then <button type="button" className="link cursor-pointer" onClick={() => void media.refetch()}>refresh</button>.</p>}
          <Load query={media}>
            {(items) => (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {items.map((m) => (
                  <li key={m.id}>
                    <button type="button" className="w-full cursor-pointer border-2 border-transparent hover:border-green-800" onClick={() => { onChange(m.id); ref.current?.close(); }}>
                      <img src={thumb(m)} alt={m.altEn || m.originalName} className="h-28 w-full object-cover" loading="lazy" />
                      <span className="block truncate text-xs">{m.originalName}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Load>
        </dialog>
      )}
    </div>
  );
}
