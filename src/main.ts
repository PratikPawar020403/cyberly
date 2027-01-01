import levelMap from "../content/level-map.json";
import { uiCopy, type Language } from "./content/ui-copy";
import { mountHomeScreen, renderHomeScreen, type HomeHooks } from "./home-screen";
import { advanceSession, backspace, callElapsedSeconds, callIsLive, currentScene, currentVariant, loadLevel, pauseCall, performAction, resumeCall, sceneMessages, spotClue, startSession, starsFor, type Channel, type LevelSession, type LocalizedMessage, type MessageReference, type SceneAction } from "./level-engine";
import { bestScoreFor, bestStarsFor, isLevelUnlocked, loadProgress, recordLevelEnding, saveProgress, type ProgressState } from "./progress-store";
import "./style.css";

type Hero = "sharma" | "sunita";
type Copy = { [Key in keyof typeof uiCopy.en]: string };
type Level = { id: number; title: string };
type Chapter = { id: string; titleKey: keyof typeof uiCopy.en; levels: Level[] };
type Screen = "home" | "hero-select" | "map" | "level-loading" | "level" | "level-error";

const mapData = levelMap as typeof levelMap & { implementedLevelIds?: number[] };
const chapters = mapData.chapters as Chapter[];
const implementedLevelIds = new Set(mapData.implementedLevelIds ?? [1]);
const levelTestMode = new URLSearchParams(window.location.search).get("test") === "levels";
const app = document.querySelector<HTMLDivElement>("#app");
function readPreference(key: string): string | null {
  try { return window.localStorage.getItem(key); }
  catch { return null; }
}

function savePreference(key: string, value: string): void {
  try { window.localStorage.setItem(key, value); }
  catch { /* Settings still work for this visit if local storage is unavailable. */ }
}

let language: Language = readPreference("cyber-kavach-language") === "hi" ? "hi" : "en";
const savedHero = readPreference("cyber-kavach-hero");
let selectedHero: Hero | null = savedHero === "sharma" || savedHero === "sunita" ? savedHero : null;
let currentScreen: Screen = "home";
let currentChapterIndex = 0;
let progress: ProgressState = loadProgress();
let activeSession: LevelSession | null = null;
let levelError = "";
let lastRequestedLevel = 1;
let gameTicker: number | null = null;
let soundMuted = readPreference("cyber-kavach-sound-muted") === "true";
let scamCardOpen = false;
let scamCardLibraryOpen = false;
let openedSavedScamCardId: number | null = null;
let savedScamCardCacheKey = "";
let savedScamCardLoadingKey = "";
let savedScamCards: Array<{ id: number; title: string; trick: string; warning: string; defense: string }> = [];
let settingsOpen = false;
let unmountHome: (() => void) | null = null;

function setSettingsOpen(open: boolean): void {
  if (settingsOpen === open) return;
  settingsOpen = open;
  if (activeSession && currentScreen === "level") {
    activeSession = open ? pauseCall(activeSession) : resumeCall(activeSession);
  }
}

// Navigation hooks for the Cyberly home screen.
const homeHooks: HomeHooks = {
  onPlay: () => {
    currentScreen = "hero-select";
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  },
  onMissions: () => {
    currentScreen = "map";
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  },
  onSettings: () => {
    setSettingsOpen(true);
    render();
    root.querySelector<HTMLButtonElement>("[data-action='close-settings']")?.focus();
  },
};

if (!app) throw new Error("App root #app was not found.");
const root: HTMLDivElement = app;

function render(): void {
  unmountHome?.();
  unmountHome = null;

  const copy = uiCopy[language] as Copy;
  document.documentElement.lang = language;
  switch (currentScreen) {
    case "home":
      root.innerHTML = renderHomeScreen();
      unmountHome = mountHomeScreen(root, homeHooks);
      if (settingsOpen) {
        root.insertAdjacentHTML("beforeend", renderSettings(copy));
        bindSettingsEvents();
      }
      return;
    case "hero-select": root.innerHTML = renderHeroSelect(copy); break;
    case "map": root.innerHTML = renderMap(copy); break;
    case "level-loading": root.innerHTML = renderLoading(copy); break;
    case "level-error": root.innerHTML = renderLevelError(copy); break;
    case "level": root.innerHTML = activeSession ? renderLevel(activeSession, copy) : renderLevelError(copy); break;
  }
  if (settingsOpen) root.insertAdjacentHTML("beforeend", renderSettings(copy));
  bindEvents();
  if (currentScreen === "map" && scamCardLibraryOpen) void loadSavedScamCards();
}

function renderHeroSelect(copy: Copy): string {
  return `
    <main class="hero-select-screen">
      <header class="hero-toolbar">
        <button class="hero-back-button" data-action="home" aria-label="${copy.returnHome}">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.8 5.2-6.8 6.8 6.8 6.8M8.5 12h11" /></svg>
        </button>
        ${settingsButton(copy, true)}
      </header>
      <section class="hero-select-content" aria-labelledby="hero-title">
        <h1 class="hero-select-title" id="hero-title">${copy.heroPrompt}</h1>
        <div class="hero-options" role="group" aria-labelledby="hero-title">
          ${heroCard("sharma", copy.heroHim, "/images/hero-him.png", selectedHero === "sharma")}
          ${heroCard("sunita", copy.heroHer, "/images/hero-her.png", selectedHero === "sunita")}
        </div>
        <button class="hero-continue" data-action="continue" ${selectedHero ? "" : "disabled"}>${copy.continue}</button>
      </section>
    </main>`;
}

function settingsButton(copy: Copy, landing = false): string {
  return `<button class="settings-button${landing ? " landing-settings" : ""}" data-action="open-settings" aria-label="${copy.settingsTitle}">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6Z"/><path d="M19.4 13.7a7.8 7.8 0 0 0 .1-3.4l2-1.5-2-3.4-2.4 1a7.9 7.9 0 0 0-3-1.7L13.7 2h-3.4l-.5 2.7a7.9 7.9 0 0 0-3 1.7l-2.4-1-2 3.4 2 1.5a7.8 7.8 0 0 0 .1 3.4l-2 1.5 2 3.4 2.4-1a7.9 7.9 0 0 0 3 1.7l.5 2.7h3.4l.5-2.7a7.9 7.9 0 0 0 3-1.7l2.4 1 2-3.4-2-1.5Z"/></svg>
  </button>`;
}

