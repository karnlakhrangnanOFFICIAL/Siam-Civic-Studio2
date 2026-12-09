import {
  AUDIO_ASSET_PATH,
  CAPTION_CUES,
  CaptionCue,
} from "../data/documentaryScript";

export interface LoadedWavAudio {
  audioBuffer: AudioBuffer;
  repairedBlobUrl: string;
  durationSec: number;
}

/**
 * Normalizes the WAV RIFF header's ByteRate field (bytes 28..31) to match
 * SampleRate * Channels * (BitsPerSample / 8) so browsers decode the full
 * ~100.51s narration stream accurately without truncation.
 */
export function normalizeWavBuffer(rawBuffer: ArrayBuffer): ArrayBuffer {
  const copy = rawBuffer.slice(0);
  const view = new DataView(copy);

  if (copy.byteLength >= 44) {
    const riff =
      String.fromCharCode(view.getUint8(0)) +
      String.fromCharCode(view.getUint8(1)) +
      String.fromCharCode(view.getUint8(2)) +
      String.fromCharCode(view.getUint8(3));
    const wave =
      String.fromCharCode(view.getUint8(8)) +
      String.fromCharCode(view.getUint8(9)) +
      String.fromCharCode(view.getUint8(10)) +
      String.fromCharCode(view.getUint8(11));

    if (riff === "RIFF" && wave === "WAVE") {
      let offset = 12;
      while (offset + 8 <= view.byteLength) {
        const chunkId =
          String.fromCharCode(view.getUint8(offset)) +
          String.fromCharCode(view.getUint8(offset + 1)) +
          String.fromCharCode(view.getUint8(offset + 2)) +
          String.fromCharCode(view.getUint8(offset + 3));
        const chunkSize = view.getUint32(offset + 4, true);
        const dataStart = offset + 8;

        if (chunkId === "fmt " && dataStart + 16 <= view.byteLength) {
          const channels = view.getUint16(dataStart + 2, true);
          const sampleRate = view.getUint32(dataStart + 4, true);
          const bitsPerSample = view.getUint16(dataStart + 14, true);
          if (channels > 0 && sampleRate > 0 && bitsPerSample > 0) {
            const expectedBlockAlign = channels * (bitsPerSample / 8);
            const expectedByteRate = sampleRate * expectedBlockAlign;
            if (expectedByteRate > 0) {
              view.setUint32(dataStart + 8, expectedByteRate, true);
              view.setUint16(dataStart + 12, expectedBlockAlign, true);
            }
          }
          break;
        }

        const step = chunkSize + (chunkSize % 2);
        if (step <= 0) break;
        offset = dataStart + step;
      }
    }
  }

  return copy;
}

export async function loadDocumentaryAudio(
  audioContext: AudioContext
): Promise<LoadedWavAudio> {
  const response = await fetch(AUDIO_ASSET_PATH);
  if (!response.ok) {
    throw new Error(`ไม่สามารถโหลดไฟล์เสียงบรรยายได้ (${response.status})`);
  }
  const rawBuffer = await response.arrayBuffer();
  const normalized = normalizeWavBuffer(rawBuffer);
  const blob = new Blob([normalized], { type: "audio/wav" });
  const repairedBlobUrl = URL.createObjectURL(blob);
  const audioBuffer = await audioContext.decodeAudioData(normalized.slice(0));

  return {
    audioBuffer,
    repairedBlobUrl,
    durationSec: audioBuffer.duration,
  };
}

export async function checkAudioAssetExists(assetUrl: string): Promise<boolean> {
  try {
    const response = await fetch(assetUrl, { method: "HEAD" });
    if (!response.ok) return false;
    const contentType = (response.headers.get("content-type") || "").toLowerCase();
    if (contentType.includes("text/html")) return false;
    if (
      contentType.startsWith("audio/") ||
      contentType.includes("octet-stream") ||
      contentType.includes("wav")
    ) {
      return true;
    }
    const rangeResp = await fetch(assetUrl, {
      headers: { Range: "bytes=0-11" },
    });
    if (!rangeResp.ok) return false;
    const rangeCt = (rangeResp.headers.get("content-type") || "").toLowerCase();
    if (rangeCt.includes("text/html")) return false;
    const buf = await rangeResp.arrayBuffer();
    if (buf.byteLength < 12) return false;
    const view = new DataView(buf);
    const sig =
      String.fromCharCode(view.getUint8(0)) +
      String.fromCharCode(view.getUint8(1)) +
      String.fromCharCode(view.getUint8(2)) +
      String.fromCharCode(view.getUint8(3));
    return sig === "RIFF";
  } catch {
    return false;
  }
}

export async function loadChapterWavAudio(
  audioContext: AudioContext,
  assetUrl: string
): Promise<LoadedWavAudio | null> {
  try {
    const response = await fetch(assetUrl);
    if (!response.ok) return null;
    const contentType = (response.headers.get("content-type") || "").toLowerCase();
    if (contentType.includes("text/html")) return null;

    const rawBuffer = await response.arrayBuffer();
    if (rawBuffer.byteLength < 44) return null;

    const view = new DataView(rawBuffer);
    const sig =
      String.fromCharCode(view.getUint8(0)) +
      String.fromCharCode(view.getUint8(1)) +
      String.fromCharCode(view.getUint8(2)) +
      String.fromCharCode(view.getUint8(3));

    if (sig !== "RIFF" && !contentType.startsWith("audio/")) {
      return null;
    }

    const normalized = normalizeWavBuffer(rawBuffer);
    const blob = new Blob([normalized], { type: "audio/wav" });
    const repairedBlobUrl = URL.createObjectURL(blob);
    const audioBuffer = await audioContext.decodeAudioData(normalized.slice(0));

    return {
      audioBuffer,
      repairedBlobUrl,
      durationSec: audioBuffer.duration,
    };
  } catch {
    return null;
  }
}

