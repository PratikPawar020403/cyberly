import levelMap from "../content/level-map.json";
import { uiCopy, type Language } from "./content/ui-copy";
import { choose, currentScene, loadLevel, rewind, starsFor, startSession, type Channel, type LevelSession } from "./level-engine";
import "./style.css";

type Hero = "sharma" | "sunita";
type Copy = { [Key in keyof typeof uiCopy.en]: string };
type Level = { id: number; title: string };
type Chapter = { id: string; titleKey: keyof typeof uiCopy.en; levels: Level[] };
type Screen = "home" | "map" | "level-loading" | "level" | "level-error";

const chapters = levelMap.chapters as Chapter[];
const app = document.querySelector<HTMLDivElement>("#app");
let language: Language = "en";
let selectedHero: Hero | null = null;
let currentScreen: Screen = "home";
let notice = "";
let activeSession: LevelSession | null = null;
let levelError = "";
let lastRequestedLevel = 1;

if (!app) throw new Error("App root #app was not found.");
const root: HTMLDivElement = app;

function render(): void {
  const copy = uiCopy[language] as Copy;
  switch (currentScreen) {
    case "home": root.innerHTML = renderHome(copy); break;
    case "map": root.innerHTML = renderMap(copy); break;
    case "level-loading": root.innerHTML = renderLoading(copy); break;
    case "level-error": root.innerHTML = renderLevelError(copy); break;
    case "level": root.innerHTML = activeSession ? renderLevel(activeSession, copy) : renderLevelError(copy); break;
  }
  bindEvents();
}

function renderHome(copy: Copy): string {
  return `
    <main class="page-shell home-screen">
      <header class="topbar">
        <a class="brand" href="#home" aria-label="${copy.brand}, ${copy.returnHome}">
          <span class="brand-mark" aria-hidden="true">K</span>
          <span>${copy.brand}</span>
        </a>
        <span class="safe-label"><span class="safe-dot" aria-hidden="true"></span>Safe practice</span>
      </header>
      <section class="welcome-panel" aria-labelledby="welcome-title">
        <div class="welcome-art" aria-hidden="true">
          <div class="halo"></div>
          <div class="shield">✦</div>
          <span class="spark spark-one">+</span><span class="spark spark-two">✳</span>
        </div>
        <div class="welcome-copy">
          <p class="eyebrow">${copy.homeEyebrow}</p>
          <h1 id="welcome-title">${copy.homeTitle}</h1>
          <p class="lead">${copy.homeBody}</p>
        </div>
      </section>
      <section class="hero-section" aria-labelledby="hero-title">
        <div class="section-heading">
          <div>
            <p class="eyebrow">${copy.chooseHero}</p>
            <h2 id="hero-title">${copy.heroPrompt}</h2>
          </div>
          <span class="step-pill">01 <span aria-hidden="true">/</span> 02</span>
        </div>
        <div class="hero-options" role="group" aria-label="${copy.heroPrompt}">
          ${heroCard("sharma", copy.sharma, copy.sharmaDetail, selectedHero === "sharma")}
          ${heroCard("sunita", copy.sunita, copy.sunitaDetail, selectedHero === "sunita")}
        </div>
        <p class="inline-notice" role="status">${notice}</p>
        <button class="primary-button" data-action="continue">${copy.continue}<span aria-hidden="true">→</span></button>
        <p class="privacy-note"><span aria-hidden="true">◈</span> Practice only. No real personal details are needed.</p>
      </section>
      <footer class="site-footer"><span>Cyber Kavach</span><span>Learn at your own pace</span></footer>
    </main>`;
}

function heroCard(id: Hero, name: string, detail: string, selected: boolean): string {
  const avatar = id === "sharma" ? "श" : "सु";
  return `
    <button class="hero-card${selected ? " is-selected" : ""}" data-action="select-hero" data-hero="${id}" aria-pressed="${selected}">
      <span class="hero-avatar avatar-${id}" aria-hidden="true">${avatar}</span>
      <span class="hero-card-copy"><strong>${name}</strong><small>${detail}</small></span>
      <span class="choice-indicator" aria-hidden="true">${selected ? "✓" : ""}</span>
    </button>`;
}

