export type PaletteId = "amber" | "nebula" | "emerald";

type Rgb = [number, number, number];

export interface OrbitalPalette {
  id: PaletteId;
  name: string;
  bg: string;
  planetBands: Rgb[];
  ringInner: Rgb;
  ringMid: Rgb;
  ringOuter: Rgb;
  ripple: Rgb;
  rippleHot: Rgb;
  galaxyCore: Rgb;
  galaxyArm: Rgb;
  starColors: [string, string, string];
  portraitPrimary: Rgb;
  portraitScan: Rgb;
}

export const ORBITAL_PALETTES: Record<PaletteId, OrbitalPalette> = {
  amber: {
    id: "amber",
    name: "Solar Amber",
    bg: "#050608",
    planetBands: [
      [125, 211, 252],
      [168, 78, 30],
      [232, 134, 34],
      [255, 190, 68],
      [255, 240, 192],
    ],
    ringInner: [248, 178, 86],
    ringMid: [110, 231, 249],
    ringOuter: [224, 242, 254],
    ripple: [110, 231, 249],
    rippleHot: [255, 224, 130],
    galaxyCore: [255, 200, 96],
    galaxyArm: [110, 231, 249],
    starColors: ["255,235,175", "110,231,249", "255,190,92"],
    portraitPrimary: [255, 186, 62],
    portraitScan: [100, 225, 255],
  },
  nebula: {
    id: "nebula",
    name: "JWST Nebula",
    bg: "#06040a",
    planetBands: [
      [129, 140, 248],
      [147, 51, 234],
      [217, 70, 239],
      [255, 94, 153],
      [255, 218, 192],
    ],
    ringInner: [253, 164, 175],
    ringMid: [192, 132, 252],
    ringOuter: [233, 213, 255],
    ripple: [192, 132, 252],
    rippleHot: [255, 128, 178],
    galaxyCore: [255, 118, 172],
    galaxyArm: [192, 132, 252],
    starColors: ["255,214,230", "192,132,252", "165,180,252"],
    portraitPrimary: [255, 118, 172],
    portraitScan: [192, 132, 252],
  },
  emerald: {
    id: "emerald",
    name: "Voyager Emerald",
    bg: "#040806",
    planetBands: [
      [56, 189, 248],
      [13, 148, 136],
      [16, 185, 129],
      [110, 231, 183],
      [222, 252, 168],
    ],
    ringInner: [52, 211, 153],
    ringMid: [190, 242, 100],
    ringOuter: [167, 243, 208],
    ripple: [110, 231, 183],
    rippleHot: [217, 249, 157],
    galaxyCore: [190, 242, 100],
    galaxyArm: [52, 211, 153],
    starColors: ["217,249,157", "110,231,183", "186,230,253"],
    portraitPrimary: [74, 222, 128],
    portraitScan: [125, 242, 212],
  },
};

export interface RippleState {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  age: number;
  duration: number;
  alpha: number;
}

export interface CosmosController {
  setPaused: (paused: boolean) => void;
  setPalette: (id: PaletteId) => void;
  getRipples: () => RippleState[];
  triggerRipple: (clientX: number, clientY: number) => void;
  triggerThemeWave: (clientX: number, clientY: number, maxRadius: number) => void;
  destroy: () => void;
}

export interface IntroController {
  start: () => void;
  stop: () => void;
  setPalette: (id: PaletteId) => void;
  setScene: (text: string, fontFamily: string, emphasisName?: boolean) => void;
  destroy: () => void;
}

export interface SaturnController {
  setPaused: (paused: boolean) => void;
  setPalette: (id: PaletteId) => void;
  destroy: () => void;
}

export interface PortraitController {
  setPaused: (paused: boolean) => void;
  setPalette: (id: PaletteId) => void;
  destroy: () => void;
}

function lerpRgb(c1: Rgb, c2: Rgb, t: number): Rgb {
  const k = Math.max(0, Math.min(1, t));
  return [
    Math.round(c1[0] + (c2[0] - c1[0]) * k),
    Math.round(c1[1] + (c2[1] - c1[1]) * k),
    Math.round(c1[2] + (c2[2] - c1[2]) * k),
  ];
}

function samplePaletteBand(bands: Rgb[], t: number): Rgb {
  const clamped = Math.max(0, Math.min(0.9999, t));
  const scaled = clamped * (bands.length - 1);
  const idx = Math.floor(scaled);
  return lerpRgb(bands[idx], bands[Math.min(bands.length - 1, idx + 1)], scaled - idx);
}

