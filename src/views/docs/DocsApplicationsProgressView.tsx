import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Award,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Lock,
  RefreshCw,
  Save,
  Search,
  Send,
  X,
} from 'lucide-react';
import { useDocsPortal } from '../../context/DocsPortalContext';
import { useUpGradWorkflow } from '../../context/UpGradWorkflowContext';
import { useUpgradSectionLock } from '../../hooks/useUpgradSectionLock';
import {
  QuickRequestEditBadge,
  UpgradSectionLockBanner,
} from '../../components/locks/UpgradSectionLockBanner';
import { ModalOverlay } from '../../components/common/ModalOverlay';
import {
  computeSectionCounts,
  getApplicationsProgressStatus,
  SectionFilterKey,
  SectionHeaderCards,
  StudentDropToggleButton,
} from '../../components/common/SectionHeaderCards';
import { CounsellorFilterHeader } from '../../components/common/CounsellorFilterHeader';
import { matchesCounsellorFilter } from '../../constants/counsellors';
import {
  addProfileTimelineActivity,
  CommonStudentProfile,
  DocsStudentRecord,
  fetchCommonProfileById,
  updateCommonProfileSection,
} from '../../services/presumeApi';

export const PROGRESS_STAGES = [
  'Submitted',
  'Under Review',
  'Additional Docs Requested',
  'Interview Scheduled',
  'Waitlisted',
  'Offer Letter Received',
  'Rejected',
] as const;

export type ApplicationProgressStage = (typeof PROGRESS_STAGES)[number];

const PRE_SUBMIT_STATUSES = new Set(['draft', 'form completed', 'docs uploaded', '']);

export function normalizeApplicationStage(raw?: string | null): ApplicationProgressStage {
  const s = String(raw || '').trim();
  if (!s) return 'Submitted';
  if (/offer|accept/i.test(s)) return 'Offer Letter Received';
  if (/reject|declin/i.test(s)) return 'Rejected';
  if (/waitlist/i.test(s)) return 'Waitlisted';
  if (/interview/i.test(s)) return 'Interview Scheduled';
  if (/additional|doc/i.test(s) && !/docs uploaded/i.test(s)) return 'Additional Docs Requested';
  if (/under review|review/i.test(s)) return 'Under Review';
  return 'Submitted';
}

export function isSubmittedApplicationStatus(raw?: string | null): boolean {
  const s = String(raw || '').trim().toLowerCase();
  if (!s || PRE_SUBMIT_STATUSES.has(s)) return false;
  return true;
}

function stageBadgeClass(stage: ApplicationProgressStage): string {
  switch (stage) {
    case 'Offer Letter Received':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'Rejected':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    case 'Interview Scheduled':
      return 'bg-violet-50 text-violet-700 border-violet-200';
    case 'Additional Docs Requested':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'Waitlisted':
      return 'bg-orange-50 text-orange-700 border-orange-200';
    case 'Under Review':
      return 'bg-sky-50 text-sky-700 border-sky-200';
    default:
      return 'bg-blue-50 text-blue-700 border-blue-200';
  }
}

