import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  Search,
  X,
  BookOpen,
  ListTodo,
  FileText,
  FolderArchive,
  LayoutDashboard,
  LineChart,
  Calendar,
  Star,
  Settings,
  GraduationCap,
  CornerDownLeft,
} from "lucide-react";
import { Syllabus, KeepNote } from "../types";

export interface SearchResultItem {
  id: string;
  title: string;
  subtitle?: string;
  category: "Topic" | "Unit" | "Subject" | "Note" | "Bookmark" | "PDF" | "Page";
  group: "RECOMMENDED TOPICS" | "QUICK JUMP" | "EXISTING SUBJECTS & FILES";
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  onSelect: () => void;
}

interface UniversalSearchProps {
  syllabuses: Syllabus[];
  currentSyllabus: Syllabus | null;
  standaloneNotes: KeepNote[];
  onNavigate: (tab: string) => void;
  onSelectSyllabus: (syllabusId: string, targetTab?: string) => void;
}

function highlightMatch(text: string, query: string) {
  if (!query.trim()) return text;
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`(${escaped})`, "ig");
  const parts = text.split(regex);
  return parts.map((part, idx) =>
    regex.test(part) ? (
      <span key={idx} className="text-[#E5C17B] font-bold">
        {part}
      </span>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

export default function UniversalSearch({
  syllabuses,
  currentSyllabus,
  standaloneNotes,
  onNavigate,
  onSelectSyllabus,
}: UniversalSearchProps) {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Global Ctrl+K / '/' keyboard shortcut to focus search
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTypingField =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        setIsOpen(true);
      } else if (e.key === "/" && !isTypingField) {
        e.preventDefault();
        inputRef.current?.focus();
        setIsOpen(true);
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, []);

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Read cached PDF files from localStorage when open/querying
  const vaultFiles = useMemo(() => {
    try {
      const raw = localStorage.getItem("meridian_vault_files");
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((f: any) => !f.isTrashed) : [];
    } catch {
      return [];
    }
  }, [isOpen, query]);

  // Build searchable catalog from real existing state
  const allItems = useMemo<SearchResultItem[]>(() => {
    const items: SearchResultItem[] = [];

    // 1. Workspace Pages
    const pages: Array<{ id: string; title: string; icon: any }> = [
      { id: "dashboard", title: "Dashboard", icon: LayoutDashboard },
      { id: "checklist", title: "Syllabus Checklist", icon: ListTodo },
      { id: "analytics", title: "Analytics & Progress", icon: LineChart },
      { id: "notes", title: "Study Notes", icon: FileText },
      { id: "calendar", title: "Study Calendar", icon: Calendar },
      { id: "vault", title: "PDF Library", icon: FolderArchive },
      { id: "bookmarks", title: "Bookmarks", icon: Star },
      { id: "settings", title: "Settings", icon: Settings },
    ];
    pages.forEach((p) => {
      items.push({
        id: `page-${p.id}`,
        title: p.title,
        subtitle: "Workspace page",
        category: "Page",
        group: "QUICK JUMP",
        icon: p.icon,
        onSelect: () => {
          onNavigate(p.id);
          setIsOpen(false);
          setQuery("");
        },
      });
    });

    // 2. Subjects, Units, Topics, Bookmarks, and Syllabus KeepNotes
    syllabuses.forEach((s) => {
      items.push({
        id: `subject-${s.id}`,
        title: s.subjectName,
        subtitle: `${s.units?.length || 0} units`,
        category: "Subject",
        group: "EXISTING SUBJECTS & FILES",
        icon: GraduationCap,
        onSelect: () => {
          onSelectSyllabus(s.id, "checklist");
          setIsOpen(false);
          setQuery("");
        },
      });

      (s.units || []).forEach((u) => {
        items.push({
          id: `unit-${s.id}-${u.id}`,
          title: u.name,
          subtitle: s.subjectName,
          category: "Unit",
          group: "RECOMMENDED TOPICS",
          icon: BookOpen,
          onSelect: () => {
            onSelectSyllabus(s.id, "checklist");
            setIsOpen(false);
            setQuery("");
          },
        });

        (u.topics || []).forEach((t) => {
          items.push({
            id: `topic-${s.id}-${u.id}-${t.id}`,
            title: t.name,
            subtitle: `${s.subjectName} • ${u.name}`,
            category: t.bookmarked ? "Bookmark" : "Topic",
            group: "RECOMMENDED TOPICS",
            icon: t.bookmarked ? Star : ListTodo,
            onSelect: () => {
              onSelectSyllabus(s.id, t.bookmarked ? "bookmarks" : "checklist");
              setIsOpen(false);
              setQuery("");
            },
          });
        });
      });

      (s.keepNotes || []).forEach((n) => {
        items.push({
          id: `note-${s.id}-${n.id}`,
          title: n.title || "Untitled Note",
          subtitle: n.content?.slice(0, 60) || s.subjectName,
          category: "Note",
          group: "EXISTING SUBJECTS & FILES",
          icon: FileText,
          onSelect: () => {
            onSelectSyllabus(s.id, "notes");
            setIsOpen(false);
            setQuery("");
          },
        });
      });
    });

    // 3. Standalone Notes
    standaloneNotes.forEach((n) => {
      items.push({
        id: `standalone-note-${n.id}`,
        title: n.title || "Untitled Note",
        subtitle: n.content?.slice(0, 60) || "Study Note",
        category: "Note",
        group: "EXISTING SUBJECTS & FILES",
        icon: FileText,
        onSelect: () => {
          onNavigate("notes");
          setIsOpen(false);
          setQuery("");
        },
      });
    });

    // 4. PDF Library Files
    vaultFiles.forEach((f: any) => {
      items.push({
        id: `pdf-${f.id}`,
        title: f.name || "Document.pdf",
        subtitle: f.folder ? `PDF Library • ${f.folder}` : "PDF Library",
        category: "PDF",
        group: "EXISTING SUBJECTS & FILES",
        icon: FolderArchive,
        onSelect: () => {
          onNavigate("vault");
          setIsOpen(false);
          setQuery("");
        },
      });
    });

    return items;
  }, [syllabuses, standaloneNotes, vaultFiles, onNavigate, onSelectSyllabus]);

  // Filter when typing, or show smart recommendations when empty
  const displayedItems = useMemo<SearchResultItem[]>(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) {
      const recTopics = allItems
        .filter((i) => i.category === "Topic" || i.category === "Bookmark")
        .filter((i) => !currentSyllabus || i.subtitle?.startsWith(currentSyllabus.subjectName))
        .slice(0, 3);
      const quickJump = allItems.filter((i) => i.category === "Page").slice(0, 4);
      const existingAssets = allItems
        .filter((i) => i.category === "Subject" || i.category === "PDF" || i.category === "Note")
        .slice(0, 4);

      return [...recTopics, ...quickJump, ...existingAssets];
    }

    return allItems
      .filter(
        (item) =>
          item.title.toLowerCase().includes(trimmed) ||
          (item.subtitle && item.subtitle.toLowerCase().includes(trimmed)) ||
          item.category.toLowerCase().includes(trimmed)
      )
      .slice(0, 14);
  }, [query, allItems, currentSyllabus]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, isOpen]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      setIsOpen(true);
      return;
    }

    if (e.key === "Escape") {
      setIsOpen(false);
      inputRef.current?.blur();
      return;
    }

    if (displayedItems.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % displayedItems.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + displayedItems.length) % displayedItems.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const selected = displayedItems[activeIndex];
      if (selected) {
        selected.onSelect();
        inputRef.current?.blur();
      }
    }
  };

  // Group items for clean section headers when query is empty
  const groupedSections = useMemo(() => {
    if (query.trim()) {
      return [{ label: "SEARCH RESULTS", items: displayedItems }];
    }
    const order: SearchResultItem["group"][] = [
      "RECOMMENDED TOPICS",
      "QUICK JUMP",
      "EXISTING SUBJECTS & FILES",
    ];
    return order
      .map((g) => ({
        label: g,
        items: displayedItems.filter((i) => i.group === g),
      }))
      .filter((s) => s.items.length > 0);
  }, [displayedItems, query]);

  return (
    <div ref={containerRef} className="hidden md:flex items-center relative">
      <div className="relative w-[230px] max-w-[240px]">
        <Search className="w-[14px] h-[14px] text-white absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Search..."
          style={{
            height: "32px",
            background: "rgba(255, 255, 255, 0.05)",
            border: isOpen
              ? "1px solid rgba(229, 193, 123, 0.45)"
              : "1px solid rgba(255, 255, 255, 0.12)",
          }}
          className="w-full pl-8 pr-8 rounded-full text-[13px] text-white placeholder:text-white/[0.5] focus:outline-hidden transition-all"
        />

        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/60 hover:text-white cursor-pointer"
            title="Clear search"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}

        {/* Solid Obsidian Recommendations / Results Dropdown */}
        {isOpen && (
          <div
            className="absolute left-0 top-full mt-2.5 w-[420px] max-w-[90vw] glass-popover-solid rounded-2xl overflow-hidden z-[9999]"
            style={{
              backgroundColor: "#0D0D10",
              backdropFilter: "blur(40px) saturate(160%)",
              WebkitBackdropFilter: "blur(40px) saturate(160%)",
              border: "1px solid rgba(255, 255, 255, 0.14)",
              borderTopColor: "rgba(229, 193, 123, 0.3)",
              boxShadow: "0 24px 54px rgba(0, 0, 0, 0.95)",
              maxHeight: "380px",
              overflowY: "auto",
            }}
          >
            {displayedItems.length === 0 ? (
              <div className="py-10 px-4 text-center space-y-1">
                <p className="text-xs font-bold text-white">No matches found</p>
                <p className="text-[11px] text-white/[0.55]">
                  Try searching another topic, subject, note, or page name.
                </p>
              </div>
            ) : (
              <div className="py-2">
                {groupedSections.map((section) => (
                  <div key={section.label} className="mb-1 last:mb-0">
                    <div className="px-3.5 py-1.5 text-[9px] font-extrabold uppercase tracking-widest text-white/[0.45] font-mono">
                      {section.label}
                    </div>
                    {section.items.map((item) => {
                      const flatIndex = displayedItems.findIndex((d) => d.id === item.id);
                      const isActive = flatIndex === activeIndex;
                      const ItemIcon = item.icon;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onMouseEnter={() => setActiveIndex(flatIndex)}
                          onClick={() => item.onSelect()}
                          className={`w-full px-3.5 py-2 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                            isActive
                              ? "bg-[rgba(229,193,123,0.14)]"
                              : "hover:bg-white/[0.05]"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <div
                              className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                              style={{
                                background: isActive
                                  ? "rgba(229, 193, 123, 0.16)"
                                  : "rgba(255, 255, 255, 0.05)",
                                border: isActive
                                  ? "1px solid rgba(229, 193, 123, 0.35)"
                                  : "1px solid rgba(255, 255, 255, 0.1)",
                              }}
                            >
                              <ItemIcon
                                className="w-3.5 h-3.5"
                                style={{ color: isActive ? "#E5C17B" : "#FFFFFF" }}
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-semibold text-white truncate">
                                {highlightMatch(item.title, query)}
                              </div>
                              {item.subtitle && (
                                <div className="text-[10px] text-white/[0.52] truncate">
                                  {highlightMatch(item.subtitle, query)}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${
                                isActive
                                  ? "bg-[rgba(229,193,123,0.16)] border-[rgba(229,193,123,0.35)] text-[#E5C17B]"
                                  : "bg-white/[0.05] border-white/[0.1] text-white/[0.6]"
                              }`}
                            >
                              {item.category}
                            </span>
                            {isActive && (
                              <CornerDownLeft className="w-3 h-3" style={{ color: "#E5C17B" }} />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
