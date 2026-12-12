import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FileCheck,
  FileText,
  FolderOpen,
  Plus,
  Receipt,
  Search,
  Send,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ModalOverlay } from '../../components/common/ModalOverlay';
import { StudentAvatar } from '../../components/common/StudentAvatar';
import { CurrencyAmountInput } from '../../components/common/CurrencyAmountInput';
import {
  QuickRequestEditBadge,
  UpgradSectionLockBanner,
} from '../../components/locks/UpgradSectionLockBanner';
import { useUpgradSectionLock } from '../../hooks/useUpgradSectionLock';
import { useDocsPortal } from '../../context/DocsPortalContext';
import { useUpGradWorkflow } from '../../context/UpGradWorkflowContext';
import { usePersistedSelectedStudent, useSessionState } from '../../hooks/useSessionState';
import {
  CommonStudentProfile,
  deleteApplicationRow,
  deleteOfficialDocument,
  DocsStudentRecord,
  fetchCommonProfileById,
  updateCommonProfileSection,
  uploadOfficialDocument,
} from '../../services/presumeApi';
import {
  countryFlag,
  FIELD_LIMITS,
  formatDisplayAmount,
  inferDefaultCurrency,
  limitText,
} from '../../utils/docsHelpers';

type AppStageStatus =
  | 'Draft'
  | 'Form Completed'
  | 'Docs Uploaded'
  | 'Submitted'
  | 'Under Review'
  | 'Offer';

interface ApplicationRow {
  id: string;
  university: string;
  country: string;
  course: string;
  portalApplicationId: string;
  submissionDate: string;
  deadline: string;
  appFee: string;
  portalUrl: string;
  notes: string;
  status: AppStageStatus;
  rawStatus: string;
  executiveName: string;
  lastUpdatedDate: string;
  currentStepIndex: number;
}

const STEP_LIST: Array<{ num: number; title: string; dbStatus: AppStageStatus }> = [
  { num: 1, title: 'Draft', dbStatus: 'Draft' },
  { num: 2, title: 'Form Completed', dbStatus: 'Form Completed' },
  { num: 3, title: 'Docs Uploaded', dbStatus: 'Docs Uploaded' },
  { num: 4, title: 'Submitted', dbStatus: 'Submitted' },
  { num: 5, title: 'Under Review', dbStatus: 'Under Review' },
  { num: 6, title: 'Offer', dbStatus: 'Offer' },
];

function mapDbStatusToStep(raw?: string): { status: AppStageStatus; step: number } {
  const v = (raw || '').toLowerCase();
  if (v.includes('offer') || v.includes('accept')) return { status: 'Offer', step: 6 };
  if (v.includes('review') || v.includes('evaluat')) return { status: 'Under Review', step: 5 };
  if (v.includes('submit')) return { status: 'Submitted', step: 4 };
  if (v.includes('doc')) return { status: 'Docs Uploaded', step: 3 };
  if (v.includes('form')) return { status: 'Form Completed', step: 2 };
  return { status: 'Draft', step: 1 };
}

const readFileAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });

