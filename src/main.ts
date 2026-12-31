import levelMap from "../content/level-map.json";
import { uiCopy, type Language } from "./content/ui-copy";
import "./style.css";

type Hero = "sharma" | "sunita";
type Copy = { [Key in keyof typeof uiCopy.en]: string };
type Level = { id: number; title: string };
type Chapter = { id: string; titleKey: keyof typeof uiCopy.en; levels: Level[] };

const chapters = levelMap.chapters as Chapter[];
const app = document.querySelector<HTMLDivElement>("#app");
let language: Language = "en";
let selectedHero: Hero | null = null;
let currentScreen: "home" | "map" = "home";
let notice = "";

if (!app) throw new Error("App root #app was not found.");
const root: HTMLDivElement = app;

function render(): void {
  const copy = uiCopy[language];
  root.innerHTML = currentScreen === "home" ? renderHome(copy) : renderMap(copy);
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
        ${chapter.levels.map((level) => renderLevel(level, copy)).join("")}
      </ol>
    </section>`;
}

function renderLevel(level: Level, copy: Copy): string {
  const unlocked = level.id === 1;
  const number = String(level.id).padStart(2, "0");
  return `
    <li>
      <button class="level-card${unlocked ? " level-unlocked" : " level-locked"}" data-action="level" data-level="${level.id}" ${unlocked ? "" : "disabled"} aria-label="${copy.level} ${level.id}: ${level.title}, ${unlocked ? copy.unlocked : copy.locked}">
        <span class="level-number">${number}</span>
        <span class="level-copy"><strong>${level.title}</strong><small>${copy.level} ${level.id}</small></span>
        <span class="level-state" aria-hidden="true">${unlocked ? "→" : "⌑"}</span>
      </button>
    </li>`;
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
      } else if (action === "level") {
        notice = uiCopy[language].levelComing;
        render();
      }
    });
  });
}

render();