function renderSettings(copy: Copy): string {
  return `<div class="settings-backdrop">
    <section class="settings-dialog" role="dialog" aria-modal="true" aria-labelledby="settings-title">
      <header class="settings-heading"><h2 id="settings-title">${copy.settingsTitle}</h2><button class="settings-close" data-action="close-settings" aria-label="${copy.closeSettings}">×</button></header>
      <div class="settings-row"><div><strong>${copy.soundLabel}</strong><small>${copy.soundHelp}</small></div>
        <button class="settings-switch" data-action="settings-sound" aria-pressed="${!soundMuted}">${soundMuted ? copy.soundOff : copy.soundOn}</button>
      </div>
      <label class="settings-row language-row" for="settings-language"><strong>${copy.languageLabel}</strong>
        <select id="settings-language" data-setting="language"><option value="en" ${language === "en" ? "selected" : ""}>English</option><option value="hi" ${language === "hi" ? "selected" : ""}>हिन्दी</option></select>
      </label>
      <p class="settings-note">${copy.settingsSaved}</p>
    </section>
  </div>`;
}

function heroCard(id: Hero, label: string, image: string, selected: boolean): string {
  return `
    <button class="hero-card${selected ? " is-selected" : ""}" data-action="select-hero" data-hero="${id}" aria-pressed="${selected}" aria-label="${label}">
      <img class="hero-figure" src="${image}" alt="" draggable="false" />
      <span class="hero-selection-check" aria-hidden="true">
        <svg viewBox="0 0 40 46"><path class="hero-check-shield" d="M20 2 36 8v12c0 10.2-6.4 18.8-16 23C10.4 38.8 4 30.2 4 20V8z"/><path class="hero-check-tick" d="m12 22 5.2 5.2L28.5 16"/></svg>
      </span>
      <span class="hero-nameplate">${label}</span>
    </button>`;
}

function renderMap(copy: Copy): string {
  const chapter = chapters[currentChapterIndex] ?? chapters[0];
  const heroName = selectedHero === "sunita" ? copy.sunita : copy.sharma;
  const heroImage = selectedHero === "sunita" ? "/images/hero-her.png" : "/images/hero-him.png";
  const routeHeight = chapter.levels.length * 92;
  return `
    <main class="journey-screen" aria-labelledby="journey-title">
      <header class="journey-tools">
        <button class="journey-back" data-action="change-hero" aria-label="${copy.changeHero}">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.8 5.2-6.8 6.8 6.8 6.8M8.5 12h11" /></svg>
        </button>
        <button class="journey-cards-button" data-action="open-scam-cards" aria-label="${copy.scamCards}: ${progress.unlockedScamCardIds.length}">${copy.scamCards}<span>${progress.unlockedScamCardIds.length}</span></button>
        ${settingsButton(copy)}
      </header>
      ${levelTestMode ? `<section class="level-test-panel" aria-label="${copy.testPanelTitle}"><label for="test-level-select">${copy.testPanelTitle}</label><select id="test-level-select" data-test-level>${[...implementedLevelIds].sort((a, b) => a - b).map((id) => `<option value="${id}">${copy.level} ${id}: ${escapeHtml(chapters.flatMap((item) => item.levels).find((item) => item.id === id)?.title ?? "")}</option>`).join("")}</select><button class="quiet-button" data-action="test-level-open">${copy.openTestLevel}</button></section>` : ""}
      <section class="journey-content">
        <div class="chapter-switcher" aria-label="${copy.chapterNavigation}">
          <button class="chapter-arrow" data-action="previous-chapter" aria-label="${copy.previousChapter}" ${currentChapterIndex === 0 ? "disabled" : ""}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 5-7 7 7 7" /></svg>
          </button>
          <div class="chapter-switcher-copy">
            <p>${copy.chapter} ${chapter.id} <span>${currentChapterIndex + 1} / ${chapters.length}</span></p>
            <h1 id="journey-title">${copy[chapter.titleKey]}</h1>
          </div>
          <button class="chapter-arrow" data-action="next-chapter" aria-label="${copy.nextChapter}" ${currentChapterIndex === chapters.length - 1 ? "disabled" : ""}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 5 7 7-7 7" /></svg>
          </button>
        </div>
        <p class="journey-intro">${copy.mapIntro}</p>
        <div class="journey-canvas" style="height:${routeHeight}px">
          <svg class="journey-thread" viewBox="0 0 100 ${routeHeight}" preserveAspectRatio="none" aria-hidden="true"><path d="${renderJourneyPath(chapter.levels.length)}" /></svg>
          <ol class="journey-stops" aria-label="${copy.chapter} ${chapter.id}: ${copy.levelsInChapter}">
            ${chapter.levels.map((level, index) => renderJourneyStop(level, index, copy, heroName, heroImage)).join("")}
          </ol>
        </div>
      </section>
      ${scamCardLibraryOpen ? renderScamCardLibrary(copy) : ""}
    </main>`;
}

function renderJourneyPath(levelCount: number): string {
  const nodeY = (index: number) => 46 + index * 92;
  let path = `M17 ${nodeY(0)}`;
  for (let index = 1; index < levelCount; index += 1) {
    const fromX = index % 2 === 1 ? 17 : 83;
    const toX = index % 2 === 1 ? 83 : 17;
    const fromY = nodeY(index - 1);
    const toY = nodeY(index);
    const middleY = (fromY + toY) / 2;
    path += ` C${fromX} ${middleY},${toX} ${middleY},${toX} ${toY}`;
  }
  return path;
}

