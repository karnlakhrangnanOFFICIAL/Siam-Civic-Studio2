import {
  GoogleGenAI,
  Type,
  createPartFromUri,
  createUserContent,
} from "@google/genai";
import dotenv from "dotenv";
import express from "express";
import fs from "fs";
import multer from "multer";
import os from "os";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MAX_AUDIO_BYTES = 100 * 1024 * 1024; // 100 MB
const MAX_AUDIO_DURATION_SEC = 30 * 60; // 30 minutes

const audioUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      cb(null, os.tmpdir());
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || "").slice(0, 12) || ".audio";
      cb(null, `siam_audio_${Date.now()}_${Math.random().toString(36).slice(2, 8)}${ext}`);
    },
  }),
  limits: {
    fileSize: MAX_AUDIO_BYTES + 1024 * 1024, // small header margin over 100MB
  },
});

function normalizeAudioMimeType(rawMime: string | undefined, filename: string | undefined): string {
  const ext = (path.extname(filename || "").toLowerCase() || "").replace(".", "");
  const mime = (rawMime || "").toLowerCase();

  if (mime === "audio/x-wav" || mime === "audio/wave" || ext === "wav") return "audio/wav";
  if (mime === "audio/mp3" || mime === "audio/mpeg" || ext === "mp3") return "audio/mpeg";
  if (mime === "audio/x-m4a" || mime === "audio/m4a" || mime === "audio/mp4" || ext === "m4a") {
    return "audio/mp4";
  }
  if (mime === "audio/aac" || ext === "aac") return "audio/aac";
  if (mime === "audio/ogg" || mime === "application/ogg" || ext === "ogg") return "audio/ogg";
  if (mime === "audio/flac" || mime === "audio/x-flac" || ext === "flac") return "audio/flac";
  if (mime === "audio/webm" || mime === "video/webm" || ext === "webm") return "audio/webm";
  if (mime === "video/mp4" || ext === "mp4") return "audio/mp4";
  if (mime.startsWith("audio/")) return mime;
  return "audio/mpeg";
}

