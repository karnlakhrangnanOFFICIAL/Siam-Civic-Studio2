import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Captions,
  Download,
  FileAudio,
  Film,
  Pause,
  Play,
  RotateCcw,
  Square,
} from "lucide-react";
import {
  AspectRatio,
  CAPTION_CUES,
  CaptionCue,
  DOCUMENTARY_SCENES,
  DOCUMENTARY_TITLE,
  DocumentaryScene,
  NARRATION_START_SEC,
  TOTAL_DURATION_SEC,
  formatTimecode,
} from "../data/documentaryScript";
import {
  CHAPTER_2129_TRACKS,
  ChapterAudioTrack,
  ExtendedDocumentaryScene,
  build2129ScenesAndCues,
} from "../data/blueprint-2129";
import { DEFAULT_BLUEPRINT_2129 } from "../data/blueprint2129";
import { TimelineBlueprint } from "../data/timelineBlueprint";
import {
  SceneMediaAssignment,
  renderDocumentaryFrame,
} from "../utils/canvasDocumentaryRenderer";
import {
  LoadedWavAudio,
  buildSrtContent,
  checkAudioAssetExists,
  loadChapterWavAudio,
  loadDocumentaryAudio,
} from "../utils/wavAudio";

interface DocumentaryPlayerProps {
  aspectRatio: AspectRatio;
  onAspectRatioChange: (ratio: AspectRatio) => void;
  sceneMedia: Record<string, SceneMediaAssignment>;
  cueMedia?: Record<string, SceneMediaAssignment>;
  seekRequestSec: number | null;
  seekModeRequest?: "01:50" | "21:29" | null;
  seekAutoPlayRequest?: boolean;
  playToggleNonce?: number;
  onSeekHandled: () => void;
  onPlaybackProgress?: (sec: number, mode: "01:50" | "21:29", isPlaying: boolean) => void;
  exportTriggerCounter: number;
  activeBlueprint?: TimelineBlueprint;
  onPreviewModeChange?: (mode: "01:50" | "21:29") => void;
}

