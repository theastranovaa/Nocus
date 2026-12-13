import React, { useMemo } from "react";
import { View, Text, ScrollView, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import { ArrowLeft, Star, Check, BookOpen } from "lucide-react-native";
import { useSyllabuses } from "../src/context/SyllabusContext";
import { ObsidianBackdrop } from "../src/components/ObsidianBackdrop";

export default function BookmarksScreen() {
  const router = useRouter();
  const { activeSyllabus, toggleTopic, toggleBookmark } = useSyllabuses();

  const bookmarkedTopics = useMemo(() => {
    if (!activeSyllabus) return [];
    const items: Array<{
      unitId: string;
      unitName: string;
      topicId: string;
      name: string;
      notes?: string;
      completed: boolean;
    }> = [];
    for (const u of activeSyllabus.units) {
      for (const t of u.topics) {
        if (t.bookmarked) {
          items.push({
            unitId: u.id,
            unitName: u.name,
            topicId: t.id,
            name: t.name,
            notes: t.notes,
            completed: t.completed,
          });
        }
      }
    }
    return items;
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
          <Text className="text-lg font-black text-white">Bookmarks</Text>
          <Text className="text-xs text-white/55" numberOfLines={1}>
            {activeSyllabus?.subjectName || "Starred High-Priority Topics"}
          </Text>
        </View>
        <View className="px-2.5 py-1 rounded-full bg-[#E5C17B]/15 border border-[#E5C17B]/35">
          <Text className="text-xs font-extrabold text-[#E5C17B]">{bookmarkedTopics.length}</Text>
        </View>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="px-5 py-4 gap-3 pb-12">
        {bookmarkedTopics.length === 0 ? (
          <View className="bg-[#121216]/90 border border-white/15 rounded-3xl p-8 items-center gap-2.5 mt-4">
            <Star size={30} color="#E5C17B" />
            <Text className="text-sm font-bold text-white mt-1">No Bookmarked Topics Yet</Text>
            <Text className="text-xs text-white/55 text-center leading-5">
              Tap the star icon on any topic in the Checklist to save important chapters here.
            </Text>
            <Pressable
              onPress={() => router.push("/(tabs)/checklist")}
              className="mt-2 px-4 py-2.5 rounded-xl bg-[#E5C17B]"
            >
              <Text className="text-xs font-extrabold text-[#0A0A0C]">Open Checklist</Text>
            </Pressable>
          </View>
        ) : (
          bookmarkedTopics.map((item) => (
            <View
              key={item.topicId}
              className="bg-[#121216]/90 border border-[#E5C17B]/25 rounded-2xl p-4 flex-row items-start gap-3"
            >
              <Pressable
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                  toggleTopic(item.unitId, item.topicId);
                }}
                className={`w-6 h-6 rounded-lg items-center justify-center mt-0.5 border ${
                  item.completed
                    ? "bg-[#E5C17B] border-[#E5C17B]"
                    : "bg-[#16161C] border-white/20"
                }`}
              >
                {item.completed && <Check size={14} color="#0A0A0C" strokeWidth={3} />}
              </Pressable>

              <View className="flex-1">
                <View className="flex-row items-center gap-1.5">
                  <BookOpen size={11} color="#E5C17B" />
                  <Text className="text-[11px] font-bold text-[#E5C17B]" numberOfLines={1}>
                    {item.unitName}
                  </Text>
                </View>
                <Text
                  className={`text-sm font-semibold mt-1 ${
                    item.completed ? "line-through text-white/40" : "text-white"
                  }`}
                >
                  {item.name}
                </Text>
                {!!item.notes && (
                  <Text className="text-xs text-white/55 mt-1" numberOfLines={2}>
                    {item.notes}
                  </Text>
                )}
              </View>

              <Pressable
                onPress={() => toggleBookmark(item.unitId, item.topicId)}
                className="p-2 rounded-xl bg-[#16161C] border border-white/10"
              >
                <Star size={15} color="#E5C17B" fill="#E5C17B" />
              </Pressable>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
