import React, { useEffect, useState } from 'react';

interface StudentAvatarProps {
  name?: string;
  src?: string | null;
  gender?: string | null;
  className?: string;
  fallbackClassName?: string;
  alt?: string;
  title?: string;
  onClick?: React.MouseEventHandler<HTMLElement>;
}

export const StudentAvatar: React.FC<StudentAvatarProps> = ({
  name,
  src,
  gender,
  className = '',
  fallbackClassName = '',
  alt,
  title,
  onClick,
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const hasImage = Boolean(src && src.trim()) && !failed;
  const g = (gender || '').trim().toLowerCase();
  const palette =
    g === 'female' || g === 'f'
      ? 'bg-rose-100 text-rose-500'
      : g === 'male' || g === 'm'
        ? 'bg-sky-100 text-sky-600'
        : 'bg-slate-200 text-slate-600';

  if (!hasImage) {
    const initials =
      (name || '')
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase() || '?';

    return (
      <div
        className={`${className} ${palette} overflow-hidden flex items-center justify-center select-none font-bold tracking-wide ${fallbackClassName}`}
        title={title || name}
        aria-label={alt || name || 'Student'}
        onClick={onClick}
      >
        <span>{initials}</span>
      </div>
    );
  }

  return (
    <img
      src={src as string}
      alt={alt || name || 'Student'}
      title={title || name}
      onClick={onClick}
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
