export interface HomeHooks {
  onPlay: () => void;
  onMissions: () => void;
  onSettings: () => void;
}

interface BubbleSpec {
  id: string;
  label: string;
  initialDelayMs: number;
  yOffsetPx: number;
}

type BubblePhase = "waiting" | "flying" | "burst" | "fizzle";

interface BubbleState extends BubbleSpec {
  phase: BubblePhase;
  phaseElapsedMs: number;
  el: HTMLButtonElement;
}

const BUBBLE_SPECS: BubbleSpec[] = [
  { id: "otp", label: "Share OTP", initialDelayMs: 0, yOffsetPx: -95 },
  { id: "kyc", label: "KYC expired!", initialDelayMs: 1300, yOffsetPx: 0 },
  { id: "scan", label: "Scan to win", initialDelayMs: 2600, yOffsetPx: 95 },
];

// Coordinates in home_wide.png (1092 x 756) pixels.
const IMG_W = 1092;
const IMG_H = 756;
const SLICE_X = 100;
const SLICE_W = 960; // x: 100 to 1060

const LAPTOP_X = 795;
const LAPTOP_Y = 430;
const SHIELD_HIT_X = 625;
const SHIELD_HIT_Y = 430;

const TRAVEL_MS = 3900;
const RESPAWN_MS = 1800;
const BURST_MS = 280;
const FIZZLE_MS = 320;

export function renderHomeScreen(): string {
  return `
    <main class="home-screen" aria-labelledby="cyberly-logo-title">
      <header class="home-topbar">
        <button
          type="button"
          class="home-gear-btn"
          data-action="open-settings"
          aria-label="Settings"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 8.4a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2Z" />
            <path d="M19.4 13.7a7.8 7.8 0 0 0 .1-3.4l2-1.5-2-3.4-2.4 1a7.9 7.9 0 0 0-3-1.7L13.7 2h-3.4l-.5 2.7a7.9 7.9 0 0 0-3 1.7l-2.4-1-2 3.4 2 1.5a7.8 7.8 0 0 0 .1 3.4l-2 1.5 2 3.4 2.4-1a7.9 7.9 0 0 0 3 1.7l.5 2.7h3.4l.5-2.7a7.9 7.9 0 0 0 3-1.7l2.4 1 2-3.4-2-1.5Z" />
          </svg>
        </button>
      </header>

      <section class="home-brand">
        <h1 id="cyberly-logo-title" class="home-logo-wrap">
          <span class="sr-only">Cyberly</span>
          <svg
            class="home-logo-svg"
            viewBox="0 0 540 132"
            role="img"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="cyberly-gold" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#fff6b0" />
                <stop offset="52%" stop-color="#ffd24a" />
                <stop offset="100%" stop-color="#ffa91f" />
              </linearGradient>
            </defs>
            <!-- Thick #151a3c drop extrusion -->
            <g fill="#151a3c" stroke="#151a3c" stroke-width="18" stroke-linejoin="round" stroke-linecap="round">
              <text x="270" y="96" text-anchor="middle" transform="translate(0, 12)">CYBERLY</text>
              <text x="270" y="96" text-anchor="middle" transform="translate(0, 8)">CYBERLY</text>
              <text x="270" y="96" text-anchor="middle" transform="translate(0, 4)">CYBERLY</text>
            </g>
            <!-- #7a2a06 outline -->
            <text
              x="270"
              y="96"
              text-anchor="middle"
              fill="#7a2a06"
              stroke="#7a2a06"
              stroke-width="12"
              stroke-linejoin="round"
              stroke-linecap="round"
            >CYBERLY</text>
            <!-- Gradient fill -->
            <text
              x="270"
              y="96"
              text-anchor="middle"
              fill="url(#cyberly-gold)"
            >CYBERLY</text>
          </svg>
        </h1>

        <div class="home-ribbon">
          <svg class="home-ribbon-bg" viewBox="0 0 420 56" preserveAspectRatio="none" aria-hidden="true">
            <path
              d="M2,6 L418,6 L402,28 L418,50 L2,50 L18,28 Z"
              fill="#d7263d"
              stroke="#151a3c"
              stroke-width="3"
              stroke-linejoin="round"
            />
          </svg>
          <p class="home-ribbon-text">Learn to protect your digital world</p>
        </div>
      </section>

      <aside class="home-counter" aria-live="polite" aria-atomic="true">
        <span class="home-counter-title">Tap the scams!</span>
        <span class="home-counter-stat">
          <strong class="home-counter-num" data-counter-value>0</strong>
          <span class="home-counter-label">blocked</span>
        </span>
      </aside>

      <section class="home-stage-wrap" aria-label="Cyberly scene">
        <div class="home-stage">
          <img
            class="home-stage-img"
            src="/images/home-wide.png"
            width="${IMG_W}"
            height="${IMG_H}"
            alt="A family protected by a glowing shield from a scammer at a laptop"
            draggable="false"
            fetchpriority="high"
          />
          <div class="home-shield-flash" data-shield-flash aria-hidden="true"></div>
          <div class="home-bubbles-layer" data-bubbles-layer></div>
        </div>
      </section>

      <div class="home-actions">
        <button type="button" class="home-play-btn" data-action="play">
          PLAY
        </button>
        <div class="home-missions-row">
          <button type="button" class="home-missions-btn" data-action="missions">
            Missions
          </button>
        </div>
      </div>
    </main>
  `;
}

