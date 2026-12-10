import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ImagePlus,
  LayoutList,
  LayoutGrid,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Search,
  Sparkles,
} from "lucide-react";
import {
  AspectRatio,
  CAPTION_CUES,
  FULL_USER_SCRIPT,
} from "../data/documentaryScript";
import {
  CUE_STORYBOARD_SPECS,
  CueStoryboardSpec,
  PARAGRAPH_LABELS_TH,
} from "../data/cueStoryboard";
import { TimelineBlueprint } from "../data/timelineBlueprint";
import { SceneMediaAssignment } from "../utils/canvasDocumentaryRenderer";

export interface CuePromptOverride {
  visualBeatTh: string;
  shotSpec: string;
  safeZoneNote: string;
  imagePromptEn: string;
}

interface StoryboardAndScriptProps {
  activeMode?: "01:50" | "21:29";
  cueMedia: Record<string, SceneMediaAssignment>;
  onUploadCuePhoto: (cueId: string, file: File) => void;
  onResetCueMedia: (cueId: string) => void;
  onSeekToSec: (
    sec: number,
    mode?: "01:50" | "21:29",
    options?: { autoPlay?: boolean }
  ) => void;
  onTogglePlay?: () => void;
  isPlayerPlaying?: boolean;
  externalBlueprintFocusRequest?: { rowId: string; nonce: number } | null;
  activeBlueprint: TimelineBlueprint;
  aspectRatio: AspectRatio;
  playbackTimeSec: number;
  playbackMode: "01:50" | "21:29";
}

const VISUAL_STYLE_OPTIONS = [
  "สารคดีภาพยนตร์ 35mm สมจริง (Documentary Photojournalism)",
  "ข่าววิเคราะห์สถานการณ์ (Editorial News Broadcast)",
  "สารคดีเชิงบุคคลและสังคม (Human-Centered Social Realism)",
  "สถาปัตยกรรมและผังข้อมูล (Architectural & Editorial Diagrams)",
];

