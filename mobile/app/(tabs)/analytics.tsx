import React, { useMemo } from "react";
import { View, Text, ScrollView, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ArrowLeft, BarChart3, Star, CheckCircle2, Circle, Trophy, Plus, Sparkles } from "lucide-react-native";
import { useSyllabuses } from "../../src/context/SyllabusContext";
import { ObsidianBackdrop } from "../../src/components/ObsidianBackdrop";
import { MobileTopHeader } from "../../src/components/MobileTopHeader";

export default function AnalyticsScreen() {
  const router = useRouter();
  const { activeSyllabus } = useSyllabuses();

  const summary = useMemo(() => {
    if (!activeSyllabus) {
      return {
        total: 0,
        completed: 0,
        bookmarked: 0,
        pct: 0,
        units: [] as { id: string; name: string; done: number; total: number; pct: number }[],
      };
    }
    let total = 0;
    let completed = 0;
    let bookmarked = 0;
    const units = activeSyllabus.units.map((u) => {
      const uTotal = u.topics.length;
      const uDone = u.topics.filter((t) => t.completed).length;
      bookmarked += u.topics.filter((t) => t.bookmarked).length;
      total += uTotal;
      completed += uDone;
      return {
        id: u.id,
        name: u.name,
        done: uDone,
        total: uTotal,
        pct: uTotal > 0 ? Math.round((uDone / uTotal) * 100) : 0,
      };
    });
    return {
      total,
      completed,
      bookmarked,
      pct: total > 0 ? Math.round((completed / total) * 100) : 0,
      units,
    };
  }, [activeSyllabus]);

  return (
    <SafeAreaView
      className="flex-1 bg-[#0A0A0C]"
      style={{ flex: 1, backgroundColor: "#0A0A0C" }}
      edges={["top"]}
    >
      <ObsidianBackdrop />
      <MobileTopHeader />

      {!activeSyllabus ? (
        <View className="px-4 pt-6">
          <View
            className="rounded-3xl border border-white/10 p-8 items-center gap-4"
            style={{ backgroundColor: "rgba(18, 18, 22, 0.80)" }}
          >
            <View className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 items-center justify-center">
              <Trophy size={26} color="#E5C17B" />
            </View>
            <Text className="text-xl font-black text-white text-center">
              Unlock Performance Metrics
            </Text>
            <Text className="text-xs text-white/55 text-center leading-5 max-w-[280px]">
              Get comprehensive, real-time analytics on your study habits, syllabus completion speed, streaks, and target exam countdowns.
            </Text>
            <Pressable
              onPress={() => router.push("/(tabs)")}
              className="mt-1 px-6 py-3.5 rounded-full bg-[#E5C17B] flex-row items-center gap-2"
            >
              <Plus size={16} color="#0A0A0C" />
              <Text className="text-xs font-extrabold text-[#0A0A0C]">
                Upload or Select Syllabus
              </Text>
              <Sparkles size={14} color="#0A0A0C" />
            </Pressable>
          </View>
        </View>
      ) : (
        <>
          <View className="px-5 pt-3 pb-3 border-b border-white/10">
            <Text className="text-lg font-black text-white">Analytics & Progress</Text>
            <Text className="text-xs text-white/55" numberOfLines={1}>
              {activeSyllabus.subjectName}
            </Text>
          </View>

          <ScrollView
            className="flex-1"
            showsVerticalScrollIndicator={false}
            contentContainerClassName="px-5 py-4 gap-5 pb-28"
          >
            {/* Overall KPI Row */}
            <View className="flex-row gap-2.5">
              <View className="flex-1 bg-[#121216]/90 border border-[#E5C17B]/30 rounded-2xl p-4 gap-1">
                <CheckCircle2 size={16} color="#E5C17B" />
                <Text className="text-2xl font-black text-[#E5C17B] mt-1">{summary.pct}%</Text>
                <Text className="text-[11px] font-semibold text-white/55">Mastery</Text>
              </View>
              <View className="flex-1 bg-[#121216]/90 border border-white/15 rounded-2xl p-4 gap-1">
                <Circle size={16} color="#FFFFFF" />
                <Text className="text-2xl font-black text-white mt-1">
                  {summary.total - summary.completed}
                </Text>
                <Text className="text-[11px] font-semibold text-white/55">Remaining</Text>
              </View>
              <Pressable
                onPress={() => router.push("/bookmarks")}
                className="flex-1 bg-[#121216]/90 border border-white/15 rounded-2xl p-4 gap-1"
              >
                <Star size={16} color="#F3D59B" fill="#F3D59B" />
                <Text className="text-2xl font-black text-white mt-1">{summary.bookmarked}</Text>
                <Text className="text-[11px] font-semibold text-white/55">Starred</Text>
              </Pressable>
            </View>

            {/* Unit-by-Unit Mastery Bars */}
            <View className="bg-[#121216]/90 border border-white/15 rounded-3xl p-5 gap-4">
              <View className="flex-row items-center gap-2">
                <BarChart3 size={18} color="#E5C17B" />
                <Text className="text-sm font-bold text-white">Unit Mastery Breakdown</Text>
              </View>

              {summary.units.length === 0 ? (
                <Text className="text-xs text-white/55">No units available yet.</Text>
              ) : (
                summary.units.map((u) => (
                  <View key={u.id} className="gap-1.5">
                    <View className="flex-row items-center justify-between gap-2">
                      <Text className="text-xs font-semibold text-white/90 flex-1" numberOfLines={1}>
                        {u.name}
                      </Text>
                      <Text className="text-xs font-extrabold text-[#E5C17B]">
                        {u.done}/{u.total} ({u.pct}%)
                      </Text>
                    </View>
                    <View className="h-2 rounded-full bg-white/10 overflow-hidden">
                      <View className="h-full bg-[#E5C17B] rounded-full" style={{ width: `${u.pct}%` }} />
                    </View>
                  </View>
                ))
              )}
            </View>
          </ScrollView>
        </>
      )}
    </SafeAreaView>
  );
}
