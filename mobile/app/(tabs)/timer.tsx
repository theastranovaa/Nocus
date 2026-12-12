import React, { useEffect, useState } from "react";
import { View, Text, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { Play, Pause, RotateCcw, Timer as TimerIcon } from "lucide-react-native";

const PRESETS = [
  { label: "Pomodoro", minutes: 25 },
  { label: "Short Break", minutes: 5 },
  { label: "Deep Work", minutes: 50 },
];

export default function FocusTimerScreen() {
  const [selectedMinutes, setSelectedMinutes] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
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
    <SafeAreaView className="flex-1 bg-bg px-5 pt-6 justify-between pb-10" edges={["top"]}>
      <View className="items-center gap-2">
        <View className="flex-row items-center gap-1.5 px-3 py-1 rounded-full bg-primary-soft border border-primary/30">
          <TimerIcon size={12} color="#A5B4FC" />
          <Text className="text-[10px] font-extrabold uppercase tracking-widest text-indigo-300">
            Deep Work Timer
          </Text>
        </View>
        <Text className="text-xl font-black text-ink">Stay in Flow State</Text>
      </View>

      {/* Timer Dial */}
      <View className="items-center justify-center">
        <View className="w-64 h-64 rounded-full bg-surface border-4 border-primary/40 items-center justify-center">
          <Text className="text-6xl font-black text-ink tracking-tight">
            {mins}:{secs}
          </Text>
          <Text className="text-xs font-semibold text-muted mt-2">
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
                  active ? "bg-primary border-primary" : "bg-surface border-hairline"
                }`}
              >
                <Text className={`text-xs font-bold ${active ? "text-white" : "text-muted"}`}>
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
            className="flex-1 bg-primary rounded-2xl py-4 flex-row items-center justify-center gap-2"
          >
            {running ? <Pause size={18} color="#fff" /> : <Play size={18} color="#fff" />}
            <Text className="text-white font-bold text-sm">{running ? "Pause" : "Start Focus"}</Text>
          </Pressable>

          <Pressable
            onPress={() => selectPreset(selectedMinutes)}
            className="w-14 h-14 bg-surface border border-hairline rounded-2xl items-center justify-center"
          >
            <RotateCcw size={18} color="#A3A1C9" />
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}
