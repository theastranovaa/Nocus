import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as DocumentPicker from "expo-document-picker";
import { authClient } from "../../src/lib/auth-client";
import * as WebBrowser from "expo-web-browser";
import * as Haptics from "expo-haptics";
import {
  FolderArchive,
  Upload,
  FileText,
  Image as ImageIcon,
  Search,
  Trash2,
  RotateCcw,
  ExternalLink,
  X,
} from "lucide-react-native";
import { MAX_FILE_SIZE_BYTES, MAX_VAULT_FILES, type VaultFile } from "@shared/types";
import {
  deleteVaultFilePermanently,
  getVaultDownloadUrl,
  loadVaultFiles,
  requestVaultUploadUrl,
  saveVaultFileMetadata,
  toggleVaultFileTrash,
} from "../../src/lib/vaultApi";

const FOLDERS = ["All", "General", "Lectures", "Assignments", "Notes", "Exams", "Trash"] as const;

export default function VaultScreen() {
  const { data: sessionData } = authClient.useSession();
  const userId = sessionData?.user?.id ?? "";

  const [files, setFiles] = useState<VaultFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [activeFolder, setActiveFolder] = useState<(typeof FOLDERS)[number]>("All");
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const list = await loadVaultFiles(userId);
      setFiles(list);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const activeCount = useMemo(() => files.filter((f) => !f.isTrashed).length, [files]);

  const filteredFiles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return files.filter((f) => {
      if (activeFolder === "Trash") {
        if (!f.isTrashed) return false;
      } else {
        if (f.isTrashed) return false;
        if (activeFolder !== "All" && f.folder !== activeFolder) return false;
      }
      if (!q) return true;
      return f.fileName.toLowerCase().includes(q) || f.folder.toLowerCase().includes(q);
    });
  }, [files, activeFolder, query]);

  const handleUpload = async () => {
    if (!userId) return;
    if (activeCount >= MAX_VAULT_FILES) {
      Alert.alert("Vault Limit Reached", `You can store up to ${MAX_VAULT_FILES} active files.`);
      return;
    }

    setError(null);
    const res = await DocumentPicker.getDocumentAsync({
      type: ["application/pdf", "image/png", "image/jpeg"],
      copyToCacheDirectory: true,
    });

    if (res.canceled || !res.assets?.[0]) return;
    const asset = res.assets[0];
    const size = asset.size ?? 0;

    if (size <= 0 || size > MAX_FILE_SIZE_BYTES) {
      setError("File must be under 5 MB.");
      return;
    }

    setUploading(true);
    try {
      const mimeType = asset.mimeType || "application/pdf";
      const prep = await requestVaultUploadUrl(userId, asset.name, size, mimeType);
      if ("error" in prep) {
        setError(prep.error);
        return;
      }

      const fileResponse = await fetch(asset.uri);
      const blob = await fileResponse.blob();

      const putRes = await fetch(prep.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": mimeType },
        body: blob,
      });

      if (!putRes.ok) {
        setError("Upload to cloud storage failed.");
        return;
      }

      const targetFolder =
        activeFolder === "All" || activeFolder === "Trash" ? "General" : activeFolder;

      const now = new Date().toISOString();
      const newFile: VaultFile = {
        id: `vf_${Date.now()}`,
        userId,
        fileName: asset.name,
        fileKey: prep.fileKey,
        fileSize: size,
        mimeType,
        folder: targetFolder,
        tags: [],
        isTrashed: false,
        trashedAt: null,
        createdAt: now,
        updatedAt: now,
      };

      await saveVaultFileMetadata(userId, newFile);
      setFiles((prev) => [newFile, ...prev]);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch {
      setError("Could not upload file. Check your connection.");
    } finally {
      setUploading(false);
    }
  };

  const handleOpen = async (file: VaultFile) => {
    const url = await getVaultDownloadUrl(file.fileKey);
    if (!url) {
      Alert.alert("Unavailable", "Could not generate download link for this file.");
      return;
    }
    await WebBrowser.openBrowserAsync(url);
  };

  const handleTrashToggle = async (file: VaultFile) => {
    const nextTrashed = !file.isTrashed;
    setFiles((prev) =>
      prev.map((f) => (f.id === file.id ? { ...f, isTrashed: nextTrashed } : f)),
    );
    await toggleVaultFileTrash(userId, file.id, nextTrashed);
  };

  const handleDeletePermanent = async (file: VaultFile) => {
    setFiles((prev) => prev.filter((f) => f.id !== file.id));
    await deleteVaultFilePermanently(userId, file.id, file.fileKey);
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={["top"]}>
      <View className="px-5 pt-4 pb-3 border-b border-hairline gap-3">
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-xl font-black text-ink tracking-tight">Study Vault</Text>
            <Text className="text-xs text-muted mt-0.5">
              {activeCount}/{MAX_VAULT_FILES} documents · 5 MB max each
            </Text>
          </View>
          <Pressable
            onPress={handleUpload}
            disabled={uploading}
            className="px-4 py-2.5 rounded-2xl bg-primary flex-row items-center gap-2"
          >
            {uploading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Upload size={15} color="#fff" />
            )}
            <Text className="text-xs font-bold text-white">
              {uploading ? "Uploading..." : "Upload"}
            </Text>
          </Pressable>
        </View>

        {error && (
          <View className="bg-status-overdue/15 border border-status-overdue/30 rounded-xl px-3 py-2">
            <Text className="text-xs text-status-overdue font-medium">{error}</Text>
          </View>
        )}

        {/* Search */}
        <View className="flex-row items-center bg-surface border border-hairline rounded-2xl px-3.5 py-2.5 gap-2.5">
          <Search size={16} color="#8481A8" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search PDFs and slides..."
            placeholderTextColor="#8481A8"
            className="flex-1 text-ink text-sm"
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery("")}>
              <X size={16} color="#8481A8" />
            </Pressable>
          )}
        </View>

        {/* Folder Chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-5 px-5">
          <View className="flex-row gap-2">
            {FOLDERS.map((folder) => {
              const active = activeFolder === folder;
              return (
                <Pressable
                  key={folder}
                  onPress={() => setActiveFolder(folder)}
                  className={`px-3.5 py-1.5 rounded-full border ${
                    active ? "bg-primary border-primary" : "bg-surface border-hairline"
                  }`}
                >
                  <Text className={`text-xs font-bold ${active ? "text-white" : "text-muted"}`}>
                    {folder}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 py-4 gap-3 pb-12"
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={refresh} tintColor="#818CF8" />
        }
      >
        {filteredFiles.length === 0 ? (
          <View className="bg-surface border border-hairline rounded-3xl p-8 items-center gap-2 mt-4">
            <FolderArchive size={32} color="#8481A8" />
            <Text className="text-sm font-bold text-ink mt-1">
              {activeFolder === "Trash" ? "Trash is empty" : "No files in this folder"}
            </Text>
            <Text className="text-xs text-muted text-center">
              Upload course PDFs or lecture images to keep them synced across devices.
            </Text>
          </View>
        ) : (
          filteredFiles.map((file) => {
            const isPdf = file.mimeType.includes("pdf");
            return (
              <View
                key={file.id}
                className="bg-surface border border-hairline rounded-2xl p-4 flex-row items-center gap-3.5"
              >
                <Pressable
                  onPress={() => handleOpen(file)}
                  className="w-11 h-11 rounded-2xl bg-primary-soft border border-primary/30 items-center justify-center"
                >
                  {isPdf ? (
                    <FileText size={20} color="#818CF8" />
                  ) : (
                    <ImageIcon size={20} color="#34D399" />
                  )}
                </Pressable>

                <Pressable onPress={() => handleOpen(file)} className="flex-1">
                  <Text className="text-sm font-bold text-ink" numberOfLines={1}>
                    {file.fileName}
                  </Text>
                  <Text className="text-[11px] text-muted mt-0.5">
                    {file.folder} · {formatSize(file.fileSize)}
                  </Text>
                </Pressable>

                <View className="flex-row items-center gap-1.5">
                  {!file.isTrashed && (
                    <Pressable onPress={() => handleOpen(file)} className="p-2 rounded-xl bg-card">
                      <ExternalLink size={15} color="#A3A1C9" />
                    </Pressable>
                  )}
                  <Pressable
                    onPress={() => handleTrashToggle(file)}
                    className="p-2 rounded-xl bg-card"
                  >
                    {file.isTrashed ? (
                      <RotateCcw size={15} color="#34D399" />
                    ) : (
                      <Trash2 size={15} color="#F87171" />
                    )}
                  </Pressable>
                  {file.isTrashed && (
                    <Pressable
                      onPress={() => handleDeletePermanent(file)}
                      className="p-2 rounded-xl bg-status-overdue/20"
                    >
                      <X size={15} color="#F87171" />
                    </Pressable>
                  )}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
