import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Building2,
  CheckCircle,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileText,
  HelpCircle,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ModalOverlay } from '../../components/common/ModalOverlay';
import { StudentAvatar } from '../../components/common/StudentAvatar';
import { CurrencyAmountInput } from '../../components/common/CurrencyAmountInput';
import { CounsellorFilterHeader } from '../../components/common/CounsellorFilterHeader';
import { matchesCounsellorFilter } from '../../constants/counsellors';
import {
  computeSectionCounts,
  getOfferLettersStatus,
  SectionFilterKey,
  SectionHeaderCards,
  StudentDropToggleButton,
} from '../../components/common/SectionHeaderCards';
import {
  QuickRequestEditBadge,
  UpgradSectionLockBanner,
} from '../../components/locks/UpgradSectionLockBanner';
import { useUpgradSectionLock } from '../../hooks/useUpgradSectionLock';
import { useDocsPortal } from '../../context/DocsPortalContext';
import { useUpGradWorkflow } from '../../context/UpGradWorkflowContext';
import { usePersistedSelectedStudent, useSessionState } from '../../hooks/useSessionState';
import {
  addProfileTimelineActivity,
  CommonStudentProfile,
  deleteOfficialDocument,
  fetchCommonProfileById,
  updateCommonProfileSection,
  uploadOfficialDocument,
} from '../../services/presumeApi';
import { normalizeApplicationStage } from './DocsApplicationsProgressView';
import {
  countryFlag,
  formatDisplayAmount,
  inferDefaultCurrency,
} from '../../utils/docsHelpers';

const readFileAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });

export const DocsOfferLettersView: React.FC = () => {
  const { students: allStudents, selectedCounsellor, refreshProfiles } = useDocsPortal();
  const { selectedStudent: wfSelected, routeViewMode, navigate } = useUpGradWorkflow();

  const [statusFilter, setStatusFilter] = useState<SectionFilterKey>('all');
  const counsellorStudents = useMemo(
    () => allStudents.filter((st) => matchesCounsellorFilter(st, selectedCounsellor)),
    [allStudents, selectedCounsellor]
  );
  const offerCounts = useMemo(
    () => computeSectionCounts(counsellorStudents, getOfferLettersStatus),
    [counsellorStudents]
  );

  const [selectedStudent, setSelectedStudent] = usePersistedSelectedStudent(
    'offer_letters',
    allStudents,
    wfSelected,
    routeViewMode
  );
  const [liveProfile, setLiveProfile] = useState<CommonStudentProfile | null>(null);
  const [selectedUniFilter, setSelectedUniFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [customUniInput, setCustomUniInput] = useState('');
  const [offerForm, setOfferForm] = useState({
    university_name: '',
    offer_type: 'Unconditional Offer',
    received_date: new Date().toISOString().slice(0, 10),
    conditions: '',
    deposit_amount: '',
    deposit_deadline: '',
    seat_confirmed: false,
    status: 'Received',
  });
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadForm, setUploadForm] = useState({
    universityName: '',
    applicationId: '',
    title: '',
    notes: '',
    fileName: '',
    dataUrl: '',
  });
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<{ title: string; url: string } | null>(null);

  const activeStudent = useMemo(
    () =>
      selectedStudent
        ? allStudents.find((s) => s.id === selectedStudent.id) || selectedStudent
        : null,
    [selectedStudent, allStudents]
  );

  const { lockState, isUnlocked, refreshLock } = useUpgradSectionLock(
    activeStudent?.id,
    'offer_letters'
  );

  const loadLiveProfile = async (id: string) => {
    try {
      const p = await fetchCommonProfileById(id);
      setLiveProfile(p);
    } catch {
      setLiveProfile(null);
    }
  };

  useEffect(() => {
    if (!activeStudent?.id) {
      setLiveProfile(null);
      return;
    }
    setSelectedUniFilter('ALL');
    void loadLiveProfile(activeStudent.id);
  }, [activeStudent?.id]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  const offerDocs = useMemo(() => {
    const docs = liveProfile?.official_documents || activeStudent?.rawProfile?.official_documents || [];
    return docs.filter((d: any) => /offer/i.test(String(d.doc_type || '')));
  }, [liveProfile, activeStudent]);

  const universityOptions = useMemo(() => {
    const rawApps = liveProfile?.applications || activeStudent?.rawProfile?.applications || [];
    const rawOffers = liveProfile?.offers || activeStudent?.rawProfile?.offers || [];
    const map = new Map<
      string,
      { university: string; program: string; applicationId?: string }
    >();

    for (const app of rawApps) {
      const isOffer = normalizeApplicationStage(app.status) === 'Offer Letter Received';
      if (isOffer && app.university_name) {
        const key = String(app.university_name).trim().toLowerCase();
        if (!map.has(key)) {
          map.set(key, {
            university: app.university_name,
            program: app.program_name || activeStudent?.preferredCourse || '',
            applicationId: app.id,
          });
        }
      }
    }
    for (const off of rawOffers) {
      if (off.university_name) {
        const key = String(off.university_name).trim().toLowerCase();
        if (!map.has(key)) {
          map.set(key, {
            university: off.university_name,
            program: activeStudent?.preferredCourse || '',
          });
        }
      }
    }
    for (const doc of offerDocs) {
      if (doc.university_name) {
        const key = String(doc.university_name).trim().toLowerCase();
        if (!map.has(key)) {
          map.set(key, {
            university: doc.university_name,
            program: activeStudent?.preferredCourse || '',
            applicationId: doc.application_id,
          });
        }
      }
    }
    return Array.from(map.values());
  }, [liveProfile, activeStudent, offerDocs]);

  const visibleOffers = useMemo(() => {
    if (!activeStudent) return [];
    const base = activeStudent.offers;
    if (selectedUniFilter === 'ALL') return base;
    return base.filter(
      (o) => o.university.trim().toLowerCase() === selectedUniFilter.trim().toLowerCase()
    );
  }, [activeStudent, selectedUniFilter]);

  const visibleOfferDocs = useMemo(() => {
    if (selectedUniFilter === 'ALL') return offerDocs;
    return offerDocs.filter(
      (d: any) =>
        String(d.university_name || '').trim().toLowerCase() ===
        selectedUniFilter.trim().toLowerCase()
    );
  }, [offerDocs, selectedUniFilter]);

  const directoryStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return counsellorStudents.filter((st) => {
      if (statusFilter !== 'all' && getOfferLettersStatus(st) !== statusFilter) return false;
      return (
        !q ||
        st.name.toLowerCase().includes(q) ||
        st.studentId.toLowerCase().includes(q) ||
        st.preferredCourse.toLowerCase().includes(q) ||
        (st.counsellor || '').toLowerCase().includes(q)
      );
    });
  }, [counsellorStudents, search, statusFilter]);

  useEffect(() => {
    if (
      activeStudent &&
      selectedCounsellor !== 'ALL' &&
      !matchesCounsellorFilter(activeStudent, selectedCounsellor)
    ) {
      setSelectedStudent(null);
    }
  }, [selectedCounsellor, activeStudent, setSelectedStudent]);

  const handleSaveOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStudent || !isUnlocked) return;
    const chosenUni =
      offerForm.university_name === '__CUSTOM__'
        ? customUniInput.trim()
        : offerForm.university_name.trim();
    if (!chosenUni) return;
    try {
      await updateCommonProfileSection(
        activeStudent.id,
        'offers',
        { ...offerForm, university_name: chosenUni },
        'offer_letters'
      );
      await Promise.all([loadLiveProfile(activeStudent.id), refreshProfiles()]);
      setShowAddModal(false);
      setCustomUniInput('');
      showToast(`Offer letter recorded for ${chosenUni}.`);
    } catch (err: any) {
      showToast(err?.message || 'Could not record offer letter.');
    }
  };

  const handleUploadOfferPdf = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStudent || !isUnlocked || !uploadForm.dataUrl || !uploadForm.universityName) return;
    setUploadingPdf(true);
    try {
      const matchedOpt = universityOptions.find(
        (u) => u.university.trim().toLowerCase() === uploadForm.universityName.trim().toLowerCase()
      );
      await uploadOfficialDocument(activeStudent.id, {
        applicationId: uploadForm.applicationId || matchedOpt?.applicationId,
        universityName: uploadForm.universityName,
        docType: 'Offer Letter',
        title: uploadForm.title || `Offer Letter - ${uploadForm.universityName}`,
        fileName: uploadForm.fileName,
        dataUrl: uploadForm.dataUrl,
        notes: uploadForm.notes,
        upgradSection: 'offer_letters',
      });
      await addProfileTimelineActivity(
        activeStudent.id,
        'Offer Letter PDF Uploaded',
        `Uploaded offer letter PDF for ${uploadForm.universityName} (${uploadForm.fileName}).`,
        'offer_letters'
      );
      await Promise.all([loadLiveProfile(activeStudent.id), refreshProfiles()]);
      setShowUploadModal(false);
      setUploadForm({
        universityName: '',
        applicationId: '',
        title: '',
        notes: '',
        fileName: '',
        dataUrl: '',
      });
      showToast(`Offer letter PDF uploaded for ${uploadForm.universityName}.`);
    } catch (err: any) {
      showToast(err?.message || 'Could not upload offer letter PDF.');
    } finally {
      setUploadingPdf(false);
    }
  };

  const handleDeleteOfferPdf = async (docId: string) => {
    if (!activeStudent || !isUnlocked) return;
    if (!window.confirm('Delete this uploaded offer letter PDF?')) return;
    try {
      await deleteOfficialDocument(activeStudent.id, docId, 'offer_letters');
      await Promise.all([loadLiveProfile(activeStudent.id), refreshProfiles()]);
      showToast('Offer letter PDF deleted.');
    } catch (err: any) {
      showToast(err?.message || 'Could not delete offer letter PDF.');
    }
  };

  const toggleDepositConfirmed = async (offer: any) => {
    if (!activeStudent || !isUnlocked) return;
    try {
      await updateCommonProfileSection(
        activeStudent.id,
        'offers',
        {
          id: offer.id,
          seat_confirmed: !offer.seatConfirmed,
          status: !offer.seatConfirmed ? 'Seat Secured' : 'Received',
        },
        'offer_letters'
      );
      await Promise.all([loadLiveProfile(activeStudent.id), refreshProfiles()]);
      showToast('Offer deposit status updated.');
    } catch (err: any) {
      showToast(err?.message || 'Could not update offer.');
    }
  };

  if (!activeStudent) {
    return (
      <div className="p-2.5 sm:p-4 lg:p-5 w-full min-w-0 space-y-3 select-none">
        <CounsellorFilterHeader students={allStudents} />

        <SectionHeaderCards
          totalLabel="Total Offer Students"
          doneLabel="Offer Received"
          pendingLabel="Pending"
          droppedLabel="Dropped"
          counts={offerCounts}
          activeFilter={statusFilter}
          onSelectFilter={setStatusFilter}
        />

        <div className="bg-white border border-[#e2e8f0] rounded-[10px] p-4 shadow-xs flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-[17px] font-bold text-[#101d37]">Official Offer Letters Received</h2>
              <p className="text-[11.5px] text-slate-500 mt-0.5">
                Track admission offers, conditions, and tuition deposit deadlines.
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10.5px] font-bold">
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
                <th className="py-2.5 px-3">Counsellor</th>
                <th className="py-2.5 px-3">University &amp; Offer</th>
                <th className="py-2.5 px-3">Deposit</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Lock / Request Edit</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {directoryStudents.map((st, idx) => {
                const firstOffer = st.offers[0];
                const offerState = getOfferLettersStatus(st);
                return (
                  <tr key={st.id} onClick={() => setSelectedStudent(st)} className="hover:bg-emerald-50/30 cursor-pointer">
                    <td className="py-3 px-3 text-slate-500">{idx + 1}</td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2.5">
                        <StudentAvatar name={st.name} src={st.avatar} className="w-9 h-9 rounded-full border border-slate-200 text-[10px]" />
                        <div>
                          <div className="font-bold text-[#101d37]">{st.name}</div>
                          <div className="text-[10px] text-slate-500">{st.studentId} · {countryFlag(st.country)} {st.country}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-blue-50 text-[#087cf5] border border-blue-200 text-[10px] font-bold whitespace-nowrap">
                        {st.counsellor}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-[#101d37]">{firstOffer?.university || 'Pending Offer Entry'}</div>
                      <div className="text-[10px] text-slate-500">{firstOffer?.type || st.preferredCourse}</div>
                    </td>
                    <td className="py-3 px-3">
                      {firstOffer?.depositAmount ? formatDisplayAmount(firstOffer.depositAmount, st.country, 'deposit_amount') : '-'}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                          offerState === 'done'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : offerState === 'dropped'
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {offerState === 'done' ? 'Offer Received' : offerState === 'dropped' ? 'Dropped' : 'Pending'}
                      </span>
                    </td>
                    <td className="py-3 px-3" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-1.5">
                        <QuickRequestEditBadge
                          studentId={st.id}
                          studentName={st.name}
                          section="offer_letters"
                          sectionLabel="Offer Letter Received"
                          lockState={st.upgradLocks?.offer_letters}
                          onRequested={() => void refreshProfiles()}
                        />
                        <StudentDropToggleButton
                          student={st}
                          section="offer_letters"
                          restoreStatus="Offer Received"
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
                        className="px-2.5 py-1 rounded-[5px] bg-[#087cf5] hover:bg-[#006ee6] text-white text-[10.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        Open Offer Letter <ArrowRight className="w-3 h-3" />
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

      <div className="bg-white border border-[#e2e8f0] rounded-[10px] px-4 py-3 shadow-xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <button onClick={() => setSelectedStudent(null)} className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h2 className="text-[16px] font-bold text-[#101d37]">Official Offer Letters Received</h2>
            <p className="text-[11px] text-slate-500">
              {activeStudent.name} · {activeStudent.studentId} · {countryFlag(activeStudent.country)} {activeStudent.country}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            disabled={!isUnlocked}
            onClick={() => {
              const firstUni =
                (selectedUniFilter !== 'ALL' ? selectedUniFilter : '') ||
                universityOptions[0]?.university ||
                (activeStudent.targetUniversity && activeStudent.targetUniversity !== '-'
                  ? activeStudent.targetUniversity
                  : '');
              setUploadForm({
                universityName: firstUni,
                applicationId:
                  universityOptions.find((u) => u.university === firstUni)?.applicationId || '',
                title: firstUni ? `Offer Letter - ${firstUni}` : '',
                notes: '',
                fileName: '',
                dataUrl: '',
              });
              setShowUploadModal(true);
            }}
            className="px-3 py-1.5 rounded-[6px] bg-[#087cf5] hover:bg-[#006ee6] text-white text-[11px] font-bold inline-flex items-center gap-1 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" /> Upload Offer PDF
          </button>
          <button
            disabled={!isUnlocked}
            onClick={() => {
              const firstUni =
                (selectedUniFilter !== 'ALL' ? selectedUniFilter : '') ||
                universityOptions[0]?.university ||
                (activeStudent.targetUniversity && activeStudent.targetUniversity !== '-'
                  ? activeStudent.targetUniversity
                  : '');
              setOfferForm({
                university_name: firstUni,
                offer_type: 'Unconditional Offer',
                received_date: new Date().toISOString().slice(0, 10),
                conditions: '',
                deposit_amount: '',
                deposit_deadline: '',
                seat_confirmed: false,
                status: 'Received',
              });
              setCustomUniInput('');
              setShowAddModal(true);
            }}
            className="px-3 py-1.5 rounded-[6px] bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Record Offer Details
          </button>
          <button
            type="button"
            onClick={() => navigate('final-university', activeStudent.id)}
            className="px-3 py-1.5 rounded-[6px] bg-purple-600 hover:bg-purple-700 text-white text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>Final University Selection</span> <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <UpgradSectionLockBanner
        studentId={activeStudent.id}
        studentName={activeStudent.name}
        section="offer_letters"
        sectionLabel="Offer Letter Received"
        lockState={lockState}
        onRefresh={refreshLock}
      />

      {/* Multi-University Offer Filter Selector */}
      {universityOptions.length > 0 && (
        <div className="bg-white border border-[#e2e8f0] rounded-[10px] p-3 shadow-xs flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-500 mr-1">
              Universities ({universityOptions.length}):
            </span>
            <button
              type="button"
              onClick={() => setSelectedUniFilter('ALL')}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer ${
                selectedUniFilter === 'ALL'
                  ? 'bg-[#087cf5] text-white border-[#087cf5]'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              All Universities ({offerDocs.length} PDFs)
            </button>
            {universityOptions.map((u) => {
              const count = offerDocs.filter(
                (d: any) =>
                  String(d.university_name || '').trim().toLowerCase() ===
                  u.university.trim().toLowerCase()
              ).length;
              const active =
                selectedUniFilter.trim().toLowerCase() === u.university.trim().toLowerCase();
              return (
                <button
                  key={u.university}
                  type="button"
                  onClick={() => setSelectedUniFilter(u.university)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer ${
                    active
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-emerald-50/60 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                  }`}
                >
                  {u.university} ({count} PDF{count === 1 ? '' : 's'})
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Individual Uploaded Offer Letter PDFs */}
      <div className="bg-white border border-[#e2e8f0] rounded-[10px] p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#087cf5]" />
            <h3 className="text-[13.5px] font-bold text-[#101d37]">
              Uploaded Individual Offer Letters ({visibleOfferDocs.length})
            </h3>
          </div>
          {isUnlocked && (
            <button
              type="button"
              onClick={() => {
                const uni =
                  (selectedUniFilter !== 'ALL' ? selectedUniFilter : '') ||
                  universityOptions[0]?.university ||
                  '';
                setUploadForm({
                  universityName: uni,
                  applicationId:
                    universityOptions.find((u) => u.university === uni)?.applicationId || '',
                  title: uni ? `Offer Letter - ${uni}` : '',
                  notes: '',
                  fileName: '',
                  dataUrl: '',
                });
                setShowUploadModal(true);
              }}
              className="px-2.5 py-1 rounded-md bg-blue-50 hover:bg-blue-100 text-[#087cf5] border border-blue-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Upload className="w-3 h-3" /> Add Offer PDF
            </button>
          )}
        </div>

        {visibleOfferDocs.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {visibleOfferDocs.map((doc: any) => (
              <div
                key={doc.id}
                className="flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-200 bg-slate-50/60"
              >
                <div className="min-w-0">
                  <div className="text-[12.5px] font-bold text-[#101d37] truncate">
                    {doc.title || doc.file_name}
                  </div>
                  <div className="text-[11px] text-emerald-700 font-semibold truncate">
                    {doc.university_name || 'University Offer'}
                  </div>
                  <div className="text-[10.5px] text-slate-500 truncate">
                    {doc.file_name} · {doc.created_at ? String(doc.created_at).slice(0, 10) : '-'}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {doc.file_url && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewDoc({
                            title: doc.title || doc.university_name || 'Offer Letter',
                            url: doc.file_url,
                          })
                        }
                        className="p-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 cursor-pointer"
                        title="Preview Offer Letter"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <a
                        href={doc.file_url}
                        download={doc.file_name || 'offer-letter.pdf'}
                        className="p-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-slate-600"
                        title="Download"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </a>
                    </>
                  )}
                  {isUnlocked && (
                    <button
                      type="button"
                      onClick={() => void handleDeleteOfferPdf(doc.id)}
                      className="p-1.5 rounded-md border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 cursor-pointer"
                      title="Delete Offer PDF"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-400">
            No individual offer letter PDFs uploaded yet for{' '}
            {selectedUniFilter === 'ALL' ? activeStudent.name : selectedUniFilter}.
          </p>
        )}
      </div>

      {/* Offers Grid */}
      {visibleOffers.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {visibleOffers.map((offer, idx) => (
            <div key={offer.id || idx} className="bg-white border border-[#e2e8f0] rounded-[10px] p-4 shadow-xs space-y-3">
              <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-[14px] font-bold text-[#101d37]">{offer.university}</h3>
                    <p className="text-[11px] text-slate-500">{activeStudent.preferredCourse} · Received {offer.date}</p>
                  </div>
                </div>
                <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                  /uncond/i.test(offer.type) ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}>
                  {/uncond/i.test(offer.type) ? <CheckCircle className="w-3 h-3" /> : <HelpCircle className="w-3 h-3" />}
                  {offer.type}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/70">
                  <div className="text-[9.5px] uppercase text-slate-400 font-bold">Deposit Amount</div>
                  <div className="font-bold text-[#101d37] mt-0.5">
                    {formatDisplayAmount(offer.depositAmount, activeStudent.country, 'deposit_amount')}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/70">
                  <div className="text-[9.5px] uppercase text-slate-400 font-bold">Deposit Deadline</div>
                  <div className="font-bold text-[#101d37] mt-0.5 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-amber-500" /> {offer.depositDeadline || '-'}
                  </div>
                </div>
              </div>

              {offer.conditions && offer.conditions.length > 0 && (
                <div className="p-2.5 rounded-lg bg-amber-50/70 border border-amber-200 text-[11px] text-amber-900">
                  <div className="font-bold mb-1 flex items-center gap-1"><Sparkles className="w-3 h-3" /> Offer Conditions</div>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {offer.conditions.map((c, i) => <li key={i}>{c}</li>)}
                  </ul>
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className={`px-2 py-0.5 rounded text-[10.5px] font-bold ${
                  offer.seatConfirmed ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-50 text-[#087cf5]'
                }`}>
                  {offer.seatConfirmed ? 'Seat Confirmed' : offer.status}
                </span>
                <button
                  disabled={!isUnlocked}
                  onClick={() => void toggleDepositConfirmed(offer)}
                  className="px-3 py-1 rounded-[5px] bg-[#087cf5] text-white text-[11px] font-semibold disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  {offer.seatConfirmed ? 'Mark Pending' : 'Confirm Seat Deposit'}
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white border border-[#e2e8f0] rounded-[10px] p-10 text-center text-slate-400">
          <Award className="w-9 h-9 mx-auto mb-2 text-slate-300" />
          <p className="text-sm font-semibold text-slate-700">No offer letters recorded yet for {activeStudent.name}</p>
        </div>
      )}

      {showAddModal && isUnlocked && (
        <ModalOverlay className="fixed inset-0 z-[70] bg-slate-900/45 flex items-center justify-center p-4">
          <form onSubmit={handleSaveOffer} className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-md p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-sm font-bold text-[#101d37]">Record Offer Letter Details</h3>
              <button type="button" onClick={() => setShowAddModal(false)}><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-2.5 text-xs">
              <label className="block">
                <span className="block text-slate-500 mb-1">University Name *</span>
                {universityOptions.length > 0 ? (
                  <select
                    required
                    value={offerForm.university_name}
                    onChange={(e) => setOfferForm((p) => ({ ...p, university_name: e.target.value }))}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                  >
                    <option value="">Select university...</option>
                    {universityOptions.map((u) => (
                      <option key={u.university} value={u.university}>
                        {u.university} ({u.program})
                      </option>
                    ))}
                    <option value="__CUSTOM__">+ Enter Custom University Name</option>
                  </select>
                ) : (
                  <input required value={offerForm.university_name} onChange={(e) => setOfferForm((p) => ({ ...p, university_name: e.target.value }))} className="w-full px-2.5 py-1.5 border border-slate-300 rounded" />
                )}
              </label>
              {offerForm.university_name === '__CUSTOM__' && (
                <label className="block">
                  <span className="block text-slate-500 mb-1">Custom University Name *</span>
                  <input required value={customUniInput} onChange={(e) => setCustomUniInput(e.target.value)} className="w-full px-2.5 py-1.5 border border-slate-300 rounded" />
                </label>
              )}
              <label className="block">
                <span className="block text-slate-500 mb-1">Offer Type</span>
                <select value={offerForm.offer_type} onChange={(e) => setOfferForm((p) => ({ ...p, offer_type: e.target.value }))} className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white">
                  <option>Unconditional Offer</option>
                  <option>Conditional Offer</option>
                </select>
              </label>
              <div className="block">
                <span className="block text-slate-500 mb-1">Deposit Amount</span>
                <CurrencyAmountInput value={offerForm.deposit_amount} onChange={(v) => setOfferForm((p) => ({ ...p, deposit_amount: v }))} defaultCurrency={inferDefaultCurrency(activeStudent.country, 'deposit_amount')} />
              </div>
              <label className="block">
                <span className="block text-slate-500 mb-1">Deposit Deadline</span>
                <input value={offerForm.deposit_deadline} onChange={(e) => setOfferForm((p) => ({ ...p, deposit_deadline: e.target.value }))} className="w-full px-2.5 py-1.5 border border-slate-300 rounded" />
              </label>
              <label className="block">
                <span className="block text-slate-500 mb-1">Conditions</span>
                <textarea rows={2} value={offerForm.conditions} onChange={(e) => setOfferForm((p) => ({ ...p, conditions: e.target.value }))} className="w-full px-2.5 py-1.5 border border-slate-300 rounded" />
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAddModal(false)} className="px-3 py-1.5 border border-slate-300 rounded text-xs">Cancel</button>
              <button type="submit" className="px-4 py-1.5 bg-emerald-600 text-white rounded text-xs font-bold">Save Offer</button>
            </div>
          </form>
        </ModalOverlay>
      )}
      {showUploadModal && isUnlocked && (
        <ModalOverlay className="fixed inset-0 z-[70] bg-slate-900/45 flex items-center justify-center p-4">
          <form onSubmit={handleUploadOfferPdf} className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-md p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-sm font-bold text-[#101d37]">Upload Individual Offer Letter PDF</h3>
              <button type="button" onClick={() => setShowUploadModal(false)}><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-2.5 text-xs">
              <label className="block">
                <span className="block text-slate-500 mb-1">University *</span>
                {universityOptions.length > 0 ? (
                  <select
                    required
                    value={uploadForm.universityName}
                    onChange={(e) => {
                      const uni = e.target.value;
                      const match = universityOptions.find((u) => u.university === uni);
                      setUploadForm((p) => ({
                        ...p,
                        universityName: uni,
                        applicationId: match?.applicationId || '',
                        title: p.title || (uni ? `Offer Letter - ${uni}` : ''),
                      }));
                    }}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                  >
                    <option value="">Select university...</option>
                    {universityOptions.map((u) => (
                      <option key={u.university} value={u.university}>
                        {u.university} ({u.program})
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    required
                    value={uploadForm.universityName}
                    onChange={(e) => setUploadForm((p) => ({ ...p, universityName: e.target.value }))}
                    placeholder="e.g. Politecnico di Milano"
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded"
                  />
                )}
              </label>
              <label className="block">
                <span className="block text-slate-500 mb-1">Offer Document Title *</span>
                <input
                  required
                  value={uploadForm.title}
                  onChange={(e) => setUploadForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="e.g. Unconditional Offer Letter"
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded"
                />
              </label>
              <label className="block">
                <span className="block text-slate-500 mb-1">Offer Letter File (PDF / Image) *</span>
                <input
                  required
                  type="file"
                  accept="image/*,.pdf"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const dataUrl = await readFileAsDataUrl(file);
                    setUploadForm((p) => ({ ...p, fileName: file.name, dataUrl }));
                  }}
                />
              </label>
              <label className="block">
                <span className="block text-slate-500 mb-1">Notes</span>
                <input
                  value={uploadForm.notes}
                  onChange={(e) => setUploadForm((p) => ({ ...p, notes: e.target.value }))}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded"
                />
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowUploadModal(false)} className="px-3 py-1.5 border border-slate-300 rounded text-xs">Cancel</button>
              <button type="submit" disabled={!uploadForm.dataUrl || uploadingPdf} className="px-4 py-1.5 bg-[#087cf5] text-white rounded text-xs font-bold disabled:opacity-50">
                {uploadingPdf ? 'Uploading…' : 'Upload PDF'}
              </button>
            </div>
          </form>
        </ModalOverlay>
      )}

      {previewDoc && (
        <ModalOverlay className="fixed inset-0 z-[70] bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl h-[82vh] flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <div className="font-bold text-sm text-[#101d37]">{previewDoc.title}</div>
              <button onClick={() => setPreviewDoc(null)}><X className="w-4 h-4" /></button>
            </div>
            <iframe src={previewDoc.url} title={previewDoc.title} className="flex-1 w-full bg-slate-50" />
          </div>
        </ModalOverlay>
      )}
    </div>
  );
};
