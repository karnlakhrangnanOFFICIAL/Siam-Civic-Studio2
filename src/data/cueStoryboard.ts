export interface CueStoryboardSpec {
  cueId: string;
  paragraphIndex: 0 | 1 | 2 | 3;
  visualBeatTh: string;
  shotSpec: string;
  safeZoneNote: string;
  imagePromptEn: string;
  defaultImageUrl?: string;
  defaultImageLabel?: string;
}

export const FLAGSHIP_CUE_IMAGES: Record<string, { url: string; label: string }> = {
  "cue-intro": {
    url: "/src/assets/images/cue_intro.png",
    label: "ไตเติลเปิดเรื่อง",
  },
  "cue-01": {
    url: "/src/assets/images/regenerated_image_1796792016230.png",
    label: "บรรยากาศการเลือกตั้งปี 2569",
  },
  "cue-02": {
    url: "/src/assets/images/cue_questioning_citizen_1796692636740.jpg",
    label: "ภาพคนสงสัย / ตั้งคำถาม",
  },
  "cue-03": {
    url: "/src/assets/images/cue_parliament_session_1796692638694.jpg",
    label: "การประชุมในสภา",
  },
  "cue-04": {
    url: "/src/assets/images/cue_cabinet_ministers_1796692638481.jpg",
    label: "นายกฯ พร้อมคณะรัฐมนตรี",
  },
  "cue-05": {
    url: "/src/assets/images/cue_judiciary_court_1796692638113.jpg",
    label: "ศาลตุลาการ",
  },
};

export const PARAGRAPH_LABELS_TH: readonly string[] = [
  "ย่อหน้า 1 · ภาพรวมหลังเลือกตั้ง 2569 และ 3 เสาหลักสถาบัน",
  "ย่อหน้า 2 · แรงเสียดทาน ระบบอุปถัมภ์ และความตึงเครียดดุลอำนาจ",
  "ย่อหน้า 3 · ผลกระทบต่อเศรษฐกิจปากท้องและวังวนความขัดแย้ง",
  "ย่อหน้า 4 · กรอบการวิเคราะห์ 4 ขั้น และยุทธศาสตร์ฟื้นฟูระยะยาว",
];

