import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";

const file = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const loadTsModule = async (path) => {
  const source = await file(path);
  const js = ts.transpile(source, { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext });
  return import(`data:text/javascript;base64,${Buffer.from(js).toString("base64")}`);
};

globalThis.fetch = async (path) => {
  const requestPath = String(path);
  if (!requestPath.startsWith("/content/")) return new Response("Not found", { status: 404 });
  try { return new Response(await file(`public${requestPath}`), { status: 200 }); }
  catch { return new Response("Not found", { status: 404 }); }
};

const engine = await loadTsModule("src/level-engine.ts");
const progressStore = await loadTsModule("src/progress-store.ts");
const map = JSON.parse(await file("content/level-map.json"));
const expectedLevelIds = Array.from({ length: map.implementedLevelIds.length }, (_, index) => index + 1);
assert.deepEqual(map.implementedLevelIds, expectedLevelIds, "Playable levels must unlock/build in order");
const mapChapterLevels = map.chapters.flatMap((chapter) => chapter.levels.map((level) => level.id));
assert.deepEqual(mapChapterLevels, expectedLevelIds, "Map chapters must show only the 10 implemented levels");

function endingMatches(scene, kind) { return scene.ending?.kind === kind; }

function findRoute(definition, predicate) {
  const queue = [{ sceneId: definition.startSceneId, steps: [], actions: [], unsafe: false, reported: false }];
  const seen = new Set();
  while (queue.length) {
    const current = queue.shift();
    const scene = definition.scenes.find((item) => item.id === current.sceneId);
    if (predicate(scene, current)) return current.steps;
    if (current.steps.length > 15) continue;
    const signature = `${current.sceneId}|${current.unsafe}|${current.reported}|${[...current.actions].sort().join(",")}`;
    if (seen.has(signature)) continue;
    seen.add(signature);
    for (const action of scene.actions) {
      if (!action.nextSceneId) continue;
      if (action.once && current.actions.includes(action.id)) continue;
      queue.push({
        sceneId: action.nextSceneId,
        steps: [...current.steps, { actionId: action.id }],
        actions: [...current.actions, action.id],
        unsafe: current.unsafe || action.unsafe === true,
        reported: current.reported || action.kind === "report"
      });
    }
    if (scene.completeNextSceneId) queue.push({
      sceneId: scene.completeNextSceneId,
      steps: [...current.steps, { complete: true }],
      actions: current.actions,
      unsafe: current.unsafe,
      reported: current.reported
    });
  }
  return null;
}

async function runRoute(pack, steps) {
  let session = engine.startSession(pack, 1, 1_000);
  let now = 1_000;
  for (const step of steps) {
    if (step.complete) {
      const scene = engine.currentScene(session);
      session = engine.advanceSession(session, session.sceneEnteredAt + scene.sequence.durationMs + 1);
      continue;
    }
    const action = engine.currentScene(session).actions.find((item) => item.id === step.actionId);
    assert.ok(action, `Action ${step.actionId} must be available in ${engine.currentScene(session).id}`);
    if (action.kind === "submit-otp") for (const digit of pack.text.fakeOtp) session = engine.typeDigit(session, digit);
    session = engine.performAction(session, action.id, now);
    now += 50;
  }
  return session;
}

