import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  CreditCard,
  Euro,
  Eye,
  Filter,
  GraduationCap,
  Landmark,
  Languages,
  Loader2,
  MapPin,
  MoreVertical,
  Plus,
  RotateCcw,
  Scale,
  Search,
  Send,
  Trophy,
  Trash2,
  X,
} from 'lucide-react';
import { ModalOverlay } from '../../components/common/ModalOverlay';
import { StudentAvatar } from '../../components/common/StudentAvatar';
import { CurrencyAmountInput } from '../../components/common/CurrencyAmountInput';
import { CounsellorFilterHeader } from '../../components/common/CounsellorFilterHeader';
import { matchesCounsellorFilter } from '../../constants/counsellors';
import {
  computeSectionCounts,
  getShortlistingStatus,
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
  CommonStudentProfile,
  DocsStudentRecord,
  fetchCommonProfileById,
  updateCommonProfileSection,
} from '../../services/presumeApi';
import {
  countryFlag,
  FIELD_LIMITS,
  formatDisplayAmount,
  inferDefaultCurrency,
  limitText,
} from '../../utils/docsHelpers';

type CourseStatus =
  | 'Available'
  | 'Shortlisted'
  | 'Recommended'
  | 'Comparing'
  | 'Ready'
  | 'Student Selected';

interface CourseItem {
  id: string;
  rowId?: string;
  university: string;
  city: string;
  type: string;
  country: string;
  level: string;
  program: string;
  duration: string;
  field: string;
  subField: string;
  language: string;
  otherRequirements: string;
  admissionTest: string;
  applicationFee: string;
  applicationFeeValue: number | null;
  deadline: string;
  eligibility: string;
  percentage: string;
  intake: string;
  logo: string;
  about: string;
  status: CourseStatus;
}

interface ShortlistRow {
  id: string;
  university_name: string;
  program_name: string;
  country?: string;
  tuition_fee?: string;
  cfu_credits?: string;
  status: string;
}

