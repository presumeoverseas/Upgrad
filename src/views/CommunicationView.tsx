import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarPlus,
  CheckCheck,
  ExternalLink,
  Mail,
  MessageSquare,
  Phone,
  PhoneCall,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { useDocsPortal } from '../context/DocsPortalContext';
import { useUpGradWorkflow } from '../context/UpGradWorkflowContext';
import {
  ChatMessageItem,
  DocsStudentRecord,
  fetchCommunications,
  markCommunicationRead,
  sendCommunicationMessage,
} from '../services/presumeApi';
import { StudentAvatar } from '../components/common/StudentAvatar';
import { normalizeCounsellorName } from '../constants/counsellors';

type ThreadEntry = {
  threadId: string;
  contactType: 'student' | 'counsellor';
  name: string;
  subtitle: string;
  phone?: string;
  email?: string;
  avatar?: string;
  counsellor?: string;
  stageLabel?: string;
  country?: string;
  student?: DocsStudentRecord;
};

const QUICK_TEMPLATES: Array<{ label: string; build: (t: ThreadEntry) => string }> = [
  {
    label: 'Pending Docs Reminder',
    build: (t) =>
      `Hi ${t.name}, please share your remaining dossier documents so we can proceed smoothly with your ${t.country || 'Italy'} university admissions.`,
  },
  {
    label: 'Shortlist Review',
    build: (t) =>
      `Hi ${t.name}, your shortlisted options for ${t.student?.preferredCourse || 'your target program'} are ready. Let us review and lock your top preferences.`,
  },
  {
    label: 'Application Status Update',
    build: (t) =>
      `Hi ${t.name}, your university application has been submitted and is currently under committee review. We will update you right away once we hear back.`,
  },
  {
    label: 'Offer Congratulations',
    build: (t) =>
      `Congratulations ${t.name}! Your admission offer letter has arrived—let us connect today to complete your seat confirmation and deposit steps.`,
  },
  {
    label: 'Follow-up Call Request',
    build: (t) =>
      `Hi ${t.name}, let us connect for a quick 15-minute call regarding your next admissions milestone.`,
  },
];

