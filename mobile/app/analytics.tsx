import React, { useMemo } from "react";
import { View, Text, ScrollView, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ArrowLeft, BarChart3, Star, CheckCircle2, Circle } from "lucide-react-native";
import { useSyllabuses } from "../src/context/SyllabusContext";

export default function AnalyticsScreen() {
  const router = useRouter();
  const { activeSyllabus } = useSyllabuses();

  const summary = useMemo(() => {
    if (!activeSyllabus) {
      return { total: 0, completed: 0, bookmarked: 0, pct: 0, units: [] as { id: string; name: string; done: number; total: number; pct: number }[] };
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
    <SafeAreaView className="flex-1 bg-bg" edges={["top"]}>
      <View className="px-5 pt-4 pb-3 border-b border-hairline flex-row items-center gap-3">
        <Pressable onPress={() => router.back()} className="p-2 rounded-xl bg-surface border border-hairline">
          <ArrowLeft size={18} color="#E5E2F5" />
        </Pressable>
        <View>
          <Text className="text-lg font-black text-ink">Progress Analytics</Text>
          <Text className="text-xs text-muted">{activeSyllabus?.subjectName || "Mastery Breakdown"}</Text>
        </View>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="px-5 py-4 gap-5 pb-12">
        {/* Overall KPI Row */}
        <View className="flex-row gap-2.5">
          <View className="flex-1 bg-surface border border-hairline rounded-2xl p-4 gap-1">
            <CheckCircle2 size={16} color="#34D399" />
            <Text className="text-2xl font-black text-ink mt-1">{summary.pct}%</Text>
            <Text className="text-[11px] font-semibold text-muted">Mastery</Text>
          </View>
          <View className="flex-1 bg-surface border border-hairline rounded-2xl p-4 gap-1">
            <Circle size={16} color="#818CF8" />
            <Text className="text-2xl font-black text-ink mt-1">
              {summary.total - summary.completed}
            </Text>
            <Text className="text-[11px] font-semibold text-muted">Remaining</Text>
          </View>
          <View className="flex-1 bg-surface border border-hairline rounded-2xl p-4 gap-1">
            <Star size={16} color="#FBBF24" />
            <Text className="text-2xl font-black text-ink mt-1">{summary.bookmarked}</Text>
            <Text className="text-[11px] font-semibold text-muted">Starred</Text>
          </View>
        </View>

        {/* Unit-by-Unit Mastery Bars */}
        <View className="bg-surface border border-hairline rounded-3xl p-5 gap-4">
          <View className="flex-row items-center gap-2">
            <BarChart3 size={18} color="#818CF8" />
            <Text className="text-sm font-bold text-ink">Unit Mastery Breakdown</Text>
          </View>

          {summary.units.length === 0 ? (
            <Text className="text-xs text-muted">No units available yet.</Text>
          ) : (
            summary.units.map((u) => (
              <View key={u.id} className="gap-1.5">
                <View className="flex-row items-center justify-between gap-2">
                  <Text className="text-xs font-semibold text-body-strong flex-1" numberOfLines={1}>
                    {u.name}
                  </Text>
                  <Text className="text-xs font-bold text-indigo-400">
                    {u.done}/{u.total} ({u.pct}%)
                  </Text>
                </View>
                <View className="w-full h-2 bg-card-strong rounded-full overflow-hidden">
                  <View className="h-full bg-primary rounded-full" style={{ width: `${u.pct}%` }} />
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
