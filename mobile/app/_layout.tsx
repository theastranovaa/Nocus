import "../global.css";
import React, { useEffect } from "react";
import { Slot, useRouter, useSegments } from "expo-router";
import { ClerkProvider, ClerkLoaded, useAuth } from "@clerk/clerk-expo";
import { StatusBar } from "expo-status-bar";
import { View, ActivityIndicator, Text } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { tokenCache } from "../src/lib/tokenCache";
import { SyllabusProvider } from "../src/context/SyllabusContext";

const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY || "";

function AuthGate() {
  const { isLoaded, isSignedIn } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (!isLoaded) return;
    const inAuthGroup = segments[0] === "(auth)";

    if (!isSignedIn && !inAuthGroup) {
      router.replace("/(auth)/sign-in");
    } else if (isSignedIn && inAuthGroup) {
      router.replace("/(tabs)");
    }
  }, [isLoaded, isSignedIn, segments, router]);

  if (!isLoaded) {
    return (
      <View className="flex-1 bg-bg items-center justify-center">
        <ActivityIndicator size="large" color="#4F46E5" />
        <Text className="text-muted text-xs font-semibold tracking-widest uppercase mt-3">
          Loading Nocus...
        </Text>
      </View>
    );
  }

  return <Slot />;
}

export default function RootLayout() {
  if (!publishableKey) {
    return (
      <SafeAreaProvider>
        <View className="flex-1 bg-bg items-center justify-center px-6">
          <StatusBar style="light" />
          <Text className="text-ink text-lg font-bold mb-2">Nocus Setup Required</Text>
          <Text className="text-body text-sm text-center">
            Add EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY in mobile/.env to enable authentication.
          </Text>
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <ClerkProvider tokenCache={tokenCache} publishableKey={publishableKey}>
        <ClerkLoaded>
          <SyllabusProvider>
            <StatusBar style="light" />
            <AuthGate />
          </SyllabusProvider>
        </ClerkLoaded>
      </ClerkProvider>
    </SafeAreaProvider>
  );
}
