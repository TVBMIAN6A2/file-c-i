/**
 * Bộ máy âm thanh
 * - sai.mp3                 : phát khi trả lời SAI
 * - true1.mp3 … true5.mp3   : phát NGẪU NHIÊN khi trả lời ĐÚNG
 *   (tìm trong thư mục sounds/ của app, hoặc thư mục hoc-tieng-anh/ – xem electron/main.cjs)
 * - Mọi hiệu ứng khác (click, whoosh, combo, pháo hoa, fanfare...) được TỰ TẠO bằng WebAudio.
 * - Nếu không tìm thấy file mp3 thì tự động dùng âm thanh tổng hợp thay thế.
 */

export type FileSound = "sai" | "true1" | "true2" | "true3" | "true4" | "true5";
const FILE_NAMES: FileSound[] = ["sai", "true1", "true2", "true3", "true4", "true5"];

declare global {
  interface Window {
    electronAPI?: {
      isElectron: boolean;
      sounds: Record<string, string>;
      toggleFullscreen: () => void;
      quit: () => void;
    };
    webkitAudioContext?: typeof AudioContext;
  }
}

type ToneOpts = {
  type?: OscillatorType;
  gain?: number;
  slideTo?: number;
  attack?: number;
  dest?: AudioNode;
};

type NoiseOpts = {
  gain?: number;
  filter?: BiquadFilterType;
  from?: number;
  to?: number;
  q?: number;
  attack?: number;
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private noiseBuf: AudioBuffer | null = null;
  private files: Partial<Record<FileSound, HTMLAudioElement>> = {};
  private lastTrue: FileSound | null = null;
  private started = false;
  muted = false;
  volume = 0.85;
  /** Cho giao diện biết file nào đã tìm thấy */
  status: Partial<Record<FileSound, boolean>> = {};
  private listeners = new Set<() => void>();

  constructor() {
    try {
      this.muted = localStorage.getItem("atlas-muted") === "1";
    } catch {
      /* ignore */
    }
  }

  subscribe(fn: () => void) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }
  private emit() {
    this.listeners.forEach((l) => l());
  }

  /** Gọi 1 lần khi app mở: nạp sẵn các file mp3 (nếu có) */
  init() {
    if (this.started) return;
    this.started = true;
    FILE_NAMES.forEach((name) => {
      const urls: string[] = [];
      const ext = window.electronAPI?.sounds?.[name];
      if (ext) urls.push(ext);
      urls.push(`./sounds/${name}.mp3`, `./${name}.mp3`);
      this.loadFirst(urls).then((el) => {
        if (el) this.files[name] = el;
        this.status[name] = !!el;
        this.emit();
      });
    });
  }

  private loadFirst(urls: string[]): Promise<HTMLAudioElement | null> {
    return new Promise((resolve) => {
      let i = 0;
      const next = () => {
        if (i >= urls.length) return resolve(null);
        const url = urls[i++];
        const a = new Audio();
        a.preload = "auto";
        let settled = false;
        const timer = window.setTimeout(() => {
          if (!settled) {
            settled = true;
            next();
          }
        }, 2500);
        a.addEventListener(
          "loadedmetadata",
          () => {
            if (settled) return;
            settled = true;
            window.clearTimeout(timer);
            resolve(a);
          },
          { once: true }
        );
        a.addEventListener(
          "error",
          () => {
            if (settled) return;
            settled = true;
            window.clearTimeout(timer);
            next();
          },
          { once: true }
        );
        a.src = url;
        a.load();
      };
      next();
    });
  }

  /** Phải gọi trong sự kiện click đầu tiên để trình duyệt cho phép phát âm thanh */
  unlock() {
    this.ensure();
  }

  private ensure(): boolean {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 6;
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(comp).connect(this.ctx.destination);
      // bộ đệm nhiễu trắng dùng chung
      const len = this.ctx.sampleRate * 2;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return true;
  }

  private ok(): boolean {
    return !this.muted && this.ensure();
  }

  setMuted(m: boolean) {
    this.muted = m;
    try {
      localStorage.setItem("atlas-muted", m ? "1" : "0");
    } catch {
      /* ignore */
    }
    this.emit();
  }

  // ---------- primitives ----------
  private tone(freq: number, t0: number, dur: number, o: ToneOpts = {}) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = o.type ?? "sine";
    osc.frequency.setValueAtTime(freq, t0);
    if (o.slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(o.gain ?? 0.2, t0 + (o.attack ?? 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(o.dest ?? this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  private noise(t0: number, dur: number, o: NoiseOpts = {}) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = o.filter ?? "bandpass";
    f.Q.value = o.q ?? 1;
    f.frequency.setValueAtTime(o.from ?? 1000, t0);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(o.gain ?? 0.2, t0 + (o.attack ?? 0.02));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f).connect(g).connect(this.master);
    src.start(t0, Math.random());
    src.stop(t0 + dur + 0.05);
  }

  private now() {
    return this.ctx!.currentTime;
  }

  private playFile(name: FileSound, vol = 1): boolean {
    const el = this.files[name];
    if (!el || this.muted) return false;
    const node = el.cloneNode(true) as HTMLAudioElement;
    node.volume = Math.min(1, vol * this.volume);
    node.play().catch(() => {
      /* bị chặn autoplay – bỏ qua */
    });
    return true;
  }

  // ---------- UI ----------
  click() {
    if (!this.ok()) return;
    const t = this.now();
    this.tone(660, t, 0.08, { type: "triangle", gain: 0.12 });
    this.tone(990, t + 0.04, 0.09, { type: "triangle", gain: 0.1 });
  }
  hover() {
    if (!this.ok()) return;
    this.tone(1200, this.now(), 0.04, { type: "sine", gain: 0.03 });
  }
  select() {
    if (!this.ok()) return;
    const t = this.now();
    this.tone(440, t, 0.1, { type: "square", gain: 0.05, slideTo: 880 });
  }
  whoosh(strength = 1) {
    if (!this.ok()) return;
    const t = this.now();
    this.noise(t, 0.55, { filter: "bandpass", from: 250, to: 3800, q: 0.8, gain: 0.22 * strength, attack: 0.25 });
  }
  gong() {
    if (!this.ok()) return;
    const t = this.now();
    [110, 165, 277, 331, 446].forEach((f, i) => this.tone(f, t, 2.2 - i * 0.2, { type: "sine", gain: 0.16 / (i + 1) + 0.02, attack: 0.005 }));
    this.noise(t, 0.4, { filter: "lowpass", from: 1500, to: 200, gain: 0.12 });
  }
  stage() {
    if (!this.ok()) return;
    const t = this.now();
    this.whoosh(1.2);
    [392, 523, 659, 784].forEach((f, i) => this.tone(f, t + 0.18 + i * 0.09, 0.4, { type: "triangle", gain: 0.13 }));
    this.tone(196, t + 0.18, 0.9, { type: "sawtooth", gain: 0.06 });
  }
  tick() {
    if (!this.ok()) return;
    this.tone(1800, this.now(), 0.03, { type: "square", gain: 0.05 });
  }
  beep(high = false) {
    if (!this.ok()) return;
    const t = this.now();
    this.tone(high ? 1320 : 880, t, 0.14, { type: "square", gain: 0.09 });
  }
  timeup() {
    if (!this.ok()) return;
    const t = this.now();
    for (let i = 0; i < 4; i++) {
      this.tone(520, t + i * 0.34, 0.3, { type: "sawtooth", gain: 0.16, slideTo: 880 });
      this.tone(780, t + i * 0.34, 0.3, { type: "square", gain: 0.05, slideTo: 440 });
    }
    this.noise(t, 1.4, { filter: "lowpass", from: 600, to: 80, gain: 0.18 });
  }

  // ---------- Kết quả câu hỏi ----------
  correct() {
    if (!this.ok()) return;
    const pool = FILE_NAMES.filter((n) => n !== "sai" && this.files[n]);
    if (pool.length) {
      const choices = pool.length > 1 ? pool.filter((n) => n !== this.lastTrue) : pool;
      const pick = choices[Math.floor(Math.random() * choices.length)];
      this.lastTrue = pick;
      this.playFile(pick, 1);
      this.sparkle(0.35);
    } else {
      this.synthCorrect();
    }
  }
  wrong() {
    if (!this.ok()) return;
    if (this.files.sai) {
      this.playFile("sai", 1);
      const t = this.now();
      this.tone(90, t, 0.45, { type: "sine", gain: 0.25, slideTo: 40 });
    } else {
      this.synthWrong();
    }
  }
  private synthCorrect() {
    const t = this.now();
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.tone(f, t + i * 0.07, 0.35, { type: "triangle", gain: 0.2 });
      this.tone(f * 2, t + i * 0.07, 0.25, { type: "sine", gain: 0.06 });
    });
    this.sparkle(0.6, 0.3);
  }
  private synthWrong() {
    const t = this.now();
    this.tone(220, t, 0.28, { type: "sawtooth", gain: 0.2, slideTo: 110 });
    this.tone(165, t + 0.22, 0.45, { type: "sawtooth", gain: 0.2, slideTo: 70 });
    this.tone(70, t, 0.6, { type: "sine", gain: 0.3, slideTo: 40 });
  }
  sparkle(vol = 1, delay = 0) {
    if (!this.ok()) return;
    const t = this.now() + delay;
    for (let i = 0; i < 6; i++) {
      this.tone(1800 + Math.random() * 2600, t + i * 0.045 + Math.random() * 0.03, 0.18, { type: "sine", gain: 0.07 * vol });
    }
  }
  coin() {
    if (!this.ok()) return;
    const t = this.now();
    this.tone(988, t, 0.09, { type: "square", gain: 0.07 });
    this.tone(1319, t + 0.08, 0.25, { type: "square", gain: 0.07 });
  }

  // ---------- Thưởng lớn ----------
  combo(level: number) {
    if (!this.ok()) return;
    const t = this.now();
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.7, 1318.5];
    const n = Math.min(scale.length, 3 + level);
    for (let i = 0; i < n; i++) {
      this.tone(scale[i], t + i * 0.055, 0.3, { type: "sawtooth", gain: 0.1 });
      this.tone(scale[i] * 2, t + i * 0.055, 0.22, { type: "triangle", gain: 0.07 });
    }
    this.whoosh(0.9);
    this.boom(0.5, 0.25);
    this.sparkle(1, n * 0.05);
  }
  levelUp() {
    if (!this.ok()) return;
    const t = this.now();
    [392, 523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, t + i * 0.06, 0.3, { type: "square", gain: 0.08 }));
  }
  boom(vol = 1, delay = 0) {
    if (!this.ok()) return;
    const t = this.now() + delay;
    this.tone(150, t, 0.5, { type: "sine", gain: 0.35 * vol, slideTo: 38 });
    this.noise(t, 0.35, { filter: "lowpass", from: 1800, to: 120, gain: 0.3 * vol });
  }
  pop() {
    if (!this.ok()) return;
    const t = this.now();
    this.noise(t, 0.12, { filter: "highpass", from: 1500, to: 6000, gain: 0.22 });
    this.tone(900 + Math.random() * 500, t, 0.1, { type: "triangle", gain: 0.1, slideTo: 200 });
    for (let i = 0; i < 5; i++) this.tone(2000 + Math.random() * 3000, t + 0.05 + i * 0.04, 0.15, { type: "sine", gain: 0.04 });
  }
  hit() {
    if (!this.ok()) return;
    const t = this.now();
    this.noise(t, 0.18, { filter: "bandpass", from: 3000, to: 500, q: 1.5, gain: 0.3 });
    this.tone(120, t, 0.25, { type: "square", gain: 0.2, slideTo: 40 });
  }
  fanfare(big = true) {
    if (!this.ok()) return;
    const t = this.now();
    const chords: [number[], number, number][] = [
      [[392, 494, 587], 0, 0.22],
      [[392, 494, 587], 0.24, 0.22],
      [[523, 659, 784], 0.48, 0.3],
      [[587, 740, 880], 0.82, 0.25],
      [[659, 831, 988], 1.1, 0.25],
      [[784, 988, 1175, 1568], 1.4, 1.6],
    ];
    const lp = this.ctx!.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 2600;
    lp.connect(this.master);
    chords.forEach(([fs, at, dur]) => {
      if (!big && at > 0.5) return;
      fs.forEach((f) => {
        this.tone(f, t + at, dur, { type: "sawtooth", gain: 0.07, dest: lp, attack: 0.02 });
        this.tone(f / 2, t + at, dur, { type: "triangle", gain: 0.07, dest: lp });
      });
    });
    this.noise(t + 1.4, 0.5, { filter: "highpass", from: 5000, to: 9000, gain: 0.08 });
    this.sparkle(1, 1.4);
  }
  sad() {
    if (!this.ok()) return;
    const t = this.now();
    [392, 370, 349, 330].forEach((f, i) => this.tone(f, t + i * 0.32, 0.5, { type: "triangle", gain: 0.12, slideTo: f * 0.96 }));
  }
}

export const sfx = new SoundEngine();
