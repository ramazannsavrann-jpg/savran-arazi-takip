import { useState, type ReactNode } from 'react';

export { dateOf, isoOf } from './date-iso';

/**
 * Web / iPhone (tarayıcı) sürümü: tarayıcının kendi takvimi (gizli <input type="date"> + showPicker).
 * Seçilince onPick hemen çağrılır.
 */
export function DatePick({
  value,
  max,
  onPick,
  children,
}: {
  value: string | null | undefined;
  max?: string;
  onPick: (iso: string) => void;
  children: (open: () => void) => ReactNode;
}) {
  const [el, setEl] = useState<HTMLInputElement | null>(null);
  const open = () => {
    if (!el) return;
    try {
      el.showPicker();
    } catch {
      el.focus();
      el.click();
    }
  };
  return (
    <>
      {children(open)}
      <input
        ref={setEl}
        type="date"
        aria-label="Takvim"
        max={max}
        value={value ?? ''}
        onChange={(e) => e.target.value && onPick(e.target.value)}
        style={{ position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none' }}
        tabIndex={-1}
      />
    </>
  );
}
