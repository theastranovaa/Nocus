import React, { useMemo, useState } from "react";
import { View, Text, ScrollView, Pressable, TextInput } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ArrowLeft, Calendar as CalendarIcon, Clock, CheckCircle2 } from "lucide-react-native";
import { useSyllabuses } from "../src/context/SyllabusContext";
import { ObsidianBackdrop } from "../src/components/ObsidianBackdrop";

export default function CalendarScreen() {
  const router = useRouter();
  const { activeSyllabus, setExamDate, toggleTopic } = useSyllabuses();
  const [examInput, setExamInput] = useState(activeSyllabus?.examDate || "");

  const daysLeft = useMemo(() => {
    if (!activeSyllabus?.examDate) return null;
    const diff = new Date(activeSyllabus.examDate).getTime() - new Date().setHours(0, 0, 0, 0);
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  }, [activeSyllabus?.examDate]);

  const scheduledTopics = useMemo(() => {
    if (!activeSyllabus) return [];
    const items: {
      unitId: string;
      unitName: string;
      topicId: string;
      name: string;
      targetDate: string;
      completed: boolean;
    }[] = [];
    for (const u of activeSyllabus.units) {
      for (const t of u.topics) {
        if (t.targetDate) {
          items.push({
            unitId: u.id,
            unitName: u.name,
            topicId: t.id,
            name: t.name,
            targetDate: t.targetDate,
            completed: t.completed,
          });
        }
      }
    }
    return items.sort((a, b) => a.targetDate.localeCompare(b.targetDate));
  }, [activeSyllabus]);

  return (
    <SafeAreaView
      className="flex-1 bg-[#0A0A0C]"
      style={{ flex: 1, backgroundColor: "#0A0A0C" }}
      edges={["top"]}
    >
      <ObsidianBackdrop />

      <View className="px-5 pt-4 pb-3 border-b border-white/10 flex-row items-center gap-3">
        <Pressable
          onPress={() => router.back()}
          className="p-2 rounded-xl bg-[#121216] border border-white/15"
        >
          <ArrowLeft size={18} color="#E5C17B" />
        </Pressable>
        <View className="flex-1">
          <Text className="text-lg font-black text-white">Study Calendar</Text>
          <Text className="text-xs text-white/55" numberOfLines={1}>
            {activeSyllabus?.subjectName || "Exam Timeline"}
          </Text>
        </View>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="px-5 py-4 gap-5 pb-12">
        {/* Exam Countdown Card */}
        <View className="bg-[#121216]/90 border border-[#E5C17B]/25 rounded-3xl p-5 gap-3">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <CalendarIcon size={18} color="#E5C17B" />
              <Text className="text-sm font-bold text-white">Exam Countdown</Text>
            </View>
            {daysLeft !== null && (
              <View className="px-3 py-1 rounded-full bg-[#E5C17B]/15 border border-[#E5C17B]/35">
                <Text className="text-xs font-extrabold text-[#E5C17B]">
                  {daysLeft >= 0 ? `${daysLeft} days left` : "Exam passed"}
                </Text>
              </View>
            )}
          </View>

          <View className="flex-row gap-2">
            <TextInput
              value={examInput}
              onChangeText={setExamInput}
              placeholder="YYYY-MM-DD (e.g. 2026-12-28)"
              placeholderTextColor="rgba(255,255,255,0.4)"
              className="flex-1 bg-[#16161C] border border-white/15 rounded-2xl px-4 py-2.5 text-white text-sm"
            />
            <Pressable
              onPress={() => setExamDate(examInput.trim() || undefined)}
              className="px-4 py-2.5 bg-[#E5C17B] rounded-2xl justify-center"
            >
              <Text className="text-xs font-extrabold text-[#0A0A0C]">Save</Text>
            </Pressable>
          </View>
        </View>

        {/* Scheduled Topic Deadlines */}
        <View className="gap-2.5">
          <Text className="text-sm font-bold text-white">Scheduled Topics</Text>
          {scheduledTopics.length === 0 ? (
            <View className="bg-[#121216]/90 border border-white/15 rounded-2xl p-6 items-center gap-2">
              <Clock size={24} color="#E5C17B" />
              <Text className="text-xs text-white/55 text-center">
                No topic target dates yet. Tap the note icon on any topic in Checklist to set a deadline.
              </Text>
            </View>
          ) : (
            scheduledTopics.map((item) => (
              <Pressable
                key={item.topicId}
                onPress={() => toggleTopic(item.unitId, item.topicId)}
                className="bg-[#121216]/90 border border-white/15 rounded-2xl p-4 flex-row items-center gap-3"
              >
                <CheckCircle2
                  size={18}
                  color={item.completed ? "#E5C17B" : "rgba(255,255,255,0.35)"}
                />
                <View className="flex-1">
                  <Text
                    className={`text-sm font-semibold ${
                      item.completed ? "line-through text-white/40" : "text-white"
                    }`}
                  >
                    {item.name}
                  </Text>
                  <Text className="text-[11px] text-white/50">{item.unitName}</Text>
                </View>
                <View className="px-2.5 py-1 rounded-lg bg-[#E5C17B]/15 border border-[#E5C17B]/30">
                  <Text className="text-[11px] font-bold text-[#E5C17B]">{item.targetDate}</Text>
                </View>
              </Pressable>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
