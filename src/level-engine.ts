import type { Language } from "./content/ui-copy";

export type Channel = "sms" | "chat" | "call" | "app" | "email";
export type MeterName = "money" | "data" | "peace";
export type Meters = Record<MeterName, number>;
export type SceneView = "ringing" | "call" | "reply" | "feed" | "sms" | "keypad" | "bank" | "debit-sequence" | "outcome";
export type ActionKind = "accept-call" | "decline-call" | "navigate" | "argue" | "hang-up" | "call-card" | "report" | "submit-otp" | "rewind";
export type StarRequirement = "survived" | "moneySafe" | "dataSafe" | "reported" | "proofSaved" | "called1930" | "bankContacted" | "helperRejected";

export interface MessageReference {
  id: string;
  channel?: Channel;
  speakerKey: string;
  textKey: string;
  flagKey?: string;
}

export interface SceneAction {
  id: string;
  labelKey: string;
  kind: ActionKind;
  nextSceneId?: string;
  score?: number;
  qualifiers?: string[];
  effects?: Partial<Meters>;
  once?: boolean;
  unsafe?: boolean;
}

export interface SceneTimeout {
  nextSceneId: string;
  score?: number;
  qualifiers?: string[];
  effects?: Partial<Meters>;
}

export interface LevelScene {
  id: string;
  view: SceneView;
  channel: Channel;
  messages: MessageReference[];
  actions: SceneAction[];
  reflectionKey?: string;
  timeout?: SceneTimeout;
  timelineVariants?: Array<{
    id: string;
    events: Array<{ atSecond: number; messageId: string }>;
  }>;
  sequence?: {
    durationMs: number;
    events: Array<{ id: string; afterMs: number; messageId: string; balance?: number; effects?: Partial<Meters> }>;
  };
  completeNextSceneId?: string;
  ending?: { kind: string; qualifiers: string[]; rewindAvailable: boolean };
}

export interface LevelDefinition {
  id: number;
  chapter: string;
  titleKey: string;
  trickType: string;
  startSceneId: string;
  callDurationSeconds: number;
  clueBonus: number;
  initialMeters: Meters;
  scenes: LevelScene[];
  redFlagKeys: string[];
  starRules: Array<{ stars: number; requires: StarRequirement[] }>;
  scamCard: { titleKey: string; trickKey: string; warningKey: string; defenseKey: string };
}

export interface LocalizedMessage { speaker: string; text: string; cluePhrase?: string }
export interface LevelText {
  title: string;
  bankName: string;
  callerNumber: string;
  cardNumber: string;
  fakeOtp: string;
  startingBalance: number;
  scenes: Record<string, { title?: string; messages: Record<string, LocalizedMessage>; actions: Record<string, string> }>;
  reflections?: Record<string, { didWell: string; risk: string; habit: string; realLife: string }>;
  redFlags: Record<string, string>;
  scamCard: { title: string; trick: string; warning: string; defense: string };
}
export interface LevelPack { definition: LevelDefinition; text: LevelText }
export interface LevelSession {
  pack: LevelPack;
  sceneId: string;
  meters: Meters;
  score: number;
  actions: string[];
  qualifiers: string[];
  foundClues: string[];
  attempt: number;
  variantIndex: number;
  callStartedAt: number | null;
  callStoppedAt: number | null;
  callAccepted: boolean;
  callElapsedMs: number;
  callPausedAt: number | null;
  sceneEnteredAt: number;
  enteredOtp: string;
  otpError: boolean;
  sequenceBalance: number;
  sequenceAppliedIds: string[];
  rewindUsed: boolean;
  rewindSnapshot: DecisionSnapshot | null;
}

export interface DecisionSnapshot {
  sceneId: string;
  meters: Meters;
  score: number;
  actions: string[];
  qualifiers: string[];
  enteredOtp: string;
  callAccepted: boolean;
  callElapsedMs: number;
  sequenceBalance: number;
}

