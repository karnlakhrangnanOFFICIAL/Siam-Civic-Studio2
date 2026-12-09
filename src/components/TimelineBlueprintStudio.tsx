import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  Film,
  Loader2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  AspectRatio,
  FULL_USER_SCRIPT,
  formatTimecode,
} from "../data/documentaryScript";
import {
  BlueprintRow,
  CLIP_STYLE_PRESETS,
  DEFAULT_BLUEPRINT_0150,
  DURATION_PRESETS,
  TimelineBlueprint,
  blueprintToCsv,
  blueprintToMarkdown,
  blueprintToSrt,
  parseDurationToSeconds,
} from "../data/timelineBlueprint";
import {
  DEFAULT_BLUEPRINT_2129,
  RAW_2129_MARKDOWN_TABLE,
  parseMarkdownTableToBlueprint,
} from "../data/blueprint2129";

interface TimelineBlueprintStudioProps {
  activeMode?: "01:50" | "21:29";
  onSeekToSec: (sec: number, options?: { autoPlay?: boolean }) => void;
  onTogglePlay?: () => void;
  playbackTimeSec?: number;
  playbackMode?: "01:50" | "21:29";
  isPlayerPlaying?: boolean;
  onFocusRowInScript?: (rowId: string) => void;
  onBlueprintChange?: (blueprint: TimelineBlueprint) => void;
}

type RowFilter = "all" | "entities" | "cuts";

