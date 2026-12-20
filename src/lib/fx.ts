import confetti from "canvas-confetti";
import { sfx } from "./audio";

const COLORS = ["#fbbf24", "#2dd4bf", "#f97316", "#60a5fa", "#f472b6", "#a3e635", "#ffffff"];
const Z = 9999;

let shapes: confetti.Shape[] | null = null;
function emojiShapes(): confetti.Shape[] {
  if (shapes) return shapes;
  try {
    shapes = ["🌍", "🌏", "🧭", "⭐", "🗺️", "🏔️"].map((text) => confetti.shapeFromText({ text, scalar: 2.2 }));
  } catch {
    shapes = [];
  }
  return shapes;
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** Bắn pháo giấy từ vị trí (x,y) theo tỉ lệ 0..1 của màn hình */
export function burst(x = 0.5, y = 0.6, power = 1) {
  const base = { origin: { x, y }, zIndex: Z, colors: COLORS, disableForReducedMotion: false };
  confetti({ ...base, particleCount: Math.round(70 * power), spread: 75, startVelocity: 45, scalar: 1.1 });
  confetti({ ...base, particleCount: Math.round(30 * power), spread: 120, startVelocity: 28, decay: 0.92, scalar: 0.8, ticks: 120 });
  const sh = emojiShapes();
  if (sh.length) {
    confetti({ ...base, particleCount: Math.round(10 * power), spread: 90, startVelocity: 38, shapes: sh, scalar: 2, flat: true, colors: undefined });
  }
}

/** Hai khẩu pháo hai bên màn hình – dùng cho combo */
export function cannons(power = 1) {
  const end = Date.now() + 500 * power;
  const frame = () => {
    confetti({ particleCount: 6, angle: 60, spread: 60, origin: { x: 0, y: 0.75 }, colors: COLORS, zIndex: Z, startVelocity: 62 });
    confetti({ particleCount: 6, angle: 120, spread: 60, origin: { x: 1, y: 0.75 }, colors: COLORS, zIndex: Z, startVelocity: 62 });
    if (Date.now() < end) requestAnimationFrame(frame);
  };
  frame();
}

/** Mưa biểu tượng địa lí từ trên xuống */
export function emojiRain(ms = 2500) {
  const sh = emojiShapes();
  const end = Date.now() + ms;
  const frame = () => {
    confetti({
      particleCount: 3,
      angle: 270,
      spread: 50,
      startVelocity: rand(12, 22),
      gravity: 0.7,
      origin: { x: Math.random(), y: -0.05 },
      zIndex: Z,
      ...(sh.length ? { shapes: sh, scalar: 2.2, flat: true } : { colors: COLORS }),
      ticks: 300,
    });
    if (Date.now() < end) requestAnimationFrame(frame);
  };
  frame();
}

let fwToken = 0;

/** Pháo hoa nhiều đợt (kèm tiếng nổ) */
export function fireworks(ms = 4000, withSound = true) {
  const end = Date.now() + ms;
  const mine = ++fwToken;
  const tick = () => {
    const left = end - Date.now();
    if (left <= 0 || mine !== fwToken) return;
    const n = Math.round(40 * (left / ms) + 25);
    confetti({
      startVelocity: 32,
      spread: 360,
      ticks: 70,
      zIndex: Z,
      particleCount: n,
      colors: COLORS,
      origin: { x: rand(0.1, 0.9), y: rand(0.05, 0.5) },
    });
    if (withSound) {
      sfx.pop();
    }
    window.setTimeout(tick, rand(220, 480));
  };
  tick();
}

/** Làn khói xám + mảnh vỡ khi trả lời sai */
export function sadPuff(x = 0.5, y = 0.5) {
  confetti({
    particleCount: 26,
    spread: 100,
    startVelocity: 18,
    gravity: 0.5,
    decay: 0.93,
    scalar: 1.1,
    ticks: 90,
    colors: ["#64748b", "#94a3b8", "#475569", "#ef4444"],
    origin: { x, y },
    zIndex: Z,
    shapes: ["circle", "square"],
  });
}

/** Tia lửa khi đánh trúng Boss */
export function sparks(x = 0.5, y = 0.4, power = 1) {
  confetti({
    particleCount: Math.round(50 * power),
    spread: 360,
    startVelocity: 40,
    gravity: 0.8,
    ticks: 60,
    scalar: 0.9,
    colors: ["#fde047", "#fb923c", "#ef4444", "#ffffff"],
    origin: { x, y },
    zIndex: Z,
  });
}

/** Chiến thắng lớn – dùng cho kết quả điểm cao */
export function victory() {
  cannons(2.2);
  emojiRain(3500);
  fireworks(5200, true);
}

export function stopAll() {
  fwToken++;
  confetti.reset();
}
