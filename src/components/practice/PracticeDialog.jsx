import { X } from 'lucide-react';
import { useLayoutEffect, useRef } from 'react';

export default function PracticeDialog({ title, onClose, children }) {
  const dialogRef = useRef(null);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const overflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="practice-dialog-title"
      onCancel={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-1.5rem)] max-w-lg overflow-y-auto overscroll-contain rounded-xl bg-white text-ink shadow-xl"
    >
      <div className="px-3 pb-4">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-2 bg-white py-1.5">
          <h2 id="practice-dialog-title" className="font-display text-lg font-black">{title}</h2>
          <button type="button" aria-label="Cerrar" className="grid size-11 shrink-0 place-items-center rounded-lg text-slate-600 hover:bg-slate-100" onClick={onClose}>
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
