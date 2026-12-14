import React, { useMemo, useState } from "react";
import { View, Text, Modal, TextInput, Pressable, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import {
  Search,
  X,
  BookOpen,
  ListTodo,
  FileText,
  FolderArchive,
  LayoutDashboard,
  BarChart3,
  Calendar,
  Star,
  Settings,
  GraduationCap,
  Timer,
  ArrowUpRight,
} from "lucide-react-native";
import { useSyllabuses } from "../context/SyllabusContext";

interface UniversalSearchModalProps {
  visible: boolean;
  onClose: () => void;
}

type SearchResult = {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  group: "RECOMMENDED TOPICS" | "QUICK JUMP" | "SUBJECTS & NOTES";
  icon: "topic" | "unit" | "subject" | "note" | "bookmark" | "page";
  onPress: () => void;
};

export function UniversalSearchModal({ visible, onClose }: UniversalSearchModalProps) {
  const router = useRouter();
  const { syllabuses, activeSyllabus, setActiveSyllabusId } = useSyllabuses();
  const [query, setQuery] = useState("");

  const navigateAndClose = (path: string) => {
    onClose();
    setQuery("");
    router.push(path as any);
  };

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();
    const list: SearchResult[] = [];

    // Quick Jump Pages
    const pages = [
      { id: "p-dash", title: "Dashboard", subtitle: "Overview, progress & daily focus", path: "/(tabs)" },
      { id: "p-check", title: "Syllabus Checklist", subtitle: "Units, topics, notes & deadlines", path: "/(tabs)/checklist" },
      { id: "p-notes", title: "Study Notes", subtitle: "Formulas, mnemonics & study cards", path: "/(tabs)/notes" },
      { id: "p-timer", title: "Focus Timer", subtitle: "Pomodoro & deep work sessions", path: "/timer" },
      { id: "p-analytics", title: "Analytics & Progress", subtitle: "Unit mastery & completion breakdown", path: "/(tabs)/analytics" },
      { id: "p-calendar", title: "Study Calendar", subtitle: "Exam countdown & scheduled deadlines", path: "/calendar" },
      { id: "p-bookmarks", title: "Bookmarks", subtitle: "Starred high-priority topics", path: "/bookmarks" },
      { id: "p-vault", title: "PDF Library", subtitle: "Uploaded PDFs & lecture slides", path: "/vault" },
      { id: "p-settings", title: "Settings & Sync", subtitle: "Account, Better Auth & cloud sync", path: "/(tabs)/settings" },
    ];

    for (const p of pages) {
      if (!q || p.title.toLowerCase().includes(q) || p.subtitle.toLowerCase().includes(q)) {
        list.push({
          id: p.id,
          title: p.title,
          subtitle: p.subtitle,
          category: "Page",
          group: "QUICK JUMP",
          icon: "page",
          onPress: () => navigateAndClose(p.path),
        });
      }
    }

    // Subjects
    for (const s of syllabuses) {
      if (!q || s.subjectName.toLowerCase().includes(q)) {
        list.push({
          id: `sub-${s.id}`,
          title: s.subjectName,
          subtitle: `${s.units.length} units`,
          category: "Subject",
          group: "SUBJECTS & NOTES",
          icon: "subject",
          onPress: () => {
            setActiveSyllabusId(s.id);
            navigateAndClose("/(tabs)/checklist");
          },
        });
      }

      // Notes in syllabus
      for (const n of s.keepNotes || []) {
        if (!q || n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)) {
          list.push({
            id: `note-${n.id}`,
            title: n.title || "Untitled Note",
            subtitle: `${s.subjectName} • ${n.content.slice(0, 50)}`,
            category: "Note",
            group: "SUBJECTS & NOTES",
            icon: "note",
            onPress: () => {
              setActiveSyllabusId(s.id);
              navigateAndClose("/(tabs)/notes");
            },
          });
        }
      }
    }

    // Topics & Units (active syllabus prioritized)
    const ordered = activeSyllabus
      ? [activeSyllabus, ...syllabuses.filter((s) => s.id !== activeSyllabus.id)]
      : syllabuses;

    let topicCount = 0;
    for (const s of ordered) {
      for (const u of s.units) {
        if (q && u.name.toLowerCase().includes(q)) {
          list.push({
            id: `unit-${u.id}`,
            title: u.name,
            subtitle: `${s.subjectName} • ${u.topics.length} topics`,
            category: "Unit",
            group: "RECOMMENDED TOPICS",
            icon: "unit",
            onPress: () => {
              setActiveSyllabusId(s.id);
              navigateAndClose("/(tabs)/checklist");
            },
          });
        }
        for (const t of u.topics) {
          if (topicCount >= 20) break;
          const match =
            !q ||
            t.name.toLowerCase().includes(q) ||
            (t.notes && t.notes.toLowerCase().includes(q));
          if (match && (q.length > 0 || !t.completed || t.bookmarked)) {
            topicCount++;
            list.push({
              id: `topic-${t.id}`,
              title: t.name,
              subtitle: `${s.subjectName} • ${u.name}`,
              category: t.bookmarked ? "Bookmark" : "Topic",
              group: "RECOMMENDED TOPICS",
              icon: t.bookmarked ? "bookmark" : "topic",
              onPress: () => {
                setActiveSyllabusId(s.id);
                navigateAndClose(t.bookmarked && !q ? "/bookmarks" : "/(tabs)/checklist");
              },
            });
          }
        }
      }
    }

    return list;
  }, [query, syllabuses, activeSyllabus]);

  const groups: Array<"RECOMMENDED TOPICS" | "QUICK JUMP" | "SUBJECTS & NOTES"> = [
    "RECOMMENDED TOPICS",
    "QUICK JUMP",
    "SUBJECTS & NOTES",
  ];

  const renderIcon = (icon: SearchResult["icon"], id: string) => {
    const color = "#E5C17B";
    if (icon === "bookmark") return <Star size={16} color={color} fill={color} />;
    if (icon === "unit") return <BookOpen size={16} color={color} />;
    if (icon === "subject") return <GraduationCap size={16} color={color} />;
    if (icon === "note") return <FileText size={16} color={color} />;
    if (icon === "page") {
      if (id === "p-dash") return <LayoutDashboard size={16} color={color} />;
      if (id === "p-timer") return <Timer size={16} color={color} />;
      if (id === "p-analytics") return <BarChart3 size={16} color={color} />;
      if (id === "p-calendar") return <Calendar size={16} color={color} />;
      if (id === "p-vault") return <FolderArchive size={16} color={color} />;
      if (id === "p-settings") return <Settings size={16} color={color} />;
      if (id === "p-bookmarks") return <Star size={16} color={color} />;
      if (id === "p-notes") return <FileText size={16} color={color} />;
    }
    return <ListTodo size={16} color={color} />;
  };

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View className="flex-1 bg-black/85">
        <SafeAreaView className="flex-1" edges={["top", "bottom"]}>
          <View className="px-4 pt-3 pb-3 border-b border-white/10 flex-row items-center gap-3">
            <View className="flex-1 flex-row items-center bg-[#16161C] border border-[#E5C17B]/35 rounded-2xl px-3.5 py-2.5 gap-2.5">
              <Search size={17} color="#E5C17B" />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Search topics, notes, subjects, pages..."
                placeholderTextColor="rgba(255,255,255,0.42)"
                autoFocus
                className="flex-1 text-white text-sm"
              />
              {query.length > 0 && (
                <Pressable onPress={() => setQuery("")} className="p-1">
                  <X size={15} color="rgba(255,255,255,0.55)" />
                </Pressable>
              )}
            </View>
            <Pressable
              onPress={() => {
                setQuery("");
                onClose();
              }}
              className="px-3 py-2.5 rounded-xl bg-white/5 border border-white/10"
            >
              <Text className="text-xs font-bold text-white/80">Cancel</Text>
            </Pressable>
          </View>

          <ScrollView className="flex-1" contentContainerClassName="px-4 py-4 gap-5 pb-12">
            {results.length === 0 ? (
              <View className="bg-[#121216] border border-white/10 rounded-3xl p-8 items-center gap-2 mt-4">
                <Search size={28} color="rgba(229,193,123,0.6)" />
                <Text className="text-sm font-bold text-white mt-1">No matches found</Text>
                <Text className="text-xs text-white/55 text-center">
                  Try searching another topic, subject name, or page.
                </Text>
              </View>
            ) : (
              groups.map((groupName) => {
                const items = results.filter((r) => r.group === groupName).slice(0, 8);
                if (items.length === 0) return null;
                return (
                  <View key={groupName} className="gap-2">
                    <Text className="text-[10px] font-extrabold uppercase tracking-widest text-[#E5C17B]/80 px-1">
                      {groupName}
                    </Text>
                    <View className="bg-[#121216]/90 border border-white/10 rounded-2xl overflow-hidden">
                      {items.map((item, idx) => (
                        <Pressable
                          key={item.id}
                          onPress={item.onPress}
                          className={`px-4 py-3 flex-row items-center gap-3 ${
                            idx < items.length - 1 ? "border-b border-white/10" : ""
                          }`}
                        >
                          <View className="w-8 h-8 rounded-xl bg-[#E5C17B]/15 border border-[#E5C17B]/25 items-center justify-center">
                            {renderIcon(item.icon, item.id)}
                          </View>
                          <View className="flex-1">
                            <Text className="text-sm font-semibold text-white" numberOfLines={1}>
                              {item.title}
                            </Text>
                            <Text className="text-[11px] text-white/55" numberOfLines={1}>
                              {item.subtitle}
                            </Text>
                          </View>
                          <View className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10">
                            <Text className="text-[10px] font-bold text-white/60">{item.category}</Text>
                          </View>
                          <ArrowUpRight size={14} color="rgba(255,255,255,0.4)" />
                        </Pressable>
                      ))}
                    </View>
                  </View>
                );
              })
            )}
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}
