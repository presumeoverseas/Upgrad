import React from 'react';
import { UserCheck } from 'lucide-react';
import { DocsStudentRecord } from '../../services/presumeApi';
import { useDocsPortal } from '../../context/DocsPortalContext';
import { normalizeCounsellorName } from '../../constants/counsellors';

interface CounsellorFilterHeaderProps {
  students?: DocsStudentRecord[];
}

export const CounsellorFilterHeader: React.FC<CounsellorFilterHeaderProps> = ({
  students: propStudents,
}) => {
  const {
    students: ctxStudents,
    counsellors,
    selectedCounsellor,
    setSelectedCounsellor,
  } = useDocsPortal();

  const sourceStudents = propStudents || ctxStudents;

  const countFor = (counsellorName: string) =>
    sourceStudents.filter(
      (st) => normalizeCounsellorName(st.counsellor).toLowerCase() === counsellorName.toLowerCase()
    ).length;

  return (
    <div className="bg-white border border-[#e5edf5] rounded-[9px] p-2.5 shadow-xs flex flex-wrap items-center justify-between gap-2.5 w-full min-w-0">
      <div className="flex flex-wrap items-center gap-1.5 text-[11.5px] min-w-0">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-slate-50 border border-slate-200/80 text-[10.5px] font-bold uppercase tracking-wider text-slate-500 mr-0.5 shrink-0">
          <UserCheck className="w-3.5 h-3.5 text-[#087cf5]" />
          Counsellors
        </span>

        <button
          type="button"
          onClick={() => setSelectedCounsellor('ALL')}
          className={`px-3 py-1.5 rounded-[6px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            selectedCounsellor === 'ALL'
              ? 'bg-[#087cf5] text-white shadow-xs'
              : 'bg-slate-50 text-[#52627a] hover:bg-slate-100 hover:text-[#101d37]'
          }`}
        >
          All Counsellors ({sourceStudents.length})
        </button>

        {counsellors.map((name) => {
          const active = selectedCounsellor.toLowerCase() === name.toLowerCase();
          const cnt = countFor(name);
          return (
            <button
              key={name}
              type="button"
              onClick={() => setSelectedCounsellor(name)}
              className={`px-3 py-1.5 rounded-[6px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#087cf5] text-white shadow-xs'
                  : 'bg-slate-50 text-[#52627a] hover:bg-slate-100 hover:text-[#101d37]'
              }`}
            >
              {name} ({cnt})
            </button>
          );
        })}
      </div>

      {selectedCounsellor !== 'ALL' && (
        <button
          type="button"
          onClick={() => setSelectedCounsellor('ALL')}
          className="px-2.5 py-1 rounded-full bg-blue-50 text-[#087cf5] border border-blue-200 text-[10.5px] font-bold hover:bg-blue-100 transition-colors cursor-pointer shrink-0"
        >
          Showing: {selectedCounsellor} ✕
        </button>
      )}
    </div>
  );
};
