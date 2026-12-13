import React, { useMemo, useState } from "react";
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
import { authClient } from "../../src/lib/auth-client";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system";
import * as Haptics from "expo-haptics";
import {
  Flame,
  CheckCircle2,
  BookOpen,
  Plus,
  Sparkles,
  ArrowRight,
  Clock,
  X,
  Cloud,
  FileUp,
  Image as ImageIcon,
  StickyNote,
  Calendar,
  BarChart3,
} from "lucide-react-native";
import { useSyllabuses } from "../../src/context/SyllabusContext";
import {
  parseSyllabusPdfBase64,
  parseSyllabusWithAi,
  scanSyllabusImages,
} from "../../src/lib/api";
import type { Syllabus } from "@shared/types";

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

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [uploadMode, setUploadMode] = useState<"pdf" | "image" | "text">("pdf");
  const [rawText, setRawText] = useState("");
  const [parsing, setParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);

  const stats = useMemo(() => {
    if (!activeSyllabus) {
      return { total: 0, completed: 0, remaining: 0, pct: 0, nextTopics: [] as { unitId: string; unitName: string; topicId: string; topicName: string }[] };
    }
    let total = 0;
    let completed = 0;
    const nextTopics: { unitId: string; unitName: string; topicId: string; topicName: string }[] = [];

    for (const unit of activeSyllabus.units) {
      for (const topic of unit.topics) {
        total++;
        if (topic.completed) {
          completed++;
        } else if (nextTopics.length < 5) {
          nextTopics.push({
            unitId: unit.id,
            unitName: unit.name,
            topicId: topic.id,
            topicName: topic.name,
          });
        }
      }
    }
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, remaining: total - completed, pct, nextTopics };
  }, [activeSyllabus]);

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 18) return "Good afternoon";
    return "Good evening";
  }, []);

  const saveParsedSyllabus = async (parsed: {
    subjectName: string;
    units: { name: string; topics: { name: string }[] }[];
  }) => {
    if (!user?.id) return;
    const now = Date.now();
    const newSyllabus: Syllabus = {
      id: `syl_${now}`,
      userId: user.id,
      subjectName: parsed.subjectName || "Untitled Course",
      createdAt: new Date().toISOString(),
      dailyTarget: 4,
      streak: 1,
      units: (parsed.units || []).map((u, ui) => ({
        id: `unit_${now}_${ui}`,
        name: u.name,
        topics: (u.topics || []).map((t, ti) => ({
          id: `top_${now}_${ui}_${ti}`,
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
    if (!rawText.trim() || !user?.id) return;
    setParseError(null);
    setParsing(true);
    try {
      const parsed = await parseSyllabusWithAi(rawText.trim());
      if (!parsed) {
        setParseError("Could not parse syllabus. Make sure your backend server is running and reachable.");
        return;
      }
      await saveParsedSyllabus(parsed);
    } finally {
      setParsing(false);
    }
  };

  const handlePickPdf = async () => {
    if (!user?.id) return;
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
    if (!user?.id) return;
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
      const parsed = await scanSyllabusImages([
        { base64, mimeType: asset.mimeType || "image/jpeg" },
      ]);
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

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={["top"]}>
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 pt-4 pb-10 gap-5"
        refreshControl={
          <RefreshControl refreshing={syncing && !loading} onRefresh={refreshSyllabuses} tintColor="#818CF8" />
        }
      >
        {/* Top Header */}
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-xs font-semibold text-muted uppercase tracking-wider">
              {greeting}, {user?.name?.split(" ")[0] || "Scholar"}
            </Text>
            <Text className="text-2xl font-black text-ink tracking-tight mt-0.5">
              Nocus Workspace
            </Text>
          </View>
          <View className="flex-row items-center gap-2">
            {syncing && (
              <View className="flex-row items-center gap-1 px-2.5 py-1 rounded-full bg-primary-soft border border-primary/30">
                <Cloud size={12} color="#818CF8" />
                <Text className="text-[10px] font-bold text-indigo-300">Syncing</Text>
              </View>
            )}
            <Pressable
              onPress={() => setAddModalOpen(true)}
              className="w-10 h-10 rounded-2xl bg-primary items-center justify-center"
            >
              <Plus size={20} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

        {/* Course Selector Pills */}
        {syllabuses.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-5 px-5">
            <View className="flex-row gap-2">
              {syllabuses.map((s) => {
                const isActive = s.id === activeSyllabus?.id;
                return (
                  <Pressable
                    key={s.id}
                    onPress={() => setActiveSyllabusId(s.id)}
                    className={`px-4 py-2 rounded-full border ${
                      isActive ? "bg-primary border-primary" : "bg-surface border-hairline"
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold ${isActive ? "text-white" : "text-muted"}`}
                      numberOfLines={1}
                    >
                      {s.subjectName}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        )}

        {/* Active Course Progress Card */}
        {activeSyllabus ? (
          <View className="bg-surface border border-hairline rounded-3xl p-5 gap-4">
            <View className="flex-row items-start justify-between gap-3">
              <View className="flex-1">
                <Text className="text-[10px] font-extrabold uppercase tracking-widest text-indigo-400">
                  ACTIVE COURSE
                </Text>
                <Text className="text-xl font-black text-ink mt-1" numberOfLines={2}>
                  {activeSyllabus.subjectName}
                </Text>
              </View>
              <View className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-500/15 border border-rose-500/30">
                <Flame size={14} color="#FB7185" />
                <Text className="text-xs font-bold text-rose-300">
                  {activeSyllabus.streak || 0}d Streak
                </Text>
              </View>
            </View>

            {/* Progress Bar */}
            <View className="gap-2">
              <View className="flex-row items-center justify-between">
                <Text className="text-xs font-semibold text-body">Syllabus Mastery</Text>
                <Text className="text-xs font-bold text-indigo-400">
                  {stats.completed}/{stats.total} Topics ({stats.pct}%)
                </Text>
              </View>
              <View className="w-full h-2.5 bg-card-strong rounded-full overflow-hidden">
                <View
                  className="h-full bg-primary rounded-full"
                  style={{ width: `${stats.pct}%` }}
                />
              </View>
            </View>

            {/* 3 Mini Metric Tiles */}
            <View className="flex-row gap-2.5 pt-1">
              <View className="flex-1 bg-card border border-hairline rounded-2xl p-3">
                <Text className="text-[10px] font-bold text-muted uppercase">Completed</Text>
                <Text className="text-lg font-black text-status-complete mt-0.5">
                  {stats.completed}
                </Text>
              </View>
              <View className="flex-1 bg-card border border-hairline rounded-2xl p-3">
                <Text className="text-[10px] font-bold text-muted uppercase">Remaining</Text>
                <Text className="text-lg font-black text-status-due-soon mt-0.5">
                  {stats.remaining}
                </Text>
              </View>
              <View className="flex-1 bg-card border border-hairline rounded-2xl p-3">
                <Text className="text-[10px] font-bold text-muted uppercase">Daily Goal</Text>
                <Text className="text-lg font-black text-indigo-400 mt-0.5">
                  {activeSyllabus.dailyTarget || 4}
                </Text>
              </View>
            </View>
          </View>
        ) : (
          <View className="bg-surface border border-hairline rounded-3xl p-7 items-center gap-3">
            <BookOpen size={32} color="#818CF8" />
            <Text className="text-base font-bold text-ink text-center">No Syllabus Loaded Yet</Text>
            <Text className="text-xs text-body text-center leading-5">
              Paste your syllabus text with AI or pull down to sync your existing courses from the cloud.
            </Text>
            <Pressable
              onPress={() => setAddModalOpen(true)}
              className="mt-2 px-5 py-3 bg-primary rounded-2xl flex-row items-center gap-2"
            >
              <Sparkles size={16} color="#FFFFFF" />
              <Text className="text-xs font-bold text-white">Parse New Syllabus</Text>
            </Pressable>
          </View>
        )}

        {/* Up Next Checklist Preview */}
        {stats.nextTopics.length > 0 && (
          <View className="gap-3">
            <View className="flex-row items-center justify-between">
              <Text className="text-sm font-bold text-ink">Up Next to Study</Text>
              <Pressable
                onPress={() => router.push("/(tabs)/checklist")}
                className="flex-row items-center gap-1"
              >
                <Text className="text-xs font-bold text-indigo-400">View All</Text>
                <ArrowRight size={14} color="#818CF8" />
              </Pressable>
            </View>

            <View className="gap-2.5">
              {stats.nextTopics.map((item) => (
                <Pressable
                  key={item.topicId}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                    toggleTopic(item.unitId, item.topicId);
                  }}
                  className="bg-surface border border-hairline rounded-2xl p-4 flex-row items-center gap-3.5"
                >
                  <View className="w-6 h-6 rounded-lg border border-indigo-400/50 bg-card items-center justify-center">
                    <CheckCircle2 size={14} color="#4F46E5" style={{ opacity: 0.35 }} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-sm font-semibold text-ink" numberOfLines={2}>
                      {item.topicName}
                    </Text>
                    <Text className="text-[11px] text-muted mt-0.5" numberOfLines={1}>
                      {item.unitName}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {/* Workspace Tools Row */}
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

        {/* Quick Focus Launcher */}
        <Pressable
          onPress={() => router.push("/(tabs)/timer")}
          className="bg-primary-soft border border-primary/30 rounded-3xl p-4 flex-row items-center justify-between"
        >
          <View className="flex-row items-center gap-3">
            <View className="w-10 h-10 rounded-2xl bg-primary items-center justify-center">
              <Clock size={18} color="#FFFFFF" />
            </View>
            <View>
              <Text className="text-sm font-bold text-ink">Start Focus Session</Text>
              <Text className="text-xs text-muted">25 min Pomodoro deep work</Text>
            </View>
          </View>
          <ArrowRight size={18} color="#A5B4FC" />
        </Pressable>
      </ScrollView>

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

            {/* Upload Mode Tabs */}
            <View className="flex-row bg-card border border-hairline rounded-2xl p-1">
              {(["pdf", "image", "text"] as const).map((m) => (
                <Pressable
                  key={m}
                  onPress={() => {
                    setUploadMode(m);
                    setParseError(null);
                  }}
                  className={`flex-1 py-2 rounded-xl items-center ${
                    uploadMode === m ? "bg-primary" : ""
                  }`}
                >
                  <Text
                    className={`text-xs font-bold uppercase ${
                      uploadMode === m ? "text-white" : "text-muted"
                    }`}
                  >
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
                {parsing ? (
                  <ActivityIndicator color="#818CF8" />
                ) : (
                  <FileUp size={28} color="#818CF8" />
                )}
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
                {parsing ? (
                  <ActivityIndicator color="#818CF8" />
                ) : (
                  <ImageIcon size={28} color="#34D399" />
                )}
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
