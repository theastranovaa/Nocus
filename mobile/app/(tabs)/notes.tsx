import React, { useMemo, useState } from "react";
import { View, Text, ScrollView, Pressable, TextInput, Modal } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Plus, Pin, Trash2, FileText, Search, X, Pencil } from "lucide-react-native";
import { useSyllabuses } from "../../src/context/SyllabusContext";
import { ObsidianBackdrop } from "../../src/components/ObsidianBackdrop";
import { MobileTopHeader } from "../../src/components/MobileTopHeader";

const NOTE_COLORS: Record<string, { bg: string; border: string }> = {
  default: { bg: "bg-[#121216]/90", border: "border-white/15" },
  gold: { bg: "bg-[#2A2418]/80", border: "border-[#E5C17B]/45" },
  emerald: { bg: "bg-emerald-950/45", border: "border-emerald-500/40" },
  amber: { bg: "bg-amber-950/45", border: "border-amber-500/40" },
  rose: { bg: "bg-rose-950/45", border: "border-rose-500/40" },
  sky: { bg: "bg-sky-950/45", border: "border-sky-500/40" },
};

export default function KeepNotesScreen() {
  const { activeSyllabus, addKeepNote, updateKeepNote, deleteKeepNote } = useSyllabuses();

  const [query, setQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [color, setColor] = useState("default");

  const notes = useMemo(() => {
    const list = activeSyllabus?.keepNotes ?? [];
    const q = query.trim().toLowerCase();
    return [...list]
      .filter(
        (n) =>
          !q ||
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q),
      )
      .sort((a, b) => Number(!!b.isPinned) - Number(!!a.isPinned));
  }, [activeSyllabus, query]);

  const openNewModal = () => {
    setEditingId(null);
    setTitle("");
    setContent("");
    setColor("default");
    setModalOpen(true);
  };

  const openEditModal = (n: { id: string; title: string; content: string; color?: string }) => {
    setEditingId(n.id);
    setTitle(n.title);
    setContent(n.content);
    setColor(n.color || "default");
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!title.trim() && !content.trim()) return;
    if (editingId) {
      await updateKeepNote(editingId, {
        title: title.trim() || "Untitled Note",
        content: content.trim(),
        color,
      });
    } else {
      await addKeepNote({
        title: title.trim() || "Untitled Note",
        content: content.trim(),
        color,
        isPinned: false,
      });
    }
    setEditingId(null);
    setTitle("");
    setContent("");
    setColor("default");
    setModalOpen(false);
  };

  return (
    <SafeAreaView
      className="flex-1 bg-[#0A0A0C]"
      style={{ flex: 1, backgroundColor: "#0A0A0C" }}
      edges={["top"]}
    >
      <ObsidianBackdrop />
      <MobileTopHeader />

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerClassName="px-4 pt-4 pb-28 gap-4"
      >
        {/* 1. Search keep notes pill (matching screenshot) */}
        <View
          className="flex-row items-center rounded-full border border-white/15 px-4 py-2.5 gap-2.5"
          style={{ backgroundColor: "rgba(22, 22, 28, 0.85)" }}
        >
          <Search size={16} color="rgba(255,255,255,0.55)" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search keep notes..."
            placeholderTextColor="rgba(255,255,255,0.45)"
            className="flex-1 text-white text-sm"
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery("")}>
              <X size={15} color="rgba(255,255,255,0.55)" />
            </Pressable>
          )}
        </View>

        {/* 2. Quick Take a Note bar (matching screenshot) */}
        <Pressable
          onPress={openNewModal}
          className="flex-row items-center justify-between rounded-2xl border border-white/15 px-4 py-3.5 gap-3"
          style={{ backgroundColor: "rgba(18, 18, 22, 0.85)" }}
        >
          <View className="flex-row items-center gap-3 flex-1">
            <FileText size={16} color="rgba(255,255,255,0.65)" />
            <Text className="text-sm text-white/50 flex-1" numberOfLines={1}>
              Take a subject note or copy study formulas...
            </Text>
          </View>
          <Plus size={18} color="rgba(255,255,255,0.75)" />
        </Pressable>

        {/* 3. Notes List or Empty State Card (exact screenshot match) */}
        {notes.length === 0 ? (
          <View
            className="rounded-3xl border border-white/10 p-8 items-center gap-3 mt-1"
            style={{ backgroundColor: "rgba(18, 18, 22, 0.78)" }}
          >
            <View className="w-12 h-12 rounded-full bg-white/5 border border-white/10 items-center justify-center">
              <FileText size={22} color="#FFFFFF" />
            </View>
            <Text className="text-base font-bold text-white mt-1">
              {query.trim() ? "No Matching Notes" : "No Keep Notes Yet"}
            </Text>
            <Text className="text-xs text-white/55 text-center leading-5 max-w-[280px]">
              Add formulas, study logs, key dates, or general syllabus remarks inside Google Keep-style notes above.
            </Text>
          </View>
        ) : (
          notes.map((n) => {
            const theme = NOTE_COLORS[n.color || "default"] || NOTE_COLORS.default;
            return (
              <Pressable
                key={n.id}
                onPress={() => openEditModal(n)}
                className={`${theme.bg} border ${theme.border} rounded-2xl p-4 gap-2`}
              >
                <View className="flex-row items-start justify-between gap-2">
                  <Text className="text-sm font-bold text-white flex-1">{n.title}</Text>
                  <View className="flex-row items-center gap-1.5">
                    <Pressable
                      onPress={() => openEditModal(n)}
                      className="p-1.5 rounded-lg bg-black/30"
                    >
                      <Pencil size={13} color="rgba(255,255,255,0.65)" />
                    </Pressable>
                    <Pressable
                      onPress={() => updateKeepNote(n.id, { isPinned: !n.isPinned })}
                      className="p-1.5 rounded-lg bg-black/30"
                    >
                      <Pin size={14} color={n.isPinned ? "#E5C17B" : "rgba(255,255,255,0.5)"} />
                    </Pressable>
                    <Pressable
                      onPress={() => deleteKeepNote(n.id)}
                      className="p-1.5 rounded-lg bg-black/30"
                    >
                      <Trash2 size={14} color="#F87171" />
                    </Pressable>
                  </View>
                </View>
                {!!n.content && (
                  <Text className="text-xs text-white/80 leading-5">{n.content}</Text>
                )}
              </Pressable>
            );
          })
        )}
      </ScrollView>

      <Modal visible={modalOpen} animationType="slide" transparent>
        <View className="flex-1 bg-black/75 justify-end">
          <View className="bg-[#121216] border-t border-white/15 rounded-t-3xl p-6 gap-4">
            <View className="flex-row items-center justify-between">
              <Text className="text-lg font-black text-white">
                {editingId ? "Edit Study Note" : "New Study Note"}
              </Text>
              <Pressable onPress={() => setModalOpen(false)}>
                <X size={20} color="rgba(255,255,255,0.6)" />
              </Pressable>
            </View>

            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Title (e.g. OSI 7 Layers)"
              placeholderTextColor="rgba(255,255,255,0.4)"
              className="bg-[#16161C] border border-white/15 rounded-2xl px-4 py-3 text-white text-sm font-bold"
            />

            <TextInput
              value={content}
              onChangeText={setContent}
              multiline
              textAlignVertical="top"
              placeholder="Write formulas, definitions, or quick revision points..."
              placeholderTextColor="rgba(255,255,255,0.4)"
              className="bg-[#16161C] border border-white/15 rounded-2xl p-4 text-white text-sm h-32"
            />

            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View className="flex-row gap-2">
                {Object.keys(NOTE_COLORS).map((c) => (
                  <Pressable
                    key={c}
                    onPress={() => setColor(c)}
                    className={`px-3 py-1.5 rounded-full border ${
                      color === c
                        ? "bg-[#E5C17B] border-[#E5C17B]"
                        : "bg-[#16161C] border-white/15"
                    }`}
                  >
                    <Text
                      className={`text-[11px] font-extrabold capitalize ${
                        color === c ? "text-[#0A0A0C]" : "text-white/60"
                      }`}
                    >
                      {c}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>

            <Pressable onPress={handleSave} className="bg-[#E5C17B] rounded-2xl py-3.5 items-center">
              <Text className="text-[#0A0A0C] font-extrabold text-sm">
                {editingId ? "Update Note" : "Save Note"}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