function renderJourneyStop(level: Level, index: number, copy: Copy, heroName: string, heroImage: string): string {
  const isCurrent = level.id === currentPlayableLevelId();
  const unlocked = isLevelUnlocked(progress, level.id);
  const hasContent = implementedLevelIds.has(level.id);
  const canPlay = unlocked && hasContent;
  const starsEarned = bestStarsFor(progress, level.id);
  const number = String(level.id).padStart(2, "0");
  const title = escapeHtml(level.title);
  const stars = [1, 2, 3].map((star) => `<span aria-hidden="true">${star <= starsEarned ? "★" : "☆"}</span>`).join("");
  const status = !unlocked ? copy.locked : hasContent ? copy.unlocked : copy.unlockedComingSoon;
  const starLabel = `${copy.starsEarned}: ${starsEarned} / 3`;
  const nodeContents = !unlocked
    ? `<svg class="journey-lock" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 10V7.5a5.5 5.5 0 0 1 11 0V10"/><rect x="4.5" y="10" width="15" height="11" rx="2"/><circle cx="12" cy="15.5" r="1"/><path d="M12 16.5v1.5"/></svg>`
    : `<span class="journey-node-number">${number}</span>`;
  return `
    <li class="journey-stop ${index % 2 === 0 ? "stop-left" : "stop-right"}">
      <button class="journey-node${isCurrent ? " is-current" : unlocked ? " is-unlocked" : " is-locked"}${unlocked && !hasContent ? " is-upcoming" : ""}" data-action="level" data-level="${level.id}" ${canPlay ? "" : "disabled"} aria-current="${isCurrent ? "step" : "false"}" aria-label="${copy.level} ${level.id}: ${title}, ${status}. ${heroName}. ${starLabel}">
        ${isCurrent ? `<img class="journey-hero-pin" src="${heroImage}" alt="" draggable="false" />` : ""}${nodeContents}
      </button>
      <div class="journey-stop-copy">
        <strong>${copy.level} ${level.id} · ${title}</strong>
        <span class="journey-stars" aria-label="${starLabel}">${stars}</span>
      </div>
    </li>`;
}

function currentPlayableLevelId(): number {
  const available = chapters.flatMap((chapter) => chapter.levels)
    .filter((level) => implementedLevelIds.has(level.id) && isLevelUnlocked(progress, level.id));
  const next = available.find((level) => !progress.completedLevelIds.includes(level.id));
  return next?.id ?? available.at(-1)?.id ?? 1;
}

function savedScamCardKey(): string {
  return `${language}:${progress.unlockedScamCardIds.join(",")}`;
}

function renderScamCardLibrary(copy: Copy): string {
  const ids = progress.unlockedScamCardIds;
  const key = savedScamCardKey();
  let content: string;
  if (ids.length === 0) {
    content = `<p class="saved-card-empty">${copy.emptyScamCards}</p>`;
  } else if (savedScamCardCacheKey !== key) {
    content = `<p class="saved-card-empty" role="status">${copy.loadingScamCards}</p>`;
  } else if (savedScamCards.length === 0) {
    content = `<p class="saved-card-empty">${copy.savedCardUnavailable}</p>`;
  } else {
    content = `<div class="saved-scam-card-list">${savedScamCards.map((card) => `
      <button class="scam-flip saved-scam-card${openedSavedScamCardId === card.id ? " is-open" : ""}" data-action="flip-saved-scam-card" data-level="${card.id}" aria-label="${copy.flipCard}: ${escapeHtml(card.title)}" aria-pressed="${openedSavedScamCardId === card.id}">
        <span class="scam-card-inner"><span class="scam-card-front"><small>${copy.scamCard}</small><strong>${escapeHtml(card.title)}</strong><span class="card-front-mark" aria-hidden="true">✦</span></span>
          <span class="scam-card-back"><strong>${escapeHtml(card.title)}</strong><span><b>${copy.trick}:</b> ${escapeHtml(card.trick)}</span><span><b>${copy.warning}:</b> ${escapeHtml(card.warning)}</span><span><b>${copy.defense}:</b> ${escapeHtml(card.defense)}</span></span>
        </span>
      </button>`).join("")}</div>${savedScamCards.length < ids.length ? `<p class="saved-card-unavailable-note">${copy.savedCardUnavailable}</p>` : ""}`;
  }

  return `<div class="card-library-backdrop">
    <section class="card-library-dialog" role="dialog" aria-modal="true" aria-labelledby="saved-cards-title">
      <header class="card-library-heading"><div><h2 id="saved-cards-title">${copy.savedScamCardsHeading}</h2><p>${copy.savedScamCardsHelp}</p></div>
        <button class="settings-close" data-action="close-scam-cards" aria-label="${copy.closeScamCards}">×</button>
      </header>
      ${content}
    </section>
  </div>`;
}

async function loadSavedScamCards(): Promise<void> {
  const key = savedScamCardKey();
  if (progress.unlockedScamCardIds.length === 0 || savedScamCardCacheKey === key || savedScamCardLoadingKey === key) return;
  savedScamCardLoadingKey = key;
  const results = await Promise.all(progress.unlockedScamCardIds.map(async (id) => {
    try {
      const pack = await loadLevel(id, language);
      return { id, title: pack.text.scamCard.title, trick: pack.text.scamCard.trick, warning: pack.text.scamCard.warning, defense: pack.text.scamCard.defense };
    } catch {
      return null;
    }
  }));
  if (savedScamCardLoadingKey !== key) return;
  savedScamCards = results.filter((card): card is NonNullable<typeof card> => card !== null);
  savedScamCardCacheKey = key;
  savedScamCardLoadingKey = "";
  if (currentScreen === "map" && scamCardLibraryOpen) render();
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
  const now = Date.now();
  const isLive = callIsLive(session);
  const secondsLeft = isLive ? Math.max(0, definition.callDurationSeconds - callElapsedSeconds(session, now)) : definition.callDurationSeconds;
  const progress = isLive ? Math.max(0, (secondsLeft / definition.callDurationSeconds) * 100) : 100;
  const channels: Record<Channel, string> = {
    call: copy.channelCall, sms: copy.channelSms, chat: copy.channelChat, app: copy.channelApp, email: copy.channelEmail
  };
  return `
    <main class="level-play-screen level-view-${escapeHtml(currentScene(session).view)}" aria-label="${escapeHtml(text.title)}">
      <header class="play-toolbar">
        <button class="play-icon-button" data-action="back-to-map" aria-label="${copy.backToMap}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 5-7 7 7 7" /></svg></button>
        <span class="practice-tag">${copy.practiceTag}</span>
        <button class="play-icon-button" data-action="sound-toggle" aria-label="${soundMuted ? copy.unmuteSound : copy.muteSound}" aria-pressed="${soundMuted}">${soundMuted ? "🔇" : "🔊"}</button>
      </header>
      <section class="level-hud" aria-label="${copy.metersHeading}">
        ${isLive ? `<div class="live-timer" role="timer" aria-label="${copy.timeLeft}"><span>${copy.timeLeft}</span><strong id="time-left">${secondsLeft}</strong><span>s</span><div class="timer-track" aria-hidden="true"><span id="timer-fill" style="width:${progress}%"></span></div></div>` : ""}
        <div class="meter-row">
          ${renderMeter(copy.money, "money", session.meters.money)}
          ${renderMeter(copy.personalData, "data", session.meters.data)}
          ${renderMeter(copy.peaceOfMind, "peace", session.meters.peace)}
        </div>
        ${session.pack.definition.id === 1 && session.actions.length === 0 ? `<p class="first-time-tip">${language === "hi" ? "साइबर दीदी: पैसे, जानकारी और मन की शांति पर नज़र रखें। सुराग पहचानने के लिए पीले शब्दों पर टैप करें।" : "Cyber Didi: Watch your Money, Data & Peace meters. Tap highlighted clues to spot red flags."}</p>` : ""}
      </section>
      <section class="phone-experience" id="phone-view">${renderSceneBody(session, copy, channels, now)}</section>
    </main>`;
}