function formatSrtTime(sec: number): string {
  const hours = Math.floor(sec / 3600);
  const minutes = Math.floor((sec % 3600) / 60);
  const seconds = Math.floor(sec % 60);
  const millis = Math.round((sec - Math.floor(sec)) * 1000);
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(
    2,
    "0"
  )}:${String(seconds).padStart(2, "0")},${String(millis).padStart(3, "0")}`;
}

export function buildSrtContent(
  offsetSec = 0,
  cues: CaptionCue[] = CAPTION_CUES
): string {
  return cues
    .map((cue, idx) => {
      const start = Math.max(0, cue.startSec + offsetSec);
      const end = Math.max(start + 0.2, cue.endSec + offsetSec);
      return `${idx + 1}\n${formatSrtTime(start)} --> ${formatSrtTime(end)}\n${
        cue.text
      }\n`;
    })
    .join("\n");
}

export interface AudioFileMetadata {
  fileName: string;
  fileSizeBytes: number;
  format: string;
  durationSec: number;
  sampleRate: number | null;
  channels: number | null;
  bitsPerSample: number | null;
}

function readAscii(view: DataView, offset: number, length: number): string {
  let out = "";
  for (let i = 0; i < length && offset + i < view.byteLength; i++) {
    out += String.fromCharCode(view.getUint8(offset + i));
  }
  return out;
}

function parseWavHeaderChunks(buffer: ArrayBuffer): {
  sampleRate: number | null;
  channels: number | null;
  bitsPerSample: number | null;
  durationSec: number | null;
} {
  if (buffer.byteLength < 44) {
    return { sampleRate: null, channels: null, bitsPerSample: null, durationSec: null };
  }

  const view = new DataView(buffer);
  if (readAscii(view, 0, 4) !== "RIFF" || readAscii(view, 8, 4) !== "WAVE") {
    return { sampleRate: null, channels: null, bitsPerSample: null, durationSec: null };
  }

  let offset = 12;
  let sampleRate: number | null = null;
  let channels: number | null = null;
  let bitsPerSample: number | null = null;
  let byteRate = 0;
  let dataChunkSize = 0;

  while (offset + 8 <= view.byteLength) {
    const chunkId = readAscii(view, offset, 4);
    const chunkSize = view.getUint32(offset + 4, true);
    const dataStart = offset + 8;

    if (chunkId === "fmt " && dataStart + 16 <= view.byteLength) {
      channels = view.getUint16(dataStart + 2, true);
      sampleRate = view.getUint32(dataStart + 4, true);
      const headerByteRate = view.getUint32(dataStart + 8, true);
      bitsPerSample = view.getUint16(dataStart + 14, true);
      const computedByteRate =
        channels && sampleRate && bitsPerSample
          ? sampleRate * channels * (bitsPerSample / 8)
          : 0;
      byteRate = computedByteRate > 0 ? computedByteRate : headerByteRate;
    } else if (chunkId === "data") {
      dataChunkSize = chunkSize;
      break;
    }

    const step = chunkSize + (chunkSize % 2);
    if (step <= 0) break;
    offset = dataStart + step;
  }

  const durationSec =
    byteRate > 0 && dataChunkSize > 0 ? dataChunkSize / byteRate : null;

  return { sampleRate, channels, bitsPerSample, durationSec };
}

function probeMediaElementDuration(blob: Blob): Promise<number> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(blob);
    const audio = new Audio();
    audio.preload = "metadata";

    const cleanup = () => {
      audio.onloadedmetadata = null;
      audio.onerror = null;
      URL.revokeObjectURL(objectUrl);
    };

    audio.onloadedmetadata = () => {
      const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
      cleanup();
      resolve(dur);
    };

    audio.onerror = () => {
      cleanup();
      reject(new Error("ไม่สามารถอ่านข้อมูลไฟล์เสียงนี้ได้"));
    };

    audio.src = objectUrl;
  });
}

/**
 * Extracts duration and audio metadata (sample rate, channels, bit depth)
 * from an uploaded .wav or other audio file without loading the whole file
 * into uncompressed PCM memory.
 */
export async function getAudioDuration(
  file: Blob,
  explicitName?: string
): Promise<AudioFileMetadata> {
  const fileName =
    explicitName || (file instanceof File ? file.name : "uploaded_audio.wav");
  const extMatch = fileName.match(/\.([a-z0-9]+)$/i);
  const format = (extMatch?.[1] || file.type.split("/")[1] || "AUDIO").toUpperCase();

  const headerSlice = await file.slice(0, 131072).arrayBuffer();
  const wavMeta = parseWavHeaderChunks(headerSlice);

  let elementDuration = 0;
  try {
    elementDuration = await probeMediaElementDuration(file);
  } catch (err) {
    if (!wavMeta.durationSec) {
      throw err;
    }
  }

  const durationSec =
    elementDuration > 0
      ? elementDuration
      : wavMeta.durationSec && Number.isFinite(wavMeta.durationSec)
      ? wavMeta.durationSec
      : 0;

  return {
    fileName,
    fileSizeBytes: file.size,
    format,
    durationSec,
    sampleRate: wavMeta.sampleRate,
    channels: wavMeta.channels,
    bitsPerSample: wavMeta.bitsPerSample,
  };
}

