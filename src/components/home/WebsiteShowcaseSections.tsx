import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Award,
  BarChart3,
  BookOpen,
  Building2,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  Clock,
  Compass,
  CreditCard,
  FileCheck2,
  FileText,
  Globe2,
  GraduationCap,
  Landmark,
  Layers,
  MapPin,
  MessageSquare,
  Monitor,
  Plane,
  Send,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  XCircle,
  Zap,
} from 'lucide-react';
import { DEFAULT_UNIVERSITIES } from '../../data/initialData';
import { DesignerCredit } from '../common/DesignerCredit';
import { CrmWorkspacePreview3D } from './CrmWorkspacePreview3D';
import { Reveal3D } from './Reveal3D';
import { Tilt3DCard } from './Tilt3DCard';

interface WebsiteShowcaseSectionsProps {
  onFocusLogin: () => void;
}

const PARTNER_LOGOS = [
  { name: 'University of Bologna', logo: '/universities/logo_bologna.png', country: 'Italy' },
  { name: 'University of Padova', logo: '/universities/logo_padova.png', country: 'Italy' },
  { name: 'Sapienza Rome', logo: '/universities/logo_sapienza.png', country: 'Italy' },
  { name: 'Politecnico di Torino', logo: '/universities/logo_torino.png', country: 'Italy' },
  { name: 'Milan & UK Partners', logo: '/universities/logo_milan.png', country: 'Europe & UK' },
];

const ROLE_DESKS = [
  {
    icon: Users,
    role: 'Admissions Counsellors',
    stageRange: 'Stages 01–02',
    accent: 'text-[#2b4c7e] border-[#cfdce8] bg-[#eef3f8]',
    glow: 'rgba(43, 76, 126, 0.12)',
    summary:
      'Capture leads, evaluate 10th/12th/Bachelor marks and IELTS/PTE scores, schedule follow-up tasks, and enrol qualified students.',
  },
  {
    icon: FileCheck2,
    role: 'Documentation Officers',
    stageRange: 'Stages 03–04',
    accent: 'text-[#5b4b7a] border-[#dcd5e8] bg-[#f4f1f9]',
    glow: 'rgba(91, 75, 122, 0.12)',
    summary:
      'Run line-by-line document audits on passports, transcripts, SOPs, LORs, and 28-day bank solvency proofs with instant re-upload alerts.',
  },
  {
    icon: Send,
    role: 'Application Executives',
    stageRange: 'Stages 05–07',
    accent: 'text-[#a3382c] border-[#e6d1ce] bg-[#fbf0ee]',
    glow: 'rgba(163, 56, 44, 0.12)',
    summary:
      'Shortlist ECTS-matched universities, lock student approval, submit applications across portals, and track conditional/unconditional offers.',
  },
  {
    icon: Plane,
    role: 'Grants & Visa Specialists',
    stageRange: 'Stages 08–12',
    accent: 'text-[#25634e] border-[#c7ddd2] bg-[#eaf4ef]',
    glow: 'rgba(37, 99, 78, 0.12)',
    summary:
      'Manage DSU / ISEE Parificato scholarships, Universitaly Riepilogo, DoV / CIMEA DiploMe, VFS biometrics, flights, and Codice Fiscale.',
  },
];

const CRM_FEATURES = [
  {
    num: '01',
    icon: Layers,
    badge: 'Core Pipeline',
    accent: 'text-[#2b4c7e] bg-[#eef3f8] border-[#cfdce8]',
    title: '12-Stage Student Lifecycle Engine',
    desc: 'Structured chronological progression from initial enquiry to airport arrival—every handover records timestamps, owners, and stage notes automatically.',
    highlights: ['Stage-gated transitions', 'Kanban & Table views', 'Zero missed handoffs'],
  },
  {
    num: '02',
    icon: FileCheck2,
    badge: 'Compliance',
    accent: 'text-[#5b4b7a] bg-[#f4f1f9] border-[#dcd5e8]',
    title: 'Zero-Gap Document Audit Vault',
    desc: 'Categorizes documents into Mandatory, Academic, Financial, and Application checklists with digital preview, approve, reject, and re-upload triggers.',
    highlights: ['28-day solvency checks', 'Rejection reason logs', 'One-click reminders'],
  },
  {
    num: '03',
    icon: GraduationCap,
    badge: 'Admissions',
    accent: 'text-[#2b5b6c] bg-[#edf5f7] border-[#cde0e6]',
    title: 'University Shortlisting & Comparison',
    desc: 'Match students across Italian public universities, German 1+1 articulated pathways, and UK Global MBA programs by tuition, ECTS credits, and deadlines.',
    highlights: ['Side-by-side compare', '1+1 pathway tags', 'QS & deadline filters'],
  },
  {
    num: '04',
    icon: CheckSquare,
    badge: 'Governance',
    accent: 'text-[#25634e] bg-[#eaf4ef] border-[#c7ddd2]',
    title: 'Digital Student Consent & Lock',
    desc: 'Captures explicit student approval on recommended programs and fee structures before the application team invests time in portal submissions.',
    highlights: ['Consent confirmation', 'Locked choice history', 'Dispute-free filing'],
  },
  {
    num: '05',
    icon: Send,
    badge: 'Execution',
    accent: 'text-[#a3382c] bg-[#fbf0ee] border-[#e6d1ce]',
    title: '6-Step Application Tracker',
    desc: 'Tracks every university application across Draft, Form Completed, Docs Uploaded, Submitted, Under Review, and Offer Received with unique reference IDs.',
    highlights: ['University ref IDs', 'Fee waiver tracking', 'Offer letter issuance'],
  },
  {
    num: '06',
    icon: Sparkles,
    badge: 'Funding',
    accent: 'text-[#9a5b13] bg-[#fcf4e8] border-[#ead7bb]',
    title: 'DSU Scholarship & ISEE Parificato',
    desc: 'Built-in compliance tracker for apostilled family income documents, property certificates, CAF submissions, ISEE scores, and tuition waiver grants.',
    highlights: ['ISEE Parificato score', 'CAF filing tracker', 'Stipend & waiver status'],
  },
  {
    num: '07',
    icon: Monitor,
    badge: 'Legalization',
    accent: 'text-[#5b4b7a] bg-[#f4f1f9] border-[#dcd5e8]',
    title: 'Universitaly, DoV & CIMEA Desk',
    desc: 'Dedicated workflows for ministerial pre-enrolment, faculty validation, Riepilogo summary docs, CIMEA DiploMe comparability, and Embassy DoV.',
    highlights: ['Riepilogo summary', 'DiploMe verification', 'Apostille & translations'],
  },
  {
    num: '08',
    icon: Plane,
    badge: 'Mobility',
    accent: 'text-[#25634e] bg-[#eaf4ef] border-[#c7ddd2]',
    title: 'VFS Visa & Pre-Departure Concierge',
    desc: 'Coordinates VFS appointment slots, embassy tracking, flight itineraries, Codice Fiscale generation, forex cards, Italian eSIMs, and Permesso kits.',
    highlights: ['VFS biometrics log', 'Codice Fiscale & eSIM', 'Arrival orientation'],
  },
  {
    num: '09',
    icon: BarChart3,
    badge: 'Operations',
    accent: 'text-[#2b4c7e] bg-[#eef3f8] border-[#cfdce8]',
    title: 'Tasks, Comms, Finance & Analytics',
    desc: 'Daily follow-up task queues, student communication logs, tuition/deposit finance tracking, and real-time lead source & conversion analytics.',
    highlights: ['Follow-up reminders', 'Deposit & fee logs', 'Funnel charts'],
  },
];

