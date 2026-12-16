import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  BarChart3,
  CheckCircle2,
  FileCheck2,
  Globe2,
  GraduationCap,
  Layers,
  Plane,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { Tilt3DCard } from './Tilt3DCard';

type PreviewTabId = 'dashboard' | 'docs' | 'shortlist' | 'visa';

interface PreviewTab {
  id: PreviewTabId;
  label: string;
  badge: string;
  icon: React.ComponentType<{ className?: string }>;
  summary: string;
}

const PREVIEW_TABS: PreviewTab[] = [
  {
    id: 'dashboard',
    label: 'Pipeline',
    badge: '12 Stages',
    icon: BarChart3,
    summary:
      'Live operations overview tracking every student from initial enquiry through offer letter, scholarship grant, and arrival.',
  },
  {
    id: 'docs',
    label: 'Doc Audit',
    badge: 'Zero-Gap',
    icon: FileCheck2,
    summary:
      'Verify passports, transcripts, SOPs, IELTS bands, and 28-day bank solvency proofs with instant re-upload triggers.',
  },
  {
    id: 'shortlist',
    label: 'Shortlist',
    badge: 'ECTS + 1+1',
    icon: GraduationCap,
    summary:
      'Compare European public universities and 1+1 articulated pathways side by side, then capture locked digital student approval.',
  },
  {
    id: 'visa',
    label: 'Visa & Grants',
    badge: 'ISEE · VFS',
    icon: Plane,
    summary:
      'Track DSU scholarships, ISEE Parificato, Universitaly Riepilogo, CIMEA DiploMe, VFS biometrics, and Codice Fiscale.',
  },
];

const KPI_CARDS = [
  {
    label: 'Active Students',
    target: 142,
    decimals: 0,
    suffix: '',
    tone: 'border-[#d6e0ea] bg-[#f2f6fa] text-[#2b4c7e]',
  },
  {
    label: 'Docs Verified',
    target: 96.4,
    decimals: 1,
    suffix: '%',
    tone: 'border-[#cfe2d9] bg-[#eef7f2] text-[#25634e]',
  },
  {
    label: 'Offers Received',
    target: 64,
    decimals: 0,
    suffix: '',
    tone: 'border-[#ead8c0] bg-[#fcf5ea] text-[#9a5b13]',
  },
  {
    label: 'Visa Stamped',
    target: 38,
    decimals: 0,
    suffix: '',
    tone: 'border-[#e6d5d2] bg-[#fbf1ef] text-[#a3382c]',
  },
] as const;

const CANDIDATE_ROWS = [
  {
    name: 'Rahul Sharma',
    target: 'University of Padova · Italy',
    stage: 'Stage 06 · Offer Received',
    activity: 'Offer letter synced',
    progress: 68,
    badge: 'bg-[#eaf4ef] text-[#25634e] border-[#c7ddd2]',
  },
  {
    name: 'Priya Singh',
    target: 'IU Berlin 1+1 · Germany',
    stage: 'Stage 04 · Student Approval',
    activity: 'Consent link active',
    progress: 44,
    badge: 'bg-[#eef3f8] text-[#2b4c7e] border-[#cfdce8]',
  },
  {
    name: 'Aarav Mehta',
    target: 'Politecnico di Torino · Italy',
    stage: 'Stage 11 · VFS Biometrics',
    activity: 'Biometrics slot locked',
    progress: 90,
    badge: 'bg-[#fcf4e8] text-[#9a5b13] border-[#ead7bb]',
  },
] as const;

const SIDEBAR_MODULES: Array<{
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  count: string;
  tab?: PreviewTabId;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: BarChart3, count: '142', tab: 'dashboard' },
  { id: 'docs', label: 'Documentation', icon: FileCheck2, count: '28', tab: 'docs' },
  { id: 'shortlist', label: 'Shortlisting', icon: GraduationCap, count: '34', tab: 'shortlist' },
  { id: 'apps', label: 'Applications', icon: Send, count: '19' },
  { id: 'offers', label: 'Offer Letters', icon: Award, count: '15' },
  { id: 'visa', label: 'DSU & Visa Desk', icon: Plane, count: '11', tab: 'visa' },
];

