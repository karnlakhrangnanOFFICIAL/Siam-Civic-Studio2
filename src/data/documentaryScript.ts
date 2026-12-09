export const AUDIO_ASSET_PATH =
  "/assets/aistudio/_______________________________________________________277395f2.wav";

export const DOCUMENTARY_TITLE = "สถาบันการเมืองส่วนกลางในระบอบประชาธิปไตย";
export const DOCUMENTARY_SUBTITLE =
  "วิเคราะห์ภาวะเปราะบางและวิกฤตศรัทธาหลังการเลือกตั้งปี 2569 · ความยาว 01:50 นาที";

export const TOTAL_DURATION_SEC = 110; // Exact 01:50
export const NARRATION_START_SEC = 4.5; // Opening cover slate 00:00 -> 00:04.5

export type AspectRatio = "16:9" | "9:16";

export type VisualMotif =
  | "parliament"
  | "network"
  | "balance"
  | "livelihood"
  | "framework"
  | "horizon";

export interface DocumentaryScene {
  id: string;
  index: number;
  titleTh: string;
  titleEn: string;
  startSec: number;
  endSec: number;
  motif: VisualMotif;
  keyTakeaway: string;
  scriptExcerpt: string;
  suggestedPrompt: string;
  defaultImageKey?: "1" | "2" | "3";
}

export interface CaptionCue {
  id: string;
  startSec: number;
  endSec: number;
  text: string;
  sceneId: string;
  focusTag: string;
}

const cue = (
  id: string,
  wavStart: number,
  wavEnd: number,
  sceneId: string,
  focusTag: string,
  text: string
): CaptionCue => ({
  id,
  startSec: Number((NARRATION_START_SEC + wavStart).toFixed(2)),
  endSec: Number((NARRATION_START_SEC + wavEnd).toFixed(2)),
  sceneId,
  focusTag,
  text,
});

