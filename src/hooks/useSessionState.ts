import { useCallback, useEffect, useMemo, useState } from 'react';

export function useSessionState<T>(key: string, defaultValue: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = sessionStorage.getItem(key);
      if (raw !== null) {
        return JSON.parse(raw) as T;
      }
    } catch {}
    return defaultValue;
  });

  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify(value));
    } catch {}
  }, [key, value]);

  return [value, setValue] as const;
}

function getHashStudentParam(): string {
  try {
    const rawHash = window.location.hash.replace(/^#\/?/, '');
    const queryIdx = rawHash.indexOf('?');
    if (queryIdx === -1) return '';
    const params = new URLSearchParams(rawHash.slice(queryIdx + 1));
    return params.get('student') || '';
  } catch {
    return '';
  }
}

function setHashStudentParam(studentId: string | null) {
  try {
    const rawHash = window.location.hash.replace(/^#/, '');
    const [basePath, queryStr] = rawHash.split('?');
    const route = basePath || 'dashboard';
    const params = new URLSearchParams(queryStr || '');
    if (studentId) {
      params.set('student', studentId);
    } else {
      params.delete('student');
    }
    const qs = params.toString();
    const nextHash = `#${route}${qs ? `?${qs}` : ''}`;
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, '', nextHash);
    }
  } catch {}
}

export function clearPersistedViewStudents() {
  try {
    const toRemove: string[] = [];
    for (let i = 0; i < sessionStorage.length; i += 1) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith('upgrad_view_student_')) {
        toRemove.push(k);
      }
    }
    toRemove.forEach((k) => sessionStorage.removeItem(k));
  } catch {}
}

export function usePersistedSelectedStudent<T extends { id: string }>(
  viewKey: string,
  allStudents: T[],
  wfSelected?: { id: string } | null,
  routeViewMode?: 'list' | 'profile'
): [T | null, (student: T | null) => void] {
  const storageKey = `upgrad_view_student_${viewKey}`;

  const [selectedId, setSelectedId] = useState<string>(() => {
    const hashStudent = getHashStudentParam();
    if (hashStudent) return hashStudent;
    try {
      return sessionStorage.getItem(storageKey) || '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    if (routeViewMode === 'profile' && wfSelected?.id) {
      setSelectedId(wfSelected.id);
      try {
        sessionStorage.setItem(storageKey, wfSelected.id);
      } catch {}
      setHashStudentParam(wfSelected.id);
    }
  }, [routeViewMode, wfSelected?.id, storageKey]);

  useEffect(() => {
    const onReset = () => {
      setSelectedId('');
      try {
        sessionStorage.removeItem(storageKey);
      } catch {}
    };
    window.addEventListener('upgrad-route-reset', onReset);
    return () => window.removeEventListener('upgrad-route-reset', onReset);
  }, [storageKey]);

  const setSelectedStudent = useCallback(
    (student: T | null) => {
      const nextId = student?.id || '';
      setSelectedId(nextId);
      try {
        if (nextId) {
          sessionStorage.setItem(storageKey, nextId);
        } else {
          sessionStorage.removeItem(storageKey);
        }
      } catch {}
      setHashStudentParam(nextId || null);
    },
    [storageKey]
  );

  const selectedStudent = useMemo(
    () => (selectedId ? allStudents.find((s) => s.id === selectedId) || null : null),
    [selectedId, allStudents]
  );

  return [selectedStudent, setSelectedStudent];
}