const channels = new Set<Channel>(["sms", "chat", "call", "app", "email"]);
const views = new Set<SceneView>(["ringing", "call", "reply", "feed", "sms", "keypad", "bank", "debit-sequence", "outcome"]);
const actionKinds = new Set<ActionKind>(["accept-call", "decline-call", "navigate", "argue", "hang-up", "call-card", "report", "submit-otp", "rewind"]);
const requirements = new Set<StarRequirement>(["survived", "moneySafe", "dataSafe", "reported", "proofSaved", "called1930", "bankContacted", "helperRejected"]);
const meterNames: MeterName[] = ["money", "data", "peace"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function fail(file: string, location: string, detail: string): never { throw new Error(`${file}: ${location} ${detail}`); }
function record(value: unknown, file: string, location: string): Record<string, unknown> {
  if (!isRecord(value)) fail(file, location, "must be an object.");
  return value;
}
function array(value: unknown, file: string, location: string): unknown[] {
  if (!Array.isArray(value)) fail(file, location, "must be an array.");
  return value;
}
function string(value: unknown, file: string, location: string): string {
  if (typeof value !== "string" || value.trim() === "") fail(file, location, "must be a non-empty string.");
  return value;
}
function finite(value: unknown, file: string, location: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) fail(file, location, "must be a finite number.");
  return value;
}
function validateEffects(value: unknown, file: string, location: string): Partial<Meters> {
  const effectRecord = record(value, file, location);
  const effects: Partial<Meters> = {};
  for (const [key, amount] of Object.entries(effectRecord)) {
    if (!meterNames.includes(key as MeterName)) fail(file, `${location}.${key}`, "is not a supported meter.");
    effects[key as MeterName] = finite(amount, file, `${location}.${key}`);
  }
  return effects;
}

async function readJson(path: string): Promise<unknown> {
  let response: Response;
  try { response = await fetch(path); }
  catch { throw new Error(`Could not request ${path}. Check that the game server is running.`); }
  if (!response.ok) throw new Error(`${path} could not be loaded (HTTP ${response.status}).`);
  try { return await response.json() as unknown; }
  catch { throw new Error(`${path} is not valid JSON. Check for a missing comma or quote.`); }
}

