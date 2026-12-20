import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, CheckCircle2, Delete, SkipForward, X, XCircle, ZoomIn } from "lucide-react";
import { popTable, type Level, type Region, type ShortQ } from "../data/questions";
import { checkShort, regionInfo, type PMCQ, type PTF } from "../lib/game";
import mapImg from "../assets/ban-do.png";

export interface ResolveInfo {
  gain: number;
  streak: number;
}
export type Origin = { x: number; y: number };
export interface QProps<T> {
  q: T;
  number: number;
  sectionTotal: number;
  onResolve: (correct: boolean, given: string, right: string, origin: Origin) => ResolveInfo;
  onNext: () => void;
}

interface Res {
  correct: boolean;
  right: string;
  gain: number;
  streak: number;
}

const PRAISE = ["Chính xác!", "Tuyệt vời!", "Quá đỉnh!", "Xuất sắc!", "Chuẩn không cần chỉnh!", "Nhà địa lí thiên tài!", "Đúng rồi, giỏi quá!"];
const levelStyle: Record<Level, { bg: string; fg: string }> = {
  "Nhận biết": { bg: "#dbeafe", fg: "#1e40af" },
  "Thông hiểu": { bg: "#fef3c7", fg: "#92400e" },
  "Vận dụng": { bg: "#ffe4e6", fg: "#9f1239" },
};

function originOf(el: Element | null | undefined): Origin {
  if (!el) return { x: 0.5, y: 0.6 };
  const r = el.getBoundingClientRect();
  return { x: (r.left + r.width / 2) / window.innerWidth, y: (r.top + r.height / 2) / window.innerHeight };
}

/* ---------- Khung thẻ câu hỏi ---------- */
function QCard({ children }: { children: ReactNode }) {
  return (
    <motion.section
      className="paper relative mx-auto flex max-h-full min-h-0 w-full max-w-[74rem] flex-col px-8 pb-6 pt-7"
      style={{ transformPerspective: 1600 }}
      initial={{ opacity: 0, x: 140, rotateY: -28, scale: 0.94 }}
      animate={{ opacity: 1, x: 0, rotateY: 0, scale: 1 }}
      exit={{ opacity: 0, x: -140, rotateY: 22, scale: 0.94 }}
      transition={{ type: "spring", stiffness: 140, damping: 18 }}
    >
      {children}
    </motion.section>
  );
}

function CardHeader({ label, number, total, region, level }: { label: string; number: number; total: number; region: Region; level?: Level }) {
  const r = regionInfo[region];
  return (
    <div className="relative z-10 mb-3 flex flex-wrap items-center gap-2">
      <span className="chip bg-ink text-sm text-amber-200">
        {label} {number}
        <span className="text-white/60">/{total}</span>
      </span>
      <span className="chip text-sm" style={{ background: `${r.accent}33`, color: "#0b2239", border: `1.5px solid ${r.accent}` }}>
        <span className="text-base leading-none">{r.emoji}</span> {r.label}
      </span>
      {level && (
        <span className="chip text-sm" style={{ background: levelStyle[level].bg, color: levelStyle[level].fg }}>
          {level}
        </span>
      )}
    </div>
  );
}

/* ---------- Chân thẻ: gợi ý → phản hồi + nút tiếp tục ---------- */
function Footer({ res, hint, onNext }: { res: Res | null; hint: string; onNext: () => void }) {
  return (
    <div className="relative z-10 mt-4 min-h-[4.8rem] shrink-0">
      <AnimatePresence mode="wait" initial={false}>
        {!res ? (
          <motion.div key="hint" className="flex h-[4.8rem] items-center justify-center text-base font-semibold text-ink-soft" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: 10 }}>
            <span className="rounded-full border border-ink/15 bg-white/40 px-4 py-1.5">{hint}</span>
          </motion.div>
        ) : (
          <Feedback key="fb" res={res} onNext={onNext} />
        )}
      </AnimatePresence>
    </div>
  );
}

