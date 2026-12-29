import { useEffect, useRef } from 'react';

interface BananaSizeGuideProps {
  isOpen: boolean;
  onClose: () => void;
}

export function BananaSizeGuide({ isOpen, onClose }: BananaSizeGuideProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (isOpen && dialog && !dialog.open) dialog.showModal();
  }, [isOpen]);

  return (
    <dialog ref={dialogRef} className="size-guide" aria-labelledby="banana-guide-title"
      onClose={onClose} onClick={event => {
        const dialog = event.currentTarget;
        if (event.target !== dialog) return;
        const bounds = dialog.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
      }}>
      <header>
        <h2 id="banana-guide-title">Banana Size Guide</h2>
        <button className="remove-ingredient" autoFocus type="button" aria-label="Close banana size guide"
          onClick={() => dialogRef.current?.close()}>×</button>
      </header>
      <dl className="information">
        <div><dt>Small banana</dt><dd>80–100 g</dd></div>
        <div><dt>Medium banana</dt><dd>120 g (default)</dd></div>
        <div><dt>Large banana</dt><dd>140–160 g</dd></div>
        <div><dt>Extra large banana</dt><dd>180 g+</dd></div>
      </dl>
      <p className="tip">Use the peeled weight. If you don’t have scales, count each medium banana as about 120 g. The cup estimate is for mashed bananas.</p>
      <form method="dialog"><button className="button" type="submit">Got it!</button></form>
    </dialog>
  );
}