function highlightKeywords(text: string, keywords: string[]): React.ReactNode {
  if (!keywords || keywords.length === 0) return text;
  const escaped = keywords
    .map((k) => k.trim())
    .filter(Boolean)
    .map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (escaped.length === 0) return text;

  const regex = new RegExp(`(${escaped.join("|")})`, "gi");
  const parts = text.split(regex);
  return parts.map((part, idx) => {
    const isMatch = escaped.some((kw) => new RegExp(`^${kw}$`, "i").test(part));
    if (isMatch) {
      return (
        <mark
          key={idx}
          className="rounded-xs bg-[#3b82f6]/20 px-1 py-0.5 font-semibold text-[#93c5fd] underline decoration-[#3b82f6]/55 underline-offset-4"
        >
          {part}
        </mark>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function triggerDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const TimelineBlueprintStudio: React.FC<TimelineBlueprintStudioProps> = ({
  activeMode = "21:29",
  onSeekToSec,
  onTogglePlay,
  playbackTimeSec = 0,
  playbackMode = "21:29",
  isPlayerPlaying = false,
  onFocusRowInScript,
  onBlueprintChange,
}) => {
  const onBlueprintChangeRef = useRef(onBlueprintChange);
  onBlueprintChangeRef.current = onBlueprintChange;

  const [blueprint, setBlueprint] = useState<TimelineBlueprint>(
    DEFAULT_BLUEPRINT_2129
  );
  const [selectedRowId, setSelectedRowId] = useState<string>(
    DEFAULT_BLUEPRINT_2129.rows[0].id
  );

  // Form state matching user's source brief
  const [durationText, setDurationText] = useState<string>("21:29 นาที");
  const [clipStyle, setClipStyle] = useState<string>(CLIP_STYLE_PRESETS[0]);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("16:9");
  const [scriptText, setScriptText] = useState<string>(RAW_2129_MARKDOWN_TABLE.trim());

  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  // Table filter, search & ergonomic editor state
  const [rowFilter, setRowFilter] = useState<RowFilter>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [showSafeZoneGuides, setShowSafeZoneGuides] = useState<boolean>(true);
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [copiedCellKey, setCopiedCellKey] = useState<string | null>(null);
  const rowRefs = useRef<Record<string, HTMLTableRowElement | null>>({});

  const lastSyncedModeRef = useRef<"01:50" | "21:29">(activeMode);
  useEffect(() => {
    if (lastSyncedModeRef.current === activeMode) return;
    lastSyncedModeRef.current = activeMode;
    if (activeMode === "01:50") {
      setBlueprint(DEFAULT_BLUEPRINT_0150);
      setSelectedRowId(DEFAULT_BLUEPRINT_0150.rows[0].id);
      setDurationText("01:50 นาที");
      setScriptText(FULL_USER_SCRIPT);
      setEditingRowId(null);
      setErrorMsg(null);
      setFeedbackMsg(null);
    } else {
      setBlueprint(DEFAULT_BLUEPRINT_2129);
      setSelectedRowId(DEFAULT_BLUEPRINT_2129.rows[0].id);
      setDurationText("21:29 นาที");
      setScriptText(RAW_2129_MARKDOWN_TABLE.trim());
      setEditingRowId(null);
      setErrorMsg(null);
      setFeedbackMsg(null);
    }
  }, [activeMode]);

  useEffect(() => {
    onBlueprintChangeRef.current?.(blueprint);
  }, [blueprint]);

  const selectedRow = useMemo(() => {
    return (
      blueprint.rows.find((r) => r.id === selectedRowId) || blueprint.rows[0]
    );
  }, [blueprint.rows, selectedRowId]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return blueprint.rows.filter((row) => {
      if (rowFilter === "entities" && !row.hasNumberOrEntity) return false;
      if (
        rowFilter === "cuts" &&
        !/cut|dissolve|wipe|reveal|fade/i.test(`${row.cutType} ${row.transition}`)
      ) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        row.timecodeRange,
        row.speechText,
        row.subtitleText,
        row.visualDescription,
        row.graphicCallout,
        row.cameraAngle,
        row.cutType,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [blueprint.rows, rowFilter, searchQuery]);

  const syncComplianceCount = useMemo(() => {
    return blueprint.rows.filter(
      (r) => Math.abs(r.visualSyncOffsetSec) <= 0.5
    ).length;
  }, [blueprint.rows]);

  const handleGenerateBlueprint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scriptText.trim()) {
      setErrorMsg("กรุณาวางสคริปต์ คำพูด หรือตาราง Markdown ก่อนสร้าง Timeline Master Blueprint");
      return;
    }

    // Instant client-side conversion if user pasted a 3-column or 4-column Markdown timestamp table
    if (/^\s*\|.*\d{1,2}:\d{2}\s*[-–]\s*\d{1,2}:\d{2}/m.test(scriptText)) {
      const parsedTable = parseMarkdownTableToBlueprint(scriptText, {
        clipStyle,
        aspectRatio,
      });
      if (parsedTable && parsedTable.rows.length > 0) {
        setBlueprint(parsedTable);
        setSelectedRowId(parsedTable.rows[0].id);
        setDurationText(parsedTable.totalDurationText);
        setEditingRowId(null);
        setErrorMsg(null);
        setFeedbackMsg(
          `แปลงตาราง Markdown เป็น Timeline Master Blueprint สำเร็จ (${parsedTable.rows.length} ช่วงเวลา · ความยาว ${parsedTable.totalDurationText})`
        );
        return;
      }
    }

    setIsGenerating(true);
    setErrorMsg(null);
    setFeedbackMsg(null);

    try {
      const totalDurationSec = parseDurationToSeconds(durationText);
      const resp = await fetch("/api/blueprint/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          totalDurationText:
            durationText.trim() || (activeMode === "01:50" ? "01:50 นาที" : "21:29 นาที"),
          totalDurationSec,
          clipStyle,
          aspectRatio,
          scriptText,
        }),
      });

      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || "ไม่สามารถสร้าง Timeline Master Blueprint ได้");
      }

      if (!Array.isArray(data.rows) || data.rows.length === 0) {
        throw new Error("ผลลัพธ์ไม่มีแถว Timeline กรุณาลองใหม่อีกครั้ง");
      }

      const normalizedRows: BlueprintRow[] = data.rows.map(
        (r: BlueprintRow, idx: number) => ({
          ...r,
          id: r.id || `bp-gen-${idx + 1}`,
          visualSyncOffsetSec: Math.max(
            -0.5,
            Math.min(0.5, Number(r.visualSyncOffsetSec) || 0)
          ),
          emphasizedKeywords: Array.isArray(r.emphasizedKeywords)
            ? r.emphasizedKeywords
            : [],
        })
      );

      const nextBlueprint: TimelineBlueprint = {
        projectTitle: data.projectTitle || "Timeline Master Blueprint",
        styleSummary: data.styleSummary || clipStyle,
        bgmDirection: data.bgmDirection || "คุมระดับ BGM -20 ถึง -24 LUFS ใต้เสียงพูด",
        safeZoneGuide:
          data.safeZoneGuide ||
          (aspectRatio === "9:16"
            ? "9:16 Safe Zone: ซับไตเติลกึ่งกลางค่อนล่าง (สูงจากขอบล่าง 20%) และเว้นแถบไอคอนขวา"
            : "16:9 Safe Zone: ซับไตเติลกึ่งกลางค่อนล่าง (สูงจากขอบล่าง 12%)"),
        totalDurationText: data.totalDurationText || durationText,
        totalDurationSec: data.totalDurationSec || totalDurationSec,
        clipStyle: data.clipStyle || clipStyle,
        aspectRatio: data.aspectRatio === "9:16" ? "9:16" : "16:9",
        rows: normalizedRows,
      };

      setBlueprint(nextBlueprint);
      setSelectedRowId(normalizedRows[0].id);
      setEditingRowId(null);
      setFeedbackMsg(
        `สร้าง Timeline Master Blueprint สำเร็จ (${normalizedRows.length} ช่วงเวลา · ซิงค์เสียง-ภาพไม่เกิน ±0.5s ครบทุกแถว)`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "เกิดข้อผิดพลาดในการสร้าง Timeline Master Blueprint"
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(blueprintToMarkdown(blueprint));
      setFeedbackMsg("คัดลอกตาราง Timeline Master Blueprint (Markdown) ลงคลิปบอร์ดแล้ว");
      setTimeout(() => setFeedbackMsg(null), 3000);
    } catch {
      setErrorMsg("ไม่สามารถคัดลอกลงคลิปบอร์ดได้ กรุณาตรวจสอบสิทธิ์เบราว์เซอร์");
    }
  };

  const handleDownloadCsv = () => {
    const csv = blueprintToCsv(blueprint);
    triggerDownload(csv, "timeline-master-blueprint.csv", "text/csv;charset=utf-8");
    setFeedbackMsg("ดาวน์โหลดไฟล์ CSV (เปิดใน Excel / Google Sheets ได้ทันที) แล้ว");
    setTimeout(() => setFeedbackMsg(null), 3000);
  };

  const handleDownloadSrt = () => {
    const srt = blueprintToSrt(blueprint);
    triggerDownload(srt, "timeline-subtitles.srt", "text/plain;charset=utf-8");
    setFeedbackMsg("ดาวน์โหลดไฟล์ซับไตเติล .SRT ตามจังหวะหายใจจริงแล้ว");
    setTimeout(() => setFeedbackMsg(null), 3000);
  };

  const handleLoadPreset2129 = () => {
    setBlueprint(DEFAULT_BLUEPRINT_2129);
    setSelectedRowId(DEFAULT_BLUEPRINT_2129.rows[0].id);
    setDurationText("21:29 นาที");
    setClipStyle(CLIP_STYLE_PRESETS[0]);
    setAspectRatio("16:9");
    setScriptText(RAW_2129_MARKDOWN_TABLE.trim());
    setErrorMsg(null);
    setFeedbackMsg(
      `โหลดชุดข้อมูลเต็ม 21:29 (${DEFAULT_BLUEPRINT_2129.rows.length} ช่วงเวลา) พร้อมซับเน้นคำและ Safe Zone แล้ว`
    );
    setTimeout(() => setFeedbackMsg(null), 3000);
  };

  const handleLoadPreset0150 = () => {
    setBlueprint(DEFAULT_BLUEPRINT_0150);
    setSelectedRowId(DEFAULT_BLUEPRINT_0150.rows[0].id);
    setDurationText("01:50 นาที");
    setClipStyle(CLIP_STYLE_PRESETS[0]);
    setAspectRatio("16:9");
    setScriptText(FULL_USER_SCRIPT);
    setErrorMsg(null);
    setFeedbackMsg("โหลดต้นแบบสั้น 01:50 (10 ช่วงเวลาซิงค์กับ Player ด้านบน) เรียบร้อยแล้ว");
    setTimeout(() => setFeedbackMsg(null), 3000);
  };

  const handleUpdateRowField = (
    rowId: string,
    field: keyof BlueprintRow,
    value: string
  ) => {
    setBlueprint((prev) => ({
      ...prev,
      rows: prev.rows.map((r) => (r.id === rowId ? { ...r, [field]: value } : r)),
    }));
  };

  const handleUpdateSyncOffset = (rowId: string, rawVal: number) => {
    const clamped = Math.max(-0.5, Math.min(0.5, Number.isFinite(rawVal) ? rawVal : 0));
    setBlueprint((prev) => ({
      ...prev,
      rows: prev.rows.map((r) =>
        r.id === rowId ? { ...r, visualSyncOffsetSec: Number(clamped.toFixed(2)) } : r
      ),
    }));
  };

  const handleUpdateKeywords = (rowId: string, rawInput: string) => {
    const list = rawInput
      .split(/[,|·]/)
      .map((s) => s.trim())
      .filter(Boolean);
    setBlueprint((prev) => ({
      ...prev,
      rows: prev.rows.map((r) =>
        r.id === rowId
          ? {
              ...r,
              emphasizedKeywords: list,
              hasNumberOrEntity: list.length > 0,
            }
          : r
      ),
    }));
  };

  const handleCopySnippet = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCellKey(key);
      setTimeout(() => {
        setCopiedCellKey((curr) => (curr === key ? null : curr));
      }, 1800);
    } catch {
      // Ignore clipboard errors
    }
  };

  const handleInsertRowAfter = (afterRowId?: string) => {
    const rows = blueprint.rows;
    const targetIdx = afterRowId ? rows.findIndex((r) => r.id === afterRowId) : rows.length - 1;
    const anchor = rows[targetIdx] || rows[rows.length - 1];
    const nextExisting = targetIdx >= 0 && targetIdx < rows.length - 1 ? rows[targetIdx + 1] : null;
    const startSec = anchor ? anchor.endSec : 0;
    const endSec = nextExisting && nextExisting.startSec > startSec
      ? nextExisting.startSec
      : startSec + 5;
    const durationSec = Math.max(0.5, Number((endSec - startSec).toFixed(1)));
    const newId = `bp-custom-${Date.now()}`;
    const newRow: BlueprintRow = {
      id: newId,
      timecodeRange: `${formatTimecode(startSec)} - ${formatTimecode(endSec)}`,
      startSec,
      endSec,
      durationSec,
      speechText: "เพิ่มบทพูดช่วงนี้...",
      subtitleText: "เพิ่มซับไตเติลช่วงนี้",
      emphasizedKeywords: [],
      hasNumberOrEntity: false,
      cutType: "Hard Cut",
      pace: "Medium Pace",
      cameraAngle: "Medium Shot (Eye Level)",
      cameraMotion: "Slow Push In",
      transition: "Cut ตรงจังหวะคำพูด",
      sfxAndBgm: "BGM ต่อเนื่อง · Subtle Whoosh",
      visualDescription: "ระบุภาพประกอบ / B-Roll ที่ตรงกับคำพูดช่วงนี้",
      graphicCallout: "",
      safeZonePlacement: "ซับไตเติลล่าง 12% · ไม่ทับใบหน้า",
      visualSyncOffsetSec: 0,
      emotionTone: "จริงจัง วิเคราะห์",
      visualBeatTh: "ระบุภาพประกอบ / B-Roll ที่ตรงกับคำพูดช่วงนี้",
      imagePromptEn:
        "Editorial documentary 35mm frame, crisp daylight realism, clean lower-third safe zone, 16:9.",
    };
    const nextRows = [...rows];
    nextRows.splice(targetIdx + 1, 0, newRow);
    setBlueprint((prev) => ({
      ...prev,
      rows: nextRows,
    }));
    setSelectedRowId(newId);
    setEditingRowId(newId);
  };

  const handleDeleteRow = (rowId: string) => {
    if (blueprint.rows.length <= 1) return;
    const idx = blueprint.rows.findIndex((r) => r.id === rowId);
    const nextRows = blueprint.rows.filter((r) => r.id !== rowId);
    setBlueprint((prev) => ({
      ...prev,
      rows: nextRows,
    }));
    if (selectedRowId === rowId && nextRows.length > 0) {
      const fallback = nextRows[Math.max(0, idx - 1)] || nextRows[0];
      setSelectedRowId(fallback.id);
    }
    if (editingRowId === rowId) {
      setEditingRowId(null);
    }
  };

  const effectiveTimelineTime = playbackTimeSec;

  const livePlayingRow = useMemo(() => {
    if (playbackMode !== activeMode) return null;
    return (
      blueprint.rows.find(
        (r) =>
          effectiveTimelineTime >= r.startSec && effectiveTimelineTime < r.endSec
      ) || null
    );
  }, [activeMode, blueprint.rows, effectiveTimelineTime, playbackMode]);

  const isDefaultDocumentary =
    blueprint.projectTitle === DEFAULT_BLUEPRINT_0150.projectTitle;
  const isPreset2129 =
    blueprint.projectTitle === DEFAULT_BLUEPRINT_2129.projectTitle;
  const canSeekRowAudio =
    activeMode === "01:50" ? isDefaultDocumentary : isPreset2129;

  const visibleDurationPresets = useMemo(
    () =>
      DURATION_PRESETS.filter((preset) =>
        activeMode === "01:50"
          ? !preset.text.includes("21:29")
          : !preset.text.includes("01:50")
      ),
    [activeMode]
  );

  return (
    <section id="blueprint" className="border-t border-[#e2e4e9]/10 py-12">
      {/* Section Header */}
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <p className="font-tabular text-[11px] font-medium tracking-[0.14em] text-[#e2e4e9]/50 uppercase">
            Director &amp; Video Editor Workbench · Timeline Master Blueprint
          </p>
          <h2 className="font-display-tech mt-2 text-2xl font-bold text-[#e2e4e9] sm:text-3xl [text-wrap:balance]">
            ตารางกำกับภาพและจังหวะตัดต่อ 4 คอลัมน์ (ซิงค์เสียง-ซับ-ภาพ ±0.3 วินาที)
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#e2e4e9]/65">
            {activeMode === "01:50"
              ? `จัดการชุดข้อมูลสั้น 01:50 (${DEFAULT_BLUEPRINT_0150.rows.length} ช่วงเวลา) หรือวางสคริปต์/ตาราง Markdown เพื่อซิงค์ Timeline Master Blueprint และส่งออก .SRT / CSV (พร้อมนำเข้าภาพประกอบราย Cue ด้านล่าง)`
              : `จัดการชุดข้อมูลเต็ม 21:29 (${DEFAULT_BLUEPRINT_2129.rows.length} ช่วงเวลา) หรือวางสคริปต์/ตาราง Markdown เพื่อซิงค์ Timeline Master Blueprint และส่งออก .SRT / CSV`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded border border-[#e2e4e9]/12 bg-[#16181d] p-1 shrink-0">
          {activeMode === "21:29" ? (
            <button
              type="button"
              onClick={handleLoadPreset2129}
              className={`rounded-sm px-3 py-1.5 font-tabular text-xs font-medium transition-colors whitespace-nowrap ${
                isPreset2129
                  ? "bg-[#3b82f6] text-white"
                  : "text-[#e2e4e9]/60 hover:text-[#e2e4e9]"
              }`}
            >
              <RotateCcw className="inline-block h-3 w-3 mr-1" />
              <span>ชุดเต็ม 21:29 ({DEFAULT_BLUEPRINT_2129.rows.length} ช่วง)</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleLoadPreset0150}
              className={`rounded-sm px-3 py-1.5 font-tabular text-xs font-medium transition-colors whitespace-nowrap ${
                isDefaultDocumentary
                  ? "bg-[#3b82f6] text-white"
                  : "text-[#e2e4e9]/60 hover:text-[#e2e4e9]"
              }`}
            >
              <RotateCcw className="inline-block h-3 w-3 mr-1" />
              <span>ชุดสั้น 01:50 (10 ช่วง)</span>
            </button>
          )}
        </div>
      </div>

      {/* Part A: Director Brief Form + Interactive Safe Zone Monitor */}
      <div className="mb-10 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
        {/* Left: Input Form */}
        <form
          onSubmit={handleGenerateBlueprint}
          className="lg:col-span-7 flex flex-col justify-between rounded border border-[#e2e4e9]/12 bg-[#16181d] p-6 space-y-5"
        >
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e2e4e9]/10 pb-3">
              <h3 className="text-sm font-semibold text-[#e2e4e9]">
                ข้อมูลต้นฉบับสำหรับผู้กำกับและทีมตัดต่อ
              </h3>
              <span className="font-tabular text-[11px] text-[#e2e4e9]/50">
                ซิงค์คำพูด · ซับไตเติล · B-Roll · Safe Zone
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Total Duration */}
              <div className="space-y-1.5">
                <label
                  htmlFor="bp-duration"
                  className="block text-xs font-semibold text-[#e2e4e9]"
                >
                  ความยาวคลิปโดยรวม
                </label>
                <input
                  id="bp-duration"
                  type="text"
                  value={durationText}
                  onChange={(e) => setDurationText(e.target.value)}
                  placeholder={
                    activeMode === "01:50"
                      ? "เช่น 01:50 นาที"
                      : "เช่น 21:29 นาที หรือ 60:00 นาที"
                  }
                  className="font-tabular w-full rounded border border-[#e2e4e9]/15 bg-[#0c0d0f] px-3.5 py-2 text-sm text-[#e2e4e9] placeholder-[#e2e4e9]/35 focus:border-[#3b82f6] focus:outline-none"
                />
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {visibleDurationPresets.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setDurationText(preset.text)}
                      className={`rounded-sm border px-2 py-1 font-tabular text-[11px] font-medium transition-colors whitespace-nowrap ${
                        durationText === preset.text
                          ? "border-[#3b82f6] bg-[#3b82f6]/15 text-[#93c5fd]"
                          : "border-[#e2e4e9]/12 bg-[#0c0d0f] text-[#e2e4e9]/60 hover:text-[#e2e4e9]"
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Aspect Ratio & Safe Zone */}
              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-[#e2e4e9]">
                  สัดส่วนเฟรมและเกณฑ์ Safe Zone
                </span>
                <div className="grid grid-cols-2 gap-1 rounded border border-[#e2e4e9]/12 bg-[#0c0d0f] p-1">
                  <button
                    type="button"
                    onClick={() => setAspectRatio("16:9")}
                    className={`rounded-sm px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                      aspectRatio === "16:9"
                        ? "bg-[#3b82f6] text-white"
                        : "text-[#e2e4e9]/60 hover:text-[#e2e4e9]"
                    }`}
                  >
                    16:9 แนวนอน (YouTube)
                  </button>
                  <button
                    type="button"
                    onClick={() => setAspectRatio("9:16")}
                    className={`rounded-sm px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                      aspectRatio === "9:16"
                        ? "bg-[#3b82f6] text-white"
                        : "text-[#e2e4e9]/60 hover:text-[#e2e4e9]"
                    }`}
                  >
                    9:16 แนวตั้ง (Reels/TikTok)
                  </button>
                </div>
                <p className="text-[11px] leading-relaxed text-[#e2e4e9]/55">
                  {aspectRatio === "9:16"
                    ? "คุมซับไม่เกิน 1 บรรทัด เหนือขอบล่าง 20% หลีกเลี่ยงไอคอนฝั่งขวา"
                    : "คุมซับกึ่งกลางค่อนล่าง เหนือขอบล่าง 12% กราฟิกไม่บังใบหน้า"}
                </p>
              </div>
            </div>

            {/* Clip Style */}
            <div className="space-y-1.5">
              <label
                htmlFor="bp-style"
                className="block text-xs font-semibold text-[#e2e4e9]"
              >
                สไตล์คลิปและโทนการเล่าเรื่อง
              </label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <select
                  value={
                    CLIP_STYLE_PRESETS.includes(clipStyle) ? clipStyle : "custom"
                  }
                  onChange={(e) => {
                    if (e.target.value !== "custom") {
                      setClipStyle(e.target.value);
                    }
                  }}
                  aria-label="เลือกสไตล์คลิปสำเร็จรูป"
                  className="rounded border border-[#e2e4e9]/15 bg-[#0c0d0f] px-3 py-2 text-xs font-medium text-[#e2e4e9] focus:border-[#3b82f6] focus:outline-none"
                >
                  {CLIP_STYLE_PRESETS.map((style) => (
                    <option key={style} value={style}>
                      {style}
                    </option>
                  ))}
                  {!CLIP_STYLE_PRESETS.includes(clipStyle) && (
                    <option value="custom">กำหนดเอง</option>
                  )}
                </select>

                <input
                  id="bp-style"
                  type="text"
                  value={clipStyle}
                  onChange={(e) => setClipStyle(e.target.value)}
                  placeholder="ระบุสไตล์เพิ่มเติม เช่น สารคดีเชิงสืบสวน"
                  className="rounded border border-[#e2e4e9]/15 bg-[#0c0d0f] px-3.5 py-2 text-xs text-[#e2e4e9] placeholder-[#e2e4e9]/35 focus:border-[#3b82f6] focus:outline-none"
                />
              </div>
            </div>

            {/* Script Textarea */}
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="bp-script"
                  className="text-xs font-semibold text-[#e2e4e9]"
                >
                  สคริปต์ / คำพูดทั้งหมด (หรือวางตาราง Markdown เพื่อแปลงทันที)
                </label>
                <div className="flex items-center gap-3 text-xs">
                  {activeMode === "21:29" ? (
                    <button
                      type="button"
                      onClick={() => {
                        setScriptText(RAW_2129_MARKDOWN_TABLE.trim());
                        setDurationText("21:29 นาที");
                      }}
                      className="font-medium text-[#3b82f6] hover:underline whitespace-nowrap"
                    >
                      ใช้ตาราง 21:29
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setScriptText(FULL_USER_SCRIPT);
                        setDurationText("01:50 นาที");
                      }}
                      className="font-medium text-[#3b82f6] hover:underline whitespace-nowrap"
                    >
                      ใช้บทพูด 01:50
                    </button>
                  )}
                  <span className="text-[#e2e4e9]/20" aria-hidden="true">
                    |
                  </span>
                  <button
                    type="button"
                    onClick={() => setScriptText("")}
                    className="font-medium text-[#e2e4e9]/55 hover:text-[#e2e4e9] whitespace-nowrap"
                  >
                    ล้างข้อความ
                  </button>
                </div>
              </div>
              <textarea
                id="bp-script"
                rows={6}
                value={scriptText}
                onChange={(e) => setScriptText(e.target.value)}
                placeholder="วางสคริปต์คำพูด หรือวางตาราง Markdown (| ช่วงเวลา | ซับคำพูด | ภาพประกอบ |) ที่นี่..."
                className="w-full rounded border border-[#e2e4e9]/15 bg-[#0c0d0f] p-3.5 text-sm leading-relaxed text-[#e2e4e9] placeholder-[#e2e4e9]/35 focus:border-[#3b82f6] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#e2e4e9]/10 pt-4">
            <div className="font-tabular text-[11px] text-[#e2e4e9]/50">
              กฎเหล็ก: ภาพซิงค์คำพูด ≤ 0.3–0.5s · ตัดตามจุดเน้น · ตรวจ Safe Zone อัตโนมัติ
            </div>
            <button
              type="submit"
              disabled={isGenerating}
              className="inline-flex items-center gap-2 rounded bg-[#3b82f6] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#2563eb] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>กำลังวิเคราะห์จังหวะและสร้างตาราง...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>สร้าง Timeline Master Blueprint</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Right: Interactive Safe Zone & Visual Sync Inspector */}
        <div className="lg:col-span-5 flex flex-col justify-between rounded border border-[#e2e4e9]/12 bg-[#16181d] p-6 space-y-4">
          <div className="flex items-center justify-between gap-3 border-b border-[#e2e4e9]/10 pb-3">
            <div>
              <h3 className="text-sm font-semibold text-[#e2e4e9]">
                มอนิเตอร์ Safe Zone และจุดซิงค์ภาพ
              </h3>
              <p className="font-tabular text-xs text-[#e2e4e9]/55">
                ช่วงที่เลือก: {selectedRow?.timecodeRange} ·{" "}
                {selectedRow?.durationSec.toFixed(1)}s
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowSafeZoneGuides((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded border border-[#e2e4e9]/15 bg-[#0c0d0f] px-3 py-1.5 text-xs font-medium text-[#e2e4e9] hover:border-[#3b82f6] transition-colors whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>{showSafeZoneGuides ? "ซ่อนเส้นไกด์" : "แสดงเส้นไกด์"}</span>
            </button>
          </div>

          {/* Visual Frame Safe Zone Simulator */}
          <div className="flex flex-1 items-center justify-center rounded border border-[#e2e4e9]/10 bg-[#050608] p-4">
            <div
              className={`relative overflow-hidden rounded-sm border border-[#e2e4e9]/15 bg-[#0f131b] text-white transition-all ${
                blueprint.aspectRatio === "9:16"
                  ? "aspect-[9/16] w-full max-w-[230px]"
                  : "aspect-video w-full"
              }`}
            >
              {/* Subtle Scrim at bottom for Subtitle Legibility */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[34%] bg-gradient-to-t from-black/85 via-black/45 to-transparent" />

              {/* Safe Zone Guides */}
              {showSafeZoneGuides && (
                <>
                  {/* Outer Action Safe Margin */}
                  <div className="pointer-events-none absolute inset-[6%] border border-dashed border-sky-300/35" />

                  {/* Subject / Face Headroom Zone */}
                  <div
                    className={`pointer-events-none absolute left-1/2 -translate-x-1/2 border border-dashed border-amber-300/40 px-2 py-1 text-center text-[9px] text-amber-200/80 ${
                      blueprint.aspectRatio === "9:16"
                        ? "top-[14%] w-[68%] h-[28%]"
                        : "top-[12%] left-[32%] translate-x-0 w-[36%] h-[42%]"
                    }`}
                  >
                    <span>โซนใบหน้า / ตัวแบบหลัก (ห้ามกราฟิกบัง)</span>
                  </div>

                  {/* Platform Right Rail Warning for 9:16 */}
                  {blueprint.aspectRatio === "9:16" && (
                    <div className="pointer-events-none absolute right-[4%] bottom-[22%] flex h-[34%] w-[14%] items-center justify-center border border-dashed border-rose-300/40 text-center text-[8px] text-rose-200/80">
                      <span>UI ปุ่มขวา</span>
                    </div>
                  )}
                </>
              )}

              {/* Top-left Timecode & Camera Tag */}
              <div className="relative z-10 flex items-center justify-between px-3 pt-2.5 text-[10px] text-white/80">
                <span className="font-tabular font-semibold text-[#3b82f6]">
                  {selectedRow?.timecodeRange}
                </span>
                <span className="truncate max-w-[58%] text-right text-white/75">
                  {selectedRow?.cameraAngle}
                </span>
              </div>

              {/* Graphic / B-Roll Callout Zone (Upper/Side Non-Obstructing Area) */}
              {selectedRow?.graphicCallout && (
                <div
                  className={`relative z-10 mx-auto mt-3 rounded-sm border border-[#3b82f6]/45 bg-[#0c0d0f]/90 px-2.5 py-1.5 text-center backdrop-blur-xs ${
                    blueprint.aspectRatio === "9:16"
                      ? "w-[82%]"
                      : "ml-auto mr-[8%] w-[44%]"
                  }`}
                >
                  <div className="text-[9px] tracking-wide text-[#93c5fd] uppercase">
                    Graphic Callout · Sync{" "}
                    <span className="font-tabular">
                      {selectedRow.visualSyncOffsetSec >= 0 ? "+" : ""}
                      {selectedRow.visualSyncOffsetSec.toFixed(2)}s
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] font-semibold text-white leading-snug">
                    {selectedRow.graphicCallout}
                  </div>
                </div>
              )}

              {/* Bottom-Center Subtitle Safe Zone */}
              <div
                className={`absolute inset-x-0 z-10 flex justify-center px-4 ${
                  blueprint.aspectRatio === "9:16" ? "bottom-[19%]" : "bottom-[11%]"
                }`}
              >
                <div className="max-w-[92%] rounded-sm bg-black/80 px-3 py-1.5 text-center text-[11px] leading-snug text-white shadow-sm">
                  {selectedRow?.subtitleText}
                </div>
              </div>
            </div>
          </div>

          {/* Safe Zone & Sync Verification Summary */}
          {selectedRow && (
            <div className="space-y-2 border-t border-[#e2e4e9]/10 pt-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#e2e4e9]/60">ความคลาดเคลื่อนภาพเทียบเสียงพูด</span>
                <span className="font-tabular inline-flex items-center gap-1.5 font-semibold text-emerald-400">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>
                    {selectedRow.visualSyncOffsetSec >= 0 ? "+" : ""}
                    {selectedRow.visualSyncOffsetSec.toFixed(2)}s (ผ่านเกณฑ์ ≤ 0.50s)
                  </span>
                </span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="shrink-0 text-[#e2e4e9]/60">ตำแหน่งจัดวางปลอดภัย</span>
                <span className="text-right font-medium text-[#e2e4e9]">
                  {selectedRow.safeZonePlacement}
                </span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="shrink-0 text-[#e2e4e9]/60">อารมณ์ / จังหวะ</span>
                <span className="text-right text-[#e2e4e9]/85">
                  {selectedRow.emotionTone} · {selectedRow.pace}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Feedback / Error Banners */}
      {errorMsg && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-2.5 rounded border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-300"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {feedbackMsg && (
        <div className="mb-6 flex items-center gap-2.5 rounded border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-300">
          <Check className="h-4 w-4 shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {/* Part B: Master Blueprint Overview Bar + 4-Column Table */}
      <div className="rounded border border-[#e2e4e9]/12 bg-[#16181d]">
        {/* Blueprint Metadata & Export Header */}
        <div className="flex flex-col gap-4 border-b border-[#e2e4e9]/10 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-[#e2e4e9]">
              {blueprint.projectTitle}
            </h3>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#e2e4e9]/60">
              <span className="font-tabular font-medium text-[#e2e4e9]">
                {blueprint.rows.length} ช่วงเวลา
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-tabular">ความยาว {blueprint.totalDurationText}</span>
              <span aria-hidden="true">·</span>
              <span>{blueprint.clipStyle}</span>
              <span aria-hidden="true">·</span>
              <span className="font-tabular">สัดส่วน {blueprint.aspectRatio}</span>
              <span aria-hidden="true">·</span>
              <span className="font-tabular text-emerald-400">
                ซิงค์ตรงเกณฑ์ {syncComplianceCount}/{blueprint.rows.length} แถว
              </span>
            </div>
            <p className="text-xs text-[#e2e4e9]/50">
              BGM: {blueprint.bgmDirection}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyMarkdown}
              className="inline-flex items-center gap-1.5 rounded border border-[#e2e4e9]/15 bg-[#0c0d0f] px-3 py-1.5 text-xs font-medium text-[#e2e4e9] hover:border-[#3b82f6] transition-colors whitespace-nowrap"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>คัดลอกตาราง Markdown</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-1.5 rounded border border-[#e2e4e9]/15 bg-[#0c0d0f] px-3 py-1.5 text-xs font-medium text-[#e2e4e9] hover:border-[#3b82f6] transition-colors whitespace-nowrap"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span>ส่งออก CSV</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadSrt}
              className="inline-flex items-center gap-1.5 rounded bg-[#3b82f6] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#2563eb] transition-colors whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>ดาวน์โหลด .SRT</span>
            </button>
          </div>
        </div>

        {/* Filter, Search & Quick Workflow Toolbar */}
        <div className="flex flex-col gap-3 border-b border-[#e2e4e9]/10 bg-[#0c0d0f]/60 px-5 py-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded border border-[#e2e4e9]/12 bg-[#0c0d0f] p-1 self-start">
              <button
                type="button"
                onClick={() => setRowFilter("all")}
                className={`rounded-sm px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  rowFilter === "all"
                    ? "bg-[#3b82f6] text-white"
                    : "text-[#e2e4e9]/60 hover:text-[#e2e4e9]"
                }`}
              >
                ทั้งหมด ({blueprint.rows.length})
              </button>
              <button
                type="button"
                onClick={() => setRowFilter("entities")}
                className={`rounded-sm px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  rowFilter === "entities"
                    ? "bg-[#3b82f6] text-white"
                    : "text-[#e2e4e9]/60 hover:text-[#e2e4e9]"
                }`}
              >
                ตัวเลข / ชื่อเฉพาะ
              </button>
              <button
                type="button"
                onClick={() => setRowFilter("cuts")}
                className={`rounded-sm px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  rowFilter === "cuts"
                    ? "bg-[#3b82f6] text-white"
                    : "text-[#e2e4e9]/60 hover:text-[#e2e4e9]"
                }`}
              >
                จุด Cut เปลี่ยนภาพ
              </button>
            </div>

            {livePlayingRow && (
              <button
                type="button"
                onClick={() => {
                  setSelectedRowId(livePlayingRow.id);
                  rowRefs.current[livePlayingRow.id]?.scrollIntoView({
                    behavior: "smooth",
                    block: "center",
                  });
                }}
                className="inline-flex items-center gap-1.5 rounded border border-[#3b82f6]/40 bg-[#3b82f6]/10 px-2.5 py-1.5 font-tabular text-[11px] font-medium text-[#93c5fd] hover:bg-[#3b82f6]/20 transition-colors whitespace-nowrap"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#3b82f6]" />
                <span>ไปแถวกำลังเล่น ({livePlayingRow.timecodeRange})</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleInsertRowAfter(selectedRow?.id)}
              className="inline-flex items-center gap-1 rounded border border-[#e2e4e9]/15 bg-[#0c0d0f] px-2.5 py-1.5 text-[11px] font-medium text-[#e2e4e9]/85 hover:border-[#3b82f6] transition-colors whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5 text-[#3b82f6]" />
              <span>เพิ่มช่วงเวลา</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="hidden xl:inline font-tabular text-[11px] text-[#e2e4e9]/45">
              ดับเบิลคลิกแถวเพื่อแก้ไข · Esc ปิดแก้ไข
            </span>
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#e2e4e9]/45" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาคำพูด, ซับไตเติล, B-Roll..."
                className="w-full rounded border border-[#e2e4e9]/15 bg-[#0c0d0f] py-1.5 pl-8 pr-3 text-xs text-[#e2e4e9] placeholder-[#e2e4e9]/35 focus:border-[#3b82f6] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* 4-Column Master Blueprint Table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b-[1.5px] border-[#e2e4e9] bg-[#0c0d0f]/80 font-tabular text-[11px] uppercase tracking-[0.06em] text-[#e2e4e9]/75">
                <th className="w-[17%] px-4 py-3 font-semibold">
                  1. Timecode &amp; ระยะเวลา
                </th>
                <th className="w-[27%] px-4 py-3 font-semibold">
                  2. คำพูด &amp; ซับไตเติล
                </th>
                <th className="w-[26%] px-4 py-3 font-semibold">
                  3. การตัดต่อวิดีโอ (Cut / Pace / กล้อง / SFX)
                </th>
                <th className="w-[30%] px-4 py-3 font-semibold">
                  4. ภาพประกอบ / B-Roll / Graphic &amp; Safe Zone
                </th>
              </tr>
            </thead>
            <tbody
              className="divide-y divide-[#e2e4e9]/10"
              onKeyDown={(e) => {
                const target = e.target as HTMLElement;
                const isInput =
                  target.tagName === "INPUT" || target.tagName === "TEXTAREA";
                if (e.key === "Escape" && editingRowId) {
                  setEditingRowId(null);
                  return;
                }
                if (!isInput && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
                  if (filteredRows.length === 0) return;
                  e.preventDefault();
                  const curIdx = filteredRows.findIndex((r) => r.id === selectedRow?.id);
                  const nextIdx =
                    e.key === "ArrowDown"
                      ? Math.min(filteredRows.length - 1, curIdx + 1)
                      : Math.max(0, curIdx - 1);
                  const nextRow = filteredRows[nextIdx];
                  if (nextRow) {
                    setSelectedRowId(nextRow.id);
                    rowRefs.current[nextRow.id]?.scrollIntoView({
                      behavior: "smooth",
                      block: "nearest",
                    });
                  }
                }
              }}
            >
              {filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-6 py-10 text-center text-sm text-[#e2e4e9]/55"
                  >
                    ไม่พบช่วงเวลาที่ตรงกับคำค้นหาหรือตัวกรองที่เลือก
                  </td>
                </tr>
              ) : (
                filteredRows.map((row, idx) => {
                  const isSelected = row.id === selectedRow?.id;
                  const isEditing = editingRowId === row.id;
                  const syncOk = Math.abs(row.visualSyncOffsetSec) <= 0.5;
                  const isRowLive =
                    isPlayerPlaying &&
                    effectiveTimelineTime >= row.startSec &&
                    effectiveTimelineTime < row.endSec;
                  const subCharCount = row.subtitleText.trim().length;
                  const effectivePrompt =
                    row.imagePromptEn ||
                    `Documentary editorial frame representing: ${row.visualDescription}. Camera: ${row.cameraAngle}, ${row.cameraMotion}. ${blueprint.aspectRatio}.`;
                  const rowFullBrief = [
                    `[${row.timecodeRange}] (${row.durationSec.toFixed(1)}s)`,
                    `ซับไตเติล: ${row.subtitleText}`,
                    `คำพูด: ${row.speechText}`,
                    `ตัดต่อ: ${row.cutType} · ${row.pace} · ${row.cameraAngle} (${row.cameraMotion}) · ${row.transition} · ${row.sfxAndBgm}`,
                    `ภาพประกอบ: ${row.visualDescription}${row.graphicCallout ? ` | กราฟิก: ${row.graphicCallout}` : ""}`,
                    `Safe Zone: ${row.safeZonePlacement}`,
                    `Image Prompt: ${effectivePrompt}`,
                  ].join("\n");

                  return (
                    <tr
                      key={row.id}
                      ref={(el) => {
                        rowRefs.current[row.id] = el;
                      }}
                      tabIndex={0}
                      onClick={() => setSelectedRowId(row.id)}
                      onDoubleClick={() => {
                        setSelectedRowId(row.id);
                        setEditingRowId(row.id);
                      }}
                      className={`group cursor-pointer align-top transition-colors focus:outline-none ${
                        isRowLive
                          ? "bg-emerald-500/[0.08]"
                          : isSelected
                          ? "bg-[#3b82f6]/[0.08]"
                          : "hover:bg-[#e2e4e9]/[0.03]"
                      }`}
                    >
                      {/* Column 1: Timecode & Duration + Quick Workflow Controls */}
                      <td className="px-4 py-4">
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleCopySnippet(
                                `tc-${row.id}`,
                                row.timecodeRange
                              );
                            }}
                            title="คลิกเพื่อคัดลอก Timecode"
                            className="font-tabular inline-flex items-center gap-1.5 text-left text-xs font-semibold text-[#3b82f6] hover:text-[#93c5fd] transition-colors"
                          >
                            <span>
                              {String(idx + 1).padStart(2, "0")} · {row.timecodeRange}
                            </span>
                            {copiedCellKey === `tc-${row.id}` ? (
                              <Check className="h-3 w-3 text-emerald-400 shrink-0" />
                            ) : (
                              <Copy className="h-3 w-3 opacity-0 group-hover:opacity-60 transition-opacity shrink-0" />
                            )}
                          </button>
                          {isRowLive && (
                            <span className="font-tabular text-[10px] font-semibold text-emerald-400 whitespace-nowrap">
                              ● กำลังเล่น
                            </span>
                          )}
                        </div>

                        <div className="font-tabular mt-1 text-[11px] text-[#e2e4e9]/55">
                          ระยะเวลา {row.durationSec.toFixed(1)} วินาที
                        </div>

                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                          {canSeekRowAudio && (
                            <>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedRowId(row.id);
                                  if (isRowLive && isPlayerPlaying && onTogglePlay) {
                                    onTogglePlay();
                                  } else {
                                    onSeekToSec(row.startSec, { autoPlay: true });
                                  }
                                }}
                                className={`inline-flex items-center gap-1 rounded-sm border px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                                  isRowLive
                                    ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                                    : "border-[#e2e4e9]/15 bg-[#0c0d0f] text-[#e2e4e9] hover:border-[#3b82f6]"
                                }`}
                              >
                                {isRowLive ? (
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
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedRowId(row.id);
                                  onSeekToSec(row.startSec, { autoPlay: true });
                                  document
                                    .getElementById("documentary")
                                    ?.scrollIntoView({ behavior: "smooth" });
                                }}
                                className="inline-flex items-center gap-1 rounded-sm border border-[#e2e4e9]/15 bg-[#0c0d0f] px-1.5 py-1 text-[11px] text-[#e2e4e9]/70 hover:border-[#3b82f6] hover:text-[#e2e4e9] transition-colors whitespace-nowrap"
                              >
                                <ArrowUpRight className="h-3 w-3" />
                              </button>
                            </>
                          )}

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedRowId(row.id);
                              setEditingRowId(isEditing ? null : row.id);
                            }}
                            className={`rounded-sm border px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                              isEditing
                                ? "border-[#3b82f6] bg-[#3b82f6] text-white"
                                : "border-[#e2e4e9]/15 bg-[#0c0d0f] text-[#e2e4e9]/80 hover:border-[#3b82f6]"
                            }`}
                          >
                            {isEditing ? "เสร็จสิ้น" : "แก้ไข"}
                          </button>

                          <button
                            type="button"
                            title="คัดลอกข้อมูลทั้งแถว (Timecode + ซับ + ตัดต่อ + ภาพ + Prompt)"
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleCopySnippet(`row-${row.id}`, rowFullBrief);
                            }}
                            className="inline-flex items-center gap-1 rounded-sm border border-[#e2e4e9]/15 bg-[#0c0d0f] px-2 py-1 text-[11px] text-[#e2e4e9]/75 hover:border-[#3b82f6] hover:text-[#e2e4e9] transition-colors whitespace-nowrap"
                          >
                            {copiedCellKey === `row-${row.id}` ? (
                              <>
                                <Check className="h-3 w-3 text-emerald-400" />
                                <span>คัดลอกแล้ว</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                <span>คัดลอกแถว</span>
                              </>
                            )}
                          </button>

                          {onFocusRowInScript && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedRowId(row.id);
                                onFocusRowInScript(row.id);
                                document
                                  .getElementById("script")
                                  ?.scrollIntoView({ behavior: "smooth" });
                              }}
                              className="inline-flex items-center gap-1 rounded-sm border border-[#e2e4e9]/15 bg-[#0c0d0f] px-2 py-1 text-[11px] text-[#93c5fd] hover:border-[#3b82f6] transition-colors whitespace-nowrap"
                            >
                              <Sparkles className="h-3 w-3" />
                              <span>Storyboard</span>
                            </button>
                          )}

                          <button
                            type="button"
                            title="แทรกช่วงเวลาใหม่ต่อจากแถวนี้"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleInsertRowAfter(row.id);
                            }}
                            className="inline-flex items-center gap-1 rounded-sm border border-[#e2e4e9]/15 bg-[#0c0d0f] px-1.5 py-1 text-[11px] text-[#e2e4e9]/70 hover:border-[#3b82f6] hover:text-[#e2e4e9] transition-colors whitespace-nowrap"
                          >
                            <Plus className="h-3 w-3" />
                            <span>แทรก</span>
                          </button>

                          {blueprint.rows.length > 1 && (
                            <button
                              type="button"
                              title="ลบช่วงเวลานี้"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteRow(row.id);
                              }}
                              className="inline-flex items-center rounded-sm border border-rose-500/25 bg-[#0c0d0f] px-1.5 py-1 text-[11px] text-rose-300/80 hover:bg-rose-500/15 hover:text-rose-200 transition-colors"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </td>

                      {/* Column 2: Speech & Subtitles */}
                      <td className="px-4 py-4 space-y-2">
                        {isEditing ? (
                          <div
                            className="space-y-2"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="flex items-center justify-between">
                              <label className="block text-[11px] font-medium text-[#e2e4e9]/60">
                                ซับไตเติล (1 บรรทัดกระชับ)
                              </label>
                              <span
                                className={`font-tabular text-[10px] ${
                                  subCharCount > 45
                                    ? "text-amber-300"
                                    : "text-emerald-400"
                                }`}
                              >
                                {subCharCount} ตัวอักษร
                              </span>
                            </div>
                            <input
                              type="text"
                              value={row.subtitleText}
                              onChange={(e) =>
                                handleUpdateRowField(
                                  row.id,
                                  "subtitleText",
                                  e.target.value
                                )
                              }
                              className="w-full rounded-sm border border-[#e2e4e9]/20 bg-[#0c0d0f] px-2.5 py-1.5 text-xs text-[#e2e4e9] focus:border-[#3b82f6] focus:outline-none"
                            />
                            <label className="block text-[11px] font-medium text-[#e2e4e9]/60">
                              บทพูดเต็ม
                            </label>
                            <textarea
                              rows={2}
                              value={row.speechText}
                              onChange={(e) =>
                                handleUpdateRowField(
                                  row.id,
                                  "speechText",
                                  e.target.value
                                )
                              }
                              className="w-full rounded-sm border border-[#e2e4e9]/20 bg-[#0c0d0f] px-2.5 py-1.5 text-xs text-[#e2e4e9] focus:border-[#3b82f6] focus:outline-none"
                            />
                            <label className="block text-[11px] font-medium text-[#e2e4e9]/60">
                              คำสำคัญ / ตัวเลขที่เน้น (คั่นด้วย ,)
                            </label>
                            <input
                              type="text"
                              defaultValue={row.emphasizedKeywords.join(", ")}
                              onBlur={(e) =>
                                handleUpdateKeywords(row.id, e.target.value)
                              }
                              placeholder="เช่น 2569, รัฐสภา, 20%"
                              className="w-full rounded-sm border border-[#e2e4e9]/20 bg-[#0c0d0f] px-2.5 py-1.5 text-xs text-[#e2e4e9] focus:border-[#3b82f6] focus:outline-none"
                            />
                          </div>
                        ) : (
                          <>
                            <div className="rounded-sm border border-[#e2e4e9]/12 bg-[#0c0d0f] px-2.5 py-2">
                              <div className="text-[13px] font-medium leading-snug text-[#e2e4e9]">
                                {highlightKeywords(
                                  row.subtitleText,
                                  row.emphasizedKeywords
                                )}
                              </div>
                              <div className="mt-1.5 flex items-center justify-between gap-2 border-t border-[#e2e4e9]/8 pt-1.5 text-[10px]">
                                <span
                                  className={`font-tabular ${
                                    subCharCount > 45
                                      ? "text-amber-300"
                                      : "text-[#e2e4e9]/45"
                                  }`}
                                >
                                  {subCharCount} ตัวอักษร{" "}
                                  {subCharCount > 45 ? "· ยาวเกิน 1 บรรทัด" : "· กระชับ"}
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    void handleCopySnippet(
                                      `sub-${row.id}`,
                                      row.subtitleText
                                    );
                                  }}
                                  className="inline-flex items-center gap-1 text-[#e2e4e9]/60 hover:text-[#3b82f6] transition-colors whitespace-nowrap"
                                >
                                  {copiedCellKey === `sub-${row.id}` ? (
                                    <>
                                      <Check className="h-3 w-3 text-emerald-400" />
                                      <span className="text-emerald-400">คัดลอกซับแล้ว</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="h-3 w-3" />
                                      <span>คัดลอกซับ</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>
                            <p className="leading-relaxed text-[#e2e4e9]/70">
                              คำพูด: {row.speechText}
                            </p>
                            {row.hasNumberOrEntity && row.emphasizedKeywords.length > 0 && (
                              <div className="text-[11px] font-medium text-[#93c5fd]">
                                เน้นตัวเลข/ชื่อเฉพาะพร้อมกราฟิก:{" "}
                                {row.emphasizedKeywords.join(" · ")}
                              </div>
                            )}
                          </>
                        )}
                      </td>

                      {/* Column 3: Video Editing (Editable + Quick Copy) */}
                      <td className="px-4 py-4 space-y-1.5 text-[#e2e4e9]/80">
                        {isEditing ? (
                          <div
                            className="space-y-2"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="grid grid-cols-2 gap-1.5">
                              <div>
                                <label className="block text-[10px] font-medium text-[#e2e4e9]/55 mb-0.5">
                                  จังหวะ Cut
                                </label>
                                <input
                                  type="text"
                                  value={row.cutType}
                                  onChange={(e) =>
                                    handleUpdateRowField(
                                      row.id,
                                      "cutType",
                                      e.target.value
                                    )
                                  }
                                  className="w-full rounded-sm border border-[#e2e4e9]/20 bg-[#0c0d0f] px-2 py-1 text-xs text-[#e2e4e9] focus:border-[#3b82f6] focus:outline-none"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-medium text-[#e2e4e9]/55 mb-0.5">
                                  Pace
                                </label>
                                <input
                                  type="text"
                                  value={row.pace}
                                  onChange={(e) =>
                                    handleUpdateRowField(
                                      row.id,
                                      "pace",
                                      e.target.value
                                    )
                                  }
                                  className="w-full rounded-sm border border-[#e2e4e9]/20 bg-[#0c0d0f] px-2 py-1 text-xs text-[#e2e4e9] focus:border-[#3b82f6] focus:outline-none"
                                />
                              </div>
                            </div>
                            <div className="grid grid-cols-2 gap-1.5">
                              <div>
                                <label className="block text-[10px] font-medium text-[#e2e4e9]/55 mb-0.5">
                                  มุมกล้อง
                                </label>
                                <input
                                  type="text"
                                  value={row.cameraAngle}
                                  onChange={(e) =>
                                    handleUpdateRowField(
                                      row.id,
                                      "cameraAngle",
                                      e.target.value
                                    )
                                  }
                                  className="w-full rounded-sm border border-[#e2e4e9]/20 bg-[#0c0d0f] px-2 py-1 text-xs text-[#e2e4e9] focus:border-[#3b82f6] focus:outline-none"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-medium text-[#e2e4e9]/55 mb-0.5">
                                  การเคลื่อนกล้อง
                                </label>
                                <input
                                  type="text"
                                  value={row.cameraMotion}
                                  onChange={(e) =>
                                    handleUpdateRowField(
                                      row.id,
                                      "cameraMotion",
                                      e.target.value
                                    )
                                  }
                                  className="w-full rounded-sm border border-[#e2e4e9]/20 bg-[#0c0d0f] px-2 py-1 text-xs text-[#e2e4e9] focus:border-[#3b82f6] focus:outline-none"
                                />
                              </div>
                            </div>
                            <div>
                              <label className="block text-[10px] font-medium text-[#e2e4e9]/55 mb-0.5">
                                Transition
                              </label>
                              <input
                                type="text"
                                value={row.transition}
                                onChange={(e) =>
                                  handleUpdateRowField(
                                    row.id,
                                    "transition",
                                    e.target.value
                                  )
                                }
                                className="w-full rounded-sm border border-[#e2e4e9]/20 bg-[#0c0d0f] px-2 py-1 text-xs text-[#e2e4e9] focus:border-[#3b82f6] focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] font-medium text-[#e2e4e9]/55 mb-0.5">
                                SFX / BGM
                              </label>
                              <input
                                type="text"
                                value={row.sfxAndBgm}
                                onChange={(e) =>
                                  handleUpdateRowField(
                                    row.id,
                                    "sfxAndBgm",
                                    e.target.value
                                  )
                                }
                                className="w-full rounded-sm border border-[#e2e4e9]/20 bg-[#0c0d0f] px-2 py-1 text-xs text-[#e2e4e9] focus:border-[#3b82f6] focus:outline-none"
                              />
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-start justify-between gap-2">
                              <div className="font-semibold text-[#e2e4e9]">
                                {row.cutType} · {row.pace}
                              </div>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void handleCopySnippet(
                                    `edit-${row.id}`,
                                    `${row.timecodeRange} | ${row.cutType} (${row.pace}) | ${row.cameraAngle} · ${row.cameraMotion} | ${row.transition} | ${row.sfxAndBgm}`
                                  );
                                }}
                                title="คัดลอกโน้ตตัดต่อสำหรับ Marker"
                                className="inline-flex items-center gap-1 text-[10px] text-[#e2e4e9]/45 hover:text-[#3b82f6] transition-colors whitespace-nowrap shrink-0"
                              >
                                {copiedCellKey === `edit-${row.id}` ? (
                                  <Check className="h-3 w-3 text-emerald-400" />
                                ) : (
                                  <Copy className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                                )}
                              </button>
                            </div>
                            <div>
                              <span className="text-[#e2e4e9]/50">มุมกล้อง:</span>{" "}
                              {row.cameraAngle} ({row.cameraMotion})
                            </div>
                            <div>
                              <span className="text-[#e2e4e9]/50">Transition:</span>{" "}
                              {row.transition}
                            </div>
                            <div>
                              <span className="text-[#e2e4e9]/50">SFX / BGM:</span>{" "}
                              {row.sfxAndBgm}
                            </div>
                          </>
                        )}
                      </td>

                      {/* Column 4: Visuals / B-Roll / Graphic & Safe Zone + Image Prompt */}
                      <td className="px-4 py-4 space-y-2 text-[#e2e4e9]/80">
                        {isEditing ? (
                          <div
                            className="space-y-2"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <label className="block text-[10px] font-medium text-[#e2e4e9]/60">
                              ภาพประกอบ / B-Roll
                            </label>
                            <textarea
                              rows={2}
                              value={row.visualDescription}
                              onChange={(e) =>
                                handleUpdateRowField(
                                  row.id,
                                  "visualDescription",
                                  e.target.value
                                )
                              }
                              className="w-full rounded-sm border border-[#e2e4e9]/20 bg-[#0c0d0f] px-2.5 py-1.5 text-xs text-[#e2e4e9] focus:border-[#3b82f6] focus:outline-none"
                            />
                            <label className="block text-[10px] font-medium text-[#e2e4e9]/60">
                              กราฟิก / Callout (ถ้ามี)
                            </label>
                            <input
                              type="text"
                              value={row.graphicCallout}
                              onChange={(e) =>
                                handleUpdateRowField(
                                  row.id,
                                  "graphicCallout",
                                  e.target.value
                                )
                              }
                              placeholder="เช่น ปี 2569 · 3 สถาบันหลัก"
                              className="w-full rounded-sm border border-[#e2e4e9]/20 bg-[#0c0d0f] px-2.5 py-1 text-xs text-[#e2e4e9] focus:border-[#3b82f6] focus:outline-none"
                            />
                            <label className="block text-[10px] font-medium text-[#e2e4e9]/60">
                              ตำแหน่ง Safe Zone
                            </label>
                            <input
                              type="text"
                              value={row.safeZonePlacement}
                              onChange={(e) =>
                                handleUpdateRowField(
                                  row.id,
                                  "safeZonePlacement",
                                  e.target.value
                                )
                              }
                              className="w-full rounded-sm border border-[#e2e4e9]/20 bg-[#0c0d0f] px-2.5 py-1 text-xs text-[#e2e4e9] focus:border-[#3b82f6] focus:outline-none"
                            />
                            <div>
                              <div className="flex items-center justify-between text-[10px] font-medium text-[#e2e4e9]/60 mb-0.5">
                                <span>ปรับ Sync Offset (ไม่เกิน ±0.50s)</span>
                                <span className="font-tabular text-emerald-400">
                                  {row.visualSyncOffsetSec >= 0 ? "+" : ""}
                                  {row.visualSyncOffsetSec.toFixed(2)}s
                                </span>
                              </div>
                              <input
                                type="range"
                                min={-0.5}
                                max={0.5}
                                step={0.05}
                                value={row.visualSyncOffsetSec}
                                onChange={(e) =>
                                  handleUpdateSyncOffset(
                                    row.id,
                                    Number(e.target.value)
                                  )
                                }
                                className="w-full accent-[#3b82f6]"
                              />
                            </div>
                            <label className="block text-[10px] font-medium text-[#e2e4e9]/60">
                              Image Prompt (EN)
                            </label>
                            <textarea
                              rows={2}
                              value={effectivePrompt}
                              onChange={(e) =>
                                handleUpdateRowField(
                                  row.id,
                                  "imagePromptEn",
                                  e.target.value
                                )
                              }
                              className="w-full rounded-sm border border-[#e2e4e9]/20 bg-[#0c0d0f] px-2.5 py-1.5 text-xs text-[#e2e4e9] focus:border-[#3b82f6] focus:outline-none"
                            />
                          </div>
                        ) : (
                          <>
                            <div className="flex items-start gap-1.5">
                              <Film className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#3b82f6]" />
                              <span className="font-medium text-[#e2e4e9] leading-relaxed">
                                {row.visualDescription}
                              </span>
                            </div>
                            {row.graphicCallout && (
                              <div className="rounded-sm border border-[#e2e4e9]/15 bg-[#0c0d0f] px-2 py-1 text-[11px] font-medium text-[#93c5fd]">
                                กราฟิกขึ้นพร้อมคำพูด: {row.graphicCallout}
                              </div>
                            )}
                            <div className="text-[11px] text-[#e2e4e9]/60">
                              <span className="font-medium text-[#e2e4e9]/85">
                                Safe Zone:
                              </span>{" "}
                              {row.safeZonePlacement}
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                              <span
                                className={`font-tabular text-[11px] font-medium ${
                                  syncOk ? "text-emerald-400" : "text-rose-400"
                                }`}
                              >
                                Sync:{" "}
                                {row.visualSyncOffsetSec >= 0 ? "+" : ""}
                                {row.visualSyncOffsetSec.toFixed(2)}s{" "}
                                {syncOk ? "· ตรงจังหวะ" : "· เกิน 0.5s"}
                              </span>

                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    void handleCopySnippet(
                                      `prompt-${row.id}`,
                                      effectivePrompt
                                    );
                                  }}
                                  className="inline-flex items-center gap-1 rounded-sm border border-[#e2e4e9]/15 bg-[#0c0d0f] px-2 py-0.5 text-[10px] font-medium text-[#e2e4e9]/80 hover:border-[#3b82f6] transition-colors whitespace-nowrap"
                                >
                                  {copiedCellKey === `prompt-${row.id}` ? (
                                    <>
                                      <Check className="h-3 w-3 text-emerald-400" />
                                      <span className="text-emerald-400">คัดลอก Prompt แล้ว</span>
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
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