const normalise = (value?: string) =>
  (value || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const normalizeLogoUrl = (url?: string): string => (url || '').trim();

const PAGE_SIZE = 10;

const statusBadge = (status: CourseStatus) => {
  switch (status) {
    case 'Shortlisted':
      return 'bg-blue-50 text-[#1d4ed8] border-blue-200';
    case 'Recommended':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'Comparing':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'Ready':
    case 'Student Selected':
      return 'bg-violet-50 text-violet-700 border-violet-200';
    default:
      return 'bg-slate-50 text-slate-600 border-slate-200';
  }
};

const formatDeadline = (value?: string) => {
  const raw = (value || '').trim();
  if (!raw || raw.toLowerCase() === 'not specified') return 'Not specified';
  return raw.length > 36 ? `${raw.slice(0, 33)}…` : raw;
};

const feeBucket = (value: number | null) => {
  if (value === null || value === undefined) return 'Other / Test fee';
  if (value === 0) return 'No application fee';
  if (value <= 30) return 'Up to €30';
  if (value <= 60) return '€31 – €60';
  return 'Above €60';
};

export const DocsUniversityShortlistingView: React.FC = () => {
  const { students: allStudents, selectedCounsellor, refreshProfiles } = useDocsPortal();
  const { selectedStudent: wfSelected, routeViewMode } = useUpGradWorkflow();

  const [statusFilter, setStatusFilter] = useState<SectionFilterKey>('all');
  const counsellorStudents = useMemo(
    () => allStudents.filter((st) => matchesCounsellorFilter(st, selectedCounsellor)),
    [allStudents, selectedCounsellor]
  );
  const shortlistingCounts = useMemo(
    () => computeSectionCounts(counsellorStudents, getShortlistingStatus),
    [counsellorStudents]
  );

  const [catalog, setCatalog] = useState<CourseItem[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);

  const [selectedStudent, setSelectedStudent] = usePersistedSelectedStudent(
    'shortlisting',
    allStudents,
    wfSelected,
    routeViewMode
  );
  const [shortlistRows, setShortlistRows] = useState<ShortlistRow[]>([]);
  const [selectedUniId, setSelectedUniId] = useSessionState<string>('upgrad_shortlisting_uni_v1', '');
  const [activeTab, setActiveTab] = useSessionState<
    'Overview' | 'Courses' | 'Admission Requirements' | 'Fees' | 'Deadlines' | 'Scholarships'
  >('upgrad_shortlisting_tab_v1', 'Overview');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (
      selectedStudent &&
      selectedCounsellor !== 'ALL' &&
      !matchesCounsellorFilter(selectedStudent, selectedCounsellor)
    ) {
      setSelectedStudent(null);
    }
  }, [selectedCounsellor, selectedStudent, setSelectedStudent]);

  const [draftFilters, setDraftFilters] = useState({
    search: '',
    level: 'All',
    field: 'All',
    city: 'All',
    type: 'All',
    deadline: 'All',
    fee: 'Any',
  });
  const [appliedFilters, setAppliedFilters] = useState(draftFilters);
  const [onlyShortlisted, setOnlyShortlisted] = useState(false);
  const [page, setPage] = useState(1);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [studentSearch, setStudentSearch] = useState('');

  const [showAddUniModal, setShowAddUniModal] = useState(false);
  const [manualForm, setManualForm] = useState({
    university: '',
    city: '',
    program: '',
    level: 'Master',
    duration: '2 years',
    applicationFee: '',
    deadline: '',
    language: 'English',
    eligibility: '',
  });
  const [manualSaving, setManualSaving] = useState(false);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [showAddCompareModal, setShowAddCompareModal] = useState(false);
  const [compareSearch, setCompareSearch] = useState('');
  const [sendItems, setSendItems] = useState<CourseItem[] | null>(null);
  const [bulkShortlisting, setBulkShortlisting] = useState(false);

  const { lockState, isUnlocked, refreshLock } = useUpgradSectionLock(
    selectedStudent?.id,
    'shortlisting'
  );

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('/universities/italy-courses-2027.json')
      .then((res) => {
        if (!res.ok) throw new Error('Course database not found');
        return res.json();
      })
      .then((data: any[]) => {
        if (cancelled) return;
        const mapped: CourseItem[] = (Array.isArray(data) ? data : []).map((row, index) => ({
          id: String(row.id || `course-${index}`),
          university: row.university || 'University',
          city: row.city || 'Italy',
          type: row.type || 'Public University',
          country: row.country || 'Italy',
          level: row.level || '-',
          program: row.program || 'Program',
          duration: row.duration || '-',
          field: row.field || '-',
          subField: row.subField || '-',
          language: row.language || '-',
          otherRequirements: row.otherRequirements || '-',
          admissionTest: row.admissionTest || '-',
          applicationFee: row.applicationFee || '-',
          applicationFeeValue:
            typeof row.applicationFeeValue === 'number' ? row.applicationFeeValue : null,
          deadline: row.deadline || 'Not specified',
          eligibility: row.eligibility || '-',
          percentage: row.percentage || '-',
          intake: row.intake || '2027/28',
          logo: normalizeLogoUrl(row.logo),
          about: row.about || '',
          status: 'Available' as CourseStatus,
        }));
        setCatalog(mapped);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setCatalogLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!selectedStudent) {
      setShortlistRows([]);
      setSelectedUniId('');
      setCompareIds([]);
      return;
    }
    let cancelled = false;
    fetchCommonProfileById(selectedStudent.id)
      .then((profile: CommonStudentProfile | null) => {
        if (cancelled) return;
        setShortlistRows((profile?.shortlists || []) as ShortlistRow[]);
      })
      .catch(() => {
        if (!cancelled) setShortlistRows([]);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedStudent?.id]);

  const items = useMemo<CourseItem[]>(() => {
    const merged = catalog.map((item) => {
      const row = shortlistRows.find(
        (entry) =>
          normalise(entry.university_name) === normalise(item.university) &&
          normalise(entry.program_name) === normalise(item.program)
      );
      if (!row) return item;
      const status =
        (row.status || '').toLowerCase() === 'removed'
          ? 'Available'
          : (row.status as CourseStatus) || 'Shortlisted';
      return { ...item, rowId: row.id, status };
    });

    shortlistRows.forEach((row) => {
      if ((row.status || '').toLowerCase() === 'removed') return;
      const exists = merged.some(
        (item) =>
          normalise(item.university) === normalise(row.university_name) &&
          normalise(item.program) === normalise(row.program_name)
      );
      if (exists) return;
      merged.push({
        id: `custom-${row.id}`,
        rowId: row.id,
        university: row.university_name,
        city: '-',
        type: 'Custom University',
        country: row.country || 'Italy',
        level: '-',
        program: row.program_name,
        duration: row.cfu_credits || '-',
        field: '-',
        subField: '-',
        language: '-',
        otherRequirements: '-',
        admissionTest: '-',
        applicationFee: '-',
        applicationFeeValue: null,
        deadline: '-',
        eligibility: '-',
        percentage: '-',
        intake: '2027/28',
        logo: '',
        about: '',
        status: 'Shortlisted',
      });
    });

    return merged;
  }, [catalog, shortlistRows]);

  const levelOptions = useMemo(() => Array.from(new Set(items.map((i) => i.level).filter(Boolean))).sort(), [items]);
  const fieldOptions = useMemo(() => Array.from(new Set(items.map((i) => i.field).filter(Boolean))).sort(), [items]);
  const cityOptions = useMemo(() => Array.from(new Set(items.map((i) => i.city).filter(Boolean))).sort(), [items]);
  const typeOptions = useMemo(() => Array.from(new Set(items.map((i) => i.type).filter(Boolean))).sort(), [items]);
  const deadlineOptions = useMemo(() => Array.from(new Set(items.map((i) => i.deadline).filter(Boolean))).sort(), [items]);
  const feeOptions = useMemo(() => Array.from(new Set(items.map((i) => feeBucket(i.applicationFeeValue)))).sort(), [items]);

  const filteredItems = useMemo(() => {
    const q = appliedFilters.search.trim().toLowerCase();
    return items.filter((item) => {
      if (onlyShortlisted && item.status !== 'Shortlisted') return false;
      if (
        q &&
        ![item.university, item.program, item.city, item.field, item.subField, item.level, item.language]
          .join(' ')
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      if (appliedFilters.level !== 'All' && item.level !== appliedFilters.level) return false;
      if (appliedFilters.field !== 'All' && item.field !== appliedFilters.field) return false;
      if (appliedFilters.city !== 'All' && item.city !== appliedFilters.city) return false;
      if (appliedFilters.type !== 'All' && item.type !== appliedFilters.type) return false;
      if (appliedFilters.deadline !== 'All' && item.deadline !== appliedFilters.deadline) return false;
      if (appliedFilters.fee !== 'Any' && feeBucket(item.applicationFeeValue) !== appliedFilters.fee) return false;
      return true;
    });
  }, [items, appliedFilters, onlyShortlisted]);

  useEffect(() => {
    setPage(1);
  }, [appliedFilters, onlyShortlisted]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const paginatedItems = filteredItems.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const selectedItem =
    selectedUniId && selectedUniId !== '__none__'
      ? items.find((item) => item.id === selectedUniId) || null
      : null;

  const compareItems = items.filter((item) => compareIds.includes(item.id));
  const selectedUnshortlistedItems = useMemo(
    () => compareItems.filter((item) => item.status !== 'Shortlisted'),
    [compareItems]
  );
  const shortlistedItems = items.filter((item) => item.status === 'Shortlisted');
  const uniqueUniversities = new Set(filteredItems.map((item) => item.university)).size;

  const directoryStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return counsellorStudents.filter((st) => {
      if (statusFilter !== 'all' && getShortlistingStatus(st) !== statusFilter) return false;
      return (
        !q ||
        st.name.toLowerCase().includes(q) ||
        st.studentId.toLowerCase().includes(q) ||
        (st.leadId || '').toLowerCase().includes(q) ||
        st.phone.includes(q) ||
        st.preferredCourse.toLowerCase().includes(q) ||
        (st.counsellor || '').toLowerCase().includes(q)
      );
    });
  }, [counsellorStudents, studentSearch, statusFilter]);

  const persistShortlist = async (item: CourseItem, status: 'Shortlisted' | 'Removed') => {
    if (!selectedStudent || !isUnlocked) return;
    const updated = await updateCommonProfileSection(
      selectedStudent.id,
      'shortlists',
      {
        id: item.rowId,
        university_name: item.university,
        program_name: item.program,
        country: item.country || 'Italy',
        tuition_fee: '-',
        cfu_credits: item.duration || '-',
        status,
      },
      'shortlisting'
    );
    if (updated) {
      setShortlistRows((updated.shortlists || []) as ShortlistRow[]);
      await refreshProfiles();
    }
    return updated;
  };

  const toggleShortlist = async (item: CourseItem) => {
    if (!isUnlocked) {
      showToast('Section is locked. Click "Request Edit" to request Admin unlock.');
      return;
    }
    const nextStatus = item.status === 'Shortlisted' ? 'Removed' : 'Shortlisted';
    try {
      await persistShortlist(item, nextStatus);
      showToast(
        nextStatus === 'Shortlisted'
          ? `${item.university} — ${item.program} added to the shortlist.`
          : `${item.university} — ${item.program} removed from the shortlist.`
      );
    } catch (err: any) {
      showToast(err?.message || 'Could not update the shortlist.');
    }
  };

  const handleClearShortlist = async () => {
    if (!selectedStudent || !isUnlocked || shortlistedItems.length === 0) return;
    if (!window.confirm(`Clear all ${shortlistedItems.length} shortlisted universities for ${selectedStudent.name}?`)) {
      return;
    }
    try {
      for (const item of shortlistedItems) {
        await persistShortlist(item, 'Removed');
      }
      setShortlistRows([]);
      showToast(`Cleared all shortlisted universities for ${selectedStudent.name}.`);
    } catch (err: any) {
      showToast(err?.message || 'Could not clear the shortlist.');
    }
  };

  const handleSelectAllCompare = () => {
    if (paginatedItems.length === 0) return;
    const allPageIds = paginatedItems.map((u) => u.id);
    const allSelected = allPageIds.every((id) => compareIds.includes(id));
    if (allSelected) setCompareIds((prev) => prev.filter((id) => !allPageIds.includes(id)));
    else setCompareIds((prev) => Array.from(new Set([...prev, ...allPageIds])));
  };

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => (prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]));
  };

  const handleBulkShortlist = async () => {
    if (!selectedStudent || !isUnlocked || bulkShortlisting) return;
    if (selectedUnshortlistedItems.length === 0) return;
    setBulkShortlisting(true);
    try {
      for (const item of selectedUnshortlistedItems) {
        await persistShortlist(item, 'Shortlisted');
      }
      setCompareIds([]);
      showToast(`${selectedUnshortlistedItems.length} course(s) added to the shortlist.`);
    } catch (err: any) {
      showToast(err?.message || 'Could not shortlist selected courses.');
    } finally {
      setBulkShortlisting(false);
    }
  };

  const handleManualAdd = async () => {
    if (!isUnlocked) return;
    if (!manualForm.university.trim() || !manualForm.program.trim()) {
      showToast('University name and program are required.');
      return;
    }
    setManualSaving(true);
    try {
      await persistShortlist(
        {
          id: `manual-${Date.now()}`,
          university: manualForm.university.trim(),
          city: manualForm.city.trim() || '-',
          type: 'Custom University',
          country: 'Italy',
          level: manualForm.level,
          program: manualForm.program.trim(),
          duration: manualForm.duration,
          field: '-',
          subField: '-',
          language: manualForm.language,
          otherRequirements: '-',
          admissionTest: '-',
          applicationFee: manualForm.applicationFee || '-',
          applicationFeeValue: null,
          deadline: manualForm.deadline || 'Not specified',
          eligibility: manualForm.eligibility || '-',
          percentage: '-',
          intake: '2027/28',
          logo: '',
          about: '',
          status: 'Shortlisted',
        },
        'Shortlisted'
      );
      setShowAddUniModal(false);
      setManualForm({
        university: '',
        city: '',
        program: '',
        level: 'Master',
        duration: '2 years',
        applicationFee: '',
        deadline: '',
        language: 'English',
        eligibility: '',
      });
      showToast('University option added to the shortlist.');
    } catch (err: any) {
      showToast(err?.message || 'Could not add the university option.');
    } finally {
      setManualSaving(false);
    }
  };

  const applyFilters = () => {
    setAppliedFilters(draftFilters);
    setPage(1);
    showToast('Filters applied.');
  };

  const resetFilters = () => {
    const empty = { search: '', level: 'All', field: 'All', city: 'All', type: 'All', deadline: 'All', fee: 'Any' };
    setDraftFilters(empty);
    setAppliedFilters(empty);
    setOnlyShortlisted(false);
    setPage(1);
  };

  const sendShortlistText = (itemsOverride?: CourseItem[] | null) => {
    const list =
      itemsOverride && itemsOverride.length > 0
        ? itemsOverride
        : shortlistedItems.length > 0
          ? shortlistedItems
          : compareItems;
    if (list.length === 0) return 'No university has been shortlisted yet.';
    return [
      `University options for ${selectedStudent?.name || 'the student'}:`,
      ...list.map((entry, idx) => `${idx + 1}. ${entry.university} — ${entry.program} (${entry.city}, ${entry.level})`),
    ].join('\n');
  };

  const studentPhoneDigits = (selectedStudent?.phone || '').replace(/[^\d]/g, '');
  const shareText = sendShortlistText(sendItems);

  // DIRECTORY VIEW
  if (!selectedStudent) {
    return (
      <div className="p-2.5 sm:p-4 lg:p-5 w-full min-w-0 space-y-3 select-none">
        {toast && (
          <div className="fixed top-16 right-5 z-[60] bg-[#07182c] text-white text-xs px-4 py-2.5 rounded-lg shadow-xl">
            {toast}
          </div>
        )}

        <CounsellorFilterHeader students={allStudents} />

        <SectionHeaderCards
          totalLabel="Total Shortlisting Students"
          doneLabel="Shortlisting Done"
          pendingLabel="Pending"
          droppedLabel="Dropped"
          counts={shortlistingCounts}
          activeFilter={statusFilter}
          onSelectFilter={setStatusFilter}
        />

        <div className="bg-white border border-[#e2e8f0] rounded-[10px] p-4 shadow-xs flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-violet-100 text-violet-700 flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-[17px] font-bold text-[#101d37] leading-tight">University Shortlisting</h2>
              <p className="text-[11.5px] text-[#64748b] mt-0.5">
                Browse degree courses, review shortlisted university options, and compare admission criteria.
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-violet-50 text-violet-700 border border-violet-200 text-[10.5px] font-bold">
            {directoryStudents.length} student(s)
          </span>
        </div>

        <div className="bg-white border border-[#e2e8f0] rounded-[9px] p-2.5 shadow-xs flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              maxLength={FIELD_LIMITS.search}
              value={studentSearch}
              onChange={(e) => setStudentSearch(limitText(e.target.value, FIELD_LIMITS.search))}
              placeholder="Search student by name, ID, phone or course..."
              className="w-full pl-9 pr-3 py-2 rounded-[7px] border border-[#e2e8f0] bg-[#f8fafc] text-[12px] outline-none focus:border-[#087cf5] focus:bg-white"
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
                <th className="py-2.5 px-3">Intake</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Lock / Request Edit</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {directoryStudents.map((st, index) => (
                <tr
                  key={st.id}
                  onClick={() => setSelectedStudent(st)}
                  className="hover:bg-violet-50/40 cursor-pointer transition-colors"
                >
                  <td className="py-3 px-3 text-slate-500">{index + 1}</td>
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-2.5">
                      <StudentAvatar name={st.name} src={st.avatar} className="w-9 h-9 rounded-full border border-slate-200 shrink-0 text-[10px]" />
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
                    <div className="font-medium text-[#101d37] flex items-center gap-1.5">
                      <span>{countryFlag(st.country)}</span> {st.country}
                    </div>
                    <div className="text-[10px] text-slate-500">{st.preferredCourse}</div>
                  </td>
                  <td className="py-3 px-3 text-slate-600">{st.intake}</td>
                  <td className="py-3 px-3">
                    {(() => {
                      const s = getShortlistingStatus(st);
                      return (
                        <span
                          className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                            s === 'done'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : s === 'dropped'
                                ? 'bg-rose-50 text-rose-700 border-rose-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          {s === 'done'
                            ? 'Shortlisting Done'
                            : s === 'dropped'
                              ? 'Dropped'
                              : 'Pending'}
                        </span>
                      );
                    })()}
                  </td>
                  <td className="py-3 px-3" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center gap-1.5">
                      <QuickRequestEditBadge
                        studentId={st.id}
                        studentName={st.name}
                        section="shortlisting"
                        sectionLabel="University Shortlisting"
                        lockState={st.upgradLocks?.shortlisting}
                        onRequested={() => void refreshProfiles()}
                      />
                      <StudentDropToggleButton
                        student={st}
                        section="shortlisting"
                        restoreStatus="Shortlisting"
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
                      View Shortlist <ArrowRight className="w-3 h-3" />
                    </button>
                  </td>
                </tr>
              ))}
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

  // DETAIL VIEW
  return (
    <div className="p-2.5 sm:p-4 lg:p-5 w-full min-w-0 space-y-3 pb-8 select-none">
      {toast && (
        <div className="fixed top-16 right-5 z-[80] bg-[#07182c] text-white text-xs px-4 py-2.5 rounded-lg shadow-xl border border-violet-500/30 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="bg-white border border-[#e2e8f0] rounded-[10px] p-4 shadow-xs flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <button
            onClick={() => setSelectedStudent(null)}
            className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
            title="Back to students"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h2 className="text-[18px] font-bold text-[#101d37] leading-tight">
              University Shortlisting Module
            </h2>
            <p className="text-[11.5px] text-[#64748b] mt-0.5">
              Compare, review and shortlist universities from the Italy course database.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAddCompareModal(true)}
            className="px-3 py-1.5 rounded-[6px] border border-slate-300 bg-white hover:bg-slate-50 text-[11.5px] font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Scale className="w-3.5 h-3.5" /> Compare
          </button>
          <button
            type="button"
            disabled
            className="px-3 py-1.5 rounded-[6px] bg-slate-200 text-slate-400 text-[11.5px] font-bold inline-flex items-center gap-1.5 cursor-not-allowed"
          >
            <span>Forward to Profile Approval</span> <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Lock Banner + Request Edit */}
      <UpgradSectionLockBanner
        studentId={selectedStudent.id}
        studentName={selectedStudent.name}
        section="shortlisting"
        sectionLabel="University Shortlisting"
        lockState={lockState}
        onRefresh={refreshLock}
      />

      {/* Student banner */}
      <div className="bg-white border border-[#e2e8f0] rounded-[10px] p-3.5 shadow-xs flex flex-wrap items-center gap-4">
        <StudentAvatar
          name={selectedStudent.name}
          src={selectedStudent.avatar}
          className="w-14 h-14 rounded-full border-2 border-slate-200 shrink-0 text-base"
        />
        <div className="min-w-[180px] flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-[16px] font-bold text-[#101d37]">{selectedStudent.name}</h3>
            <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold">
              upGrad
            </span>
            <span className="text-[10.5px] text-slate-500">ID: {selectedStudent.studentId}</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">{selectedStudent.email}</div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-2 text-[11px]">
          <div>
            <span className="text-slate-400 block text-[9.5px] uppercase tracking-wider">Country</span>
            <span className="font-semibold text-[#101d37]">
              {countryFlag(selectedStudent.country)} {selectedStudent.country}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[9.5px] uppercase tracking-wider">Preferred Course</span>
            <span className="font-semibold text-[#101d37]">{selectedStudent.preferredCourse}</span>
          </div>
          <div>
            <span className="text-slate-400 block text-[9.5px] uppercase tracking-wider">Intake</span>
            <span className="font-semibold text-[#101d37] flex items-center gap-1">
              <Calendar className="w-3 h-3 text-slate-400" /> {selectedStudent.intake}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[9.5px] uppercase tracking-wider">Budget</span>
            <span className="font-semibold text-[#101d37] flex items-center gap-1">
              <Euro className="w-3 h-3 text-amber-500" /> {formatDisplayAmount(selectedStudent.budget, selectedStudent.country, 'budget')}
            </span>
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {[
          { label: 'Universities in Results', value: uniqueUniversities, icon: Landmark, tone: 'bg-blue-50 text-[#087cf5] border-blue-200' },
          { label: 'Shortlisted', value: shortlistedItems.length, icon: Bookmark, tone: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
          { label: 'Comparing', value: compareIds.length, icon: Scale, tone: 'bg-amber-50 text-amber-700 border-amber-200' },
          { label: 'Available Courses', value: filteredItems.length, icon: GraduationCap, tone: 'bg-violet-50 text-violet-700 border-violet-200' },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="bg-white border border-[#e2e8f0] rounded-[9px] p-3 shadow-xs flex items-center gap-2.5">
              <div className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${kpi.tone}`}>
                <Icon className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xl font-black text-[#101d37] leading-none">{kpi.value}</div>
                <div className="text-[10px] text-slate-500 mt-1">{kpi.label}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#e2e8f0] rounded-[9px] p-3 shadow-xs space-y-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div>
            <label className="block text-[10.5px] font-medium text-slate-500 mb-1">Search University / Course</label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                maxLength={FIELD_LIMITS.search}
                value={draftFilters.search}
                onChange={(e) => setDraftFilters((prev) => ({ ...prev, search: limitText(e.target.value, FIELD_LIMITS.search) }))}
                onKeyDown={(e) => { if (e.key === 'Enter') applyFilters(); }}
                placeholder="Search by university, course, city..."
                className="w-full pl-8 pr-3 py-1.5 text-[12px] border border-[#cbd5e1] rounded-[6px] focus:outline-none focus:ring-1 focus:ring-[#087cf5] bg-white"
              />
            </div>
          </div>
          <div>
            <label className="block text-[10.5px] font-medium text-slate-500 mb-1">Program Level</label>
            <select value={draftFilters.level} onChange={(e) => setDraftFilters((p) => ({ ...p, level: e.target.value }))} className="w-full px-2.5 py-1.5 text-[12px] border border-[#cbd5e1] rounded-[6px] bg-white">
              <option value="All">All Levels</option>
              {levelOptions.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[10.5px] font-medium text-slate-500 mb-1">Course Field</label>
            <select value={draftFilters.field} onChange={(e) => setDraftFilters((p) => ({ ...p, field: e.target.value }))} className="w-full px-2.5 py-1.5 text-[12px] border border-[#cbd5e1] rounded-[6px] bg-white">
              <option value="All">All Fields</option>
              {fieldOptions.map((f) => <option key={f} value={f}>{f}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[10.5px] font-medium text-slate-500 mb-1">City</label>
            <select value={draftFilters.city} onChange={(e) => setDraftFilters((p) => ({ ...p, city: e.target.value }))} className="w-full px-2.5 py-1.5 text-[12px] border border-[#cbd5e1] rounded-[6px] bg-white">
              <option value="All">All Cities</option>
              {cityOptions.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 items-end">
          <div>
            <label className="block text-[10.5px] font-medium text-slate-500 mb-1">University Type</label>
            <select value={draftFilters.type} onChange={(e) => setDraftFilters((p) => ({ ...p, type: e.target.value }))} className="w-full px-2.5 py-1.5 text-[12px] border border-[#cbd5e1] rounded-[6px] bg-white">
              <option value="All">All Types</option>
              {typeOptions.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[10.5px] font-medium text-slate-500 mb-1">Application Deadline</label>
            <select value={draftFilters.deadline} onChange={(e) => setDraftFilters((p) => ({ ...p, deadline: e.target.value }))} className="w-full px-2.5 py-1.5 text-[12px] border border-[#cbd5e1] rounded-[6px] bg-white">
              <option value="All">Any Deadline</option>
              {deadlineOptions.map((d) => <option key={d} value={d}>{formatDeadline(d)}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[10.5px] font-medium text-slate-500 mb-1">Application Fee</label>
            <select value={draftFilters.fee} onChange={(e) => setDraftFilters((p) => ({ ...p, fee: e.target.value }))} className="w-full px-2.5 py-1.5 text-[12px] border border-[#cbd5e1] rounded-[6px] bg-white">
              <option value="Any">Any Fee</option>
              {feeOptions.map((f) => <option key={f} value={f}>{f}</option>)}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={applyFilters} className="flex-1 px-3 py-1.5 bg-[#087cf5] hover:bg-[#076ed9] text-white rounded-[6px] text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer">
              <Filter className="w-3.5 h-3.5" /> Filter
            </button>
            <button onClick={resetFilters} className="px-3 py-1.5 border border-[#cbd5e1] hover:bg-slate-50 text-[#475569] rounded-[6px] text-[12px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer">
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
          </div>
        </div>
      </div>

      {/* Main table + detail panel */}
      <div className={`grid grid-cols-1 ${selectedItem ? 'xl:grid-cols-12' : ''} gap-3 items-start min-w-0`}>
        <div className={`${selectedItem ? 'xl:col-span-7' : 'xl:col-span-12'} min-w-0 w-full space-y-3`}>
          <div className="bg-white border border-[#e2e8f0] rounded-[9px] shadow-xs overflow-hidden">
            <div className="p-3 border-b border-[#f1f5f9] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-baseline gap-1.5">
                <h3 className="text-[13.5px] font-bold text-[#101d37]">Universities &amp; Courses</h3>
                <span className="text-[11px] text-slate-500">({filteredItems.length} results)</span>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {compareIds.length > 0 && (
                  <button
                    onClick={() => void handleBulkShortlist()}
                    disabled={!isUnlocked || bulkShortlisting || selectedUnshortlistedItems.length === 0}
                    className="px-2.5 py-1 text-[11px] rounded-[6px] font-semibold inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    {bulkShortlisting ? <Loader2 className="w-3 h-3 animate-spin" /> : <Bookmark className="w-3 h-3" />}
                    Shortlist Selected ({selectedUnshortlistedItems.length})
                  </button>
                )}
                {shortlistedItems.length > 0 && (
                  <button
                    disabled={!isUnlocked}
                    onClick={handleClearShortlist}
                    className="px-2.5 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-50 rounded-[6px] border border-rose-200 flex items-center gap-1 disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Clear Shortlist ({shortlistedItems.length})
                  </button>
                )}
                <label className="flex items-center gap-1.5 text-[11px] text-slate-500 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={onlyShortlisted}
                    onChange={(e) => setOnlyShortlisted(e.target.checked)}
                    className="w-3.5 h-3.5 rounded border-[#cbd5e1]"
                  />
                  Show only shortlisted
                </label>
                <button
                  disabled={!isUnlocked}
                  onClick={() => setShowAddUniModal(true)}
                  className="px-2.5 py-1 text-[11px] font-medium text-[#087cf5] hover:bg-[#eff6ff] rounded-[6px] border border-[#bfdbfe] flex items-center gap-1 disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <Plus className="w-3.5 h-3.5" /> Add University Manually
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-[11px] border-collapse min-w-[1000px]">
                <thead>
                  <tr className="bg-[#f8fafc] text-slate-500 font-medium border-b border-[#e2e8f0]">
                    <th className="py-2 px-2 w-8">#</th>
                    <th className="py-2 px-2 w-8 text-center" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={paginatedItems.length > 0 && paginatedItems.every((u) => compareIds.includes(u.id))}
                        onChange={handleSelectAllCompare}
                        className="w-3.5 h-3.5 rounded border-[#cbd5e1] cursor-pointer"
                      />
                    </th>
                    <th className="py-2 px-2.5 min-w-[190px]">University</th>
                    <th className="py-2 px-2 min-w-[85px]">City</th>
                    <th className="py-2 px-2 min-w-[80px]">Level</th>
                    <th className="py-2 px-2 min-w-[230px]">Course</th>
                    <th className="py-2 px-2 min-w-[90px]">Duration</th>
                    <th className="py-2 px-2 min-w-[110px]">Application Fee</th>
                    <th className="py-2 px-2 min-w-[120px]">Deadline</th>
                    <th className="py-2 px-2 min-w-[95px] text-center">Status</th>
                    <th className="py-2 px-2 text-right min-w-[105px]">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f1f5f9]">
                  {paginatedItems.map((uni, rowIndex) => {
                    const isSelected = selectedItem?.id === uni.id;
                    return (
                      <tr
                        key={uni.id}
                        onClick={() => setSelectedUniId(uni.id)}
                        className={`hover:bg-[#f8fbff] transition-colors cursor-pointer ${isSelected ? 'bg-[#f0f7ff]' : ''}`}
                      >
                        <td className="py-1.5 px-2 text-slate-400">{(page - 1) * PAGE_SIZE + rowIndex + 1}</td>
                        <td className="py-1.5 px-2" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={compareIds.includes(uni.id)}
                            onChange={() => toggleCompare(uni.id)}
                            className="w-3.5 h-3.5 rounded border-[#cbd5e1] cursor-pointer"
                          />
                        </td>
                        <td className="py-1.5 px-2.5">
                          <div className="flex items-center gap-2">
                            {uni.logo ? (
                              <img src={uni.logo} alt={uni.university} className="w-5 h-5 object-contain shrink-0" />
                            ) : (
                              <div className="w-5 h-5 rounded bg-slate-100 text-slate-400 flex items-center justify-center shrink-0">
                                <Landmark className="w-3 h-3" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="font-semibold text-[#101d37] truncate max-w-[190px]">{uni.university}</div>
                              <div className="text-[9px] text-slate-500">{uni.type}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-1.5 px-2 text-slate-600">{uni.city}</td>
                        <td className="py-1.5 px-2 text-slate-600">{uni.level}</td>
                        <td className="py-1.5 px-2">
                          <div className="font-medium text-[#101d37] truncate max-w-[260px]">{uni.program}</div>
                          <div className="text-[9px] text-slate-400 truncate max-w-[260px]">{uni.field}</div>
                        </td>
                        <td className="py-1.5 px-2 text-slate-600">{uni.duration}</td>
                        <td className="py-1.5 px-2 text-slate-600">
                          {formatDisplayAmount(uni.applicationFee, uni.country, 'application_fee')}
                        </td>
                        <td className="py-1.5 px-2 text-slate-600">{formatDeadline(uni.deadline)}</td>
                        <td className="py-1.5 px-2 text-center">
                          <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusBadge(uni.status)}`}>
                            {uni.status}
                          </span>
                        </td>
                        <td className="py-1.5 px-2 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1 relative">
                            <button
                              onClick={() => setSelectedUniId(uni.id)}
                              className="px-2 py-0.5 bg-white border border-[#cbd5e1] hover:bg-slate-50 text-[#087cf5] rounded-[5px] text-[10.5px] font-medium inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Eye className="w-3 h-3" /> View
                            </button>
                            <button
                              onClick={() => setMenuId(menuId === uni.id ? null : uni.id)}
                              className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                            >
                              <MoreVertical className="w-3.5 h-3.5" />
                            </button>
                            {menuId === uni.id && (
                              <div className="absolute right-0 top-full mt-1 w-44 bg-white border border-slate-200 rounded-lg shadow-xl z-30 py-1 text-left">
                                <button
                                  disabled={!isUnlocked}
                                  onClick={() => {
                                    void toggleShortlist(uni);
                                    setMenuId(null);
                                  }}
                                  className="w-full px-3 py-1.5 text-[10.5px] text-slate-700 hover:bg-slate-50 flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
                                >
                                  <Bookmark className="w-3 h-3" />
                                  {uni.status === 'Shortlisted' ? 'Remove from shortlist' : 'Shortlist'}
                                </button>
                                <button
                                  onClick={() => {
                                    toggleCompare(uni.id);
                                    setMenuId(null);
                                  }}
                                  className="w-full px-3 py-1.5 text-[10.5px] text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                                >
                                  <Scale className="w-3 h-3" />
                                  {compareIds.includes(uni.id) ? 'Remove from compare' : 'Add to compare'}
                                </button>
                                <button
                                  onClick={() => {
                                    setSendItems([uni]);
                                    setMenuId(null);
                                  }}
                                  className="w-full px-3 py-1.5 text-[10.5px] text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                                >
                                  <Send className="w-3 h-3" /> Share details
                                </button>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="px-3 py-2 bg-[#f8fafc] border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-slate-500">
              <span>
                Showing{' '}
                <span className="font-bold text-[#101d37]">
                  {filteredItems.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filteredItems.length)}
                </span>{' '}
                of <span className="font-bold text-[#101d37]">{filteredItems.length}</span> courses
                {catalogLoading && ' · loading database…'}
              </span>
              <div className="flex items-center gap-1">
                <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} className="p-1 rounded border border-slate-200 bg-white disabled:opacity-40">
                  <ChevronLeft className="w-3 h-3" />
                </button>
                <span className="px-2 text-[10px] font-semibold">Page {page} / {totalPages}</span>
                <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages} className="p-1 rounded border border-slate-200 bg-white disabled:opacity-40">
                  <ChevronRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>

          {/* Shortlisted universities */}
          <div className="bg-white border border-[#e2e8f0] rounded-[9px] shadow-xs overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-[#e5edf5] flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-[13px] font-bold text-[#101d37] flex items-center gap-1.5">
                  <Bookmark className="w-4 h-4 text-emerald-600" />
                  Shortlisted Universities ({shortlistedItems.length})
                </h3>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  Saved options for {selectedStudent.name}.
                </p>
              </div>
              {shortlistedItems.length > 0 && (
                <div className="flex items-center gap-2">
                  <button
                    disabled={!isUnlocked}
                    onClick={handleClearShortlist}
                    className="px-2.5 py-1 rounded-[5px] border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 text-[10.5px] font-semibold inline-flex items-center gap-1 disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <Trash2 className="w-3 h-3" /> Clear Shortlist
                  </button>
                  <button
                    disabled
                    className="px-3 py-1.5 rounded-[5px] bg-slate-200 text-slate-400 text-[10.5px] font-bold inline-flex items-center gap-1.5 cursor-not-allowed"
                  >
                    <span>Forward to Profile Approval</span> <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>

            {shortlistedItems.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {shortlistedItems.map((item) => (
                  <div key={item.id} className="px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 hover:bg-emerald-50/30">
                    <div className="min-w-0">
                      <div className="text-[11.5px] font-bold text-[#101d37] truncate max-w-[320px]">{item.university}</div>
                      <div className="text-[10px] text-slate-500 truncate max-w-[420px]">
                        {item.program} · {item.city} · {item.level}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-[10px]">
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[9.5px] font-bold">
                        Shortlisted
                      </span>
                      <button
                        onClick={() => setSelectedUniId(item.id)}
                        className="px-2 py-0.5 rounded-[5px] border border-slate-300 bg-white text-[#087cf5] text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3 h-3" /> View
                      </button>
                      <button
                        disabled={!isUnlocked}
                        onClick={() => void toggleShortlist(item)}
                        className="px-2 py-0.5 rounded-[5px] border border-rose-200 bg-rose-50 text-rose-600 text-[10px] font-semibold inline-flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <X className="w-3 h-3" /> Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 text-center text-slate-400">
                <Bookmark className="w-7 h-7 mx-auto mb-2 text-slate-300" />
                <p className="text-[11.5px] font-semibold text-slate-600">No universities shortlisted yet</p>
              </div>
            )}
          </div>
        </div>

        {/* Right detail panel */}
        {selectedItem && (
          <div className="xl:col-span-5 min-w-0 w-full">
            <div className="bg-white border border-[#e2e8f0] rounded-[10px] shadow-md overflow-hidden sticky top-20">
              <div className="px-4 pt-3.5 pb-2 flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-[17px] font-bold text-[#101d37] leading-tight">{selectedItem.university}</h3>
                  <p className="text-[10.5px] text-slate-500 mt-0.5">{selectedItem.program}</p>
                </div>
                <button onClick={() => setSelectedUniId('__none__')} className="p-1 text-slate-400 hover:text-slate-600">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="px-2 flex items-center gap-0.5 text-[10.5px] border-b border-slate-100 overflow-x-auto">
                {(['Overview', 'Courses', 'Admission Requirements', 'Fees', 'Deadlines', 'Scholarships'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-2 py-2 border-b-2 font-semibold whitespace-nowrap ${
                      activeTab === tab ? 'border-[#087cf5] text-[#087cf5]' : 'border-transparent text-slate-500'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              <div className="p-3.5 space-y-2 text-[11px]">
                {activeTab === 'Overview' && (
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { icon: MapPin, label: 'Location', value: `${selectedItem.city}, ${selectedItem.country}` },
                      { icon: Trophy, label: 'Type', value: selectedItem.type },
                      { icon: Languages, label: 'Language', value: selectedItem.language },
                      { icon: Calendar, label: 'Deadline', value: formatDeadline(selectedItem.deadline) },
                      { icon: CreditCard, label: 'App Fee', value: formatDisplayAmount(selectedItem.applicationFee, selectedItem.country, 'application_fee') },
                      { icon: Clock, label: 'Duration', value: selectedItem.duration },
                    ].map((it) => {
                      const Icon = it.icon;
                      return (
                        <div key={it.label} className="rounded-lg border border-slate-100 bg-slate-50/70 p-2">
                          <div className="text-[8.5px] uppercase text-slate-400 flex items-center gap-1">
                            <Icon className="w-3 h-3" /> {it.label}
                          </div>
                          <div className="font-semibold text-[#101d37] text-[10.5px] mt-1">{it.value || '-'}</div>
                        </div>
                      );
                    })}
                  </div>
                )}
                {activeTab !== 'Overview' && (
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-[11px] space-y-1">
                    <div><strong>Program:</strong> {selectedItem.program}</div>
                    <div><strong>Eligibility:</strong> {selectedItem.eligibility} {selectedItem.percentage}</div>
                    <div><strong>Intake:</strong> {selectedItem.intake}</div>
                    <div><strong>Deadline:</strong> {selectedItem.deadline}</div>
                  </div>
                )}
              </div>

              <div className="p-3 border-t border-slate-100 grid grid-cols-3 gap-2">
                <button
                  disabled={!isUnlocked}
                  onClick={() => void toggleShortlist(selectedItem)}
                  className={`px-2 py-2 rounded-[6px] text-[10.5px] font-semibold inline-flex items-center justify-center gap-1 disabled:opacity-45 disabled:cursor-not-allowed ${
                    selectedItem.status === 'Shortlisted' ? 'bg-emerald-600 text-white' : 'bg-[#087cf5] text-white'
                  }`}
                >
                  <Bookmark className="w-3 h-3" />
                  {selectedItem.status === 'Shortlisted' ? 'Shortlisted' : 'Shortlist'}
                </button>
                <button
                  onClick={() => toggleCompare(selectedItem.id)}
                  className="px-2 py-2 rounded-[6px] border border-slate-300 bg-white text-[10.5px] font-medium text-slate-700 inline-flex items-center justify-center gap-1"
                >
                  <Scale className="w-3 h-3" />
                  {compareIds.includes(selectedItem.id) ? 'In Compare' : 'Compare'}
                </button>
                <button
                  onClick={() => setSendItems([selectedItem])}
                  className="px-2 py-2 rounded-[6px] border border-slate-300 bg-white text-[10.5px] font-medium text-slate-700 inline-flex items-center justify-center gap-1"
                >
                  <Send className="w-3 h-3" /> Share
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Add University Modal */}
      {showAddUniModal && isUnlocked && (
        <ModalOverlay className="fixed inset-0 z-[70] bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-lg p-5 space-y-3 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-[#101d37]">Add University Manually</h3>
              <button onClick={() => setShowAddUniModal(false)} className="text-slate-400 hover:text-slate-600"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <label className="col-span-2">
                <span className="block text-slate-500 mb-1">University Name *</span>
                <input required maxLength={FIELD_LIMITS.universityName} value={manualForm.university} onChange={(e) => setManualForm((p) => ({ ...p, university: limitText(e.target.value, FIELD_LIMITS.universityName) }))} className="w-full px-2.5 py-1.5 border border-slate-300 rounded-[6px]" />
              </label>
              <label className="col-span-2">
                <span className="block text-slate-500 mb-1">Program / Course *</span>
                <input required maxLength={FIELD_LIMITS.courseName} value={manualForm.program} onChange={(e) => setManualForm((p) => ({ ...p, program: limitText(e.target.value, FIELD_LIMITS.courseName) }))} className="w-full px-2.5 py-1.5 border border-slate-300 rounded-[6px]" />
              </label>
              <label>
                <span className="block text-slate-500 mb-1">City</span>
                <input maxLength={FIELD_LIMITS.shortText} value={manualForm.city} onChange={(e) => setManualForm((p) => ({ ...p, city: limitText(e.target.value, FIELD_LIMITS.shortText) }))} className="w-full px-2.5 py-1.5 border border-slate-300 rounded-[6px]" />
              </label>
              <div className="block">
                <span className="block text-slate-500 mb-1">Application Fee</span>
                <CurrencyAmountInput value={manualForm.applicationFee} onChange={(formatted) => setManualForm((p) => ({ ...p, applicationFee: formatted }))} defaultCurrency={inferDefaultCurrency(selectedStudent.country, 'application_fee')} />
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button onClick={() => setShowAddUniModal(false)} className="px-3 py-1.5 border border-slate-300 rounded-[6px] text-[11px] font-semibold text-slate-600">Cancel</button>
              <button onClick={handleManualAdd} disabled={manualSaving} className="px-3.5 py-1.5 bg-[#087cf5] text-white rounded-[6px] text-[11px] font-semibold">
                {manualSaving ? 'Saving…' : 'Add & Shortlist'}
              </button>
            </div>
          </div>
        </ModalOverlay>
      )}

      {/* Compare Modal */}
      {showCompareModal && (
        <ModalOverlay className="fixed inset-0 z-[70] bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] p-5 flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-[#101d37]">University Comparison ({compareItems.length})</h3>
              <button onClick={() => setShowCompareModal(false)} className="text-slate-400 hover:text-slate-600"><X className="w-4 h-4" /></button>
            </div>
            <div className="flex-1 overflow-auto mt-3">
              <table className="w-full text-[11px] text-left border-collapse">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[9px]">
                  <tr>
                    <th className="py-2 px-2">Attribute</th>
                    {compareItems.map((i) => <th key={i.id} className="py-2 px-2">{i.university}</th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {([
                    ['Program', (i: CourseItem) => i.program],
                    ['City', (i: CourseItem) => i.city],
                    ['Level', (i: CourseItem) => i.level],
                    ['Duration', (i: CourseItem) => i.duration],
                    ['Language', (i: CourseItem) => i.language],
                    ['Deadline', (i: CourseItem) => i.deadline],
                  ] as Array<[string, (i: CourseItem) => string]>).map(([lbl, fn]) => (
                    <tr key={lbl}>
                      <td className="py-2 px-2 font-semibold text-slate-500">{lbl}</td>
                      {compareItems.map((i) => <td key={i.id} className="py-2 px-2">{fn(i) || '-'}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button onClick={() => setShowCompareModal(false)} className="px-3 py-1.5 border border-slate-300 rounded-[6px] text-[11px] font-semibold">Close</button>
            </div>
          </div>
        </ModalOverlay>
      )}

      {/* Add Compare Modal */}
      {showAddCompareModal && (
        <ModalOverlay className="fixed inset-0 z-[70] bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-lg p-5 space-y-3 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-[#101d37]">Add Universities to Compare</h3>
              <button onClick={() => setShowAddCompareModal(false)} className="text-slate-400 hover:text-slate-600"><X className="w-4 h-4" /></button>
            </div>
            <input value={compareSearch} onChange={(e) => setCompareSearch(e.target.value)} placeholder="Search course or university..." className="w-full px-3 py-1.5 border border-slate-300 rounded-[6px] text-[11px]" />
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {items.filter((i) => !compareSearch.trim() || `${i.university} ${i.program}`.toLowerCase().includes(compareSearch.toLowerCase())).slice(0, 80).map((i) => (
                <div key={i.id} className="py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold truncate">{i.university}</div>
                    <div className="text-[9.5px] text-slate-500 truncate">{i.program}</div>
                  </div>
                  <button onClick={() => !compareIds.includes(i.id) && toggleCompare(i.id)} className="px-2 py-1 rounded text-[9.5px] font-semibold bg-blue-50 text-[#087cf5] border border-blue-200">
                    {compareIds.includes(i.id) ? 'Added' : 'Add'}
                  </button>
                </div>
              ))}
            </div>
            <div className="flex justify-end border-t border-slate-100 pt-3">
              <button onClick={() => { setShowAddCompareModal(false); if (compareIds.length) setShowCompareModal(true); }} className="px-3 py-1.5 bg-[#087cf5] text-white rounded-[6px] text-[11px] font-semibold">Done ({compareIds.length})</button>
            </div>
          </div>
        </ModalOverlay>
      )}

      {/* Share Modal */}
      {sendItems && sendItems.length > 0 && (
        <ModalOverlay className="fixed inset-0 z-[70] bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-md p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-[#101d37]">Share Options</h3>
              <button onClick={() => setSendItems(null)} className="text-slate-400 hover:text-slate-600"><X className="w-4 h-4" /></button>
            </div>
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 max-h-[220px] overflow-y-auto text-[10.5px] whitespace-pre-line">{shareText}</div>
            <div className="grid grid-cols-2 gap-2">
              <a href={studentPhoneDigits ? `https://wa.me/${studentPhoneDigits}?text=${encodeURIComponent(shareText)}` : '#'} target="_blank" rel="noreferrer" className="px-3 py-2 rounded-[6px] bg-emerald-600 text-white text-[11px] font-semibold text-center">WhatsApp</a>
              <button onClick={() => { navigator.clipboard?.writeText(shareText); showToast('Copied!'); }} className="px-3 py-2 rounded-[6px] border border-slate-300 bg-white text-[11px] font-semibold inline-flex items-center justify-center gap-1"><Copy className="w-3 h-3" /> Copy</button>
            </div>
          </div>
        </ModalOverlay>
      )}
    </div>
  );
};