// =========================================================================
// 1. FULL-PAGE DEEP SPACE COSMOS (Faint ASCII Galaxies, Planets & 2.6s Ripples)
// =========================================================================
export function createCosmosField(
  canvas: HTMLCanvasElement,
  initialPalette: PaletteId,
  initialPaused: boolean
): CosmosController {
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return {
      setPaused: () => {},
      setPalette: () => {},
      getRipples: () => [],
      triggerRipple: () => {},
      triggerThemeWave: () => {},
      destroy: () => {},
    };
  }

  let palette = ORBITAL_PALETTES[initialPalette];
  const rippleChars = " ·.:-=+*#%@◈";
  let w = 0;
  let h = 0;
  let cols = 0;
  let rows = 0;
  const cellW = 11;
  const cellH = 16;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let paused = initialPaused;
  let t = 0;
  let rafId = 0;
  let ripples: RippleState[] = [];

  // 340 layered deep-space stars across 3 visual brightness/depth tiers
  const stars = Array.from({ length: 340 }, (_, i) => {
    const tier = i < 36 ? 2 : i < 130 ? 1 : 0; // 2=bright hero, 1=mid, 0=fine dust
    return {
      x: (((Math.sin(i * 127.1 + 1.3) * 43758.5453) % 1) + 1) % 1,
      y: (((Math.sin(i * 311.7 + 2.9) * 43758.5453) % 1) + 1) % 1,
      ch: tier === 2 ? (i % 2 === 0 ? "✦" : "+") : tier === 1 ? (i % 3 === 0 ? "+" : "·") : ".",
      phase: i * 0.63,
      depth: 0.1 + (i % 5) * 0.06,
      tier,
      cIdx: (i % 3) as 0 | 1 | 2,
    };
  });

  const galaxyPoints: Array<{ r: number; theta: number; ch: string; coreWeight: number }> = [];
  for (let arm = 0; arm < 2; arm++) {
    for (let i = 0; i < 88; i++) {
      const u = i / 88;
      const r = Math.pow(u, 0.85);
      const theta = u * 4.4 + arm * Math.PI + Math.sin(i * 19.3) * 0.22;
      const spread = Math.sin(i * 71.7) * 0.5 * (0.14 + u * 0.22);
      galaxyPoints.push({
        r: r + spread * 0.12,
        theta,
        ch: u < 0.16 ? "*" : u < 0.42 ? "+" : u < 0.72 ? ":" : "·",
        coreWeight: Math.max(0, 1 - u * 1.45),
      });
    }
  }

  const crescentPoints: Array<{ px: number; py: number; ch: string; lum: number }> = [];
  for (let py = -12; py <= 12; py++) {
    for (let px = -12; px <= 12; px++) {
      const nx = px / 12;
      const ny = py / 12;
      const d2 = nx * nx + ny * ny;
      if (d2 <= 1) {
        const nz = Math.sqrt(1 - d2);
        const lum = -0.68 * nx - 0.35 * ny + 0.62 * nz;
        if (lum > 0.08) {
          const ch = lum > 0.72 ? "#" : lum > 0.5 ? "+" : lum > 0.3 ? ":" : "·";
          crescentPoints.push({ px, py, ch, lum });
        }
      }
    }
  }

  const dwarfPoints: Array<{ px: number; py: number; ch: string; lum: number; ring: boolean }> = [];
  for (let py = -7; py <= 7; py++) {
    for (let px = -14; px <= 14; px++) {
      const nx = px / 7;
      const ny = py / 7;
      const d2 = nx * nx + ny * ny;
      if (d2 <= 1) {
        const nz = Math.sqrt(1 - d2);
        const lum = 0.55 * nx - 0.35 * ny + 0.7 * nz;
        if (lum > 0.12) {
          dwarfPoints.push({ px, py, ch: lum > 0.55 ? "*" : ":", lum, ring: false });
        }
      } else {
        const rx = px * 0.94 + py * 0.34;
        const ry = (-px * 0.34 + py * 0.94) * 3.1;
        const rd = Math.hypot(rx, ry);
        if (rd > 9.5 && rd < 13.5) {
          dwarfPoints.push({ px, py, ch: "·", lum: 0.45, ring: true });
        }
      }
    }
  }

  function resize() {
    w = Math.max(300, window.innerWidth);
    h = Math.max(300, window.innerHeight);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.ceil(w / cellW);
    rows = Math.ceil(h / cellH);
    render(0);
  }

  function isMobileTouch(): boolean {
    return (
      window.matchMedia("(hover: none) and (pointer: coarse)").matches ||
      window.matchMedia("(max-width: 767px) and (pointer: coarse)").matches
    );
  }

  function triggerRipple(clientX: number, clientY: number) {
    if (isMobileTouch()) return;
    const reach = Math.min(Math.max(w, h) * 0.72, 920);
    ripples.push({
      x: clientX,
      y: clientY,
      radius: 10,
      maxRadius: reach,
      age: 0,
      duration: 2.6,
      alpha: 1,
    });
    if (ripples.length > 6) ripples.shift();
  }

  function triggerThemeWave(clientX: number, clientY: number, maxRadius: number) {
    if (paused || isMobileTouch()) return;
    ripples.push({
      x: clientX,
      y: clientY,
      radius: 12,
      maxRadius: Math.max(maxRadius, Math.hypot(w, h)),
      age: 0,
      duration: 1.15,
      alpha: 1,
    });
    if (ripples.length > 6) ripples.shift();
  }

  function rippleBoostAt(px: number, py: number): number {
    let boost = 0;
    for (const rp of ripples) {
      const dr = Math.abs(Math.hypot(px - rp.x, py - rp.y) - rp.radius);
      if (dr < 68) {
        boost = Math.max(boost, (1 - dr / 68) * rp.alpha);
      }
    }
    return boost;
  }

  function render(dt: number) {
    if (!paused) {
      t += dt * 0.45;
      ripples = ripples
        .map((rp) => {
          const nextAge = rp.age + dt;
          const progress = Math.min(1, nextAge / rp.duration);
          const easedPos = 1 - Math.pow(1 - progress, 2.1);
          const nextRadius = 10 + easedPos * rp.maxRadius;
          const nextAlpha = Math.pow(Math.cos(progress * Math.PI * 0.5), 2.1);
          return { ...rp, age: nextAge, radius: nextRadius, alpha: nextAlpha };
        })
        .filter((rp) => rp.age < rp.duration && rp.alpha > 0.01);
    }

    ctx!.fillStyle = palette.bg;
    ctx!.fillRect(0, 0, w, h);

    const scrollY = window.scrollY || 0;
    ctx!.font = '600 11px var(--font-jetbrains-mono), "JetBrains Mono", ui-monospace, monospace';
    ctx!.textBaseline = "top";

    for (const s of stars) {
      const px = Math.floor(s.x * w);
      const rawY = (s.y * h - scrollY * s.depth) % h;
      const py = rawY < 0 ? rawY + h : rawY;
      const rBoost = rippleBoostAt(px, py);
      const baseAlpha = s.tier === 2 ? 0.44 : s.tier === 1 ? 0.28 : 0.16;
      const pulseAmp = s.tier === 2 ? 0.36 : s.tier === 1 ? 0.24 : 0.14;
      const tw = baseAlpha + pulseAmp * (0.5 + 0.5 * Math.sin(t * 2.0 + s.phase)) + rBoost * 0.55;
      ctx!.fillStyle = `rgba(${palette.starColors[s.cIdx]}, ${Math.min(0.98, tw).toFixed(2)})`;
      ctx!.fillText(rBoost > 0.35 ? "✦" : s.ch, px, py);
    }

    const galCx = w * 0.17;
    const galCy = (((h * 0.74 - scrollY * 0.14) % (h * 1.4)) + h * 1.4) % (h * 1.4) - h * 0.2;
    const galRx = Math.min(w * 0.2, 220);
    const galRy = galRx * 0.42;
    const galRot = -0.38;
    const cosG = Math.cos(galRot);
    const sinG = Math.sin(galRot);

    for (const p of galaxyPoints) {
      const ang = p.theta + t * 0.18;
      const lx = Math.cos(ang) * p.r * galRx;
      const ly = Math.sin(ang) * p.r * galRy;
      const px = Math.round((galCx + lx * cosG - ly * sinG) / cellW) * cellW;
      const py = Math.round((galCy + lx * sinG + ly * cosG) / cellH) * cellH;
      if (px < -20 || px > w + 20 || py < -20 || py > h + 20) continue;
      const rBoost = rippleBoostAt(px, py);
      const col = lerpRgb(palette.galaxyArm, palette.galaxyCore, p.coreWeight);
      const alpha = Math.min(0.85, 0.08 + p.coreWeight * 0.12 + rBoost * 0.52);
      ctx!.fillStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${alpha.toFixed(2)})`;
      ctx!.fillText(p.ch, px, py);
    }

    const crCx = w * 0.87;
    const crCy = (((h * 0.88 - scrollY * 0.2) % (h * 1.55)) + h * 1.55) % (h * 1.55) - h * 0.22;
    for (const pt of crescentPoints) {
      const px = Math.round(crCx + pt.px * 7.2);
      const py = Math.round(crCy + pt.py * 9.2);
      if (px < -20 || px > w + 20 || py < -20 || py > h + 20) continue;
      const rBoost = rippleBoostAt(px, py);
      const col = lerpRgb(palette.galaxyArm, palette.galaxyCore, pt.lum);
      const alpha = Math.min(0.82, 0.065 + pt.lum * 0.095 + rBoost * 0.5);
      ctx!.fillStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${alpha.toFixed(2)})`;
      ctx!.fillText(pt.ch, px, py);
    }

    const dwCx = w * 0.78;
    const dwCy = (((h * 0.22 - scrollY * 0.16) % (h * 1.65)) + h * 1.65) % (h * 1.65) - h * 0.25;
    for (const pt of dwarfPoints) {
      const px = Math.round(dwCx + pt.px * 6.5);
      const py = Math.round(dwCy + pt.py * 8.5);
      if (px < -20 || px > w + 20 || py < -20 || py > h + 20) continue;
      const rBoost = rippleBoostAt(px, py);
      const col = pt.ring ? palette.ringMid : palette.galaxyCore;
      const alpha = Math.min(0.78, 0.06 + pt.lum * 0.08 + rBoost * 0.48);
      ctx!.fillStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${alpha.toFixed(2)})`;
      ctx!.fillText(pt.ch, px, py);
    }

    if (ripples.length > 0) {
      ctx!.font = '600 12px var(--font-jetbrains-mono), "JetBrains Mono", ui-monospace, monospace';
      for (let row = 0; row < rows; row++) {
        const py = row * cellH;
        for (let col = 0; col < cols; col++) {
          const px = col * cellW;
          let bestWave = 0;
          let bestSecondary = 0;
          for (const rp of ripples) {
            const dist = Math.hypot(px - rp.x, py - rp.y);
            const dr = Math.abs(dist - rp.radius);
            if (dr < 62) {
              bestWave = Math.max(bestWave, (1 - dr / 62) * rp.alpha);
            }
            const drEcho = Math.abs(dist - (rp.radius - 76));
            if (rp.radius > 85 && drEcho < 36) {
              bestSecondary = Math.max(bestSecondary, (1 - drEcho / 36) * rp.alpha * 0.48);
            }
          }
          const energy = Math.max(bestWave, bestSecondary);
          if (energy > 0.04) {
            const ch = rippleChars[Math.min(rippleChars.length - 1, Math.floor(energy * (rippleChars.length - 1)))];
            if (ch !== " ") {
              const rc = lerpRgb(palette.ripple, palette.rippleHot, bestWave);
              ctx!.fillStyle = `rgba(${rc[0]}, ${rc[1]}, ${rc[2]}, ${Math.min(0.86, energy * 0.78).toFixed(2)})`;
              ctx!.fillText(ch, px, py);
            }
          }
        }
      }
    }
  }

  let last = performance.now();
  function loop(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    render(dt);
    rafId = requestAnimationFrame(loop);
  }

  function onPointerDown(e: PointerEvent) {
    if (paused) return;
    if (e.pointerType === "touch" || isMobileTouch()) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest("button, a, input, textarea, label, [role='dialog']")) return;
    triggerRipple(e.clientX, e.clientY);
  }

  window.addEventListener("pointerdown", onPointerDown, { passive: true });
  window.addEventListener("resize", resize);
  resize();
  rafId = requestAnimationFrame(loop);

  return {
    setPaused(p) {
      paused = p;
    },
    setPalette(id) {
      palette = ORBITAL_PALETTES[id];
      render(0);
    },
    getRipples() {
      return ripples;
    },
    triggerRipple,
    triggerThemeWave,
    destroy() {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("resize", resize);
    },
  };
}

// =========================================================================
// 2. THIN CRISP ASCII MULTILINGUAL INTRO CANVAS (Opening wave on first word only)
// =========================================================================
export function createAsciiIntroCanvas(
  canvas: HTMLCanvasElement,
  initialPalette: PaletteId
): IntroController {
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return {
      start: () => {},
      stop: () => {},
      setPalette: () => {},
      setScene: () => {},
      destroy: () => {},
    };
  }

  let palette = ORBITAL_PALETTES[initialPalette];
  const ramp = " .·:-=+*#";
  const waveChars = " ·.:-+*#◈";

  let w = 800;
  let h = 420;
  let cols = 200;
  let rows = 66;
  let cellW = 4.2;
  let cellH = 6.4;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let rafId = 0;
  let running = false;
  let activeGrid: Float32Array | null = null;
  let rippleT = 0;
  let hasPlayedOpeningWave = false;
  let extraRipples: Array<{ x: number; y: number; rad: number; a: number }> = [];

  function resize() {
    const rect = canvas.getBoundingClientRect();
    w = Math.max(320, rect.width);
    h = Math.max(220, rect.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);

    cellW = w < 640 ? 3.6 : 4.2;
    cellH = w < 640 ? 5.6 : 6.4;
    cols = Math.max(84, Math.floor(w / cellW));
    rows = Math.max(38, Math.floor(h / cellH));
  }

  function rasterizeText(text: string, fontSpec: string, scaleBoost: number, fontWeight: number) {
    const ss = 2;
    const off = document.createElement("canvas");
    off.width = cols * ss;
    off.height = rows * ss;
    const octx = off.getContext("2d", { willReadFrequently: true });
    if (!octx) return new Float32Array(cols * rows);
    octx.clearRect(0, 0, off.width, off.height);

    let fontSize = Math.floor((rows / (cellW / cellH)) * 0.54 * scaleBoost * ss);
    octx.textAlign = "center";
    octx.textBaseline = "middle";
    while (fontSize > 22) {
      octx.font = `${fontWeight} ${fontSize}px ${fontSpec}`;
      if (octx.measureText(text).width <= off.width * 0.84) break;
      fontSize -= 2;
    }

    octx.save();
    octx.translate(off.width / 2, off.height * 0.5);
    octx.scale(1, cellW / cellH);
    octx.fillStyle = "#ffffff";
    octx.fillText(text, 0, 0);
    octx.restore();

    const data = octx.getImageData(0, 0, off.width, off.height).data;
    const grid = new Float32Array(cols * rows);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        let sum = 0;
        for (let dy = 0; dy < ss; dy++) {
          for (let dx = 0; dx < ss; dx++) {
            sum += data[((r * ss + dy) * off.width + (c * ss + dx)) * 4 + 3] / 255;
          }
        }
        grid[r * cols + c] = sum / (ss * ss);
      }
    }
    return grid;
  }

  function setScene(text: string, fontFamily: string, emphasisName = false) {
    resize();
    activeGrid = rasterizeText(
      emphasisName ? "ARYAN FULARI" : text,
      fontFamily,
      emphasisName ? 1.04 : 1.06,
      emphasisName ? 500 : 400
    );
    if (!hasPlayedOpeningWave) {
      rippleT = 0;
      hasPlayedOpeningWave = true;
    } else {
      rippleT = 99;
    }
  }

  function render(dt: number) {
    if (rippleT < 3) rippleT += dt * 4.4;
    extraRipples = extraRipples
      .map((r) => ({ ...r, rad: r.rad + dt * 300, a: r.a - dt * 0.65 }))
      .filter((r) => r.a > 0);

    ctx!.clearRect(0, 0, w, h);
    ctx!.font = `500 ${Math.max(5.8, Math.floor(cellH * 0.96))}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx!.textBaseline = "top";

    const cx = cols / 2;
    const cy = rows / 2;
    const maxR = Math.hypot(cx, cy * (cellH / cellW));
    const waveActive = rippleT < 2.1;
    const waveRadius = waveActive ? rippleT * maxR * 0.92 : maxR * 2;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        const px = c * cellW;
        const py = r * cellH;
        const dist = Math.hypot(c - cx, (r - cy) * (cellH / cellW));
        const primaryVal = activeGrid ? activeGrid[idx] : 0;

        const waveDist = Math.abs(dist - waveRadius);
        const waveGlow =
          waveActive && waveDist < 8.5 ? (1 - waveDist / 8.5) * Math.max(0, 1 - rippleT * 0.52) : 0;

        let clickGlow = 0;
        for (const er of extraRipples) {
          const dr = Math.abs(Math.hypot(px - er.x, py - er.y) - er.rad);
          if (dr < 44) clickGlow = Math.max(clickGlow, (1 - dr / 44) * er.a);
        }

        if (primaryVal > 0.34) {
          const revealed = !waveActive || dist <= waveRadius + 22;
          if (revealed) {
            const lum = Math.min(1, primaryVal * 0.9 + waveGlow * 0.45 + clickGlow * 0.45);
            const ch = ramp[Math.min(ramp.length - 1, Math.floor(lum * (ramp.length - 1)))];
            const col = lerpRgb(
              palette.ripple,
              palette.rippleHot,
              Math.min(1, 0.38 + waveGlow * 0.85 + primaryVal * 0.35)
            );
            ctx!.fillStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${Math.min(1, 0.45 + lum * 0.55).toFixed(2)})`;
            ctx!.fillText(ch, px, py);
            continue;
          }
        }

        const bgEnergy = Math.max(waveGlow, clickGlow);
        if (bgEnergy > 0.08) {
          const ch = waveChars[Math.min(waveChars.length - 1, Math.floor(bgEnergy * (waveChars.length - 1)))];
          if (ch !== " ") {
            const col = lerpRgb(palette.ripple, palette.rippleHot, bgEnergy);
            ctx!.fillStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${(bgEnergy * 0.72).toFixed(2)})`;
            ctx!.fillText(ch, px, py);
          }
        }
      }
    }
  }

  let last = performance.now();
  function loop(now: number) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    render(dt);
    rafId = requestAnimationFrame(loop);
  }

  function onClick(e: PointerEvent) {
    if (
      e.pointerType === "touch" ||
      window.matchMedia("(hover: none) and (pointer: coarse)").matches
    ) {
      return;
    }
    const r = canvas.getBoundingClientRect();
    extraRipples.push({ x: e.clientX - r.left, y: e.clientY - r.top, rad: 8, a: 1 });
  }
  canvas.addEventListener("pointerdown", onClick);

  return {
    start() {
      hasPlayedOpeningWave = false;
      extraRipples = [];
      if (running) return;
      running = true;
      resize();
      last = performance.now();
      rafId = requestAnimationFrame(loop);
    },
    stop() {
      running = false;
      cancelAnimationFrame(rafId);
    },
    setPalette(id) {
      palette = ORBITAL_PALETTES[id];
    },
    setScene,
    destroy() {
      running = false;
      cancelAnimationFrame(rafId);
      canvas.removeEventListener("pointerdown", onClick);
    },
  };
}

