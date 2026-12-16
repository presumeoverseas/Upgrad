import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Edit2,
  Eye,
  FileCheck2,
  FileText,
  Mail,
  MessageSquare,
  Phone,
  RefreshCw,
  Search,
  Send,
  Upload,
  X,
} from 'lucide-react';
import { ModalOverlay } from '../../components/common/ModalOverlay';
import { StudentAvatar } from '../../components/common/StudentAvatar';
import { CounsellorFilterHeader } from '../../components/common/CounsellorFilterHeader';
import { matchesCounsellorFilter } from '../../constants/counsellors';
import {
  computeSectionCounts,
  getDocumentationStatus,
  SectionFilterKey,
  SectionHeaderCards,
  StudentDropToggleButton,
} from '../../components/common/SectionHeaderCards';
import {
  QuickRequestEditBadge,
  UpgradSectionLockBanner,
} from '../../components/locks/UpgradSectionLockBanner';
import { useUpgradSectionLock } from '../../hooks/useUpgradSectionLock';
import { ProfileEditField, ProfileEditModal } from '../../components/modals/ProfileEditModal';
import { useDocsPortal } from '../../context/DocsPortalContext';
import { useUpGradWorkflow } from '../../context/UpGradWorkflowContext';
import { usePersistedSelectedStudent, useSessionState } from '../../hooks/useSessionState';
import {
  addProfileTimelineActivity,
  CommonStudentProfile,
  DocsStudentRecord,
  fetchCommonProfileById,
  updateCommonProfileSection,
  uploadStudentDocument,
} from '../../services/presumeApi';
import { countryFlag } from '../../utils/docsHelpers';
import { DocumentationProfileDetails } from './DocumentationProfileDetails';

type DocStatus = 'Approved' | 'Received' | 'Under Review' | 'Pending' | 'Re-upload Required' | 'N/A';

interface DocRow {
  key: string;
  id?: string;
  name: string;
  category: string;
  status: DocStatus;
  submittedOn: string;
  verifiedBy: string;
  fileUrl?: string;
  fileName?: string;
  remarks?: string;
}

const STANDARD_DOCUMENTS: Array<{ name: string; category: string; key: string }> = [
  { name: 'Passport (All Pages)', category: 'Identity', key: 'passport' },
  { name: '10th Marksheet', category: 'Academic', key: 'tenth' },
  { name: '12th Marksheet', category: 'Academic', key: 'twelfth' },
  { name: 'Graduation Certificate', category: 'Academic', key: 'graduation' },
  { name: 'Semester Marksheets', category: 'Academic', key: 'semester' },
  { name: 'IELTS / PTE Score', category: 'Language', key: 'english' },
  { name: 'Statement of Purpose (SOP)', category: 'Statements', key: 'sop' },
  { name: 'Letter of Recommendation (LOR)', category: 'Statements', key: 'lor' },
  { name: 'Curriculum Vitae (CV)', category: 'Statements', key: 'cv' },
  { name: 'Bank Statement', category: 'Financial', key: 'bank' },
  { name: 'Experience Letter (If any)', category: 'Academic', key: 'experience' },
  { name: 'Passport Size Photograph', category: 'Identity', key: 'photo' },
  { name: 'Aadhaar Card', category: 'Identity', key: 'aadhaar' },
  { name: 'Offer Letter (If any)', category: 'Other', key: 'offer' },
  { name: 'Medical Certificate', category: 'Other', key: 'medical' },
  { name: 'Visa Application Form', category: 'Other', key: 'visa' },
];

