import type { Language } from "./content/ui-copy";

export type Channel = "sms" | "chat" | "call" | "app" | "email";
export type MeterName = "money" | "data" | "peace";
export type Meters = Record<MeterName, number>;
export type StarRequirement = "survived" | "moneySafe" | "dataSafe" | "reported";

export interface MessageReference {
  id: string;
  channel?: Channel;
  speakerKey: string;
  textKey: string;
}

export interface LevelChoice {
  id: string;
  labelKey: string;
  effects: Meters;
  nextSceneId: string;
  actions?: string[];
}

export interface LevelScene {
  id: string;
  channel: Channel;
  messages: MessageReference[];
  choices: LevelChoice[];
  ending?: {
    kind: string;
    qualifiers: string[];
    rewindAvailable: boolean;
  };
}

export interface LevelDefinition {
  id: number;
  chapter: string;
  titleKey: string;
  trickType: string;
  startSceneId: string;
  initialMeters: Meters;
  scenes: LevelScene[];
  redFlagKeys: string[];
  lessonKey: string;
  safeActionKey: string;
  starRules: Array<{ stars: number; requires: StarRequirement[] }>;
  scamCard: {
    titleKey: string;
    trickKey: string;
    warningKey: string;
    defenseKey: string;
  };
}

export interface LocalizedMessage {
  speaker: string;
  text: string;
}

export interface LevelText {
  title: string;
  callerNumber: string;
  scenes: Record<string, {
    messages: Record<string, LocalizedMessage>;
    choices: Record<string, string>;
  }>;
  outcomes: Record<string, { title: string; body: string }>;
  redFlags: Record<string, string>;
  lesson: string;
  safeAction: string;
  scamCard: { title: string; trick: string; warning: string; defense: string };
}

export interface LevelPack {
  definition: LevelDefinition;
  text: LevelText;
}

export interface LevelSession {
  pack: LevelPack;
  sceneId: string;
  meters: Meters;
  actions: string[];
  attempt: number;
}

const channels = new Set<Channel>(["sms", "chat", "call", "app", "email"]);
const requirements = new Set<StarRequirement>(["survived", "moneySafe", "dataSafe", "reported"]);
const meterNames: MeterName[] = ["money", "data", "peace"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function fail(file: string, location: string, detail: string): never {
  throw new Error(`${file}: ${location} ${detail}`);
}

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

function number(value: unknown, file: string, location: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) fail(file, location, "must be a finite number.");
  return value;
}

async function readJson(path: string): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(path);
  } catch {
    throw new Error(`Could not request ${path}. Check that the game server is running.`);
  }
  if (!response.ok) throw new Error(`${path} could not be loaded (HTTP ${response.status}).`);
  try {
    return await response.json() as unknown;
  } catch {
    throw new Error(`${path} is not valid JSON. Check for a missing comma or quote.`);
  }
}

