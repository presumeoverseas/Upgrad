import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Clock,
  MessageCircle,
  Phone,
  Plus,
  Search,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { useDocsPortal } from '../context/DocsPortalContext';
import { useUpGradWorkflow } from '../context/UpGradWorkflowContext';
import {
  createUpgradTask,
  deleteUpgradTask,
  DocsStudentRecord,
  fetchUpgradTasks,
  toggleUpgradTask,
  UpgradTaskItem,
} from '../services/presumeApi';
import { StudentAvatar } from '../components/common/StudentAvatar';
import { ModalOverlay } from '../components/common/ModalOverlay';
import { COUNSELLOR_OPTIONS, normalizeCounsellorName } from '../constants/counsellors';

type TaskFilterCard = 'all' | 'urgent' | 'upcoming' | 'completed';

export const TasksView: React.FC = () => {
  const { students, counsellors, setSelectedStudentId, refreshProfiles } = useDocsPortal();
  const { selectedStudent: wfSelected, routeViewMode, navigate } = useUpGradWorkflow();

  const [tasks, setTasks] = useState<UpgradTaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCard, setActiveCard] = useState<TaskFilterCard>('all');
  const [counsellorFilter, setCounsellorFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [focusedStudentId, setFocusedStudentId] = useState<string>('');

  const [showAddModal, setShowAddModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState({
    studentId: '',
    title: '',
    dueDate: new Date().toISOString().slice(0, 10),
    time: '11:30 AM',
    assignedTo: COUNSELLOR_OPTIONS[0] as string,
    channel: 'Call',
    tag: 'High Priority' as 'Due Now' | 'Upcoming' | 'High Priority',
    notes: '',
    updateFollowUp: true,
  });

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3000);
  };

  const loadTasks = useCallback(async () => {
    try {
      const list = await fetchUpgradTasks();
      setTasks(list);
    } catch {
      // keep previous tasks on transient failure
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTasks();
    const onRefresh = () => void loadTasks();
    window.addEventListener('upgrad-data-changed', onRefresh);
    return () => window.removeEventListener('upgrad-data-changed', onRefresh);
  }, [loadTasks]);

  // Honor deep link e.g. navigate('tasks', studentId) from Dashboard Schedule Call / Chat
  useEffect(() => {
    const requestedId = routeViewMode === 'profile' ? wfSelected?.id : '';
    if (requestedId) {
      const matched = students.find((s) => s.id === requestedId);
      setFocusedStudentId(requestedId);
      if (matched) {
        setSearchQuery(matched.name);
        setForm((prev) => ({
          ...prev,
          studentId: matched.id,
          assignedTo: normalizeCounsellorName(matched.counsellor) || prev.assignedTo,
        }));
      }
    }
  }, [wfSelected?.id, routeViewMode, students]);

  const studentById = useMemo(() => {
    const map = new Map<string, DocsStudentRecord>();
    for (const s of students) map.set(s.id, s);
    return map;
  }, [students]);

  const counts = useMemo(() => {
    const all = tasks.length;
    const urgent = tasks.filter(
      (t) => !t.completed && (t.tag === 'Due Now' || t.tag === 'High Priority')
    ).length;
    const upcoming = tasks.filter((t) => !t.completed && t.tag === 'Upcoming').length;
    const completed = tasks.filter((t) => t.completed).length;
    return { all, urgent, upcoming, completed };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((t) => {
      if (activeCard === 'completed' && !t.completed) return false;
      if (
        activeCard === 'urgent' &&
        (t.completed || (t.tag !== 'Due Now' && t.tag !== 'High Priority'))
      ) {
        return false;
      }
      if (activeCard === 'upcoming' && (t.completed || t.tag !== 'Upcoming')) return false;

      if (counsellorFilter !== 'ALL') {
        const linkedStudent = t.studentId ? studentById.get(t.studentId) : undefined;
        const owner = normalizeCounsellorName(t.assignedTo || linkedStudent?.counsellor);
        if (owner.toLowerCase() !== counsellorFilter.toLowerCase()) return false;
      }

      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.studentName.toLowerCase().includes(q) ||
        (t.assignedTo || '').toLowerCase().includes(q) ||
        (t.notes || '').toLowerCase().includes(q)
      );
    });
  }, [tasks, activeCard, counsellorFilter, searchQuery, studentById]);

  const upcomingStudentFollowUps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...students]
      .filter((st) => {
        if (
          counsellorFilter !== 'ALL' &&
          normalizeCounsellorName(st.counsellor).toLowerCase() !== counsellorFilter.toLowerCase()
        ) {
          return false;
        }
        if (!q) return true;
        return (
          st.name.toLowerCase().includes(q) ||
          st.preferredCourse.toLowerCase().includes(q) ||
          (st.counsellor || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => String(a.nextFollowUp || '9999').localeCompare(String(b.nextFollowUp || '9999')));
  }, [students, counsellorFilter, searchQuery]);

  const openScheduleModalForStudent = (st?: DocsStudentRecord) => {
    const target = st || students[0];
    setForm({
      studentId: target?.id || '',
      title: target ? `Follow-up with ${target.name}` : '',
      dueDate:
        target?.nextFollowUp && /^\d{4}-\d{2}-\d{2}$/.test(target.nextFollowUp)
          ? target.nextFollowUp
          : new Date().toISOString().slice(0, 10),
      time: '11:30 AM',
      assignedTo: normalizeCounsellorName(target?.counsellor) || counsellors[0] || 'Neha Sharma',
      channel: 'Call',
      tag: 'High Priority',
      notes: '',
      updateFollowUp: true,
    });
    setShowAddModal(true);
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      const target = form.studentId ? studentById.get(form.studentId) : undefined;
      await createUpgradTask({
        title: form.title.trim(),
        studentName: target?.name || 'General Operations',
        studentId: target?.id,
        time: form.time.trim() || '11:30 AM',
        dueDate: form.dueDate,
        assignedTo: form.assignedTo,
        channel: form.channel,
        tag: form.tag,
        notes: form.notes.trim() || undefined,
        updateFollowUp: form.updateFollowUp,
      });
      await Promise.all([loadTasks(), refreshProfiles()]);
      setShowAddModal(false);
      showToast('Task & student follow-up scheduled cleanly.');
    } catch (err: any) {
      showToast(err?.message || 'Could not schedule task.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (taskId: string) => {
    setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t)));
    try {
      await toggleUpgradTask(taskId);
    } catch {
      void loadTasks();
    }
  };

  const handleDelete = async (taskId: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    try {
      await deleteUpgradTask(taskId);
      showToast('Task removed.');
    } catch {
      void loadTasks();
    }
  };

  const openStudentStage = (st: DocsStudentRecord) => {
    setSelectedStudentId(st.id);
    const s = Math.max(1, Number(st.stageNumber) || 1);
    if (s >= 7) navigate('final-university', st.id);
    else if (s === 6) navigate('offer-letters', st.id);
    else if (s === 5) navigate('applications-progress', st.id);
    else if (s === 4) navigate('documentation', st.id);
    else if (s === 3) navigate('student-approval', st.id);
    else navigate('shortlisting', st.id);
  };

  return (
    <div className="p-2.5 sm:p-4 lg:p-5 w-full min-w-0 space-y-4 select-none">
      {toast && (
        <div className="fixed top-16 right-5 z-[80] bg-[#07182c] text-white text-xs px-4 py-2.5 rounded-lg shadow-xl">
          {toast}
        </div>
      )}

      {/* Top Filter Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-[repeat(auto-fit,minmax(185px,1fr))] gap-2.5">
        {[
          {
            key: 'all' as const,
            label: 'All Tasks',
            value: counts.all,
            hint: 'Total Operational Tasks',
            icon: CheckSquare,
            iconTone: 'bg-blue-50 text-[#087cf5]',
            hintTone: 'text-[#087cf5]',
            activeBorder: 'border-[#087cf5] ring-2 ring-[#087cf5]/15',
          },
          {
            key: 'urgent' as const,
            label: 'Due Now / Priority',
            value: counts.urgent,
            hint: 'Immediate Action Required',
            icon: AlertCircle,
            iconTone: 'bg-rose-50 text-rose-600',
            hintTone: 'text-rose-600',
            activeBorder: 'border-rose-500 ring-2 ring-rose-100',
          },
          {
            key: 'upcoming' as const,
            label: 'Upcoming Follow-ups',
            value: counts.upcoming,
            hint: 'Scheduled Queue',
            icon: Clock,
            iconTone: 'bg-amber-50 text-amber-600',
            hintTone: 'text-amber-600',
            activeBorder: 'border-amber-500 ring-2 ring-amber-100',
          },
          {
            key: 'completed' as const,
            label: 'Completed',
            value: counts.completed,
            hint: 'Resolved Items',
            icon: CheckCircle2,
            iconTone: 'bg-emerald-50 text-emerald-600',
            hintTone: 'text-emerald-600',
            activeBorder: 'border-emerald-500 ring-2 ring-emerald-100',
          },
        ].map((card) => {
          const Icon = card.icon;
          const active = activeCard === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => setActiveCard(active && card.key !== 'all' ? 'all' : card.key)}
              className={`text-left rounded-[10px] border bg-white px-3.5 py-3 shadow-xs transition-all cursor-pointer flex items-center justify-between gap-3 ${
                active ? card.activeBorder : 'border-[#e5edf5] hover:border-slate-300'
              }`}
            >
              <div className="min-w-0">
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 truncate">
                  {card.label}
                </div>
                <div className="text-[22px] font-extrabold leading-tight mt-0.5 text-[#101d37]">
                  {card.value}
                </div>
                <div className={`text-[10.5px] font-semibold mt-0.5 truncate ${card.hintTone}`}>
                  {card.hint}
                </div>
              </div>
              <div
                className={`w-10 h-10 rounded-[10px] flex items-center justify-center shrink-0 ${card.iconTone}`}
              >
                <Icon className="w-[18px] h-[18px]" strokeWidth={2} />
              </div>
            </button>
          );
        })}
      </div>

      {/* Header & Controls */}
      <div className="bg-white border border-[#e2e8f0] rounded-xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#087cf5] border border-blue-200 flex items-center justify-center shrink-0">
            <CheckSquare className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-[17px] font-bold text-[#101d37] leading-tight">
              Tasks &amp; Operational Follow-ups
            </h1>
            <p className="text-[11.5px] text-slate-500 mt-0.5">
              Schedule student follow-ups synced to SQLite profiles, coordinate across counsellors, and jump directly to WhatsApp chat or student stages.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => openScheduleModalForStudent()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#087cf5] hover:bg-blue-600 text-white text-[12px] font-bold shadow-xs cursor-pointer transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Schedule Task / Follow-up</span>
        </button>
      </div>

      {/* Filters Row */}
      <div className="bg-white border border-[#e2e8f0] rounded-xl p-2.5 shadow-xs flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              if (!e.target.value) setFocusedStudentId('');
            }}
            placeholder="Filter tasks or student follow-ups by name, counsellor, or notes..."
            className="w-full pl-9 pr-8 py-2 rounded-lg border border-slate-200 bg-slate-50 text-[12px] text-[#101d37] focus:outline-none focus:border-[#087cf5] focus:bg-white"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setFocusedStudentId('');
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <select
          value={counsellorFilter}
          onChange={(e) => setCounsellorFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-[12px] font-semibold text-[#101d37] focus:outline-none focus:border-[#087cf5]"
        >
          <option value="ALL">All Counsellors ({counsellors.length})</option>
          {counsellors.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Split Workspace: Tasks Queue + Live Student Follow-Ups */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start min-w-0">
        {/* Left: Tasks List */}
        <div className="xl:col-span-7 min-w-0 w-full bg-white border border-[#e2e8f0] rounded-xl shadow-xs overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-[13.5px] font-bold text-[#101d37]">
              Follow-Up Task Queue ({filteredTasks.length})
            </h2>
            <span className="text-[11px] text-slate-400 font-medium">
              Click checkbox to resolve
            </span>
          </div>

          {loading ? (
            <div className="p-8 text-center text-xs text-slate-400">Loading tasks…</div>
          ) : filteredTasks.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <div className="text-sm font-bold text-[#101d37]">No tasks match this filter</div>
              <p className="text-xs text-slate-500">
                Schedule a new follow-up or clear your search filter.
              </p>
              <button
                type="button"
                onClick={() => openScheduleModalForStudent()}
                className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#087cf5] text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Follow-up Task
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredTasks.map((task) => {
                const st = task.studentId ? studentById.get(task.studentId) : undefined;
                return (
                  <div
                    key={task.id}
                    className={`p-3.5 transition-colors flex flex-col sm:flex-row sm:items-start justify-between gap-3 ${
                      task.completed ? 'bg-slate-50/60 opacity-75' : 'hover:bg-blue-50/30'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <input
                        type="checkbox"
                        checked={task.completed}
                        onChange={() => void handleToggle(task.id)}
                        className="mt-1 w-4 h-4 rounded border-slate-300 text-[#087cf5] cursor-pointer shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`text-[13px] font-bold ${
                              task.completed
                                ? 'line-through text-slate-400'
                                : 'text-[#101d37]'
                            }`}
                          >
                            {task.title}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              task.tag === 'Due Now'
                                ? 'bg-rose-50 text-rose-700 border-rose-200'
                                : task.tag === 'High Priority'
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : 'bg-blue-50 text-[#087cf5] border-blue-200'
                            }`}
                          >
                            {task.tag}
                          </span>
                          {task.channel && (
                            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-semibold">
                              {task.channel}
                            </span>
                          )}
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                          <span className="font-semibold text-slate-700">
                            {st ? st.name : task.studentName}
                          </span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1 text-[#087cf5] font-semibold">
                            <Calendar className="w-3 h-3" />
                            {task.dueDate || 'Today'} · {task.time}
                          </span>
                          <span>·</span>
                          <span className="px-1.5 py-0.2 rounded bg-blue-50 text-[#087cf5] text-[10px] font-bold">
                            {task.assignedTo || st?.counsellor || 'Neha Sharma'}
                          </span>
                        </div>

                        {task.notes && (
                          <p className="mt-1.5 text-[11.5px] text-slate-600 bg-slate-50 border border-slate-200/70 rounded-lg px-2.5 py-1.5">
                            {task.notes}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Linked Actions */}
                    <div className="flex items-center gap-1.5 shrink-0 pl-7 sm:pl-0">
                      {st && (
                        <>
                          <button
                            type="button"
                            onClick={() => navigate('communication', st.id)}
                            title={`WhatsApp Chat with ${st.name}`}
                            className="p-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openStudentStage(st)}
                            title={`Open ${st.name} active stage`}
                            className="px-2.5 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-[#087cf5] hover:bg-blue-100 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <span>Open Stage</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleDelete(task.id)}
                        title="Delete Task"
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Synced Student Next Follow-Up Schedule */}
        <div className="xl:col-span-5 min-w-0 w-full bg-white border border-[#e2e8f0] rounded-xl shadow-xs overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-[13.5px] font-bold text-[#101d37]">
                Student Follow-Up Schedule ({upcomingStudentFollowUps.length})
              </h2>
              <p className="text-[10.5px] text-slate-500">
                Live dates synced with Dashboard &amp; Student Profiles
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
            {upcomingStudentFollowUps.map((st) => {
              const isHighlighted = focusedStudentId === st.id;
              return (
                <div
                  key={st.id}
                  className={`p-3 transition-colors flex items-center justify-between gap-2.5 ${
                    isHighlighted ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <StudentAvatar
                      name={st.name}
                      src={st.avatar}
                      className="w-9 h-9 rounded-full border border-slate-200 shrink-0 text-[10px]"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[12.5px] font-bold text-[#101d37] truncate">
                          {st.name}
                        </span>
                        <span className="px-1.5 py-0.2 rounded bg-blue-50 text-[#087cf5] text-[9.5px] font-bold">
                          {normalizeCounsellorName(st.counsellor) || 'Assigned Counsellor'}
                        </span>
                      </div>
                      <div className="text-[10.5px] text-slate-500 truncate">
                        {st.overallStatus || st.currentStage} · {st.preferredCourse}
                      </div>
                      <div className="text-[10.5px] font-bold text-[#087cf5] mt-0.5">
                        Next Follow-Up: {st.nextFollowUp || 'Not scheduled'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {st.phone && (
                      <a
                        href={`tel:${st.phone}`}
                        title={`Call ${st.phone}`}
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                      >
                        <Phone className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => navigate('communication', st.id)}
                      title={`Chat with ${st.name}`}
                      className="p-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openScheduleModalForStudent(st)}
                      title="Schedule Follow-up Task"
                      className="px-2 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-[#087cf5] hover:bg-blue-100 text-[10.5px] font-bold cursor-pointer inline-flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Task</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Add Task / Schedule Follow-Up Modal */}
      {showAddModal && (
        <ModalOverlay
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAddModal(false);
          }}
        >
          <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-blue-50 text-[#087cf5] flex items-center justify-center">
                  <Calendar className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-[14.5px] font-bold text-[#101d37]">
                    Schedule Task / Student Follow-up
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Saves to SQLite tasks &amp; optionally updates the student&apos;s Next Follow-Up date.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Student</label>
                  <select
                    value={form.studentId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      const st = studentById.get(nextId);
                      setForm((prev) => ({
                        ...prev,
                        studentId: nextId,
                        assignedTo: st
                          ? normalizeCounsellorName(st.counsellor) || prev.assignedTo
                          : prev.assignedTo,
                        title:
                          !prev.title || prev.title.startsWith('Follow-up with ')
                            ? st
                              ? `Follow-up with ${st.name}`
                              : ''
                            : prev.title,
                      }));
                    }}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 bg-white font-medium text-[#101d37]"
                  >
                    <option value="">General Operations Task</option>
                    {students.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.name} ({normalizeCounsellorName(st.counsellor) || st.studentId})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Assigned Counsellor
                  </label>
                  <select
                    value={form.assignedTo}
                    onChange={(e) => setForm((prev) => ({ ...prev, assignedTo: e.target.value }))}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 bg-white font-medium text-[#101d37]"
                  >
                    {counsellors.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Task / Follow-up Title *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder="e.g. Confirm signed shortlist preferences with Aarav Mehta"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 font-medium text-[#101d37]"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Date</label>
                  <input
                    type="date"
                    value={form.dueDate}
                    onChange={(e) => setForm((prev) => ({ ...prev, dueDate: e.target.value }))}
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Time</label>
                  <input
                    type="text"
                    value={form.time}
                    onChange={(e) => setForm((prev) => ({ ...prev, time: e.target.value }))}
                    placeholder="11:30 AM"
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Channel</label>
                  <select
                    value={form.channel}
                    onChange={(e) => setForm((prev) => ({ ...prev, channel: e.target.value }))}
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white"
                  >
                    <option value="Call">Call</option>
                    <option value="WhatsApp">WhatsApp</option>
                    <option value="Email">Email</option>
                    <option value="Document Review">Document Review</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Priority</label>
                  <select
                    value={form.tag}
                    onChange={(e) => setForm((prev) => ({ ...prev, tag: e.target.value as any }))}
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white"
                  >
                    <option value="Due Now">Due Now</option>
                    <option value="High Priority">High Priority</option>
                    <option value="Upcoming">Upcoming</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
                  placeholder="Context for this follow-up..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-[#101d37]"
                />
              </div>

              {form.studentId && (
                <label className="flex items-center gap-2 text-[11.5px] font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.updateFollowUp}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, updateFollowUp: e.target.checked }))
                    }
                    className="rounded border-slate-300 text-[#087cf5]"
                  />
                  <span>Also update student&apos;s Next Follow-Up date on their CRM profile</span>
                </label>
              )}

              <div className="pt-2 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 text-slate-600 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-[#087cf5] hover:bg-blue-600 text-white font-bold cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-60"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>{saving ? 'Saving…' : 'Save & Schedule'}</span>
                </button>
              </div>
            </form>
          </div>
        </ModalOverlay>
      )}
    </div>
  );
};
