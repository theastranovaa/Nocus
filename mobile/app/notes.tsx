import React, { useMemo, useState } from "react";
import { View, Text, ScrollView, Pressable, TextInput, Modal } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ArrowLeft, Plus, Pin, Trash2, StickyNote, X } from "lucide-react-native";
import { useSyllabuses } from "../src/context/SyllabusContext";

const NOTE_COLORS: Record<string, { bg: string; border: string }> = {
  default: { bg: "bg-surface", border: "border-hairline" },
  violet: { bg: "bg-violet-950/50", border: "border-violet-500/40" },
  emerald: { bg: "bg-emerald-950/50", border: "border-emerald-500/40" },
  amber: { bg: "bg-amber-950/50", border: "border-amber-500/40" },
  rose: { bg: "bg-rose-950/50", border: "border-rose-500/40" },
  sky: { bg: "bg-sky-950/50", border: "border-sky-500/40" },
};

export default function KeepNotesScreen() {
  const router = useRouter();
  const { activeSyllabus, addKeepNote, updateKeepNote, deleteKeepNote } = useSyllabuses();

  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [color, setColor] = useState("default");

  const notes = useMemo(() => {
    const list = activeSyllabus?.keepNotes ?? [];
    return [...list].sort((a, b) => Number(!!b.isPinned) - Number(!!a.isPinned));
  }, [activeSyllabus]);

  const handleSave = async () => {
    if (!title.trim() && !content.trim()) return;
    await addKeepNote({
      title: title.trim() || "Untitled Note",
      content: content.trim(),
      color,
      isPinned: false,
    });
    setTitle("");
    setContent("");
    setColor("default");
    setModalOpen(false);
  };

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={["top"]}>
      <View className="px-5 pt-4 pb-3 border-b border-hairline flex-row items-center justify-between">
        <View className="flex-row items-center gap-3">
          <Pressable onPress={() => router.back()} className="p-2 rounded-xl bg-surface border border-hairline">
            <ArrowLeft size={18} color="#E5E2F5" />
          </Pressable>
          <View>
            <Text className="text-lg font-black text-ink">Keep Notes</Text>
            <Text className="text-xs text-muted" numberOfLines={1}>
              {activeSyllabus?.subjectName || "No active course"}
            </Text>
          </View>
        </View>
        <Pressable
          onPress={() => setModalOpen(true)}
          className="px-3.5 py-2 rounded-xl bg-primary flex-row items-center gap-1.5"
        >
          <Plus size={15} color="#fff" />
          <Text className="text-xs font-bold text-white">New</Text>
        </Pressable>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="px-5 py-4 gap-3 pb-12">
        {notes.length === 0 ? (
          <View className="bg-surface border border-hairline rounded-3xl p-8 items-center gap-2 mt-4">
            <StickyNote size={30} color="#FBBF24" />
            <Text className="text-sm font-bold text-ink mt-1">No study notes yet</Text>
            <Text className="text-xs text-muted text-center">
              Save formulas, mnemonics, or exam reminders synced to your course.
            </Text>
          </View>
        ) : (
          notes.map((n) => {
            const theme = NOTE_COLORS[n.color || "default"] || NOTE_COLORS.default;
            return (
              <View key={n.id} className={`${theme.bg} border ${theme.border} rounded-2xl p-4 gap-2`}>
                <View className="flex-row items-start justify-between gap-2">
                  <Text className="text-sm font-bold text-ink flex-1">{n.title}</Text>
                  <View className="flex-row items-center gap-1.5">
                    <Pressable
                      onPress={() => updateKeepNote(n.id, { isPinned: !n.isPinned })}
                      className="p-1.5 rounded-lg bg-black/20"
                    >
                      <Pin size={14} color={n.isPinned ? "#FBBF24" : "#8481A8"} />
                    </Pressable>
                    <Pressable
                      onPress={() => deleteKeepNote(n.id)}
                      className="p-1.5 rounded-lg bg-black/20"
                    >
                      <Trash2 size={14} color="#F87171" />
                    </Pressable>
                  </View>
                </View>
                {!!n.content && (
                  <Text className="text-xs text-body-strong leading-5">{n.content}</Text>
                )}
              </View>
            );
          })
        )}
      </ScrollView>

      <Modal visible={modalOpen} animationType="slide" transparent>
        <View className="flex-1 bg-black/70 justify-end">
          <View className="bg-surface border-t border-hairline rounded-t-3xl p-6 gap-4">
            <View className="flex-row items-center justify-between">
              <Text className="text-lg font-black text-ink">New Study Note</Text>
              <Pressable onPress={() => setModalOpen(false)}>
                <X size={20} color="#A3A1C9" />
              </Pressable>
            </View>

            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Title (e.g. OSI 7 Layers)"
              placeholderTextColor="#8481A8"
              className="bg-card border border-hairline rounded-2xl px-4 py-3 text-ink text-sm font-bold"
            />

            <TextInput
              value={content}
              onChangeText={setContent}
              multiline
              textAlignVertical="top"
              placeholder="Write formulas, definitions, or quick revision points..."
              placeholderTextColor="#8481A8"
              className="bg-card border border-hairline rounded-2xl p-4 text-ink text-sm h-32"
            />

            <View className="flex-row gap-2">
              {Object.keys(NOTE_COLORS).map((c) => (
                <Pressable
                  key={c}
                  onPress={() => setColor(c)}
                  className={`px-3 py-1.5 rounded-full border ${
                    color === c ? "bg-primary border-primary" : "bg-card border-hairline"
                  }`}
                >
                  <Text className={`text-[11px] font-bold capitalize ${color === c ? "text-white" : "text-muted"}`}>
                    {c}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Pressable onPress={handleSave} className="bg-primary rounded-2xl py-3.5 items-center">
              <Text className="text-white font-bold text-sm">Save Note</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
