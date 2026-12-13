import React, { useState } from "react";
import { ArrowRight, Loader2, Mail, Lock, User } from "lucide-react";
import { authClient } from "../lib/auth-client";

interface BetterAuthFormProps {
  mode: "sign-in" | "sign-up";
  onSuccess?: () => void;
}

export default function BetterAuthForm({ mode, onSuccess }: BetterAuthFormProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      const res = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/",
      });
      if (res?.error) {
        setError(res.error.message || "Google sign-in failed.");
      }
    } catch (err: any) {
      setError(err?.message || "Google sign-in failed.");
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Please enter both email and password.");
      return;
    }
    if (mode === "sign-up" && password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setError(null);
    setLoading(true);
    try {
      if (mode === "sign-in") {
        const res = await authClient.signIn.email({
          email: email.trim(),
          password,
        });
        if (res.error) {
          setError(res.error.message || "Invalid email or password.");
          return;
        }
      } else {
        const res = await authClient.signUp.email({
          name: name.trim() || email.split("@")[0] || "Scholar",
          email: email.trim(),
          password,
        });
        if (res.error) {
          setError(res.error.message || "Could not create account.");
          return;
        }
      }
      onSuccess?.();
    } catch (err: any) {
      setError(err?.message || "Authentication failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full space-y-3.5">
      {error && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-medium">
          {error}
        </div>
      )}

      <button
        type="button"
        onClick={handleGoogleSignIn}
        disabled={googleLoading || loading}
        className="w-full py-2.5 px-4 bg-[#13112A] hover:bg-[#1B1748] border border-white/15 rounded-xl text-xs font-bold text-white transition-colors cursor-pointer flex items-center justify-center gap-2.5 disabled:opacity-60"
      >
        {googleLoading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <span>Continue with Google</span>
        )}
      </button>

      <div className="flex items-center gap-3 my-1">
        <div className="flex-1 h-px bg-white/10" />
        <span className="text-[11px] font-medium text-slate-500">or</span>
        <div className="flex-1 h-px bg-white/10" />
      </div>

      {mode === "sign-up" && (
        <div className="space-y-1.5 text-left">
          <label className="text-[11px] font-bold text-slate-300 block">Full Name</label>
          <div className="relative">
            <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Aarav Sharma"
              className="w-full pl-10 pr-4 py-2.5 bg-[#13112A] border border-white/10 focus:border-indigo-500 rounded-xl text-sm text-white placeholder:text-slate-500 outline-none transition-colors"
            />
          </div>
        </div>
      )}

      <div className="space-y-1.5 text-left">
        <label className="text-[11px] font-bold text-slate-300 block">Email address</label>
        <div className="relative">
          <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="student@university.edu"
            className="w-full pl-10 pr-4 py-2.5 bg-[#13112A] border border-white/10 focus:border-indigo-500 rounded-xl text-sm text-white placeholder:text-slate-500 outline-none transition-colors"
          />
        </div>
      </div>

      <div className="space-y-1.5 text-left">
        <label className="text-[11px] font-bold text-slate-300 block">Password</label>
        <div className="relative">
          <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full pl-10 pr-4 py-2.5 bg-[#13112A] border border-white/10 focus:border-indigo-500 rounded-xl text-sm text-white placeholder:text-slate-500 outline-none transition-colors"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full py-3 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 disabled:opacity-60 text-white text-xs font-bold rounded-xl shadow-lg shadow-indigo-600/30 transition-all cursor-pointer flex items-center justify-center gap-2 mt-2"
      >
        {loading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <>
            <span>{mode === "sign-in" ? "Sign In" : "Create Account"}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </>
        )}
      </button>
    </form>
  );
}
