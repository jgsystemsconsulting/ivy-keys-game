export const LEADERBOARD_URL = 'https://ivy-games-leaderboard.jason-gower.workers.dev';
const GAME_ID = 'ivy-keys';
const NICK_KEY = 'ivy-keys-nickname-v1';
const LOCAL_BOARD_KEY = 'ivy-keys-local-board-v1';

export interface LeaderboardEntry {
  id: number;
  nickname: string;
  stage: number;
  score: number;
  played_at: string;
  run_id?: string;
}

export function createRunId(): string {
  const bytes = new Uint8Array(9);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return `r_${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
}

export function sanitizeNickname(raw: string): string {
  return raw
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[^A-Za-z0-9 _'!-]/g, '')
    .slice(0, 14)
    .trim();
}

export interface LeaderboardData {
  top: LeaderboardEntry[];
  recent: LeaderboardEntry[];
  source: 'live' | 'local';
}

export interface SubmitResult {
  ok: boolean;
  offline?: boolean;
  error?: string;
  entry?: LeaderboardEntry;
}

export function loadSavedNickname(): string {
  try {
    return (window.localStorage.getItem(NICK_KEY) || '').slice(0, 14);
  } catch {
    return '';
  }
}

export function saveNickname(nickname: string): void {
  try {
    window.localStorage.setItem(NICK_KEY, nickname.slice(0, 14));
  } catch {
    // Ignore storage errors
  }
}

function loadLocalEntries(): LeaderboardEntry[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_BOARD_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, 50);
  } catch {
    return [];
  }
}

function saveLocalEntry(nickname: string, stage: number, score: number, runId?: string): LeaderboardEntry {
  const nowIso = new Date().toISOString();
  const rows = loadLocalEntries();
  const idx = runId ? rows.findIndex((r) => r.run_id === runId) : -1;
  const entry: LeaderboardEntry = idx >= 0
    ? {
        ...rows[idx],
        nickname,
        stage: Math.max(rows[idx].stage, stage),
        score: Math.max(rows[idx].score, score),
        played_at: nowIso,
      }
    : {
        id: Date.now(),
        nickname,
        stage,
        score,
        played_at: nowIso,
        ...(runId ? { run_id: runId } : {}),
      };
  try {
    const next = idx >= 0
      ? [entry, ...rows.slice(0, idx), ...rows.slice(idx + 1)]
      : [entry, ...rows];
    window.localStorage.setItem(LOCAL_BOARD_KEY, JSON.stringify(next.slice(0, 50)));
  } catch {
    // Ignore storage errors
  }
  return entry;
}

function buildLocalData(): LeaderboardData {
  const rows = loadLocalEntries();
  const top = [...rows]
    .sort((a, b) => b.stage - a.stage || b.score - a.score || b.played_at.localeCompare(a.played_at))
    .slice(0, 20);
  const recent = [...rows]
    .sort((a, b) => b.played_at.localeCompare(a.played_at))
    .slice(0, 12);
  return { top, recent, source: 'local' };
}

export async function fetchLeaderboard(): Promise<LeaderboardData> {
  try {
    const res = await fetch(`${LEADERBOARD_URL}/scores?game=${encodeURIComponent(GAME_ID)}&limit=20`, {
      method: 'GET',
      cache: 'no-store',
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as {
      ok?: boolean;
      top?: LeaderboardEntry[];
      recent?: LeaderboardEntry[];
    };
    if (!data.ok) throw new Error('Bad response');
    return {
      top: Array.isArray(data.top) ? data.top : [],
      recent: Array.isArray(data.recent) ? data.recent : [],
      source: 'live',
    };
  } catch {
    return buildLocalData();
  }
}

export async function submitScore(
  rawNickname: string,
  stage: number,
  score: number,
  runId?: string,
): Promise<SubmitResult> {
  const nickname = sanitizeNickname(rawNickname);
  if (!nickname) {
    return { ok: false, error: 'Type a nickname first!' };
  }
  saveNickname(nickname);
  const safeStage = Math.max(1, Math.min(99999, Math.floor(stage)));
  const safeScore = Math.max(0, Math.min(999999, Math.floor(score)));

  try {
    const payload: Record<string, unknown> = {
      game: GAME_ID,
      nickname,
      stage: safeStage,
      score: safeScore,
    };
    if (runId) payload.run_id = runId;

    const res = await fetch(`${LEADERBOARD_URL}/scores`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      error?: string;
      entry?: LeaderboardEntry;
    };
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Could not save score.' };
    }
    saveLocalEntry(nickname, safeStage, safeScore, runId);
    return { ok: true, entry: data.entry };
  } catch {
    const entry = saveLocalEntry(nickname, safeStage, safeScore, runId);
    return { ok: true, offline: true, entry };
  }
}

export function formatPlayedAt(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}