export const DocumentaryPlayer: React.FC<DocumentaryPlayerProps> = ({
  aspectRatio,
  onAspectRatioChange,
  sceneMedia,
  cueMedia,
  seekRequestSec,
  seekModeRequest,
  seekAutoPlayRequest,
  playToggleNonce,
  onSeekHandled,
  onPlaybackProgress,
  exportTriggerCounter,
  activeBlueprint,
  onPreviewModeChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const loadedAudioRef = useRef<LoadedWavAudio | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const chapterAudioCacheRef = useRef<Record<string, LoadedWavAudio | null>>({});
  const chapterCacheOrderRef = useRef<string[]>([]);
  const activeChapterTrackIdRef = useRef<string | null>(null);
  const audioPlaybackGenRef = useRef<number>(0);

  const isPlayingRef = useRef(false);
  const currentTimeRef = useRef(0);
  const lastRafTsRef = useRef<number | null>(null);
  const lastUiSyncPerfRef = useRef<number>(0);
  const playbackAnchorCtxTimeRef = useRef<number | null>(null);
  const playbackAnchorTimelineRef = useRef<number>(0);
  const rafIdRef = useRef<number | null>(null);

  // Export state refs
  const isExportingRef = useRef(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const exportCancelRef = useRef(false);

  const [previewMode, setPreviewMode] = useState<"01:50" | "21:29">("21:29");
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [showSubtitles, setShowSubtitles] = useState(true);
  const [subtitleOffsetSec, setSubtitleOffsetSec] = useState(0);
  const [audioReady, setAudioReady] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [audioDuration, setAudioDuration] = useState<number>(100.5);

  // 28-chapter WAV track availability (preloaded automatically from public/assets/aistudio/)
  const [availableChapters, setAvailableChapters] = useState<Record<string, boolean>>({});
  const [activeAudioSourceLabel, setActiveAudioSourceLabel] = useState<string>("WAV · 24 kHz");

  const [isExporting, setIsExporting] = useState(false);
  const [exportProgressSec, setExportProgressSec] = useState(0);
  const [exportedVideoUrl, setExportedVideoUrl] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const width = aspectRatio === "16:9" ? 1280 : 720;
  const height = aspectRatio === "16:9" ? 720 : 1280;

  const effectiveBlueprint = activeBlueprint || DEFAULT_BLUEPRINT_2129;

  const built2129 = useMemo(
    () => build2129ScenesAndCues(effectiveBlueprint),
    [effectiveBlueprint]
  );

  const activeDurationSec =
    previewMode === "21:29" ? built2129.totalDurationSec : TOTAL_DURATION_SEC;

  const activeScenes: ExtendedDocumentaryScene[] = useMemo(
    () => (previewMode === "21:29" ? built2129.scenes : DOCUMENTARY_SCENES),
    [previewMode, built2129.scenes]
  );

  const activeCues: CaptionCue[] = useMemo(
    () => (previewMode === "21:29" ? built2129.cues : CAPTION_CUES),
    [previewMode, built2129.cues]
  );

  const activeBlueprintRow = useMemo(() => {
    if (previewMode !== "21:29") return null;
    return (
      effectiveBlueprint.rows.find(
        (r) => currentTime >= r.startSec && currentTime < r.endSec
      ) || null
    );
  }, [previewMode, effectiveBlueprint.rows, currentTime]);

  const previewModeRef = useRef(previewMode);
  previewModeRef.current = previewMode;
  const activeDurationSecRef = useRef(activeDurationSec);
  activeDurationSecRef.current = activeDurationSec;
  const activeScenesRef = useRef(activeScenes);
  activeScenesRef.current = activeScenes;
  const activeCuesRef = useRef(activeCues);
  activeCuesRef.current = activeCues;
  const effectiveBlueprintRef = useRef(effectiveBlueprint);
  effectiveBlueprintRef.current = effectiveBlueprint;

  const blueprintCueMediaRef = useRef<Record<string, SceneMediaAssignment>>({});
  const drawFrameRef = useRef<((sec: number) => void) | null>(null);
  useEffect(() => {
    if (!effectiveBlueprint || !effectiveBlueprint.rows) return;
    effectiveBlueprint.rows.forEach((row) => {
      if (row.defaultImageUrl && !blueprintCueMediaRef.current[row.id]) {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
          blueprintCueMediaRef.current[row.id] = {
            kind: "image",
            url: row.defaultImageUrl!,
            element: img,
            label: row.visualDescription || row.id,
          };
          if (!isPlayingRef.current) {
            drawFrameRef.current?.(currentTimeRef.current);
          }
        };
        img.src = row.defaultImageUrl;
      }
    });
  }, [effectiveBlueprint]);
  const onSeekHandledRef = useRef(onSeekHandled);
  onSeekHandledRef.current = onSeekHandled;
  const onPlaybackProgressRef = useRef(onPlaybackProgress);
  onPlaybackProgressRef.current = onPlaybackProgress;
  const onPreviewModeChangeRef = useRef(onPreviewModeChange);
  onPreviewModeChangeRef.current = onPreviewModeChange;
  const built2129Ref = useRef(built2129);
  built2129Ref.current = built2129;
  const lastReportedProgressRef = useRef<string>("");

  const getOrCreateAudioContext = useCallback(async (): Promise<AudioContext> => {
    const AudioContextCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const ctx = audioCtxRef.current ?? new AudioContextCtor();
    audioCtxRef.current = ctx;
    if (ctx.state === "suspended") {
      await ctx.resume();
    }
    return ctx;
  }, []);

  const ensureAudioLoaded = useCallback(async (): Promise<LoadedWavAudio> => {
    if (loadedAudioRef.current && audioCtxRef.current) {
      if (audioCtxRef.current.state === "suspended") {
        await audioCtxRef.current.resume();
      }
      return loadedAudioRef.current;
    }

    const ctx = await getOrCreateAudioContext();
    const loaded = await loadDocumentaryAudio(ctx);
    loadedAudioRef.current = loaded;
    setAudioDuration(loaded.durationSec);
    setAudioReady(true);
    return loaded;
  }, [getOrCreateAudioContext]);

  // Preload 01:50 narration audio & probe 28-chapter WAV assets in background
  useEffect(() => {
    let active = true;
    const preload = async () => {
      try {
        const AudioContextCtor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioContextCtor();
        }
        const loaded = await loadDocumentaryAudio(audioCtxRef.current);
        if (!active) return;
        loadedAudioRef.current = loaded;
        setAudioDuration(loaded.durationSec);
        setAudioReady(true);
      } catch (err) {
        if (!active) return;
        setAudioError(
          err instanceof Error ? err.message : "ไม่สามารถโหลดไฟล์เสียงได้"
        );
      }
    };
    void preload();

    const probeChapters = async () => {
      const results = await Promise.all(
        CHAPTER_2129_TRACKS.map(async (track) => {
          const exists = await checkAudioAssetExists(track.audioPath);
          return [track.id, exists] as const;
        })
      );
      if (!active) return;
      const map: Record<string, boolean> = {};
      results.forEach(([id, exists]) => {
        map[id] = exists;
      });
      setAvailableChapters(map);
    };
    void probeChapters();

    return () => {
      active = false;
    };
  }, []);

  const stopAudioSource = useCallback(() => {
    audioPlaybackGenRef.current += 1;
    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.stop();
        sourceNodeRef.current.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
      sourceNodeRef.current = null;
    }
    activeChapterTrackIdRef.current = null;
  }, []);

  const syncSceneVideos = useCallback(
    (timeSec: number, playing: boolean) => {
      const scenes = activeScenesRef.current;
      const scene =
        scenes.find((s) => timeSec >= s.startSec && timeSec < s.endSec) ||
        scenes[scenes.length - 1];

      const effectiveSceneMediaKey =
        sceneMedia[scene.id]
          ? scene.id
          : scene.fallbackSceneId && sceneMedia[scene.fallbackSceneId]
          ? scene.fallbackSceneId
          : scene.id;

      Object.entries(sceneMedia).forEach(([sceneId, media]) => {
        if (media.kind !== "video") return;
        const vid = media.element;
        if (sceneId === effectiveSceneMediaKey) {
          if (playing) {
            if (vid.paused) {
              vid.play().catch(() => {});
            }
          } else {
            if (!vid.paused) {
              vid.pause();
            }
            if (vid.duration && Number.isFinite(vid.duration)) {
              const target = (timeSec - scene.startSec) % vid.duration;
              if (Math.abs(vid.currentTime - target) > 0.25) {
                vid.currentTime = Math.max(0, target);
              }
            }
          }
        } else if (!vid.paused) {
          vid.pause();
        }
      });
    },
    [sceneMedia]
  );

  const loadChapterTrack = useCallback(
    async (track: ChapterAudioTrack): Promise<LoadedWavAudio | null> => {
      const cacheKey = track.id;
      if (cacheKey in chapterAudioCacheRef.current) {
        return chapterAudioCacheRef.current[cacheKey];
      }
      const ctx = await getOrCreateAudioContext();
      const loaded = await loadChapterWavAudio(ctx, track.audioPath);
      if (loaded) {
        chapterAudioCacheRef.current[cacheKey] = loaded;
        chapterCacheOrderRef.current = [
          ...chapterCacheOrderRef.current.filter((k) => k !== cacheKey),
          cacheKey,
        ];
        while (chapterCacheOrderRef.current.length > 6) {
          const oldest = chapterCacheOrderRef.current.shift();
          if (oldest) {
            const evicted = chapterAudioCacheRef.current[oldest];
            if (evicted?.repairedBlobUrl) {
              URL.revokeObjectURL(evicted.repairedBlobUrl);
            }
            delete chapterAudioCacheRef.current[oldest];
          }
        }
      }
      return loaded;
    },
    [getOrCreateAudioContext]
  );

  const startAudioAtTimeline = useCallback(
    async (
      timelineSec: number,
      destNode?: MediaStreamAudioDestinationNode
    ): Promise<{ anchorCtxTime: number | null; useWallClock: boolean }> => {
      stopAudioSource();
      const myGen = audioPlaybackGenRef.current;

      if (previewModeRef.current === "01:50") {
        const ctx = await getOrCreateAudioContext();
        const loaded = await ensureAudioLoaded();
        if (audioPlaybackGenRef.current !== myGen) {
          return { anchorCtxTime: null, useWallClock: false };
        }
        const anchorCtxTime = ctx.currentTime;
        const narrationEnd = NARRATION_START_SEC + loaded.durationSec;
        setActiveAudioSourceLabel("WAV · 24 kHz (Master 01:50)");
        if (timelineSec >= narrationEnd) {
          return { anchorCtxTime, useWallClock: false };
        }

        const source = ctx.createBufferSource();
        source.buffer = loaded.audioBuffer;

        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        analyserRef.current = analyser;

        source.connect(analyser);
        if (destNode) {
          analyser.connect(destNode);
        } else {
          analyser.connect(ctx.destination);
        }

        if (timelineSec < NARRATION_START_SEC) {
          const delay = NARRATION_START_SEC - timelineSec;
          source.start(anchorCtxTime + delay, 0);
        } else {
          const offset = timelineSec - NARRATION_START_SEC;
          source.start(anchorCtxTime, offset);
        }

        sourceNodeRef.current = source;
        return { anchorCtxTime, useWallClock: false };
      }

      // 21:29 Mode: Lock activeChapterTrackIdRef BEFORE awaiting fetch/decode so RAF never double-triggers
      const trackIdx = CHAPTER_2129_TRACKS.findIndex(
        (t) => timelineSec >= t.startSec && timelineSec < t.endSec
      );
      const resolvedIdx =
        trackIdx >= 0 ? trackIdx : CHAPTER_2129_TRACKS.length - 1;
      const track = CHAPTER_2129_TRACKS[resolvedIdx];

      activeChapterTrackIdRef.current = track.id;
      setActiveAudioSourceLabel(`กำลังโหลด ${track.fileName}...`);

      const ctx = await getOrCreateAudioContext();
      const chapterLoaded = await loadChapterTrack(track);

      if (audioPlaybackGenRef.current !== myGen) {
        return { anchorCtxTime: null, useWallClock: true };
      }

      // Preload next chapter in background so transitions are seamless
      const nextTrack = CHAPTER_2129_TRACKS[resolvedIdx + 1];
      if (nextTrack) {
        void loadChapterTrack(nextTrack);
      }

      if (chapterLoaded) {
        const offsetInChapter = Math.max(0, timelineSec - track.startSec);
        if (offsetInChapter < chapterLoaded.durationSec) {
          const source = ctx.createBufferSource();
          source.buffer = chapterLoaded.audioBuffer;

          const analyser = ctx.createAnalyser();
          analyser.fftSize = 64;
          analyserRef.current = analyser;

          source.connect(analyser);
          if (destNode) {
            analyser.connect(destNode);
          } else {
            analyser.connect(ctx.destination);
          }

          const anchorCtxTime = ctx.currentTime;
          source.start(anchorCtxTime, offsetInChapter);
          sourceNodeRef.current = source;
          setActiveAudioSourceLabel(`Chapter ${track.fileName}`);
          return { anchorCtxTime, useWallClock: true };
        }
      }

      setActiveAudioSourceLabel(
        availableChapters[track.id]
          ? `Chapter ${track.fileName}`
          : `รอไฟล์ ${track.fileName} (พรีวิวภาพ + ซับ)`
      );
      return { anchorCtxTime: null, useWallClock: true };
    },
    [
      availableChapters,
      ensureAudioLoaded,
      getOrCreateAudioContext,
      loadChapterTrack,
      stopAudioSource,
    ]
  );

  const computeAudioEnergy = useCallback((): number => {
    const analyser = analyserRef.current;
    if (!analyser || !isPlayingRef.current || !sourceNodeRef.current) {
      return isPlayingRef.current ? 0.25 : 0.12;
    }
    const data = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(data);
    let sum = 0;
    for (let i = 0; i < data.length; i++) {
      sum += data[i];
    }
    return Math.min(1, sum / (data.length * 140));
  }, []);

  const drawFrame = useCallback(
    (timeSec: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const rowForFrame =
        previewModeRef.current === "21:29"
          ? effectiveBlueprintRef.current.rows.find(
              (r) => timeSec >= r.startSec && timeSec < r.endSec
            ) || null
          : null;

      renderDocumentaryFrame({
        ctx,
        width: canvas.width,
        height: canvas.height,
        aspectRatio,
        currentTimeSec: timeSec,
        sceneMedia,
        cueMedia: { ...blueprintCueMediaRef.current, ...(cueMedia || {}) },
        audioEnergy: computeAudioEnergy(),
        showSubtitles,
        subtitleOffsetSec,
        totalDurationSec: activeDurationSecRef.current,
        scenes: activeScenesRef.current,
        cues: activeCuesRef.current,
        activeBlueprintRow: rowForFrame,
      });
    },
    [aspectRatio, computeAudioEnergy, cueMedia, sceneMedia, showSubtitles, subtitleOffsetSec]
  );
  drawFrameRef.current = drawFrame;

  // Render frame whenever static dependencies or preview mode change while paused
  useEffect(() => {
    if (!isPlayingRef.current && !isExportingRef.current) {
      drawFrame(currentTimeRef.current);
    }
  }, [
    aspectRatio,
    showSubtitles,
    subtitleOffsetSec,
    sceneMedia,
    cueMedia,
    previewMode,
    activeBlueprint,
    drawFrame,
  ]);

  useEffect(() => {
    const quantized = Math.floor(currentTime * 4);
    const key = `${previewMode}:${isPlaying ? 1 : 0}:${quantized}`;
    if (lastReportedProgressRef.current !== key) {
      lastReportedProgressRef.current = key;
      onPlaybackProgressRef.current?.(currentTime, previewMode, isPlaying);
    }
  }, [currentTime, previewMode, isPlaying]);

  const stopPlayback = useCallback(() => {
    isPlayingRef.current = false;
    setIsPlaying(false);
    lastRafTsRef.current = null;
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    stopAudioSource();
    syncSceneVideos(currentTimeRef.current, false);
  }, [stopAudioSource, syncSceneVideos]);

  const startPlaybackFrom = useCallback(
    async (startSec: number) => {
      if (isExportingRef.current) return;
      const durationLimit = activeDurationSecRef.current;
      const clamped =
        startSec >= durationLimit - 0.1 ? 0 : Math.max(0, startSec);
      currentTimeRef.current = clamped;
      setCurrentTime(clamped);

      let useWallClock = previewModeRef.current === "21:29";
      try {
        const res = await startAudioAtTimeline(clamped);
        useWallClock = res.useWallClock;
        if (!useWallClock && res.anchorCtxTime !== null) {
          playbackAnchorCtxTimeRef.current = res.anchorCtxTime;
          playbackAnchorTimelineRef.current = clamped;
        } else {
          playbackAnchorCtxTimeRef.current = null;
        }
      } catch (err) {
        playbackAnchorCtxTimeRef.current = null;
        setAudioError(
          err instanceof Error ? err.message : "ไม่สามารถเล่นเสียงบรรยายได้"
        );
      }

      isPlayingRef.current = true;
      setIsPlaying(true);
      lastRafTsRef.current = performance.now();
      syncSceneVideos(clamped, true);

      const tick = (now: number) => {
        if (!isPlayingRef.current) return;
        const limit = activeDurationSecRef.current;
        const ctx = audioCtxRef.current;
        let nextTime: number;

        if (!useWallClock && ctx && playbackAnchorCtxTimeRef.current !== null) {
          nextTime =
            playbackAnchorTimelineRef.current +
            (ctx.currentTime - playbackAnchorCtxTimeRef.current);
        } else {
          const last = lastRafTsRef.current ?? now;
          const dt = Math.min(0.25, (now - last) / 1000);
          nextTime = currentTimeRef.current + dt;
        }
        lastRafTsRef.current = now;

        if (nextTime >= limit) {
          currentTimeRef.current = limit;
          setCurrentTime(limit);
          drawFrame(limit);
          stopPlayback();
          return;
        }

        // In 21:29 multi-chapter mode, switch audio seamlessly on chapter boundary
        if (previewModeRef.current === "21:29") {
          const currentTrack =
            CHAPTER_2129_TRACKS.find(
              (t) => nextTime >= t.startSec && nextTime < t.endSec
            ) || CHAPTER_2129_TRACKS[CHAPTER_2129_TRACKS.length - 1];

          if (currentTrack.id !== activeChapterTrackIdRef.current) {
            void startAudioAtTimeline(nextTime);
          }
        }

        currentTimeRef.current = nextTime;
        if (now - lastUiSyncPerfRef.current >= 100) {
          lastUiSyncPerfRef.current = now;
          setCurrentTime(nextTime);
        }
        syncSceneVideos(nextTime, true);
        drawFrame(nextTime);
        rafIdRef.current = requestAnimationFrame(tick);
      };

      if (rafIdRef.current !== null) cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = requestAnimationFrame(tick);
    },
    [drawFrame, startAudioAtTimeline, stopPlayback, syncSceneVideos]
  );

  const togglePlay = useCallback(() => {
    if (isExportingRef.current) return;
    if (isPlayingRef.current) {
      stopPlayback();
    } else {
      void startPlaybackFrom(currentTimeRef.current);
    }
  }, [startPlaybackFrom, stopPlayback]);

  const handleSeek = useCallback(
    (targetSec: number, forceMode?: "01:50" | "21:29") => {
      if (isExportingRef.current) return;
      const targetMode = forceMode || previewModeRef.current;
      const maxDur =
        targetMode === "21:29" ? built2129.totalDurationSec : TOTAL_DURATION_SEC;

      const clamped = Math.max(0, Math.min(maxDur, targetSec));
      currentTimeRef.current = clamped;
      setCurrentTime(clamped);
      syncSceneVideos(clamped, isPlayingRef.current);
      drawFrame(clamped);
      if (isPlayingRef.current) {
        void startAudioAtTimeline(clamped).then((res) => {
          if (!res.useWallClock && res.anchorCtxTime !== null) {
            playbackAnchorCtxTimeRef.current = res.anchorCtxTime;
            playbackAnchorTimelineRef.current = clamped;
          } else {
            playbackAnchorCtxTimeRef.current = null;
          }
        });
      }
    },
    [built2129.totalDurationSec, drawFrame, startAudioAtTimeline, syncSceneVideos]
  );

  const handleSeekRef = useRef(handleSeek);
  handleSeekRef.current = handleSeek;
  const startPlaybackFromRef = useRef(startPlaybackFrom);
  startPlaybackFromRef.current = startPlaybackFrom;
  const togglePlayRef = useRef(togglePlay);
  togglePlayRef.current = togglePlay;

  // External seek request from Blueprint Table or Storyboard section
  useEffect(() => {
    if (seekRequestSec !== null) {
      const currentBuilt = built2129Ref.current;
      if (seekModeRequest === "01:50" && previewModeRef.current !== "01:50") {
        previewModeRef.current = "01:50";
        activeDurationSecRef.current = TOTAL_DURATION_SEC;
        activeScenesRef.current = DOCUMENTARY_SCENES;
        activeCuesRef.current = CAPTION_CUES;
        setPreviewMode("01:50");
        onPreviewModeChangeRef.current?.("01:50");
        handleSeekRef.current(seekRequestSec, "01:50");
      } else if (
        (seekModeRequest === "21:29" || seekRequestSec > TOTAL_DURATION_SEC) &&
        previewModeRef.current !== "21:29"
      ) {
        previewModeRef.current = "21:29";
        activeDurationSecRef.current = currentBuilt.totalDurationSec;
        activeScenesRef.current = currentBuilt.scenes;
        activeCuesRef.current = currentBuilt.cues;
        setPreviewMode("21:29");
        onPreviewModeChangeRef.current?.("21:29");
        handleSeekRef.current(seekRequestSec, "21:29");
      } else {
        handleSeekRef.current(seekRequestSec, seekModeRequest || undefined);
      }
      if (seekAutoPlayRequest && !isPlayingRef.current) {
        void startPlaybackFromRef.current(seekRequestSec);
      }
      onSeekHandledRef.current();
    }
  }, [seekRequestSec, seekModeRequest, seekAutoPlayRequest]);

  const lastPlayToggleNonceRef = useRef(0);
  useEffect(() => {
    if (
      playToggleNonce &&
      playToggleNonce > 0 &&
      playToggleNonce !== lastPlayToggleNonceRef.current
    ) {
      lastPlayToggleNonceRef.current = playToggleNonce;
      togglePlayRef.current();
    }
  }, [playToggleNonce]);

  const cancelExport = useCallback(() => {
    exportCancelRef.current = true;
    isExportingRef.current = false;
    setIsExporting(false);
    stopAudioSource();
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }
  }, [stopAudioSource]);

  const startVideoExport = useCallback(async (customRange?: { startSec: number; endSec: number; label: string }) => {
    if (isExportingRef.current) return;
    stopPlayback();
    setExportError(null);
    if (exportedVideoUrl) {
      URL.revokeObjectURL(exportedVideoUrl);
      setExportedVideoUrl(null);
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    if (typeof MediaRecorder === "undefined" || !canvas.captureStream) {
      setExportError(
        "เบราว์เซอร์นี้ไม่รองรับการบันทึกวิดีโอจาก Canvas โดยตรง กรุณาใช้ Chrome หรือ Edge รุ่นล่าสุด"
      );
      return;
    }

    try {
      const fullDuration = activeDurationSecRef.current;
      const startSec = customRange ? customRange.startSec : 0;
      const endSec = customRange ? customRange.endSec : fullDuration;
      const targetDuration = Math.max(0.5, endSec - startSec);

      exportCancelRef.current = false;
      isExportingRef.current = true;
      setIsExporting(true);
      setExportProgressSec(0);

      const ctx = await getOrCreateAudioContext();
      if (previewModeRef.current === "01:50") {
        await ensureAudioLoaded();
      }

      const audioDest = ctx.createMediaStreamDestination();
      const probeTrack = canvas.captureStream(0).getVideoTracks()[0] as
        | (MediaStreamTrack & { requestFrame?: () => void })
        | undefined;
      const supportsManualFrame =
        Boolean(probeTrack) && typeof probeTrack?.requestFrame === "function";

      const canvasStream = supportsManualFrame
        ? new MediaStream([probeTrack!])
        : canvas.captureStream(30);
      if (!supportsManualFrame && probeTrack) {
        probeTrack.stop();
      }
      const videoTrack = canvasStream.getVideoTracks()[0] as
        | (MediaStreamTrack & { requestFrame?: () => void })
        | undefined;

      const combinedStream = new MediaStream([
        ...canvasStream.getVideoTracks(),
        ...audioDest.stream.getAudioTracks(),
      ]);

      const mimeCandidates = [
        "video/mp4;codecs=h264,aac",
        "video/mp4",
        "video/webm;codecs=h264,opus",
        "video/webm;codecs=vp8,opus",
        "video/webm",
      ];
      const chosenMime =
        mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || "video/mp4";

      const recorder = new MediaRecorder(
        combinedStream,
        chosenMime
          ? { mimeType: chosenMime, videoBitsPerSecond: 3_500_000 }
          : undefined
      );
      mediaRecorderRef.current = recorder;

      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      const finishedPromise = new Promise<Blob>((resolve, reject) => {
        recorder.onstop = () => {
          canvasStream.getTracks().forEach((t) => t.stop());
          if (exportCancelRef.current) {
            reject(new Error("EXPORT_CANCELLED"));
          } else {
            resolve(new Blob(chunks, { type: chosenMime || "video/mp4" }));
          }
        };
        recorder.onerror = () => {
          canvasStream.getTracks().forEach((t) => t.stop());
          reject(new Error("เกิดข้อผิดพลาดระหว่างการบันทึกไฟล์วิดีโอ"));
        };
      });

      drawFrame(startSec);
      recorder.start(1000);
      videoTrack?.requestFrame?.();

      await startAudioAtTimeline(startSec, audioDest);
      const exportStartPerf = performance.now();
      const FRAME_INTERVAL_MS = 1000 / 30;
      let lastFramePerf = exportStartPerf;
      let lastExportUiSyncPerf = exportStartPerf;

      isPlayingRef.current = true;

      const renderLoop = (now: number) => {
        if (exportCancelRef.current || !isExportingRef.current) return;
        const elapsed = Math.max(0, (now - exportStartPerf) / 1000);
        const currentTimelineSec = startSec + elapsed;

        if (elapsed >= targetDuration || currentTimelineSec >= endSec) {
          currentTimeRef.current = endSec;
          setCurrentTime(endSec);
          setExportProgressSec(targetDuration);
          drawFrame(endSec);
          videoTrack?.requestFrame?.();
          isPlayingRef.current = false;
          stopAudioSource();
          syncSceneVideos(endSec, false);
          if (recorder.state !== "inactive") {
            recorder.stop();
          }
          return;
        }

        if (now - lastFramePerf >= FRAME_INTERVAL_MS - 2) {
          lastFramePerf = now;

          if (previewModeRef.current === "21:29") {
            const currentTrack =
              CHAPTER_2129_TRACKS.find(
                (t) => currentTimelineSec >= t.startSec && currentTimelineSec < t.endSec
              ) || CHAPTER_2129_TRACKS[CHAPTER_2129_TRACKS.length - 1];
            if (currentTrack.id !== activeChapterTrackIdRef.current) {
              void startAudioAtTimeline(currentTimelineSec, audioDest);
            }
          }

          currentTimeRef.current = currentTimelineSec;
          syncSceneVideos(currentTimelineSec, true);
          drawFrame(currentTimelineSec);
          videoTrack?.requestFrame?.();

          if (now - lastExportUiSyncPerf >= 250) {
            lastExportUiSyncPerf = now;
            setCurrentTime(currentTimelineSec);
            setExportProgressSec(elapsed);
          }
        }

        requestAnimationFrame(renderLoop);
      };

      requestAnimationFrame(renderLoop);

      const blob = await finishedPromise;
      const url = URL.createObjectURL(blob);
      setExportedVideoUrl(url);
      setIsExporting(false);
      isExportingRef.current = false;

      const a = document.createElement("a");
      a.href = url;
      const subTag = customRange ? (customRange.label || "chapter") : (previewModeRef.current === "21:29" ? "21m29s" : "01m50s");
      a.download = `thai-politics-2569-${subTag}-${aspectRatio.replace(":", "x")}.mp4`;
      a.click();
    } catch (err) {
      isPlayingRef.current = false;
      isExportingRef.current = false;
      setIsExporting(false);
      if (err instanceof Error && err.message === "EXPORT_CANCELLED") return;
      setExportError(
        err instanceof Error ? err.message : "การส่งออกวิดีโอล้มเหลว"
      );
    }
  }, [
    aspectRatio,
    drawFrame,
    ensureAudioLoaded,
    exportedVideoUrl,
    getOrCreateAudioContext,
    startAudioAtTimeline,
    stopAudioSource,
    stopPlayback,
    syncSceneVideos,
  ]);


  // Allow Top Bar button to trigger export
  const lastExportTriggerRef = useRef(0);
  useEffect(() => {
    if (
      exportTriggerCounter > 0 &&
      exportTriggerCounter !== lastExportTriggerRef.current
    ) {
      lastExportTriggerRef.current = exportTriggerCounter;
      void startVideoExport();
    }
  }, [exportTriggerCounter, startVideoExport]);

  const stopPlaybackRef = useRef(stopPlayback);
  stopPlaybackRef.current = stopPlayback;
  const cancelExportRef = useRef(cancelExport);
  cancelExportRef.current = cancelExport;

  useEffect(() => {
    return () => {
      stopPlaybackRef.current();
      cancelExportRef.current();
    };
  }, []);

  const handleDownloadSrt = () => {
    const srt = buildSrtContent(subtitleOffsetSec, activeCues);
    const blob = new Blob([srt], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download =
      previewMode === "21:29"
        ? "thai-politics-2569-21m29s-captions.srt"
        : "thai-politics-2569-captions.srt";
    a.click();
    URL.revokeObjectURL(url);
  };

  const readyChapterCount = useMemo(() => {
    return CHAPTER_2129_TRACKS.filter((t) => availableChapters[t.id]).length;
  }, [availableChapters]);

  const activeScene =
    activeScenes.find(
      (s: ExtendedDocumentaryScene) =>
        currentTime >= s.startSec && currentTime < s.endSec
    ) || activeScenes[activeScenes.length - 1];

  const jumpMarkers: ExtendedDocumentaryScene[] = useMemo(() => {
    if (previewMode === "01:50") {
      return DOCUMENTARY_SCENES;
    }
    const targetIds = ["ch-1", "ch-2-0", "ch-3-0", "ch-4-0", "ch-5-0", "ch-6-0"];
    return targetIds
      .map((id) => activeScenes.find((s) => s.id === id))
      .filter((s): s is ExtendedDocumentaryScene => Boolean(s));
  }, [previewMode, activeScenes]);

  return (
    <section id="documentary" className="py-8 lg:py-10">
      <div className="mb-6 flex flex-col gap-4 border-b border-[#e2e4e9]/10 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="font-tabular text-[11px] font-medium tracking-[0.14em] text-[#e2e4e9]/50 uppercase">
            Documentary Studio ·{" "}
            {previewMode === "21:29"
              ? `Full 21:29 Master Timeline (${readyChapterCount}/28 WAV Ready)`
              : "01:50 Master Timeline"}{" "}
            ·{" "}
            {audioReady
              ? `${
                  previewMode === "21:29"
                    ? "21:29 Mode Active"
                    : `Narration Audio ${audioDuration.toFixed(1)}s`
                }`
              : "Loading Audio"}
          </p>
          <h1 className="font-display-tech mt-2 text-2xl font-bold tracking-tight text-[#e2e4e9] sm:text-3xl [text-wrap:balance]">
            {DOCUMENTARY_TITLE}
          </h1>
        </div>

        {/* Studio Stage Toolbar Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 rounded border border-[#e2e4e9]/10 bg-[#16181d] p-1">
            <button
              type="button"
              onClick={() => {
                previewModeRef.current = "01:50";
                activeDurationSecRef.current = TOTAL_DURATION_SEC;
                activeScenesRef.current = DOCUMENTARY_SCENES;
                activeCuesRef.current = CAPTION_CUES;
                setPreviewMode("01:50");
                onPreviewModeChangeRef.current?.("01:50");
                handleSeek(0, "01:50");
              }}
              disabled={isExporting}
              className={`rounded-sm px-3 py-1.5 font-tabular text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                previewMode === "01:50"
                  ? "bg-[#3b82f6] text-white"
                  : "text-[#e2e4e9]/60 hover:text-[#e2e4e9]"
              }`}
            >
              พรีวิวชุด 01:50
            </button>
            <button
              type="button"
              onClick={() => {
                previewModeRef.current = "21:29";
                activeDurationSecRef.current = built2129.totalDurationSec;
                activeScenesRef.current = built2129.scenes;
                activeCuesRef.current = built2129.cues;
                setPreviewMode("21:29");
                onPreviewModeChangeRef.current?.("21:29");
                handleSeek(0, "21:29");
              }}
              disabled={isExporting}
              className={`rounded-sm px-3 py-1.5 font-tabular text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                previewMode === "21:29"
                  ? "bg-[#3b82f6] text-white"
                  : "text-[#e2e4e9]/60 hover:text-[#e2e4e9]"
              }`}
            >
              พรีวิวเต็ม 21:29
            </button>
          </div>

          <div className="flex items-center gap-1 rounded border border-[#e2e4e9]/10 bg-[#16181d] p-1">
            <button
              type="button"
              onClick={() => onAspectRatioChange("16:9")}
              disabled={isExporting}
              className={`rounded-sm px-3 py-1.5 font-tabular text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                aspectRatio === "16:9"
                  ? "bg-[#e2e4e9] text-[#0c0d0f]"
                  : "text-[#e2e4e9]/60 hover:text-[#e2e4e9]"
              }`}
            >
              16:9 Landscape
            </button>
            <button
              type="button"
              onClick={() => onAspectRatioChange("9:16")}
              disabled={isExporting}
              className={`rounded-sm px-3 py-1.5 font-tabular text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                aspectRatio === "9:16"
                  ? "bg-[#e2e4e9] text-[#0c0d0f]"
                  : "text-[#e2e4e9]/60 hover:text-[#e2e4e9]"
              }`}
            >
              9:16 Portrait
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowSubtitles((v) => !v)}
            className={`inline-flex items-center gap-2 rounded border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              showSubtitles
                ? "border-[#3b82f6] bg-[#3b82f6]/12 text-[#93c5fd]"
                : "border-[#e2e4e9]/15 bg-[#16181d] text-[#e2e4e9]/70 hover:text-[#e2e4e9]"
            }`}
          >
            <Captions className="h-4 w-4" />
            <span>{showSubtitles ? "ซ่อนคำบรรยาย" : "แสดงคำบรรยาย"}</span>
          </button>
        </div>
      </div>

      {/* Main Cinema Viewport + Sidebar Metadata Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
        {/* Left/Center: Cinema Canvas Viewport */}
        <div className="lg:col-span-8 flex flex-col justify-between rounded border border-[#e2e4e9]/12 bg-[#16181d] p-4 sm:p-5 text-[#e2e4e9]">
          <div className="flex items-center justify-center rounded-sm border border-[#e2e4e9]/8 bg-[#050608] overflow-hidden min-h-[320px] sm:min-h-[420px]">
            <canvas
              ref={canvasRef}
              width={width}
              height={height}
              className={
                aspectRatio === "16:9"
                  ? "w-full aspect-video object-contain"
                  : "h-[480px] sm:h-[540px] aspect-[9/16] object-contain"
              }
            />
          </div>

          {/* Scrubbable Timeline */}
          <div className="mt-4 space-y-3">
            <div className="relative flex items-center gap-3">
              <input
                type="range"
                min={0}
                max={activeDurationSec}
                step={0.1}
                value={currentTime}
                disabled={isExporting}
                onChange={(e) => handleSeek(Number(e.target.value))}
                aria-label="Timeline Scrubber"
                className="h-1.5 w-full cursor-pointer accent-[#3b82f6] rounded-sm bg-[#e2e4e9]/15"
              />
            </div>

            {/* Scene / Part Jump Markers */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1">
              {jumpMarkers.map((scene, idx) => {
                const isActive =
                  previewMode === "01:50"
                    ? activeScene.id === scene.id
                    : activeScene.fallbackSceneId === scene.fallbackSceneId &&
                      currentTime >= scene.startSec;
                return (
                  <button
                    key={scene.id}
                    type="button"
                    disabled={isExporting}
                    onClick={() => handleSeek(scene.startSec)}
                    className={`rounded-sm border px-2 py-1 text-left font-tabular text-[11px] transition-colors truncate ${
                      isActive
                        ? "border-[#3b82f6] bg-[#3b82f6]/20 text-white font-medium"
                        : "border-[#e2e4e9]/10 bg-[#0c0d0f] text-[#e2e4e9]/60 hover:border-[#e2e4e9]/25 hover:text-[#e2e4e9]"
                    }`}
                    title={scene.titleTh}
                  >
                    <span>
                      {previewMode === "21:29"
                        ? scene.chapterCode || `0${idx + 1}`
                        : `0${scene.index}`}
                    </span>{" "}
                    · {formatTimecode(scene.startSec)}
                  </button>
                );
              })}
            </div>

            {/* Transport Controls */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#e2e4e9]/10">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={togglePlay}
                  disabled={isExporting}
                  className="inline-flex items-center gap-2 rounded bg-[#3b82f6] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2563eb] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="h-4 w-4" />
                      <span>หยุดชั่วคราว</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      <span>เล่นวิดีโอ {formatTimecode(activeDurationSec)}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleSeek(0)}
                  disabled={isExporting}
                  className="inline-flex items-center gap-1.5 rounded border border-[#e2e4e9]/15 bg-[#0c0d0f] px-3 py-2 text-xs font-medium text-[#e2e4e9]/80 hover:border-[#e2e4e9]/30 hover:text-white transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>เริ่มใหม่</span>
                </button>
              </div>

              <div className="font-tabular text-xs text-[#e2e4e9]/75">
                {formatTimecode(currentTime)} / {formatTimecode(activeDurationSec)}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Production Export & Deliverables Panel */}
        <aside className="lg:col-span-4 flex flex-col justify-between rounded border border-[#e2e4e9]/12 bg-[#16181d] p-6">
          <div className="space-y-5">
            <div>
              <p className="font-tabular text-[11px] font-medium uppercase tracking-[0.12em] text-[#3b82f6]">
                {String(activeScene.index).padStart(2, "0")} / Active Scene
              </p>
              <h2 className="mt-1.5 text-lg font-semibold text-[#e2e4e9]">
                {activeScene.titleTh}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#e2e4e9]/65">
                {activeBlueprintRow
                  ? activeBlueprintRow.subtitleText
                  : activeScene.keyTakeaway}
              </p>
            </div>

            <div className="border-t border-[#e2e4e9]/10 pt-4">
              <dl className="grid grid-cols-2 gap-y-3 text-xs">
                <dt className="text-[#e2e4e9]/55">ความยาวคลิป</dt>
                <dd className="font-tabular text-right font-medium text-[#e2e4e9]">
                  {formatTimecode(activeDurationSec)} ({activeDurationSec.toFixed(1)}s)
                </dd>
                <dt className="text-[#e2e4e9]/55">ความละเอียด</dt>
                <dd className="font-tabular text-right font-medium text-[#e2e4e9]">
                  {width} × {height} ({aspectRatio})
                </dd>
                <dt className="text-[#e2e4e9]/55">แหล่งเสียงปัจจุบัน</dt>
                <dd className="font-tabular text-right font-medium text-[#e2e4e9] truncate">
                  {previewMode === "21:29" ? activeAudioSourceLabel : "WAV · 24 kHz"}
                </dd>
                <dt className="text-[#e2e4e9]/55">บทที่ทั้งหมด</dt>
                <dd className="font-tabular text-right font-medium text-[#e2e4e9]">
                  {activeScenes.length} Scenes
                </dd>
              </dl>
            </div>

            <div className="border-t border-[#e2e4e9]/10 pt-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor="subtitle-offset-range"
                  className="font-medium text-[#e2e4e9]/75"
                >
                  ปรับจังหวะซับไตเติล
                </label>
                <span className="font-tabular font-semibold text-[#3b82f6]">
                  {subtitleOffsetSec > 0
                    ? `+${subtitleOffsetSec.toFixed(1)}s`
                    : `${subtitleOffsetSec.toFixed(1)}s`}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  id="subtitle-offset-range"
                  type="range"
                  min={-1}
                  max={1}
                  step={0.1}
                  value={subtitleOffsetSec}
                  disabled={isExporting}
                  onChange={(e) => setSubtitleOffsetSec(Number(e.target.value))}
                  className="h-1.5 w-full cursor-pointer accent-[#3b82f6]"
                />
                {subtitleOffsetSec !== 0 && (
                  <button
                    type="button"
                    onClick={() => setSubtitleOffsetSec(0)}
                    className="font-tabular text-[11px] font-medium text-[#3b82f6] hover:underline whitespace-nowrap"
                  >
                    รีเซ็ต
                  </button>
                )}
              </div>
            </div>

            {audioError && (
              <div className="rounded border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-300">
                {audioError}
              </div>
            )}

            {exportError && (
              <div className="rounded border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-300">
                {exportError}
              </div>
            )}

            {isExporting && (
              <div className="rounded border border-[#3b82f6]/35 bg-[#3b82f6]/10 p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-medium text-[#93c5fd]">
                  <span>กำลังเรนเดอร์และบันทึกไฟล์วิดีโอ...</span>
                  <span className="font-tabular">
                    {formatTimecode(exportProgressSec)} /{" "}
                    {formatTimecode(activeDurationSec)}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-sm bg-[#0c0d0f]">
                  <div
                    className="h-full bg-[#3b82f6] transition-all duration-150"
                    style={{
                      width: `${Math.min(
                        100,
                        (exportProgressSec / activeDurationSec) * 100
                      )}%`,
                    }}
                  />
                </div>
                <button
                  type="button"
                  onClick={cancelExport}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-300 hover:underline"
                >
                  <Square className="h-3 w-3" />
                  <span>ยกเลิกการเรนเดอร์</span>
                </button>
              </div>
            )}

            {exportedVideoUrl && !isExporting && (
              <div className="rounded border border-emerald-500/35 bg-emerald-500/10 p-4 space-y-2">
                <p className="text-xs font-semibold text-emerald-300">
                  สร้างไฟล์วิดีโอ {formatTimecode(activeDurationSec)} นาที สำเร็จแล้ว
                </p>
                <a
                  href={exportedVideoUrl}
                  download={`thai-politics-2569-documentary-${
                    previewMode === "21:29" ? "21m29s" : "01m50s"
                  }-${aspectRatio.replace(":", "x")}.mp4`}
                  className="inline-flex items-center gap-2 text-xs font-medium text-[#93c5fd] hover:underline"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>ดาวน์โหลดไฟล์ .mp4 อีกครั้ง</span>
                </a>
              </div>
            )}
          </div>

          <div className="mt-6 space-y-2.5 border-t border-[#e2e4e9]/10 pt-5">
            <button
              type="button"
              onClick={() => startVideoExport()}
              disabled={isExporting}
              className="w-full inline-flex items-center justify-center gap-2 rounded bg-[#3b82f6] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#2563eb] transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <Film className="h-4 w-4" />
              <span>
                {isExporting
                  ? `กำลังบันทึกวิดีโอ ${formatTimecode(activeDurationSec)}...`
                  : `เรนเดอร์และดาวน์โหลดวิดีโอ ${formatTimecode(activeDurationSec)} (${aspectRatio})`}
              </span>
            </button>

            <button
              type="button"
              onClick={() => startVideoExport({ startSec: activeScene.startSec, endSec: activeScene.endSec, label: activeScene.id })}
              disabled={isExporting}
              className="w-full inline-flex items-center justify-center gap-2 rounded border border-[#3b82f6]/40 bg-[#3b82f6]/10 px-4 py-2 text-xs font-semibold text-[#93c5fd] hover:bg-[#3b82f6]/20 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <Film className="h-4 w-4" />
              <span>
                {isExporting
                  ? "กำลังเรนเดอร์..."
                  : `เรนเดอร์เฉพาะบท/ฉากนี้ (${activeScene.titleTh.slice(0, 22)}... · ${formatTimecode(activeScene.endSec - activeScene.startSec)})`}
              </span>
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              {previewMode === "21:29" ? (
                availableChapters[activeScene.id] && activeScene.audioPath ? (
                  <a
                    href={activeScene.audioPath}
                    download={
                      activeScene.audioPath.split("/").pop() || "chapter.wav"
                    }
                    className="inline-flex items-center justify-center gap-1.5 rounded border border-[#e2e4e9]/15 bg-[#0c0d0f] px-3 py-2 text-xs font-medium text-[#e2e4e9] hover:border-[#3b82f6] transition-colors whitespace-nowrap"
                  >
                    <FileAudio className="h-3.5 w-3.5" />
                    <span>เสียง .WAV</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="inline-flex items-center justify-center gap-1.5 rounded border border-[#e2e4e9]/10 bg-[#0c0d0f] px-3 py-2 text-xs font-medium text-[#e2e4e9]/35 whitespace-nowrap"
                  >
                    <FileAudio className="h-3.5 w-3.5" />
                    <span>เสียง .WAV</span>
                  </button>
                )
              ) : loadedAudioRef.current?.repairedBlobUrl ? (
                <a
                  href={loadedAudioRef.current.repairedBlobUrl}
                  download="narration-thai-politics-2569.wav"
                  className="inline-flex items-center justify-center gap-1.5 rounded border border-[#e2e4e9]/15 bg-[#0c0d0f] px-3 py-2 text-xs font-medium text-[#e2e4e9] hover:border-[#3b82f6] transition-colors whitespace-nowrap"
                >
                  <FileAudio className="h-3.5 w-3.5" />
                  <span>เสียง .WAV</span>
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="inline-flex items-center justify-center gap-1.5 rounded border border-[#e2e4e9]/10 bg-[#0c0d0f] px-3 py-2 text-xs font-medium text-[#e2e4e9]/35 whitespace-nowrap"
                >
                  <FileAudio className="h-3.5 w-3.5" />
                  <span>เสียง .WAV</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleDownloadSrt}
                className="inline-flex items-center justify-center gap-1.5 rounded border border-[#e2e4e9]/15 bg-[#0c0d0f] px-3 py-2 text-xs font-medium text-[#e2e4e9] hover:border-[#3b82f6] transition-colors whitespace-nowrap"
              >
                <Captions className="h-3.5 w-3.5" />
                <span>ซับไตเติล .SRT</span>
              </button>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
};