export const DocsApplicationsProgressView: React.FC = () => {
  const {
    students,
    selectedCounsellor,
    selectedStudentId,
    setSelectedStudentId,
    refreshProfiles,
    loading,
  } = useDocsPortal();
  const { navigate } = useUpGradWorkflow();

  const [statusFilter, setStatusFilter] = useState<SectionFilterKey>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<string>('ALL');
  const [liveProfile, setLiveProfile] = useState<CommonStudentProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);

  const [draftStages, setDraftStages] = useState<Record<string, ApplicationProgressStage>>({});
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});
  const [savingAppId, setSavingAppId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [confirmOfferApp, setConfirmOfferApp] = useState<any | null>(null);

  const trackingStudents = useMemo(
    () => students.filter((s) => matchesCounsellorFilter(s, selectedCounsellor)),
    [students, selectedCounsellor]
  );

  const progressCounts = useMemo(
    () => computeSectionCounts(trackingStudents, getApplicationsProgressStatus),
    [trackingStudents]
  );

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return trackingStudents.filter((s) => {
      if (statusFilter !== 'all' && getApplicationsProgressStatus(s) !== statusFilter) {
        return false;
      }
      const submittedApps = (s.applications || []).filter((a) =>
        isSubmittedApplicationStatus(a.status)
      );
      if (stageFilter !== 'ALL') {
        const hasStage = submittedApps.some(
          (a) => normalizeApplicationStage(a.status) === stageFilter
        );
        if (!hasStage) return false;
      }
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.studentId.toLowerCase().includes(q) ||
        (s.phone || '').toLowerCase().includes(q) ||
        (s.country || '').toLowerCase().includes(q) ||
        (s.counsellor || '').toLowerCase().includes(q) ||
        submittedApps.some(
          (a) =>
            (a.university || '').toLowerCase().includes(q) ||
            (a.program || '').toLowerCase().includes(q)
        )
      );
    });
  }, [trackingStudents, statusFilter, searchQuery, stageFilter]);

  const selectedStudent: DocsStudentRecord | null = useMemo(() => {
    return (
      filteredStudents.find((s) => s.id === selectedStudentId) ||
      trackingStudents.find((s) => s.id === selectedStudentId) ||
      filteredStudents[0] ||
      trackingStudents[0] ||
      null
    );
  }, [filteredStudents, trackingStudents, selectedStudentId]);

  const { lockState, isUnlocked, refreshLock } = useUpgradSectionLock(
    selectedStudent?.id,
    'applications'
  );

  const loadProfile = async (studentId: string) => {
    setLoadingProfile(true);
    try {
      const p = await fetchCommonProfileById(studentId);
      setLiveProfile(p);
      const nextStages: Record<string, ApplicationProgressStage> = {};
      const nextNotes: Record<string, string> = {};
      for (const app of p.applications || []) {
        if (isSubmittedApplicationStatus(app.status)) {
          nextStages[app.id] = normalizeApplicationStage(app.status);
          nextNotes[app.id] = app.notes || '';
        }
      }
      setDraftStages(nextStages);
      setDraftNotes(nextNotes);
    } catch {
      setLiveProfile(null);
    } finally {
      setLoadingProfile(false);
    }
  };

  useEffect(() => {
    if (!selectedStudent?.id) {
      setLiveProfile(null);
      setDraftStages({});
      setDraftNotes({});
      return;
    }
    loadProfile(selectedStudent.id);
  }, [selectedStudent?.id]);

  const submittedApplications = useMemo(() => {
    const rawApps = liveProfile?.applications || selectedStudent?.rawProfile?.applications || [];
    return rawApps.filter((a: any) => isSubmittedApplicationStatus(a.status));
  }, [liveProfile, selectedStudent]);

  const persistApplicationUpdate = async (
    app: any,
    nextStage: ApplicationProgressStage,
    nextNote: string
  ) => {
    if (!selectedStudent) return;
    setSavingAppId(app.id);
    setFeedback(null);
    try {
      await updateCommonProfileSection(
        selectedStudent.id,
        'applications',
        {
          id: app.id,
          status: nextStage,
          notes: nextNote,
        },
        'applications'
      );

      if (nextStage === 'Offer Letter Received') {
        const existingOffers = liveProfile?.offers || selectedStudent.rawProfile?.offers || [];
        const hasOfferForUni = existingOffers.some(
          (o: any) =>
            String(o.university_name || '').trim().toLowerCase() ===
            String(app.university_name || '').trim().toLowerCase()
        );
        if (!hasOfferForUni) {
          await updateCommonProfileSection(
            selectedStudent.id,
            'offers',
            {
              university_name: app.university_name,
              offer_type: 'Unconditional Offer',
              received_date: new Date().toISOString().slice(0, 10),
              seat_confirmed: false,
              status: 'Received',
            },
            'applications'
          );
        }

        await updateCommonProfileSection(
          selectedStudent.id,
          'profile',
          {
            stage_number: Math.max(6, Number(liveProfile?.stage_number || selectedStudent.stageNumber || 5)),
            current_stage: 'Offer Letter Received',
            overall_status: 'Offer Received',
          },
          'applications'
        );

        await addProfileTimelineActivity(
          selectedStudent.id,
          'Offer Letter Received',
          `${app.university_name} (${app.program_name}) moved to Offer Letter Received.`,
          'applications'
        );
      } else {
        await addProfileTimelineActivity(
          selectedStudent.id,
          'Application Stage Saved',
          `${app.university_name} (${app.program_name}) updated to "${nextStage}".`,
          'applications'
        );
      }

      await Promise.all([loadProfile(selectedStudent.id), refreshProfiles()]);
      setFeedback({
        type: 'success',
        text:
          nextStage === 'Offer Letter Received'
            ? `Saved! ${app.university_name} is now in Offer Letter Received so you can upload its offer PDF.`
            : `Saved stage "${nextStage}" for ${app.university_name}.`,
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.message || 'Failed to save application progress.',
      });
    } finally {
      setSavingAppId(null);
      setConfirmOfferApp(null);
    }
  };

  const handleSaveClick = (app: any) => {
    if (!isUnlocked) return;
    const savedStage = normalizeApplicationStage(app.status);
    const targetStage = draftStages[app.id] || savedStage;
    const targetNote = draftNotes[app.id] ?? app.notes ?? '';

    if (targetStage === 'Offer Letter Received' && savedStage !== 'Offer Letter Received') {
      setConfirmOfferApp({ ...app, _targetNote: targetNote });
      return;
    }

    persistApplicationUpdate(app, targetStage, targetNote);
  };

  return (
    <div className="p-2.5 sm:p-4 lg:p-5 w-full min-w-0 space-y-4 pb-8">
      {/* Header Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-blue-50 text-[#087cf5] border border-blue-200">
              <Activity className="w-4 h-4" />
            </span>
            <div>
              <h1 className="text-[16px] font-bold text-[#101d37]">Applications Progress</h1>
              <p className="text-[12px] text-slate-500">
                Track submitted university applications, adjust live decisions, and click Save to commit changes.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('applications', selectedStudent?.id)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[12px] font-semibold text-slate-700 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5 text-[#087cf5]" />
            <span>Submit Applications</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('offer-letters', selectedStudent?.id)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-[12px] font-semibold text-emerald-700 cursor-pointer"
          >
            <Award className="w-3.5 h-3.5" />
            <span>Offer Letters</span>
          </button>

          <button
            type="button"
            onClick={() => {
              refreshProfiles();
              if (selectedStudent?.id) loadProfile(selectedStudent.id);
              refreshLock();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[12px] font-semibold text-slate-700 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingProfile || loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          {selectedStudent && (
            <UpgradSectionLockBanner
              studentId={selectedStudent.id}
              studentName={selectedStudent.name}
              section="applications"
              sectionLabel="Applications Progress"
              lockState={lockState}
              onRefresh={refreshLock}
            />
          )}
        </div>
      </div>

      {/* Counsellor Filter Bar */}
      <CounsellorFilterHeader students={students} />

      {/* KPI Filter Cards */}
      <SectionHeaderCards
        totalLabel="Total Students"
        doneLabel="Offer Received"
        pendingLabel="Pending / In Review"
        droppedLabel="Dropped / Rejected"
        counts={progressCounts}
        activeFilter={statusFilter}
        onSelectFilter={setStatusFilter}
      />

      {feedback && (
        <div
          className={`flex items-center justify-between gap-2 px-4 py-2.5 rounded-lg border text-[12px] font-medium ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-0.5 opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start min-w-0">
        {/* Left Student Queue */}
        <div className="xl:col-span-4 min-w-0 w-full bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
          <div className="p-3 border-b border-slate-100 space-y-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search student or university..."
                className="w-full pl-8 pr-3 py-1.5 text-[12px] border border-slate-200 rounded-lg focus:outline-none focus:border-[#087cf5]"
              />
            </div>
            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 text-[12px] border border-slate-200 rounded-lg bg-slate-50 focus:outline-none focus:border-[#087cf5]"
            >
              <option value="ALL">All Submitted Stages</option>
              {PROGRESS_STAGES.map((st) => (
                <option key={st} value={st}>
                  {st === 'Offer Letter Received' ? 'Offer (Offer Letter Received)' : st}
                </option>
              ))}
            </select>
          </div>

          <div className="max-h-[600px] overflow-y-auto divide-y divide-slate-100">
            {filteredStudents.length === 0 ? (
              <div className="p-6 text-center text-[12px] text-slate-500">
                No students with submitted applications yet. Submit at least one application in{' '}
                <button
                  type="button"
                  onClick={() => navigate('applications')}
                  className="text-[#087cf5] font-semibold hover:underline cursor-pointer"
                >
                  Submit Applications
                </button>{' '}
                to track progress here.
              </div>
            ) : (
              filteredStudents.map((student) => {
                const isActive = selectedStudent?.id === student.id;
                const submittedCount = (student.applications || []).filter((a) =>
                  isSubmittedApplicationStatus(a.status)
                ).length;
                const offerCount = (student.applications || []).filter(
                  (a) => normalizeApplicationStage(a.status) === 'Offer Letter Received'
                ).length;
                const isClosedNoMore = student.overallStatus === 'Applications Closed';

                return (
                  <button
                    key={student.id}
                    type="button"
                    onClick={() => {
                      setSelectedStudentId(student.id);
                      setFeedback(null);
                    }}
                    className={`w-full text-left p-3.5 transition-colors cursor-pointer ${
                      isActive ? 'bg-blue-50/80 border-l-4 border-l-[#087cf5]' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[13px] font-bold text-[#101d37]">{student.name}</div>
                        <div className="text-[11px] text-slate-500">
                          {student.studentId} · {student.country}
                        </div>
                        <span className="mt-1 inline-flex items-center px-2 py-0.5 rounded-full bg-blue-50 text-[#087cf5] border border-blue-200 text-[9.5px] font-bold">
                          {student.counsellor}
                        </span>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10.5px] font-semibold shrink-0">
                        {submittedCount} Submitted
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      {offerCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold">
                          {offerCount} Offer{offerCount > 1 ? 's' : ''}
                        </span>
                      )}
                      {isClosedNoMore && (
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-semibold">
                          Applications Closed
                        </span>
                      )}
                      {student.overallStatus === 'Completed' && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-semibold">
                          Profile Completed
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Application Progress Cards */}
        <div className="xl:col-span-8 min-w-0 w-full space-y-3">
          {!selectedStudent ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-slate-500 text-[13px]">
              Select a student profile with submitted applications to inspect and update progress.
            </div>
          ) : (
            <>
              {/* Selected Student Summary & Lock Banner */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-[15px] font-bold text-[#101d37]">
                        {selectedStudent.name}
                      </h2>
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold">
                        {selectedStudent.studentId}
                      </span>
                      {selectedStudent.overallStatus === 'Applications Closed' && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-semibold">
                          No More Applications
                        </span>
                      )}
                    </div>
                    <p className="text-[12px] text-slate-500 mt-0.5">
                      {selectedStudent.country} · {selectedStudent.preferredCourse} ·{' '}
                      {selectedStudent.intake} · {submittedApplications.length} submitted{' '}
                      {submittedApplications.length === 1 ? 'application' : 'applications'}
                    </p>
                  </div>

                  {!isUnlocked && (
                    <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5">
                      <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span className="text-[11px] font-medium text-amber-800">
                        View-only monitoring mode. Request Admin unlock to save changes.
                      </span>
                      <QuickRequestEditBadge
                        studentId={selectedStudent.id}
                        studentName={selectedStudent.name}
                        section="applications"
                        sectionLabel="Applications Progress"
                        lockState={lockState}
                        onRequested={refreshLock}
                      />
                    </div>
                  )}
                  <StudentDropToggleButton
                    student={selectedStudent}
                    section="applications"
                    restoreStatus="Applications"
                    onUpdated={refreshProfiles}
                  />
                </div>
              </div>

              {/* Submitted Application Rows */}
              {submittedApplications.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-2.5 text-[13px] text-slate-500">
                  <p>No submitted applications recorded yet for {selectedStudent.name}.</p>
                  <button
                    type="button"
                    onClick={() => navigate('applications', selectedStudent.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#087cf5] hover:bg-[#006ee6] text-white text-xs font-bold cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Open in Submit Applications</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                submittedApplications.map((app: any) => {
                  const savedStage = normalizeApplicationStage(app.status);
                  const draftStage = draftStages[app.id] || savedStage;
                  const savedNote = app.notes || '';
                  const draftNote = draftNotes[app.id] ?? savedNote;
                  const isDirty = draftStage !== savedStage || draftNote !== savedNote;
                  const isSaving = savingAppId === app.id;

                  return (
                    <div
                      key={app.id}
                      className={`bg-white border rounded-xl p-4 shadow-xs transition-colors ${
                        isDirty ? 'border-blue-300 ring-1 ring-blue-100' : 'border-slate-200'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <Building2 className="w-4 h-4 text-[#087cf5]" />
                            <h3 className="text-[14px] font-bold text-[#101d37]">
                              {app.university_name}
                            </h3>
                            <span
                              className={`px-2 py-0.5 rounded-full border text-[10.5px] font-semibold ${stageBadgeClass(
                                savedStage
                              )}`}
                            >
                              Current: {savedStage === 'Offer Letter Received' ? 'Offer (Offer Letter Received)' : savedStage}
                            </span>
                            {isDirty && (
                              <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold">
                                Unsaved changes
                              </span>
                            )}
                          </div>
                          <div className="text-[12px] text-slate-600">{app.program_name}</div>
                          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 pt-0.5">
                            <span>Portal ID: {app.portal_application_id || '-'}</span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              Submitted: {app.submission_date || '-'}
                            </span>
                            {app.portal_url && (
                              <a
                                href={app.portal_url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-[#087cf5] hover:underline"
                              >
                                Portal Link
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </div>

                        {savedStage === 'Offer Letter Received' && (
                          <button
                            type="button"
                            onClick={() => navigate('offer-letters', selectedStudent.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11.5px] font-semibold cursor-pointer shrink-0"
                          >
                            <Award className="w-3.5 h-3.5" />
                            <span>Upload / View Offer PDF</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {/* Stage Step Pills */}
                      <div className="mt-3 pt-3 border-t border-slate-100">
                        <div className="text-[11px] font-semibold text-slate-500 mb-2">
                          Stage Pipeline (select a stage and click Save):
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {PROGRESS_STAGES.map((stage) => {
                            const selected = draftStage === stage;
                            return (
                              <button
                                key={stage}
                                type="button"
                                disabled={!isUnlocked || isSaving}
                                onClick={() =>
                                  setDraftStages((prev) => ({ ...prev, [app.id]: stage }))
                                }
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                                  selected
                                    ? stage === 'Offer Letter Received'
                                      ? 'bg-emerald-600 text-white border-emerald-600'
                                      : stage === 'Rejected'
                                      ? 'bg-rose-600 text-white border-rose-600'
                                      : 'bg-[#087cf5] text-white border-[#087cf5]'
                                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                                } ${!isUnlocked ? 'opacity-65 cursor-not-allowed' : 'cursor-pointer'}`}
                              >
                                {stage === 'Offer Letter Received' ? 'Offer' : stage}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Stage Dropdown, Notes & Explicit Save Button */}
                      <div className="mt-3 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
                        <div className="md:col-span-4">
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Stage Decision
                          </label>
                          <select
                            disabled={!isUnlocked || isSaving}
                            value={draftStage}
                            onChange={(e) =>
                              setDraftStages((prev) => ({
                                ...prev,
                                [app.id]: e.target.value as ApplicationProgressStage,
                              }))
                            }
                            className="w-full px-2.5 py-1.5 text-[12px] border border-slate-200 rounded-lg bg-white disabled:bg-slate-50 disabled:text-slate-500 focus:outline-none focus:border-[#087cf5]"
                          >
                            {PROGRESS_STAGES.map((st) => (
                              <option key={st} value={st}>
                                {st === 'Offer Letter Received' ? 'Offer (Offer Letter Received)' : st}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="md:col-span-6">
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Progress Notes
                          </label>
                          <div className="relative">
                            <FileText className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              disabled={!isUnlocked || isSaving}
                              value={draftNote}
                              onChange={(e) =>
                                setDraftNotes((prev) => ({ ...prev, [app.id]: e.target.value }))
                              }
                              placeholder="University feedback, missing docs, interview slot..."
                              className="w-full pl-8 pr-2.5 py-1.5 text-[12px] border border-slate-200 rounded-lg bg-white disabled:bg-slate-50 disabled:text-slate-500 focus:outline-none focus:border-[#087cf5]"
                            />
                          </div>
                        </div>

                        <div className="md:col-span-2 flex justify-end">
                          <button
                            type="button"
                            disabled={!isUnlocked || !isDirty || isSaving}
                            onClick={() => handleSaveClick(app)}
                            className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-bold transition-colors ${
                              isUnlocked && isDirty && !isSaving
                                ? 'bg-[#087cf5] hover:bg-[#006ee6] text-white shadow-xs cursor-pointer'
                                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                            }`}
                          >
                            <Save className="w-3.5 h-3.5" />
                            <span>{isSaving ? 'Saving…' : 'Save'}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </>
          )}
        </div>
      </div>

      {/* Confirmation Modal when setting stage to Offer Letter Received */}
      {confirmOfferApp && selectedStudent && (
        <ModalOverlay className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between bg-emerald-50/70">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-emerald-600" />
                <h3 className="text-[14px] font-bold text-[#101d37]">
                  Confirm Offer Letter Received
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setConfirmOfferApp(null)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-2.5 text-[12.5px] text-slate-700">
              <p>
                Mark <strong>{confirmOfferApp.university_name}</strong> ({confirmOfferApp.program_name}) for{' '}
                <strong>{selectedStudent.name}</strong> as <strong>Offer Letter Received</strong>?
              </p>
              <p className="text-[11.5px] text-slate-500">
                This will save the stage change, add this university to the Offer Letter Received
                section so an offer letter PDF can be uploaded, and keep all other applications active.
              </p>
            </div>

            <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                disabled={Boolean(savingAppId)}
                onClick={() => setConfirmOfferApp(null)}
                className="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(savingAppId)}
                onClick={() =>
                  persistApplicationUpdate(
                    confirmOfferApp,
                    'Offer Letter Received',
                    confirmOfferApp._targetNote || ''
                  )
                }
                className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {savingAppId ? 'Saving…' : 'Confirm & Save Offer'}
              </button>
            </div>
          </div>
        </ModalOverlay>
      )}
    </div>
  );
};