function renderMap(copy: Copy): string {
  const heroName = selectedHero === "sunita" ? copy.sunita : copy.sharma;
  return `
    <main class="page-shell map-screen">
      <header class="topbar">
        <a class="brand" href="#home" data-action="home" aria-label="${copy.brand}, ${copy.returnHome}">
          <span class="brand-mark" aria-hidden="true">K</span><span>${copy.brand}</span>
        </a>
        <button class="quiet-button" data-action="change-hero">${copy.changeHero}</button>
      </header>
      <section class="map-intro">
        <div class="map-avatar" aria-hidden="true">${selectedHero === "sunita" ? "सु" : "श"}</div>
        <div><p class="eyebrow">${copy.mapEyebrow} · ${heroName}</p><h1>${copy.mapTitle}</h1><p class="lead">${copy.mapIntro}</p></div>
      </section>
      <div class="map-note"><span class="note-icon" aria-hidden="true">✦</span><span>${copy.mapNote}</span><span class="progress-count">1 / 30</span></div>
      <div class="chapter-list">
        ${chapters.map((chapter) => renderChapter(chapter, copy)).join("")}
      </div>
      <p class="inline-notice map-notice" role="status">${notice}</p>
      <footer class="site-footer"><button class="text-button" data-action="home">${copy.returnHome}</button><span>30 levels · 5 chapters</span></footer>
    </main>`;
}

function renderChapter(chapter: Chapter, copy: Copy): string {
  const chapterName = copy[chapter.titleKey];
  return `
    <section class="chapter-card" aria-labelledby="chapter-${chapter.id}">
      <div class="chapter-heading">
        <span class="chapter-badge">${chapter.id}</span>
        <div><p class="chapter-kicker">${copy.chapter} ${chapter.id}</p><h2 id="chapter-${chapter.id}">${chapterName}</h2></div>
        ${chapter.id === "A" ? `<span class="chapter-progress">1 / 6</span>` : ""}
      </div>
      <ol class="level-grid">
        ${chapter.levels.map((level) => renderLevelTile(level, copy)).join("")}
      </ol>
    </section>`;
}

function renderLevelTile(level: Level, copy: Copy): string {
  const unlocked = level.id === 1;
  const number = String(level.id).padStart(2, "0");
  const title = escapeHtml(level.title);
  return `
    <li>
      <button class="level-card${unlocked ? " level-unlocked" : " level-locked"}" data-action="level" data-level="${level.id}" ${unlocked ? "" : "disabled"} aria-label="${copy.level} ${level.id}: ${title}, ${unlocked ? copy.unlocked : copy.locked}">
        <span class="level-number">${number}</span>
        <span class="level-copy"><strong>${title}</strong><small>${copy.level} ${level.id}</small></span>
        <span class="level-state" aria-hidden="true">${unlocked ? "→" : "⌑"}</span>
      </button>
    </li>`;
}

function renderLoading(copy: Copy): string {
  return `
    <main class="page-shell level-loading-screen">
      <header class="topbar"><span class="brand"><span class="brand-mark" aria-hidden="true">K</span><span>${copy.brand}</span></span></header>
      <section class="loading-panel" role="status"><span class="loading-mark" aria-hidden="true">✦</span><h1>${copy.loadingLevel}</h1><p>${copy.simulatedOnly}</p></section>
    </main>`;
}

