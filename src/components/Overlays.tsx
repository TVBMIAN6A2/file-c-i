import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Play } from "lucide-react";
import { sfx } from "../lib/audio";

/* ---------- Màn giới thiệu từng chặng ---------- */
export interface StageMeta {
  n: number;
  title: string;
  sub: string;
  emoji: string;
  color: string;
  boss?: boolean;
}

export function StageSplash({ stage, onDone }: { stage: StageMeta; onDone: () => void }) {
  const cb = useRef(onDone);
  cb.current = onDone;
  useEffect(() => {
    sfx.stage();
    const t = window.setTimeout(() => cb.current(), 2600);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <motion.div
      className="fixed inset-0 z-40 grid cursor-pointer place-items-center overflow-hidden"
      style={{ background: "radial-gradient(circle at 50% 50%, rgba(3,14,26,.78), rgba(3,14,26,.96))" }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.08 }}
      transition={{ duration: 0.35 }}
      onClick={onDone}
    >
      {/* tia sáng quét */}
      {[0, 1, 2].map((i) => (
        <motion.div
          key={i}
          className="absolute h-[140%] w-[16vw] -skew-x-12"
          style={{ background: `linear-gradient(180deg, transparent, ${stage.color}55, transparent)` }}
          initial={{ x: "-120vw" }}
          animate={{ x: "120vw" }}
          transition={{ duration: 1.1, delay: i * 0.18, ease: "easeInOut" }}
        />
      ))}
      {/* vòng sóng */}
      {[0, 1, 2].map((i) => (
        <motion.div
          key={i}
          className="absolute rounded-full border-2"
          style={{ borderColor: stage.color, width: "30vmin", height: "30vmin" }}
          initial={{ scale: 0.3, opacity: 0.9 }}
          animate={{ scale: 4.2, opacity: 0 }}
          transition={{ duration: 1.8, delay: 0.1 + i * 0.35, ease: "easeOut", repeat: 1 }}
        />
      ))}
      <div className="relative z-10 flex max-w-[90vw] flex-col items-center px-6 text-center">
        <motion.div
          className="mb-1 text-[7rem] leading-none"
          initial={{ scale: 0, rotate: -200 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 160, damping: 11, delay: 0.1 }}
        >
          {stage.emoji}
        </motion.div>
        <motion.div
          className="chip mb-3 text-base tracking-[0.35em]"
          style={{ background: `${stage.color}33`, color: stage.color, border: `1px solid ${stage.color}` }}
          initial={{ y: 30, opacity: 0, letterSpacing: "1em" }}
          animate={{ y: 0, opacity: 1, letterSpacing: "0.35em" }}
          transition={{ delay: 0.25, duration: 0.5 }}
        >
          {stage.boss ? "THỬ THÁCH CUỐI" : `CHẶNG ${stage.n}`}
        </motion.div>
        <motion.h2
          className="title-text font-display text-[3.4rem] font-extrabold text-white"
          style={{ textShadow: `0 0 40px ${stage.color}` }}
          initial={{ y: 60, opacity: 0, scale: 0.8 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          transition={{ delay: 0.35, type: "spring", stiffness: 120, damping: 14 }}
        >
          {stage.title}
        </motion.h2>
        <motion.p className="card-text mt-2 text-xl font-semibold text-sky-100/90" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
          {stage.sub}
        </motion.p>
        <motion.div className="mt-6 text-sm font-semibold text-white/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2 }}>
          Nhấn để bỏ qua
        </motion.div>
      </div>
    </motion.div>
  );
}

/* ---------- Banner lớn giữa màn hình (combo, cảnh báo giờ...) ---------- */
export interface BannerData {
  id: number;
  text: string;
  sub?: string;
  color: string;
  level: number;
}

export function BannerLayer({ banner }: { banner: BannerData | null }) {
  return (
    <div className="pointer-events-none fixed inset-0 z-30 grid place-items-center">
      <AnimatePresence>
        {banner && (
          <motion.div
            key={banner.id}
            className="flex flex-col items-center text-center"
            initial={{ scale: 0.1, rotate: -14, opacity: 0 }}
            animate={{ scale: [0.1, 1.35, 1], rotate: [-14, 5, -2], opacity: 1 }}
            exit={{ scale: 1.8, opacity: 0, y: -60, filter: "blur(10px)" }}
            transition={{ duration: 0.6, ease: "backOut" }}
          >
            <div
              className="title-text font-display font-extrabold text-white"
              style={{
                fontSize: `${3.6 + Math.min(banner.level, 4) * 0.45}rem`,
                textShadow: `0 0 30px ${banner.color}, 0 0 80px ${banner.color}, 0 6px 0 rgba(0,0,0,.35)`,
                WebkitTextStroke: `2px ${banner.color}`,
                paintOrder: "stroke fill",
              }}
            >
              {banner.text}
            </div>
            {banner.sub && (
              <div className="chip mt-1 text-lg" style={{ background: banner.color, color: "#10161f" }}>
                {banner.sub}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---------- Flash toàn màn hình ---------- */
export function FlashLayer({ flash }: { flash: { n: number; kind: "ok" | "bad" | "gold" } | null }) {
  const bg = (k: string) =>
    k === "ok"
      ? "radial-gradient(circle at 50% 55%, rgba(52,211,153,.55), rgba(16,185,129,.12) 55%, transparent 75%)"
      : k === "bad"
        ? "radial-gradient(circle at 50% 55%, rgba(248,113,113,.6), rgba(220,38,38,.2) 55%, transparent 80%)"
        : "radial-gradient(circle at 50% 50%, rgba(253,224,71,.65), rgba(245,158,11,.2) 55%, transparent 80%)";
  return (
    <AnimatePresence>
      {flash && (
        <motion.div
          key={flash.n}
          className="pointer-events-none fixed inset-0 z-20"
          style={{ background: bg(flash.kind) }}
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 0.75, ease: "easeOut" }}
        />
      )}
    </AnimatePresence>
  );
}

/* ---------- Chữ điểm bay lên ---------- */
export interface Floater {
  id: number;
  text: string;
  x: number;
  y: number;
  color: string;
}
export function FloaterLayer({ items }: { items: Floater[] }) {
  return (
    <div className="pointer-events-none fixed inset-0 z-30">
      <AnimatePresence>
        {items.map((f) => (
          <motion.div
            key={f.id}
            className="absolute font-display text-5xl font-extrabold"
            style={{ left: f.x, top: f.y, color: f.color, textShadow: "0 3px 0 rgba(0,0,0,.4), 0 0 24px currentColor", translateX: "-50%" }}
            initial={{ y: 0, opacity: 0, scale: 0.4 }}
            animate={{ y: -130, opacity: [0, 1, 1, 0], scale: [0.4, 1.3, 1, 1] }}
            transition={{ duration: 1.3, ease: "easeOut" }}
          >
            {f.text}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/* ---------- Hết giờ ---------- */
export function TimeUpOverlay() {
  return (
    <motion.div
      className="fixed inset-0 z-40 grid place-items-center bg-[radial-gradient(circle,rgba(127,29,29,.75),rgba(3,14,26,.95))]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.div
        className="flex flex-col items-center text-center"
        initial={{ scale: 3, opacity: 0, rotate: 8 }}
        animate={{ scale: 1, opacity: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 140, damping: 12 }}
      >
        <motion.div className="text-[8rem] leading-none" animate={{ rotate: [-10, 10, -10] }} transition={{ repeat: Infinity, duration: 0.5 }}>
          ⏰
        </motion.div>
        <div className="title-text font-display text-[5rem] font-extrabold text-white [text-shadow:0_0_50px_#ef4444]">HẾT GIỜ!</div>
        <div className="card-text text-xl font-semibold text-red-100">Các câu chưa làm được tính là chưa đạt</div>
      </motion.div>
    </motion.div>
  );
}

/* ---------- Hộp xác nhận ---------- */
export function ConfirmModal({
  title,
  text,
  confirmLabel,
  onConfirm,
  onCancel,
}: {
  title: string;
  text: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);
  return (
    <motion.div className="fixed inset-0 z-50 grid place-items-center bg-black/60 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div className="paper w-[min(30rem,90vw)] p-8 text-center" initial={{ scale: 0.8, y: 30 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, opacity: 0 }}>
        <AlertTriangle className="mx-auto mb-2 text-amber-600" size={44} />
        <h3 className="title-text font-display text-3xl font-extrabold">{title}</h3>
        <p className="card-text mt-1 text-lg font-medium text-ink-soft">{text}</p>
        <div className="relative z-10 mt-6 flex justify-center gap-3">
          <button className="btn btn-navy" onClick={onCancel}>
            <Play size={18} /> Làm tiếp
          </button>
          <button className="btn btn-ghost !text-ink !border-ink/30 !bg-ink/5" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