function renderMeter(label: string, meter: "money" | "data" | "peace", value: number): string {
  return `<div class="meter-card" data-meter="${meter}" aria-label="${escapeHtml(label)} ${value} of 100"><div class="meter-label"><span>${escapeHtml(label)}</span><strong data-meter-value="${meter}">${value}</strong></div><div class="meter-track" aria-hidden="true"><span data-meter-fill="${meter}" style="width:${value}%"></span></div></div>`;
}

function renderSceneBody(session: LevelSession, copy: Copy, channels: Record<Channel, string>, now: number): string {
  const { text } = session.pack;
  const scene = currentScene(session);
  const sceneText = text.scenes[scene.id];
  const messages = sceneMessages(session, now);
  const actionButtons = renderSceneActions(scene.actions, sceneText.actions, session);
  const messageFeed = renderMessages(messages, sceneText.messages, channels, session, copy);
  if (scene.view === "ringing") {
    const caller = sceneText.messages[scene.messages[0]?.id];
    return `<section class="incoming-call-screen" aria-labelledby="phone-scene-title">
      <div class="caller-hood" aria-hidden="true"><span></span></div>
      <div class="incoming-copy"><p>${copy.channelCall}</p><h1 id="phone-scene-title">${escapeHtml(caller?.speaker ?? copy.channelCall)}</h1><span>${escapeHtml(text.callerNumber)}</span></div>
      <p class="ring-caption">${escapeHtml(caller?.text ?? "")}</p>
      <div class="ring-actions">${actionButtons}</div>
    </section>`;
  }
  if (scene.view === "call") {
    const isLiveChat = scene.channel === "chat";
    const isVideoCall = session.pack.definition.id === 9;
    const variant = currentVariant(session);
    const elapsed = callElapsedSeconds(session, now);
    const hasMore = (variant?.events ?? []).some((e) => e.atSecond > elapsed);
    const widget = renderSceneWidget(session, copy);
    if (isLiveChat) {
      return `<section class="active-call-screen live-chat-screen" aria-labelledby="phone-scene-title">
        <div class="phone-section-title"><span class="app-icon chat-icon" aria-hidden="true">💬</span><div><p>${copy.channelChat}</p><h1 id="phone-scene-title">${escapeHtml(sceneText.title ?? text.title)}</h1></div><span class="chat-status-pill">${hasMore ? (language === "hi" ? "टाइप कर रहे हैं…" : "typing…") : (language === "hi" ? "ऑनलाइन" : "Online")}</span></div>
        <div class="call-feed" id="call-feed" aria-live="polite">${messageFeed || `<p class="call-waiting">…</p>`}${hasMore ? `<p class="typing-bubble">…</p>` : ""}</div>
        ${widget}
        <div class="call-actions">${actionButtons}</div>
      </section>`;
    }
    return `<section class="active-call-screen${isVideoCall ? " video-call-screen" : ""}" aria-labelledby="phone-scene-title">
      <h1 class="sr-only" id="phone-scene-title">${escapeHtml(text.title)} · ${copy.channelCall}</h1>
      ${isVideoCall ? `<div class="video-call-badge">● LIVE VIDEO</div>` : ""}
      <div class="call-avatar-small" aria-hidden="true"><span></span></div>
      <p class="call-caller-number">${escapeHtml(text.callerNumber)}</p>
      <div class="call-feed" id="call-feed" aria-live="polite">${messageFeed || `<p class="call-waiting">…</p>`}</div>
      ${widget}
      <div class="call-actions">${actionButtons}</div>
    </section>`;
  }
  if (scene.view === "reply") {
    return `<section class="reply-screen" aria-labelledby="phone-scene-title"><h1 class="sr-only" id="phone-scene-title">${copy.channelCall}</h1><div class="reply-feed">${messageFeed}</div><div class="reply-actions">${actionButtons}</div></section>`;
  }
  if (scene.view === "feed") {
    const widget = renderSceneWidget(session, copy);
    return `<section class="phone-detail-screen feed-screen" aria-labelledby="phone-scene-title"><div class="phone-section-title"><span class="app-icon feed-icon" aria-hidden="true">≡</span><div><p>${escapeHtml(channels[scene.channel])}</p><h1 id="phone-scene-title">${escapeHtml(sceneText.title ?? text.title)}</h1></div></div>${widget}<div class="message-list feed-items">${messageFeed}</div><div class="phone-action-list">${actionButtons}</div></section>`;
  }
  if (scene.view === "sms") {
    return `<section class="phone-detail-screen sms-screen" aria-labelledby="phone-scene-title"><div class="phone-section-title"><span class="app-icon sms-icon">SMS</span><div><p>${copy.channelSms}</p><h1 id="phone-scene-title">${escapeHtml(sceneText.title ?? text.bankName)}</h1></div></div>
      <div class="message-list sms-feed">${messageFeed}</div><div class="phone-action-list">${actionButtons}</div></section>`;
  }
  if (scene.view === "keypad") {
    const digits = session.enteredOtp.split("").map(() => "●").join(" ");
    return `<section class="phone-detail-screen keypad-screen" aria-labelledby="phone-scene-title"><div class="phone-section-title"><span class="app-icon keypad-icon">#</span><div><p>${copy.channelApp}</p><h1 id="phone-scene-title">${copy.otpPrompt}</h1></div></div>
      <div class="otp-display" aria-label="${session.enteredOtp.length} of 6 digits entered">${digits || "_ _ _ _ _ _"}</div>
      ${session.otpError ? `<p class="otp-error" role="status">${copy.wrongOtp}</p>` : ""}
      <div class="number-pad" aria-label="Practice keypad">${Array.from({ length: 9 }, (_, index) => `<button data-action="keypad-digit" data-digit="${index + 1}" aria-label="${index + 1}">${index + 1}</button>`).join("")}<span></span><button data-action="keypad-digit" data-digit="0" aria-label="0">0</button><button data-action="keypad-backspace" aria-label="${copy.eraseDigit}">⌫</button></div>
      <div class="keypad-submit">${renderSceneActions(scene.actions.filter((action) => action.kind === "submit-otp"), sceneText.actions, session)}</div>
      <div class="phone-action-list">${renderSceneActions(scene.actions.filter((action) => action.kind !== "submit-otp"), sceneText.actions, session)}</div>
    </section>`;
  }
  if (scene.view === "bank") {
    return `<section class="phone-detail-screen bank-screen" aria-labelledby="phone-scene-title"><div class="phone-section-title"><span class="app-icon bank-icon">S</span><div><p>${copy.channelApp}</p><h1 id="phone-scene-title">${escapeHtml(text.bankName)}</h1></div></div>
      <article class="practice-account"><span>${copy.practiceBalance}</span><strong class="practice-balance-value">${session.meters.money}</strong><small>${copy.practiceTag} · sample account</small></article>
      <article class="practice-card"><span>${escapeHtml(text.scenes.bank.messages["bank-card"].speaker)}</span><p>${escapeHtml(text.scenes.bank.messages["bank-card"].text)}</p><strong>${copy.cardNumber}: ${escapeHtml(text.cardNumber)}</strong></article>
      <div class="phone-action-list">${actionButtons}</div>
    </section>`;
  }
  if (scene.view === "debit-sequence") {
    return `<section class="phone-detail-screen debit-screen" aria-labelledby="phone-scene-title"><div class="phone-section-title"><span class="app-icon bank-icon">S</span><div><p>${copy.channelApp}</p><h1 id="phone-scene-title">${escapeHtml(sceneText.title ?? text.bankName)}</h1></div></div>
      <article class="balance-drop" data-terminal="${session.meters.money === 0 ? "true" : "false"}"><span>${copy.practiceBalance}</span><strong class="practice-balance-value">${session.sequenceBalance}</strong><div class="balance-track"><span style="width:${session.sequenceBalance}%"></span></div><small class="debit-status-note">${language === "hi" ? "अगला कदम खुल रहा है…" : "Updating next step…"}</small></article>
      <div class="message-list sequence-feed" id="sequence-feed" aria-live="polite">${messageFeed}</div>
    </section>`;
  }
  return renderOutcomeBody(session, copy, messageFeed);
}