const CRM_BENEFITS = [
  {
    icon: Zap,
    metric: '3× Faster',
    title: 'File Processing & Handovers',
    desc: 'Teams stop chasing status updates across WhatsApp groups. When Documentation approves a dossier, Shortlisting and Applications see it instantly.',
    accent: 'text-[#2b4c7e]',
  },
  {
    icon: ShieldCheck,
    metric: 'Zero-Gap',
    title: 'Audit-Ready Submissions',
    desc: 'Mandatory document gates prevent incomplete applications, missing apostilles, or expired bank solvency statements from reaching portals or embassies.',
    accent: 'text-[#25634e]',
  },
  {
    icon: TrendingUp,
    metric: 'Higher ROI',
    title: 'Lead-to-Enrolment Conversion',
    desc: 'Automated follow-up dates, task priorities, and lead-source attribution ensure every high-intent student receives timely counselling.',
    accent: 'text-[#9a5b13]',
  },
  {
    icon: Globe2,
    metric: '100% Unified',
    title: 'European Compliance Mastery',
    desc: 'Unlike generic sales CRMs, every field is tailored for study abroad—DSU grants, ISEE Parificato, Universitaly, CIMEA DiploMe, and VFS.',
    accent: 'text-[#5b4b7a]',
  },
  {
    icon: MessageSquare,
    metric: 'Single Record',
    title: 'Full Student & Audit Timeline',
    desc: 'Every note, document rejection reason, deposit receipt, and offer condition stays permanently attached to the student profile.',
    accent: 'text-[#a3382c]',
  },
  {
    icon: CreditCard,
    metric: 'Clear Visibility',
    title: 'Finance, Deposits & Grants Tracked',
    desc: 'Operations leads monitor university deposits, fee waivers, scholarship awards, and stage bottlenecks in real time from one dashboard.',
    accent: 'text-[#2b5b6c]',
  },
];

const COMPARISON_ROWS = [
  {
    area: 'Student Tracking',
    before: 'Scattered Excel sheets & personal WhatsApp chats with lost context',
    after: 'Single 12-stage live dossier with Kanban, Table & Profile timeline views',
  },
  {
    area: 'Document Verification',
    before: 'Manual email attachments leading to missing pages & visa rejections',
    after: 'Categorized checklist with preview, verify/reject reasons & re-upload alerts',
  },
  {
    area: 'Team Handovers',
    before: 'Counsellors ping ops teams manually; files stall between departments',
    after: 'One-click stage promotions automatically route files to the next specialist desk',
  },
  {
    area: 'Italy & EU Compliance',
    before: 'Ad-hoc spreadsheets for ISEE, Universitaly, DoV/CIMEA & VFS dates',
    after: 'Built-in DSU grant, Riepilogo, DiploMe & VFS checklists inside each profile',
  },
  {
    area: 'Management Reporting',
    before: 'Hours spent compiling weekly lead, offer & enrolment counts by hand',
    after: 'Live KPI cards, lead-source breakdown & country funnel analytics on demand',
  },
];

const JOURNEY_PHASE_ONE = [
  {
    step: '01',
    title: 'Candidate Enrolment & Profiling',
    desc: 'Structured intake capturing academic history (10th, 12th, Bachelor’s), IELTS/PTE bands, budget range, and destination goals.',
    deliverables: ['Lead ID Generation', 'Academic Scoring', 'English Band Audit'],
    icon: Users,
  },
  {
    step: '02',
    title: 'Zero-Gap Document Audit',
    desc: 'Line-by-line verification of passports, transcripts, SOPs, LORs, and 28-day bank solvency proofs before university filing.',
    deliverables: ['Mandatory Checklist', 'Re-upload Alerts', 'Compliance Sign-off'],
    icon: FileCheck2,
  },
  {
    step: '03',
    title: 'University & Course Shortlisting',
    desc: 'Precision matching across Italian public universities, German 1+1 articulated degrees, and UK hybrid MBA programs.',
    deliverables: ['ECTS Credit Check', 'Tuition Comparison', 'Deadline Mapping'],
    icon: GraduationCap,
  },
  {
    step: '04',
    title: 'Student Choice Approval',
    desc: 'Transparent consent workflow where candidates review and lock their preferred institutions and fee structures.',
    deliverables: ['Digital Consent', 'Choice Lock', 'Team Handover'],
    icon: CheckSquare,
  },
  {
    step: '05',
    title: 'Direct Portal Applications',
    desc: 'End-to-end submission across university portals with tracking of application numbers, waivers, and faculty reviews.',
    deliverables: ['6-Step App Tracker', 'Reference IDs', 'Fee Waiver Handling'],
    icon: Send,
  },
  {
    step: '06',
    title: 'Offer Letters & Conditions',
    desc: 'Timely tracking of conditional and unconditional admission letters, deposit deadlines, and scholarship endorsements.',
    deliverables: ['Conditional Clearance', 'Deposit Deadlines', 'Offer Verification'],
    icon: Award,
  },
];

const JOURNEY_PHASE_TWO = [
  {
    step: '07',
    title: 'Final University Confirmation',
    desc: 'Lock the final seat, record enrolment deposit receipts, sign the student agreement, and activate portal credentials.',
    deliverables: ['Seat Confirmation', 'Deposit Receipt', 'Portal Access'],
    icon: Building2,
  },
  {
    step: '08',
    title: 'Scholarships & DSU Grants',
    desc: 'Prepare apostilled family income documents, property certificates, bank solvency, and CAF / ISEE Parificato filings.',
    deliverables: ['ISEE Parificato', 'CAF Submission', 'Fee Waiver Dossier'],
    icon: Sparkles,
  },
  {
    step: '09',
    title: 'Universitaly Pre-Enrolment',
    desc: 'Complete ministerial pre-enrolment for Italy, monitor faculty validation, and secure the official Riepilogo summary.',
    deliverables: ['Embassy Target', 'Faculty Validation', 'Riepilogo Summary'],
    icon: Monitor,
  },
  {
    step: '10',
    title: 'DoV / CIMEA Legalization',
    desc: 'Coordinate CIMEA DiploMe comparability & verification certificates or Embassy Declaration of Value with certified translations.',
    deliverables: ['Apostille Tracking', 'DiploMe Reference', 'Italian Translation'],
    icon: FileText,
  },
  {
    step: '11',
    title: 'Visa Filing & VFS Biometrics',
    desc: 'Complete visa checklists, solvency proof verification, health insurance policies, VFS slot booking, and passport stamping.',
    deliverables: ['VFS Appointment', 'Insurance & Stay', 'Embassy Tracking'],
    icon: Plane,
  },
  {
    step: '12',
    title: 'Pre-Departure & Arrival',
    desc: 'Coordinate flight itineraries, Codice Fiscale generation, forex cards, Italian eSIMs, Permesso kit, and airport pickup.',
    deliverables: ['Codice Fiscale', 'Forex & eSIM', 'Arrival Briefing'],
    icon: Compass,
  },
];