// =========================================================================
// 3. ANALYTICAL RAY-TRACED ZERO-TWITCH FULL-3D SATURN + 3D ORBITING MOONS
// =========================================================================
export function createOrbitalSaturnScene(
  canvas: HTMLCanvasElement,
  cosmos: CosmosController,
  initialPalette: PaletteId,
  initialPaused: boolean
): SaturnController {
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return { setPaused: () => {}, setPalette: () => {}, destroy: () => {} };
  }

  const ramp = " .,:;irsXA253hMHGS#9B&@";
  let palette = ORBITAL_PALETTES[initialPalette];
  let width = 0;
  let height = 0;
  let cols = 0;
  let rows = 0;
  let cellW = 9.0;
  let cellH = 14.2;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let rafId = 0;
  let paused = initialPaused;

  // Full 3D orientation (pointer hover covers full 360° yaw & pole-to-pole pitch + drag-to-spin!)
  let targetMx = 0;
  let targetMy = 0;
  let mx = 0;
  let my = 0;
  let dragYaw = 0;
  let dragPitch = 0;
  let isDragging = false;
  let dragLastX = 0;
  let dragLastY = 0;

  let moonTime = 0;
  let needsSaturnRedraw = true;

  // Offscreen cache for Saturn so Saturn stays 100% rock-solid still while moons orbit smoothly at 60fps!
  const cacheCanvas = document.createElement("canvas");
  const cacheCtx = cacheCanvas.getContext("2d");
  let tBuf = new Float32Array(1);

  // Three 3D orbiting moons around Saturn (Titan, Enceladus, Rhea)
  const moons = [
    { name: "Titan", orbR: 2.54, speed: 0.52, incl: 0.16, phase: 0.55, glyph: "◉", big: true },
    { name: "Enceladus", orbR: 1.66, speed: -0.92, incl: 0.48, phase: 2.35, glyph: "◈", big: false },
    { name: "Rhea", orbR: 2.18, speed: 0.72, incl: -0.34, phase: 4.35, glyph: "●", big: false },
  ];

  function getLayout() {
    const cx = width > 900 ? cols * 0.71 : cols * 0.52;
    const cy = rows * 0.5;
    const worldSpan = 2.68;
    // Larger, more commanding Saturn presence on desktop & mobile
    const radiusPx = Math.min(width * (width > 900 ? 0.37 : 0.49), height * 0.50);
    return { cx, cy, worldSpan, radiusPx, camZ: 5.4 };
  }

  function getAngles() {
    // Full 360° 3D rotation across the viewport (yaw ±180°, pitch pole-to-pole ±84°) + free drag offset!
    const yaw = 0.42 + mx * Math.PI + dragYaw;
    const pitch = 0.36 + my * 1.46 + dragPitch;
    const roll = -0.30 + mx * 0.16;
    return { yaw, pitch, roll };
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(260, rect.width);
    height = Math.max(240, rect.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);

    cacheCanvas.width = canvas.width;
    cacheCanvas.height = canvas.height;
    cacheCtx?.setTransform(dpr, 0, 0, dpr, 0, 0);

    cellW = width < 640 ? 7.6 : 9.0;
    cellH = width < 640 ? 12.2 : 14.2;
    cols = Math.floor(width / cellW);
    rows = Math.floor(height / cellH);
    tBuf = new Float32Array(Math.max(1, cols * rows)).fill(1e9);
    needsSaturnRedraw = true;
    renderFrame(0);
  }

  function redrawSaturnCache(activeRipples: RippleState[]) {
    if (!cacheCtx) return;
    cacheCtx.clearRect(0, 0, width, height);
    tBuf.fill(1e9);

    const canvasRect = canvas.getBoundingClientRect();
    cacheCtx.font = `600 ${Math.floor(cellH * 0.86)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    cacheCtx.textBaseline = "top";

    const { cx, cy, worldSpan, radiusPx, camZ } = getLayout();
    const { yaw, pitch, roll } = getAngles();

    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosX = Math.cos(pitch);
    const sinX = Math.sin(pitch);
    const cosZ = Math.cos(roll);
    const sinZ = Math.sin(roll);

    const sunLen = Math.hypot(-0.58, -0.42, 0.7);
    let slx = -0.58 / sunLen;
    let sly = -0.42 / sunLen;
    let slz = 0.7 / sunLen;
    {
      const sx1 = slx * cosZ + sly * sinZ;
      const sy1 = -slx * sinZ + sly * cosZ;
      const sy2 = sy1 * cosX - slz * sinX;
      const sz2 = sy1 * sinX + slz * cosX;
      slx = sx1 * cosY - sz2 * sinY;
      sly = sy2;
      slz = sx1 * sinY + sz2 * cosY;
    }

    const padCols = Math.ceil((radiusPx * 1.15) / cellW);
    const padRows = Math.ceil((radiusPx * 1.15) / cellH);
    const minC = Math.max(0, Math.floor(cx - padCols));
    const maxC = Math.min(cols - 1, Math.ceil(cx + padCols));
    const minR = Math.max(0, Math.floor(cy - padRows));
    const maxR = Math.min(rows - 1, Math.ceil(cy + padRows));

    const oy1 = -camZ * sinX;
    const oz1 = camZ * cosX;
    const rox = -oz1 * sinY;
    const roy = oy1;
    const roz = oz1 * cosY;

    for (let row = minR; row <= maxR; row++) {
      const py = row * cellH;
      const v = ((row - cy) * cellH) / radiusPx;
      for (let col = minC; col <= maxC; col++) {
        const px = col * cellW;
        const u = ((col - cx) * cellW) / radiusPx;
        if (u * u + v * v > 1.24) continue;

        let rdx = u * worldSpan;
        let rdy = v * worldSpan;
        let rdz = -camZ;
        const rLen = Math.hypot(rdx, rdy, rdz);
        rdx /= rLen;
        rdy /= rLen;
        rdz /= rLen;

        const dx1 = rdx * cosZ + rdy * sinZ;
        const dy1 = -rdx * sinZ + rdy * cosZ;
        const dy2 = dy1 * cosX - rdz * sinX;
        const dz2 = dy1 * sinX + rdz * cosX;
        const ldx = dx1 * cosY - dz2 * sinY;
        const ldy = dy2;
        const ldz = dx1 * sinY + dz2 * cosY;

        const b = rox * ldx + roy * ldy + roz * ldz;
        const c = rox * rox + roy * roy + roz * roz - 1.0;
        const disc = b * b - c;
        let tSphere = -1;
        if (disc >= 0) {
          const t0 = -b - Math.sqrt(disc);
          if (t0 > 0) tSphere = t0;
        }

        let tRing = -1;
        let ringRad = 0;
        let rpx = 0;
        let rpz = 0;
        if (Math.abs(ldy) > 1e-4) {
          const tr = -roy / ldy;
          if (tr > 0) {
            rpx = rox + ldx * tr;
            rpz = roz + ldz * tr;
            ringRad = Math.hypot(rpx, rpz);
            if (ringRad >= 1.3 && ringRad <= 2.34 && !(ringRad > 1.8 && ringRad < 1.94)) {
              tRing = tr;
            }
          }
        }

        if (tSphere < 0 && tRing < 0) continue;

        const hitRing = tRing > 0 && (tSphere < 0 || tRing < tSphere);
        const hitT = hitRing ? tRing : tSphere;
        tBuf[row * cols + col] = hitT;

        let lum = 0;
        let rgb: Rgb;
        let alphaBase = 0.24;

        if (!hitRing) {
          const hx = rox + ldx * tSphere;
          const hy = roy + ldy * tSphere;
          const hz = roz + ldz * tSphere;
          const phi = Math.asin(Math.max(-1, Math.min(1, hy)));
          const theta = Math.atan2(hx, hz);
          const latNorm = 1 - Math.abs(phi) / (Math.PI / 2);
          const stripe = Math.sin(phi * 12) * 0.11 + Math.cos(phi * 22) * 0.045;
          const swirl = Math.sin(theta * 3 + phi * 5) * 0.035;
          const bandT = Math.max(0, Math.min(1, latNorm * 0.92 + stripe + swirl));
          rgb = samplePaletteBand(palette.planetBands, bandT);
          const ndotl = hx * slx + hy * sly + hz * slz;
          lum = Math.max(0.08, Math.min(0.96, ndotl * 0.78 + 0.26 + stripe * 0.28));
          alphaBase = 0.28;
        } else {
          const rNorm = (ringRad - 1.3) / (2.34 - 1.3);
          rgb =
            rNorm < 0.48
              ? lerpRgb(palette.ringInner, palette.ringMid, rNorm / 0.48)
              : lerpRgb(palette.ringMid, palette.ringOuter, (rNorm - 0.48) / 0.52);

          const density =
            ringRad < 1.48
              ? 0.28 + ((ringRad - 1.3) / 0.18) * 0.3
              : ringRad < 1.8
                ? 0.62 + 0.16 * Math.sin(ringRad * 26)
                : 0.46 + 0.14 * Math.sin(ringRad * 30);

          const sb = rpx * slx + rpz * slz;
          const sc = rpx * rpx + rpz * rpz - 0.98;
          const inShadow = sb < 0 && sb * sb - sc > 0;
          lum = Math.max(0.1, Math.min(0.88, density * (inShadow ? 0.32 : 0.92)));
          alphaBase = inShadow ? 0.16 : 0.24;
        }

        let ripBoost = 0;
        if (activeRipples.length > 0) {
          const sx = px + canvasRect.left;
          const sy = py + canvasRect.top;
          for (const rp of activeRipples) {
            const dr = Math.abs(Math.hypot(sx - rp.x, sy - rp.y) - rp.radius);
            if (dr < 66) {
              ripBoost = Math.max(ripBoost, (1 - dr / 66) * rp.alpha);
            }
          }
        }

        const finalLum = Math.min(1, lum + ripBoost * 0.48);
        const ch = ramp[Math.min(ramp.length - 1, Math.floor(finalLum * (ramp.length - 1)))];
        if (ch === " ") continue;

        const colOut = ripBoost > 0.04 ? lerpRgb(rgb, palette.rippleHot, ripBoost * 0.68) : rgb;
        const alpha = Math.min(1, alphaBase + finalLum * (1 - alphaBase));
        cacheCtx.fillStyle = `rgba(${colOut[0]}, ${colOut[1]}, ${colOut[2]}, ${alpha.toFixed(2)})`;
        cacheCtx.fillText(ch, px, py);
      }
    }
  }

  function drawOrbitingMoons() {
    const { cx, cy, worldSpan, radiusPx, camZ } = getLayout();
    const { yaw, pitch, roll } = getAngles();
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosX = Math.cos(pitch);
    const sinX = Math.sin(pitch);
    const cosZ = Math.cos(roll);
    const sinZ = Math.sin(roll);

    ctx!.textAlign = "center";
    ctx!.textBaseline = "middle";

    for (const m of moons) {
      const ang = moonTime * m.speed + m.phase;
      // Local 3D orbital coordinates (inclined orbit around Saturn)
      const lx0 = m.orbR * Math.cos(ang);
      const lz0 = m.orbR * Math.sin(ang);
      const ly0 = Math.sin(ang) * m.orbR * Math.sin(m.incl);

      // Forward 3D transform R = Rz(roll) * Rx(pitch) * Ry(yaw)
      const x1 = lx0 * cosY + lz0 * sinY;
      const z1 = -lx0 * sinY + lz0 * cosY;
      const y2 = ly0 * cosX + z1 * sinX;
      const z2 = -ly0 * sinX + z1 * cosX;
      const vx = x1 * cosZ - y2 * sinZ;
      const vy = x1 * sinZ + y2 * cosZ;
      const vz = z2;

      if (camZ - vz <= 0.4) continue;
      const projScale = camZ / (camZ - vz);
      const u = (vx * projScale) / worldSpan;
      const v = (vy * projScale) / worldSpan;
      const sx = cx * cellW + u * radiusPx;
      const sy = cy * cellH + v * radiusPx;

      const col = Math.floor(sx / cellW);
      const row = Math.floor(sy / cellH);
      const moonT = Math.hypot(vx, vy, camZ - vz);

      // Exact 3D occlusion check: hide moon cleanly when it passes behind Saturn or its rings!
      if (col >= 0 && col < cols && row >= 0 && row < rows) {
        if (moonT > tBuf[row * cols + col] + 0.08) continue;
      }

      // Soft glowing halo + crisp ASCII moon glyph scaled subtly by 3D depth
      const depthScale = Math.max(0.75, Math.min(1.45, projScale));
      const moonCol = m.big ? palette.rippleHot : palette.ripple;
      const glowR = (m.big ? 16 : 11) * depthScale;
      const g = ctx!.createRadialGradient(sx, sy, 0, sx, sy, glowR);
      g.addColorStop(0, `rgba(${moonCol[0]}, ${moonCol[1]}, ${moonCol[2]}, 0.72)`);
      g.addColorStop(0.45, `rgba(${moonCol[0]}, ${moonCol[1]}, ${moonCol[2]}, 0.22)`);
      g.addColorStop(1, `rgba(${moonCol[0]}, ${moonCol[1]}, ${moonCol[2]}, 0)`);
      ctx!.fillStyle = g;
      ctx!.beginPath();
      ctx!.arc(sx, sy, glowR, 0, Math.PI * 2);
      ctx!.fill();

      ctx!.font = `700 ${Math.round((m.big ? 14 : 11) * depthScale)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx!.fillStyle = "#ffffff";
      ctx!.fillText(m.glyph, sx, sy);
    }

    ctx!.textAlign = "start";
    ctx!.textBaseline = "top";
  }

  function renderFrame(dt: number) {
    if (!paused) {
      moonTime += dt;
    }

    const activeRipples = cosmos.getRipples();
    const dx = targetMx - mx;
    const dy = targetMy - my;
    const moving = !paused && (Math.abs(dx) > 0.0005 || Math.abs(dy) > 0.0005);

    if (moving) {
      mx += dx * Math.min(1, dt * 6.5 || 0.12);
      my += dy * Math.min(1, dt * 6.5 || 0.12);
      needsSaturnRedraw = true;
    } else if (!paused && (mx !== targetMx || my !== targetMy)) {
      mx = targetMx;
      my = targetMy;
      needsSaturnRedraw = true;
    }

    if (needsSaturnRedraw || activeRipples.length > 0) {
      redrawSaturnCache(activeRipples);
      needsSaturnRedraw = activeRipples.length > 0;
    }

    // Blit rock-solid zero-twitch Saturn cache, then draw smoothly orbiting 3D occluded moons!
    ctx!.clearRect(0, 0, width, height);
    ctx!.drawImage(cacheCanvas, 0, 0, width, height);
    drawOrbitingMoons();
  }

  let last = performance.now();
  function loop(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    renderFrame(dt);
    rafId = requestAnimationFrame(loop);
  }

  function onPointerMove(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    if (isDragging) {
      dragYaw += (e.clientX - dragLastX) * 0.008;
      dragPitch += (e.clientY - dragLastY) * 0.008;
      dragLastX = e.clientX;
      dragLastY = e.clientY;
      needsSaturnRedraw = true;
      return;
    }
    targetMx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    targetMy = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    needsSaturnRedraw = true;
  }

  function onPointerDown(e: PointerEvent) {
    const target = e.target as HTMLElement | null;
    if (target?.closest("button, a, input, textarea, [role='dialog']")) return;
    const rect = canvas.getBoundingClientRect();
    if (e.clientY >= rect.top && e.clientY <= rect.bottom) {
      isDragging = true;
      dragLastX = e.clientX;
      dragLastY = e.clientY;
    }
  }

  function onPointerUp() {
    isDragging = false;
  }

  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("pointerdown", onPointerDown, { passive: true });
  window.addEventListener("pointerup", onPointerUp, { passive: true });
  window.addEventListener("resize", resize);
  resize();
  rafId = requestAnimationFrame(loop);

  return {
    setPaused(p) {
      paused = p;
    },
    setPalette(id) {
      palette = ORBITAL_PALETTES[id];
      needsSaturnRedraw = true;
      renderFrame(0);
    },
    destroy() {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("resize", resize);
    },
  };
}

