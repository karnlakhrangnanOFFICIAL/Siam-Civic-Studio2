import {
  AspectRatio,
  CAPTION_CUES,
  CaptionCue,
  DOCUMENTARY_SCENES,
  DocumentaryScene,
  TOTAL_DURATION_SEC,
} from "../data/documentaryScript";
import { BlueprintRow } from "../data/timelineBlueprint";

export type SceneMediaAssignment =
  | { kind: "builtin" }
  | { kind: "image"; url: string; element: HTMLImageElement; label: string }
  | { kind: "video"; url: string; element: HTMLVideoElement; label: string };

export interface RenderFrameOptions {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  aspectRatio: AspectRatio;
  currentTimeSec: number;
  sceneMedia: Record<string, SceneMediaAssignment>;
  cueMedia?: Record<string, SceneMediaAssignment>;
  audioEnergy: number; // 0..1
  showSubtitles: boolean;
  subtitleOffsetSec?: number;
  totalDurationSec?: number;
  scenes?: Array<DocumentaryScene & { fallbackSceneId?: string }>;
  cues?: CaptionCue[];
  activeBlueprintRow?: BlueprintRow | null;
}

const THAI_SEGMENTER =
  typeof Intl !== "undefined" && "Segmenter" in Intl
    ? new Intl.Segmenter("th", { granularity: "word" })
    : null;

const WRAP_CACHE = new Map<string, string[]>();
const MAX_WRAP_CACHE_ENTRIES = 320;

const DEFAULT_IMAGE_CACHE = new Map<string, HTMLImageElement>();
function getDefaultImageElement(url: string): HTMLImageElement {
  let img = DEFAULT_IMAGE_CACHE.get(url);
  if (!img) {
    img = new Image();
    img.crossOrigin = "anonymous";
    img.src = url;
    DEFAULT_IMAGE_CACHE.set(url, img);
  }
  return img;
}

function wrapThaiAndLatinLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const cacheKey = `${ctx.font}|${Math.round(maxWidth)}|${text}`;
  const cached = WRAP_CACHE.get(cacheKey);
  if (cached) return cached;

  const tokens = THAI_SEGMENTER
    ? Array.from(THAI_SEGMENTER.segment(text), (s) => s.segment)
    : text.split("");

  const lines: string[] = [];
  let current = "";

  for (const token of tokens) {
    const candidate = current + token;
    if (ctx.measureText(candidate).width > maxWidth && current.trim().length > 0) {
      lines.push(current.trimEnd());
      current = token.trimStart();
    } else {
      current = candidate;
    }
  }

  if (current.trim().length > 0) {
    lines.push(current.trimEnd());
  }

  if (WRAP_CACHE.size >= MAX_WRAP_CACHE_ENTRIES) {
    const firstKey = WRAP_CACHE.keys().next().value;
    if (firstKey !== undefined) {
      WRAP_CACHE.delete(firstKey);
    }
  }
  WRAP_CACHE.set(cacheKey, lines);
  return lines;
}

function drawCoverMedia(
  ctx: CanvasRenderingContext2D,
  source: HTMLImageElement | HTMLVideoElement,
  naturalW: number,
  naturalH: number,
  canvasW: number,
  canvasH: number,
  progress: number
) {
  if (!naturalW || !naturalH) return;
  const scaleBase = Math.max(canvasW / naturalW, canvasH / naturalH);
  const kenBurnsZoom = 1 + 0.06 * progress;
  const drawW = naturalW * scaleBase * kenBurnsZoom;
  const drawH = naturalH * scaleBase * kenBurnsZoom;
  const panX = (canvasW - drawW) * (0.35 + 0.3 * progress);
  const panY = (canvasH - drawH) * 0.5;
  ctx.drawImage(source, panX, panY, drawW, drawH);
}

function drawRoundedBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

const MOTIF_BG_CACHE = new Map<string, HTMLCanvasElement>();