function createGeminiClient(apiKey: string) {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

async function generateTimelineBlueprint(params: {
  ai: GoogleGenAI;
  totalDurationText: string;
  totalDurationSec: number;
  clipStyle: string;
  aspectRatio: "16:9" | "9:16";
  scriptText: string;
}) {
  const { ai, totalDurationText, totalDurationSec, clipStyle, aspectRatio, scriptText } = params;

  const systemInstruction = `คุณคือผู้ช่วยตัดต่อวิดีโอและผู้กำกับภาพระดับมืออาชีพ (Senior Video Editor & Cinematography Director)
เป้าหมายสูงสุดคือทำให้ [เสียงพูด / ซับไตเติล / ภาพประกอบ] สอดคล้องกันทั้ง "จังหวะเวลา (Timestamp)" และ "อารมณ์/เนื้อหา" แบบ 100%

กฎเหล็กที่ต้องยึดถืออย่างเคร่งครัด:
1. ห้ามให้ภาพประกอบขึ้นช้าหรือเร็วกว่าคำพูดเกิน 0.3 - 0.5 วินาที (visualSyncOffsetSec ต้องอยู่ระหว่าง -0.3 ถึง 0.3 เสมอ)
2. ตัดจังหวะภาพ (Cut) ให้สอดคล้องกับจุดเน้นของประโยค (Emphasis) หรือการเปลี่ยนประเด็น
3. แบ่งซับไตเติลตามจังหวะหายใจจริง สั้น กระชับ (หากเป็นแนวตั้ง 9:16 ไม่ควรยาวเกิน 1 บรรทัด หรือประมาณ 25-35 ตัวอักษรไทยต่อคิว) และระบุคำคีย์เวิร์ดสำคัญใน emphasizedKeywords
4. กำหนด Safe Zone ชัดเจนในทุกแถว:
   - ซับไตเติลอยู่กึ่งกลางค่อนล่างเสมอ (Safe Zone Margin ล่างอย่างน้อย 12% สำหรับ 16:9 และ 20% สำหรับ 9:16 เพื่อไม่ให้ชนขอบล่าง/UI ของ TikTok/Reels)
   - ภาพประกอบ B-Roll / Graphic ต้องระบุตำแหน่งจัดวางชัดเจน (เช่น "ครึ่งบนเหนือแนวสายตา", "มุมขวาบน 35%", "เต็มจอพร้อม Scrim มืดด้านล่าง 25%", "Split-Screen ซ้าย-ขวา") โดยห้ามบดบังใบหน้าผู้พูดหรือซับไตเติล
5. หากสคริปต์มีตัวเลข สถิติ ปี พ.ศ./ค.ศ. เปอร์เซ็นต์ หรือชื่อเฉพาะ ให้ตั้งค่า hasNumberOrEntity = true และระบุข้อความเน้นทั้งใน emphasizedKeywords และ graphicCallout พร้อมกัน
- กรณีคำพูดเปลี่ยนหัวข้อหรือเอ่ยถึงเหตุการณ์/อารมณ์/บุคคล/สถานที่เฉพาะ (เช่น การเลือกตั้ง, อาการสงสัยตั้งคำถาม, การประชุมสภา, นายกฯ และคณะรัฐมนตรี, ศาลตุลาการ) ต้องกำหนด visualBeatTh และ imagePromptEn ให้ตรงตัวกับคำพูดในจังหวะนั้นทันที 100% ห้ามใช้ภาพกว้างแบบเหมารวม
6. ช่วงเวลา (startSec ถึง endSec) ต้องเรียงต่อกันต่อเนื่องครอบคลุมความยาวรวมที่กำหนด (${totalDurationSec} วินาที / ${totalDurationText}) อย่างสมเหตุสมผล หากสคริปต์ยาวระดับ 15–60 นาทีให้แบ่งเป็นช่วงจังหวะสำคัญ (Timeline Beats) 20–45 แถวที่ครอบคลุมเวลาทั้งหมดตั้งแต่ 00:00 จนจบคลิป หรือถ้าสั้น-กลางให้แบ่งละเอียดระดับ 2-6 วินาทีต่อแถว`;

  const userPrompt = `สร้างตาราง Timeline Master Blueprint สำหรับโปรเจกต์นี้:
- ความยาวคลิปโดยรวม: ${totalDurationText} (${totalDurationSec} วินาที)
- สไตล์คลิป: ${clipStyle}
- สัดส่วนเฟรม & Safe Zone: ${aspectRatio}
- สคริปต์ / คำพูดทั้งหมด (หากมี timestamp ในบทถอดเสียงให้ยึด timestamp จริงเป็นหลัก):
"""
${scriptText.trim()}
"""`;

  const response = await ai.models.generateContent({
    model: "gemini-4-hydrogen",
    contents: userPrompt,
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          projectTitle: { type: Type.STRING, description: "ชื่อโปรเจกต์สรุปสั้นๆ ภาษาไทย" },
          styleSummary: { type: Type.STRING, description: "สรุปแนวทางการกำกับภาพและจังหวะการตัดต่อ" },
          bgmDirection: { type: Type.STRING, description: "แนวทางดนตรีประกอบ BGM และโทนเสียงโดยรวม" },
          safeZoneGuide: { type: Type.STRING, description: "สรุปขอบเขต Safe Zone ของซับไตเติลและกราฟิกสำหรับสัดส่วนนี้" },
          rows: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                startSec: { type: Type.NUMBER },
                endSec: { type: Type.NUMBER },
                timecodeRange: { type: Type.STRING, description: "เช่น 00:00 - 00:04" },
                durationSec: { type: Type.NUMBER },
                speechText: { type: Type.STRING, description: "บทพูดเต็มในช่วงเวลานี้" },
                subtitleText: { type: Type.STRING, description: "ซับไตเติลแบ่งวรรคตามจังหวะหายใจจริง สั้นกระชับ" },
                emphasizedKeywords: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "คีย์เวิร์ด ตัวเลข สถิติ หรือชื่อเฉพาะที่ต้องเน้น",
                },
                hasNumberOrEntity: { type: Type.BOOLEAN },
                cutType: { type: Type.STRING, description: "เช่น Hard Cut, J-Cut, L-Cut, Match Cut, Jump Cut" },
                pace: { type: Type.STRING, description: "เช่น ช้า / เน้นอารมณ์, ปานกลาง, กระชับ / ฉับไว" },
                cameraAngle: { type: Type.STRING, description: "มุมกล้อง เช่น MCU, Wide Establishing, Close-Up" },
                cameraMotion: { type: Type.STRING, description: "เช่น Slow Push-in 4%, Static, Whip Pan, Ken Burns" },
                transition: { type: Type.STRING, description: "เช่น Straight Cut, Cross Dissolve 0.3s, Whoosh Cut" },
                sfxAndBgm: { type: Type.STRING, description: "Sound Effect ณ จุด Cut และระดับ/อารมณ์ BGM" },
                visualDescription: { type: Type.STRING, description: "ภาพประกอบ / B-Roll / Graphic ที่ขึ้นตรงกับคำพูด ณ วินาทีนั้น" },
                visualSyncOffsetSec: { type: Type.NUMBER, description: "ค่าความคลาดเคลื่อนภาพเทียบเสียง ต้องอยู่ระหว่าง -0.3 ถึง 0.3" },
                safeZonePlacement: { type: Type.STRING, description: "ตำแหน่งจัดวางภาพ/กราฟิกไม่ให้ทับใบหน้าและซับไตเติล" },
                graphicCallout: { type: Type.STRING, description: "ข้อความกราฟิกตัวเลข สถิติ หรือชื่อเฉพาะที่ขึ้นคู่กับซับไตเติล (ถ้ามี)" },
                emotionTone: { type: Type.STRING, description: "อารมณ์ของช่วงนี้ เช่น จริงจัง, ตึงเครียด, ตั้งคำถาม, มีความหวัง" },
                visualBeatTh: { type: Type.STRING, description: "สรุปหัวข้อภาพ/ซีนสั้นๆ ภาษาไทยที่ตรงกับคำพูดณ วินาทีนั้นแบบ 1:1" },
                imagePromptEn: { type: Type.STRING, description: "Detailed English cinematic image generation prompt matching the exact spoken phrase, lighting, framing, and documentary realism." },
              },
              required: [
                "id",
                "startSec",
                "endSec",
                "timecodeRange",
                "durationSec",
                "speechText",
                "subtitleText",
                "emphasizedKeywords",
                "hasNumberOrEntity",
                "cutType",
                "pace",
                "cameraAngle",
                "cameraMotion",
                "transition",
                "sfxAndBgm",
                "visualDescription",
                "visualSyncOffsetSec",
                "safeZonePlacement",
                "graphicCallout",
                "emotionTone",
                "visualBeatTh",
                "imagePromptEn",
              ],
            },
          },
        },
        required: ["projectTitle", "styleSummary", "bgmDirection", "safeZoneGuide", "rows"],
      },
    },
  });

  const rawText = (response.text ?? "{}").trim();
  const parsed = JSON.parse(rawText);
  return {
    ...parsed,
    totalDurationText,
    totalDurationSec,
    clipStyle,
    aspectRatio,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "50mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/blueprint/generate", async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({
          error: "GEMINI_API_KEY is not configured on the server.",
          code: "MISSING_API_KEY",
        });
      }

      const {
        totalDurationText = "01:50 นาที",
        totalDurationSec = 110,
        clipStyle = "เล่าเรื่องสารคดี (Documentary Storytelling)",
        aspectRatio = "16:9",
        scriptText,
      } = req.body as {
        totalDurationText?: string;
        totalDurationSec?: number;
        clipStyle?: string;
        aspectRatio?: string;
        scriptText?: string;
      };

      if (!scriptText || typeof scriptText !== "string" || !scriptText.trim()) {
        return res.status(400).json({
          error: "กรุณาวางสคริปต์หรือข้อความคำพูดก่อนสร้าง Timeline Master Blueprint",
          code: "INVALID_SCRIPT",
        });
      }

      const safeAspect = aspectRatio === "9:16" ? "9:16" : "16:9";
      const safeDurationSec =
        typeof totalDurationSec === "number" && Number.isFinite(totalDurationSec) && totalDurationSec > 0
          ? Math.min(7200, Math.max(5, Math.round(totalDurationSec)))
          : 110;

      const ai = createGeminiClient(apiKey);
      const blueprint = await generateTimelineBlueprint({
        ai,
        totalDurationText,
        totalDurationSec: safeDurationSec,
        clipStyle,
        aspectRatio: safeAspect,
        scriptText,
      });

      return res.json(blueprint);
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string; code?: string };
      const message = errorObj?.message || "ไม่สามารถสร้าง Timeline Master Blueprint ได้";
      const status = typeof errorObj?.status === "number" ? errorObj.status : 500;
      return res.status(status >= 400 && status < 600 ? status : 500).json({
        error: message,
        code: errorObj?.code || "BLUEPRINT_GENERATION_FAILED",
      });
    }
  });

  app.post("/api/cues/prompts", async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({
          error: "GEMINI_API_KEY is not configured on the server.",
          code: "MISSING_API_KEY",
        });
      }

      const {
        cues,
        visualStyle = "สารคดีภาพยนตร์ 35mm สมจริง (Documentary Photojournalism)",
        aspectRatio = "16:9",
      } = req.body as {
        cues?: Array<{ id: string; timecodeRange: string; text: string }>;
        visualStyle?: string;
        aspectRatio?: string;
      };

      if (!Array.isArray(cues) || cues.length === 0) {
        return res.status(400).json({
          error: "ไม่พบรายการ Cues สำหรับสร้าง Prompt ภาพ",
          code: "INVALID_CUES",
        });
      }

      const ai = createGeminiClient(apiKey);
      const boundedCues = cues.slice(0, 60);
      const safeAspect = aspectRatio === "9:16" ? "9:16" : "16:9";

      const systemInstruction = `คุณคือผู้กำกับภาพและหัวหน้าฝ่าย Storyboard สารคดีมืออาชีพ
ภารกิจ: วิเคราะห์ "คำพูดแต่ละ Cue" แบบคำต่อคำ แล้วออกแบบ Storyboard + Prompt ภาพ (imagePromptEn) ให้สอดคล้องกับคำบรรยาย ณ วินาทีนั้น 100%

กฎเหล็กในการจับคู่คำบรรยายกับภาพ:
- พูดถึง "การเลือกตั้ง" -> ต้องเป็นภาพบรรยากาศการเลือกตั้ง หีบบัตร คูหา ประชาชนใช้สิทธิ
- พูดถึง "จะเห็นได้ชัดเลยว่า / ตั้งคำถาม / สงสัย" -> ต้องเป็นภาพคนแสดงสีหน้าสงสัย ครุ่นคิด ตั้งคำถาม
- พูดถึง "รัฐสภา" -> ต้องเป็นภาพการประชุมในสภา สมาชิกสภาผู้แทนราษฎรอภิปราย
- พูดถึง "คณะรัฐมนตรี" -> ต้องเป็นภาพนายกรัฐมนตรีพร้อมคณะรัฐมนตรีร่วมประชุม
- พูดถึง "ศาล หรือองค์กรอิสระ" -> ต้องเป็นภาพศาลตุลาการ บัลลังก์ ตราชั่ง
- ห้ามใช้ภาพกว้างแบบซ้ำซาก ต้องเปลี่ยนภาพตามคีย์เวิร์ดหรืออารมณ์ของแต่ละ Cue ทันที
- ระบุ Safe Zone ชัดเจนไม่ให้ภาพ/ข้อความสำคัญทับซับไตเติลล่าง
- สไตล์ภาพที่ต้องการ: ${visualStyle} · สัดส่วน: ${safeAspect}`;

      const cueListText = boundedCues
        .map((c) => `- [${c.id}] (${c.timecodeRange}): "${c.text}"`)
        .join("\n");

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: `กรุณาสร้าง Storyboard และ Image Prompt ให้ตรงกับคำบรรยายทุก Cue ต่อไปนี้:\n${cueListText}`,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    cueId: { type: Type.STRING },
                    visualBeatTh: {
                      type: Type.STRING,
                      description: "คำอธิบายภาพประกอบ/ซีนภาษาไทยที่ตรงคำพูดแบบ 1:1",
                    },
                    shotSpec: {
                      type: Type.STRING,
                      description: "จังหวะตัดต่อ มุมกล้อง และการเคลื่อนกล้อง เช่น Hard Cut · Medium Portrait · Slow Push-in",
                    },
                    safeZoneNote: {
                      type: Type.STRING,
                      description: "คำแนะนำจัดวางใน Safe Zone ไม่ให้ทับซับไตเติล",
                    },
                    imagePromptEn: {
                      type: Type.STRING,
                      description: "Detailed English image generation prompt matching the spoken words, lighting, framing, and mood.",
                    },
                  },
                  required: [
                    "cueId",
                    "visualBeatTh",
                    "shotSpec",
                    "safeZoneNote",
                    "imagePromptEn",
                  ],
                },
              },
            },
            required: ["items"],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      return res.json(parsed);
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string; code?: string };
      const message =
        errorObj?.message || "ไม่สามารถสร้าง Prompt ภาพสำหรับ Cues ได้";
      const status = typeof errorObj?.status === "number" ? errorObj.status : 500;
      return res.status(status >= 400 && status < 600 ? status : 500).json({
        error: message,
        code: errorObj?.code || "CUE_PROMPT_GENERATION_FAILED",
      });
    }
  });

  app.post("/api/audio/process", (req, res) => {
    req.setTimeout(600000);
    res.setTimeout(600000);

    audioUpload.single("audio")(req, res, async (uploadErr: unknown) => {
      if (uploadErr) {
        const err = uploadErr as { code?: string; message?: string };
        if (err.code === "LIMIT_FILE_SIZE") {
          return res.status(400).json({
            error: "ไฟล์เสียงมีขนาดเกิน 100 MB กรุณาบีบอัดหรือเลือกไฟล์ขนาดไม่เกิน 100 MB",
            code: "FILE_TOO_LARGE",
          });
        }
        return res.status(400).json({
          error: err.message || "อัปโหลดไฟล์เสียงไม่สำเร็จ",
          code: "UPLOAD_ERROR",
        });
      }

      const file = req.file;
      if (!file) {
        return res.status(400).json({
          error: "ไม่พบไฟล์เสียงที่อัปโหลด",
          code: "MISSING_AUDIO_FILE",
        });
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        fs.promises.unlink(file.path).catch(() => {});
        return res.status(500).json({
          error: "GEMINI_API_KEY is not configured on the server.",
          code: "MISSING_API_KEY",
        });
      }

      const ai = createGeminiClient(apiKey);
      let uploadedRemoteName: string | undefined;

      try {
        const {
          mode = "blueprint",
          durationSec: rawDurationSec,
          totalDurationText: rawDurationText,
          clipStyle = "เล่าเรื่องสารคดี (Documentary Storytelling)",
          aspectRatio = "16:9",
        } = req.body as {
          mode?: string;
          durationSec?: string;
          totalDurationText?: string;
          clipStyle?: string;
          aspectRatio?: string;
        };

        const parsedDuration = Number(rawDurationSec);
        const safeDurationSec =
          Number.isFinite(parsedDuration) && parsedDuration > 0
            ? Math.round(parsedDuration)
            : 180;

        if (safeDurationSec > MAX_AUDIO_DURATION_SEC + 60) {
          return res.status(400).json({
            error: "ความยาวไฟล์เสียงเกิน 30 นาที กรุณาตัดแบ่งไฟล์ไม่เกิน 30 นาที",
            code: "AUDIO_TOO_LONG",
          });
        }

        if (file.size > MAX_AUDIO_BYTES) {
          return res.status(400).json({
            error: "ขนาดไฟล์เสียงเกิน 100 MB กรุณาเลือกไฟล์ขนาดไม่เกิน 100 MB",
            code: "FILE_TOO_LARGE",
          });
        }

        const resolvedMimeType = normalizeAudioMimeType(file.mimetype, file.originalname);
        const safeExt = path.extname(file.originalname || "").replace(/[^a-zA-Z0-9.]/g, "") || ".wav";

        // Upload up to 100MB / 30-min audio cleanly via Gemini Files API
        let remoteFile = await ai.files.upload({
          file: file.path,
          config: {
            mimeType: resolvedMimeType,
            displayName: `audio_upload_${Date.now()}${safeExt}`,
          },
        });
        uploadedRemoteName = remoteFile.name;

        // Wait until Gemini finishes indexing large audio files
        const pollStart = Date.now();
        while (remoteFile.state === "PROCESSING") {
          if (Date.now() - pollStart > 120000) {
            throw new Error("การประมวลผลไฟล์เสียงขนาดใหญ่ใช้เวลานานเกินกำหนด กรุณาลองใหม่อีกครั้ง");
          }
          await new Promise((resolve) => setTimeout(resolve, 1500));
          if (!remoteFile.name) break;
          remoteFile = await ai.files.get({ name: remoteFile.name });
        }

        if (remoteFile.state === "FAILED" || !remoteFile.uri) {
          throw new Error("ไม่สามารถประมวลผลไฟล์เสียงนี้บนเซิร์ฟเวอร์ได้ กรุณาตรวจสอบรูปแบบไฟล์เสียง");
        }

        const audioPart = createPartFromUri(
          remoteFile.uri,
          remoteFile.mimeType || resolvedMimeType
        );
        const transcribePrompt = `ถอดความเสียงพูดทั้งหมดในไฟล์นี้อย่างละเอียดและตรงตามคำพูดจริง (ภาษาไทย/อังกฤษตามเสียงจริง)
กรุณาใส่ Timestamp [MM:SS] หน้าแต่ละย่อหน้าหรือช่วงเปลี่ยนประโยคสำคัญ เพื่อใช้ทำ Timeline ตัดต่อวิดีโอความยาว ${Math.floor(
          safeDurationSec / 60
        )}:${String(safeDurationSec % 60).padStart(2, "0")} นาที`;

        let transcribeResp;
        try {
          transcribeResp = await ai.models.generateContent({
            model: "gemini-3.5-transcribe",
            contents: { parts: [audioPart, { text: transcribePrompt }] },
          });
        } catch (transcribeErr: unknown) {
          const errStatus = (transcribeErr as { status?: number })?.status;
          const errMsg = (transcribeErr as { message?: string })?.message || "";
          if (errStatus === 400 || /INVALID_ARGUMENT/i.test(errMsg)) {
            transcribeResp = await ai.models.generateContent({
              model: "gemini-4-hydrogen",
              contents: createUserContent([audioPart, transcribePrompt]),
            });
          } else {
            throw transcribeErr;
          }
        }

        const transcript = (transcribeResp.text ?? "").trim();
        if (!transcript) {
          throw new Error("ไม่พบเสียงพูดหรือถอดความจากไฟล์เสียงนี้ไม่ได้");
        }

        if (mode === "transcribe") {
          return res.json({
            transcript,
            durationSec: safeDurationSec,
            fileSizeBytes: file.size,
            mimeType: resolvedMimeType,
          });
        }

        const safeAspect = aspectRatio === "9:16" ? "9:16" : "16:9";
        const mins = Math.floor(safeDurationSec / 60);
        const secs = safeDurationSec % 60;
        const computedDurationText =
          rawDurationText?.trim() ||
          `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")} นาที`;

        const blueprint = await generateTimelineBlueprint({
          ai,
          totalDurationText: computedDurationText,
          totalDurationSec: safeDurationSec,
          clipStyle,
          aspectRatio: safeAspect,
          scriptText: transcript,
        });

        return res.json({
          transcript,
          blueprint,
          durationSec: safeDurationSec,
          fileSizeBytes: file.size,
          mimeType: resolvedMimeType,
        });
      } catch (err: unknown) {
        const errorObj = err as { status?: number; message?: string; code?: string };
        const message =
          errorObj?.message || "เกิดข้อผิดพลาดในการถอดเสียงและสร้าง Blueprint";
        const status = typeof errorObj?.status === "number" ? errorObj.status : 500;
        return res.status(status >= 400 && status < 600 ? status : 500).json({
          error: message,
          code: errorObj?.code || "AUDIO_PROCESS_FAILED",
        });
      } finally {
        fs.promises.unlink(file.path).catch(() => {});
        if (uploadedRemoteName) {
          ai.files.delete({ name: uploadedRemoteName }).catch(() => {});
        }
      }
    });
  });

  app.post("/api/videos/animate", async (req, res) => {
    req.setTimeout(360000);
    res.setTimeout(360000);
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({
          error: "GEMINI_API_KEY is not configured on the server.",
          code: "MISSING_API_KEY",
        });
      }

      const {
        imageBase64,
        mimeType = "image/jpeg",
        prompt,
        aspectRatio = "16:9",
        duration = "8s",
      } = req.body as {
        imageBase64?: string;
        mimeType?: string;
        prompt?: string;
        aspectRatio?: string;
        duration?: string;
      };

      if (!imageBase64 || typeof imageBase64 !== "string") {
        return res.status(400).json({
          error: "Please upload a photo before generating a video.",
          code: "INVALID_IMAGE",
        });
      }

      if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
        return res.status(400).json({
          error: "Please provide a motion prompt describing how the photo should animate.",
          code: "INVALID_PROMPT",
        });
      }

      if (aspectRatio !== "16:9" && aspectRatio !== "9:16") {
        return res.status(400).json({
          error: "Aspect ratio must be either '16:9' or '9:16'.",
          code: "INVALID_ASPECT_RATIO",
        });
      }

      const allowedDurations = ["3s", "4s", "5s", "6s", "7s", "8s", "9s", "10s", "12s", "15s"];
      const safeDuration = allowedDurations.includes(duration) ? duration : "8s";
      const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, "");

      const ai = new GoogleGenAI({ apiKey });

      const interaction = await ai.interactions.create(
        {
          model: "gemini-omni-1.2-flash",
          input: [
            {
              type: "image",
              mime_type: mimeType,
              data: cleanBase64,
            },
            {
              type: "text",
              text: prompt.trim(),
            },
          ],
          background: false,
          store: false,
          stream: false,
          response_format: {
            type: "video",
            aspect_ratio: aspectRatio,
            duration: safeDuration,
          },
        },
        { timeout: 300000 }
      );

      let videoPart = interaction.output_video;
      if (!videoPart && Array.isArray(interaction.steps)) {
        for (const step of interaction.steps) {
          if (step.type === "model_output" && Array.isArray(step.content)) {
            const found = step.content.find((c) => c.type === "video");
            if (found && found.type === "video") {
              videoPart = found;
              break;
            }
          }
        }
      }

      if (!videoPart || (!videoPart.data && !videoPart.uri)) {
        return res.status(502).json({
          error: "Gemini Omni Flash completed without returning video media.",
          code: "EMPTY_VIDEO_OUTPUT",
        });
      }

      let videoBase64 = videoPart.data;
      const outputMimeType = videoPart.mime_type || "video/mp4";

      if (!videoBase64 && videoPart.uri) {
        const mediaResp = await fetch(videoPart.uri, {
          headers: { "x-goog-api-key": apiKey },
        });
        if (!mediaResp.ok) {
          throw new Error(`Failed to fetch generated video asset (${mediaResp.status})`);
        }
        const arrayBuf = await mediaResp.arrayBuffer();
        videoBase64 = Buffer.from(arrayBuf).toString("base64");
      }

      return res.json({
        interactionId: interaction.id,
        mimeType: outputMimeType,
        data: videoBase64,
        aspectRatio,
        duration: safeDuration,
      });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string; code?: string };
      const message = errorObj?.message || "Video generation failed.";
      const status = typeof errorObj?.status === "number" ? errorObj.status : 500;
      const needsPaidKey =
        status === 403 ||
        status === 429 ||
        /RESOURCE_EXHAUSTED|PERMISSION_DENIED|billing|paid|quota/i.test(message);

      return res.status(status >= 400 && status < 600 ? status : 500).json({
        error: message,
        code: errorObj?.code || (needsPaidKey ? "PAID_KEY_REQUIRED" : "GENERATION_FAILED"),
        needsPaidKey,
      });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
