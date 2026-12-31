import levelMap from "../content/level-map.json";
import { uiCopy, type Language } from "./content/ui-copy";
import { advanceSession, backspace, callElapsedSeconds, currentScene, loadLevel, performAction, sceneMessages, spotClue, startSession, starsFor, type Channel, type LevelSession, type LocalizedMessage, type MessageReference } from "./level-engine";
import "./style.css";

type Hero = "sharma" | "sunita";
type Copy = { [Key in keyof typeof uiCopy.en]: string };
type Level = { id: number; title: string };
type Chapter = { id: string; titleKey: keyof typeof uiCopy.en; levels: Level[] };
type Screen = "home" | "hero-select" | "map" | "level-loading" | "level" | "level-error";

const chapters = levelMap.chapters as Chapter[];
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
let selectedHero: Hero | null = null;
let currentScreen: Screen = "home";
let notice = "";
let activeSession: LevelSession | null = null;
let levelError = "";
let lastRequestedLevel = 1;
let gameTicker: number | null = null;
let soundMuted = readPreference("cyber-kavach-sound-muted") === "true";
let scamCardOpen = false;
let settingsOpen = false;

if (!app) throw new Error("App root #app was not found.");
const root: HTMLDivElement = app;

function render(): void {
  const copy = uiCopy[language] as Copy;
  document.documentElement.lang = language;
  switch (currentScreen) {
    case "home": root.innerHTML = renderHome(copy); break;
    case "hero-select": root.innerHTML = renderHeroSelect(copy); break;
    case "map": root.innerHTML = renderMap(copy); break;
    case "level-loading": root.innerHTML = renderLoading(copy); break;
    case "level-error": root.innerHTML = renderLevelError(copy); break;
    case "level": root.innerHTML = activeSession ? renderLevel(activeSession, copy) : renderLevelError(copy); break;
  }
  if (settingsOpen) root.insertAdjacentHTML("beforeend", renderSettings(copy));
  bindEvents();
}

function renderHome(copy: Copy): string {
  return `
    <main class="landing-screen" aria-labelledby="landing-title">
      <picture class="landing-art" aria-hidden="true">
        <source media="(max-width: 600px)" srcset="/images/home-phone.webp" type="image/webp" />
        <img src="/images/home-wide.webp" alt="" fetchpriority="high" />
      </picture>
      <div class="landing-shade" aria-hidden="true"></div>
      <div class="landing-shield-glow" aria-hidden="true"></div>
      <svg class="landing-thread-pulse" viewBox="0 0 280 100" aria-hidden="true">
        <g class="threads-wide"><path d="M0 72 C65 53 125 60 180 48 S235 32 280 22" /><path d="M0 91 C70 72 132 80 190 64 S240 48 280 42" /></g>
        <g class="threads-phone"><path d="M0 94 C58 72 104 53 149 41 S225 16 280 7" /><path d="M0 100 C60 88 112 70 160 58 S225 36 280 26" /></g>
      </svg>
      <header class="landing-toolbar">${settingsButton(copy, true)}</header>
      <section class="landing-copy">
        <h1 id="landing-title">${copy.landingTitle}</h1>
        <p>${copy.landingSubtitle}</p>
      </section>
      <button class="landing-play" data-action="play">${copy.play}</button>
    </main>`;
}