// =========================================================================
// 4. ONE-SHOT TOP-TO-BOTTOM SCANNER WAVE PORTRAIT (ASCII -> PHOTO ONCE)
// =========================================================================
export function createOneShotWavePortrait(
  canvas: HTMLCanvasElement,
  imgSrc: string,
  initialPalette: PaletteId,
  initialPaused: boolean,
  onComplete?: () => void
): PortraitController {
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return { setPaused: () => {}, setPalette: () => {}, destroy: () => {} };
  }

  const ramp = " .:-=+*#%@";
  let palette = ORBITAL_PALETTES[initialPalette];
  const bgColor = "#07090d";

  const img = new Image();
  img.crossOrigin = "anonymous";

  let pixelGrid: {
    data: Uint8ClampedArray;
    w: number;
    h: number;
    sx: number;
    sy: number;
    sw: number;
    sh: number;
  } | null = null;
  let cols = 76;
  let rows = 92;
  let paused = initialPaused;
  let rafId = 0;
  let cycleTime = 0;
  let scanTriggered = false;
  let scanCompleted = false;
  let destroyed = false;

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function computeGrid() {
    if (destroyed || !img.complete || img.naturalWidth === 0) return;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(220, rect.width);
    const h = Math.max(280, rect.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);

    cols = Math.max(66, Math.floor(w / 4.4));
    rows = Math.max(52, Math.floor(((h / w) * cols) / 1.65 * 1.05));

    const off = document.createElement("canvas");
    off.width = cols;
    off.height = rows;
    const octx = off.getContext("2d", { willReadFrequently: true });
    if (!octx) return;

    const imgAspect = img.naturalWidth / img.naturalHeight;
    const targetAspect = w / h;
    let sx = 0;
    let sy = 0;
    let sw = img.naturalWidth;
    let sh = img.naturalHeight;
    if (imgAspect > targetAspect) {
      sw = img.naturalHeight * targetAspect;
      sx = (img.naturalWidth - sw) / 2;
    } else {
      sh = img.naturalWidth / targetAspect;
      sy = Math.max(0, (img.naturalHeight - sh) * 0.12);
    }
    octx.drawImage(img, sx, sy, sw, sh, 0, 0, cols, rows);
    pixelGrid = { data: octx.getImageData(0, 0, cols, rows).data, w, h, sx, sy, sw, sh };
    draw(0);
  }

  function drawAsciiLayer(w: number, h: number, data: Uint8ClampedArray, scanY: number, showWave: boolean) {
    ctx!.fillStyle = bgColor;
    ctx!.fillRect(0, 0, w, h);

    const cellW = w / cols;
    const cellH = h / rows;
    ctx!.font = `700 ${Math.max(6.5, Math.floor(cellH * 1.04))}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx!.textBaseline = "top";

    const p1 = palette.portraitPrimary;
    const p2 = palette.portraitScan;

    for (let y = 0; y < rows; y++) {
      const py = y * cellH;
      const waveDist = showWave ? Math.abs(py - scanY) : 9999;
      const nearWave = waveDist < 26;

      for (let x = 0; x < cols; x++) {
        const i = (y * cols + x) * 4;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];

        let lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        lum = Math.min(1, Math.max(0.06, Math.pow(lum, 0.72) * 1.08));

        const charIndex = Math.min(ramp.length - 1, Math.floor(lum * (ramp.length - 1)));
        const ch = ramp[charIndex];
        if (ch === " ") continue;

        const px = x * cellW;
        if (nearWave) {
          const k = 1 - waveDist / 26;
          const c = lerpRgb(p1, p2, k);
          ctx!.fillStyle = `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${Math.min(1, 0.45 + lum * 0.6 + k * 0.4).toFixed(2)})`;
        } else {
          ctx!.fillStyle = `rgba(${p1[0]}, ${p1[1]}, ${p1[2]}, ${Math.min(1, 0.22 + lum * 0.82).toFixed(2)})`;
        }
        ctx!.fillText(ch, px, py);
      }
    }
  }

  function draw(dt: number) {
    if (!pixelGrid) return;
    if (!paused) cycleTime += dt;
    const { data, w, h, sx, sy, sw, sh } = pixelGrid;
    const waveCol = palette.portraitScan;

    if (scanCompleted || prefersReduced) {
      if (!scanCompleted) {
        scanCompleted = true;
        onComplete?.();
      }
      ctx!.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
      return;
    }

    if (!scanTriggered) {
      drawAsciiLayer(w, h, data, -999, false);
      return;
    }

    const holdStart = 0.45;
    const sweepDur = 2.0;

    if (cycleTime < holdStart) {
      drawAsciiLayer(w, h, data, -999, false);
      return;
    }

    const p = Math.min(1, (cycleTime - holdStart) / sweepDur);
    const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    const scanY = eased * h;

    if (p >= 1) {
      scanCompleted = true;
      ctx!.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
      onComplete?.();
      return;
    }

    drawAsciiLayer(w, h, data, scanY, true);

    if (scanY > 0.5) {
      ctx!.save();
      ctx!.beginPath();
      ctx!.rect(0, 0, w, scanY);
      ctx!.clip();
      ctx!.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
      ctx!.restore();
    }

    const grad = ctx!.createLinearGradient(0, scanY - 24, 0, scanY + 24);
    grad.addColorStop(0, `rgba(${waveCol.join(",")}, 0)`);
    grad.addColorStop(0.45, `rgba(${waveCol.join(",")}, 0.36)`);
    grad.addColorStop(0.5, "rgba(255, 255, 255, 0.95)");
    grad.addColorStop(0.55, `rgba(${waveCol.join(",")}, 0.42)`);
    grad.addColorStop(1, `rgba(${waveCol.join(",")}, 0)`);
    ctx!.fillStyle = grad;
    ctx!.fillRect(0, scanY - 24, w, 48);

    ctx!.fillStyle = `rgba(${waveCol.join(",")}, 0.95)`;
    ctx!.fillRect(0, scanY - 1, w, 2.2);
  }

  let last = performance.now();
  function loop(now: number) {
    if (destroyed) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (scanTriggered && !scanCompleted) {
      draw(dt);
    }
    rafId = requestAnimationFrame(loop);
  }

  let io: IntersectionObserver | null = null;
  if ("IntersectionObserver" in window) {
    io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          scanTriggered = true;
          cycleTime = 0;
          io?.disconnect();
        }
      },
      { threshold: 0.3 }
    );
    io.observe(canvas);
  } else {
    scanTriggered = true;
  }

  function onResize() {
    computeGrid();
  }

  img.onload = () => {
    if (destroyed) return;
    computeGrid();
    rafId = requestAnimationFrame(loop);
  };
  img.src = imgSrc;
  window.addEventListener("resize", onResize);

  return {
    setPaused(p) {
      paused = p;
    },
    setPalette(id) {
      palette = ORBITAL_PALETTES[id];
      if (!scanCompleted) draw(0);
    },
    destroy() {
      destroyed = true;
      cancelAnimationFrame(rafId);
      io?.disconnect();
      window.removeEventListener("resize", onResize);
    },
  };
}
