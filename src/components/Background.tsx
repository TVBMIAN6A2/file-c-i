import { memo, useMemo } from "react";
import Globe from "./Globe";
import type { Region } from "../data/questions";

function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Sinh các đường đồng mức (địa hình) quanh một số "ngọn đồi" */
function makeContours(seed: number, hills: { cx: number; cy: number; rings: number; step: number }[]) {
  const rnd = mulberry32(seed);
  const paths: string[] = [];
  hills.forEach((h) => {
    const p1 = rnd() * 6.28, p2 = rnd() * 6.28, p3 = rnd() * 6.28;
    const a1 = 0.1 + rnd() * 0.1, a2 = 0.05 + rnd() * 0.06, a3 = 0.03 + rnd() * 0.04;
    for (let k = 1; k <= h.rings; k++) {
      const r = k * h.step;
      const pts: string[] = [];
      const n = 90;
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI * 2;
        const wob = 1 + a1 * Math.sin(2 * a + p1 + k * 0.12) + a2 * Math.sin(3 * a + p2 - k * 0.1) + a3 * Math.sin(5 * a + p3 + k * 0.2);
        const x = h.cx + Math.cos(a) * r * wob * 1.25;
        const y = h.cy + Math.sin(a) * r * wob * 0.85;
        pts.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`);
      }
      paths.push(pts.join(" ") + "Z");
    }
  });
  return paths;
}

const Contours = memo(function Contours() {
  const a = useMemo(
    () =>
      makeContours(7, [
        { cx: 300, cy: 260, rings: 13, step: 38 },
        { cx: 1250, cy: 640, rings: 14, step: 36 },
        { cx: 820, cy: -60, rings: 8, step: 40 },
      ]),
    []
  );
  const b = useMemo(
    () =>
      makeContours(21, [
        { cx: 1380, cy: 150, rings: 10, step: 40 },
        { cx: 160, cy: 820, rings: 11, step: 40 },
        { cx: 780, cy: 520, rings: 6, step: 38 },
      ]),
    []
  );
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <g className="origin-center" style={{ animation: "drift-a 38s ease-in-out infinite" }}>
        {a.map((d, i) => (
          <path key={i} d={d} fill="none" className="stroke-accent" strokeWidth={i % 5 === 0 ? 1.8 : 0.9} opacity={i % 5 === 0 ? 0.2 : 0.11} />
        ))}
      </g>
      <g className="origin-center" style={{ animation: "drift-b 52s ease-in-out infinite" }}>
        {b.map((d, i) => (
          <path key={i} d={d} fill="none" stroke="#9bd3ff" strokeWidth={i % 5 === 0 ? 1.4 : 0.8} opacity={i % 5 === 0 ? 0.14 : 0.07} />
        ))}
      </g>
    </svg>
  );
});

const Graticule = memo(function Graticule() {
  const v = Array.from({ length: 17 }, (_, i) => i * 100);
  const hz = Array.from({ length: 10 }, (_, i) => i * 100);
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden>
      {v.map((x) => (
        <g key={`v${x}`}>
          <line x1={x} y1={0} x2={x} y2={900} stroke="#bfe3ff" strokeOpacity={0.05} strokeWidth={1} />
          <text x={x + 6} y={20} fill="#bfe3ff" fillOpacity={0.3} fontSize={12} fontFamily="Be Vietnam Pro, sans-serif">
            {(x / 100) * 10}°Đ
          </text>
        </g>
      ))}
      {hz.map((y) => (
        <g key={`h${y}`}>
          <line x1={0} y1={y} x2={1600} y2={y} stroke="#bfe3ff" strokeOpacity={0.05} strokeWidth={1} />
          <text x={8} y={y - 6} fill="#bfe3ff" fillOpacity={0.3} fontSize={12} fontFamily="Be Vietnam Pro, sans-serif">
            {60 - (y / 100) * 10}°B
          </text>
        </g>
      ))}
      {/* đường bay có máy bay */}
      <path id="flightpath" d="M-40,720 C300,420 700,820 1000,420 S1500,160 1660,60" fill="none" className="stroke-accent" strokeWidth={2} strokeDasharray="4 14" strokeLinecap="round" opacity={0.45} style={{ animation: "dash-flow 3s linear infinite" }} />
      <g opacity={0.85}>
        <path d="M-9,-7 L16,0 L-9,7 L-4,0 Z" fill="#ffffff" />
        <animateMotion dur="26s" repeatCount="indefinite" rotate="auto">
          <mpath href="#flightpath" />
        </animateMotion>
      </g>
    </svg>
  );
});

const Stars = memo(function Stars() {
  const stars = useMemo(() => {
    const r = mulberry32(99);
    return Array.from({ length: 46 }, () => ({
      x: r() * 100,
      y: r() * 100,
      s: 2 + r() * 3,
      d: r() * 6,
      t: 2.5 + r() * 4,
    }));
  }, []);
  return (
    <>
      {stars.map((s, i) => (
        <span
          key={i}
          className="absolute rounded-full bg-white"
          style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, animation: `twinkle ${s.t}s ease-in-out ${s.d}s infinite` }}
        />
      ))}
    </>
  );
});

/** La bàn lớn mờ ở góc trên */
const CompassRose = memo(function CompassRose() {
  return (
    <svg viewBox="-100 -100 200 200" className="anim-spin-slow absolute -right-[7vmax] -top-[7vmax] w-[26vmax] opacity-[0.12]" aria-hidden>
      <circle r={92} fill="none" stroke="#fff" strokeWidth={1.2} />
      <circle r={72} fill="none" stroke="#fff" strokeWidth={0.6} strokeDasharray="2 4" />
      {Array.from({ length: 36 }, (_, i) => (
        <line key={i} x1={0} y1={-92} x2={0} y2={i % 9 === 0 ? -80 : -86} stroke="#fff" strokeWidth={i % 9 === 0 ? 1.6 : 0.7} transform={`rotate(${i * 10})`} />
      ))}
      <path d="M0,-88 L9,0 L0,88 L-9,0 Z" fill="#fff" fillOpacity={0.5} />
      <path d="M-88,0 L0,-9 L88,0 L0,9 Z" fill="#fff" fillOpacity={0.3} />
      <path d="M0,-88 L9,0 L-9,0 Z" className="fill-accent" />
    </svg>
  );
});

interface Props {
  region: Region;
  pulse: { n: number; color: string };
  accent: string;
  showGlobe: boolean;
  danger: boolean;
}

export default function Background({ region, pulse, accent, showGlobe, danger }: Props) {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden>
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(1200px 700px at 78% 8%, color-mix(in srgb, var(--accent) 22%, transparent), transparent 62%), radial-gradient(1000px 700px at 5% 100%, rgba(30,110,170,.35), transparent 60%), linear-gradient(160deg, #04121f 0%, #082742 55%, #04121f 100%)",
        }}
      />
      <Contours />
      <Graticule />
      <Stars />
      <CompassRose />
      {showGlobe && (
        <div className="absolute -bottom-[19vmin] -left-[15vmin] h-[72vmin] w-[72vmin] opacity-90 [filter:drop-shadow(0_20px_50px_rgba(0,0,0,.55))]">
          <div className="anim-spin-rev absolute inset-[8%] rounded-full border border-dashed border-white/25" />
          <div className="anim-spin-slow absolute inset-[1%] rounded-full border border-white/10" />
          <Globe region={region} accent={accent} pulse={pulse} />
        </div>
      )}
      <div className={`absolute inset-0 ${danger ? "danger-vignette" : ""}`} style={{ boxShadow: danger ? undefined : "inset 0 0 180px 40px rgba(0,0,0,.55)" }} />
    </div>
  );
}