export const DOCUMENTARY_SCENES: DocumentaryScene[] = [
  {
    id: "scene-1",
    index: 1,
    titleTh: "บทนำ: รัฐสภาและวิกฤตศรัทธาหลังการเลือกตั้ง 2569",
    titleEn: "Parliament & Post-2026 Fragility",
    startSec: 0,
    endSec: 8.55,
    motif: "parliament",
    keyTakeaway:
      "รัฐสภา: สถาบันนิติบัญญัติส่วนกลางเผชิญภาวะเปราะบางหลังการเลือกตั้ง 2569",
    scriptExcerpt:
      "ถ้าเรามองภาพการเมืองไทยหลังการเลือกตั้งปี 2569 จะเห็นได้ชัดเลยว่า สถาบันการเมืองส่วนกลางของเรา ไม่ว่าจะเป็นรัฐสภา...",
    suggestedPrompt:
      "Cinematic view of the Thai Parliament building interior, neoclassical columns, warm lighting, editorial documentary grade.",
    defaultImageKey: "1",
  },
  {
    id: "scene-2",
    index: 2,
    titleTh: "คณะรัฐบาล: โครงสร้างอำนาจและแรงเสียดทานส่วนกลาง",
    titleEn: "Cabinet, Patronage & Coalition Friction",
    startSec: 8.55,
    endSec: 11.95,
    motif: "network",
    keyTakeaway:
      "คณะรัฐมนตรี: การบริหารราชการแผ่นดิน แรงเสียดทานและรัฐบาลผสม",
    scriptExcerpt:
      "...คณะรัฐมนตรี...",
    suggestedPrompt:
      "Editorial group portrait of government cabinet ministers in formal attire, professional studio lighting.",
    defaultImageKey: "2",
  },
  {
    id: "scene-3",
    index: 3,
    titleTh: "ศาลและองค์กรอิสระ: ความตึงเครียดเรื่องดุลอำนาจ",
    titleEn: "Courts, Independent Organs & Power Balance",
    startSec: 11.95,
    endSec: 40.5,
    motif: "balance",
    keyTakeaway:
      "ศาล หรือองค์กรอิสระต่าง ๆ: ดุลอำนาจและความตึงเครียดในระบอบประชาธิปไตย",
    scriptExcerpt:
      "...ศาล หรือองค์กรอิสระต่าง ๆ กำลังเจอกับภาวะเปราะบางและวิกฤตศรัทธาอย่างหนัก... แทนที่สถาบันเหล่านี้จะทำหน้าที่เป็นแกนกลางในการฟังเสียงประชาชน...",
    suggestedPrompt:
      "Documentary shot of judiciary judges and scale of justice, solemn and rigorous aesthetic.",
    defaultImageKey: "3",
  },
  {
    id: "scene-4",
    index: 4,
    titleTh: "ผลกระทบต่อปากท้องและประชาธิปไตย",
    titleEn: "Livelihoods & Structural Stagnation",
    startSec: 40.5,
    endSec: 69.75,
    motif: "livelihood",
    keyTakeaway:
      "นโยบายแก้ค่าครองชีพสะดุด ประชาธิปไตยเสี่ยงติดวังวนความขัดแย้งซ้ำซาก",
    scriptExcerpt:
      "ความเปราะบางของสถาบันการเมืองส่วนกลาง ไม่ได้ส่งผลกระทบเพียงแค่ความผันผวนในระดับชนชั้นนำ หรือเกมต่อรองในสภา แต่ลามไปถึงวิถีชีวิต เศรษฐกิจปากท้อง และความเชื่อมั่นของประชาชนทั้งประเทศ...",
    suggestedPrompt:
      "Atmospheric Bangkok street scene at dusk with commuters, documentary realism.",
    defaultImageKey: "3",
  },
  {
    id: "scene-5",
    index: 5,
    titleTh: "กรอบวิเคราะห์ทางรัฐศาสตร์เชิงระบบ",
    titleEn: "Systematic Analytical Framework",
    startSec: 69.75,
    endSec: 92.7,
    motif: "framework",
    keyTakeaway:
      "ปูพื้นความหมาย สภาพปัญหา สาเหตุเชิงทฤษฎี และผลกระทบต่อระบบราชการ",
    scriptExcerpt:
      "โครงสร้างเนื้อหานี้ จึงมุ่งวิเคราะห์ปัญหาของสถาบันการเมืองส่วนกลาง ในบริบทการเมืองไทยร่วมสมัยอย่างเป็นระบบ โดยเริ่มต้นจากการปูพื้นความหมายและบทบาทเชิงโครงสร้าง...",
    suggestedPrompt:
      "Top-down editorial close-up of architectural blueprints and analytical charts on oak desk.",
    defaultImageKey: "1",
  },
  {
    id: "scene-6",
    index: 6,
    titleTh: "ยุทธศาสตร์ฟื้นฟูความเชื่อมั่นระยะยาว",
    titleEn: "Long-Term Democratic Renewal",
    startSec: 92.7,
    endSec: 110,
    motif: "horizon",
    keyTakeaway:
      "แนวทางแก้ไขและยุทธศาสตร์เพื่อวางรากฐานประชาธิปไตยไทยอย่างยั่งยืน",
    scriptExcerpt:
      "ไปจนถึง แนวทางแก้ไขและยุทธศาสตร์ เพื่อฟื้นฟูความน่าเชื่อถือ และวางรากฐานประชาธิปไตยไทยในระยะยาว",
    suggestedPrompt:
      "Golden sunrise light streaming through modern civic colonnade onto public plaza.",
    defaultImageKey: "1",
  },
];

