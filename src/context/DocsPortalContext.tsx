import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  CommonStudentProfile,
  DocsStudentRecord,
  fetchUpgradBatches,
  fetchUpgradCommonProfiles,
  mapCommonProfileToDocsStudent,
} from '../services/presumeApi';
import { dedupeStudentProfiles, UpgradBatchOption } from '../utils/docsHelpers';
import { getCounsellorList } from '../constants/counsellors';

interface DocsPortalContextValue {
  profiles: CommonStudentProfile[];
  students: DocsStudentRecord[];
  batchOptions: UpgradBatchOption[];
  counsellors: string[];
  selectedCounsellor: string;
  setSelectedCounsellor: (name: string) => void;
  loading: boolean;
  error: string | null;
  selectedStudentId: string | null;
  setSelectedStudentId: (id: string | null) => void;
  refreshProfiles: () => Promise<void>;
}

const DocsPortalContext = createContext<DocsPortalContextValue | undefined>(undefined);

export const DocsPortalProvider: React.FC<{
  enabled: boolean;
  children: React.ReactNode;
}> = ({ enabled, children }) => {
  const [profiles, setProfiles] = useState<CommonStudentProfile[]>([]);
  const [batchOptions, setBatchOptions] = useState<UpgradBatchOption[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [selectedCounsellor, setSelectedCounsellor] = useState<string>('ALL');

  const refreshProfiles = useCallback(async () => {
    if (!enabled) return;
    try {
      const [loadedProfiles, loadedBatches] = await Promise.all([
        fetchUpgradCommonProfiles(),
        fetchUpgradBatches(),
      ]);
      setProfiles(loadedProfiles);
      setBatchOptions(loadedBatches);
      setError(null);
    } catch (err: any) {
      setError(err?.message || 'Could not load upGrad student profiles.');
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    setLoading(true);
    void refreshProfiles();

    const onRefresh = () => void refreshProfiles();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') void refreshProfiles();
    };
    window.addEventListener('focus', onRefresh);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('upgrad-data-changed', onRefresh);
    window.addEventListener('upgrad-lock-changed', onRefresh);
    const timer = window.setInterval(onRefresh, 15000);
    return () => {
      window.removeEventListener('focus', onRefresh);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('upgrad-data-changed', onRefresh);
      window.removeEventListener('upgrad-lock-changed', onRefresh);
      window.clearInterval(timer);
    };
  }, [enabled, refreshProfiles]);

  const students = useMemo(() => {
    return dedupeStudentProfiles(profiles.map(mapCommonProfileToDocsStudent));
  }, [profiles]);

  const counsellors = useMemo(() => getCounsellorList(students), [students]);

  return (
    <DocsPortalContext.Provider
      value={{
        profiles,
        students,
        batchOptions,
        counsellors,
        selectedCounsellor,
        setSelectedCounsellor,
        loading,
        error,
        selectedStudentId,
        setSelectedStudentId,
        refreshProfiles,
      }}
    >
      {children}
    </DocsPortalContext.Provider>
  );
};

export function useDocsPortal() {
  const ctx = useContext(DocsPortalContext);
  if (!ctx) throw new Error('useDocsPortal must be used inside DocsPortalProvider');
  return ctx;
}
