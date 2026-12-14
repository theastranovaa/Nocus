import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  RefreshControl,
  Modal,
  TextInput,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system";
import * as Haptics from "expo-haptics";
import {
  CheckCircle2,
  BookOpen,
  Plus,
  Sparkles,
  Clock,
  X,
  Cloud,
  FileUp,
  Image as ImageIcon,
  StickyNote,
  Calendar,
  BarChart3,
  GraduationCap,
  ChevronDown,
  ListTodo,
  RefreshCw,
  Flame,
  LogIn,
  Search,
  Star,
  FolderArchive,
  Timer,
  Trash2,
} from "lucide-react-native";
import { authClient } from "../../src/lib/auth-client";
import { useSyllabuses } from "../../src/context/SyllabusContext";
import {
  parseSyllabusPdfBase64,
  parseSyllabusWithAi,
  scanSyllabusImages,
} from "../../src/lib/api";
import type { Syllabus } from "@shared/types";
import { ObsidianBackdrop } from "../../src/components/ObsidianBackdrop";
import { UniversalSearchModal } from "../../src/components/UniversalSearchModal";
import { MobileTopHeader } from "../../src/components/MobileTopHeader";

const QUOTES = [
  { quote: "Success is the sum of small efforts, repeated day in and day out.", author: "Robert Collier" },
  { quote: "It does not matter how slowly you go as long as you do not stop.", author: "Confucius" },
  { quote: "The secret of getting ahead is getting started.", author: "Mark Twain" },
  { quote: "Your focus determines your reality.", author: "Qui-Gon Jinn" },
  { quote: "Quiet minds build powerful dreams. Keep your focus sharp.", author: "Dreamer's Code" },
];

