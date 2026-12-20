import {
  essayList,
  mcqList,
  shortList,
  tfList,
  type Level,
  type MCQ,
  type Question,
  type Region,
  type ShortQ,
  type TF,
} from "../data/questions";

export type Mode = "full" | "quick";

/** 15 phút. (Chỉ để thử nghiệm: mở index.html?t=30 sẽ rút còn 30 giây) */
function readSeconds(): number {
  try {
    const t = parseInt(new URLSearchParams(window.location.search).get("t") || "", 10);
    if (t >= 5 && t <= 900) return t;
  } catch {
    /* ignore */
  }
  return 15 * 60;
}
export const TEST_SECONDS = readSeconds();

export interface PMCQ extends Omit<MCQ, "options" | "answer"> {
  options: { text: string; correct: boolean; orig: number }[];
  answerIndex: number;
}
export interface PTF extends TF {
  /** true => nút "Sai" nằm bên trái */
  flip: boolean;
}
export type PQ = PMCQ | PTF | ShortQ;

export interface Answered {
  id: string;
  type: PQ["type"];
  label: string;
  q: string;
  correct: boolean;
  given: string;
  right: string;
  timeMs: number;
}

export function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function sample<T>(arr: T[], n: number): T[] {
  const picked = new Set(shuffle(arr.map((_, i) => i)).slice(0, n));
  return arr.filter((_, i) => picked.has(i));
}

/** Xáo trộn vị trí đáp án, đảm bảo đáp án đúng KHÔNG nằm ở vị trí gốc của đề */
function prepareMCQ(q: MCQ): PMCQ {
  const base = q.options.map((text, i) => ({ text, correct: i === q.answer, orig: i }));
  let opts = shuffle(base);
  let guard = 0;
  while ((opts[q.answer].correct || opts.every((o, i) => o.orig === i)) && guard < 50) {
    opts = shuffle(base);
    guard++;
  }
  const { options: _o, answer: _a, ...rest } = q;
  void _o;
  void _a;
  return { ...rest, options: opts, answerIndex: opts.findIndex((o) => o.correct) };
}

export function buildTest(mode: Mode): PQ[] {
  let mcq = mcqList;
  let tf = tfList;
  let short = shortList;
  if (mode === "quick") {
    const lv = (l: Level) => mcqList.filter((m) => m.level === l);
    const keep = new Set([...sample(lv("Nhận biết"), 5), ...sample(lv("Thông hiểu"), 5), ...sample(lv("Vận dụng"), 5)].map((m) => m.id));
    mcq = mcqList.filter((m) => keep.has(m.id));
    tf = sample(tfList, 6);
    short = sample(shortList, 4);
  }
  return [
    ...mcq.map(prepareMCQ),
    ...tf.map((t): PTF => ({ ...t, flip: Math.random() < 0.5 })),
    ...short,
  ];
}

export function essays() {
  return essayList;
}

/** Chuẩn hoá số nhập tay: "0,17%" "0.17" "1,7 lần" => 0.17 / 1.7 */
export function parseNumber(raw: string): number | null {
  const cleaned = raw
    .toLowerCase()
    .replace(/lần|%|\s/g, "")
    .replace(/,/g, ".");
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
  return parseFloat(cleaned);
}

export function checkShort(q: ShortQ, raw: string): boolean {
  const n = parseNumber(raw);
  return n !== null && Math.abs(n - q.answer) < 1e-9;
}

export const regionInfo: Record<Region, { label: string; emoji: string; accent: string }> = {
  asia: { label: "Châu Á", emoji: "🌏", accent: "#2dd4bf" },
  africa: { label: "Châu Phi", emoji: "🌍", accent: "#f59e0b" },
  world: { label: "Thế giới", emoji: "🌐", accent: "#60a5fa" },
};

export interface Rank {
  title: string;
  note: string;
  emoji: string;
  color: string;
}

export function getRank(score10: number): Rank {
  if (score10 >= 9)
    return { title: "Nhà Địa lí học xuất sắc", note: "Cả thế giới nằm gọn trong bản đồ của bạn!", emoji: "🏆", color: "#fbbf24" };
  if (score10 >= 8)
    return { title: "Thuyền trưởng đại dương", note: "Vững tay lái, kiến thức rất chắc!", emoji: "⚓", color: "#38bdf8" };
  if (score10 >= 6.5)
    return { title: "Hoa tiêu tài ba", note: "Gần tới đích rồi, ôn thêm một chút nữa nhé!", emoji: "🧭", color: "#2dd4bf" };
  if (score10 >= 5)
    return { title: "Thủy thủ chăm chỉ", note: "Có tiến bộ — xem lại các câu sai rồi ra khơi lần nữa!", emoji: "⛵", color: "#a3e635" };
  return { title: "Nhà thám hiểm tập sự", note: "Mỗi chuyến đi đều là một bài học. Thử lại nào!", emoji: "🗺️", color: "#fb923c" };
}

export function typeLabel(q: Question): string {
  return q.type === "mcq" ? "Trắc nghiệm" : q.type === "tf" ? "Đúng / Sai" : "Trả lời ngắn";
}

export function fmtTime(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}
