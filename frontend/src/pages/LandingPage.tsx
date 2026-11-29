import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Database,
  Plus,
  Sparkles,
  HeartPulse,
  ShieldCheck,
} from 'lucide-react';
import { Medical3DViewer } from '../components/Medical3DViewer';
import { AuthFormCard } from '../components/AuthModal';
import { useAuth } from '../context/AuthContext';

const SCENARIOS = [
  {
    time: '08:12 am · Chest ER',
    text: 'Check overnight lobar pneumonia opacity.',
    hoverTone: 'group-hover:text-[#d96b64]',
  },
  {
    time: '10:35 am · Orthopedic',
    text: 'Trace hairline cortical wrist fracture.',
    hoverTone: 'group-hover:text-[#4c6b53]',
  },
  {
    time: '01:20 pm · Neuro MRI',
    text: 'Auto-slice 3D BraTS FLAIR brain volume.',
    hoverTone: 'group-hover:text-[#6d5c8c]',
  },
  {
    time: '04:05 pm · Thoracic CT',
    text: 'Measure subpleural nodule with safety gate.',
    hoverTone: 'group-hover:text-[#d96b64]',
  },
  {
    time: '07:45 pm · On-call sign-off',
    text: 'Verify report, draft Rx & print patient PDF.',
    hoverTone: 'group-hover:text-[#4c6b53]',
  },
];

const DIARY_NOTES = [
  {
    quote:
      'Late night fracture call feels quieter when the system marks cortical disruption calmly and abstains instead of guessing.',
    author: 'Dr. Kavita Rao, Trauma Ortho',
    tilt: '-rotate-1',
  },
  {
    quote:
      'Dropping a 3D FLAIR .nii volume and getting the peak slice paired with a clean ACR compartment narrative saves real minutes.',
    author: 'Dr. Rohan Mehta, Neuroradiology',
    tilt: 'rotate-1',
  },
];