export default function DashboardScreen() {
  const { data: sessionData } = authClient.useSession();
  const user = sessionData?.user;
  const router = useRouter();
  const {
    syllabuses,
    activeSyllabus,
    setActiveSyllabusId,
    loading,
    syncing,
    refreshSyllabuses,
    toggleTopic,
    addSyllabus,
    deleteSyllabus,
    activities,
  } = useSyllabuses();

  const [now, setNow] = useState(() => new Date());
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [uploadMode, setUploadMode] = useState<"pdf" | "image" | "text">("pdf");
  const [rawText, setRawText] = useState("");
  const [parsing, setParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);

  const greetingText = useMemo(() => {
    const h = now.getHours();
    if (h < 12) return "Good morning";
    if (h < 18) return "Good afternoon";
    return "Good evening";
  }, [now]);

  const formattedTime = useMemo(
    () => now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    [now],
  );
  const formattedDate = useMemo(
    () => now.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }).toUpperCase(),
    [now],
  );

  const daysUntilExam = useMemo(() => {
    if (!activeSyllabus?.examDate) return null;
    const diff = new Date(activeSyllabus.examDate).getTime() - new Date().setHours(0, 0, 0, 0);
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  }, [activeSyllabus?.examDate]);

  const stats = useMemo(() => {
    if (!activeSyllabus) {
      return {
        total: 0,
        completed: 0,
        inProgress: 0,
        remaining: 0,
        bookmarked: 0,
        pct: 0,
        nextTask: null as { unitId: string; unitName: string; topicId: string; topicName: string; targetDate?: string } | null,
      };
    }
    let total = 0;
    let completed = 0;
    let inProgress = 0;
    let bookmarked = 0;
    let nextTask: { unitId: string; unitName: string; topicId: string; topicName: string; targetDate?: string } | null = null;

    for (const unit of activeSyllabus.units) {
      const unitHasDone = unit.topics.some((t) => t.completed);
      for (const topic of unit.topics) {
        total++;
        if (topic.bookmarked) bookmarked++;
        if (topic.completed) {
          completed++;
        } else {
          if (unitHasDone) inProgress++;
          if (!nextTask) {
            nextTask = {
              unitId: unit.id,
              unitName: unit.name,
              topicId: topic.id,
              topicName: topic.name,
              targetDate: topic.targetDate,
            };
          }
        }
      }
    }
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, inProgress, remaining: total - completed, bookmarked, pct, nextTask };
  }, [activeSyllabus]);

  const saveParsedSyllabus = async (parsed: {
    subjectName: string;
    units: { name: string; topics: { name: string }[] }[];
  }) => {
    const ts = Date.now();
    const newSyllabus: Syllabus = {
      id: `syl_${ts}`,
      userId: user?.id ?? "guest",
      subjectName: parsed.subjectName || "Untitled Course",
      createdAt: new Date().toISOString(),
      dailyTarget: 4,
      streak: 1,
      units: (parsed.units || []).map((u, ui) => ({
        id: `unit_${ts}_${ui}`,
        name: u.name,
        topics: (u.topics || []).map((t, ti) => ({
          id: `top_${ts}_${ui}_${ti}`,
          name: t.name,
          completed: false,
        })),
      })),
    };
    await addSyllabus(newSyllabus);
    setRawText("");
    setAddModalOpen(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  };

  const handleParseSyllabus = async () => {
    if (!rawText.trim()) return;
    setParseError(null);
    setParsing(true);
    try {
      const parsed = await parseSyllabusWithAi(rawText.trim());
      if (!parsed) {
        setParseError("Could not parse syllabus. Check your connection.");
        return;
      }
      await saveParsedSyllabus(parsed);
    } finally {
      setParsing(false);
    }
  };

  const handlePickPdf = async () => {
    setParseError(null);
    const res = await DocumentPicker.getDocumentAsync({
      type: "application/pdf",
      copyToCacheDirectory: true,
    });
    if (res.canceled || !res.assets?.[0]) return;
    const asset = res.assets[0];
    setParsing(true);
    try {
      const base64 = await FileSystem.readAsStringAsync(asset.uri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      const parsed = await parseSyllabusPdfBase64(base64, asset.mimeType || "application/pdf");
      if (!parsed) {
        setParseError("Could not extract syllabus from this PDF.");
        return;
      }
      await saveParsedSyllabus(parsed);
    } catch {
      setParseError("Failed to read or parse PDF.");
    } finally {
      setParsing(false);
    }
  };

  const handlePickImage = async () => {
    setParseError(null);
    const res = await DocumentPicker.getDocumentAsync({
      type: ["image/png", "image/jpeg"],
      copyToCacheDirectory: true,
    });
    if (res.canceled || !res.assets?.[0]) return;
    const asset = res.assets[0];
    setParsing(true);
    try {
      const base64 = await FileSystem.readAsStringAsync(asset.uri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      const parsed = await scanSyllabusImages([{ base64, mimeType: asset.mimeType || "image/jpeg" }]);
      if (!parsed) {
        setParseError("Could not extract syllabus from this image.");
        return;
      }
      await saveParsedSyllabus(parsed);
    } catch {
      setParseError("Failed to scan syllabus image.");
    } finally {
      setParsing(false);
    }
  };

  const displayName = user?.name?.split(" ")[0] || "Scholar";
  const currentQuote = QUOTES[quoteIdx];

  return (
    <SafeAreaView className="flex-1 bg-[#0A0A0C]" style={{ flex: 1, backgroundColor: "#0A0A0C" }} edges={["top"]}>
      <ObsidianBackdrop />

      {/* Top Mobile App Header with Website Hamburger Sidebar Drawer */}
      <MobileTopHeader onOpenAddModal={() => setAddModalOpen(true)} />

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerClassName="px-4 pt-4 pb-28 gap-4"
        refreshControl={
          <RefreshControl refreshing={syncing && !loading} onRefresh={refreshSyllabuses} tintColor="#E5C17B" />
        }
      >
        {/* 1. Universal Search Bar Pill (like Web Mobile View) */}
        <Pressable
          onPress={() => setSearchOpen(true)}
          className="bg-[#121216]/90 border border-white/15 rounded-2xl px-3.5 py-2.5 flex-row items-center gap-2.5"
        >
          <Search size={15} color="#E5C17B" />
          <Text className="flex-1 text-xs text-white/50">
            Search topics, notes, subjects, or jump to a page...
          </Text>
        </Pressable>

        {/* 2. Welcome Hero Greeting Card with Live Clock */}
        <View className="bg-[#121216]/90 border border-white/15 rounded-3xl p-4 flex-row items-center justify-between gap-3">
          <View className="flex-1 gap-1.5">
            <Text className="text-lg font-bold text-white leading-tight">
              {greetingText}, <Text className="text-[#E5C17B]">{displayName}</Text>!
            </Text>
            <View className="flex-row flex-wrap items-center gap-2">
              {activeSyllabus?.examDate && (
                <Pressable
                  onPress={() => router.push("/calendar")}
                  className="flex-row items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E5C17B]/15 border border-[#E5C17B]/35"
                >
                  <Calendar size={11} color="#E5C17B" />
                  <Text className="text-[10px] font-bold text-[#E5C17B]">
                    {daysUntilExam !== null && daysUntilExam >= 0
                      ? `${daysUntilExam}d left (${activeSyllabus.examDate})`
                      : `Exam: ${activeSyllabus.examDate}`}
                  </Text>
                </Pressable>
              )}
              {activeSyllabus && (
                <View className="flex-row items-center gap-1 px-2 py-0.5 rounded-full bg-white/5 border border-white/10">
                  <Flame size={10} color="#E5C17B" />
                  <Text className="text-[10px] font-bold text-white/75">
                    {activeSyllabus.streak || 1}d streak
                  </Text>
                </View>
              )}
            </View>
          </View>

          <View className="flex-row items-center gap-2 px-3 py-1.5 rounded-2xl border border-white/10 bg-[#16161C]">
            <Clock size={14} color="#E5C17B" />
            <View>
              <Text className="text-xs font-black text-white leading-4">{formattedTime}</Text>
              <Text className="text-[8px] font-bold text-white/50 tracking-wider mt-0.5">
                {formattedDate}
              </Text>
            </View>
          </View>
        </View>

        {/* 3. Active Course Switcher + Mastery Progress Card */}
        {activeSyllabus ? (
          <View className="bg-[#121216]/90 border border-[#E5C17B]/25 rounded-3xl p-4 gap-3.5">
            <View className="flex-row items-center justify-between gap-2">
              <Pressable
                onPress={() => setSubjectModalOpen(true)}
                className="flex-1 flex-row items-center gap-2"
              >
                <View className="w-9 h-9 rounded-2xl bg-[#E5C17B]/15 border border-[#E5C17B]/35 items-center justify-center">
                  <BookOpen size={17} color="#E5C17B" />
                </View>
                <View className="flex-1">
                  <Text className="text-[10px] font-extrabold uppercase tracking-widest text-[#E5C17B]">
                    Active Subject
                  </Text>
                  <View className="flex-row items-center gap-1">
                    <Text className="text-base font-black text-white flex-shrink" numberOfLines={1}>
                      {activeSyllabus.subjectName}
                    </Text>
                    <ChevronDown size={15} color="#E5C17B" />
                  </View>
                </View>
              </Pressable>

              <View className="px-3 py-1.5 rounded-2xl bg-[#E5C17B] items-center">
                <Text className="text-sm font-black text-[#0A0A0C]">{stats.pct}%</Text>
              </View>
            </View>

            {/* Progress Bar */}
            <View className="h-2.5 rounded-full bg-white/10 overflow-hidden">
              <View
                className="h-full rounded-full bg-[#E5C17B]"
                style={{ width: `${Math.max(stats.pct, stats.pct > 0 ? 4 : 0)}%` }}
              />
            </View>

            {/* 4-Stat Strip */}
            <View className="flex-row gap-2">
              <View className="flex-1 bg-[#16161C] border border-white/10 rounded-2xl p-2.5 items-center">
                <Text className="text-base font-black text-[#E5C17B]">{stats.completed}</Text>
                <Text className="text-[10px] font-semibold text-white/55">Done</Text>
              </View>
              <View className="flex-1 bg-[#16161C] border border-white/10 rounded-2xl p-2.5 items-center">
                <Text className="text-base font-black text-white">{stats.inProgress}</Text>
                <Text className="text-[10px] font-semibold text-white/55">Active</Text>
              </View>
              <View className="flex-1 bg-[#16161C] border border-white/10 rounded-2xl p-2.5 items-center">
                <Text className="text-base font-black text-white/80">{stats.remaining}</Text>
                <Text className="text-[10px] font-semibold text-white/55">Left</Text>
              </View>
              <Pressable
                onPress={() => router.push("/bookmarks")}
                className="flex-1 bg-[#16161C] border border-[#E5C17B]/25 rounded-2xl p-2.5 items-center"
              >
                <Text className="text-base font-black text-[#F3D59B]">{stats.bookmarked}</Text>
                <Text className="text-[10px] font-semibold text-white/55">Starred</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View className="bg-[#121216]/90 border border-[#E5C17B]/25 rounded-3xl p-5 gap-4">
            <View className="items-center gap-2 pt-1">
              <View className="w-11 h-11 rounded-2xl bg-[#E5C17B]/15 border border-[#E5C17B]/35 items-center justify-center">
                <GraduationCap size={22} color="#E5C17B" />
              </View>
              <Text className="text-[10px] font-extrabold uppercase tracking-widest text-[#E5C17B]">
                AI Syllabus Tracker & Planner
              </Text>
              <Text className="text-xl font-black text-white text-center">
                Import Your Curriculum
              </Text>
              <Text className="text-xs text-white/55 text-center leading-5">
                Drop a syllabus PDF, snap a photo, or paste text — AI builds your interactive study checklist automatically.
              </Text>
            </View>

            {/* Method Selector Pills (matching workers.dev) */}
            <View className="flex-row bg-[#16161C] border border-white/10 rounded-2xl p-1">
              {(["pdf", "image", "text"] as const).map((m) => (
                <Pressable
                  key={m}
                  onPress={() => {
                    setUploadMode(m);
                    setParseError(null);
                  }}
                  className={`flex-1 py-2 rounded-xl items-center ${uploadMode === m ? "bg-[#E5C17B]" : ""}`}
                >
                  <Text
                    className={`text-xs font-extrabold uppercase ${
                      uploadMode === m ? "text-[#0A0A0C]" : "text-white/55"
                    }`}
                  >
                    {m === "pdf" ? "Upload PDF" : m === "image" ? "Photo" : "Paste Text"}
                  </Text>
                </Pressable>
              ))}
            </View>

            {parseError && (
              <Text className="text-xs text-[#F3D59B] font-medium text-center">{parseError}</Text>
            )}

            {uploadMode === "pdf" && (
              <Pressable
                onPress={handlePickPdf}
                disabled={parsing}
                className="bg-[#16161C] border border-dashed border-[#E5C17B]/50 rounded-2xl p-7 items-center gap-2.5"
              >
                {parsing ? <ActivityIndicator color="#E5C17B" /> : <FileUp size={28} color="#E5C17B" />}
                <Text className="text-sm font-bold text-white">
                  {parsing ? "Extracting Units & Topics..." : "Select Syllabus PDF"}
                </Text>
                <Text className="text-xs text-white/55 text-center">
                  Tap to browse PDF files (AI extracts chapters & topics)
                </Text>
              </Pressable>
            )}

            {uploadMode === "image" && (
              <Pressable
                onPress={handlePickImage}
                disabled={parsing}
                className="bg-[#16161C] border border-dashed border-[#E5C17B]/50 rounded-2xl p-7 items-center gap-2.5"
              >
                {parsing ? <ActivityIndicator color="#E5C17B" /> : <ImageIcon size={28} color="#E5C17B" />}
                <Text className="text-sm font-bold text-white">
                  {parsing ? "Scanning Image..." : "Select Syllabus Photo"}
                </Text>
                <Text className="text-xs text-white/55 text-center">
                  Supports printed or handwritten syllabus pages
                </Text>
              </Pressable>
            )}

            {uploadMode === "text" && (
              <View className="gap-3">
                <TextInput
                  value={rawText}
                  onChangeText={setRawText}
                  multiline
                  numberOfLines={5}
                  textAlignVertical="top"
                  placeholder="Paste syllabus units & topics here..."
                  placeholderTextColor="rgba(255,255,255,0.4)"
                  className="bg-[#16161C] border border-white/15 rounded-2xl p-4 text-white text-sm h-32"
                />
                <Pressable
                  onPress={handleParseSyllabus}
                  disabled={parsing || !rawText.trim()}
                  className="bg-[#E5C17B] rounded-2xl py-3.5 items-center justify-center flex-row gap-2"
                >
                  {parsing ? (
                    <ActivityIndicator color="#0A0A0C" />
                  ) : (
                    <>
                      <Sparkles size={16} color="#0A0A0C" />
                      <Text className="text-[#0A0A0C] font-extrabold text-sm">Extract & Save Course</Text>
                    </>
                  )}
                </Pressable>
              </View>
            )}
          </View>
        )}

        {/* 4. Next Up / Focus Topic Card */}
        {stats.nextTask && (
          <View className="bg-[#121216]/90 border border-white/15 rounded-3xl p-4 gap-3">
            <View className="flex-row items-center justify-between">
              <Text className="text-[10px] font-extrabold uppercase tracking-widest text-[#E5C17B]">
                Next Up To Study
              </Text>
              <Pressable onPress={() => router.push("/(tabs)/checklist")}>
                <Text className="text-[11px] font-bold text-white/65">View All →</Text>
              </Pressable>
            </View>

            <View className="flex-row items-center gap-3 bg-[#16161C] border border-white/10 rounded-2xl p-3.5">
              <View className="w-1 h-9 rounded-full bg-[#E5C17B]" />
              <View className="flex-1">
                <Text className="text-sm font-bold text-white" numberOfLines={1}>
                  {stats.nextTask.topicName}
                </Text>
                <Text className="text-[11px] text-white/55 mt-0.5" numberOfLines={1}>
                  {stats.nextTask.unitName}
                </Text>
              </View>
              <Pressable
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
                  toggleTopic(stats.nextTask!.unitId, stats.nextTask!.topicId);
                }}
                className="px-3 py-2 rounded-xl bg-[#E5C17B] flex-row items-center gap-1"
              >
                <CheckCircle2 size={13} color="#0A0A0C" />
                <Text className="text-[11px] font-extrabold text-[#0A0A0C]">Done</Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* 5. Quick Workspace Tools (Full Web Mobile Parity) */}
        <View className="gap-2.5">
          <Text className="text-[10px] font-extrabold uppercase tracking-widest text-white/50 px-1">
            Study Workspace
          </Text>
          <View className="flex-row flex-wrap gap-2.5">
            <Pressable
              onPress={() => router.push("/(tabs)/checklist")}
              className="w-[48%] bg-[#121216]/90 border border-white/15 rounded-2xl p-3.5 flex-row items-center gap-3"
            >
              <View className="w-9 h-9 rounded-xl bg-[#E5C17B]/15 border border-[#E5C17B]/30 items-center justify-center">
                <ListTodo size={17} color="#E5C17B" />
              </View>
              <View className="flex-1">
                <Text className="text-xs font-bold text-white">Checklist</Text>
                <Text className="text-[10px] text-white/50">Track topics</Text>
              </View>
            </Pressable>

            <Pressable
              onPress={() => router.push("/(tabs)/notes")}
              className="w-[48%] bg-[#121216]/90 border border-white/15 rounded-2xl p-3.5 flex-row items-center gap-3"
            >
              <View className="w-9 h-9 rounded-xl bg-[#E5C17B]/15 border border-[#E5C17B]/30 items-center justify-center">
                <StickyNote size={17} color="#E5C17B" />
              </View>
              <View className="flex-1">
                <Text className="text-xs font-bold text-white">Study Notes</Text>
                <Text className="text-[10px] text-white/50">Formulas & ideas</Text>
              </View>
            </Pressable>

            <Pressable
              onPress={() => router.push("/bookmarks")}
              className="w-[48%] bg-[#121216]/90 border border-white/15 rounded-2xl p-3.5 flex-row items-center gap-3"
            >
              <View className="w-9 h-9 rounded-xl bg-[#E5C17B]/15 border border-[#E5C17B]/30 items-center justify-center">
                <Star size={17} color="#E5C17B" />
              </View>
              <View className="flex-1">
                <Text className="text-xs font-bold text-white">Bookmarks</Text>
                <Text className="text-[10px] text-white/50">{stats.bookmarked} starred</Text>
              </View>
            </Pressable>

            <Pressable
              onPress={() => router.push("/calendar")}
              className="w-[48%] bg-[#121216]/90 border border-white/15 rounded-2xl p-3.5 flex-row items-center gap-3"
            >
              <View className="w-9 h-9 rounded-xl bg-[#E5C17B]/15 border border-[#E5C17B]/30 items-center justify-center">
                <Calendar size={17} color="#E5C17B" />
              </View>
              <View className="flex-1">
                <Text className="text-xs font-bold text-white">Calendar</Text>
                <Text className="text-[10px] text-white/50">Exam timeline</Text>
              </View>
            </Pressable>

            <Pressable
              onPress={() => router.push("/(tabs)/analytics")}
              className="w-[48%] bg-[#121216]/90 border border-white/15 rounded-2xl p-3.5 flex-row items-center gap-3"
            >
              <View className="w-9 h-9 rounded-xl bg-[#E5C17B]/15 border border-[#E5C17B]/30 items-center justify-center">
                <BarChart3 size={17} color="#E5C17B" />
              </View>
              <View className="flex-1">
                <Text className="text-xs font-bold text-white">Analytics</Text>
                <Text className="text-[10px] text-white/50">Unit mastery</Text>
              </View>
            </Pressable>

            <Pressable
              onPress={() => router.push("/timer")}
              className="w-[48%] bg-[#121216]/90 border border-white/15 rounded-2xl p-3.5 flex-row items-center gap-3"
            >
              <View className="w-9 h-9 rounded-xl bg-[#E5C17B]/15 border border-[#E5C17B]/30 items-center justify-center">
                <Timer size={17} color="#E5C17B" />
              </View>
              <View className="flex-1">
                <Text className="text-xs font-bold text-white">Focus Timer</Text>
                <Text className="text-[10px] text-white/50">25m Pomodoro</Text>
              </View>
            </Pressable>

            <Pressable
              onPress={() => router.push("/vault")}
              className="w-full bg-[#121216]/90 border border-white/15 rounded-2xl p-3.5 flex-row items-center justify-between"
            >
              <View className="flex-row items-center gap-3">
                <View className="w-9 h-9 rounded-xl bg-[#E5C17B]/15 border border-[#E5C17B]/30 items-center justify-center">
                  <FolderArchive size={17} color="#E5C17B" />
                </View>
                <View>
                  <Text className="text-xs font-bold text-white">PDF Library</Text>
                  <Text className="text-[10px] text-white/50">PDFs, lecture slides & exam papers</Text>
                </View>
              </View>
              <Text className="text-xs font-bold text-[#E5C17B]">Open →</Text>
            </Pressable>
          </View>
        </View>

        {/* 6. Recent Activity Feed (when available) */}
        {activities.length > 0 && (
          <View className="bg-[#121216]/90 border border-white/15 rounded-3xl p-4 gap-2.5">
            <Text className="text-[10px] font-extrabold uppercase tracking-widest text-[#E5C17B]">
              Recent Activity
            </Text>
            {activities.slice(0, 3).map((a) => (
              <View
                key={a.id}
                className="flex-row items-center justify-between bg-[#16161C] border border-white/10 rounded-xl px-3 py-2"
              >
                <View className="flex-1 pr-2">
                  <Text className="text-xs font-bold text-white" numberOfLines={1}>
                    {a.title}
                  </Text>
                  <Text className="text-[10px] text-white/50" numberOfLines={1}>
                    {a.detail}
                  </Text>
                </View>
                <Text className="text-[10px] text-white/40">{a.time}</Text>
              </View>
            ))}
          </View>
        )}

        {/* 7. Daily Motivation Quote Card */}
        <View className="bg-[#121216]/90 border border-white/15 rounded-3xl p-4 gap-2">
          <View className="flex-row items-center justify-between">
            <Text className="text-[10px] font-extrabold uppercase tracking-widest text-[#E5C17B]">
              Daily Spark
            </Text>
            <Pressable
              onPress={() => setQuoteIdx((prev) => (prev + 1) % QUOTES.length)}
              className="p-1.5 rounded-lg bg-white/5 border border-white/10"
            >
              <RefreshCw size={12} color="#E5C17B" />
            </Pressable>
          </View>
          <Text className="text-xs italic text-white/85 leading-5">"{currentQuote.quote}"</Text>
          <Text className="text-[10px] font-bold text-white/45">— {currentQuote.author}</Text>
        </View>
      </ScrollView>

      {/* Universal Search Modal */}
      <UniversalSearchModal visible={searchOpen} onClose={() => setSearchOpen(false)} />

      {/* Switch Subject Modal */}
      <Modal visible={subjectModalOpen} animationType="slide" transparent>
        <View className="flex-1 bg-black/75 justify-end">
          <View className="bg-[#121216] border-t border-white/15 rounded-t-3xl p-6 gap-3 max-h-[70%]">
            <View className="flex-row items-center justify-between pb-2 border-b border-white/10">
              <Text className="text-xs font-extrabold text-[#E5C17B] uppercase tracking-widest">
                Switch Active Subject
              </Text>
              <Pressable onPress={() => setSubjectModalOpen(false)}>
                <X size={20} color="rgba(255,255,255,0.6)" />
              </Pressable>
            </View>
            <ScrollView className="gap-2">
              {syllabuses.map((s) => {
                const selected = s.id === activeSyllabus?.id;
                const allT = s.units.flatMap((u) => u.topics);
                const doneT = allT.filter((t) => t.completed).length;
                const pct = allT.length > 0 ? Math.round((doneT / allT.length) * 100) : 0;
                return (
                  <Pressable
                    key={s.id}
                    onPress={() => {
                      setActiveSyllabusId(s.id);
                      setSubjectModalOpen(false);
                    }}
                    className={`p-3.5 rounded-2xl border mb-2 flex-row items-center justify-between ${
                      selected
                        ? "bg-[#E5C17B]/15 border-[#E5C17B]/60"
                        : "bg-[#16161C] border-white/10"
                    }`}
                  >
                    <Text className="text-sm font-bold text-white flex-1 pr-2" numberOfLines={1}>
                      {s.subjectName}
                    </Text>
                    <View className="flex-row items-center gap-2">
                      <Text className="text-xs font-extrabold text-[#E5C17B]">{pct}%</Text>
                      <Pressable
                        onPress={() =>
                          Alert.alert("Delete Course", `Remove "${s.subjectName}"?`, [
                            { text: "Cancel", style: "cancel" },
                            { text: "Delete", style: "destructive", onPress: () => deleteSyllabus(s.id) },
                          ])
                        }
                        className="p-1.5 rounded-lg bg-white/5"
                      >
                        <Trash2 size={13} color="#F87171" />
                      </Pressable>
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* AI Syllabus Upload Modal */}
      <Modal visible={addModalOpen} animationType="slide" transparent>
        <View className="flex-1 bg-black/75 justify-end">
          <View className="bg-[#121216] border-t border-white/15 rounded-t-3xl p-6 gap-4">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <Sparkles size={18} color="#E5C17B" />
                <Text className="text-lg font-black text-white">AI Syllabus Parser</Text>
              </View>
              <Pressable onPress={() => setAddModalOpen(false)} className="p-1">
                <X size={20} color="rgba(255,255,255,0.6)" />
              </Pressable>
            </View>

            <View className="flex-row bg-[#16161C] border border-white/10 rounded-2xl p-1">
              {(["pdf", "image", "text"] as const).map((m) => (
                <Pressable
                  key={m}
                  onPress={() => {
                    setUploadMode(m);
                    setParseError(null);
                  }}
                  className={`flex-1 py-2 rounded-xl items-center ${uploadMode === m ? "bg-[#E5C17B]" : ""}`}
                >
                  <Text
                    className={`text-xs font-extrabold uppercase ${
                      uploadMode === m ? "text-[#0A0A0C]" : "text-white/55"
                    }`}
                  >
                    {m}
                  </Text>
                </Pressable>
              ))}
            </View>

            {parseError && (
              <Text className="text-xs text-[#F3D59B] font-medium">{parseError}</Text>
            )}

            {uploadMode === "pdf" && (
              <Pressable
                onPress={handlePickPdf}
                disabled={parsing}
                className="bg-[#16161C] border border-dashed border-[#E5C17B]/50 rounded-2xl p-7 items-center gap-2.5"
              >
                {parsing ? <ActivityIndicator color="#E5C17B" /> : <FileUp size={28} color="#E5C17B" />}
                <Text className="text-sm font-bold text-white">
                  {parsing ? "Extracting Units & Topics..." : "Pick Syllabus PDF"}
                </Text>
                <Text className="text-xs text-white/55 text-center">
                  AI parses chapters & topics automatically
                </Text>
              </Pressable>
            )}

            {uploadMode === "image" && (
              <Pressable
                onPress={handlePickImage}
                disabled={parsing}
                className="bg-[#16161C] border border-dashed border-[#E5C17B]/50 rounded-2xl p-7 items-center gap-2.5"
              >
                {parsing ? <ActivityIndicator color="#E5C17B" /> : <ImageIcon size={28} color="#E5C17B" />}
                <Text className="text-sm font-bold text-white">
                  {parsing ? "Scanning Image..." : "Pick Syllabus Photo"}
                </Text>
                <Text className="text-xs text-white/55 text-center">
                  Supports printed or handwritten syllabus pages
                </Text>
              </Pressable>
            )}

            {uploadMode === "text" && (
              <>
                <TextInput
                  value={rawText}
                  onChangeText={setRawText}
                  multiline
                  numberOfLines={6}
                  textAlignVertical="top"
                  placeholder="Paste syllabus units & topics here..."
                  placeholderTextColor="rgba(255,255,255,0.4)"
                  className="bg-[#16161C] border border-white/15 rounded-2xl p-4 text-white text-sm h-40"
                />
                <Pressable
                  onPress={handleParseSyllabus}
                  disabled={parsing || !rawText.trim()}
                  className="bg-[#E5C17B] rounded-2xl py-3.5 items-center justify-center flex-row gap-2"
                >
                  {parsing ? (
                    <ActivityIndicator color="#0A0A0C" />
                  ) : (
                    <>
                      <Sparkles size={16} color="#0A0A0C" />
                      <Text className="text-[#0A0A0C] font-extrabold text-sm">Extract & Save Course</Text>
                    </>
                  )}
                </Pressable>
              </>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