const FAQ_ITEMS = [
  {
    q: 'What is the Presume Overseas CRM and who is it built for?',
    a: 'It is a specialized Study Abroad Operations CRM built for international education counsellors, documentation officers, university application specialists, scholarship coordinators, and visa teams. It unifies every student record from first enquiry to landing abroad in one audited 12-stage system.',
  },
  {
    q: 'How is this CRM better than using spreadsheets or generic sales CRMs?',
    a: 'Generic CRMs only track basic lead calls. This platform includes purpose-built study abroad workflows: academic scoring, multi-category document audits, ECTS-matched university shortlisting, student choice consent locks, 6-step application tracking, ISEE/DSU scholarship dossiers, Universitaly, DoV/CIMEA, and VFS visa checklists.',
  },
  {
    q: 'How does the 12-stage Study Abroad lifecycle keep teams aligned?',
    a: 'Every student moves chronologically through Phase 01 (Profile, Document Audit, Shortlisting, Approval, Applications, Offer Letters) and Phase 02 (Final University, DSU Scholarships, Universitaly, DoV/CIMEA, Visa, and Pre-Departure). Each transition logs timestamps, checklists, and responsible owners automatically.',
  },
  {
    q: 'What is the difference between Embassy DoV and CIMEA DiploMe for Italy?',
    a: 'DoV (Dichiarazione di Valore) is issued by the Italian Embassy/Consulate after MEA apostille and certified Italian translation. CIMEA DiploMe provides digital Statements of Comparability and Verification accepted by major Italian public universities, often on a faster turnaround.',
  },
  {
    q: 'How do regional DSU scholarships and ISEE Parificato work inside the CRM?',
    a: 'The Scholarship module tracks apostilled family income and property certificates, bank solvency statements, CAF appointment dates, and ISEE Parificato scores—helping teams secure tuition waivers, accommodation support, and living stipends without missing regional deadlines.',
  },
  {
    q: 'Who can sign in to the Operations Portal?',
    a: 'Portal access is restricted to authorized admissions counsellors, documentation executives, and operations leads configured via workspace credentials.',
  },
];