// Precision-aligned verbatim captions mapped directly to detected WAV speech boundaries (0.00s -> 100.51s)
export const CAPTION_CUES: CaptionCue[] = [
  {
    id: "cue-intro",
    startSec: 0,
    endSec: NARRATION_START_SEC,
    sceneId: "scene-1",
    focusTag: "cover",
    text: "สถาบันการเมืองส่วนกลางในระบอบประชาธิปไตย · บทวิเคราะห์หลังการเลือกตั้งปี 2569",
  },
  cue("cue-01", 0.0, 3.72, "scene-1", "election-2569", "ถ้าเรามองภาพการเมืองไทยหลังการเลือกตั้งปี 2569"),
  cue("cue-02", 3.72, 7.35, "scene-1", "questioning", "จะเห็นได้ชัดเลยว่า สถาบันการเมืองส่วนกลางของเรา ไม่ว่าจะเป็น"),
  cue("cue-03", 7.35, 8.55, "scene-1", "parliament", "รัฐสภา"),
  cue("cue-04", 8.55, 9.75, "scene-2", "cabinet", "คณะรัฐมนตรี"),
  cue("cue-05", 9.75, 11.95, "scene-3", "courts-independent", "ศาล หรือองค์กรอิสระต่าง ๆ"),
  cue("cue-06", 11.95, 15.55, "scene-3", "fragility", "กำลังเจอกับภาวะเปราะบางและวิกฤตศรัทธาอย่างหนัก"),

  cue("cue-07", 15.55, 19.75, "scene-3", "core-role", "แทนที่สถาบันเหล่านี้จะทำหน้าที่เป็นแกนกลางในการฟังเสียงประชาชน"),
  cue("cue-08", 19.75, 22.95, "scene-3", "core-role", "ออกกฎหมาย หรือขับเคลื่อนนโยบายได้อย่างมั่นคง"),
  cue("cue-09", 22.95, 27.25, "scene-3", "friction", "แต่โครงสร้างอำนาจส่วนกลางกลับเต็มไปด้วยปัญหาและแรงเสียดทาน"),
  cue("cue-10", 27.25, 30.35, "scene-3", "patronage", "ทั้งการพึ่งพาเครือข่ายอิทธิพลและระบบอุปถัมภ์"),
  cue("cue-11", 30.35, 32.7, "scene-3", "coalition", "การต่อรองผลประโยชน์ในรัฐบาลผสม"),
  cue("cue-12", 32.7, 36.0, "scene-3", "integrity", "ข้อกล่าวหาเรื่องความไม่โปร่งใสและผลประโยชน์ทับซ้อน"),

  cue("cue-13", 36.0, 38.55, "scene-3", "balance-tension", "ไปจนถึงความตึงเครียดเรื่องดุลอำนาจ"),
  cue("cue-14", 38.55, 40.75, "scene-3", "elected", "ระหว่างสถาบันที่มาจากการเลือกตั้ง"),
  cue("cue-15", 40.75, 44.55, "scene-4", "non-elected", "กับกลไกและองค์กรที่ไม่ได้ยึดโยงกับประชาชนโดยตรง"),

  cue("cue-16", 44.55, 47.1, "scene-4", "elite-level", "ความเปราะบางของสถาบันการเมืองส่วนกลาง"),
  cue("cue-17", 47.1, 50.6, "scene-4", "elite-level", "ไม่ได้ส่งผลกระทบเพียงแค่ความผันผวนในระดับชนชั้นนำ"),
  cue("cue-18", 50.6, 52.2, "scene-4", "elite-level", "หรือเกมต่อรองในสภา"),
  cue("cue-19", 52.2, 54.15, "scene-4", "daily-life", "แต่ลามไปถึงวิถีชีวิต"),
  cue("cue-20", 54.15, 55.6, "scene-4", "economy", "เศรษฐกิจปากท้อง"),
  cue("cue-21", 55.6, 58.4, "scene-4", "public-trust", "และความเชื่อมั่นของประชาชนทั้งประเทศ"),
  cue("cue-22", 58.4, 62.55, "scene-4", "policy-stall", "เมื่อการผลักดันนโยบายแก้ไขปัญหาโครงสร้างและค่าครองชีพ"),
  cue("cue-23", 62.55, 66.15, "scene-4", "policy-stall", "ต้องสะดุด หรือขาดความต่อเนื่อง"),
  cue("cue-24", 66.15, 69.75, "scene-4", "conflict-cycle", "การพัฒนาประชาธิปไตยไทย จึงเสี่ยงที่จะติดอยู่ในวังวนของความขัดแย้งซ้ำซาก"),

  cue("cue-25", 69.75, 71.35, "scene-5", "framework-intro", "โครงสร้างเนื้อหานี้"),
  cue("cue-26", 71.35, 74.45, "scene-5", "framework-intro", "จึงมุ่งวิเคราะห์ปัญหาของสถาบันการเมืองส่วนกลาง"),
  cue("cue-27", 74.45, 77.35, "scene-5", "framework-intro", "ในบริบทการเมืองไทยร่วมสมัยอย่างเป็นระบบ"),
  cue("cue-28", 77.35, 82.65, "scene-5", "stage-1", "โดยเริ่มต้นจากการปูพื้นความหมายและบทบาทเชิงโครงสร้างของสถาบันการเมืองส่วนกลาง"),
  cue("cue-29", 82.65, 84.95, "scene-5", "stage-2", "จากนั้น จึงไล่เรียงตั้งแต่"),
  cue("cue-30", 84.95, 87.4, "scene-5", "stage-2", "สภาพปัญหาที่ปรากฏในปัจจุบัน"),
  cue("cue-31", 87.4, 89.85, "scene-5", "stage-3", "สาเหตุเชิงทฤษฎีทางรัฐศาสตร์"),
  cue("cue-32", 89.85, 92.7, "scene-5", "stage-4", "ผลกระทบต่อสังคมและระบบราชการ"),

  cue("cue-33", 92.7, 95.8, "scene-6", "strategy", "ไปจนถึง แนวทางแก้ไขและยุทธศาสตร์"),
  cue("cue-34", 95.8, 97.55, "scene-6", "credibility", "เพื่อฟื้นฟูความน่าเชื่อถือ"),
  cue("cue-35", 97.55, 100.51, "scene-6", "long-term", "และวางรากฐานประชาธิปไตยไทยในระยะยาว"),
  {
    id: "cue-outro",
    startSec: 105.01,
    endSec: 110.0,
    sceneId: "scene-6",
    focusTag: "outro",
    text: "สถาบันการเมืองส่วนกลางในระบอบประชาธิปไตย · ความยาวรวม 01:50 นาที",
  },
];

