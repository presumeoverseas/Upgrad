import React, { useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';

let openOverlays = 0;
let restorePage: (() => void) | undefined;

function lockPage() {
  if (openOverlays++ === 0) {
    const { body, documentElement } = document;
    const x = window.scrollX;
    const y = window.scrollY;
    const scrollbarWidth = window.innerWidth - documentElement.clientWidth;
    const paddingRight = parseFloat(window.getComputedStyle(body).paddingRight) || 0;
    const properties = (element: HTMLElement, names: string[]) =>
      names.map((name) => {
        const value = element.style.getPropertyValue(name);
        const priority = element.style.getPropertyPriority(name);
        return () =>
          value ? element.style.setProperty(name, value, priority) : element.style.removeProperty(name);
      });
    const restoreBody = properties(body, [
      'position',
      'top',
      'left',
      'width',
      'overflow',
      'padding-right',
    ]);
    const restoreRoot = properties(documentElement, ['overflow', 'scroll-behavior']);

    documentElement.style.setProperty('scroll-behavior', 'auto', 'important');
    documentElement.style.overflow = 'hidden';
    Object.assign(body.style, {
      position: 'fixed',
      top: `${-y}px`,
      left: `${-x}px`,
      width: '100%',
      overflow: 'hidden',
      paddingRight: `${paddingRight + scrollbarWidth}px`,
    });

    restorePage = () => {
      restoreBody.forEach((restore) => restore());
      window.scrollTo({ left: x, top: y, behavior: 'instant' as ScrollBehavior });
      restoreRoot.forEach((restore) => restore());
    };
  }
  return () => {
    if (--openOverlays === 0) {
      restorePage?.();
      restorePage = undefined;
    }
  };
}

export function ModalOverlay(props: React.HTMLAttributes<HTMLDivElement>) {
  useLayoutEffect(lockPage, []);
  return createPortal(<div {...props} data-modal-overlay="" />, document.body);
}
