import React from "react";
import { motion } from "motion/react";

interface AuthViewProps {
  onShowLanding?: () => void;
  onEnterApp?: () => void;
  primaryColor?: string;
}

export default function AuthView({ onShowLanding, onEnterApp }: AuthViewProps) {
  return (
    <div className="min-h-screen bg-[#070913] text-slate-100 flex flex-col justify-center items-center p-4 sm:p-6 md:p-8 overflow-hidden relative font-sans">
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-violet-600/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-600/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="w-full max-w-md relative z-10 flex flex-col items-center">
        <div className="text-center mb-6">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="inline-flex w-16 h-16 rounded-2xl shadow-xl shadow-primary-app/20 mb-3 p-1 items-center justify-center bg-white/5 backdrop-blur-md border border-white/10"
          >
            <img src="/nocus-logo.png" alt="nocus logo" className="w-full h-full object-contain" />
          </motion.div>
          <div className="flex flex-col items-center leading-none">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-violet-400 font-mono mb-1">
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

        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className="w-full bg-[#0E0C22]/90 border border-white/15 rounded-3xl p-6 text-center space-y-4 shadow-2xl"
        >
          <p className="text-xs text-slate-400">
            Authentication (Better Auth) will be integrated soon.
          </p>
          {onEnterApp && (
            <button
              type="button"
              onClick={onEnterApp}
              className="w-full py-3 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-bold rounded-xl shadow-md shadow-indigo-600/30 cursor-pointer"
            >
              Continue to Workspace
            </button>
          )}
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
              className="text-xs font-semibold text-indigo-400/80 hover:text-indigo-300 transition-colors cursor-pointer hover:underline select-none"
            >
              View App Overview & Features
            </button>
          </motion.div>
        )}
      </div>
    </div>
  );
}
