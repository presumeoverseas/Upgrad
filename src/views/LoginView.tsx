import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Eye,
  EyeOff,
  FileCheck2,
  Globe2,
  GraduationCap,
  Loader2,
  LockKeyhole,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { useUpGradWorkflow } from '../context/UpGradWorkflowContext';

const PARTNER_LOGOS = [
  { name: 'University of Bologna', logo: '/universities/logo_bologna.png', country: 'Italy' },
  { name: 'University of Padova', logo: '/universities/logo_padova.png', country: 'Italy' },
  { name: 'Sapienza Rome', logo: '/universities/logo_sapienza.png', country: 'Italy' },
  { name: 'Politecnico di Torino', logo: '/universities/logo_torino.png', country: 'Italy' },
  { name: 'Milan & UK Partners', logo: '/universities/logo_milan.png', country: 'Europe & UK' },
];

const DESKS = [
  {
    icon: GraduationCap,
    title: 'Admissions',
    copy: 'Profiles, document audits and university shortlists in one traced flow.',
    meta: 'Stages 01–06',
    accent: 'text-sky-300',
    glow: 'from-sky-400/20',
  },
  {
    icon: Sparkles,
    title: 'Scholarships',
    copy: 'DSU grants, ISEE Parificato and fee-waiver dossiers, prepared end to end.',
    meta: 'ISEE · CAF',
    accent: 'text-amber-300',
    glow: 'from-amber-400/20',
  },
  {
    icon: Globe2,
    title: 'Visa & arrival',
    copy: 'Universitaly, DoV / CIMEA, VFS biometrics and pre-departure, coordinated.',
    meta: 'Stages 07–12',
    accent: 'text-emerald-300',
    glow: 'from-emerald-400/20',
  },
];

