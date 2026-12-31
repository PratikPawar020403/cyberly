export const PROGRESS_STORAGE_KEY = "cyber-kavach-progress-v1";
export const PROGRESS_SCHEMA_VERSION = 1;
export const MAX_LEVEL_ID = 30;

export interface ProgressState {
  schemaVersion: 1;
  completedLevelIds: number[];
  unlockedLevelIds: number[];
  bestScoreByLevel: Record<string, number>;
  bestStarsByLevel: Record<string, number>;
  unlockedScamCardIds: number[];
}

export interface ProgressStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function browserStorage(): ProgressStorage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

function cleanIds(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((id): id is number => Number.isInteger(id) && id >= 1 && id <= MAX_LEVEL_ID))].sort((a, b) => a - b);
}

function cleanBestValues(value: unknown, maximum: number): Record<string, number> {
  if (!isRecord(value)) return {};
  const result: Record<string, number> = {};
  for (const [key, rawValue] of Object.entries(value)) {
    const levelId = Number(key);
    if (!Number.isInteger(levelId) || levelId < 1 || levelId > MAX_LEVEL_ID) continue;
    if (typeof rawValue !== "number" || !Number.isFinite(rawValue)) continue;
    result[String(levelId)] = Math.max(0, Math.min(maximum, Math.floor(rawValue)));
  }
  return result;
}

export function createInitialProgress(): ProgressState {
  return {
    schemaVersion: PROGRESS_SCHEMA_VERSION,
    completedLevelIds: [],
    unlockedLevelIds: [1],
    bestScoreByLevel: {},
    bestStarsByLevel: {},
    unlockedScamCardIds: []
  };
}

function normalizeProgress(value: unknown): ProgressState {
  if (!isRecord(value) || value.schemaVersion !== PROGRESS_SCHEMA_VERSION) return createInitialProgress();

  const completedLevelIds = cleanIds(value.completedLevelIds);
  const unlockedLevelIds = cleanIds(value.unlockedLevelIds);
  const unlockedScamCardIds = cleanIds(value.unlockedScamCardIds);
  const unlocked = new Set([...unlockedLevelIds, ...completedLevelIds, 1]);

  return {
    schemaVersion: PROGRESS_SCHEMA_VERSION,
    completedLevelIds,
    unlockedLevelIds: [...unlocked].sort((a, b) => a - b),
    bestScoreByLevel: cleanBestValues(value.bestScoreByLevel, 100),
    bestStarsByLevel: cleanBestValues(value.bestStarsByLevel, 3),
    unlockedScamCardIds
  };
}

export function loadProgress(storage: ProgressStorage | null = browserStorage()): ProgressState {
  if (!storage) return createInitialProgress();
  try {
    const saved = storage.getItem(PROGRESS_STORAGE_KEY);
    return saved ? normalizeProgress(JSON.parse(saved) as unknown) : createInitialProgress();
  } catch {
    return createInitialProgress();
  }
}

export function saveProgress(progress: ProgressState, storage: ProgressStorage | null = browserStorage()): boolean {
  if (!storage) return false;
  try {
    storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(normalizeProgress(progress)));
    return true;
  } catch {
    return false;
  }
}

export function recordLevelEnding(progress: ProgressState, levelId: number, score: number, stars: number): ProgressState {
  if (!Number.isInteger(levelId) || levelId < 1 || levelId > MAX_LEVEL_ID) return progress;

  const completed = new Set(progress.completedLevelIds);
  completed.add(levelId);
  const unlocked = new Set(progress.unlockedLevelIds);
  unlocked.add(levelId);
  if (levelId < MAX_LEVEL_ID) unlocked.add(levelId + 1);

  const cards = new Set(progress.unlockedScamCardIds);
  cards.add(levelId);
  const key = String(levelId);
  const safeScore = Number.isFinite(score) ? Math.max(0, Math.min(100, Math.floor(score))) : 0;
  const safeStars = Number.isFinite(stars) ? Math.max(0, Math.min(3, Math.floor(stars))) : 0;

  return {
    schemaVersion: PROGRESS_SCHEMA_VERSION,
    completedLevelIds: [...completed].sort((a, b) => a - b),
    unlockedLevelIds: [...unlocked].sort((a, b) => a - b),
    bestScoreByLevel: { ...progress.bestScoreByLevel, [key]: Math.max(progress.bestScoreByLevel[key] ?? 0, safeScore) },
    bestStarsByLevel: { ...progress.bestStarsByLevel, [key]: Math.max(progress.bestStarsByLevel[key] ?? 0, safeStars) },
    unlockedScamCardIds: [...cards].sort((a, b) => a - b)
  };
}

export function isLevelUnlocked(progress: ProgressState, levelId: number): boolean {
  return progress.unlockedLevelIds.includes(levelId);
}

export function bestScoreFor(progress: ProgressState, levelId: number): number {
  return progress.bestScoreByLevel[String(levelId)] ?? 0;
}

export function bestStarsFor(progress: ProgressState, levelId: number): number {
  return progress.bestStarsByLevel[String(levelId)] ?? 0;
}
