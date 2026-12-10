import { AspectRatio, formatTimecode } from "./documentaryScript";

export interface BlueprintRow {
  id: string;
  startSec: number;
  endSec: number;
  timecodeRange: string;
  durationSec: number;
  speechText: string;
  subtitleText: string;
  emphasizedKeywords: string[];
  hasNumberOrEntity: boolean;
  cutType: string;
  pace: string;
  cameraAngle: string;
  cameraMotion: string;
  transition: string;
  sfxAndBgm: string;
  visualDescription: string;
  visualSyncOffsetSec: number;
  safeZonePlacement: string;
  graphicCallout: string;
  emotionTone: string;
  visualBeatTh?: string;
  imagePromptEn?: string;
  defaultImageUrl?: string;
}

export interface TimelineBlueprint {
  projectTitle: string;
  styleSummary: string;
  bgmDirection: string;
  safeZoneGuide: string;
  totalDurationText: string;
  totalDurationSec: number;
  clipStyle: string;
  aspectRatio: AspectRatio;
  rows: BlueprintRow[];
}

export const CLIP_STYLE_PRESETS = [
  "เล่าเรื่องสารคดี (Documentary Storytelling)",
  "สอนความรู้ / วิเคราะห์เชิงลึก (Educational Explainer)",
  "คลิปสั้นจังหวะเร็ว (Short-Form TikTok / Reels / Shorts)",
  "ข่าววิเคราะห์สถานการณ์ (Editorial News Briefing)",
];

export const DURATION_PRESETS = [
  { label: "00:45 (คลิปสั้น)", text: "00:45 นาที", sec: 45 },
  { label: "01:50 (สารคดีสั้น)", text: "01:50 นาที", sec: 110 },
  { label: "21:29 (ฉบับเต็ม)", text: "21:29 นาที", sec: 1289 },
  { label: "30:00 (เสียงยาว)", text: "30:00 นาที", sec: 1800 },
  { label: "60:00 (สารคดียาว)", text: "60:00 นาที", sec: 3600 },
];

