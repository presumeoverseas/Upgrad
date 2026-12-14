import React, { useEffect, useRef, useState } from 'react';

interface Reveal3DProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}

/**
 * Scroll-triggered 3D perspective reveal wrapper using IntersectionObserver.
 */
export const Reveal3D: React.FC<Reveal3DProps> = ({
  children,
  className = '',
  delayMs = 0,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.03, rootMargin: '0px 0px 80px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{
        transitionDelay: `${delayMs}ms`,
        transform: visible
          ? 'perspective(1200px) rotateX(0deg) translate3d(0, 0, 0) scale(1)'
          : 'perspective(1200px) rotateX(4deg) translate3d(0, 18px, 0) scale(0.985)',
        opacity: visible ? 1 : 0,
        transition:
          'transform 650ms cubic-bezier(0.22, 1, 0.36, 1), opacity 600ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
      className={`will-change-transform ${className}`}
    >
      {children}
    </div>
  );
};
