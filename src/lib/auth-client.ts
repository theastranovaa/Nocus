import { createAuthClient } from "better-auth/react";
import { dashClient } from "@better-auth/infra/client";

const baseURL =
  typeof window !== "undefined"
    ? window.location.origin
    : "http://localhost:3000";

export const authClient = createAuthClient({
  baseURL,
  plugins: [dashClient()],
});

export const { signIn, signUp, signOut, useSession } = authClient;
