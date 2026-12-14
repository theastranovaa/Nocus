import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { KeepNote, Syllabus } from "@shared/types";
import { authClient } from "../lib/auth-client";
import {
  fetchSyllabusesFromApi,
  loadCachedSyllabuses,
  saveCachedSyllabuses,
  setMobileAuthTokenGetter,
  syncSyllabusToApi,
} from "../lib/api";

interface SyllabusContextValue {
  syllabuses: Syllabus[];
  activeSyllabus: Syllabus | null;
  setActiveSyllabusId: (id: string) => void;
  loading: boolean;
  syncing: boolean;
  refreshSyllabuses: () => Promise<void>;
  toggleTopic: (unitId: string, topicId: string) => Promise<void>;
  toggleBookmark: (unitId: string, topicId: string) => Promise<void>;
  updateTopicNotes: (unitId: string, topicId: string, notes: string) => Promise<void>;
  setTopicTargetDate: (unitId: string, topicId: string, targetDate?: string) => Promise<void>;
  setExamDate: (examDate?: string) => Promise<void>;
  addKeepNote: (note: Omit<KeepNote, "id" | "createdAt">) => Promise<void>;
  updateKeepNote: (noteId: string, patch: Partial<KeepNote>) => Promise<void>;
  deleteKeepNote: (noteId: string) => Promise<void>;
  addSyllabus: (syllabus: Syllabus) => Promise<void>;
  deleteSyllabus: (syllabusId: string) => Promise<void>;
  activities: Array<{ id: string; title: string; detail: string; time: string }>;
}

const SyllabusContext = createContext<SyllabusContextValue | null>(null);

