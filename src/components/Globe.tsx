import { useEffect, useRef } from "react";
import { geoGraticule10, geoOrthographic, geoPath } from "d3-geo";
import { feature, merge, mesh } from "topojson-client";
import worldData from "world-atlas/countries-110m.json";
import type { Region } from "../data/questions";

/* eslint-disable @typescript-eslint/no-explicit-any */
const topo: any = worldData;

const ASIA = new Set([
  "Kazakhstan", "Uzbekistan", "Indonesia", "Timor-Leste", "Israel", "Lebanon", "Palestine", "Jordan",
  "United Arab Emirates", "Qatar", "Kuwait", "Iraq", "Oman", "Cambodia", "Thailand", "Laos", "Myanmar",
  "Vietnam", "North Korea", "South Korea", "Mongolia", "India", "Bangladesh", "Bhutan", "Nepal", "Pakistan",
  "Afghanistan", "Tajikistan", "Kyrgyzstan", "Turkmenistan", "Iran", "Syria", "Armenia", "Sri Lanka", "China",
  "Taiwan", "Azerbaijan", "Georgia", "Philippines", "Malaysia", "Brunei", "Japan", "Yemen", "Saudi Arabia",
  "Turkey", "N. Cyprus", "Cyprus",
]);
const AFRICA = new Set([
  "W. Sahara", "Dem. Rep. Congo", "Somalia", "Kenya", "Sudan", "Chad", "Tanzania", "South Africa", "Lesotho",
  "Zimbabwe", "Botswana", "Namibia", "Senegal", "Mali", "Mauritania", "Benin", "Niger", "Nigeria", "Cameroon",
  "Togo", "Ghana", "Côte d'Ivoire", "Guinea", "Guinea-Bissau", "Liberia", "Sierra Leone", "Burkina Faso",
  "Central African Rep.", "Congo", "Gabon", "Eq. Guinea", "Zambia", "Malawi", "Mozambique", "eSwatini", "Angola",
  "Burundi", "Madagascar", "Gambia", "Tunisia", "Algeria", "Eritrea", "Morocco", "Egypt", "Libya", "Ethiopia",
  "Djibouti", "Somaliland", "Uganda", "Rwanda", "S. Sudan",
]);

const geoms: any[] = topo.objects.countries.geometries;
const LAND: any = feature(topo, topo.objects.land);
const BORDERS: any = mesh(topo, topo.objects.countries, (a: any, b: any) => a !== b);
const ASIA_GEO: any = merge(topo, geoms.filter((g) => ASIA.has(g.properties.name)));
const AFRICA_GEO: any = merge(topo, geoms.filter((g) => AFRICA.has(g.properties.name)));
const GRATICULE = geoGraticule10();

const FOCUS: Record<Region, { lon: number; lat: number }> = {
  asia: { lon: 95, lat: 26 },
  africa: { lon: 20, lat: 4 },
  world: { lon: 0, lat: 15 },
};

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
const wrap180 = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

export interface GlobeProps {
  /** "spin" = xoay liên tục (màn hình chính) */
  region: Region | "spin";
  accent: string;
  /** Tăng giá trị này để bắn một vòng sóng quanh địa cầu */
  pulse?: { n: number; color: string };
  className?: string;
}