function validateDefinition(value: unknown, expectedId: number, file: string): LevelDefinition {
  const root = record(value, file, "level");
  const id = finite(root.id, file, "id");
  if (id !== expectedId || !Number.isInteger(id)) fail(file, "id", `must be the integer ${expectedId}.`);
  string(root.chapter, file, "chapter"); string(root.titleKey, file, "titleKey"); string(root.trickType, file, "trickType");
  const startSceneId = string(root.startSceneId, file, "startSceneId");
  for (const name of ["callDurationSeconds", "clueBonus"]) finite(root[name], file, name);
  const meterRecord = record(root.initialMeters, file, "initialMeters");
  for (const meter of meterNames) {
    const meterValue = finite(meterRecord[meter], file, `initialMeters.${meter}`);
    if (meterValue < 0 || meterValue > 100) fail(file, `initialMeters.${meter}`, "must be between 0 and 100.");
  }

  const sceneValues = array(root.scenes, file, "scenes");
  const sceneIds = new Set<string>();
  for (let sceneIndex = 0; sceneIndex < sceneValues.length; sceneIndex += 1) {
    const scenePath = `scenes[${sceneIndex}]`;
    const scene = record(sceneValues[sceneIndex], file, scenePath);
    const sceneId = string(scene.id, file, `${scenePath}.id`);
    if (sceneIds.has(sceneId)) fail(file, `${scenePath}.id`, `duplicates scene "${sceneId}".`);
    sceneIds.add(sceneId);
    const view = string(scene.view, file, `${scenePath}.view`);
    if (!views.has(view as SceneView)) fail(file, `${scenePath}.view`, "is not a supported simulated phone screen.");
    const channel = string(scene.channel, file, `${scenePath}.channel`);
    if (!channels.has(channel as Channel)) fail(file, `${scenePath}.channel`, "must be sms, chat, call, app, or email.");

    const messageValues = array(scene.messages, file, `${scenePath}.messages`);
    for (let messageIndex = 0; messageIndex < messageValues.length; messageIndex += 1) {
      const messagePath = `${scenePath}.messages[${messageIndex}]`;
      const message = record(messageValues[messageIndex], file, messagePath);
      string(message.id, file, `${messagePath}.id`); string(message.speakerKey, file, `${messagePath}.speakerKey`); string(message.textKey, file, `${messagePath}.textKey`);
      if (message.flagKey !== undefined) string(message.flagKey, file, `${messagePath}.flagKey`);
    }

    const actions = array(scene.actions, file, `${scenePath}.actions`);
    const actionIds = new Set<string>();
    actions.forEach((actionValue, actionIndex) => {
      const actionPath = `${scenePath}.actions[${actionIndex}]`;
      const action = record(actionValue, file, actionPath);
      const actionId = string(action.id, file, `${actionPath}.id`);
      if (actionIds.has(actionId)) fail(file, `${actionPath}.id`, `duplicates action "${actionId}".`);
      actionIds.add(actionId);
      string(action.labelKey, file, `${actionPath}.labelKey`);
      const kind = string(action.kind, file, `${actionPath}.kind`);
      if (!actionKinds.has(kind as ActionKind)) fail(file, `${actionPath}.kind`, "is not a supported phone action.");
      if (action.nextSceneId !== undefined) string(action.nextSceneId, file, `${actionPath}.nextSceneId`);
      if (action.score !== undefined) finite(action.score, file, `${actionPath}.score`);
      if (action.qualifiers !== undefined) array(action.qualifiers, file, `${actionPath}.qualifiers`).forEach((item, index) => string(item, file, `${actionPath}.qualifiers[${index}]`));
      if (action.effects !== undefined) validateEffects(action.effects, file, `${actionPath}.effects`);
      if (action.once !== undefined && typeof action.once !== "boolean") fail(file, `${actionPath}.once`, "must be true or false.");
      if (action.unsafe !== undefined && typeof action.unsafe !== "boolean") fail(file, `${actionPath}.unsafe`, "must be true or false.");
    });

    if (scene.timeout !== undefined) {
      const timeout = record(scene.timeout, file, `${scenePath}.timeout`);
      string(timeout.nextSceneId, file, `${scenePath}.timeout.nextSceneId`);
      if (timeout.score !== undefined) finite(timeout.score, file, `${scenePath}.timeout.score`);
      if (timeout.qualifiers !== undefined) array(timeout.qualifiers, file, `${scenePath}.timeout.qualifiers`).forEach((item, index) => string(item, file, `${scenePath}.timeout.qualifiers[${index}]`));
      if (timeout.effects !== undefined) validateEffects(timeout.effects, file, `${scenePath}.timeout.effects`);
    }

    if (scene.timelineVariants !== undefined) {
      array(scene.timelineVariants, file, `${scenePath}.timelineVariants`).forEach((variantValue, variantIndex) => {
        const variantPath = `${scenePath}.timelineVariants[${variantIndex}]`;
        const variant = record(variantValue, file, variantPath);
        string(variant.id, file, `${variantPath}.id`);
        array(variant.events, file, `${variantPath}.events`).forEach((eventValue, eventIndex) => {
          const eventPath = `${variantPath}.events[${eventIndex}]`;
          const event = record(eventValue, file, eventPath);
          finite(event.atSecond, file, `${eventPath}.atSecond`); string(event.messageId, file, `${eventPath}.messageId`);
        });
      });
    }
    if (scene.sequence !== undefined) {
      const sequence = record(scene.sequence, file, `${scenePath}.sequence`);
      finite(sequence.durationMs, file, `${scenePath}.sequence.durationMs`);
      array(sequence.events, file, `${scenePath}.sequence.events`).forEach((eventValue, eventIndex) => {
        const eventPath = `${scenePath}.sequence.events[${eventIndex}]`;
        const event = record(eventValue, file, eventPath);
        string(event.id, file, `${eventPath}.id`); finite(event.afterMs, file, `${eventPath}.afterMs`); string(event.messageId, file, `${eventPath}.messageId`);
        if (event.balance !== undefined) finite(event.balance, file, `${eventPath}.balance`);
        if (event.effects !== undefined) validateEffects(event.effects, file, `${eventPath}.effects`);
      });
      string(scene.completeNextSceneId, file, `${scenePath}.completeNextSceneId`);
    }
    if (scene.ending !== undefined) {
      const ending = record(scene.ending, file, `${scenePath}.ending`);
      string(ending.kind, file, `${scenePath}.ending.kind`);
      if (typeof ending.rewindAvailable !== "boolean") fail(file, `${scenePath}.ending.rewindAvailable`, "must be true or false.");
      array(ending.qualifiers, file, `${scenePath}.ending.qualifiers`).forEach((item, index) => string(item, file, `${scenePath}.ending.qualifiers[${index}]`));
    }
    if (scene.reflectionKey !== undefined) string(scene.reflectionKey, file, `${scenePath}.reflectionKey`);
  }
  if (!sceneIds.has(startSceneId)) fail(file, "startSceneId", `does not match a scene id: "${startSceneId}".`);
  const destinations = sceneValues.flatMap((sceneValue) => {
    const scene = record(sceneValue, file, "scene");
    const actionTargets = array(scene.actions, file, "scene.actions").flatMap((actionValue) => {
      const action = record(actionValue, file, "scene.action");
      return action.nextSceneId === undefined ? [] : [string(action.nextSceneId, file, "scene.action.nextSceneId")];
    });
    const sequenceTarget = scene.completeNextSceneId === undefined ? [] : [string(scene.completeNextSceneId, file, "scene.completeNextSceneId")];
    const timeoutTarget = scene.timeout === undefined ? [] : [string(record(scene.timeout, file, "scene.timeout").nextSceneId, file, "scene.timeout.nextSceneId")];
    return [...actionTargets, ...sequenceTarget, ...timeoutTarget];
  });
  for (const destination of destinations) if (!sceneIds.has(destination)) fail(file, "scene transition", `does not match a scene id: "${destination}".`);

  array(root.redFlagKeys, file, "redFlagKeys").forEach((key, index) => string(key, file, `redFlagKeys[${index}]`));
  array(root.starRules, file, "starRules").forEach((ruleValue, index) => {
    const rulePath = `starRules[${index}]`;
    const rule = record(ruleValue, file, rulePath);
    const stars = finite(rule.stars, file, `${rulePath}.stars`);
    if (!Number.isInteger(stars) || stars < 1 || stars > 3) fail(file, `${rulePath}.stars`, "must be 1, 2, or 3.");
    array(rule.requires, file, `${rulePath}.requires`).forEach((item, requirementIndex) => {
      const requirement = string(item, file, `${rulePath}.requires[${requirementIndex}]`);
      if (!requirements.has(requirement as StarRequirement)) fail(file, `${rulePath}.requires[${requirementIndex}]`, "is not a supported star requirement.");
    });
  });
  const scamCard = record(root.scamCard, file, "scamCard");
  for (const key of ["titleKey", "trickKey", "warningKey", "defenseKey"]) string(scamCard[key], file, `scamCard.${key}`);
  return root as unknown as LevelDefinition;
}

