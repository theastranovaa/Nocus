import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import type { TokenCache } from "@clerk/clerk-expo";

const createTokenCache = (): TokenCache => {
  return {
    getToken: async (key: string) => {
      try {
        return await SecureStore.getItemAsync(key);
      } catch (err) {
        console.warn("SecureStore getToken error:", err);
        await SecureStore.deleteItemAsync(key).catch(() => {});
        return null;
      }
    },
    saveToken: async (key: string, token: string) => {
      try {
        await SecureStore.setItemAsync(key, token);
      } catch (err) {
        console.warn("SecureStore saveToken error:", err);
      }
    },
  };
};

// SecureStore is not available on web; Clerk handles web cookies/storage automatically.
export const tokenCache = Platform.OS !== "web" ? createTokenCache() : undefined;
