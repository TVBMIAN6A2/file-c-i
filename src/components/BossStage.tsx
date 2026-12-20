import { useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, CheckSquare, Flag, PenLine, Square, Swords } from "lucide-react";
import { essayList } from "../data/questions";
import { sfx } from "../lib/audio";
import { burst, sparks } from "../lib/fx";
import AnimatedNumber from "./AnimatedNumber";

const MAX = essayList.reduce((s, e) => s + e.maxScore, 0);
const vi = (n: number) => String(n).replace(".", ",");

/* ---------- Màn mời đánh Boss ---------- */
export function BossOffer({ onFight, onSkip, timeUp }: { onFight: () => void; onSkip: () => void; timeUp: boolean }) {
  return (
    <div className="relative z-10 grid h-full place-items-center px-4">
      <motion.div className="paper w-[min(46rem,94vw)] px-10 py-9 text-center" initial={{ opacity: 0, scale: 0.7, rotate: -4 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 120, damping: 13 }}>
        <motion.div className="text-[6rem] leading-none" animate={{ rotate: [0, 8, -8, 0], y: [0, -10, 0] }} transition={{ repeat: Infinity, duration: 2.4 }}>
          🌪️
        </motion.div>
        <h2 className="title-text mt-1 font-display text-[2.4rem] font-extrabold text-ink">{timeUp ? "Hết giờ phần trắc nghiệm!" : "Hoàn thành phần trắc nghiệm! 🎉"}</h2>
        <p className="card-text mt-1 text-xl font-bold text-rose-700">Bão Cát Xa-ha-ra đang chặn đường — sẵn sàng đối đầu BOSS?</p>
        <ul className="card-text mx-auto mt-4 max-w-[34rem] space-y-1 text-left text-lg font-medium text-ink-soft">
          <li>⚔️ 3 câu tự luận · <b>không tính giờ</b></li>
          <li>📝 Viết bài, rồi đối chiếu với <b>đáp án mẫu của Sở</b></li>
          <li>🎯 Mỗi ý em nêu đúng sẽ gây <b>0,5 điểm sát thương</b> lên Boss</li>
        </ul>
        <div className="relative z-10 mt-7 flex flex-wrap justify-center gap-3">
          <button className="btn btn-gold shine text-xl" onClick={onFight}>
            <Swords size={24} /> CHIẾN ĐẤU!
          </button>
          <button className="btn btn-ghost !border-ink/30 !bg-ink/5 !text-ink" onClick={onSkip}>
            <Flag size={18} /> Xem kết quả ngay
          </button>
        </div>
      </motion.div>
    </div>
  );
}

