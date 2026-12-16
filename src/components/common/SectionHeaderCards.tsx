import React from 'react';
import {
  CheckCircle2,
  Clock,
  RotateCcw,
  Users,
  XCircle,
} from 'lucide-react';
import {
  addProfileTimelineActivity,
  DocsStudentRecord,
  updateCommonProfileSection,
  UpgradSectionKey,
} from '../../services/presumeApi';

export type SectionFilterKey = 'all' | 'done' | 'pending' | 'dropped';

export interface SectionCardCounts {
  all: number;
  done: number;
  pending: number;
  dropped: number;
}

interface SectionHeaderCardsProps {
  totalLabel: string;
  doneLabel: string;
  pendingLabel?: string;
  droppedLabel?: string;
  doneHint?: string;
  pendingHint?: string;
  droppedHint?: string;
  counts: SectionCardCounts;
  activeFilter: SectionFilterKey;
  onSelectFilter: (filter: SectionFilterKey) => void;
}

export const SectionHeaderCards: React.FC<SectionHeaderCardsProps> = ({
  totalLabel,
  doneLabel,
  pendingLabel = 'Pending',
  droppedLabel = 'Dropped',
  doneHint = 'Completed',
  pendingHint = 'Action Needed',
  droppedHint = 'Inactive / Dropped',
  counts,
  activeFilter,
  onSelectFilter,
}) => {
  const cards: Array<{
    key: SectionFilterKey;
    label: string;
    value: number;
    icon: React.ComponentType<any>;
    iconTone: string;
    hintTone: string;
    valueTone: string;
    activeBorder: string;
    hint: string;
  }> = [
    {
      key: 'all',
      label: totalLabel,
      value: counts.all,
      icon: Users,
      iconTone: 'bg-[#eef4ff] text-[#2563eb]',
      hintTone: 'text-[#2563eb]',
      valueTone: 'text-[#101d37]',
      activeBorder: 'border-blue-500 ring-2 ring-blue-100',
      hint: 'All Students',
    },
    {
      key: 'done',
      label: doneLabel,
      value: counts.done,
      icon: CheckCircle2,
      iconTone: 'bg-emerald-50 text-emerald-600',
      hintTone: 'text-emerald-600',
      valueTone: 'text-emerald-700',
      activeBorder: 'border-emerald-500 ring-2 ring-emerald-100',
      hint: doneHint,
    },
    {
      key: 'pending',
      label: pendingLabel,
      value: counts.pending,
      icon: Clock,
      iconTone: 'bg-amber-50 text-amber-600',
      hintTone: 'text-amber-600',
      valueTone: 'text-[#101d37]',
      activeBorder: 'border-amber-500 ring-2 ring-amber-100',
      hint: pendingHint,
    },
    {
      key: 'dropped',
      label: droppedLabel,
      value: counts.dropped,
      icon: XCircle,
      iconTone: 'bg-rose-50 text-rose-500',
      hintTone: 'text-rose-500',
      valueTone: 'text-rose-600',
      activeBorder: 'border-rose-500 ring-2 ring-rose-100',
      hint: droppedHint,
    },
  ];

  const visibleCards = cards.filter(
    (card) => card.key !== 'dropped' || counts.dropped > 0
  );

  React.useEffect(() => {
    if (counts.dropped === 0 && activeFilter === 'dropped') {
      onSelectFilter('all');
    }
  }, [counts.dropped, activeFilter, onSelectFilter]);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-[repeat(auto-fit,minmax(185px,1fr))] gap-2.5">
      {visibleCards.map((card) => {
        const Icon = card.icon;
        const isActive = activeFilter === card.key;
        return (
          <button
            key={card.key}
            type="button"
            onClick={() => onSelectFilter(card.key)}
            className={`text-left rounded-[12px] border bg-white px-3.5 py-3 shadow-xs transition-all hover:shadow-sm cursor-pointer ${
              isActive ? card.activeBorder : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-[10px] flex items-center justify-center shrink-0 ${card.iconTone}`}
              >
                <Icon className="w-[18px] h-[18px]" strokeWidth={1.9} />
              </div>
              <div className="min-w-0">
                <div className={`text-[20px] font-extrabold leading-none ${card.valueTone}`}>
                  {card.value}
                </div>
                <div className="text-[11px] font-medium text-slate-500 mt-1 truncate">
                  {card.label}
                </div>
                <div className={`text-[10.5px] font-bold mt-0.5 truncate ${card.hintTone}`}>
                  {card.hint}
                </div>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
};

export function isStudentDropped(st: DocsStudentRecord): boolean {
  return /drop/i.test(String(st.overallStatus || ''));
}

export function getShortlistingStatus(st: DocsStudentRecord): 'done' | 'pending' | 'dropped' {
  if (isStudentDropped(st)) return 'dropped';
  const shortlists = st.rawProfile?.shortlists || [];
  if (
    st.stageNumber >= 3 ||
    (shortlists.length > 0 && shortlists.some((s: any) => /approv/i.test(String(s.status || ''))))
  ) {
    return 'done';
  }
  return 'pending';
}

export function getApprovalStatus(st: DocsStudentRecord): 'done' | 'pending' | 'dropped' {
  if (isStudentDropped(st)) return 'dropped';
  const appr = st.rawProfile?.approval;
  if (
    st.stageNumber >= 4 ||
    Boolean(appr?.agreement_signed) ||
    /signed/i.test(String(appr?.agreement_status || ''))
  ) {
    return 'done';
  }
  return 'pending';
}

export function getDocumentationStatus(st: DocsStudentRecord): 'done' | 'pending' | 'dropped' {
  if (isStudentDropped(st)) return 'dropped';
  const verified = (st.documents || []).filter((d) => /approv|verif/i.test(d.status || '')).length;
  if (st.stageNumber >= 5 || verified >= 16) return 'done';
  return 'pending';
}

export function getSubmitApplicationsStatus(st: DocsStudentRecord): 'done' | 'pending' | 'dropped' {
  if (isStudentDropped(st)) return 'dropped';
  const hasSubmitted = (st.applications || []).some(
    (a) => !['draft', 'form completed', 'docs uploaded', ''].includes(String(a.status || '').trim().toLowerCase())
  );
  if (hasSubmitted || st.overallStatus === 'Applications Closed') return 'done';
  return 'pending';
}

export function getApplicationsProgressStatus(st: DocsStudentRecord): 'done' | 'pending' | 'dropped' {
  if (isStudentDropped(st)) return 'dropped';
  const apps = st.applications || [];
  if (apps.some((a) => /offer|accept/i.test(String(a.status || '')))) return 'done';
  if (apps.length > 0 && apps.every((a) => /reject/i.test(String(a.status || '')))) return 'dropped';
  return 'pending';
}

export function getOfferLettersStatus(st: DocsStudentRecord): 'done' | 'pending' | 'dropped' {
  if (isStudentDropped(st)) return 'dropped';
  if (
    (st.offers || []).length > 0 ||
    (st.applications || []).some((a) => /offer|accept/i.test(String(a.status || '')))
  ) {
    return 'done';
  }
  return 'pending';
}

export function getFinalUniversityStatus(st: DocsStudentRecord): 'done' | 'pending' | 'dropped' {
  if (isStudentDropped(st)) return 'dropped';
  if (st.overallStatus === 'Completed' || Boolean(st.rawProfile?.final_university?.university_name)) {
    return 'done';
  }
  return 'pending';
}

export function computeSectionCounts(
  students: DocsStudentRecord[],
  classify: (st: DocsStudentRecord) => 'done' | 'pending' | 'dropped'
): SectionCardCounts {
  let done = 0;
  let pending = 0;
  let dropped = 0;
  for (const st of students) {
    const status = classify(st);
    if (status === 'done') done += 1;
    else if (status === 'dropped') dropped += 1;
    else pending += 1;
  }
  return { all: students.length, done, pending, dropped };
}

export const StudentDropToggleButton: React.FC<{
  student: DocsStudentRecord;
  section: UpgradSectionKey;
  restoreStatus?: string;
  onUpdated: () => Promise<any> | void;
}> = ({ student, section, restoreStatus = 'Active', onUpdated }) => {
  const [busy, setBusy] = React.useState(false);
  const dropped = isStudentDropped(student);
  const isUnlocked = Boolean(student.upgradLocks?.[section]?.unlocked);

  const handleToggle = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isUnlocked || busy) return;
    setBusy(true);
    try {
      const nextStatus = dropped ? restoreStatus : 'Dropped';
      await updateCommonProfileSection(
        student.id,
        'profile',
        { overall_status: nextStatus },
        section
      );
      await addProfileTimelineActivity(
        student.id,
        dropped ? 'Profile Restored' : 'Profile Marked Dropped',
        dropped
          ? `Restored profile status to ${nextStatus} from ${section}.`
          : `Marked student profile as Dropped from ${section}.`,
        section
      );
      await onUpdated();
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      disabled={!isUnlocked || busy}
      onClick={(e) => void handleToggle(e)}
      title={
        !isUnlocked
          ? 'Request Admin unlock first to change Dropped status'
          : dropped
            ? 'Restore student to active'
            : 'Mark student as Dropped'
      }
      className={`inline-flex items-center gap-1 px-2 py-1 rounded-[5px] border text-[10.5px] font-semibold transition-colors ${
        !isUnlocked
          ? 'bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed'
          : dropped
            ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200 cursor-pointer'
            : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200 cursor-pointer'
      }`}
    >
      {dropped ? <RotateCcw className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
      <span>{busy ? '…' : dropped ? 'Restore' : 'Drop'}</span>
    </button>
  );
};
