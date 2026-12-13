import type { VaultFile } from "@shared/types";
import { API_BASE_URL, getAuthHeaders } from "./api";

export async function loadVaultFiles(userId: string): Promise<VaultFile[]> {
  try {
    const headers = await getAuthHeaders();
    const res = await fetch(`${API_BASE_URL}/api/vault/files?userId=${encodeURIComponent(userId)}`, {
      method: "GET",
      headers,
      credentials: "include",
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.files) ? data.files : [];
  } catch (err) {
    console.warn("Failed to load vault files:", err);
    return [];
  }
}

export async function requestVaultUploadUrl(
  userId: string,
  fileName: string,
  fileSize: number,
  mimeType: string,
): Promise<{ uploadUrl: string; fileKey: string } | { error: string }> {
  try {
    const headers = await getAuthHeaders();
    const res = await fetch(`${API_BASE_URL}/api/vault/upload-url`, {
      method: "POST",
      headers,
      credentials: "include",
      body: JSON.stringify({ userId, fileName, fileSize, mimeType }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { error: data.error || "Could not prepare upload." };
    }
    return { uploadUrl: data.uploadUrl, fileKey: data.fileKey };
  } catch {
    return { error: "Network error while requesting upload URL." };
  }
}

export async function saveVaultFileMetadata(userId: string, file: VaultFile): Promise<boolean> {
  try {
    const headers = await getAuthHeaders();
    const res = await fetch(`${API_BASE_URL}/api/vault/files`, {
      method: "POST",
      headers,
      credentials: "include",
      body: JSON.stringify({ userId, file }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function getVaultDownloadUrl(fileKey: string): Promise<string | null> {
  try {
    const headers = await getAuthHeaders();
    const res = await fetch(`${API_BASE_URL}/api/vault/download-url/${encodeURIComponent(fileKey)}`, {
      method: "GET",
      headers,
      credentials: "include",
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.downloadUrl || null;
  } catch {
    return null;
  }
}

export async function toggleVaultFileTrash(
  userId: string,
  fileId: string,
  isTrashed: boolean,
): Promise<boolean> {
  try {
    const headers = await getAuthHeaders();
    const res = await fetch(`${API_BASE_URL}/api/vault/files/trash`, {
      method: "PATCH",
      headers,
      credentials: "include",
      body: JSON.stringify({
        userId,
        fileId,
        isTrashed,
        trashedAt: isTrashed ? new Date().toISOString() : null,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function deleteVaultFilePermanently(
  userId: string,
  fileId: string,
  fileKey: string,
): Promise<boolean> {
  try {
    const headers = await getAuthHeaders();
    await fetch(`${API_BASE_URL}/api/vault/file/${encodeURIComponent(fileKey)}`, {
      method: "DELETE",
      headers,
      credentials: "include",
    }).catch(() => {});

    const res = await fetch(
      `${API_BASE_URL}/api/vault/files?id=${encodeURIComponent(fileId)}&userId=${encodeURIComponent(userId)}`,
      {
        method: "DELETE",
        headers,
      credentials: "include",
      },
    );
    return res.ok;
  } catch {
    return false;
  }
}