/* ---------- Màn Boss ---------- */
export default function BossStage({ onFinish }: { onFinish: (score: number, max: number) => void }) {
  const [i, setI] = useState(0);
  const [step, setStep] = useState<"write" | "grade">("write");
  const [text, setText] = useState("");
  const [ticks, setTicks] = useState<boolean[][]>(essayList.map((e) => e.rubric.map(() => false)));
  const [hurt, setHurt] = useState(0);
  const essay = essayList[i];
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const score = ticks.reduce((s, row, ei) => s + row.reduce((t, on, ri) => t + (on ? essayList[ei].rubric[ri].score : 0), 0), 0);
  const hp = Math.max(0, MAX - score);
  const hpPct = (hp / MAX) * 100;

  const toggle = (ri: number) => {
    const on = !ticks[i][ri];
    setTicks((t) => t.map((row, ei) => (ei === i ? row.map((v, k) => (k === ri ? on : v)) : row)));
    if (on) {
      sfx.hit();
      sfx.coin();
      setHurt((h) => h + 1);
      const r = refs.current[ri]?.getBoundingClientRect();
      sparks(r ? (r.left + 40) / window.innerWidth : 0.5, r ? (r.top + r.height / 2) / window.innerHeight : 0.5, 1);
    } else {
      sfx.select();
    }
  };

  const submit = () => {
    sfx.whoosh();
    sfx.click();
    setStep("grade");
  };

  const nextEssay = () => {
    const got = ticks[i].every(Boolean);
    if (got) {
      sfx.levelUp();
      burst(0.5, 0.5, 1.4);
    }
    if (i < essayList.length - 1) {
      sfx.stage();
      setI(i + 1);
      setStep("write");
      setText("");
    } else {
      onFinish(score, MAX);
    }
  };

  const bossEmoji = hp <= 0 ? "💀" : hpPct < 35 ? "🥵" : "🌪️";

  return (
    <div className="relative z-10 grid h-full min-h-0 gap-4 px-4 pb-4 pt-3 lg:grid-cols-[19rem_1fr]">
      {/* Boss */}
      <div className="glass flex min-h-0 flex-col items-center justify-center gap-3 rounded-3xl p-5 text-center">
        <div className="chip bg-rose-500/20 text-rose-200 ring-1 ring-rose-400/60">BOSS · TỰ LUẬN</div>
        <motion.div key={hurt} className="text-[7.5rem] leading-none drop-shadow-[0_0_40px_rgba(244,63,94,.7)]" animate={hurt ? { x: [0, -24, 24, -16, 16, 0], rotate: [0, -12, 12, -6, 6, 0], scale: [1, 0.86, 1.08, 1] } : { y: [0, -12, 0], rotate: [0, 6, -6, 0] }} transition={hurt ? { duration: 0.5 } : { repeat: Infinity, duration: 3 }}>
          {bossEmoji}
        </motion.div>
        <div className="title-text font-display text-2xl font-extrabold text-white">Bão Cát Xa-ha-ra</div>
        <div className="w-full">
          <div className="mb-1 flex justify-between text-sm font-bold text-rose-100">
            <span>HP</span>
            <span>
              <AnimatedNumber value={hp} decimals={1} duration={0.5} /> / {vi(MAX)}
            </span>
          </div>
          <div className="h-5 w-full overflow-hidden rounded-full bg-black/50 ring-2 ring-white/20">
            <motion.div className="h-full rounded-full" style={{ background: "linear-gradient(90deg,#f43f5e,#fb923c,#fde047)", boxShadow: "0 0 18px #fb7185" }} animate={{ width: `${hpPct}%` }} transition={{ type: "spring", stiffness: 120, damping: 18 }} />
          </div>
        </div>
        <div className="card-text text-sm font-semibold text-sky-100/80">Tự chấm trung thực: mỗi ý đúng gây 0,5 điểm sát thương!</div>
        <div className="mt-1 flex gap-1.5">
          {essayList.map((e, k) => (
            <span key={e.id} className={`h-2.5 w-10 rounded-full ${k < i ? "bg-emerald-400" : k === i ? "bg-[color:var(--accent)]" : "bg-white/20"}`} />
          ))}
        </div>
      </div>

      {/* Câu hỏi */}
      <AnimatePresence mode="wait">
        <motion.section
          key={essay.id + step}
          className="paper flex min-h-0 flex-col px-8 pb-6 pt-7"
          style={{ transformPerspective: 1600 }}
          initial={{ opacity: 0, x: 120, rotateY: -20 }}
          animate={{ opacity: 1, x: 0, rotateY: 0 }}
          exit={{ opacity: 0, x: -120, rotateY: 16 }}
          transition={{ type: "spring", stiffness: 150, damping: 18 }}
        >
          <div className="relative z-10 mb-2 flex items-center gap-2">
            <span className="chip bg-ink text-sm text-amber-200">Tự luận {i + 1}/{essayList.length}</span>
            <span className="chip bg-amber-200 text-sm text-amber-900">{vi(essay.maxScore)} điểm</span>
            <span className="chip ml-auto bg-ink/10 text-sm text-ink">{step === "write" ? "Bước 1: Viết bài" : "Bước 2: Tự chấm theo đáp án mẫu"}</span>
          </div>
          <div className="relative z-10 min-h-0 flex-1 overflow-y-auto px-1 py-1">
            <h2 className="title-text card-text font-display text-[1.55rem] font-extrabold text-ink">{essay.q}</h2>

            {step === "write" ? (
              <div className="mt-4">
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Viết câu trả lời của em vào đây (có thể gạch đầu dòng từng ý)…"
                  className="card-text h-[14rem] w-full resize-none rounded-2xl border-[3px] border-ink/25 bg-white/80 p-4 text-lg font-medium leading-relaxed text-ink outline-none focus:border-[color:var(--accent)]"
                  autoFocus
                />
                <div className="mt-1 text-right text-sm font-semibold text-ink-soft">{text.trim().split(/\s+/).filter(Boolean).length} từ</div>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {text.trim() && (
                  <div className="rounded-2xl border-2 border-dashed border-ink/25 bg-white/50 p-3">
                    <div className="mb-0.5 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-ink-soft">
                      <PenLine size={14} /> Bài làm của em
                    </div>
                    <p className="card-text max-h-24 overflow-y-auto whitespace-pre-wrap text-base font-medium text-ink">{text}</p>
                  </div>
                )}
                <div className="text-sm font-extrabold uppercase tracking-widest text-emerald-800">Đáp án mẫu · bấm vào ý em đã nêu đúng</div>
                {essay.rubric.map((r, ri) => {
                  const on = ticks[i][ri];
                  return (
                    <motion.button
                      key={ri}
                      ref={(el) => {
                        refs.current[ri] = el;
                      }}
                      onClick={() => toggle(ri)}
                      className="opt !items-start"
                      data-state={on ? "correct" : undefined}
                      initial={{ opacity: 0, y: 24 }}
                      animate={{ opacity: 1, y: 0, scale: on ? [1, 1.03, 1] : 1 }}
                      transition={{ delay: on ? 0 : ri * 0.1, duration: on ? 0.35 : undefined }}
                    >
                      <span className="mt-0.5 shrink-0">{on ? <CheckSquare size={28} /> : <Square size={28} />}</span>
                      <span className="card-text flex-1 text-[1.02rem]">{r.text}</span>
                      <span className={`chip shrink-0 ${on ? "bg-white/25 text-white" : "bg-ink text-amber-200"}`}>{vi(r.score)} đ</span>
                    </motion.button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="relative z-10 mt-4 flex shrink-0 items-center justify-between gap-3">
            <div className="text-base font-bold text-ink-soft">
              {step === "grade" ? (
                <>
                  Câu này: <b className="text-emerald-700">{vi(ticks[i].reduce((s, on, k) => s + (on ? essay.rubric[k].score : 0), 0))}</b> / {vi(essay.maxScore)} điểm
                </>
              ) : (
                "Chưa nhớ hết ý cũng không sao – cứ viết những gì em biết!"
              )}
            </div>
            {step === "write" ? (
              <button className="btn btn-gold shine text-lg" onClick={submit}>
                Nộp bài &amp; xem đáp án mẫu <ArrowRight size={20} />
              </button>
            ) : (
              <button className="btn btn-gold shine text-lg" onClick={nextEssay}>
                {i < essayList.length - 1 ? "Câu tiếp theo" : "Hoàn thành Boss"} <ArrowRight size={20} />
              </button>
            )}
          </div>
        </motion.section>
      </AnimatePresence>
    </div>
  );
}