function renderHeroSelect(copy: Copy): string {
  return `
    <main class="page-shell home-screen">
      <header class="topbar">
        <button class="brand brand-button" data-action="home" aria-label="${copy.brand}, ${copy.returnHome}">
          <span class="brand-mark" aria-hidden="true">K</span><span>${copy.brand}</span>
        </button>
        ${settingsButton(copy)}
      </header>
      <section class="hero-section" aria-labelledby="hero-title">
        <div class="section-heading">
          <div><p class="eyebrow">${copy.chooseHero}</p><h1 id="hero-title">${copy.heroPrompt}</h1></div>
          <span class="step-pill">01 <span aria-hidden="true">/</span> 02</span>
        </div>
        <div class="hero-options" role="group" aria-label="${copy.heroPrompt}">
          ${heroCard("sharma", copy.sharma, copy.sharmaDetail, selectedHero === "sharma")}
          ${heroCard("sunita", copy.sunita, copy.sunitaDetail, selectedHero === "sunita")}
        </div>
        <p class="inline-notice" role="status">${notice}</p>
        <button class="primary-button" data-action="continue">${copy.continue}<span aria-hidden="true">→</span></button>
        <p class="privacy-note"><span aria-hidden="true">◈</span>${copy.practiceOnly}</p>
      </section>
      <footer class="site-footer"><span>${copy.brand}</span><span>${copy.mapFooter}</span></footer>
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
        <button class="brand brand-button" data-action="home" aria-label="${copy.brand}, ${copy.returnHome}">
          <span class="brand-mark" aria-hidden="true">K</span><span>${copy.brand}</span>
        </button>
        <div class="map-top-actions"><button class="quiet-button" data-action="change-hero">${copy.changeHero}</button>${settingsButton(copy)}</div>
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
  const now = Date.now();
  const callIsLive = session.callStartedAt !== null && session.callStoppedAt === null;
  const secondsLeft = callIsLive ? Math.max(0, definition.callDurationSeconds - callElapsedSeconds(session, now)) : definition.callDurationSeconds;
  const progress = callIsLive ? Math.max(0, (secondsLeft / definition.callDurationSeconds) * 100) : 100;
  const channels: Record<Channel, string> = {
    call: copy.channelCall, sms: copy.channelSms, chat: copy.channelChat, app: copy.channelApp, email: copy.channelEmail
  };
  return `
    <main class="page-shell game-screen">
      <header class="topbar game-topbar">
        <span class="brand"><span class="brand-mark" aria-hidden="true">K</span><span>${copy.brand}</span></span>
        <div class="game-top-actions">
          <button class="sound-toggle" data-action="sound-toggle" aria-label="${soundMuted ? copy.unmuteSound : copy.muteSound}" aria-pressed="${soundMuted}">${soundMuted ? "🔇" : "🔊"}</button>
          <button class="quiet-button" data-action="back-to-map">${copy.backToMap}</button>
        </div>
      </header>
      <section class="game-heading">
        <div><p class="eyebrow">${copy.chapterLevel} · ${escapeHtml(definition.trickType)}</p><h1>${escapeHtml(text.title)}</h1></div>
        <span class="practice-badge">${copy.simulation}</span>
      </section>
      <section class="play-hud" aria-label="${copy.score}">
        <div class="score-chip"><span>${copy.score}</span><strong id="score-value">${session.score}</strong></div>
        ${callIsLive ? `<div class="timer-chip" role="timer" aria-label="${copy.timeLeft}"><span>${copy.timeLeft}</span><strong id="time-left">${secondsLeft}</strong><span class="timer-unit">s</span><div class="timer-track" aria-hidden="true"><span id="timer-fill" style="width:${progress}%"></span></div></div>` : ""}
      </section>
      <section class="phone-frame game-phone" aria-label="${copy.practicePhone}">
        <div class="phone-speaker" aria-hidden="true"></div>
        <div class="phone-status"><span>9:41</span><span class="simulation-pill">${copy.simulation}</span></div>
        <div class="phone-appbar"><strong>${copy.practicePhone}</strong><span class="phone-safety">${copy.reportPracticeOnly}</span></div>
        <div class="phone-view" id="phone-view">${renderSceneBody(session, copy, channels, now)}</div>
      </section>
      <p class="practice-footer"><span aria-hidden="true">◈</span>${copy.simulatedOnly}</p>
    </main>`;
}

function renderSceneBody(session: LevelSession, copy: Copy, channels: Record<Channel, string>, now: number): string {
  const { text } = session.pack;
  const scene = currentScene(session);
  const sceneText = text.scenes[scene.id];
  const messages = sceneMessages(session, now);
  const actionButtons = renderSceneActions(scene.actions, sceneText.actions);
  const messageFeed = renderMessages(messages, sceneText.messages, channels, session, copy);
  if (scene.view === "ringing") {
    const caller = sceneText.messages[scene.messages[0]?.id];
    return `<section class="ringing-screen" aria-labelledby="phone-scene-title">
      <div class="ring-orbit" aria-hidden="true"><span>☎</span></div>
      <p class="phone-eyebrow">${copy.simulation}</p><h2 id="phone-scene-title">${escapeHtml(caller?.speaker ?? copy.channelCall)}</h2>
      <p class="caller-number">${escapeHtml(text.callerNumber)}</p><p class="ring-caption">${escapeHtml(caller?.text ?? "")}</p>
      <div class="ring-actions">${actionButtons}</div>
    </section>`;
  }
  if (scene.view === "call") {
    return `<section class="active-call-screen" aria-labelledby="phone-scene-title">
      <div class="call-person"><span class="caller-avatar" aria-hidden="true">?</span><div><h2 id="phone-scene-title">${escapeHtml(text.callerNumber)}</h2><p>${copy.channelCall} · ${copy.simulation}</p></div></div>
      <div class="message-list call-feed" id="call-feed" aria-live="polite">${messageFeed || `<p class="call-waiting">…</p>`}</div>
      <div class="call-actions">${actionButtons}</div>
    </section>`;
  }
  if (scene.view === "sms") {
    return `<section class="sms-screen" aria-labelledby="phone-scene-title"><div class="phone-section-title"><span class="app-icon sms-icon">SMS</span><div><p>${copy.channelSms}</p><h2 id="phone-scene-title">${escapeHtml(text.bankName)} · ${copy.simulation}</h2></div></div>
      <div class="message-list sms-feed">${messageFeed}</div><div class="phone-action-list">${actionButtons}</div></section>`;
  }
  if (scene.view === "keypad") {
    const digits = session.enteredOtp.split("").map(() => "●").join(" ");
    return `<section class="keypad-screen" aria-labelledby="phone-scene-title"><div class="phone-section-title"><span class="app-icon keypad-icon">#</span><div><p>${copy.channelApp}</p><h2 id="phone-scene-title">${copy.otpPrompt}</h2></div></div>
      <div class="otp-display" aria-label="${session.enteredOtp.length} of 6 digits entered">${digits || "_ _ _ _ _ _"}</div>
      ${session.otpError ? `<p class="otp-error" role="status">${copy.wrongOtp}</p>` : ""}
      <div class="number-pad" aria-label="Practice keypad">${Array.from({ length: 9 }, (_, index) => `<button data-action="keypad-digit" data-digit="${index + 1}" aria-label="${index + 1}">${index + 1}</button>`).join("")}<span></span><button data-action="keypad-digit" data-digit="0" aria-label="0">0</button><button data-action="keypad-backspace" aria-label="${copy.eraseDigit}">⌫</button></div>
      <div class="keypad-submit">${renderSceneActions(scene.actions.filter((action) => action.kind === "submit-otp"), sceneText.actions)}</div>
      <div class="phone-action-list">${renderSceneActions(scene.actions.filter((action) => action.kind !== "submit-otp"), sceneText.actions)}</div>
    </section>`;
  }
  if (scene.view === "bank") {
    return `<section class="bank-screen" aria-labelledby="phone-scene-title"><div class="phone-section-title"><span class="app-icon bank-icon">S</span><div><p>${copy.channelApp}</p><h2 id="phone-scene-title">${escapeHtml(text.bankName)}</h2></div></div>
      <article class="practice-account"><span>${copy.practiceBalance}</span><strong class="practice-balance-value">${session.pack.text.startingBalance}</strong><small>${copy.simulation} · fictional account</small></article>
      <article class="practice-card"><span>${escapeHtml(text.scenes.bank.messages["bank-card"].speaker)}</span><p>${escapeHtml(text.scenes.bank.messages["bank-card"].text)}</p><strong>${copy.cardNumber}: ${escapeHtml(text.cardNumber)}</strong></article>
      <div class="phone-action-list">${actionButtons}</div>
    </section>`;
  }
  if (scene.view === "debit-sequence") {
    return `<section class="debit-screen" aria-labelledby="phone-scene-title"><div class="phone-section-title"><span class="app-icon bank-icon">S</span><div><p>${copy.channelApp}</p><h2 id="phone-scene-title">${escapeHtml(text.bankName)} · ${copy.simulation}</h2></div></div>
      <article class="balance-drop"><span>${copy.practiceBalance}</span><strong class="practice-balance-value">${session.sequenceBalance}</strong><div class="balance-track"><span style="width:${session.sequenceBalance}%"></span></div></article>
      <div class="message-list sequence-feed" id="sequence-feed" aria-live="polite">${messageFeed}</div>
    </section>`;
  }
  return renderOutcomeBody(session, copy, messageFeed);
}

function renderSceneActions(actions: Array<{ id: string; kind: string }>, labels: Record<string, string>): string {
  return actions.map((action) => {
    const kindClass = action.kind === "hang-up" || action.kind === "decline-call" ? " action-danger" : action.kind === "accept-call" ? " action-accept" : "";
    return `<button class="device-action${kindClass}" data-action="game-action" data-action-id="${escapeHtml(action.id)}">${escapeHtml(labels[action.id])}</button>`;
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
  const actionButtons = renderSceneActions(scene.actions, sceneText.actions);
  return `<section class="outcome-screen outcome-${escapeHtml(scene.ending?.kind ?? "safe")}" aria-live="polite">
    <div class="outcome-burst" aria-hidden="true">✦</div><p class="phone-eyebrow">${copy.resultScore}</p>
    <strong class="final-score">${session.score}</strong>
    <div class="outcome-stars" aria-label="${starsEarned} ${copy.star}">${stars}</div>
    <div class="outcome-lines">${messageFeed}</div>
    <button class="scam-flip${scamCardOpen ? " is-open" : ""}" data-action="flip-card" aria-label="${copy.flipCard}" aria-pressed="${scamCardOpen}">
      <span class="scam-card-inner"><span class="scam-card-front"><small>${copy.scamCard}</small><strong>${escapeHtml(text.scamCard.title)}</strong><span class="card-front-mark">✦</span></span>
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
      scamCardOpen = Boolean(currentScene(activeSession).ending);
      render();
      return;
    }
    syncTimedPhone();
  }, 250);
}

