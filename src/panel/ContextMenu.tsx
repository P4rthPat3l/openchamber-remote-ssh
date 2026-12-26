import { moveListSelection, navigationKey } from '@openchamber/sdk/ui';
import { useEffect, useLayoutEffect, useRef } from 'react';

type MenuItem = { id: string; label: string; isDestructive?: boolean; disabledReason?: string; onPick: () => void };
/** `origin` gets the focus back. */
export type MenuAt = { x: number; y: number; origin: HTMLElement; items: MenuItem[] };

/** Where a menu opens for a button, or for a row by its keys. */
export const below = (origin: HTMLElement) => {
  const box = origin.getBoundingClientRect();
  return { x: box.left, y: box.bottom, origin };
};

/** It borrows the kit's popup classes, which only come with a menu button. */
export function ContextMenu({ testId, at, onClose }: { testId: string; at: MenuAt; onClose: () => void }) {
  const menu = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const element = menu.current;
    if (!element) return;
    element.style.left = `${Math.max(4, Math.min(at.x, window.innerWidth - element.offsetWidth - 4))}px`;
    element.style.top = `${Math.max(4, Math.min(at.y, window.innerHeight - element.offsetHeight - 4))}px`;
    element.querySelector('button')?.focus({ preventScroll: true });
  }, [at]);

  useEffect(() => {
    const closeOutside = (event: Event) => {
      if (event.target instanceof Node && menu.current?.contains(event.target)) return;
      onClose();
    };
    document.addEventListener('pointerdown', closeOutside, true);
    window.addEventListener('scroll', closeOutside, true);
    window.addEventListener('resize', onClose);
    window.addEventListener('blur', onClose);
    return () => {
      document.removeEventListener('pointerdown', closeOutside, true);
      window.removeEventListener('scroll', closeOutside, true);
      window.removeEventListener('resize', onClose);
      window.removeEventListener('blur', onClose);
    };
  }, [onClose]);

  const leave = () => {
    onClose();
    at.origin.focus({ preventScroll: true });
  };

  return (
    <div
      className="oc-sdk oc-sdk-popup context-menu"
      role="menu"
      data-testid={testId}
      ref={menu}
      onKeyDown={(event) => {
        if (event.key === 'Escape' || event.key === 'Tab') {
          event.preventDefault();
          return leave();
        }
        const step = navigationKey(event);
        if (!step) return;
        event.preventDefault();
        const current = document.activeElement instanceof HTMLElement ? (document.activeElement.dataset.id ?? null) : null;
        const next = moveListSelection(at.items.map((item) => ({ id: item.id, disabled: item.disabledReason !== undefined })), current, step);
        menu.current?.querySelector<HTMLElement>(`[data-id="${next}"]`)?.focus();
      }}
    >
      {at.items.map((item) => (
        <button
          key={item.id}
          type="button"
          role="menuitem"
          className="oc-sdk-option"
          data-id={item.id}
          data-destructive={item.isDestructive}
          data-testid={`${testId}-${item.id}-button`}
          disabled={item.disabledReason !== undefined}
          title={item.disabledReason}
          onClick={() => {
            leave();
            item.onPick();
          }}
        >
          <span className="oc-sdk-option-label">{item.label}</span>
        </button>
      ))}
    </div>
  );
}
