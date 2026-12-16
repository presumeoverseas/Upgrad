import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  History as HistoryIcon,
  RefreshCw,
  Search,
} from 'lucide-react';
import {
  ActivityHistoryItem,
  fetchUpgradActivityHistory,
} from '../../services/presumeApi';
import { useUpGradWorkflow } from '../../context/UpGradWorkflowContext';
import { StudentAvatar } from '../../components/common/StudentAvatar';
import {
  formatRelativeActivityTime,
  getActivityVisual,
} from '../../utils/activityHelpers';

type CategoryFilter =
  | 'ALL'
  | 'offer_final'
  | 'applications'
  | 'lock'
  | 'docs'
  | 'shortlist_approval'
  | 'profile';

export const DocsActivityHistoryView: React.FC = () => {
  const { navigate } = useUpGradWorkflow();
  const [items, setItems] = useState<ActivityHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('ALL');
  const [studentFilter, setStudentFilter] = useState('ALL');

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await fetchUpgradActivityHistory(250);
      setItems(rows);
      setError(null);
    } catch (err: any) {
      setError(err?.message || 'Could not load activity history.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHistory();
    const onRefresh = () => void loadHistory();
    window.addEventListener('upgrad-data-changed', onRefresh);
    window.addEventListener('upgrad-lock-changed', onRefresh);
    return () => {
      window.removeEventListener('upgrad-data-changed', onRefresh);
      window.removeEventListener('upgrad-lock-changed', onRefresh);
    };
  }, [loadHistory]);

  const studentsInFeed = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of items) {
      if (item.studentId && !map.has(item.studentId)) {
        map.set(item.studentId, item.studentName);
      }
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (studentFilter !== 'ALL' && item.studentId !== studentFilter) return false;
      if (categoryFilter === 'offer_final' && !['offer', 'final'].includes(item.category)) {
        return false;
      }
      if (categoryFilter === 'applications' && item.category !== 'applications') return false;
      if (categoryFilter === 'lock' && item.category !== 'lock') return false;
      if (categoryFilter === 'docs' && item.category !== 'docs') return false;
      if (
        categoryFilter === 'shortlist_approval' &&
        !['shortlist', 'approval'].includes(item.category)
      ) {
        return false;
      }
      if (categoryFilter === 'profile' && item.category !== 'profile') return false;

      if (!q) return true;
      return (
        item.studentName.toLowerCase().includes(q) ||
        item.studentCode.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.detail.toLowerCase().includes(q) ||
        item.operatorName.toLowerCase().includes(q)
      );
    });
  }, [items, search, categoryFilter, studentFilter]);

  const categoryTabs: Array<{ id: CategoryFilter; label: string }> = [
    { id: 'ALL', label: `All Activities (${items.length})` },
    {
      id: 'applications',
      label: `Applications (${items.filter((i) => i.category === 'applications').length})`,
    },
    {
      id: 'offer_final',
      label: `Offers & Final (${items.filter((i) => i.category === 'offer' || i.category === 'final').length})`,
    },
    {
      id: 'lock',
      label: `Locks & Unlocks (${items.filter((i) => i.category === 'lock').length})`,
    },
    {
      id: 'docs',
      label: `Documents (${items.filter((i) => i.category === 'docs').length})`,
    },
    {
      id: 'shortlist_approval',
      label: `Shortlist & Approval (${items.filter((i) => i.category === 'shortlist' || i.category === 'approval').length})`,
    },
  ];

  return (
    <div className="p-2.5 sm:p-4 lg:p-5 w-full min-w-0 space-y-3.5">
      {/* Header */}
      <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 text-[#087cf5] flex items-center justify-center shrink-0">
            <HistoryIcon className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-[16px] font-bold text-[#101d37]">
              Pipeline Activity History &amp; Audit Trail
            </h1>
            <p className="text-[12px] text-slate-500">
              Real-time log of all student pipeline changes, offer uploads, section locks/unlocks, and staff actions synced directly from SQLite.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadHistory()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[12px] font-semibold text-slate-700 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 rounded-lg px-4 py-2.5 text-xs text-rose-700 font-medium">
          {error}
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-3.5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {categoryTabs.map((tab) => {
            const active = categoryFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoryFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-[11.5px] font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#087cf5] text-white shadow-xs'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student, university, action, or staff..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50/70 text-[12px] focus:outline-none focus:border-[#087cf5] focus:bg-white"
            />
          </div>

          <select
            value={studentFilter}
            onChange={(e) => setStudentFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-[12px] font-medium text-[#101d37] focus:outline-none focus:border-[#087cf5]"
          >
            <option value="ALL">All Students ({studentsInFeed.length})</option>
            {studentsInFeed.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <span className="text-[11px] font-semibold text-slate-500">
            Showing {filteredItems.length} events
          </span>
        </div>
      </div>

      {/* Activity Feed */}
      <div className="bg-white border border-[#e2e8f0] rounded-[12px] shadow-xs divide-y divide-slate-100 overflow-hidden">
        {filteredItems.length === 0 ? (
          <div className="p-10 text-center text-slate-400 text-[12.5px]">
            {loading
              ? 'Loading pipeline activity history…'
              : 'No pipeline activity events match the selected filter.'}
          </div>
        ) : (
          filteredItems.map((item) => {
            const visual = getActivityVisual(item.category);
            const Icon = visual.icon;
            return (
              <div
                key={item.id}
                className="p-3.5 hover:bg-slate-50/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${visual.iconColor}`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StudentAvatar
                        name={item.studentName}
                        src={item.studentAvatar}
                        className="w-5 h-5 rounded-full border border-slate-200 text-[8px] shrink-0"
                      />
                      <span className="text-[12.5px] font-bold text-[#101d37]">
                        {item.studentName}
                      </span>
                      <span className="text-[10.5px] text-slate-400 font-semibold">
                        {item.studentCode}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${visual.badgeColor}`}
                      >
                        {visual.categoryLabel}
                      </span>
                    </div>

                    <div className="text-[12.5px] font-semibold text-[#101d37]">
                      {item.title}
                    </div>
                    <p className="text-[11.5px] text-slate-600 leading-snug break-words">
                      {item.detail}
                    </p>
                    <div className="text-[10.5px] text-slate-400">
                      By <strong className="text-slate-600">{item.operatorName}</strong> ({item.portalRole}) ·{' '}
                      {item.timestampMs
                        ? new Date(item.timestampMs).toLocaleString('en-IN')
                        : item.createdAt}
                    </div>
                  </div>
                </div>

                <div className="flex sm:flex-col items-end justify-between gap-1.5 shrink-0">
                  <span className="text-[10.5px] font-semibold text-slate-400">
                    {formatRelativeActivityTime(item.timestampMs, item.createdAt)}
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate(item.route, item.studentId)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-50 hover:bg-blue-100 text-[#087cf5] border border-blue-200 text-[11px] font-bold cursor-pointer"
                  >
                    <span>Open</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
