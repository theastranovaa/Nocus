import React, { useState } from "react";
import { motion } from "motion/react";
import BetterAuthForm from "./BetterAuthForm";

interface AuthViewProps {
  onShowLanding?: () => void;
  onEnterApp?: () => void;
  primaryColor?: string;
}

export default function AuthView({ onShowLanding }: AuthViewProps) {
  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-in");

  return (
    <div className="min-h-screen bg-transparent text-white flex flex-col justify-center items-center p-4 sm:p-6 md:p-8 overflow-hidden relative font-sans">
      <div className="w-full max-w-md relative z-10 flex flex-col items-center">
        <div className="text-center mb-6">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="inline-flex w-16 h-16 rounded-2xl mb-3 p-1.5 items-center justify-center bg-[rgba(229,193,123,0.10)] border border-[rgba(229,193,123,0.22)]"
          >
            <img src="/nocus-logo.png" alt="nocus logo" className="w-full h-full object-contain" />
          </motion.div>
          <div className="flex flex-col items-center leading-none">
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#E5C17B] font-mono mb-1">
              beta
            </span>
            <motion.h1
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.1, duration: 0.5 }}
              className="text-4xl font-black tracking-tight text-white font-sans leading-none"
            >
              nocus
            </motion.h1>
          </div>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="flex items-center p-1 bg-white/[0.05] border border-white/[0.12] rounded-full mb-5 w-full max-w-xs">
          <button
            type="button"
            onClick={() => setMode("sign-in")}
            className={`flex-1 py-2 text-xs font-bold rounded-full transition-all cursor-pointer select-none text-center ${
              mode === "sign-in"
                ? "bg-gradient-to-r from-[#F3D59B] to-[#D4A857] text-[#0A0A0C]"
                : "text-white/[0.6] hover:text-white"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode("sign-up")}
            className={`flex-1 py-2 text-xs font-bold rounded-full transition-all cursor-pointer select-none text-center ${
              mode === "sign-up"
                ? "bg-gradient-to-r from-[#F3D59B] to-[#D4A857] text-[#0A0A0C]"
                : "text-white/[0.6] hover:text-white"
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Better Auth Sign In / Sign Up Card */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className="w-full liquid-glass rounded-3xl p-6"
        >
          <BetterAuthForm mode={mode} />
        </motion.div>

        {onShowLanding && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="flex flex-col items-center gap-2.5 mt-6"
          >
            <button
              onClick={onShowLanding}
              className="text-xs font-medium text-white/[0.58] hover:text-[#E5C17B] transition-colors cursor-pointer hover:underline select-none"
            >
              View App Overview & Features
            </button>
          </motion.div>
        )}
      </div>
    </div>
  );
}