export const DEFAULT_BLUEPRINT_0150: TimelineBlueprint = {
  projectTitle: "สถาบันการเมืองส่วนกลางในระบอบประชาธิปไตย (Master 01:50)",
  styleSummary:
    "สารคดีวิเคราะห์เชิงรัฐศาสตร์ จังหวะตัดต่อสุขุม-หนักแน่น คุมภาพ B-Roll และกราฟิกให้ซิงค์เสียงพูดไม่เกิน ±0.3 วินาที พร้อมเน้นตัวเลขปี พ.ศ. 2569 และสถาบันหลักพร้อมกันทั้งซับและกราฟิก",
  bgmDirection:
    "Ambient Cello & Minimal Piano (-22 LUFS ใต้เสียงพูด) ลดระดับ -4dB ช่วงเข้าประเด็นวิเคราะห์และยกโทนสว่างขึ้นช่วงบทสรุป 01:37",
  safeZoneGuide:
    "16:9 Broadcast Safe: ซับไตเติลกึ่งกลางค่อนล่าง (สูงจากขอบล่าง 12%) ไม่เกิน 1–2 บรรทัด · กราฟิก/ตัวเลขจัดวางโซนบน-กลางหรือมุมขวาบน 40% เพื่อไม่ให้ทับซับไตเติล",
  totalDurationText: "01:50 นาที",
  totalDurationSec: 110,
  clipStyle: "เล่าเรื่องสารคดี (Documentary Storytelling)",
  aspectRatio: "16:9",
  rows: [
    {
      id: "bp-01",
      startSec: 0,
      endSec: 4.5,
      timecodeRange: "00:00 - 00:04.5",
      durationSec: 4.5,
      speechText: "(Opening Title Slate — เสียงดนตรีเปิดนำก่อนเสียงบรรยาย)",
      subtitleText: "สถาบันการเมืองส่วนกลางในระบอบประชาธิปไตย · ปี 2569",
      emphasizedKeywords: ["สถาบันการเมืองส่วนกลาง", "2569"],
      hasNumberOrEntity: true,
      cutType: "Fade In / Establishing",
      pace: "ช้า / ปูอารมณ์",
      cameraAngle: "Wide Architectural Slate",
      cameraMotion: "Slow Push-in 3%",
      transition: "Cross Dissolve 0.4s",
      sfxAndBgm: "Ambient Low Drone + Soft Paper Turn SFX (-18dB)",
      visualDescription:
        "ไตเติลหน้าปกสารคดี พร้อมตัวเลข '2569' และเส้นโครงสถาปัตยกรรมสัปปายะสภาสถาน",
      visualSyncOffsetSec: 0.0,
      safeZonePlacement: "Center Title Zone (40%–65% Y) เหนือแนวซับไตเติล",
      graphicCallout: "ปี 2569 · บทวิเคราะห์โครงสร้างอำนาจ",
      emotionTone: "ขรึม น่าเชื่อถือ",
    },
    {
      id: "bp-02",
      startSec: 4.5,
      endSec: 9.7,
      timecodeRange: "00:04.5 - 00:09.7",
      durationSec: 5.2,
      speechText: "ถ้าเรามองภาพการเมืองไทยหลังการเลือกตั้งปี 2569 จะเห็นได้ชัดเลยว่า",
      subtitleText: "การเมืองไทยหลังการเลือกตั้งปี 2569 จะเห็นได้ชัดเลยว่า",
      emphasizedKeywords: ["การเลือกตั้งปี 2569"],
      hasNumberOrEntity: true,
      cutType: "J-Cut (เสียงนำภาพ 0.2s)",
      pace: "ปานกลาง / เปิดประเด็น",
      cameraAngle: "Wide Shot (รัฐสภา)",
      cameraMotion: "Slow Pan Left-to-Right 4%",
      transition: "Straight Cut ณ คำว่า '2569'",
      sfxAndBgm: "Subtle Clock Tick + Warm Cello Bed (-22dB)",
      visualDescription:
        "ภาพบรรยากาศการเลือกตั้งปี 2569 ประชาชนต่อแถวหย่อนบัตรลงหีบ (00:04.5) ต่อด้วยภาพคนสงสัยครุ่นคิดเมื่อเริ่มตั้งคำถามถึงสถาบันส่วนกลาง (00:08.2)",
      visualSyncOffsetSec: 0.0,
      safeZonePlacement: "Full-Frame w/ Lower 22% Scrim · ตัวเลข '2569' อยู่มุมขวาบน",
      graphicCallout: "2569 · หลังการเลือกตั้งทั่วไป",
      emotionTone: "ตั้งข้อสังเกต จริงจัง",
      visualBeatTh: "บรรยากาศการเลือกตั้งปี 2569 → ภาพคนสงสัยตั้งคำถาม",
      imagePromptEn:
        "High-contrast editorial documentary photograph of a busy Thai election polling station atmosphere with citizens casting ballots into clear boxes, 35mm Leica photojournalism aesthetic, 16:9.",
    },
    {
      id: "bp-03",
      startSec: 9.7,
      endSec: 16.45,
      timecodeRange: "00:09.7 - 00:16.4",
      durationSec: 6.75,
      speechText: "สถาบันการเมืองส่วนกลางของเรา ไม่ว่าจะเป็นรัฐสภา คณะรัฐมนตรี ศาล หรือองค์กรอิสระต่าง ๆ",
      subtitleText: "ไม่ว่าจะเป็น รัฐสภา · คณะรัฐมนตรี · ศาล หรือองค์กรอิสระ",
      emphasizedKeywords: ["รัฐสภา", "คณะรัฐมนตรี", "ศาล", "องค์กรอิสระ"],
      hasNumberOrEntity: true,
      cutType: "Rhythmic Beat Cut (3 จังหวะ)",
      pace: "กระชับตามจังหวะชื่อสถาบัน",
      cameraAngle: "Medium Shot สลับภาพ 3 สถาบัน",
      cameraMotion: "Punch-in +3% ทุกคำสำคัญ",
      transition: "Hard Cut ตรงจังหวะออกเสียงแต่ละสถาบัน",
      sfxAndBgm: "Soft Whoosh / Stamp เบาๆ ที่คำว่า รัฐสภา → คณะรัฐมนตรี → ศาล",
      visualDescription:
        "สับเปลี่ยนภาพตรงคำพูดทันที: การประชุมในสภา (รัฐสภา) → นายกฯ พร้อมคณะรัฐมนตรี (คณะรัฐมนตรี) → ศาลตุลาการ (ศาล/องค์กรอิสระ)",
      visualSyncOffsetSec: 0.1,
      safeZonePlacement: "Upper-Center Framing (ไม่บังซับไตเติลล่าง) + ป้ายชื่อสถาบันโซนบน",
      graphicCallout: "3 เสาหลัก: รัฐสภา · คณะรัฐมนตรี · ศาล",
      emotionTone: "เป็นระบบ ชัดเจน",
      visualBeatTh: "การประชุมในสภา → นายกฯ พร้อมคณะรัฐมนตรี → ศาลตุลาการ",
      imagePromptEn:
        "Wide cinematic documentary photograph inside the Thai Parliament assembly chamber during an active legislative session, followed by cabinet ministers meeting and solemn courtroom scales of justice, 16:9.",
    },
    {
      id: "bp-04",
      startSec: 16.45,
      endSec: 27.45,
      timecodeRange: "00:16.4 - 00:27.4",
      durationSec: 11.0,
      speechText:
        "กำลังเจอกับภาวะเปราะบางและวิกฤตศรัทธาอย่างหนัก แทนที่สถาบันเหล่านี้จะทำหน้าที่เป็นแกนกลางในการฟังเสียงประชาชน ออกกฎหมาย หรือขับเคลื่อนนโยบายได้อย่างมั่นคง",
      subtitleText: "กำลังเผชิญวิกฤตศรัทธา แทนที่จะเป็นแกนกลางฟังเสียงประชาชน",
      emphasizedKeywords: ["วิกฤตศรัทธา", "ฟังเสียงประชาชน"],
      hasNumberOrEntity: false,
      cutType: "Hard Cut + L-Cut",
      pace: "ปานกลาง / กดน้ำหนักอารมณ์",
      cameraAngle: "Medium Close-Up / Balance Scale Graphic",
      cameraMotion: "Slow Push-in 5% ต่อเนื่อง",
      transition: "Dissolve 0.3s เข้าสู่กราฟิกตราชั่ง",
      sfxAndBgm: "Low Piano Chord + BGM ลดระดับ -2dB เพื่อขับเสียงพูด",
      visualDescription:
        "ภาพศาลและตราชั่ง (3.png) ซ้อนแผนผังแกนกลางอำนาจกับเสียงประชาชนที่ค่อยๆ จางลง",
      visualSyncOffsetSec: 0.2,
      safeZonePlacement: "Center-Top Graphic Zone (15%–68% Y) พ้นระยะซับไตเติลล่าง",
      graphicCallout: "แกนกลางรับฟังประชาชน ⇄ วิกฤตศรัทธา",
      emotionTone: "กังวล ตั้งคำถาม",
    },
    {
      id: "bp-05",
      startSec: 27.45,
      endSec: 40.5,
      timecodeRange: "00:27.4 - 00:40.5",
      durationSec: 13.05,
      speechText:
        "แต่โครงสร้างอำนาจส่วนกลางกลับเต็มไปด้วยปัญหาและแรงเสียดทาน ทั้งการพึ่งพาเครือข่ายอิทธิพลและระบบอุปถัมภ์ การต่อรองผลประโยชน์ในรัฐบาลผสม ข้อกล่าวหาเรื่องความไม่โปร่งใสและผลประโยชน์ทับซ้อน",
      subtitleText: "เต็มไปด้วยแรงเสียดทาน ระบบอุปถัมภ์ และการต่อรองรัฐบาลผสม",
      emphasizedKeywords: ["ระบบอุปถัมภ์", "รัฐบาลผสม", "ผลประโยชน์ทับซ้อน"],
      hasNumberOrEntity: false,
      cutType: "Hard Cut ตาม Keyword",
      pace: "กระชับ / เพิ่มแรงตึงเครียด",
      cameraAngle: "Tight Framing / Network Diagram",
      cameraMotion: "Subtle Camera Shake 1% + Pan Down",
      transition: "Whip-Cut นุ่ม 0.2s",
      sfxAndBgm: "Tense String Sustain + Click Marker ทุกหัวข้อย่อย",
      visualDescription:
        "แผนภาพเครือข่ายโครงสร้างอำนาจ (Network Motif) แสดงปมแรงเสียดทาน 3 จุดขึ้นทีละจุดตรงจังหวะพูด",
      visualSyncOffsetSec: 0.3,
      safeZonePlacement: "Upper Two-Thirds Split · ข้อความหัวข้อย่อยชิดบนขวา",
      graphicCallout: "1. อุปถัมภ์ · 2. ต่อรองรัฐบาลผสม · 3. ความไม่โปร่งใส",
      emotionTone: "ตึงเครียด วิพากษ์",
    },
    {
      id: "bp-06",
      startSec: 40.5,
      endSec: 49.05,
      timecodeRange: "00:40.5 - 00:49.0",
      durationSec: 8.55,
      speechText:
        "ไปจนถึงความตึงเครียดเรื่องดุลอำนาจ ระหว่างสถาบันที่มาจากการเลือกตั้ง กับกลไกและองค์กรที่ไม่ได้ยึดโยงกับประชาชนโดยตรง",
      subtitleText: "ดุลอำนาจระหว่างสถาบันเลือกตั้ง กับองค์กรที่ไม่ยึดโยงประชาชน",
      emphasizedKeywords: ["ดุลอำนาจ", "เลือกตั้ง", "ไม่ยึดโยงประชาชน"],
      hasNumberOrEntity: false,
      cutType: "Split-Screen Match Cut",
      pace: "ปานกลาง / ชัดถ้อยชัดคำ",
      cameraAngle: "Symmetrical Split View",
      cameraMotion: "Static Stabilized (เน้นความนิ่งเปรียบเทียบ)",
      transition: "Center Split Wipe 0.25s",
      sfxAndBgm: "Deep Bass Pulse ณ จังหวะแบ่งฝั่ง",
      visualDescription:
        "กราฟิกเปรียบเทียบ 2 ฝั่งซ้าย-ขวา: ฝั่งสถาบันเลือกตั้ง (ซ้าย) กับองค์กรอิสระ/กลไกแต่งตั้ง (ขวา)",
      visualSyncOffsetSec: 0.1,
      safeZonePlacement: "Left/Right Upper Columns (15%–65% Y) เว้นล่าง 25% ให้ซับไตเติล",
      graphicCallout: "สถาบันเลือกตั้ง ⚖ องค์กรไม่ยึดโยงประชาชน",
      emotionTone: "วิเคราะห์เข้มข้น",
    },
    {
      id: "bp-07",
      startSec: 49.05,
      endSec: 62.9,
      timecodeRange: "00:49.0 - 01:02.9",
      durationSec: 13.85,
      speechText:
        "ความเปราะบางของสถาบันการเมืองส่วนกลาง ไม่ได้ส่งผลกระทบเพียงแค่ความผันผวนในระดับชนชั้นนำ หรือเกมต่อรองในสภา แต่ลามไปถึงวิถีชีวิต เศรษฐกิจปากท้อง และความเชื่อมั่นของประชาชนทั้งประเทศ",
      subtitleText: "ไม่ได้จบแค่เกมต่อรองในสภา แต่ลามถึงเศรษฐกิจปากท้องประชาชน",
      emphasizedKeywords: ["เกมต่อรองในสภา", "เศรษฐกิจปากท้อง", "ความเชื่อมั่น"],
      hasNumberOrEntity: false,
      cutType: "J-Cut เข้าฉากชีวิตจริง",
      pace: "ไล่ระดับจากเร็วไปช้า",
      cameraAngle: "Wide Street B-Roll → Medium Human Portrait",
      cameraMotion: "Slow Dolly Out",
      transition: "Cross Dissolve 0.35s ตรงคำว่า 'วิถีชีวิต'",
      sfxAndBgm: "City Ambience แผ่วเบา (-28dB) + Piano Minor Chord",
      visualDescription:
        "B-Roll ชีวิตประจำวันประชาชน ย่านการค้าและค่าครองชีพ ตัดตรงคำว่า 'แต่ลามไปถึงวิถีชีวิต'",
      visualSyncOffsetSec: 0.2,
      safeZonePlacement: "Full-Bleed B-Roll + Lower Scrim 25% · ใบหน้าผู้คนอยู่โซนบนกลาง",
      graphicCallout: "ผลกระทบลูกโซ่: สภา → เศรษฐกิจปากท้อง",
      emotionTone: "สะท้อนความเป็นจริง ใกล้ตัว",
    },
    {
      id: "bp-08",
      startSec: 62.9,
      endSec: 74.25,
      timecodeRange: "01:02.9 - 01:14.2",
      durationSec: 11.35,
      speechText:
        "เมื่อการผลักดันนโยบายแก้ไขปัญหาโครงสร้างและค่าครองชีพ ต้องสะดุด หรือขาดความต่อเนื่อง การพัฒนาประชาธิปไตยไทย จึงเสี่ยงที่จะติดอยู่ในวังวนของความขัดแย้งซ้ำซาก",
      subtitleText: "นโยบายค่าครองชีพสะดุด ประชาธิปไตยเสี่ยงติดวังวนความขัดแย้ง",
      emphasizedKeywords: ["นโยบายค่าครองชีพ", "วังวนความขัดแย้งซ้ำซาก"],
      hasNumberOrEntity: false,
      cutType: "Hard Cut + Loop Graphic",
      pace: "หนักแน่น / ปิดองก์ที่ 1",
      cameraAngle: "High Angle Analytical View",
      cameraMotion: "Slow Push-in 4%",
      transition: "Dip to Dark Slate 0.3s ก่อนเปลี่ยนบท",
      sfxAndBgm: "Sub-Bass Drop เบาๆ ที่คำว่า 'วังวนของความขัดแย้งซ้ำซาก'",
      visualDescription:
        "กราฟิกลูกศรวงกลม 'วังวนความขัดแย้ง' สะดุดกลางคันคู่กับไอคอนนโยบายค่าครองชีพ",
      visualSyncOffsetSec: 0.15,
      safeZonePlacement: "Upper-Center Graphic 55% ความสูง · ซับไตเติลเดี่ยวบรรทัดล่าง",
      graphicCallout: "นโยบายสะดุด ↻ วังวนความขัดแย้งซ้ำซาก",
      emotionTone: "เตือนสติ เคร่งขรึม",
    },
    {
      id: "bp-09",
      startSec: 74.25,
      endSec: 97.2,
      timecodeRange: "01:14.2 - 01:37.2",
      durationSec: 22.95,
      speechText:
        "โครงสร้างเนื้อหานี้ จึงมุ่งวิเคราะห์ปัญหาของสถาบันการเมืองส่วนกลาง อย่างเป็นระบบ ตั้งแต่ปูพื้นความหมาย สภาพปัญหา สาเหตุเชิงทฤษฎีทางรัฐศาสตร์ และผลกระทบต่อสังคมและระบบราชการ",
      subtitleText: "วิเคราะห์เป็นระบบ: ความหมาย · ปัญหา · ทฤษฎีรัฐศาสตร์ · ผลกระทบ",
      emphasizedKeywords: ["4 มิติ", "ทฤษฎีรัฐศาสตร์", "ระบบราชการ"],
      hasNumberOrEntity: true,
      cutType: "Step Reveal Cut (4 จังหวะ)",
      pace: "ปานกลาง / ชัดเจนเชิงวิชาการ",
      cameraAngle: "Top-Down Blueprint Grid",
      cameraMotion: "Smooth Lateral Pan ตามลำดับขั้น 1–4",
      transition: "Clean Slide Reveal 0.25s",
      sfxAndBgm: "Minimal Marimba / Soft UI Tick ตามขั้น 1→2→3→4",
      visualDescription:
        "ผังโครงสร้าง 4 ขั้นตอน (1.ความหมาย 2.สภาพปัญหา 3.สาเหตุเชิงทฤษฎี 4.ผลกระทบ) ไฮไลต์ทีละกล่องตรงคำพูด",
      visualSyncOffsetSec: 0.2,
      safeZonePlacement: "Horizontal 4-Step Grid (โซนกลาง 30%–65% Y) ไม่บังซับไตเติล",
      graphicCallout: "กรอบวิเคราะห์ 4 ขั้น: ความหมาย → ปัญหา → ทฤษฎี → ผลกระทบ",
      emotionTone: "เป็นระบบ น่าเชื่อถือทางวิชาการ",
    },
    {
      id: "bp-10",
      startSec: 97.2,
      endSec: 110.0,
      timecodeRange: "01:37.2 - 01:50.0",
      durationSec: 12.8,
      speechText:
        "ไปจนถึง แนวทางแก้ไขและยุทธศาสตร์ เพื่อฟื้นฟูความน่าเชื่อถือ และวางรากฐานประชาธิปไตยไทยในระยะยาว",
      subtitleText: "สู่ยุทธศาสตร์ฟื้นฟูความน่าเชื่อถือ และประชาธิปไตยระยะยาว",
      emphasizedKeywords: ["แนวทางแก้ไข", "ฟื้นฟูความน่าเชื่อถือ", "01:50"],
      hasNumberOrEntity: true,
      cutType: "L-Cut → Outro Fade",
      pace: "ช้าลง / เปิดมุมมองความหวัง",
      cameraAngle: "Wide Horizon Colonnade (Golden Hour)",
      cameraMotion: "Slow Pull-Back / Rise 5%",
      transition: "Cross Dissolve 0.5s สู่ End Card",
      sfxAndBgm: "BGM ยกคอร์ดสว่าง (Major Lift) และค่อย Fade Out ที่ 01:49.5",
      visualDescription:
        "ภาพแสงอาทิตย์ยามเช้าผ่านเสาอาคารรัฐสภา พร้อม End Card สรุปความยาวรวม 01:50 นาที",
      visualSyncOffsetSec: 0.0,
      safeZonePlacement: "Upper-Center Outro Slate · ซับไตเติลปิดท้ายที่ระยะปลอดภัยล่าง 12%",
      graphicCallout: "ยุทธศาสตร์ระยะยาว · Siam Civic Studio (01:50)",
      emotionTone: "มีความหวัง สร้างสรรค์",
    },
  ],
};