function validateDefinition(value: unknown, expectedId: number, file: string): LevelDefinition {
  const root = record(value, file, "level");
  const id = number(root.id, file, "id");
  if (id !== expectedId || !Number.isInteger(id)) fail(file, "id", `must be the integer ${expectedId}.`);
  string(root.chapter, file, "chapter");
  string(root.titleKey, file, "titleKey");
  string(root.trickType, file, "trickType");
  const startSceneId = string(root.startSceneId, file, "startSceneId");
  const meterRecord = record(root.initialMeters, file, "initialMeters");
  for (const meter of meterNames) {
    const value = number(meterRecord[meter], file, `initialMeters.${meter}`);
    if (value < 0 || value > 100) fail(file, `initialMeters.${meter}`, "must be between 0 and 100.");
  }

  const sceneValues = array(root.scenes, file, "scenes");
  const sceneIds = new Set<string>();
  for (let sceneIndex = 0; sceneIndex < sceneValues.length; sceneIndex += 1) {
    const scenePath = `scenes[${sceneIndex}]`;
    const scene = record(sceneValues[sceneIndex], file, scenePath);
    const sceneId = string(scene.id, file, `${scenePath}.id`);
    if (sceneIds.has(sceneId)) fail(file, `${scenePath}.id`, `duplicates scene "${sceneId}".`);
    sceneIds.add(sceneId);
    const channel = string(scene.channel, file, `${scenePath}.channel`);
    if (!channels.has(channel as Channel)) fail(file, `${scenePath}.channel`, "must be sms, chat, call, app, or email.");

    const messageValues = array(scene.messages, file, `${scenePath}.messages`);
    for (let messageIndex = 0; messageIndex < messageValues.length; messageIndex += 1) {
      const messagePath = `${scenePath}.messages[${messageIndex}]`;
      const message = record(messageValues[messageIndex], file, messagePath);
      string(message.id, file, `${messagePath}.id`);
      string(message.speakerKey, file, `${messagePath}.speakerKey`);
      string(message.textKey, file, `${messagePath}.textKey`);
      if (message.channel !== undefined && !channels.has(string(message.channel, file, `${messagePath}.channel`) as Channel)) {
        fail(file, `${messagePath}.channel`, "must be sms, chat, call, app, or email.");
      }
    }

    const choiceValues = array(scene.choices, file, `${scenePath}.choices`);
    const choiceIds = new Set<string>();
    for (let choiceIndex = 0; choiceIndex < choiceValues.length; choiceIndex += 1) {
      const choicePath = `${scenePath}.choices[${choiceIndex}]`;
      const choice = record(choiceValues[choiceIndex], file, choicePath);
      const choiceId = string(choice.id, file, `${choicePath}.id`);
      if (choiceIds.has(choiceId)) fail(file, `${choicePath}.id`, `duplicates choice "${choiceId}" in this scene.`);
      choiceIds.add(choiceId);
      string(choice.labelKey, file, `${choicePath}.labelKey`);
      string(choice.nextSceneId, file, `${choicePath}.nextSceneId`);
      const effects = record(choice.effects, file, `${choicePath}.effects`);
      for (const meter of meterNames) number(effects[meter], file, `${choicePath}.effects.${meter}`);
      if (choice.actions !== undefined) {
        array(choice.actions, file, `${choicePath}.actions`).forEach((action, actionIndex) => string(action, file, `${choicePath}.actions[${actionIndex}]`));
      }
    }

    if (scene.ending !== undefined) {
      const ending = record(scene.ending, file, `${scenePath}.ending`);
      string(ending.kind, file, `${scenePath}.ending.kind`);
      if (typeof ending.rewindAvailable !== "boolean") fail(file, `${scenePath}.ending.rewindAvailable`, "must be true or false.");
      array(ending.qualifiers, file, `${scenePath}.ending.qualifiers`).forEach((qualifier, qualifierIndex) => {
        string(qualifier, file, `${scenePath}.ending.qualifiers[${qualifierIndex}]`);
      });
      if (choiceValues.length > 0) fail(file, `${scenePath}.choices`, "must be empty on an ending scene.");
    } else if (choiceValues.length === 0) {
      fail(file, `${scenePath}.choices`, "needs at least one choice or an ending.");
    }
  }

  if (sceneIds.size === 0) fail(file, "scenes", "must contain at least one scene.");
  if (!sceneIds.has(startSceneId)) fail(file, "startSceneId", `does not match a scene id: "${startSceneId}".`);
  for (let sceneIndex = 0; sceneIndex < sceneValues.length; sceneIndex += 1) {
    const scene = record(sceneValues[sceneIndex], file, `scenes[${sceneIndex}]`);
    const choices = array(scene.choices, file, `scenes[${sceneIndex}].choices`);
    for (let choiceIndex = 0; choiceIndex < choices.length; choiceIndex += 1) {
      const choice = record(choices[choiceIndex], file, `scenes[${sceneIndex}].choices[${choiceIndex}]`);
      const destination = string(choice.nextSceneId, file, `scenes[${sceneIndex}].choices[${choiceIndex}].nextSceneId`);
      if (!sceneIds.has(destination)) fail(file, `scenes[${sceneIndex}].choices[${choiceIndex}].nextSceneId`, `does not match a scene id: "${destination}".`);
    }
  }

  array(root.redFlagKeys, file, "redFlagKeys").forEach((key, index) => string(key, file, `redFlagKeys[${index}]`));
  string(root.lessonKey, file, "lessonKey");
  string(root.safeActionKey, file, "safeActionKey");
  const rules = array(root.starRules, file, "starRules");
  rules.forEach((ruleValue, index) => {
    const rulePath = `starRules[${index}]`;
    const rule = record(ruleValue, file, rulePath);
    const stars = number(rule.stars, file, `${rulePath}.stars`);
    if (!Number.isInteger(stars) || stars < 1 || stars > 3) fail(file, `${rulePath}.stars`, "must be 1, 2, or 3.");
    array(rule.requires, file, `${rulePath}.requires`).forEach((requirement, requirementIndex) => {
      const value = string(requirement, file, `${rulePath}.requires[${requirementIndex}]`);
      if (!requirements.has(value as StarRequirement)) fail(file, `${rulePath}.requires[${requirementIndex}]`, "is not a supported star requirement.");
    });
  });
  const scamCard = record(root.scamCard, file, "scamCard");
  for (const key of ["titleKey", "trickKey", "warningKey", "defenseKey"]) string(scamCard[key], file, `scamCard.${key}`);
  return root as unknown as LevelDefinition;
}

