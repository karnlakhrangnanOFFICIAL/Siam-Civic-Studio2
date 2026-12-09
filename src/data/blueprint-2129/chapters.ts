import { CaptionCue, DocumentaryScene, VisualMotif } from "../documentaryScript";
import { TimelineBlueprint } from "../timelineBlueprint";

export interface ChapterAudioTrack {
  id: string;
  code: string;
  partLabel: string;
  title: string;
  fileName: string;
  audioPath: string;
  startSec: number;
  endSec: number;
  motif: VisualMotif;
  fallbackSceneId: string;
}

export const CHAPTER_2129_TRACKS: ChapterAudioTrack[] = [
  {
    id: "ch-1-0",
    code: "1-0",
    partLabel: "เปิดเรื่อง",
    title: "สถาบันการเมืองส่วนกลางกับการเมืองการปกครองไทย",
    fileName: "1-0.wav",
    audioPath: "/assets/aistudio/1-0.wav",
    startSec: 0,
    endSec: 4,
    motif: "parliament",
    fallbackSceneId: "scene-1",
  },
  {
    id: "ch-1",
    code: "1",
    partLabel: "บทนำ",
    title: "บทนำ: ความหมายและบทบาทของสถาบันการเมืองส่วนกลางในระบอบประชาธิปไตย",
    fileName: "1.wav",
    audioPath: "/assets/aistudio/1.wav",
    startSec: 4,
    endSec: 10,
    motif: "parliament",
    fallbackSceneId: "scene-1",
  },
  {
    id: "ch-1-1",
    code: "1-1",
    partLabel: "บทนำ",
    title: "1.1 ความหมายและขอบเขตของสถาบันการเมืองส่วนกลาง",
    fileName: "1-1.wav",
    audioPath: "/assets/aistudio/1-1.wav",
    startSec: 10,
    endSec: 67,
    motif: "parliament",
    fallbackSceneId: "scene-1",
  },
  {
    id: "ch-1-2",
    code: "1-2",
    partLabel: "บทนำ",
    title: "1.2 หน้าที่เชิงโครงสร้างของสถาบันการเมืองส่วนกลาง",
    fileName: "1-2.wav",
    audioPath: "/assets/aistudio/1-2.wav",
    startSec: 67,
    endSec: 136,
    motif: "network",
    fallbackSceneId: "scene-2",
  },
  {
    id: "ch-1-3",
    code: "1-3",
    partLabel: "บทนำ",
    title: "1.3 ความเชื่อมโยงระหว่างสถาบันการเมืองส่วนกลางกับวิถีชีวิตและการพัฒนาประชาธิปไตยไทย",
    fileName: "1-3.wav",
    audioPath: "/assets/aistudio/1-3.wav",
    startSec: 136,
    endSec: 183,
    motif: "livelihood",
    fallbackSceneId: "scene-4",
  },
  {
    id: "ch-2-0",
    code: "2-0",
    partLabel: "ส่วนที่ 1",
    title: "ส่วนที่ 1: สภาพปัญหา / ความเป็นมาและความสำคัญของปัญหา",
    fileName: "2-0.wav",
    audioPath: "/assets/aistudio/2-0.wav",
    startSec: 183,
    endSec: 189,
    motif: "parliament",
    fallbackSceneId: "scene-1",
  },
  {
    id: "ch-2-1",
    code: "2-1",
    partLabel: "ส่วนที่ 1",
    title: "2.1 ความเป็นมาและวิวัฒนาการของสถาบันการเมืองส่วนกลางในบริบทการเมืองไทย",
    fileName: "2-1.wav",
    audioPath: "/assets/aistudio/2-1.wav",
    startSec: 189,
    endSec: 253,
    motif: "parliament",
    fallbackSceneId: "scene-1",
  },
  {
    id: "ch-2-2",
    code: "2-2",
    partLabel: "ส่วนที่ 1",
    title: "2.2 สภาพปัญหาของสถาบันนิติบัญญัติและระบบพรรคการเมือง",
    fileName: "2-2.wav",
    audioPath: "/assets/aistudio/2-2.wav",
    startSec: 253,
    endSec: 322,
    motif: "network",
    fallbackSceneId: "scene-1",
  },
  {
    id: "ch-2-3",
    code: "2-3",
    partLabel: "ส่วนที่ 1",
    title: "2.3 สภาพปัญหาของสถาบันบริหารส่วนกลาง",
    fileName: "2-3.wav",
    audioPath: "/assets/aistudio/2-3.wav",
    startSec: 322,
    endSec: 388,
    motif: "network",
    fallbackSceneId: "scene-2",
  },
  {
    id: "ch-2-4",
    code: "2-4",
    partLabel: "ส่วนที่ 1",
    title: "2.4 ปัญหาดุลอำนาจและบทบาทของสถาบันอื่นในโครงสร้างส่วนกลาง",
    fileName: "2-4.wav",
    audioPath: "/assets/aistudio/2-4.wav",
    startSec: 388,
    endSec: 440,
    motif: "balance",
    fallbackSceneId: "scene-3",
  },
  {
    id: "ch-2-5",
    code: "2-5",
    partLabel: "ส่วนที่ 1",
    title: "2.5 ความสำคัญของปัญหาต่อการเมืองไทยร่วมสมัย",
    fileName: "2-5.wav",
    audioPath: "/assets/aistudio/2-5.wav",
    startSec: 440,
    endSec: 488,
    motif: "livelihood",
    fallbackSceneId: "scene-4",
  },
  {
    id: "ch-3-0",
    code: "3-0",
    partLabel: "ส่วนที่ 2",
    title: "ส่วนที่ 2: สาเหตุของปัญหา (วิเคราะห์ตามแนวคิดทฤษฎีทางรัฐศาสตร์)",
    fileName: "3-0.wav",
    audioPath: "/assets/aistudio/3-0.wav",
    startSec: 488,
    endSec: 495,
    motif: "framework",
    fallbackSceneId: "scene-5",
  },
  {
    id: "ch-3-1",
    code: "3-1",
    partLabel: "ส่วนที่ 2",
    title: "3.1 การออกแบบสถาบันและกติการัฐธรรมนูญ",
    fileName: "3-1.wav",
    audioPath: "/assets/aistudio/3-1.wav",
    startSec: 495,
    endSec: 570,
    motif: "framework",
    fallbackSceneId: "scene-5",
  },
  {
    id: "ch-3-2",
    code: "3-2",
    partLabel: "ส่วนที่ 2",
    title: "3.2 การกระจุกตัวของอำนาจและอิทธิพลของระบบราชการและกลุ่มผลประโยชน์",
    fileName: "3-2.wav",
    audioPath: "/assets/aistudio/3-2.wav",
    startSec: 570,
    endSec: 647,
    motif: "network",
    fallbackSceneId: "scene-2",
  },
  {
    id: "ch-3-3",
    code: "3-3",
    partLabel: "ส่วนที่ 2",
    title: "3.3 ความอ่อนแอของระบบพรรคการเมืองและการเจรจาต่อรองทางการเมือง",
    fileName: "3-3.wav",
    audioPath: "/assets/aistudio/3-3.wav",
    startSec: 647,
    endSec: 708,
    motif: "network",
    fallbackSceneId: "scene-1",
  },
  {
    id: "ch-3-4",
    code: "3-4",
    partLabel: "ส่วนที่ 2",
    title: "3.4 วัฒนธรรมทางการเมืองและความขัดแย้งเชิงอุดมการณ์หรือผลประโยชน์",
    fileName: "3-4.wav",
    audioPath: "/assets/aistudio/3-4.wav",
    startSec: 708,
    endSec: 768,
    motif: "balance",
    fallbackSceneId: "scene-3",
  },
  {
    id: "ch-4-0",
    code: "4-0",
    partLabel: "ส่วนที่ 3",
    title: "ส่วนที่ 3: ผลกระทบของปัญหา",
    fileName: "4-0.wav",
    audioPath: "/assets/aistudio/4-0.wav",
    startSec: 768,
    endSec: 772,
    motif: "livelihood",
    fallbackSceneId: "scene-4",
  },
  {
    id: "ch-4-1",
    code: "4-1",
    partLabel: "ส่วนที่ 3",
    title: "4.1 ผลกระทบต่อวิถีชีวิตและคุณภาพชีวิตของประชาชน",
    fileName: "4-1.wav",
    audioPath: "/assets/aistudio/4-1.wav",
    startSec: 772,
    endSec: 832,
    motif: "livelihood",
    fallbackSceneId: "scene-4",
  },
  {
    id: "ch-4-2",
    code: "4-2",
    partLabel: "ส่วนที่ 3",
    title: "4.2 ผลกระทบต่อประสิทธิภาพและความน่าเชื่อถือของกลไกรัฐส่วนกลาง",
    fileName: "4-2.wav",
    audioPath: "/assets/aistudio/4-2.wav",
    startSec: 832,
    endSec: 896,
    motif: "framework",
    fallbackSceneId: "scene-2",
  },
  {
    id: "ch-4-3",
    code: "4-3",
    partLabel: "ส่วนที่ 3",
    title: "4.3 ผลกระทบต่อการพัฒนาประชาธิปไตยและเสถียรภาพทางการเมืองในระยะยาว",
    fileName: "4-3.wav",
    audioPath: "/assets/aistudio/4-3.wav",
    startSec: 896,
    endSec: 948,
    motif: "balance",
    fallbackSceneId: "scene-3",
  },
  {
    id: "ch-5-0",
    code: "5-0",
    partLabel: "ส่วนที่ 4",
    title: "ส่วนที่ 4: แนวทางแก้ไขปัญหา",
    fileName: "5-0.wav",
    audioPath: "/assets/aistudio/5-0.wav",
    startSec: 948,
    endSec: 952,
    motif: "horizon",
    fallbackSceneId: "scene-6",
  },
  {
    id: "ch-5-1",
    code: "5-1",
    partLabel: "ส่วนที่ 4",
    title: "5.1 แนวทางการปฏิรูปกติกาและโครงสร้างความสัมพันธ์ระหว่างสถาบันการเมืองส่วนกลาง",
    fileName: "5-1.wav",
    audioPath: "/assets/aistudio/5-1.wav",
    startSec: 952,
    endSec: 1002,
    motif: "balance",
    fallbackSceneId: "scene-3",
  },
  {
    id: "ch-5-2",
    code: "5-2",
    partLabel: "ส่วนที่ 4",
    title: "5.2 แนวทางการเสริมสร้างความเข้มแข็งให้รัฐสภา คณะรัฐมนตรี และพรรคการเมือง",
    fileName: "5-2.wav",
    audioPath: "/assets/aistudio/5-2.wav",
    startSec: 1002,
    endSec: 1063,
    motif: "parliament",
    fallbackSceneId: "scene-1",
  },
  {
    id: "ch-5-3",
    code: "5-3",
    partLabel: "ส่วนที่ 4",
    title: "5.3 แนวทางการสร้างสมดุลการตรวจสอบถ่วงดุลและการเปิดพื้นที่การมีส่วนร่วมของประชาชน",
    fileName: "5-3.wav",
    audioPath: "/assets/aistudio/5-3.wav",
    startSec: 1063,
    endSec: 1114,
    motif: "balance",
    fallbackSceneId: "scene-3",
  },
  {
    id: "ch-5-4",
    code: "5-4",
    partLabel: "ส่วนที่ 4",
    title: "5.4 แนวทางการส่งเสริมวัฒนธรรมประชาธิปไตยและหลักนิติธรรม",
    fileName: "5-4.wav",
    audioPath: "/assets/aistudio/5-4.wav",
    startSec: 1114,
    endSec: 1163,
    motif: "horizon",
    fallbackSceneId: "scene-6",
  },
  {
    id: "ch-6-0",
    code: "6-0",
    partLabel: "บทสรุป",
    title: "บทสรุป: อนาคตของสถาบันการเมืองส่วนกลางในการเมืองไทยร่วมสมัย",
    fileName: "6-0.wav",
    audioPath: "/assets/aistudio/6-0.wav",
    startSec: 1163,
    endSec: 1169,
    motif: "horizon",
    fallbackSceneId: "scene-6",
  },
  {
    id: "ch-6-1",
    code: "6-1",
    partLabel: "บทสรุป",
    title: "6.1 สรุปประเด็นสำคัญจากการวิเคราะห์",
    fileName: "6-1.wav",
    audioPath: "/assets/aistudio/6-1.wav",
    startSec: 1169,
    endSec: 1211,
    motif: "framework",
    fallbackSceneId: "scene-5",
  },
  {
    id: "ch-6-2",
    code: "6-2",
    partLabel: "บทสรุป",
    title: "6.2 ข้อเสนอแนะเชิงยุทธศาสตร์เพื่อการพัฒนาประชาธิปไตยไทยอย่างยั่งยืน",
    fileName: "6-2.wav",
    audioPath: "/assets/aistudio/6-2.wav",
    startSec: 1211,
    endSec: 1289,
    motif: "horizon",
    fallbackSceneId: "scene-6",
  },
];