const normalise = (value?: string) =>
  (value || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const canonicalDocKey = (value?: string): string => {
  const name = normalise(value);
  if (!name) return '';
  if (/passport.*(photo|photograph)|photograph.*passport/.test(name)) return 'photo';
  if (/passport/.test(name)) return 'passport';
  if (/\b10th\b|tenth/.test(name)) return 'tenth';
  if (/\b12th\b|twelfth/.test(name)) return 'twelfth';
  if (/semester/.test(name)) return 'semester';
  if (/graduation|degree certificate|bachelor/.test(name)) return 'graduation';
  if (/ielts|pte|toefl|english|language/.test(name)) return 'english';
  if (/statement of purpose|\bsop\b/.test(name)) return 'sop';
  if (/recommendation|\blor\b/.test(name)) return /(?:\b2\b|two|second)/.test(name) ? 'lor2' : 'lor';
  if (/curriculum vitae|\bcv\b|resume/.test(name)) return 'cv';
  if (/bank|financial statement/.test(name)) return 'bank';
  if (/experience/.test(name)) return 'experience';
  if (/aadhaar|adhar/.test(name)) return 'aadhaar';
  if (/offer/.test(name)) return 'offer';
  if (/medical/.test(name)) return 'medical';
  if (/visa/.test(name)) return 'visa';
  return name;
};

const formatDate = (value?: string | null) => {
  if (!value || value === '-') return '-';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

const normaliseStatus = (value?: string | null): DocStatus => {
  const status = (value || '').toLowerCase();
  if (!status || status === 'pending') return 'Pending';
  if (status.includes('n/a') || status.includes('not applicable')) return 'N/A';
  if (status.includes('re-upload') || status.includes('reupload') || status.includes('needs')) return 'Re-upload Required';
  if (status.includes('approv') || status.includes('verif')) return 'Approved';
  if (status.includes('review')) return 'Under Review';
  if (status.includes('receiv') || status.includes('upload')) return 'Received';
  return 'Pending';
};

const statusStyle = (status: DocStatus) => {
  switch (status) {
    case 'Approved':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'Received':
      return 'bg-blue-50 text-[#087cf5] border-blue-200';
    case 'Under Review':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'Re-upload Required':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    case 'N/A':
      return 'bg-slate-100 text-slate-500 border-slate-200';
    default:
      return 'bg-rose-50 text-rose-600 border-rose-200';
  }
};

const buildRows = (profile: CommonStudentProfile | null, student: DocsStudentRecord): DocRow[] => {
  const rawDocs: Array<any> =
    (profile?.documents && profile.documents.length > 0
      ? profile.documents
      : (student.documents || []).map((doc) => ({
          document_name: doc.name,
          status: doc.status,
          created_at: doc.date,
          updated_at: doc.date,
        }))) || [];

  const sortedDocs = [...rawDocs].sort((a, b) => {
    const aTime = new Date(a.updated_at || a.created_at || a.date || 0).getTime() || 0;
    const bTime = new Date(b.updated_at || b.created_at || b.date || 0).getTime() || 0;
    return bTime - aTime;
  });

  const standardKeys = new Set(STANDARD_DOCUMENTS.map((s) => s.key));
  const rows: DocRow[] = STANDARD_DOCUMENTS.map((standard, index) => {
    const match = sortedDocs.find((doc) => canonicalDocKey(doc.document_name || doc.name) === standard.key);
    const fileUrl = match?.file_url || undefined;
    const fileName = match?.file_name || undefined;
    const hasFile = !!fileUrl || !!fileName;
    let status = normaliseStatus(match?.status);
    if (!hasFile && (status === 'Approved' || status === 'Received' || status === 'Under Review')) {
      status = 'Pending';
    }
    return {
      key: match?.id || `standard-${index}`,
      id: match?.id,
      name: standard.name,
      category: standard.category,
      status,
      submittedOn: hasFile ? formatDate(match?.updated_at || match?.created_at || match?.date) : '-',
      verifiedBy: hasFile && status === 'Approved' ? match?.verified_by || '-' : '-',
      fileUrl,
      fileName,
      remarks: match?.remarks || undefined,
    };
  });

  const extraByKey = new Map<string, any>();
  for (const doc of sortedDocs) {
    const name = doc.document_name || doc.name;
    if (!name) continue;
    const key = canonicalDocKey(name);
    if (!key || standardKeys.has(key) || extraByKey.has(key)) continue;
    extraByKey.set(key, doc);
  }
  for (const doc of extraByKey.values()) {
    const name = doc.document_name || doc.name;
    const fileUrl = doc.file_url || undefined;
    const fileName = doc.file_name || undefined;
    const hasFile = !!fileUrl || !!fileName;
    let status = normaliseStatus(doc.status);
    if (!hasFile && (status === 'Approved' || status === 'Received' || status === 'Under Review')) {
      status = 'Pending';
    }
    rows.push({
      key: doc.id || `extra-${rows.length}`,
      id: doc.id,
      name,
      category: doc.category || 'Other',
      status,
      submittedOn: hasFile ? formatDate(doc.updated_at || doc.created_at || doc.date) : '-',
      verifiedBy: hasFile && status === 'Approved' ? doc.verified_by || '-' : '-',
      fileUrl,
      fileName,
      remarks: doc.remarks || undefined,
    });
  }
  return rows;
};

const readFileAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.readAsDataURL(file);
  });

