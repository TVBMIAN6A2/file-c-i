import { motion } from "framer-motion";
import { Flame, LogOut, Maximize, Sparkles, Volume2, VolumeX } from "lucide-react";
import AnimatedNumber from "./AnimatedNumber";
import Globe from "./Globe";
import { fmtTime } from "../lib/game";
import type { Region } from "../data/questions";

export type DotStatus = "ok" | "bad" | "todo";

interface Props {
  index: number;
  total: number;
  statuses: DotStatus[];
  /** chỉ số bắt đầu của mỗi chặng (để chèn khoảng cách giữa các nhóm dot) */
  breaks: number[];
  stageLabel: string;
  timeLeft: number;
  totalTime: number;
  paused: boolean;
  danger: boolean;
  xp: number;
  streak: number;
  muted: boolean;
  onToggleMute: () => void;
  onExit: () => void;
  region: Region;
  accent: string;
  pulse: { n: number; color: string };
}

export default function Hud(p: Props) {
  const R = 22;
  const C = 2 * Math.PI * R;
  const frac = Math.max(0, Math.min(1, p.timeLeft / p.totalTime));
  const timerColor = p.timeLeft <= 60 ? "#f87171" : p.timeLeft <= 180 ? "#fbbf24" : "var(--accent)";
  const electron = typeof window !== "undefined" ? window.electronAPI : undefined;

  return (
    <div className="glass relative z-10 mx-3 mt-3 flex items-center gap-4 rounded-2xl px-4 py-2.5">
      {/* Thương hiệu */}
      <div className="hidden shrink-0 items-center gap-2.5 lg:flex">
        <div className="h-[3.6rem] w-[3.6rem] shrink-0">
          <Globe region={p.region} accent={p.accent} pulse={p.pulse} />
        </div>
        <div className="hidden leading-tight xl:block">
          <div className="font-display text-lg font-extrabold tracking-wide text-white">ATLAS QUEST</div>
          <div className="text-[0.7rem] font-semibold uppercase tracking-widest text-sky-200/70">Địa lí 7 · Học kì I</div>
        </div>
      </div>

      {/* Hành trình */}
      <div className="min-w-0 flex-1">
        <div className="mb-1.5 flex items-baseline justify-between gap-3">
          <div className="font-display text-lg font-extrabold leading-tight text-white">
            Câu <span className="text-[color:var(--accent)]">{Math.min(p.index + 1, p.total)}</span>
            <span className="text-white/50">/{p.total}</span>
          </div>
          <div className="truncate text-sm font-bold text-sky-100/80">{p.stageLabel}</div>
        </div>
        <div className="flex items-center overflow-hidden" aria-label="Tiến độ">
          {p.statuses.map((s, i) => {
            const isCur = i === p.index;
            return (
              <div key={i} className="flex flex-1 items-center justify-center" style={{ marginLeft: p.breaks.includes(i) && i !== 0 ? "0.9rem" : 0 }}>
                <motion.span
                  className="block rounded-full"
                  style={{
                    height: isCur ? "0.95rem" : "0.6rem",
                    width: "86%",
                    maxWidth: "1.6rem",
                    minWidth: "0.3rem",
                    background: s === "ok" ? "#34d399" : s === "bad" ? "#f87171" : isCur ? "var(--accent)" : "rgba(255,255,255,.2)",
                    boxShadow: isCur ? "0 0 14px var(--accent)" : s === "ok" ? "0 0 8px #34d39988" : "none",
                  }}
                  animate={isCur ? { scaleY: [1, 1.25, 1], opacity: [1, 0.75, 1] } : { scale: 1, opacity: 1 }}
                  transition={isCur ? { repeat: Infinity, duration: 1.2 } : { type: "spring", stiffness: 300, damping: 14 }}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Chuỗi + XP */}
      <motion.div
        key={p.streak}
        className="chip shrink-0 !px-3 !py-1.5 text-base"
        style={{
          background: p.streak >= 3 ? "linear-gradient(180deg,#fb923c,#dc2626)" : "rgba(255,255,255,.1)",
          color: "#fff",
          boxShadow: p.streak >= 3 ? "0 0 24px #f97316aa" : "none",
        }}
        initial={{ scale: 1.5 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 12 }}
        title="Chuỗi đúng liên tiếp"
      >
        <Flame size={20} className={p.streak >= 2 ? "text-yellow-200" : "text-white/60"} style={p.streak >= 3 ? { animation: "flicker .5s infinite" } : undefined} />
        <span className="font-display text-lg font-extrabold">×{p.streak}</span>
      </motion.div>

      <div className="chip shrink-0 !px-3 !py-1.5 text-base" style={{ background: "rgba(251,191,36,.15)", color: "#fde68a", border: "1px solid rgba(251,191,36,.4)" }} title="Điểm kinh nghiệm">
        <Sparkles size={18} />
        <AnimatedNumber value={p.xp} className="font-display text-lg font-extrabold" vi={false} />
        <span className="text-xs">XP</span>
      </div>

      {/* Đồng hồ */}
      <div className="relative grid h-[3.9rem] w-[3.9rem] shrink-0 place-items-center" title={p.paused ? "Đồng hồ tạm dừng khi xem đáp án" : "Thời gian còn lại"}>
        <svg viewBox="0 0 52 52" className="absolute inset-0 -rotate-90">
          <circle cx={26} cy={26} r={R} fill="rgba(0,0,0,.35)" stroke="rgba(255,255,255,.14)" strokeWidth={4} />
          <circle
            cx={26}
            cy={26}
            r={R}
            fill="none"
            stroke={timerColor}
            strokeWidth={4}
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={C * (1 - frac)}
            style={{ transition: "stroke-dashoffset .3s linear, stroke .5s", filter: `drop-shadow(0 0 5px ${timerColor})` }}
          />
        </svg>
        <div className={`relative font-display text-[0.95rem] font-extrabold leading-none ${p.danger ? "animate-pulse text-red-300" : "text-white"}`}>{fmtTime(p.timeLeft)}</div>
        {p.paused && <div className="absolute -bottom-2 whitespace-nowrap rounded-full bg-sky-500 px-1.5 text-[0.55rem] font-bold leading-4 text-white">TẠM DỪNG</div>}
      </div>

      <div className="flex shrink-0 gap-1.5">
        <button className="btn btn-ghost !p-2.5" onClick={p.onToggleMute} aria-label="Bật/tắt âm thanh" title="Bật/tắt âm thanh">
          {p.muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
        </button>
        {electron && (
          <button className="btn btn-ghost !p-2.5" onClick={() => electron.toggleFullscreen()} aria-label="Toàn màn hình" title="Toàn màn hình (F11)">
            <Maximize size={20} />
          </button>
        )}
        <button className="btn btn-ghost !p-2.5" onClick={p.onExit} aria-label="Thoát bài làm" title="Thoát">
          <LogOut size={20} />
        </button>
      </div>
    </div>
  );
}
