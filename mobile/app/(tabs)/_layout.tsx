import React from "react";
import { Tabs } from "expo-router";
import { LayoutDashboard, ListTodo, FolderArchive, Timer, Settings } from "lucide-react-native";

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: "#0E0E12",
          borderTopColor: "rgba(255, 255, 255, 0.12)",
          borderTopWidth: 1,
          height: 66,
          paddingBottom: 9,
          paddingTop: 8,
        },
        tabBarActiveTintColor: "#E5C17B",
        tabBarInactiveTintColor: "rgba(255, 255, 255, 0.48)",
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600",
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Dashboard",
          tabBarIcon: ({ color, size }) => <LayoutDashboard size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="checklist"
        options={{
          title: "Checklist",
          tabBarIcon: ({ color, size }) => <ListTodo size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="vault"
        options={{
          title: "Vault",
          tabBarIcon: ({ color, size }) => <FolderArchive size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="timer"
        options={{
          title: "Focus",
          tabBarIcon: ({ color, size }) => <Timer size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: "Settings",
          tabBarIcon: ({ color, size }) => <Settings size={size - 2} color={color} />,
        }}
      />
    </Tabs>
  );
}