function validateText(value: unknown, definition: LevelDefinition, file: string): LevelText {
  const root = record(value, file, "text");
  const scenesRaw = record(root.scenes, file, "scenes");
  const reflectionsRaw = root.reflections === undefined ? {} : record(root.reflections, file, "reflections");
  const reflections: NonNullable<LevelText["reflections"]> = {};
  const scenes: LevelText["scenes"] = {};
  for (const scene of definition.scenes) {
    const sceneText = record(scenesRaw[scene.id], file, `scenes.${scene.id}`);
    const messageValues = record(sceneText.messages, file, `scenes.${scene.id}.messages`);
    const actionValues = record(sceneText.actions ?? {}, file, `scenes.${scene.id}.actions`);
    const messages: Record<string, LocalizedMessage> = {};
    for (const message of scene.messages) {
      const messageText = record(messageValues[message.id], file, `scenes.${scene.id}.messages.${message.id}`);
      const localized: LocalizedMessage = {
        speaker: string(messageText.speaker, file, `scenes.${scene.id}.messages.${message.id}.speaker`),
        text: string(messageText.text, file, `scenes.${scene.id}.messages.${message.id}.text`)
      };
      if (message.flagKey) localized.cluePhrase = string(messageText.cluePhrase, file, `scenes.${scene.id}.messages.${message.id}.cluePhrase`);
      messages[message.id] = localized;
    }
    const actions: Record<string, string> = {};
    for (const action of scene.actions) actions[action.id] = string(actionValues[action.id], file, `scenes.${scene.id}.actions.${action.id}`);
    scenes[scene.id] = { title: typeof sceneText.title === "string" ? sceneText.title : undefined, messages, actions };
    if (scene.reflectionKey) {
      const reflection = record(reflectionsRaw[scene.reflectionKey], file, `reflections.${scene.reflectionKey}`);
      reflections[scene.reflectionKey] = {
        didWell: string(reflection.didWell, file, `reflections.${scene.reflectionKey}.didWell`),
        risk: string(reflection.risk, file, `reflections.${scene.reflectionKey}.risk`),
        habit: string(reflection.habit, file, `reflections.${scene.reflectionKey}.habit`),
        realLife: string(reflection.realLife, file, `reflections.${scene.reflectionKey}.realLife`)
      };
    }
  }
  const flags = record(root.redFlags, file, "redFlags");
  const redFlags: Record<string, string> = {};
  for (const key of definition.redFlagKeys) redFlags[key] = string(flags[key], file, `redFlags.${key}`);
  const scamCardRaw = record(root.scamCard, file, "scamCard");
  const text: LevelText = {
    title: string(root[definition.titleKey], file, definition.titleKey),
    bankName: string(root.bankName, file, "bankName"),
    callerNumber: string(root.callerNumber, file, "callerNumber"),
    cardNumber: string(root.cardNumber, file, "cardNumber"),
    fakeOtp: string(root.fakeOtp, file, "fakeOtp"),
    startingBalance: finite(root.startingBalance, file, "startingBalance"),
    scenes,
    reflections,
    redFlags,
    scamCard: {
      title: string(scamCardRaw[definition.scamCard.titleKey], file, `scamCard.${definition.scamCard.titleKey}`),
      trick: string(scamCardRaw[definition.scamCard.trickKey], file, `scamCard.${definition.scamCard.trickKey}`),
      warning: string(scamCardRaw[definition.scamCard.warningKey], file, `scamCard.${definition.scamCard.warningKey}`),
      defense: string(scamCardRaw[definition.scamCard.defenseKey], file, `scamCard.${definition.scamCard.defenseKey}`)
    }
  };
  if (!/^\d{6}$/.test(text.fakeOtp)) fail(file, "fakeOtp", "must be exactly six fictional digits.");
  return text;
}