function renderSceneWidget(session: LevelSession, _copy: Copy): string {
  const id = session.pack.definition.id;
  const sceneId = currentScene(session).id;
  const hi = language === "hi";
  const heroLabel = selectedHero === "sunita" ? (hi ? "सुनीता जी" : "Sunita ji") : (hi ? "शर्मा जी" : "Sharma ji");
  if (id === 2 && sceneId === "fake-page") {
    return `<div class="sim-widget kyc-widget">
      <div class="widget-url">🔒 asha-verify.example/kyc</div>
      <div class="widget-form-grid">
        <div><small>${hi ? "नाम" : "Name"}</small><strong>${heroLabel}</strong></div>
        <div><small>${hi ? "मोबाइल" : "Mobile"}</small><strong>98XXX-XX210</strong></div>
        <div><small>${hi ? "खाता" : "Account"}</small><strong>XXXX-4821</strong></div>
        <div><small>${hi ? "स्थिति" : "Status"}</small><strong class="status-warn">${hi ? "बंद होने वाला" : "Expiring"}</strong></div>
      </div>
    </div>`;
  }
  if (id === 3 && sceneId === "qr") {
    return `<div class="sim-widget qr-widget">
      <svg class="qr-svg" viewBox="0 0 36 36" aria-hidden="true"><rect width="36" height="36" rx="4" fill="#fff"/><path d="M4 4h10v10H4zm2 2v6h6V6zm16-2h10v10H22zm2 2v6h6V6zM4 22h10v10H4zm2 2v6h6v-6zm12-10h4v4h-4zm4 4h4v4h-4zm-4 4h4v4h-4zm6 4h6v6h-6zm-6 4h4v2h-4z" fill="#183553"/></svg>
      <div class="qr-details">
        <small>${hi ? "यूपीआई कलेक्ट अनुरोध" : "UPI Collect Request"}</small>
        <strong>${hi ? "राशि: ₹2,000 (आपके खाते से कटेंगे)" : "Pay: ₹2,000 (money goes OUT)"}</strong>
        <span>${hi ? "पाने वाला: अनजान खरीदार" : "To: Unknown Buyer"}</span>
      </div>
    </div>`;
  }
  if (id === 4 && sceneId === "call") {
    return `<div class="sim-widget perm-widget">
      <strong>${hi ? "स्क्रीन शेयरिंग अनुमति?" : "Allow screen sharing?"}</strong>
      <p>${hi ? "QuickHelp आपकी स्क्रीन, ओटीपी और बैंक ऐप देख सकेगा।" : "QuickHelp will be able to view your screen, OTPs, and banking apps."}</p>
    </div>`;
  }
  if (id === 5 && sceneId === "file") {
    return `<div class="sim-widget perm-widget">
      <strong>${hi ? "ऐप इंस्टॉल करें: Invite.apk" : "Install app: Invite.apk?"}</strong>
      <p>${hi ? "माँगी गई अनुमतियाँ: एसएमएस पढ़ें, संपर्क, स्टोरेज (अनजान स्रोत)" : "Requested permissions: Read SMS, Contacts, Storage (Unknown source)"}</p>
    </div>`;
  }
  if (id === 8 && sceneId === "account") {
    return `<div class="sim-widget video-fee-widget">
      <div class="video-player-mock"><span>▶</span><div><strong>${hi ? "देव अरोड़ा प्राइज़ क्लिप" : "Dev Arora Prize Clip"}</strong><small>0:12 / 0:30</small></div></div>
      <div class="fee-summary"><span>${hi ? "प्रोसेसिंग फीस" : "Processing fee"}</span><strong>₹499</strong></div>
    </div>`;
  }
  if (id === 10 && sceneId === "recovery") {
    const steps: Array<[string, string]> = [
      ["save-proof", hi ? "सबूत और UTR सेव करें" : "Save alert & UTR"],
      ["call-1930", hi ? "1930 पर कॉल करें" : "Call 1930"],
      ["contact-bank", hi ? "बैंक से संपर्क करें" : "Contact bank"],
      ["file-report", hi ? "cybercrime.gov.in पर रिपोर्ट" : "Report on cybercrime.gov.in"]
    ];
    return `<div class="sim-widget recovery-checklist">${steps.map(([actionId, label]) => {
      const done = session.actions.includes(actionId);
      return `<span class="recovery-step${done ? " is-done" : ""}">${done ? "✓" : "○"} ${label}</span>`;
    }).join("")}</div>`;
  }
  return "";
}

