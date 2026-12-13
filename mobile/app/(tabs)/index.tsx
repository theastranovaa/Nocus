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
} from "lucide-react-native";
import { authClient } from "../../src/lib/auth-client";
import { useSyllabuses } from "../../src/context/SyllabusContext";
import {
  parseSyllabusPdfBase64,
  parseSyllabusWithAi,
  scanSyllabusImages,
} from "../../src/lib/api";
import type { Syllabus } from "@shared/types";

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
  } = useSyllabuses();

  const [now, setNow] = useState(() => new Date());
  const [quoteIdx, setQuoteIdx] = useState(0);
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

  const stats = useMemo(() => {
    if (!activeSyllabus) {
      return {
        total: 0,
        completed: 0,
        inProgress: 0,
        remaining: 0,
        pct: 0,
        nextTask: null as { unitId: string; unitName: string; topicId: string; topicName: string; targetDate?: string } | null,
      };
    }
    let total = 0;
    let completed = 0;
    let inProgress = 0;
    let nextTask: { unitId: string; unitName: string; topicId: string; topicName: string; targetDate?: string } | null = null;

    for (const unit of activeSyllabus.units) {
      const unitHasDone = unit.topics.some((t) => t.completed);
      for (const topic of unit.topics) {
        total++;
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
    return { total, completed, inProgress, remaining: total - completed, pct, nextTask };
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
    <SafeAreaView className="flex-1 bg-bg" style={{ flex: 1, backgroundColor: "#080714" }} edges={["top"]}>
      {/* Top Mobile App Header (matching Web mobile header) */}
      <View className="px-4 py-3 border-b border-hairline-soft bg-bg flex-row items-center justify-between">
        <View className="flex-row items-center gap-2.5">
          <View className="w-8 h-8 rounded-xl bg-primary-soft border border-primary/40 items-center justify-center">
            <GraduationCap size={17} color="#818CF8" />
          </View>
          <View>
            <Text className="text-[8px] font-extrabold uppercase tracking-widest text-indigo-400">
              beta
            </Text>
            <Text className="text-base font-black text-ink leading-4">nocus</Text>
          </View>
        </View>

        <View className="flex-row items-center gap-2">
          {syncing && (
            <View className="flex-row items-center gap-1 px-2.5 py-1 rounded-full bg-primary-soft border border-primary/30">
              <Cloud size={11} color="#818CF8" />
              <Text className="text-[10px] font-bold text-indigo-300">Syncing</Text>
            </View>
          )}
          <Pressable
            onPress={() => setAddModalOpen(true)}
            className="w-8 h-8 rounded-full bg-card border border-hairline items-center justify-center"
          >
            <Plus size={16} color="#E5E2F5" />
          </Pressable>
          {user ? (
            <Pressable
              onPress={() => router.push("/(tabs)/settings")}
              className="w-8 h-8 rounded-full bg-primary items-center justify-center"
            >
              <Text className="text-xs font-bold text-white">
                {displayName.charAt(0).toUpperCase()}
              </Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={() => router.push("/(auth)/sign-in")}
              className="flex-row items-center gap-1 px-3 py-1.5 rounded-full bg-primary"
            >
              <LogIn size={12} color="#FFFFFF" />
              <Text className="text-[11px] font-bold text-white">Sign In</Text>
            </Pressable>
          )}
        </View>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerClassName="px-4 pt-4 pb-10 gap-4"
        refreshControl={
          <RefreshControl refreshing={syncing && !loading} onRefresh={refreshSyllabuses} tintColor="#818CF8" />
        }
      >
        {/* 1. Welcome Hero Greeting Card with Live Clock (exact Web match) */}
        <View className="bg-surface border border-hairline-soft rounded-2xl p-4 flex-row items-center justify-between gap-3">
          <View className="flex-1 gap-1">
            <Text className="text-lg font-bold text-ink leading-tight">
              {greetingText}, <Text className="text-indigo-400">{displayName}</Text>!
            </Text>
            {activeSyllabus?.examDate && (
              <View className="self-start flex-row items-center gap-1 px-2 py-0.5 rounded-md bg-primary mt-0.5">
                <Calendar size={11} color="#FFFFFF" />
                <Text className="text-[10px] font-bold text-white">
                  Exam: {activeSyllabus.examDate}
                </Text>
              </View>
            )}
          </View>

          <View className="flex-row items-center gap-2 px-3 py-1.5 rounded-xl border border-hairline-soft bg-card">
            <Clock size={14} color="#818CF8" />
            <View>
              <Text className="text-xs font-black text-ink leading-4">{formattedTime}</Text>
              <Text className="text-[8px] font-bold text-muted tracking-wider mt-0.5">
                {formattedDate}
              </Text>
            </View>
          </View>
        </View>

        {/* 2. Next-Deadline Hero Card (border-l-4 signature card matching Web) */}
        {activeSyllabus ? (
          stats.nextTask ? (
            <View
              className="bg-surface border border-hairline-soft rounded-2xl p-4 gap-3.5"
              style={{ borderLeftWidth: 4, borderLeftColor: "#60A5FA" }}
            >
              <View className="gap-1">
                <Text className="text-[10px] font-semibold uppercase tracking-widest text-muted-soft">
                  {activeSyllabus.subjectName}
                </Text>
                <Text className="text-lg font-bold text-ink leading-tight" numberOfLines={2}>
                  {stats.nextTask.topicName}
                </Text>
                <View className="flex-row flex-wrap items-center gap-x-3 gap-y-1 mt-1">
                  <Text className="text-[11px] text-muted font-medium" numberOfLines={1}>
                    {stats.nextTask.unitName}
                  </Text>
                  <View className="flex-row items-center gap-1">
                    <Clock size={11} color="#818CF8" />
                    <Text className="text-[11px] font-semibold text-indigo-400">
                      {stats.nextTask.targetDate ? `Due: ${stats.nextTask.targetDate}` : "Up Next"}
                    </Text>
                  </View>
                </View>
              </View>

              <View className="flex-row gap-2.5">
                <Pressable
                  onPress={() => {
                    if (stats.nextTask) {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                      toggleTopic(stats.nextTask.unitId, stats.nextTask.topicId);
                    }
                  }}
                  className="flex-1 py-2.5 px-3 rounded-full bg-primary flex-row items-center justify-center gap-1.5"
                >
                  <CheckCircle2 size={14} color="#FFFFFF" />
                  <Text className="text-xs font-bold text-white">Mark complete</Text>
                </Pressable>
                <Pressable
                  onPress={() => router.push("/(tabs)/checklist")}
                  className="flex-1 py-2.5 px-3 rounded-full bg-primary-soft border border-primary/30 flex-row items-center justify-center gap-1.5"
                >
                  <ListTodo size={14} color="#818CF8" />
                  <Text className="text-xs font-bold text-indigo-300">View Checklist</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <View
              className="bg-surface border border-hairline-soft rounded-2xl p-4 gap-3"
              style={{ borderLeftWidth: 4, borderLeftColor: "#34D399" }}
            >
              <View>
                <Text className="text-[10px] font-semibold uppercase tracking-widest text-muted-soft">
                  Next Up
                </Text>
                <Text className="text-lg font-bold text-ink mt-1">All caught up!</Text>
                <Text className="text-xs text-muted mt-0.5">
                  You have no pending tasks. Enjoy your study momentum!
                </Text>
              </View>
              <Pressable
                onPress={() => router.push("/(tabs)/checklist")}
                className="py-2.5 px-4 rounded-full bg-primary self-start"
              >
                <Text className="text-xs font-bold text-white">Open Checklist</Text>
              </Pressable>
            </View>
          )
        ) : (
          <View
            className="bg-surface border border-hairline-soft rounded-2xl p-5 items-center gap-2.5"
            style={{ borderLeftWidth: 4, borderLeftColor: "#4F46E5" }}
          >
            <BookOpen size={28} color="#818CF8" />
            <Text className="text-base font-bold text-ink">No Syllabus Tracked Yet</Text>
            <Text className="text-xs text-muted text-center">
              Upload your syllabus PDF, photo, or paste text to generate your study checklist.
            </Text>
            <Pressable
              onPress={() => setAddModalOpen(true)}
              className="mt-1 px-5 py-2.5 rounded-full bg-primary flex-row items-center gap-1.5"
            >
              <Sparkles size={14} color="#FFFFFF" />
              <Text className="text-xs font-bold text-white">Upload Syllabus</Text>
            </Pressable>
          </View>
        )}

        {/* 3. Standalone Subject Switcher Bar (exact Web match) */}
        <View className="flex-row items-center justify-between gap-3 p-3.5 bg-surface border border-hairline-soft rounded-xl">
          <View className="flex-row items-center gap-2.5 flex-1">
            <View className="p-2 rounded-lg bg-primary-soft">
              <GraduationCap size={16} color="#818CF8" />
            </View>
            <View className="flex-1">
              <Text className="text-[9px] font-bold uppercase tracking-widest text-muted-soft">
                Active Subject
              </Text>
              <Text className="text-xs font-bold text-ink mt-0.5" numberOfLines={1}>
                {activeSyllabus?.subjectName || "No Subject Tracked Yet"}
              </Text>
            </View>
          </View>

          <Pressable
            onPress={() => syllabuses.length > 0 && setSubjectModalOpen(true)}
            disabled={syllabuses.length === 0}
            className="flex-row items-center gap-1 px-3 py-1.5 bg-card border border-hairline rounded-full"
          >
            <Text className="text-[11px] font-bold text-ink">Switch Subject</Text>
            <ChevronDown size={13} color="#A3A1C9" />
          </Pressable>
        </View>

        {/* 4. 4-Card Stats Grid (Completed, In Progress, Pending, Total) */}
        <View className="flex-row flex-wrap gap-2.5">
          {[
            { label: "Completed", value: stats.completed, color: "#34D399", pct: stats.pct },
            {
              label: "In Progress",
              value: stats.inProgress,
              color: "#818CF8",
              pct: stats.total > 0 ? Math.round((stats.inProgress / stats.total) * 100) : 0,
            },
            {
              label: "Pending",
              value: stats.remaining,
              color: "#FBBF24",
              pct: stats.total > 0 ? Math.round((stats.remaining / stats.total) * 100) : 0,
            },
            {
              label: "Streak",
              value: `${activeSyllabus?.streak || 0}d`,
              color: "#FB7185",
              pct: 100,
            },
          ].map((card) => (
            <View
              key={card.label}
              className="w-[48.5%] bg-surface border border-hairline rounded-2xl p-3.5 gap-2"
            >
              <View className="flex-row items-center justify-between">
                <Text className="text-[11px] font-bold text-muted uppercase">{card.label}</Text>
                {card.label === "Streak" && <Flame size={13} color="#FB7185" />}
              </View>
              <Text className="text-2xl font-black text-ink">{card.value}</Text>
              <View className="w-full h-1.5 bg-card-strong rounded-full overflow-hidden">
                <View
                  className="h-full rounded-full"
                  style={{ width: `${card.pct}%`, backgroundColor: card.color }}
                />
              </View>
            </View>
          ))}
        </View>

        {/* 5. Motivational Quote Card (matching Web) */}
        <View className="bg-surface border border-hairline rounded-2xl p-4 gap-2.5">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-1.5">
              <Sparkles size={13} color="#818CF8" />
              <Text className="text-[10px] font-extrabold uppercase tracking-widest text-indigo-400">
                Daily Focus Quote
              </Text>
            </View>
            <Pressable
              onPress={() => setQuoteIdx((i) => (i + 1) % QUOTES.length)}
              className="p-1.5 rounded-lg bg-card border border-hairline"
            >
              <RefreshCw size={12} color="#A3A1C9" />
            </Pressable>
          </View>
          <Text className="text-sm font-medium text-body-strong leading-5 italic">
            “{currentQuote.quote}”
          </Text>
          <Text className="text-[11px] font-bold text-muted">— {currentQuote.author}</Text>
        </View>

        {/* 6. Workspace Tools Row */}
        <View className="flex-row gap-2.5">
          <Pressable
            onPress={() => router.push("/notes")}
            className="flex-1 bg-surface border border-hairline rounded-2xl p-3.5 items-center gap-1.5"
          >
            <StickyNote size={18} color="#FBBF24" />
            <Text className="text-xs font-bold text-ink">Keep Notes</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push("/calendar")}
            className="flex-1 bg-surface border border-hairline rounded-2xl p-3.5 items-center gap-1.5"
          >
            <Calendar size={18} color="#60A5FA" />
            <Text className="text-xs font-bold text-ink">Calendar</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push("/analytics")}
            className="flex-1 bg-surface border border-hairline rounded-2xl p-3.5 items-center gap-1.5"
          >
            <BarChart3 size={18} color="#34D399" />
            <Text className="text-xs font-bold text-ink">Analytics</Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* Switch Subject Modal */}
      <Modal visible={subjectModalOpen} animationType="slide" transparent>
        <View className="flex-1 bg-black/70 justify-end">
          <View className="bg-surface border-t border-hairline rounded-t-3xl p-6 gap-3 max-h-[70%]">
            <View className="flex-row items-center justify-between pb-2 border-b border-hairline-soft">
              <Text className="text-sm font-bold text-ink uppercase tracking-wider">
                Switch Active Subject
              </Text>
              <Pressable onPress={() => setSubjectModalOpen(false)}>
                <X size={20} color="#A3A1C9" />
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
                      selected ? "bg-primary-soft border-primary" : "bg-card border-hairline"
                    }`}
                  >
                    <Text className="text-sm font-bold text-ink flex-1 pr-2" numberOfLines={1}>
                      {s.subjectName}
                    </Text>
                    <Text className="text-xs font-bold text-indigo-300">{pct}%</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* AI Syllabus Upload Modal */}
      <Modal visible={addModalOpen} animationType="slide" transparent>
        <View className="flex-1 bg-black/70 justify-end">
          <View className="bg-surface border-t border-hairline rounded-t-3xl p-6 gap-4">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <Sparkles size={18} color="#818CF8" />
                <Text className="text-lg font-black text-ink">AI Syllabus Parser</Text>
              </View>
              <Pressable onPress={() => setAddModalOpen(false)} className="p-1">
                <X size={20} color="#A3A1C9" />
              </Pressable>
            </View>

            <View className="flex-row bg-card border border-hairline rounded-2xl p-1">
              {(["pdf", "image", "text"] as const).map((m) => (
                <Pressable
                  key={m}
                  onPress={() => {
                    setUploadMode(m);
                    setParseError(null);
                  }}
                  className={`flex-1 py-2 rounded-xl items-center ${uploadMode === m ? "bg-primary" : ""}`}
                >
                  <Text className={`text-xs font-bold uppercase ${uploadMode === m ? "text-white" : "text-muted"}`}>
                    {m}
                  </Text>
                </Pressable>
              ))}
            </View>

            {parseError && (
              <Text className="text-xs text-status-overdue font-medium">{parseError}</Text>
            )}

            {uploadMode === "pdf" && (
              <Pressable
                onPress={handlePickPdf}
                disabled={parsing}
                className="bg-card border border-dashed border-primary/50 rounded-2xl p-7 items-center gap-2.5"
              >
                {parsing ? <ActivityIndicator color="#818CF8" /> : <FileUp size={28} color="#818CF8" />}
                <Text className="text-sm font-bold text-ink">
                  {parsing ? "Extracting Units & Topics..." : "Pick Syllabus PDF"}
                </Text>
                <Text className="text-xs text-muted text-center">
                  AI parses chapters & topics automatically
                </Text>
              </Pressable>
            )}

            {uploadMode === "image" && (
              <Pressable
                onPress={handlePickImage}
                disabled={parsing}
                className="bg-card border border-dashed border-primary/50 rounded-2xl p-7 items-center gap-2.5"
              >
                {parsing ? <ActivityIndicator color="#818CF8" /> : <ImageIcon size={28} color="#34D399" />}
                <Text className="text-sm font-bold text-ink">
                  {parsing ? "Scanning Image..." : "Pick Syllabus Photo"}
                </Text>
                <Text className="text-xs text-muted text-center">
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
                  placeholderTextColor="#8481A8"
                  className="bg-card border border-hairline rounded-2xl p-4 text-ink text-sm h-40"
                />
                <Pressable
                  onPress={handleParseSyllabus}
                  disabled={parsing || !rawText.trim()}
                  className="bg-primary rounded-2xl py-3.5 items-center justify-center flex-row gap-2"
                >
                  {parsing ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <>
                      <Sparkles size={16} color="#fff" />
                      <Text className="text-white font-bold text-sm">Extract & Save Course</Text>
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
