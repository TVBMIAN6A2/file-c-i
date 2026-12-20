import { useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import { Award, CheckCircle2, Clock, Flame, Home, RotateCcw, Sparkles, Star, Swords, XCircle } from "lucide-react";
import AnimatedNumber from "./AnimatedNumber";
import { sfx } from "../lib/audio";
import { burst, emojiRain, stopAll, victory } from "../lib/fx";
import { fmtTime, getRank, type Answered } from "../lib/game";

interface Props {
  answered: Answered[];
  total: number;
  xp: number;
  bestStreak: number;
  timeUsedSec: number;
  timeUp: boolean;
  name: string;
  boss: { score: number; max: number } | null;
  onRetry: () => void;
  onHome: () => void;
}

const typeName = { mcq: "Trắc nghiệm", tf: "Đúng / Sai", short: "Trả lời ngắn" } as const;

export default function ResultScreen({ answered, total, xp, bestStreak, timeUsedSec, timeUp, name, boss, onRetry, onHome }: Props) {
  const correct = answered.filter((a) => a.correct).length;
  const wrong = answered.filter((a) => !a.correct);
  const score10 = total ? Math.round((correct / total) * 100) / 10 : 0;
  const rank = getRank(score10);
  const stars = score10 >= 9 ? 3 : score10 >= 7 ? 2 : score10 >= 5 ? 1 : 0;

  const sections = useMemo(
    () =>
      (["mcq", "tf", "short"] as const)
        .map((t) => {
          const list = answered.filter((a) => a.type === t);
          return { t, n: list.length, ok: list.filter((a) => a.correct).length };
        })
        .filter((s) => s.n > 0),
    [answered]
  );

  useEffect(() => {
    const timers: number[] = [];
    if (score10 >= 8) {
      sfx.fanfare(true);
      timers.push(window.setTimeout(() => victory(), 350));
    } else if (score10 >= 5) {
      sfx.fanfare(false);
      burst(0.5, 0.45, 1.6);
      emojiRain(1800);
    } else {
      sfx.sad();
    }
    for (let i = 0; i < stars; i++) timers.push(window.setTimeout(() => sfx.coin(), 900 + i * 420));
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      stopAll();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="dark-scroll relative z-10 h-full overflow-y-auto px-[3vw] py-5">
      <div className="mx-auto grid max-w-[76rem] gap-5 lg:grid-cols-[27rem_1fr]">
        {/* ---------- Thẻ xếp hạng ---------- */}
        <motion.div className="paper px-7 pb-7 pt-8 text-center lg:sticky lg:top-0 lg:self-start" initial={{ opacity: 0, y: 80, rotate: -3, scale: 0.9 }} animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }} transition={{ type: "spring", stiffness: 110, damping: 14 }}>
          <div className="relative z-10">
            <div className="text-sm font-extrabold uppercase tracking-[0.25em] text-ink-soft">{timeUp ? "Hết giờ · " : ""}Kết quả hành trình</div>
            <motion.div className="mx-auto my-2 grid h-36 w-36 place-items-center rounded-full text-[5rem] leading-none" style={{ background: `radial-gradient(circle at 30% 25%, ${rank.color}, #0b2239 85%)`, boxShadow: `0 0 60px ${rank.color}aa, inset 0 -8px 20px rgba(0,0,0,.4)` }} initial={{ scale: 0, rotate: -270 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 100, damping: 10, delay: 0.3 }}>
              <span className="anim-float">{rank.emoji}</span>
            </motion.div>
            <div className="flex justify-center gap-1.5">
              {[0, 1, 2].map((k) => (
                <motion.div key={k} initial={{ scale: 0, rotate: -180, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ delay: 0.9 + k * 0.42, type: "spring", stiffness: 260, damping: 11 }}>
                  <Star size={44} className={k < stars ? "fill-amber-400 text-amber-500 drop-shadow-[0_0_10px_rgba(251,191,36,.9)]" : "fill-ink/10 text-ink/20"} />
                </motion.div>
              ))}
            </div>
            <h2 className="title-text card-text mt-2 font-display text-[1.9rem] font-extrabold text-ink">{rank.title}</h2>
            {name && <div className="title-text font-display text-xl font-bold text-rose-700">{name} ơi!</div>}
            <p className="card-text mt-1 text-base font-semibold text-ink-soft">{rank.note}</p>

            <div className="my-4 rounded-2xl bg-ink px-4 py-3 text-white">
              <div className="text-xs font-bold uppercase tracking-widest text-sky-200/80">Điểm trắc nghiệm</div>
              <div className="font-display text-[4.2rem] font-extrabold leading-none text-amber-300 [text-shadow:0_0_30px_#f59e0b]">
                <AnimatedNumber value={score10} decimals={1} duration={1.6} />
                <span className="text-[1.8rem] text-white/60">/10</span>
              </div>
              <div className="text-sm font-semibold text-sky-100/80">
                {correct}/{total} câu đúng
              </div>
            </div>

            <div className="relative z-10 flex flex-wrap justify-center gap-3">
              <button className="btn btn-gold shine text-lg" onClick={onRetry}>
                <RotateCcw size={20} /> Làm lại
              </button>
              <button className="btn btn-navy text-lg" onClick={onHome}>
                <Home size={20} /> Màn hình chính
              </button>
            </div>
          </div>
        </motion.div>

        {/* ---------- Thống kê + xem lại ---------- */}
        <div className="flex min-w-0 flex-col gap-5">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              { icon: <CheckCircle2 size={22} />, label: "Câu đúng", val: correct, color: "#34d399" },
              { icon: <XCircle size={22} />, label: "Câu sai", val: wrong.length, color: "#f87171" },
              { icon: <Flame size={22} />, label: "Chuỗi dài nhất", val: bestStreak, color: "#fb923c", suffix: " 🔥" },
              { icon: <Sparkles size={22} />, label: "Điểm XP", val: xp, color: "#fde047" },
            ].map((s, i) => (
              <motion.div key={s.label} className="glass rounded-2xl p-4" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 + i * 0.1, type: "spring", stiffness: 160, damping: 16 }}>
                <div className="flex items-center gap-1.5 text-sm font-bold" style={{ color: s.color }}>
                  {s.icon} {s.label}
                </div>
                <div className="font-display text-[2.6rem] font-extrabold leading-tight text-white">
                  <AnimatedNumber value={s.val} duration={1.2} vi={false} suffix={s.suffix} />
                </div>
              </motion.div>
            ))}
          </div>

          <motion.div className="glass grid gap-4 rounded-2xl p-5 md:grid-cols-[1fr_auto]" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 font-display text-lg font-extrabold text-white">
                <Award size={20} className="text-[color:var(--accent)]" /> Kết quả theo từng chặng
              </div>
              {sections.map((s, i) => (
                <div key={s.t}>
                  <div className="mb-1 flex justify-between text-sm font-bold text-sky-100">
                    <span>{typeName[s.t]}</span>
                    <span>
                      {s.ok}/{s.n}
                    </span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-white/10">
                    <motion.div className="h-full rounded-full" style={{ background: "linear-gradient(90deg,#2dd4bf,#34d399,#fde047)" }} initial={{ width: 0 }} animate={{ width: `${(s.ok / s.n) * 100}%` }} transition={{ delay: 0.9 + i * 0.2, duration: 1, ease: "easeOut" }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="flex flex-col justify-center gap-2 text-base font-bold text-sky-100 md:min-w-[13rem]">
              <div className="flex items-center gap-2">
                <Clock size={18} className="text-sky-300" /> Thời gian: {fmtTime(timeUsedSec)} / 15:00
              </div>
              <div className="flex items-center gap-2">
                <Swords size={18} className="text-rose-300" /> Boss tự luận:{" "}
                {boss ? (
                  <span className={boss.score >= boss.max ? "text-emerald-300" : "text-amber-200"}>
                    {String(boss.score).replace(".", ",")}/{String(boss.max).replace(".", ",")} đ {boss.score >= boss.max ? "· HẠ GỤC! 🏆" : ""}
                  </span>
                ) : (
                  <span className="text-white/50">chưa thử sức</span>
                )}
              </div>
            </div>
          </motion.div>

          <motion.div className="glass min-h-0 rounded-2xl p-5" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.75 }}>
            <div className="mb-3 font-display text-lg font-extrabold text-white">{wrong.length ? `Xem lại ${wrong.length} câu cần ôn` : "Không có câu nào sai"}</div>
            {wrong.length === 0 ? (
              <div className="rounded-xl bg-emerald-500/15 p-6 text-center text-xl font-extrabold text-emerald-200">🎉 Hoàn hảo! Bạn đã trả lời đúng toàn bộ!</div>
            ) : (
              <div className="dark-scroll flex max-h-[24rem] flex-col gap-2.5 overflow-y-auto pr-1">
                {wrong.map((a) => (
                  <div key={a.id} className="rounded-xl border border-white/10 bg-white/[0.06] p-3.5">
                    <div className="mb-1 flex items-center gap-2">
                      <span className="chip bg-white/15 text-xs text-white">
                        {typeName[a.type]} · {a.label}
                      </span>
                    </div>
                    <div className="card-text text-base font-semibold text-white">{a.q}</div>
                    <div className="card-text mt-1.5 grid gap-1 text-sm font-semibold sm:grid-cols-2">
                      <div className="rounded-lg bg-rose-500/20 px-3 py-1.5 text-rose-100">
                        ✗ Em chọn: <b>{a.given}</b>
                      </div>
                      <div className="rounded-lg bg-emerald-500/20 px-3 py-1.5 text-emerald-100">
                        ✓ Đáp án đúng: <b>{a.right}</b>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
