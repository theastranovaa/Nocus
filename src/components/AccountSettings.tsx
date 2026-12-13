import React, { useState, useRef } from "react";
import {
  Shield,
  Download,
  Upload,
  Trash2,
  Check,
  AlertTriangle,
  Sun,
  Moon,
  Camera,
  Bell,
  LogOut,
  Pencil,
  Info,
  X,
} from "lucide-react";
import { Syllabus } from "../types";

interface AccountSettingsProps {
  user: any;
  syllabuses: Syllabus[];
  onBack: () => void;
  onLogout: () => void;
  onResetAllData: () => void;
  onImportData: (data: Syllabus[]) => void;
  guestName?: string;
  weeklyTarget: number;
  onUpdateWeeklyTarget: (target: number) => void;
  primaryColor: string;
  onUpdatePrimaryColor: (color: string) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  customAvatar: string;
  onUpdateCustomAvatar: (avatar: string) => void;
  onTriggerCloudBackup?: () => Promise<void>;
  themeStyle?: "default" | "terracotta";
  onUpdateThemeStyle?: (style: "default" | "terracotta") => void;
}

export default function AccountSettings({
  user,
  syllabuses,
  onLogout,
  onResetAllData,
  onImportData,
  guestName = "Scholar",
  darkMode,
  onToggleDarkMode,
  customAvatar,
  onUpdateCustomAvatar,
}: AccountSettingsProps) {
  const [activeTab, setActiveTab] = useState<"general" | "about">("general");
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showPrivacyInfo, setShowPrivacyInfo] = useState(false);

  const [isEditingName, setIsEditingName] = useState(false);
  const [displayName, setDisplayName] = useState(
    user?.displayName || user?.fullName || guestName
  );
  const [tempName, setTempName] = useState(displayName);

  const [remindersActive, setRemindersActive] = useState(() => {
    const stored = localStorage.getItem("app_pref_reminders");
    return stored === null ? true : stored === "true";
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const triggerSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 3000);
  };

  const triggerError = (msg: string) => {
    setErrorMsg(msg);
    setTimeout(() => setErrorMsg(null), 3000);
  };

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      triggerError("Image must be smaller than 3MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      if (base64) {
        onUpdateCustomAvatar(base64);
        triggerSuccess("Profile photo updated!");
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleExportData = () => {
    try {
      const dataStr =
        "data:text/json;charset=utf-8," +
        encodeURIComponent(JSON.stringify(syllabuses, null, 2));
      const downloadAnchor = document.createElement("a");
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute(
        "download",
        `nocus-backup-${new Date().toISOString().split("T")[0]}.json`
      );
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      triggerSuccess("Syllabus backup downloaded!");
    } catch {
      triggerError("Export failed.");
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (
          Array.isArray(parsed) &&
          parsed.every((s) => s?.id && s?.subjectName && s?.units)
        ) {
          onImportData(parsed);
          triggerSuccess(
            `Imported ${parsed.length} ${parsed.length === 1 ? "subject" : "subjects"}!`
          );
        } else {
          triggerError("Invalid syllabus backup file.");
        }
      } catch {
        triggerError("Failed to parse backup JSON.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const saveName = () => {
    if (tempName.trim()) {
      setDisplayName(tempName.trim());
      setIsEditingName(false);
      triggerSuccess("Profile name updated!");
    } else {
      triggerError("Name cannot be empty.");
    }
  };

  const toggleReminders = () => {
    const val = !remindersActive;
    setRemindersActive(val);
    localStorage.setItem("app_pref_reminders", String(val));
    triggerSuccess(`Study reminders turned ${val ? "ON" : "OFF"}`);
  };

  const glassCardStyle: React.CSSProperties = {
    background: "rgba(18, 18, 22, 0.55)",
    backdropFilter: "blur(32px) saturate(140%)",
    WebkitBackdropFilter: "blur(32px) saturate(140%)",
    border: "1px solid rgba(255, 255, 255, 0.1)",
    boxShadow: "0 20px 40px rgba(0, 0, 0, 0.45)",
  };

  return (
    <div className="w-full max-w-[820px] mx-auto space-y-6 pb-8">
      {/* Top Header + Horizontal Pill-Tab Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight">Settings</h1>
          <p className="text-xs text-white/[0.58] mt-0.5">
            Manage your profile, workspace preferences, and local data
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-full bg-white/[0.04] border border-white/[0.1] self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab("general")}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
              activeTab === "general"
                ? "bg-[rgba(229,193,123,0.16)] text-[#E5C17B] border border-[rgba(229,193,123,0.35)]"
                : "text-white/[0.58] hover:text-white border border-transparent"
            }`}
          >
            General
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("about")}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
              activeTab === "about"
                ? "bg-[rgba(229,193,123,0.16)] text-[#E5C17B] border border-[rgba(229,193,123,0.35)]"
                : "text-white/[0.58] hover:text-white border border-transparent"
            }`}
          >
            About App
          </button>
        </div>
      </div>

      {/* Inline Status Toast */}
      {(successMsg || errorMsg) && (
        <div
          className="px-4 py-3 rounded-2xl text-xs font-semibold flex items-center gap-2.5"
          style={{
            background: "rgba(18, 18, 22, 0.85)",
            backdropFilter: "blur(24px)",
            border: successMsg
              ? "1px solid rgba(229, 193, 123, 0.35)"
              : "1px solid rgba(248, 113, 113, 0.35)",
            color: successMsg ? "#E5C17B" : "#F87171",
          }}
        >
          {successMsg ? (
            <Check className="w-4 h-4 shrink-0" style={{ color: "#E5C17B" }} />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" style={{ color: "#F87171" }} />
          )}
          <span>{successMsg || errorMsg}</span>
        </div>
      )}

      {activeTab === "general" ? (
        <div className="space-y-6">
          {/* Profile Header Card */}
          <div
            className="rounded-3xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5"
            style={{
              background: "rgba(18, 18, 22, 0.58)",
              backdropFilter: "blur(32px) saturate(140%)",
              WebkitBackdropFilter: "blur(32px) saturate(140%)",
              border: "1px solid rgba(255, 255, 255, 0.12)",
              borderTopColor: "rgba(229, 193, 123, 0.28)",
              boxShadow: "0 20px 40px rgba(0, 0, 0, 0.5)",
            }}
          >
            <div className="flex items-center gap-4 min-w-0">
              <div className="relative shrink-0">
                <div className="w-[72px] h-[72px] rounded-full overflow-hidden border-2 border-[#E5C17B]/70 bg-white/[0.06] flex items-center justify-center">
                  {customAvatar ? (
                    <img
                      src={customAvatar}
                      alt="Profile avatar"
                      className="w-full h-full object-cover"
                    />
                  ) : user?.user_metadata?.avatar_url ? (
                    <img
                      src={user.user_metadata.avatar_url}
                      alt="Profile avatar"
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span
                      className="text-2xl font-black"
                      style={{ color: "#E5C17B" }}
                    >
                      {displayName.charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
              </div>

              <div className="min-w-0">
                {isEditingName ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={tempName}
                      onChange={(e) => setTempName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") saveName();
                        if (e.key === "Escape") setIsEditingName(false);
                      }}
                      className="px-3 py-1.5 text-sm font-bold rounded-full bg-white/[0.09] border border-white/[0.16] text-white focus:outline-hidden w-48"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={saveName}
                      className="p-1.5 rounded-full bg-[rgba(229,193,123,0.18)] text-[#E5C17B] cursor-pointer"
                      title="Save"
                    >
                      <Check className="w-3.5 h-3.5" style={{ color: "#E5C17B" }} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTempName(displayName);
                        setIsEditingName(false);
                      }}
                      className="p-1.5 rounded-full bg-white/[0.06] text-white/60 cursor-pointer"
                      title="Cancel"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-extrabold text-white truncate">
                      {displayName}
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        setTempName(displayName);
                        setIsEditingName(true);
                      }}
                      className="p-1 rounded-full text-white/50 hover:text-[#E5C17B] hover:bg-white/[0.06] transition-colors cursor-pointer"
                      title="Edit Name"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
                <p className="text-xs text-white/[0.58] mt-0.5">
                  Active Scholar • Student Account
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                className="px-4 py-2 rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.15] text-white text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Upload Photo</span>
              </button>

              <button
                type="button"
                onClick={onLogout}
                className="px-4 py-2 rounded-full bg-white/[0.04] hover:bg-[rgba(248,113,113,0.12)] border border-[rgba(248,113,113,0.25)] text-[#F87171] text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" style={{ color: "#F87171" }} />
                <span>Sign Out</span>
              </button>
            </div>
          </div>

          {/* Preferences Card */}
          <div className="rounded-3xl overflow-hidden divide-y divide-white/[0.08]" style={glassCardStyle}>
            {/* Appearance / Dark Mode */}
            <div className="p-5 sm:px-6 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-white/[0.05] border border-[rgba(229,193,123,0.25)] flex items-center justify-center shrink-0">
                  {darkMode ? (
                    <Moon className="w-4.5 h-4.5" style={{ color: "#E5C17B" }} />
                  ) : (
                    <Sun className="w-4.5 h-4.5" style={{ color: "#E5C17B" }} />
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-white">Appearance</h3>
                  <p className="text-xs text-white/[0.58] mt-0.5">
                    Obsidian liquid-glass intensity & dark canvas mode
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onToggleDarkMode}
                role="switch"
                aria-checked={darkMode}
                className={`relative w-12 h-6.5 rounded-full transition-all cursor-pointer shrink-0 border ${
                  darkMode
                    ? "bg-[#E5C17B] border-[#F3D59B]"
                    : "bg-white/[0.12] border-white/[0.18]"
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full transition-transform duration-200 ${
                    darkMode
                      ? "translate-x-6 bg-[#0A0A0C]"
                      : "translate-x-0.5 bg-white"
                  }`}
                />
              </button>
            </div>

            {/* Notifications */}
            <div className="p-5 sm:px-6 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-white/[0.05] border border-[rgba(229,193,123,0.25)] flex items-center justify-center shrink-0">
                  <Bell className="w-4.5 h-4.5" style={{ color: "#E5C17B" }} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-white">Notifications</h3>
                  <p className="text-xs text-white/[0.58] mt-0.5">
                    Daily study reminders and Pomodoro session alerts
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={toggleReminders}
                role="switch"
                aria-checked={remindersActive}
                className={`relative w-12 h-6.5 rounded-full transition-all cursor-pointer shrink-0 border ${
                  remindersActive
                    ? "bg-[#E5C17B] border-[#F3D59B]"
                    : "bg-white/[0.12] border-white/[0.18]"
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full transition-transform duration-200 ${
                    remindersActive
                      ? "translate-x-6 bg-[#0A0A0C]"
                      : "translate-x-0.5 bg-white"
                  }`}
                />
              </button>
            </div>

            {/* Privacy & Local Storage */}
            <div className="p-5 sm:px-6 space-y-3">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-white/[0.05] border border-[rgba(229,193,123,0.25)] flex items-center justify-center shrink-0">
                    <Shield className="w-4.5 h-4.5" style={{ color: "#E5C17B" }} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-white">
                      Privacy & Local Storage
                    </h3>
                    <p className="text-xs text-white/[0.58] mt-0.5">
                      All syllabuses, notes, and progress are stored locally on your device.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowPrivacyInfo(!showPrivacyInfo)}
                  className="text-xs font-bold text-[#E5C17B] hover:underline shrink-0 cursor-pointer"
                >
                  {showPrivacyInfo ? "Hide" : "Learn More"}
                </button>
              </div>

              {showPrivacyInfo && (
                <div className="ml-13.5 p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.08] text-xs text-white/[0.65] leading-relaxed">
                  Nocus saves your checklists, study notes, and preferences directly in your browser's local storage for instant offline access. You can export or clear your data anytime below.
                </div>
              )}
            </div>
          </div>

          {/* Data & Backup Card */}
          <div
            className="rounded-3xl p-5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            style={glassCardStyle}
          >
            <div>
              <h3 className="text-sm font-bold text-white">Backup & Data</h3>
              <p className="text-xs text-white/[0.58] mt-0.5">
                Export or restore your syllabuses as JSON ({syllabuses.length}{" "}
                {syllabuses.length === 1 ? "subject" : "subjects"})
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={handleExportData}
                className="px-3.5 py-2 rounded-full bg-white/[0.07] hover:bg-white/[0.12] border border-white/[0.12] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3.5 py-2 rounded-full bg-white/[0.07] hover:bg-white/[0.12] border border-white/[0.12] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Import</span>
              </button>
              <button
                type="button"
                onClick={onResetAllData}
                className="px-3.5 py-2 rounded-full bg-white/[0.04] hover:bg-[rgba(248,113,113,0.12)] border border-[rgba(248,113,113,0.25)] text-[#F87171] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" style={{ color: "#F87171" }} />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* About App Tab */
        <div className="rounded-3xl p-6 sm:p-8 space-y-5" style={glassCardStyle}>
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white/[0.05] border border-[rgba(229,193,123,0.28)] p-2 flex items-center justify-center shrink-0">
              <img
                src="/nocus-logo.png"
                alt="nocus logo"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black text-white">nocus</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[rgba(229,193,123,0.16)] text-[#E5C17B] border border-[rgba(229,193,123,0.3)] font-mono">
                  beta
                </span>
              </div>
              <p className="text-xs text-white/[0.58] mt-0.5">
                Distraction-free syllabus tracker, study notes, and focus workspace
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-white/[0.08] grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.08] space-y-1">
              <div className="flex items-center gap-2 text-white font-bold">
                <Info className="w-4 h-4" style={{ color: "#E5C17B" }} />
                <span>Offline-First Design</span>
              </div>
              <p className="text-white/[0.58] leading-relaxed">
                Your study progress, timers, and notes work locally in your browser without interruptions.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.08] space-y-1">
              <div className="flex items-center gap-2 text-white font-bold">
                <Shield className="w-4 h-4" style={{ color: "#E5C17B" }} />
                <span>Private Workspace</span>
              </div>
              <p className="text-white/[0.58] leading-relaxed">
                Zero ad tracking. Export your complete syllabus backup anytime in JSON format.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