export function parseDurationToSeconds(input: string): number {
  const trimmed = input.trim();
  if (!trimmed) return 110;

  // Match HH:MM:SS or MM:SS
  const colonMatch = trimmed.match(/(\d+)\s*:\s*(\d+)(?:\s*:\s*(\d+))?/);
  if (colonMatch) {
    const a = Number(colonMatch[1]);
    const b = Number(colonMatch[2]);
    const c = colonMatch[3] !== undefined ? Number(colonMatch[3]) : null;
    if (c !== null) {
      return a * 3600 + b * 60 + c;
    }
    // If input contains "ชั่วโมง" or "hr", treat a:b as hh:mm, else mm:ss (except 60:00 -> 3600s)
    if (/ชั่วโมง|ชม\.|hour|hr/i.test(trimmed)) {
      return a * 3600 + b * 60;
    }
    return a * 60 + b;
  }

  const numMatch = trimmed.match(/(\d+(?:\.\d+)?)/);
  if (numMatch) {
    const val = Number(numMatch[1]);
    if (/ชั่วโมง|ชม\.|hour|hr/i.test(trimmed)) return Math.round(val * 3600);
    if (/วินาที|sec|s\b/i.test(trimmed)) return Math.round(val);
    return Math.round(val * 60);
  }

  return 110;
}