export const CrmWorkspacePreview3D: React.FC = () => {
  const [activeTab, setActiveTab] = useState<PreviewTabId>('dashboard');
  const [inView, setInView] = useState(false);
  const [countProgress, setCountProgress] = useState(0);
  const [barsReady, setBarsReady] = useState(false);
  const [activeCandidateIdx, setActiveCandidateIdx] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const activeMeta = PREVIEW_TABS.find((t) => t.id === activeTab) || PREVIEW_TABS[0];

  // Respect prefers-reduced-motion and trigger entrance animations on scroll
  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setPrefersReducedMotion(reduced);

    if (reduced || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      setCountProgress(1);
      setBarsReady(true);
      return;
    }

    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Ease-out count-up for KPI metrics + smooth progress bar reveal
  useEffect(() => {
    if (!inView || prefersReducedMotion) return;

    const barTimer = window.setTimeout(() => setBarsReady(true), 140);
    let rafId = 0;
    const duration = 950;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - elapsed, 3);
      setCountProgress(eased);
      if (elapsed < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      window.clearTimeout(barTimer);
      cancelAnimationFrame(rafId);
    };
  }, [inView, prefersReducedMotion]);

  // Cycle active candidate spotlight in Pipeline view (pauses while hovered)
  useEffect(() => {
    if (!inView || prefersReducedMotion || isHovered || activeTab !== 'dashboard') return;

    const interval = window.setInterval(() => {
      setActiveCandidateIdx((prev) => (prev + 1) % CANDIDATE_ROWS.length);
    }, 2800);

    return () => window.clearInterval(interval);
  }, [inView, prefersReducedMotion, isHovered, activeTab]);

  return (
    <div ref={containerRef} className="space-y-5 sm:space-y-7">
      {/* Mobile-first Interactive Module Switcher */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="no-scrollbar flex w-full items-center gap-1.5 overflow-x-auto rounded-2xl border border-[#dfd4c4] bg-[#f4ede3] p-1.5 lg:w-auto">
          {PREVIEW_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-all duration-200 cursor-pointer min-h-[40px] ${
                  isActive
                    ? 'bg-[#221e1a] text-[#faf7f2] shadow-sm scale-[1.01]'
                    : 'text-[#5a5147] hover:bg-white/70 hover:text-[#221e1a]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[9.5px] font-extrabold transition-colors ${
                    isActive
                      ? 'bg-[#e2d7c7]/20 text-[#f5efe6]'
                      : 'bg-[#e6dccd] text-[#5a5147]'
                  }`}
                >
                  {tab.badge}
                </span>
              </button>
            );
          })}
        </div>

        <p className="text-xs leading-relaxed text-[#5a5147] lg:max-w-md lg:text-right">
          {activeMeta.summary}
        </p>
      </div>

      {/* 3D Perspective Workstation Frame in Milk & Dusky Glass */}
      <div
        className="perspective-1400 relative py-2 sm:py-4"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <Tilt3DCard
          maxTilt={4}
          scaleOnHover={1.005}
          glareColor="rgba(194, 89, 63, 0.1)"
          className="rounded-2xl sm:rounded-[28px]"
        >
          <div className="preserve-3d relative overflow-hidden rounded-2xl border border-[#dfd3c2] bg-gradient-to-br from-[#fffdf9] via-[#fbf6ee] to-[#f4ece0] p-3.5 shadow-[0_32px_75px_-28px_rgba(68,54,38,0.22)] sm:rounded-[28px] sm:p-6">
            {/* Subtle ambient glass sheen across the top workstation rim */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 h-px overflow-hidden"
            >
              <div className="prelogin-beam h-full w-1/3 bg-gradient-to-r from-transparent via-[#c9956b]/70 to-transparent" />
            </div>

            {/* Simulated CRM Top Window Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#e8dfd1] pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#c96a5b] transition-transform duration-200 hover:scale-125" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#d39c52] transition-transform duration-200 hover:scale-125" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#4c8c74] transition-transform duration-200 hover:scale-125" />
                </div>
                <span className="hidden h-4 w-px bg-[#dfd3c2] sm:block" />
                <div className="flex items-center gap-2 text-xs font-bold text-[#221e1a]">
                  <Layers className="h-3.5 w-3.5 text-[#3b5978]" />
                  <span>Presume Overseas CRM</span>
                  <span className="rounded-md border border-[#d6c9b6] bg-[#efe7da] px-2 py-0.5 text-[10px] font-bold text-[#4a4138] transition-all duration-200">
                    {activeMeta.label}
                  </span>
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#c7ddd2] bg-[#eaf4ef] px-2.5 py-1 text-[10px] font-bold text-[#25634e]">
                <span className="relative flex h-2 w-2 items-center justify-center">
                  <span className="workspace-pulse-ring absolute inline-flex h-full w-full rounded-full bg-[#2e7d62]" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#2e7d62]" />
                </span>
                Live Workspace Preview
              </span>
            </div>

            {/* Simulated CRM Sidebar + Main Stage */}
            <div className="mt-4 grid grid-cols-1 gap-4 lg:mt-5 lg:grid-cols-[210px_1fr] lg:gap-5">
              {/* Left Mini Sidebar (Desktop) */}
              <div className="hidden rounded-2xl border border-[#e5dac9] bg-[#f6efe5] p-3 lg:block">
                <div className="mb-3 px-2 text-[9.5px] font-bold uppercase tracking-[0.16em] text-[#7d7164]">
                  Lifecycle Modules
                </div>
                <div className="space-y-1">
                  {SIDEBAR_MODULES.map((nav) => {
                    const Icon = nav.icon;
                    const highlighted = Boolean(nav.tab && activeTab === nav.tab);
                    const interactive = Boolean(nav.tab);
                    return (
                      <button
                        key={nav.id}
                        type="button"
                        disabled={!interactive}
                        onClick={() => nav.tab && setActiveTab(nav.tab)}
                        className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-[11px] font-semibold transition-all duration-200 ${
                          highlighted
                            ? 'translate-x-0.5 border border-[#c9b9a3] bg-[#fffdf9] text-[#221e1a] shadow-sm'
                            : interactive
                              ? 'border border-transparent text-[#62574c] hover:translate-x-0.5 hover:bg-[#fffdf9]/60 hover:text-[#221e1a] cursor-pointer'
                              : 'border border-transparent text-[#62574c] opacity-85 cursor-default'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <Icon
                            className={`h-3.5 w-3.5 transition-colors duration-200 ${
                              highlighted ? 'text-[#25634e]' : 'text-[#3b5978]'
                            }`}
                          />
                          {nav.label}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[9.5px] font-bold transition-colors ${
                            highlighted
                              ? 'bg-[#221e1a] text-[#faf7f2]'
                              : 'bg-[#eae0d1] text-[#4a4138]'
                          }`}
                        >
                          {nav.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right Interactive View Canvas */}
              <div className="rounded-2xl border border-[#e5dac9] bg-[#fffdf9] p-3.5 sm:p-5">
                {activeTab === 'dashboard' && (
                  <div key="dashboard" className="workspace-panel-switch space-y-4">
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
                      {KPI_CARDS.map((kpi, idx) => {
                        const rawVal = kpi.target * countProgress;
                        const formatted =
                          kpi.decimals > 0
                            ? rawVal.toFixed(kpi.decimals)
                            : Math.round(rawVal).toString();
                        return (
                          <div
                            key={kpi.label}
                            style={{ animationDelay: `${idx * 65}ms` }}
                            className={`workspace-row-in group relative overflow-hidden rounded-xl border p-3 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-sm sm:rounded-2xl ${kpi.tone}`}
                          >
                            <div className="text-[10px] font-bold uppercase tracking-wider opacity-85">
                              {kpi.label}
                            </div>
                            <div className="mt-1 text-lg font-extrabold tabular-nums text-[#221e1a] sm:text-xl">
                              {formatted}
                              {kpi.suffix}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="rounded-xl border border-[#ebe2d5] bg-[#faf7f2] p-3 sm:rounded-2xl sm:p-4">
                      <div className="mb-3 flex items-center justify-between text-xs font-bold text-[#221e1a]">
                        <span className="flex items-center gap-2">
                          <Users className="h-3.5 w-3.5 text-[#3b5978]" />
                          Live Candidate Progression
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[10px] font-medium text-[#7d7164]">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#2e7d62] animate-pulse" />
                          Real-time handovers
                        </span>
                      </div>
                      <div className="space-y-2">
                        {CANDIDATE_ROWS.map((row, idx) => {
                          const isSpotlight = idx === activeCandidateIdx;
                          return (
                            <div
                              key={row.name}
                              onMouseEnter={() => setActiveCandidateIdx(idx)}
                              style={{ animationDelay: `${160 + idx * 90}ms` }}
                              className={`workspace-row-in group flex flex-col justify-between gap-2 rounded-xl border px-3 py-2.5 transition-all duration-300 sm:flex-row sm:items-center sm:px-3.5 ${
                                isSpotlight
                                  ? '-translate-y-0.5 border-[#cbb89e] bg-[#ffffff] shadow-[0_10px_24px_-14px_rgba(68,54,38,0.28)]'
                                  : 'border-[#e8dfd1] bg-[#fffdf9] hover:border-[#d8cab6]'
                              }`}
                            >
                              <div className="flex items-start gap-2.5">
                                <span className="relative mt-1.5 flex h-2 w-2 shrink-0 items-center justify-center">
                                  {isSpotlight && (
                                    <span className="workspace-pulse-ring absolute inline-flex h-full w-full rounded-full bg-[#2e7d62]" />
                                  )}
                                  <span
                                    className={`relative inline-flex h-1.5 w-1.5 rounded-full transition-colors duration-300 ${
                                      isSpotlight ? 'bg-[#2e7d62]' : 'bg-[#cbbba6]'
                                    }`}
                                  />
                                </span>
                                <div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-xs font-extrabold text-[#221e1a]">
                                      {row.name}
                                    </span>
                                    <span
                                      className={`text-[9.5px] font-semibold transition-all duration-300 ${
                                        isSpotlight
                                          ? 'text-[#25634e] opacity-100'
                                          : 'text-[#8b7e70] opacity-0 sm:group-hover:opacity-100'
                                      }`}
                                    >
                                      • {row.activity}
                                    </span>
                                  </div>
                                  <div className="text-[10.5px] text-[#6b6054]">{row.target}</div>
                                </div>
                              </div>

                              <div className="flex items-center justify-between gap-3 sm:justify-end">
                                <div className="relative hidden h-1.5 w-24 overflow-hidden rounded-full bg-[#eae0d1] sm:block">
                                  <div
                                    className="relative h-full overflow-hidden rounded-full bg-gradient-to-r from-[#3b5978] to-[#2e7d62] transition-[width] duration-1000 ease-out"
                                    style={{ width: barsReady ? `${row.progress}%` : '0%' }}
                                  >
                                    {isSpotlight && (
                                      <span className="workspace-shimmer absolute inset-y-0 w-10 bg-gradient-to-r from-transparent via-white/60 to-transparent" />
                                    )}
                                  </div>
                                </div>
                                <span
                                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold transition-transform duration-300 ${
                                    isSpotlight ? 'scale-[1.03]' : ''
                                  } ${row.badge}`}
                                >
                                  {row.stage}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'docs' && (
                  <div key="docs" className="workspace-panel-switch space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-extrabold text-[#221e1a]">
                          Zero-Gap Document Audit Checklist
                        </div>
                        <div className="text-[11px] text-[#6b6054]">
                          Mandatory, Academic, Financial &amp; Application compliance gates
                        </div>
                      </div>
                      <span className="rounded-full border border-[#c7ddd2] bg-[#eaf4ef] px-3 py-1 text-[10.5px] font-bold text-[#25634e]">
                        4 / 5 Verified · Ready to Promote
                      </span>
                    </div>

                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#eae0d1]">
                      <div className="relative h-full w-4/5 overflow-hidden rounded-full bg-gradient-to-r from-[#3b5978] to-[#2e7d62] transition-all duration-700">
                        <span className="workspace-shimmer absolute inset-y-0 w-16 bg-gradient-to-r from-transparent via-white/55 to-transparent" />
                      </div>
                    </div>

                    <div className="space-y-2">
                      {[
                        { doc: 'Valid Passport (Front & Back)', cat: 'Mandatory', status: 'Approved', tone: 'text-[#25634e] bg-[#eaf4ef] border-[#c7ddd2]' },
                        { doc: 'Bachelor Degree & Semester Transcripts', cat: 'Academic', status: 'Approved', tone: 'text-[#25634e] bg-[#eaf4ef] border-[#c7ddd2]' },
                        { doc: 'IELTS / PTE Scorecard (Min 6.5)', cat: 'Mandatory', status: 'Approved', tone: 'text-[#25634e] bg-[#eaf4ef] border-[#c7ddd2]' },
                        { doc: 'Statement of Purpose (SOP) & 2 LORs', cat: 'Application', status: 'Under Review', tone: 'text-[#2b4c7e] bg-[#eef3f8] border-[#cfdce8]' },
                        { doc: '28-Day Bank Solvency Statement', cat: 'Financial', status: 'Approved', tone: 'text-[#25634e] bg-[#eaf4ef] border-[#c7ddd2]' },
                      ].map((item, idx) => (
                        <div
                          key={item.doc}
                          style={{ animationDelay: `${idx * 65}ms` }}
                          className="workspace-row-in flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e8dfd1] bg-[#faf7f2] px-3 py-2.5 transition-all duration-200 hover:-translate-y-0.5 hover:bg-white hover:shadow-xs sm:flex-nowrap"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <CheckCircle2
                              className={`h-4 w-4 shrink-0 ${
                                item.status === 'Under Review'
                                  ? 'text-[#3b5978] animate-pulse'
                                  : 'text-[#2e7d62]'
                              }`}
                            />
                            <div className="min-w-0">
                              <div className="truncate text-xs font-bold text-[#221e1a]">
                                {item.doc}
                              </div>
                              <div className="text-[10px] text-[#6b6054]">{item.cat}</div>
                            </div>
                          </div>
                          <span
                            className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${item.tone}`}
                          >
                            {item.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeTab === 'shortlist' && (
                  <div key="shortlist" className="workspace-panel-switch space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-extrabold text-[#221e1a]">
                          Shortlisting &amp; Student Choice Approval
                        </div>
                        <div className="text-[11px] text-[#6b6054]">
                          Compare ECTS credits, tuition fees &amp; 1+1 articulated degree models
                        </div>
                      </div>
                      <span className="rounded-full border border-[#cfdce8] bg-[#eef3f8] px-3 py-1 text-[10.5px] font-bold text-[#2b4c7e]">
                        Digital Consent Locked
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {[
                        {
                          uni: 'University of Padova',
                          course: 'MSc Computer Science',
                          meta: 'Italy · €2,400/yr · 120 ECTS',
                          tag: 'Student Selected',
                          tagTone: 'bg-[#eaf4ef] text-[#25634e] border-[#c7ddd2]',
                        },
                        {
                          uni: 'IU Berlin (1+1 Pathway)',
                          course: 'MSc Data Science & AI',
                          meta: 'Germany · 1 Yr Online + 1 Yr Berlin',
                          tag: '1+1 Pathway',
                          tagTone: 'bg-[#fbf1ef] text-[#a3382c] border-[#e6d5d2]',
                        },
                        {
                          uni: 'Liverpool John Moores',
                          course: 'Global MBA Pathway',
                          meta: 'UK · 180 UK Credits · 18 Mo',
                          tag: 'Recommended',
                          tagTone: 'bg-[#eef3f8] text-[#2b4c7e] border-[#cfdce8]',
                        },
                      ].map((card, idx) => (
                        <div
                          key={card.uni}
                          style={{ animationDelay: `${idx * 80}ms` }}
                          className="workspace-row-in space-y-2 rounded-2xl border border-[#e8dfd1] bg-[#faf7f2] p-3.5 transition-all duration-300 hover:-translate-y-1 hover:border-[#cbb89e] hover:bg-white hover:shadow-sm"
                        >
                          <span
                            className={`inline-block rounded-full border px-2 py-0.5 text-[9.5px] font-bold ${card.tagTone}`}
                          >
                            {card.tag}
                          </span>
                          <div className="text-xs font-extrabold text-[#221e1a]">{card.uni}</div>
                          <div className="text-[11px] font-semibold text-[#5a5147]">
                            {card.course}
                          </div>
                          <div className="border-t border-[#e8dfd1] pt-2 text-[10px] text-[#6b6054]">
                            {card.meta}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeTab === 'visa' && (
                  <div key="visa" className="workspace-panel-switch space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-extrabold text-[#221e1a]">
                          Post-Offer Compliance, Scholarships &amp; Arrival
                        </div>
                        <div className="text-[11px] text-[#6b6054]">
                          Specialized workflows beyond offer letters for Italy, Germany &amp; UK
                        </div>
                      </div>
                      <span className="rounded-full border border-[#ead7bb] bg-[#fcf4e8] px-3 py-1 text-[10.5px] font-bold text-[#9a5b13]">
                        Stages 07–12 Active
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {[
                        {
                          title: 'DSU Scholarship & ISEE Parificato',
                          desc: 'Apostilled family income, property proofs, CAF filing & fee waiver tracking',
                          status: 'Grant Dossier Ready',
                          icon: Sparkles,
                        },
                        {
                          title: 'Universitaly & DoV / CIMEA DiploMe',
                          desc: 'Faculty validation, official Riepilogo summary & certified translations',
                          status: 'Riepilogo Issued',
                          icon: Globe2,
                        },
                        {
                          title: 'VFS Biometrics & Embassy Filing',
                          desc: '28-day solvency verification, health insurance, stay proof & slot booking',
                          status: 'Biometrics Confirmed',
                          icon: Plane,
                        },
                        {
                          title: 'Pre-Departure & Arrival Kit',
                          desc: 'Flight itinerary, Codice Fiscale, forex card, Italian eSIM & Permesso kit',
                          status: 'Arrival Scheduled',
                          icon: ShieldCheck,
                        },
                      ].map((desk, idx) => {
                        const Icon = desk.icon;
                        return (
                          <div
                            key={desk.title}
                            style={{ animationDelay: `${idx * 75}ms` }}
                            className="workspace-row-in space-y-1.5 rounded-2xl border border-[#e8dfd1] bg-[#faf7f2] p-3.5 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#cbb89e] hover:bg-white hover:shadow-sm"
                          >
                            <div className="flex items-center justify-between">
                              <Icon className="h-4 w-4 text-[#3b5978]" />
                              <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-[#25634e]">
                                {desk.status}
                              </span>
                            </div>
                            <div className="text-xs font-extrabold text-[#221e1a]">{desk.title}</div>
                            <div className="text-[10.5px] leading-relaxed text-[#5a5147]">
                              {desk.desc}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </Tilt3DCard>
      </div>
    </div>
  );
};
