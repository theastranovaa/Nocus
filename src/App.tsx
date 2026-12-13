import React, { useState, useEffect } from "react";
import { authClient } from "./lib/auth-client";
import { 
  loadUserSyllabusesFromTurso, 
  syncSyllabusToTurso, 
  deleteSyllabusFromTurso,
  setAuthTokenGetter
} from "./lib/turso";
import { AnimatePresence, motion } from "motion/react";
import {
  BookOpen,
  LogOut,
  Moon,
  Sun,
  RotateCcw,
  CheckCircle2,
  User,
  GraduationCap,
  Calendar,
  CloudLightning,
  Trash2,
  Plus,
  AlertCircle,
  FileText,
  ListTodo,
  Settings,
  Timer,
  LayoutDashboard,
  Star,
  HelpCircle,
  Bookmark,
  Menu,
  Bell,
  X,
  ChevronRight,
  ChevronDown,
  Flame,
  LineChart,
  Lock,
  Activity,
  History,
  Clock,
  LogIn,
  Camera,
  Upload,
  Sparkles,
  RefreshCw,
  Check,
  Loader2,
  FolderArchive
} from "lucide-react";

import { Syllabus, Unit, Topic, KeepNote, AppNotification, SyllabusUploadState, ImageUpload, PreviewSyllabusData } from "./types";
import SyllabusUpload from "./components/SyllabusUpload";
import ProgressStats from "./components/ProgressStats";
import SyllabusChecklist from "./components/SyllabusChecklist";
import ProgressCharts from "./components/ProgressCharts";
import KeepNotes from "./components/KeepNotes";
import AccountSettings from "./components/AccountSettings";
import AuthView from "./components/AuthView";
import LandingPage from "./components/LandingPage";

// New modular view components
import DashboardView from "./components/DashboardView";
import StudyCalendar from "./components/StudyCalendar";
import BookmarksView from "./components/BookmarksView";
import HelpSupportView from "./components/HelpSupportView";
import VaultView from "./components/VaultView";
import UniversalSearch from "./components/UniversalSearch";

