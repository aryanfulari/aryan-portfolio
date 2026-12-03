"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { PORTFOLIO_DATA, type SocialLink } from "@/lib/portfolio-data";
import {
  createAsciiIntroCanvas,
  createCosmosField,
  createOneShotWavePortrait,
  createOrbitalSaturnScene,
  type CosmosController,
  type IntroController,
  type PaletteId,
  type PortraitController,
  type SaturnController,
} from "@/lib/orbital-engine";

function SocialIcon({ label }: { label: SocialLink["label"] }) {
  if (label === "GitHub") {
    return (
      <svg className="social-chip__icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.56-.29-5.25-1.28-5.25-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.05 11.05 0 0 1 5.79 0c2.21-1.49 3.18-1.18 3.18-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.43-2.69 5.41-5.26 5.69.41.36.78 1.07.78 2.16 0 1.56-.01 2.82-.01 3.2 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
      </svg>
    );
  }
  if (label === "LinkedIn") {
    return (
      <svg className="social-chip__icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.36V9h3.41v1.56h.05c.47-.9 1.63-1.85 3.36-1.85 3.6 0 4.27 2.37 4.27 5.45v6.29ZM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.72v20.56C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.72V1.72C24 .77 23.2 0 22.22 0Z" />
      </svg>
    );
  }
  return (
    <svg className="social-chip__icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

interface ViewTransitionLike {
  ready: Promise<void>;
  finished: Promise<void>;
}

type StartViewTransitionFn = (updateCallback: () => void) => ViewTransitionLike;

const PALETTE_SWATCHES: Array<{ id: PaletteId; label: string; gradient: string }> = [
  { id: "amber", label: "Solar Amber theme", gradient: "linear-gradient(135deg,#ffb000 50%,#6ee7f9 50%)" },
  { id: "nebula", label: "JWST Nebula theme", gradient: "linear-gradient(135deg,#ff5e99 50%,#c084fc 50%)" },
  { id: "emerald", label: "Voyager Emerald theme", gradient: "linear-gradient(135deg,#34d399 50%,#bef264 50%)" },
];

export default function OrbitalPortfolio() {
  const cosmosCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const saturnCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const portraitCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const introCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeWaveRef = useRef<HTMLDivElement | null>(null);

  const cosmosCtrlRef = useRef<CosmosController | null>(null);
  const saturnCtrlRef = useRef<SaturnController | null>(null);
  const portraitCtrlRef = useRef<PortraitController | null>(null);
  const introCtrlRef = useRef<IntroController | null>(null);
  const introTimersRef = useRef<number[]>([]);
  const themeTransitionIdRef = useRef(0);

  const [palette, setPalette] = useState<PaletteId>("amber");
  const [fxPaused, setFxPaused] = useState(false);
  const [istClock, setIstClock] = useState("IST --:--:--");
  const [portraitCaption, setPortraitCaption] = useState("DECODING OPTICAL FEED...");

  // Intro state
  const [introVisible, setIntroVisible] = useState(true);
  const [introCaption, setIntroCaption] = useState("HELLO · ENGLISH");
  const [introLog, setIntroLog] = useState("[00.10] Uplink initialized...");
  const [introProgress, setIntroProgress] = useState(0);

  // Real contact form state (posts to /api/contact)
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [details, setDetails] = useState("");
  const [formStatus, setFormStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  const clearIntroTimers = useCallback(() => {
    introTimersRef.current.forEach((id) => window.clearTimeout(id));
    introTimersRef.current = [];
  }, []);

  const closeIntro = useCallback(() => {
    clearIntroTimers();
    introCtrlRef.current?.stop();
    setIntroVisible(false);
  }, [clearIntroTimers]);

  const runIntro = useCallback(async () => {
    clearIntroTimers();
    setIntroVisible(true);
    setIntroProgress(0);

    if (document.fonts?.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise<void>((resolve) => window.setTimeout(resolve, 250)),
      ]);
    }

    const introEngine = introCtrlRef.current;
    if (!introEngine) return;
    introEngine.start();

    const bodyStyle = getComputedStyle(document.body);
    const latinFont = bodyStyle.getPropertyValue("--font-space-grotesk").trim() || "system-ui, sans-serif";
    const devFont = bodyStyle.getPropertyValue("--font-devanagari").trim() || "sans-serif";
    const knFont = bodyStyle.getPropertyValue("--font-kannada").trim() || "sans-serif";

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      introEngine.setScene("ARYAN FULARI", latinFont, true);
      setIntroCaption("HELLO · नमस्ते · BONJOUR · ನಮಸ್ಕಾರಗಳು");
      setIntroLog("[00.70] Entering station...");
      setIntroProgress(100);
      introTimersRef.current.push(window.setTimeout(closeIntro, 700));
      return;
    }

    const seq = [
      { t: 0, text: "Hello", font: latinFont, cap: "HELLO · ENGLISH", log: "[00.10] Uplink initialized...", p: 20, emp: false },
      { t: 310, text: "नमस्ते", font: devFont, cap: "नमस्ते · HINDI / MARATHI", log: "[00.40] Pune station locked · 18.52°N 73.85°E", p: 42, emp: false },
      { t: 620, text: "Bonjour", font: latinFont, cap: "BONJOUR · FRANÇAIS", log: "[00.70] Rendering orbital telemetry...", p: 64, emp: false },
      { t: 930, text: "ನಮಸ್ಕಾರಗಳು", font: knFont, cap: "ನಮಸ್ಕಾರಗಳು · KANNADA", log: "[01.00] Mounting portfolio payloads...", p: 84, emp: false },
      { t: 1280, text: "ARYAN FULARI", font: latinFont, cap: "SIGNAL LOCKED · ARYAN FULARI", log: "[01.40] Entering station...", p: 100, emp: true },
    ];

    seq.forEach((step) => {
      introTimersRef.current.push(
        window.setTimeout(() => {
          introEngine.setScene(step.text, step.font, step.emp);
          setIntroCaption(step.cap);
          setIntroLog(step.log);
          setIntroProgress(step.p);
        }, step.t)
      );
    });

    introTimersRef.current.push(window.setTimeout(closeIntro, 1880));
  }, [clearIntroTimers, closeIntro]);

  // Live IST mission clock
  useEffect(() => {
    const updateClock = () => {
      const ist = new Date().toLocaleTimeString("en-IN", {
        timeZone: "Asia/Kolkata",
        hour12: false,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
      setIstClock(`IST ${ist}`);
    };
    const raf = window.requestAnimationFrame(updateClock);
    const timer = window.setInterval(updateClock, 1000);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearInterval(timer);
    };
  }, []);

  // Initialize canvas engines once on mount with clean teardown
  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const savedPalette = window.localStorage.getItem("orbital-palette") as PaletteId | null;
    const startPalette: PaletteId =
      savedPalette === "amber" || savedPalette === "nebula" || savedPalette === "emerald"
        ? savedPalette
        : "amber";

    document.documentElement.setAttribute("data-palette", startPalette);

    const cosmosEl = cosmosCanvasRef.current;
    const saturnEl = saturnCanvasRef.current;
    const portraitEl = portraitCanvasRef.current;
    const introEl = introCanvasRef.current;
    if (!cosmosEl || !saturnEl || !portraitEl || !introEl) return;

    const cosmos = createCosmosField(cosmosEl, startPalette, prefersReduced);
    const saturn = createOrbitalSaturnScene(saturnEl, cosmos, startPalette, prefersReduced);
    const portrait = createOneShotWavePortrait(portraitEl, "/headshot.jpg", startPalette, prefersReduced, () => {
      setPortraitCaption("OPTICAL FEED LOCKED");
    });
    const intro = createAsciiIntroCanvas(introEl, startPalette);

    cosmosCtrlRef.current = cosmos;
    saturnCtrlRef.current = saturn;
    portraitCtrlRef.current = portrait;
    introCtrlRef.current = intro;

    const initRaf = window.requestAnimationFrame(() => {
      if (startPalette !== "amber") setPalette(startPalette);
      if (prefersReduced) setFxPaused(true);
      void runIntro();
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeIntro();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.cancelAnimationFrame(initRaf);
      window.removeEventListener("keydown", onKeyDown);
      clearIntroTimers();
      cosmos.destroy();
      saturn.destroy();
      portrait.destroy();
      intro.destroy();
      cosmosCtrlRef.current = null;
      saturnCtrlRef.current = null;
      portraitCtrlRef.current = null;
      introCtrlRef.current = null;
    };
  }, [clearIntroTimers, closeIntro, runIntro]);

  const handlePaletteChange = (
    id: PaletteId,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    if (id === palette) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const applyPalette = () => {
      document.documentElement.setAttribute("data-palette", id);
      window.localStorage.setItem("orbital-palette", id);
      cosmosCtrlRef.current?.setPalette(id);
      saturnCtrlRef.current?.setPalette(id);
      portraitCtrlRef.current?.setPalette(id);
      introCtrlRef.current?.setPalette(id);
      flushSync(() => {
        setPalette(id);
      });
    };

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const startViewTransition = (
      document as Document & { startViewTransition?: StartViewTransitionFn }
    ).startViewTransition?.bind(document);

    if (prefersReduced || !startViewTransition) {
      applyPalette();
      if (!prefersReduced) {
        cosmosCtrlRef.current?.triggerThemeWave(x, y, endRadius);
      }
      return;
    }

    const transitionId = ++themeTransitionIdRef.current;
    const root = document.documentElement;
    root.classList.add("is-theme-rippling");

    const transition = startViewTransition(() => {
      applyPalette();
    });

    transition.ready
      .then(() => {
        if (transitionId !== themeTransitionIdRef.current) return;

        // Expand the new theme across the entire page as a circular wave from the clicked icon
        root.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 860,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            pseudoElement: "::view-transition-new(root)",
          }
        );

        // Luminous wavefront riding just inside the expanding boundary
        const waveEl = themeWaveRef.current;
        if (waveEl) {
          waveEl.style.left = `${x}px`;
          waveEl.style.top = `${y}px`;
          waveEl.style.width = `${endRadius * 2}px`;
          waveEl.style.height = `${endRadius * 2}px`;
          waveEl.getAnimations().forEach((anim) => anim.cancel());
          waveEl.animate(
            [
              { transform: "translate(-50%, -50%) scale(0.002)", opacity: 0.95 },
              { transform: "translate(-50%, -50%) scale(0.55)", opacity: 0.7, offset: 0.45 },
              { transform: "translate(-50%, -50%) scale(1)", opacity: 0 },
            ],
            {
              duration: 860,
              easing: "cubic-bezier(0.22, 1, 0.36, 1)",
              fill: "none",
            }
          );
        }

        // Synced ASCII starfield shimmer wave on desktop (disabled automatically on mobile touch)
        cosmosCtrlRef.current?.triggerThemeWave(x, y, endRadius);
      })
      .catch(() => {
        // Safely ignore AbortError if another theme swatch is clicked mid-wave
      });

    transition.finished.finally(() => {
      if (transitionId === themeTransitionIdRef.current) {
        root.classList.remove("is-theme-rippling");
      }
    });
  };

  const handleToggleFx = () => {
    const next = !fxPaused;
    setFxPaused(next);
    cosmosCtrlRef.current?.setPaused(next);
    saturnCtrlRef.current?.setPaused(next);
    portraitCtrlRef.current?.setPaused(next);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormStatus("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, details }),
      });
      if (!res.ok) throw new Error("Failed to transmit");
      setFormStatus("sent");
      setFullName("");
      setEmail("");
      setDetails("");
    } catch {
      setFormStatus("error");
    }
  };

  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Full-page fixed deep-space ASCII cosmos (galaxies, distant planets & gentle 2.6s ripples) */}
      <canvas ref={cosmosCanvasRef} className="cosmos-bg" aria-hidden="true" />

      {/* Luminous wavefront edge synchronized with circular theme-switch ripple */}
      <div ref={themeWaveRef} className="theme-wave-ring" aria-hidden="true" />

      {/* Sub-2s Centered Wide ASCII Intro */}
      <div
        className={`intro-overlay${introVisible ? "" : " is-hidden"}`}
        role="dialog"
        aria-label="Orbital ASCII multilingual greeting intro"
        aria-modal={introVisible}
        aria-hidden={!introVisible}
      >
        <div className="intro-box">
          <div className="intro-kicker">
            <span>{"DSN-PUNE // UPLINK 01"}</span>
            <span>ARYANFULARI.ME · 18.5204°N 73.8567°E</span>
          </div>

          <div className="intro-stage">
            <canvas
              ref={introCanvasRef}
              aria-label="Animated ASCII greetings Hello, Namaste, Bonjour, Namaskaragalu and Aryan Fulari"
            />
          </div>

          <div className="intro-footer">
            <div className="intro-meta-row">
              <span className="intro-caption" aria-live="polite">
                {introCaption}
              </span>
              <span>{introLog}</span>
            </div>
            <div className="intro-bar" aria-hidden="true">
              <div className="intro-bar__fill" style={{ width: `${introProgress}%` }} />
            </div>
            <div className="intro-actions">
              <span className="intro-tip">Click inside the window to pulse ASCII waves</span>
              <button type="button" className="intro-skip" onClick={closeIntro}>
                Enter Station [Esc]
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Telemetry Top Bar */}
      <header className="hud-header">
        <div className="hud-header__inner">
          <a href="#top" className="hud-brand">
            <span className="hud-brand__mark" aria-hidden="true">
              {PORTFOLIO_DATA.initials}
            </span>
            <span>{"ARYAN FULARI // DSN-01"}</span>
          </a>

          <nav className="hud-nav" aria-label="Primary">
            <ul>
              <li><a href="#about">About</a></li>
              <li><a href="#achievements">Telemetry</a></li>
              <li><a href="#projects">Missions</a></li>
              <li><a href="#education">Trajectory</a></li>
              <li><a href="#skills">Systems</a></li>
              <li><a href="#contact">Transmit</a></li>
            </ul>
          </nav>

          <div className="hud-right">
            <div className="hud-swatches" role="group" aria-label="Color theme switcher">
              <span className="hud-swatches__label">Theme</span>
              {PALETTE_SWATCHES.map((sw) => (
                <button
                  key={sw.id}
                  type="button"
                  className="hud-swatch-btn"
                  aria-label={sw.label}
                  aria-pressed={palette === sw.id}
                  style={{ background: sw.gradient }}
                  onClick={(e) => handlePaletteChange(sw.id, e)}
                />
              ))}
            </div>
            <div className="hud-telemetry">
              <span className="hud-live-dot" aria-hidden="true" />
              <span>{istClock}</span>
            </div>
          </div>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="orbital-main">
        {/* HERO WITH ZERO-TWITCH RAY-TRACED 3D SATURN */}
        <section id="top" className="hero">
          <canvas ref={saturnCanvasRef} className="hero-canvas" aria-hidden="true" />
          <div className="hero-vignette" aria-hidden="true" />
          <div className="hero-content">
            <div className="hero-col">
              <div className="tele-tag">
                <span>◈</span>
                <span>{PORTFOLIO_DATA.badge}</span>
              </div>
              <h1>
                Aryan<span>Fulari.</span>
              </h1>
              <p className="hero-sub">{PORTFOLIO_DATA.heroSubtitle}</p>
              <div className="hero-cta-row">
                <a href="#projects" className="btn btn--primary">
                  Inspect Missions →
                </a>
                <a href="/resume.pdf" download className="btn btn--ghost">
                  Download Resume.pdf
                </a>
                <a href="#contact" className="btn btn--ghost">
                  Open Comms
                </a>
              </div>
              <div className="hero-coords">
                <div>
                  <div className="coord-cell__k">Ground Station</div>
                  <div className="coord-cell__v">18.52°N 73.85°E</div>
                </div>
                <div>
                  <div className="coord-cell__k">Space Olympiad</div>
                  <div className="coord-cell__v">INTL RANK #11</div>
                </div>
                <div>
                  <div className="coord-cell__k">Status</div>
                  <div className="coord-cell__v">OPEN TO BUILD</div>
                </div>
              </div>
            </div>
          </div>
          <div className="hero-hint" aria-hidden="true">
            Move pointer to steer Saturn · Click any empty space across the page to ripple
          </div>
        </section>

        {/* ABOUT + ONE-SHOT ASCII -> PHOTO WAVE PORTRAIT */}
        <section id="about" className="orbital-container section-divider">
          <div className="sec-head">
            <div>
              <div className="sec-num">{"// 01 · CREW PROFILE"}</div>
              <h2 className="sec-title">About Me</h2>
            </div>
            <p className="sec-desc">
              Second-year B.Tech IT student building AI/ML pipelines, full-stack systems, and exploring astronomy &amp; rockets.
            </p>
          </div>

          <div className="about-grid">
            <div className="portrait-frame">
              <div className="portrait-canvas-wrap">
                <canvas
                  ref={portraitCanvasRef}
                  role="img"
                  aria-label="Portrait of Aryan Fulari"
                />
              </div>
              <div className="portrait-bar">
                <span>{portraitCaption}</span>
                <span className="portrait-name">ARYAN FULARI</span>
              </div>
            </div>

            <div className="about-right">
              <div className="about-copy-group">
                <p className="bio-copy">{PORTFOLIO_DATA.bio}</p>
                <p className="bio-copy bio-copy--cta">
                  Got something intriguing to collaborate on?{" "}
                  <a href="#contact" className="bio-link">
                    Transmit a signal directly
                  </a>
                  .
                </p>
              </div>

              <div className="about-bottom">
                <div className="stat-strip">
                  {PORTFOLIO_DATA.coreStats.map((s) => (
                    <div key={s.label} className="stat-box">
                      <div className="stat-box__val">{s.value}</div>
                      <div className="stat-box__lbl">{s.label}</div>
                    </div>
                  ))}
                </div>

                <div className="social-row">
                  {PORTFOLIO_DATA.socials.map((s) => (
                    <a
                      key={s.label}
                      className="social-chip"
                      href={s.href}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span className="social-chip__left">
                        <SocialIcon label={s.label} />
                        <span className="social-chip__meta">
                          <strong>{s.label}</strong>
                          <span>{s.handle}</span>
                        </span>
                      </span>
                      <span className="social-chip__arrow" aria-hidden="true">
                        ↗
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ACHIEVEMENTS & LEADERSHIP (ABOVE SHIPPED MISSIONS) */}
        <section id="achievements" className="orbital-container section-divider">
          <div className="sec-head">
            <div>
              <div className="sec-num">{"// 02 · FLIGHT TELEMETRY"}</div>
              <h2 className="sec-title">Achievements &amp; Leadership</h2>
            </div>
            <p className="sec-desc">
              Hackathon results, campus leadership, referrals, and open-source impact.
            </p>
          </div>

          <div className="ach-stats">
            {PORTFOLIO_DATA.achievementStats.map((s) =>
              s.href ? (
                <a
                  key={s.label}
                  className="ach-card"
                  href={s.href}
                  {...(s.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                >
                  <div className="ach-card__val">{s.value}</div>
                  <div className="ach-card__lbl">{s.label}</div>
                </a>
              ) : (
                <div key={s.label} className="ach-card">
                  <div className="ach-card__val">{s.value}</div>
                  <div className="ach-card__lbl">{s.label}</div>
                </div>
              )
            )}
          </div>

          <div className="roles-list">
            {PORTFOLIO_DATA.roles.map((r, i) => (
              <div key={r.title} className="role-row">
                <span className="role-idx">[{String(i + 1).padStart(2, "0")}]</span>
                <h3 className="role-title">{r.title}</h3>
                <p className="role-desc">{r.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* SHIPPED MISSIONS */}
        <section id="projects" className="orbital-container section-divider">
          <div className="sec-head">
            <div>
              <div className="sec-num">{"// 03 · ACTIVE PAYLOADS"}</div>
              <h2 className="sec-title">Shipped Missions</h2>
            </div>
            <p className="sec-desc">
              Hackathon finalists, AI codebase memory, and on-chain multi-agent verification.
            </p>
          </div>

          <div className="projects-grid">
            {PORTFOLIO_DATA.projects.map((p) => (
              <article key={p.title} className="mission-card">
                <div>
                  <div className="mission-code">{p.code}</div>
                  <h3>{p.title}</h3>
                  <div className="mission-event">{p.event}</div>
                  <p className="mission-desc">{p.description}</p>
                  <div className="tag-row">
                    {p.stack.map((t) => (
                      <span key={t} className="tag">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="mission-links">
                  <a href={p.href} target="_blank" rel="noopener noreferrer">
                    View GitHub Repo →
                  </a>
                  {p.certificate && (
                    <a href={p.certificate} target="_blank" rel="noopener noreferrer">
                      Certificate PDF ↗
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* EDUCATION */}
        <section id="education" className="orbital-container section-divider">
          <div className="sec-head">
            <div>
              <div className="sec-num">{"// 04 · ACADEMIC TRAJECTORY"}</div>
              <h2 className="sec-title">Education</h2>
            </div>
            <p className="sec-desc">
              From ICSE distinction and Space Olympiad Rank 11 to B.Tech IT at AISSMS IOIT.
            </p>
          </div>

          <div className="edu-grid">
            {PORTFOLIO_DATA.education.map((e) => (
              <article key={e.institution} className="edu-card">
                <span className="edu-card__grade">{e.grade}</span>
                <h3>{e.institution}</h3>
                <p className="edu-card__deg">
                  {e.degree}
                  {e.years ? ` · ${e.years}` : ""}
                </p>
                <ul>
                  {e.achievements.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        {/* SKILLS */}
        <section id="skills" className="orbital-container section-divider">
          <div className="sec-head">
            <div>
              <div className="sec-num">{"// 05 · ONBOARD SUBSYSTEMS"}</div>
              <h2 className="sec-title">Tech Stack</h2>
            </div>
            <p className="sec-desc">
              Languages, frameworks, infrastructure, and AI/ML tooling currently deployed.
            </p>
          </div>

          <div className="skills-grid">
            {PORTFOLIO_DATA.skillCategories.map((g) => (
              <div key={g.category} className="skill-panel">
                <h3>{g.category}</h3>
                <div className="skill-pills">
                  {g.skills.map((s) => (
                    <span key={s} className="skill-pill">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* CONTACT TRANSMITTER (REAL /api/contact RESEND ENDPOINT) */}
        <section id="contact" className="orbital-container section-divider">
          <div className="sec-head">
            <div>
              <div className="sec-num">{"// 06 · DIRECT UPLINK"}</div>
              <h2 className="sec-title">Let&apos;s Build Something</h2>
            </div>
            <p className="sec-desc">
              Have a project, hackathon, or research idea? Send a transmission.
            </p>
          </div>

          <div className="contact-grid">
            <div>
              <p className="bio-copy">
                Direct channel:{" "}
                <a href={`mailto:${PORTFOLIO_DATA.email}`} className="bio-link">
                  {PORTFOLIO_DATA.email}
                </a>
                <br />
                Station: {PORTFOLIO_DATA.location} ({PORTFOLIO_DATA.coordinates})
              </p>
              <pre className="signal-box" aria-hidden="true">{`   ▲  SIGNAL ROUTING: PUNE -> ORBIT
  / \\  LATENCY: 12ms
 | A | ENCRYPTION: TLS 1.3
 | F | RECIPIENT: aryanfulari@gmail.com
 /|||\\ STATUS: LISTENING...`}</pre>
            </div>

            <form onSubmit={handleSubmit} className="tx-form">
              <div className="field">
                <label htmlFor="tx-name">Operator Name</label>
                <input
                  id="tx-name"
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  placeholder="Jane Doe"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="tx-email">Return Frequency (Email)</label>
                <input
                  id="tx-email"
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="jane@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="tx-msg">Transmission Payload</label>
                <textarea
                  id="tx-msg"
                  name="details"
                  placeholder="Tell me what we're building..."
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  required
                />
              </div>
              <button
                type="submit"
                disabled={formStatus === "sending"}
                className="btn btn--primary btn--full"
              >
                {formStatus === "sending"
                  ? "Transmitting..."
                  : formStatus === "sent"
                    ? "Signal Received ✓"
                    : "Transmit Signal →"}
              </button>
              <div className="form-status" aria-live="polite">
                {formStatus === "sent" && "Message delivered — I'll get back to you soon."}
                {formStatus === "error" && (
                  <span className="form-status--err">
                    Transmission failed — please try again or email aryanfulari@gmail.com.
                  </span>
                )}
              </div>
            </form>
          </div>
        </section>
      </main>

      <footer className="orbital-footer">
        <div className="orbital-footer__inner">
          <span>ARYAN FULARI · PUNE, IN · ARYANFULARI.ME</span>
          <div className="orbital-footer__controls">
            <button type="button" className="footer-ctrl" onClick={() => void runIntro()}>
              ↻ Replay Intro
            </button>
            <button type="button" className="footer-ctrl" onClick={handleToggleFx}>
              {fxPaused ? "▶ Play FX" : "⏸ Pause FX"}
            </button>
          </div>
        </div>
      </footer>
    </>
  );
}