function getCachedMotifBackground(
  motif: DocumentaryScene["motif"],
  w: number,
  h: number
): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  const key = `${motif}|${w}|${h}`;
  const existing = MOTIF_BG_CACHE.get(key);
  if (existing) return existing;

  const offscreen = document.createElement("canvas");
  offscreen.width = w;
  offscreen.height = h;
  const octx = offscreen.getContext("2d");
  if (!octx) return null;

  const cx = w * 0.5;
  const cy = h * 0.44;
  const minDim = Math.min(w, h);

  const grad = octx.createRadialGradient(cx, cy, minDim * 0.05, cx, cy, minDim * 0.85);
  if (motif === "parliament") {
    grad.addColorStop(0, "#1E293B");
    grad.addColorStop(0.6, "#121722");
    grad.addColorStop(1, "#0B0D12");
  } else if (motif === "network") {
    grad.addColorStop(0, "#241918");
    grad.addColorStop(0.6, "#151215");
    grad.addColorStop(1, "#0B0D12");
  } else if (motif === "balance") {
    grad.addColorStop(0, "#1A2234");
    grad.addColorStop(0.6, "#12151E");
    grad.addColorStop(1, "#0B0D12");
  } else if (motif === "livelihood") {
    grad.addColorStop(0, "#23211C");
    grad.addColorStop(0.6, "#151517");
    grad.addColorStop(1, "#0B0D12");
  } else if (motif === "framework") {
    grad.addColorStop(0, "#172536");
    grad.addColorStop(0.6, "#101620");
    grad.addColorStop(1, "#0B0D12");
  } else {
    grad.addColorStop(0, "#292219");
    grad.addColorStop(0.55, "#161B26");
    grad.addColorStop(1, "#0B0D12");
  }

  octx.fillStyle = grad;
  octx.fillRect(0, 0, w, h);

  octx.strokeStyle = "rgba(255, 255, 255, 0.035)";
  octx.lineWidth = 1;
  const step = Math.round(minDim * 0.08);
  octx.beginPath();
  for (let x = step; x < w; x += step) {
    octx.moveTo(x, 0);
    octx.lineTo(x, h);
  }
  for (let y = step; y < h; y += step) {
    octx.moveTo(0, y);
    octx.lineTo(w, y);
  }
  octx.stroke();

  if (MOTIF_BG_CACHE.size >= 16) {
    const oldest = MOTIF_BG_CACHE.keys().next().value;
    if (oldest !== undefined) MOTIF_BG_CACHE.delete(oldest);
  }
  MOTIF_BG_CACHE.set(key, offscreen);
  return offscreen;
}