function formatBubbleTime(raw?: string): string {
  if (!raw) return '';
  const iso = raw.includes('T') ? raw : `${raw.replace(' ', 'T')}Z`;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return raw.slice(11, 16) || '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDayChip(raw?: string): string {
  if (!raw) return 'Today';
  const iso = raw.includes('T') ? raw : `${raw.replace(' ', 'T')}Z`;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Recent';
  const today = new Date().toISOString().slice(0, 10);
  const dIso = d.toISOString().slice(0, 10);
  if (dIso === today) return 'Today';
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export const CommunicationView: React.FC = () => {
  const { students, counsellors, selectedStudentId, setSelectedStudentId, refreshProfiles } =
    useDocsPortal();
  const {
    currentUser,
    selectedStudent: wfSelected,
    routeViewMode,
    navigate,
  } = useUpGradWorkflow();

  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [contactTab, setContactTab] = useState<'all' | 'students' | 'counsellors'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeThreadId, setActiveThreadId] = useState<string>('');
  const [channel, setChannel] = useState<'whatsapp' | 'email' | 'call_note'>('whatsapp');
  const [draftText, setDraftText] = useState('');
  const [mobileShowChat, setMobileShowChat] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const feedEndRef = useRef<HTMLDivElement>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2800);
  };

  const loadMessages = useCallback(async () => {
    try {
      const items = await fetchCommunications();
      setMessages(items);
    } catch {
      // Keep prior state on transient error
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMessages();
    const onRefresh = () => void loadMessages();
    window.addEventListener('upgrad-data-changed', onRefresh);
    const timer = window.setInterval(onRefresh, 12000);
    return () => {
      window.removeEventListener('upgrad-data-changed', onRefresh);
      window.clearInterval(timer);
    };
  }, [loadMessages]);

  const threads: ThreadEntry[] = useMemo(() => {
    const studentThreads: ThreadEntry[] = students.map((st) => ({
      threadId: st.id,
      contactType: 'student',
      name: st.name,
      subtitle: `${st.preferredCourse || st.country || 'Study Abroad'} · ${st.phone || st.studentId}`,
      phone: st.phone,
      email: st.email,
      avatar: st.avatar,
      counsellor: normalizeCounsellorName(st.counsellor) || 'Assigned Counsellor',
      stageLabel: st.overallStatus || st.currentStage,
      country: st.country,
      student: st,
    }));

    const counsellorThreads: ThreadEntry[] = counsellors.map((cname) => {
      const count = students.filter(
        (st) => normalizeCounsellorName(st.counsellor).toLowerCase() === cname.toLowerCase()
      ).length;
      return {
        threadId: `counsellor:${cname}`,
        contactType: 'counsellor',
        name: cname,
        subtitle: `Admissions Counsellor · ${count} assigned student${count === 1 ? '' : 's'}`,
        counsellor: cname,
        stageLabel: 'Team Counsellor',
      };
    });

    return [...studentThreads, ...counsellorThreads];
  }, [students, counsellors]);

  // Honor deep-link navigation like navigate('communication', studentId)
  useEffect(() => {
    const requestedId =
      (routeViewMode === 'profile' ? wfSelected?.id : undefined) || selectedStudentId;
    if (requestedId && threads.some((t) => t.threadId === requestedId)) {
      setActiveThreadId(requestedId);
      setMobileShowChat(true);
    } else if (!activeThreadId && threads.length > 0) {
      setActiveThreadId(threads[0].threadId);
    }
  }, [wfSelected?.id, routeViewMode, selectedStudentId, threads, activeThreadId]);

  const threadMeta = useMemo(() => {
    const map = new Map<
      string,
      { lastMessage?: ChatMessageItem; unreadCount: number; count: number }
    >();
    for (const m of messages) {
      const prev = map.get(m.threadId) || { unreadCount: 0, count: 0 };
      map.set(m.threadId, {
        lastMessage: m,
        unreadCount:
          prev.unreadCount + (m.direction === 'incoming' && m.status !== 'read' ? 1 : 0),
        count: prev.count + 1,
      });
    }
    return map;
  }, [messages]);

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return threads
      .filter((t) => {
        if (contactTab === 'students' && t.contactType !== 'student') return false;
        if (contactTab === 'counsellors' && t.contactType !== 'counsellor') return false;
        if (!q) return true;
        const lastBody = threadMeta.get(t.threadId)?.lastMessage?.body || '';
        return (
          t.name.toLowerCase().includes(q) ||
          t.subtitle.toLowerCase().includes(q) ||
          (t.counsellor || '').toLowerCase().includes(q) ||
          (t.phone || '').toLowerCase().includes(q) ||
          lastBody.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const aTime = threadMeta.get(a.threadId)?.lastMessage?.createdAt || '';
        const bTime = threadMeta.get(b.threadId)?.lastMessage?.createdAt || '';
        if (aTime !== bTime) return bTime.localeCompare(aTime);
        return a.name.localeCompare(b.name);
      });
  }, [threads, contactTab, searchQuery, threadMeta]);

  const activeThread = useMemo(
    () => threads.find((t) => t.threadId === activeThreadId) || filteredThreads[0] || null,
    [threads, activeThreadId, filteredThreads]
  );

  const activeMessages = useMemo(
    () => (activeThread ? messages.filter((m) => m.threadId === activeThread.threadId) : []),
    [messages, activeThread]
  );

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeMessages.length, activeThread?.threadId]);

  const selectThread = (thread: ThreadEntry) => {
    setActiveThreadId(thread.threadId);
    setMobileShowChat(true);
    if (thread.contactType === 'student') {
      setSelectedStudentId(thread.threadId);
    }
    const meta = threadMeta.get(thread.threadId);
    if (meta && meta.unreadCount > 0) {
      setMessages((prev) =>
        prev.map((m) =>
          m.threadId === thread.threadId && m.direction === 'incoming'
            ? { ...m, status: 'read' }
            : m
        )
      );
      void markCommunicationRead(thread.threadId);
    }
  };

  const openStudentActiveStage = (st: DocsStudentRecord) => {
    setSelectedStudentId(st.id);
    const s = Math.max(1, Number(st.stageNumber) || 1);
    if (s >= 7) navigate('final-university', st.id);
    else if (s === 6) navigate('offer-letters', st.id);
    else if (s === 5) navigate('applications-progress', st.id);
    else if (s === 4) navigate('documentation', st.id);
    else if (s === 3) navigate('student-approval', st.id);
    else navigate('shortlisting', st.id);
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!activeThread || !draftText.trim() || sending) return;
    setSending(true);
    const body = draftText.trim();
    setDraftText('');
    try {
      const saved = await sendCommunicationMessage({
        threadId: activeThread.threadId,
        contactType: activeThread.contactType,
        contactName: activeThread.name,
        senderName: currentUser?.name || activeThread.counsellor || 'CRM Lead',
        senderRole: 'staff',
        direction: 'outgoing',
        channel,
        body,
      });
      setMessages((prev) => [...prev, saved]);
      if (activeThread.contactType === 'student') {
        void refreshProfiles();
      }
    } catch (err: any) {
      setDraftText(body);
      showToast(err?.message || 'Failed to send outreach update.');
    } finally {
      setSending(false);
    }
  };

  const totalUnread = useMemo(
    () => messages.filter((m) => m.direction === 'incoming' && m.status !== 'read').length,
    [messages]
  );

  const studentContactsCount = threads.filter((t) => t.contactType === 'student').length;
  const counsellorContactsCount = threads.filter((t) => t.contactType === 'counsellor').length;

  return (
    <div className="p-2.5 sm:p-4 lg:p-5 w-full min-w-0 space-y-3 select-none">
      {toast && (
        <div className="fixed top-16 right-5 z-[80] bg-[#07182c] text-white text-xs px-4 py-2.5 rounded-lg shadow-xl">
          {toast}
        </div>
      )}

      {/* Main Omnichannel CRM Inbox Split Workspace */}
      <div className="bg-white border border-[#e2e8f0] rounded-xl shadow-xs overflow-hidden flex h-[calc(100vh-110px)] min-h-[540px] w-full min-w-0">
        {/* LEFT PANE: Directory & Active Outreach Threads */}
        <aside
          className={`${
            mobileShowChat ? 'hidden md:flex' : 'flex'
          } w-full md:w-[310px] lg:w-[345px] xl:w-[370px] shrink-0 border-r border-slate-200 flex-col bg-white min-w-0`}
        >
          {/* Inbox Header */}
          <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2 bg-white shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#eef4ff] text-[#087cf5] border border-blue-200/80 flex items-center justify-center shrink-0">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[14px] font-bold text-[#101d37] leading-tight flex items-center gap-2 truncate">
                  <span>Communications Hub</span>
                  {totalUnread > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full bg-[#087cf5] text-white text-[10px] font-bold">
                      {totalUnread}
                    </span>
                  )}
                </div>
                <div className="text-[10.5px] text-slate-500 truncate">
                  {studentContactsCount} Students · {counsellorContactsCount} Counsellors
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void loadMessages()}
              title="Sync Conversations"
              className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-[#087cf5] transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {/* Search & Segment Tabs */}
          <div className="p-2.5 bg-[#f8fafc] border-b border-slate-200 space-y-2 shrink-0">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search student, counsellor, phone..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-white border border-slate-200 text-[12px] text-[#101d37] focus:outline-none focus:border-[#087cf5]"
              />
            </div>

            <div className="grid grid-cols-3 gap-1 bg-slate-200/60 p-0.5 rounded-lg text-[11px] font-semibold">
              {[
                { id: 'all' as const, label: `All (${threads.length})` },
                { id: 'students' as const, label: `Students (${studentContactsCount})` },
                { id: 'counsellors' as const, label: `Team (${counsellorContactsCount})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setContactTab(tab.id)}
                  className={`py-1 px-2 rounded-md transition-all cursor-pointer truncate ${
                    contactTab === tab.id
                      ? 'bg-white text-[#101d37] shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-[#101d37]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Thread Rows */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {filteredThreads.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                No conversations match your current filter.
              </div>
            ) : (
              filteredThreads.map((t) => {
                const isSelected = activeThread?.threadId === t.threadId;
                const meta = threadMeta.get(t.threadId);
                const last = meta?.lastMessage;
                return (
                  <button
                    key={t.threadId}
                    type="button"
                    onClick={() => selectThread(t)}
                    className={`w-full text-left px-3.5 py-3 flex items-start gap-2.5 transition-colors cursor-pointer relative ${
                      isSelected
                        ? 'bg-[#eef4ff]/80 border-l-[3px] border-l-[#087cf5]'
                        : 'hover:bg-slate-50 border-l-[3px] border-l-transparent'
                    }`}
                  >
                    {t.contactType === 'student' ? (
                      <StudentAvatar
                        name={t.name}
                        src={t.avatar}
                        className="w-9 h-9 rounded-full border border-slate-200 shrink-0 text-xs"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-[#101d37] text-white font-bold text-xs flex items-center justify-center shrink-0">
                        {t.name
                          .split(' ')
                          .map((p) => p[0])
                          .join('')
                          .slice(0, 2)
                          .toUpperCase()}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12.5px] font-bold text-[#101d37] truncate">
                          {t.name}
                        </span>
                        <span
                          className={`text-[10px] shrink-0 ${
                            meta?.unreadCount ? 'text-[#087cf5] font-bold' : 'text-slate-400'
                          }`}
                        >
                          {last ? formatBubbleTime(last.createdAt) : ''}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                        <span
                          className={`px-1.5 py-0.2 rounded text-[9.5px] font-bold border ${
                            t.contactType === 'counsellor'
                              ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                              : 'bg-blue-50 text-[#087cf5] border-blue-200'
                          }`}
                        >
                          {t.contactType === 'counsellor'
                            ? 'Counsellor'
                            : t.counsellor || 'Student'}
                        </span>
                        {t.contactType === 'student' && t.stageLabel && (
                          <span className="text-[10px] text-slate-500 font-medium truncate">
                            {t.stageLabel}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 mt-1">
                        <p className="text-[11px] text-slate-500 truncate">
                          {last
                            ? `${last.direction === 'outgoing' ? 'You: ' : ''}${last.body}`
                            : t.subtitle}
                        </p>
                        {meta && meta.unreadCount > 0 && (
                          <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#087cf5] text-white text-[9.5px] font-bold flex items-center justify-center shrink-0">
                            {meta.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* RIGHT PANE: Clean SaaS CRM Conversation & Outreach Log */}
        <section
          className={`${
            mobileShowChat ? 'flex' : 'hidden md:flex'
          } flex-1 flex-col min-w-0 bg-[#f8fafc]`}
        >
          {!activeThread ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-500">
              <div className="w-12 h-12 rounded-2xl bg-[#eef4ff] text-[#087cf5] flex items-center justify-center mb-3">
                <MessageSquare className="w-6 h-6" />
              </div>
              <div className="text-[15px] font-bold text-[#101d37]">
                Select a Student or Counsellor
              </div>
              <p className="text-xs mt-1 max-w-md text-slate-500">
                Choose any contact from the left inbox to view outreach history, send updates, schedule a follow-up, or open their workflow dossier.
              </p>
            </div>
          ) : (
            <>
              {/* Active Contact Context Header */}
              <div className="bg-white border-b border-slate-200 px-3.5 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobileShowChat(false)}
                    className="md:hidden px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700"
                  >
                    Inbox
                  </button>
                  {activeThread.contactType === 'student' ? (
                    <StudentAvatar
                      name={activeThread.name}
                      src={activeThread.avatar}
                      className="w-10 h-10 rounded-full border border-slate-200 shrink-0 text-xs"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-[#101d37] text-white font-bold text-xs flex items-center justify-center shrink-0">
                      <Users className="w-4 h-4" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-[14.5px] font-bold text-[#101d37] truncate">
                        {activeThread.name}
                      </h3>
                      <span className="px-2 py-0.5 rounded-full bg-[#eef4ff] border border-blue-200 text-[10px] font-bold text-[#087cf5]">
                        {activeThread.contactType === 'student'
                          ? `Counsellor: ${activeThread.counsellor}`
                          : 'Admissions Team'}
                      </span>
                      {activeThread.stageLabel && activeThread.contactType === 'student' && (
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-semibold">
                          {activeThread.stageLabel}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate mt-0.5">
                      {activeThread.subtitle}
                      {activeThread.email ? ` · ${activeThread.email}` : ''}
                    </div>
                  </div>
                </div>

                {/* Linked Portal Actions */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {activeThread.phone && (
                    <a
                      href={`tel:${activeThread.phone}`}
                      title={`Call ${activeThread.phone}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold text-slate-700"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#087cf5]" />
                      <span className="hidden sm:inline">Call</span>
                    </a>
                  )}
                  {activeThread.phone && (
                    <a
                      href={`https://wa.me/${activeThread.phone.replace(/\D/g, '').length === 10 ? '91' + activeThread.phone.replace(/\D/g, '') : activeThread.phone.replace(/\D/g, '')}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold text-slate-700"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="hidden lg:inline">External WA</span>
                    </a>
                  )}
                  {activeThread.student && (
                    <>
                      <button
                        type="button"
                        onClick={() => navigate('tasks', activeThread.student!.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer"
                      >
                        <CalendarPlus className="w-3.5 h-3.5 text-amber-600" />
                        <span>Schedule Follow-up</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openStudentActiveStage(activeThread.student!)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#087cf5] hover:bg-blue-600 text-white text-[11px] font-semibold cursor-pointer shadow-2xs"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>Open Stage Profile</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Clean Conversation Timeline Feed */}
              <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-3">
                {activeMessages.length === 0 ? (
                  <div className="mx-auto max-w-md bg-white border border-slate-200 rounded-xl p-5 text-center text-xs text-slate-500 shadow-2xs mt-8">
                    No recorded outreach yet with <strong className="text-[#101d37]">{activeThread.name}</strong>. Send an update or log a call note below—entries sync directly to the student&apos;s SQLite timeline.
                  </div>
                ) : (
                  activeMessages.map((msg, idx) => {
                    const prev = activeMessages[idx - 1];
                    const showDate =
                      !prev || formatDayChip(prev.createdAt) !== formatDayChip(msg.createdAt);
                    const outgoing = msg.direction === 'outgoing';
                    const chBadge =
                      msg.channel === 'email'
                        ? { label: 'Email', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' }
                        : msg.channel === 'call_note'
                        ? { label: 'Call Log', cls: 'bg-amber-50 text-amber-700 border-amber-200' }
                        : { label: 'Message', cls: 'bg-blue-50 text-[#087cf5] border-blue-200' };

                    return (
                      <React.Fragment key={msg.id}>
                        {showDate && (
                          <div className="flex items-center gap-3 my-2">
                            <div className="flex-1 h-px bg-slate-200" />
                            <span className="px-2.5 py-0.5 rounded-full bg-white border border-slate-200 text-[10px] font-bold text-slate-500">
                              {formatDayChip(msg.createdAt)}
                            </span>
                            <div className="flex-1 h-px bg-slate-200" />
                          </div>
                        )}
                        <div className={`flex ${outgoing ? 'justify-end' : 'justify-start'}`}>
                          <div
                            className={`max-w-[85%] sm:max-w-[72%] rounded-xl px-4 py-2.5 shadow-2xs text-[12.5px] leading-relaxed border ${
                              outgoing
                                ? 'bg-[#087cf5] text-white border-[#087cf5]'
                                : 'bg-white text-[#101d37] border-slate-200'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-3 mb-1">
                              <span
                                className={`text-[10.5px] font-bold ${
                                  outgoing ? 'text-blue-100' : 'text-[#101d37]'
                                }`}
                              >
                                {msg.senderName}
                              </span>
                              <span
                                className={`px-1.5 py-0.2 rounded text-[9px] font-bold border ${
                                  outgoing
                                    ? 'bg-white/15 text-white border-white/25'
                                    : chBadge.cls
                                }`}
                              >
                                {chBadge.label}
                              </span>
                            </div>
                            <p className="whitespace-pre-wrap select-text break-words">{msg.body}</p>
                            <div
                              className={`flex items-center justify-end gap-1 mt-1.5 text-[10px] ${
                                outgoing ? 'text-blue-100/90' : 'text-slate-400'
                              }`}
                            >
                              <span>{formatBubbleTime(msg.createdAt)}</span>
                              {outgoing && (
                                <CheckCheck
                                  className={`w-3.5 h-3.5 ${
                                    msg.status === 'read' ? 'text-white' : 'text-blue-200'
                                  }`}
                                />
                              )}
                            </div>
                          </div>
                        </div>
                      </React.Fragment>
                    );
                  })
                )}
                <div ref={feedEndRef} />
              </div>

              {/* Quick Outreach Templates */}
              <div className="bg-white border-t border-slate-200 px-3.5 sm:px-5 pt-2.5 pb-1.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase shrink-0 mr-1">
                  <Sparkles className="w-3 h-3 text-[#087cf5]" /> Templates:
                </span>
                {QUICK_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={() => setDraftText(tpl.build(activeThread))}
                    className="px-2.5 py-1 rounded-md bg-slate-50 hover:bg-[#eef4ff] border border-slate-200 hover:border-blue-200 text-[10.5px] font-semibold text-slate-600 hover:text-[#087cf5] whitespace-nowrap cursor-pointer transition-colors"
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>

              {/* Omnichannel Composer Footer */}
              <form
                onSubmit={handleSendMessage}
                className="bg-white px-3.5 sm:px-5 pb-3 pt-1.5 flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0"
              >
                <div className="inline-flex rounded-lg bg-slate-100 border border-slate-200 p-0.5 shrink-0 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setChannel('whatsapp')}
                    className={`px-2.5 py-1 rounded-md cursor-pointer inline-flex items-center gap-1 transition-colors ${
                      channel === 'whatsapp'
                        ? 'bg-white text-[#087cf5] shadow-2xs font-bold'
                        : 'text-slate-600 hover:text-[#101d37]'
                    }`}
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Message</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setChannel('email')}
                    className={`px-2.5 py-1 rounded-md cursor-pointer inline-flex items-center gap-1 transition-colors ${
                      channel === 'email'
                        ? 'bg-white text-indigo-700 shadow-2xs font-bold'
                        : 'text-slate-600 hover:text-[#101d37]'
                    }`}
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Email</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setChannel('call_note')}
                    className={`px-2.5 py-1 rounded-md cursor-pointer inline-flex items-center gap-1 transition-colors ${
                      channel === 'call_note'
                        ? 'bg-white text-amber-700 shadow-2xs font-bold'
                        : 'text-slate-600 hover:text-[#101d37]'
                    }`}
                  >
                    <PhoneCall className="w-3.5 h-3.5" />
                    <span>Call Log</span>
                  </button>
                </div>

                <input
                  type="text"
                  maxLength={1500}
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  placeholder={`Write a ${
                    channel === 'email'
                      ? 'email update'
                      : channel === 'call_note'
                      ? 'call summary note'
                      : 'message'
                  } for ${activeThread.name}...`}
                  className="flex-1 min-w-[160px] px-3.5 py-2 rounded-lg bg-slate-50 border border-slate-200 text-[12.5px] text-[#101d37] focus:outline-none focus:border-[#087cf5] focus:bg-white"
                />

                <button
                  type="submit"
                  disabled={!draftText.trim() || sending}
                  className="px-4 py-2 rounded-lg bg-[#087cf5] hover:bg-blue-600 disabled:opacity-45 text-white text-[12px] font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer shadow-2xs transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{sending ? 'Sending…' : 'Send'}</span>
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
};