function validateText(value: unknown, definition: LevelDefinition, file: string): LevelText {
  const root = record(value, file, "text");
  const title = string(root[definition.titleKey], file, definition.titleKey);
  const callerNumber = string(root.callerNumber, file, "callerNumber");
  const rawScenes = record(root.scenes, file, "scenes");
  const scenes: LevelText["scenes"] = {};
  const outcomes: LevelText["outcomes"] = {};

  for (const scene of definition.scenes) {
    const sceneText = record(rawScenes[scene.id], file, `scenes.${scene.id}`);
    const rawMessages = record(sceneText.messages, file, `scenes.${scene.id}.messages`);
    const messages: Record<string, LocalizedMessage> = {};
    for (const message of scene.messages) {
      const messageText = record(rawMessages[message.id], file, `scenes.${scene.id}.messages.${message.id}`);
      messages[message.id] = {
        speaker: string(messageText.speaker, file, `scenes.${scene.id}.messages.${message.id}.speaker`),
        text: string(messageText.text, file, `scenes.${scene.id}.messages.${message.id}.text`)
      };
    }

    const choices: Record<string, string> = {};
    if (scene.choices.length > 0) {
      const rawChoices = record(sceneText.choices, file, `scenes.${scene.id}.choices`);
      for (const choice of scene.choices) choices[choice.id] = string(rawChoices[choice.id], file, `scenes.${scene.id}.choices.${choice.id}`);
    }
    scenes[scene.id] = { messages, choices };

    if (scene.ending) {
      outcomes[scene.id] = {
        title: string(sceneText.outcomeTitle, file, `scenes.${scene.id}.outcomeTitle`),
        body: string(sceneText.outcomeBody, file, `scenes.${scene.id}.outcomeBody`)
      };
    }
  }

  const rawFlags = record(root.redFlags, file, "redFlags");
  const redFlags: Record<string, string> = {};
  for (const key of definition.redFlagKeys) redFlags[key] = string(rawFlags[key], file, `redFlags.${key}`);
  const rawScamCard = record(root.scamCard, file, "scamCard");
  return {
    title,
    callerNumber,
    scenes,
    outcomes,
    redFlags,
    lesson: string(root[definition.lessonKey], file, definition.lessonKey),
    safeAction: string(root[definition.safeActionKey], file, definition.safeActionKey),
    scamCard: {
      title: string(rawScamCard[definition.scamCard.titleKey], file, `scamCard.${definition.scamCard.titleKey}`),
      trick: string(rawScamCard[definition.scamCard.trickKey], file, `scamCard.${definition.scamCard.trickKey}`),
      warning: string(rawScamCard[definition.scamCard.warningKey], file, `scamCard.${definition.scamCard.warningKey}`),
      defense: string(rawScamCard[definition.scamCard.defenseKey], file, `scamCard.${definition.scamCard.defenseKey}`)
    }
  };
}

export async function loadLevel(levelId: number, language: Language): Promise<LevelPack> {
  if (!Number.isInteger(levelId) || levelId < 1) throw new Error("Level id must be a positive whole number.");
  const fileId = String(levelId).padStart(2, "0");
  const definitionPath = `/content/levels/level-${fileId}.json`;
  const textPath = `/content/level-text/${language}/level-${fileId}.json`;
  const definitionFile = await readJson(definitionPath);
  const definition = validateDefinition(definitionFile, levelId, definitionPath);
  const textFile = await readJson(textPath);
  const text = validateText(textFile, definition, textPath);
  return { definition, text };
}

export function startSession(pack: LevelPack, attempt = 1): LevelSession {
  return {
    pack,
    sceneId: pack.definition.startSceneId,
    meters: { ...pack.definition.initialMeters },
    actions: [],
    attempt
  };
}

export function currentScene(session: LevelSession): LevelScene {
  const scene = session.pack.definition.scenes.find((item) => item.id === session.sceneId);
  if (!scene) throw new Error(`Level ${session.pack.definition.id}: current scene "${session.sceneId}" is missing.`);
  return scene;
}

export function choose(session: LevelSession, choiceId: string): LevelSession {
  const scene = currentScene(session);
  const choice = scene.choices.find((item) => item.id === choiceId);
  if (!choice) throw new Error(`Level ${session.pack.definition.id}: choice "${choiceId}" is not available in scene "${scene.id}".`);
  const meters = { ...session.meters };
  for (const meter of meterNames) meters[meter] = Math.max(0, Math.min(100, meters[meter] + choice.effects[meter]));
  return {
    ...session,
    sceneId: choice.nextSceneId,
    meters,
    actions: [...new Set([...session.actions, ...(choice.actions ?? [])])]
  };
}

export function rewind(session: LevelSession): LevelSession {
  return startSession(session.pack, session.attempt + 1);
}

export function starsFor(session: LevelSession): number {
  const ending = currentScene(session).ending;
  if (!ending) return 0;
  const initial = session.pack.definition.initialMeters;
  const satisfied = new Set<string>([
    ...ending.qualifiers,
    ...(session.meters.money >= initial.money ? ["moneySafe"] : []),
    ...(session.meters.data >= initial.data ? ["dataSafe"] : [])
  ]);
  let stars = 0;
  for (const rule of session.pack.definition.starRules) {
    if (rule.requires.every((requirement) => satisfied.has(requirement))) stars = Math.max(stars, rule.stars);
  }
  return stars;
}