function renderLevelError(copy: Copy): string {
  return `
    <main class="page-shell level-error-screen">
      <header class="topbar"><span class="brand"><span class="brand-mark" aria-hidden="true">K</span><span>${copy.brand}</span></span></header>
      <section class="level-error-panel" aria-labelledby="level-error-title">
        <p class="eyebrow">${copy.chapterLevel}</p>
        <h1 id="level-error-title">${copy.levelErrorTitle}</h1>
        <p>${copy.levelErrorHelp}</p>
        <pre class="error-details">${escapeHtml(levelError || "Level data was not available.")}</pre>
        <div class="error-actions">
          <button class="primary-button" data-action="retry-level" data-level="${lastRequestedLevel}">${copy.retryLevel}</button>
          <button class="quiet-button" data-action="back-to-map">${copy.backToMap}</button>
        </div>
      </section>
    </main>`;
}

function renderLevel(session: LevelSession, copy: Copy): string {
  const { definition, text } = session.pack;
  const scene = currentScene(session);
  const sceneText = text.scenes[scene.id];
  const isEnding = Boolean(scene.ending);
  const outcome = scene.ending ? text.outcomes[scene.id] : null;
  const earnedStars = isEnding ? starsFor(session) : 0;
  const channels: Record<Channel, string> = {
    call: copy.channelCall,
    sms: copy.channelSms,
    chat: copy.channelChat,
    app: copy.channelApp,
    email: copy.channelEmail
  };

  return `
    <main class="page-shell game-screen">
      <header class="topbar">
        <span class="brand"><span class="brand-mark" aria-hidden="true">K</span><span>${copy.brand}</span></span>
        <button class="quiet-button" data-action="back-to-map">${copy.backToMap}</button>
      </header>
      <section class="game-heading">
        <div><p class="eyebrow">${copy.chapterLevel} · ${escapeHtml(definition.trickType)}</p><h1>${escapeHtml(text.title)}</h1></div>
        <span class="practice-badge">PRACTICE</span>
      </section>
      <section class="meter-section" aria-labelledby="meter-heading">
        <h2 id="meter-heading">${copy.metersHeading}</h2>
        <div class="meter-grid">
          ${meterCard(copy.money, session.meters.money, "money")}
          ${meterCard(copy.personalData, session.meters.data, "data")}
          ${meterCard(copy.peaceOfMind, session.meters.peace, "peace")}
        </div>
      </section>
      <div class="game-layout">
        <section class="phone-frame" aria-label="${copy.practicePhone}">
          <div class="phone-speaker" aria-hidden="true"></div>
          <div class="phone-status"><span>9:41</span><span aria-hidden="true">● ● ▰</span></div>
          <div class="phone-appbar"><strong>${copy.practicePhone}</strong><span class="simulation-pill">SIMULATED</span></div>
          <p class="simulated-caption">${copy.simulatedOnly}</p>
          <div class="phone-caller"><span>${copy.channelCall}</span><strong>${escapeHtml(text.callerNumber)}</strong></div>
          <div class="message-list" aria-live="polite">
            ${scene.messages.map((message) => renderMessage(message, sceneText.messages[message.id], channels[message.channel ?? scene.channel])).join("")}
          </div>
        </section>
        <section class="decision-panel" aria-labelledby="decision-heading">
          ${isEnding && outcome && scene.ending ? renderOutcome(scene.ending.kind, scene.ending.rewindAvailable, outcome.title, outcome.body, earnedStars, text.lesson, text.safeAction, copy) : renderChoices(scene.choices, sceneText.choices, copy)}
        </section>
      </div>
    </main>`;
}

function meterCard(label: string, value: number, meter: "money" | "data" | "peace"): string {
  return `
    <div class="meter-card meter-${meter}">
      <div class="meter-label-row"><strong>${label}</strong><span>${value} / 100</span></div>
      <div class="meter-track" role="meter" aria-label="${label}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${value}"><span style="width:${value}%"></span></div>
    </div>`;
}

function renderMessage(message: { id: string; channel?: Channel }, text: { speaker: string; text: string }, channelLabel: string): string {
  const channelClass = message.channel ?? "call";
  return `
    <article class="sim-message message-${channelClass}">
      <div class="message-meta"><span>${escapeHtml(channelLabel)}</span><span>${escapeHtml(text.speaker)}</span></div>
      <p>${escapeHtml(text.text)}</p>
    </article>`;
}

