import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Layers,
  Loader2,
  LockKeyhole,
  Menu,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { useUpGradWorkflow } from '../context/UpGradWorkflowContext';
import { Hero3DScene } from '../components/home/Hero3DScene';
import { Tilt3DCard } from '../components/home/Tilt3DCard';
import { WebsiteShowcaseSections } from '../components/home/WebsiteShowcaseSections';

const HERO_STATS = [
  { value: '12', label: 'Lifecycle stages' },
  { value: '100%', label: 'Document audit' },
  { value: '6-Step', label: 'App tracker' },
  { value: '3', label: 'Study corridors' },
];

const NAV_ITEMS = [
  { id: 'about-crm', label: 'Overview' },
  { id: 'features', label: 'Features' },
  { id: 'benefits', label: 'Benefits' },
  { id: 'pipeline', label: '12-Stage Flow' },
  { id: 'destinations', label: 'Destinations' },
  { id: 'faq', label: 'FAQ' },
];

export const LoginView: React.FC = () => {
  const { login } = useUpGradWorkflow();
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 20);
      setShowScrollTop(window.scrollY > 320);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!showLoginModal) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = setTimeout(() => {
      document.getElementById('modal-login-id')?.focus({ preventScroll: true });
    }, 80);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowLoginModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [showLoginModal]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    setTimeout(() => {
      const res = login(loginId, password);
      setLoading(false);
      if (!res.success) {
        setErrorMsg(res.error || 'Unable to sign in. Please try again.');
      } else {
        setShowLoginModal(false);
      }
    }, 350);
  };

  const handleClear = () => {
    setLoginId('');
    setPassword('');
    setErrorMsg(null);
  };

  const scrollTo = (id: string) => {
    setMobileMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handlePartnerLoginClick = () => {
    setMobileMenuOpen(false);
    const signinEl = document.getElementById('signin');
    const rect = signinEl?.getBoundingClientRect();
    const isHeroCardInView =
      Boolean(rect) &&
      rect!.top >= 56 &&
      rect!.top <= window.innerHeight * 0.72;

    if (window.scrollY > 120 || !isHeroCardInView) {
      setShowLoginModal(true);
      return;
    }

    signinEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => document.getElementById('login-id')?.focus({ preventScroll: true }), 350);
  };

  const renderLoginCard = (isModal = false) => {
    const idPrefix = isModal ? 'modal-' : '';
    const cardContent = (
      <div className="relative mx-auto w-full max-w-[440px] rounded-3xl sm:rounded-[30px]">
        {/* Sculpted Dusky Rim */}
        <div
          aria-hidden
          className="absolute -inset-px rounded-3xl bg-gradient-to-b from-[#d8cab6] via-[#e6dccd] to-[#cbbba6] sm:rounded-[30px]"
        />

        <div className="relative overflow-hidden rounded-3xl border border-white/80 bg-[#fffdf9]/95 p-5 shadow-[0_40px_90px_-30px_rgba(68,54,38,0.28)] backdrop-blur-2xl sm:rounded-[30px] sm:p-8">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-[#e9d7c5]/60 blur-[60px]"
            />
            <div
              aria-hidden
              className="prelogin-beam pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/70 to-transparent -skew-x-12"
            />

            <div className="relative">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#dfd3c2] bg-[#f4ece0] text-[#2b4c7e] shadow-inner">
                    <LockKeyhole className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-[15px] font-extrabold tracking-tight text-[#221e1a]">
                      Partner Login
                    </h2>
                    <p className="text-[11px] font-medium text-[#6d6256]">
                      Authorized team members only
                    </p>
                  </div>
                </div>

                {isModal && (
                  <button
                    type="button"
                    onClick={() => setShowLoginModal(false)}
                    aria-label="Close partner login popup"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#dfd3c2] bg-[#faf7f2] text-[#5a5147] transition-colors hover:bg-[#efe7da] hover:text-[#221e1a] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="mt-5 sm:mt-6">
                <h3
                  className="text-2xl font-extrabold tracking-tight text-[#221e1a] sm:text-[26px]"
                  style={{ fontFamily: "'Plus Jakarta Sans', Inter, sans-serif" }}
                >
                  Welcome back.
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#5a5147]">
                  Sign in to open student dossiers, shortlists, DSU grants, and visa desks.
                </p>
              </div>

              <form onSubmit={handleSubmit} autoComplete="off" className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor={`${idPrefix}login-id`}
                    className="mb-1.5 block text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#5a5147]"
                  >
                    Login ID or email
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#7d7164]">
                      <User className="h-4 w-4" />
                    </span>
                    <input
                      id={`${idPrefix}login-id`}
                      name={`${idPrefix}crm_login_id`}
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
                      className="w-full rounded-2xl border border-[#dfd3c2] bg-[#faf7f2] py-3 pl-10 pr-3.5 text-base font-medium text-[#221e1a] placeholder:font-normal placeholder:text-[#96897b] transition-all hover:border-[#c6b59f] focus:border-[#2b4c7e] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#2b4c7e]/10 sm:text-[13.5px]"
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor={`${idPrefix}login-password`}
                      className="block text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#5a5147]"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={handleClear}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6d6256] transition-colors hover:text-[#221e1a] cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Clear
                    </button>
                  </div>
                  <div className="relative">
                    <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#7d7164]">
                      <LockKeyhole className="h-4 w-4" />
                    </span>
                    <input
                      id={`${idPrefix}login-password`}
                      name={`${idPrefix}crm_login_password`}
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
                      className="w-full rounded-2xl border border-[#dfd3c2] bg-[#faf7f2] py-3 pl-10 pr-12 text-base font-medium text-[#221e1a] placeholder:font-normal placeholder:text-[#96897b] transition-all hover:border-[#c6b59f] focus:border-[#2b4c7e] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#2b4c7e]/10 sm:text-[13.5px]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-[#7d7164] transition-colors hover:text-[#221e1a] cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {errorMsg && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-2xl border border-[#e6c4c0] bg-[#fbf0ee] px-3.5 py-3 text-xs font-semibold text-[#a3382c]"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#c24136]" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="group flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#221e1a] via-[#2b4c7e] to-[#221e1a] bg-[length:200%_100%] px-4 py-3.5 text-[13.5px] font-bold text-[#faf7f2] shadow-[0_18px_38px_-14px_rgba(43,76,126,0.55)] transition-all hover:bg-right focus:outline-none focus:ring-4 focus:ring-[#2b4c7e]/20 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Verifying…</span>
                    </>
                  ) : (
                    <>
                      <span>Enter CRM Workspace</span>
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </>
                  )}
                </button>
              </form>

              <div className="mt-5 flex items-center justify-center gap-4 border-t border-[#ebe2d5] pt-4 text-[11px] text-[#6d6256]">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#2e7d62]" />
                  Encrypted session
                </span>
                <span className="h-3 w-px bg-[#dfd3c2]" />
                <button
                  type="button"
                  onClick={() => {
                    setShowLoginModal(false);
                    scrollTo('about-crm');
                  }}
                  className="inline-flex items-center gap-1 font-bold text-[#2b4c7e] transition-colors hover:text-[#221e1a] cursor-pointer"
                >
                  Tour the CRM
                  <ArrowUpRight className="h-3 w-3" />
                </button>
              </div>
            </div>
          </div>
        </div>
    );

    if (isModal) {
      return cardContent;
    }

    return (
      <Tilt3DCard
        maxTilt={5}
        scaleOnHover={1.008}
        glareColor="rgba(194, 65, 54, 0.1)"
        className="mx-auto w-full max-w-[440px] rounded-3xl sm:rounded-[30px]"
      >
        {cardContent}
      </Tilt3DCard>
    );
  };

  return (
    <div className="prelogin min-h-screen overflow-x-clip bg-[#faf7f2] font-sans text-[#221e1a] antialiased selection:bg-[#c24136]/15">
      {/* ============ FIXED MOBILE-FIRST MILK GLASS NAVBAR ============ */}
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
          scrolled || mobileMenuOpen
            ? 'border-b border-[#e4d9c8] bg-[#faf7f2]/95 backdrop-blur-xl shadow-[0_12px_32px_-18px_rgba(72,56,38,0.22)]'
            : 'border-b border-[#ebe2d5]/70 bg-[#faf7f2]/80 backdrop-blur-md'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3.5 sm:h-20 sm:gap-4 sm:px-8">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Presume Overseas Education Home"
            className="flex min-w-0 shrink-0 items-center gap-3 rounded-xl py-1 focus:outline-none cursor-pointer"
          >
            <img
              src="/login/presume-logo-transparent.png"
              alt="Presume Overseas Education"
              className="block h-7 w-auto max-w-[140px] object-contain object-left sm:h-10 sm:max-w-none"
            />
            <span className="hidden h-5 w-px bg-[#d8ccb9] md:block" />
            <span className="hidden items-center gap-1.5 rounded-full border border-[#cfdce8] bg-[#eef3f8] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#2b4c7e] md:inline-flex">
              Global Admissions CRM
            </span>
          </button>

          <nav className="hidden items-center gap-1 lg:flex">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollTo(item.id)}
                className="rounded-full px-3.5 py-2 text-[12px] font-semibold text-[#5a5147] transition-colors hover:bg-[#efe7da] hover:text-[#221e1a] cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            <span className="hidden items-center gap-2 text-[10.5px] font-semibold text-[#5a5147] xl:inline-flex">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#2e7d62] opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#2e7d62]" />
              </span>
              Operations live
            </span>

            <button
              type="button"
              onClick={handlePartnerLoginClick}
              className="group inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#221e1a] px-3 py-1.5 text-[11px] font-bold text-[#faf7f2] shadow-sm transition-all hover:bg-[#3a332c] active:scale-[0.98] cursor-pointer sm:min-h-[40px] sm:px-4 sm:py-2 sm:text-[11.5px]"
            >
              <LockKeyhole className="h-3.5 w-3.5 shrink-0 text-[#e6b89c]" />
              <span className="whitespace-nowrap">Partner login</span>
              <ArrowUpRight className="hidden h-3 w-3 text-[#d7c6b3] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 sm:inline" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#dfd3c2] bg-[#fffdf9] text-[#221e1a] transition-colors hover:bg-[#f1e9dd] lg:hidden cursor-pointer sm:h-10 sm:w-10"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Navigation */}
        {mobileMenuOpen && (
          <div className="border-t border-[#e4d9c8] bg-[#faf7f2]/95 px-4 pb-4 pt-3 backdrop-blur-xl lg:hidden">
            <div className="grid grid-cols-2 gap-2">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollTo(item.id)}
                  className="flex min-h-[44px] items-center justify-between rounded-xl border border-[#e5dac9] bg-[#fffdf9] px-3.5 py-2 text-left text-xs font-bold text-[#221e1a] transition-colors hover:bg-[#f1e9dd] cursor-pointer"
                >
                  <span>{item.label}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#7d7164]" />
                </button>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* ============ MOBILE-FIRST 3D HERO & PARTNER LOGIN ============ */}
      <section className="relative isolate overflow-hidden pt-16 sm:pt-20">
        {/* Light Milk & Dusky 3D Atmosphere */}
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_15%_-5%,#efe4d6_0%,#f7f2ea_50%,#faf7f2_100%)]" />

          {/* Animated 3D Perspective Floor Grid */}
          <div className="prelogin-grid-floor-light absolute inset-x-[-20%] bottom-[-24%] h-[360px] opacity-45 [mask-image:radial-gradient(65%_75%_at_50%_40%,black,transparent)]" />

          {/* Soft Warm Milk-Dusky Auroras */}
          <div className="prelogin-aurora absolute -left-32 top-[-10%] h-[420px] w-[420px] rounded-full bg-[#e8d5c4]/55 blur-[110px]" />
          <div className="prelogin-aurora absolute left-[35%] top-[18%] h-[380px] w-[380px] rounded-full bg-[#d7e1ec]/55 blur-[110px] [animation-delay:-6s]" />
          <div className="prelogin-aurora absolute -bottom-28 right-[-8%] h-[420px] w-[420px] rounded-full bg-[#eed9d2]/55 blur-[110px] [animation-delay:-11s]" />

          {/* Interactive 3D Particle Globe + Corridor Arcs */}
          <div
            className="absolute right-[-12%] top-[-4%] hidden h-[680px] w-[680px] opacity-65 lg:block xl:right-[-2%]"
            style={{
              maskImage:
                'radial-gradient(circle at 58% 48%, black 22%, rgba(0,0,0,0.4) 48%, transparent 72%)',
              WebkitMaskImage:
                'radial-gradient(circle at 58% 48%, black 22%, rgba(0,0,0,0.4) 48%, transparent 72%)',
            }}
          >
            <Hero3DScene />
          </div>

          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#faf7f2] to-transparent" />
        </div>

        {/* Hero Main Container */}
        <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-4 pb-14 pt-6 sm:px-8 sm:pb-20 sm:pt-10 lg:min-h-[calc(100vh-5rem)] lg:grid-cols-[1.12fr_440px] lg:gap-12 lg:pb-24 lg:pt-6">
          {/* Left — Mobile-First Editorial Story */}
          <div className="prelogin-fade-up max-w-2xl">
            <div className="inline-flex max-w-full flex-nowrap items-center gap-1.5 rounded-full border border-[#dfd3c2] bg-[#fffdf9]/90 py-1 pl-1 pr-2.5 text-[10px] font-semibold text-[#5a5147] shadow-sm backdrop-blur-md sm:gap-2 sm:pl-1.5 sm:pr-3.5 sm:text-[11px]">
              <span className="shrink-0 whitespace-nowrap rounded-full bg-[#c24136] px-2 py-0.5 text-[8.5px] font-extrabold uppercase tracking-[0.11em] text-white sm:px-2.5 sm:text-[9.5px] sm:tracking-[0.14em]">
                Study Abroad CRM
              </span>
              <span className="truncate whitespace-nowrap">Presume Overseas Education</span>
            </div>

            <h1
              className="mt-5 text-[2rem] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#221e1a] sm:text-5xl xl:text-[3.85rem]"
              style={{ fontFamily: "'Plus Jakarta Sans', Inter, sans-serif" }}
            >
              One intelligent CRM for{' '}
              <span className="bg-gradient-to-r from-[#2b4c7e] via-[#4b627d] to-[#b54538] bg-clip-text text-transparent">
                every study abroad journey.
              </span>
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#5a5147] sm:mt-5 sm:text-[15.5px]">
              Built for overseas education teams to run the entire student lifecycle in one
              shared place—from lead capture, counselling, and zero-gap document audits to
              university shortlisting, DSU scholarships, Universitaly/CIMEA legalization, and VFS
              visa approval.
            </p>

            {/* Compact 3D Mobile Globe Preview Strip (Mobile/Tablet only) */}
            <div className="relative mt-5 overflow-hidden rounded-2xl border border-[#e3d7c6] bg-gradient-to-br from-[#fffdf9] to-[#f3ebe0] p-4 shadow-[0_18px_40px_-24px_rgba(68,54,38,0.25)] lg:hidden">
              <div className="flex items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#3b5978]">
                    Global Study Corridors
                  </div>
                  <div className="text-sm font-extrabold text-[#221e1a]">
                    India → Italy · Germany · UK
                  </div>
                  <p className="text-[11.5px] text-[#5a5147]">
                    12 synchronized stages across admissions, grants &amp; visas.
                  </p>
                </div>
                <div className="h-24 w-24 shrink-0">
                  <Hero3DScene />
                </div>
              </div>
            </div>

            {/* Quick Value Pills */}
            <div className="mt-5 flex flex-wrap gap-2">
              {[
                'No scattered Excel sheets',
                'Instant team handovers',
                'Italy · Germany 1+1 · UK',
              ].map((pill) => (
                <span
                  key={pill}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#e3d7c6] bg-[#fffdf9]/90 px-3 py-1 text-[11px] font-semibold text-[#4a4138] shadow-sm"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#2e7d62]" />
                  {pill}
                </span>
              ))}
            </div>

            {/* Mobile-First Touch-Friendly CTAs */}
            <div className="mt-6 flex flex-col gap-2.5 sm:mt-7 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
              <button
                type="button"
                onClick={() => scrollTo('about-crm')}
                className="group inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#221e1a] px-6 py-3 text-[13px] font-bold text-[#faf7f2] shadow-[0_16px_35px_-14px_rgba(34,30,26,0.5)] transition-all hover:-translate-y-0.5 hover:bg-[#38312a] active:scale-[0.98] cursor-pointer sm:w-auto"
              >
                <span>Explore How the CRM Works</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </button>
              <div className="grid grid-cols-2 gap-2.5 sm:flex sm:gap-3">
                <button
                  type="button"
                  onClick={() => scrollTo('benefits')}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[#d7c9b6] bg-[#fffdf9] px-4 py-2.5 text-xs font-bold text-[#221e1a] transition-all hover:border-[#3b5978] hover:text-[#2b4c7e] cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#c24136]" />
                  <span>Benefits</span>
                </button>
                <button
                  type="button"
                  onClick={() => scrollTo('pipeline')}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[#d7c9b6] bg-[#fffdf9] px-4 py-2.5 text-xs font-bold text-[#221e1a] transition-all hover:border-[#3b5978] hover:text-[#2b4c7e] cursor-pointer"
                >
                  <Layers className="h-3.5 w-3.5 text-[#3b5978]" />
                  <span>12-Stage Flow</span>
                </button>
              </div>
            </div>

            {/* 3D Stat Bar */}
            <div className="mt-7 grid grid-cols-2 gap-2.5 sm:mt-9 sm:grid-cols-4 sm:gap-3">
              {HERO_STATS.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-[#e3d7c6] bg-[#fffdf9]/90 px-3.5 py-3 shadow-[0_12px_30px_-18px_rgba(68,54,38,0.2)] backdrop-blur-md transition-transform hover:-translate-y-0.5"
                >
                  <div
                    className="text-xl font-extrabold tracking-tight text-[#221e1a] sm:text-2xl"
                    style={{ fontFamily: "'Plus Jakarta Sans', Inter, sans-serif" }}
                  >
                    {stat.value}
                  </div>
                  <div className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[#6d6256]">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right — 3D Milk-Glass Partner Login Card */}
          <div id="signin" className="prelogin-fade-up w-full scroll-mt-24 [animation-delay:100ms]">
            {renderLoginCard(false)}
          </div>
        </div>
      </section>

      {/* ============ FULL MOBILE-FIRST HOMEPAGE SHOWCASE ============ */}
      <WebsiteShowcaseSections onFocusLogin={handlePartnerLoginClick} />

      {/* ============ PARTNER LOGIN POPUP MODAL (WHEN SCROLLED DOWN) ============ */}
      {showLoginModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Partner Login"
          className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-[#1e1a15]/55 p-4 backdrop-blur-md animate-[prelogin-fade-up_0.25s_ease-out]"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowLoginModal(false);
            }
          }}
        >
          <div className="my-auto w-full max-w-[440px]">
            {renderLoginCard(true)}
          </div>
        </div>
      )}

      {/* ============ FLOATING MOVE TO TOP BUTTON ============ */}
      {showScrollTop && !showLoginModal && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Move to top"
          title="Move to top"
          className="fixed bottom-5 right-4 z-40 inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#dfd3c2] bg-[#221e1a] text-[#faf7f2] shadow-[0_14px_30px_-10px_rgba(34,30,26,0.45)] transition-all hover:-translate-y-0.5 hover:bg-[#2b4c7e] active:scale-95 cursor-pointer sm:bottom-7 sm:right-7 sm:h-12 sm:w-12"
        >
          <ArrowUp className="h-4 w-4 sm:h-5 sm:w-5" />
        </button>
      )}
    </div>
  );
};
