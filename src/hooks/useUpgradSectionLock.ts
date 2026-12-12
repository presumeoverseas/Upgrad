import { useCallback, useEffect, useState } from 'react';
import {
  fetchUpgradSectionLocks,
  UpgradSectionKey,
  UpgradSectionLockState,
} from '../services/presumeApi';

export function useUpgradSectionLock(
  studentId: string | null | undefined,
  section: UpgradSectionKey
) {
  const [lockState, setLockState] = useState<UpgradSectionLockState | null>(null);
  const [loading, setLoading] = useState(false);

  const refreshLock = useCallback(async () => {
    if (!studentId) {
      setLockState(null);
      return null;
    }
    setLoading(true);
    try {
      const locks = await fetchUpgradSectionLocks(studentId);
      const st = locks[section] || null;
      setLockState(st);
      return st;
    } catch {
      return null;
    } finally {
      setLoading(false);
    }
  }, [studentId, section]);

  useEffect(() => {
    void refreshLock();
    const timer = window.setInterval(() => {
      void refreshLock();
    }, 15000);
    const onChanged = () => {
      void refreshLock();
    };
    window.addEventListener('focus', onChanged);
    window.addEventListener('upgrad-lock-changed', onChanged);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onChanged);
      window.removeEventListener('upgrad-lock-changed', onChanged);
    };
  }, [refreshLock]);

  const isUnlocked = Boolean(lockState?.unlocked);
  const isLocked = !isUnlocked;

  return { lockState, isLocked, isUnlocked, loading, refreshLock };
}