export async function loadLevel(levelId: number, language: Language): Promise<LevelPack> {
  if (!Number.isInteger(levelId) || levelId < 1) throw new Error("Level id must be a positive whole number.");
  const fileId = String(levelId).padStart(2, "0");
  const definitionPath = `/content/levels/level-${fileId}.json`;
  const textPath = `/content/level-text/${language}/level-${fileId}.json`;
  const definition = validateDefinition(await readJson(definitionPath), levelId, definitionPath);
  const text = validateText(await readJson(textPath), definition, textPath);
  return { definition, text };
}

export function startSession(pack: LevelPack, attempt = 1, now = Date.now()): LevelSession {
  const callScene = pack.definition.scenes.find((scene) => scene.view === "call");
  const variantCount = callScene?.timelineVariants?.length ?? 1;
  return {
    pack, sceneId: pack.definition.startSceneId, meters: { ...pack.definition.initialMeters },
    score: 0, actions: [], qualifiers: [], foundClues: [], attempt,
    variantIndex: Math.max(0, (attempt - 1) % variantCount),
    callStartedAt: null, callStoppedAt: null, callAccepted: false, callElapsedMs: 0, callPausedAt: null, sceneEnteredAt: now,
    enteredOtp: "", otpError: false, sequenceBalance: pack.text.startingBalance,
    sequenceAppliedIds: [], rewindUsed: false, rewindSnapshot: null
  };
}

