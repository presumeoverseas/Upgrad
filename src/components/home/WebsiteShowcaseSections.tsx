import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUp,
  Award,
  BookOpen,
  Building2,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  Clock,
  Compass,
  FileCheck2,
  FileText,
  Globe2,
  GraduationCap,
  Landmark,
  Layers,
  MapPin,
  Monitor,
  Plane,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { DEFAULT_UNIVERSITIES } from '../../data/initialData';

interface WebsiteShowcaseSectionsProps {
  onFocusLogin: () => void;
}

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
    q: 'How does the 12-stage Study Abroad lifecycle keep students and counsellors aligned?',
    a: 'Every student dossier moves chronologically through Phase 01 (Profile, Document Audit, Shortlisting, Approval, Applications, Offer Letters) and Phase 02 (Final University, DSU Scholarships, Universitaly, DoV/CIMEA, Visa, and Pre-Departure). Each transition logs timestamps, checklists, and responsible owners in one place.',
  },
  {
    q: 'What is the difference between Embassy DoV and CIMEA DiploMe for Italy?',
    a: 'DoV (Dichiarazione di Valore) is issued by the Italian Embassy/Consulate after MEA apostille and certified Italian translation. CIMEA DiploMe provides digital Statements of Comparability and Verification accepted by major Italian public universities, often on a faster turnaround.',
  },
  {
    q: 'How do regional DSU scholarships and ISEE Parificato work?',
    a: 'Italian regional scholarships (DSU / ER.GO / EDISU / LazioDiSCo) evaluate household income and assets through an ISEE Parificato score filed at a CAF office using apostilled income and property documents—unlocking tuition waivers, accommodation support, and living stipends.',
  },
  {
    q: 'What are upGrad 1+1 and Blended Pathway programs?',
    a: 'Articulated pathways with partners like IU International University of Applied Sciences (Germany) and Liverpool John Moores University (UK) let students complete foundational ECTS/UK credits online before transitioning on-campus abroad with full post-study work visa eligibility.',
  },
  {
    q: 'Who can sign in to the Presume Overseas CRM Portal?',
    a: 'Portal access is restricted to authorized admissions counsellors, documentation executives, and operations leads configured via workspace environment credentials.',
  },
];

const PARTNER_LOGOS = [
  { name: 'University of Bologna', logo: '/universities/logo_bologna.png', country: 'Italy' },
  { name: 'University of Padova', logo: '/universities/logo_padova.png', country: 'Italy' },
  { name: 'Sapienza Rome', logo: '/universities/logo_sapienza.png', country: 'Italy' },
  { name: 'Politecnico di Torino', logo: '/universities/logo_torino.png', country: 'Italy' },
  { name: 'Milan & UK Partners', logo: '/universities/logo_milan.png', country: 'Europe & UK' },
];

