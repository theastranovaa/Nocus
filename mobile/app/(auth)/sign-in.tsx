import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { GraduationCap, ArrowRight, Sparkles } from "lucide-react-native";
import { useRouter } from "expo-router";
import { authClient } from "../../src/lib/auth-client";

export default function SignInScreen() {
  const router = useRouter();
  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onGooglePress = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      const res = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/(tabs)",
      });
      if (res?.error) {
        setError(res.error.message || "Google sign-in failed.");
      }
    } catch (err: any) {
      setError(err?.message || "Google sign-in failed.");
    } finally {
      setGoogleLoading(false);
    }
  };

  const onSubmit = async () => {
    if (!email.trim() || !password) {
      setError("Please enter both email and password.");
      return;
    }
    if (mode === "sign-up" && password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setError(null);
    setLoading(true);
    try {
      if (mode === "sign-in") {
        const res = await authClient.signIn.email({
          email: email.trim(),
          password,
        });
        if (res.error) {
          setError(res.error.message || "Invalid email or password.");
        }
      } else {
        const res = await authClient.signUp.email({
          name: name.trim() || email.split("@")[0] || "Scholar",
          email: email.trim(),
          password,
        });
        if (res.error) {
          setError(res.error.message || "Could not create account.");
        }
      }
    } catch (err: any) {
      setError(err?.message || "Authentication failed. Check your backend connection.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-bg" style={{ flex: 1, backgroundColor: "#080714" }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <ScrollView
          contentContainerClassName="flex-grow justify-center px-5 py-8"
          keyboardShouldPersistTaps="handled"
        >
          {/* Brand Header */}
          <View className="items-center mb-8">
            <View className="w-14 h-14 rounded-2xl bg-primary-soft border border-primary/40 items-center justify-center mb-3">
              <GraduationCap size={28} color="#818CF8" />
            </View>
            <View className="flex-row items-center gap-1.5 px-3 py-1 rounded-full bg-primary-soft/80 border border-primary/30 mb-3">
              <Sparkles size={12} color="#A5B4FC" />
              <Text className="text-[10px] font-extrabold uppercase tracking-widest text-indigo-300">
                Nocus Study Workspace
              </Text>
            </View>
            <Text className="text-3xl font-black text-ink tracking-tight text-center">
              Master your syllabus.
            </Text>
            <Text className="text-sm text-body text-center mt-1.5 max-w-xs">
              Sign in with Better Auth to sync your courses, checklists, and study streaks across web & mobile.
            </Text>
          </View>

          {/* Auth Card */}
          <View className="bg-surface border border-hairline rounded-3xl p-6">
            <View className="flex-row bg-card border border-hairline rounded-2xl p-1 mb-5">
              <Pressable
                onPress={() => {
                  setMode("sign-in");
                  setError(null);
                }}
                className={`flex-1 py-2.5 rounded-xl items-center ${
                  mode === "sign-in" ? "bg-primary" : ""
                }`}
              >
                <Text
                  className={`text-xs font-bold ${
                    mode === "sign-in" ? "text-white" : "text-muted"
                  }`}
                >
                  Sign In
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setMode("sign-up");
                  setError(null);
                }}
                className={`flex-1 py-2.5 rounded-xl items-center ${
                  mode === "sign-up" ? "bg-primary" : ""
                }`}
              >
                <Text
                  className={`text-xs font-bold ${
                    mode === "sign-up" ? "text-white" : "text-muted"
                  }`}
                >
                  Create Account
                </Text>
              </Pressable>
            </View>

            {error && (
              <View className="bg-status-overdue/15 border border-status-overdue/30 rounded-xl px-3.5 py-2.5 mb-4">
                <Text className="text-status-overdue text-xs font-medium">{error}</Text>
              </View>
            )}

            <View className="gap-4">
              <Pressable
                onPress={onGooglePress}
                disabled={googleLoading || loading}
                className="bg-card border border-hairline rounded-2xl py-3.5 items-center justify-center"
              >
                {googleLoading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text className="text-body-strong font-bold text-sm">Continue with Google</Text>
                )}
              </Pressable>

              <View className="flex-row items-center gap-3">
                <View className="flex-1 h-[1px] bg-hairline" />
                <Text className="text-muted-soft text-xs font-medium">or</Text>
                <View className="flex-1 h-[1px] bg-hairline" />
              </View>

              {mode === "sign-up" && (
                <View className="gap-1.5">
                  <Text className="text-xs font-semibold text-body-strong">Full Name</Text>
                  <TextInput
                    value={name}
                    onChangeText={setName}
                    placeholder="Aarav Sharma"
                    placeholderTextColor="#8481A8"
                    className="bg-card border border-hairline rounded-2xl px-4 py-3.5 text-ink text-sm"
                  />
                </View>
              )}

              <View className="gap-1.5">
                <Text className="text-xs font-semibold text-body-strong">Email address</Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  placeholder="student@university.edu"
                  placeholderTextColor="#8481A8"
                  className="bg-card border border-hairline rounded-2xl px-4 py-3.5 text-ink text-sm"
                />
              </View>

              <View className="gap-1.5">
                <Text className="text-xs font-semibold text-body-strong">Password</Text>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  placeholder="••••••••"
                  placeholderTextColor="#8481A8"
                  className="bg-card border border-hairline rounded-2xl px-4 py-3.5 text-ink text-sm"
                />
              </View>

              <Pressable
                onPress={onSubmit}
                disabled={loading}
                className="bg-primary rounded-2xl py-3.5 items-center justify-center flex-row gap-2 mt-1"
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Text className="text-white font-bold text-sm">
                      {mode === "sign-in" ? "Sign In" : "Create Account"}
                    </Text>
                    <ArrowRight size={16} color="#FFFFFF" />
                  </>
                )}
              </Pressable>

              <Pressable
                onPress={() => router.replace("/(tabs)")}
                className="py-2 items-center"
              >
                <Text className="text-xs font-semibold text-indigo-400">
                  Continue without signing in →
                </Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