function syncTimedPhone(): void {
  if (!activeSession) return;
  const scene = currentScene(activeSession);
  const now = Date.now();
  if (activeSession.callStartedAt !== null && activeSession.callStoppedAt === null) {
    const remaining = Math.max(0, activeSession.pack.definition.callDurationSeconds - callElapsedSeconds(activeSession, now));
    const timeValue = root.querySelector<HTMLElement>("#time-left");
    const timerFill = root.querySelector<HTMLElement>("#timer-fill");
    if (timeValue) timeValue.textContent = String(remaining);
    if (timerFill) timerFill.style.width = `${(remaining / activeSession.pack.definition.callDurationSeconds) * 100}%`;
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

function bindEvents(): void {
  root.querySelector<HTMLElement>(".settings-backdrop")?.addEventListener("click", (event) => {
    if (event.target === event.currentTarget) {
      settingsOpen = false;
      render();
    }
  });
  root.querySelector<HTMLSelectElement>("[data-setting='language']")?.addEventListener("change", (event) => {
    const value = (event.currentTarget as HTMLSelectElement).value;
    language = value === "hi" ? "hi" : "en";
    savePreference("cyber-kavach-language", language);
    render();
  });
  root.querySelectorAll<HTMLButtonElement>("[data-action]").forEach((button) => {
    button.addEventListener("click", () => {
      const action = button.dataset.action;
      if (action === "open-settings") {
        settingsOpen = true;
        render();
        root.querySelector<HTMLButtonElement>("[data-action='close-settings']")?.focus();
      } else if (action === "close-settings") {
        settingsOpen = false;
        render();
      } else if (action === "settings-sound") {
        soundMuted = !soundMuted;
        savePreference("cyber-kavach-sound-muted", String(soundMuted));
        render();
      } else if (action === "play") {
        notice = "";
        currentScreen = "hero-select";
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (action === "select-hero") {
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
      } else if (action === "change-hero") {
        stopGameTicker();
        activeSession = null;
        notice = "";
        currentScreen = "hero-select";
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (action === "home") {
        stopGameTicker();
        activeSession = null;
        notice = "";
        settingsOpen = false;
        currentScreen = "home";
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (action === "level" || action === "retry-level") {
        void openLevel(Number(button.dataset.level));
      } else if (action === "game-action" && activeSession) {
        const scene = currentScene(activeSession);
        const selectedAction = scene.actions.find((item) => item.id === button.dataset.actionId);
        if (selectedAction && (selectedAction.kind === "accept-call" || selectedAction.kind === "decline-call")) playCallFeedback();
        const wasEnding = Boolean(scene.ending);
        activeSession = performAction(activeSession, button.dataset.actionId ?? "");
        if (wasEnding) scamCardOpen = false;
        else scamCardOpen = Boolean(currentScene(activeSession).ending);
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
  if (event.key === "Escape" && settingsOpen) {
    settingsOpen = false;
    render();
  }
});

render();
