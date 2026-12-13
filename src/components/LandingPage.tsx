import React, { useState, useEffect } from "react";
import { motion, useScroll } from "motion/react";
import {
  Sparkles,
  Timer,
  Flame,
  FolderArchive,
  Target,
  ShieldCheck,
  ArrowRight,
  ChevronRight,
  CheckCircle2,
} from "lucide-react";
import { Reveal, StaggerGroup, StaggerItem, MOTION_CONFIG } from "./motion";
import BetterAuthForm from "./BetterAuthForm";

interface LandingPageProps {
  onEnterGuest?: () => void;
}

export default function LandingPage({ onEnterGuest }: LandingPageProps) {
  const [authMode, setAuthMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [isScrolled, setIsScrolled] = useState(false);

  const { scrollY } = useScroll();
  useEffect(() => {
    return scrollY.on("change", (latest) => {
      setIsScrolled(latest > 20);
    });
  }, [scrollY]);

  const scrollToAuth = () => {
    const el = document.getElementById("auth-card");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const features = [
    {
      icon: Sparkles,
      title: "AI Syllabus Extraction",
      desc: "Drop your syllabus PDF and let AI extract chapters, units, and learning goals into actionable checkboxes.",
    },
    {
      icon: Timer,
      title: "Deep Work Focus Timers",
      desc: "Built-in customizable Pomodoro timers help eliminate distractions during revision sessions.",
    },
    {
      icon: Flame,
      title: "Daily Streak Habit Engine",
      desc: "Track daily study consistency with dynamic streak visualizers and weekly momentum dots.",
    },
    {
      icon: FolderArchive,
      title: "Integrated Study Vault",
      desc: "Organize course PDFs and lecture slides in one place with fast in-app document preview.",
    },
    {
      icon: Target,
      title: "Exam Timeline & Deadlines",
      desc: "Set exam targets and automatically track overdue and pending topics so you know what to study next.",
    },
    {
      icon: ShieldCheck,
      title: "Offline-First & Private",
      desc: "Study privately in your browser, with seamless cloud sync across devices when signed in.",
    },
  ];

  return (
    <div className="min-h-screen bg-transparent text-white font-sans antialiased selection:bg-white/20 selection:text-white relative overflow-x-hidden flex flex-col p-2 sm:p-4">
      {/* Frameless Luxury Liquid-Glass Desktop Container */}
      <div className="flex-1 flex flex-col max-w-7xl w-full mx-auto rounded-3xl border border-white/[0.14] border-t-[rgba(243,213,155,0.28)] bg-[rgba(16,16,20,0.45)] backdrop-blur-[32px] shadow-[0_20px_40px_rgba(0,0,0,0.6)] overflow-hidden">
        {/* Header */}
        <header
          className={`sticky top-0 z-50 px-5 sm:px-8 py-3.5 transition-all duration-300 ${
            isScrolled
              ? "bg-[rgba(10,10,12,0.78)] backdrop-blur-2xl border-b border-white/[0.14]"
              : "bg-transparent border-b border-white/[0.08]"
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl flex items-center justify-center p-0.5 bg-white/[0.06] border border-white/[0.12]">
                <img src="/nocus-logo.png" alt="nocus logo" className="w-full h-full object-contain" />
              </div>
              <div className="flex flex-col justify-center leading-none">
                <span className="text-[8px] font-bold uppercase tracking-widest text-[#E5C17B] font-mono mb-0.5">
                  beta
                </span>
                <span className="font-sans text-lg font-extrabold tracking-tight text-white">
                  nocus
                </span>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <a
                href="#features"
                className="hidden sm:inline-block text-xs font-medium text-white/[0.58] hover:text-[#E5C17B] transition-colors"
              >
                Features
              </a>
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: MOTION_CONFIG.tapScale }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                onClick={onEnterGuest || scrollToAuth}
                className="pl-4 pr-1.5 py-1.5 bg-white/[0.08] hover:bg-[rgba(229,193,123,0.16)] border border-white/[0.14] hover:border-[rgba(229,193,123,0.35)] text-white text-xs font-semibold rounded-full cursor-pointer flex items-center gap-2.5 transition-all"
              >
                <span>{onEnterGuest ? "Open Workspace" : "Sign In"}</span>
                <span className="rave-circle-btn !w-7 !h-7">
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </motion.button>
            </div>
          </div>
        </header>

        {/* Hero Section */}
        <section className="relative flex-1 flex flex-col justify-center pt-10 sm:pt-14 pb-16 sm:pb-20 px-5 sm:px-8 lg:px-10 w-full">
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center my-auto">
            {/* Left Column */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08, duration: 0.45, ease: MOTION_CONFIG.ease }}
                className="text-3xl sm:text-5xl md:text-6xl font-black text-white tracking-tight leading-[1.12]"
              >
                Master your syllabus.
                <br />
                <span className="text-[#E5C17B]">
                  Stay consistent. Ace your exams.
                </span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.16, duration: 0.45, ease: MOTION_CONFIG.ease }}
                className="text-sm sm:text-base text-white/[0.58] leading-relaxed font-normal max-w-2xl mx-auto lg:mx-0"
              >
                Nocus turns complex curriculum PDFs into structured chapter checklists, keeps you disciplined with daily streaks and Pomodoro focus timers, and organizes all your study docs in one sleek space.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.24, duration: 0.45, ease: MOTION_CONFIG.ease }}
                className="pt-1 flex justify-center lg:justify-start"
              >
                <motion.a
                  href="#features"
                  whileHover={{ scale: 1.03, y: MOTION_CONFIG.hoverLiftY }}
                  whileTap={{ scale: MOTION_CONFIG.tapScale }}
                  transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-[#F3D59B] to-[#E5C17B] text-[#0A0A0C] hover:brightness-105 text-sm font-bold rounded-full cursor-pointer flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(229,193,123,0.28)] transition-all"
                >
                  <span>Explore Features</span>
                  <ChevronRight className="w-4 h-4" style={{ color: "#0A0A0C" }} />
                </motion.a>
              </motion.div>

              {/* Key Value Bullets */}
              <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-white/[0.58] max-w-lg mx-auto lg:mx-0 text-left">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: "#E5C17B" }} />
                  <span>Instant PDF to chapter checklist parsing</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: "#E5C17B" }} />
                  <span>Pomodoro timers with audio notifications</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: "#E5C17B" }} />
                  <span>Daily streak momentum & exam countdown</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: "#E5C17B" }} />
                  <span>Offline & private study storage</span>
                </div>
              </div>
            </div>

            {/* Right Column: Better Auth & Guest Workspace Card */}
            <div id="auth-card" className="lg:col-span-5 flex justify-center w-full">
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.15, duration: 0.45, ease: MOTION_CONFIG.ease }}
                className="w-full max-w-md liquid-glass rounded-3xl p-7 relative overflow-hidden"
              >
                <div className="text-center mb-5">
                  <div className="inline-flex w-12 h-12 rounded-2xl mb-3 p-1.5 items-center justify-center bg-[rgba(229,193,123,0.10)] border border-[rgba(229,193,123,0.22)]">
                    <img src="/nocus-logo.png" alt="nocus logo" className="w-full h-full object-contain" />
                  </div>
                  <h3 className="text-xl font-bold text-white tracking-tight">Welcome to Nocus</h3>
                  <p className="text-xs text-white/[0.58] mt-1">
                    Sign in to sync your study schedule & progress
                  </p>
                </div>

                {/* Mode Switcher Tabs */}
                <div className="flex items-center p-1 bg-white/[0.05] border border-white/[0.12] rounded-full mb-5 w-full">
                  <button
                    type="button"
                    onClick={() => setAuthMode("sign-in")}
                    className={`flex-1 py-2 text-xs font-bold rounded-full transition-all cursor-pointer select-none text-center ${
                      authMode === "sign-in"
                        ? "bg-gradient-to-r from-[#F3D59B] to-[#D4A857] text-[#0A0A0C]"
                        : "text-white/[0.6] hover:text-white"
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthMode("sign-up")}
                    className={`flex-1 py-2 text-xs font-bold rounded-full transition-all cursor-pointer select-none text-center ${
                      authMode === "sign-up"
                        ? "bg-gradient-to-r from-[#F3D59B] to-[#D4A857] text-[#0A0A0C]"
                        : "text-white/[0.6] hover:text-white"
                    }`}
                  >
                    Create Account
                  </button>
                </div>

                <BetterAuthForm mode={authMode} />

                {onEnterGuest && (
                  <button
                    type="button"
                    onClick={onEnterGuest}
                    className="w-full mt-4 py-2.5 px-4 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.12] text-white/80 hover:text-white text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    <span>Continue as Guest</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </motion.div>
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section id="features" className="py-16 sm:py-20 px-5 sm:px-8 lg:px-10 border-t border-white/[0.08]">
          <div className="space-y-10">
            <Reveal>
              <div className="text-center max-w-2xl mx-auto space-y-2">
                <span className="text-[10px] font-semibold uppercase tracking-widest text-[#E5C17B] font-mono">
                  CORE FEATURES
                </span>
                <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
                  Everything you need to stay focused
                </h2>
              </div>
            </Reveal>

            <StaggerGroup className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {features.map((f, idx) => {
                const Icon = f.icon;
                return (
                  <StaggerItem key={idx}>
                    <motion.div
                      whileHover={{ y: -3 }}
                      whileTap={{ scale: MOTION_CONFIG.tapScale }}
                      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                      className="relative overflow-hidden p-6 rounded-[18px] space-y-3 group cursor-default h-full border border-white/[0.11] border-t-[rgba(229,193,123,0.28)] hover:border-[rgba(229,193,123,0.42)] transition-all duration-250"
                      style={{
                        background: "rgba(18, 18, 22, 0.56)",
                        backdropFilter: "blur(32px) saturate(150%)",
                        WebkitBackdropFilter: "blur(32px) saturate(150%)",
                        boxShadow: "0 20px 44px rgba(0, 0, 0, 0.65)",
                      }}
                    >
                      {/* Top-left radial gold ambient sheen on hover */}
                      <div
                        className="absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                        style={{
                          background: "radial-gradient(circle at top left, rgba(229, 193, 123, 0.08), transparent 65%)",
                        }}
                      />
                      <div
                        className="relative z-10 w-10 h-10 rounded-[11px] flex items-center justify-center transition-transform duration-200 group-hover:scale-105"
                        style={{
                          background: "rgba(229, 193, 123, 0.1)",
                          border: "1px solid rgba(229, 193, 123, 0.26)",
                        }}
                      >
                        <Icon className="w-5 h-5" style={{ color: "#E5C17B" }} />
                      </div>
                      <h3 className="relative z-10 text-base font-bold text-white">{f.title}</h3>
                      <p className="relative z-10 text-xs text-white/60 leading-relaxed font-normal">
                        {f.desc}
                      </p>
                    </motion.div>
                  </StaggerItem>
                );
              })}
            </StaggerGroup>
          </div>
        </section>

        {/* Minimal Footer */}
        <footer className="border-t border-white/[0.08] py-5 px-5 sm:px-8 text-xs text-white/[0.58]">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-white font-bold">
              <img src="/nocus-logo.png" alt="nocus logo" className="w-5 h-5 object-contain" />
              <span>nocus</span>
            </div>
            <span>© {new Date().getFullYear()} Nocus. All rights reserved.</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
