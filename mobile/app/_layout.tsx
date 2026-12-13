import "../global.css";
import React from "react";
import { Slot } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { SyllabusProvider } from "../src/context/SyllabusContext";

export default function RootLayout() {
  return (
    <SafeAreaProvider style={{ flex: 1, backgroundColor: "#0A0A0C" }}>
      <SyllabusProvider>
        <StatusBar style="light" />
        <Slot />
      </SyllabusProvider>
    </SafeAreaProvider>
  );
}