function drawMotifVisual(
  ctx: CanvasRenderingContext2D,
  scene: DocumentaryScene,
  w: number,
  h: number,
  time: number,
  energy: number,
  focusTag: string
) {
  const cx = w * 0.5;
  const cy = h * 0.44;
  const minDim = Math.min(w, h);

  const cachedBg = getCachedMotifBackground(scene.motif, w, h);
  if (cachedBg) {
    ctx.drawImage(cachedBg, 0, 0);
  } else {
    ctx.fillStyle = "#0B0D12";
    ctx.fillRect(0, 0, w, h);
  }

  ctx.save();
  if (scene.motif === "parliament") {
    // 4 explicit institutional pillars synced to speech: รัฐสภา, คณะรัฐมนตรี, ศาล, องค์กรอิสระ
    const pillars = [
      { label: "รัฐสภา", tag: "parliament" },
      { label: "คณะรัฐมนตรี", tag: "cabinet" },
      { label: "ศาล", tag: "courts-independent" },
      { label: "องค์กรอิสระ", tag: "courts-independent" },
    ];
    const baseW = minDim * 0.78;
    const leftX = cx - baseW / 2;
    const baseY = cy + minDim * 0.16;
    const colH = minDim * 0.25;
    const colW = minDim * 0.12;
    const spacing = (baseW - colW * 4) / 3;

    // Context badge above dome synced to Election 2569 / Fragility
    ctx.textAlign = "center";
    ctx.font = `600 ${Math.round(minDim * 0.025)}px "Noto Sans Thai", sans-serif`;
    if (focusTag === "election-2569") {
      ctx.fillStyle = "rgba(251, 191, 36, 0.95)";
      ctx.fillText("การเมืองไทยหลังการเลือกตั้งปี 2569", cx, cy - minDim * 0.22);
    } else if (focusTag === "questioning") {
      ctx.fillStyle = "rgba(147, 197, 253, 0.95)";
      ctx.fillText("ตั้งคำถามต่อบทบาทสถาบันการเมืองส่วนกลาง", cx, cy - minDim * 0.22);
    } else if (focusTag === "fragility") {
      ctx.fillStyle = "rgba(248, 113, 113, 0.95)";
      ctx.fillText("ภาวะเปราะบางและวิกฤตศรัทธาอย่างหนัก", cx, cy - minDim * 0.22);
    } else {
      ctx.fillStyle = "rgba(226, 214, 193, 0.72)";
      ctx.fillText("สถาบันการเมืองส่วนกลางในระบอบประชาธิปไตย", cx, cy - minDim * 0.22);
    }

    // Pediment & base
    ctx.strokeStyle =
      focusTag === "fragility"
        ? "rgba(248, 113, 113, 0.45)"
        : "rgba(226, 214, 193, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(leftX - 16, baseY - colH - 18, baseW + 32, 16);
    ctx.strokeRect(leftX - 24, baseY, baseW + 48, 12);

    pillars.forEach((p, idx) => {
      const px = leftX + idx * (colW + spacing);
      const isLit = focusTag === p.tag || focusTag === "fragility";
      const isFragile = focusTag === "fragility";
      const tremor = isFragile ? Math.sin(time * 9 + idx * 1.4) * 2.5 : 0;

      ctx.fillStyle = isFragile
        ? "rgba(185, 28, 28, 0.32)"
        : isLit
        ? "rgba(37, 99, 235, 0.42)"
        : "rgba(244, 241, 234, 0.08)";
      ctx.fillRect(px + tremor, baseY - colH, colW, colH);

      ctx.strokeStyle = isFragile
        ? "rgba(248, 113, 113, 0.8)"
        : isLit
        ? "rgba(147, 197, 253, 0.9)"
        : "rgba(255, 255, 255, 0.22)";
      ctx.lineWidth = isLit ? 2 : 1.2;
      ctx.strokeRect(px + tremor, baseY - colH, colW, colH);

      ctx.font = `${isLit ? 600 : 500} ${Math.round(
        minDim * 0.023
      )}px "Noto Sans Thai", sans-serif`;
      ctx.textAlign = "center";
      ctx.fillStyle = isLit
        ? "#F8FAFC"
        : "rgba(226, 214, 193, 0.6)";
      ctx.fillText(p.label, px + colW / 2 + tremor, baseY + minDim * 0.055);
    });
  } else if (scene.motif === "network") {
    if (focusTag === "core-role") {
      // Ideal central role: ฟังเสียงประชาชน / ออกกฎหมาย / ขับเคลื่อนนโยบาย
      const roles = [
        { x: -0.27, y: 0.14, label: "ฟังเสียงประชาชน" },
        { x: 0, y: -0.2, label: "ออกกฎหมาย" },
        { x: 0.27, y: 0.14, label: "ขับเคลื่อนนโยบาย" },
      ];
      roles.forEach((r) => {
        const rx = cx + r.x * minDim;
        const ry = cy + r.y * minDim;
        ctx.strokeStyle = "rgba(147, 197, 253, 0.45)";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(rx, ry);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(rx, ry, minDim * 0.045 + energy * 3, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(30, 58, 138, 0.55)";
        ctx.fill();
        ctx.strokeStyle = "rgba(147, 197, 253, 0.85)";
        ctx.stroke();

        ctx.font = `600 ${Math.round(minDim * 0.024)}px "Noto Sans Thai", sans-serif`;
        ctx.textAlign = "center";
        ctx.fillStyle = "#F8FAFC";
        ctx.fillText(r.label, rx, ry + minDim * 0.085);
      });

      ctx.beginPath();
      ctx.arc(cx, cy, minDim * 0.065, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(37, 99, 235, 0.72)";
      ctx.fill();
      ctx.strokeStyle = "#F7F5F0";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = `600 ${Math.round(minDim * 0.024)}px "Noto Sans Thai", sans-serif`;
      ctx.textAlign = "center";
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText("แกนกลางที่มั่นคง", cx, cy + minDim * 0.105);
    } else {
      // Friction network synced to patronage / coalition / integrity
      const nodes = [
        { x: 0, y: -0.17, label: "โครงสร้างอำนาจส่วนกลาง", tag: "friction" },
        { x: -0.26, y: -0.02, label: "เครือข่ายอิทธิพล", tag: "patronage" },
        { x: 0.26, y: -0.02, label: "ระบบอุปถัมภ์", tag: "patronage" },
        { x: -0.19, y: 0.17, label: "ต่อรองในรัฐบาลผสม", tag: "coalition" },
        { x: 0.2, y: 0.17, label: "ความไม่โปร่งใส · ผลประโยชน์ทับซ้อน", tag: "integrity" },
      ];
      const pts = nodes.map((n, i) => ({
        x: cx + n.x * minDim + Math.sin(time * 1.1 + i) * 4,
        y: cy + n.y * minDim + Math.cos(time * 0.9 + i * 1.3) * 4,
        tag: n.tag,
        label: n.label,
      }));

      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const hot =
            pts[i].tag === focusTag ||
            pts[j].tag === focusTag ||
            focusTag === "friction";
          ctx.strokeStyle = hot
            ? "rgba(245, 158, 11, 0.5)"
            : "rgba(255, 255, 255, 0.12)";
          ctx.lineWidth = hot ? 1.8 : 1;
          ctx.beginPath();
          ctx.moveTo(pts[i].x, pts[i].y);
          ctx.lineTo(pts[j].x, pts[j].y);
          ctx.stroke();
        }
      }

      pts.forEach((p, idx) => {
        const isLit = p.tag === focusTag || (focusTag === "friction" && idx === 0);
        const r = (idx === 0 ? 22 : 16) * (minDim / 720);
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + (isLit ? 5 + energy * 4 : 0), 0, Math.PI * 2);
        ctx.fillStyle = isLit
          ? "rgba(180, 83, 9, 0.78)"
          : "rgba(30, 58, 138, 0.35)";
        ctx.fill();
        ctx.strokeStyle = isLit
          ? "#FCD34D"
          : "rgba(255, 255, 255, 0.38)";
        ctx.lineWidth = isLit ? 2 : 1.2;
        ctx.stroke();

        ctx.font = `${isLit ? 600 : 500} ${Math.round(
          minDim * 0.022
        )}px "Noto Sans Thai", sans-serif`;
        ctx.textAlign = "center";
        ctx.fillStyle = isLit ? "#FEF3C7" : "rgba(247, 245, 240, 0.7)";
        ctx.fillText(p.label, p.x, p.y + r + minDim * 0.036);
      });
    }
  } else if (scene.motif === "balance") {
    // Balance beam synced to balance-tension / elected / non-elected
    const tilt =
      focusTag === "elected"
        ? -0.14
        : focusTag === "non-elected"
        ? 0.14
        : Math.sin(time * 1.4) * 0.1;
    const armHalf = minDim * 0.28;

    ctx.textAlign = "center";
    ctx.font = `600 ${Math.round(minDim * 0.025)}px "Noto Sans Thai", sans-serif`;
    ctx.fillStyle =
      focusTag === "balance-tension"
        ? "#FCD34D"
        : "rgba(226, 214, 193, 0.8)";
    ctx.fillText("ความตึงเครียดเรื่องดุลอำนาจ", cx, cy - minDim * 0.2);

    ctx.strokeStyle = "rgba(226, 214, 193, 0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - minDim * 0.12);
    ctx.lineTo(cx, cy + minDim * 0.18);
    ctx.moveTo(cx - minDim * 0.12, cy + minDim * 0.18);
    ctx.lineTo(cx + minDim * 0.12, cy + minDim * 0.18);
    ctx.stroke();

    const lx = cx - Math.cos(tilt) * armHalf;
    const ly = cy - minDim * 0.06 - Math.sin(tilt) * armHalf;
    const rx = cx + Math.cos(tilt) * armHalf;
    const ry = cy - minDim * 0.06 + Math.sin(tilt) * armHalf;

    ctx.strokeStyle = "rgba(247, 245, 240, 0.85)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(rx, ry);
    ctx.stroke();

    const drawPan = (
      px: number,
      py: number,
      title: string,
      isLit: boolean,
      litFill: string
    ) => {
      ctx.strokeStyle = isLit ? "#F8FAFC" : "rgba(255,255,255,0.3)";
      ctx.lineWidth = isLit ? 1.8 : 1.2;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - minDim * 0.065, py + minDim * 0.12);
      ctx.moveTo(px, py);
      ctx.lineTo(px + minDim * 0.065, py + minDim * 0.12);
      ctx.stroke();

      ctx.fillStyle = isLit ? litFill : "rgba(255, 255, 255, 0.14)";
      ctx.beginPath();
      ctx.arc(px, py + minDim * 0.13, minDim * 0.068, 0, Math.PI, false);
      ctx.fill();

      ctx.font = `${isLit ? 600 : 500} ${Math.round(
        minDim * 0.023
      )}px "Noto Sans Thai", sans-serif`;
      ctx.textAlign = "center";
      ctx.fillStyle = isLit ? "#FFFFFF" : "rgba(247,245,240,0.65)";
      ctx.fillText(title, px, py + minDim * 0.22);
    };

    drawPan(
      lx,
      ly,
      "สถาบันที่มาจากการเลือกตั้ง",
      focusTag === "elected" || focusTag === "balance-tension",
      "rgba(37, 99, 235, 0.85)"
    );
    drawPan(
      rx,
      ry,
      "กลไกและองค์กรที่ไม่ยึดโยงประชาชน",
      focusTag === "non-elected" || focusTag === "balance-tension",
      "rgba(180, 83, 9, 0.85)"
    );
  } else if (scene.motif === "livelihood") {
    // Tiered impact flow synced directly to: elite-level -> daily-life -> economy -> public-trust -> policy-stall -> conflict-cycle
    const tiers = [
      { label: "ชนชั้นนำและเกมต่อรองในสภา", tags: ["elite-level"] },
      { label: "วิถีชีวิตประจำวัน", tags: ["daily-life"] },
      { label: "เศรษฐกิจปากท้อง · ค่าครองชีพ", tags: ["economy", "policy-stall"] },
      { label: "ความเชื่อมั่นของประชาชนทั้งประเทศ", tags: ["public-trust"] },
      { label: "นโยบายสะดุด · วังวนความขัดแย้งซ้ำซาก", tags: ["policy-stall", "conflict-cycle"] },
    ];
    const cardW = minDim * 0.66;
    const cardH = minDim * 0.078;
    const gap = minDim * 0.022;
    const startY = cy - (tiers.length * (cardH + gap)) / 2;

    tiers.forEach((tier, idx) => {
      const y = startY + idx * (cardH + gap);
      const isLit = tier.tags.includes(focusTag);
      const isCycle =
        idx === tiers.length - 1 &&
        (focusTag === "policy-stall" || focusTag === "conflict-cycle");

      drawRoundedBox(ctx, cx - cardW / 2, y, cardW, cardH, 8);
      ctx.fillStyle = isCycle
        ? "rgba(180, 83, 9, 0.55)"
        : isLit
        ? "rgba(30, 58, 138, 0.62)"
        : "rgba(255, 255, 255, 0.05)";
      ctx.fill();
      ctx.strokeStyle = isCycle
        ? "rgba(252, 211, 77, 0.85)"
        : isLit
        ? "rgba(147, 197, 253, 0.88)"
        : "rgba(255, 255, 255, 0.14)";
      ctx.lineWidth = isLit ? 2 : 1;
      ctx.stroke();

      ctx.font = `${isLit ? 600 : 500} ${Math.round(
        minDim * 0.023
      )}px "Noto Sans Thai", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = isLit ? "#FFFFFF" : "rgba(247, 245, 240, 0.62)";
      ctx.fillText(tier.label, cx, y + cardH / 2);
    });
  } else if (scene.motif === "framework") {
    // 4-stage analytical blueprint driven STRICTLY by spoken focusTag (stage-1..stage-4)
    ctx.textAlign = "center";
    ctx.font = `600 ${Math.round(minDim * 0.024)}px "Noto Sans Thai", sans-serif`;
    ctx.fillStyle =
      focusTag === "framework-intro"
        ? "#93C5FD"
        : "rgba(226, 214, 193, 0.78)";
    ctx.fillText(
      "โครงสร้างการวิเคราะห์สถาบันการเมืองส่วนกลางอย่างเป็นระบบ",
      cx,
      cy - minDim * 0.21
    );

    const stages = [
      { label: "01. ความหมายและบทบาทเชิงโครงสร้าง", tag: "stage-1" },
      { label: "02. สภาพปัญหาที่ปรากฏในปัจจุบัน", tag: "stage-2" },
      { label: "03. สาเหตุเชิงทฤษฎีทางรัฐศาสตร์", tag: "stage-3" },
      { label: "04. ผลกระทบต่อสังคมและระบบราชการ", tag: "stage-4" },
    ];
    const boxW = minDim * 0.36;
    const boxH = minDim * 0.125;
    const gap = minDim * 0.032;

    stages.forEach((stage, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const bx = cx + (col === 0 ? -boxW - gap / 2 : gap / 2);
      const by = cy - boxH - gap / 2 + row * (boxH + gap);
      const active = focusTag === stage.tag;

      drawRoundedBox(ctx, bx, by, boxW, boxH, 8);
      ctx.fillStyle = active
        ? "rgba(30, 58, 138, 0.68)"
        : "rgba(255, 255, 255, 0.05)";
      ctx.fill();
      ctx.strokeStyle = active
        ? "rgba(147, 197, 253, 0.95)"
        : focusTag === "framework-intro"
        ? "rgba(147, 197, 253, 0.35)"
        : "rgba(255, 255, 255, 0.18)";
      ctx.lineWidth = active ? 2.2 : 1.2;
      ctx.stroke();

      ctx.font = `${active ? 600 : 500} ${Math.round(
        minDim * 0.021
      )}px "Noto Sans Thai", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = active ? "#FFFFFF" : "rgba(247, 245, 240, 0.68)";
      ctx.fillText(stage.label, bx + boxW / 2, by + boxH / 2);
    });
  } else {
    // Scene 6 Horizon: strategy -> credibility -> long-term
    for (let ring = 1; ring <= 4; ring++) {
      const r = minDim * (0.1 + ring * 0.075) + energy * 5;
      ctx.strokeStyle = `rgba(226, 214, 193, ${0.42 - ring * 0.07})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy + minDim * 0.08, r, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    }

    const milestones = [
      { label: "แนวทางแก้ไขและยุทธศาสตร์", tag: "strategy" },
      { label: "ฟื้นฟูความน่าเชื่อถือ", tag: "credibility" },
      { label: "วางรากฐานประชาธิปไตยไทยระยะยาว", tag: "long-term" },
    ];

    milestones.forEach((m, idx) => {
      const isLit = focusTag === m.tag || focusTag === "outro";
      const my = cy - minDim * 0.08 + idx * (minDim * 0.095);
      ctx.font = `${isLit ? 600 : 500} ${Math.round(
        minDim * (isLit ? 0.028 : 0.024)
      )}px "Noto Serif Thai", serif`;
      ctx.textAlign = "center";
      ctx.fillStyle = isLit ? "#FEF3C7" : "rgba(247, 245, 240, 0.5)";
      ctx.fillText(m.label, cx, my);
    });
  }
  ctx.restore();
}

export function renderDocumentaryFrame({
  ctx,
  width,
  height,
  aspectRatio,
  currentTimeSec,
  sceneMedia,
  cueMedia,
  audioEnergy,
  showSubtitles,
  subtitleOffsetSec = 0,
  totalDurationSec,
  scenes,
  cues,
  activeBlueprintRow,
}: RenderFrameOptions) {
  const effectiveDuration =
    totalDurationSec && totalDurationSec > 0
      ? totalDurationSec
      : TOTAL_DURATION_SEC;
  const effectiveScenes: Array<DocumentaryScene & { fallbackSceneId?: string }> =
    scenes && scenes.length > 0 ? scenes : DOCUMENTARY_SCENES;
  const effectiveCues = cues && cues.length > 0 ? cues : CAPTION_CUES;

  const clampedTime = Math.max(0, Math.min(effectiveDuration, currentTimeSec));
  const captionTime = Math.max(
    0,
    Math.min(effectiveDuration, clampedTime - subtitleOffsetSec)
  );
  const activeCue = effectiveCues.find(
    (c) => captionTime >= c.startSec && captionTime < c.endSec
  );

  const scene =
    effectiveScenes.find(
      (s) => clampedTime >= s.startSec && clampedTime < s.endSec
    ) || effectiveScenes[effectiveScenes.length - 1];

  const sceneDuration = Math.max(0.1, scene.endSec - scene.startSec);
  const sceneProgress = Math.max(
    0,
    Math.min(1, (clampedTime - scene.startSec) / sceneDuration)
  );

  const defaultImgUrl = activeBlueprintRow?.defaultImageUrl;
  const defaultImgEl = defaultImgUrl ? getDefaultImageElement(defaultImgUrl) : null;

  // 1. Background / Cue-Level Visual Override / Assigned Photo / Assigned Gemini Omni Video
  const media =
    (activeCue && cueMedia?.[activeCue.id]) ||
    sceneMedia[scene.id] ||
    (scene.fallbackSceneId ? sceneMedia[scene.fallbackSceneId] : undefined);
  if (media && media.kind === "video" && media.element.readyState >= 2) {
    drawCoverMedia(
      ctx,
      media.element,
      media.element.videoWidth,
      media.element.videoHeight,
      width,
      height,
      sceneProgress
    );
    ctx.fillStyle = "rgba(10, 12, 16, 0.32)";
    ctx.fillRect(0, 0, width, height);
  } else if (media && media.kind === "image" && media.element.complete) {
    drawCoverMedia(
      ctx,
      media.element,
      media.element.naturalWidth,
      media.element.naturalHeight,
      width,
      height,
      sceneProgress
    );
    ctx.fillStyle = "rgba(10, 12, 16, 0.36)";
    ctx.fillRect(0, 0, width, height);
  } else if (defaultImgEl && defaultImgEl.complete && defaultImgEl.naturalWidth > 0) {
    drawCoverMedia(
      ctx,
      defaultImgEl,
      defaultImgEl.naturalWidth,
      defaultImgEl.naturalHeight,
      width,
      height,
      sceneProgress
    );
    ctx.fillStyle = "rgba(10, 12, 16, 0.36)";
    ctx.fillRect(0, 0, width, height);
  } else {
    drawMotifVisual(
      ctx,
      scene,
      width,
      height,
      clampedTime,
      audioEnergy,
      activeCue?.focusTag || "cover"
    );
  }

  const padX = aspectRatio === "16:9" ? 56 : 40;

  // 2. Subtle Audio Waveform Visualizer & Lower-Third Subtitles
  const bottomScrimH = aspectRatio === "16:9" ? 180 : 250;
  const bottomGrad = ctx.createLinearGradient(0, height - bottomScrimH, 0, height);
  bottomGrad.addColorStop(0, "rgba(10, 12, 16, 0)");
  bottomGrad.addColorStop(0.45, "rgba(10, 12, 16, 0.72)");
  bottomGrad.addColorStop(1, "rgba(10, 12, 16, 0.92)");
  ctx.fillStyle = bottomGrad;
  ctx.fillRect(0, height - bottomScrimH, width, bottomScrimH);

  // Subtle timeline progress bar at very bottom edge
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.fillRect(0, height - 4, width, 4);
  ctx.fillStyle = "#D97706";
  ctx.fillRect(0, height - 4, width * (clampedTime / effectiveDuration), 4);

  // Minimalist audio bar strip
  const waveCount = 24;
  const waveStartX = padX;
  const waveY =
    height -
    (showSubtitles && activeCue ? (aspectRatio === "16:9" ? 122 : 165) : 44);
  ctx.fillStyle = "rgba(226, 214, 193, 0.65)";
  for (let i = 0; i < waveCount; i++) {
    const hVal =
      4 +
      Math.abs(Math.sin(clampedTime * 7 + i * 0.7)) * (6 + audioEnergy * 20);
    ctx.fillRect(waveStartX + i * 5.5, waveY - hVal / 2, 3, hVal);
  }

  // Subtitles
  if (showSubtitles && activeCue) {
    ctx.save();
    const fontSize = aspectRatio === "16:9" ? 24 : 20;
    ctx.font = `500 ${fontSize}px "Noto Sans Thai", "Plus Jakarta Sans", sans-serif`;
    const maxTextWidth = width - padX * 2;
    const lines = wrapThaiAndLatinLines(ctx, activeCue.text, maxTextWidth);
    const lineHeight = fontSize * 1.48;
    const startY = height - 32 - (lines.length - 1) * lineHeight;

    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";

    lines.forEach((line, idx) => {
      const y = startY + idx * lineHeight;
      ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
      ctx.fillText(line, width / 2 + 1, y + 2);
      ctx.fillStyle = "#F9F8F6";
      ctx.fillText(line, width / 2, y);
    });
    ctx.restore();
  }
}