export const WebsiteShowcaseSections: React.FC<WebsiteShowcaseSectionsProps> = ({
  onFocusLogin,
}) => {
  const [journeyFilter, setJourneyFilter] = useState<'all' | 'phase1' | 'phase2'>('all');
  const [countryFilter, setCountryFilter] = useState<'All' | 'Italy' | 'Germany' | 'United Kingdom'>('All');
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
    <div className="bg-[#f4f8fc] text-[#101d37]">
      {/* 1. Partner Crests & Operational Assurance Strip */}
      <section className="border-b border-slate-200/80 bg-white">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col lg:flex-row items-center justify-between gap-6">
          <div className="text-center lg:text-left">
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#087cf5]">
              Global Institutional Network
            </p>
            <p className="text-xs sm:text-[13px] font-semibold text-slate-600 mt-0.5">
              Direct admissions &amp; articulated pathways across Europe &amp; the United Kingdom
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
            {PARTNER_LOGOS.map((item) => (
              <div
                key={item.name}
                className="flex items-center gap-2.5 rounded-xl border border-slate-200/70 bg-slate-50/70 px-3 py-2"
              >
                <img
                  src={item.logo}
                  alt={item.name}
                  className="h-7 w-7 object-contain shrink-0"
                />
                <div className="text-left">
                  <div className="text-[11.5px] font-bold text-[#07182c] leading-tight">
                    {item.name}
                  </div>
                  <div className="text-[10px] text-slate-500">{item.country}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-24">
        {/* 2. Why Presume Overseas — Editorial Value & Operations Contrast */}
        <section id="home-about" className="scroll-mt-24 space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_1.25fr] gap-10 items-start">
            <div className="space-y-5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#087cf5]">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Why Presume Overseas</span>
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#07182c] tracking-tight leading-[1.15]">
                Engineered for Admissions Precision, Built for Global Ambitions
              </h2>
              <p className="text-sm sm:text-[15px] text-[#52627a] leading-relaxed">
                International university admissions fail when critical tasks live in scattered
                chats and spreadsheets. Presume Overseas Education (OPC) Pvt. Ltd. unifies
                counselling, academic auditing, ministerial portals, and scholarship compliance in
                one transparent operational flow.
              </p>

              {/* Operations Contrast Card */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#07182c]">
                  What Sets Our Operations Apart
                </div>
                <div className="space-y-2.5 text-xs text-[#52627a]">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-[#07182c]">Zero-Gap Handovers:</strong> Seamless
                      progression from Counselling to Documentation, Shortlisting, and Visa Desk.
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-[#07182c]">Ministerial Accuracy:</strong> Dedicated
                      tracking for Universitaly Riepilogo, CIMEA DiploMe, and Embassy DoV.
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-[#07182c]">Scholarship First:</strong> Built-in
                      ISEE Parificato, CAF submission, and apostilled income checklist.
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => scrollToSection('home-journey')}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#07182c] hover:bg-[#0e2a4d] px-5 py-2.5 text-xs font-bold text-white transition-all cursor-pointer"
                >
                  <span>Explore 12-Stage Architecture</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onFocusLogin}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white hover:border-[#087cf5] hover:text-[#087cf5] px-5 py-2.5 text-xs font-bold text-[#101d37] transition-all cursor-pointer"
                >
                  <span>Access Operations Portal</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                {
                  num: '01',
                  icon: GraduationCap,
                  color: 'text-[#087cf5] bg-blue-50 border-blue-100',
                  title: 'Tailored University Matching',
                  body: 'Compare public European universities and upGrad 1+1 articulated pathways by tuition, ECTS eligibility, language, and post-study work outcomes.',
                },
                {
                  num: '02',
                  icon: FileCheck2,
                  color: 'text-purple-600 bg-purple-50 border-purple-100',
                  title: 'Zero-Error Document Audit',
                  body: 'Every passport, marksheet, IELTS/PTE scorecard, and 28-day bank solvency proof is verified with clear re-upload feedback before submission.',
                },
                {
                  num: '03',
                  icon: Sparkles,
                  color: 'text-amber-600 bg-amber-50 border-amber-100',
                  title: 'DSU Scholarship & ISEE Desk',
                  body: 'Dedicated regional grant preparation covering apostilled family income certificates, property proofs, CAF submissions, and fee waivers.',
                },
                {
                  num: '04',
                  icon: Plane,
                  color: 'text-emerald-600 bg-emerald-50 border-emerald-100',
                  title: 'Visa to Campus Arrival',
                  body: 'Track VFS biometrics, embassy processing, flight bookings, Codice Fiscale generation, forex cards, Italian eSIMs, and airport pickup.',
                },
              ].map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div
                    key={pillar.title}
                    className="group rounded-3xl border border-[#e5edf5] bg-white p-6 shadow-sm hover:shadow-lg hover:border-blue-200 transition-all"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div
                        className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl border ${pillar.color}`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="text-xs font-extrabold text-slate-300 group-hover:text-[#087cf5] transition-colors">
                        {pillar.num}
                      </span>
                    </div>
                    <h3 className="text-[15px] font-extrabold text-[#07182c]">{pillar.title}</h3>
                    <p className="mt-2 text-xs text-[#52627a] leading-relaxed">{pillar.body}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3. Interactive 12-Stage Admissions & Departure Architecture */}
        <section
          id="home-journey"
          className="scroll-mt-24 rounded-3xl border border-[#e5edf5] bg-white p-6 sm:p-9 lg:p-12 shadow-sm space-y-8"
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div className="space-y-2.5 max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 border border-indigo-200 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-indigo-700">
                <Layers className="h-3.5 w-3.5" />
                <span>End-to-End Lifecycle Architecture</span>
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#07182c] tracking-tight">
                The Complete 12-Stage Study Abroad Journey
              </h2>
              <p className="text-xs sm:text-sm text-[#52627a] leading-relaxed">
                Every student moves through two structured operational phases—from profile
                enrolment and offer letters to legalization, visa stamping, and landing abroad.
              </p>
            </div>

            {/* Interactive Phase Filter Buttons */}
            <div className="inline-flex flex-wrap items-center gap-1.5 rounded-2xl bg-slate-100 p-1.5 self-start">
              {[
                { id: 'all', label: 'All 12 Stages' },
                { id: 'phase1', label: 'Phase 01 · Admissions (01–06)' },
                { id: 'phase2', label: 'Phase 02 · Visa & Arrival (07–12)' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setJourneyFilter(tab.id as 'all' | 'phase1' | 'phase2')}
                  className={`rounded-xl px-3.5 py-2 text-[11.5px] font-bold transition-all cursor-pointer ${
                    journeyFilter === tab.id
                      ? 'bg-white text-[#07182c] shadow-sm'
                      : 'text-slate-600 hover:text-[#07182c]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {(journeyFilter === 'all' || journeyFilter === 'phase1') && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#087cf5]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#087cf5]" />
                <span>Phase 01 · Profile, Documentation &amp; University Admissions</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {JOURNEY_PHASE_ONE.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.step}
                      className="rounded-2xl border border-slate-200/80 bg-[#f9fbfe] hover:bg-white hover:border-[#087cf5]/40 hover:shadow-md p-5 transition-all flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-[11px] font-extrabold text-[#087cf5] bg-blue-50 border border-blue-100 px-2.5 py-0.5 rounded-full">
                            Stage {item.step}
                          </span>
                          <div className="h-8 w-8 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-[#087cf5]">
                            <Icon className="h-4 w-4" />
                          </div>
                        </div>
                        <h3 className="text-sm font-extrabold text-[#07182c]">{item.title}</h3>
                        <p className="mt-1.5 text-xs text-[#52627a] leading-relaxed">{item.desc}</p>
                      </div>

                      <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-200/60">
                        {item.deliverables.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-md bg-white border border-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {(journeyFilter === 'all' || journeyFilter === 'phase2') && (
            <div
              className={`space-y-4 ${
                journeyFilter === 'all' ? 'pt-4 border-t border-slate-100' : ''
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#e21b22]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#e21b22]" />
                <span>Phase 02 · Enrolment, Scholarships, Legalization &amp; Departure</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {JOURNEY_PHASE_TWO.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.step}
                      className="rounded-2xl border border-slate-200/80 bg-[#f9fbfe] hover:bg-white hover:border-red-300 hover:shadow-md p-5 transition-all flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-[11px] font-extrabold text-[#e21b22] bg-red-50 border border-red-100 px-2.5 py-0.5 rounded-full">
                            Stage {item.step}
                          </span>
                          <div className="h-8 w-8 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-[#e21b22]">
                            <Icon className="h-4 w-4" />
                          </div>
                        </div>
                        <h3 className="text-sm font-extrabold text-[#07182c]">{item.title}</h3>
                        <p className="mt-1.5 text-xs text-[#52627a] leading-relaxed">{item.desc}</p>
                      </div>

                      <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-200/60">
                        {item.deliverables.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-md bg-white border border-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* 4. Study Destinations Showcase */}
        <section id="home-destinations" className="scroll-mt-24 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-700 mb-2">
                <Globe2 className="h-3.5 w-3.5" />
                <span>Global Study Corridors</span>
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#07182c] tracking-tight">
                Primary Higher-Education Destinations
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[#52627a]">
                High-ROI European and British study pathways backed by dedicated admissions and visa
                teams.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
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
                badge: 'upGrad 1+1 Pathway',
                stats: [
                  { k: 'Model', v: '1 Yr Online + 1 Yr Berlin' },
                  { k: 'PSW Visa', v: '18 Months Post-Study' },
                ],
                highlights: [
                  'Start online in India, transition seamlessly on-campus in Berlin',
                  '30 articulated ECTS credits with upGrad application fee waiver',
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
                image: '/universities/padova_campus.jpg',
              },
            ].map((dest) => (
              <div
                key={dest.country}
                className="overflow-hidden rounded-3xl border border-[#e5edf5] bg-white shadow-sm hover:shadow-xl transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-48 overflow-hidden bg-slate-100">
                    <img
                      src={dest.image}
                      alt={dest.country}
                      className="h-full w-full object-cover object-center"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#040f1e]/90 via-[#040f1e]/35 to-transparent" />
                    <div className="absolute top-3.5 left-3.5">
                      <span className="rounded-full bg-white/95 px-3 py-1 text-[10.5px] font-bold text-[#07182c] shadow-sm">
                        {dest.badge}
                      </span>
                    </div>
                    <div className="absolute bottom-4 left-4 right-4 text-white">
                      <h3 className="text-2xl font-extrabold">{dest.country}</h3>
                      <p className="text-[11.5px] text-slate-200">{dest.tagline}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 px-5 pt-4">
                    {dest.stats.map((st) => (
                      <div
                        key={st.k}
                        className="rounded-xl bg-[#f8fbff] border border-slate-100 px-3 py-2"
                      >
                        <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                          {st.k}
                        </div>
                        <div className="text-xs font-extrabold text-[#07182c] mt-0.5">{st.v}</div>
                      </div>
                    ))}
                  </div>

                  <ul className="p-5 space-y-2.5">
                    {dest.highlights.map((pt) => (
                      <li
                        key={pt}
                        className="flex items-start gap-2.5 text-xs text-[#52627a] leading-relaxed"
                      >
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500 mt-0.5" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="px-5 pb-5">
                  <button
                    type="button"
                    onClick={() => {
                      setCountryFilter(
                        dest.country as 'Italy' | 'Germany' | 'United Kingdom'
                      );
                      scrollToSection('home-universities');
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-[#087cf5] hover:text-white hover:border-[#087cf5] py-2.5 text-xs font-bold text-[#101d37] transition-all cursor-pointer"
                  >
                    <span>Explore {dest.country} Programs</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 5. Interactive Partner Universities Explorer */}
        <section id="home-universities" className="scroll-mt-24 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#07182c] tracking-tight">
                Featured Partner Universities
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[#52627a]">
                Filter active programs by destination to inspect tuition, ECTS credits, and intake
                deadlines.
              </p>
            </div>

            <div className="inline-flex flex-wrap items-center gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm self-start">
              {(['All', 'Italy', 'Germany', 'United Kingdom'] as const).map((country) => (
                <button
                  key={country}
                  type="button"
                  onClick={() => setCountryFilter(country)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                    countryFilter === country
                      ? 'bg-[#087cf5] text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {country}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredUniversities.map((uni) => (
              <div
                key={uni.id}
                className="group rounded-3xl border border-[#e5edf5] bg-white p-5 shadow-sm hover:shadow-lg hover:border-blue-200 transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start gap-3.5">
                    <div className="h-12 w-12 rounded-2xl border border-slate-200 bg-slate-50 p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
                      {uni.logo ? (
                        <img
                          src={uni.logo}
                          alt={uni.name}
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <BookOpen className="h-5 w-5 text-[#087cf5]" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-[#087cf5] truncate">
                          {uni.country}
                        </span>
                        {uni.isUpGradPartner ? (
                          <span className="rounded-full bg-red-50 border border-red-200 px-2 py-0.5 text-[9.5px] font-bold text-[#e21b22] shrink-0">
                            upGrad Partner
                          </span>
                        ) : (
                          uni.ranking && (
                            <span className="rounded-full bg-blue-50 border border-blue-100 px-2 py-0.5 text-[9.5px] font-bold text-[#087cf5] shrink-0">
                              {uni.ranking}
                            </span>
                          )
                        )}
                      </div>
                      <h3 className="mt-0.5 text-sm font-extrabold text-[#07182c] truncate">
                        {uni.name}
                      </h3>
                      <p className="text-xs font-medium text-[#52627a] truncate">{uni.course}</p>
                    </div>
                  </div>

                  {uni.description && (
                    <p className="text-[11.5px] text-slate-500 leading-relaxed line-clamp-2">
                      {uni.description}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-1.5">
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-700">
                      {uni.model}
                    </span>
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-700">
                      {uni.credits}
                    </span>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2 rounded-2xl bg-[#f8fbff] border border-slate-100 p-3 text-[10.5px]">
                    <div>
                      <div className="text-slate-400 font-medium">Tuition</div>
                      <div className="font-bold text-[#101d37] truncate">{uni.tuitionFee}</div>
                    </div>
                    <div>
                      <div className="text-slate-400 font-medium">City</div>
                      <div className="font-bold text-[#101d37] truncate inline-flex items-center gap-0.5">
                        <MapPin className="h-2.5 w-2.5 text-slate-400 shrink-0" />
                        <span>{uni.city}</span>
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400 font-medium">Deadline</div>
                      <div className="font-bold text-[#101d37] truncate">{uni.deadline}</div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={onFocusLogin}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 hover:bg-[#087cf5] py-2 text-[11.5px] font-bold text-white transition-colors cursor-pointer"
                  >
                    <span>Sign In to Shortlist Candidate</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 6. Deep-Dive Compliance, Scholarships & Visa Concierge */}
        <section
          id="home-legalization"
          className="scroll-mt-24 relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#040f1e] via-[#07182c] to-[#0d2b52] text-white p-7 sm:p-10 lg:p-12 shadow-2xl space-y-8"
        >
          <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute -top-24 -right-24 h-80 w-80 rounded-full bg-[#087cf5]/20 blur-3xl" />
            <div className="absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-red-500/10 blur-3xl" />
          </div>

          <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-2.5 max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                <Landmark className="h-3.5 w-3.5" />
                <span>Post-Offer Compliance &amp; Funding Desks</span>
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Dedicated Specialist Desks Beyond the Offer Letter
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Securing an admission offer is just the midpoint. Our post-offer desks manage
                scholarship dossiers, ministerial portals, apostille legalization, and embassy
                readiness.
              </p>
            </div>
            <button
              type="button"
              onClick={onFocusLogin}
              className="inline-flex items-center gap-2 rounded-xl bg-white text-[#07182c] hover:bg-slate-100 px-4 py-2.5 text-xs font-bold transition-all self-start cursor-pointer"
            >
              <span>Open Specialist Desks</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="relative grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                icon: Sparkles,
                badge: 'DSU & Regional Grants',
                title: 'Scholarships & ISEE Parificato',
                items: [
                  'Apostilled family income & property certificates',
                  'Bank solvency statement verification',
                  'CAF filing & ISEE Parificato score tracking',
                  'Tuition waiver & stipend eligibility tracking',
                ],
              },
              {
                icon: FileText,
                badge: 'Universitaly · DoV · CIMEA',
                title: 'Ministerial & Legalization Desk',
                items: [
                  'Universitaly pre-enrolment & faculty validation',
                  'Official Riepilogo summary document tracking',
                  'CIMEA DiploMe comparability & verification',
                  'Embassy Declaration of Value (DoV) & translations',
                ],
              },
              {
                icon: Plane,
                badge: 'VFS · Travel · Arrival',
                title: 'Visa & Pre-Departure Concierge',
                items: [
                  'VFS biometrics booking & embassy tracking',
                  '28-day solvency, accommodation & health insurance',
                  'Codice Fiscale, forex card & Italian eSIM setup',
                  'Flight booking, Permesso kit & airport pickup',
                ],
              },
            ].map((desk) => {
              const Icon = desk.icon;
              return (
                <div
                  key={desk.title}
                  className="rounded-2xl border border-white/15 bg-white/5 backdrop-blur-sm p-6 flex flex-col justify-between gap-5 hover:bg-white/10 transition-colors"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-white/10 border border-white/10 px-2.5 py-0.5 text-[10.5px] font-semibold text-sky-200">
                        {desk.badge}
                      </span>
                      <Icon className="h-5 w-5 text-sky-300" />
                    </div>
                    <h3 className="text-base font-extrabold text-white">{desk.title}</h3>
                    <ul className="space-y-2">
                      {desk.items.map((point) => (
                        <li
                          key={point}
                          className="flex items-start gap-2 text-xs text-slate-300 leading-relaxed"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={onFocusLogin}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#60b0ff] hover:text-white transition-colors cursor-pointer"
                  >
                    <span>Sign In to Access Desk</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* 7. FAQ Split Section */}
        <section
          id="home-faq"
          className="scroll-mt-24 grid grid-cols-1 lg:grid-cols-[0.85fr_1.35fr] gap-8 items-start"
        >
          <div className="space-y-3 lg:sticky lg:top-24">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-200/70 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-700">
              <Clock className="h-3.5 w-3.5 text-[#087cf5]" />
              <span>Admissions &amp; Portal FAQ</span>
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#07182c] tracking-tight">
              Frequently Asked Questions
            </h2>
            <p className="text-xs sm:text-sm text-[#52627a] leading-relaxed">
              Key details on our 12-stage admissions workflow, DoV/CIMEA legalization, DSU
              scholarships, and portal authentication.
            </p>
            <button
              type="button"
              onClick={onFocusLogin}
              className="inline-flex items-center gap-2 rounded-xl bg-[#087cf5] hover:bg-[#0563c7] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-colors cursor-pointer"
            >
              <span>Sign In to Operations Portal</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-2xl border border-[#e5edf5] bg-white shadow-sm overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50/70 transition-colors cursor-pointer"
                  >
                    <span className="text-[13.5px] font-bold text-[#07182c]">{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                        isOpen ? 'rotate-180 text-[#087cf5]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 pt-0 text-xs sm:text-[13px] text-[#52627a] leading-relaxed border-t border-slate-100">
                      <p className="pt-3">{item.a}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* 8. Closing Call-to-Action Banner */}
        <section className="rounded-3xl bg-gradient-to-r from-[#087cf5] via-[#0a5ec2] to-[#073b80] text-white p-8 sm:p-11 shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Ready to Manage Today&apos;s Admissions Pipeline?
            </h2>
            <p className="text-xs sm:text-sm text-blue-100 leading-relaxed">
              Sign in with your authorized workspace credentials to access live student dossiers,
              university shortlists, document reviews, and visa tracking.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onFocusLogin}
              className="inline-flex items-center gap-2 rounded-xl bg-white text-[#07182c] hover:bg-slate-100 px-5 py-3 text-xs sm:text-[13px] font-bold shadow-lg transition-all cursor-pointer"
            >
              <ArrowUp className="h-4 w-4 text-[#087cf5]" />
              <span>Go to Sign In</span>
            </button>
          </div>
        </section>
      </div>

      {/* 9. Premium Dark Website Footer */}
      <footer className="bg-[#040f1e] text-slate-300 border-t border-slate-800">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-8 border-b border-slate-800/80">
            <div className="md:col-span-2 space-y-4">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-white px-3 py-1.5 inline-flex items-center shadow-sm">
                  <img
                    src="/login/presume-logo-transparent.png"
                    alt="Presume Overseas Education"
                    className="h-7 w-auto object-contain"
                  />
                </div>
                <span className="rounded-full border border-red-500/40 bg-red-500/15 px-2.5 py-0.5 text-[10px] font-bold text-red-300">
                  upGrad Global
                </span>
              </div>
              <p className="text-xs text-slate-400 max-w-md leading-relaxed">
                Presume Overseas Education (OPC) Pvt. Ltd. — unified international admissions,
                scholarship filing, ministerial pre-enrolment, and visa operations platform.
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-extrabold uppercase tracking-wider text-white">
                Explore Page
              </div>
              <ul className="space-y-2 text-xs text-slate-400">
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('home-about')}
                    className="hover:text-white cursor-pointer"
                  >
                    Why Presume Overseas
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('home-journey')}
                    className="hover:text-white cursor-pointer"
                  >
                    12-Stage Lifecycle
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('home-destinations')}
                    className="hover:text-white cursor-pointer"
                  >
                    Study Destinations
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('home-universities')}
                    className="hover:text-white cursor-pointer"
                  >
                    Partner Universities
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-extrabold uppercase tracking-wider text-white">
                Compliance &amp; Access
              </div>
              <ul className="space-y-2 text-xs text-slate-400">
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('home-legalization')}
                    className="hover:text-white cursor-pointer"
                  >
                    DSU Scholarships &amp; ISEE
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('home-legalization')}
                    className="hover:text-white cursor-pointer"
                  >
                    Universitaly &amp; DoV / CIMEA
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('home-faq')}
                    className="hover:text-white cursor-pointer"
                  >
                    Frequently Asked Questions
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onFocusLogin}
                    className="text-[#60b0ff] font-semibold hover:text-white cursor-pointer"
                  >
                    Operations Portal Sign In
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-500">
            <span>
              © {new Date().getFullYear()} Presume Overseas Education (OPC) Pvt. Ltd. · All rights
              reserved.
            </span>
            <span className="text-slate-400">
              Empowering Dreams · Building Global Careers
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
};