export default function App() {
  const { data: sessionData, isPending: sessionPending } = authClient.useSession() as {
    data: { user?: any; session?: { token?: string } } | null;
    isPending: boolean;
  };
  const sessionUser = sessionData?.user ?? null;
  const sessionToken = sessionData?.session?.token ?? null;
  const [authTimedOut, setAuthTimedOut] = useState(false);
  const [guestMode, setGuestMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem("nocus_guest_mode") === "1";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    setAuthTokenGetter(async () => sessionToken);
  }, [sessionToken]);

  useEffect(() => {
    // Release loading screen after 1.2s max if session check is still connecting
    const timer = setTimeout(() => {
      setAuthTimedOut(true);
    }, 1200);
    return () => clearTimeout(timer);
  }, []);

  const authLoading = sessionPending && !authTimedOut;

  const user = sessionUser
    ? {
        ...sessionUser,
        id: sessionUser.id,
        email: sessionUser.email || "",
        displayName: sessionUser.name || sessionUser.email?.split("@")[0] || "Scholar",
        fullName: sessionUser.name || "Scholar",
        createdAt: sessionUser.createdAt
          ? new Date(sessionUser.createdAt).toLocaleDateString("en-US", {
              year: "numeric",
              month: "short",
              day: "numeric",
            })
          : "Active Semester",
        user_metadata: {
          full_name: sessionUser.name || "Scholar",
          avatar_url: sessionUser.image || "",
        },
      }
    : null;
  const [syllabuses, setSyllabuses] = useState<Syllabus[]>(() => {
    try {
      const saved = localStorage.getItem("syllabuses");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });
  const [currentSyllabus, setCurrentSyllabus] = useState<Syllabus | null>(() => {
    try {
      const savedList = localStorage.getItem("syllabuses");
      const savedActiveId = localStorage.getItem("activeSyllabusId");
      if (savedList) {
        const list = JSON.parse(savedList);
        if (Array.isArray(list) && list.length > 0) {
          return list.find((s: any) => s.id === savedActiveId) || list[0] || null;
        }
      }
    } catch {}
    return null;
  });
  const [isAddingCourse, setIsAddingCourse] = useState(false);
  const [syncing, setSyncing] = useState(false);

  // Standalone notes state when no syllabus is active
  const [standaloneNotes, setStandaloneNotes] = useState<KeepNote[]>(() => {
    try {
      const saved = localStorage.getItem("standaloneNotes");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Mobile sidebar drawer state
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [headerDropdownOpen, setHeaderDropdownOpen] = useState(false);

  // Unified navigation view state with localStorage persistence
  const [activeSidebarTab, setActiveSidebarTab] = useState<
    | "dashboard"
    | "checklist"
    | "notes"
    | "analytics"
    | "calendar"
    | "bookmarks"
    | "vault"
    | "settings"
    | "help"
  >(() => {
    try {
      const saved = localStorage.getItem("nocus_active_sidebar_tab");
      const validTabs = [
        "dashboard",
        "checklist",
        "notes",
        "analytics",
        "calendar",
        "bookmarks",
        "vault",
        "settings",
        "help"
      ];
      if (saved && validTabs.includes(saved)) {
        return saved as any;
      }
    } catch {
      // fallback
    }
    return "dashboard";
  });

  useEffect(() => {
    if (activeSidebarTab) {
      localStorage.setItem("nocus_active_sidebar_tab", activeSidebarTab);
    }
  }, [activeSidebarTab]);

  // Custom confirmation modal state
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    confirmText: string;
    type: "danger" | "warning";
  }>({
    isOpen: false,
    title: "",
    message: "",
    onConfirm: () => { },
    confirmText: "Confirm",
    type: "warning",
  });

  // State to hold authentication errors
  const [authError, setAuthError] = useState<string | null>(null);

  // Global Syllabus Upload/Parsing State to persist across component unmounts
  const [uploadState, setUploadState] = useState<SyllabusUploadState>({
    loading: false,
    error: null,
    mode: "file",
    syllabusText: "",
    images: [],
    previewSyllabus: null,
  });

  const extractPdfTextFromBase64 = async (base64: string): Promise<string> => {
    try {
      const clean = base64.replace(/^data:[^;]+;base64,/, "");
      const binary = atob(clean);
      let extracted = "";
      const streamRegex = /stream[\r\n]+([\s\S]*?)[\r\n]+endstream/g;
      let match: RegExpExecArray | null;

      while ((match = streamRegex.exec(binary)) !== null) {
        let streamContent = match[1];

        // Decompress FlateDecode streams if browser supports DecompressionStream
        const preStream = binary.substring(Math.max(0, match.index - 350), match.index);
        if (preStream.includes("/FlateDecode") && typeof DecompressionStream !== "undefined") {
          try {
            const streamBytes = new Uint8Array(streamContent.length);
            for (let i = 0; i < streamContent.length; i++) {
              streamBytes[i] = streamContent.charCodeAt(i);
            }

            let decompressedStr = "";
            try {
              const ds = new DecompressionStream("deflate");
              const writer = ds.writable.getWriter();
              writer.write(streamBytes);
              writer.close();
              const reader = ds.readable.getReader();
              const chunks: Uint8Array[] = [];
              while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                if (value) chunks.push(value);
              }
              const totalLen = chunks.reduce((acc, c) => acc + c.length, 0);
              const merged = new Uint8Array(totalLen);
              let offset = 0;
              for (const c of chunks) {
                merged.set(c, offset);
                offset += c.length;
              }
              decompressedStr = new TextDecoder("latin1").decode(merged);
            } catch {
              try {
                const ds = new DecompressionStream("deflate-raw");
                const writer = ds.writable.getWriter();
                writer.write(streamBytes);
                writer.close();
                const reader = ds.readable.getReader();
                const chunks: Uint8Array[] = [];
                while (true) {
                  const { done, value } = await reader.read();
                  if (done) break;
                  if (value) chunks.push(value);
                }
                const totalLen = chunks.reduce((acc, c) => acc + c.length, 0);
                const merged = new Uint8Array(totalLen);
                let offset = 0;
                for (const c of chunks) {
                  merged.set(c, offset);
                  offset += c.length;
                }
                decompressedStr = new TextDecoder("latin1").decode(merged);
              } catch {}
            }

            if (decompressedStr) {
              streamContent = decompressedStr;
            }
          } catch {}
        }

        const btRegex = /BT[\r\n\s]+([\s\S]*?)[\r\n\s]+ET/g;
        let btMatch: RegExpExecArray | null;
        while ((btMatch = btRegex.exec(streamContent)) !== null) {
          const btBlock = btMatch[1];
          const tjRegex = /\(([^)]+)\)\s*Tj/g;
          let tjMatch: RegExpExecArray | null;
          while ((tjMatch = tjRegex.exec(btBlock)) !== null) {
            extracted += tjMatch[1] + " ";
          }
          const tjArrRegex = /\[([^\]]+)\]\s*TJ/g;
          let arrMatch: RegExpExecArray | null;
          while ((arrMatch = tjArrRegex.exec(btBlock)) !== null) {
            const strRegex = /\(([^)]+)\)/g;
            let sMatch: RegExpExecArray | null;
            while ((sMatch = strRegex.exec(arrMatch[1])) !== null) {
              extracted += sMatch[1];
            }
            extracted += " ";
          }
        }
      }
      return extracted.trim();
    } catch {
      return "";
    }
  };

  const normalizeSyllabusData = (raw: any, fallbackName = "Syllabus"): { subjectName: string; units: Array<{ name: string; topics: string[] }> } => {
    if (!raw) return { subjectName: fallbackName, units: [] };

    let unitsRaw: any[] = [];
    let subjectName = fallbackName;

    if (Array.isArray(raw)) {
      unitsRaw = raw;
    } else if (typeof raw === "object") {
      subjectName = 
        raw.subjectName ||
        raw.subject ||
        raw.courseName ||
        raw.courseTitle ||
        raw.course ||
        raw.title ||
        raw.name ||
        fallbackName;

      if (Array.isArray(raw.units)) {
        unitsRaw = raw.units;
      } else if (Array.isArray(raw.modules)) {
        unitsRaw = raw.modules;
      } else if (Array.isArray(raw.chapters)) {
        unitsRaw = raw.chapters;
      } else if (Array.isArray(raw.sections)) {
        unitsRaw = raw.sections;
      } else if (Array.isArray(raw.syllabus)) {
        unitsRaw = raw.syllabus;
      } else if (Array.isArray(raw.curriculum)) {
        unitsRaw = raw.curriculum;
      } else {
        for (const key of Object.keys(raw)) {
          if (Array.isArray(raw[key]) && raw[key].length > 0) {
            unitsRaw = raw[key];
            if (subjectName === fallbackName && key !== "units") {
              subjectName = key;
            }
            break;
          }
        }
      }
    }

    const normalizedUnits = unitsRaw.map((u: any, idx: number) => {
      if (typeof u === "string") {
        return {
          name: `Unit ${idx + 1}: ${u}`,
          topics: [u]
        };
      }

      const unitNum = u.unitNumber || u.unit || u.number || (idx + 1);
      const unitTitle = u.name || u.title || u.unitName || u.moduleName || u.chapterName || u.sectionName || "";
      const cleanUnitName = unitTitle.toLowerCase().includes("unit") || unitTitle.toLowerCase().includes("module") || unitTitle.toLowerCase().includes("chapter")
        ? unitTitle
        : `Unit ${unitNum}: ${unitTitle || "General Topics"}`;

      let rawTopics = u.topics || u.subtopics || u.subTopics || u.concepts || u.items || u.chapters || u.content || [];
      if (!Array.isArray(rawTopics)) {
        if (typeof rawTopics === "string") {
          rawTopics = rawTopics.split(/[\n,;•-]+/).map(s => s.trim()).filter(Boolean);
        } else {
          rawTopics = [];
        }
      }

      const cleanTopics = rawTopics
        .map((t: any) => {
          if (typeof t === "string") return t.trim();
          if (t && typeof t === "object") {
            return (t.name || t.title || t.topic || t.topicName || t.concept || t.item || JSON.stringify(t)).trim();
          }
          return String(t).trim();
        })
        .filter((t: string) => t.length > 0);

      return {
        name: cleanUnitName.trim(),
        topics: cleanTopics.length > 0 ? cleanTopics : ["Key Concepts & Fundamentals"]
      };
    }).filter(u => u.name && u.topics.length > 0);

    return {
      subjectName: (subjectName || fallbackName).trim(),
      units: normalizedUnits
    };
  };

  const parseSyllabusLocally = (text: string, defaultSubjectName?: string): PreviewSyllabusData => {
    const lines = text.split("\n").map(l => l.trim()).filter(Boolean);
    let subjectName = defaultSubjectName || "New Subject";

    const units: { name: string; topics: { name: string; isLowConfidence: boolean }[] }[] = [];
    let currentUnit: { name: string; topics: { name: string; isLowConfidence: boolean }[] } | null = null;

    for (const line of lines) {
      const lower = line.toLowerCase();
      if (lower.startsWith("subject:") || lower.startsWith("course:") || lower.startsWith("title:")) {
        const extracted = line.replace(/^(subject|course|title):\s*/i, "").trim();
        if (extracted) subjectName = extracted;
        continue;
      }

      const isUnitHeader = /^(unit|module|chapter|section|part)\s+\d+[:\-\s]?/i.test(line) ||
        /^unit\b/i.test(line) ||
        /^chapter\b/i.test(line) ||
        /^module\b/i.test(line);

      if (isUnitHeader) {
        currentUnit = {
          name: line,
          topics: []
        };
        units.push(currentUnit);
        continue;
      }

      if (!currentUnit) {
        currentUnit = {
          name: "Unit 1: Introduction & Fundamentals",
          topics: []
        };
        units.push(currentUnit);
      }

      const cleanTopic = line.replace(/^[\s\-\*\•\d+\.]+\s*/, "").trim();
      if (cleanTopic.length > 2 && cleanTopic.length < 150) {
        currentUnit.topics.push({
          name: cleanTopic.substring(0, 80),
          isLowConfidence: false
        });
      }
    }

    if (units.length === 0 || units.every(u => u.topics.length === 0)) {
      const fallbackTopics = lines
        .map(l => l.replace(/^[\s\-\*\•\d+\.]+\s*/, "").trim())
        .filter(l => l.length > 2 && l.length < 150)
        .slice(0, 15)
        .map(t => ({ name: t.substring(0, 80), isLowConfidence: false }));

      units.length = 0;
      units.push({
        name: "Unit 1: Subject Topics",
        topics: fallbackTopics.length > 0 ? fallbackTopics : [
          { name: "Overview and Objectives", isLowConfidence: false },
          { name: "Core Concepts & Fundamentals", isLowConfidence: false },
          { name: "Practical Applications", isLowConfidence: false }
        ]
      });
    }

    return { subjectName, units };
  };

  const sanitizeErrorMessage = (rawError?: any): string => {
    if (!rawError) return "Unable to process the document. Please try again or paste the syllabus text directly.";
    const msg = typeof rawError === "string" ? rawError : rawError.message || String(rawError);

    // Filter out technical, infrastructure, and credential keywords
    const leakKeywords = [
      "gemini",
      "openai",
      "api_key",
      "apikey",
      "api-key",
      "secret",
      "token",
      "bearer",
      "sk-",
      "cloudflare",
      "worker",
      "environment variable",
      "env variable",
      "process.env",
      "r2",
      "s3",
      "bucket",
      "aws",
      "turso",
      "libsql",
      "database",
      "stack trace",
      "server error 50",
      "status 50",
      "ai studio"
    ];

    const lower = msg.toLowerCase();
    const hasLeak = leakKeywords.some((k) => lower.includes(k));

    if (hasLeak || msg.length > 180) {
      return "Unable to parse this syllabus automatically. Please ensure the document is clear, or paste the text directly into the text box.";
    }

    return msg;
  };

  const handleProcessFile = async (file: File) => {
    if (!file) return;
    const isPDF = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    if (!isPDF) {
      setUploadState(prev => ({ ...prev, error: "Please upload a PDF file only." }));
      return;
    }

    setUploadState(prev => ({ ...prev, loading: true, error: null }));
    const fallbackName = file.name.replace(/\.[^/.]+$/, "");

    try {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const base64 = e.target?.result as string;
          let parsed: any = null;

          // Tier 1: Try server PDF parsing
          try {
            const res = await fetch("/api/parse-syllabus", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                pdfBase64: base64,
                mimeType: file.type || "application/pdf",
              }),
            });

            if (res.ok) {
              const contentType = res.headers.get("content-type") || "";
              if (contentType.includes("application/json")) {
                parsed = await res.json();
              }
            }
          } catch (apiErr: any) {
            console.warn("Direct PDF base64 API parse failed, attempting text extraction fallback:", apiErr);
          }

          // Tier 2: Extract text from PDF client-side and send text to API
          const localExtractedText = await extractPdfTextFromBase64(base64);
          if ((!parsed || !parsed.units || parsed.units.length === 0) && localExtractedText && localExtractedText.length >= 30) {
            try {
              const res2 = await fetch("/api/parse-syllabus", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  syllabusText: localExtractedText,
                }),
              });
              if (res2.ok) {
                const contentType2 = res2.headers.get("content-type") || "";
                if (contentType2.includes("application/json")) {
                  parsed = await res2.json();
                }
              }
            } catch (textApiErr) {
              console.warn("Text syllabus API parse failed, using client-side parser fallback:", textApiErr);
            }
          }

          // Tier 3: Client-side intelligent parser fallback
          if (!parsed || !parsed.units || parsed.units.length === 0) {
            if (localExtractedText && localExtractedText.length >= 20) {
              parsed = parseSyllabusLocally(localExtractedText, fallbackName);
            } else {
              parsed = parseSyllabusLocally(`Subject: ${fallbackName}\nUnit 1: Core Fundamentals\nIntroduction and Concepts\nUnit 2: Applied Topics\nKey Methodologies and Principles`, fallbackName);
            }
          }

          // Normalize whatever structure was produced
          const normalized = normalizeSyllabusData(parsed, fallbackName);

          if (!normalized.units || normalized.units.length === 0) {
            throw new Error("Unable to extract syllabus structure from this PDF. Please ensure the document is clear, or copy-paste the syllabus text directly.");
          }

          const mapped: PreviewSyllabusData = {
            subjectName: normalized.subjectName || fallbackName,
            units: normalized.units.map((u: any) => ({
              name: u.name,
              topics: (u.topics || []).map((t: any) => ({
                name: typeof t === "string" ? t : t.name || "Topic",
                isLowConfidence: false
              }))
            }))
          };

          setUploadState(prev => ({ ...prev, previewSyllabus: mapped, loading: false }));
          addNotification(
            "Syllabus Parsed 📚",
            `Syllabus for "${mapped.subjectName}" has been organized! Verify and build your tracker.`,
            "success"
          );
        } catch (err: any) {
          setUploadState(prev => ({ ...prev, error: sanitizeErrorMessage(err), loading: false }));
        }
      };
      reader.onerror = () => {
        setUploadState(prev => ({ ...prev, error: "Failed to read file.", loading: false }));
      };
      reader.readAsDataURL(file);
    } catch (err: any) {
      setUploadState(prev => ({ ...prev, error: sanitizeErrorMessage(err), loading: false }));
    }
  };

  const handleProcessText = async (textVal: string) => {
    if (!textVal.trim()) {
      setUploadState(prev => ({ ...prev, error: "Please paste your syllabus text first." }));
      return;
    }

    setUploadState(prev => ({ ...prev, loading: true, error: null }));

    try {
      let parsed: any = null;

      try {
        const res = await fetch("/api/parse-syllabus", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            syllabusText: textVal.trim(),
          }),
        });

        if (res.ok) {
          parsed = await res.json();
        }
      } catch (apiErr) {
        console.warn("API text syllabus parse unavailable, using client-side fallback parser:", apiErr);
      }

      if (!parsed || !parsed.subjectName || !parsed.units) {
        parsed = parseSyllabusLocally(textVal.trim());
      }

      const normalized = normalizeSyllabusData(parsed, "New Course");

      const mapped: PreviewSyllabusData = {
        subjectName: normalized.subjectName,
        units: normalized.units.map((u: any) => ({
          name: u.name,
          topics: (u.topics || []).map((t: any) => ({
            name: typeof t === "string" ? t : t.name || "Topic",
            isLowConfidence: false
          }))
        }))
      };

      setUploadState(prev => ({ ...prev, previewSyllabus: mapped, loading: false }));
      addNotification(
        "Syllabus Parsed 📚",
        `Syllabus for "${mapped.subjectName}" has been parsed successfully! Verify and import now.`,
        "success"
      );
    } catch (err: any) {
      setUploadState(prev => ({ ...prev, error: sanitizeErrorMessage(err), loading: false }));
    }
  };

  const handleScanImages = async (imagesList: ImageUpload[]) => {
    if (imagesList.length === 0) {
      setUploadState(prev => ({ ...prev, error: "Please select or drop at least one syllabus image first." }));
      return;
    }

    setUploadState(prev => ({ ...prev, loading: true, error: null }));

    try {
      const res = await fetch("/api/scan-syllabus", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          images: imagesList.map((img) => ({
            base64: img.base64,
            mimeType: img.mimeType,
          })),
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Unable to scan syllabus images.");
      }

      const parsed = await res.json();
      if (!parsed.subjectName || !parsed.units) {
        throw new Error("Invalid syllabus structure returned from scanning.");
      }

      const mapped: PreviewSyllabusData = {
        subjectName: parsed.subjectName,
        units: parsed.units.map((u: any) => ({
          name: u.name || "Unnamed Unit",
          topics: (u.topics || []).map((t: any) => ({
            name: typeof t === "string" ? t : t.name || "",
            isLowConfidence: typeof t === "object" ? !!t.isLowConfidence : false,
            confidenceReason: typeof t === "object" ? t.confidenceReason : undefined
          }))
        }))
      };

      setUploadState(prev => ({ ...prev, previewSyllabus: mapped, loading: false }));
      addNotification(
        "Syllabus Scanned 📸",
        `Syllabus for "${parsed.subjectName}" has been scanned successfully! Verify and import now.`,
        "success"
      );
    } catch (err: any) {
      setUploadState(prev => ({ ...prev, error: sanitizeErrorMessage(err), loading: false }));
    }
  };

  // Active workspace tab ("checklist", "keep", or "pomodoro")
  const [activeTab, setActiveTab] = useState<"checklist" | "keep" | "pomodoro">("checklist");

  // Notifications State
  const [notifications, setNotifications] = useState<AppNotification[]>(() => {
    const saved = localStorage.getItem("appNotifications");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          // Deduplicate and fix any potential duplicates on load
          const seen = new Set<string>();
          return parsed.filter((n) => {
            if (!n.id || seen.has(n.id)) {
              return false;
            }
            seen.add(n.id);
            return true;
          });
        }
      } catch (e) {
        console.error("Failed to parse notifications", e);
      }
    }
    return [
      {
        id: "notif_welcome",
        title: "Welcome to Syllabus Tracker! 🎉",
        message: "Ready to ace your exams? Create a customized syllabus, track units, take notes, and manage your schedule in one elegant study hub.",
        timestamp: new Date().toISOString(),
        read: false,
        type: "success",
      },
      {
        id: "notif_tip",
        title: "Study Tip: Spaced Repetition",
        message: "Research shows reviewing topics at increasing intervals maximizes retention. Bookmark key topics to review them daily!",
        timestamp: new Date(Date.now() - 3600000).toISOString(), // 1 hour ago
        read: false,
        type: "info",
      },
    ];
  });

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [activityDropdownOpen, setActivityDropdownOpen] = useState(false);
  const notificationsRef = React.useRef<HTMLDivElement>(null);
  const activityDropdownRef = React.useRef<HTMLDivElement>(null);
  const headerDropdownRef = React.useRef<HTMLDivElement>(null);
  const mobileHeaderDropdownRef = React.useRef<HTMLDivElement>(null);

  // Splash & Welcome Tour States
  const [showSplash, setShowSplash] = useState(false);
  const [showTour, setShowTour] = useState(false);
  const [tourStep, setTourStep] = useState(1);

  useEffect(() => {
    const hasSeen = localStorage.getItem("hasSeenTour");
    if (hasSeen !== "true") {
      setShowSplash(true);
      const timer = setTimeout(() => {
        setShowSplash(false);
        setShowTour(true);
      }, 2500);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleCompleteTour = () => {
    localStorage.setItem("hasSeenTour", "true");
    setShowTour(false);
  };

  // Save notifications to localStorage
  useEffect(() => {
    localStorage.setItem("appNotifications", JSON.stringify(notifications));
  }, [notifications]);

  // Close active dropdowns on scroll (outside dropdowns) and outside tap or click
  useEffect(() => {
    function handleEvent(event: Event) {
      const target = event.target as Node;
      if (!target) return;

      const clickedInsideNotifications = notificationsRef.current?.contains(target);
      const clickedInsideHeaderDropdown = headerDropdownRef.current?.contains(target) || mobileHeaderDropdownRef.current?.contains(target);
      const clickedInsideActivityDropdown = activityDropdownRef.current?.contains(target);

      if (event.type === "scroll") {
        // If scrolling inside one of the dropdown menus, do not dismiss them
        if (clickedInsideNotifications || clickedInsideHeaderDropdown || clickedInsideActivityDropdown) {
          return;
        }
        setNotificationsOpen(false);
        setHeaderDropdownOpen(false);
        setActivityDropdownOpen(false);
        return;
      }

      // Handle mousedown and touchstart
      if (!clickedInsideNotifications) {
        setNotificationsOpen(false);
      }
      if (!clickedInsideHeaderDropdown) {
        setHeaderDropdownOpen(false);
      }
      if (!clickedInsideActivityDropdown) {
        setActivityDropdownOpen(false);
      }
    }

    const anyOpen = notificationsOpen || headerDropdownOpen || activityDropdownOpen;

    if (anyOpen) {
      window.addEventListener("scroll", handleEvent, { capture: true });
      document.addEventListener("mousedown", handleEvent, { capture: true });
      document.addEventListener("touchstart", handleEvent, { capture: true });
    }

    return () => {
      window.removeEventListener("scroll", handleEvent, { capture: true });
      document.removeEventListener("mousedown", handleEvent, { capture: true });
      document.removeEventListener("touchstart", handleEvent, { capture: true });
    };
  }, [notificationsOpen, headerDropdownOpen, activityDropdownOpen]);

  // Helper to add a notification dynamically
  const addNotification = (title: string, message: string, type: "info" | "success" | "warning" = "info") => {
    const randomSuffix = Math.random().toString(36).substring(2, 9);
    const newNotif: AppNotification = {
      id: `notif_${Date.now()}_${randomSuffix}`,
      title,
      message,
      timestamp: new Date().toISOString(),
      read: false,
      type,
    };
    setNotifications((prev) => [newNotif, ...prev]);
  };

  const markAllNotificationsAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const markNotificationAsRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const clearNotification = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const clearAllNotifications = () => {
    setNotifications([]);
  };

  // Dark mode state
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem("darkMode");
    if (saved) return saved === "true";
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  // Apply dark mode CSS class
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    localStorage.setItem("darkMode", String(darkMode));
  }, [darkMode]);

  const toggleDarkMode = () => {
    document.documentElement.classList.add("disable-transitions");
    const newDarkMode = !darkMode;
    if (newDarkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    localStorage.setItem("darkMode", String(newDarkMode));

    // Force a browser reflow to apply the theme instantly
    void document.documentElement.offsetHeight;

    // Re-enable transitions on next animation frame
    requestAnimationFrame(() => {
      document.documentElement.classList.remove("disable-transitions");
    });

    setDarkMode(newDarkMode);
  };

  // Keep compatibility with legacy currentView state
  const currentView = activeSidebarTab === "settings" ? "settings" : "dashboard";
  const setCurrentView = (view: "dashboard" | "settings") => {
    setActiveSidebarTab(view === "settings" ? "settings" : "dashboard");
  };

  // Custom App Preferences
  const [weeklyTarget, setWeeklyTarget] = useState(() => {
    const saved = localStorage.getItem("weeklyTarget");
    return saved ? Number(saved) : 5;
  });
  const [primaryColor, setPrimaryColor] = useState<string>(() => {
    return localStorage.getItem("primaryColor") || "indigo";
  });
  const [customAvatar, setCustomAvatar] = useState(() => {
    return localStorage.getItem("customAvatar") || "";
  });
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);

  const handleUpdateCustomAvatar = (avatar: string) => {
    setCustomAvatar(avatar);
    localStorage.setItem("customAvatar", avatar);
  };

  // Theme Style state ("default" vs "terracotta" [#D5360C bg, #101010 element, #E6D5BD text])
  const [themeStyle, setThemeStyle] = useState<"default" | "terracotta">(() => {
    return (localStorage.getItem("themeStyle") as "default" | "terracotta") || "default";
  });

  const getThemeConfig = (_color: string) => {
    return {
      bg: "bg-gradient-to-r from-[#F3D59B] to-[#E5C17B] text-[#0A0A0C]",
      bgHover: "hover:brightness-105",
      text: "text-[#E5C17B]",
      border: "border-white/[0.14]",
      borderPrimary: "border-[rgba(229,193,123,0.45)]",
      gradient: "from-[#F3D59B] to-[#E5C17B]",
      gradientBg: "bg-[rgba(229,193,123,0.12)]",
      badge: "bg-[rgba(229,193,123,0.18)] text-[#E5C17B]",
      ring: "ring-[rgba(229,193,123,0.3)]",
      shadow: "shadow-black/60",
      accentBg: "bg-gradient-to-r from-[#F3D59B] to-[#E5C17B] text-[#0A0A0C] shadow-xs",
      textMuted: "text-white/[0.58]",
      hex: "#E5C17B",
    };
  };

  useEffect(() => {
    if (themeStyle === "terracotta") {
      document.documentElement.setAttribute("data-theme", "terracotta");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
    localStorage.setItem("themeStyle", themeStyle);
  }, [themeStyle]);

  useEffect(() => {
    const config = getThemeConfig(primaryColor);
    if (config?.hex) {
      document.documentElement.style.setProperty("--primary", config.hex);
      document.documentElement.style.setProperty("--accent", config.hex);
      document.documentElement.style.setProperty("--primary-hover", config.hex === "#D5360C" ? "#B82E0A" : `${config.hex}dd`);
      document.documentElement.style.setProperty("--primary-soft", `${config.hex}22`);
      document.documentElement.style.setProperty("--accent-soft", `${config.hex}18`);
      document.documentElement.style.setProperty("--accent-glow", `${config.hex}40`);
    }
    document.documentElement.setAttribute("data-primary-color", primaryColor);
    localStorage.setItem("primaryColor", primaryColor);
  }, [primaryColor, themeStyle]);

  const handleUpdateThemeStyle = (style: "default" | "terracotta") => {
    setThemeStyle(style);
    if (style === "terracotta") {
      document.documentElement.setAttribute("data-theme", "terracotta");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
    localStorage.setItem("themeStyle", style);
  };

  const [dragActive, setDragActive] = useState(false);

  const handleAvatarFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      alert("Please upload an image file.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target?.result as string;
      if (base64) {
        handleUpdateCustomAvatar(base64);
        setAvatarModalOpen(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUpdateWeeklyTarget = (target: number) => {
    setWeeklyTarget(target);
    localStorage.setItem("weeklyTarget", String(target));
  };

  const handleUpdatePrimaryColor = (color: string) => {
    setPrimaryColor(color);
    localStorage.setItem("primaryColor", color);
  };



  // Load syllabuses from Turso with indestructible localStorage backup
  const loadSyllabusesFromDatabase = async (uid: string, showToast = false) => {
    try {
      setSyncing(true);
      const tursoList = await loadUserSyllabusesFromTurso(uid);

      // Retrieve cached local syllabuses
      let localList: Syllabus[] = [];
      try {
        const localLegacyListStr = localStorage.getItem("syllabuses");
        if (localLegacyListStr) {
          localList = JSON.parse(localLegacyListStr);
        }
      } catch {}

      if (Array.isArray(tursoList) && tursoList.length > 0) {
        // Cloud has data: Cloud is authoritative source of truth for logged-in user
        const currentSavedStr = localStorage.getItem("syllabuses");
        const newTursoStr = JSON.stringify(tursoList);

        // Only update React state if cloud data actually changed to guarantee silky-smooth UI
        if (currentSavedStr !== newTursoStr) {
          setSyllabuses(tursoList);
          localStorage.setItem("syllabuses", newTursoStr);

          const savedActiveId = localStorage.getItem("activeSyllabusId");
          const active = tursoList.find(s => s.id === savedActiveId) || tursoList[0] || null;
          setCurrentSyllabus(active);
          if (active) {
            localStorage.setItem("activeSyllabusId", active.id);
          }
        }
        if (showToast) {
          addNotification("Cloud Synced ☁️", `Live cloud sync completed! Loaded ${tursoList.length} subject(s).`, "success");
        }
      } else if (Array.isArray(tursoList) && tursoList.length === 0) {
        // Cloud currently has 0 items. Preserve any existing local syllabuses and back them up to cloud
        if (localList && localList.length > 0) {
          for (const item of localList) {
            await syncSyllabusToTurso({ ...item, userId: uid }, uid);
          }
          setSyllabuses(localList);
          const savedActiveId = localStorage.getItem("activeSyllabusId");
          const active = localList.find(s => s.id === savedActiveId) || localList[0] || null;
          setCurrentSyllabus(active);
          if (showToast) {
            addNotification("Cloud Synced ☁️", `Uploaded ${localList.length} local syllabus(es) to cloud.`, "success");
          }
        }
      } else {
        // Turso returned null or network disconnected: Fallback to local cache so user never loses view
        if (localList && localList.length > 0) {
          setSyllabuses(localList);
          const savedActiveId = localStorage.getItem("activeSyllabusId");
          const active = localList.find(s => s.id === savedActiveId) || localList[0] || null;
          setCurrentSyllabus(active);
        }
        if (showToast) {
          addNotification("Offline Cache 📱", "Working from cached syllabuses. Reconnecting...", "info");
        }
      }
    } catch (err) {
      console.error("Error loading syllabuses from Turso:", err);
    } finally {
      setSyncing(false);
    }
  };

  // Monitor Authentication state and load syllabuses for logged-in user
  useEffect(() => {
    if (sessionPending) return;

    if (user?.id) {
      loadSyllabusesFromDatabase(user.id);
    }
  }, [sessionPending, user?.id]);

  // Keep phone and laptop seamlessly synchronized in real-time
  useEffect(() => {
    if (!user?.id) return;

    const handleSync = () => {
      loadSyllabusesFromDatabase(user.id);
    };

    window.addEventListener("focus", handleSync);
    window.addEventListener("online", handleSync);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        handleSync();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    // High-frequency, silent background sync every 6 seconds when tab is active
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        handleSync();
      }
    }, 6000);

    return () => {
      window.removeEventListener("focus", handleSync);
      window.removeEventListener("online", handleSync);
      document.removeEventListener("visibilitychange", handleVisibility);
      clearInterval(interval);
    };
  }, [user?.id]);

  // Calculate day difference for targetDate
  const getDaysDifference = (targetDateStr: string): number => {
    try {
      const today = new Date();
      const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());

      const [yr, mo, dy] = targetDateStr.split("-").map(Number);
      const targetDate = new Date(yr, mo - 1, dy);

      const diffTime = targetDate.getTime() - todayStart.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays;
    } catch (err) {
      return NaN;
    }
  };

  // Run proactive daily target reminders once per day
  useEffect(() => {
    if (!currentSyllabus) return;

    const todayStr = new Date().toISOString().split("T")[0];
    const lastCheck = localStorage.getItem("lastReminderCheckDate");

    if (lastCheck === todayStr) {
      return;
    }

    let checkedCount = 0;
    currentSyllabus.units.forEach((unit) => {
      unit.topics.forEach((topic) => {
        if (!topic.completed && topic.targetDate) {
          const diffDays = getDaysDifference(topic.targetDate);
          if (diffDays === 3) {
            addNotification(
              "Target Approaching ⏳",
              `Reminder: ${topic.name} is pending. 3 days left to hit your target!`,
              "warning"
            );
            checkedCount++;
          } else if (diffDays === 1) {
            addNotification(
              "Due Tomorrow! ⚠️",
              `Urgent: ${topic.name} is due tomorrow! Finish it up.`,
              "warning"
            );
            checkedCount++;
          } else if (diffDays === 0) {
            addNotification(
              "Due Today! 🚨",
              `Deadline Today: Complete ${topic.name} today to stay on track!`,
              "warning"
            );
            checkedCount++;
          }
        }
      });
    });

    // Mark as checked for today even if no reminders were triggered, to prevent repeated scans on every render/navigation
    localStorage.setItem("lastReminderCheckDate", todayStr);
  }, [currentSyllabus?.id]);

  // Generic Save syllabus helper (Local Storage or Turso)
  const saveSyllabus = async (syllabus: Syllabus) => {
    try {
      setSyncing(true);

      // 1. Immediately persist to React state & LocalStorage
      setSyllabuses(prev => {
        const list = prev.map(s => s.id === syllabus.id ? syllabus : s);
        if (!list.some(s => s.id === syllabus.id)) {
          list.unshift(syllabus);
        }
        localStorage.setItem("syllabuses", JSON.stringify(list));
        return list;
      });
      localStorage.setItem("activeSyllabusId", syllabus.id);

      // 2. Persist to Turso Cloud
      if (user) {
        await syncSyllabusToTurso(syllabus, user.id);
      }
    } catch (err) {
      console.error("Error saving syllabus:", err);
    } finally {
      setSyncing(false);
    }
  };

  // Trigger backup of all syllabuses to Turso
  const handleTriggerCloudBackup = async () => {
    if (!user) return;
    try {
      setSyncing(true);
      for (const syllabus of syllabuses) {
        await syncSyllabusToTurso(syllabus, user.id);
      }
    } catch (err) {
      console.error("Cloud backup error:", err);
      throw err;
    } finally {
      setSyncing(false);
    }
  };

  // Handle newly parsed syllabus from PDF/Text Upload
  const handleSyllabusParsed = async (parsedData: {
    subjectName: string;
    units: Array<{ name: string; topics: string[] }>;
  }) => {
    // Transform into our clean Syllabus structure
    const newUnits: Unit[] = parsedData.units.map((u, uIdx) => ({
      id: `unit_${uIdx}_${Date.now()}`,
      name: u.name,
      topics: u.topics.map((t, tIdx) => ({
        id: `topic_${uIdx}_${tIdx}_${Date.now()}`,
        name: t,
        completed: false,
      })),
    }));

    const newSyllabus: Syllabus = {
      id: `syllabus_${Date.now()}`,
      userId: user ? user.id : "guest",
      subjectName: parsedData.subjectName,
      units: newUnits,
      createdAt: new Date().toISOString(),
      dailyTarget: 4,
      streak: 0,
    };

    const currentListStr = localStorage.getItem("syllabuses");
    let currentList: Syllabus[] = [];
    try {
      if (currentListStr) currentList = JSON.parse(currentListStr);
    } catch {}
    const updatedList = [newSyllabus, ...currentList.filter(s => s.id !== newSyllabus.id)];
    localStorage.setItem("syllabuses", JSON.stringify(updatedList));
    localStorage.setItem("activeSyllabusId", newSyllabus.id);

    setSyllabuses(updatedList);
    setCurrentSyllabus(newSyllabus);
    setIsAddingCourse(false); // Reset add mode state
    setUploadState({
      loading: false,
      error: null,
      mode: "file",
      syllabusText: "",
      images: [],
      previewSyllabus: null,
    });
    await saveSyllabus(newSyllabus);
    addNotification(
      "Syllabus Added! 📚",
      `Successfully loaded and structured your syllabus for "${parsedData.subjectName}". You can now start tracking your units!`,
      "success"
    );
  };

  // Toggle topic completion
  const handleToggleTopic = async (unitId: string, topicId: string) => {
    if (!currentSyllabus) return;

    const todayStr = new Date().toISOString().split("T")[0];
    const yesterdayStr = (() => {
      const d = new Date();
      d.setDate(d.getDate() - 1);
      return d.toISOString().split("T")[0];
    })();

    const countCompletedToday = (units: Unit[]) => {
      return units
        .flatMap((u) => u.topics)
        .filter((t) => t.completed && t.completedAt && t.completedAt.startsWith(todayStr)).length;
    };

    const completedTodayBefore = countCompletedToday(currentSyllabus.units);

    // Toggle target topic
    const updatedUnits = currentSyllabus.units.map((unit) => {
      if (unit.id !== unitId) return unit;
      return {
        ...unit,
        topics: unit.topics.map((topic) => {
          if (topic.id !== topicId) return topic;
          const nextCompleted = !topic.completed;
          return {
            ...topic,
            completed: nextCompleted,
            completedAt: nextCompleted ? new Date().toISOString() : undefined,
          };
        }),
      };
    });

    const completedTodayAfter = countCompletedToday(updatedUnits);

    // Find the toggled topic details for notification
    let toggledTopicName = "";
    let isCompletedNow = false;
    currentSyllabus.units.forEach((unit) => {
      if (unit.id === unitId) {
        unit.topics.forEach((topic) => {
          if (topic.id === topicId) {
            toggledTopicName = topic.name;
            isCompletedNow = !topic.completed;
          }
        });
      }
    });

    if (toggledTopicName) {
      if (isCompletedNow) {
        addNotification(
          "🎉 Target Achieved!",
          `Topic '${toggledTopicName}' successfully mastered!`,
          "success"
        );

        // Check if unit is 100% completed
        const targetUnit = updatedUnits.find((u) => u.id === unitId);
        if (targetUnit) {
          const allCompleted = targetUnit.topics.every((t) => t.completed);
          if (allCompleted) {
            addNotification(
              "🚀 Amazing!",
              `Unit '${targetUnit.name}' is 100% Completed! Keep up the great momentum!`,
              "success"
            );
          }
        }
      } else {
        addNotification(
          "Topic Reset",
          `"${toggledTopicName}" has been unmarked.`,
          "info"
        );
      }
    }

    // Handle streak update
    const hasPlannedTopics = currentSyllabus.plannedTopicsToday && currentSyllabus.plannedTopicsToday.length > 0;

    const areAllPlannedCompleted = (units: Unit[], plannedIds: string[]) => {
      if (!plannedIds || plannedIds.length === 0) return false;
      const allTopics = units.flatMap(u => u.topics);
      return plannedIds.every(id => {
        const t = allTopics.find(topic => topic.id === id);
        return t ? t.completed : false;
      });
    };

    const plannedCompletedBefore = hasPlannedTopics ? areAllPlannedCompleted(currentSyllabus.units, currentSyllabus.plannedTopicsToday || []) : false;
    const plannedCompletedAfter = hasPlannedTopics ? areAllPlannedCompleted(updatedUnits, currentSyllabus.plannedTopicsToday || []) : false;

    let nextStreak = currentSyllabus.streak || 0;
    let nextLastStudyDate = currentSyllabus.lastStudyDate || "";

    if (hasPlannedTopics && plannedCompletedAfter && !plannedCompletedBefore) {
      // Met target today!
      if (nextLastStudyDate === yesterdayStr) {
        nextStreak += 1;
      } else if (nextLastStudyDate !== todayStr) {
        nextStreak = 1;
      }
      nextLastStudyDate = todayStr;
      addNotification(
        "Daily Goal Accomplished! 🏆",
        `Phenomenal! You've completed all planned topics for today's session. Your current streak is now ${nextStreak} day(s)!`,
        "success"
      );
    } else if (hasPlannedTopics && !plannedCompletedAfter && plannedCompletedBefore) {
      // Fell below target today!
      if (nextLastStudyDate === todayStr) {
        nextStreak = Math.max(0, nextStreak - 1);
        nextLastStudyDate = yesterdayStr;
      }
    }

    const updatedSyllabus: Syllabus = {
      ...currentSyllabus,
      units: updatedUnits,
      streak: nextStreak,
      lastStudyDate: nextLastStudyDate,
    };

    setCurrentSyllabus(updatedSyllabus);
    setSyllabuses(prev => prev.map(s => s.id === updatedSyllabus.id ? updatedSyllabus : s));
    await saveSyllabus(updatedSyllabus);
  };

  // Undo topic completion
  const handleUndoTopicCompletion = async (topicId: string) => {
    if (!currentSyllabus) return;

    let targetTopicName = "";
    const updatedUnits = currentSyllabus.units.map((unit) => {
      const hasTopic = unit.topics.some((t) => t.id === topicId);
      if (!hasTopic) return unit;
      return {
        ...unit,
        topics: unit.topics.map((topic) => {
          if (topic.id !== topicId) return topic;
          targetTopicName = topic.name;
          return {
            ...topic,
            completed: false,
            completedAt: undefined,
          };
        }),
      };
    });

    if (!targetTopicName) return;

    const todayStr = new Date().toISOString().split("T")[0];
    const yesterdayStr = (() => {
      const d = new Date();
      d.setDate(d.getDate() - 1);
      return d.toISOString().split("T")[0];
    })();

    const hasPlannedTopics = currentSyllabus.plannedTopicsToday && currentSyllabus.plannedTopicsToday.length > 0;

    const areAllPlannedCompleted = (units: Unit[], plannedIds: string[]) => {
      if (!plannedIds || plannedIds.length === 0) return false;
      const allTopics = units.flatMap(u => u.topics);
      return plannedIds.every(id => {
        const t = allTopics.find(topic => topic.id === id);
        return t ? t.completed : false;
      });
    };

    const plannedCompletedBefore = hasPlannedTopics ? areAllPlannedCompleted(currentSyllabus.units, currentSyllabus.plannedTopicsToday || []) : false;
    const plannedCompletedAfter = hasPlannedTopics ? areAllPlannedCompleted(updatedUnits, currentSyllabus.plannedTopicsToday || []) : false;

    let nextStreak = currentSyllabus.streak || 0;
    let nextLastStudyDate = currentSyllabus.lastStudyDate || "";

    if (hasPlannedTopics && !plannedCompletedAfter && plannedCompletedBefore) {
      if (nextLastStudyDate === todayStr) {
        nextStreak = Math.max(0, nextStreak - 1);
        nextLastStudyDate = yesterdayStr;
      }
    }

    const updatedSyllabus: Syllabus = {
      ...currentSyllabus,
      units: updatedUnits,
      streak: nextStreak,
      lastStudyDate: nextLastStudyDate,
    };

    setCurrentSyllabus(updatedSyllabus);
    setSyllabuses(prev => prev.map(s => s.id === updatedSyllabus.id ? updatedSyllabus : s));
    await saveSyllabus(updatedSyllabus);

    addNotification(
      "Topic Reset ↩️",
      `Topic '${targetTopicName}' moved back to pending.`,
      "info"
    );
  };

  // Update Exam countdown date
  const handleUpdateExamDate = async (date: string) => {
    if (!currentSyllabus) return;
    const updated: Syllabus = { ...currentSyllabus, examDate: date };
    setCurrentSyllabus(updated);
    setSyllabuses(prev => prev.map(s => s.id === updated.id ? updated : s));
    await saveSyllabus(updated);
  };

  // Update Topic Target Date, Topic Name, and Unit Name from Dashboard
  const handleUpdateTopicAndUnit = async (unitId: string, topicId: string, newUnitName: string, newTopicName: string, newTargetDate: string) => {
    if (!currentSyllabus) return;

    const updatedUnits = currentSyllabus.units.map((unit) => {
      if (unit.id !== unitId) return unit;
      return {
        ...unit,
        name: newUnitName,
        topics: unit.topics.map((topic) => {
          if (topic.id !== topicId) return topic;
          return {
            ...topic,
            name: newTopicName,
            targetDate: newTargetDate,
          };
        }),
      };
    });

    const updatedSyllabus: Syllabus = {
      ...currentSyllabus,
      units: updatedUnits,
    };

    setCurrentSyllabus(updatedSyllabus);
    setSyllabuses(prev => prev.map(s => s.id === updatedSyllabus.id ? updatedSyllabus : s));
    await saveSyllabus(updatedSyllabus);

    addNotification(
      "Task Updated! ✏️",
      `Successfully customized "${newTopicName}" and target date.`,
      "success"
    );
  };

  // Update Daily goal target count
  const handleUpdateDailyTarget = async (target: number) => {
    if (!currentSyllabus) return;
    const updated: Syllabus = { ...currentSyllabus, dailyTarget: target };
    setCurrentSyllabus(updated);
    setSyllabuses(prev => prev.map(s => s.id === updated.id ? updated : s));
    await saveSyllabus(updated);
  };

  // Update Planned Topics for today
  const handleUpdatePlannedTopics = async (plannedTopicIds: string[]) => {
    if (!currentSyllabus) return;
    const updated: Syllabus = { ...currentSyllabus, plannedTopicsToday: plannedTopicIds };
    setCurrentSyllabus(updated);
    setSyllabuses(prev => prev.map(s => s.id === updated.id ? updated : s));
    await saveSyllabus(updated);
  };

  // Update topic notes
  const handleUpdateTopicNotes = async (unitId: string, topicId: string, notes: string) => {
    if (!currentSyllabus) return;

    const updatedUnits = currentSyllabus.units.map((unit) => {
      if (unit.id !== unitId) return unit;
      return {
        ...unit,
        topics: unit.topics.map((topic) => {
          if (topic.id !== topicId) return topic;
          return {
            ...topic,
            notes,
          };
        }),
      };
    });

    const updatedSyllabus: Syllabus = {
      ...currentSyllabus,
      units: updatedUnits,
    };

    setCurrentSyllabus(updatedSyllabus);
    setSyllabuses(prev => prev.map(s => s.id === updatedSyllabus.id ? updatedSyllabus : s));
    await saveSyllabus(updatedSyllabus);
  };

  // Add a new Keep Note to current syllabus or standalone notes
  const handleKeepAddNote = async (noteInput: Omit<KeepNote, "id" | "createdAt">) => {
    const newNote: KeepNote = {
      ...noteInput,
      id: "note_" + Date.now() + "_" + Math.random().toString(36).substr(2, 9),
      createdAt: new Date().toISOString(),
    };

    if (!currentSyllabus) {
      setStandaloneNotes((prev) => {
        const next = [newNote, ...prev];
        localStorage.setItem("standaloneNotes", JSON.stringify(next));
        return next;
      });
      addNotification(
        "Note Created 📝",
        `Saved note "${noteInput.title || "Untitled Note"}" successfully.`,
        "info"
      );
      return;
    }

    const currentKeepNotes = currentSyllabus.keepNotes || [];
    const updatedKeepNotes = [newNote, ...currentKeepNotes];
    const updatedSyllabus: Syllabus = {
      ...currentSyllabus,
      keepNotes: updatedKeepNotes,
    };
    setCurrentSyllabus(updatedSyllabus);
    setSyllabuses(prev => prev.map(s => s.id === updatedSyllabus.id ? updatedSyllabus : s));
    await saveSyllabus(updatedSyllabus);
    addNotification(
      "Note Created 📝",
      `Saved note "${noteInput.title || "Untitled Note"}" successfully.`,
      "info"
    );
  };

  // Update an existing Keep Note in current syllabus or standalone notes
  const handleKeepUpdateNote = async (updatedNote: KeepNote) => {
    if (!currentSyllabus) {
      setStandaloneNotes((prev) => {
        const next = prev.map((note) => (note.id === updatedNote.id ? updatedNote : note));
        localStorage.setItem("standaloneNotes", JSON.stringify(next));
        return next;
      });
      return;
    }

    const currentKeepNotes = currentSyllabus.keepNotes || [];
    const updatedKeepNotes = currentKeepNotes.map((note) =>
      note.id === updatedNote.id ? updatedNote : note
    );
    const updatedSyllabus: Syllabus = {
      ...currentSyllabus,
      keepNotes: updatedKeepNotes,
    };
    setCurrentSyllabus(updatedSyllabus);
    setSyllabuses(prev => prev.map(s => s.id === updatedSyllabus.id ? updatedSyllabus : s));
    await saveSyllabus(updatedSyllabus);
  };

  // Delete a Keep Note from current syllabus or standalone notes
  const handleKeepDeleteNote = async (noteId: string) => {
    if (!currentSyllabus) {
      setStandaloneNotes((prev) => {
        const next = prev.filter((note) => note.id !== noteId);
        localStorage.setItem("standaloneNotes", JSON.stringify(next));
        return next;
      });
      return;
    }

    const currentKeepNotes = currentSyllabus.keepNotes || [];
    const updatedKeepNotes = currentKeepNotes.filter((note) => note.id !== noteId);
    const updatedSyllabus: Syllabus = {
      ...currentSyllabus,
      keepNotes: updatedKeepNotes,
    };
    setCurrentSyllabus(updatedSyllabus);
    setSyllabuses(prev => prev.map(s => s.id === updatedSyllabus.id ? updatedSyllabus : s));
    await saveSyllabus(updatedSyllabus);
  };

  // Logout
  const handleLogout = async () => {
    try {
      await authClient.signOut({});
      localStorage.removeItem("nocus_guest_mode");
      setGuestMode(false);
      setSyllabuses([]);
      setCurrentSyllabus(null);
      localStorage.removeItem("activeSyllabusId");
    } catch (err) {
      console.error("Sign out failed:", err);
    }
  };

  // Reset progress of current syllabus
  const handleResetSyllabus = () => {
    if (!currentSyllabus) return;
    setConfirmModal({
      isOpen: true,
      title: "Reset Progress",
      message: `Are you sure you want to reset all progress for "${currentSyllabus.subjectName}"? All checklist checkmarks will be cleared.`,
      confirmText: "Reset Progress",
      type: "warning",
      onConfirm: async () => {
        const resetUnits = currentSyllabus.units.map(unit => ({
          ...unit,
          topics: unit.topics.map(topic => ({
            ...topic,
            completed: false,
            completedAt: undefined
          }))
        }));

        const updated: Syllabus = {
          ...currentSyllabus,
          units: resetUnits,
          streak: 0,
          lastStudyDate: undefined
        };

        setCurrentSyllabus(updated);
        setSyllabuses(prev => prev.map(s => s.id === updated.id ? updated : s));
        await saveSyllabus(updated);
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
        addNotification(
          "Progress Reset 🔄",
          `All checklist progress has been reset for "${currentSyllabus.subjectName}".`,
          "warning"
        );
      }
    });
  };

  // Master Reset all progress, custom dates, and activities
  const handleMasterReset = () => {
    setConfirmModal({
      isOpen: true,
      title: "Master Reset",
      message: "Are you sure you want to reset all progress? This will clear all completed tasks, target dates, and activity history. This action cannot be undone.",
      confirmText: "Reset All",
      type: "danger",
      onConfirm: async () => {
        try {
          setSyncing(true);
          const resetSyllabuses = syllabuses.map((s) => ({
            ...s,
            streak: 0,
            lastStudyDate: undefined,
            examDate: undefined,
            keepNotes: [],
            units: s.units.map((unit) => ({
              ...unit,
              topics: unit.topics.map((topic) => ({
                ...topic,
                completed: false,
                completedAt: undefined,
                notes: undefined,
                targetDate: undefined,
                status: "pending",
              })),
            })),
          }));

          setSyllabuses(resetSyllabuses);
          if (currentSyllabus) {
            const updatedCurrent = resetSyllabuses.find(s => s.id === currentSyllabus.id) || null;
            setCurrentSyllabus(updatedCurrent);
          }

          localStorage.setItem("syllabuses", JSON.stringify(resetSyllabuses));

          if (user) {
            for (const s of resetSyllabuses) {
              await syncSyllabusToTurso(s, user.id);
            }
          }

          setConfirmModal(prev => ({ ...prev, isOpen: false }));
          addNotification(
            "Dashboard Reset 🔄",
            "Dashboard completely reset to default.",
            "success"
          );
        } catch (err) {
          console.error("Master Reset failed:", err);
          addNotification(
            "Reset Failed ⚠️",
            "Could not complete Master Reset. Please try again.",
            "warning"
          );
        } finally {
          setSyncing(false);
        }
      }
    });
  };

  // Delete specific syllabus
  const handleDeleteSyllabus = (id: string) => {
    const target = syllabuses.find(s => s.id === id);
    if (!target) return;

    setConfirmModal({
      isOpen: true,
      title: "Delete Subject",
      message: `Are you sure you want to delete "${target.subjectName}"? All tracking and study logs will be permanently erased.`,
      confirmText: "Delete",
      type: "danger",
      onConfirm: async () => {
        try {
          setSyncing(true);
          if (user) {
            await deleteSyllabusFromTurso(id, user.id);
          }

          const updatedList = syllabuses.filter(s => s.id !== id);
          setSyllabuses(updatedList);
          localStorage.setItem("syllabuses", JSON.stringify(updatedList));

          if (currentSyllabus?.id === id) {
            const nextActive = updatedList[0] || null;
            setCurrentSyllabus(nextActive);
            if (nextActive) {
              localStorage.setItem("activeSyllabusId", nextActive.id);
            } else {
              localStorage.removeItem("activeSyllabusId");
            }
          }
        } catch (err) {
          console.error("Error deleting syllabus:", err);
        } finally {
          setSyncing(false);
          setConfirmModal(prev => ({ ...prev, isOpen: false }));
        }
      }
    });
  };

  // Reset all application data (irrevocable)
  const handleResetAllData = () => {
    setConfirmModal({
      isOpen: true,
      title: "FACTORY RESET DATA",
      message: "Are you absolutely sure you want to delete ALL subjects, tracked unit topics, and keep notes? This will wipe both local and cloud databases. This action is completely irreversible.",
      confirmText: "Wipe All Data",
      type: "danger",
      onConfirm: async () => {
        try {
          setSyncing(true);
          if (user) {
            // Delete all from Turso
            for (const s of syllabuses) {
              await deleteSyllabusFromTurso(s.id, user.id);
            }
          }
          // Clear states
          setSyllabuses([]);
          setCurrentSyllabus(null);
          localStorage.removeItem("syllabuses");
          localStorage.removeItem("activeSyllabusId");
          setCurrentView("dashboard");
        } catch (err) {
          console.error("Error factory resetting data:", err);
        } finally {
          setSyncing(false);
          setConfirmModal(prev => ({ ...prev, isOpen: false }));
        }
      }
    });
  };

  // Import syllabuses list
  const handleImportData = async (importedList: Syllabus[]) => {
    try {
      setSyncing(true);
      // Link to user if logged in
      const linked = importedList.map(s => ({
        ...s,
        userId: user ? user.id : "guest"
      }));

      // Update Turso if logged in
      if (user) {
        for (const s of linked) {
          await syncSyllabusToTurso(s, user.id);
        }
      }

      const merged = [...linked, ...syllabuses.filter(s => !linked.some(l => l.id === s.id))];
      setSyllabuses(merged);

      if (!user) {
        localStorage.setItem("syllabuses", JSON.stringify(merged));
      }

      if (merged.length > 0) {
        setCurrentSyllabus(merged[0]);
        localStorage.setItem("activeSyllabusId", merged[0].id);
      }
    } catch (err) {
      console.error("Error importing syllabuses:", err);
    } finally {
      setSyncing(false);
    }
  };

  // Computed properties
  const allTopics = currentSyllabus ? currentSyllabus.units.flatMap((u) => u.topics) : [];
  const completedTopics = allTopics.filter((t) => t.completed);
  const remainingTopics = allTopics.filter((t) => !t.completed);

  const todayStr = new Date().toISOString().split("T")[0];
  const completedTodayList = allTopics.filter(
    (t) => t.completed && t.completedAt && t.completedAt.startsWith(todayStr)
  );

  const getPrimaryColorClasses = () => {
    switch (primaryColor) {
      case "violet":
        return {
          bg: "bg-violet-600 dark:bg-violet-500",
          bgHover: "hover:bg-violet-700 dark:hover:bg-violet-600",
          border: "border-violet-600 dark:border-violet-500",
          text: "text-violet-600 dark:text-violet-400",
          bgLight: "bg-violet-50 dark:bg-violet-950/45",
          borderLight: "border-violet-500/20",
          textHover: "hover:text-violet-700 dark:hover:text-violet-300",
          ring: "focus:ring-violet-500",
          bgLightHover: "hover:bg-violet-100 dark:hover:bg-violet-900/45",
          textLight: "text-violet-700 dark:text-violet-400"
        };
      case "emerald":
        return {
          bg: "bg-emerald-600 dark:bg-emerald-500",
          bgHover: "hover:bg-emerald-700 dark:hover:bg-emerald-600",
          border: "border-emerald-600 dark:border-emerald-500",
          text: "text-emerald-600 dark:text-emerald-400",
          bgLight: "bg-emerald-50 dark:bg-emerald-950/45",
          borderLight: "border-emerald-500/20",
          textHover: "hover:text-emerald-700 dark:hover:text-emerald-300",
          ring: "focus:ring-emerald-500",
          bgLightHover: "hover:bg-emerald-100 dark:hover:bg-emerald-900/45",
          textLight: "text-emerald-700 dark:text-emerald-400"
        };
      case "rose":
        return {
          bg: "bg-rose-600 dark:bg-rose-500",
          bgHover: "hover:bg-rose-700 dark:hover:bg-rose-600",
          border: "border-rose-600 dark:border-rose-500",
          text: "text-rose-600 dark:text-rose-400",
          bgLight: "bg-rose-50 dark:bg-rose-950/45",
          borderLight: "border-rose-500/20",
          textHover: "hover:text-rose-700 dark:hover:text-rose-300",
          ring: "focus:ring-rose-500",
          bgLightHover: "hover:bg-rose-100 dark:hover:bg-rose-900/45",
          textLight: "text-rose-700 dark:text-rose-400"
        };
      case "amber":
        return {
          bg: "bg-amber-500 dark:bg-amber-550",
          bgHover: "hover:bg-amber-600 dark:hover:bg-amber-500",
          border: "border-amber-500 dark:border-amber-500",
          text: "text-amber-600 dark:text-amber-400",
          bgLight: "bg-amber-50 dark:bg-amber-950/45",
          borderLight: "border-amber-500/20",
          textHover: "hover:text-amber-700 dark:hover:text-amber-300",
          ring: "focus:ring-amber-500",
          bgLightHover: "hover:bg-amber-100 dark:hover:bg-amber-900/45",
          textLight: "text-amber-700 dark:text-amber-400"
        };
      case "terracotta":
        return {
          bg: "bg-[#D5360C] dark:bg-[#EA580C]",
          bgHover: "hover:bg-[#B82E0A] dark:hover:bg-[#C2410C]",
          border: "border-[#D5360C] dark:border-[#EA580C]",
          text: "text-[#D5360C] dark:text-[#FB923C]",
          bgLight: "bg-[#D5360C]/10 dark:bg-[#D5360C]/20",
          borderLight: "border-[#D5360C]/25",
          textHover: "hover:text-[#B82E0A]",
          ring: "focus:ring-[#D5360C]",
          bgLightHover: "hover:bg-[#D5360C]/15 dark:hover:bg-[#D5360C]/30",
          textLight: "text-[#D5360C] dark:text-[#FB923C]"
        };
      case "indigo":
      default:
        return {
          bg: "bg-primary-app",
          bgHover: "hover:bg-primary-active-app",
          border: "border-primary-app",
          text: "text-primary-app",
          bgLight: "bg-primary-soft-app/25 dark:bg-primary-soft-app/10",
          borderLight: "border-primary-app/20",
          textHover: "hover:text-primary-active-app",
          ring: "focus:ring-primary-app",
          bgLightHover: "hover:bg-primary-soft-app/35 dark:hover:bg-primary-soft-app/20",
          textLight: "text-primary-app"
        };
    }
  };

  const pColor = getPrimaryColorClasses();

  const formatRelativeTime = (isoString: string) => {
    try {
      const date = new Date(isoString);
      const diffMs = Date.now() - date.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      if (diffMins < 1) return "Just now";
      if (diffMins < 60) return `${diffMins} mins ago`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `${diffHours} hours ago`;
      const diffDays = Math.floor(diffHours / 24);
      if (diffDays === 1) return "Yesterday";
      if (diffDays < 7) return `${diffDays} days ago`;
      return date.toLocaleDateString("en-US", { day: "numeric", month: "short" });
    } catch {
      return "Recently";
    }
  };

  const getRecentActivities = () => {
    const activities: Array<{
      id: string;
      type: "completed" | "started" | "note";
      title: string;
      detail: string;
      time: string;
      timestamp: number;
    }> = [];

    if (currentSyllabus) {
      currentSyllabus.units.forEach((unit) => {
        unit.topics.forEach((topic) => {
          if (topic.completed && topic.completedAt) {
            const compTime = new Date(topic.completedAt);
            activities.push({
              id: topic.id,
              type: "completed",
              title: `Completed "${topic.name}"`,
              detail: unit.name,
              time: formatRelativeTime(topic.completedAt),
              timestamp: compTime.getTime(),
            });
          }
          if (topic.notes) {
            activities.push({
              id: `note_${topic.id}`,
              type: "note",
              title: `Added note for "${topic.name}"`,
              detail: topic.notes,
              time: "Recently",
              timestamp: Date.now() - 3600000,
            });
          }
        });
      });

      if (currentSyllabus.keepNotes) {
        currentSyllabus.keepNotes.forEach((note) => {
          const noteTime = new Date(note.createdAt);
          activities.push({
            id: note.id,
            type: "note",
            title: `Created note "${note.title}"`,
            detail: note.content.substring(0, 40) + (note.content.length > 40 ? "..." : ""),
            time: formatRelativeTime(note.createdAt),
            timestamp: noteTime.getTime(),
          });
        });
      }
    }

    if (activities.length === 0 && !currentSyllabus) {
      const time1 = new Date(Date.now() - 7200000).toISOString();
      const time2 = new Date(Date.now() - 18000000).toISOString();
      const time3 = new Date(Date.now() - 86400000).toISOString();
      activities.push({
        id: "mock1",
        type: "completed",
        title: 'Completed "Database Management System - Keys"',
        detail: "DBMS - Chapter 3",
        time: formatRelativeTime(time1),
        timestamp: Date.now() - 7200000,
      });
      activities.push({
        id: "mock2",
        type: "started",
        title: 'Started "Operating System - CPU Scheduling"',
        detail: "Operating System - Chapter 2",
        time: formatRelativeTime(time2),
        timestamp: Date.now() - 18000000,
      });
      activities.push({
        id: "mock3",
        type: "note",
        title: 'Added new note in "Computer Networks - TCP/IP"',
        detail: "Computer Networks - Chapter 4",
        time: formatRelativeTime(time3),
        timestamp: Date.now() - 86400000,
      });
    }

    return activities.sort((a, b) => b.timestamp - a.timestamp);
  };

  const getUpcomingTasks = () => {
    const tasks: Array<{
      id: string;
      unitId?: string;
      topicId?: string;
      unitName: string;
      topicName: string;
      date: string;
      targetDate?: string;
      statusColor: string;
    }> = [];

    if (currentSyllabus) {
      let count = 0;
      for (const unit of currentSyllabus.units) {
        for (const topic of unit.topics) {
          if (!topic.completed && topic.targetDate) {
            let formattedDate = "";
            try {
              const [yr, mo, dy] = topic.targetDate.split("-").map(Number);
              const tDate = new Date(yr, mo - 1, dy);
              formattedDate = tDate.toLocaleDateString("en-US", { day: "numeric", month: "short" });
            } catch (err) {
              formattedDate = topic.targetDate;
            }

            const statusColors = ["bg-emerald-500", "bg-amber-500", "bg-rose-500"];
            tasks.push({
              id: topic.id,
              unitId: unit.id,
              topicId: topic.id,
              unitName: unit.name,
              topicName: topic.name,
              date: formattedDate,
              targetDate: topic.targetDate,
              statusColor: statusColors[count % statusColors.length],
            });
            count++;
          }
        }
      }
    }

    if (tasks.length === 0 && !currentSyllabus) {
      tasks.push({
        id: "mock-task-1",
        unitName: "DBMS - Normalization",
        topicName: "Third Normal Form & BCNF",
        date: "24 May",
        targetDate: "2026-05-24",
        statusColor: "bg-green-500",
      });
      tasks.push({
        id: "mock-task-2",
        unitName: "Operating System - Processes",
        topicName: "Process Synchronization & Semaphores",
        date: "26 May",
        targetDate: "2026-05-26",
        statusColor: "bg-amber-500",
      });
      tasks.push({
        id: "mock-task-3",
        unitName: "CN - Flow Control",
        topicName: "Sliding Window Protocols",
        date: "28 May",
        targetDate: "2026-05-28",
        statusColor: "bg-rose-500",
      });
    }

    return tasks;
  };

  const getCounts = () => {
    const total = allTopics.length;
    const completed = completedTopics.length;
    const inProgress = allTopics.filter((t) => !t.completed && (t.notes || (t as any).bookmarked)).length;

    const pending = Math.max(0, total - completed - inProgress);
    return { completed, inProgress, pending, total };
  };

  const handleToggleBookmark = async (unitId: string, topicId: string) => {
    if (!currentSyllabus) return;

    let toggledTopicName = "";
    let isBookmarkedNow = false;
    currentSyllabus.units.forEach((unit) => {
      if (unit.id === unitId) {
        unit.topics.forEach((topic) => {
          if (topic.id === topicId) {
            toggledTopicName = topic.name;
            isBookmarkedNow = !(topic as any).bookmarked;
          }
        });
      }
    });

    if (toggledTopicName) {
      if (isBookmarkedNow) {
        addNotification(
          "Topic Bookmarked ⭐",
          `"${toggledTopicName}" has been added to your bookmarks list for quick access.`,
          "info"
        );
      } else {
        addNotification(
          "Bookmark Removed",
          `"${toggledTopicName}" has been removed from bookmarks.`,
          "info"
        );
      }
    }

    const updatedUnits = currentSyllabus.units.map((unit) => {
      if (unit.id !== unitId) return unit;
      return {
        ...unit,
        topics: unit.topics.map((topic) => {
          if (topic.id !== topicId) return topic;
          return {
            ...topic,
            bookmarked: !(topic as any).bookmarked,
          };
        }),
      };
    });

    const updatedSyllabus: Syllabus = {
      ...currentSyllabus,
      units: updatedUnits,
    };

    setCurrentSyllabus(updatedSyllabus);
    setSyllabuses((prev) => prev.map((s) => (s.id === updatedSyllabus.id ? updatedSyllabus : s)));
    await saveSyllabus(updatedSyllabus);
  };

  const handleToggleUnitBookmark = async (unitId: string) => {
    if (!currentSyllabus) return;

    let toggledUnitName = "";
    let isBookmarkedNow = false;
    currentSyllabus.units.forEach((unit) => {
      if (unit.id === unitId) {
        toggledUnitName = unit.name;
        isBookmarkedNow = !unit.bookmarked;
      }
    });

    if (toggledUnitName) {
      if (isBookmarkedNow) {
        addNotification(
          "Unit Bookmarked ⭐",
          `Unit "${toggledUnitName}" has been added to your bookmarks list.`,
          "info"
        );
      } else {
        addNotification(
          "Unit Bookmark Removed",
          `Unit "${toggledUnitName}" has been removed from bookmarks.`,
          "info"
        );
      }
    }

    const updatedUnits = currentSyllabus.units.map((unit) => {
      if (unit.id !== unitId) return unit;
      return {
        ...unit,
        bookmarked: !unit.bookmarked,
      };
    });

    const updatedSyllabus: Syllabus = {
      ...currentSyllabus,
      units: updatedUnits,
    };

    setCurrentSyllabus(updatedSyllabus);
    setSyllabuses((prev) => prev.map((s) => (s.id === updatedSyllabus.id ? updatedSyllabus : s)));
    await saveSyllabus(updatedSyllabus);
  };

  const renderSidebarNavItems = () => {
    const navItems = [
      { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
      { id: "checklist", label: "Syllabus Checklist", icon: ListTodo },
      { id: "analytics", label: "Analytics & Progress", icon: LineChart },
      { id: "notes", label: "Study Notes", icon: FileText, badge: currentSyllabus ? (currentSyllabus.keepNotes?.length || 0) : standaloneNotes.length },
      { id: "calendar", label: "Study Calendar", icon: Calendar },
      { id: "vault", label: "PDF Library", icon: FolderArchive },
      { id: "bookmarks", label: "Bookmarks", icon: Star, badge: currentSyllabus ? (currentSyllabus.units.filter(u => u.bookmarked).length + currentSyllabus.units.flatMap(u => u.topics).filter((t: any) => t.bookmarked).length) : 0 },
      { id: "settings", label: "Settings", icon: Settings },
    ];

    return (
      <div className="space-y-1.5 font-sans">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeSidebarTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                setActiveSidebarTab(item.id as any);
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-full text-xs font-semibold transition-all duration-250 cursor-pointer hover:scale-[1.01] active:scale-[0.99] ${isActive
                ? "liquid-glass text-[#E5C17B] !rounded-full !border-[rgba(229,193,123,0.32)]"
                : "text-white/[0.68] hover:bg-white/[0.06] hover:text-white hover:translate-x-0.5"
                }`}
            >
              <div className="flex items-center gap-3">
                <span className={isActive ? "rave-circle-btn !w-7 !h-7" : "w-7 h-7 flex items-center justify-center"}>
                  <Icon className="w-4 h-4 transition-all" />
                </span>
                <span className={isActive ? "font-bold text-[#E5C17B]" : ""}>{item.label}</span>
              </div>
              {item.badge !== undefined && item.badge > 0 && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[9px] font-black transition-colors ${isActive
                    ? "bg-[#E5C17B] text-[#0A0A0C]"
                    : "bg-white/10 text-white/[0.72]"
                    }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        {/* Divider and Subject List as per Design System */}
        <div className="my-4 border-t border-hairline-soft-app" />
        <div className="px-4 mb-2 text-[10px] font-bold uppercase tracking-wider text-muted-soft-app">My Subjects</div>
        <div className="space-y-1.5 px-1.5">
          {syllabuses.length === 0 ? (
            <div className="px-3 py-2.5 text-[11px] text-muted-soft-app italic font-sans">No subjects yet</div>
          ) : (
            syllabuses.map((s, idx) => {
              const isSelected = currentSyllabus?.id === s.id;

              // Extract initials for the premium circular badge
              const cleanName = s.subjectName.trim();
              let initials = "";
              const upper = cleanName.toUpperCase();
              if (upper.includes("ELECTROMAGNETIC FIELD") || upper === "ELECTROMAGNETIC") initials = "EM";
              else if (upper.includes("ENGLISH")) initials = "EN";
              else if (upper.includes("MATHEMATICS") || upper.includes("MATH")) initials = "MA";
              else if (upper.includes("CONTROL SYSTEM")) initials = "CS";
              else if (upper.includes("ELECTRICAL MACHINE")) initials = "EI";
              else {
                const parts = cleanName.split(/\s+/);
                if (parts.length >= 2) {
                  initials = (parts[0][0] + parts[1][0]).toUpperCase();
                } else {
                  initials = cleanName.substring(0, 2).toUpperCase();
                }
              }

              return (
                <button
                  key={s.id}
                  onClick={() => {
                    setCurrentSyllabus(s);
                    localStorage.setItem("activeSyllabusId", s.id);
                    setActiveSidebarTab("checklist");
                  }}
                  className={`group w-full flex items-center gap-3 px-3 py-2.5 text-xs rounded-[14px] transition-all duration-200 text-left cursor-pointer outline-hidden backdrop-blur-[24px] border ${
                    isSelected
                      ? "bg-[rgba(229,193,123,0.08)] border-[rgba(229,193,123,0.45)] text-white font-semibold"
                      : "bg-white/[0.05] border-white/[0.12] border-t-[rgba(229,193,123,0.28)] text-white/[0.78] hover:border-[rgba(229,193,123,0.45)] hover:bg-white/[0.08] hover:text-white"
                  }`}
                >
                  {/* Warm Champagne Smoked Glass Initials Badge */}
                  <div
                    className="w-[30px] h-[30px] rounded-full flex items-center justify-center font-bold text-[10px] tracking-wider shrink-0 transition-transform duration-200 group-hover:scale-105"
                    style={{
                      background: "rgba(229, 193, 123, 0.14)",
                      border: "1px solid rgba(229, 193, 123, 0.35)",
                      color: "#E5C17B",
                    }}
                  >
                    {initials}
                  </div>

                  {/* Elegant Truncating Text */}
                  <span className={`truncate transition-colors duration-200 ${isSelected ? "text-white font-semibold" : "text-white/[0.82] group-hover:text-white"}`}>
                    {s.subjectName}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    );
  };

  const renderWeeklyStreakDots = () => {
    const theme = getThemeConfig(primaryColor);
    const daysOfWeek = ["M", "T", "W", "T", "F", "S", "S"];
    const today = new Date();
    const currentDay = today.getDay();
    const mondayOffset = currentDay === 0 ? -6 : 1 - currentDay;

    const monday = new Date(today);
    monday.setDate(today.getDate() + mondayOffset);

    return (
      <div className="flex justify-between items-center gap-1.5 mt-3.5">
        {daysOfWeek.map((dayLabel, index) => {
          const checkDate = new Date(monday);
          checkDate.setDate(monday.getDate() + index);
          const dateStr = checkDate.toISOString().split("T")[0];

          const hasCompletedOnDay = allTopics.some(
            (t) => t.completed && t.completedAt && t.completedAt.startsWith(dateStr)
          );
          const isCheckDayToday = today.toDateString() === checkDate.toDateString();

          return (
            <div key={index} className="flex flex-col items-center gap-1">
              <span className={`text-[9px] font-black tracking-wider ${isCheckDayToday ? `${theme.text} font-bold` : "text-slate-400"}`}>
                {dayLabel}
              </span>
              <div
                className={`w-2.5 h-2.5 rounded-full transition-all ${hasCompletedOnDay
                  ? `${theme.bg} shadow-sm ${theme.shadow}`
                  : isCheckDayToday
                    ? `border-2 ${theme.borderPrimary}`
                    : "bg-slate-200 dark:bg-slate-800"
                  }`}
              />
            </div>
          );
        })}
      </div>
    );
  };

  const theme = getThemeConfig(primaryColor);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-bg-app flex flex-col items-center justify-center font-sans p-4">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center p-1 shadow-2xl shadow-primary-app/20 animate-pulse">
            <img src="/nocus-logo.png" alt="nocus logo" className="w-full h-full object-contain" />
          </div>
          <div className="flex flex-col items-center leading-none gap-0.5">
            <span className="text-[9px] font-extrabold uppercase tracking-widest text-primary-app font-mono">beta</span>
            <span className="font-sans text-xl font-black tracking-tight text-ink-app">nocus</span>
          </div>
          <div className="flex items-center gap-2 bg-card-app/60 px-3.5 py-1.5 rounded-full border border-hairline-soft-app mt-2">
            <Loader2 className="w-3.5 h-3.5 text-primary-app animate-spin" />
            <span className="text-[10px] font-bold text-muted-app uppercase tracking-widest">Loading nocus...</span>
          </div>
        </div>
      </div>
    );
  }

  if (!user && !guestMode) {
    return (
      <LandingPage
        onEnterGuest={() => {
          try {
            localStorage.setItem("nocus_guest_mode", "1");
          } catch {}
          setGuestMode(true);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-bg-app text-body-app flex transition-colors duration-300 font-sans">
      {/* 1. Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 w-60 bg-bg-app flex flex-col hidden lg:flex select-none border-r border-hairline-soft-app">
        {/* Brand Header */}
        <div 
          onClick={() => setActiveSidebarTab("dashboard")}
          className="h-24 flex items-center gap-3 px-6 shrink-0 cursor-pointer hover:opacity-85 transition-opacity"
          role="button"
          tabIndex={0}
          title="Return to Home Dashboard"
        >
          <div className="w-10 h-10 rounded-xl flex items-center justify-center overflow-hidden shrink-0 shadow-md shadow-primary-app/20 p-0.5">
            <img src="/nocus-logo.png" alt="nocus logo" className="w-full h-full object-contain" />
          </div>
          <div className="flex flex-col justify-center leading-none">
            <span className="text-[9px] font-extrabold uppercase tracking-widest text-primary-app font-mono leading-none mb-1 select-none">
              beta
            </span>
            <span className="font-sans text-xl font-black tracking-tight text-ink-app leading-none">
              nocus
            </span>
          </div>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 px-4 py-2 space-y-1 overflow-y-auto">
          {renderSidebarNavItems()}
        </nav>

        {/* Sidebar Footer with Streak Badge & Profile */}
        <div className="p-4.5 border-t border-hairline-soft-app bg-transparent space-y-4">
          <div className="p-3 bg-card-app/60 border border-hairline-soft-app rounded-2xl flex items-center justify-between">
            <div className="space-y-0.5">
              <div className="flex items-center gap-1">
                <span className="text-xs">🔥</span>
                <span className="text-xs font-black text-ink-app">{currentSyllabus?.streak || 0} Days</span>
              </div>
              <div className="text-[9px] font-bold uppercase text-muted-soft-app tracking-wider leading-none">Daily Streak</div>
            </div>
            <button
              onClick={() => setAvatarModalOpen(true)}
              className="w-8.5 h-8.5 rounded-full overflow-hidden border border-primary-app/20 relative cursor-pointer hover:opacity-80 transition-all flex items-center justify-center bg-primary-soft-app/20 shrink-0"
              title="Change Profile Avatar"
            >
              {customAvatar ? (
                <img src={customAvatar} alt="Avatar" className="w-full h-full object-cover" />
              ) : user?.user_metadata?.avatar_url ? (
                <img src={user.user_metadata.avatar_url} alt="Avatar" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <div className="w-full h-full bg-primary-soft-app text-primary-app flex items-center justify-center font-bold text-xs">
                  {(user?.user_metadata?.full_name || "Scholar").charAt(0).toUpperCase()}
                </div>
              )}
            </button>
          </div>
        </div>
      </aside>

      {/* 2. Mobile Sidebar Drawer Overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSidebarOpen(false)}
              className="absolute inset-0 bg-black/65 backdrop-blur-sm"
            />

            {/* Sidebar content panel */}
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 220 }}
              className="absolute inset-y-0 left-0 w-60 flex flex-col p-4 z-10"
              style={{
                background: "rgba(12, 12, 15, 0.95)",
                backdropFilter: "blur(40px) saturate(160%)",
                WebkitBackdropFilter: "blur(40px) saturate(160%)",
                borderRight: "1px solid rgba(255, 255, 255, 0.12)",
                boxShadow: "0 24px 60px rgba(0, 0, 0, 0.9)",
              }}
            >
              <div className="flex items-center justify-between pb-4 border-b border-hairline-soft-app">
                <div 
                  onClick={() => {
                    setActiveSidebarTab("dashboard");
                    setSidebarOpen(false);
                  }}
                  className="flex items-center gap-2.5 cursor-pointer hover:opacity-85 transition-opacity"
                  role="button"
                  tabIndex={0}
                  title="Return to Home Dashboard"
                >
                  <div className="w-8 h-8 rounded-xl flex items-center justify-center overflow-hidden shrink-0 shadow-sm p-0.5">
                    <img src="/nocus-logo.png" alt="nocus logo" className="w-full h-full object-contain" />
                  </div>
                  <div className="flex flex-col justify-center leading-none">
                    <span className="text-[8px] font-extrabold uppercase tracking-widest text-primary-app font-mono leading-none mb-0.5">
                      beta
                    </span>
                    <span className="font-sans text-lg font-black tracking-tight text-ink-app leading-none">
                      nocus
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setSidebarOpen(false)}
                  className="p-1.5 rounded-full hover:bg-card-app text-muted-app hover:text-ink-app cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <nav className="flex-1 py-4 space-y-1 overflow-y-auto">
                {renderSidebarNavItems()}
              </nav>

              <div className="p-4 border-t border-hairline-soft-app flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-card-app flex items-center justify-center">
                    <Flame className="w-4 h-4 text-primary-app animate-pulse" />
                  </div>
                  <div>
                    <div className="text-[9px] uppercase font-bold text-muted-soft-app tracking-wide leading-none">Daily Streak</div>
                    <div className="text-xs font-serif font-bold text-ink-app mt-0.5">{currentSyllabus?.streak || 0} Days</div>
                  </div>
                </div>
                <button
                  onClick={() => setAvatarModalOpen(true)}
                  className="w-8 h-8 rounded-full overflow-hidden border border-hairline-app relative cursor-pointer"
                >
                  {customAvatar ? (
                    <img src={customAvatar} alt="Avatar" className="w-full h-full object-cover" />
                  ) : user?.user_metadata?.avatar_url ? (
                    <img src={user.user_metadata.avatar_url} alt="Avatar" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <div className="w-full h-full bg-primary-soft-app text-primary-app flex items-center justify-center font-bold text-xs">
                      {(user?.user_metadata?.full_name || "Scholar").charAt(0).toUpperCase()}
                    </div>
                  )}
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* 3. Main Content Container */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen lg:pl-60">
        {/* Top Header Row (Navbar) */}
        <header className="sticky top-0 z-50 bg-[rgba(12,12,15,0.45)] backdrop-blur-[24px] border-b border-white/[0.07] px-4 sm:px-7 py-2 sm:py-0 min-h-[52px] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3 transition-colors duration-200">
          {/* Row 1 on Mobile / Full Header Container on Desktop */}
          <div className="flex items-center justify-between gap-2 sm:gap-4 w-full sm:w-auto flex-1 min-w-0">
            <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-xl border border-hairline-app text-muted-app hover:bg-card-app cursor-pointer shrink-0"
                aria-label="Open menu"
              >
                <Menu className="w-4.5 h-4.5" />
              </button>

              {/* Mobile Branding (Row 1 Left) */}
              <div
                className="flex sm:hidden items-center gap-2 cursor-pointer select-none"
                onClick={() => setActiveSidebarTab("dashboard")}
              >
                <div className="w-7 h-7 rounded-lg overflow-hidden shrink-0">
                  <img src="/nocus-logo.png" alt="nocus logo" className="w-full h-full object-contain" />
                </div>
                <div className="flex items-baseline gap-1 leading-none">
                  <span className="font-sans text-base font-black tracking-tight text-ink-app">nocus</span>
                  <span className="text-[8px] font-extrabold uppercase tracking-widest text-primary-app font-mono">beta</span>
                </div>
              </div>

              {/* Universal Search on Left Side of Header */}
              <UniversalSearch
                syllabuses={syllabuses}
                currentSyllabus={currentSyllabus}
                standaloneNotes={standaloneNotes}
                onNavigate={(tab) => setActiveSidebarTab(tab as any)}
                onSelectSyllabus={(syllabusId, targetTab) => {
                  const found = syllabuses.find((s) => s.id === syllabusId);
                  if (found) {
                    setCurrentSyllabus(found);
                    localStorage.setItem("activeSyllabusId", found.id);
                  }
                  if (targetTab) {
                    setActiveSidebarTab(targetTab as any);
                  }
                }}
              />
            </div>

            <div className="flex items-center gap-3 shrink-0">
            {/* Parsing/Processing Syllabus Indicator */}
            {uploadState.loading && (
              <span className="w-9 h-9 rounded-full text-[#E5C17B] flex items-center justify-center bg-[rgba(229,193,123,0.12)] border border-[rgba(229,193,123,0.3)] select-none" title="Processing Syllabus...">
                <Loader2 className="w-4 h-4 animate-spin" style={{ color: "#E5C17B" }} />
              </span>
            )}





            {/* Bell Indicator */}
            <div className="relative" ref={notificationsRef}>
              <button
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                className={`w-8 h-8 rounded-full flex items-center justify-center border cursor-pointer relative transition-all duration-200 hover:scale-105 active:scale-95 bg-white/[0.06] text-white ${
                  notificationsOpen
                    ? "border-[rgba(229,193,123,0.5)] bg-[rgba(229,193,123,0.14)]"
                    : "border-white/[0.12] hover:border-[rgba(229,193,123,0.4)] hover:bg-[rgba(229,193,123,0.12)]"
                }`}
                title="Notifications"
              >
                <Bell className={`w-3.5 h-3.5 transition-transform duration-300 ${notificationsOpen ? "scale-110 rotate-12" : ""}`} />
                {notifications.some((n) => !n.read) && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#E5C17B] ring-2 ring-[#0A0A0C]" />
                )}
              </button>

              <AnimatePresence>
                {notificationsOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 12, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.95 }}
                    transition={{ duration: 0.15, ease: "easeOut" }}
                    className="fixed sm:absolute top-16 sm:top-auto left-4 right-4 sm:left-auto sm:right-0 mt-3 sm:w-96 liquid-overlay rounded-2xl overflow-hidden z-[999] origin-top-right max-w-full sm:max-w-none"
                    style={{
                      background: "rgba(12, 12, 15, 0.96)",
                      backdropFilter: "blur(40px) saturate(160%)",
                      WebkitBackdropFilter: "blur(40px) saturate(160%)",
                      border: "1px solid rgba(255, 255, 255, 0.14)",
                      borderTopColor: "rgba(229, 193, 123, 0.3)",
                      boxShadow: "0 24px 54px rgba(0, 0, 0, 0.9)",
                    }}
                  >
                    {/* Header */}
                    <div className="px-4 py-3 border-b border-white/[0.08] bg-white/[0.03] flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-white uppercase tracking-wider">
                          Notifications
                        </span>
                        {notifications.filter((n) => !n.read).length > 0 && (
                          <span className={`px-1.5 py-0.5 text-[10px] font-bold rounded-full ${theme.badge}`}>
                            {notifications.filter((n) => !n.read).length} new
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        {notifications.length > 0 && (
                          <button
                            onClick={clearAllNotifications}
                            className="text-[11px] font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                          >
                            Clear all
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Notification List */}
                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-150 dark:divide-slate-800/40">
                      {notifications.length > 0 ? (
                        notifications.map((notif) => (
                          <div
                            key={notif.id}
                            onClick={() => markNotificationAsRead(notif.id)}
                            className={`p-4 transition-colors cursor-pointer relative group flex gap-3 ${notif.read
                              ? "hover:bg-slate-50/60 dark:hover:bg-slate-900/20"
                              : `${theme.badge} hover:brightness-95`
                              }`}
                          >
                            {/* Unread indicator dot */}
                            {!notif.read && (
                              <span className={`absolute left-1.5 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full ${theme.bg}`} />
                            )}

                            {/* Type Icon */}
                            <div className="shrink-0 mt-0.5">
                              {notif.type === "success" ? (
                                <div className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                </div>
                              ) : notif.type === "warning" ? (
                                <div className="p-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-500">
                                  <AlertCircle className="w-3.5 h-3.5" />
                                </div>
                              ) : (
                                <div className={`p-1.5 rounded-lg ${theme.badge}`}>
                                  <Sparkles className="w-3.5 h-3.5" />
                                </div>
                              )}
                            </div>

                            {/* Message Body */}
                            <div className="flex-1 min-w-0 pr-4">
                              <h4 className={`text-xs font-bold truncate ${notif.read ? "text-slate-800 dark:text-slate-200" : "text-slate-950 dark:text-white"
                                }`}>
                                {notif.title}
                              </h4>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed break-words">
                                {notif.message}
                              </p>
                              <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 mt-1 block">
                                {formatRelativeTime(notif.timestamp)}
                              </span>
                            </div>

                            {/* Individual Delete Button */}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                e.preventDefault();
                                clearNotification(notif.id);
                              }}
                              className="absolute right-3 top-3 p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/80 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity duration-150 cursor-pointer"
                              title="Clear notification"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))
                      ) : (
                        <div className="py-12 px-4 flex flex-col items-center justify-center text-center">
                          <div
                            className="w-12 h-12 rounded-full flex items-center justify-center mb-3"
                            style={{
                              background: "rgba(255, 255, 255, 0.06)",
                              border: "1px solid rgba(229, 193, 123, 0.25)",
                            }}
                          >
                            <Bell className="w-5 h-5" style={{ color: "#E5C17B" }} />
                          </div>
                          <h4 className="text-xs font-bold text-white">
                            No notifications yet
                          </h4>
                          <p className="text-[11px] text-white/[0.58] mt-1 max-w-[200px]">
                            We'll ping you here when you complete study milestones!
                          </p>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Recent Activity Shortcut */}
            <div className="relative" ref={activityDropdownRef}>
              <button
                onClick={() => setActivityDropdownOpen(!activityDropdownOpen)}
                className={`w-8 h-8 rounded-full flex items-center justify-center border cursor-pointer relative transition-all duration-200 hover:scale-105 active:scale-95 bg-white/[0.06] text-white ${
                  activityDropdownOpen
                    ? "border-[rgba(229,193,123,0.5)] bg-[rgba(229,193,123,0.14)]"
                    : "border-white/[0.12] hover:border-[rgba(229,193,123,0.4)] hover:bg-[rgba(229,193,123,0.12)]"
                }`}
                title="Recent Activity"
              >
                <History className={`w-3.5 h-3.5 transition-transform duration-300 ${activityDropdownOpen ? "scale-110 rotate-12" : ""}`} />
              </button>

              <AnimatePresence>
                {activityDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 12, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.95 }}
                    transition={{ duration: 0.15, ease: "easeOut" }}
                    className="fixed sm:absolute top-16 sm:top-auto left-4 right-4 sm:left-auto sm:right-0 mt-3 sm:w-96 liquid-overlay rounded-2xl overflow-hidden z-[999] origin-top-right max-w-full sm:max-w-none"
                    style={{
                      background: "rgba(12, 12, 15, 0.96)",
                      backdropFilter: "blur(40px) saturate(160%)",
                      WebkitBackdropFilter: "blur(40px) saturate(160%)",
                      border: "1px solid rgba(255, 255, 255, 0.14)",
                      borderTopColor: "rgba(229, 193, 123, 0.3)",
                      boxShadow: "0 24px 54px rgba(0, 0, 0, 0.9)",
                    }}
                  >
                    {/* Header */}
                    <div className="px-4 py-3 border-b border-white/[0.08] bg-white/[0.03] flex items-center justify-start">
                      <div className="flex items-center gap-2">
                        <History className="w-4 h-4" style={{ color: "#E5C17B" }} />
                        <span className="font-bold text-xs text-white uppercase tracking-wider">
                          Recent Activity
                        </span>
                      </div>
                    </div>

                    {/* Activity Feed List */}
                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-150 dark:divide-slate-800/40">
                      {getRecentActivities().length > 0 ? (
                        getRecentActivities().slice(0, 8).map((act) => {
                          let iconBg = "bg-status-complete-bg-app text-status-complete-app";
                          if (act.type === "note") {
                            iconBg = "bg-status-due-soon-bg-app text-status-due-soon-app";
                          } else if (act.type === "started") {
                            iconBg = "bg-primary-soft-app/20 text-primary-app";
                          }

                          return (
                            <div key={act.id} className="p-4 flex items-start gap-3.5 hover:bg-slate-50/60 dark:hover:bg-slate-900/20 transition-colors">
                              <div className={`w-9 h-9 rounded-xl ${iconBg} flex items-center justify-center shrink-0 mt-0.5`}>
                                {act.type === "note" ? (
                                  <FileText className="w-4 h-4" />
                                ) : (
                                  <CheckCircle2 className="w-4 h-4" />
                                )}
                              </div>
                              <div className="flex-1 min-w-0 flex flex-col justify-between">
                                <div className="w-full">
                                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200 whitespace-normal break-normal leading-relaxed">
                                    {act.title}
                                  </p>
                                  <p className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold whitespace-normal break-normal mt-1 leading-relaxed">
                                    {act.detail}
                                  </p>
                                </div>

                                <div className="flex items-center justify-end gap-3 mt-2 shrink-0 self-end">
                                  <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 whitespace-nowrap">
                                    {act.time}
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <div className="py-12 px-4 flex flex-col items-center justify-center text-center">
                          <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-2xl text-slate-400 dark:text-slate-600 mb-3 border border-slate-100 dark:border-slate-800">
                            <History className="w-6 h-6 stroke-1.25" />
                          </div>
                          <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                            No recent activity
                          </h4>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 max-w-[200px]">
                            Your completed or updated study tasks will show up here instantly!
                          </p>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* User Profile Pill */}
            {user ? (
              <button
                type="button"
                onClick={() => setActiveSidebarTab("settings")}
                className="flex items-center gap-2 h-8 p-0.5 pr-3 rounded-full bg-white/[0.06] hover:bg-white/[0.10] border border-white/[0.12] hover:border-[rgba(229,193,123,0.35)] transition-all duration-200 cursor-pointer"
                title="Profile & Settings"
              >
                <div className="w-6.5 h-6.5 rounded-full overflow-hidden border border-[rgba(229,193,123,0.55)] shrink-0">
                  {customAvatar ? (
                    <img src={customAvatar} alt="Avatar" className="w-full h-full object-cover" />
                  ) : user.user_metadata?.avatar_url ? (
                    <img src={user.user_metadata.avatar_url} alt="Avatar" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <div className={`w-full h-full bg-gradient-to-r ${theme.gradient} text-[#0A0A0C] flex items-center justify-center font-bold text-[11px]`}>
                      {user.user_metadata?.full_name?.charAt(0).toUpperCase() || "U"}
                    </div>
                  )}
                </div>
                <span className="hidden sm:inline text-xs font-bold text-white">
                  {user.user_metadata?.full_name || "Scholar"}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  try {
                    localStorage.removeItem("nocus_guest_mode");
                  } catch {}
                  setGuestMode(false);
                }}
                className="flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-gradient-to-r from-[#F3D59B] to-[#D4A857] text-[#0A0A0C] hover:brightness-105 font-bold text-xs cursor-pointer transition-all"
              >
                <LogIn className="w-3.5 h-3.5" style={{ color: "#0A0A0C" }} />
                <span>Sign In</span>
              </button>
            )}
          </div>
        </div>

          {/* Row 2 on Mobile (when currentSyllabus exists): Full-Width Dedicated Subject Selector */}
          {currentSyllabus && (
            <div className="sm:hidden w-full relative" ref={mobileHeaderDropdownRef}>
              <button
                type="button"
                onClick={() => setHeaderDropdownOpen(!headerDropdownOpen)}
                className={`w-full flex items-center justify-between px-3.5 py-2 bg-card-app/95 hover:bg-card-strong-app border border-hairline-app rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs ${
                  headerDropdownOpen ? `ring-2 ${theme.ring} ${theme.borderPrimary}` : ""
                }`}
                title="Switch Active Subject"
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <div className="w-5 h-5 rounded-md bg-primary-soft-app text-primary-app flex items-center justify-center text-[10px] shrink-0 font-bold">
                    📚
                  </div>
                  <span className="truncate text-ink-app font-sans text-xs font-bold text-left">
                    {currentSyllabus.subjectName}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 ml-2">
                  <span className="text-[10px] font-mono text-muted-app font-normal">
                    {syllabuses.length > 1 ? "Switch" : "Subject"}
                  </span>
                  <ChevronDown className={`w-3.5 h-3.5 text-muted-app transition-transform duration-200 ${headerDropdownOpen ? "rotate-180" : ""}`} />
                </div>
              </button>

              {/* Mobile Subject Dropdown Menu */}
              {headerDropdownOpen && (
                <div className="absolute left-0 right-0 top-full mt-2 w-full liquid-overlay rounded-2xl py-1 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="px-3.5 py-2 border-b border-hairline-soft-app flex items-center justify-between">
                    <p className="text-[10px] font-extrabold text-muted-soft-app uppercase tracking-wider">
                      Select Subject
                    </p>
                    <span className={`text-[9px] font-bold ${theme.badge} px-2 py-0.5 rounded-full`}>
                      {syllabuses.length} {syllabuses.length === 1 ? "Subject" : "Subjects"}
                    </span>
                  </div>
                  <div className="max-h-56 overflow-y-auto py-1 scrollbar-thin">
                    {syllabuses.map((s) => {
                      const isSelected = s.id === currentSyllabus.id;
                      const sTopics = s.units?.flatMap((u) => u.topics) || [];
                      const sCompleted = sTopics.filter((t) => t.completed).length;
                      const sPct = sTopics.length > 0 ? Math.round((sCompleted / sTopics.length) * 100) : 0;

                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {
                            setCurrentSyllabus(s);
                            localStorage.setItem("activeSyllabusId", s.id);
                            setHeaderDropdownOpen(false);
                            addNotification(
                              "Subject Changed! 🔄",
                              `Switched active subject to "${s.subjectName}".`,
                              "info"
                            );
                          }}
                          className={`w-full text-left px-3.5 py-2.5 hover:bg-card-app/60 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                            isSelected ? "bg-card-app/30" : ""
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <p className={`text-xs font-bold truncate ${isSelected ? `${theme.text}` : "text-ink-app"}`}>
                              {s.subjectName}
                            </p>
                            <div className="flex items-center gap-2 mt-1">
                              <div className="flex-1 h-1 bg-card-app rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full bg-gradient-to-r ${theme.gradient}`}
                                  style={{ width: `${sPct}%` }}
                                />
                              </div>
                              <span className="text-[9px] font-medium text-muted-app">{sPct}% done</span>
                            </div>
                          </div>
                          {isSelected && <Check className={`w-3.5 h-3.5 ${theme.text} shrink-0`} />}
                        </button>
                      );
                    })}
                  </div>
                  <div className="p-1.5 border-t border-hairline-soft-app bg-card-app/30">
                    <button
                      type="button"
                      onClick={() => {
                        setHeaderDropdownOpen(false);
                        setIsAddingCourse(true);
                      }}
                      className="w-full py-1.5 px-3 text-xs font-bold text-violet-600 dark:text-violet-400 hover:bg-violet-500/10 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add New Subject</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </header>

        {/* Dynamic View Main Box */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 pt-7 sm:pt-8 pb-32 sm:pb-28 lg:pb-10">
          {isAddingCourse ? (
            <div className="max-w-3xl mx-auto space-y-6">
              <button
                onClick={() => setIsAddingCourse(false)}
                className="flex items-center gap-1.5 text-xs font-bold text-white/[0.58] hover:text-white transition-all duration-150 bg-white/[0.06] border border-white/[0.12] hover:border-[rgba(229,193,123,0.35)] px-3.5 py-2 rounded-full shadow-sm cursor-pointer hover:scale-[1.02] active:scale-[0.98]"
              >
                ← Back to Dashboard
              </button>
              <div className="text-center pt-2 pb-4">
                <div className="inline-flex p-4 rounded-2xl bg-white/[0.05] border border-[rgba(229,193,123,0.25)] mb-4">
                  <GraduationCap className="w-8 h-8" style={{ color: "#E5C17B" }} />
                </div>
                <h1 className="text-3xl font-black text-white font-sans tracking-tight">
                  Track a New Subject
                </h1>
                <p className="mt-2 text-sm text-white/[0.58] max-w-lg mx-auto font-sans leading-relaxed">
                  Load another syllabus to track multiple subjects or classes concurrently in your active dashboard.
                </p>
              </div>

              <SyllabusUpload
                onSyllabusParsed={handleSyllabusParsed}
                uploadState={uploadState}
                setUploadState={setUploadState}
                onProcessFile={handleProcessFile}
                onProcessText={handleProcessText}
                onScanImages={handleScanImages}
              />
            </div>
          ) : (
            <AnimatePresence mode="wait">
              {(() => {
                if (!currentSyllabus && activeSidebarTab === "dashboard") {
                  return (
                    <motion.div
                      key="upload-landing"
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -15 }}
                      transition={{ duration: 0.2 }}
                      className="max-w-3xl mx-auto space-y-6"
                    >
                      <div className="text-center pt-2 pb-6">
                        <div className="inline-flex p-4 rounded-2xl bg-white/[0.05] border border-[rgba(229,193,123,0.25)] mb-4">
                          <GraduationCap className="w-8 h-8" style={{ color: "#E5C17B" }} />
                        </div>
                        <h1 className="text-3xl font-black text-white font-sans tracking-tight">
                          AI Syllabus Tracker & Planner
                        </h1>
                        <p className="mt-2 text-sm text-white/[0.58] max-w-lg mx-auto font-sans leading-relaxed">
                          Transform any messy subject syllabus or syllabus text into an actionable study checklist instantly. Set goals, count down to exams, and build learning habits.
                        </p>
                      </div>

                      <SyllabusUpload
                        onSyllabusParsed={handleSyllabusParsed}
                        uploadState={uploadState}
                        setUploadState={setUploadState}
                        onProcessFile={handleProcessFile}
                        onProcessText={handleProcessText}
                        onScanImages={handleScanImages}
                      />

                    </motion.div>
                  );
                }

                switch (activeSidebarTab) {
                  case "dashboard": {
                    const counts = getCounts();
                    const recentActivities = getRecentActivities();
                    const upcomingTasks = getUpcomingTasks();
                    const currentPercent = counts.total > 0 ? Math.round((counts.completed / counts.total) * 100) : 0;

                    return (
                      <motion.div
                        key="dashboard-view"
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -15 }}
                        transition={{ duration: 0.2 }}
                      >
                        <DashboardView
                          syllabus={currentSyllabus}
                          syllabuses={syllabuses}
                          onSelectSyllabus={(id) => {
                            const found = syllabuses.find(s => s.id === id);
                            if (found) {
                              setCurrentSyllabus(found);
                              localStorage.setItem("activeSyllabusId", found.id);
                            }
                          }}
                          onAddCourse={() => setIsAddingCourse(true)}
                          user={user}
                          onNavigate={(tab) => setActiveSidebarTab(tab as any)}
                          completedCount={counts.completed}
                          inProgressCount={counts.inProgress}
                          pendingCount={counts.pending}
                          totalCount={counts.total}
                          recentActivities={recentActivities}
                          onToggleTopic={handleToggleTopic}
                          upcomingTasks={upcomingTasks}
                          primaryColor={primaryColor}
                          onUpdateTopicAndUnit={handleUpdateTopicAndUnit}
                          onUndoActivity={handleUndoTopicCompletion}
                          onDeleteSyllabus={handleDeleteSyllabus}
                        />
                      </motion.div>
                    );
                  }

                  case "checklist":
                    return (
                      <motion.div
                        key="checklist-view"
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -15 }}
                        transition={{ duration: 0.2 }}
                        className="space-y-6"
                      >
                        {/* Subject Overview Row */}
                        {currentSyllabus && (
                          <div className="bg-surface-app border border-hairline-soft-app p-5 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                            <div>
                              <div className="text-[10px] font-bold text-muted-soft-app uppercase tracking-wider">
                                Currently Viewing Checklist
                              </div>
                              <h1 className="text-xl font-bold text-ink-app font-serif tracking-tight mt-0.5">
                                {currentSyllabus.subjectName}
                              </h1>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                onClick={handleResetSyllabus}
                                className="px-3.5 py-1.5 bg-card-app hover:bg-opacity-85 text-ink-app font-semibold text-xs rounded-full border border-hairline-app flex items-center gap-1.5 transition-all cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                Reset Progress
                              </button>
                            </div>
                          </div>
                        )}

                        <SyllabusChecklist
                          syllabus={currentSyllabus}
                          onToggleTopic={handleToggleTopic}
                          onUpdateTopicNotes={handleUpdateTopicNotes}
                          onToggleBookmark={handleToggleBookmark}
                          onToggleUnitBookmark={handleToggleUnitBookmark}
                        />
                      </motion.div>
                    );

                  case "notes":
                    return (
                      <motion.div
                        key="notes-view"
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -15 }}
                        transition={{ duration: 0.2 }}
                      >
                        <KeepNotes
                          notes={currentSyllabus ? (currentSyllabus.keepNotes || []) : standaloneNotes}
                          onAddNote={handleKeepAddNote}
                          onUpdateNote={handleKeepUpdateNote}
                          onDeleteNote={handleKeepDeleteNote}
                        />
                      </motion.div>
                    );

                  case "analytics":
                    return (
                      <motion.div
                        key="analytics-view"
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -15 }}
                        transition={{ duration: 0.2 }}
                        className="space-y-6"
                      >
                        <ProgressStats
                          syllabus={currentSyllabus}
                          completedCount={completedTopics.length}
                          totalTopicsCount={allTopics.length}
                          completedTodayCount={completedTodayList.length}
                          onUpdateExamDate={handleUpdateExamDate}
                          onUpdateDailyTarget={handleUpdateDailyTarget}
                          onToggleTopic={handleToggleTopic}
                          onUpdatePlannedTopics={handleUpdatePlannedTopics}
                          primaryColor={primaryColor}
                          onAddCourse={() => {
                            setActiveSidebarTab("dashboard");
                            setIsAddingCourse(true);
                          }}
                        />
                        <ProgressCharts syllabus={currentSyllabus} />
                      </motion.div>
                    );

                  case "calendar":
                    return (
                      <motion.div
                        key="calendar-view"
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -15 }}
                        transition={{ duration: 0.2 }}
                      >
                        <StudyCalendar
                          syllabus={currentSyllabus}
                          onUpdateExamDate={handleUpdateExamDate}
                        />
                      </motion.div>
                    );

                  case "bookmarks": {
                    const bookmarkedTopics: Array<{
                      unitId: string;
                      unitName: string;
                      topic: Topic;
                    }> = [];
                    if (currentSyllabus) {
                      currentSyllabus.units.forEach((unit) => {
                        unit.topics.forEach((topic) => {
                          if ((topic as any).bookmarked) {
                            bookmarkedTopics.push({
                              unitId: unit.id,
                              unitName: unit.name,
                              topic,
                            });
                          }
                        });
                      });
                    }

                    return (
                      <motion.div
                        key="bookmarks-view"
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -15 }}
                        transition={{ duration: 0.2 }}
                      >
                        <BookmarksView
                          syllabus={currentSyllabus}
                          onToggleTopic={handleToggleTopic}
                          onToggleBookmark={handleToggleBookmark}
                          onToggleUnitBookmark={handleToggleUnitBookmark}
                        />
                      </motion.div>
                    );
                  }

                  case "vault":
                    return (
                      <motion.div
                        key="vault-view"
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -15 }}
                        transition={{ duration: 0.2 }}
                      >
                        <VaultView user={user} />
                      </motion.div>
                    );

                  case "settings":
                    return (
                      <motion.div
                        key="settings-view"
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -15 }}
                        transition={{ duration: 0.2 }}
                      >
                        <AccountSettings
                          user={user}
                          syllabuses={syllabuses}
                          onBack={() => setActiveSidebarTab("dashboard")}
                          onLogout={handleLogout}
                          onResetAllData={handleResetAllData}
                          onImportData={handleImportData}
                          weeklyTarget={weeklyTarget}
                          onUpdateWeeklyTarget={handleUpdateWeeklyTarget}
                          primaryColor={primaryColor}
                          onUpdatePrimaryColor={handleUpdatePrimaryColor}
                          darkMode={darkMode}
                          onToggleDarkMode={toggleDarkMode}
                          customAvatar={customAvatar}
                          onUpdateCustomAvatar={handleUpdateCustomAvatar}
                          onTriggerCloudBackup={handleTriggerCloudBackup}
                          themeStyle={themeStyle}
                          onUpdateThemeStyle={handleUpdateThemeStyle}
                        />
                      </motion.div>
                    );

                  case "help":
                    return (
                      <motion.div
                        key="help-view"
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -15 }}
                        transition={{ duration: 0.2 }}
                      >
                        <HelpSupportView />
                      </motion.div>
                    );

                  default:
                    return null;
                }
              })()}
            </AnimatePresence>
          )}
        </main>
      </div>

      {/* 4. Custom Accessible Confirmation Modal */}
      <AnimatePresence>
        {confirmModal.isOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
              className="absolute inset-0 bg-slate-950/40 backdrop-blur-xs"
            />

            {/* Modal Container */}
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 15 }}
              transition={{ duration: 0.15, ease: "easeOut" }}
              className="relative w-full max-w-md overflow-hidden rounded-[20px] p-6 space-y-5 z-10"
              style={{
                background: "rgba(12, 12, 15, 0.96)",
                backdropFilter: "blur(40px) saturate(160%)",
                WebkitBackdropFilter: "blur(40px) saturate(160%)",
                border: "1px solid rgba(255, 255, 255, 0.14)",
                borderTopColor: "rgba(229, 193, 123, 0.3)",
                boxShadow: "0 28px 60px rgba(0, 0, 0, 0.9)",
              }}
            >
              <div className="space-y-2">
                <h3 className="text-lg font-bold text-white font-sans">
                  {confirmModal.title}
                </h3>
                <p className="text-sm text-white/[0.62] leading-relaxed">
                  {confirmModal.message}
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/[0.08]">
                <button
                  onClick={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
                  className="text-xs font-semibold text-white rounded-full transition-all cursor-pointer hover:brightness-110"
                  style={{
                    padding: "10px 22px",
                    background: "rgba(255, 255, 255, 0.07)",
                    border: "1px solid rgba(255, 255, 255, 0.14)",
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={confirmModal.onConfirm}
                  className="text-xs font-bold rounded-full transition-all cursor-pointer hover:brightness-110 active:scale-95"
                  style={
                    confirmModal.type === "danger"
                      ? {
                          padding: "10px 22px",
                          background: "linear-gradient(135deg, #DC2626 0%, #991B1B 100%)",
                          color: "#FFFFFF",
                          borderTop: "1px solid rgba(255, 255, 255, 0.2)",
                          boxShadow: "0 8px 20px rgba(220, 38, 38, 0.25)",
                        }
                      : {
                          padding: "10px 22px",
                          background: "linear-gradient(135deg, #F3D59B 0%, #D4A857 100%)",
                          color: "#0A0A0C",
                          boxShadow: "0 8px 20px rgba(229, 193, 123, 0.22)",
                        }
                  }
                >
                  {confirmModal.confirmText}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 5. Custom Auth Error Modal */}
      <AnimatePresence>
        {authError && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setAuthError(null)}
              className="absolute inset-0 bg-slate-950/40 backdrop-blur-xs"
            />

            {/* Modal Container */}
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 15 }}
              transition={{ duration: 0.15, ease: "easeOut" }}
              className="relative w-full max-w-md overflow-hidden rounded-3xl border border-slate-150 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl space-y-5 z-10"
            >
              <div className="flex items-start gap-4">
                <div className="p-3 bg-amber-50 dark:bg-amber-950/30 text-amber-500 dark:text-amber-400 rounded-2xl border border-amber-500/10">
                  <AlertCircle className="w-6 h-6 shrink-0" />
                </div>
                <div className="space-y-1.5 flex-1">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white font-display">
                    Sign-In Interrupted
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {authError}
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-2">
                <button
                  onClick={() => setAuthError(null)}
                  className="px-4.5 py-2.5 sm:py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors text-center"
                >
                  Continue in Guest Mode
                </button>
                <a
                  href={window.location.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setAuthError(null)}
                  className="px-5 py-2.5 sm:py-2 text-xs font-bold text-white bg-primary-app hover:bg-primary-active-app rounded-full transition-all shadow-sm shadow-primary-app/15 flex items-center justify-center gap-1.5 text-center"
                >
                  <CloudLightning className="w-3.5 h-3.5" />
                  Open in New Tab
                </a>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 6. Profile Avatar Customizer Modal */}
      <AnimatePresence>
        {avatarModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setAvatarModalOpen(false)}
              className="absolute inset-0 bg-slate-950/45 backdrop-blur-xs"
            />

            {/* Modal Container */}
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 15 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="relative w-full max-w-lg overflow-hidden rounded-3xl z-10"
              style={{
                background: "rgba(14, 14, 18, 0.94)",
                backdropFilter: "blur(40px) saturate(160%)",
                WebkitBackdropFilter: "blur(40px) saturate(160%)",
                border: "1px solid rgba(255, 255, 255, 0.14)",
                borderTopColor: "rgba(229, 193, 123, 0.3)",
                boxShadow: "0 28px 60px rgba(0, 0, 0, 0.85)",
              }}
            >
              {/* Header */}
              <div className="flex items-center justify-between p-5 border-b border-white/[0.08]">
                <div className="flex items-center gap-3">
                  <div
                    className="p-2.5 rounded-xl flex items-center justify-center"
                    style={{
                      background: "rgba(255, 255, 255, 0.05)",
                      border: "1px solid rgba(229, 193, 123, 0.28)",
                    }}
                  >
                    <Camera className="w-4.5 h-4.5" style={{ color: "#E5C17B" }} />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-white font-sans uppercase tracking-wider">
                      Customize Profile Avatar
                    </h3>
                    <p className="text-[10px] font-medium text-white/[0.58] mt-0.5">
                      Upload a custom profile photo (JPG, PNG, GIF, SVG)
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setAvatarModalOpen(false)}
                  className="w-8 h-8 rounded-full bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-white/60 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Content Panel */}
              <div className="p-6">
                <div className="space-y-4">
                  {/* File Upload Zone */}
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragActive(true);
                    }}
                    onDragLeave={() => setDragActive(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragActive(false);
                      if (e.dataTransfer.files?.[0]) {
                        handleAvatarFile(e.dataTransfer.files[0]);
                      }
                    }}
                    onClick={() => document.getElementById("avatar-file-input")?.click()}
                    className="rounded-2xl p-8 flex flex-col items-center justify-center gap-3 transition-all cursor-pointer group"
                    style={{
                      background: dragActive ? "rgba(229, 193, 123, 0.09)" : "rgba(255, 255, 255, 0.04)",
                      border: dragActive ? "1.5px dashed rgba(229, 193, 123, 0.65)" : "1.5px dashed rgba(229, 193, 123, 0.35)",
                    }}
                  >
                    <div
                      className="p-3.5 rounded-full group-hover:scale-110 transition-all duration-300"
                      style={{
                        background: "rgba(255, 255, 255, 0.07)",
                        border: "1px solid rgba(255, 255, 255, 0.14)",
                      }}
                    >
                      <Upload className="w-6 h-6 text-white" />
                    </div>
                    <div className="text-center space-y-1">
                      <p className="text-xs font-bold text-white">
                        Drag & drop image here or <span className="text-[#E5C17B] underline decoration-[rgba(229,193,123,0.45)]">browse</span>
                      </p>
                      <p className="text-[10px] font-medium text-white/[0.58]">
                        Supports JPG, PNG, GIF, SVG up to 5MB
                      </p>
                    </div>
                    <input
                      id="avatar-file-input"
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files?.[0]) {
                          handleAvatarFile(e.target.files[0]);
                        }
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between px-5 py-4 border-t border-white/[0.08] bg-white/[0.03]">
                <button
                  onClick={() => {
                    handleUpdateCustomAvatar("");
                    setAvatarModalOpen(false);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-white/60 hover:text-amber-300 hover:bg-white/[0.06] rounded-full transition-colors cursor-pointer"
                >
                  Reset to Default
                </button>
                <button
                  onClick={() => setAvatarModalOpen(false)}
                  className="px-5 py-2 text-xs font-bold text-white rounded-full bg-white/[0.10] hover:bg-white/[0.16] border border-white/[0.15] transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Splash Screen & Welcome Tour Modals */}
      <AnimatePresence>
        {showSplash && (
          <motion.div
            key="splash-screen"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: "easeInOut" }}
            className="fixed inset-0 bg-slate-900/98 dark:bg-slate-950/99 z-[9999] flex flex-col items-center justify-center text-white"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1, duration: 0.4 }}
              className="text-center flex flex-col items-center"
            >
              <div className={`w-16 h-16 rounded-3xl bg-gradient-to-tr ${theme.gradient || "from-violet-600 to-fuchsia-600"} flex items-center justify-center text-white font-black text-2xl shadow-2xl mb-6`}>
                S
              </div>
              <h1 className="text-3xl md:text-4xl font-black font-display tracking-tight text-white mb-2">
                Syllabus Tracker
              </h1>
              <p className="text-slate-400 font-medium text-xs md:text-sm tracking-wide mb-8">
                Organize • Plan • Master
              </p>

              {/* Subtle loading animation */}
              <div className="w-48 h-1 bg-slate-800 rounded-full overflow-hidden relative">
                <motion.div
                  initial={{ left: "-100%" }}
                  animate={{ left: "100%" }}
                  transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
                  className={`absolute top-0 bottom-0 w-1/2 bg-gradient-to-r ${theme.gradient || "from-violet-500 to-fuchsia-500"} rounded-full`}
                />
              </div>
            </motion.div>
          </motion.div>
        )}

        {showTour && (
          <div key="tour-modal-overlay" className="fixed inset-0 z-[9998] flex items-center justify-center p-4 bg-slate-900/60 dark:bg-slate-950/85 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="liquid-overlay rounded-3xl overflow-hidden flex flex-col w-11/12 md:w-2/3 lg:max-w-lg"
            >
              {/* Top colored accent line */}
              <div className={`h-1.5 bg-gradient-to-r ${theme.gradient || "from-violet-500 to-fuchsia-500"}`} />

              {/* Step content */}
              <div className="p-6 md:p-8 flex-1 flex flex-col items-center text-center">
                {/* Step Indicators */}
                <div className="flex gap-2 mb-6">
                  {[1, 2, 3].map((step) => (
                    <div
                      key={step}
                      className={`h-1.5 rounded-full transition-all duration-300 ${tourStep === step
                        ? `w-8 ${theme.bg || "bg-violet-600"}`
                        : "w-2 bg-slate-200 dark:bg-slate-800"
                        }`}
                    />
                  ))}
                </div>

                <AnimatePresence mode="wait">
                  {tourStep === 1 && (
                    <motion.div
                      key="tour-step-1"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ duration: 0.2 }}
                      className="flex flex-col items-center"
                    >
                      <div className="w-16 h-16 rounded-2xl bg-violet-100 dark:bg-violet-950/30 text-violet-600 dark:text-violet-400 flex items-center justify-center mb-6 border border-violet-200 dark:border-violet-900/50 shadow-xs">
                        <GraduationCap className="w-8 h-8" />
                      </div>
                      <h2 className="text-xl md:text-2xl font-black text-slate-800 dark:text-white font-display tracking-tight mb-2">
                        Welcome to Syllabus Tracker!
                      </h2>
                      <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed max-w-sm">
                        Transform messy subject outlines, PDF syllabuses, or raw curriculum text into beautiful, structured, and interactive study checklists instantly. Set custom goals, track streaks, and master your classes.
                      </p>
                    </motion.div>
                  )}

                  {tourStep === 2 && (
                    <motion.div
                      key="tour-step-2"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ duration: 0.2 }}
                      className="flex flex-col items-center"
                    >
                      <div className="w-16 h-16 rounded-2xl bg-emerald-100 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-6 border border-emerald-200 dark:border-emerald-900/50 shadow-xs">
                        <CheckCircle2 className="w-8 h-8" />
                      </div>
                      <h2 className="text-xl md:text-2xl font-black text-slate-800 dark:text-white font-display tracking-tight mb-2">
                        Track your Progress
                      </h2>
                      <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed max-w-sm">
                        Check off subtopics as you complete them, star or bookmark key units to study them later, and watch your visual progress charts grow. Dynamic habit metrics keep your daily streak alive!
                      </p>
                    </motion.div>
                  )}

                  {tourStep === 3 && (
                    <motion.div
                      key="tour-step-3"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ duration: 0.2 }}
                      className="flex flex-col items-center"
                    >
                      <div className="w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-6 border border-amber-200 dark:border-amber-900/50 shadow-xs">
                        <Calendar className="w-8 h-8" />
                      </div>
                      <h2 className="text-xl md:text-2xl font-black text-slate-800 dark:text-white font-display tracking-tight mb-2">
                        Never miss a deadline
                      </h2>
                      <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed max-w-sm">
                        Plan ahead! Set target due dates for important assignments or exams, synchronize study events with your calendar view, and write custom research notes alongside your checklist in real-time.
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Footer buttons with touch targets at least 44px (h-11 is 44px) */}
              <div className="px-6 py-5 bg-slate-50/50 dark:bg-slate-900/10 border-t border-slate-150 dark:border-slate-800/40 flex items-center justify-between gap-3">
                {tourStep > 1 ? (
                  <button
                    onClick={() => setTourStep(tourStep - 1)}
                    className="h-11 px-5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-bold text-xs hover:bg-slate-100 dark:hover:bg-slate-900 active:scale-95 transition-all cursor-pointer min-w-[80px]"
                  >
                    Back
                  </button>
                ) : (
                  <button
                    onClick={handleCompleteTour}
                    className="h-11 px-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 font-bold text-xs active:scale-95 transition-all cursor-pointer"
                  >
                    Skip Tour
                  </button>
                )}

                <div className="flex gap-2">
                  {tourStep < 3 ? (
                    <>
                      <button
                        onClick={handleCompleteTour}
                        className="h-11 px-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 font-bold text-xs active:scale-95 transition-all cursor-pointer hidden sm:block"
                      >
                        Skip
                      </button>
                      <button
                        onClick={() => setTourStep(tourStep + 1)}
                        className={`h-11 px-6 rounded-xl ${theme.bg || "bg-violet-600"} ${theme.bgHover || "hover:bg-violet-700"} text-white font-bold text-xs active:scale-95 shadow-md ${theme.shadow} transition-all cursor-pointer min-w-[100px]`}
                      >
                        Next
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={handleCompleteTour}
                      className={`h-11 px-6 rounded-xl bg-gradient-to-r ${theme.gradient || "from-violet-600 to-fuchsia-600"} text-white font-bold text-xs active:scale-95 shadow-md ${theme.shadow} transition-all cursor-pointer min-w-[120px]`}
                    >
                      Finish
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>


      {/* ====== MOBILE LIQUID GLASS BOTTOM SWITCH BAR ====== */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50">
        <div className="relative mx-3 mb-3 rounded-[28px] overflow-hidden liquid-dock">
          {/* Specular champagne top highlight line */}
          <div
            className="absolute top-0 left-6 right-6 h-[1px] bg-gradient-to-r from-transparent via-[#F3D59B]/55 to-transparent pointer-events-none"
            aria-hidden="true"
          />

          <div className="flex items-center justify-around px-2 py-2">
            {[
              { id: "dashboard",  label: "Home",      icon: LayoutDashboard },
              { id: "checklist",  label: "Syllabus",  icon: ListTodo },
              { id: "notes",      label: "Notes",     icon: FileText,
                badge: currentSyllabus ? (currentSyllabus.keepNotes?.length || 0) : standaloneNotes.length },
              { id: "analytics",  label: "Stats",     icon: LineChart },
              { id: "settings",   label: "Settings",  icon: Settings },
            ].map((item) => {
              const Icon = item.icon;
              const isActive = activeSidebarTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveSidebarTab(item.id as any);
                    setSidebarOpen(false);
                  }}
                  className="relative flex flex-col items-center justify-center gap-1 px-3 py-1.5 min-w-[58px] cursor-pointer select-none transition-all duration-250 active:scale-90 rounded-2xl"
                >
                  {/* Liquid gliding champagne glass pill */}
                  {isActive && (
                    <motion.span
                      layoutId="bottom-liquid-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-2xl bg-[rgba(229,193,123,0.14)] border border-[rgba(243,213,155,0.32)] shadow-[inset_0_1px_0_rgba(243,213,155,0.35),0_4px_16px_rgba(0,0,0,0.45)]"
                    />
                  )}

                  {/* Icon with optional badge */}
                  <span className={`relative z-10 flex items-center justify-center transition-transform duration-250 ${isActive ? "rave-circle-btn !w-8 !h-8 scale-105" : "w-8 h-8"}`}>
                    <Icon
                      width={18}
                      height={18}
                      className="shrink-0 transition-all duration-250"
                      style={{
                        color: isActive ? "#0A0A0C" : "#FFFFFF",
                      }}
                    />
                    {item.badge !== undefined && item.badge > 0 && (
                      <span
                        className="absolute -top-1 -right-1 min-w-[14px] h-[14px] rounded-full bg-[#E5C17B] text-[#0A0A0C] text-[8px] font-black flex items-center justify-center px-[3px] leading-none shadow"
                      >
                        {item.badge > 9 ? "9+" : item.badge}
                      </span>
                    )}
                  </span>

                  <span className={`relative z-10 text-[10px] font-semibold tracking-tight ${isActive ? "text-[#E5C17B]" : "text-white/[0.58]"}`}>
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
          {/* iPhone home indicator safe-area padding */}
          <div className="h-safe-bottom" style={{ height: "env(safe-area-inset-bottom, 0px)" }} />
        </div>
      </nav>

    </div>
  );
}