export function currentScene(session: LevelSession): LevelScene {
  const scene = session.pack.definition.scenes.find((item) => item.id === session.sceneId);
  if (!scene) throw new Error(`Level ${session.pack.definition.id}: scene "${session.sceneId}" is missing.`);
  return scene;
}

export function currentVariant(session: LevelSession) {
  const scene = session.pack.definition.scenes.find((item) => item.view === "call");
  return scene?.timelineVariants?.[session.variantIndex] ?? scene?.timelineVariants?.[0];
}

export function callElapsedSeconds(session: LevelSession, now = Date.now()): number {
  if (!session.callAccepted) return 0;
  const activeSegmentMs = session.callStartedAt === null ? 0 : Math.max(0, (session.callStoppedAt ?? session.callPausedAt ?? now) - session.callStartedAt);
  return Math.max(0, Math.floor((session.callElapsedMs + activeSegmentMs) / 1000));
}

export function callIsLive(session: LevelSession): boolean {
  return session.callAccepted && session.callStoppedAt === null;
}

export function pauseCall(session: LevelSession, now = Date.now()): LevelSession {
  if (!callIsLive(session) || session.callStartedAt === null) return session;
  return {
    ...session,
    callElapsedMs: session.callElapsedMs + Math.max(0, now - session.callStartedAt),
    callStartedAt: null,
    callPausedAt: now
  };
}

export function resumeCall(session: LevelSession, now = Date.now()): LevelSession {
  if (!callIsLive(session) || session.callPausedAt === null) return session;
  return { ...session, callStartedAt: now, callPausedAt: null };
}

function stopCall(session: LevelSession, now: number): LevelSession {
  if (!callIsLive(session)) return session;
  const elapsed = session.callStartedAt === null ? session.callElapsedMs : session.callElapsedMs + Math.max(0, now - session.callStartedAt);
  return { ...session, callElapsedMs: elapsed, callStartedAt: null, callPausedAt: null, callStoppedAt: now };
}

function applyMeterEffects(meters: Meters, effects: Partial<Meters> | undefined): Meters {
  if (!effects) return meters;
  return {
    money: Math.max(0, Math.min(100, meters.money + (effects.money ?? 0))),
    data: Math.max(0, Math.min(100, meters.data + (effects.data ?? 0))),
    peace: Math.max(0, Math.min(100, meters.peace + (effects.peace ?? 0)))
  };
}

function addScore(score: number, change = 0): number {
  return Math.max(0, Math.min(100, score + change));
}