export const DocsDocumentationView: React.FC = () => {
  const { students: allStudents, selectedCounsellor, refreshProfiles } = useDocsPortal();
  const { selectedStudent: wfSelected, routeViewMode } = useUpGradWorkflow();

  const [statusFilter, setStatusFilter] = useState<SectionFilterKey>('all');
  const counsellorStudents = useMemo(
    () => allStudents.filter((st) => matchesCounsellorFilter(st, selectedCounsellor)),
    [allStudents, selectedCounsellor]
  );
  const docsCounts = useMemo(
    () => computeSectionCounts(counsellorStudents, getDocumentationStatus),
    [counsellorStudents]
  );

  const [selectedStudent, setSelectedStudent] = usePersistedSelectedStudent(
    'documentation',
    allStudents,
    wfSelected,
    routeViewMode
  );
  const [profile, setProfile] = useState<CommonStudentProfile | null>(null);
  const [rows, setRows] = useState<DocRow[]>([]);
  const [activeTab, setActiveTab] = useSessionState<'Documents' | 'Full Profile' | 'University Options' | 'Notes' | 'Timeline'>('upgrad_documentation_tab_v1', 'Documents');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (
      selectedStudent &&
      selectedCounsellor !== 'ALL' &&
      !matchesCounsellorFilter(selectedStudent, selectedCounsellor)
    ) {
      setSelectedStudent(null);
    }
  }, [selectedCounsellor, selectedStudent, setSelectedStudent]);

  const [uploadTarget, setUploadTarget] = useState<DocRow | null>(null);
  const [uploadDataUrl, setUploadDataUrl] = useState('');
  const [uploadFileName, setUploadFileName] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  const [previewDoc, setPreviewDoc] = useState<DocRow | null>(null);
  const [requestTarget, setRequestTarget] = useState<DocRow | null>(null);
  const [requestReason, setRequestReason] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [editConfig, setEditConfig] = useState<{ section: string; title: string; fields: ProfileEditField[]; values: Record<string, any> } | null>(null);

  const { lockState, isUnlocked, refreshLock } = useUpgradSectionLock(
    selectedStudent?.id,
    'documentation'
  );

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  const loadProfile = useCallback(async () => {
    if (!selectedStudent) return;
    const data = await fetchCommonProfileById(selectedStudent.id);
    if (data) {
      setProfile(data);
      setRows(buildRows(data, selectedStudent));
      setInternalNotes(data.documentation_notes || '');
    }
  }, [selectedStudent]);

  useEffect(() => {
    if (!selectedStudent) {
      setProfile(null);
      setRows([]);
      return;
    }
    setRows(buildRows(selectedStudent.rawProfile, selectedStudent));
    setInternalNotes(selectedStudent.rawProfile?.documentation_notes || '');
    void loadProfile();
  }, [selectedStudent?.id, loadProfile]);

  const stats = useMemo(() => {
    const received = rows.filter((r) => ['Approved', 'Received', 'Under Review'].includes(r.status)).length;
    const pendingVerification = rows.filter((r) => ['Received', 'Under Review'].includes(r.status)).length;
    const approved = rows.filter((r) => r.status === 'Approved').length;
    const pendingFromStudent = rows.filter((r) => ['Pending', 'Re-upload Required'].includes(r.status)).length;
    return {
      received,
      pendingVerification,
      approved,
      pendingFromStudent,
      total: rows.length,
      percent: rows.length ? Math.round((approved / rows.length) * 100) : 0,
    };
  }, [rows]);

  const persistDocument = async (doc: DocRow, patch: Partial<DocRow>) => {
    if (!selectedStudent || !isUnlocked) return;
    const updated = await updateCommonProfileSection(
      selectedStudent.id,
      'documents',
      {
        id: doc.id,
        document_name: doc.name,
        category: doc.category,
        status: patch.status ?? doc.status,
        verified_by: patch.verifiedBy ?? doc.verifiedBy,
        remarks: patch.remarks ?? doc.remarks,
        file_url: doc.fileUrl,
        file_name: doc.fileName,
      },
      'documentation'
    );
    if (updated) {
      setProfile(updated);
      setRows(buildRows(updated, selectedStudent));
      await refreshProfiles();
    }
  };

  const handleVerify = async (doc: DocRow) => {
    if (!isUnlocked) return;
    if (!doc.fileUrl && !doc.fileName) {
      showToast(`Cannot approve "${doc.name}": No document file has been uploaded yet.`);
      return;
    }
    setBusy(true);
    try {
      await persistDocument(doc, { status: 'Approved', verifiedBy: 'upGrad Team', remarks: '' });
      showToast(`"${doc.name}" approved.`);
    } catch (err: any) {
      showToast(err?.message || 'Could not approve document.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveUpload = async () => {
    if (!selectedStudent || !isUnlocked || !uploadTarget || !uploadDataUrl) return;
    setUploading(true);
    setUploadError(null);
    try {
      const updated = await uploadStudentDocument(selectedStudent.id, {
        id: uploadTarget.id,
        documentName: uploadTarget.name,
        category: uploadTarget.category,
        fileName: uploadFileName || uploadTarget.name,
        dataUrl: uploadDataUrl,
        status: 'Received',
      });
      setProfile(updated);
      setRows(buildRows(updated, selectedStudent));
      await refreshProfiles();
      setUploadTarget(null);
      setUploadDataUrl('');
      setUploadFileName('');
      showToast(`"${uploadTarget.name}" uploaded.`);
    } catch (err: any) {
      setUploadError(err?.message || 'Could not upload the document.');
    } finally {
      setUploading(false);
    }
  };

  const submitDocRequest = async () => {
    if (!selectedStudent || !isUnlocked || !requestTarget) return;
    setBusy(true);
    try {
      const reasonText = requestReason.trim() || 'Document re-upload requested';
      await persistDocument(requestTarget, { status: 'Re-upload Required', verifiedBy: '-', remarks: reasonText });
      await addProfileTimelineActivity(
        selectedStudent.id,
        'Document Re-upload Requested',
        `Requested "${requestTarget.name}" — ${reasonText}`,
        'documentation'
      );
      setRequestTarget(null);
      setRequestReason('');
      showToast(`Re-upload requested for "${requestTarget.name}".`);
    } catch (err: any) {
      showToast(err?.message || 'Could not request re-upload.');
    } finally {
      setBusy(false);
    }
  };

  const saveNotes = async () => {
    if (!selectedStudent || !isUnlocked) return;
    try {
      const updated = await updateCommonProfileSection(
        selectedStudent.id,
        'profile',
        { documentation_notes: internalNotes },
        'documentation'
      );
      setProfile(updated);
      await refreshProfiles();
      showToast('Documentation notes saved.');
    } catch (err: any) {
      showToast(err?.message || 'Could not save notes.');
    }
  };

  const directoryStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return counsellorStudents.filter((st) => {
      if (statusFilter !== 'all' && getDocumentationStatus(st) !== statusFilter) return false;
      return (
        !q ||
        st.name.toLowerCase().includes(q) ||
        st.studentId.toLowerCase().includes(q) ||
        st.phone.includes(q) ||
        st.preferredCourse.toLowerCase().includes(q) ||
        (st.counsellor || '').toLowerCase().includes(q)
      );
    });
  }, [counsellorStudents, search, statusFilter]);

  if (!selectedStudent) {
    return (
      <div className="p-2.5 sm:p-4 lg:p-5 w-full min-w-0 space-y-3 select-none">
        <CounsellorFilterHeader students={allStudents} />

        <SectionHeaderCards
          totalLabel="Total Docs Students"
          doneLabel="Docs Completed"
          pendingLabel="Pending"
          droppedLabel="Dropped"
          counts={docsCounts}
          activeFilter={statusFilter}
          onSelectFilter={setStatusFilter}
        />

        <div className="bg-white border border-[#e2e8f0] rounded-[10px] p-4 shadow-xs flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-violet-100 text-violet-700 flex items-center justify-center shrink-0">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-[17px] font-bold text-[#101d37]">Documentation Verification</h2>
              <p className="text-[11.5px] text-slate-500 mt-0.5">
                Review student dossiers, uploaded verification documents, academic records, and passport details.
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-violet-50 text-violet-700 border border-violet-200 text-[10.5px] font-bold">
            {directoryStudents.length} student(s)
          </span>
        </div>

        <div className="bg-white border border-[#e2e8f0] rounded-[9px] p-2.5 shadow-xs">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student by name, ID, phone or course..."
              className="w-full pl-9 pr-3 py-2 rounded-[7px] border border-[#e2e8f0] bg-[#f8fafc] text-[12px] outline-none"
            />
          </div>
        </div>

        <div className="bg-white border border-[#e2e8f0] rounded-[9px] shadow-xs overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#f8fafc] text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3">#</th>
                <th className="py-2.5 px-3">Student</th>
                <th className="py-2.5 px-3">Counsellor</th>
                <th className="py-2.5 px-3">Destination &amp; Course</th>
                <th className="py-2.5 px-3">Approved Docs</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Lock / Request Edit</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {directoryStudents.map((st, idx) => {
                const approved = st.documents.filter((d) => /approv|verif/i.test(d.status || '')).length;
                const docState = getDocumentationStatus(st);
                return (
                  <tr key={st.id} onClick={() => setSelectedStudent(st)} className="hover:bg-violet-50/40 cursor-pointer">
                    <td className="py-3 px-3 text-slate-500">{idx + 1}</td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2.5">
                        <StudentAvatar name={st.name} src={st.avatar} className="w-9 h-9 rounded-full border border-slate-200 text-[10px]" />
                        <div>
                          <div className="font-bold text-[#101d37]">{st.name}</div>
                          <div className="text-[10px] text-slate-500">{st.studentId} · {st.phone}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-blue-50 text-[#087cf5] border border-blue-200 text-[10px] font-bold whitespace-nowrap">
                        {st.counsellor}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <div>{countryFlag(st.country)} {st.country}</div>
                      <div className="text-[10px] text-slate-500">{st.preferredCourse}</div>
                    </td>
                    <td className="py-3 px-3 font-semibold text-violet-700">{approved}/16</td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                          docState === 'done'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : docState === 'dropped'
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {docState === 'done' ? 'Docs Completed' : docState === 'dropped' ? 'Dropped' : 'Pending'}
                      </span>
                    </td>
                    <td className="py-3 px-3" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-1.5">
                        <QuickRequestEditBadge
                          studentId={st.id}
                          studentName={st.name}
                          section="documentation"
                          sectionLabel="Documentation"
                          lockState={st.upgradLocks?.documentation}
                          onRequested={() => void refreshProfiles()}
                        />
                        <StudentDropToggleButton
                          student={st}
                          section="documentation"
                          restoreStatus="Documentation"
                          onUpdated={refreshProfiles}
                        />
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedStudent(st);
                        }}
                        className="px-2.5 py-1 rounded-[5px] bg-violet-600 hover:bg-violet-700 text-white text-[10.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        Open Dossier <ArrowRight className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {directoryStudents.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400 text-[11.5px]">
                    No students match the selected filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="p-2.5 sm:p-4 lg:p-5 w-full min-w-0 space-y-3 pb-8 select-none">
      {toast && (
        <div className="fixed top-16 right-5 z-[70] bg-[#07182c] text-white text-xs px-4 py-2.5 rounded-lg shadow-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      <div className="bg-white border border-[#e2e8f0] rounded-[10px] px-4 py-3 shadow-xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSelectedStudent(null)}
            className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h2 className="text-[16px] font-bold text-[#101d37]">Documentation Verification Module</h2>
            <p className="text-[11px] text-slate-500">
              {selectedStudent.name} · {selectedStudent.studentId} · {countryFlag(selectedStudent.country)} {selectedStudent.country}
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled
          className="px-3 py-1.5 rounded-[6px] bg-slate-200 text-slate-400 text-[11px] font-bold inline-flex items-center gap-1.5 cursor-not-allowed"
        >
          <span>Transfer to Applications</span> <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <UpgradSectionLockBanner
        studentId={selectedStudent.id}
        studentName={selectedStudent.name}
        section="documentation"
        sectionLabel="Documentation"
        lockState={lockState}
        onRefresh={refreshLock}
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fit,minmax(165px,1fr))] gap-2.5">
        {[
          { label: 'Documents Received', value: stats.received, icon: FileText, tone: 'bg-blue-50 text-blue-600 border-blue-200' },
          { label: 'Pending Verification', value: stats.pendingVerification, icon: Clock, tone: 'bg-amber-50 text-amber-600 border-amber-200' },
          { label: 'Approved Documents', value: stats.approved, icon: CheckCircle2, tone: 'bg-emerald-50 text-emerald-600 border-emerald-200' },
          { label: 'Pending from Student', value: stats.pendingFromStudent, icon: AlertCircle, tone: 'bg-rose-50 text-rose-600 border-rose-200' },
          { label: 'Dossier Progress', value: `${stats.percent}%`, icon: Building2, tone: 'bg-violet-50 text-violet-600 border-violet-200' },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="bg-white border border-[#e2e8f0] rounded-[9px] p-3 shadow-xs flex items-center gap-2.5">
              <div className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${k.tone}`}>
                <Icon className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xl font-black text-[#101d37] leading-none">{k.value}</div>
                <div className="text-[10px] text-slate-500 mt-1">{k.label}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Tabs */}
      <div className="bg-white border border-[#e2e8f0] rounded-[9px] p-2 shadow-xs flex flex-wrap items-center gap-1.5 text-[11.5px] font-semibold">
        {(['Documents', 'Full Profile', 'University Options', 'Notes', 'Timeline'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-3 py-1.5 rounded-[6px] cursor-pointer ${
              activeTab === tab ? 'bg-[#087cf5] text-white' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === 'Documents' && (
        <div className="bg-white border border-[#e2e8f0] rounded-[9px] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f8fafc] border-b border-slate-200 text-slate-500 uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">Document Name</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Updated</th>
                  <th className="py-2.5 px-3">File</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((doc, idx) => (
                  <tr key={doc.key} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3 text-slate-400">{idx + 1}</td>
                    <td className="py-2.5 px-3 font-semibold text-[#101d37]">
                      {doc.name}
                      {doc.remarks && <div className="text-[10px] font-normal text-rose-600 mt-0.5">Note: {doc.remarks}</div>}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{doc.category}</td>
                    <td className="py-2.5 px-3">
                      <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${statusStyle(doc.status)}`}>
                        {doc.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-500">{doc.submittedOn}</td>
                    <td className="py-2.5 px-3">
                      {doc.fileUrl ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewDoc(doc)}
                            className="px-2 py-0.5 rounded bg-blue-50 text-[#087cf5] border border-blue-200 text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3 h-3" /> Preview
                          </button>
                          <a
                            href={`${doc.fileUrl}${doc.fileUrl.includes('?') ? '&' : '?'}download=1&name=${encodeURIComponent(doc.fileName || doc.name)}`}
                            className="px-2 py-0.5 rounded bg-slate-50 text-slate-700 border border-slate-200 text-[10px] font-semibold inline-flex items-center gap-1"
                          >
                            <Download className="w-3 h-3" />
                          </a>
                        </div>
                      ) : (
                        <span className="text-slate-400 text-[10.5px]">No file</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          disabled={!isUnlocked || busy}
                          onClick={() => {
                            setUploadTarget(doc);
                            setUploadDataUrl('');
                            setUploadFileName('');
                            setUploadError(null);
                          }}
                          className="px-2 py-1 rounded bg-white border border-slate-200 text-slate-700 text-[10px] font-semibold inline-flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <Upload className="w-3 h-3" /> Upload
                        </button>
                        <button
                          disabled={!isUnlocked || busy || (!doc.fileUrl && !doc.fileName)}
                          onClick={() => void handleVerify(doc)}
                          className="px-2 py-1 rounded bg-emerald-600 text-white text-[10px] font-semibold inline-flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <Check className="w-3 h-3" /> Approve
                        </button>
                        <button
                          disabled={!isUnlocked || busy}
                          onClick={() => {
                            setRequestTarget(doc);
                            setRequestReason(doc.remarks || '');
                          }}
                          className="px-2 py-1 rounded bg-rose-50 border border-rose-200 text-rose-700 text-[10px] font-semibold inline-flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <RefreshCw className="w-3 h-3" /> Re-upload
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'Full Profile' && profile && (
        <div className="space-y-3">
          <div className="bg-white border border-[#e2e8f0] rounded-[9px] p-3.5 shadow-xs flex items-center justify-between">
            <div>
              <h4 className="text-[13px] font-bold text-[#101d37]">Personal &amp; Program Summary</h4>
              <p className="text-[11px] text-slate-500">
                {profile.name} · {profile.email} · {profile.phone}
              </p>
            </div>
            <button
              disabled={!isUnlocked}
              onClick={() =>
                setEditConfig({
                  section: 'profile',
                  title: 'Edit Personal & Contact Details',
                  fields: [
                    { key: 'name', label: 'Full Name', required: true },
                    { key: 'phone', label: 'Mobile', type: 'tel', required: true },
                    { key: 'email', label: 'Email', type: 'email' },
                    { key: 'country', label: 'Country' },
                    { key: 'preferred_course', label: 'Preferred Course' },
                    { key: 'intake', label: 'Intake' },
                    { key: 'budget', label: 'Budget' },
                  ],
                  values: profile,
                })
              }
              className="px-2.5 py-1 rounded-[5px] bg-blue-50 text-[#087cf5] border border-blue-200 text-[11px] font-semibold inline-flex items-center gap-1 disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Edit2 size={12} /> Edit Summary
            </button>
          </div>

          <DocumentationProfileDetails
            profile={profile}
            readOnly={!isUnlocked}
            upgradLockSection="documentation"
            onUpdated={(updated) => {
              setProfile(updated);
              void refreshProfiles();
            }}
          />
        </div>
      )}

      {activeTab === 'University Options' && (
        <div className="bg-white border border-[#e2e8f0] rounded-[9px] p-4 shadow-xs space-y-2">
          <h3 className="text-[13.5px] font-bold text-[#101d37]">Approved / Shortlisted University Options</h3>
          <div className="divide-y divide-slate-100">
            {(profile?.shortlists || []).map((s: any) => (
              <div key={s.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold text-[#101d37]">{s.university_name}</div>
                  <div className="text-[10.5px] text-slate-500">{s.program_name} · {s.country}</div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                  {s.status}
                </span>
              </div>
            ))}
            {(!profile?.shortlists || profile.shortlists.length === 0) && (
              <p className="text-xs text-slate-400 py-4">No university options recorded yet.</p>
            )}
          </div>
        </div>
      )}

      {activeTab === 'Notes' && (
        <div className="bg-white border border-[#e2e8f0] rounded-[9px] p-4 shadow-xs space-y-3">
          <h3 className="text-[13.5px] font-bold text-[#101d37]">Internal Documentation Notes</h3>
          <textarea
            rows={5}
            disabled={!isUnlocked}
            value={internalNotes}
            onChange={(e) => setInternalNotes(e.target.value)}
            placeholder={isUnlocked ? 'Enter documentation remarks...' : 'Locked — Request Edit to update notes'}
            className="w-full p-3 border border-slate-300 rounded-lg text-xs disabled:bg-slate-50"
          />
          <button
            disabled={!isUnlocked}
            onClick={() => void saveNotes()}
            className="px-4 py-1.5 rounded-lg bg-[#087cf5] text-white text-xs font-bold disabled:opacity-45 disabled:cursor-not-allowed"
          >
            Save Notes
          </button>
        </div>
      )}

      {activeTab === 'Timeline' && (
        <div className="bg-white border border-[#e2e8f0] rounded-[9px] p-4 shadow-xs space-y-2">
          <h3 className="text-[13.5px] font-bold text-[#101d37]">Audit &amp; Activity Timeline</h3>
          <div className="space-y-2 max-h-[380px] overflow-y-auto">
            {selectedStudent.timeline.map((t, idx) => (
              <div key={idx} className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                <div className="font-semibold text-[#101d37]">{t.text}</div>
                <div className="text-[10px] text-slate-500 mt-0.5">{t.team} · {t.time}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Upload Modal */}
      {uploadTarget && isUnlocked && (
        <ModalOverlay className="fixed inset-0 z-[70] bg-slate-900/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-md p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-sm font-bold text-[#101d37]">Upload {uploadTarget.name}</h3>
              <button onClick={() => setUploadTarget(null)}><X className="w-4 h-4" /></button>
            </div>
            <input
              ref={uploadInputRef}
              type="file"
              accept="image/*,.pdf"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                if (file.size > 8 * 1024 * 1024) {
                  setUploadError('File must be below 8 MB.');
                  return;
                }
                const dataUrl = await readFileAsDataUrl(file);
                setUploadDataUrl(dataUrl);
                setUploadFileName(file.name);
                setUploadError(null);
              }}
              className="w-full text-xs"
            />
            {uploadError && <p className="text-xs text-rose-600">{uploadError}</p>}
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setUploadTarget(null)} className="px-3 py-1.5 border border-slate-300 rounded text-xs">Cancel</button>
              <button disabled={uploading || !uploadDataUrl} onClick={() => void handleSaveUpload()} className="px-4 py-1.5 bg-[#087cf5] text-white rounded text-xs font-bold disabled:opacity-50">
                {uploading ? 'Uploading…' : 'Save File'}
              </button>
            </div>
          </div>
        </ModalOverlay>
      )}

      {/* Re-upload Request Modal */}
      {requestTarget && isUnlocked && (
        <ModalOverlay className="fixed inset-0 z-[70] bg-slate-900/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-md p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-sm font-bold text-[#101d37]">Request Re-upload: {requestTarget.name}</h3>
              <button onClick={() => setRequestTarget(null)}><X className="w-4 h-4" /></button>
            </div>
            <textarea
              rows={3}
              value={requestReason}
              onChange={(e) => setRequestReason(e.target.value)}
              placeholder="Explain why re-upload is needed..."
              className="w-full p-2.5 border border-slate-300 rounded text-xs"
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setRequestTarget(null)} className="px-3 py-1.5 border border-slate-300 rounded text-xs">Cancel</button>
              <button disabled={busy} onClick={() => void submitDocRequest()} className="px-4 py-1.5 bg-rose-600 text-white rounded text-xs font-bold">
                Send Request
              </button>
            </div>
          </div>
        </ModalOverlay>
      )}

      {/* Preview Modal */}
      {previewDoc && previewDoc.fileUrl && (
        <ModalOverlay className="fixed inset-0 z-[70] bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl h-[82vh] flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <div className="font-bold text-sm text-[#101d37]">{previewDoc.name}</div>
              <button onClick={() => setPreviewDoc(null)}><X className="w-4 h-4" /></button>
            </div>
            <iframe src={previewDoc.fileUrl} title={previewDoc.name} className="flex-1 w-full bg-slate-50" />
          </div>
        </ModalOverlay>
      )}

      {editConfig && (
        <ProfileEditModal
          isOpen
          disabled={!isUnlocked}
          title={editConfig.title}
          studentName={selectedStudent.name}
          fields={editConfig.fields}
          initialValues={editConfig.values}
          onClose={() => setEditConfig(null)}
          onSave={async (values) => {
            const updated = await updateCommonProfileSection(selectedStudent.id, editConfig.section, values, 'documentation');
            setProfile(updated);
            await refreshProfiles();
          }}
        />
      )}
    </div>
  );
};