const FAQS = [
  {
    q: 'Which medical scan and 3D volume formats can clinicians upload?',
    a: 'You can upload 3D volumetric NIfTI scans (.nii and .nii.gz), NRRD volumes (.nrrd), hospital DICOM studies (.dcm, .dicom, .ima single or multi-frame), 16-bit TIFF radiographs, and standard PNG, JPG, or WebP exports.',
  },
  {
    q: 'Does Medivista Clinical diagnose patients autonomously without a doctor?',
    a: 'Never. Every finding passes through a calibrated 50% uncertainty abstention gate, displays auditable bounding-box coordinates, and enforces attending physician verification before sign-off.',
  },
  {
    q: 'Can it analyze limb and bone fractures beyond chest X-rays?',
    a: 'Yes. Selecting X-Ray auto-mode or Bone / Fracture X-Ray routes wrist, arm, leg, knee, shoulder, rib, and spine radiographs through BiomedCLIP and cortical discontinuity tracing, drafting orthopedic reports and 4-phase recovery plans.',
  },
  {
    q: 'Why is the diagnostic workstation locked behind clinician sign-in?',
    a: 'Patient reports, case history archives, and prescription drafts are guarded by 30-day HS256 JWT sessions and bcrypt salted credentials so only verified clinicians access patient records.',
  },
];

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [waitlistEmail, setWaitlistEmail] = useState('');
  const [waitlistJoined, setWaitlistJoined] = useState(false);

  const handleWaitlistSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!waitlistEmail.trim()) return;
    setWaitlistJoined(true);
    setWaitlistEmail('');
  };

  return (
    <div className="relative overflow-hidden">
      {/* =====================================================================
          HERO SECTION (Center-Aligned + Floating Pastel Blobs)
      ===================================================================== */}
      <section className="relative pt-14 sm:pt-20 pb-14 px-4 sm:px-6">
        {/* Two Large Blurred Floating Background Blobs (60% opacity) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 left-1/2 -translate-x-[75%] w-[380px] sm:w-[540px] h-[380px] sm:h-[540px] rounded-full bg-[#FFE4E1]/60 blur-[90px] animate-float-slow"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-16 left-1/2 -translate-x-[15%] w-[340px] sm:w-[500px] h-[340px] sm:h-[500px] rounded-full bg-[#E6E6FA]/60 blur-[90px] animate-float-slow"
          style={{ animationDelay: '2.5s' }}
        />

        <div className="relative max-w-4xl mx-auto text-center space-y-6 reveal-on-scroll">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/80 border border-stone-200/80 text-xs font-medium text-[#78716C] shadow-soft">
            <span className="w-2 h-2 rounded-full bg-[#FFB7B2]" />
            <span>Your calm digital reading room · BioViL-T &amp; BiomedCLIP</span>
          </div>

          <h1 className="text-[48px] sm:text-[72px] font-semibold text-[#292524] tracking-[-0.025em] leading-[1.04]">
            A softer rhythm for{' '}
            <span className="font-cursive font-normal text-[64px] sm:text-[92px] text-[#e07a73] leading-none inline-block px-1">
              clinical
            </span>{' '}
            imaging.
          </h1>

          <p className="text-base sm:text-lg text-[#78716C] max-w-[500px] mx-auto leading-relaxed">
            Upload chest or all-body bone X-rays, 3D MRI volumes (.nii), CTs, or ultrasounds in an
            unhurried workspace built around physician clarity.
          </p>

          {/* Dual CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => navigate('/workstation')}
                className="w-full sm:w-auto px-7 py-3.5 rounded-full bg-[#FFB7B2] hover:bg-[#fca6a0] text-[#292524] font-medium text-sm shadow-peach transition-all hover:scale-[1.02] flex items-center justify-center gap-2"
              >
                <span>Enter workstation</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <a
                href="#portal"
                className="w-full sm:w-auto px-7 py-3.5 rounded-full bg-[#FFB7B2] hover:bg-[#fca6a0] text-[#292524] font-medium text-sm shadow-peach transition-all hover:scale-[1.02] flex items-center justify-center gap-2"
              >
                <span>Open clinician portal</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            )}
            <a
              href="#scenarios"
              className="w-full sm:w-auto px-7 py-3.5 rounded-full bg-white hover:bg-stone-50 border border-stone-200 text-[#292524] font-medium text-sm shadow-soft transition-all"
            >
              See daily scenarios
            </a>
          </div>
        </div>

        {/* ===================================================================
            3D ANATOMICAL LIVING-ROOM + LOCKED CLINICIAN PORTAL
        =================================================================== */}
        <div
          id="portal"
          className="relative max-w-6xl mx-auto mt-14 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start reveal-on-scroll"
        >
          <div className="lg:col-span-7 min-w-0">
            <Medical3DViewer />
          </div>

          <div className="lg:col-span-5 min-w-0 flex flex-col items-center lg:sticky lg:top-24">
            {isAuthenticated && user ? (
              <div className="bg-white border border-stone-200/80 rounded-[2rem] shadow-soft p-7 w-full max-w-md space-y-5">
                <div className="flex items-center gap-3.5 pb-4 border-b border-stone-100">
                  <div className="w-12 h-12 rounded-2xl bg-[#E8EFE8] flex items-center justify-center text-[#292524] flex-shrink-0">
                    <CheckCircle2 className="w-6 h-6 text-emerald-700" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] font-medium uppercase tracking-wider text-[#78716C]">
                      Active session
                    </span>
                    <h2 className="text-lg font-semibold text-[#292524] truncate">
                      {user.full_name}
                    </h2>
                    <p className="text-xs text-[#78716C] truncate">
                      {user.role} · {user.department}
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <button
                    onClick={() => navigate('/workstation')}
                    className="w-full py-3.5 px-5 rounded-full bg-[#292524] hover:bg-stone-800 text-[#FDFCF8] font-medium text-sm flex items-center justify-center gap-2 shadow-soft transition-all"
                  >
                    <span>Open clinical workstation</span>
                    <ArrowRight className="w-4 h-4 text-[#FFB7B2]" />
                  </button>
                  <button
                    onClick={() => navigate('/history')}
                    className="w-full py-3 px-5 rounded-full bg-[#EFEDF4] hover:bg-[#e5e1ed] text-[#292524] font-medium text-xs flex items-center justify-center gap-2 transition-colors"
                  >
                    <Database className="w-4 h-4" />
                    <span>View saved case history</span>
                  </button>
                </div>
              </div>
            ) : (
              <AuthFormCard embedded onSuccess={() => navigate('/workstation')} />
            )}
          </div>
        </div>
      </section>

      {/* =====================================================================
          HORIZONTAL SCENARIO SCROLL (288x160 rounded-3xl tactile cards)
      ===================================================================== */}
      <section id="scenarios" className="py-16 px-4 sm:px-6 max-w-6xl mx-auto reveal-on-scroll">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-7 px-1">
          <div>
            <span className="font-cursive text-3xl text-[#78716C] block leading-none">
              moments in a quiet shift
            </span>
            <h2 className="text-3xl sm:text-4xl font-semibold text-[#292524] tracking-[-0.025em] mt-1">
              Built for real hospital pacing
            </h2>
          </div>
          <p className="text-xs text-[#78716C]">Scroll horizontally →</p>
        </div>

        <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar snap-x">
          {SCENARIOS.map((item) => (
            <div
              key={item.time}
              className="group snap-start flex-shrink-0 w-[288px] h-[160px] bg-white rounded-3xl border border-stone-200/70 p-6 shadow-soft flex flex-col justify-between transition-all duration-300 hover:-translate-y-1"
            >
              <span className="text-[14px] text-stone-400 font-medium">{item.time}</span>
              <p
                className={`text-[20px] leading-snug font-medium text-stone-800 transition-colors duration-300 ${item.hoverTone}`}
              >
                {item.text}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* =====================================================================
          APP EXPERIENCE PREVIEW (Three-Mockup Stacked Layout)
      ===================================================================== */}
      <section id="preview" className="py-16 sm:py-24 px-4 sm:px-6 max-w-6xl mx-auto reveal-on-scroll">
        <div className="text-center max-w-xl mx-auto mb-14 space-y-2">
          <span className="font-cursive text-3xl text-[#78716C] block">
            inside the mobile companion
          </span>
          <h2 className="text-4xl sm:text-5xl font-semibold text-[#292524] tracking-[-0.025em]">
            Everything calmer, layered cleanly
          </h2>
        </div>

        <div className="flex flex-col lg:flex-row items-center justify-center gap-8 lg:gap-6 pb-8 lg:pb-24">
          {/* Left Phone: 280x580, 80% opacity, +48px Y on desktop, Sage #E8EFE8 */}
          <div className="w-[280px] h-[580px] opacity-80 lg:translate-y-[48px] bg-[#E8EFE8] rounded-[3rem] border-[6px] border-white shadow-soft p-6 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="w-14 h-1.5 bg-stone-300/70 rounded-full mx-auto" />
              <div className="pt-4">
                <span className="text-xs text-[#78716C] font-medium">Stage 3 · Safety gate</span>
                <h3 className="text-2xl font-semibold text-[#292524] tracking-tight mt-1">
                  Uncertainty check
                </h3>
              </div>

              <div className="bg-white/90 rounded-3xl p-4 space-y-3 shadow-soft">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#292524]">Confidence threshold</span>
                  <span className="font-mono text-[#78716C]">91.4%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#E8EFE8] overflow-hidden">
                  <div className="h-full w-[91%] bg-[#292524] rounded-full" />
                </div>
                <p className="text-[11px] text-[#78716C] leading-relaxed">
                  Anything under 50% is quietly withheld instead of guessing.
                </p>
              </div>
            </div>

            <div className="bg-white/75 rounded-3xl p-4 flex items-center gap-3">
              <ShieldCheck className="w-5 h-5 text-[#292524] flex-shrink-0" />
              <span className="text-xs text-[#292524] font-medium">
                Physician verification required before report export
              </span>
            </div>
          </div>

          {/* Center Phone: 300x620, 100% opaque, Coral #FFB7B2 pulsing breathe/scan control */}
          <div className="w-[300px] h-[620px] opacity-100 bg-white rounded-[3.25rem] border-[6px] border-stone-100 shadow-soft p-7 flex flex-col justify-between">
            <div className="space-y-3 text-center">
              <div className="w-16 h-1.5 bg-stone-200 rounded-full mx-auto" />
              <div className="pt-4">
                <span className="inline-block px-3 py-1 rounded-full bg-[#FFE4E1]/70 text-[11px] font-medium text-[#292524]">
                  Study ready · BraTS FLAIR
                </span>
                <h3 className="text-2xl font-semibold text-[#292524] tracking-tight mt-3">
                  Focus &amp; inspect
                </h3>
                <p className="text-xs text-[#78716C] mt-1">
                  Quietly trace localized regions without alarm fatigue.
                </p>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center my-auto py-6">
              <a
                href="#portal"
                className="w-36 h-36 rounded-full bg-[#FFB7B2] animate-breathe flex flex-col items-center justify-center text-[#292524] font-medium shadow-peach transition-transform hover:scale-105"
              >
                <HeartPulse className="w-6 h-6 mb-1" />
                <span className="text-base">Breathe</span>
                <span className="text-[11px] text-[#292524]/75">sign in to scan</span>
              </a>
            </div>

            <div className="bg-[#FDFCF8] border border-stone-200/70 rounded-3xl p-4 flex items-center justify-between text-xs">
              <span className="text-[#78716C]">52 pathologies mapped</span>
              <span className="font-mono font-semibold text-[#292524]">8 stages</span>
            </div>
          </div>

          {/* Right Phone: 280x580, 80% opacity, +96px Y on desktop, Lavender #EFEDF4 */}
          <div className="w-[280px] h-[580px] opacity-80 lg:translate-y-[96px] bg-[#EFEDF4] rounded-[3rem] border-[6px] border-white shadow-soft p-6 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="w-14 h-1.5 bg-stone-300/70 rounded-full mx-auto" />
              <div className="pt-4">
                <span className="text-xs text-[#78716C] font-medium">Stage 7 · Care guidance</span>
                <h3 className="text-2xl font-semibold text-[#292524] tracking-tight mt-1">
                  Recovery phases
                </h3>
              </div>

              <div className="space-y-2.5">
                {['Phase 1 · Stabilization', 'Phase 2 · Immobilization', 'Phase 3 · Follow-up'].map(
                  (phase, idx) => (
                    <div
                      key={phase}
                      className="bg-white/90 rounded-2xl p-3.5 shadow-2xs flex items-center gap-3"
                    >
                      <span className="w-6 h-6 rounded-full bg-[#FFB7B2]/60 text-[11px] font-semibold flex items-center justify-center text-[#292524]">
                        {idx + 1}
                      </span>
                      <span className="text-xs font-medium text-[#292524]">{phase}</span>
                    </div>
                  )
                )}
              </div>
            </div>

            <div className="bg-white/75 rounded-3xl p-4 text-xs text-[#78716C]">
              Printable A4 hospital PDF &amp; draft Rx ready on sign-off.
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          DIARY ENTRY TESTIMONIALS (Two-Col Physical Notes with +1/-1 deg tilt)
      ===================================================================== */}
      <section className="py-16 px-4 sm:px-6 max-w-5xl mx-auto reveal-on-scroll">
        <div className="text-center mb-10">
          <span className="font-cursive text-3xl text-[#78716C] block">
            notes from the reading room
          </span>
          <h2 className="text-3xl sm:text-4xl font-semibold text-[#292524] tracking-[-0.025em]">
            Handwritten clinician impressions
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {DIARY_NOTES.map((note) => (
            <div
              key={note.author}
              className={`bg-white rounded-[2rem] border border-stone-200/70 p-8 shadow-soft transform ${note.tilt} transition-transform duration-500 hover:rotate-0 flex flex-col justify-between gap-6`}
            >
              <p className="text-base sm:text-lg text-[#292524] leading-relaxed">
                &ldquo;{note.quote}&rdquo;
              </p>
              <div className="flex items-center gap-3">
                <span className="w-8 h-[1px] bg-stone-300 inline-block" />
                <span className="font-cursive text-[24px] text-stone-500 leading-none">
                  {note.author}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* =====================================================================
          INTERACTIVE FAQ ACCORDION
      ===================================================================== */}
      <section id="faq" className="py-16 px-4 sm:px-6 max-w-3xl mx-auto reveal-on-scroll">
        <div className="text-center mb-10">
          <span className="font-cursive text-3xl text-[#78716C] block">common questions</span>
          <h2 className="text-3xl sm:text-4xl font-semibold text-[#292524] tracking-[-0.025em]">
            Clarity before you begin
          </h2>
        </div>

        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={item.q}
                className="bg-white rounded-[16px] border border-stone-100 shadow-soft overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full p-6 flex items-center justify-between gap-4 text-left"
                >
                  <span className="font-medium text-base text-[#292524]">{item.q}</span>
                  <Plus
                    className={`w-5 h-5 text-[#78716C] flex-shrink-0 transition-transform duration-500 ease-in-out ${
                      isOpen ? 'rotate-45 text-[#292524]' : 'rotate-0'
                    }`}
                  />
                </button>
                <div
                  className={`grid transition-all duration-500 ease-in-out ${
                    isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                  }`}
                >
                  <div className="overflow-hidden">
                    <p className="px-6 pb-6 text-sm text-[#78716C] leading-relaxed">{item.a}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* =====================================================================
          WAITLIST / DEPARTMENT ONBOARDING CONVERSION
      ===================================================================== */}
      <section className="relative py-20 px-4 sm:px-6 overflow-hidden reveal-on-scroll">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[300px] rounded-full bg-[#FFE4E1]/55 blur-[95px] animate-float-slow"
        />

        <div className="relative max-w-xl mx-auto text-center space-y-5 bg-white/80 backdrop-blur-md border border-stone-200/70 rounded-[2.5rem] p-8 sm:p-12 shadow-soft">
          {/* Dark Stone Rounded-Square Icon with Coral Dot */}
          <div className="w-12 h-12 rounded-2xl bg-[#292524] mx-auto flex items-center justify-center shadow-soft">
            <span className="w-3 h-3 rounded-full bg-[#FFB7B2]" />
          </div>

          <h2 className="text-3xl sm:text-4xl font-semibold text-[#292524] tracking-[-0.025em]">
            Bring calm radiology to your clinic
          </h2>
          <p className="text-sm text-[#78716C] max-w-md mx-auto">
            Leave your institutional email for clinic PACS onboarding notes, or sign in above to
            start immediately.
          </p>

          {waitlistJoined ? (
            <div className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#E8EFE8] text-[#292524] text-sm font-medium">
              <Sparkles className="w-4 h-4 text-emerald-700" />
              <span>Added quietly. We will reach out with onboarding notes.</span>
            </div>
          ) : (
            <form
              onSubmit={handleWaitlistSubmit}
              className="flex flex-col sm:flex-row items-center gap-2.5 max-w-md mx-auto pt-2"
            >
              <input
                type="email"
                required
                value={waitlistEmail}
                onChange={(e) => setWaitlistEmail(e.target.value)}
                placeholder="doctor@hospital.org"
                className="w-full flex-1 bg-stone-50 border border-stone-200 rounded-full px-5 py-3 text-sm text-[#292524] focus:outline-none focus:bg-white focus:border-[#FFB7B2]"
              />
              <button
                type="submit"
                className="w-full sm:w-auto px-6 py-3 rounded-full bg-[#292524] text-[#FDFCF8] text-sm font-medium transition-transform duration-200 hover:scale-105 flex-shrink-0"
              >
                Request invite
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
};
