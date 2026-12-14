import React, { useEffect, useState } from "react";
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
import { ObsidianBackdrop } from "../../src/components/ObsidianBackdrop";

export default function SignInScreen() {
  const router = useRouter();
  const { data: sessionData } = authClient.useSession();
  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (sessionData?.user) {
      router.replace("/(tabs)");
    }
  }, [sessionData?.user, router]);

  const onGooglePress = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      const callbackURL =
        Platform.OS === "web" && typeof window !== "undefined"
          ? window.location.origin
          : "/(tabs)";
      const res = await authClient.signIn.social({
        provider: "google",
        callbackURL,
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
    <SafeAreaView
      className="flex-1 bg-[#0A0A0C]"
      style={{ flex: 1, backgroundColor: "#0A0A0C" }}
    >
      <ObsidianBackdrop />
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
            <View className="w-14 h-14 rounded-2xl bg-[#E5C17B]/15 border border-[#E5C17B]/40 items-center justify-center mb-3">
              <GraduationCap size={28} color="#E5C17B" />
            </View>
            <View className="flex-row items-center gap-1.5 px-3 py-1 rounded-full bg-[#E5C17B]/15 border border-[#E5C17B]/35 mb-3">
              <Sparkles size={12} color="#E5C17B" />
              <Text className="text-[10px] font-extrabold uppercase tracking-widest text-[#E5C17B]">
                Nocus Study Workspace
              </Text>
            </View>
            <Text className="text-3xl font-black text-white tracking-tight text-center">
              Master your syllabus.
            </Text>
            <Text className="text-sm text-white/60 text-center mt-1.5 max-w-xs">
              Sign in with Better Auth to sync your courses, checklists, and study streaks across web & mobile.
            </Text>
          </View>

          {/* Auth Card */}
          <View className="bg-[#121216]/90 border border-white/15 rounded-3xl p-6">
            <View className="flex-row bg-[#16161C] border border-white/10 rounded-2xl p-1 mb-5">
              <Pressable
                onPress={() => {
                  setMode("sign-in");
                  setError(null);
                }}
                className={`flex-1 py-2.5 rounded-xl items-center ${
                  mode === "sign-in" ? "bg-[#E5C17B]" : ""
                }`}
              >
                <Text
                  className={`text-xs font-extrabold ${
                    mode === "sign-in" ? "text-[#0A0A0C]" : "text-white/55"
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
                  mode === "sign-up" ? "bg-[#E5C17B]" : ""
                }`}
              >
                <Text
                  className={`text-xs font-extrabold ${
                    mode === "sign-up" ? "text-[#0A0A0C]" : "text-white/55"
                  }`}
                >
                  Create Account
                </Text>
              </Pressable>
            </View>

            {error && (
              <View className="bg-[#D97706]/15 border border-[#E5C17B]/35 rounded-xl px-3.5 py-2.5 mb-4">
                <Text className="text-[#F3D59B] text-xs font-medium">{error}</Text>
              </View>
            )}

            <View className="gap-4">
              <Pressable
                onPress={onGooglePress}
                disabled={googleLoading || loading}
                className="bg-[#16161C] border border-white/15 rounded-2xl py-3.5 items-center justify-center"
              >
                {googleLoading ? (
                  <ActivityIndicator color="#E5C17B" />
                ) : (
                  <Text className="text-white font-bold text-sm">Continue with Google</Text>
                )}
              </Pressable>

              <View className="flex-row items-center gap-3">
                <View className="flex-1 h-[1px] bg-white/10" />
                <Text className="text-white/40 text-xs font-medium">or</Text>
                <View className="flex-1 h-[1px] bg-white/10" />
              </View>

              {mode === "sign-up" && (
                <View className="gap-1.5">
                  <Text className="text-xs font-semibold text-white/80">Full Name</Text>
                  <TextInput
                    value={name}
                    onChangeText={setName}
                    placeholder="Aarav Sharma"
                    placeholderTextColor="rgba(255,255,255,0.4)"
                    className="bg-[#16161C] border border-white/15 rounded-2xl px-4 py-3.5 text-white text-sm"
                  />
                </View>
              )}

              <View className="gap-1.5">
                <Text className="text-xs font-semibold text-white/80">Email address</Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  placeholder="student@university.edu"
                  placeholderTextColor="rgba(255,255,255,0.4)"
                  className="bg-[#16161C] border border-white/15 rounded-2xl px-4 py-3.5 text-white text-sm"
                />
              </View>

              <View className="gap-1.5">
                <Text className="text-xs font-semibold text-white/80">Password</Text>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  placeholder="••••••••"
                  placeholderTextColor="rgba(255,255,255,0.4)"
                  className="bg-[#16161C] border border-white/15 rounded-2xl px-4 py-3.5 text-white text-sm"
                />
              </View>

              <Pressable
                onPress={onSubmit}
                disabled={loading}
                className="bg-[#E5C17B] rounded-2xl py-3.5 items-center justify-center flex-row gap-2 mt-1"
              >
                {loading ? (
                  <ActivityIndicator color="#0A0A0C" />
                ) : (
                  <>
                    <Text className="text-[#0A0A0C] font-extrabold text-sm">
                      {mode === "sign-in" ? "Sign In" : "Create Account"}
                    </Text>
                    <ArrowRight size={16} color="#0A0A0C" />
                  </>
                )}
              </Pressable>

              <Pressable
                onPress={() => router.replace("/(tabs)")}
                className="py-2 items-center"
              >
                <Text className="text-xs font-semibold text-[#E5C17B]">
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