function formatPreciseTimecode(sec: number): string {
  const clamped = Math.max(0, sec);
  const mins = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  const tenths = Math.floor((clamped - Math.floor(clamped)) * 10);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${tenths}`;
}

export const StoryboardAndScript: React.FC<StoryboardAndScriptProps> = ({
  activeMode = "21:29",
  cueMedia,
  onUploadCuePhoto,
  onResetCueMedia,
  onSeekToSec,
  onTogglePlay,
  isPlayerPlaying = false,
  externalBlueprintFocusRequest,
  activeBlueprint,
  aspectRatio,
  playbackTimeSec,
  playbackMode,
}) => {
  const cueFileInputsRef = useRef<Record<string, HTMLInputElement | null>>({});
  const cueCardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const [copiedScript, setCopiedScript] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedAllPrompts, setCopiedAllPrompts] = useState(false);

  const effectiveSourceMode: "01:50" | "blueprint" =
    activeMode === "01:50" ? "01:50" : "blueprint";
  const [paragraphFilter, setParagraphFilter] = useState<"all" | 0 | 1 | 2 | 3>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [focusedCueId, setFocusedCueId] = useState<string | null>(
    activeMode === "01:50" ? "cue-01" : activeBlueprint.rows[0]?.id || null
  );
  const [viewDensity, setViewDensity] = useState<"full" | "compact">("full");
  const [expandedCompactIds, setExpandedCompactIds] = useState<Record<string, boolean>>({});
  const [collapsedParagraphs, setCollapsedParagraphs] = useState<Record<number, boolean>>({});
  const [onlyVisualFilter, setOnlyVisualFilter] = useState(false);
  const [showOnlyActiveChapter, setShowOnlyActiveChapter] = useState(false);


  const [visualStyle, setVisualStyle] = useState<string>(VISUAL_STYLE_OPTIONS[0]);
  const [isGeneratingPrompts, setIsGeneratingPrompts] = useState(false);
  const [promptGenError, setPromptGenError] = useState<string | null>(null);

  const [cueOverrides, setCueOverrides] = useState<Record<string, CuePromptOverride>>({});

  useEffect(() => {
    setSearchQuery("");
    setFocusedCueId(
      activeMode === "01:50" ? "cue-01" : activeBlueprint.rows[0]?.id || null
    );
  }, [activeMode, activeBlueprint.rows]);

  const lastBpFocusNonceRef = useRef<number | null>(null);
  useEffect(() => {
    if (!externalBlueprintFocusRequest) return;
    if (lastBpFocusNonceRef.current === externalBlueprintFocusRequest.nonce) return;
    lastBpFocusNonceRef.current = externalBlueprintFocusRequest.nonce;
    setSearchQuery("");

    let targetFocusId = externalBlueprintFocusRequest.rowId;
    if (activeMode === "01:50") {
      const bpRow = activeBlueprint.rows.find(
        (r) => r.id === externalBlueprintFocusRequest.rowId
      );
      if (bpRow) {
        const matchedCue =
          CAPTION_CUES.find(
            (c) => bpRow.startSec >= c.startSec && bpRow.startSec < c.endSec
          ) || CAPTION_CUES[0];
        if (matchedCue) {
          targetFocusId = matchedCue.id;
        }
      }
    }

    setFocusedCueId(targetFocusId);
    setExpandedCompactIds((prev) => ({
      ...prev,
      [targetFocusId]: true,
    }));
    setTimeout(() => {
      cueCardRefs.current[targetFocusId]?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 80);
  }, [externalBlueprintFocusRequest, activeMode, activeBlueprint.rows]);

  const paragraphs = useMemo(() => FULL_USER_SCRIPT.split("\n\n"), []);

  const enrichedCues0150 = useMemo(() => {
    return CAPTION_CUES.map((cue) => {
      const baseSpec: CueStoryboardSpec = CUE_STORYBOARD_SPECS[cue.id] || {
        cueId: cue.id,
        paragraphIndex: 0,
        visualBeatTh: cue.text,
        shotSpec: "Hard Cut · Medium Shot",
        safeZoneNote: "ซับไตเติลล่าง 12% · ไม่ทับตัวอักษร",
        imagePromptEn: `Editorial documentary frame illustrating: ${cue.text}, 35mm realism, 16:9.`,
      };
      const override = cueOverrides[cue.id];
      return {
        ...cue,
        paragraphIndex: baseSpec.paragraphIndex,
        visualBeatTh: override?.visualBeatTh ?? baseSpec.visualBeatTh,
        shotSpec: override?.shotSpec ?? baseSpec.shotSpec,
        safeZoneNote: override?.safeZoneNote ?? baseSpec.safeZoneNote,
        imagePromptEn: override?.imagePromptEn ?? baseSpec.imagePromptEn,
        defaultImageUrl: baseSpec.defaultImageUrl,
        defaultImageLabel: baseSpec.defaultImageLabel,
      };
    });
  }, [cueOverrides]);

  const blueprintCueItems = useMemo(() => {
    return activeBlueprint.rows.map((row) => {
      const override = cueOverrides[row.id];
      const fallbackPrompt =
        row.imagePromptEn ||
        `Documentary editorial shot representing: ${row.visualDescription}. Camera: ${row.cameraAngle}, ${row.cameraMotion}. Mood: ${row.emotionTone}. ${activeBlueprint.aspectRatio}.`;

      return {
        id: row.id,
        startSec: row.startSec,
        endSec: row.endSec,
        timecodeRange: row.timecodeRange,
        durationSec: row.durationSec,
        spokenText: row.speechText || row.subtitleText,
        subtitleText: row.subtitleText,
        visualBeatTh: override?.visualBeatTh ?? (row.visualBeatTh || row.visualDescription),
        shotSpec:
          override?.shotSpec ??
          `${row.cutType} · ${row.cameraAngle} · ${row.cameraMotion}`,
        safeZoneNote: override?.safeZoneNote ?? row.safeZonePlacement,
        imagePromptEn: override?.imagePromptEn ?? fallbackPrompt,
        graphicCallout: row.graphicCallout,
        sceneId: "scene-1",
        defaultImageUrl: row.defaultImageUrl,
      };
    });
  }, [activeBlueprint, cueOverrides]);

  const handleCopyScript = async () => {
    try {
      const textToCopy =
        effectiveSourceMode === "01:50"
          ? FULL_USER_SCRIPT
          : blueprintCueItems
              .map((r) => `[${r.timecodeRange}] ${r.spokenText}`)
              .join("\n");
      await navigator.clipboard.writeText(textToCopy);
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 2500);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleCopyCuePrompt = async (id: string, prompt: string) => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const resetCueOverride = (cueId: string) => {
    setCueOverrides((prev) => {
      const next = { ...prev };
      delete next[cueId];
      return next;
    });
  };

  const toggleCompactExpand = (id: string) => {
    setExpandedCompactIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleParagraphCollapse = (pIdx: number) => {
    setCollapsedParagraphs((prev) => ({ ...prev, [pIdx]: !prev[pIdx] }));
  };

  const updateCueOverride = (
    cueId: string,
    patch: Partial<CuePromptOverride>,
    fallback: CuePromptOverride
  ) => {
    setCueOverrides((prev) => {
      const current = prev[cueId] || fallback;
      return {
        ...prev,
        [cueId]: {
          ...current,
          ...patch,
        },
      };
    });
  };

  const handleAiGenerateCuePrompts = async () => {
    setIsGeneratingPrompts(true);
    setPromptGenError(null);
    try {
      const targetCues =
        effectiveSourceMode === "01:50"
          ? enrichedCues0150
              .filter(
                (c) =>
                  paragraphFilter === "all" || c.paragraphIndex === paragraphFilter
              )
              .map((c) => ({
                id: c.id,
                timecodeRange: `${formatPreciseTimecode(c.startSec)} - ${formatPreciseTimecode(c.endSec)}`,
                text: c.text,
              }))
          : blueprintCueItems.slice(0, 45).map((r) => ({
              id: r.id,
              timecodeRange: r.timecodeRange,
              text: r.spokenText,
            }));

      const resp = await fetch("/api/cues/prompts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cues: targetCues,
          visualStyle,
          aspectRatio,
        }),
      });

      const payload = (await resp.json()) as {
        items?: Array<{
          cueId: string;
          visualBeatTh: string;
          shotSpec: string;
          safeZoneNote: string;
          imagePromptEn: string;
        }>;
        error?: string;
      };

      if (!resp.ok || !Array.isArray(payload.items)) {
        throw new Error(
          payload.error || "ไม่สามารถสร้าง Prompt ภาพจากคำบรรยายได้"
        );
      }

      setCueOverrides((prev) => {
        const next = { ...prev };
        for (const item of payload.items || []) {
          next[item.cueId] = {
            visualBeatTh: item.visualBeatTh,
            shotSpec: item.shotSpec,
            safeZoneNote: item.safeZoneNote,
            imagePromptEn: item.imagePromptEn,
          };
        }
        return next;
      });
    } catch (err) {
      setPromptGenError(
        err instanceof Error
          ? err.message
          : "เกิดข้อผิดพลาดระหว่างสร้าง Prompt ภาพ"
      );
    } finally {
      setIsGeneratingPrompts(false);
    }
  };

  const buildCueExportMarkdown = () => {
    if (effectiveSourceMode === "01:50") {
      const lines = [
        `# Timeline, Storyboard & Image Prompts (01:50 Verbatim Cues)`,
        ``,
        `| Timecode | คำบรรยาย (Cue) | ภาพประกอบ / Storyboard | การตัดต่อ & Safe Zone | Image Prompt (EN) |`,
        `| :--- | :--- | :--- | :--- | :--- |`,
      ];
      enrichedCues0150.forEach((c) => {
        const tc = `${formatPreciseTimecode(c.startSec)} - ${formatPreciseTimecode(c.endSec)}`;
        lines.push(
          `| ${tc} | ${c.text} | ${c.visualBeatTh} | ${c.shotSpec} (${c.safeZoneNote}) | ${c.imagePromptEn} |`
        );
      });
      return lines.join("\n");
    }

    const lines = [
      `# Timeline, Storyboard & Image Prompts (${activeBlueprint.projectTitle})`,
      ``,
      `| Timecode | คำบรรยาย (Cue) | ภาพประกอบ / Storyboard | การตัดต่อ & Safe Zone | Image Prompt (EN) |`,
      `| :--- | :--- | :--- | :--- | :--- |`,
    ];
    blueprintCueItems.forEach((r) => {
      lines.push(
        `| ${r.timecodeRange} | ${r.spokenText} | ${r.visualBeatTh} | ${r.shotSpec} (${r.safeZoneNote}) | ${r.imagePromptEn} |`
      );
    });
    return lines.join("\n");
  };

  const handleCopyAllCuePrompts = async () => {
    try {
      await navigator.clipboard.writeText(buildCueExportMarkdown());
      setCopiedAllPrompts(true);
      setTimeout(() => setCopiedAllPrompts(false), 2500);
    } catch {
      // Ignore clipboard errors
    }
  };

  const handleDownloadCueMarkdown = () => {
    const md = buildCueExportMarkdown();
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download =
      effectiveSourceMode === "01:50"
        ? "cue-storyboard-prompts-01m50s.md"
        : "cue-storyboard-prompts-21m29s.md";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredBlueprintItems = useMemo(() => {
    if (!normalizedQuery) return blueprintCueItems;
    return blueprintCueItems.filter((item) =>
      `${item.timecodeRange} ${item.spokenText} ${item.visualBeatTh} ${item.imagePromptEn}`
        .toLowerCase()
        .includes(normalizedQuery)
    );
  }, [blueprintCueItems, normalizedQuery]);

  const liveCue0150 = useMemo(() => {
    if (playbackMode !== "01:50") return null;
    return (
      enrichedCues0150.find(
        (c) => playbackTimeSec >= c.startSec && playbackTimeSec < c.endSec
      ) || null
    );
  }, [enrichedCues0150, playbackMode, playbackTimeSec]);

  const liveBlueprintCue = useMemo(() => {
    if (playbackMode !== "21:29") return null;
    return (
      blueprintCueItems.find(
        (r) => playbackTimeSec >= r.startSec && playbackTimeSec < r.endSec
      ) || null
    );
  }, [blueprintCueItems, playbackMode, playbackTimeSec]);

  const activeStripItem = useMemo(() => {
    if (effectiveSourceMode === "01:50") {
      return (
        liveCue0150 ||
        enrichedCues0150.find((c) => c.id === focusedCueId) ||
        enrichedCues0150[0]
      );
    }
    return (
      liveBlueprintCue ||
      blueprintCueItems.find((r) => r.id === focusedCueId) ||
      blueprintCueItems[0]
    );
  }, [
    effectiveSourceMode,
    liveCue0150,
    enrichedCues0150,
    focusedCueId,
    liveBlueprintCue,
    blueprintCueItems,
  ]);

  const activeParagraphIndex = useMemo(() => {
    if (!activeStripItem) return 0;
    if ("paragraphIndex" in activeStripItem) {
      return activeStripItem.paragraphIndex;
    }
    const matched = enrichedCues0150.find(
      (c) => activeStripItem.startSec >= c.startSec && activeStripItem.startSec < c.endSec
    );
    return matched ? matched.paragraphIndex : 0;
  }, [activeStripItem, enrichedCues0150]);

  const visibleBlueprintItems = useMemo(() => {
    if (!showOnlyActiveChapter) return filteredBlueprintItems;
    const activeId = activeStripItem?.id;
    return filteredBlueprintItems.filter((row) => row.id === activeId);
  }, [showOnlyActiveChapter, filteredBlueprintItems, activeStripItem]);

  return (
    <>
      {/* Full Verbatim Script + Synchronized Cue Storyboard & Image Prompts */}
      <section id="script" className="border-t border-[#e2e4e9]/10 py-12">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Sticky Control Column */}
          <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-20 lg:self-start">
            <div className="space-y-3">
              <p className="font-tabular text-[11px] font-medium tracking-[0.14em] text-[#e2e4e9]/50 uppercase">
                Cue-Synced Storyboard & Image Prompts
              </p>
              <h2 className="font-display-tech text-2xl font-bold text-[#e2e4e9] [text-wrap:balance]">
                บทพูดพร้อม Timeline, Storyboard และ Prompt ภาพราย Cue
              </h2>
              <p className="text-sm leading-relaxed text-[#e2e4e9]/65">
                แยกจังหวะคำบรรยายทุกวรรคให้จับคู่กับภาพประกอบแบบ 1:1 (เช่น เลือกตั้ง 2569 → คนสงสัย → ประชุมสภา → นายกฯ และ ครม. → ศาลตุลาการ) พร้อมแก้ไข คัดลอก Prompt และเปลี่ยนภาพราย Cue ได้ทันที
              </p>
            </div>

            {/* AI Prompt Refinement Box */}
            <div className="rounded border border-[#e2e4e9]/12 bg-[#16181d] p-4 space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-[#e2e4e9]">
                <span>ปรับปรุง Prompt ภาพด้วย AI (1:1 Cue Sync)</span>
                <span className="font-tabular text-[11px] font-normal text-[#3b82f6]">
                  Gemini 4
                </span>
              </div>

              <div>
                <label
                  htmlFor="cue-visual-style"
                  className="block text-[11px] text-[#e2e4e9]/55 mb-1.5"
                >
                  โทนภาพประกอบที่ต้องการ
                </label>
                <select
                  id="cue-visual-style"
                  value={visualStyle}
                  onChange={(e) => setVisualStyle(e.target.value)}
                  className="w-full rounded border border-[#e2e4e9]/15 bg-[#0c0d0f] px-3 py-2 text-xs text-[#e2e4e9] focus:border-[#3b82f6] focus:outline-none"
                >
                  {VISUAL_STYLE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              {promptGenError && (
                <div className="flex items-start gap-2 rounded border border-rose-500/35 bg-rose-500/10 p-2.5 text-xs text-rose-300">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{promptGenError}</span>
                </div>
              )}

              <button
                type="button"
                onClick={handleAiGenerateCuePrompts}
                disabled={isGeneratingPrompts}
                className="w-full inline-flex items-center justify-center gap-2 rounded bg-[#3b82f6] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2563eb] transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                {isGeneratingPrompts ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>กำลังจับคู่คำพูดและสร้าง Prompt...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>สร้าง / รีซิงค์ Prompt ทุก Cue</span>
                  </>
                )}
              </button>
            </div>

            {/* Copy & Export Actions */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopyScript}
                className="inline-flex items-center gap-2 rounded border border-[#e2e4e9]/15 bg-[#16181d] px-3.5 py-2 text-xs font-medium text-[#e2e4e9] hover:border-[#3b82f6] transition-colors whitespace-nowrap"
              >
                {copiedScript ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span>คัดลอกบทพูดแล้ว</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>คัดลอกบทพูด</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleCopyAllCuePrompts}
                className="inline-flex items-center gap-2 rounded border border-[#e2e4e9]/15 bg-[#16181d] px-3.5 py-2 text-xs font-medium text-[#e2e4e9] hover:border-[#3b82f6] transition-colors whitespace-nowrap"
              >
                {copiedAllPrompts ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span>คัดลอกตาราง Prompt แล้ว</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>คัดลอก Prompt ทั้งหมด</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownloadCueMarkdown}
                className="inline-flex items-center gap-2 rounded border border-[#e2e4e9]/15 bg-[#16181d] px-3.5 py-2 text-xs font-medium text-[#e2e4e9] hover:border-[#3b82f6] transition-colors whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                <span>ดาวน์โหลด .MD</span>
              </button>
            </div>
          </div>

          {/* Right Selected Container: 4 Paragraphs + Synchronized Cue Storyboard & Image Prompts */}
          <div className="lg:col-span-8 rounded border border-[#e2e4e9]/12 bg-[#16181d] p-6 sm:p-8 space-y-5">
            {/* Segmented Mode, View Density & Search Toolbar */}
            <div className="flex flex-col gap-3 border-b border-[#e2e4e9]/10 pb-4 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 rounded border border-[#e2e4e9]/12 bg-[#0c0d0f] p-1 self-start">
                  {effectiveSourceMode === "01:50" ? (
                    <span className="rounded-sm bg-[#3b82f6] px-3 py-1.5 font-tabular text-xs font-medium text-white whitespace-nowrap shrink-0">
                      สคริปต์ 01:50 ({CAPTION_CUES.length} Cues)
                    </span>
                  ) : (
                    <span className="rounded-sm bg-[#3b82f6] px-3 py-1.5 font-tabular text-xs font-medium text-white whitespace-nowrap shrink-0">
                      สคริปต์เต็ม 21:29 ({activeBlueprint.rows.length} Cues)
                    </span>
                  )}
                </div>

                {/* View Density Toggle (Full Cards vs Compact List) */}
                <div className="flex items-center gap-1 rounded border border-[#e2e4e9]/12 bg-[#0c0d0f] p-1">
                  <button
                    type="button"
                    onClick={() => setViewDensity("full")}
                    title="แสดงการ์ดเต็มพร้อมภาพตัวอย่าง"
                    className={`inline-flex items-center gap-1 rounded-sm px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                      viewDensity === "full"
                        ? "bg-[#3b82f6] text-white"
                        : "text-[#e2e4e9]/60 hover:text-[#e2e4e9]"
                    }`}
                  >
                    <LayoutGrid className="h-3 w-3" />
                    <span>การ์ดเต็ม</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowOnlyActiveChapter((v) => !v)}
                    title="ซ่อน Chapter หรือย่อหน้าที่ไม่ได้เลือก เพื่อประหยัดพื้นที่"
                    className={`rounded-sm border px-3 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                      showOnlyActiveChapter
                        ? "border-[#3b82f6] bg-[#3b82f6]/15 text-[#93c5fd]"
                        : "border-[#e2e4e9]/12 bg-[#0c0d0f] text-[#e2e4e9]/60 hover:text-[#e2e4e9]"
                    }`}
                  >
                    {showOnlyActiveChapter ? "แสดงเฉพาะ Chapter ที่เลือก" : "แสดงทุก Chapter"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewDensity("compact")}
                    title="แสดงแบบย่อเพื่อกวาดสายตาเร็ว"
                    className={`inline-flex items-center gap-1 rounded-sm px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                      viewDensity === "compact"
                        ? "bg-[#3b82f6] text-white"
                        : "text-[#e2e4e9]/60 hover:text-[#e2e4e9]"
                    }`}
                  >
                    <LayoutList className="h-3 w-3" />
                    <span>แบบย่อ</span>
                  </button>
                </div>
              </div>

              <div className="relative flex-1 xl:max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#e2e4e9]/40" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ค้นหาคำพูด ภาพ หรือ Prompt..."
                  className="w-full rounded border border-[#e2e4e9]/12 bg-[#0c0d0f] py-1.5 pl-8 pr-3 text-xs text-[#e2e4e9] placeholder-[#e2e4e9]/35 focus:border-[#3b82f6] focus:outline-none"
                />
              </div>
            </div>

            {/* In-Place Mini Transport & Active Cue Quick-Sync Bar */}
            {activeStripItem && (
              <div className="flex flex-col gap-2.5 rounded border border-[#e2e4e9]/12 bg-[#0c0d0f] px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2 font-tabular text-[11px]">
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        isPlayerPlaying ? "text-emerald-400" : "text-[#3b82f6]"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          isPlayerPlaying ? "bg-emerald-400" : "bg-[#3b82f6]"
                        }`}
                      />
                      {isPlayerPlaying ? "กำลังเล่น" : "ช่วงที่เลือก"}
                    </span>
                    <span className="text-[#e2e4e9]/35">·</span>
                    <span className="text-[#e2e4e9]/75">
                      {formatPreciseTimecode(activeStripItem.startSec)} –{" "}
                      {formatPreciseTimecode(activeStripItem.endSec)}
                    </span>
                  </div>
                  <p className="truncate text-xs text-[#e2e4e9]/85">
                    {"text" in activeStripItem
                      ? `“${activeStripItem.text}” → ${activeStripItem.visualBeatTh}`
                      : `“${activeStripItem.spokenText}” → ${activeStripItem.visualBeatTh}`}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {onTogglePlay && (
                    <button
                      type="button"
                      onClick={() => {
                        const targetMode =
                          effectiveSourceMode === "01:50" ? "01:50" : "21:29";
                        if (playbackMode !== targetMode) {
                          onSeekToSec(activeStripItem.startSec, targetMode, {
                            autoPlay: true,
                          });
                        } else {
                          onTogglePlay();
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-sm border border-[#e2e4e9]/15 bg-[#16181d] px-2.5 py-1 text-[11px] font-medium text-[#e2e4e9] hover:border-[#3b82f6] transition-colors whitespace-nowrap"
                    >
                      {isPlayerPlaying ? (
                        <>
                          <Pause className="h-3 w-3 text-emerald-400" />
                          <span>หยุดชั่วคราว</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-3 w-3 text-[#3b82f6]" />
                          <span>เล่น / ฟังเสียง</span>
                        </>
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setFocusedCueId(activeStripItem.id);
                      setExpandedCompactIds((prev) => ({
                        ...prev,
                        [activeStripItem.id]: true,
                      }));
                      cueCardRefs.current[activeStripItem.id]?.scrollIntoView({
                        behavior: "smooth",
                        block: "center",
                      });
                    }}
                    className="inline-flex items-center gap-1 rounded-sm border border-[#e2e4e9]/15 bg-[#16181d] px-2.5 py-1 text-[11px] font-medium text-[#e2e4e9]/80 hover:border-[#3b82f6] transition-colors whitespace-nowrap"
                  >
                    <span>เลื่อนไป Cue นี้</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      document
                        .getElementById("documentary")
                        ?.scrollIntoView({ behavior: "smooth" })
                    }
                    className="inline-flex items-center gap-1 rounded-sm border border-[#e2e4e9]/15 bg-[#16181d] px-2 py-1 text-[11px] text-[#e2e4e9]/70 hover:border-[#3b82f6] hover:text-[#e2e4e9] transition-colors whitespace-nowrap"
                  >
                    <ArrowUpRight className="h-3 w-3" />
                    <span>ดูจอใหญ่</span>
                  </button>
                </div>
              </div>
            )}

            {effectiveSourceMode === "01:50" ? (
              <>
                {/* Paragraph Filter Tabs + Quick Visual Filter */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { key: "all", label: "ทุกย่อหน้า (1–4)" },
                        { key: 0, label: "ย่อหน้า 1" },
                        { key: 1, label: "ย่อหน้า 2" },
                        { key: 2, label: "ย่อหน้า 3" },
                        { key: 3, label: "ย่อหน้า 4" },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={String(tab.key)}
                        type="button"
                        onClick={() => setParagraphFilter(tab.key)}
                        className={`rounded-sm border px-2.5 py-1 font-tabular text-[11px] font-medium transition-colors whitespace-nowrap ${
                          paragraphFilter === tab.key
                            ? "border-[#3b82f6] bg-[#3b82f6]/15 text-[#93c5fd]"
                            : "border-[#e2e4e9]/12 bg-[#0c0d0f] text-[#e2e4e9]/60 hover:text-[#e2e4e9]"
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setOnlyVisualFilter((v) => !v)}
                    className={`rounded-sm border px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                      onlyVisualFilter
                        ? "border-[#3b82f6] bg-[#3b82f6]/15 text-[#93c5fd]"
                        : "border-[#e2e4e9]/12 bg-[#0c0d0f] text-[#e2e4e9]/60 hover:text-[#e2e4e9]"
                    }`}
                  >
                    {onlyVisualFilter ? "แสดงเฉพาะจุดมีภาพ/แก้แล้ว" : "กรองจุดมีภาพหลัก"}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const activePIdx = activeStripItem && "paragraphIndex" in activeStripItem ? activeStripItem.paragraphIndex : 0;
                      setCollapsedParagraphs((prev) => {
                        const next: Record<number, boolean> = {};
                        paragraphs.forEach((_, idx) => {
                          next[idx] = idx !== activePIdx;
                        });
                        return next;
                      });
                    }}
                    className="rounded-sm border border-[#e2e4e9]/12 bg-[#0c0d0f] px-2.5 py-1 text-[11px] font-medium text-[#e2e4e9]/70 hover:text-[#e2e4e9] hover:border-[#3b82f6] transition-colors whitespace-nowrap"
                  >
                    ยุบ Chapter อื่นทั้งหมด
                  </button>
                </div>

                {/* Preserved 4 Paragraphs with Clickable Cue Spans + Cue-by-Cue Storyboard & Image Prompts */}
                <div className="divide-y divide-[#e2e4e9]/10">
                  {paragraphs.map((paragraph, pIdx) => {
                    if (
                      (paragraphFilter !== "all" && paragraphFilter !== pIdx) ||
                      (showOnlyActiveChapter && pIdx !== activeParagraphIndex)
                    ) {
                      return null;
                    }

                    const paragraphCues = enrichedCues0150.filter(
                      (c) => c.paragraphIndex === pIdx
                    );
                    const speechOnlyCues = paragraphCues.filter(
                      (c) => c.id !== "cue-intro" && c.id !== "cue-outro"
                    );

                    const visibleCues = paragraphCues.filter((c) => {
                      if (onlyVisualFilter) {
                        const hasImg =
                          Boolean(c.defaultImageUrl) ||
                          Boolean(cueMedia[c.id]) ||
                          Boolean(cueOverrides[c.id]);
                        if (!hasImg) return false;
                      }
                      if (!normalizedQuery) return true;
                      return `${c.text} ${c.visualBeatTh} ${c.imagePromptEn} ${c.shotSpec}`
                        .toLowerCase()
                        .includes(normalizedQuery);
                    });

                    const pStart =
                      paragraphCues.length > 0 ? paragraphCues[0].startSec : 0;
                    const pEnd =
                      paragraphCues.length > 0
                        ? paragraphCues[paragraphCues.length - 1].endSec
                        : 0;
                    const isParagraphCollapsed = Boolean(collapsedParagraphs[pIdx]);

                    const paragraphPromptsText = paragraphCues
                      .map(
                        (c) =>
                          `[${formatPreciseTimecode(c.startSec)} - ${formatPreciseTimecode(
                            c.endSec
                          )}] "${c.text}"\nVisual: ${c.visualBeatTh}\nPrompt: ${c.imagePromptEn}`
                      )
                      .join("\n\n");

                    return (
                      <div
                        key={pIdx}
                        className={pIdx === 0 ? "pb-8 space-y-4" : "py-8 space-y-4"}
                      >
                        <div className="space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 font-tabular text-[11px] text-[#e2e4e9]/55">
                            <span>{PARAGRAPH_LABELS_TH[pIdx]}</span>
                            <div className="flex flex-wrap items-center gap-2">
                              <span>
                                {formatPreciseTimecode(pStart)} –{" "}
                                {formatPreciseTimecode(pEnd)} · {paragraphCues.length}{" "}
                                Cues
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopyCuePrompt(
                                    `p-prompts-${pIdx}`,
                                    paragraphPromptsText
                                  )
                                }
                                className="inline-flex items-center gap-1 rounded-sm border border-[#e2e4e9]/12 bg-[#0c0d0f] px-2 py-0.5 text-[10px] text-[#e2e4e9]/75 hover:border-[#3b82f6] transition-colors whitespace-nowrap"
                              >
                                {copiedId === `p-prompts-${pIdx}` ? (
                                  <>
                                    <Check className="h-3 w-3 text-emerald-400" />
                                    <span>คัดลอกทั้งย่อหน้าแล้ว</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3 w-3" />
                                    <span>คัดลอก Prompt ย่อหน้านี้</span>
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleParagraphCollapse(pIdx)}
                                className="inline-flex items-center gap-1 rounded-sm border border-[#e2e4e9]/12 bg-[#0c0d0f] px-2 py-0.5 text-[10px] text-[#e2e4e9]/75 hover:border-[#3b82f6] transition-colors whitespace-nowrap"
                              >
                                {isParagraphCollapsed ? (
                                  <>
                                    <ChevronDown className="h-3 w-3" />
                                    <span>กางรายการ ({visibleCues.length})</span>
                                  </>
                                ) : (
                                  <>
                                    <ChevronUp className="h-3 w-3" />
                                    <span>พับรายการ</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>

                          {/* Verbatim Paragraph <p> with clickable Cue spans synced in-place */}
                          <p className="max-w-2xl text-[15px] leading-[1.9] text-[#e2e4e9]/88">
                            {speechOnlyCues.length > 0
                              ? speechOnlyCues.map((c, cIdx) => {
                                  const isLive =
                                    playbackMode === "01:50" &&
                                    playbackTimeSec >= c.startSec &&
                                    playbackTimeSec < c.endSec;
                                  const isFocused = focusedCueId === c.id;
                                  return (
                                    <React.Fragment key={c.id}>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setFocusedCueId(c.id);
                                          setCollapsedParagraphs((prev) => ({
                                            ...prev,
                                            [pIdx]: false,
                                          }));
                                          setExpandedCompactIds((prev) => ({
                                            ...prev,
                                            [c.id]: true,
                                          }));
                                          onSeekToSec(c.startSec, "01:50", {
                                            autoPlay: true,
                                          });
                                          setTimeout(() => {
                                            cueCardRefs.current[c.id]?.scrollIntoView({
                                              behavior: "smooth",
                                              block: "nearest",
                                            });
                                          }, 40);
                                        }}
                                        title={`คลิกเพื่อฟังและดู Storyboard · ${formatPreciseTimecode(
                                          c.startSec
                                        )} · ${c.visualBeatTh}`}
                                        className={`inline text-left rounded-xs px-0.5 transition-colors cursor-pointer ${
                                          isLive
                                            ? "bg-[#3b82f6]/25 text-white underline decoration-[#3b82f6] underline-offset-4"
                                            : isFocused
                                            ? "bg-[#e2e4e9]/10 text-[#93c5fd] underline decoration-[#3b82f6]/60 underline-offset-4"
                                            : "hover:bg-[#e2e4e9]/8 hover:text-white"
                                        }`}
                                      >
                                        {c.text}
                                      </button>
                                      {cIdx < speechOnlyCues.length - 1 ? " " : ""}
                                    </React.Fragment>
                                  );
                                })
                              : paragraph}
                          </p>
                        </div>

                        {/* Synchronized Cue-by-Cue Storyboard & Image Prompts for this Paragraph */}
                        {!isParagraphCollapsed && visibleCues.length > 0 && (
                          <div className="divide-y divide-[#e2e4e9]/8 rounded border border-[#e2e4e9]/10 bg-[#0c0d0f]">
                            {visibleCues.map((cue) => {
                              const assignedCueMedia = cueMedia[cue.id];
                              const previewImgUrl =
                                assignedCueMedia?.kind === "image"
                                  ? assignedCueMedia.url
                                  : cue.defaultImageUrl;
                              const isCustomOverride =
                                Boolean(assignedCueMedia) &&
                                assignedCueMedia.kind !== "builtin" &&
                                (!cue.defaultImageUrl ||
                                  assignedCueMedia.url !== cue.defaultImageUrl);
                              const hasPromptOverride = Boolean(cueOverrides[cue.id]);
                              const isLive =
                                playbackMode === "01:50" &&
                                playbackTimeSec >= cue.startSec &&
                                playbackTimeSec < cue.endSec;
                              const isFocused = focusedCueId === cue.id;
                              const duration = Math.max(
                                0.1,
                                cue.endSec - cue.startSec
                              );
                              const showFullCard =
                                viewDensity === "full" ||
                                Boolean(expandedCompactIds[cue.id]);

                              return (
                                <div
                                  key={cue.id}
                                  ref={(el) => {
                                    cueCardRefs.current[cue.id] = el;
                                  }}
                                  className={`p-3.5 sm:p-4 transition-colors ${
                                    isLive
                                      ? "bg-[#3b82f6]/10"
                                      : isFocused
                                      ? "bg-[#16181d]/70"
                                      : ""
                                  }`}
                                >
                                  {!showFullCard ? (
                                    /* Compact Scannable Cue Row */
                                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                      <div className="min-w-0 flex-1 space-y-0.5">
                                        <div className="flex flex-wrap items-center gap-x-2 font-tabular text-[11px] text-[#e2e4e9]/55">
                                          <span className="font-semibold text-[#3b82f6]">
                                            {cue.id.toUpperCase()}
                                          </span>
                                          <span aria-hidden="true">·</span>
                                          <span>
                                            {formatPreciseTimecode(cue.startSec)} –{" "}
                                            {formatPreciseTimecode(cue.endSec)} (
                                            {duration.toFixed(1)}s)
                                          </span>
                                          {previewImgUrl && (
                                            <>
                                              <span aria-hidden="true">·</span>
                                              <span className="text-emerald-400">
                                                มีภาพประกอบ
                                              </span>
                                            </>
                                          )}
                                        </div>
                                        <p className="text-xs font-medium text-[#e2e4e9] truncate">
                                          “{cue.text}”{" "}
                                          <span className="font-normal text-[#93c5fd]">
                                            → {cue.visualBeatTh}
                                          </span>
                                        </p>
                                      </div>

                                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setFocusedCueId(cue.id);
                                            if (isLive && isPlayerPlaying && onTogglePlay) {
                                              onTogglePlay();
                                            } else {
                                              onSeekToSec(cue.startSec, "01:50", {
                                                autoPlay: true,
                                              });
                                            }
                                          }}
                                          className="inline-flex items-center gap-1 rounded-sm border border-[#e2e4e9]/15 bg-[#16181d] px-2 py-1 text-[11px] text-[#e2e4e9] hover:border-[#3b82f6] transition-colors whitespace-nowrap"
                                        >
                                          {isLive && isPlayerPlaying ? (
                                            <Pause className="h-3 w-3 text-emerald-400" />
                                          ) : (
                                            <Play className="h-3 w-3" />
                                          )}
                                          <span>
                                            {isLive && isPlayerPlaying ? "หยุด" : "ฟัง"}
                                          </span>
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleCopyCuePrompt(
                                              cue.id,
                                              cue.imagePromptEn
                                            )
                                          }
                                          className="inline-flex items-center gap-1 rounded-sm border border-[#e2e4e9]/15 bg-[#16181d] px-2 py-1 text-[11px] text-[#e2e4e9] hover:border-[#3b82f6] transition-colors whitespace-nowrap"
                                        >
                                          {copiedId === cue.id ? (
                                            <>
                                              <Check className="h-3 w-3 text-emerald-400" />
                                              <span>คัดลอกแล้ว</span>
                                            </>
                                          ) : (
                                            <>
                                              <Copy className="h-3 w-3" />
                                              <span>Prompt</span>
                                            </>
                                          )}
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() => toggleCompactExpand(cue.id)}
                                          className="inline-flex items-center gap-1 rounded-sm border border-[#e2e4e9]/15 bg-[#16181d] px-2 py-1 text-[11px] text-[#93c5fd] hover:border-[#3b82f6] transition-colors whitespace-nowrap"
                                        >
                                          <ChevronDown className="h-3 w-3" />
                                          <span>แก้ไข / ภาพ</span>
                                        </button>
                                      </div>
                                    </div>
                                  ) : (
                                    /* Full Storyboard Card */
                                    <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                                      {/* Visual Preview Thumbnail + Cue Image Controls */}
                                      <div className="md:col-span-4 space-y-2">
                                        <div className="relative aspect-video w-full overflow-hidden rounded-sm border border-[#e2e4e9]/12 bg-[#16181d]">
                                          {assignedCueMedia?.kind === "video" ? (
                                            <video
                                              src={assignedCueMedia.url}
                                              muted
                                              loop
                                              playsInline
                                              className="h-full w-full object-cover"
                                            />
                                          ) : previewImgUrl ? (
                                            <img
                                              src={previewImgUrl}
                                              alt={cue.visualBeatTh}
                                              referrerPolicy="no-referrer"
                                              className="h-full w-full object-cover"
                                            />
                                          ) : (
                                             <img
                                               src={cue.defaultImageUrl || `https://picsum.photos/seed/${cue.id}/640/360`}
                                               alt={cue.visualBeatTh}
                                               referrerPolicy="no-referrer"
                                               className="h-full w-full object-cover"
                                             />
                                          )}
                                        </div>

                                        <div className="flex flex-wrap items-center gap-1.5">
                                          <input
                                            ref={(el) => {
                                              cueFileInputsRef.current[cue.id] = el;
                                            }}
                                            type="file"
                                            accept="image/*"
                                            className="sr-only"
                                            onChange={(e) => {
                                              const f = e.target.files?.[0];
                                              if (f) onUploadCuePhoto(cue.id, f);
                                              e.target.value = "";
                                            }}
                                          />
                                          <button
                                            type="button"
                                            onClick={() =>
                                              cueFileInputsRef.current[cue.id]?.click()
                                            }
                                            className="inline-flex items-center gap-1 rounded-sm border border-[#e2e4e9]/15 bg-[#16181d] px-2.5 py-1 text-[11px] font-medium text-[#e2e4e9]/85 hover:border-[#3b82f6] transition-colors whitespace-nowrap"
                                          >
                                            <ImagePlus className="h-3 w-3" />
                                            <span>ใส่ภาพ Cue นี้</span>
                                          </button>

                                          {isCustomOverride && (
                                            <button
                                              type="button"
                                              onClick={() => onResetCueMedia(cue.id)}
                                              className="inline-flex items-center gap-1 rounded-sm border border-rose-500/35 px-2 py-1 text-[11px] font-medium text-rose-300 hover:bg-rose-500/12 transition-colors whitespace-nowrap"
                                            >
                                              <RotateCcw className="h-3 w-3" />
                                              <span>คืนค่าภาพ</span>
                                            </button>
                                          )}
                                        </div>
                                      </div>

                                      {/* Cue Details, Visual Beat & Editable Image Prompt */}
                                      <div className="md:col-span-8 space-y-2.5">
                                        <div className="flex flex-wrap items-center justify-between gap-2 font-tabular text-[11px] text-[#e2e4e9]/55">
                                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                            <span className="font-semibold text-[#3b82f6]">
                                              {cue.id.toUpperCase()}
                                            </span>
                                            <span aria-hidden="true">·</span>
                                            <span>
                                              {formatPreciseTimecode(cue.startSec)} –{" "}
                                              {formatPreciseTimecode(cue.endSec)} (
                                              {duration.toFixed(1)}s)
                                            </span>
                                            <span aria-hidden="true">·</span>
                                            <span>{cue.shotSpec}</span>
                                          </div>
                                          {viewDensity === "compact" && (
                                            <button
                                              type="button"
                                              onClick={() => toggleCompactExpand(cue.id)}
                                              className="inline-flex items-center gap-1 text-[10px] text-[#e2e4e9]/60 hover:text-[#e2e4e9]"
                                            >
                                              <ChevronUp className="h-3 w-3" />
                                              <span>ย่อ</span>
                                            </button>
                                          )}
                                        </div>

                                        <div className="space-y-1">
                                          <p className="text-sm font-medium text-[#e2e4e9]">
                                            “{cue.text}”
                                          </p>
                                          <p className="text-xs leading-relaxed text-[#93c5fd]">
                                            ภาพประกอบ: {cue.visualBeatTh}
                                          </p>
                                          <p className="text-[11px] text-[#e2e4e9]/50">
                                            Safe Zone: {cue.safeZoneNote}
                                          </p>
                                        </div>

                                        <div>
                                          <div className="flex items-center justify-between mb-1">
                                            <label
                                              htmlFor={`prompt-${cue.id}`}
                                              className="block font-tabular text-[10px] uppercase tracking-[0.1em] text-[#e2e4e9]/45"
                                            >
                                              Image Prompt (EN · แก้ไขได้)
                                            </label>
                                            {hasPromptOverride && (
                                              <button
                                                type="button"
                                                onClick={() => resetCueOverride(cue.id)}
                                                className="inline-flex items-center gap-1 text-[10px] text-[#e2e4e9]/55 hover:text-rose-300 transition-colors"
                                              >
                                                <RotateCcw className="h-2.5 w-2.5" />
                                                <span>คืนค่า Prompt เดิม</span>
                                              </button>
                                            )}
                                          </div>
                                          <textarea
                                            id={`prompt-${cue.id}`}
                                            rows={2}
                                            value={cue.imagePromptEn}
                                            onChange={(e) =>
                                              updateCueOverride(
                                                cue.id,
                                                { imagePromptEn: e.target.value },
                                                {
                                                  visualBeatTh: cue.visualBeatTh,
                                                  shotSpec: cue.shotSpec,
                                                  safeZoneNote: cue.safeZoneNote,
                                                  imagePromptEn: cue.imagePromptEn,
                                                }
                                              )
                                            }
                                            className="w-full rounded-sm border border-[#e2e4e9]/12 bg-[#16181d] px-2.5 py-1.5 text-xs leading-relaxed text-[#e2e4e9]/85 focus:border-[#3b82f6] focus:outline-none"
                                          />
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setFocusedCueId(cue.id);
                                              if (isLive && isPlayerPlaying && onTogglePlay) {
                                                onTogglePlay();
                                              } else {
                                                onSeekToSec(cue.startSec, "01:50", {
                                                  autoPlay: true,
                                                });
                                              }
                                            }}
                                            className={`inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                                              isLive && isPlayerPlaying
                                                ? "border-emerald-500/45 bg-emerald-500/15 text-emerald-300"
                                                : "border-[#e2e4e9]/15 bg-[#16181d] text-[#e2e4e9] hover:border-[#3b82f6]"
                                            }`}
                                          >
                                            {isLive && isPlayerPlaying ? (
                                              <>
                                                <Pause className="h-3 w-3" />
                                                <span>หยุดฟัง</span>
                                              </>
                                            ) : (
                                              <>
                                                <Play className="h-3 w-3" />
                                                <span>ฟังช่วงนี้</span>
                                              </>
                                            )}
                                          </button>

                                          <button
                                            type="button"
                                            title="เปิดช่วงนี้และเลื่อนขึ้นไปดูบนจอใหญ่"
                                            onClick={() => {
                                              setFocusedCueId(cue.id);
                                              onSeekToSec(cue.startSec, "01:50", {
                                                autoPlay: true,
                                              });
                                              document
                                                .getElementById("documentary")
                                                ?.scrollIntoView({
                                                  behavior: "smooth",
                                                });
                                            }}
                                            className="inline-flex items-center gap-1 rounded-sm border border-[#e2e4e9]/15 bg-[#16181d] px-2 py-1 text-[11px] text-[#e2e4e9]/75 hover:border-[#3b82f6] hover:text-[#e2e4e9] transition-colors whitespace-nowrap"
                                          >
                                            <ArrowUpRight className="h-3 w-3" />
                                            <span>ดูบนจอ</span>
                                          </button>

                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleCopyCuePrompt(
                                                cue.id,
                                                cue.imagePromptEn
                                              )
                                            }
                                            className="inline-flex items-center gap-1.5 rounded-sm border border-[#e2e4e9]/15 bg-[#16181d] px-2.5 py-1 text-[11px] font-medium text-[#e2e4e9] hover:border-[#3b82f6] transition-colors whitespace-nowrap"
                                          >
                                            {copiedId === cue.id ? (
                                              <>
                                                <Check className="h-3 w-3 text-emerald-400" />
                                                <span>คัดลอกแล้ว</span>
                                              </>
                                            ) : (
                                              <>
                                                <Copy className="h-3 w-3" />
                                                <span>คัดลอก Prompt</span>
                                              </>
                                            )}
                                          </button>
                                        </div>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              /* Active Blueprint Cue-by-Cue Storyboard & Image Prompt View */
              <div className="divide-y divide-[#e2e4e9]/10 rounded border border-[#e2e4e9]/10 bg-[#0c0d0f]">
                {visibleBlueprintItems.length === 0 ? (
                  <div className="p-8 text-center text-xs text-[#e2e4e9]/55">
                    ไม่พบ Cue ที่ตรงกับคำค้นหา “{searchQuery}”
                  </div>
                ) : (
                  visibleBlueprintItems.map((row) => {
                    const isLive =
                      playbackMode === "21:29" &&
                      playbackTimeSec >= row.startSec &&
                      playbackTimeSec < row.endSec;
                    const isFocused = focusedCueId === row.id;
                    const showFull =
                      viewDensity === "full" || Boolean(expandedCompactIds[row.id]);
                    const hasPromptOverride = Boolean(cueOverrides[row.id]);

                    return (
                      <div
                        key={row.id}
                        ref={(el) => {
                          cueCardRefs.current[row.id] = el;
                        }}
                        className={`p-3.5 sm:p-4 space-y-2.5 transition-colors ${
                          isLive
                            ? "bg-[#3b82f6]/10"
                            : isFocused
                            ? "bg-[#16181d]/70"
                            : ""
                        }`}
                      >
                        {!showFull ? (
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex flex-wrap items-center gap-x-2 font-tabular text-[11px] text-[#e2e4e9]/55">
                                <span className="font-semibold text-[#3b82f6]">
                                  {row.timecodeRange}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{row.durationSec.toFixed(1)}s</span>
                              </div>
                              <p className="text-xs font-medium text-[#e2e4e9] truncate">
                                “{row.spokenText}”{" "}
                                <span className="font-normal text-[#93c5fd]">
                                  → {row.visualBeatTh}
                                </span>
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setFocusedCueId(row.id);
                                  if (isLive && isPlayerPlaying && onTogglePlay) {
                                    onTogglePlay();
                                  } else {
                                    onSeekToSec(row.startSec, "21:29", {
                                      autoPlay: true,
                                    });
                                  }
                                }}
                                className="inline-flex items-center gap-1 rounded-sm border border-[#e2e4e9]/15 bg-[#16181d] px-2 py-1 text-[11px] text-[#e2e4e9] hover:border-[#3b82f6] transition-colors whitespace-nowrap"
                              >
                                {isLive && isPlayerPlaying ? (
                                  <Pause className="h-3 w-3 text-emerald-400" />
                                ) : (
                                  <Play className="h-3 w-3" />
                                )}
                                <span>{isLive && isPlayerPlaying ? "หยุด" : "ฟัง"}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopyCuePrompt(row.id, row.imagePromptEn)
                                }
                                className="inline-flex items-center gap-1 rounded-sm border border-[#e2e4e9]/15 bg-[#16181d] px-2 py-1 text-[11px] text-[#e2e4e9] hover:border-[#3b82f6] transition-colors whitespace-nowrap"
                              >
                                {copiedId === row.id ? (
                                  <>
                                    <Check className="h-3 w-3 text-emerald-400" />
                                    <span>คัดลอกแล้ว</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3 w-3" />
                                    <span>Prompt</span>
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleCompactExpand(row.id)}
                                className="inline-flex items-center gap-1 rounded-sm border border-[#e2e4e9]/15 bg-[#16181d] px-2 py-1 text-[11px] text-[#93c5fd] hover:border-[#3b82f6] transition-colors whitespace-nowrap"
                              >
                                <ChevronDown className="h-3 w-3" />
                                <span>แก้ไข</span>
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                            <div className="md:col-span-4 space-y-2">
                              <div className="relative aspect-video w-full overflow-hidden rounded-sm border border-[#e2e4e9]/12 bg-[#16181d]">
                                <img
                                  src={cueMedia[row.id]?.kind === "image" ? (cueMedia[row.id] as any).url : `https://picsum.photos/seed/${row.id}/640/360`}
                                  alt={row.visualBeatTh}
                                  referrerPolicy="no-referrer"
                                  className="h-full w-full object-cover"
                                />
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <input
                                  ref={(el) => {
                                    cueFileInputsRef.current[row.id] = el;
                                  }}
                                  type="file"
                                  accept="image/*"
                                  className="sr-only"
                                  onChange={(e) => {
                                    const f = e.target.files?.[0];
                                    if (f) onUploadCuePhoto(row.id, f);
                                    e.target.value = "";
                                  }}
                                />
                                <button
                                  type="button"
                                  onClick={() => cueFileInputsRef.current[row.id]?.click()}
                                  className="inline-flex items-center gap-1 rounded-sm border border-[#e2e4e9]/15 bg-[#16181d] px-2.5 py-1 text-[11px] font-medium text-[#e2e4e9]/85 hover:border-[#3b82f6] transition-colors whitespace-nowrap"
                                >
                                  <ImagePlus className="h-3 w-3" />
                                  <span>ใส่ภาพ Cue นี้</span>
                                </button>
                                {cueMedia[row.id] && cueMedia[row.id].kind !== "builtin" && (
                                  <button
                                    type="button"
                                    onClick={() => onResetCueMedia(row.id)}
                                    className="inline-flex items-center gap-1 rounded-sm border border-rose-500/35 px-2 py-1 text-[11px] font-medium text-rose-300 hover:bg-rose-500/12 transition-colors whitespace-nowrap"
                                  >
                                    <RotateCcw className="h-3 w-3" />
                                    <span>คืนค่าภาพ</span>
                                  </button>
                                )}
                              </div>
                            </div>
                            <div className="md:col-span-8 space-y-2.5">
                              <div className="flex flex-wrap items-center justify-between gap-2 font-tabular text-[11px] text-[#e2e4e9]/55">
                              <div className="flex flex-wrap items-center gap-x-2">
                                <span className="font-semibold text-[#3b82f6]">
                                  {row.timecodeRange}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{row.durationSec.toFixed(1)}s</span>
                                <span aria-hidden="true">·</span>
                                <span>{row.shotSpec}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                {row.graphicCallout && (
                                  <span className="text-[#93c5fd]">
                                    {row.graphicCallout}
                                  </span>
                                )}
                                {viewDensity === "compact" && (
                                  <button
                                    type="button"
                                    onClick={() => toggleCompactExpand(row.id)}
                                    className="inline-flex items-center gap-1 text-[10px] text-[#e2e4e9]/60 hover:text-[#e2e4e9]"
                                  >
                                    <ChevronUp className="h-3 w-3" />
                                    <span>ย่อ</span>
                                  </button>
                                )}
                              </div>
                            </div>

                            <p className="text-sm font-medium text-[#e2e4e9] leading-relaxed">
                              “{row.spokenText}”
                            </p>
                            <p className="text-xs leading-relaxed text-[#93c5fd]">
                              ภาพประกอบ: {row.visualBeatTh}
                            </p>
                            <p className="text-[11px] text-[#e2e4e9]/50">
                              Safe Zone: {row.safeZoneNote}
                            </p>

                            <div>
                              {hasPromptOverride && (
                                <div className="flex justify-end mb-1">
                                  <button
                                    type="button"
                                    onClick={() => resetCueOverride(row.id)}
                                    className="inline-flex items-center gap-1 text-[10px] text-[#e2e4e9]/55 hover:text-rose-300 transition-colors"
                                  >
                                    <RotateCcw className="h-2.5 w-2.5" />
                                    <span>คืนค่า Prompt เดิม</span>
                                  </button>
                                </div>
                              )}
                              <textarea
                                rows={2}
                                value={row.imagePromptEn}
                                onChange={(e) =>
                                  updateCueOverride(
                                    row.id,
                                    { imagePromptEn: e.target.value },
                                    {
                                      visualBeatTh: row.visualBeatTh,
                                      shotSpec: row.shotSpec,
                                      safeZoneNote: row.safeZoneNote,
                                      imagePromptEn: row.imagePromptEn,
                                    }
                                  )
                                }
                                aria-label={`Image prompt for ${row.timecodeRange}`}
                                className="w-full rounded-sm border border-[#e2e4e9]/12 bg-[#16181d] px-2.5 py-1.5 text-xs leading-relaxed text-[#e2e4e9]/85 focus:border-[#3b82f6] focus:outline-none"
                              />
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setFocusedCueId(row.id);
                                  if (isLive && isPlayerPlaying && onTogglePlay) {
                                    onTogglePlay();
                                  } else {
                                    onSeekToSec(row.startSec, "21:29", {
                                      autoPlay: true,
                                    });
                                  }
                                }}
                                className={`inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                                  isLive && isPlayerPlaying
                                    ? "border-emerald-500/45 bg-emerald-500/15 text-emerald-300"
                                    : "border-[#e2e4e9]/15 bg-[#16181d] text-[#e2e4e9] hover:border-[#3b82f6]"
                                }`}
                              >
                                {isLive && isPlayerPlaying ? (
                                  <>
                                    <Pause className="h-3 w-3" />
                                    <span>หยุดฟัง</span>
                                  </>
                                ) : (
                                  <>
                                    <Play className="h-3 w-3" />
                                    <span>ฟังช่วงนี้</span>
                                  </>
                                )}
                              </button>

                              <button
                                type="button"
                                title="เปิดช่วงนี้และเลื่อนขึ้นไปดูบนจอใหญ่"
                                onClick={() => {
                                  setFocusedCueId(row.id);
                                  onSeekToSec(row.startSec, "21:29", {
                                    autoPlay: true,
                                  });
                                  document
                                    .getElementById("documentary")
                                    ?.scrollIntoView({ behavior: "smooth" });
                                }}
                                className="inline-flex items-center gap-1 rounded-sm border border-[#e2e4e9]/15 bg-[#16181d] px-2 py-1 text-[11px] text-[#e2e4e9]/75 hover:border-[#3b82f6] hover:text-[#e2e4e9] transition-colors whitespace-nowrap"
                              >
                                <ArrowUpRight className="h-3 w-3" />
                                <span>ดูบนจอ</span>
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  handleCopyCuePrompt(row.id, row.imagePromptEn)
                                }
                                className="inline-flex items-center gap-1.5 rounded-sm border border-[#e2e4e9]/15 bg-[#16181d] px-2.5 py-1 text-[11px] font-medium text-[#e2e4e9] hover:border-[#3b82f6] transition-colors whitespace-nowrap"
                              >
                                {copiedId === row.id ? (
                                  <>
                                    <Check className="h-3 w-3 text-emerald-400" />
                                    <span>คัดลอกแล้ว</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3 w-3" />
                                    <span>คัดลอก Prompt</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
};
