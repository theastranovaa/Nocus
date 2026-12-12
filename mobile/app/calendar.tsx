import React, { useMemo, useState } from "react";
import { View, Text, ScrollView, Pressable, TextInput } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ArrowLeft, Calendar as CalendarIcon, Clock, CheckCircle2 } from "lucide-react-native";
import { useSyllabuses } from "../src/context/SyllabusContext";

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
    const items: { unitId: string; unitName: string; topicId: string; name: string; targetDate: string; completed: boolean }[] = [];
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
    <SafeAreaView className="flex-1 bg-bg" edges={["top"]}>
      <View className="px-5 pt-4 pb-3 border-b border-hairline flex-row items-center gap-3">
        <Pressable onPress={() => router.back()} className="p-2 rounded-xl bg-surface border border-hairline">
          <ArrowLeft size={18} color="#E5E2F5" />
        </Pressable>
        <View>
          <Text className="text-lg font-black text-ink">Study Calendar</Text>
          <Text className="text-xs text-muted">{activeSyllabus?.subjectName || "Exam Timeline"}</Text>
        </View>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="px-5 py-4 gap-5 pb-12">
        {/* Exam Countdown Card */}
        <View className="bg-surface border border-hairline rounded-3xl p-5 gap-3">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <CalendarIcon size={18} color="#60A5FA" />
              <Text className="text-sm font-bold text-ink">Exam Countdown</Text>
            </View>
            {daysLeft !== null && (
              <View className="px-3 py-1 rounded-full bg-primary-soft border border-primary/30">
                <Text className="text-xs font-bold text-indigo-300">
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
              placeholderTextColor="#8481A8"
              className="flex-1 bg-card border border-hairline rounded-2xl px-4 py-2.5 text-ink text-sm"
            />
            <Pressable
              onPress={() => setExamDate(examInput.trim() || undefined)}
              className="px-4 py-2.5 bg-primary rounded-2xl justify-center"
            >
              <Text className="text-xs font-bold text-white">Save</Text>
            </Pressable>
          </View>
        </View>

        {/* Scheduled Topic Deadlines */}
        <View className="gap-2.5">
          <Text className="text-sm font-bold text-ink">Scheduled Topics</Text>
          {scheduledTopics.length === 0 ? (
            <View className="bg-surface border border-hairline rounded-2xl p-6 items-center gap-2">
              <Clock size={24} color="#8481A8" />
              <Text className="text-xs text-muted text-center">
                No topic target dates set yet. Topics with target dates from web or mobile appear here.
              </Text>
            </View>
          ) : (
            scheduledTopics.map((item) => (
              <Pressable
                key={item.topicId}
                onPress={() => toggleTopic(item.unitId, item.topicId)}
                className="bg-surface border border-hairline rounded-2xl p-4 flex-row items-center gap-3"
              >
                <CheckCircle2 size={18} color={item.completed ? "#34D399" : "#60A5FA"} />
                <View className="flex-1">
                  <Text
                    className={`text-sm font-semibold ${
                      item.completed ? "line-through text-muted-soft" : "text-ink"
                    }`}
                  >
                    {item.name}
                  </Text>
                  <Text className="text-[11px] text-muted mt-0.5">{item.unitName}</Text>
                </View>
                <Text className="text-xs font-bold text-indigo-300">{item.targetDate}</Text>
              </Pressable>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
