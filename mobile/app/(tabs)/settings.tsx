import React, { useState } from "react";
import { View, Text, Pressable, ScrollView, TextInput, Image, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import * as DocumentPicker from "expo-document-picker";
import {
  LogIn,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Bell,
  Moon,
  Camera,
  Pencil,
  Check,
  Sparkles,
  Star,
  Calendar,
  FolderArchive,
  Timer,
  ChevronRight,
} from "lucide-react-native";
import { authClient } from "../../src/lib/auth-client";
import { useSyllabuses } from "../../src/context/SyllabusContext";
import { ObsidianBackdrop } from "../../src/components/ObsidianBackdrop";
import { MobileTopHeader } from "../../src/components/MobileTopHeader";

export default function SettingsScreen() {
  const router = useRouter();
  const { data: sessionData } = authClient.useSession();
  const user = sessionData?.user;
  const { syllabuses, syncing, refreshSyllabuses } = useSyllabuses();

  const [tab, setTab] = useState<"general" | "about">("general");
  const [scholarName, setScholarName] = useState("Scholar");
  const [editingName, setEditingName] = useState(false);
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [liquidIntensity, setLiquidIntensity] = useState(true);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  const displayName = user?.name || scholarName || "Scholar";

  const handlePickAvatar = async () => {
    const res = await DocumentPicker.getDocumentAsync({
      type: ["image/png", "image/jpeg"],
      copyToCacheDirectory: true,
    });
    if (!res.canceled && res.assets?.[0]?.uri) {
      setAvatarUri(res.assets[0].uri);
    }
  };

  return (
    <SafeAreaView
      className="flex-1 bg-[#0A0A0C]"
      style={{ flex: 1, backgroundColor: "#0A0A0C" }}
      edges={["top"]}
    >
      <ObsidianBackdrop />
      <MobileTopHeader />

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerClassName="px-4 pt-4 pb-28 gap-4"
      >
        {/* Page Heading */}
        <View>
          <Text className="text-2xl font-black text-white tracking-tight">Settings</Text>
          <Text className="text-xs text-white/55 mt-0.5">
            Manage your profile, workspace preferences, and local data
          </Text>
        </View>

        {/* Segmented Tab Pill: General | About App */}
        <View
          className="self-start flex-row rounded-full border border-white/15 p-1"
          style={{ backgroundColor: "rgba(18, 18, 22, 0.85)" }}
        >
          <Pressable
            onPress={() => setTab("general")}
            className={`px-4 py-1.5 rounded-full border ${
              tab === "general"
                ? "bg-[#E5C17B]/15 border-[#E5C17B]/50"
                : "border-transparent"
            }`}
          >
            <Text
              className={`text-xs font-bold ${
                tab === "general" ? "text-[#E5C17B]" : "text-white/60"
              }`}
            >
              General
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setTab("about")}
            className={`px-4 py-1.5 rounded-full border ${
              tab === "about"
                ? "bg-[#E5C17B]/15 border-[#E5C17B]/50"
                : "border-transparent"
            }`}
          >
            <Text
              className={`text-xs font-bold ${
                tab === "about" ? "text-[#E5C17B]" : "text-white/60"
              }`}
            >
              About App
            </Text>
          </Pressable>
        </View>

        {tab === "general" ? (
          <>
            {/* Profile Card (matching screenshot) */}
            <View
              className="rounded-3xl border border-white/15 p-5 gap-4"
              style={{ backgroundColor: "rgba(18, 18, 22, 0.82)" }}
            >
              <View className="flex-row items-center gap-4">
                <View className="w-16 h-16 rounded-full bg-[#2A2418] border border-[#E5C17B]/55 items-center justify-center overflow-hidden">
                  {avatarUri ? (
                    <Image source={{ uri: avatarUri }} style={{ width: 64, height: 64 }} />
                  ) : (
                    <Text className="text-xl font-black text-[#E5C17B]">
                      {displayName.charAt(0).toUpperCase()}
                    </Text>
                  )}
                </View>

                <View className="flex-1">
                  {editingName ? (
                    <View className="flex-row items-center gap-2">
                      <TextInput
                        value={scholarName}
                        onChangeText={setScholarName}
                        className="flex-1 bg-[#16161C] border border-[#E5C17B]/40 rounded-xl px-3 py-1.5 text-white text-sm font-bold"
                        autoFocus
                      />
                      <Pressable
                        onPress={() => setEditingName(false)}
                        className="p-2 rounded-xl bg-[#E5C17B]"
                      >
                        <Check size={14} color="#0A0A0C" />
                      </Pressable>
                    </View>
                  ) : (
                    <View className="flex-row items-center gap-2">
                      <Text className="text-lg font-black text-white">{displayName}</Text>
                      {!user && (
                        <Pressable onPress={() => setEditingName(true)} className="p-1">
                          <Pencil size={13} color="rgba(255,255,255,0.6)" />
                        </Pressable>
                      )}
                    </View>
                  )}
                  <Text className="text-xs text-white/55 mt-0.5" numberOfLines={1}>
                    {user?.email || "Active Scholar • Student Account"}
                  </Text>
                </View>
              </View>

              <View className="flex-row items-center gap-2.5">
                <Pressable
                  onPress={handlePickAvatar}
                  className="flex-row items-center gap-2 px-4 py-2.5 rounded-full bg-white/5 border border-white/15"
                >
                  <Camera size={14} color="#FFFFFF" />
                  <Text className="text-xs font-bold text-white">Upload Photo</Text>
                </Pressable>

                {user ? (
                  <Pressable
                    onPress={() => authClient.signOut({})}
                    className="flex-row items-center gap-2 px-4 py-2.5 rounded-full bg-rose-500/10 border border-rose-500/35"
                  >
                    <LogOut size={14} color="#F87171" />
                    <Text className="text-xs font-bold text-[#F87171]">Sign Out</Text>
                  </Pressable>
                ) : (
                  <Pressable
                    onPress={() => router.push("/(auth)/sign-in")}
                    className="flex-row items-center gap-2 px-4 py-2.5 rounded-full bg-[#E5C17B]"
                  >
                    <LogIn size={14} color="#0A0A0C" />
                    <Text className="text-xs font-extrabold text-[#0A0A0C]">Sign In</Text>
                  </Pressable>
                )}
              </View>
            </View>

            {/* Preferences Card (Appearance, Notifications, Privacy & Local Storage) */}
            <View
              className="rounded-3xl border border-white/15 overflow-hidden"
              style={{ backgroundColor: "rgba(18, 18, 22, 0.82)" }}
            >
              {/* Row 1: Appearance */}
              <View className="p-4 flex-row items-center gap-3.5 border-b border-white/10">
                <View className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 items-center justify-center">
                  <Moon size={16} color="#E5C17B" />
                </View>
                <View className="flex-1">
                  <Text className="text-sm font-bold text-white">Appearance</Text>
                  <Text className="text-[11px] text-white/55 mt-0.5 leading-4">
                    Obsidian liquid-glass intensity & dark canvas mode
                  </Text>
                </View>
                <Pressable
                  onPress={() => setLiquidIntensity((v) => !v)}
                  className={`w-12 h-7 rounded-full p-1 justify-center ${
                    liquidIntensity ? "bg-[#E5C17B]" : "bg-white/15"
                  }`}
                >
                  <View
                    className={`w-5 h-5 rounded-full bg-[#0A0A0C] ${
                      liquidIntensity ? "self-end" : "self-start"
                    }`}
                  />
                </Pressable>
              </View>

              {/* Row 2: Notifications */}
              <View className="p-4 flex-row items-center gap-3.5 border-b border-white/10">
                <View className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 items-center justify-center">
                  <Bell size={16} color="#E5C17B" />
                </View>
                <View className="flex-1">
                  <Text className="text-sm font-bold text-white">Notifications</Text>
                  <Text className="text-[11px] text-white/55 mt-0.5 leading-4">
                    Daily study reminders and Pomodoro session alerts
                  </Text>
                </View>
                <Pressable
                  onPress={() => setNotificationsEnabled((v) => !v)}
                  className={`w-12 h-7 rounded-full p-1 justify-center ${
                    notificationsEnabled ? "bg-[#E5C17B]" : "bg-white/15"
                  }`}
                >
                  <View
                    className={`w-5 h-5 rounded-full bg-[#0A0A0C] ${
                      notificationsEnabled ? "self-end" : "self-start"
                    }`}
                  />
                </Pressable>
              </View>

              {/* Row 3: Privacy & Local Storage */}
              <View className="p-4 flex-row items-center gap-3.5 border-b border-white/10">
                <View className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 items-center justify-center">
                  <ShieldCheck size={16} color="#E5C17B" />
                </View>
                <View className="flex-1">
                  <Text className="text-sm font-bold text-white">Privacy & Local Storage</Text>
                  <Text className="text-[11px] text-white/55 mt-0.5 leading-4">
                    All syllabuses, notes, and progress are stored locally on your device.
                  </Text>
                </View>
                <Pressable
                  onPress={() =>
                    Alert.alert(
                      "Privacy & Storage",
                      "Your data stays private on-device in offline mode, and syncs encrypted to Turso when signed in.",
                    )
                  }
                >
                  <Text className="text-xs font-bold text-[#E5C17B]">Learn More</Text>
                </Pressable>
              </View>

              {/* Row 4: Sync Action */}
              <View className="p-4 flex-row items-center justify-between">
                <Text className="text-xs font-semibold text-white/60">
                  {syllabuses.length} {syllabuses.length === 1 ? "course" : "courses"} cached
                </Text>
                <Pressable
                  onPress={refreshSyllabuses}
                  disabled={syncing}
                  className="flex-row items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/5 border border-white/15"
                >
                  <RefreshCw size={13} color="#E5C17B" />
                  <Text className="text-xs font-bold text-white">
                    {syncing ? "Syncing..." : user ? "Sync Now" : "Refresh Local"}
                  </Text>
                </Pressable>
              </View>
            </View>
          </>
        ) : (
          /* About App Tab */
          <View className="gap-4">
            <View
              className="rounded-3xl border border-white/15 p-5 gap-3"
              style={{ backgroundColor: "rgba(18, 18, 22, 0.82)" }}
            >
              <View className="flex-row items-center gap-2">
                <Sparkles size={18} color="#E5C17B" />
                <Text className="text-base font-black text-white">Nocus Study Workspace</Text>
              </View>
              <Text className="text-xs text-white/60 leading-5">
                Version 2.5.0 Beta • Obsidian & Warm Champagne Gold Liquid Glass Edition. Built for distraction-free syllabus tracking, AI PDF parsing, Keep Notes, Study Vault, and Pomodoro focus.
              </Text>
            </View>

            <View
              className="rounded-3xl border border-white/15 overflow-hidden"
              style={{ backgroundColor: "rgba(18, 18, 22, 0.82)" }}
            >
              {[
                { label: "Bookmarks", sub: "Starred high-priority topics", path: "/bookmarks", icon: Star },
                { label: "Study Calendar", sub: "Exam countdown & deadlines", path: "/calendar", icon: Calendar },
                { label: "PDF Library", sub: "Cloud R2 documents & slides", path: "/vault", icon: FolderArchive },
                { label: "Focus Timer", sub: "Pomodoro & deep work sessions", path: "/timer", icon: Timer },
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
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
