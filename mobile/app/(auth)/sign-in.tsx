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
import { useSignIn, useSignUp, useOAuth } from "@clerk/clerk-expo";
import * as WebBrowser from "expo-web-browser";
import * as Linking from "expo-linking";
import { SafeAreaView } from "react-native-safe-area-context";
import { GraduationCap, ArrowRight, Sparkles } from "lucide-react-native";

WebBrowser.maybeCompleteAuthSession();

export default function SignInScreen() {
  const { signIn, setActive: setSignInActive, isLoaded: signInLoaded } = useSignIn();
  const { signUp, setActive: setSignUpActive, isLoaded: signUpLoaded } = useSignUp();
  const { startOAuthFlow } = useOAuth({ strategy: "oauth_google" });

  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [pendingVerification, setPendingVerification] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onGooglePress = async () => {
    setError(null);
    setLoading(true);
    try {
      const redirectUrl = Linking.createURL("/(tabs)");
      const { createdSessionId, setActive } = await startOAuthFlow({ redirectUrl });
      if (createdSessionId && setActive) {
        await setActive({ session: createdSessionId });
      }
    } catch (err: any) {
      setError(err?.errors?.[0]?.message || "Google sign-in failed.");
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async () => {
    if (!email.trim() || !password) {
      setError("Please enter both email and password.");
      return;
    }
    setError(null);
    setLoading(true);

    try {
      if (mode === "sign-in") {
        if (!signInLoaded || !signIn) return;
        const result = await signIn.create({ identifier: email.trim(), password });
        if (result.status === "complete" && result.createdSessionId) {
          await setSignInActive({ session: result.createdSessionId });
        }
      } else {
        if (!signUpLoaded || !signUp) return;
        await signUp.create({ emailAddress: email.trim(), password });
        await signUp.prepareEmailAddressVerification({ strategy: "email_code" });
        setPendingVerification(true);
      }
    } catch (err: any) {
      setError(err?.errors?.[0]?.message || "Authentication failed. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  const onVerifyCode = async () => {
    if (!signUpLoaded || !signUp) return;
    setError(null);
    setLoading(true);
    try {
      const result = await signUp.attemptEmailAddressVerification({ code: code.trim() });
      if (result.status === "complete" && result.createdSessionId) {
        await setSignUpActive({ session: result.createdSessionId });
      }
    } catch (err: any) {
      setError(err?.errors?.[0]?.message || "Invalid verification code.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-bg">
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
              Sign in to sync your courses, checklists, and study streaks across web & mobile.
            </Text>
          </View>

          {/* Auth Card */}
          <View className="bg-surface border border-hairline rounded-3xl p-6">
            {/* Mode Switcher */}
            {!pendingVerification && (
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
            )}

            {error && (
              <View className="bg-status-overdue/15 border border-status-overdue/30 rounded-xl px-3.5 py-2.5 mb-4">
                <Text className="text-status-overdue text-xs font-medium">{error}</Text>
              </View>
            )}

            {pendingVerification ? (
              <View className="gap-4">
                <Text className="text-sm text-body-strong font-medium">
                  Enter the verification code sent to {email}
                </Text>
                <TextInput
                  value={code}
                  onChangeText={setCode}
                  placeholder="6-digit code"
                  placeholderTextColor="#8481A8"
                  keyboardType="number-pad"
                  className="bg-card border border-hairline rounded-2xl px-4 py-3.5 text-ink text-sm"
                />
                <Pressable
                  onPress={onVerifyCode}
                  disabled={loading}
                  className="bg-primary rounded-2xl py-3.5 items-center justify-center flex-row gap-2"
                >
                  {loading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text className="text-white font-bold text-sm">Verify & Continue</Text>
                  )}
                </Pressable>
              </View>
            ) : (
              <View className="gap-4">
                {/* Google OAuth */}
                <Pressable
                  onPress={onGooglePress}
                  disabled={loading}
                  className="bg-card border border-hairline rounded-2xl py-3.5 items-center justify-center"
                >
                  <Text className="text-body-strong font-bold text-sm">Continue with Google</Text>
                </Pressable>

                <View className="flex-row items-center gap-3 my-1">
                  <View className="flex-1 h-[1px] bg-hairline" />
                  <Text className="text-muted-soft text-xs font-medium">or</Text>
                  <View className="flex-1 h-[1px] bg-hairline" />
                </View>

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
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