export const CUE_STORYBOARD_SPECS: Record<string, CueStoryboardSpec> = {
  "cue-intro": {
    cueId: "cue-intro",
    paragraphIndex: 0,
    visualBeatTh: "ไตเติลเปิดเรื่อง · ปี 2569 โครงสร้างสถาบันการเมืองไทย",
    shotSpec: "Fade In · Wide Title Slate · Slow Push-in 3%",
    safeZoneNote: "Title กลางจอ (40%–62% Y) เหนือซับไตเติลล่าง 12%",
    imagePromptEn:
      "Minimalist dark architectural blueprint background of Thai civic parliament dome lines, subtle slate grid, warm amber rim glow on '2569' typography, high-contrast documentary opening slate, 16:9.",
    defaultImageUrl: FLAGSHIP_CUE_IMAGES["cue-intro"].url,
    defaultImageLabel: FLAGSHIP_CUE_IMAGES["cue-intro"].label,
  },
  "cue-01": {
    cueId: "cue-01",
    paragraphIndex: 0,
    visualBeatTh: "บรรยากาศการเลือกตั้งปี 2569 · ประชาชนต่อแถวหย่อนบัตรลงหีบ",
    shotSpec: "J-Cut (เสียงนำ 0.2s) · Wide Polling Station · Slow Pan 4%",
    safeZoneNote: "Full-frame พร้อม Scrim ล่าง 24% · ป้ายตัวเลข '2569' มุมขวาบน",
    imagePromptEn:
      "High-contrast editorial documentary photograph of a busy Thai election polling station atmosphere, citizens lined up calmly to cast ballots into clear ballot boxes, natural daylight, 35mm Leica photojournalism aesthetic, 16:9.",
    defaultImageUrl: FLAGSHIP_CUE_IMAGES["cue-01"].url,
    defaultImageLabel: FLAGSHIP_CUE_IMAGES["cue-01"].label,
  },
  "cue-02": {
    cueId: "cue-02",
    paragraphIndex: 0,
    visualBeatTh: "ภาพคนสงสัย · ประชาชนครุ่นคิดตั้งคำถามต่ออนาคตสถาบันการเมือง",
    shotSpec: "Hard Cut · Medium Portrait · Shallow DOF · Static Hold",
    safeZoneNote: "จัดใบหน้าอยู่โซนบนกลาง (18%–58% Y) พ้นระยะซับไตเติลล่าง",
    imagePromptEn:
      "Editorial documentary portrait of a thoughtful, skeptical Thai citizen pausing near a glass cafe window in Bangkok holding a newspaper, furrowed brow and questioning expression about politics, moody natural side light, 35mm realism, 16:9.",
    defaultImageUrl: FLAGSHIP_CUE_IMAGES["cue-02"].url,
    defaultImageLabel: FLAGSHIP_CUE_IMAGES["cue-02"].label,
  },
  "cue-03": {
    cueId: "cue-03",
    paragraphIndex: 0,
    visualBeatTh: "การประชุมในสภา · ภาพห้องประชุมรัฐสภาขณะอภิปราย",
    shotSpec: "Rhythmic Beat Cut (จังหวะ 1/3) · Wide Chamber Shot · Punch-in 3%",
    safeZoneNote: "โถงประชุมกว้าง ปล่อยโซนล่าง 22% ให้ซับไตเติลคำว่า 'รัฐสภา'",
    imagePromptEn:
      "Wide cinematic documentary photograph inside the grand Thai Parliament assembly chamber during an active legislative session, curved tiers of seats filled with parliamentarians in formal attire, warm overhead architectural lights, 16:9.",
    defaultImageUrl: FLAGSHIP_CUE_IMAGES["cue-03"].url,
    defaultImageLabel: FLAGSHIP_CUE_IMAGES["cue-03"].label,
  },
  "cue-04": {
    cueId: "cue-04",
    paragraphIndex: 0,
    visualBeatTh: "นายกฯ พร้อมกับคณะรัฐมนตรีทั้งหลาย · โต๊ะประชุมคณะรัฐมนตรี",
    shotSpec: "Rhythmic Beat Cut (จังหวะ 2/3) · Medium Group · Subtle Push-in",
    safeZoneNote: "ตัวบุคคลอยู่ครึ่งบนของเฟรม · ป้ายชื่อ 'คณะรัฐมนตรี' ชิดบนขวา",
    imagePromptEn:
      "Editorial documentary photograph of a Prime Minister standing and speaking alongside Cabinet ministers seated around a long dark wood government meeting table with microphones and policy folders, formal attire, authentic news realism, 16:9.",
    defaultImageUrl: FLAGSHIP_CUE_IMAGES["cue-04"].url,
    defaultImageLabel: FLAGSHIP_CUE_IMAGES["cue-04"].label,
  },
  "cue-05": {
    cueId: "cue-05",
    paragraphIndex: 0,
    visualBeatTh: "ศาลตุลาการ · บัลลังก์ศาลและตราชั่งแห่งความยุติธรรม",
    shotSpec: "Rhythmic Beat Cut (จังหวะ 3/3) · Close-Mid Bench · Slow Dolly",
    safeZoneNote: "วางตราชั่งด้านขวาบนเหนือเส้นซับไตเติล หลีกเลี่ยงจุดทับตัวอักษร",
    imagePromptEn:
      "Solemn high-contrast documentary photograph inside a Thai judiciary courtroom, polished wooden judicial bench and brass scales of justice in sharp foreground focus, judge robes softly blurred in background, dramatic side window shadows, 16:9.",
    defaultImageUrl: FLAGSHIP_CUE_IMAGES["cue-05"].url,
    defaultImageLabel: FLAGSHIP_CUE_IMAGES["cue-05"].label,
  },
  "cue-06": {
    cueId: "cue-06",
    paragraphIndex: 0,
    visualBeatTh: "วิกฤตศรัทธาและความเปราะบาง · ภาพซ้อนรอยร้าวสถาบันกับสายตาประชาชน",
    shotSpec: "Dissolve 0.3s · Low-Key Architectural Detail · Slow Push-in 5%",
    safeZoneNote: "โทนมืดคอนทราสต์สูง ซับไตเติลสีขาวชัดบน Scrim ด้านล่าง",
    imagePromptEn:
      "Moody low-key editorial documentary shot of civic marble columns in deep shadow with dramatic diagonal sunlight casting cracks and tension across stone floor, symbolic fragility of public trust, Leica 35mm monochrome-muted grade, 16:9.",
  },

  // Paragraph 1
  "cue-07": {
    cueId: "cue-07",
    paragraphIndex: 1,
    visualBeatTh: "เวทีรับฟังเสียงประชาชน · ประชาชนกำลังแสดงความคิดเห็นต่อหน้าสถาบัน",
    shotSpec: "L-Cut · Medium Wide · Slow Pan Left-to-Right",
    safeZoneNote: "ผู้พูดและผู้ฟังอยู่ระดับ Eye-level ครึ่งบนของภาพ",
    imagePromptEn:
      "Documentary photograph of diverse Thai citizens speaking into a town hall microphone while public representatives listen attentively in a civic auditorium, warm natural illumination, authentic editorial framing, 16:9.",
  },
  "cue-08": {
    cueId: "cue-08",
    paragraphIndex: 1,
    visualBeatTh: "การพิจารณาร่างกฎหมายและแฟ้มนโยบาย · รัฐสภาและเอกสารนิติบัญญัติ",
    shotSpec: "Match Cut · Close-up Legislative Bill & Stamp · Static",
    safeZoneNote: "จัดเอกสารและมือผู้ร่างกฎหมายในโซนกลาง-บน",
    imagePromptEn:
      "Close-up editorial documentary photograph of thick bound legislative law drafts, fountain pen, and Thai constitutional handbook on a dark mahogany desk inside parliament, dramatic desk lamp lighting, 16:9.",
  },
  "cue-09": {
    cueId: "cue-09",
    paragraphIndex: 1,
    visualBeatTh: "โครงสร้างอำนาจที่เต็มไปด้วยแรงเสียดทาน · เฟืองหรือเครือข่ายอำนาจซ้อนทับ",
    shotSpec: "Hard Cut · High-Angle Silhouette Corridor · Camera Drift",
    safeZoneNote: "เว้นระยะขอบล่าง 22% สำหรับซับไตเติลบรรทัดเดียว",
    imagePromptEn:
      "Dramatic high-angle documentary view of silhouetted politicians walking past each other in a dimly lit government ministry corridor, tense institutional friction, muted steel-slate color palette, 16:9.",
  },
  "cue-10": {
    cueId: "cue-10",
    paragraphIndex: 1,
    visualBeatTh: "เครือข่ายอิทธิพลและระบบอุปถัมภ์ · การจับมือเบื้องหลังห้องประชุมลับ",
    shotSpec: "Hard Cut · Tight Framing Handshake in Shadow · Push-in 3%",
    safeZoneNote: "โฟกัสระดับอกและมือในครึ่งบนของเฟรม",
    imagePromptEn:
      "High-contrast editorial documentary close-up of two suited figures shaking hands in a dimly lit private backroom corridor, moody window blinds shadows suggesting patronage networks, 35mm film grain, 16:9.",
  },
  "cue-11": {
    cueId: "cue-11",
    paragraphIndex: 1,
    visualBeatTh: "การต่อรองผลประโยชน์ในรัฐบาลผสม · ผู้นำพรรคหารือหลังฉากสภา",
    shotSpec: "Whip-Cut 0.2s · Over-the-Shoulder Negotiation Table",
    safeZoneNote: "จัดวงสนทนาไว้ 60% ด้านบน กราฟิกข้อความอยู่มุมขวาบน",
    imagePromptEn:
      "Editorial photojournalism shot over the shoulder at a tense closed-door coalition meeting table, political leaders leaning in with folders and whispered negotiations, warm tungsten contrast, 16:9.",
  },
  "cue-12": {
    cueId: "cue-12",
    paragraphIndex: 1,
    visualBeatTh: "ความไม่โปร่งใสและผลประโยชน์ทับซ้อน · เอกสารปกปิดและแสงไฟสืบสวน",
    shotSpec: "Hard Cut · Macro Redacted Files & Microphones · Slow Tilt",
    safeZoneNote: "เน้นข้อความกราฟิกมุมบนขวา หลีกเลี่ยงบริเวณซับไตเติล",
    imagePromptEn:
      "Macro editorial still life of thick confidential audit folders, redacted financial documents, and a brass magnifying glass under harsh tungsten interrogation lamp light on a dark slate desk, 16:9.",
  },
  "cue-13": {
    cueId: "cue-13",
    paragraphIndex: 1,
    visualBeatTh: "ความตึงเครียดเรื่องดุลอำนาจ · ตราชั่งเอียงท่ามกลางเสาหินสถาบัน",
    shotSpec: "Center Split Wipe 0.25s · Symmetrical Analytical View",
    safeZoneNote: "องค์ประกอบสมมาตรซ้าย-ขวา เหนือระดับ 68% จากขอบบน",
    imagePromptEn:
      "Dramatic minimalist editorial photograph of a heavy brass balance scale slightly tilted inside a dark concrete architectural hall, symbolizing tension in separation of powers, sharp rim lighting, 16:9.",
  },
  "cue-14": {
    cueId: "cue-14",
    paragraphIndex: 1,
    visualBeatTh: "สถาบันที่มาจากการเลือกตั้ง · หีบบัตรและสภาผู้แทนราษฎร",
    shotSpec: "Split Left Highlight · Medium Shot Voters & Parliament",
    safeZoneNote: "วางภาพฝั่งซ้ายใน Split-Screen ปล่อยพื้นที่ซับไตเติลล่าง",
    imagePromptEn:
      "Documentary photograph of Thai voters dropping paper ballots beside elected parliamentarians in assembly chamber, bright hopeful daylight tone representing democratic mandate, 16:9.",
  },
  "cue-15": {
    cueId: "cue-15",
    paragraphIndex: 1,
    visualBeatTh: "กลไกและองค์กรที่ไม่ได้ยึดโยงประชาชน · อาคารราชการปิดทึบไร้ผู้คน",
    shotSpec: "Split Right Highlight · Low-Angle Brutalist Facade",
    safeZoneNote: "วางภาพฝั่งขวาเปรียบเทียบตรงจังหวะคำว่า 'ไม่ได้ยึดโยงประชาชน'",
    imagePromptEn:
      "Imposing low-angle architectural photograph of a fortress-like monolithic government building exterior behind iron gates under overcast gray sky, symbolizing insulated unelected bureaucracy, 16:9.",
  },

  // Paragraph 2
  "cue-16": {
    cueId: "cue-16",
    paragraphIndex: 2,
    visualBeatTh: "ความเปราะบางระดับศูนย์กลาง · มุมสูงเหนือย่านศูนย์ราชการและรัฐสภา",
    shotSpec: "Cross Dissolve 0.3s · Aerial Establishing · Slow Pull-back",
    safeZoneNote: "ขอบฟ้าอยู่ 1/3 บน เพื่อให้ซับไตเติลล่างอ่านง่าย",
    imagePromptEn:
      "Aerial twilight documentary view overlooking Bangkok government district and parliament dome surrounded by muted evening haze, calm analytical tone, 16:9.",
  },
  "cue-17": {
    cueId: "cue-17",
    paragraphIndex: 2,
    visualBeatTh: "ความผันผวนในระดับชนชั้นนำ · นักข่าวรุมสัมภาษณ์หน้าทำเนียบ/สภา",
    shotSpec: "Hard Cut · Handheld Press Scrum · Slight Motion",
    safeZoneNote: "ไมโครโฟนและใบหน้าอยู่ครึ่งบนของเฟรม",
    imagePromptEn:
      "Authentic documentary press scrum photograph outside a Thai government house, clusters of journalists holding microphones and cameras around suited political figures, dusk ambient lighting, 16:9.",
  },
  "cue-18": {
    cueId: "cue-18",
    paragraphIndex: 2,
    visualBeatTh: "เกมต่อรองในสภา · นักการเมืองจับกลุ่มคุยข้างห้องประชุมสภา",
    shotSpec: "Quick Cut · Medium Two-Shot · Rack Focus",
    safeZoneNote: "Subject อยู่ที่จุดตัดเก้าช่องบนซ้าย-ขวา",
    imagePromptEn:
      "Editorial photojournalism shot of two parliament members whispering intensely beside wooden lobby doors outside the voting chamber, shallow depth of field, documentary realism, 16:9.",
  },
  "cue-19": {
    cueId: "cue-19",
    paragraphIndex: 2,
    visualBeatTh: "วิถีชีวิตประชาชนทั่วไป · ผู้คนเดินทางยามเช้าบนรถไฟฟ้าและถนนกรุงเทพฯ",
    shotSpec: "J-Cut · Wide Street B-Roll · Slow Dolly",
    safeZoneNote: "Full-bleed + Lower Scrim 25% · ใบหน้าผู้คนไม่ต่ำกว่า 70% Y",
    imagePromptEn:
      "Documentary street photography of everyday Thai commuters riding public transit and walking along a busy Bangkok sidewalk at dusk, authentic candid realism, muted warm tungsten street lights, 16:9.",
  },
  "cue-20": {
    cueId: "cue-20",
    paragraphIndex: 2,
    visualBeatTh: "เศรษฐกิจปากท้อง · ตลาดสด พ่อค้าแม่ค้า และป้ายราคาสินค้า",
    shotSpec: "Hard Cut · Medium Close-Up Market Stall · Static",
    safeZoneNote: "โฟกัสแม่ค้าและป้ายราคาบริเวณกลางจอ",
    imagePromptEn:
      "Candid editorial documentary photo of a local Thai fresh market vendor counting banknotes and organizing produce beside handwritten price tags, warm practical overhead market bulb, 35mm realism, 16:9.",
  },
  "cue-21": {
    cueId: "cue-21",
    paragraphIndex: 2,
    visualBeatTh: "ความเชื่อมั่นของประชาชนทั้งประเทศ · ใบหน้าประชาชนหลากหลายวัยมองกล้องอย่างจริงจัง",
    shotSpec: "Dissolve 0.3s · Eye-Level Community Montage",
    safeZoneNote: "ระดับสายตาอยู่โซน 35% จากขอบบน พ้นซับไตเติล",
    imagePromptEn:
      "Thoughtful documentary portraits of everyday Thai citizens of different generations standing on an urban pedestrian bridge at dusk, looking toward horizon with quiet concern, natural light, 16:9.",
  },
  "cue-22": {
    cueId: "cue-22",
    paragraphIndex: 2,
    visualBeatTh: "นโยบายแก้ปัญหาโครงสร้างและค่าครองชีพ · แผนผังค่าครองชีพและเอกสารงบประมาณ",
    shotSpec: "Hard Cut · Close-up Economic Charts & Household Bills",
    safeZoneNote: "Callout ตัวเลขค่าครองชีพวางโซนขวาบน",
    imagePromptEn:
      "Editorial documentary close-up of Thai household utility bills, grocery receipts, and national budget policy charts laid across a wooden kitchen table under soft evening lamp light, 16:9.",
  },
  "cue-23": {
    cueId: "cue-23",
    paragraphIndex: 2,
    visualBeatTh: "นโยบายสะดุดและขาดความต่อเนื่อง · โครงการก่อสร้างที่หยุดชะงักหรือแฟ้มค้างพิจารณา",
    shotSpec: "Hard Cut · Static Frame · Slight Push-in",
    safeZoneNote: "จัดองค์ประกอบนิ่ง เน้นอารมณ์หยุดชะงัก",
    imagePromptEn:
      "Quiet documentary photograph of a half-finished public infrastructure site and stacked untouched policy binders on an empty desk at sunset, conveying stalled continuity, muted tones, 16:9.",
  },
  "cue-24": {
    cueId: "cue-24",
    paragraphIndex: 2,
    visualBeatTh: "วังวนของความขัดแย้งซ้ำซาก · แผนภาพวงกลมวนซ้ำหรือการจราจรติดขัดวนเป็นวง",
    shotSpec: "Dip to Dark Slate 0.3s · High-Angle Traffic Loop",
    safeZoneNote: "กราฟิกวงวนอยู่กลาง-บน พ้นระยะซับไตเติลล่าง",
    imagePromptEn:
      "High-angle dusk documentary long-exposure photograph of circular urban traffic roundabout with amber and red light trails forming a closed loop, metaphor for recurring political deadlock, 16:9.",
  },

  // Paragraph 3
  "cue-25": {
    cueId: "cue-25",
    paragraphIndex: 3,
    visualBeatTh: "เปิดบทวิเคราะห์โครงสร้างเนื้อหา · โต๊ะทำงานนักรัฐศาสตร์และผังโครงสร้าง",
    shotSpec: "Clean Wipe 0.3s · Top-Down Blueprint Desk",
    safeZoneNote: "จัดผังอยู่ 30%–65% Y เว้นล่างให้ซับไตเติล",
    imagePromptEn:
      "Top-down editorial studio photograph of architectural blueprints, political structure diagrams, and brass drafting tools arranged neatly on a dark slate and oak table, crisp side light, 16:9.",
  },
  "cue-26": {
    cueId: "cue-26",
    paragraphIndex: 3,
    visualBeatTh: "มุ่งวิเคราะห์ปัญหาสถาบันส่วนกลาง · ผังเชื่อมโยงรัฐสภา รัฐบาล และศาล",
    shotSpec: "Slow Zoom Out · Analytical Diagram Reveal",
    safeZoneNote: "ป้ายสถาบันเรียงแนวนอนกลางจอ",
    imagePromptEn:
      "Clean editorial diagram card on dark matte drafting paper showing connected institutional nodes of parliament, cabinet, and judiciary with fine silver ink lines, moody studio lighting, 16:9.",
  },
  "cue-27": {
    cueId: "cue-27",
    paragraphIndex: 3,
    visualBeatTh: "บริบทการเมืองไทยร่วมสมัยอย่างเป็นระบบ · ภาพกรุงเทพฯ ยุคปัจจุบันคู่แผนผัง",
    shotSpec: "Dissolve 0.25s · Modern Bangkok Skyline & Grid Overlay",
    safeZoneNote: "Grid Overlay โปร่งแสงด้านบน ไม่ทับซับไตเติล",
    imagePromptEn:
      "Crisp contemporary editorial photograph of modern Bangkok skyline and civic landmarks at blue hour, architectural precision, calm authoritative documentary atmosphere, 16:9.",
  },
  "cue-28": {
    cueId: "cue-28",
    paragraphIndex: 3,
    visualBeatTh: "ขั้นที่ 1: ปูพื้นความหมายและบทบาทเชิงโครงสร้าง · หนังสือรัฐธรรมนูญและเสาหลัก",
    shotSpec: "Step Reveal Cut (1/4) · Focused Desk Detail",
    safeZoneNote: "การ์ดขั้นที่ 1 ไฮไลต์ชัดเจนในโซนกลาง-บน",
    imagePromptEn:
      "Minimalist editorial photograph of an open Thai political science textbook and constitutional charter beside architectural structural sketches under focused warm reading light, 16:9.",
  },
  "cue-29": {
    cueId: "cue-29",
    paragraphIndex: 3,
    visualBeatTh: "ลำดับขั้นตอนวิเคราะห์ 4 ระยะ · Timeline เส้นเชื่อม 1→2→3→4",
    shotSpec: "Lateral Pan · Blueprint Sequence Cards",
    safeZoneNote: "แถวการ์ด 4 ขั้นอยู่กลางเฟรม 32%–62% Y",
    imagePromptEn:
      "Horizontal editorial flat-lay of four numbered archival index cards connected by thin blue thread on a dark slate drafting board, representing systematic political analysis stages, 16:9.",
  },
  "cue-30": {
    cueId: "cue-30",
    paragraphIndex: 3,
    visualBeatTh: "ขั้นที่ 2: สภาพปัญหาที่ปรากฏในปัจจุบัน · แฟ้มข่าวและรายงานสถานการณ์จริง",
    shotSpec: "Step Reveal Cut (2/4) · Medium News Archive Shot",
    safeZoneNote: "เน้นการ์ดขั้นที่ 2 + ภาพข่าวสถานการณ์ปัจจุบัน",
    imagePromptEn:
      "Editorial documentary shot of current-affairs Thai newspapers, statistical printouts, and highlighted policy crisis reports spread across an analyst desk, moody window light, 16:9.",
  },
  "cue-31": {
    cueId: "cue-31",
    paragraphIndex: 3,
    visualBeatTh: "ขั้นที่ 3: สาเหตุเชิงทฤษฎีทางรัฐศาสตร์ · ห้องสมุดวิชาการและแผนผังทฤษฎี",
    shotSpec: "Step Reveal Cut (3/4) · Wide Academic Library / Whiteboard",
    safeZoneNote: "เน้นการ์ดขั้นที่ 3 คู่กระดานวิเคราะห์เชิงทฤษฎี",
    imagePromptEn:
      "Atmospheric documentary photograph of a quiet university political science library and glass board covered in clean institutional theory diagrams, warm natural afternoon light, 16:9.",
  },
  "cue-32": {
    cueId: "cue-32",
    paragraphIndex: 3,
    visualBeatTh: "ขั้นที่ 4: ผลกระทบต่อสังคมและระบบราชการ · แฟ้มราชการและประชาชนรอรับบริการ",
    shotSpec: "Step Reveal Cut (4/4) · Medium Public Service Hall",
    safeZoneNote: "วางตัวบุคคลครึ่งบน เว้นระยะซับไตเติลล่าง 15%",
    imagePromptEn:
      "Documentary photograph inside a Thai public administration office showing citizens waiting in line with paper forms beside tall stacks of bureaucratic document folders, realistic fluorescent and daylight mix, 16:9.",
  },
  "cue-33": {
    cueId: "cue-33",
    paragraphIndex: 3,
    visualBeatTh: "แนวทางแก้ไขและยุทธศาสตร์ · ภาพกลุ่มนักวิชาการและตัวแทนประชาชนร่วมออกแบบทางออก",
    shotSpec: "L-Cut · Warm Natural Light Workshop · Slow Push-in",
    safeZoneNote: "ใบหน้าผู้ร่วมเสวนาอยู่ระดับ Eye-level ครึ่งบน",
    imagePromptEn:
      "Warm editorial documentary photograph of civic planners, legal scholars, and young Thai citizens collaborating around a bright table with strategy maps, hopeful morning daylight, 16:9.",
  },
  "cue-34": {
    cueId: "cue-34",
    paragraphIndex: 3,
    visualBeatTh: "ฟื้นฟูความน่าเชื่อถือ · อาคารสถาบันโปร่งใสรับแสงเช้าและประชาชนเดินผ่านอย่างมั่นใจ",
    shotSpec: "Cross Dissolve 0.4s · Wide Glass Civic Atrium",
    safeZoneNote: "เน้นความโปร่งใสของแสงและพื้นที่เปิดโล่ง",
    imagePromptEn:
      "Bright editorial architectural photograph of a modern glass-walled civic public hall filled with clean morning sunlight and citizens walking freely inside, symbol of institutional transparency and renewed trust, 16:9.",
  },
  "cue-35": {
    cueId: "cue-35",
    paragraphIndex: 3,
    visualBeatTh: "วางรากฐานประชาธิปไตยไทยระยะยาว · แสงอาทิตย์ยามเช้าส่องผ่านเสาสถาปัตยกรรม",
    shotSpec: "Slow Pull-Back 5% · Golden Hour Colonnade",
    safeZoneNote: "ปล่อยพื้นที่กลางล่างให้ซับไตเติลปิดท้ายชัดเจน",
    imagePromptEn:
      "Golden sunrise light streaming between modern Thai civic colonnades onto an open public plaza with calm silhouettes of citizens walking forward, hopeful long-term democratic horizon, cinematic 35mm, 16:9.",
  },
  "cue-outro": {
    cueId: "cue-outro",
    paragraphIndex: 3,
    visualBeatTh: "End Card ปิดท้าย · สรุปกรอบวิเคราะห์ทั้ง 4 มิติ (01:50)",
    shotSpec: "Cross Dissolve 0.5s · Outro Slate Hold",
    safeZoneNote: "Title กลางเฟรม + แถบสรุป 4 มิติเหนือระยะปลอดภัยล่าง",
    imagePromptEn:
      "Clean dark architectural documentary closing slate with subtle warm golden horizon line and balanced typographic space for 4-pillar summary, minimalist institutional elegance, 16:9.",
  },
};