export function advanceSession(session: LevelSession, now = Date.now()): LevelSession {
  const scene = currentScene(session);
  if (scene.view === "debit-sequence" && scene.sequence) {
    const elapsed = now - session.sceneEnteredAt;
    let next: LevelSession = session;
    for (const event of scene.sequence.events) {
      if (event.afterMs > elapsed || next.sequenceAppliedIds.includes(event.id)) continue;
      next = {
        ...next,
        sequenceBalance: event.balance ?? next.sequenceBalance,
        meters: applyMeterEffects(next.meters, event.effects),
        sequenceAppliedIds: [...next.sequenceAppliedIds, event.id]
      };
    }
    if (elapsed >= scene.sequence.durationMs && scene.completeNextSceneId) {
      const moved = moveTo(next, scene.completeNextSceneId, now);
      if (scene.completeNextSceneId === "recovery") {
        return { ...moved, callStartedAt: now, callStoppedAt: null, callAccepted: true, callElapsedMs: 0, callPausedAt: null };
      }
      return moved;
    }
    return next;
  }
  const timedCall = session.pack.definition.scenes.find((item) => (item.view === "call" || item.id === "recovery") && item.timeout);
  if (timedCall?.timeout && currentScene(session).view !== "outcome" && callIsLive(session) && session.callStartedAt !== null && callElapsedSeconds(session, now) >= session.pack.definition.callDurationSeconds) {
    const timeout = timedCall.timeout;
    const stopped = stopCall(session, now);
    return moveTo({
      ...stopped,
      meters: applyMeterEffects(stopped.meters, timeout.effects),
      score: addScore(stopped.score, timeout.score),
      qualifiers: [...new Set([...stopped.qualifiers, ...(timeout.qualifiers ?? [])])]
    }, timeout.nextSceneId, now);
  }
  return session;
}

function moveTo(session: LevelSession, nextSceneId: string, now: number): LevelSession {
  const nextScene = session.pack.definition.scenes.find((scene) => scene.id === nextSceneId);
  return {
    ...session, sceneId: nextSceneId, sceneEnteredAt: now,
    sequenceBalance: nextScene?.view === "debit-sequence" ? session.pack.text.startingBalance : session.sequenceBalance,
    sequenceAppliedIds: nextScene?.view === "debit-sequence" ? [] : session.sequenceAppliedIds,
    otpError: false
  };
}

export function performAction(session: LevelSession, actionId: string, now = Date.now()): LevelSession {
  const advanced = advanceSession(session, now);
  if (advanced.sceneId !== session.sceneId) return advanced;
  session = advanced;
  const scene = currentScene(session);
  const action = scene.actions.find((item) => item.id === actionId);
  if (!action) throw new Error(`Level ${session.pack.definition.id}: action "${actionId}" is not available in scene "${scene.id}".`);
  if (action.once && session.actions.includes(action.id)) return session;
  if (action.kind === "rewind") return rewindSession(session, now);
  const rewindSnapshot = action.unsafe && !session.rewindUsed ? snapshotDecision(session, now) : session.rewindSnapshot;
  let next: LevelSession = {
    ...session,
    actions: [...session.actions, action.id],
    score: addScore(session.score, action.score),
    meters: applyMeterEffects(session.meters, action.effects),
    qualifiers: [...new Set([...session.qualifiers, ...(action.qualifiers ?? [])])],
    rewindSnapshot
  };
  if (action.kind === "submit-otp") return submitOtp(session, session.enteredOtp, now);
  if (!action.nextSceneId) return next;
  if (scene.ending && action.nextSceneId === session.pack.definition.startSceneId) {
    return startSession(session.pack, session.attempt + 1, now);
  }
  if (action.kind === "accept-call") next = { ...next, callStartedAt: now, callStoppedAt: null, callAccepted: true, callElapsedMs: 0, callPausedAt: null };
  if (["decline-call", "hang-up", "call-card", "report"].includes(action.kind) && action.nextSceneId !== scene.id) next = stopCall(next, now);
  if (action.id === "finish-recovery") {
    const doneAll = ["save-proof", "call-1930", "contact-bank", "file-report"].every((id) => next.actions.includes(id));
    return moveTo(stopCall(next, now), doneAll ? "complete" : "partial", now);
  }
  if (action.nextSceneId === scene.id) return next;
  return moveTo(next, action.nextSceneId, now);
}