export function blueprintToMarkdown(bp: TimelineBlueprint): string {
  const header = `### Timeline Master Blueprint — ${bp.projectTitle}\n- ความยาวรวม: ${bp.totalDurationText} · สไตล์: ${bp.clipStyle} · สัดส่วน: ${bp.aspectRatio}\n- BGM Direction: ${bp.bgmDirection}\n- Safe Zone: ${bp.safeZoneGuide}\n\n| Timecode & ระยะเวลา | คำพูด & ซับไตเติล | การตัดต่อวิดีโอ (Cut / Pace / มุมกล้อง / SFX) | ภาพประกอบ / B-Roll / Graphic & Safe Zone |\n| :--- | :--- | :--- | :--- |`;

  const body = bp.rows
    .map((r) => {
      const col1 = `**${r.timecodeRange}** (${r.durationSec.toFixed(1)}s)`;
      const kw = r.emphasizedKeywords.length > 0 ? ` · *เน้น: ${r.emphasizedKeywords.join(", ")}*` : "";
      const col2 = `${r.subtitleText}${kw}`;
      const col3 = `${r.cutType} (${r.pace}) · ${r.cameraAngle} · ${r.cameraMotion} · ${r.transition} · ${r.sfxAndBgm}`;
      const offsetText =
        r.visualSyncOffsetSec >= 0
          ? `+${r.visualSyncOffsetSec.toFixed(2)}s`
          : `${r.visualSyncOffsetSec.toFixed(2)}s`;
      const callout = r.graphicCallout ? ` · กราฟิก: [${r.graphicCallout}]` : "";
      const promptNote = r.imagePromptEn ? ` · Prompt: ${r.imagePromptEn}` : "";
      const col4 = `${r.visualDescription} (Sync ${offsetText} · Safe Zone: ${r.safeZonePlacement}${callout}${promptNote})`;
      return `| ${col1} | ${col2} | ${col3} | ${col4} |`;
    })
    .join("\n");

  return `${header}\n${body}`;
}