export const DocsApplicationsView: React.FC = () => {
  const { students: allStudents, refreshProfiles } = useDocsPortal();
  const { selectedStudent: wfSelected, routeViewMode } = useUpGradWorkflow();

  const [scope, setScope] = useSessionState<'stage' | 'all'>('upgrad_applications_scope_v1', 'stage');
  const stageStudents = useMemo(
    () => allStudents.filter((st) => Math.max(1, Number(st.stageNumber) || 1) === 5),
    [allStudents]
  );
  const students = scope === 'stage' ? stageStudents : allStudents.filter((st) => st.stageNumber <= 7);

  const [selectedStudent, setSelectedStudent] = usePersistedSelectedStudent(
    'applications',
    allStudents,
    wfSelected,
    routeViewMode
  );
  const [profile, setProfile] = useState<CommonStudentProfile | null>(null);
  const [apps, setApps] = useState<ApplicationRow[]>([]);
  const [selectedAppId, setSelectedAppId] = useSessionState<string>('upgrad_applications_app_v1', '');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const [showAppModal, setShowAppModal] = useState(false);
  const [editingAppId, setEditingAppId] = useState<string | null>(null);
  const [appForm, setAppForm] = useState({
    university_name: '',
    program_name: '',
    portal_application_id: '',
    submission_date: new Date().toISOString().slice(0, 10),
    deadline: '',
    application_fee: '',
    portal_url: '',
    notes: '',
    status: 'Draft' as AppStageStatus,
  });

  const [showOfficialModal, setShowOfficialModal] = useState(false);
  const [officialForm, setOfficialForm] = useState({
    docType: 'Submission Proof',
    title: '',
    universityName: '',
    amount: '',
    referenceNo: '',
    notes: '',
    fileName: '',
    dataUrl: '',
  });
  const [previewUrl, setPreviewUrl] = useState<{ title: string; url: string } | null>(null);

  const { lockState, isUnlocked, refreshLock } = useUpgradSectionLock(
    selectedStudent?.id,
    'applications'
  );

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  const loadStudentApps = async (st: DocsStudentRecord) => {
    const p = await fetchCommonProfileById(st.id);
    if (!p) return;
    setProfile(p);
    const mapped: ApplicationRow[] = (p.applications || []).map((a: any) => {
      const { status, step } = mapDbStatusToStep(a.status);
      return {
        id: a.id,
        university: a.university_name,
        country: p.country || st.country,
        course: a.program_name,
        portalApplicationId: a.portal_application_id || '-',
        submissionDate: a.submission_date || '-',
        deadline: a.deadline || '-',
        appFee: a.application_fee || '-',
        portalUrl: a.portal_url || '',
        notes: a.notes || '',
        status,
        rawStatus: a.status || 'Draft',
        executiveName: a.assigned_executive || 'Team',
        lastUpdatedDate: a.updated_at ? String(a.updated_at).slice(0, 10) : '-',
        currentStepIndex: step,
      };
    });
    setApps(mapped);
    if (mapped.length > 0) setSelectedAppId((prev) => (mapped.some((m) => m.id === prev) ? prev : mapped[0].id));
  };

  useEffect(() => {
    if (!selectedStudent) {
      setProfile(null);
      setApps([]);
      setSelectedAppId('');
      return;
    }
    void loadStudentApps(selectedStudent);
  }, [selectedStudent?.id]);

  const activeApp = apps.find((a) => a.id === selectedAppId) || apps[0] || null;
  const officialDocs = profile?.official_documents || [];

  const handleSaveApp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !isUnlocked) return;
    try {
      await updateCommonProfileSection(
        selectedStudent.id,
        'applications',
        { ...(editingAppId ? { id: editingAppId } : {}), ...appForm },
        'applications'
      );
      await loadStudentApps(selectedStudent);
      await refreshProfiles();
      setShowAppModal(false);
      setEditingAppId(null);
      showToast(editingAppId ? 'Application updated.' : 'Application added.');
    } catch (err: any) {
      showToast(err?.message || 'Could not save application.');
    }
  };

  const handleStepChange = async (app: ApplicationRow, step: { num: number; dbStatus: AppStageStatus }) => {
    if (!selectedStudent || !isUnlocked) return;
    try {
      await updateCommonProfileSection(
        selectedStudent.id,
        'applications',
        { id: app.id, status: step.dbStatus },
        'applications'
      );
      await loadStudentApps(selectedStudent);
      await refreshProfiles();
      showToast(`Application moved to ${step.dbStatus}.`);
    } catch (err: any) {
      showToast(err?.message || 'Could not update application status.');
    }
  };

  const handleDeleteApp = async (appId: string) => {
    if (!selectedStudent || !isUnlocked) return;
    if (!window.confirm('Delete this application entry?')) return;
    try {
      await deleteApplicationRow(selectedStudent.id, appId);
      await loadStudentApps(selectedStudent);
      await refreshProfiles();
      showToast('Application deleted.');
    } catch (err: any) {
      showToast(err?.message || 'Could not delete application.');
    }
  };

  const handleUploadOfficial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !isUnlocked || !officialForm.dataUrl) return;
    try {
      await uploadOfficialDocument(selectedStudent.id, {
        applicationId: activeApp?.id,
        universityName: officialForm.universityName || activeApp?.university || '',
        docType: officialForm.docType,
        title: officialForm.title || officialForm.fileName,
        fileName: officialForm.fileName,
        dataUrl: officialForm.dataUrl,
        amount: officialForm.amount,
        referenceNo: officialForm.referenceNo,
        notes: officialForm.notes,
        upgradSection: 'applications',
      });
      await loadStudentApps(selectedStudent);
      await refreshProfiles();
      setShowOfficialModal(false);
      setOfficialForm({
        docType: 'Submission Proof',
        title: '',
        universityName: '',
        amount: '',
        referenceNo: '',
        notes: '',
        fileName: '',
        dataUrl: '',
      });
      showToast('Official document uploaded.');
    } catch (err: any) {
      showToast(err?.message || 'Could not upload document.');
    }
  };

  const directoryStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter(
      (st) =>
        !q ||
        st.name.toLowerCase().includes(q) ||
        st.studentId.toLowerCase().includes(q) ||
        st.preferredCourse.toLowerCase().includes(q)
    );
  }, [students, search]);

  if (!selectedStudent) {
    return (
      <div className="p-2.5 sm:p-4 max-w-[1536px] mx-auto space-y-3 select-none">
        <div className="bg-white border border-[#e5edf5] rounded-[8px] p-2.5 shadow-xs flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
            <button
              onClick={() => setScope('stage')}
              className={`px-3 py-1.5 rounded-[5px] font-semibold cursor-pointer ${
                scope === 'stage' ? 'bg-[#087cf5] text-white shadow-xs' : 'bg-slate-50 text-[#52627a]'
              }`}
            >
              Stage 5 · Applications Queue ({stageStudents.length})
            </button>
            <button
              onClick={() => setScope('all')}
              className={`px-3 py-1.5 rounded-[5px] font-semibold cursor-pointer ${
                scope === 'all' ? 'bg-[#087cf5] text-white shadow-xs' : 'bg-slate-50 text-[#52627a]'
              }`}
            >
              All upGrad Profiles ({allStudents.filter((s) => s.stageNumber <= 7).length})
            </button>
          </div>
        </div>

        <div className="bg-white border border-[#e2e8f0] rounded-[10px] p-4 shadow-xs flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-[#087cf5] flex items-center justify-center shrink-0">
              <Send className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-[17px] font-bold text-[#101d37]">University Applications Submission</h2>
              <p className="text-[11.5px] text-slate-500 mt-0.5">
                Track university portal lodgements, submission proofs, and application fee receipts.
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-blue-50 text-[#087cf5] border border-blue-200 text-[10.5px] font-bold">
            {directoryStudents.length} student(s)
          </span>
        </div>

        <div className="bg-white border border-[#e2e8f0] rounded-[9px] p-2.5 shadow-xs">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student..."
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
                <th className="py-2.5 px-3">Destination &amp; Course</th>
                <th className="py-2.5 px-3">Applications</th>
                <th className="py-2.5 px-3">Lock / Request Edit</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {directoryStudents.map((st, idx) => (
                <tr key={st.id} onClick={() => setSelectedStudent(st)} className="hover:bg-blue-50/30 cursor-pointer">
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
                    <div>{countryFlag(st.country)} {st.country}</div>
                    <div className="text-[10px] text-slate-500">{st.preferredCourse}</div>
                  </td>
                  <td className="py-3 px-3 font-semibold text-[#087cf5]">{st.applications.length} filed</td>
                  <td className="py-3 px-3" onClick={(e) => e.stopPropagation()}>
                    <QuickRequestEditBadge
                      studentId={st.id}
                      studentName={st.name}
                      section="applications"
                      sectionLabel="Applications"
                      lockState={st.upgradLocks?.applications}
                      onRequested={() => void refreshProfiles()}
                    />
                  </td>
                  <td className="py-3 px-3 text-right">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedStudent(st);
                      }}
                      className="px-2.5 py-1 rounded-[5px] bg-[#087cf5] hover:bg-[#006ee6] text-white text-[10.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      Open Applications <ArrowRight className="w-3 h-3" />
                    </button>
                  </td>
                </tr>
              ))}
              {directoryStudents.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400 text-[11.5px]">
                    No upGrad students currently in Applications. Switch to "All upGrad Profiles" above to inspect others.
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
    <div className="p-2.5 sm:p-4 max-w-[1536px] mx-auto space-y-3 pb-8 select-none">
      {toast && (
        <div className="fixed top-16 right-5 z-[70] bg-[#07182c] text-white text-xs px-4 py-2.5 rounded-lg shadow-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      <div className="bg-white border border-[#e2e8f0] rounded-[10px] px-4 py-3 shadow-xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <button onClick={() => setSelectedStudent(null)} className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h2 className="text-[16px] font-bold text-[#101d37]">University Applications Submission</h2>
            <p className="text-[11px] text-slate-500">
              {selectedStudent.name} · {selectedStudent.studentId} · {countryFlag(selectedStudent.country)} {selectedStudent.country}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            disabled={!isUnlocked}
            onClick={() => {
              setEditingAppId(null);
              setAppForm({
                university_name: '',
                program_name: selectedStudent.preferredCourse || '',
                portal_application_id: '',
                submission_date: new Date().toISOString().slice(0, 10),
                deadline: '',
                application_fee: '',
                portal_url: '',
                notes: '',
                status: 'Draft',
              });
              setShowAppModal(true);
            }}
            className="px-3 py-1.5 rounded-[6px] bg-[#087cf5] hover:bg-[#006ee6] text-white text-[11px] font-bold inline-flex items-center gap-1 disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <Plus className="w-3.5 h-3.5" /> Add Application
          </button>
          <button
            type="button"
            disabled
            className="px-3 py-1.5 rounded-[6px] bg-slate-200 text-slate-400 text-[11px] font-bold inline-flex items-center gap-1.5 cursor-not-allowed"
          >
            <span>Proceed to Offer Letters</span> <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <UpgradSectionLockBanner
        studentId={selectedStudent.id}
        studentName={selectedStudent.name}
        section="applications"
        sectionLabel="Applications"
        lockState={lockState}
        onRefresh={refreshLock}
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3 items-start">
        <div className="xl:col-span-8 space-y-3">
          {/* Applications table */}
          <div className="bg-white border border-[#e2e8f0] rounded-[9px] shadow-xs overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-[13px] font-bold text-[#101d37]">Applications Dossier ({apps.length})</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#f8fafc] border-b border-slate-200 text-slate-500 uppercase text-[10px]">
                  <tr>
                    <th className="py-2.5 px-3">University &amp; Course</th>
                    <th className="py-2.5 px-3">Portal App ID</th>
                    <th className="py-2.5 px-3">Fee / Deadline</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {apps.map((app) => (
                    <tr
                      key={app.id}
                      onClick={() => setSelectedAppId(app.id)}
                      className={`cursor-pointer hover:bg-blue-50/40 ${activeApp?.id === app.id ? 'bg-blue-50/60' : ''}`}
                    >
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-[#101d37] flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-[#087cf5]" /> {app.university}
                        </div>
                        <div className="text-[10.5px] text-slate-500">{app.course}</div>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px]">{app.portalApplicationId}</td>
                      <td className="py-2.5 px-3 text-[11px]">
                        <div>{formatDisplayAmount(app.appFee, app.country, 'application_fee')}</div>
                        <div className="text-[10px] text-slate-500 flex items-center gap-1"><Calendar className="w-3 h-3" /> {app.deadline}</div>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#087cf5] border border-blue-200 text-[10px] font-bold">
                          {app.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-1">
                          {app.portalUrl && (
                            <a href={app.portalUrl} target="_blank" rel="noreferrer" className="p-1 text-[#087cf5]" title="Open University Portal">
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                          <button
                            disabled={!isUnlocked}
                            onClick={() => {
                              setEditingAppId(app.id);
                              setAppForm({
                                university_name: app.university,
                                program_name: app.course,
                                portal_application_id: app.portalApplicationId,
                                submission_date: app.submissionDate,
                                deadline: app.deadline,
                                application_fee: app.appFee,
                                portal_url: app.portalUrl,
                                notes: app.notes,
                                status: app.status,
                              });
                              setShowAppModal(true);
                            }}
                            className="p-1 text-slate-600 hover:text-[#087cf5] disabled:opacity-35 disabled:cursor-not-allowed"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            disabled={!isUnlocked}
                            onClick={() => void handleDeleteApp(app.id)}
                            className="p-1 text-rose-500 hover:text-rose-700 disabled:opacity-35 disabled:cursor-not-allowed"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {apps.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400">No applications recorded yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Official Documents */}
          <div className="bg-white border border-[#e2e8f0] rounded-[9px] shadow-xs overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FolderOpen className="w-4 h-4 text-violet-600" />
                <h3 className="text-[13px] font-bold text-[#101d37]">Official Application Proofs &amp; Receipts ({officialDocs.length})</h3>
              </div>
              <button
                disabled={!isUnlocked}
                onClick={() => setShowOfficialModal(true)}
                className="px-2.5 py-1 rounded-[5px] bg-violet-600 text-white text-[11px] font-semibold inline-flex items-center gap-1 disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <Upload className="w-3 h-3" /> Upload Proof / Receipt
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {officialDocs.map((doc: any) => (
                <div key={doc.id} className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {doc.doc_type === 'Payment Receipt' ? (
                      <Receipt className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <FileCheck className="w-4 h-4 text-[#087cf5] shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="font-bold text-[#101d37] truncate">{doc.title}</div>
                      <div className="text-[10px] text-slate-500">
                        {doc.doc_type} · {doc.university_name || '-'} {doc.reference_no ? `· Ref: ${doc.reference_no}` : ''}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => setPreviewUrl({ title: doc.title, url: doc.file_url })}
                      className="px-2 py-1 rounded bg-blue-50 text-[#087cf5] border border-blue-200 text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Eye className="w-3 h-3" /> Preview
                    </button>
                    <a
                      href={`${doc.file_url}${doc.file_url?.includes('?') ? '&' : '?'}download=1&name=${encodeURIComponent(doc.file_name || doc.title)}`}
                      className="px-2 py-1 rounded bg-slate-50 text-slate-700 border border-slate-200 text-[10px] font-semibold inline-flex items-center gap-1"
                    >
                      <Download className="w-3 h-3" />
                    </a>
                    <button
                      disabled={!isUnlocked}
                      onClick={async () => {
                        await deleteOfficialDocument(selectedStudent.id, doc.id);
                        await loadStudentApps(selectedStudent);
                      }}
                      className="p-1 text-rose-500 disabled:opacity-35 disabled:cursor-not-allowed"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
              {officialDocs.length === 0 && (
                <div className="p-6 text-center text-xs text-slate-400">No official application proofs or payment receipts uploaded yet.</div>
              )}
            </div>
          </div>
        </div>

        {/* Right: 6-step pipeline */}
        <div className="xl:col-span-4 space-y-3">
          <div className="bg-white border border-[#e2e8f0] rounded-[9px] p-4 shadow-xs space-y-3">
            <h3 className="text-[13px] font-bold text-[#101d37] border-b border-slate-100 pb-2">
              Application Submission Stepper
            </h3>
            {activeApp ? (
              <div className="space-y-2">
                <div className="text-xs font-bold text-[#087cf5]">{activeApp.university}</div>
                <div className="text-[11px] text-slate-500 pb-2">{activeApp.course}</div>
                {STEP_LIST.map((step) => {
                  const done = activeApp.currentStepIndex >= step.num;
                  return (
                    <button
                      key={step.num}
                      type="button"
                      disabled={!isUnlocked}
                      onClick={() => void handleStepChange(activeApp, step)}
                      className={`w-full flex items-center justify-between p-2 rounded-lg border text-xs transition-colors ${
                        done ? 'bg-emerald-50 border-emerald-200 text-emerald-900 font-semibold' : 'bg-slate-50 border-slate-200 text-slate-600'
                      } disabled:opacity-75 disabled:cursor-not-allowed`}
                    >
                      <span className="flex items-center gap-2">
                        <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                          done ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
                        }`}>
                          {done ? <Check className="w-3 h-3" /> : step.num}
                        </span>
                        {step.title}
                      </span>
                      {done && <span className="text-[10px] text-emerald-700">Done</span>}
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-400">Select or add an application to inspect its progress steps.</p>
            )}
          </div>
        </div>
      </div>

      {/* Add / Edit App Modal */}
      {showAppModal && isUnlocked && (
        <ModalOverlay className="fixed inset-0 z-[70] bg-slate-900/45 flex items-center justify-center p-4">
          <form onSubmit={handleSaveApp} className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-lg p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-sm font-bold text-[#101d37]">{editingAppId ? 'Edit Application' : 'Add Application'}</h3>
              <button type="button" onClick={() => setShowAppModal(false)}><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <label className="col-span-2">
                <span className="block text-slate-500 mb-1">University Name *</span>
                <input required maxLength={FIELD_LIMITS.universityName} value={appForm.university_name} onChange={(e) => setAppForm((p) => ({ ...p, university_name: limitText(e.target.value, FIELD_LIMITS.universityName) }))} className="w-full px-2.5 py-1.5 border border-slate-300 rounded" />
              </label>
              <label className="col-span-2">
                <span className="block text-slate-500 mb-1">Program *</span>
                <input required maxLength={FIELD_LIMITS.courseName} value={appForm.program_name} onChange={(e) => setAppForm((p) => ({ ...p, program_name: limitText(e.target.value, FIELD_LIMITS.courseName) }))} className="w-full px-2.5 py-1.5 border border-slate-300 rounded" />
              </label>
              <label>
                <span className="block text-slate-500 mb-1">Portal App ID</span>
                <input value={appForm.portal_application_id} onChange={(e) => setAppForm((p) => ({ ...p, portal_application_id: e.target.value }))} className="w-full px-2.5 py-1.5 border border-slate-300 rounded" />
              </label>
              <div>
                <span className="block text-slate-500 mb-1">Application Fee</span>
                <CurrencyAmountInput value={appForm.application_fee} onChange={(v) => setAppForm((p) => ({ ...p, application_fee: v }))} defaultCurrency={inferDefaultCurrency(selectedStudent.country, 'application_fee')} />
              </div>
              <label>
                <span className="block text-slate-500 mb-1">Deadline</span>
                <input value={appForm.deadline} onChange={(e) => setAppForm((p) => ({ ...p, deadline: e.target.value }))} className="w-full px-2.5 py-1.5 border border-slate-300 rounded" />
              </label>
              <label>
                <span className="block text-slate-500 mb-1">Status</span>
                <select value={appForm.status} onChange={(e) => setAppForm((p) => ({ ...p, status: e.target.value as AppStageStatus }))} className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white">
                  {STEP_LIST.map((s) => <option key={s.dbStatus} value={s.dbStatus}>{s.dbStatus}</option>)}
                </select>
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAppModal(false)} className="px-3 py-1.5 border border-slate-300 rounded text-xs">Cancel</button>
              <button type="submit" className="px-4 py-1.5 bg-[#087cf5] text-white rounded text-xs font-bold">Save</button>
            </div>
          </form>
        </ModalOverlay>
      )}

      {/* Upload Official Doc Modal */}
      {showOfficialModal && isUnlocked && (
        <ModalOverlay className="fixed inset-0 z-[70] bg-slate-900/45 flex items-center justify-center p-4">
          <form onSubmit={handleUploadOfficial} className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-md p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-sm font-bold text-[#101d37]">Upload Official Proof / Receipt</h3>
              <button type="button" onClick={() => setShowOfficialModal(false)}><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-2.5 text-xs">
              <label className="block">
                <span className="block text-slate-500 mb-1">Document Type</span>
                <select value={officialForm.docType} onChange={(e) => setOfficialForm((p) => ({ ...p, docType: e.target.value }))} className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white">
                  <option>Submission Proof</option>
                  <option>Payment Receipt</option>
                  <option>University Document</option>
                </select>
              </label>
              <label className="block">
                <span className="block text-slate-500 mb-1">Title *</span>
                <input required value={officialForm.title} onChange={(e) => setOfficialForm((p) => ({ ...p, title: e.target.value }))} className="w-full px-2.5 py-1.5 border border-slate-300 rounded" />
              </label>
              <label className="block">
                <span className="block text-slate-500 mb-1">File (PDF / Image) *</span>
                <input
                  required
                  type="file"
                  accept="image/*,.pdf"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const dataUrl = await readFileAsDataUrl(file);
                    setOfficialForm((p) => ({ ...p, fileName: file.name, dataUrl }));
                  }}
                />
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowOfficialModal(false)} className="px-3 py-1.5 border border-slate-300 rounded text-xs">Cancel</button>
              <button type="submit" disabled={!officialForm.dataUrl} className="px-4 py-1.5 bg-violet-600 text-white rounded text-xs font-bold disabled:opacity-50">Upload</button>
            </div>
          </form>
        </ModalOverlay>
      )}

      {previewUrl && (
        <ModalOverlay className="fixed inset-0 z-[70] bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl h-[82vh] flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <div className="font-bold text-sm text-[#101d37]">{previewUrl.title}</div>
              <button onClick={() => setPreviewUrl(null)}><X className="w-4 h-4" /></button>
            </div>
            <iframe src={previewUrl.url} title={previewUrl.title} className="flex-1 w-full bg-slate-50" />
          </div>
        </ModalOverlay>
      )}
    </div>
  );
};
