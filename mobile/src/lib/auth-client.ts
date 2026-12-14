import { createAuthClient } from "better-auth/react";
import { expoClient } from "@better-auth/expo/client";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const baseURL = (process.env.EXPO_PUBLIC_API_BASE_URL || "http://localhost:3000").replace(/\/+$/, "");

export const authClient = createAuthClient({
  baseURL,
  fetchOptions: {
    credentials: "include",
  },
  plugins:
    Platform.OS !== "web"
      ? [
          expoClient({
            scheme: "nocus",
            storagePrefix: "nocus",
            storage: SecureStore,
          }),
        ]
      : [],
});
