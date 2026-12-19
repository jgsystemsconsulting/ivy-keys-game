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

function saveLocalEntry(nickname: string, stage: number, score: number): LeaderboardEntry {
  const entry: LeaderboardEntry = {
    id: Date.now(),
    nickname,
    stage,
    score,
    played_at: new Date().toISOString(),
  };
  try {
    const next = [entry, ...loadLocalEntries()].slice(0, 50);
    window.localStorage.setItem(LOCAL_BOARD_KEY, JSON.stringify(next));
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

export async function submitScore(rawNickname: string, stage: number, score: number): Promise<SubmitResult> {
  const nickname = rawNickname
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[^A-Za-z0-9 _'!-]/g, '')
    .slice(0, 14)
    .trim();
  if (!nickname) {
    return { ok: false, error: 'Type a nickname first!' };
  }
  saveNickname(nickname);
  const safeStage = Math.max(1, Math.min(99999, Math.floor(stage)));
  const safeScore = Math.max(0, Math.min(999999, Math.floor(score)));

  try {
    const res = await fetch(`${LEADERBOARD_URL}/scores`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        game: GAME_ID,
        nickname,
        stage: safeStage,
        score: safeScore,
      }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      error?: string;
      entry?: LeaderboardEntry;
    };
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Could not save score.' };
    }
    saveLocalEntry(nickname, safeStage, safeScore);
    return { ok: true, entry: data.entry };
  } catch {
    const entry = saveLocalEntry(nickname, safeStage, safeScore);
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