export const LoginView: React.FC = () => {
  const { login } = useUpGradWorkflow();
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    setTimeout(() => {
      const res = login(loginId, password);
      setLoading(false);
      if (!res.success) {
        setErrorMsg(res.error || 'Unable to sign in. Please try again.');
      }
    }, 350);
  };

  const handleClear = () => {
    setLoginId('');
    setPassword('');
    setErrorMsg(null);
  };

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const focusLoginCard = () => {
    document
      .getElementById('signin')
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => document.getElementById('login-id')?.focus({ preventScroll: true }), 450);
  };

  return (
    <div className="prelogin min-h-screen overflow-x-hidden bg-[#040a14] font-sans text-white antialiased selection:bg-sky-400/30">
      {/* ============ IMMERSIVE HERO ============ */}
      <section className="relative isolate overflow-hidden">
        {/* Atmosphere */}
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_15%_-10%,#0c2d54_0%,#061527_45%,#040a14_100%)]" />
          <div
            className="absolute inset-0 opacity-[0.14]"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)',
              backgroundSize: '64px 64px',
              maskImage: 'radial-gradient(80% 70% at 50% 30%, black 20%, transparent 80%)',
              WebkitMaskImage: 'radial-gradient(80% 70% at 50% 30%, black 20%, transparent 80%)',
            }}
          />
          <div className="prelogin-aurora absolute -left-40 top-[-10%] h-[560px] w-[560px] rounded-full bg-sky-500/20 blur-[130px]" />
          <div className="prelogin-aurora absolute left-[38%] top-[30%] h-[420px] w-[420px] rounded-full bg-indigo-500/15 blur-[120px] [animation-delay:-6s]" />
          <div className="prelogin-aurora absolute -bottom-40 right-[-5%] h-[520px] w-[520px] rounded-full bg-[#e21b22]/10 blur-[130px] [animation-delay:-11s]" />

          {/* Floating globe artwork */}
          <div
            className="prelogin-float absolute -right-[16%] top-[2%] hidden h-[780px] w-[780px] opacity-[0.3] mix-blend-screen lg:block"
            style={{
              maskImage: 'radial-gradient(circle at 50% 50%, black 38%, transparent 70%)',
              WebkitMaskImage: 'radial-gradient(circle at 50% 50%, black 38%, transparent 70%)',
            }}
          >
            <img
              src="/login/hero-globe.jpg"
              alt=""
              className="h-full w-full object-cover"
            />
          </div>

          <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#040a14] to-transparent" />
        </div>

        {/* Top navigation */}
        <header className="relative z-40">
          <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-6 px-5 sm:px-8">
            <div className="flex items-center gap-4">
              <img
                src="/login/presume-logo-white.png"
                alt="Presume Overseas Education"
                className="h-8 w-auto object-contain sm:h-9"
              />
              <span className="hidden h-5 w-px bg-white/15 sm:block" />
              <span className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-300 sm:inline-flex">
                upGrad Global
              </span>
            </div>

            <nav className="hidden items-center gap-1 lg:flex">
              {[
                { id: 'platform', label: 'Platform' },
                { id: 'partners', label: 'Partners' },
                { id: 'signin', label: 'Access' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollTo(item.id)}
                  className="rounded-full px-4 py-2 text-[12px] font-medium text-slate-400 transition-colors hover:bg-white/5 hover:text-white"
                >
                  {item.label}
                </button>
              ))}
            </nav>

            <div className="flex items-center gap-3">
              <span className="hidden items-center gap-2 text-[10.5px] font-medium text-slate-400 md:inline-flex">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
                </span>
                Systems operational
              </span>
              <button
                type="button"
                onClick={focusLoginCard}
                className="group inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2 text-[11.5px] font-semibold text-white backdrop-blur-sm transition-all hover:border-sky-400/40 hover:bg-white/10"
              >
                <LockKeyhole className="h-3.5 w-3.5 text-sky-300" />
                <span>Portal access</span>
                <ArrowUpRight className="h-3 w-3 text-slate-400 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white" />
              </button>
            </div>
          </div>
        </header>

        {/* Hero content */}
        <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 items-center gap-14 px-5 pb-24 pt-10 sm:px-8 lg:min-h-[calc(100vh-5rem)] lg:grid-cols-[1.1fr_440px] lg:gap-16 lg:pb-28 lg:pt-6">
          {/* Left — editorial */}
          <div className="prelogin-fade-up max-w-2xl">
            <span className="inline-flex items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.04] py-1.5 pl-2 pr-4 text-[11px] font-medium text-slate-300 backdrop-blur-sm">
              <span className="rounded-full bg-sky-400/15 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.14em] text-sky-300">
                Live
              </span>
              September 2026 intake · admissions desk open
            </span>

            <h1
              className="mt-7 text-[2.7rem] font-extrabold leading-[1.03] tracking-[-0.035em] sm:text-6xl xl:text-[4.35rem]"
              style={{ fontFamily: "'Plus Jakarta Sans', Inter, sans-serif" }}
            >
              One portal for
              <br />
              every step
              <br />
              <span className="bg-gradient-to-r from-sky-300 via-blue-300 to-indigo-300 bg-clip-text text-transparent">
                of the journey.
              </span>
            </h1>

            <p className="mt-7 max-w-lg text-[15px] leading-relaxed text-slate-400">
              Counselling, documentation, scholarships and visas — orchestrated in a single,
              beautifully clear workspace for the Presume Overseas team.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => scrollTo('platform')}
                className="group inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-[12.5px] font-bold text-[#061527] shadow-[0_16px_40px_-16px_rgba(255,255,255,0.5)] transition-all hover:bg-slate-100 active:scale-[0.98]"
              >
                Explore the platform
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </button>
              <button
                type="button"
                onClick={() => scrollTo('partners')}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 px-5 py-3 text-[12.5px] font-semibold text-slate-300 transition-colors hover:border-white/25 hover:text-white"
              >
                <GraduationCap className="h-4 w-4 text-sky-300" />
                Partner universities
              </button>
            </div>

            <div className="mt-12 grid grid-cols-3 gap-4 border-t border-white/[0.08] pt-7 sm:flex sm:flex-wrap sm:items-center sm:gap-x-10 sm:gap-y-5">
              {[
                { value: '12', label: 'journey stages' },
                { value: '100%', label: 'audit coverage' },
                { value: '3', label: 'destinations' },
              ].map((stat) => (
                <div key={stat.label}>
                  <div
                    className="text-xl font-extrabold tracking-tight text-white sm:text-2xl"
                    style={{ fontFamily: "'Plus Jakarta Sans', Inter, sans-serif" }}
                  >
                    {stat.value}
                  </div>
                  <div className="mt-0.5 whitespace-nowrap text-[8.5px] font-medium uppercase tracking-[0.04em] text-slate-500 sm:text-[10px] sm:tracking-[0.1em]">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right — login */}
          <div id="signin" className="prelogin-fade-up w-full scroll-mt-24 [animation-delay:120ms]">
            <div className="relative mx-auto w-full max-w-[440px]">
              <div
                aria-hidden
                className="absolute -inset-px rounded-[30px] bg-gradient-to-b from-white/25 via-white/10 to-transparent"
              />
              <div className="relative overflow-hidden rounded-[30px] border border-white/10 bg-[#081222]/90 p-6 shadow-[0_50px_120px_-40px_rgba(0,0,0,0.95)] backdrop-blur-2xl sm:p-8">
                <div
                  aria-hidden
                  className="pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full bg-sky-500/15 blur-[70px]"
                />

                <div className="relative">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-gradient-to-br from-sky-500/25 to-indigo-500/10 text-sky-300 shadow-inner">
                        <LockKeyhole className="h-4 w-4" />
                      </div>
                      <div>
                        <h2 className="text-[15px] font-bold tracking-tight text-white">
                          Secure sign-in
                        </h2>
                        <p className="text-[11px] text-slate-500">Authorized team members only</p>
                      </div>
                    </div>
                    <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.12em] text-emerald-300">
                      TLS 1.3
                    </span>
                  </div>

                  <div className="mt-7">
                    <h3
                      className="text-[26px] font-extrabold tracking-tight text-white"
                      style={{ fontFamily: "'Plus Jakarta Sans', Inter, sans-serif" }}
                    >
                      Welcome back.
                    </h3>
                    <p className="mt-1.5 text-[12px] leading-relaxed text-slate-400">
                      Sign in to your workspace to pick up where you left off.
                    </p>
                  </div>

                  <form onSubmit={handleSubmit} autoComplete="off" className="mt-6 space-y-4">
                    <div>
                      <label
                        htmlFor="login-id"
                        className="mb-2 block text-[10.5px] font-semibold uppercase tracking-[0.14em] text-slate-400"
                      >
                        Login ID or email
                      </label>
                      <div className="relative">
                        <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-500">
                          <User className="h-4 w-4" />
                        </span>
                        <input
                          id="login-id"
                          name="crm_login_id"
                          type="text"
                          maxLength={120}
                          value={loginId}
                          onChange={(e) => {
                            setLoginId(e.target.value.slice(0, 120));
                            setErrorMsg(null);
                          }}
                          placeholder="you@presumeoverseas.com"
                          autoComplete="off"
                          spellCheck={false}
                          required
                          className="w-full rounded-2xl border border-white/10 bg-white/[0.04] py-3 pl-10 pr-3.5 text-[13px] font-medium text-white placeholder:font-normal placeholder:text-slate-500 transition-all hover:border-white/20 focus:border-sky-400/60 focus:bg-white/[0.06] focus:outline-none focus:ring-4 focus:ring-sky-400/10"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="mb-2 flex items-center justify-between">
                        <label
                          htmlFor="login-password"
                          className="block text-[10.5px] font-semibold uppercase tracking-[0.14em] text-slate-400"
                        >
                          Password
                        </label>
                        <button
                          type="button"
                          onClick={handleClear}
                          className="inline-flex items-center gap-1 text-[10.5px] font-medium text-slate-500 transition-colors hover:text-slate-300"
                        >
                          <RotateCcw className="h-3 w-3" />
                          Clear
                        </button>
                      </div>
                      <div className="relative">
                        <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-500">
                          <LockKeyhole className="h-4 w-4" />
                        </span>
                        <input
                          id="login-password"
                          name="crm_login_password"
                          type={showPassword ? 'text' : 'password'}
                          maxLength={128}
                          value={password}
                          onChange={(e) => {
                            setPassword(e.target.value.slice(0, 128));
                            setErrorMsg(null);
                          }}
                          placeholder="Enter your password"
                          autoComplete="new-password"
                          required
                          className="w-full rounded-2xl border border-white/10 bg-white/[0.04] py-3 pl-10 pr-11 text-[13px] font-medium text-white placeholder:font-normal placeholder:text-slate-500 transition-all hover:border-white/20 focus:border-sky-400/60 focus:bg-white/[0.06] focus:outline-none focus:ring-4 focus:ring-sky-400/10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-500 transition-colors hover:text-slate-300"
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    {errorMsg && (
                      <div
                        role="alert"
                        className="flex items-start gap-2.5 rounded-2xl border border-red-400/25 bg-red-400/10 px-3.5 py-3 text-[11.5px] font-medium text-red-200"
                      >
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-300" />
                        <span>{errorMsg}</span>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={loading}
                      className="group flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-400 via-blue-500 to-indigo-500 px-4 py-3.5 text-[13px] font-bold text-white shadow-[0_18px_45px_-14px_rgba(56,189,248,0.65)] transition-all hover:brightness-110 focus:outline-none focus:ring-4 focus:ring-sky-400/25 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Verifying…</span>
                        </>
                      ) : (
                        <>
                          <span>Enter workspace</span>
                          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                        </>
                      )}
                    </button>
                  </form>

                  <div className="mt-6 flex items-center justify-center gap-4 border-t border-white/[0.08] pt-5 text-[10.5px] text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                      Encrypted session
                    </span>
                    <span className="h-3 w-px bg-white/10" />
                    <button
                      type="button"
                      onClick={() => scrollTo('platform')}
                      className="inline-flex items-center gap-1 font-medium text-slate-400 transition-colors hover:text-white"
                    >
                      Need access?
                      <ArrowUpRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ PARTNER MARQUEE ============ */}
      <section id="partners" className="relative scroll-mt-20 border-y border-white/[0.07] bg-[#050c18]">
        <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
          <div className="mb-7 flex flex-col items-center justify-between gap-3 text-center sm:flex-row sm:text-left">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.24em] text-slate-500">
              Direct pathways across Europe &amp; the United Kingdom
            </p>
            <p className="text-[11px] text-slate-500">
              Italy · Germany · United Kingdom
            </p>
          </div>

          <div className="relative overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
            <div className="prelogin-marquee flex w-max items-center gap-3">
              {[...PARTNER_LOGOS, ...PARTNER_LOGOS, ...PARTNER_LOGOS, ...PARTNER_LOGOS].map(
                (item, idx) => (
                  <div
                    key={`${item.name}-${idx}`}
                    className="flex shrink-0 items-center gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.03] px-4 py-2.5"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-1.5">
                      <img src={item.logo} alt={item.name} className="h-full w-full object-contain" />
                    </div>
                    <div className="whitespace-nowrap text-left">
                      <div className="text-[11.5px] font-semibold leading-tight text-slate-200">
                        {item.name}
                      </div>
                      <div className="text-[9.5px] uppercase tracking-[0.12em] text-slate-500">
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

      {/* ============ THREE DESKS ============ */}
      <section id="platform" className="relative scroll-mt-20 overflow-hidden bg-[#040a14]">
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-0 h-[420px] w-[820px] -translate-x-1/2 rounded-full bg-sky-500/10 blur-[140px]"
        />
        <div className="relative mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-sky-300">
              <Sparkles className="h-3 w-3" />
              Built for operations
            </span>
            <h2
              className="mt-5 text-3xl font-extrabold tracking-tight text-white sm:text-[2.6rem]"
              style={{ fontFamily: "'Plus Jakarta Sans', Inter, sans-serif" }}
            >
              Everything that moves a student forward.
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-[13.5px] leading-relaxed text-slate-400">
              Three connected desks, one live record — so nothing gets lost between counselling and
              arrival.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-3">
            {DESKS.map((desk, idx) => {
              const Icon = desk.icon;
              return (
                <button
                  key={desk.title}
                  type="button"
                  onClick={focusLoginCard}
                  className="prelogin-fade-up group relative overflow-hidden rounded-3xl border border-white/[0.08] bg-white/[0.025] p-7 text-left transition-all hover:-translate-y-1 hover:border-white/20 hover:bg-white/[0.05]"
                  style={{ animationDelay: `${idx * 90}ms` }}
                >
                  <div
                    aria-hidden
                    className={`pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-gradient-to-br ${desk.glow} to-transparent opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100`}
                  />
                  <div className="relative flex items-start justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04]">
                      <Icon className={`h-5 w-5 ${desk.accent}`} />
                    </div>
                    <span className="rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                      {desk.meta}
                    </span>
                  </div>
                  <h3 className="relative mt-6 text-lg font-bold tracking-tight text-white">
                    {desk.title}
                  </h3>
                  <p className="relative mt-2 text-[12.5px] leading-relaxed text-slate-400">
                    {desk.copy}
                  </p>
                  <span className="relative mt-6 inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 transition-colors group-hover:text-sky-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Sign in to open
                    <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============ MINIMAL FOOTER ============ */}
      <footer className="border-t border-white/[0.07] bg-[#03080f]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 px-5 py-8 sm:flex-row sm:px-8">
          <div className="flex items-center gap-3">
            <img
              src="/login/presume-logo-white.png"
              alt="Presume Overseas Education"
              className="h-7 w-auto object-contain opacity-80"
            />
            <span className="hidden h-4 w-px bg-white/10 sm:block" />
            <span className="hidden text-[10.5px] text-slate-500 sm:block">
              Empowering dreams · Building global careers
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[10.5px] text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <FileCheck2 className="h-3 w-3 text-slate-600" />
              DSU · ISEE · DoV / CIMEA
            </span>
            <span className="hidden h-3 w-px bg-white/10 sm:block" />
            <span>© {new Date().getFullYear()} Presume Overseas Education (OPC) Pvt. Ltd.</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
