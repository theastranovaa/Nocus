import React from "react";
import { View, Text, Modal, Pressable, ScrollView, Image } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { usePathname, useRouter } from "expo-router";
import {
  LayoutDashboard,
  ListTodo,
  LineChart,
  FileText,
  Calendar,
  FolderArchive,
  Star,
  Settings,
  X,
  Flame,
  Timer,
} from "lucide-react-native";
import { authClient } from "../lib/auth-client";
import { useSyllabuses } from "../context/SyllabusContext";

interface MobileSidebarDrawerProps {
  visible: boolean;
  onClose: () => void;
}

function getInitials(name: string): string {
  const clean = name.trim();
  const upper = clean.toUpperCase();
  if (upper.includes("ELECTROMAGNETIC")) return "EM";
  if (upper.includes("ENGLISH")) return "EN";
  if (upper.includes("MATH")) return "MA";
  if (upper.includes("CONTROL SYSTEM")) return "CS";
  if (upper.includes("ELECTRICAL MACHINE")) return "EI";
  const parts = clean.split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return clean.substring(0, 2).toUpperCase() || "NC";
}

export function MobileSidebarDrawer({ visible, onClose }: MobileSidebarDrawerProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: sessionData } = authClient.useSession();
  const user = sessionData?.user;
  const { syllabuses, activeSyllabus, setActiveSyllabusId } = useSyllabuses();

  const notesCount = activeSyllabus?.keepNotes?.length ?? 0;
  const bookmarksCount = activeSyllabus
    ? activeSyllabus.units.reduce(
        (acc, u) => acc + u.topics.filter((t) => t.bookmarked).length,
        0,
      )
    : 0;

  const navItems = [
    { id: "dashboard", label: "Dashboard", path: "/(tabs)", match: ["/", "/(tabs)"], icon: LayoutDashboard },
    { id: "checklist", label: "Syllabus Checklist", path: "/(tabs)/checklist", match: ["/checklist"], icon: ListTodo },
    { id: "analytics", label: "Analytics & Progress", path: "/(tabs)/analytics", match: ["/analytics"], icon: LineChart },
    { id: "notes", label: "Study Notes", path: "/(tabs)/notes", match: ["/notes"], icon: FileText, badge: notesCount },
    { id: "calendar", label: "Study Calendar", path: "/calendar", match: ["/calendar"], icon: Calendar },
    { id: "vault", label: "PDF Library", path: "/vault", match: ["/vault"], icon: FolderArchive },
    { id: "bookmarks", label: "Bookmarks", path: "/bookmarks", match: ["/bookmarks"], icon: Star, badge: bookmarksCount },
    { id: "timer", label: "Focus Timer", path: "/timer", match: ["/timer"], icon: Timer },
    { id: "settings", label: "Settings", path: "/(tabs)/settings", match: ["/settings"], icon: Settings },
  ];

  const navigate = (path: string) => {
    onClose();
    router.push(path as any);
  };

  const displayName = user?.name?.split(" ")[0] || "Scholar";

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View className="flex-1 flex-row">
        {/* Drawer Panel (matching screenshot) */}
        <View
          className="w-[270px] h-full border-r border-white/15"
          style={{ backgroundColor: "rgba(12, 12, 15, 0.98)" }}
        >
          <SafeAreaView className="flex-1" edges={["top", "bottom"]}>
            {/* Drawer Header */}
            <View className="px-4 py-3.5 border-b border-white/10 flex-row items-center justify-between">
              <Pressable
                onPress={() => navigate("/(tabs)")}
                className="flex-row items-center gap-2.5"
              >
                <View className="w-8 h-8 rounded-xl overflow-hidden items-center justify-center">
                  <Image
                    source={require("../../assets/nocus-logo.png")}
                    style={{ width: 28, height: 28, tintColor: "#FFFFFF" }}
                    resizeMode="contain"
                  />
                </View>
                <View className="flex-row items-baseline gap-1.5">
                  <Text className="text-lg font-black text-white leading-5">nocus</Text>
                  <Text className="text-[8px] font-extrabold uppercase tracking-widest text-[#E5C17B]">
                    BETA
                  </Text>
                </View>
              </Pressable>

              <Pressable
                onPress={onClose}
                className="p-2 rounded-full bg-white/5 border border-white/10"
              >
                <X size={16} color="rgba(255,255,255,0.65)" />
              </Pressable>
            </View>

            {/* Nav Items */}
            <ScrollView className="flex-1 px-3 py-4" contentContainerClassName="gap-1.5 pb-6">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  item.id === "dashboard"
                    ? pathname === "/" || pathname === "/(tabs)" || pathname === "/index"
                    : item.match.some((m) => pathname.includes(m));

                return (
                  <Pressable
                    key={item.id}
                    onPress={() => navigate(item.path)}
                    className={`flex-row items-center justify-between px-3 py-2 rounded-full border ${
                      isActive
                        ? "bg-[#E5C17B]/10 border-[#E5C17B]/45"
                        : "border-transparent"
                    }`}
                  >
                    <View className="flex-row items-center gap-3 flex-1">
                      <View
                        className={`w-7 h-7 rounded-full items-center justify-center ${
                          isActive ? "bg-[#E5C17B]" : ""
                        }`}
                      >
                        <Icon
                          size={15}
                          color={isActive ? "#0A0A0C" : "rgba(255,255,255,0.78)"}
                          strokeWidth={isActive ? 2.4 : 2}
                        />
                      </View>
                      <Text
                        className={`text-xs font-semibold ${
                          isActive ? "font-bold text-[#E5C17B]" : "text-white/75"
                        }`}
                        numberOfLines={1}
                      >
                        {item.label}
                      </Text>
                    </View>

                    {item.badge !== undefined && item.badge > 0 && (
                      <View
                        className={`px-2 py-0.5 rounded-full ${
                          isActive ? "bg-[#E5C17B]" : "bg-white/10"
                        }`}
                      >
                        <Text
                          className={`text-[9px] font-black ${
                            isActive ? "text-[#0A0A0C]" : "text-white/75"
                          }`}
                        >
                          {item.badge}
                        </Text>
                      </View>
                    )}
                  </Pressable>
                );
              })}

              {/* Divider + MY SUBJECTS */}
              <View className="my-3 border-t border-white/10" />
              <Text className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-widest text-white/40">
                My Subjects
              </Text>

              {syllabuses.length === 0 ? (
                <Text className="px-3 py-2 text-[11px] italic text-white/40">
                  No subjects yet
                </Text>
              ) : (
                <View className="gap-1.5">
                  {syllabuses.map((s) => {
                    const selected = activeSyllabus?.id === s.id;
                    return (
                      <Pressable
                        key={s.id}
                        onPress={() => {
                          setActiveSyllabusId(s.id);
                          navigate("/(tabs)/checklist");
                        }}
                        className={`flex-row items-center gap-2.5 px-3 py-2.5 rounded-2xl border ${
                          selected
                            ? "bg-[#E5C17B]/10 border-[#E5C17B]/45"
                            : "bg-white/5 border-white/10"
                        }`}
                      >
                        <View className="w-7 h-7 rounded-full bg-[#E5C17B]/15 border border-[#E5C17B]/35 items-center justify-center">
                          <Text className="text-[10px] font-bold text-[#E5C17B]">
                            {getInitials(s.subjectName)}
                          </Text>
                        </View>
                        <Text
                          className={`text-xs flex-1 ${
                            selected ? "font-bold text-white" : "text-white/75"
                          }`}
                          numberOfLines={1}
                        >
                          {s.subjectName}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </ScrollView>

            {/* Drawer Footer */}
            <View className="px-4 py-3.5 border-t border-white/10 flex-row items-center justify-between">
              <View className="flex-row items-center gap-2.5">
                <View className="w-8 h-8 rounded-full bg-[#16161C] border border-white/10 items-center justify-center">
                  <Flame size={15} color="#E5C17B" />
                </View>
                <View>
                  <Text className="text-[9px] font-bold uppercase tracking-wider text-white/45">
                    Daily Streak
                  </Text>
                  <Text className="text-xs font-bold text-white">
                    {activeSyllabus?.streak || 0} Days
                  </Text>
                </View>
              </View>

              <Pressable
                onPress={() => navigate(user ? "/(tabs)/settings" : "/(auth)/sign-in")}
                className="w-8 h-8 rounded-full bg-[#E5C17B] items-center justify-center"
              >
                <Text className="text-xs font-black text-[#0A0A0C]">
                  {displayName.charAt(0).toUpperCase()}
                </Text>
              </Pressable>
            </View>
          </SafeAreaView>
        </View>

        {/* Backdrop tap to close */}
        <Pressable onPress={onClose} className="flex-1 bg-black/65" />
      </View>
    </Modal>
  );
}
