import React from "react";
import { View, Text, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { LogIn, LogOut, RefreshCw, User, ShieldCheck } from "lucide-react-native";
import { authClient } from "../../src/lib/auth-client";
import { useSyllabuses } from "../../src/context/SyllabusContext";

export default function SettingsScreen() {
  const router = useRouter();
  const { data: sessionData } = authClient.useSession();
  const user = sessionData?.user;
  const { syllabuses, syncing, refreshSyllabuses } = useSyllabuses();

  return (
    <SafeAreaView className="flex-1 bg-bg px-5 pt-4 gap-5" edges={["top"]}>
      <Text className="text-2xl font-black text-ink tracking-tight">Settings</Text>

      {/* Profile Card */}
      <View className="bg-surface border border-hairline rounded-3xl p-5 flex-row items-center gap-4">
        <View className="w-12 h-12 rounded-2xl bg-primary-soft border border-primary/40 items-center justify-center">
          <User size={22} color="#818CF8" />
        </View>
        <View className="flex-1">
          <Text className="text-base font-bold text-ink">
            {user?.name || "Guest Scholar (Offline)"}
          </Text>
          <Text className="text-xs text-muted" numberOfLines={1}>
            {user?.email || "Sign in to enable live cloud sync"}
          </Text>
        </View>
      </View>

      {/* Cloud Sync Card */}
      <View className="bg-surface border border-hairline rounded-3xl p-5 gap-3">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <ShieldCheck size={18} color="#34D399" />
            <Text className="text-sm font-bold text-ink">
              {user ? "Cloud Sync" : "Local Offline Storage"}
            </Text>
          </View>
          <Text className="text-xs font-semibold text-muted">
            {syllabuses.length} {syllabuses.length === 1 ? "course" : "courses"}
          </Text>
        </View>

        <Pressable
          onPress={refreshSyllabuses}
          disabled={syncing}
          className="bg-card border border-hairline rounded-2xl py-3 flex-row items-center justify-center gap-2"
        >
          <RefreshCw size={15} color="#818CF8" />
          <Text className="text-xs font-bold text-body-strong">
            {syncing ? "Syncing..." : user ? "Sync Now" : "Reload Local Data"}
          </Text>
        </Pressable>
      </View>

      {/* Sign In or Sign Out */}
      {user ? (
        <Pressable
          onPress={() => authClient.signOut({})}
          className="bg-status-overdue/15 border border-status-overdue/30 rounded-2xl py-3.5 flex-row items-center justify-center gap-2"
        >
          <LogOut size={16} color="#F87171" />
          <Text className="text-status-overdue font-bold text-sm">Sign Out</Text>
        </Pressable>
      ) : (
        <Pressable
          onPress={() => router.push("/(auth)/sign-in")}
          className="bg-primary rounded-2xl py-3.5 flex-row items-center justify-center gap-2"
        >
          <LogIn size={16} color="#FFFFFF" />
          <Text className="text-white font-bold text-sm">Sign In / Sync Account</Text>
        </Pressable>
      )}
    </SafeAreaView>
  );
}