function renderChoices(choices: Array<{ id: string }>, labels: Record<string, string>, copy: Copy): string {
  return `
    <h2 id="decision-heading">${copy.choicePrompt}</h2>
    <div class="choice-list">
      ${choices.map((choice, index) => `
        <button class="scenario-choice" data-action="level-choice" data-choice="${escapeHtml(choice.id)}">
          <span class="choice-index">${index + 1}</span><span>${escapeHtml(labels[choice.id])}</span><span class="choice-arrow" aria-hidden="true">→</span>
        </button>`).join("")}
    </div>`;
}

function renderOutcome(kind: string, rewindAvailable: boolean, title: string, body: string, earnedStars: number, lesson: string, safeAction: string, copy: Copy): string {
  const stars = [1, 2, 3].map((star) => star <= earnedStars ? "★" : "☆").join(" ");
  return `
    <section class="outcome-card outcome-${escapeHtml(kind)}" aria-live="polite">
      <p class="outcome-kicker">${copy.starsEarned} · ${earnedStars} / 3</p>
      <div class="star-row" aria-label="${earnedStars} of 3 ${copy.star}${earnedStars === 1 ? "" : "s"}">${stars}</div>
      <h2 id="decision-heading">${escapeHtml(title)}</h2>
      <p class="outcome-body">${escapeHtml(body)}</p>
      <div class="lesson-box"><h3>${copy.lessonHeading}</h3><p>${escapeHtml(lesson)}</p></div>
      <div class="safe-action-box"><h3>${copy.safeActionHeading}</h3><p>${escapeHtml(safeAction)}</p></div>
      <div class="result-actions">
        ${rewindAvailable ? `<button class="primary-button" data-action="rewind">${copy.rewind}</button>` : `<button class="primary-button" data-action="retry-level" data-level="1">${copy.replay}</button>`}
        <button class="quiet-button" data-action="back-to-map">${copy.backToMap}</button>
      </div>
    </section>`;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[character] ?? character);
}

async function openLevel(levelId: number): Promise<void> {
  lastRequestedLevel = levelId;
  levelError = "";
  activeSession = null;
  currentScreen = "level-loading";
  render();
  try {
    const pack = await loadLevel(levelId, language);
    activeSession = startSession(pack);
    currentScreen = "level";
  } catch (error) {
    levelError = error instanceof Error ? error.message : "Unknown level error.";
    currentScreen = "level-error";
  }
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function bindEvents(): void {
  root.querySelectorAll<HTMLButtonElement>("[data-action]").forEach((button) => {
    button.addEventListener("click", () => {
      const action = button.dataset.action;
      if (action === "select-hero") {
        selectedHero = button.dataset.hero as Hero;
        notice = "";
        render();
      } else if (action === "continue") {
        if (!selectedHero) {
          notice = uiCopy[language].selectHeroError;
          render();
          root.querySelector(".inline-notice")?.scrollIntoView({ block: "nearest" });
          return;
        }
        notice = "";
        currentScreen = "map";
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (action === "change-hero" || action === "home") {
        notice = "";
        currentScreen = "home";
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (action === "level" || action === "retry-level") {
        void openLevel(Number(button.dataset.level));
      } else if (action === "level-choice" && activeSession) {
        try {
          activeSession = choose(activeSession, button.dataset.choice ?? "");
          currentScreen = "level";
          render();
          window.scrollTo({ top: 0, behavior: "smooth" });
        } catch (error) {
          levelError = error instanceof Error ? error.message : "Could not apply that choice.";
          currentScreen = "level-error";
          render();
        }
      } else if (action === "rewind" && activeSession) {
        activeSession = rewind(activeSession);
        currentScreen = "level";
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (action === "back-to-map") {
        activeSession = null;
        currentScreen = "map";
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  });
}

render();