export function SyllabusProvider({ children }: { children: React.ReactNode }) {
  const { data: sessionData } = authClient.useSession();
  const isSignedIn = !!sessionData?.user;
  const userId = sessionData?.user?.id ?? "guest";
  const sessionToken = sessionData?.session?.token ?? null;

  const [syllabuses, setSyllabuses] = useState<Syllabus[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [activities, setActivities] = useState<
    Array<{ id: string; title: string; detail: string; time: string }>
  >([]);

  const pushActivity = useCallback((title: string, detail: string) => {
    const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setActivities((prev) => [{ id: `act_${Date.now()}`, title, detail, time }, ...prev].slice(0, 15));
  }, []);

  useEffect(() => {
    setMobileAuthTokenGetter(async () => sessionToken);
  }, [sessionToken]);

  const refreshSyllabuses = useCallback(async () => {
    setSyncing(true);
    try {
      const cached = await loadCachedSyllabuses(userId);
      if (cached.length > 0) {
        setSyllabuses(cached);
        setActiveId((prev) => prev ?? cached[0].id);
      }

      if (isSignedIn && sessionData?.user?.id) {
        const remote = await fetchSyllabusesFromApi(userId);
        if (remote) {
          setSyllabuses(remote);
          await saveCachedSyllabuses(userId, remote);
          if (remote.length > 0) {
            setActiveId((prev) => (prev && remote.some((s) => s.id === prev) ? prev : remote[0].id));
          }
        }
      }
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  }, [isSignedIn, sessionData?.user?.id, userId]);

  useEffect(() => {
    refreshSyllabuses();
  }, [refreshSyllabuses]);

  const activeSyllabus = syllabuses.find((s) => s.id === activeId) ?? syllabuses[0] ?? null;

  const commitUpdate = useCallback(
    async (updated: Syllabus) => {
      setSyllabuses((prev) => {
        const next = prev.map((s) => (s.id === updated.id ? updated : s));
        saveCachedSyllabuses(userId, next);
        return next;
      });
      if (isSignedIn) {
        setSyncing(true);
        await syncSyllabusToApi(updated, userId);
        setSyncing(false);
      }
    },
    [isSignedIn, userId],
  );

  const toggleTopic = useCallback(
    async (unitId: string, topicId: string) => {
      if (!activeSyllabus) return;
      const nowIso = new Date().toISOString();
      const todayStr = nowIso.slice(0, 10);

      const updated: Syllabus = {
        ...activeSyllabus,
        lastStudyDate: todayStr,
        units: activeSyllabus.units.map((u) =>
          u.id !== unitId
            ? u
            : {
                ...u,
                topics: u.topics.map((t) =>
                  t.id !== topicId
                    ? t
                    : {
                        ...t,
                        completed: !t.completed,
                        completedAt: !t.completed ? nowIso : undefined,
                      },
                ),
              },
        ),
      };
      const unitObj = activeSyllabus.units.find((u) => u.id === unitId);
      const topicObj = unitObj?.topics.find((t) => t.id === topicId);
      if (topicObj) {
        pushActivity(
          topicObj.completed ? "Topic reopened" : "Topic completed",
          `${topicObj.name} (${activeSyllabus.subjectName})`,
        );
      }
      await commitUpdate(updated);
    },
    [activeSyllabus, commitUpdate, pushActivity],
  );

  const toggleBookmark = useCallback(
    async (unitId: string, topicId: string) => {
      if (!activeSyllabus) return;
      const updated: Syllabus = {
        ...activeSyllabus,
        units: activeSyllabus.units.map((u) =>
          u.id !== unitId
            ? u
            : {
                ...u,
                topics: u.topics.map((t) => (t.id !== topicId ? t : { ...t, bookmarked: !t.bookmarked })),
              },
        ),
      };
      const unitObj = activeSyllabus.units.find((u) => u.id === unitId);
      const topicObj = unitObj?.topics.find((t) => t.id === topicId);
      if (topicObj) {
        pushActivity(
          topicObj.completed ? "Topic reopened" : "Topic completed",
          `${topicObj.name} (${activeSyllabus.subjectName})`,
        );
      }
      await commitUpdate(updated);
    },
    [activeSyllabus, commitUpdate, pushActivity],
  );

  const updateTopicNotes = useCallback(
    async (unitId: string, topicId: string, notes: string) => {
      if (!activeSyllabus) return;
      const updated: Syllabus = {
        ...activeSyllabus,
        units: activeSyllabus.units.map((u) =>
          u.id !== unitId
            ? u
            : {
                ...u,
                topics: u.topics.map((t) => (t.id !== topicId ? t : { ...t, notes })),
              },
        ),
      };
      const unitObj = activeSyllabus.units.find((u) => u.id === unitId);
      const topicObj = unitObj?.topics.find((t) => t.id === topicId);
      if (topicObj) {
        pushActivity(
          topicObj.completed ? "Topic reopened" : "Topic completed",
          `${topicObj.name} (${activeSyllabus.subjectName})`,
        );
      }
      await commitUpdate(updated);
    },
    [activeSyllabus, commitUpdate, pushActivity],
  );

  const addSyllabus = useCallback(
    async (syllabus: Syllabus) => {
      setSyllabuses((prev) => {
        const next = [syllabus, ...prev];
        saveCachedSyllabuses(userId, next);
        return next;
      });
      setActiveId(syllabus.id);
      pushActivity("Syllabus imported", `${syllabus.subjectName} (${syllabus.units.length} units)`);
      if (isSignedIn) {
        setSyncing(true);
        await syncSyllabusToApi(syllabus, userId);
        setSyncing(false);
      }
    },
    [isSignedIn, userId],
  );

  const setTopicTargetDate = useCallback(
    async (unitId: string, topicId: string, targetDate?: string) => {
      if (!activeSyllabus) return;
      const updated: Syllabus = {
        ...activeSyllabus,
        units: activeSyllabus.units.map((u) =>
          u.id !== unitId
            ? u
            : {
                ...u,
                topics: u.topics.map((t) => (t.id !== topicId ? t : { ...t, targetDate })),
              },
        ),
      };
      const unitObj = activeSyllabus.units.find((u) => u.id === unitId);
      const topicObj = unitObj?.topics.find((t) => t.id === topicId);
      if (topicObj) {
        pushActivity(
          topicObj.completed ? "Topic reopened" : "Topic completed",
          `${topicObj.name} (${activeSyllabus.subjectName})`,
        );
      }
      await commitUpdate(updated);
    },
    [activeSyllabus, commitUpdate, pushActivity],
  );

  const setExamDate = useCallback(
    async (examDate?: string) => {
      if (!activeSyllabus) return;
      await commitUpdate({ ...activeSyllabus, examDate });
    },
    [activeSyllabus, commitUpdate],
  );

  const addKeepNote = useCallback(
    async (note: Omit<KeepNote, "id" | "createdAt">) => {
      if (!activeSyllabus) return;
      const newNote: KeepNote = {
        ...note,
        id: `note_${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      const existing = activeSyllabus.keepNotes ?? [];
      await commitUpdate({ ...activeSyllabus, keepNotes: [newNote, ...existing] });
    },
    [activeSyllabus, commitUpdate],
  );

  const updateKeepNote = useCallback(
    async (noteId: string, patch: Partial<KeepNote>) => {
      if (!activeSyllabus) return;
      const existing = activeSyllabus.keepNotes ?? [];
      await commitUpdate({
        ...activeSyllabus,
        keepNotes: existing.map((n) => (n.id === noteId ? { ...n, ...patch } : n)),
      });
    },
    [activeSyllabus, commitUpdate],
  );

  const deleteKeepNote = useCallback(
    async (noteId: string) => {
      if (!activeSyllabus) return;
      const existing = activeSyllabus.keepNotes ?? [];
      await commitUpdate({
        ...activeSyllabus,
        keepNotes: existing.filter((n) => n.id !== noteId),
      });
    },
    [activeSyllabus, commitUpdate],
  );

  const deleteSyllabus = useCallback(
    async (syllabusId: string) => {
      setSyllabuses((prev) => {
        const next = prev.filter((s) => s.id !== syllabusId);
        saveCachedSyllabuses(userId, next);
        if (activeId === syllabusId) {
          setActiveId(next[0]?.id ?? null);
        }
        return next;
      });
      pushActivity("Course removed", "Deleted syllabus from workspace");
    },
    [activeId, pushActivity, userId],
  );

  return (
    <SyllabusContext.Provider
      value={{
        syllabuses,
        activeSyllabus,
        setActiveSyllabusId: setActiveId,
        loading,
        syncing,
        refreshSyllabuses,
        toggleTopic,
        toggleBookmark,
        updateTopicNotes,
        setTopicTargetDate,
        setExamDate,
        addKeepNote,
        updateKeepNote,
        deleteKeepNote,
        addSyllabus,
        deleteSyllabus,
        activities,
      }}
    >
      {children}
    </SyllabusContext.Provider>
  );
}

export function useSyllabuses() {
  const ctx = useContext(SyllabusContext);
  if (!ctx) throw new Error("useSyllabuses must be used inside SyllabusProvider");
  return ctx;
}
