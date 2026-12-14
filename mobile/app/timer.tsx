import React, { useEffect, useState } from "react";
import { View, Text, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { ArrowLeft, Play, Pause, RotateCcw, Timer as TimerIcon, Flame } from "lucide-react-native";
import { ObsidianBackdrop } from "../src/components/ObsidianBackdrop";

const PRESETS = [
  { label: "Pomodoro", minutes: 25 },
  { label: "Short Break", minutes: 5 },
  { label: "Deep Work", minutes: 50 },
];

export default function FocusTimerScreen() {
  const router = useRouter();
  const [selectedMinutes, setSelectedMinutes] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [sessionsDone, setSessionsDone] = useState(0);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          setSessionsDone((s) => s + 1);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  const selectPreset = (m: number) => {
    setRunning(false);
    setSelectedMinutes(m);
    setSecondsLeft(m * 60);
  };

  return (
    <SafeAreaView
      className="flex-1 bg-[#0A0A0C] px-5 pt-6 justify-between pb-10"
      style={{ flex: 1, backgroundColor: "#0A0A0C" }}
      edges={["top"]}
    >
      <ObsidianBackdrop />

      <View className="flex-row items-center justify-between">
        <Pressable
          onPress={() => router.back()}
          className="p-2 rounded-xl bg-[#121216] border border-white/15"
        >
          <ArrowLeft size={18} color="#E5C17B" />
        </Pressable>
        <View className="flex-row items-center gap-1.5 px-3 py-1 rounded-full bg-[#E5C17B]/15 border border-[#E5C17B]/35">
          <TimerIcon size={12} color="#E5C17B" />
          <Text className="text-[10px] font-extrabold uppercase tracking-widest text-[#E5C17B]">
            Deep Work Timer
          </Text>
        </View>
        <View className="w-9" />
      </View>

      <View className="items-center gap-2">
        <Text className="text-xl font-black text-white">Stay in Flow State</Text>
        {sessionsDone > 0 && (
          <View className="flex-row items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10">
            <Flame size={11} color="#E5C17B" />
            <Text className="text-[11px] font-bold text-[#E5C17B]">
              {sessionsDone} {sessionsDone === 1 ? "session" : "sessions"} completed today
            </Text>
          </View>
        )}
      </View>

      {/* Timer Dial */}
      <View className="items-center justify-center">
        <View className="w-64 h-64 rounded-full bg-[#121216]/90 border-4 border-[#E5C17B]/60 items-center justify-center">
          <Text className="text-6xl font-black text-white tracking-tight">
            {mins}:{secs}
          </Text>
          <Text className="text-xs font-semibold text-[#E5C17B]/85 mt-2">
            {running ? "Focus session active" : "Ready when you are"}
          </Text>
        </View>
      </View>

      {/* Controls & Presets */}
      <View className="gap-6">
        <View className="flex-row justify-center gap-2.5">
          {PRESETS.map((p) => {
            const active = selectedMinutes === p.minutes;
            return (
              <Pressable
                key={p.label}
                onPress={() => selectPreset(p.minutes)}
                className={`px-4 py-2 rounded-full border ${
                  active ? "bg-[#E5C17B] border-[#E5C17B]" : "bg-[#121216] border-white/15"
                }`}
              >
                <Text
                  className={`text-xs font-extrabold ${
                    active ? "text-[#0A0A0C]" : "text-white/65"
                  }`}
                >
                  {p.label} ({p.minutes}m)
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View className="flex-row items-center justify-center gap-4">
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
              setRunning((r) => !r);
            }}
            className="flex-1 bg-[#E5C17B] rounded-2xl py-4 flex-row items-center justify-center gap-2"
          >
            {running ? <Pause size={18} color="#0A0A0C" /> : <Play size={18} color="#0A0A0C" />}
            <Text className="text-[#0A0A0C] font-extrabold text-sm">
              {running ? "Pause" : "Start Focus"}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => selectPreset(selectedMinutes)}
            className="px-5 py-4 rounded-2xl bg-[#121216] border border-white/15 items-center justify-center"
          >
            <RotateCcw size={18} color="#E5C17B" />
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}
