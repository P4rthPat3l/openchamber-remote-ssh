import { RiAddLine, RiCloseLine, RiFileLine, RiFolderLine } from '@remixicon/react';
import { useEffect, useLayoutEffect, useRef, type KeyboardEvent } from 'react';
import type { Bookmark } from '../contract.ts';

type At = { x: number; y: number; origin: HTMLElement };

function placeKey(path: string): string {
  let hash = 2_166_136_261;
  for (let index = 0; index < path.length; index += 1) {
    hash ^= path.charCodeAt(index);
    hash = Math.imul(hash, 16_777_619);
  }
  const slug = path.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'root';
  return `${slug}-${(hash >>> 0).toString(36)}`;
}

type Props = {
  at: At;
  bookmarks: Bookmark[];
  recents?: string[];
  label: string;
  emptyText: string;
  testIdPrefix: string;
  onOpen: (bookmark: Bookmark) => void;
  onRecent?: (path: string) => void;
  onRemove: (path: string) => void;
  onAdd?: () => void;
  onClose: () => void;
};

export function PlacesMenu({ at, bookmarks, recents, label, emptyText, testIdPrefix, onOpen, onRecent, onRemove, onAdd, onClose }: Props) {
  const menu = useRef<HTMLDivElement>(null);
  const shownRecents = onRecent && recents ? recents : [];

  useLayoutEffect(() => {
    const element = menu.current;
    if (!element) return;
    element.style.left = `${Math.max(4, Math.min(at.x, window.innerWidth - element.offsetWidth - 4))}px`;
    element.style.top = `${Math.max(4, Math.min(at.y, window.innerHeight - element.offsetHeight - 4))}px`;
    element.querySelector('button')?.focus({ preventScroll: true });
  }, [at]);

  useEffect(() => {
    const element = menu.current;
    if (!element) return;
    const active = document.activeElement;
    if (!active || active === document.body || !element.contains(active)) element.focus({ preventScroll: true });
  }, [bookmarks, recents]);

  useEffect(() => {
    const closeOutside = (event: Event) => {
      if (event.target instanceof Node && menu.current?.contains(event.target)) return;
      onClose();
    };
    // Scrolling the terminal does not move the toolbar that opened the menu.
    const closeOnScroll = (event: Event) => {
      if (event.target instanceof Node && (menu.current?.contains(event.target) || !event.target.contains(at.origin))) return;
      onClose();
    };
    document.addEventListener('pointerdown', closeOutside, true);
    window.addEventListener('scroll', closeOnScroll, true);
    window.addEventListener('resize', onClose);
    window.addEventListener('blur', onClose);
    return () => {
      document.removeEventListener('pointerdown', closeOutside, true);
      window.removeEventListener('scroll', closeOnScroll, true);
      window.removeEventListener('resize', onClose);
      window.removeEventListener('blur', onClose);
    };
  }, [at.origin, onClose]);

  const leave = () => {
    onClose();
    at.origin.focus({ preventScroll: true });
  };

  const move = (step: number) => {
    const items = [...(menu.current?.querySelectorAll<HTMLElement>('button') ?? [])];
    if (items.length === 0) return;
    const active = document.activeElement;
    const index = active instanceof HTMLElement ? items.indexOf(active) : -1;
    const next = items[(index + step + items.length) % items.length];
    next?.focus({ preventScroll: true });
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' || event.key === 'Tab') {
      event.preventDefault();
      leave();
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      move(1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      move(-1);
    }
  };

  return (
    <div
      className="oc-sdk oc-sdk-popup context-menu places-menu"
      role="menu"
      aria-label={label}
      data-testid={`${testIdPrefix}-menu`}
      tabIndex={-1}
      ref={menu}
      onKeyDown={onKeyDown}
    >
      {bookmarks.length === 0 && shownRecents.length === 0 ? (
        <p className="places-empty muted" data-testid={`${testIdPrefix}-empty`}>
          {emptyText}
        </p>
      ) : null}
      {bookmarks.length > 0 ? (
        <div className="places-section" role="group" aria-label="Bookmarks">
          <p className="places-heading muted">Bookmarks</p>
          {bookmarks.map((bookmark) => (
            <div key={`${bookmark.kind}:${bookmark.path}`} className="places-row">
              <button
                type="button"
                role="menuitem"
                className="oc-sdk-option places-open"
                data-testid={`${testIdPrefix}-bookmark-${placeKey(bookmark.path)}`}
                title={bookmark.path}
                onClick={() => {
                  leave();
                  onOpen(bookmark);
                }}
              >
                {bookmark.kind === 'folder' ? <RiFolderLine aria-hidden /> : <RiFileLine aria-hidden />}
                <span className="places-path">{bookmark.path}</span>
              </button>
              <button
                type="button"
                className="oc-sdk oc-sdk-btn icon-button places-remove"
                aria-label={`Remove bookmark ${bookmark.path}`}
                data-testid={`${testIdPrefix}-remove-${placeKey(bookmark.path)}`}
                onClick={(event) => {
                  event.stopPropagation();
                  onRemove(bookmark.path);
                }}
              >
                <RiCloseLine aria-hidden />
              </button>
            </div>
          ))}
        </div>
      ) : null}
      {shownRecents.length > 0 ? (
        <div className="places-section" role="group" aria-label="Recent folders">
          <p className="places-heading muted">Recent folders</p>
          {shownRecents.map((path) => (
            <button
              key={path}
              type="button"
              role="menuitem"
              className="oc-sdk-option places-open"
              data-testid={`${testIdPrefix}-recent-${placeKey(path)}`}
              title={path}
              onClick={() => {
                leave();
                onRecent?.(path);
              }}
            >
              <RiFolderLine aria-hidden />
              <span className="places-path">{path}</span>
            </button>
          ))}
        </div>
      ) : null}
      {onAdd ? (
        <div className="places-section" role="group" aria-label="Add bookmark">
          <button
            type="button"
            role="menuitem"
            className="oc-sdk-option places-open places-add"
            data-testid={`${testIdPrefix}-add-button`}
            onClick={() => {
              leave();
              onAdd();
            }}
          >
            <RiAddLine aria-hidden />
            <span>Add bookmark by path…</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