function isLandscapeStage(): boolean {
  return window.matchMedia("(orientation: landscape)").matches;
}

function toStagePercent(
  imgX: number,
  imgY: number,
  stageW: number,
  stageH: number
): { left: number; top: number } {
  if (isLandscapeStage() && stageW > 0 && stageH > 0) {
    const scale = Math.max(stageW / IMG_W, stageH / IMG_H);
    const drawnW = IMG_W * scale;
    const drawnH = IMG_H * scale;
    const offsetX = (stageW - drawnW) * 0.5;
    const offsetY = (stageH - drawnH) * 0.55;
    const left = ((offsetX + imgX * scale) / stageW) * 100;
    const top = ((offsetY + imgY * scale) / stageH) * 100;
    return { left, top };
  }
  const left = ((imgX - SLICE_X) / SLICE_W) * 100;
  const top = (imgY / IMG_H) * 100;
  return { left, top };
}

export function mountHomeScreen(root: HTMLElement, hooks: HomeHooks): () => void {
  const playBtn = root.querySelector<HTMLButtonElement>('[data-action="play"]');
  const missionsBtn = root.querySelector<HTMLButtonElement>('[data-action="missions"]');
  const gearBtn = root.querySelector<HTMLButtonElement>('[data-action="open-settings"]');
  const counterEl = root.querySelector<HTMLElement>("[data-counter-value]");
  const stageEl = root.querySelector<HTMLElement>(".home-stage");
  const shieldFlashEl = root.querySelector<HTMLElement>("[data-shield-flash]");
  const bubblesLayer = root.querySelector<HTMLElement>("[data-bubbles-layer]");

  playBtn?.addEventListener("click", hooks.onPlay);
  missionsBtn?.addEventListener("click", hooks.onMissions);
  gearBtn?.addEventListener("click", hooks.onSettings);

  let blockedCount = 0;
  let rafId: number | null = null;
  let lastTick = performance.now();
  let paused = document.hidden;
  let shieldFlashTimeout: number | null = null;

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reducedMotion = reducedMotionQuery.matches;

  const triggerShieldFlash = (): void => {
    if (!shieldFlashEl) return;
    shieldFlashEl.classList.remove("is-flashing");
    // Force reflow so rapid taps re-trigger the flash
    void shieldFlashEl.offsetWidth;
    shieldFlashEl.classList.add("is-flashing");
    if (shieldFlashTimeout !== null) window.clearTimeout(shieldFlashTimeout);
    shieldFlashTimeout = window.setTimeout(() => {
      shieldFlashEl.classList.remove("is-flashing");
    }, 360);
  };

  const bubbles: BubbleState[] = BUBBLE_SPECS.map((spec) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "scam-bubble";
    btn.setAttribute("aria-label", `Block scam: ${spec.label}`);
    const pill = document.createElement("span");
    pill.className = "scam-bubble-pill";
    pill.textContent = spec.label;
    btn.appendChild(pill);
    bubblesLayer?.appendChild(btn);

    const state: BubbleState = {
      ...spec,
      phase: spec.initialDelayMs === 0 ? "flying" : "waiting",
      phaseElapsedMs: 0,
      el: btn,
    };

    btn.addEventListener("click", () => {
      if (state.phase !== "flying") return;
      state.phase = "burst";
      state.phaseElapsedMs = 0;
      btn.classList.add("is-bursting");
      btn.disabled = true;
      blockedCount += 1;
      if (counterEl) counterEl.textContent = String(blockedCount);
      triggerShieldFlash();
    });

    return state;
  });

  const updateShieldFlashRect = (): void => {
    if (!shieldFlashEl || !stageEl) return;
    const sw = stageEl.clientWidth;
    const sh = stageEl.clientHeight;
    const topLeft = toStagePercent(494, 276, sw, sh);
    const botRight = toStagePercent(662, 575, sw, sh);
    shieldFlashEl.style.left = `${topLeft.left.toFixed(3)}%`;
    shieldFlashEl.style.top = `${topLeft.top.toFixed(3)}%`;
    shieldFlashEl.style.width = `${(botRight.left - topLeft.left).toFixed(3)}%`;
    shieldFlashEl.style.height = `${(botRight.top - topLeft.top).toFixed(3)}%`;
  };

  const positionBubble = (b: BubbleState, progress: number): void => {
    const clamped = Math.max(0, Math.min(1, progress));
    const curX = LAPTOP_X + (SHIELD_HIT_X - LAPTOP_X) * clamped;
    // Slight arc + individual lane offset so the 3 bubbles stay distinct
    const arcY = Math.sin(clamped * Math.PI) * -14;
    const curY = LAPTOP_Y + (SHIELD_HIT_Y - LAPTOP_Y) * clamped + b.yOffsetPx + arcY;
    const sw = stageEl?.clientWidth ?? 0;
    const sh = stageEl?.clientHeight ?? 0;
    const { left, top } = toStagePercent(curX, curY, sw, sh);
    b.el.style.left = `${left.toFixed(3)}%`;
    b.el.style.top = `${top.toFixed(3)}%`;
  };

  const applyReducedMotionLayout = (): void => {
    const staticProgress = [0.22, 0.56, 0.84];
    bubbles.forEach((b, i) => {
      if (b.phase === "waiting") {
        b.phase = "flying";
      }
      if (b.phase === "flying") {
        b.el.classList.remove("is-hidden", "is-bursting", "is-fizzling");
        b.el.disabled = false;
        positionBubble(b, staticProgress[i] ?? 0.5);
      }
    });
  };

  const step = (now: number): void => {
    const dt = paused ? 0 : Math.min(100, now - lastTick);
    lastTick = now;

    if (!paused) {
      for (let i = 0; i < bubbles.length; i += 1) {
        const b = bubbles[i];
        b.phaseElapsedMs += dt;

        if (reducedMotion) {
          if (b.phase === "burst" && b.phaseElapsedMs >= BURST_MS) {
            b.phase = "waiting";
            b.phaseElapsedMs = 0;
            b.el.classList.remove("is-bursting");
            b.el.classList.add("is-hidden");
          } else if (b.phase === "waiting" && b.phaseElapsedMs >= RESPAWN_MS) {
            b.phase = "flying";
            b.phaseElapsedMs = 0;
            b.el.classList.remove("is-hidden");
            b.el.disabled = false;
            const staticProgress = [0.22, 0.56, 0.84];
            positionBubble(b, staticProgress[i] ?? 0.5);
          }
          continue;
        }

        if (b.phase === "waiting") {
          b.el.classList.add("is-hidden");
          b.el.disabled = true;
          const waitTarget = b.initialDelayMs > 0 ? b.initialDelayMs : RESPAWN_MS;
          if (b.phaseElapsedMs >= waitTarget) {
            b.initialDelayMs = 0;
            b.phase = "flying";
            b.phaseElapsedMs = 0;
            b.el.classList.remove("is-hidden", "is-bursting", "is-fizzling");
            b.el.disabled = false;
            positionBubble(b, 0);
          }
        } else if (b.phase === "flying") {
          const progress = b.phaseElapsedMs / TRAVEL_MS;
          if (progress >= 1) {
            b.phase = "fizzle";
            b.phaseElapsedMs = 0;
            b.el.classList.add("is-fizzling");
            b.el.disabled = true;
            positionBubble(b, 1);
          } else {
            b.el.classList.remove("is-hidden");
            positionBubble(b, progress);
          }
        } else if (b.phase === "burst") {
          if (b.phaseElapsedMs >= BURST_MS) {
            b.phase = "waiting";
            b.phaseElapsedMs = 0;
            b.el.classList.remove("is-bursting");
            b.el.classList.add("is-hidden");
          }
        } else if (b.phase === "fizzle") {
          if (b.phaseElapsedMs >= FIZZLE_MS) {
            b.phase = "waiting";
            b.phaseElapsedMs = 0;
            b.el.classList.remove("is-fizzling");
            b.el.classList.add("is-hidden");
          }
        }
      }
    }

    rafId = window.requestAnimationFrame(step);
  };

  const handleVisibility = (): void => {
    paused = document.hidden;
    if (!paused) {
      lastTick = performance.now();
    }
  };

  const handleMotionChange = (e: MediaQueryListEvent): void => {
    reducedMotion = e.matches;
    if (reducedMotion) applyReducedMotionLayout();
  };

  const handleResize = (): void => {
    updateShieldFlashRect();
    if (reducedMotion) applyReducedMotionLayout();
  };

  document.addEventListener("visibilitychange", handleVisibility);
  window.addEventListener("resize", handleResize);
  reducedMotionQuery.addEventListener("change", handleMotionChange);

  updateShieldFlashRect();
  if (reducedMotion) {
    applyReducedMotionLayout();
  } else {
    positionBubble(bubbles[0], 0);
  }
  rafId = window.requestAnimationFrame(step);

  return () => {
    if (rafId !== null) window.cancelAnimationFrame(rafId);
    if (shieldFlashTimeout !== null) window.clearTimeout(shieldFlashTimeout);
    document.removeEventListener("visibilitychange", handleVisibility);
    window.removeEventListener("resize", handleResize);
    reducedMotionQuery.removeEventListener("change", handleMotionChange);
    playBtn?.removeEventListener("click", hooks.onPlay);
    missionsBtn?.removeEventListener("click", hooks.onMissions);
    gearBtn?.removeEventListener("click", hooks.onSettings);
  };
}