function renderSceneActions(actions: SceneAction[], labels: Record<string, string>, session: LevelSession): string {
  const scene = currentScene(session);
  return actions.map((action) => {
    if (action.once && session.actions.includes(action.id)) return "";
    if (action.kind === "rewind" && (!session.rewindSnapshot || session.rewindUsed)) return "";
    const kindClass = action.kind === "hang-up" || action.kind === "decline-call" ? " action-danger" : action.kind === "accept-call" ? " action-accept" : action.kind === "rewind" ? " action-rewind" : "";
    const isChatAction = action.id.includes("chat") || action.id.includes("task") || scene.channel === "chat";
    const icon = isChatAction && action.kind === "accept-call" ? "💬" : action.kind === "accept-call" || action.kind === "call-card" || action.kind === "decline-call" || action.kind === "hang-up" ? "☎" : action.kind === "navigate" && action.id.includes("sms") ? "✉" : action.kind === "report" ? "⚑" : action.kind === "rewind" ? "↶" : action.kind === "argue" ? "…" : "→";
    const circle = scene.view === "ringing" && (action.kind === "accept-call" || action.kind === "decline-call");
    return `<button class="device-action action-${escapeHtml(action.kind)}${kindClass}${circle ? " is-round-action" : ""}" data-action="game-action" data-action-id="${escapeHtml(action.id)}" aria-label="${escapeHtml(labels[action.id])}"><span class="action-icon" aria-hidden="true">${icon}</span><span class="action-label">${escapeHtml(labels[action.id])}</span></button>`;
  }).join("");
}

function renderMessages(messages: MessageReference[], localized: Record<string, LocalizedMessage>, channels: Record<Channel, string>, session: LevelSession, copy: Copy): string {
  return messages.map((message) => {
    const messageText = localized[message.id];
    const channel = message.channel ?? "call";
    const body = message.flagKey && messageText.cluePhrase
      ? renderCluePhrase(messageText.text, messageText.cluePhrase, message.flagKey, session, copy)
      : escapeHtml(messageText.text);
    return `<article class="sim-message message-${channel}"><div class="message-meta"><span>${escapeHtml(channels[channel])}</span><span>${escapeHtml(messageText.speaker)}</span></div><p>${body}</p></article>`;
  }).join("");
}

function renderCluePhrase(messageText: string, phrase: string, flagKey: string, session: LevelSession, copy: Copy): string {
  const index = messageText.indexOf(phrase);
  if (index < 0) return escapeHtml(messageText);
  const start = escapeHtml(messageText.slice(0, index));
  const token = escapeHtml(phrase);
  const end = escapeHtml(messageText.slice(index + phrase.length));
  if (session.foundClues.includes(flagKey)) return `${start}<span class="clue-found" aria-label="${copy.clueFound}">${token} ✓</span>${end}`;
  return `${start}<button class="clue-token" data-action="spot-clue" data-flag="${escapeHtml(flagKey)}" aria-label="${copy.spotClue}: ${token}">${token}</button>${end}`;
}

function renderOutcomeBody(session: LevelSession, copy: Copy, messageFeed: string): string {
  const { text } = session.pack;
  const scene = currentScene(session);
  const starsEarned = starsFor(session);
  const stars = [1, 2, 3].map((star) => star <= starsEarned ? "★" : "☆").join(" ");
  const sceneText = text.scenes[scene.id];
  const actionButtons = renderSceneActions(scene.actions, sceneText.actions, session);
  const bestScore = Math.max(bestScoreFor(progress, session.pack.definition.id), session.score);
  const reflection = scene.reflectionKey ? text.reflections?.[scene.reflectionKey] : undefined;
  return `<section class="outcome-screen outcome-${escapeHtml(scene.ending?.kind ?? "safe")}" aria-live="polite">
    <div class="outcome-burst" aria-hidden="true">✦</div><p class="phone-eyebrow">${copy.resultScore}</p>
    <strong class="final-score">${session.score}</strong>
    <small class="best-score-label">${copy.bestScore}: ${bestScore}</small>
    <div class="outcome-stars" aria-label="${starsEarned} ${copy.star}">${stars}</div>
    <div class="outcome-lines">${messageFeed}</div>
    ${reflection ? `<section class="reflection-cards" aria-label="${copy.lessonHeading}"><h2>${copy.lessonHeading}</h2><article><strong>${copy.didWell}</strong><p>${escapeHtml(reflection.didWell)}</p></article><article><strong>${copy.whatCouldGoWrong}</strong><p>${escapeHtml(reflection.risk)}</p></article><article><strong>${copy.oneHabit}</strong><p>${escapeHtml(reflection.habit)}</p></article><article><strong>${copy.realLifeAction}</strong><p>${escapeHtml(reflection.realLife)}</p></article></section>` : ""}
    <button class="scam-flip${scamCardOpen ? " is-open" : ""}" data-action="flip-card" aria-label="${copy.flipCard}" aria-pressed="${scamCardOpen}">
      <span class="scam-card-inner"><span class="scam-card-front"><small>${copy.scamCard}</small><strong>${escapeHtml(text.scamCard.title)}</strong><span class="tap-to-flip">${language === "hi" ? "पलटने के लिए टैप करें" : "Tap to flip"}</span><span class="card-front-mark">✦</span></span>
      <span class="scam-card-back"><strong>${escapeHtml(text.scamCard.title)}</strong><span><b>${copy.trick}:</b> ${escapeHtml(text.scamCard.trick)}</span><span><b>${copy.warning}:</b> ${escapeHtml(text.scamCard.warning)}</span><span><b>${copy.defense}:</b> ${escapeHtml(text.scamCard.defense)}</span></span>
    </span>
    </button>
    <div class="outcome-actions">${actionButtons}<button class="device-action" data-action="back-to-map">${copy.backToMap}</button></div>
  </section>`;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[character] ?? character);
}

