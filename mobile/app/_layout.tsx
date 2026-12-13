import "../global.css";
import React, { useEffect } from "react";
import { Slot, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { View, ActivityIndicator, Text } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { authClient } from "../src/lib/auth-client";
import { SyllabusProvider } from "../src/context/SyllabusContext";

function AuthGate() {
  const { data: session, isPending } = authClient.useSession();
  const isSignedIn = !!session?.user;
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isPending) return;
    const inAuthGroup = segments[0] === "(auth)";

    if (!isSignedIn && !inAuthGroup) {
      router.replace("/(auth)/sign-in");
    } else if (isSignedIn && inAuthGroup) {
      router.replace("/(tabs)");
    }
  }, [isPending, isSignedIn, segments, router]);

  if (isPending) {
    return (
      <View
        className="flex-1 bg-bg items-center justify-center"
        style={{ flex: 1, backgroundColor: "#080714", alignItems: "center", justifyContent: "center" }}
      >
        <ActivityIndicator size="large" color="#4F46E5" />
        <Text
          className="text-muted text-xs font-semibold tracking-widest uppercase mt-3"
          style={{ color: "#A3A1C9", marginTop: 12, fontSize: 12, fontWeight: "600" }}
        >
          Loading Nocus...
        </Text>
      </View>
    );
  }

  return <Slot />;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider style={{ flex: 1, backgroundColor: "#080714" }}>
      <SyllabusProvider>
        <StatusBar style="light" />
        <AuthGate />
      </SyllabusProvider>
    </SafeAreaProvider>
  );
}
