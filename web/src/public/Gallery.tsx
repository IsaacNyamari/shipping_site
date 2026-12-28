import type { ImageData } from '@eg/shared';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { useRef, useState, type KeyboardEvent } from 'react';
import { useSite } from './context';
import { Credit, Photo } from './ui';

/** Grid of photographs with a keyboard-accessible preview. The first picture is shown larger. */
export function Gallery({ images }: { images: ImageData[] }) {
  const { t } = useSite();
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const current = images[index] ?? images[0];
  if (!current) return null;

  const show = (i: number) => {
    setIndex(i);
    dialog.current?.showModal();
  };
  const step = (by: number) => setIndex((i) => (i + by + images.length) % images.length);
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  };
  /* Three columns only when the count fills them; otherwise two, with an odd first picture spanning both. */
  const three = images.length % 3 === 0;
  const feature = three || images.length % 2 === 1;

  return (
    <>
      <ul className={`grid auto-rows-[11rem] grid-cols-2 gap-3 md:auto-rows-[15rem] ${three ? 'md:grid-cols-3' : ''}`}>
        {images.map((image, i) => (
          <li key={image.src} className={feature && i === 0 ? 'col-span-2 row-span-2' : ''}>
            <button type="button" onClick={() => show(i)} className="group relative block h-full w-full cursor-zoom-in overflow-hidden bg-sand-200" aria-label={`${t('gallery.open')}: ${image.alt}`}>
              <Photo image={image} sizes={feature && i === 0 ? '(min-width: 768px) 66vw, 100vw' : '(min-width: 768px) 50vw, 50vw'} className="transition-transform duration-500 group-hover:scale-105" />
              <span className="absolute right-2 bottom-2 grid size-9 place-items-center bg-navy-950/70 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                <Expand size={17} aria-hidden />
              </span>
            </button>
          </li>
        ))}
      </ul>
      {/* Licences such as CC BY-SA need the credit on the page, not only in the preview. */}
      <p className="mt-2 flex flex-wrap gap-x-4 text-earth-600 empty:hidden">
        {images.map((image) => <Credit key={image.src} image={image} />)}
      </p>
      <dialog ref={dialog} onKeyDown={onKey} aria-label={current.alt} className="m-auto w-[min(72rem,100vw)] max-w-none bg-navy-950 p-3 text-white backdrop:bg-black/85">
        <div className="flex justify-end">
          <button type="button" onClick={() => dialog.current?.close()} className="grid size-11 cursor-pointer place-items-center" aria-label={t('gallery.close')}><X aria-hidden /></button>
        </div>
        <img src={current.srcSet.split(', ').at(-1)!.split(' ')[0]} alt={current.alt} width={current.width} height={current.height} className="mx-auto max-h-[70vh] w-auto max-w-full object-contain" />
        <div className="flex items-center justify-between gap-3 pt-3">
          <button type="button" onClick={() => step(-1)} className="grid size-11 cursor-pointer place-items-center" aria-label={t('gallery.previous')}><ChevronLeft aria-hidden /></button>
          <p className="text-center text-sm" aria-live="polite">
            {current.caption || current.alt} <Credit image={current} className="ml-2 opacity-80" />
          </p>
          <button type="button" onClick={() => step(1)} className="grid size-11 cursor-pointer place-items-center" aria-label={t('gallery.next')}><ChevronRight aria-hidden /></button>
        </div>
      </dialog>
    </>
  );
}