export default function Globe({ region, accent, pulse, className }: GlobeProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const props = useRef({ region, accent, pulse });
  props.current = { region, accent, pulse };

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const rot = { lon: 60, lat: 20 };
    let cur = hexToRgb(props.current.accent);
    let w = 0;
    let h = 0;
    let dpr = 1;
    let raf = 0;
    let last = 0;
    let lastPulseN = props.current.pulse?.n ?? 0;
    let pulseT = -1e9;
    let pulseColor = "#ffffff";

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = Math.max(1, Math.round(r.width));
      h = Math.max(1, Math.round(r.height));
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const proj = geoOrthographic().clipAngle(90).precision(0.6);
    const path = geoPath(proj, ctx);

    const draw = (t: number) => {
      raf = requestAnimationFrame(draw);
      if (t - last < 30) return;
      const dt = Math.min(120, t - last);
      last = t;
      const p = props.current;

      // --- xoay / hướng về châu lục ---
      if (p.region === "spin") {
        rot.lon += dt * 0.014;
        rot.lat += (18 - rot.lat) * (1 - Math.exp(-dt / 500));
      } else if (p.region === "world") {
        rot.lon += dt * 0.011;
        rot.lat += (FOCUS.world.lat - rot.lat) * (1 - Math.exp(-dt / 500));
      } else {
        const f = FOCUS[p.region];
        const wob = Math.sin(t / 2400) * 5;
        rot.lon += wrap180(f.lon + wob - rot.lon) * (1 - Math.exp(-dt / 380));
        rot.lat += (f.lat - rot.lat) * (1 - Math.exp(-dt / 380));
      }

      // --- màu nhấn chuyển mượt ---
      const target = hexToRgb(p.accent);
      cur = cur.map((c, i) => c + (target[i] - c) * 0.08) as [number, number, number];
      const rgb = `${cur[0] | 0}, ${cur[1] | 0}, ${cur[2] | 0}`;

      if (p.pulse && p.pulse.n !== lastPulseN) {
        lastPulseN = p.pulse.n;
        pulseT = t;
        pulseColor = p.pulse.color;
      }
      const pk = Math.max(0, 1 - (t - pulseT) / 900);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2;
      const cy = h / 2;
      const R = (Math.min(w, h) / 2) * 0.73;
      proj.translate([cx, cy]).scale(R).rotate([-rot.lon, -rot.lat]);

      // vầng sáng khí quyển
      const glowR = R * 1.36;
      const glow = ctx.createRadialGradient(cx, cy, R * 0.92, cx, cy, glowR);
      glow.addColorStop(0, `rgba(${rgb}, ${0.5 + pk * 0.3})`);
      glow.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, glowR, 0, Math.PI * 2);
      ctx.fill();

      // đại dương
      const sea = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.05, cx, cy, R);
      sea.addColorStop(0, "#1c6aa3");
      sea.addColorStop(0.55, "#0c3b63");
      sea.addColorStop(1, "#04182b");
      ctx.beginPath();
      path({ type: "Sphere" } as any);
      ctx.fillStyle = sea;
      ctx.fill();

      // lưới kinh – vĩ tuyến
      ctx.beginPath();
      path(GRATICULE as any);
      ctx.strokeStyle = "rgba(180, 225, 255, 0.16)";
      ctx.lineWidth = 0.8;
      ctx.stroke();

      // lục địa
      ctx.beginPath();
      path(LAND);
      ctx.fillStyle = "#d9c897";
      ctx.fill();

      // biên giới
      ctx.beginPath();
      path(BORDERS);
      ctx.strokeStyle = "rgba(60, 45, 20, 0.45)";
      ctx.lineWidth = 0.6;
      ctx.stroke();

      // châu lục đang học được tô sáng
      const hl = p.region === "asia" ? ASIA_GEO : p.region === "africa" ? AFRICA_GEO : null;
      if (hl) {
        ctx.beginPath();
        path(hl);
        ctx.fillStyle = `rgba(${rgb}, 0.88)`;
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.85)";
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      // đổ bóng 3D
      const shade = ctx.createRadialGradient(cx - R * 0.4, cy - R * 0.45, R * 0.2, cx, cy, R * 1.02);
      shade.addColorStop(0, "rgba(255,255,255,0.14)");
      shade.addColorStop(0.55, "rgba(0,0,0,0)");
      shade.addColorStop(1, "rgba(0,8,20,0.7)");
      ctx.beginPath();
      path({ type: "Sphere" } as any);
      ctx.fillStyle = shade;
      ctx.fill();
      ctx.strokeStyle = "rgba(190, 235, 255, 0.4)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // sóng thưởng
      if (pk > 0) {
        const e = 1 - pk;
        ctx.beginPath();
        ctx.arc(cx, cy, R * (1.02 + e * 0.32), 0, Math.PI * 2);
        ctx.strokeStyle = pulseColor;
        ctx.globalAlpha = pk;
        ctx.lineWidth = 6 * pk + 1;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return <canvas ref={ref} className={className} style={{ width: "100%", height: "100%", display: "block" }} />;
}
