import React, { useMemo, useState } from "react";
import { View, Text, ScrollView, TextInput, Pressable, Modal, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import {
  Search,
  ChevronDown,
  ChevronRight,
  Check,
  Star,
  FileText,
  FolderOpen,
  X,
  Calendar,
  Trash2,
} from "lucide-react-native";
import { useSyllabuses } from "../../src/context/SyllabusContext";
import { ObsidianBackdrop } from "../../src/components/ObsidianBackdrop";
import { MobileTopHeader } from "../../src/components/MobileTopHeader";

export default function ChecklistScreen() {
  const { activeSyllabus, toggleTopic, toggleBookmark, updateTopicNotes, setTopicTargetDate, deleteSyllabus } =
    useSyllabuses();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "remaining" | "completed" | "starred">("all");
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [editing, setEditing] = useState<{ unitId: string; topicId: string; title: string } | null>(
    null,
  );
  const [noteDraft, setNoteDraft] = useState("");
  const [dateDraft, setDateDraft] = useState("");

  const filteredUnits = useMemo(() => {
    if (!activeSyllabus) return [];
    const q = query.trim().toLowerCase();
    return activeSyllabus.units
      .map((u) => {
        const topics = u.topics.filter((t) => {
          const matchesQuery =
            !q ||
            t.name.toLowerCase().includes(q) ||
            (t.notes && t.notes.toLowerCase().includes(q));
          const matchesFilter =
            filter === "all"
              ? true
              : filter === "completed"
                ? t.completed
                : filter === "starred"
                  ? !!t.bookmarked
                  : !t.completed;
          return matchesQuery && matchesFilter;
        });
        return { ...u, topics };
      })
      .filter((u) => u.topics.length > 0);
  }, [activeSyllabus, query, filter]);

  if (!activeSyllabus) {
    return (
      <SafeAreaView
        className="flex-1 bg-[#0A0A0C]"
        style={{ flex: 1, backgroundColor: "#0A0A0C" }}
        edges={["top"]}
      >
        <ObsidianBackdrop />
        <MobileTopHeader />
        <View className="px-4 pt-5">
          <View
            className="rounded-3xl p-10 items-center justify-center border border-white/10"
            style={{ backgroundColor: "rgba(18, 18, 22, 0.78)" }}
          >
            <FolderOpen size={40} color="rgba(255,255,255,0.72)" strokeWidth={1.6} />
            <Text className="text-white/65 text-sm font-medium text-center mt-4 leading-5 max-w-[260px]">
              Please select or upload a syllabus first to view your checklist.
            </Text>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      className="flex-1 bg-[#0A0A0C]"
      style={{ flex: 1, backgroundColor: "#0A0A0C" }}
      edges={["top"]}
    >
      <ObsidianBackdrop />
      <MobileTopHeader />

      <View className="px-5 pt-3 pb-3 border-b border-white/10 gap-3">
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-1">
            <Text className="text-xl font-black text-white tracking-tight" numberOfLines={1}>
              {activeSyllabus.subjectName}
            </Text>
            <Text className="text-xs text-white/55 mt-0.5">
              Tap any topic to mark complete, attach notes, or set a target date
            </Text>
          </View>
          <Pressable
            onPress={() =>
              Alert.alert("Delete Course", `Remove "${activeSyllabus.subjectName}"?`, [
                { text: "Cancel", style: "cancel" },
                { text: "Delete", style: "destructive", onPress: () => deleteSyllabus(activeSyllabus.id) },
              ])
            }
            className="p-2 rounded-xl bg-[#121216] border border-white/15"
          >
            <Trash2 size={16} color="#F87171" />
          </Pressable>
        </View>

        {/* Search Input */}
        <View className="flex-row items-center bg-[#121216] border border-white/15 rounded-2xl px-3.5 py-2.5 gap-2.5">
          <Search size={16} color="#E5C17B" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search topics or notes..."
            placeholderTextColor="rgba(255,255,255,0.42)"
            className="flex-1 text-white text-sm"
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery("")}>
              <X size={16} color="rgba(255,255,255,0.55)" />
            </Pressable>
          )}
        </View>

        {/* Filter Pills */}
        <View className="flex-row gap-2">
          {(["all", "remaining", "completed", "starred"] as const).map((tab) => {
            const active = filter === tab;
            return (
              <Pressable
                key={tab}
                onPress={() => setFilter(tab)}
                className={`px-3.5 py-1.5 rounded-full border ${
                  active
                    ? "bg-[#E5C17B] border-[#E5C17B]"
                    : "bg-[#121216] border-white/15"
                }`}
              >
                <Text
                  className={`text-xs font-extrabold capitalize ${
                    active ? "text-[#0A0A0C]" : "text-white/60"
                  }`}
                >
                  {tab}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="px-5 py-4 gap-4 pb-28">
        {filteredUnits.length === 0 ? (
          <View className="py-12 items-center">
            <Text className="text-white/55 text-sm font-medium">No matching topics found.</Text>
          </View>
        ) : (
          filteredUnits.map((unit) => {
            const isCollapsed = !!collapsed[unit.id];
            const doneCount = unit.topics.filter((t) => t.completed).length;
            const pct = Math.round((doneCount / unit.topics.length) * 100);

            return (
              <View
                key={unit.id}
                className="bg-[#121216]/90 border border-white/15 rounded-3xl overflow-hidden"
              >
                <Pressable
                  onPress={() => setCollapsed((p) => ({ ...p, [unit.id]: !p[unit.id] }))}
                  className="p-4 flex-row items-center justify-between gap-3 bg-[#16161C]/70"
                >
                  <View className="flex-row items-center gap-2.5 flex-1">
                    {isCollapsed ? (
                      <ChevronRight size={18} color="#E5C17B" />
                    ) : (
                      <ChevronDown size={18} color="#E5C17B" />
                    )}
                    <Text className="text-sm font-bold text-white flex-1" numberOfLines={2}>
                      {unit.name}
                    </Text>
                  </View>
                  <View className="px-2.5 py-1 rounded-full bg-[#E5C17B]/15 border border-[#E5C17B]/35">
                    <Text className="text-[11px] font-extrabold text-[#E5C17B]">
                      {doneCount}/{unit.topics.length} · {pct}%
                    </Text>
                  </View>
                </Pressable>

                {!isCollapsed && (
                  <View>
                    {unit.topics.map((topic) => (
                      <View
                        key={topic.id}
                        className="px-4 py-3.5 flex-row items-start gap-3 border-t border-white/10"
                      >
                        <Pressable
                          onPress={() => {
                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                            toggleTopic(unit.id, topic.id);
                          }}
                          className={`w-6 h-6 rounded-lg items-center justify-center mt-0.5 border ${
                            topic.completed
                              ? "bg-[#E5C17B] border-[#E5C17B]"
                              : "bg-[#16161C] border-white/20"
                          }`}
                        >
                          {topic.completed && <Check size={14} color="#0A0A0C" strokeWidth={3} />}
                        </Pressable>

                        <Pressable
                          onPress={() => {
                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                            toggleTopic(unit.id, topic.id);
                          }}
                          className="flex-1"
                        >
                          <Text
                            className={`text-sm font-medium leading-5 ${
                              topic.completed ? "line-through text-white/40" : "text-white"
                            }`}
                          >
                            {topic.name}
                          </Text>
                          {!!topic.targetDate && (
                            <View className="flex-row items-center gap-1 mt-1">
                              <Calendar size={11} color="#E5C17B" />
                              <Text className="text-[11px] font-semibold text-[#E5C17B]">
                                {topic.targetDate}
                              </Text>
                            </View>
                          )}
                          {!!topic.notes && (
                            <Text className="text-xs text-white/55 mt-1" numberOfLines={2}>
                              {topic.notes}
                            </Text>
                          )}
                        </Pressable>

                        <View className="flex-row items-center gap-2">
                          <Pressable
                            onPress={() => {
                              setEditing({ unitId: unit.id, topicId: topic.id, title: topic.name });
                              setNoteDraft(topic.notes || "");
                              setDateDraft(topic.targetDate || "");
                            }}
                            className="p-1.5 rounded-lg bg-[#16161C] border border-white/10"
                          >
                            <FileText
                              size={14}
                              color={topic.notes || topic.targetDate ? "#E5C17B" : "rgba(255,255,255,0.5)"}
                            />
                          </Pressable>
                          <Pressable
                            onPress={() => {
                              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                              toggleBookmark(unit.id, topic.id);
                            }}
                            className="p-1.5 rounded-lg bg-[#16161C] border border-white/10"
                          >
                            <Star
                              size={14}
                              color={topic.bookmarked ? "#E5C17B" : "rgba(255,255,255,0.5)"}
                              fill={topic.bookmarked ? "#E5C17B" : "transparent"}
                            />
                          </Pressable>
                        </View>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Topic Note & Deadline Editor Modal */}
      <Modal visible={!!editing} animationType="slide" transparent>
        <View className="flex-1 bg-black/75 justify-end">
          <View className="bg-[#121216] border-t border-white/15 rounded-t-3xl p-6 gap-4">
            <View className="flex-row items-center justify-between">
              <Text className="text-base font-bold text-white flex-1 pr-3" numberOfLines={1}>
                {editing?.title}
              </Text>
              <Pressable onPress={() => setEditing(null)}>
                <X size={20} color="rgba(255,255,255,0.6)" />
              </Pressable>
            </View>

            <View className="gap-1.5">
              <Text className="text-[11px] font-bold uppercase tracking-wider text-[#E5C17B]">
                Target Date (Optional)
              </Text>
              <TextInput
                value={dateDraft}
                onChangeText={setDateDraft}
                placeholder="YYYY-MM-DD (e.g. 2026-12-28)"
                placeholderTextColor="rgba(255,255,255,0.4)"
                className="bg-[#16161C] border border-white/15 rounded-2xl px-4 py-2.5 text-white text-sm"
              />
            </View>

            <View className="gap-1.5">
              <Text className="text-[11px] font-bold uppercase tracking-wider text-[#E5C17B]">
                Study Notes
              </Text>
              <TextInput
                value={noteDraft}
                onChangeText={setNoteDraft}
                multiline
                textAlignVertical="top"
                placeholder="Write key formulas, revision reminders, or page numbers..."
                placeholderTextColor="rgba(255,255,255,0.4)"
                className="bg-[#16161C] border border-white/15 rounded-2xl p-4 text-white text-sm h-32"
              />
            </View>

            <Pressable
              onPress={async () => {
                if (editing) {
                  await updateTopicNotes(editing.unitId, editing.topicId, noteDraft);
                  await setTopicTargetDate(
                    editing.unitId,
                    editing.topicId,
                    dateDraft.trim() || undefined,
                  );
                  setEditing(null);
                }
              }}
              className="bg-[#E5C17B] rounded-2xl py-3.5 items-center"
            >
              <Text className="text-[#0A0A0C] font-extrabold text-sm">Save Changes</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