const packs = [];
for (const id of expectedLevelIds) {
  const en = await engine.loadLevel(id, "en");
  const hi = await engine.loadLevel(id, "hi");
  const definition = en.definition;
  assert.equal(hi.definition.id, id);
  assert.ok(en.text.title.length > 0 && hi.text.title.length > 0, `Level ${id} needs both titles`);
  assert.ok(en.text.scamCard.title && en.text.scamCard.trick && en.text.scamCard.warning && en.text.scamCard.defense, `Level ${id} needs a complete English scam card`);
  assert.ok(hi.text.scamCard.title && hi.text.scamCard.trick && hi.text.scamCard.warning && hi.text.scamCard.defense, `Level ${id} needs a complete Hindi scam card`);
  const allEnglish = JSON.stringify(en.text);
  const allHindi = JSON.stringify(hi.text);
  assert.doesNotMatch(`${allEnglish}${allHindi}`, /https?:\/\/|<a\b|href\s*=|tel:/i, `Level ${id} must not create real links or calls`);
  assert.match(allEnglish, /official|saved contact|public-safety|no payment|local hub|monthly statement|never to share one-time codes|pay at pickup|service is active|Saturday|volunteer|safety tip/i, `Level ${id} needs a usable safe message or contact`);
  for (const scene of definition.scenes) {
    for (const msg of scene.messages) {
      const enSpeaker = en.text.scenes[scene.id].messages[msg.id]?.speaker ?? "";
      const hiSpeaker = hi.text.scenes[scene.id].messages[msg.id]?.speaker ?? "";
      assert.doesNotMatch(enSpeaker, /\b(fictional|genuine|lookalike)\b/i, `Level ${id} EN speaker "${enSpeaker}" must not give away the answer`);
      assert.doesNotMatch(hiSpeaker, /(काल्पनिक|असली|मिलता-जुलता)/, `Level ${id} HI speaker "${hiSpeaker}" must not give away the answer`);
      assert.notEqual(en.text.scenes[scene.id].messages[msg.id]?.cluePhrase, "only for this game");
    }
  }
  for (const scene of definition.scenes) {
    assert.ok(en.text.scenes[scene.id] && hi.text.scenes[scene.id], `Level ${id} scene ${scene.id} needs English and Hindi text`);
    for (const msg of scene.messages) {
      if (msg.flagKey) {
        for (const [lang, pack] of [["en", en], ["hi", hi]]) {
          const localizedMsg = pack.text.scenes[scene.id].messages[msg.id];
          if (localizedMsg?.cluePhrase) {
            assert.ok(localizedMsg.text.includes(localizedMsg.cluePhrase), `Level ${id} (${lang}) ${scene.id}.${msg.id} cluePhrase "${localizedMsg.cluePhrase}" must be an exact substring of text`);
          }
        }
        const spotted = engine.spotClue(engine.startSession(en, 1, 1_000), msg.flagKey);
        assert.ok(spotted.foundClues.includes(msg.flagKey), `Level ${id} flagKey ${msg.flagKey} must be spottable`);
      }
    }
    for (const action of scene.actions) {
      assert.ok(en.text.scenes[scene.id].actions[action.id], `Level ${id} action ${action.id} needs English text`);
      assert.ok(hi.text.scenes[scene.id].actions[action.id], `Level ${id} action ${action.id} needs Hindi text`);
      if (id < 10 && action.kind === "report") assert.match(en.text.scenes[scene.id].actions[action.id], /Chakshu/i);
    }
    if (scene.reflectionKey) {
      for (const reflection of [en.text.reflections[scene.reflectionKey], hi.text.reflections[scene.reflectionKey]]) {
        assert.ok(reflection?.didWell && reflection.risk && reflection.habit && reflection.realLife, `Level ${id} reflection ${scene.reflectionKey} needs all four cards`);
      }
    }
  }

  const safeRoute = findRoute(definition, (scene, state) => endingMatches(scene, "safe") && !state.unsafe && (id !== 10 || ["save-proof", "call-1930", "contact-bank"].every((step) => state.actions.includes(step))));
  const unsafeRoute = findRoute(definition, (scene, state) => state.unsafe && ["loss", "data", "fee"].includes(scene.ending?.kind));
  const reportRoute = findRoute(definition, (scene, state) => scene.ending?.kind === "reported" && state.reported && (id !== 10 || ["save-proof", "call-1930", "contact-bank", "file-report"].every((step) => state.actions.includes(step))));
  assert.ok(safeRoute, `Level ${id} needs a reachable safe route`);
  assert.ok(unsafeRoute, `Level ${id} needs a reachable unsafe consequence route`);
  assert.ok(reportRoute, `Level ${id} needs a reachable practice report route`);

  const safeRun = await runRoute(en, safeRoute);
  const unsafeRun = await runRoute(en, unsafeRoute);
  const reportRun = await runRoute(en, reportRoute);
  assert.equal(engine.currentScene(safeRun).ending.kind, "safe");
  assert.ok(["loss", "data", "fee"].includes(engine.currentScene(unsafeRun).ending.kind));
  assert.equal(engine.currentScene(reportRun).ending.kind, "reported");
  assert.equal(engine.starsFor(safeRun), 2, `Level ${id} clean safe route must earn two stars`);
  if (engine.currentScene(unsafeRun).ending.kind === "loss" || unsafeRun.score <= 0) {
    assert.equal(engine.starsFor(unsafeRun), 0, `Level ${id} loss or zero-score unsafe route must earn zero stars`);
  } else {
    assert.ok(engine.starsFor(unsafeRun) <= 1, `Level ${id} unsafe consequence route must not earn a clean-route score`);
  }
  assert.equal(engine.starsFor(reportRun), 3, `Level ${id} safe report route must earn three stars`);
  assert.ok(unsafeRun.meters.money < 100 || unsafeRun.meters.data < 100 || unsafeRun.meters.peace < 100, `Level ${id} unsafe route must show a meter consequence`);
  packs.push(en);
  console.log(`Level ${id}: English/Hindi load, safe route, unsafe route, report route, genuine content, and scam card passed.`);
}