export function typeDigit(session: LevelSession, digit: string): LevelSession {
  if (!/^\d$/.test(digit) || session.enteredOtp.length >= 6) return session;
  return { ...session, enteredOtp: `${session.enteredOtp}${digit}`, otpError: false };
}
export function backspace(session: LevelSession): LevelSession {
  return { ...session, enteredOtp: session.enteredOtp.slice(0, -1), otpError: false };
}
export function submitOtp(session: LevelSession, entered = session.enteredOtp, now = Date.now()): LevelSession {
  const scene = currentScene(session);
  if (scene.view !== "keypad") return session;
  const action = scene.actions.find((item) => item.kind === "submit-otp");
  if (entered !== session.pack.text.fakeOtp || !action?.nextSceneId) return { ...session, otpError: true };
  const snapshot = snapshotDecision(session, now);
  const next = stopCall({ ...session, actions: [...session.actions, action.id], score: addScore(session.score, action.score), rewindSnapshot: snapshot }, now);
  return advanceSession(moveTo(next, action.nextSceneId, now), now);
}

function snapshotDecision(session: LevelSession, now: number): DecisionSnapshot {
  return {
    sceneId: session.sceneId, meters: { ...session.meters }, score: session.score,
    actions: [...session.actions], qualifiers: [...session.qualifiers], enteredOtp: session.enteredOtp,
    callAccepted: session.callAccepted, callElapsedMs: callElapsedSeconds(session, now) * 1000,
    sequenceBalance: session.sequenceBalance
  };
}

export function rewindSession(session: LevelSession, now = Date.now()): LevelSession {
  const snapshot = session.rewindSnapshot;
  if (!snapshot || session.rewindUsed) return session;
  const maxElapsedForRewind = Math.max(0, (session.pack.definition.callDurationSeconds - 30) * 1000);
  const restoredElapsedMs = Math.min(snapshot.callElapsedMs, maxElapsedForRewind);
  return {
    ...session,
    sceneId: snapshot.sceneId,
    sceneEnteredAt: now,
    meters: { ...snapshot.meters },
    score: snapshot.score,
    actions: [...snapshot.actions],
    qualifiers: [...snapshot.qualifiers],
    enteredOtp: "",
    otpError: false,
    callAccepted: snapshot.callAccepted,
    callElapsedMs: restoredElapsedMs,
    callStartedAt: snapshot.callAccepted ? now : null,
    callStoppedAt: null,
    callPausedAt: null,
    sequenceBalance: snapshot.sequenceBalance,
    sequenceAppliedIds: [],
    rewindUsed: true,
    rewindSnapshot: null
  };
}

export function spotClue(session: LevelSession, flagKey: string): LevelSession {
  if (!session.pack.definition.redFlagKeys.includes(flagKey) || session.foundClues.includes(flagKey)) return session;
  return { ...session, foundClues: [...session.foundClues, flagKey], score: addScore(session.score, session.pack.definition.clueBonus) };
}

export function sceneMessages(session: LevelSession, now = Date.now()): MessageReference[] {
  const scene = currentScene(session);
  if (scene.view === "call") {
    const variant = currentVariant(session);
    const elapsed = callElapsedSeconds(session, now);
    const visibleIds = new Set((variant?.events ?? []).filter((event) => event.atSecond <= elapsed).map((event) => event.messageId));
    return scene.messages.filter((message) => visibleIds.has(message.id));
  }
  if (scene.view === "debit-sequence" && scene.sequence) {
    const elapsed = now - session.sceneEnteredAt;
    const visibleIds = new Set(scene.sequence.events.filter((event) => event.afterMs <= elapsed).map((event) => event.messageId));
    return scene.messages.filter((message) => visibleIds.has(message.id));
  }
  return scene.messages;
}

export function starsFor(session: LevelSession): number {
  const ending = currentScene(session).ending;
  if (!ending || ending.kind === "loss") return 0;
  const initial = session.pack.definition.initialMeters;
  const satisfied = new Set<string>([
    ...ending.qualifiers, ...session.qualifiers,
    ...(session.meters.money >= initial.money ? ["moneySafe"] : []),
    ...(session.meters.data >= initial.data ? ["dataSafe"] : [])
  ]);
  let stars = 0;
  for (const rule of session.pack.definition.starRules) if (rule.requires.every((requirement) => satisfied.has(requirement))) stars = Math.max(stars, rule.stars);
  return stars;
}