export const FULL_USER_SCRIPT = `ถ้าเรามองภาพการเมืองไทยหลังการเลือกตั้งปี 2569 จะเห็นได้ชัดเลยว่า สถาบันการเมืองส่วนกลางของเรา ไม่ว่าจะเป็นรัฐสภา คณะรัฐมนตรี ศาล หรือองค์กรอิสระต่าง ๆ กำลังเจอกับภาวะเปราะบางและวิกฤตศรัทธาอย่างหนัก

แทนที่สถาบันเหล่านี้จะทำหน้าที่เป็นแกนกลางในการฟังเสียงประชาชน ออกกฎหมาย หรือขับเคลื่อนนโยบายได้อย่างมั่นคง แต่โครงสร้างอำนาจส่วนกลางกลับเต็มไปด้วยปัญหาและแรงเสียดทาน ทั้งการพึ่งพาเครือข่ายอิทธิพลและระบบอุปถัมภ์ การต่อรองผลประโยชน์ในรัฐบาลผสม ข้อกล่าวหาเรื่องความไม่โปร่งใสและผลประโยชน์ทับซ้อน ไปจนถึงความตึงเครียดเรื่องดุลอำนาจ ระหว่างสถาบันที่มาจากการเลือกตั้ง กับกลไกและองค์กรที่ไม่ได้ยึดโยงกับประชาชนโดยตรง

ความเปราะบางของสถาบันการเมืองส่วนกลาง ไม่ได้ส่งผลกระทบเพียงแค่ความผันผวนในระดับชนชั้นนำ หรือเกมต่อรองในสภา แต่ลามไปถึงวิถีชีวิต เศรษฐกิจปากท้อง และความเชื่อมั่นของประชาชนทั้งประเทศ เมื่อการผลักดันนโยบายแก้ไขปัญหาโครงสร้างและค่าครองชีพ ต้องสะดุด หรือขาดความต่อเนื่อง การพัฒนาประชาธิปไตยไทย จึงเสี่ยงที่จะติดอยู่ในวังวนของความขัดแย้งซ้ำซาก

โครงสร้างเนื้อหานี้ จึงมุ่งวิเคราะห์ปัญหาของสถาบันการเมืองส่วนกลาง ในบริบทการเมืองไทยร่วมสมัยอย่างเป็นระบบ โดยเริ่มต้นจากการปูพื้นความหมายและบทบาทเชิงโครงสร้างของสถาบันการเมืองส่วนกลาง จากนั้น จึงไล่เรียงตั้งแต่ สภาพปัญหาที่ปรากฏในปัจจุบัน สาเหตุเชิงทฤษฎีทางรัฐศาสตร์ ผลกระทบต่อสังคมและระบบราชการ ไปจนถึง แนวทางแก้ไขและยุทธศาสตร์ เพื่อฟื้นฟูความน่าเชื่อถือ และวางรากฐานประชาธิปไตยไทยในระยะยาว`;

export function formatTimecode(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}