const oneStarRoute = ["scroll", "accept", "share-id", "share-demo", "disclosed-hang"].map((actionId) => ({ actionId }));
const oneStar = await runRoute(packs[0], oneStarRoute);
assert.equal(engine.currentScene(oneStar).id, "data-end");
assert.deepEqual(oneStar.meters, { money: 100, data: 70, peace: 100 });
assert.equal(engine.starsFor(oneStar), 1, "Level 1 fictional-ID disclosure route must earn exactly one star");
const otpPath = findRoute(packs[0].definition, (scene, state) => state.unsafe && scene.ending?.kind === "loss");
const otpRun = await runRoute(packs[0], otpPath);
assert.equal(otpRun.meters.money, 0, "Level 1 OTP route must show both simulated debits");
assert.equal(engine.currentScene(otpRun).ending.kind, "loss");
assert.equal(engine.starsFor(otpRun), 0, "Level 1 loss ending must earn zero stars");
const rewound = engine.rewindSession(otpRun, 50_000);
assert.ok(rewound.rewindUsed, "Level 1 debit ending must permit rewind");
assert.equal(rewound.enteredOtp, "", "Rewind must clear entered OTP");
assert.ok(packs[0].definition.callDurationSeconds - engine.callElapsedSeconds(rewound, 50_000) >= 30, "Rewind must restore enough call time");
const keypadScene = packs[0].definition.scenes.find((s) => s.id === "keypad");
assert.ok(keypadScene.actions.some((a) => a.kind === "hang-up"), "Level 1 keypad must allow hanging up");
assert.ok(packs[8].definition.scenes.find((s) => s.id === "reported").actions.some((a) => a.id === "replay"), "Level 9 reported ending must have Replay");
assert.ok(packs[9].definition.scenes.find((s) => s.id === "complete").actions.some((a) => a.id === "replay"), "Level 10 complete ending must have Replay");
console.log("Level 1: one-star demo disclosure and OTP debit/rewind passed.");

const level10Rev = await runRoute(packs[9], [
  { complete: true },
  { actionId: "file-report" },
  { actionId: "contact-bank" },
  { actionId: "call-1930" },
  { actionId: "save-proof" },
  { actionId: "finish-recovery" }
]);
assert.equal(engine.currentScene(level10Rev).id, "complete", "Level 10 must allow any order of recovery actions");
console.log("Level 10: custom recovery action order passed.");

let session = engine.startSession(packs[0], 1, 1_000);
session = engine.performAction(session, "scroll", 1_000);
session = engine.performAction(session, "accept", 1_100);
session = engine.pauseCall(session, 2_100);
assert.equal(engine.callElapsedSeconds(session, 20_000), 1, "Paused call time must not increase in the background/settings");
session = engine.resumeCall(session, 20_000);
assert.equal(engine.callElapsedSeconds(session, 20_500), 1);
assert.equal(engine.callElapsedSeconds(session, 21_100), 2);
console.log("Live-call timer: pause and resume behavior passed.");

const memory = new Map();
const storage = { getItem: (key) => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value) };
let progress = progressStore.loadProgress(storage);
progress = progressStore.recordLevelEnding(progress, 1, 82, 2);
assert.ok(progressStore.saveProgress(progress, storage));
progress = progressStore.loadProgress(storage);
assert.ok(progressStore.isLevelUnlocked(progress, 2));
assert.equal(progressStore.bestScoreFor(progress, 1), 82);
assert.equal(progressStore.bestStarsFor(progress, 1), 2);
assert.ok(progress.unlockedScamCardIds.includes(1));
const replay = progressStore.recordLevelEnding(progress, 1, 30, 1);
assert.equal(progressStore.bestScoreFor(replay, 1), 82);
assert.equal(progressStore.bestStarsFor(replay, 1), 2);
memory.set(progressStore.PROGRESS_STORAGE_KEY, "{broken");
assert.deepEqual(progressStore.loadProgress(storage), progressStore.createInitialProgress());
const unavailable = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } };
assert.deepEqual(progressStore.loadProgress(unavailable), progressStore.createInitialProgress());
assert.equal(progressStore.saveProgress(progress, unavailable), false);
console.log("Progress: unlock, persistence, replay bests, scam card, and corrupt/unavailable storage passed.");