export interface ExtendedDocumentaryScene extends DocumentaryScene {
  fallbackSceneId?: string;
  audioPath?: string;
  chapterCode?: string;
}

export function build2129ScenesAndCues(blueprint: TimelineBlueprint): {
  scenes: ExtendedDocumentaryScene[];
  cues: CaptionCue[];
  totalDurationSec: number;
} {
  const scenes: ExtendedDocumentaryScene[] = CHAPTER_2129_TRACKS.map(
    (track, idx) => ({
      id: track.id,
      index: idx + 1,
      titleTh: track.title,
      titleEn: `${track.partLabel} · ${track.fileName}`,
      startSec: track.startSec,
      endSec: track.endSec,
      motif: track.motif,
      keyTakeaway: `ไฟล์เสียง ${track.fileName} · ช่วงเวลา ${Math.floor(
        track.startSec / 60
      )
        .toString()
        .padStart(2, "0")}:${(track.startSec % 60)
        .toString()
        .padStart(2, "0")} - ${Math.floor(track.endSec / 60)
        .toString()
        .padStart(2, "0")}:${(track.endSec % 60).toString().padStart(2, "0")}`,
      scriptExcerpt: track.title,
      suggestedPrompt: track.title,
      fallbackSceneId: track.fallbackSceneId,
      audioPath: track.audioPath,
      chapterCode: track.code,
    })
  );

  const cues: CaptionCue[] = blueprint.rows.map((row, idx) => {
    const matchingTrack =
      CHAPTER_2129_TRACKS.find(
        (t) => row.startSec >= t.startSec && row.startSec < t.endSec
      ) || CHAPTER_2129_TRACKS[CHAPTER_2129_TRACKS.length - 1];

    return {
      id: row.id || `cue-2129-${idx + 1}`,
      startSec: row.startSec,
      endSec: row.endSec,
      text: row.subtitleText,
      sceneId: matchingTrack.id,
      focusTag: row.hasNumberOrEntity ? "election-2569" : "core-role",
    };
  });

  const lastEnd =
    blueprint.rows.length > 0
      ? Math.max(1289, blueprint.rows[blueprint.rows.length - 1].endSec)
      : 1289;

  return {
    scenes,
    cues,
    totalDurationSec: lastEnd,
  };
}
