import React from "react";
import { View, Text, Pressable, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import {
  LogIn,
  LogOut,
  RefreshCw,
  User,
  ShieldCheck,
  Star,
  BarChart3,
  Calendar,
  StickyNote,
  ChevronRight,
} from "lucide-react-native";
import { authClient } from "../../src/lib/auth-client";
import { useSyllabuses } from "../../src/context/SyllabusContext";
import { ObsidianBackdrop } from "../../src/components/ObsidianBackdrop";

export default function SettingsScreen() {
  const router = useRouter();
  const { data: sessionData } = authClient.useSession();
  const user = sessionData?.user;
  const { syllabuses, syncing, refreshSyllabuses } = useSyllabuses();

  return (
    <SafeAreaView
      className="flex-1 bg-[#0A0A0C]"
      style={{ flex: 1, backgroundColor: "#0A0A0C" }}
      edges={["top"]}
    >
      <ObsidianBackdrop />

      <ScrollView className="flex-1" contentContainerClassName="px-5 pt-4 pb-12 gap-5">
        <Text className="text-2xl font-black text-white tracking-tight">Settings</Text>

        {/* Profile Card */}
        <View className="bg-[#121216]/90 border border-white/15 rounded-3xl p-5 flex-row items-center gap-4">
          <View className="w-12 h-12 rounded-2xl bg-[#E5C17B]/15 border border-[#E5C17B]/40 items-center justify-center">
            <User size={22} color="#E5C17B" />
          </View>
          <View className="flex-1">
            <Text className="text-base font-bold text-white">
              {user?.name || "Guest Scholar (Offline)"}
            </Text>
            <Text className="text-xs text-white/55" numberOfLines={1}>
              {user?.email || "Sign in to enable live cloud sync"}
            </Text>
          </View>
        </View>

        {/* Cloud Sync Card */}
        <View className="bg-[#121216]/90 border border-white/15 rounded-3xl p-5 gap-3">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <ShieldCheck size={18} color="#E5C17B" />
              <Text className="text-sm font-bold text-white">
                {user ? "Cloud Sync" : "Local Offline Storage"}
              </Text>
            </View>
            <Text className="text-xs font-semibold text-white/55">
              {syllabuses.length} {syllabuses.length === 1 ? "course" : "courses"}
            </Text>
          </View>

          <Pressable
            onPress={refreshSyllabuses}
            disabled={syncing}
            className="bg-[#16161C] border border-white/15 rounded-2xl py-3 flex-row items-center justify-center gap-2"
          >
            <RefreshCw size={15} color="#E5C17B" />
            <Text className="text-xs font-bold text-white">
              {syncing ? "Syncing..." : user ? "Sync Now" : "Reload Local Data"}
            </Text>
          </Pressable>
        </View>

        {/* Quick Workspace Links */}
        <View className="bg-[#121216]/90 border border-white/15 rounded-3xl overflow-hidden">
          {[
            { label: "Bookmarks", sub: "Starred high-priority topics", path: "/bookmarks", icon: Star },
            { label: "Keep Notes", sub: "Formulas & revision cards", path: "/notes", icon: StickyNote },
            { label: "Progress Analytics", sub: "Unit mastery breakdown", path: "/analytics", icon: BarChart3 },
            { label: "Study Calendar", sub: "Exam countdown & deadlines", path: "/calendar", icon: Calendar },
          ].map((item, idx) => {
            const Icon = item.icon;
            return (
              <Pressable
                key={item.path}
                onPress={() => router.push(item.path as any)}
                className={`px-4 py-3.5 flex-row items-center gap-3 ${
                  idx < 3 ? "border-b border-white/10" : ""
                }`}
              >
                <View className="w-9 h-9 rounded-xl bg-[#E5C17B]/15 border border-[#E5C17B]/30 items-center justify-center">
                  <Icon size={16} color="#E5C17B" />
                </View>
                <View className="flex-1">
                  <Text className="text-sm font-bold text-white">{item.label}</Text>
                  <Text className="text-[11px] text-white/50">{item.sub}</Text>
                </View>
                <ChevronRight size={16} color="rgba(255,255,255,0.4)" />
              </Pressable>
            );
          })}
        </View>

        {/* Sign In or Sign Out */}
        {user ? (
          <Pressable
            onPress={() => authClient.signOut({})}
            className="bg-rose-500/15 border border-rose-500/35 rounded-2xl py-3.5 flex-row items-center justify-center gap-2"
          >
            <LogOut size={16} color="#F87171" />
            <Text className="text-[#F87171] font-bold text-sm">Sign Out</Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={() => router.push("/(auth)/sign-in")}
            className="bg-[#E5C17B] rounded-2xl py-3.5 flex-row items-center justify-center gap-2"
          >
            <LogIn size={16} color="#0A0A0C" />
            <Text className="text-[#0A0A0C] font-extrabold text-sm">Sign In / Sync Account</Text>
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