export const WebsiteShowcaseSections: React.FC<WebsiteShowcaseSectionsProps> = ({
  onFocusLogin,
}) => {
  const [journeyFilter, setJourneyFilter] = useState<'all' | 'phase1' | 'phase2'>('all');
  const [comparisonView, setComparisonView] = useState<'split' | 'crm'>('split');
  const [countryFilter, setCountryFilter] = useState<
    'All' | 'Italy' | 'Germany' | 'United Kingdom'
  >('All');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const filteredUniversities = useMemo(() => {
    if (countryFilter === 'All') return DEFAULT_UNIVERSITIES.slice(0, 6);
    return DEFAULT_UNIVERSITIES.filter((u) =>
      u.country.toLowerCase().includes(countryFilter.toLowerCase())
    );
  }, [countryFilter]);

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="relative bg-[#faf7f2] text-[#221e1a]">
      {/* ============ 1. PARTNER UNIVERSITY MARQUEE ============ */}
      <section
        id="partners"
        className="relative scroll-mt-20 border-y border-[#e3d7c6] bg-[#f3ece1]"
      >
        <div className="mx-auto max-w-7xl px-4 py-7 sm:px-8 sm:py-9">
          <div className="mb-5 flex flex-col items-center justify-between gap-2 text-center sm:mb-6 sm:flex-row sm:text-left">
            <p className="text-[10.5px] font-extrabold uppercase tracking-[0.2em] text-[#3b5978]">
              Direct admissions &amp; articulated pathways across Europe &amp; the UK
            </p>
            <p className="text-[11px] font-semibold text-[#6d6256]">
              Italy · Germany · United Kingdom
            </p>
          </div>

          <div className="relative overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
            <div className="prelogin-marquee flex w-max items-center gap-3">
              {[...PARTNER_LOGOS, ...PARTNER_LOGOS, ...PARTNER_LOGOS, ...PARTNER_LOGOS].map(
                (item, idx) => (
                  <div
                    key={`${item.name}-${idx}`}
                    className="flex shrink-0 items-center gap-3 rounded-2xl border border-[#dfd3c2] bg-[#fffdf9] px-3.5 py-2 shadow-sm transition-transform hover:-translate-y-0.5 sm:px-4 sm:py-2.5"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#ebe2d5] bg-white p-1 sm:h-9 sm:w-9">
                      <img src={item.logo} alt={item.name} className="h-full w-full object-contain" />
                    </div>
                    <div className="whitespace-nowrap text-left">
                      <div className="text-[11.5px] font-bold leading-tight text-[#221e1a]">
                        {item.name}
                      </div>
                      <div className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[#7d7164]">
                        {item.country}
                      </div>
                    </div>
                  </div>
                )
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="relative mx-auto max-w-7xl space-y-16 px-4 py-12 sm:space-y-24 sm:px-8 sm:py-20">
        {/* ============ 2. WHAT IS THIS CRM ABOUT? ============ */}
        <section id="about-crm" className="scroll-mt-20 space-y-8 sm:space-y-11">
          <Reveal3D>
            <div className="grid grid-cols-1 items-end gap-5 lg:grid-cols-[1.15fr_0.85fr] lg:gap-8">
              <div className="space-y-3 sm:space-y-4">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#cfdce8] bg-[#eef3f8] px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-[#2b4c7e]">
                  <Sparkles className="h-3.5 w-3.5" />
                  What is Presume Overseas CRM?
                </span>
                <h2
                  className="text-2xl font-extrabold tracking-tight text-[#221e1a] sm:text-4xl lg:text-[2.55rem] lg:leading-[1.12]"
                  style={{ fontFamily: "'Plus Jakarta Sans', Inter, sans-serif" }}
                >
                  A single command center built for the entire{' '}
                  <span className="bg-gradient-to-r from-[#2b4c7e] to-[#b54538] bg-clip-text text-transparent">
                    study abroad lifecycle.
                  </span>
                </h2>
              </div>
              <p className="text-sm leading-relaxed text-[#5a5147]">
                Overseas education teams usually juggle student leads in spreadsheets, documents in
                WhatsApp chats, applications across university portals, and visa checklists in
                personal folders.{' '}
                <strong className="text-[#221e1a]">
                  Presume Overseas CRM replaces that fragmentation
                </strong>{' '}
                with one shared, chronological workspace—guiding every candidate cleanly from first
                counselling call to campus arrival abroad.
              </p>
            </div>
          </Reveal3D>

          {/* 4 Role Desks Explaining Who Uses It */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {ROLE_DESKS.map((desk, idx) => {
              const Icon = desk.icon;
              return (
                <Reveal3D key={desk.role} delayMs={idx * 60}>
                  <Tilt3DCard maxTilt={7} glareColor={desk.glow} className="h-full rounded-3xl">
                    <div className="preserve-3d flex h-full flex-col justify-between rounded-3xl border border-[#dfd3c2] bg-[#fffdf9] p-5 shadow-[0_20px_50px_-28px_rgba(68,54,38,0.2)] sm:p-6">
                      <div className="space-y-3.5">
                        <div className="flex items-center justify-between">
                          <div
                            className={`flex h-11 w-11 items-center justify-center rounded-2xl border ${desk.accent}`}
                          >
                            <Icon className="h-5 w-5" />
                          </div>
                          <span className="rounded-full border border-[#e3d7c6] bg-[#f5efe6] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#5a5147]">
                            {desk.stageRange}
                          </span>
                        </div>
                        <h3 className="text-base font-extrabold text-[#221e1a]">{desk.role}</h3>
                        <p className="text-xs leading-relaxed text-[#5a5147]">{desk.summary}</p>
                      </div>
                      <div className="mt-4 flex items-center gap-1.5 border-t border-[#ebe2d5] pt-3 text-[11px] font-bold text-[#25634e]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Synced to shared dossier</span>
                      </div>
                    </div>
                  </Tilt3DCard>
                </Reveal3D>
              );
            })}
          </div>

          {/* Interactive 3D CRM Workspace Preview */}
          <Reveal3D delayMs={80}>
            <CrmWorkspacePreview3D />
          </Reveal3D>
        </section>

        {/* ============ 3. CORE CRM FEATURES ============ */}
        <section id="features" className="scroll-mt-20 space-y-8 sm:space-y-10">
          <Reveal3D>
            <div className="mx-auto max-w-3xl space-y-3 text-left sm:text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#dcd5e8] bg-[#f4f1f9] px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-[#5b4b7a]">
                <Layers className="h-3.5 w-3.5" />
                Complete CRM Capabilities
              </span>
              <h2
                className="text-2xl font-extrabold tracking-tight text-[#221e1a] sm:text-4xl lg:text-[2.5rem]"
                style={{ fontFamily: "'Plus Jakarta Sans', Inter, sans-serif" }}
              >
                Every feature purpose-built for international admissions
              </h2>
              <p className="text-sm leading-relaxed text-[#5a5147]">
                Nine integrated modules cover counselling, document auditing, university matching,
                student consent, applications, DSU scholarships, ministerial legalization, and visa
                arrival.
              </p>
            </div>
          </Reveal3D>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
            {CRM_FEATURES.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <Reveal3D key={feat.num} delayMs={(idx % 3) * 60}>
                  <Tilt3DCard
                    maxTilt={6}
                    glareColor="rgba(194, 89, 63, 0.1)"
                    className="h-full rounded-3xl"
                  >
                    <div className="preserve-3d flex h-full flex-col justify-between gap-4 rounded-3xl border border-[#dfd3c2] bg-[#fffdf9] p-5 shadow-[0_22px_55px_-28px_rgba(68,54,38,0.18)] sm:p-6">
                      <div className="space-y-3.5">
                        <div className="flex items-center justify-between">
                          <div
                            className={`flex h-10 w-10 items-center justify-center rounded-2xl border sm:h-11 sm:w-11 ${feat.accent}`}
                          >
                            <Icon className="h-5 w-5" />
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="rounded-full border border-[#e3d7c6] bg-[#f5efe6] px-2.5 py-0.5 text-[10px] font-bold text-[#5a5147]">
                              {feat.badge}
                            </span>
                            <span className="text-xs font-extrabold text-[#b4a593]">
                              {feat.num}
                            </span>
                          </div>
                        </div>

                        <div>
                          <h3 className="text-base font-extrabold text-[#221e1a]">{feat.title}</h3>
                          <p className="mt-1.5 text-xs leading-relaxed text-[#5a5147]">
                            {feat.desc}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5 border-t border-[#ebe2d5] pt-3.5">
                        {feat.highlights.map((h) => (
                          <span
                            key={h}
                            className="rounded-lg border border-[#e5dac9] bg-[#faf7f2] px-2.5 py-1 text-[10px] font-bold text-[#4a4138]"
                          >
                            {h}
                          </span>
                        ))}
                      </div>
                    </div>
                  </Tilt3DCard>
                </Reveal3D>
              );
            })}
          </div>
        </section>

        {/* ============ 4. BENEFITS OF THE CRM ============ */}
        <section id="benefits" className="scroll-mt-20">
          <Reveal3D>
            <div className="relative overflow-hidden rounded-3xl border border-[#dccfbe] bg-gradient-to-br from-[#f3ebe0] via-[#efe5d7] to-[#e9dfd0] p-5 shadow-[0_28px_75px_-30px_rgba(68,54,38,0.22)] sm:rounded-[32px] sm:p-9 lg:p-12">
              <div className="relative space-y-7 sm:space-y-9">
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
                  <div className="max-w-2xl space-y-2.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#c7ddd2] bg-[#eaf4ef] px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-[#25634e]">
                      <TrendingUp className="h-3.5 w-3.5" />
                      Benefits of the CRM
                    </span>
                    <h2
                      className="text-2xl font-extrabold tracking-tight text-[#221e1a] sm:text-4xl lg:text-[2.45rem]"
                      style={{ fontFamily: "'Plus Jakarta Sans', Inter, sans-serif" }}
                    >
                      Why overseas education teams run faster on Presume CRM
                    </h2>
                    <p className="text-xs sm:text-sm leading-relaxed text-[#5a5147]">
                      Designed specifically to eliminate admission bottlenecks, prevent compliance
                      mistakes, and turn every qualified student enquiry into a successful visa
                      and university enrolment.
                    </p>
                  </div>

                  {/* Mobile-First Comparison Toggle */}
                  <div className="grid w-full grid-cols-2 gap-1.5 rounded-2xl border border-[#d6c8b6] bg-[#faf7f2] p-1.5 sm:inline-flex sm:w-auto">
                    <button
                      type="button"
                      onClick={() => setComparisonView('split')}
                      className={`min-h-[40px] rounded-xl px-3.5 py-2 text-xs font-bold transition-all cursor-pointer ${
                        comparisonView === 'split'
                          ? 'bg-[#221e1a] text-[#faf7f2] shadow-sm'
                          : 'text-[#5a5147] hover:text-[#221e1a]'
                      }`}
                    >
                      Before vs. After
                    </button>
                    <button
                      type="button"
                      onClick={() => setComparisonView('crm')}
                      className={`min-h-[40px] rounded-xl px-3.5 py-2 text-xs font-bold transition-all cursor-pointer ${
                        comparisonView === 'crm'
                          ? 'bg-[#2b4c7e] text-white shadow-sm'
                          : 'text-[#5a5147] hover:text-[#221e1a]'
                      }`}
                    >
                      6 Key Impact Pillars
                    </button>
                  </div>
                </div>

                {comparisonView === 'crm' ? (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {CRM_BENEFITS.map((b) => {
                      const Icon = b.icon;
                      return (
                        <Tilt3DCard
                          key={b.title}
                          maxTilt={6}
                          glareColor="rgba(43, 76, 126, 0.1)"
                          className="rounded-2xl"
                        >
                          <div className="h-full rounded-2xl border border-[#dfd3c2] bg-[#fffdf9] p-5 shadow-sm sm:p-6">
                            <div className="flex items-center justify-between">
                              <Icon className={`h-5 w-5 ${b.accent}`} />
                              <span
                                className={`rounded-full border border-[#e3d7c6] bg-[#f6efe5] px-2.5 py-0.5 text-[10.5px] font-extrabold ${b.accent}`}
                              >
                                {b.metric}
                              </span>
                            </div>
                            <h3 className="mt-3.5 text-base font-extrabold text-[#221e1a]">
                              {b.title}
                            </h3>
                            <p className="mt-1.5 text-xs leading-relaxed text-[#5a5147]">
                              {b.desc}
                            </p>
                          </div>
                        </Tilt3DCard>
                      );
                    })}
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-2xl border border-[#dfd3c2] bg-[#fffdf9] shadow-sm">
                    <div className="hidden border-b border-[#ebe2d5] bg-[#f6efe5] px-5 py-3.5 text-[11px] font-extrabold uppercase tracking-wider text-[#6d6256] md:grid md:grid-cols-[200px_1fr_1fr]">
                      <div>Operational Area</div>
                      <div className="text-[#a3382c]">Manual Spreadsheets &amp; Chats</div>
                      <div className="text-[#25634e]">Presume Overseas CRM</div>
                    </div>
                    <div className="divide-y divide-[#ebe2d5]">
                      {COMPARISON_ROWS.map((row) => (
                        <div
                          key={row.area}
                          className="grid grid-cols-1 gap-2.5 p-4 text-xs md:grid-cols-[200px_1fr_1fr] md:items-center md:gap-5 md:px-5 md:py-4"
                        >
                          <div className="text-sm font-extrabold text-[#221e1a] md:text-xs">
                            {row.area}
                          </div>
                          <div className="flex items-start gap-2 rounded-xl bg-[#fbf1ef] p-2.5 text-[#6b4843] md:bg-transparent md:p-0 md:text-[#6d6256]">
                            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#c24136]" />
                            <div>
                              <span className="mb-0.5 block text-[10px] font-extrabold uppercase tracking-wider text-[#a3382c] md:hidden">
                                Before (Manual)
                              </span>
                              <span>{row.before}</span>
                            </div>
                          </div>
                          <div className="flex items-start gap-2 rounded-xl bg-[#eef7f2] p-2.5 text-[#224739] md:bg-transparent md:p-0 md:text-[#221e1a]">
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2e7d62]" />
                            <div>
                              <span className="mb-0.5 block text-[10px] font-extrabold uppercase tracking-wider text-[#25634e] md:hidden">
                                With Presume CRM
                              </span>
                              <span className="font-medium">{row.after}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </Reveal3D>
        </section>

        {/* ============ 5. INTERACTIVE 12-STAGE LIFECYCLE ARCHITECTURE ============ */}
        <section id="pipeline" className="scroll-mt-20 space-y-7 sm:space-y-8">
          <Reveal3D>
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
              <div className="max-w-2xl space-y-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#cfdce8] bg-[#eef3f8] px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-[#2b4c7e]">
                  <Compass className="h-3.5 w-3.5" />
                  End-to-End 12-Stage Pipeline
                </span>
                <h2
                  className="text-2xl font-extrabold tracking-tight text-[#221e1a] sm:text-4xl lg:text-[2.45rem]"
                  style={{ fontFamily: "'Plus Jakarta Sans', Inter, sans-serif" }}
                >
                  How every student moves from enquiry to campus arrival
                </h2>
                <p className="text-xs sm:text-sm leading-relaxed text-[#5a5147]">
                  Two structured phases keep admissions, scholarships, ministerial legalization,
                  and departure completely transparent.
                </p>
              </div>

              <div className="no-scrollbar flex w-full items-center gap-1.5 overflow-x-auto rounded-2xl border border-[#dfd3c2] bg-[#f3ece1] p-1.5 lg:w-auto">
                {[
                  { id: 'all', label: 'All 12 Stages' },
                  { id: 'phase1', label: 'Phase 01 · Admissions (01–06)' },
                  { id: 'phase2', label: 'Phase 02 · Visa & Arrival (07–12)' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setJourneyFilter(tab.id as 'all' | 'phase1' | 'phase2')}
                    className={`min-h-[40px] shrink-0 rounded-xl px-3.5 py-2 text-[11.5px] font-bold transition-all cursor-pointer ${
                      journeyFilter === tab.id
                        ? 'bg-[#221e1a] text-[#faf7f2] shadow-sm'
                        : 'text-[#5a5147] hover:text-[#221e1a]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </Reveal3D>

          {(journeyFilter === 'all' || journeyFilter === 'phase1') && (
            <div className="space-y-4">
              <div className="flex items-center gap-2.5 text-xs font-extrabold uppercase tracking-wider text-[#2b4c7e]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#2b4c7e]" />
                <span>Phase 01 · Profile, Documentation &amp; University Admissions</span>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {JOURNEY_PHASE_ONE.map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <Reveal3D key={item.step} delayMs={(idx % 3) * 55}>
                      <Tilt3DCard
                        maxTilt={6}
                        glareColor="rgba(43, 76, 126, 0.1)"
                        className="h-full rounded-2xl"
                      >
                        <div className="flex h-full flex-col justify-between gap-4 rounded-2xl border border-[#dfd3c2] bg-[#fffdf9] p-5 shadow-[0_18px_45px_-28px_rgba(68,54,38,0.2)]">
                          <div>
                            <div className="mb-3 flex items-center justify-between">
                              <span className="rounded-full border border-[#cfdce8] bg-[#eef3f8] px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#2b4c7e]">
                                Stage {item.step}
                              </span>
                              <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#e5dac9] bg-[#faf7f2] text-[#2b4c7e]">
                                <Icon className="h-4 w-4" />
                              </div>
                            </div>
                            <h3 className="text-sm font-extrabold text-[#221e1a]">{item.title}</h3>
                            <p className="mt-1.5 text-xs leading-relaxed text-[#5a5147]">
                              {item.desc}
                            </p>
                          </div>

                          <div className="flex flex-wrap gap-1.5 border-t border-[#ebe2d5] pt-3">
                            {item.deliverables.map((tag) => (
                              <span
                                key={tag}
                                className="rounded-md border border-[#e5dac9] bg-[#faf7f2] px-2 py-0.5 text-[10px] font-bold text-[#4a4138]"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        </div>
                      </Tilt3DCard>
                    </Reveal3D>
                  );
                })}
              </div>
            </div>
          )}

          {(journeyFilter === 'all' || journeyFilter === 'phase2') && (
            <div className="space-y-4 pt-2">
              <div className="flex items-center gap-2.5 text-xs font-extrabold uppercase tracking-wider text-[#a3382c]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#c24136]" />
                <span>Phase 02 · Enrolment, Scholarships, Legalization &amp; Departure</span>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {JOURNEY_PHASE_TWO.map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <Reveal3D key={item.step} delayMs={(idx % 3) * 55}>
                      <Tilt3DCard
                        maxTilt={6}
                        glareColor="rgba(194, 65, 54, 0.1)"
                        className="h-full rounded-2xl"
                      >
                        <div className="flex h-full flex-col justify-between gap-4 rounded-2xl border border-[#dfd3c2] bg-[#fffdf9] p-5 shadow-[0_18px_45px_-28px_rgba(68,54,38,0.2)]">
                          <div>
                            <div className="mb-3 flex items-center justify-between">
                              <span className="rounded-full border border-[#e6d1ce] bg-[#fbf0ee] px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#a3382c]">
                                Stage {item.step}
                              </span>
                              <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#e5dac9] bg-[#faf7f2] text-[#a3382c]">
                                <Icon className="h-4 w-4" />
                              </div>
                            </div>
                            <h3 className="text-sm font-extrabold text-[#221e1a]">{item.title}</h3>
                            <p className="mt-1.5 text-xs leading-relaxed text-[#5a5147]">
                              {item.desc}
                            </p>
                          </div>

                          <div className="flex flex-wrap gap-1.5 border-t border-[#ebe2d5] pt-3">
                            {item.deliverables.map((tag) => (
                              <span
                                key={tag}
                                className="rounded-md border border-[#e5dac9] bg-[#faf7f2] px-2 py-0.5 text-[10px] font-bold text-[#4a4138]"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        </div>
                      </Tilt3DCard>
                    </Reveal3D>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* ============ 6. GLOBAL DESTINATIONS & PARTNER UNIVERSITIES ============ */}
        <section id="destinations" className="scroll-mt-20 space-y-8 sm:space-y-10">
          <Reveal3D>
            <div className="space-y-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#c7ddd2] bg-[#eaf4ef] px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-[#25634e]">
                <Globe2 className="h-3.5 w-3.5" />
                Global Study Corridors
              </span>
              <h2
                className="text-2xl font-extrabold tracking-tight text-[#221e1a] sm:text-4xl lg:text-[2.45rem]"
                style={{ fontFamily: "'Plus Jakarta Sans', Inter, sans-serif" }}
              >
                Supported destinations &amp; partner universities
              </h2>
              <p className="max-w-2xl text-xs sm:text-sm text-[#5a5147]">
                Pre-configured rules, credit structures, and visa checklists for high-ROI European
                and UK study corridors.
              </p>
            </div>
          </Reveal3D>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            {[
              {
                country: 'Italy',
                tagline: 'Public Research Universities & Regional DSU Grants',
                badge: 'Most Popular · Sept 2026',
                stats: [
                  { k: 'Tuition', v: '€2,400–€3,900/yr' },
                  { k: 'Funding', v: 'DSU 100% Waiver' },
                ],
                highlights: [
                  'Top QS-ranked public universities in Bologna, Padova, Rome & Turin',
                  'Universitaly Pre-Enrolment & CIMEA DiploMe desk support',
                  'ISEE Parificato & CAF scholarship filing for living stipends',
                ],
                image: '/universities/padova_campus.jpg',
              },
              {
                country: 'Germany',
                tagline: '1+1 Blended Articulation & Post-Study Career Track',
                badge: '1+1 Pathway',
                stats: [
                  { k: 'Model', v: '1 Yr Online + 1 Yr Berlin' },
                  { k: 'PSW Visa', v: '18 Months Post-Study' },
                ],
                highlights: [
                  'Start online in India, transition seamlessly on-campus in Berlin',
                  '30 articulated ECTS credits with partner application fee waiver',
                  'English-taught MSc Data Science & AI career pathways',
                ],
                image: '/login/education-globe-clean.png',
              },
              {
                country: 'United Kingdom',
                tagline: 'Global MBA & Accelerated Master’s Pathways',
                badge: 'Hybrid & On-Campus',
                stats: [
                  { k: 'Duration', v: '18 Months Accelerated' },
                  { k: 'Credits', v: '180 UK Credits' },
                ],
                highlights: [
                  'Triple-certified Global MBA with Liverpool John Moores University',
                  'Direct partner admissions with streamlined document audit',
                  'Global alumni network and executive career mentoring',
                ],
                image: '/login/hero-globe.jpg',
              },
            ].map((dest, idx) => (
              <Reveal3D key={dest.country} delayMs={idx * 65}>
                <Tilt3DCard
                  maxTilt={5}
                  glareColor="rgba(43, 76, 126, 0.1)"
                  className="h-full rounded-3xl"
                >
                  <div className="flex h-full flex-col justify-between overflow-hidden rounded-3xl border border-[#dfd3c2] bg-[#fffdf9] shadow-[0_24px_60px_-28px_rgba(68,54,38,0.22)]">
                    <div>
                      <div className="relative h-44 overflow-hidden bg-[#ebe2d5] sm:h-48">
                        <img
                          src={dest.image}
                          alt={dest.country}
                          className="h-full w-full object-cover object-center transition-transform duration-700 hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#221e1a]/90 via-[#221e1a]/30 to-transparent" />
                        <div className="absolute left-3.5 top-3.5">
                          <span className="rounded-full bg-[#fffdf9]/95 px-3 py-1 text-[10.5px] font-bold text-[#221e1a] shadow-sm">
                            {dest.badge}
                          </span>
                        </div>
                        <div className="absolute bottom-3.5 left-4 right-4 text-white">
                          <h3 className="text-xl font-extrabold sm:text-2xl">{dest.country}</h3>
                          <p className="text-[11.5px] text-stone-200">{dest.tagline}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 px-4 pt-4 sm:px-5">
                        {dest.stats.map((st) => (
                          <div
                            key={st.k}
                            className="rounded-xl border border-[#e8dfd1] bg-[#faf7f2] px-3 py-2"
                          >
                            <div className="text-[10px] font-bold uppercase tracking-wide text-[#7d7164]">
                              {st.k}
                            </div>
                            <div className="mt-0.5 text-xs font-extrabold text-[#221e1a]">
                              {st.v}
                            </div>
                          </div>
                        ))}
                      </div>

                      <ul className="space-y-2 p-4 sm:p-5">
                        {dest.highlights.map((pt) => (
                          <li
                            key={pt}
                            className="flex items-start gap-2.5 text-xs leading-relaxed text-[#5a5147]"
                          >
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2e7d62]" />
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="px-4 pb-4 sm:px-5 sm:pb-5">
                      <button
                        type="button"
                        onClick={() => {
                          setCountryFilter(
                            dest.country as 'Italy' | 'Germany' | 'United Kingdom'
                          );
                          scrollToSection('home-universities');
                        }}
                        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#d6c8b6] bg-[#f6efe5] py-2.5 text-xs font-bold text-[#221e1a] transition-all hover:border-[#221e1a] hover:bg-[#221e1a] hover:text-[#faf7f2] cursor-pointer"
                      >
                        <span>Filter {dest.country} Programs</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </Tilt3DCard>
              </Reveal3D>
            ))}
          </div>

          {/* Interactive Partner Universities Explorer */}
          <div id="home-universities" className="scroll-mt-20 space-y-5 pt-4">
            <div className="flex flex-col justify-between gap-3.5 md:flex-row md:items-end">
              <div>
                <h3 className="text-xl font-extrabold tracking-tight text-[#221e1a] sm:text-2xl">
                  Featured Partner Universities in the CRM
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-[#5a5147]">
                  Pre-loaded institutional catalog with tuition fees, ECTS credits, and intake
                  deadlines.
                </p>
              </div>

              <div className="no-scrollbar flex w-full items-center gap-1.5 overflow-x-auto rounded-2xl border border-[#dfd3c2] bg-[#f3ece1] p-1.5 md:w-auto">
                {(['All', 'Italy', 'Germany', 'United Kingdom'] as const).map((country) => (
                  <button
                    key={country}
                    type="button"
                    onClick={() => setCountryFilter(country)}
                    className={`min-h-[38px] shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                      countryFilter === country
                        ? 'bg-[#221e1a] text-[#faf7f2] shadow-sm'
                        : 'text-[#5a5147] hover:bg-white/60 hover:text-[#221e1a]'
                    }`}
                  >
                    {country}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
              {filteredUniversities.map((uni) => (
                <Tilt3DCard
                  key={uni.id}
                  maxTilt={5}
                  glareColor="rgba(194, 89, 63, 0.08)"
                  className="rounded-3xl"
                >
                  <div className="flex h-full flex-col justify-between gap-4 rounded-3xl border border-[#dfd3c2] bg-[#fffdf9] p-5 shadow-[0_18px_45px_-28px_rgba(68,54,38,0.18)]">
                    <div className="space-y-3">
                      <div className="flex items-start gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#e5dac9] bg-white p-1.5 sm:h-12 sm:w-12">
                          {uni.logo ? (
                            <img
                              src={uni.logo}
                              alt={uni.name}
                              className="h-full w-full object-contain"
                            />
                          ) : (
                            <BookOpen className="h-5 w-5 text-[#2b4c7e]" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-[11px] font-bold text-[#2b4c7e]">
                              {uni.country}
                            </span>
                            {uni.isUpGradPartner ? (
                              <span className="shrink-0 rounded-full border border-[#e6d1ce] bg-[#fbf0ee] px-2 py-0.5 text-[9.5px] font-bold text-[#a3382c]">
                                Partner Pathway
                              </span>
                            ) : (
                              uni.ranking && (
                                <span className="shrink-0 rounded-full border border-[#cfdce8] bg-[#eef3f8] px-2 py-0.5 text-[9.5px] font-bold text-[#2b4c7e]">
                                  {uni.ranking}
                                </span>
                              )
                            )}
                          </div>
                          <h4 className="mt-0.5 truncate text-sm font-extrabold text-[#221e1a]">
                            {uni.name}
                          </h4>
                          <p className="truncate text-xs font-medium text-[#5a5147]">
                            {uni.course}
                          </p>
                        </div>
                      </div>

                      {uni.description && (
                        <p className="line-clamp-2 text-[11.5px] leading-relaxed text-[#6d6256]">
                          {uni.description.replace(/\bupGrad\b/gi, 'partner')}
                        </p>
                      )}

                      <div className="flex flex-wrap gap-1.5">
                        <span className="rounded-lg border border-[#e5dac9] bg-[#faf7f2] px-2.5 py-1 text-[10px] font-bold text-[#4a4138]">
                          {uni.model}
                        </span>
                        <span className="rounded-lg border border-[#e5dac9] bg-[#faf7f2] px-2.5 py-1 text-[10px] font-bold text-[#4a4138]">
                          {uni.credits}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="grid grid-cols-3 gap-2 rounded-2xl border border-[#e8dfd1] bg-[#faf7f2] p-3 text-[10.5px]">
                        <div>
                          <div className="font-semibold text-[#7d7164]">Tuition</div>
                          <div className="truncate font-extrabold text-[#221e1a]">
                            {uni.tuitionFee}
                          </div>
                        </div>
                        <div>
                          <div className="font-semibold text-[#7d7164]">City</div>
                          <div className="inline-flex items-center gap-0.5 truncate font-extrabold text-[#221e1a]">
                            <MapPin className="h-2.5 w-2.5 shrink-0 text-[#7d7164]" />
                            <span>{uni.city}</span>
                          </div>
                        </div>
                        <div>
                          <div className="font-semibold text-[#7d7164]">Deadline</div>
                          <div className="truncate font-extrabold text-[#221e1a]">
                            {uni.deadline}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={onFocusLogin}
                        className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#221e1a] py-2 text-[11.5px] font-bold text-[#faf7f2] transition-colors hover:bg-[#2b4c7e] cursor-pointer"
                      >
                        <span>Sign In to Shortlist Candidate</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </Tilt3DCard>
              ))}
            </div>
          </div>
        </section>

        {/* ============ 7. FAQ SPLIT SECTION ============ */}
        <section id="faq" className="scroll-mt-20">
          <Reveal3D>
            <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-[0.85fr_1.35fr] lg:gap-8">
              <div className="space-y-3.5 lg:sticky lg:top-24">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#dfd3c2] bg-[#f3ece1] px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-wider text-[#4a4138]">
                  <Clock className="h-3.5 w-3.5 text-[#2b4c7e]" />
                  <span>CRM &amp; Operations FAQ</span>
                </span>
                <h2
                  className="text-2xl font-extrabold tracking-tight text-[#221e1a] sm:text-3xl"
                  style={{ fontFamily: "'Plus Jakarta Sans', Inter, sans-serif" }}
                >
                  Frequently Asked Questions
                </h2>
                <p className="text-xs sm:text-sm leading-relaxed text-[#5a5147]">
                  Answers on how the CRM works, why teams switch from spreadsheets, and how
                  European grants, DoV/CIMEA, and visas are managed.
                </p>
                <button
                  type="button"
                  onClick={onFocusLogin}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#221e1a] px-4 py-2.5 text-xs font-bold text-[#faf7f2] shadow-sm transition-colors hover:bg-[#2b4c7e] cursor-pointer sm:w-auto"
                >
                  <span>Sign In to Operations Portal</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="space-y-2.5 sm:space-y-3">
                {FAQ_ITEMS.map((item, idx) => {
                  const isOpen = openFaqIndex === idx;
                  return (
                    <div
                      key={item.q}
                      className="overflow-hidden rounded-2xl border border-[#dfd3c2] bg-[#fffdf9] shadow-sm transition-colors hover:border-[#c8b8a2]"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                        className="flex min-h-[54px] w-full items-center justify-between gap-4 px-4 py-3.5 text-left transition-colors hover:bg-[#faf7f2] cursor-pointer sm:px-5 sm:py-4"
                      >
                        <span className="text-[13px] font-extrabold text-[#221e1a] sm:text-[13.5px]">
                          {item.q}
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-[#7d7164] transition-transform duration-300 ${
                            isOpen ? 'rotate-180 text-[#2b4c7e]' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="border-t border-[#ebe2d5] px-4 pb-4 pt-3 text-xs sm:px-5 sm:text-[13px] leading-relaxed text-[#5a5147]">
                          {item.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </Reveal3D>
        </section>

        {/* ============ 8. CLOSING 3D CTA BANNER ============ */}
        <Reveal3D>
          <Tilt3DCard maxTilt={3.5} glareColor="rgba(255, 255, 255, 0.25)" className="rounded-3xl">
            <section className="relative overflow-hidden rounded-3xl border border-[#d6c8b6] bg-gradient-to-br from-[#2b4c7e] via-[#22395d] to-[#1d222b] p-6 shadow-[0_32px_80px_-28px_rgba(34,30,26,0.45)] sm:p-10 lg:p-11">
              <div
                aria-hidden
                className="prelogin-beam pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/15 to-transparent -skew-x-12"
              />
              <div className="relative flex flex-col items-start justify-between gap-5 md:flex-row md:items-center">
                <div className="max-w-xl space-y-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-stone-100">
                    <Landmark className="h-3 w-3" />
                    Presume Overseas Operations Portal
                  </span>
                  <h2
                    className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl"
                    style={{ fontFamily: "'Plus Jakarta Sans', Inter, sans-serif" }}
                  >
                    Ready to Manage Today&apos;s Admissions Pipeline?
                  </h2>
                  <p className="text-xs sm:text-sm leading-relaxed text-stone-200">
                    Sign in with your authorized credentials to open live student dossiers,
                    document audits, university shortlists, DSU grants, and visa desks.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onFocusLogin}
                  className="inline-flex min-h-[48px] w-full shrink-0 items-center justify-center gap-2 rounded-2xl bg-[#faf7f2] px-6 py-3 text-xs sm:w-auto sm:text-[13px] font-bold text-[#221e1a] shadow-lg transition-all hover:bg-white active:scale-[0.98] cursor-pointer"
                >
                  <ArrowUp className="h-4 w-4 text-[#2b4c7e]" />
                  <span>Go to Portal Sign In</span>
                </button>
              </div>
            </section>
          </Tilt3DCard>
        </Reveal3D>
      </div>

      {/* ============ 9. COMPACT WARM FOOTER ============ */}
      <footer className="relative overflow-hidden border-t border-[#e0d4c2] bg-[#f3ece1] text-[#5a5147]">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(80%_110%_at_0%_0%,rgba(255,253,249,0.85)_0%,transparent_55%),radial-gradient(70%_90%_at_100%_100%,rgba(214,196,170,0.28)_0%,transparent_60%)]"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-7">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
            {/* Brand */}
            <div className="lg:col-span-5">
              <div className="flex flex-wrap items-center gap-2.5">
                <img
                  src="/login/presume-logo-transparent.png"
                  alt="Presume Overseas Education"
                  className="block h-7 w-auto object-contain object-left sm:h-8"
                />
                <span className="whitespace-nowrap rounded-full border border-[#cfdce8] bg-[#eef3f8] px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.12em] text-[#2b4c7e]">
                  Global Admissions CRM
                </span>
              </div>
              <p className="mt-2.5 max-w-sm text-[11.5px] leading-relaxed text-[#5a5147]">
                Unified 12-stage international admissions, document compliance, DSU scholarship
                filing, ministerial pre-enrolment, and visa operations CRM.
              </p>
              <div className="mt-2.5 inline-flex items-center gap-2 text-[10.5px] font-semibold text-[#6d6256]">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#2e7d62] opacity-75" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#2e7d62]" />
                </span>
                Operations live · Italy · Germany · UK
              </div>
            </div>

            {/* Link Columns */}
            <div className="grid grid-cols-2 gap-x-5 gap-y-5 sm:grid-cols-3 lg:col-span-7">
              <div className="text-left">
                <h3 className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#221e1a]">
                  CRM Overview
                </h3>
                <ul className="mt-2 space-y-1.5 text-[11.5px] text-[#5a5147]">
                  <li>
                    <button
                      type="button"
                      onClick={() => scrollToSection('about-crm')}
                      className="inline-flex text-left leading-snug transition-colors hover:text-[#2b4c7e] cursor-pointer"
                    >
                      What is This CRM
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => scrollToSection('features')}
                      className="inline-flex text-left leading-snug transition-colors hover:text-[#2b4c7e] cursor-pointer"
                    >
                      CRM Features
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => scrollToSection('benefits')}
                      className="inline-flex text-left leading-snug transition-colors hover:text-[#2b4c7e] cursor-pointer"
                    >
                      Benefits &amp; Impact
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => scrollToSection('pipeline')}
                      className="inline-flex text-left leading-snug transition-colors hover:text-[#2b4c7e] cursor-pointer"
                    >
                      12-Stage Pipeline
                    </button>
                  </li>
                </ul>
              </div>

              <div className="text-left">
                <h3 className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#221e1a]">
                  Corridors &amp; Access
                </h3>
                <ul className="mt-2 space-y-1.5 text-[11.5px] text-[#5a5147]">
                  <li>
                    <button
                      type="button"
                      onClick={() => scrollToSection('destinations')}
                      className="inline-flex text-left leading-snug transition-colors hover:text-[#2b4c7e] cursor-pointer"
                    >
                      Italy · Germany · UK
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => scrollToSection('home-universities')}
                      className="inline-flex text-left leading-snug transition-colors hover:text-[#2b4c7e] cursor-pointer"
                    >
                      Partner Universities
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => scrollToSection('faq')}
                      className="inline-flex text-left leading-snug transition-colors hover:text-[#2b4c7e] cursor-pointer"
                    >
                      FAQ &amp; Answers
                    </button>
                  </li>
                </ul>
              </div>

              <div className="col-span-2 text-left sm:col-span-1">
                <h3 className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#221e1a]">
                  Quick Access
                </h3>
                <ul className="mt-2 space-y-1.5 text-[11.5px] text-[#5a5147]">
                  <li>
                    <button
                      type="button"
                      onClick={onFocusLogin}
                      className="group inline-flex items-center gap-1 font-bold text-[#2b4c7e] transition-colors hover:text-[#221e1a] cursor-pointer"
                    >
                      Partner Login
                      <ArrowUpRight className="h-3 w-3 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                      className="group inline-flex items-center gap-1 transition-colors hover:text-[#2b4c7e] cursor-pointer"
                    >
                      Back to top
                      <ArrowUp className="h-3 w-3 transition-transform group-hover:-translate-y-0.5" />
                    </button>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-5 border-t border-[#ddd0be] pt-4 sm:mt-6">
            <div className="flex flex-col items-center gap-1.5 text-center text-[10.5px] text-[#6d6256] sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:text-left">
              <span>
                © {new Date().getFullYear()} Presume Overseas Education (OPC) Pvt. Ltd. All rights
                reserved.
              </span>
              <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 sm:justify-end">
                <span className="font-semibold text-[#5a5147]">
                  Empowering Dreams · Building Global Careers
                </span>
                <span aria-hidden className="hidden text-[#c8b8a2] sm:inline">
                  ·
                </span>
                <DesignerCredit />
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
