import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Clock, FileCheck2, Maximize, Play, ShieldCheck, Sparkles, Trophy, Volume2, VolumeX, Zap } from "lucide-react";
import Globe from "./Globe";
import { sfx } from "../lib/audio";
import type { Mode } from "../lib/game";
import { mcqList, shortList, tfList } from "../data/questions";

interface Props {
  best: number | null;
  muted: boolean;
  onToggleMute: () => void;
  initialName: string;
  onStart: (mode: Mode, name: string) => void;
}

const FULL = mcqList.length + tfList.length + shortList.length;
const QUICK = 25;

function useSoundFiles() {
  const [, force] = useState(0);
  useEffect(() => sfx.subscribe(() => force((n) => n + 1)), []);
  const found = Object.values(sfx.status).filter(Boolean).length;
  const checked = Object.keys(sfx.status).length;
  return { found, checked };
}

export default function StartScreen({ best, muted, onToggleMute, initialName, onStart }: Props) {
  const [mode, setMode] = useState<Mode>("full");
  const [name, setName] = useState(initialName);
  const { found, checked } = useSoundFiles();
  const electron = window.electronAPI;

  const modes: { id: Mode; title: string; desc: string; count: number; icon: string }[] = [
    { id: "full", title: "Đề đầy đủ", desc: `${mcqList.length} trắc nghiệm · ${tfList.length} Đúng/Sai · ${shortList.length} trả lời ngắn`, count: FULL, icon: "📜" },
    { id: "quick", title: "Đề rút gọn", desc: "15 trắc nghiệm · 6 Đúng/Sai · 4 trả lời ngắn (rút ngẫu nhiên)", count: QUICK, icon: "⚡" },
  ];

  return (
    <div className="relative z-10 grid h-full min-h-0 grid-cols-1 items-center gap-4 overflow-y-auto px-[4vw] py-5 lg:grid-cols-[1.1fr_0.9fr]">
      {/* ---------- Cột trái ---------- */}
      <div className="flex flex-col items-start gap-4">
        <motion.div className="chip glass !px-4 !py-1.5 text-sm tracking-[0.18em] text-[color:var(--accent)]" initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <Clock size={16} /> BÀI KIỂM TRA 15 PHÚT · ĐỊA LÍ 7 · HỌC KÌ I
        </motion.div>

        <div>
          <motion.h1
            className="font-display text-[clamp(3.4rem,8.2vw,7.5rem)] font-extrabold leading-[1.05] tracking-tight"
            initial={{ opacity: 0, x: -80, filter: "blur(14px)" }}
            animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
            transition={{ type: "spring", stiffness: 90, damping: 16, delay: 0.1 }}
          >
            <span className="gtext">ATLAS</span>
            <br />
            <span className="gtext">QUEST</span>
          </motion.h1>
          <motion.p className="title-text mt-1 font-display text-[1.7rem] font-bold text-sky-100" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
            Hành trình khám phá <span className="text-[color:var(--accent)]">Châu Á</span> &amp; <span className="text-amber-300">Châu Phi</span> 🌏🌍
          </motion.p>
        </div>

        {/* Chọn đề */}
        <div className="grid w-full max-w-[40rem] gap-3 sm:grid-cols-2">
          {modes.map((m, i) => {
            const on = mode === m.id;
            return (
              <motion.button
                key={m.id}
                onClick={() => {
                  sfx.unlock();
                  sfx.select();
                  setMode(m.id);
                }}
                className="glass relative rounded-2xl p-4 text-left transition-colors"
                style={{ borderColor: on ? "var(--accent)" : undefined, background: on ? "color-mix(in srgb, var(--accent) 20%, rgba(6,26,46,.7))" : undefined, boxShadow: on ? "0 0 34px -4px var(--accent)" : undefined }}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.55 + i * 0.1 }}
                whileHover={{ y: -4 }}
                whileTap={{ scale: 0.97 }}
              >
                <div className="flex items-center gap-2">
                  <span className="text-2xl leading-none">{m.icon}</span>
                  <span className="font-display text-xl font-extrabold leading-tight text-white">{m.title}</span>
                  <span className="chip ml-auto bg-white/15 text-white">{m.count} câu</span>
                </div>
                <div className="card-text mt-1.5 text-sm font-medium text-sky-100/80">{m.desc}</div>
                {on && (
                  <motion.span layoutId="mode-check" className="absolute -right-2 -top-2 grid h-7 w-7 place-items-center rounded-full bg-[color:var(--accent)] text-ocean-950">
                    <ShieldCheck size={18} />
                  </motion.span>
                )}
              </motion.button>
            );
          })}
        </div>

        <motion.div className="flex w-full max-w-[40rem] flex-wrap items-center gap-3" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}>
          <input
            value={name}
            onChange={(e) => setName(e.target.value.slice(0, 24))}
            placeholder="Tên của bạn (không bắt buộc)"
            className="glass min-w-[12rem] flex-1 rounded-full px-5 py-3 text-base font-semibold text-white outline-none placeholder:text-white/40 focus:border-[color:var(--accent)]"
          />
          <motion.button
            className="btn btn-gold shine text-xl"
            onClick={() => {
              sfx.unlock();
              onStart(mode, name.trim());
            }}
            animate={{ scale: [1, 1.04, 1] }}
            transition={{ repeat: Infinity, duration: 1.8 }}
          >
            <Play size={24} fill="currentColor" /> BẮT ĐẦU HÀNH TRÌNH
          </motion.button>
        </motion.div>

        {/* Hàng tiện ích */}
        <motion.div className="flex flex-wrap items-center gap-2.5 text-sm font-semibold text-sky-100/80" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }}>
          <button className="btn btn-ghost !px-4 !py-2 text-sm" onClick={onToggleMute}>
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />} {muted ? "Âm thanh: TẮT" : "Âm thanh: BẬT"}
          </button>
          <button
            className="btn btn-ghost !px-4 !py-2 text-sm"
            onClick={() => {
              sfx.unlock();
              sfx.correct();
              window.setTimeout(() => sfx.wrong(), 1300);
            }}
          >
            <Zap size={16} /> Nghe thử Đúng / Sai
          </button>
          {electron && (
            <button className="btn btn-ghost !px-4 !py-2 text-sm" onClick={() => electron.toggleFullscreen()}>
              <Maximize size={16} /> Toàn màn hình (F11)
            </button>
          )}
          <span className="chip glass !py-1.5 text-xs" title="sai.mp3 và true1–5.mp3">
            <FileCheck2 size={14} className={found ? "text-emerald-300" : "text-amber-300"} />
            {checked < 6 ? "Đang kiểm tra file âm thanh…" : found ? `Đã nhận ${found}/6 file âm thanh của bạn` : "Dùng âm thanh tự tạo (chưa thấy file mp3)"}
          </span>
        </motion.div>
      </div>

      {/* ---------- Cột phải: quả địa cầu ---------- */}
      <motion.div className="relative mx-auto hidden aspect-square w-[min(88vh,52vw)] lg:block" initial={{ opacity: 0, scale: 0.6, rotate: -30 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 60, damping: 14, delay: 0.2 }}>
        <div className="anim-spin-rev absolute inset-[7%] rounded-full border-2 border-dashed border-white/25" />
        <div className="anim-spin-slow absolute inset-[0%] rounded-full border border-white/10">
          <span className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 text-4xl" style={{ transform: "translate(-50%,-50%) rotate(90deg)" }}>
            ✈️
          </span>
        </div>
        <div className="anim-float h-full w-full">
          <Globe region="spin" accent="#2dd4bf" />
        </div>
        <motion.div className="chip glass absolute -left-2 top-[14%] !px-4 !py-2 text-base text-white" animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 3.4 }}>
          🌏 <b className="text-[color:var(--accent)]">Châu Á</b>
        </motion.div>
        <motion.div className="chip glass absolute -right-2 top-[58%] !px-4 !py-2 text-base text-white" animate={{ y: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 3.9 }}>
          🌍 <b className="text-amber-300">Châu Phi</b>
        </motion.div>
        {best !== null && (
          <motion.div className="chip absolute -bottom-1 left-1/2 -translate-x-1/2 !px-5 !py-2 text-base" style={{ background: "linear-gradient(180deg,#fde68a,#f59e0b)", color: "#3b2300" }} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.2 }}>
            <Trophy size={18} /> Kỷ lục của bạn: {best.toFixed(1).replace(".", ",")} điểm
          </motion.div>
        )}
        <Sparkles className="absolute -top-4 right-[18%] text-amber-200" size={30} style={{ animation: "twinkle 3s infinite" }} />
      </motion.div>
    </div>
  );
}
