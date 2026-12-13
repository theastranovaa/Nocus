import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Syllabus } from "@shared/types";

const API_BASE_URL = (process.env.EXPO_PUBLIC_API_BASE_URL || "http://localhost:3000").replace(/\/+$/, "");
const CACHE_KEY_PREFIX = "nocus_syllabuses_v1_";

let tokenGetter: (() => Promise<string | null>) | null = null;

export function setMobileAuthTokenGetter(getter: () => Promise<string | null>) {
  tokenGetter = getter;
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (tokenGetter) {
    try {
      const token = await tokenGetter();
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }
    } catch (err) {
      console.warn("Failed to read session token:", err);
    }
  }
  return headers;
}

export async function loadCachedSyllabuses(userId: string): Promise<Syllabus[]> {
  try {
    const raw = await AsyncStorage.getItem(`${CACHE_KEY_PREFIX}${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveCachedSyllabuses(userId: string, syllabuses: Syllabus[]): Promise<void> {
  try {
    await AsyncStorage.setItem(`${CACHE_KEY_PREFIX}${userId}`, JSON.stringify(syllabuses));
  } catch (err) {
    console.warn("AsyncStorage cache write failed:", err);
  }
}

export async function fetchSyllabusesFromApi(userId: string): Promise<Syllabus[] | null> {
  try {
    const headers = await getAuthHeaders();
    const res = await fetch(`${API_BASE_URL}/api/sync-syllabuses?userId=${encodeURIComponent(userId)}`, {
      method: "GET",
      headers,
      credentials: "include",
    });
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data.syllabuses) ? data.syllabuses : null;
  } catch (err) {
    console.warn("Cloud syllabus fetch failed:", err);
    return null;
  }
}

export async function syncSyllabusToApi(syllabus: Syllabus, userId: string): Promise<boolean> {
  try {
    const headers = await getAuthHeaders();
    const res = await fetch(`${API_BASE_URL}/api/sync-syllabuses`, {
      method: "POST",
      headers,
      credentials: "include",
      body: JSON.stringify({ syllabus, userId }),
    });
    return res.ok;
  } catch (err) {
    console.warn("Cloud syllabus sync failed:", err);
    return false;
  }
}

export async function deleteSyllabusFromApi(id: string, userId: string): Promise<boolean> {
  try {
    const headers = await getAuthHeaders();
    const res = await fetch(
      `${API_BASE_URL}/api/sync-syllabuses?id=${encodeURIComponent(id)}&userId=${encodeURIComponent(userId)}`,
      {
        method: "DELETE",
        headers,
      credentials: "include",
      },
    );
    return res.ok;
  } catch (err) {
    console.warn("Cloud syllabus delete failed:", err);
    return false;
  }
}

export async function parseSyllabusWithAi(text: string): Promise<{
  subjectName: string;
  units: { name: string; topics: { name: string }[] }[];
} | null> {
  try {
    const headers = await getAuthHeaders();
    const res = await fetch(`${API_BASE_URL}/api/parse-syllabus`, {
      method: "POST",
      headers,
      credentials: "include",
      body: JSON.stringify({ syllabusText: text }),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (err) {
    console.warn("AI syllabus parse failed:", err);
    return null;
  }
}

export async function parseSyllabusPdfBase64(
  pdfBase64: string,
  mimeType = "application/pdf",
): Promise<{
  subjectName: string;
  units: { name: string; topics: { name: string }[] }[];
} | null> {
  try {
    const headers = await getAuthHeaders();
    const res = await fetch(`${API_BASE_URL}/api/parse-syllabus`, {
      method: "POST",
      headers,
      credentials: "include",
      body: JSON.stringify({ pdfBase64, mimeType }),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (err) {
    console.warn("AI PDF parse failed:", err);
    return null;
  }
}

export async function scanSyllabusImages(
  images: { base64: string; mimeType: string }[],
): Promise<{
  subjectName: string;
  units: { name: string; topics: { name: string }[] }[];
} | null> {
  try {
    const headers = await getAuthHeaders();
    const res = await fetch(`${API_BASE_URL}/api/scan-syllabus`, {
      method: "POST",
      headers,
      credentials: "include",
      body: JSON.stringify({ images }),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (err) {
    console.warn("AI image scan failed:", err);
    return null;
  }
}

export { API_BASE_URL, getAuthHeaders };
