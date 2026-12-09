import { useCallback, useState } from "react";
import { AspectRatio } from "./data/documentaryScript";
import { DocumentaryPlayer } from "./components/DocumentaryPlayer";
import { StoryboardAndScript } from "./components/StoryboardAndScript";
import { TimelineBlueprintStudio } from "./components/TimelineBlueprintStudio";
import { SceneMediaAssignment } from "./utils/canvasDocumentaryRenderer";
import { DEFAULT_BLUEPRINT_2129 } from "./data/blueprint2129";
import { DEFAULT_BLUEPRINT_0150, TimelineBlueprint } from "./data/timelineBlueprint";
import { FLAGSHIP_CUE_IMAGES } from "./data/cueStoryboard";

export default function App() {
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("16:9");

  const [sceneMedia] = useState<
    Record<string, SceneMediaAssignment>
  >(() => {
    const initial: Record<string, SceneMediaAssignment> = {};
    if (typeof window !== "undefined") {
      let currentImages = {
        "scene-1": "/assets/aistudio/1_df113e9c.png",
        "scene-2": "/assets/aistudio/2_73d7cda0.png",
        "scene-3": "/assets/aistudio/3_2d9b0f6b.png",
      };
      try {
        const savedImg = localStorage.getItem("siam_civic_scene_images");
        if (savedImg) currentImages = JSON.parse(savedImg);
      } catch {}

      Object.entries(currentImages).forEach(([sceneId, url]) => {
        const p = new Image();
        p.src = url;
        initial[sceneId] = {
          kind: "image",
          url,
          element: p,
          label: url.split("/").pop() || "custom-image",
        };
      });
    }
    return initial;
  });

  const [cueMedia, setCueMedia] = useState<
    Record<string, SceneMediaAssignment>
  >(() => {
    const initial: Record<string, SceneMediaAssignment> = {};
    if (typeof window !== "undefined") {
      const merged: Record<string, { url: string; label: string }> = {
        ...FLAGSHIP_CUE_IMAGES,
      };
      try {
        const saved = localStorage.getItem("siam_civic_cue_images");
        if (saved) {
          const parsed = JSON.parse(saved) as Record<string, string>;
          Object.entries(parsed).forEach(([cueId, url]) => {
            merged[cueId] = { url, label: url.split("/").pop() || cueId };
          });
        }
      } catch {}

      Object.entries(merged).forEach(([cueId, info]) => {
        const img = new Image();
        img.src = info.url;
        initial[cueId] = {
          kind: "image",
          url: info.url,
          element: img,
          label: info.label,
        };
      });
    }
    return initial;
  });

  const [seekRequestSec, setSeekRequestSec] = useState<number | null>(null);
  const [seekModeRequest, setSeekModeRequest] = useState<"01:50" | "21:29" | null>(
    null
  );
  const [seekAutoPlayRequest, setSeekAutoPlayRequest] = useState(false);
  const [playToggleNonce, setPlayToggleNonce] = useState(0);
  const [playbackTimeSec, setPlaybackTimeSec] = useState(0);
  const [activeMode, setActiveMode] = useState<"01:50" | "21:29">("21:29");
  const [playbackMode, setPlaybackMode] = useState<"01:50" | "21:29">("21:29");
  const [isPlayerPlaying, setIsPlayerPlaying] = useState(false);
  const [externalBlueprintFocusRequest, setExternalBlueprintFocusRequest] =
    useState<{ rowId: string; nonce: number } | null>(null);
  const [exportTriggerCounter, setExportTriggerCounter] = useState(0);
  const [activeBlueprint, setActiveBlueprint] = useState<TimelineBlueprint>(DEFAULT_BLUEPRINT_2129);

  const handleUploadCuePhoto = useCallback((cueId: string, file: File) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.src = url;
    img.onload = () => {
      setCueMedia((prev) => ({
        ...prev,
        [cueId]: {
          kind: "image",
          url,
          element: img,
          label: file.name,
        },
      }));
    };
  }, []);

  const handleResetCueMedia = useCallback((cueId: string) => {
    const defaultCue = FLAGSHIP_CUE_IMAGES[cueId];
    if (defaultCue) {
      const img = new Image();
      img.src = defaultCue.url;
      setCueMedia((prev) => ({
        ...prev,
        [cueId]: {
          kind: "image",
          url: defaultCue.url,
          element: img,
          label: defaultCue.label,
        },
      }));
    } else {
      setCueMedia((prev) => {
        const next = { ...prev };
        delete next[cueId];
        return next;
      });
    }
  }, []);

  const handleSeekRequest = useCallback(
    (
      sec: number,
      mode?: "01:50" | "21:29",
      options?: { autoPlay?: boolean }
    ) => {
      setSeekModeRequest(mode || null);
      setSeekAutoPlayRequest(Boolean(options?.autoPlay));
      setSeekRequestSec(sec);
    },
    []
  );

  const handleSeekHandled = useCallback(() => {
    setSeekRequestSec(null);
    setSeekModeRequest(null);
    setSeekAutoPlayRequest(false);
  }, []);

  const handleTogglePlay = useCallback(() => {
    setPlayToggleNonce((n) => n + 1);
  }, []);

  const handleFocusRowInScript = useCallback((rowId: string) => {
    setExternalBlueprintFocusRequest({ rowId, nonce: Date.now() });
  }, []);

  const handlePreviewModeChange = useCallback(
    (mode: "01:50" | "21:29") => {
      setActiveMode(mode);
      setPlaybackMode(mode);
      setActiveBlueprint(
        mode === "01:50" ? DEFAULT_BLUEPRINT_0150 : DEFAULT_BLUEPRINT_2129
      );
    },
    []
  );

  const handlePlaybackProgress = useCallback(
    (sec: number, mode: "01:50" | "21:29", playing: boolean) => {
      setPlaybackTimeSec((prev) => (Math.abs(prev - sec) < 0.05 ? prev : sec));
      setPlaybackMode((prev) => (prev === mode ? prev : mode));
      setActiveMode((prev) => (prev === mode ? prev : mode));
      setIsPlayerPlaying((prev) => (prev === playing ? prev : playing));
    },
    []
  );

  return (
    <div className="bg-tech-grid min-h-screen text-[#e2e4e9]">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b-[1.5px] border-[#e2e4e9] bg-[#0c0d0f]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-8 px-6">
          <a
            href="#documentary"
            className="font-display-tech text-base sm:text-lg font-extrabold uppercase tracking-tight text-[#e2e4e9] whitespace-nowrap shrink-0"
          >
            Siam Civic Studio
          </a>

          <nav className="hidden md:flex items-center gap-6 font-tabular text-[11px] uppercase tracking-[0.12em] text-[#e2e4e9]/55">
            <a
              href="#documentary"
              className="hover:text-[#e2e4e9] transition-colors whitespace-nowrap shrink-0"
            >
              Documentary
            </a>
            <a
              href="#script"
              className="hover:text-[#e2e4e9] transition-colors whitespace-nowrap shrink-0"
            >
              Storyboard & Script
            </a>
            <a
              href="#blueprint"
              className="hover:text-[#e2e4e9] transition-colors whitespace-nowrap shrink-0"
            >
              Blueprint
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => {
                document
                  .getElementById("documentary")
                  ?.scrollIntoView({ behavior: "smooth" });
                setExportTriggerCounter((c) => c + 1);
              }}
              className="rounded bg-[#3b82f6] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2563eb] transition-colors whitespace-nowrap shrink-0"
            >
              Export Video
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1600px] lg:grid lg:grid-cols-[248px_1fr]">
        {/* Left Sidebar: Timeline Master Chapter Index */}
        <aside className="hidden lg:flex lg:flex-col lg:sticky lg:top-14 lg:h-[calc(100vh-3.5rem)] border-r border-[#e2e4e9]/10 bg-[#16181d]/60 p-4 overflow-y-auto">
          <div className="mb-5">
            <span className="font-tabular block text-[10px] uppercase tracking-[0.15em] text-[#e2e4e9]/45 mb-2.5">
              Workspace Modules
            </span>
            <div className="space-y-1 text-xs">
              {[
                { href: "#documentary", label: "01. Canvas Preview" },
                { href: "#script", label: "02. Storyboard & Script" },
                { href: "#blueprint", label: "03. Master Blueprint" },
              ].map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="block rounded border border-transparent px-2.5 py-1.5 font-tabular text-[11px] text-[#e2e4e9]/70 hover:border-[#e2e4e9]/15 hover:bg-[#16181d] hover:text-[#e2e4e9] transition-colors"
                >
                  {item.label}
                </a>
              ))}
            </div>
          </div>

          <div className="border-t border-[#e2e4e9]/10 pt-4 flex-1 min-h-0 flex flex-col">
            <div className="flex items-center justify-between mb-2.5">
              <span className="font-tabular text-[10px] uppercase tracking-[0.15em] text-[#e2e4e9]/45">
                Timeline Master
              </span>
              <span className="font-tabular text-[10px] text-[#3b82f6]">
                {activeBlueprint.rows.length} Cues
              </span>
            </div>

            <div className="space-y-1.5 overflow-y-auto pr-1">
              {activeBlueprint.rows.map((row, idx) => (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => {
                    handleSeekRequest(row.startSec, activeMode);
                    document
                      .getElementById("documentary")
                      ?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="w-full text-left rounded border border-[#e2e4e9]/10 bg-[#16181d] p-2.5 hover:border-[#3b82f6] hover:bg-[#3b82f6]/10 transition-colors"
                >
                  <div className="font-tabular text-[10px] text-[#e2e4e9]/50 mb-1">
                    {String(idx + 1).padStart(2, "0")} · {row.timecodeRange}
                  </div>
                  <div className="text-xs font-medium text-[#e2e4e9] line-clamp-2 leading-snug">
                    {row.subtitleText}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Main Workspace */}
        <div className="min-w-0 flex flex-col">
          <main className="mx-auto w-full max-w-[1280px] flex-1 px-5 sm:px-8">
            <DocumentaryPlayer
              aspectRatio={aspectRatio}
              onAspectRatioChange={setAspectRatio}
              sceneMedia={sceneMedia}
              cueMedia={cueMedia}
              seekRequestSec={seekRequestSec}
              seekModeRequest={seekModeRequest}
              seekAutoPlayRequest={seekAutoPlayRequest}
              playToggleNonce={playToggleNonce}
              onSeekHandled={handleSeekHandled}
              onPlaybackProgress={handlePlaybackProgress}
              onPreviewModeChange={handlePreviewModeChange}
              exportTriggerCounter={exportTriggerCounter}
              activeBlueprint={activeBlueprint}
            />

            <StoryboardAndScript
              activeMode={activeMode}
              cueMedia={cueMedia}
              onUploadCuePhoto={handleUploadCuePhoto}
              onResetCueMedia={handleResetCueMedia}
              onSeekToSec={handleSeekRequest}
              onTogglePlay={handleTogglePlay}
              isPlayerPlaying={isPlayerPlaying}
              externalBlueprintFocusRequest={externalBlueprintFocusRequest}
              activeBlueprint={activeBlueprint}
              aspectRatio={aspectRatio}
              playbackTimeSec={playbackTimeSec}
              playbackMode={playbackMode}
            />

            <TimelineBlueprintStudio
              activeMode={activeMode}
              onSeekToSec={(sec, options) =>
                handleSeekRequest(sec, activeMode, options)
              }
              onTogglePlay={handleTogglePlay}
              playbackTimeSec={playbackTimeSec}
              playbackMode={playbackMode}
              isPlayerPlaying={isPlayerPlaying}
              onFocusRowInScript={handleFocusRowInScript}
              onBlueprintChange={setActiveBlueprint}
            />
          </main>

          <footer className="border-t border-[#e2e4e9]/10 bg-[#0c0d0f] py-6 px-5 sm:px-8">
            <div className="mx-auto flex max-w-[1280px] flex-col gap-2 text-xs text-[#e2e4e9]/55 sm:flex-row sm:items-center sm:justify-between">
              <span className="font-tabular">
                Siam Civic Studio · Thai Political Institutions Analysis (2569)
              </span>
              <div className="font-tabular flex flex-wrap items-center gap-x-2 gap-y-1 text-right">
                <span>
                  Active Blueprint {activeBlueprint.totalDurationText} ·{" "}
                  {activeBlueprint.rows.length} Cues
                </span>
              </div>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
