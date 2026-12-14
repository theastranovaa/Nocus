import React from "react";
import { View, Text, Pressable } from "react-native";
import { Tabs, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LayoutDashboard, ListTodo, FileText, LineChart, Settings } from "lucide-react-native";
import { useSyllabuses } from "../../src/context/SyllabusContext";

type DockProps = {
  state: { index: number; routes: Array<{ key: string; name: string }> };
  descriptors: Record<string, { options?: { tabBarAccessibilityLabel?: string } }>;
  navigation?: { emit?: (e: any) => { defaultPrevented?: boolean }; navigate?: (name: string) => void };
};

function FloatingLiquidDock({ state, descriptors, navigation }: DockProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { activeSyllabus } = useSyllabuses();
  const notesCount = activeSyllabus?.keepNotes?.length ?? 0;

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: "absolute",
        left: 12,
        right: 12,
        bottom: Math.max(insets.bottom, 10),
      }}
    >
      <View
        style={{
          borderRadius: 28,
          backgroundColor: "rgba(14, 14, 18, 0.94)",
          borderWidth: 1,
          borderColor: "rgba(255, 255, 255, 0.14)",
          paddingHorizontal: 8,
          paddingVertical: 8,
          overflow: "hidden",
        }}
      >
        {/* Subtle Champagne top highlight line */}
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: 0,
            left: 28,
            right: 28,
            height: 1,
            backgroundColor: "rgba(243, 213, 155, 0.45)",
          }}
        />

        <View className="flex-row items-center justify-around">
          {state.routes.map((route, index) => {
            const options = descriptors?.[route.key]?.options ?? {};
            const isFocused = state.index === index;

            const onPress = () => {
              const event = navigation?.emit?.({
                type: "tabPress",
                target: route.key,
                canPreventDefault: true,
              });
              if (!isFocused && !event?.defaultPrevented) {
                if (navigation?.navigate) {
                  navigation.navigate(route.name);
                } else {
                  const target = route.name === "index" ? "/(tabs)" : `/(tabs)/${route.name}`;
                  router.navigate(target as any);
                }
              }
            };

            const label =
              route.name === "index"
                ? "Home"
                : route.name === "checklist"
                  ? "Syllabus"
                  : route.name === "notes"
                    ? "Notes"
                    : route.name === "analytics"
                      ? "Stats"
                      : "Settings";

            const Icon =
              route.name === "index"
                ? LayoutDashboard
                : route.name === "checklist"
                  ? ListTodo
                  : route.name === "notes"
                    ? FileText
                    : route.name === "analytics"
                      ? LineChart
                      : Settings;

            const showBadge = route.name === "notes" && notesCount > 0;

            return (
              <Pressable
                key={route.key}
                accessibilityRole="button"
                accessibilityState={isFocused ? { selected: true } : {}}
                accessibilityLabel={options.tabBarAccessibilityLabel}
                onPress={onPress}
                className="items-center justify-center py-1.5 px-3 min-w-[58px] rounded-2xl"
                style={
                  isFocused
                    ? {
                        backgroundColor: "rgba(229, 193, 123, 0.14)",
                        borderWidth: 1,
                        borderColor: "rgba(243, 213, 155, 0.35)",
                      }
                    : { borderWidth: 1, borderColor: "transparent" }
                }
              >
                <View
                  className={`w-8 h-8 rounded-full items-center justify-center relative ${
                    isFocused ? "bg-[#E5C17B]" : ""
                  }`}
                >
                  <Icon
                    size={17}
                    color={isFocused ? "#0A0A0C" : "#FFFFFF"}
                    strokeWidth={isFocused ? 2.4 : 2}
                  />
                  {showBadge && (
                    <View className="absolute -top-1 -right-1 min-w-[14px] h-[14px] rounded-full bg-[#E5C17B] border border-[#0A0A0C] items-center justify-center px-0.5">
                      <Text className="text-[8px] font-black text-[#0A0A0C]">
                        {notesCount > 9 ? "9+" : notesCount}
                      </Text>
                    </View>
                  )}
                </View>

                <Text
                  className={`text-[10px] font-semibold mt-0.5 ${
                    isFocused ? "text-[#E5C17B]" : "text-white/60"
                  }`}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <FloatingLiquidDock {...(props as unknown as DockProps)} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Home" }} />
      <Tabs.Screen name="checklist" options={{ title: "Syllabus" }} />
      <Tabs.Screen name="notes" options={{ title: "Notes" }} />
      <Tabs.Screen name="analytics" options={{ title: "Stats" }} />
      <Tabs.Screen name="settings" options={{ title: "Settings" }} />
    </Tabs>
  );
}