function Feedback({ res, onNext }: { res: Res; onNext: () => void }) {
  const delay = res.correct ? 1900 : 5200;
  const mountedAt = useRef(performance.now());
  const done = useRef(false);
  const praise = useMemo(() => PRAISE[Math.floor(Math.random() * PRAISE.length)], []);

  useEffect(() => {
    const go = () => {
      if (done.current) return;
      done.current = true;
      onNext();
    };
    const t = window.setTimeout(go, delay);
    const key = (e: KeyboardEvent) => {
      if (performance.now() - mountedAt.current < 450) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        go();
      }
    };
    window.addEventListener("keydown", key);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("keydown", key);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ok = res.correct;
  return (
    <motion.div
      className="relative flex min-h-[4.8rem] items-center gap-4 overflow-hidden rounded-2xl px-5 py-3 text-white"
      style={{
        background: ok ? "linear-gradient(100deg,#059669,#10b981 60%,#34d399)" : "linear-gradient(100deg,#b91c1c,#ef4444 60%,#f87171)",
        boxShadow: ok ? "0 12px 40px -10px #10b981" : "0 12px 40px -10px #ef4444",
      }}
      initial={{ opacity: 0, y: 30, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0 }}
      transition={{ type: "spring", stiffness: 260, damping: 18 }}
    >
      <motion.div initial={{ scale: 0, rotate: -180 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 300, damping: 12, delay: 0.05 }}>
        {ok ? <CheckCircle2 size={46} /> : <XCircle size={46} />}
      </motion.div>
      <div className="min-w-0 flex-1">
        <div className="title-text font-display text-2xl font-extrabold">{ok ? praise : "Chưa chính xác rồi!"}</div>
        <div className="card-text text-base font-semibold text-white/95">
          {ok ? (
            <>
              +{res.gain} XP{res.streak >= 2 ? ` · chuỗi đúng ×${res.streak} 🔥` : ""}
            </>
          ) : (
            <>
              Đáp án đúng: <b className="font-extrabold">{res.right}</b>
            </>
          )}
        </div>
      </div>
      <button className="btn btn-gold shine shrink-0 !px-6 !py-2.5 text-lg" onClick={() => { if (!done.current) { done.current = true; onNext(); } }}>
        Tiếp tục <ArrowRight size={20} />
        <span className="ml-1 rounded bg-black/15 px-1.5 text-xs">Enter</span>
      </button>
      <motion.div className="absolute bottom-0 left-0 h-1.5 w-full origin-left bg-white/70" initial={{ scaleX: 1 }} animate={{ scaleX: 0 }} transition={{ duration: delay / 1000, ease: "linear" }} />
    </motion.div>
  );
}

/* =====================================================================
 *  1) TRẮC NGHIỆM
 * ===================================================================== */
export function MCQView({ q, number, sectionTotal, onResolve, onNext }: QProps<PMCQ>) {
  const [picked, setPicked] = useState<number | null>(null);
  const [res, setRes] = useState<Res | null>(null);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const twoCols = q.options.every((o) => o.text.length <= 40);

  const choose = (i: number) => {
    if (res) return;
    const o = q.options[i];
    const right = q.options[q.answerIndex].text;
    setPicked(i);
    const info = onResolve(o.correct, o.text, right, originOf(refs.current[i]));
    setRes({ correct: o.correct, right, ...info });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (res || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      const i = "1234".indexOf(k) >= 0 && k.length === 1 ? "1234".indexOf(k) : "abcd".indexOf(k) >= 0 && k.length === 1 ? "abcd".indexOf(k) : -1;
      if (i >= 0) choose(i);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [res]);

  const stateOf = (i: number) => {
    if (!res) return undefined;
    if (i === picked) return res.correct ? "correct" : "wrong";
    if (i === q.answerIndex) return "correct";
    return "dim";
  };

  return (
    <QCard>
      <CardHeader label="Câu" number={number} total={sectionTotal} region={q.region} level={q.level} />
      <div className="relative z-10 min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-1 py-1">
        <h2 className="title-text card-text font-display text-[1.7rem] font-extrabold text-ink">{q.q}</h2>
        <div className={`mt-5 grid gap-3.5 pb-2 ${twoCols ? "md:grid-cols-2" : "grid-cols-1"}`}>
          {q.options.map((o, i) => {
            const st = stateOf(i);
            return (
              <motion.button
                key={o.orig}
                ref={(el) => {
                  refs.current[i] = el;
                }}
                className="opt"
                data-state={st}
                disabled={!!res}
                onClick={() => choose(i)}
                initial={{ opacity: 0, x: -50 }}
                animate={
                  st === "wrong"
                    ? { opacity: 1, x: [0, -16, 16, -12, 12, -6, 6, 0] }
                    : st === "correct"
                      ? { opacity: 1, x: 0, scale: [1, 1.06, 1] }
                      : { opacity: 1, x: 0 }
                }
                transition={st ? { duration: 0.55 } : { delay: 0.1 + i * 0.08, type: "spring", stiffness: 220, damping: 20 }}
              >
                <span className="pin">{st === "correct" ? <Check size={22} strokeWidth={3.5} /> : st === "wrong" ? <X size={22} strokeWidth={3.5} /> : "ABCD"[i]}</span>
                <span className="card-text flex-1">{o.text}</span>
                <span className="hidden shrink-0 rounded-md bg-ink/10 px-2 py-0.5 text-xs font-bold opacity-60 lg:block">{i + 1}</span>
              </motion.button>
            );
          })}
        </div>
      </div>
      <Footer res={res} hint="Nhấn vào đáp án đúng · hoặc bấm phím 1–4 / A–D" onNext={onNext} />
    </QCard>
  );
}

/* =====================================================================
 *  2) ĐÚNG / SAI (kèm bản đồ)
 * ===================================================================== */
export function TFView({ q, number, sectionTotal, onResolve, onNext }: QProps<PTF>) {
  const [picked, setPicked] = useState<boolean | null>(null);
  const [res, setRes] = useState<Res | null>(null);
  const [zoom, setZoom] = useState(false);
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  const choose = (v: boolean) => {
    if (res) return;
    const right = q.answer ? "ĐÚNG" : "SAI";
    setPicked(v);
    const info = onResolve(v === q.answer, v ? "ĐÚNG" : "SAI", right, originOf(refs.current[v ? "t" : "f"]));
    setRes({ correct: v === q.answer, right, ...info });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoom(false);
      if (res || zoom || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === "d" || k === "đ") choose(true);
      else if (k === "s") choose(false);
      else if (k === "1") choose(q.flip ? false : true);
      else if (k === "2") choose(q.flip ? true : false);
      else if (k === "arrowleft") choose(q.flip ? false : true);
      else if (k === "arrowright") choose(q.flip ? true : false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [res, zoom]);

  const order: boolean[] = q.flip ? [false, true] : [true, false];
  const stateOf = (v: boolean) => {
    if (!res) return undefined;
    if (v === picked) return res.correct ? "correct" : "wrong";
    if (v === q.answer) return "correct";
    return "dim";
  };

  return (
    <QCard>
      <CardHeader label="Nhận định" number={number} total={sectionTotal} region={q.region} />
      <div className="relative z-10 grid min-h-0 flex-1 gap-6 overflow-y-auto overflow-x-hidden px-1 py-1 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)]">
        {/* Bản đồ */}
        <button
          className="group relative flex min-h-0 flex-col overflow-hidden rounded-2xl border-2 border-ink/30 bg-white p-2 text-left shadow-[0_14px_30px_-14px_rgba(11,34,57,.6)]"
          onClick={() => setZoom(true)}
          title="Bấm để phóng to bản đồ"
        >
          <div className="grid min-h-0 flex-1 place-items-center overflow-hidden">
            <img src={mapImg} alt="Bản đồ mật độ dân số và một số đô thị lớn ở châu Á, năm 2020" className="max-h-[48vh] w-full object-contain transition-transform duration-500 group-hover:scale-105" draggable={false} />
          </div>
          <div className="card-text mt-1 px-1 text-center text-[0.8rem] font-bold text-ink-soft">Hình 1. Bản đồ mật độ dân số và một số đô thị lớn ở châu Á, năm 2020</div>
          <span className="chip absolute right-3 top-3 bg-ink text-xs text-white opacity-90 transition-opacity group-hover:opacity-100">
            <ZoomIn size={14} /> Phóng to
          </span>
        </button>

        {/* Nhận định + nút */}
        <div className="flex min-h-0 flex-col justify-center gap-5">
          <div className="rounded-2xl border-2 border-dashed border-ink/25 bg-white/45 p-5">
            <div className="mb-1 text-sm font-extrabold uppercase tracking-widest text-ink-soft">Dựa vào Hình 1, nhận định sau đúng hay sai?</div>
            <p className="title-text card-text font-display text-[1.6rem] font-extrabold text-ink">{q.q}</p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {order.map((v, i) => {
              const st = stateOf(v);
              return (
                <motion.button
                  key={String(v)}
                  ref={(el) => {
                    refs.current[v ? "t" : "f"] = el;
                  }}
                  className="opt !flex-col !justify-center !gap-1 !py-5 !text-center"
                  data-state={st}
                  disabled={!!res}
                  onClick={() => choose(v)}
                  initial={{ opacity: 0, y: 40, scale: 0.9 }}
                  animate={
                    st === "wrong"
                      ? { opacity: 1, y: 0, x: [0, -16, 16, -12, 12, -6, 6, 0] }
                      : st === "correct"
                        ? { opacity: 1, y: 0, scale: [1, 1.08, 1] }
                        : { opacity: 1, y: 0, scale: 1 }
                  }
                  transition={st ? { duration: 0.55 } : { delay: 0.15 + i * 0.1, type: "spring", stiffness: 220, damping: 16 }}
                >
                  <span className="pin !h-12 !w-12" style={{ background: st ? undefined : v ? "radial-gradient(circle at 30% 25%,#34d399,#047857 75%)" : "radial-gradient(circle at 30% 25%,#fb7185,#be123c 75%)" }}>
                    {v ? <Check size={28} strokeWidth={4} /> : <X size={28} strokeWidth={4} />}
                  </span>
                  <span className="font-display text-[2rem] font-extrabold leading-tight">{v ? "ĐÚNG" : "SAI"}</span>
                  <span className="rounded-md bg-ink/10 px-2 text-xs font-bold opacity-60">{v ? "Phím Đ" : "Phím S"}</span>
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>
      <Footer res={res} hint="Quan sát bản đồ rồi chọn ĐÚNG hoặc SAI · phím Đ / S" onNext={onNext} />

      {createPortal(
        <AnimatePresence>
          {zoom && (
            <motion.div className="fixed inset-0 z-[60] grid cursor-zoom-out place-items-center bg-black/85 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setZoom(false)}>
              <motion.img src={mapImg} alt="Bản đồ phóng to" className="max-h-[94vh] max-w-[94vw] rounded-xl bg-white object-contain shadow-2xl" initial={{ scale: 0.6, rotate: -4 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0.7, opacity: 0 }} transition={{ type: "spring", stiffness: 180, damping: 18 }} />
              <span className="chip absolute right-5 top-5 bg-white/15 text-sm text-white">
                <X size={14} /> Bấm bất kỳ để đóng (Esc)
              </span>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </QCard>
  );
}

/* =====================================================================
 *  3) TRẢ LỜI NGẮN (kèm bảng số liệu)
 * ===================================================================== */
export function ShortView({ q, number, sectionTotal, onResolve, onNext }: QProps<ShortQ>) {
  const [val, setVal] = useState("");
  const [res, setRes] = useState<Res | null>(null);
  const [nudge, setNudge] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const t = window.setTimeout(() => inputRef.current?.focus(), 450);
    return () => window.clearTimeout(t);
  }, []);

  const submit = (skip = false) => {
    if (res) return;
    if (!skip && !val.trim()) {
      setNudge((n) => n + 1);
      inputRef.current?.focus();
      return;
    }
    const correct = !skip && checkShort(q, val);
    const given = skip ? "(bỏ qua)" : `${val} ${q.unit}`;
    const info = onResolve(correct, given, q.display, originOf(btnRef.current));
    setRes({ correct, right: q.display, ...info });
    inputRef.current?.blur();
  };

  const press = (ch: string) => {
    if (res) return;
    setVal((v) => {
      if (ch === "⌫") return v.slice(0, -1);
      if (ch === ",") return v.includes(",") || v.length === 0 ? (v.length === 0 ? "0," : v) : v + ",";
      return v.length >= 7 ? v : v + ch;
    });
    inputRef.current?.focus();
  };

  const keys = ["7", "8", "9", "4", "5", "6", "1", "2", "3", ",", "0", "⌫"];
  const state = res ? (res.correct ? "correct" : "wrong") : undefined;

  return (
    <QCard>
      <CardHeader label="Câu" number={number} total={sectionTotal} region={q.region} />
      <div className="relative z-10 grid min-h-0 flex-1 gap-6 overflow-y-auto overflow-x-hidden px-1 py-1 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="flex min-h-0 flex-col gap-4">
          <div>
            <div className="card-text mb-1.5 text-center text-[0.82rem] font-extrabold leading-snug tracking-wide text-ink-soft">{popTable.title}</div>
            <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  {popTable.header.map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {popTable.rows.map((r) => (
                  <tr key={r[0]}>
                    {r.map((c, i) => (
                      <td key={i}>{c}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
          <p className="title-text card-text font-display text-[1.6rem] font-extrabold text-ink">{q.q}</p>
        </div>

        <div className="flex flex-col items-stretch justify-center gap-3">
          <motion.div key={nudge} animate={nudge ? { x: [0, -12, 12, -8, 8, 0] } : undefined} transition={{ duration: 0.4 }} className="flex items-center gap-3">
            <input
              ref={inputRef}
              value={val}
              readOnly={!!res}
              inputMode="decimal"
              autoComplete="off"
              spellCheck={false}
              placeholder="Nhập đáp án"
              onChange={(e) => {
                const v = e.target.value.replace(".", ",");
                if (/^\d*,?\d*$/.test(v) && v.length <= 7) setVal(v);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  submit();
                }
              }}
              className="min-w-0 flex-1 rounded-2xl border-[3px] bg-white/80 px-4 py-3 text-center font-display text-[2.4rem] font-extrabold leading-tight text-ink outline-none transition-colors placeholder:text-[1.2rem] placeholder:font-semibold placeholder:text-ink/35 focus:border-[color:var(--accent)]"
              style={{ borderColor: state === "correct" ? "#10b981" : state === "wrong" ? "#ef4444" : "rgba(11,34,57,.3)", background: state === "correct" ? "#d1fae5" : state === "wrong" ? "#fee2e2" : undefined }}
            />
            <span className="chip bg-ink px-4 py-2 font-display text-xl text-amber-200">{q.unit}</span>
          </motion.div>

          <div className="grid grid-cols-3 gap-2">
            {keys.map((k) => (
              <button key={k} className="btn btn-navy !rounded-xl !px-0 !py-2 text-2xl" disabled={!!res} onClick={() => press(k)}>
                {k === "⌫" ? <Delete size={24} /> : k}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button ref={btnRef} className="btn btn-gold shine flex-1 text-lg" disabled={!!res} onClick={() => submit()}>
              <Check size={22} strokeWidth={3.5} /> Chốt đáp án
            </button>
            <button className="btn btn-ghost !border-ink/30 !bg-ink/5 !text-ink" disabled={!!res} onClick={() => submit(true)} title="Bỏ qua câu này">
              <SkipForward size={18} /> Bỏ qua
            </button>
          </div>
        </div>
      </div>
      <Footer res={res} hint="Làm tròn đúng yêu cầu · dùng dấu phẩy · nhấn Enter để chốt" onNext={onNext} />
    </QCard>
  );
}
