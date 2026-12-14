import { betterAuth } from "better-auth";
import { bearer } from "better-auth/plugins";
import { expo } from "@better-auth/expo";
import { dash } from "@better-auth/infra";
import { Kysely } from "kysely";
import { LibsqlDialect } from "@libsql/kysely-libsql";
import type { Client } from "@libsql/client/web";

export interface AuthFactoryOptions {
  tursoClient: Client;
  secret: string;
  baseURL: string;
  trustedOrigins?: string[];
  googleClientId?: string;
  googleClientSecret?: string;
  betterAuthApiKey?: string;
}

let tablesInitialized = false;

/**
 * Ensures Better Auth core SQLite/Turso tables exist.
 * Safe to call repeatedly; runs once per runtime instance.
 */
export async function ensureBetterAuthTables(tursoClient: Client): Promise<void> {
  if (tablesInitialized) return;
  try {
    await tursoClient.execute(`
      CREATE TABLE IF NOT EXISTS user (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        emailVerified INTEGER NOT NULL DEFAULT 0,
        image TEXT,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      )
    `);
    await tursoClient.execute(`
      CREATE TABLE IF NOT EXISTS session (
        id TEXT PRIMARY KEY NOT NULL,
        expiresAt TEXT NOT NULL,
        token TEXT NOT NULL UNIQUE,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL,
        ipAddress TEXT,
        userAgent TEXT,
        userId TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE
      )
    `);
    await tursoClient.execute(`
      CREATE TABLE IF NOT EXISTS account (
        id TEXT PRIMARY KEY NOT NULL,
        accountId TEXT NOT NULL,
        providerId TEXT NOT NULL,
        userId TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
        accessToken TEXT,
        refreshToken TEXT,
        idToken TEXT,
        accessTokenExpiresAt TEXT,
        refreshTokenExpiresAt TEXT,
        scope TEXT,
        password TEXT,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      )
    `);
    await tursoClient.execute(`
      CREATE TABLE IF NOT EXISTS verification (
        id TEXT PRIMARY KEY NOT NULL,
        identifier TEXT NOT NULL,
        value TEXT NOT NULL,
        expiresAt TEXT NOT NULL,
        createdAt TEXT,
        updatedAt TEXT
      )
    `);
    tablesInitialized = true;
  } catch (err) {
    console.warn("Better Auth table ensure note:", err);
  }
}

export function createAuth(options: AuthFactoryOptions) {
  const db = new Kysely<any>({
    dialect: new LibsqlDialect({
      client: options.tursoClient as any,
    }),
  });

  const socialProviders: Record<string, { clientId: string; clientSecret: string }> = {};
  if (options.googleClientId && options.googleClientSecret) {
    socialProviders.google = {
      clientId: options.googleClientId,
      clientSecret: options.googleClientSecret,
    };
  }

  return betterAuth({
    database: {
      db,
      type: "sqlite",
    },
    secret: options.secret,
    baseURL: options.baseURL,
    emailAndPassword: {
      enabled: true,
    },
    ...(Object.keys(socialProviders).length > 0 ? { socialProviders } : {}),
    trustedOrigins: [
      "nocus://",
      "exp://",
      "exp://**",
      "exps://",
      "exps://**",
      "http://localhost:3000",
      "http://localhost:5173",
      "http://localhost:8081",
      "http://localhost:8082",
      "http://localhost:8083",
      "http://localhost:19006",
      "http://127.0.0.1:8081",
      "http://127.0.0.1:8082",
      "http://127.0.0.1:8083",
      "https://localhost",
      "https://nocus.theastranovaa.workers.dev",
      ...(options.trustedOrigins || []),
    ],
    account: {
      // Required for Expo Go / mobile in-app browser & cross-origin localhost OAuth callbacks
      // where the state cookie is not shared between fetch() and WebBrowser/Custom Tabs.
      // Cryptographic state is still verified against the Turso verification table.
      skipStateCookieCheck: true,
    },
    ...(options.baseURL.startsWith("https://")
      ? {
          advanced: {
            defaultCookieAttributes: {
              sameSite: "none" as const,
              secure: true,
            },
          },
        }
      : {}),
    plugins: [
      expo(),
      bearer(),
      dash(options.betterAuthApiKey ? { apiKey: options.betterAuthApiKey } : undefined),
    ],
  });
}
