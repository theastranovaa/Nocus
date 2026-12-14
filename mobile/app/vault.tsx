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
import { authClient } from "../src/lib/auth-client";
import * as WebBrowser from "expo-web-browser";
import * as Haptics from "expo-haptics";
import {
  ArrowLeft,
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
import { useRouter } from "expo-router";
import {
  deleteVaultFilePermanently,
  getVaultDownloadUrl,
  loadVaultFiles,
  requestVaultUploadUrl,
  saveVaultFileMetadata,
  toggleVaultFileTrash,
} from "../src/lib/vaultApi";
import { ObsidianBackdrop } from "../src/components/ObsidianBackdrop";

const FOLDERS = ["All", "General", "Lectures", "Assignments", "Notes", "Exams", "Trash"] as const;

export default function VaultScreen() {
  const router = useRouter();
  const { data: sessionData } = authClient.useSession();
  const userId = sessionData?.user?.id ?? "";

  const [files, setFiles] = useState<VaultFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [activeFolder, setActiveFolder] = useState<(typeof FOLDERS)[number]>("All");
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }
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
    if (!userId) {
      Alert.alert("Sign In Required", "Sign in from Settings to upload documents to your cloud Vault.");
      return;
    }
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
    <SafeAreaView
      className="flex-1 bg-[#0A0A0C]"
      style={{ flex: 1, backgroundColor: "#0A0A0C" }}
      edges={["top"]}
    >
      <ObsidianBackdrop />

      <View className="px-5 pt-4 pb-3 border-b border-white/10 gap-3">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-3 flex-1">
            <Pressable
              onPress={() => router.back()}
              className="p-2 rounded-xl bg-[#121216] border border-white/15"
            >
              <ArrowLeft size={18} color="#E5C17B" />
            </Pressable>
            <View className="flex-1">
              <Text className="text-xl font-black text-white tracking-tight">PDF Library</Text>
              <Text className="text-xs text-white/55 mt-0.5">
                {activeCount}/{MAX_VAULT_FILES} documents · 5 MB max each
              </Text>
            </View>
          </View>
          <Pressable
            onPress={handleUpload}
            disabled={uploading}
            className="px-4 py-2.5 rounded-2xl bg-[#E5C17B] flex-row items-center gap-2"
          >
            {uploading ? (
              <ActivityIndicator size="small" color="#0A0A0C" />
            ) : (
              <Upload size={15} color="#0A0A0C" />
            )}
            <Text className="text-xs font-extrabold text-[#0A0A0C]">
              {uploading ? "Uploading..." : "Upload"}
            </Text>
          </Pressable>
        </View>

        {error && (
          <View className="bg-[#D97706]/15 border border-[#E5C17B]/35 rounded-xl px-3 py-2">
            <Text className="text-xs text-[#F3D59B] font-medium">{error}</Text>
          </View>
        )}

        {/* Search */}
        <View className="flex-row items-center bg-[#121216] border border-white/15 rounded-2xl px-3.5 py-2.5 gap-2.5">
          <Search size={16} color="#E5C17B" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search PDFs and slides..."
            placeholderTextColor="rgba(255,255,255,0.42)"
            className="flex-1 text-white text-sm"
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery("")}>
              <X size={16} color="rgba(255,255,255,0.55)" />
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
                    active ? "bg-[#E5C17B] border-[#E5C17B]" : "bg-[#121216] border-white/15"
                  }`}
                >
                  <Text
                    className={`text-xs font-extrabold ${
                      active ? "text-[#0A0A0C]" : "text-white/60"
                    }`}
                  >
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
          <RefreshControl refreshing={loading} onRefresh={refresh} tintColor="#E5C17B" />
        }
      >
        {filteredFiles.length === 0 ? (
          <View className="bg-[#121216]/90 border border-white/15 rounded-3xl p-8 items-center gap-2 mt-4">
            <FolderArchive size={32} color="#E5C17B" />
            <Text className="text-sm font-bold text-white mt-1">
              {activeFolder === "Trash" ? "Trash is empty" : "No files in this folder"}
            </Text>
            <Text className="text-xs text-white/55 text-center">
              Upload course PDFs or lecture images to keep them synced across devices.
            </Text>
          </View>
        ) : (
          filteredFiles.map((file) => {
            const isPdf = file.mimeType.includes("pdf");
            return (
              <View
                key={file.id}
                className="bg-[#121216]/90 border border-white/15 rounded-2xl p-4 flex-row items-center gap-3.5"
              >
                <Pressable
                  onPress={() => handleOpen(file)}
                  className="w-11 h-11 rounded-2xl bg-[#E5C17B]/15 border border-[#E5C17B]/35 items-center justify-center"
                >
                  {isPdf ? (
                    <FileText size={20} color="#E5C17B" />
                  ) : (
                    <ImageIcon size={20} color="#F3D59B" />
                  )}
                </Pressable>

                <Pressable onPress={() => handleOpen(file)} className="flex-1">
                  <Text className="text-sm font-bold text-white" numberOfLines={1}>
                    {file.fileName}
                  </Text>
                  <Text className="text-[11px] text-white/55 mt-0.5">
                    {file.folder} · {formatSize(file.fileSize)}
                  </Text>
                </Pressable>

                <View className="flex-row items-center gap-1.5">
                  {!file.isTrashed && (
                    <Pressable
                      onPress={() => handleOpen(file)}
                      className="p-2 rounded-xl bg-[#16161C] border border-white/10"
                    >
                      <ExternalLink size={15} color="#E5C17B" />
                    </Pressable>
                  )}
                  <Pressable
                    onPress={() => handleTrashToggle(file)}
                    className="p-2 rounded-xl bg-[#16161C] border border-white/10"
                  >
                    {file.isTrashed ? (
                      <RotateCcw size={15} color="#E5C17B" />
                    ) : (
                      <Trash2 size={15} color="#F87171" />
                    )}
                  </Pressable>
                  {file.isTrashed && (
                    <Pressable
                      onPress={() => handleDeletePermanent(file)}
                      className="p-2 rounded-xl bg-rose-500/20 border border-rose-500/30"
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