async function openLevel(levelId: number): Promise<void> {
  lastRequestedLevel = levelId;
  levelError = "";
  stopGameTicker();
  activeSession = null;
  scamCardOpen = false;
  currentScreen = "level-loading";
  render();
  try {
    const pack = await loadLevel(levelId, language);
    activeSession = startSession(pack);
    currentScreen = "level";
    startGameTicker();
  } catch (error) {
    levelError = error instanceof Error ? error.message : "Unknown level error.";
    currentScreen = "level-error";
  }
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function stopGameTicker(): void {
  if (gameTicker !== null) window.clearInterval(gameTicker);
  gameTicker = null;
}

function startGameTicker(): void {
  stopGameTicker();
  gameTicker = window.setInterval(() => {
    if (!activeSession || currentScreen !== "level") { stopGameTicker(); return; }
    const previousSceneId = activeSession.sceneId;
    activeSession = advanceSession(activeSession);
    if (previousSceneId !== activeSession.sceneId) {
      scamCardOpen = false;
      rememberEnding(activeSession);
      render();
      return;
    }
    syncTimedPhone();
  }, 250);
}

function rememberEnding(session: LevelSession): void {
  if (!currentScene(session).ending) return;
  const levelId = session.pack.definition.id;
  progress = recordLevelEnding(progress, levelId, session.score, starsFor(session));
  saveProgress(progress);
}

function syncTimedPhone(): void {
  if (!activeSession) return;
  const scene = currentScene(activeSession);
  const now = Date.now();
  if (callIsLive(activeSession) && activeSession.callStartedAt !== null) {
    const remaining = Math.max(0, activeSession.pack.definition.callDurationSeconds - callElapsedSeconds(activeSession, now));
    const timeValue = root.querySelector<HTMLElement>("#time-left");
    const timerFill = root.querySelector<HTMLElement>("#timer-fill");
    if (timeValue) timeValue.textContent = String(remaining);
    if (timerFill) timerFill.style.width = `${(remaining / activeSession.pack.definition.callDurationSeconds) * 100}%`;
  }
  const meterLabels = { money: uiCopy[language].money, data: uiCopy[language].personalData, peace: uiCopy[language].peaceOfMind };
  for (const meter of ["money", "data", "peace"] as const) {
    const card = root.querySelector<HTMLElement>(`[data-meter="${meter}"]`);
    const valueNode = root.querySelector<HTMLElement>(`[data-meter-value="${meter}"]`);
    const fillNode = root.querySelector<HTMLElement>(`[data-meter-fill="${meter}"]`);
    if (card) card.setAttribute("aria-label", `${meterLabels[meter]} ${activeSession.meters[meter]} of 100`);
    if (valueNode) valueNode.textContent = String(activeSession.meters[meter]);
    if (fillNode) fillNode.style.width = `${activeSession.meters[meter]}%`;
  }
  if (scene.view === "call") {
    const feed = root.querySelector<HTMLElement>("#call-feed");
    if (feed) {
      const messages = sceneMessages(activeSession, now);
      const key = messages.map((message) => message.id).join("|");
      if (feed.dataset.messageKey !== key) {
        feed.innerHTML = renderMessages(messages, activeSession.pack.text.scenes[scene.id].messages, {
          call: uiCopy[language].channelCall, sms: uiCopy[language].channelSms, chat: uiCopy[language].channelChat,
          app: uiCopy[language].channelApp, email: uiCopy[language].channelEmail
        }, activeSession, uiCopy[language] as Copy);
        feed.dataset.messageKey = key;
      }
    }
  }
  if (scene.view === "debit-sequence") {
    const balanceNodes = root.querySelectorAll<HTMLElement>(".practice-balance-value");
    balanceNodes.forEach((node) => { node.textContent = String(activeSession?.sequenceBalance ?? 0); });
    const balanceTrack = root.querySelector<HTMLElement>(".balance-track span");
    if (balanceTrack) balanceTrack.style.width = `${activeSession.sequenceBalance}%`;
    const feed = root.querySelector<HTMLElement>("#sequence-feed");
    if (feed) {
      const messages = sceneMessages(activeSession, now);
      const key = messages.map((message) => message.id).join("|");
      if (feed.dataset.messageKey !== key) {
        feed.innerHTML = renderMessages(messages, activeSession.pack.text.scenes[scene.id].messages, {
          call: uiCopy[language].channelCall, sms: uiCopy[language].channelSms, chat: uiCopy[language].channelChat,
          app: uiCopy[language].channelApp, email: uiCopy[language].channelEmail
        }, activeSession, uiCopy[language] as Copy);
        feed.dataset.messageKey = key;
      }
    }
  }
}

function playCallFeedback(): void {
  if (soundMuted) return;
  try {
    const audio = new window.AudioContext();
    const volume = audio.createGain();
    volume.gain.value = 0.035;
    volume.connect(audio.destination);
    const tone = audio.createOscillator();
    tone.type = "sine";
    tone.frequency.setValueAtTime(640, audio.currentTime);
    tone.frequency.setValueAtTime(480, audio.currentTime + 0.13);
    tone.connect(volume);
    tone.start();
    tone.stop(audio.currentTime + 0.28);
    window.setTimeout(() => { void audio.close(); }, 400);
  } catch { /* Sound may be unavailable on a device; the game remains playable. */ }
  if ("vibrate" in navigator) navigator.vibrate([100, 45, 100]);
}

function bindSettingsEvents(): void {
  root.querySelector<HTMLElement>(".settings-backdrop")?.addEventListener("click", (event) => {
    if (event.target === event.currentTarget) {
      setSettingsOpen(false);
      render();
    }
  });
  root.querySelector<HTMLSelectElement>("[data-setting='language']")?.addEventListener("change", (event) => {
    const value = (event.currentTarget as HTMLSelectElement).value;
    language = value === "hi" ? "hi" : "en";
    savePreference("cyber-kavach-language", language);
    render();
  });
  root.querySelector<HTMLButtonElement>("[data-action='close-settings']")?.addEventListener("click", () => {
    setSettingsOpen(false);
    render();
  });
  root.querySelector<HTMLButtonElement>("[data-action='settings-sound']")?.addEventListener("click", () => {
    soundMuted = !soundMuted;
    savePreference("cyber-kavach-sound-muted", String(soundMuted));
    render();
  });
}

function bindEvents(): void {
  root.querySelector<HTMLElement>(".settings-backdrop")?.addEventListener("click", (event) => {
    if (event.target === event.currentTarget) {
      setSettingsOpen(false);
      render();
    }
  });
  root.querySelector<HTMLSelectElement>("[data-setting='language']")?.addEventListener("change", (event) => {
    const value = (event.currentTarget as HTMLSelectElement).value;
    language = value === "hi" ? "hi" : "en";
    savePreference("cyber-kavach-language", language);
    render();
  });
  root.querySelector<HTMLElement>(".card-library-backdrop")?.addEventListener("click", (event) => {
    if (event.target === event.currentTarget) {
      scamCardLibraryOpen = false;
      render();
      root.querySelector<HTMLButtonElement>("[data-action='open-scam-cards']")?.focus();
    }
  });
  root.querySelectorAll<HTMLButtonElement>("[data-action]").forEach((button) => {
    button.addEventListener("click", () => {
      const action = button.dataset.action;
      if (action === "open-settings") {
        setSettingsOpen(true);
        render();
        root.querySelector<HTMLButtonElement>("[data-action='close-settings']")?.focus();
      } else if (action === "close-settings") {
        setSettingsOpen(false);
        render();
      } else if (action === "settings-sound") {
        soundMuted = !soundMuted;
        savePreference("cyber-kavach-sound-muted", String(soundMuted));
        render();
      } else if (action === "play") {
        currentScreen = "hero-select";
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (action === "select-hero") {
        selectedHero = button.dataset.hero as Hero;
        savePreference("cyber-kavach-hero", selectedHero);
        render();
      } else if (action === "continue") {
        if (!selectedHero) return;
        currentScreen = "map";
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (action === "change-hero") {
        stopGameTicker();
        activeSession = null;
        currentScreen = "hero-select";
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (action === "previous-chapter" || action === "next-chapter") {
        const direction = action === "next-chapter" ? 1 : -1;
        currentChapterIndex = Math.max(0, Math.min(chapters.length - 1, currentChapterIndex + direction));
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (action === "open-scam-cards") {
        scamCardLibraryOpen = true;
        openedSavedScamCardId = null;
        render();
        root.querySelector<HTMLButtonElement>("[data-action='close-scam-cards']")?.focus();
      } else if (action === "close-scam-cards") {
        scamCardLibraryOpen = false;
        render();
        root.querySelector<HTMLButtonElement>("[data-action='open-scam-cards']")?.focus();
      } else if (action === "flip-saved-scam-card") {
        const levelId = Number(button.dataset.level);
        openedSavedScamCardId = openedSavedScamCardId === levelId ? null : levelId;
        render();
      } else if (action === "home") {
        stopGameTicker();
        activeSession = null;
        setSettingsOpen(false);
        scamCardLibraryOpen = false;
        currentScreen = "home";
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (action === "level" || action === "retry-level") {
        const levelId = Number(button.dataset.level);
        if (implementedLevelIds.has(levelId) && isLevelUnlocked(progress, levelId)) void openLevel(levelId);
      } else if (action === "test-level-open" && levelTestMode) {
        const levelId = Number(root.querySelector<HTMLSelectElement>("[data-test-level]")?.value);
        if (implementedLevelIds.has(levelId)) void openLevel(levelId);
      } else if (action === "game-action" && activeSession) {
        const scene = currentScene(activeSession);
        const selectedAction = scene.actions.find((item) => item.id === button.dataset.actionId);
        if (selectedAction && (selectedAction.kind === "accept-call" || selectedAction.kind === "decline-call")) playCallFeedback();
        rememberEnding(activeSession);
        activeSession = performAction(activeSession, button.dataset.actionId ?? "");
        rememberEnding(activeSession);
        scamCardOpen = false;
        currentScreen = "level";
        render();
        startGameTicker();
      } else if (action === "keypad-digit" && activeSession) {
        const digit = button.dataset.digit;
        if (digit) {
          activeSession = { ...activeSession, enteredOtp: activeSession.enteredOtp.length < 6 ? `${activeSession.enteredOtp}${digit}` : activeSession.enteredOtp, otpError: false };
          render();
        }
      } else if (action === "keypad-backspace" && activeSession) {
        activeSession = backspace(activeSession);
        render();
      } else if (action === "spot-clue" && activeSession) {
        activeSession = spotClue(activeSession, button.dataset.flag ?? "");
        render();
      } else if (action === "flip-card") {
        scamCardOpen = !scamCardOpen;
        render();
      } else if (action === "sound-toggle") {
        soundMuted = !soundMuted;
        savePreference("cyber-kavach-sound-muted", String(soundMuted));
        render();
      } else if (action === "back-to-map") {
        if (activeSession && currentScene(activeSession).ending) {
          const levelId = activeSession.pack.definition.id;
          rememberEnding(activeSession);
          currentChapterIndex = Math.max(0, chapters.findIndex((chapter) => chapter.levels.some((level) => level.id === levelId)));
        }
        stopGameTicker();
        activeSession = null;
        currentScreen = "map";
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  });
}

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (scamCardLibraryOpen) {
      scamCardLibraryOpen = false;
      render();
      root.querySelector<HTMLButtonElement>("[data-action='open-scam-cards']")?.focus();
    } else if (settingsOpen) {
      setSettingsOpen(false);
      render();
    }
  }
});

render();

document.addEventListener("visibilitychange", () => {
  if (!activeSession || currentScreen !== "level") return;
  activeSession = document.hidden ? pauseCall(activeSession) : resumeCall(activeSession);
});
