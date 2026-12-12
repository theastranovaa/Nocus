import React, { useState, useEffect } from "react";
import { SignIn, SignUp } from "@clerk/react";
import { dark } from "@clerk/themes";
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

export default function LandingPage() {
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
      color: "from-amber-500 to-orange-500",
      title: "AI Syllabus Extraction",
      desc: "Drop your syllabus PDF and let AI extract chapters, units, and learning goals into actionable checkboxes.",
    },
    {
      icon: Timer,
      color: "from-violet-500 to-purple-500",
      title: "Deep Work Focus Timers",
      desc: "Built-in customizable Pomodoro timers help eliminate distractions during revision sessions.",
    },
    {
      icon: Flame,
      color: "from-rose-500 to-pink-500",
      title: "Daily Streak Habit Engine",
      desc: "Track daily study consistency with dynamic streak visualizers and weekly momentum dots.",
    },
    {
      icon: FolderArchive,
      color: "from-indigo-500 to-blue-500",
      title: "Integrated Study Vault",
      desc: "Organize course PDFs and lecture slides in one place with fast in-app document preview.",
    },
    {
      icon: Target,
      color: "from-emerald-500 to-teal-500",
      title: "Exam Timeline & Deadlines",
      desc: "Set exam targets and automatically track overdue and pending topics so you know what to study next.",
    },
    {
      icon: ShieldCheck,
      color: "from-cyan-500 to-blue-500",
      title: "Offline-First & Private",
      desc: "Study privately in your browser, with seamless cloud sync across devices when signed in.",
    },
  ];

  const clerkAppearance = {
    baseTheme: dark,
    layout: {
      logoPlacement: "none",
      socialButtonsPlacement: "top",
      showOptionalFields: false,
    },
    variables: {
      colorPrimary: "#4F46E5",
      colorBackground: "#0E0C22",
      colorInputBackground: "#13112A",
      borderRadius: "1rem",
    },
    elements: {
      footer: "hidden",
      footerAction: "hidden",
      footerPages: "hidden",
      footerPagesLink: "hidden",
      logoBox: "hidden",
      logoImage: "hidden",
      headerSubtitle: "hidden",
    },
  } as any;

  return (
    <div className="min-h-screen bg-[#070913] text-slate-100 font-sans antialiased selection:bg-indigo-500/30 selection:text-indigo-300 relative overflow-x-hidden flex flex-col">
      {/* Subtle Background Glow */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none -z-0" aria-hidden="true">
        <div
          className="absolute top-[-8%] left-[-10%] w-[55vw] h-[55vw] max-w-[700px] max-h-[700px] rounded-full"
          style={{
            background: "radial-gradient(circle, rgba(124, 58, 237, 0.12) 0%, rgba(79, 70, 229, 0.04) 50%, transparent 70%)",
          }}
        />
        <div
          className="absolute top-[20%] right-[-10%] w-[45vw] h-[45vw] max-w-[600px] max-h-[600px] rounded-full"
          style={{
            background: "radial-gradient(circle, rgba(79, 70, 229, 0.12) 0%, rgba(147, 51, 234, 0.04) 50%, transparent 70%)",
          }}
        />
      </div>

      {/* Header */}
      <header
        className={`sticky top-0 z-50 px-4 sm:px-8 py-3.5 transition-all duration-300 ${
          isScrolled
            ? "bg-[#070913]/95 backdrop-blur-xl border-b border-indigo-500/20 shadow-lg shadow-black/40"
            : "bg-[#070913]/70 backdrop-blur-md border-b border-white/10"
        }`}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center p-0.5 shadow-md shadow-indigo-600/20 bg-white/5 border border-white/10">
              <img src="/nocus-logo.png" alt="nocus logo" className="w-full h-full object-contain" />
            </div>
            <div className="flex flex-col justify-center leading-none">
              <span className="text-[8px] font-extrabold uppercase tracking-widest text-indigo-400 font-mono mb-0.5">
                beta
              </span>
              <span className="font-sans text-lg font-black tracking-tight text-white">
                nocus
              </span>
            </div>
          </div>

          <div className="flex items-center gap-5">
            <a href="#features" className="hidden sm:inline-block text-xs font-semibold text-slate-400 hover:text-white transition-colors">
              Features
            </a>
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: MOTION_CONFIG.tapScale }}
              transition={{ duration: 0.15 }}
              onClick={scrollToAuth}
              className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-bold rounded-xl shadow-md shadow-indigo-600/30 cursor-pointer flex items-center gap-1.5"
            >
              <span>Sign In</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </motion.button>
          </div>
        </div>
      </header>

      {/* Hero Section with Embedded Login */}
      <section className="relative flex-1 flex flex-col justify-center pt-10 sm:pt-14 pb-16 sm:pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center my-auto">
          {/* Left Column */}
          <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-bold tracking-wide"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Smart Syllabus Tracker & Deep-Work Workspace</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, duration: 0.5, ease: MOTION_CONFIG.ease }}
              className="text-3xl sm:text-5xl md:text-6xl font-black text-white tracking-tight leading-[1.12]"
            >
              Master your syllabus.
              <br />
              <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-pink-400 bg-clip-text text-transparent">
                Stay consistent. Ace your exams.
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.5, ease: MOTION_CONFIG.ease }}
              className="text-sm sm:text-base text-slate-300 leading-relaxed font-medium max-w-2xl mx-auto lg:mx-0"
            >
              Nocus turns complex curriculum PDFs into structured chapter checklists, keeps you disciplined with daily streaks and Pomodoro focus timers, and organizes all your study docs in one sleek space.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.5, ease: MOTION_CONFIG.ease }}
              className="pt-1 flex justify-center lg:justify-start"
            >
              <motion.a
                href="#features"
                whileHover={{ scale: 1.03, y: MOTION_CONFIG.hoverLiftY }}
                whileTap={{ scale: MOTION_CONFIG.tapScale }}
                transition={{ duration: 0.15 }}
                className="w-full sm:w-auto px-7 py-3.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-sm font-bold rounded-2xl shadow-xl shadow-indigo-600/30 cursor-pointer flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>Explore Features</span>
                <ChevronRight className="w-4 h-4" />
              </motion.a>
            </motion.div>

            {/* Key Value Bullets */}
            <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-400 max-w-lg mx-auto lg:mx-0 text-left">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Instant PDF to chapter checklist parsing</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Pomodoro timers with audio notifications</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Daily streak momentum & exam countdown</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Offline & private study storage</span>
              </div>
            </div>
          </div>

          {/* Right Column: Embedded Login Card */}
          <div id="auth-card" className="lg:col-span-5 flex justify-center w-full">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.15, duration: 0.5, ease: MOTION_CONFIG.ease }}
              className="w-full max-w-md bg-[#0E0C22]/90 border border-white/15 rounded-3xl p-6 sm:p-7 shadow-2xl backdrop-blur-xl relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />

              <div className="text-center mb-5">
                <div className="inline-flex w-12 h-12 rounded-2xl shadow-lg shadow-indigo-600/20 mb-2 p-1 items-center justify-center bg-white/5 border border-white/10">
                  <img src="/nocus-logo.png" alt="nocus logo" className="w-full h-full object-contain" />
                </div>
                <h3 className="text-xl font-black text-white tracking-tight">Welcome to Nocus</h3>
                <p className="text-xs text-slate-400 mt-0.5">Sign in to sync your study schedule & progress</p>
              </div>

              <div className="flex items-center p-1 bg-white/5 border border-white/10 rounded-2xl mb-5 w-full shadow-inner">
                <button
                  type="button"
                  onClick={() => setAuthMode("sign-in")}
                  className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer select-none text-center ${
                    authMode === "sign-in"
                      ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/30"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode("sign-up")}
                  className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer select-none text-center ${
                    authMode === "sign-up"
                      ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/30"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Create Account
                </button>
              </div>

              <div className="w-full flex justify-center">
                {authMode === "sign-in" ? (
                  <SignIn routing="hash" appearance={clerkAppearance} />
                ) : (
                  <SignUp routing="hash" appearance={clerkAppearance} />
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-16 sm:py-24 px-4 sm:px-6 bg-white/[0.02] border-t border-white/10">
        <div className="max-w-6xl mx-auto space-y-10">
          <Reveal>
            <div className="text-center max-w-2xl mx-auto space-y-2.5">
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-indigo-400 font-mono">
                CORE FEATURES
              </span>
              <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
                Everything you need to stay focused
              </h2>
            </div>
          </Reveal>

          <StaggerGroup className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((f, idx) => {
              const Icon = f.icon;
              return (
                <StaggerItem key={idx}>
                  <motion.div
                    whileHover={{ y: MOTION_CONFIG.hoverLiftY }}
                    whileTap={{ scale: MOTION_CONFIG.tapScale }}
                    transition={{ duration: 0.2 }}
                    className="p-6 bg-white/5 border border-white/10 rounded-2xl hover:border-indigo-500/40 hover:bg-white/[0.07] transition-colors space-y-3 group cursor-default h-full"
                  >
                    <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${f.color} flex items-center justify-center text-white shadow-md group-hover:scale-110 transition-transform`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-bold text-white">{f.title}</h3>
                    <p className="text-xs text-slate-400 leading-relaxed font-medium">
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
      <footer className="border-t border-white/10 bg-[#05060D] py-6 px-4 sm:px-8 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-slate-300 font-bold">
            <img src="/nocus-logo.png" alt="nocus logo" className="w-5 h-5 object-contain" />
            <span>nocus</span>
          </div>
          <span>© {new Date().getFullYear()} Nocus. All rights reserved.</span>
        </div>
      </footer>
    </div>
  );
}
