import React, { useMemo, useState } from "react";
import { View, Text, ScrollView, TextInput, Pressable, Modal } from "react-native";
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
} from "lucide-react-native";
import { useSyllabuses } from "../../src/context/SyllabusContext";

export default function ChecklistScreen() {
  const { activeSyllabus, toggleTopic, toggleBookmark, updateTopicNotes } = useSyllabuses();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "remaining" | "completed">("all");
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [editing, setEditing] = useState<{ unitId: string; topicId: string; title: string } | null>(null);
  const [noteDraft, setNoteDraft] = useState("");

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
            filter === "all" ? true : filter === "completed" ? t.completed : !t.completed;
          return matchesQuery && matchesFilter;
        });
        return { ...u, topics };
      })
      .filter((u) => u.topics.length > 0);
  }, [activeSyllabus, query, filter]);

  if (!activeSyllabus) {
    return (
      <SafeAreaView className="flex-1 bg-bg items-center justify-center px-6" edges={["top"]}>
        <FolderOpen size={36} color="#8481A8" />
        <Text className="text-ink font-bold text-base mt-3">No Active Syllabus</Text>
        <Text className="text-muted text-xs text-center mt-1">
          Select or add a course on the Dashboard tab to view your topic checklist.
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={["top"]}>
      <View className="px-5 pt-4 pb-3 border-b border-hairline gap-3">
        <View>
          <Text className="text-xl font-black text-ink tracking-tight" numberOfLines={1}>
            {activeSyllabus.subjectName}
          </Text>
          <Text className="text-xs text-muted mt-0.5">
            Tap any topic to mark complete or attach study notes
          </Text>
        </View>

        {/* Search Input */}
        <View className="flex-row items-center bg-surface border border-hairline rounded-2xl px-3.5 py-2.5 gap-2.5">
          <Search size={16} color="#8481A8" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search topics or notes..."
            placeholderTextColor="#8481A8"
            className="flex-1 text-ink text-sm"
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery("")}>
              <X size={16} color="#8481A8" />
            </Pressable>
          )}
        </View>

        {/* Filter Pills */}
        <View className="flex-row gap-2">
          {(["all", "remaining", "completed"] as const).map((tab) => {
            const active = filter === tab;
            return (
              <Pressable
                key={tab}
                onPress={() => setFilter(tab)}
                className={`px-3.5 py-1.5 rounded-full border ${
                  active ? "bg-primary border-primary" : "bg-surface border-hairline"
                }`}
              >
                <Text
                  className={`text-xs font-bold capitalize ${active ? "text-white" : "text-muted"}`}
                >
                  {tab}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="px-5 py-4 gap-4 pb-12">
        {filteredUnits.length === 0 ? (
          <View className="py-12 items-center">
            <Text className="text-muted text-sm font-medium">No matching topics found.</Text>
          </View>
        ) : (
          filteredUnits.map((unit) => {
            const isCollapsed = !!collapsed[unit.id];
            const doneCount = unit.topics.filter((t) => t.completed).length;
            const pct = Math.round((doneCount / unit.topics.length) * 100);

            return (
              <View
                key={unit.id}
                className="bg-surface border border-hairline rounded-3xl overflow-hidden"
              >
                <Pressable
                  onPress={() => setCollapsed((p) => ({ ...p, [unit.id]: !p[unit.id] }))}
                  className="p-4 flex-row items-center justify-between gap-3 bg-card/50"
                >
                  <View className="flex-row items-center gap-2.5 flex-1">
                    {isCollapsed ? (
                      <ChevronRight size={18} color="#818CF8" />
                    ) : (
                      <ChevronDown size={18} color="#818CF8" />
                    )}
                    <Text className="text-sm font-bold text-ink flex-1" numberOfLines={2}>
                      {unit.name}
                    </Text>
                  </View>
                  <View className="px-2.5 py-1 rounded-full bg-primary-soft border border-primary/30">
                    <Text className="text-[11px] font-bold text-indigo-300">
                      {doneCount}/{unit.topics.length} · {pct}%
                    </Text>
                  </View>
                </Pressable>

                {!isCollapsed && (
                  <View className="divide-y divide-hairline">
                    {unit.topics.map((topic) => (
                      <View
                        key={topic.id}
                        className="px-4 py-3.5 flex-row items-start gap-3 border-t border-hairline-soft"
                      >
                        <Pressable
                          onPress={() => {
                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                            toggleTopic(unit.id, topic.id);
                          }}
                          className={`w-6 h-6 rounded-lg items-center justify-center mt-0.5 border ${
                            topic.completed
                              ? "bg-status-complete border-status-complete"
                              : "bg-card border-hairline"
                          }`}
                        >
                          {topic.completed && <Check size={14} color="#080714" strokeWidth={3} />}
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
                              topic.completed ? "line-through text-muted-soft" : "text-body-strong"
                            }`}
                          >
                            {topic.name}
                          </Text>
                          {!!topic.notes && (
                            <Text className="text-xs text-muted mt-1" numberOfLines={2}>
                              {topic.notes}
                            </Text>
                          )}
                        </Pressable>

                        <View className="flex-row items-center gap-2">
                          <Pressable
                            onPress={() => {
                              setEditing({ unitId: unit.id, topicId: topic.id, title: topic.name });
                              setNoteDraft(topic.notes || "");
                            }}
                            className="p-1.5 rounded-lg bg-card"
                          >
                            <FileText size={14} color={topic.notes ? "#818CF8" : "#8481A8"} />
                          </Pressable>
                          <Pressable
                            onPress={() => toggleBookmark(unit.id, topic.id)}
                            className="p-1.5 rounded-lg bg-card"
                          >
                            <Star
                              size={14}
                              color={topic.bookmarked ? "#FBBF24" : "#8481A8"}
                              fill={topic.bookmarked ? "#FBBF24" : "transparent"}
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

      {/* Topic Note Editor Modal */}
      <Modal visible={!!editing} animationType="slide" transparent>
        <View className="flex-1 bg-black/70 justify-end">
          <View className="bg-surface border-t border-hairline rounded-t-3xl p-6 gap-4">
            <View className="flex-row items-center justify-between">
              <Text className="text-base font-bold text-ink flex-1 pr-3" numberOfLines={1}>
                {editing?.title}
              </Text>
              <Pressable onPress={() => setEditing(null)}>
                <X size={20} color="#A3A1C9" />
              </Pressable>
            </View>
            <TextInput
              value={noteDraft}
              onChangeText={setNoteDraft}
              multiline
              textAlignVertical="top"
              placeholder="Write key formulas, revision reminders, or page numbers..."
              placeholderTextColor="#8481A8"
              className="bg-card border border-hairline rounded-2xl p-4 text-ink text-sm h-36"
            />
            <Pressable
              onPress={async () => {
                if (editing) {
                  await updateTopicNotes(editing.unitId, editing.topicId, noteDraft);
                  setEditing(null);
                }
              }}
              className="bg-primary rounded-2xl py-3.5 items-center"
            >
              <Text className="text-white font-bold text-sm">Save Note</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