function csvEscape(value: string): string {
  const clean = value.replace(/\r?\n/g, " ").replace(/"/g, '""');
  return `"${clean}"`;
}

export function blueprintToCsv(bp: TimelineBlueprint): string {
  const headers = [
    "Timecode & ระยะเวลา (วินาที)",
    "คำพูด & ซับไตเติล",
    "การตัดต่อวิดีโอ (Cut / Pace / กล้อง / Transition / SFX-BGM)",
    "ภาพประกอบ / B-Roll / Graphic & Safe Zone",
    "Image Prompt (EN)",
  ];

  const lines = [headers.map(csvEscape).join(",")];

  for (const r of bp.rows) {
    const col1 = `${r.timecodeRange} (${r.durationSec.toFixed(1)}s)`;
    const col2 = `${r.subtitleText}${
      r.emphasizedKeywords.length ? ` [เน้น: ${r.emphasizedKeywords.join(", ")}]` : ""
    }`;
    const col3 = `${r.cutType} | ${r.pace} | ${r.cameraAngle} | ${r.cameraMotion} | ${r.transition} | ${r.sfxAndBgm}`;
    const offsetStr =
      r.visualSyncOffsetSec >= 0
        ? `+${r.visualSyncOffsetSec.toFixed(2)}s`
        : `${r.visualSyncOffsetSec.toFixed(2)}s`;
    const col4 = `${r.visualDescription} | Sync ${offsetStr} | Safe Zone: ${r.safeZonePlacement}${
      r.graphicCallout ? ` | กราฟิกตัวเลข/ชื่อ: ${r.graphicCallout}` : ""
    }`;
    const col5 = r.imagePromptEn || r.visualDescription;
    lines.push([col1, col2, col3, col4, col5].map(csvEscape).join(","));
  }

  return "\uFEFF" + lines.join("\n");
}

function formatSrtTimestamp(sec: number): string {
  const clamped = Math.max(0, sec);
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = Math.floor(clamped % 60);
  const ms = Math.round((clamped - Math.floor(clamped)) * 1000);
  return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
}

export function blueprintToSrt(bp: TimelineBlueprint): string {
  return bp.rows
    .map((r, i) => {
      return `${i + 1}\n${formatSrtTimestamp(r.startSec)} --> ${formatSrtTimestamp(r.endSec)}\n${r.subtitleText}\n`;
    })
    .join("\n");
}

export function formatSecBadge(sec: number): string {
  return formatTimecode(sec);
}
