import React, { useMemo, useState } from "react";
import { View, Text, Pressable, Image, Modal, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import {
  Menu,
  Cloud,
  LogIn,
  Bell,
  Clock,
  X,
  CheckCircle2,
  Calendar,
} from "lucide-react-native";
import { authClient } from "../lib/auth-client";
import { useSyllabuses } from "../context/SyllabusContext";
import { MobileSidebarDrawer } from "./MobileSidebarDrawer";
import { UniversalSearchModal } from "./UniversalSearchModal";

interface MobileTopHeaderProps {
  onOpenAddModal?: () => void;
}

export function MobileTopHeader({ onOpenAddModal }: MobileTopHeaderProps) {
  const router = useRouter();
  const { data: sessionData } = authClient.useSession();
  const user = sessionData?.user;
  const { syncing, activeSyllabus, activities } = useSyllabuses();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const displayName = user?.name?.split(" ")[0] || "Scholar";

  const notifications = useMemo(() => {
    const items: Array<{ id: string; title: string; body: string }> = [];
    if (activeSyllabus?.examDate) {
      const diff = Math.ceil(
        (new Date(activeSyllabus.examDate).getTime() - new Date().setHours(0, 0, 0, 0)) /
          (1000 * 60 * 60 * 24),
      );
      items.push({
        id: "exam",
        title: diff >= 0 ? `${diff} days until ${activeSyllabus.subjectName} exam` : "Exam date passed",
        body: `Target date: ${activeSyllabus.examDate}`,
      });
    }
    if (!user) {
      items.push({
        id: "sync",
        title: "Offline Guest Mode",
        body: "Sign in anytime to sync your syllabuses & notes across web and mobile.",
      });
    }
    return items;
  }, [activeSyllabus?.examDate, activeSyllabus?.subjectName, user]);

  return (
    <>
      <View className="px-4 py-2.5 border-b border-white/10 bg-[#0A0A0C]/90 flex-row items-center justify-between">
        <View className="flex-row items-center gap-2.5">
          <Pressable
            onPress={() => setDrawerOpen(true)}
            className="w-9 h-9 rounded-xl bg-[#121216] border border-white/15 items-center justify-center"
            accessibilityLabel="Open menu"
          >
            <Menu size={18} color="#E5C17B" />
          </Pressable>

          <Pressable
            onPress={() => router.push("/(tabs)")}
            className="flex-row items-center gap-2"
          >
            <View className="w-7 h-7 rounded-lg overflow-hidden items-center justify-center">
              <Image
                source={require("../../assets/nocus-logo.png")}
                style={{ width: 26, height: 26, tintColor: "#FFFFFF" }}
                resizeMode="contain"
              />
            </View>
            <View className="flex-row items-baseline gap-1.5">
              <Text className="text-lg font-black text-white tracking-tight">nocus</Text>
              <Text className="text-[9px] font-extrabold uppercase tracking-widest text-[#E5C17B]">
                BETA
              </Text>
            </View>
          </Pressable>
        </View>

        <View className="flex-row items-center gap-2">
          {syncing && (
            <View className="flex-row items-center gap-1 px-2 py-1 rounded-full bg-[#E5C17B]/15 border border-[#E5C17B]/30">
              <Cloud size={10} color="#E5C17B" />
            </View>
          )}
          <Pressable
            onPress={() => setNotifOpen(true)}
            className="w-9 h-9 rounded-full bg-[#16161C]/90 border border-white/15 items-center justify-center relative"
            accessibilityLabel="Notifications"
          >
            <Bell size={15} color="rgba(255,255,255,0.85)" />
            {notifications.length > 0 && (
              <View className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#E5C17B]" />
            )}
          </Pressable>
          <Pressable
            onPress={() => setActivityOpen(true)}
            className="w-9 h-9 rounded-full bg-[#16161C]/90 border border-white/15 items-center justify-center"
            accessibilityLabel="Recent Activity"
          >
            <Clock size={15} color="rgba(255,255,255,0.85)" />
          </Pressable>
          {user ? (
            <Pressable
              onPress={() => router.push("/(tabs)/settings")}
              className="w-9 h-9 rounded-full bg-[#E5C17B] items-center justify-center"
            >
              <Text className="text-xs font-black text-[#0A0A0C]">
                {displayName.charAt(0).toUpperCase()}
              </Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={() => router.push("/(auth)/sign-in")}
              className="flex-row items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#E5C17B]"
            >
              <LogIn size={13} color="#0A0A0C" />
              <Text className="text-xs font-extrabold text-[#0A0A0C]">Sign In</Text>
            </Pressable>
          )}
        </View>
      </View>

      <MobileSidebarDrawer visible={drawerOpen} onClose={() => setDrawerOpen(false)} />
      <UniversalSearchModal visible={searchOpen} onClose={() => setSearchOpen(false)} />

      {/* Notifications Modal */}
      <Modal visible={notifOpen} animationType="fade" transparent onRequestClose={() => setNotifOpen(false)}>
        <View className="flex-1 bg-black/75 justify-end">
          <View className="bg-[#121216] border-t border-white/15 rounded-t-3xl p-6 gap-3 max-h-[60%]">
            <View className="flex-row items-center justify-between pb-2 border-b border-white/10">
              <View className="flex-row items-center gap-2">
                <Bell size={16} color="#E5C17B" />
                <Text className="text-sm font-black text-white">Notifications</Text>
              </View>
              <Pressable onPress={() => setNotifOpen(false)}>
                <X size={18} color="rgba(255,255,255,0.6)" />
              </Pressable>
            </View>
            <ScrollView className="gap-2">
              {notifications.length === 0 ? (
                <Text className="text-xs text-white/55 py-4 text-center">
                  You're all caught up!
                </Text>
              ) : (
                notifications.map((n) => (
                  <View
                    key={n.id}
                    className="bg-[#16161C] border border-white/10 rounded-2xl p-3.5 mb-2 flex-row items-start gap-3"
                  >
                    <Calendar size={15} color="#E5C17B" style={{ marginTop: 2 }} />
                    <View className="flex-1">
                      <Text className="text-xs font-bold text-white">{n.title}</Text>
                      <Text className="text-[11px] text-white/55 mt-0.5">{n.body}</Text>
                    </View>
                  </View>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Recent Activity Modal */}
      <Modal visible={activityOpen} animationType="fade" transparent onRequestClose={() => setActivityOpen(false)}>
        <View className="flex-1 bg-black/75 justify-end">
          <View className="bg-[#121216] border-t border-white/15 rounded-t-3xl p-6 gap-3 max-h-[60%]">
            <View className="flex-row items-center justify-between pb-2 border-b border-white/10">
              <View className="flex-row items-center gap-2">
                <Clock size={16} color="#E5C17B" />
                <Text className="text-sm font-black text-white">Recent Activity</Text>
              </View>
              <Pressable onPress={() => setActivityOpen(false)}>
                <X size={18} color="rgba(255,255,255,0.6)" />
              </Pressable>
            </View>
            <ScrollView className="gap-2">
              {activities.length === 0 ? (
                <Text className="text-xs text-white/55 py-4 text-center">
                  Complete a topic or import a syllabus to see your activity log.
                </Text>
              ) : (
                activities.map((a) => (
                  <View
                    key={a.id}
                    className="bg-[#16161C] border border-white/10 rounded-2xl p-3.5 mb-2 flex-row items-center gap-3"
                  >
                    <CheckCircle2 size={15} color="#E5C17B" />
                    <View className="flex-1">
                      <Text className="text-xs font-bold text-white">{a.title}</Text>
                      <Text className="text-[11px] text-white/55" numberOfLines={1}>
                        {a.detail}
                      </Text>
                    </View>
                    <Text className="text-[10px] font-semibold text-white/40">{a.time}</Text>
                  </View>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}
