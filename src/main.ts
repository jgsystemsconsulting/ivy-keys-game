import { GameAudio } from './audio.ts';
import { GameHud } from './hud.ts';
import { createRunId, loadSavedNickname, submitScore } from './leaderboard.ts';
import {
  createInitialState,
  restartFromStageOne,
  retryCurrentStage,
  startGame,
  stepGame,
  togglePause,
  wipePaintSplatAt,
} from './logic.ts';
import { GameRenderer } from './renderer.ts';
import {
  ARENA,
  BOOTH_POS,
  DEFAULT_OUTFIT,
  DRESS_OPTIONS,
  emptyInput,
  MAX_STAGE,
  RIBBON_OPTIONS,
  type OutfitConfig,
} from './types.ts';

const BEST_KEY = 'ivy-keys-best-v1';
const OUTFIT_KEY = 'ivy-keys-outfit-v1';

function loadBestStage(): number {
  try {
    const raw = window.localStorage.getItem(BEST_KEY);
    if (!raw) return 1;
    const n = Number(raw);
    return Number.isFinite(n) ? Math.max(1, Math.min(MAX_STAGE, Math.floor(n))) : 1;
  } catch {
    return 1;
  }
}

function saveBestStage(stage: number): void {
  try {
    window.localStorage.setItem(BEST_KEY, String(stage));
  } catch {
    // Ignore storage errors
  }
}

function loadOutfit(bestStage: number): OutfitConfig {
  try {
    const raw = window.localStorage.getItem(OUTFIT_KEY);
    if (!raw) return { ...DEFAULT_OUTFIT };
    const p = JSON.parse(raw) as Partial<OutfitConfig>;
    const matched = DRESS_OPTIONS.find((d) => d.id === p.dress);
    const dress = matched && matched.unlockStage <= bestStage ? matched.id : DEFAULT_OUTFIT.dress;
    const ribbon = RIBBON_OPTIONS.some((r) => r.id === p.ribbon) ? p.ribbon! : DEFAULT_OUTFIT.ribbon;
    return { dress, ribbon };
  } catch {
    return { ...DEFAULT_OUTFIT };
  }
}

function saveOutfit(outfit: OutfitConfig): void {
  try {
    window.localStorage.setItem(OUTFIT_KEY, JSON.stringify(outfit));
  } catch {
    // Ignore storage errors
  }
}

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const hudRoot = document.getElementById('hud-root') as HTMLElement;

const initialBestStage = loadBestStage();
const state = createInitialState(initialBestStage);
let outfit = loadOutfit(initialBestStage);
let savedBest = state.bestStage;
let boothOpen = false;
let boardOpen = false;
let playerNickname = loadSavedNickname();
let currentRunId = '';
let prevMode = state.mode;

function autoSaveProgress(showRetryStatus = false): void {
  if (!playerNickname) return;
  if (!currentRunId) currentRunId = createRunId();
  const stageToSave = Math.max(state.stage, state.bestStage);
  if (showRetryStatus) hud.setRunContext(playerNickname, currentRunId, `Saving score for ${playerNickname}...`);
  void submitScore(playerNickname, stageToSave, state.score, currentRunId).then((res) => {
    if (!showRetryStatus) return;
    if (!res.ok) {
      hud.setRunContext(playerNickname, currentRunId, res.error || '');
    } else if (res.offline) {
      hud.setRunContext(playerNickname, currentRunId, `Auto-saved on this device for ${playerNickname}!`);
    } else {
      hud.setRunContext(playerNickname, currentRunId, `Auto-saved to leaderboard for ${playerNickname}!`);
    }
  });
}
const renderer = new GameRenderer(canvas);
const audio = new GameAudio();

const pressed = new Set<string>();
const joy = { x: 0, y: 0 };
let touchAttack = false;
let pointerDown = false;
let pendingAttack = false;
let aimX: number | null = null;
let aimY: number | null = null;
let pendingShield = false;
let pendingBlast = false;
let pendingPunch = false;
let pendingAdvance = false;

const hud = new GameHud(
  hudRoot,
  {
    onPlay: (nickname) => {
      audio.unlock();
      playerNickname = nickname;
      currentRunId = createRunId();
      hud.setRunContext(playerNickname, currentRunId, '');
      startGame(state);
      autoSaveProgress(false);
    },
    onRetryStage: () => {
      audio.unlock();
      if (state.retriesLeft > 0) {
        retryCurrentStage(state);
      } else {
        currentRunId = createRunId();
        hud.setRunContext(playerNickname, currentRunId, '');
        restartFromStageOne(state);
        autoSaveProgress(false);
      }
    },
    onRestartAll: () => {
      audio.unlock();
      currentRunId = createRunId();
      hud.setRunContext(playerNickname, currentRunId, '');
      restartFromStageOne(state);
      autoSaveProgress(false);
    },
    onTogglePause: () => {
      audio.unlock();
      togglePause(state);
    },
    onToggleMute: () => {
      audio.unlock();
      audio.toggleMute();
    },
    onShield: () => {
      audio.unlock();
      pendingShield = true;
    },
    onSparkleBlast: () => {
      audio.unlock();
      pendingBlast = true;
    },
    onSuperPunch: () => {
      audio.unlock();
      pendingPunch = true;
    },
    onAdvance: () => {
      audio.unlock();
      pendingAdvance = true;
    },
    onOutfitChange: (next) => {
      outfit = { ...next };
      saveOutfit(outfit);
    },
    onBoothOpenChange: (open) => {
      boothOpen = open;
      if (open) clearInputs();
    },
    onBoardOpenChange: (open) => {
      boardOpen = open;
      if (open) clearInputs();
    },
    onJoystick: (x, y) => {
      audio.unlock();
      joy.x = x;
      joy.y = y;
      if (Math.abs(x) > 0.14) {
        aimX = null;
        aimY = null;
      }
    },
    onAttackTouch: (active) => {
      audio.unlock();
      touchAttack = active;
      if (active) pendingAttack = true;
    },
  },
  outfit,
);

function clearInputs(): void {
  pressed.clear();
  joy.x = 0;
  joy.y = 0;
  touchAttack = false;
  pointerDown = false;
  pendingAttack = false;
}

window.addEventListener('blur', clearInputs);

window.addEventListener('keydown', (e) => {
  const target = e.target as HTMLElement | null;
  const typing = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';
  if (!typing && ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
    e.preventDefault();
  }
  audio.unlock();
  if (e.code === 'Escape' || (!typing && e.code === 'KeyP')) {
    if (!e.repeat) {
      if (boardOpen && e.code === 'Escape') hud.toggleBoard(false);
      else if (boothOpen && e.code === 'Escape') hud.toggleBooth(false);
      else if (!boardOpen && !boothOpen) togglePause(state);
    }
    return;
  }
  if (boothOpen || boardOpen) return;
  if (e.code === 'Enter') {
    if (e.repeat || typing) return;
    if (state.mode === 'title') hud.tryStartFromTitle();
    else if (state.mode === 'stage_clear') pendingAdvance = true;
    else if (state.mode === 'retry') {
      if (state.retriesLeft > 0) {
        retryCurrentStage(state);
      } else {
        currentRunId = createRunId();
        hud.setRunContext(playerNickname, currentRunId, '');
        restartFromStageOne(state);
        autoSaveProgress(false);
      }
    }
    else if (state.mode === 'victory') restartFromStageOne(state);
    return;
  }
  if (e.code === 'KeyE') {
    if (!e.repeat) pendingShield = true;
    return;
  }
  if (e.code === 'Space' || e.code === 'KeyQ') {
    if (!e.repeat) pendingBlast = true;
    return;
  }
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyR') {
    if (!e.repeat) pendingPunch = true;
    return;
  }
  if (!e.repeat && ['KeyA', 'ArrowLeft', 'KeyD', 'ArrowRight'].includes(e.code)) {
    aimX = null;
    aimY = null;
  }
  pressed.add(e.code);
});

window.addEventListener('keyup', (e) => pressed.delete(e.code));

function updateAim(clientX: number, clientY: number): { x: number; y: number } {
  const rect = canvas.getBoundingClientRect();
  const x = Math.max(0, Math.min(ARENA.width, ((clientX - rect.left) / Math.max(1, rect.width)) * ARENA.width));
  const y = Math.max(0, Math.min(ARENA.height, ((clientY - rect.top) / Math.max(1, rect.height)) * ARENA.height));
  aimX = x;
  aimY = y;
  return { x, y };
}

canvas.addEventListener('pointermove', (e) => updateAim(e.clientX, e.clientY));
canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  audio.unlock();
  if (boothOpen || boardOpen) return;
  const pt = updateAim(e.clientX, e.clientY);
  // F-1 fix: tapping/clicking the Dressing Booth alcove opens the booth!
  if (
    (state.hasBooth || state.mode === 'title') &&
    pt.x >= BOOTH_POS.x &&
    pt.x <= BOOTH_POS.x + BOOTH_POS.width &&
    pt.y >= BOOTH_POS.y &&
    pt.y <= BOOTH_POS.y + BOOTH_POS.height
  ) {
    hud.toggleBooth(true);
    return;
  }
  // F-3 fix: tapping a screen paint splat wipes ONLY that splat without wasting confetti ammo!
  if (wipePaintSplatAt(state, pt.x, pt.y)) {
    audio.playEvents(state.events);
    state.events = [];
    return;
  }
  pointerDown = true;
  pendingAttack = true;
  if (state.mode === 'stage_clear') pendingAdvance = true;
});
window.addEventListener('pointerup', () => (pointerDown = false));
window.addEventListener('pointercancel', () => (pointerDown = false));
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

let lastTime = performance.now();
function frame(now: number): void {
  const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;

  const input = emptyInput();
  input.left = pressed.has('KeyA') || pressed.has('ArrowLeft');
  input.right = pressed.has('KeyD') || pressed.has('ArrowRight');
  input.up = pressed.has('KeyW') || pressed.has('ArrowUp');
  input.down = pressed.has('KeyS') || pressed.has('ArrowDown');
  input.joyX = joy.x;
  input.joyY = joy.y;
  input.attack = pointerDown || pendingAttack || touchAttack || pressed.has('KeyF');
  input.aimX = aimX;
  input.aimY = aimY;
  input.shield = pendingShield;
  input.sparkleBlast = pendingBlast;
  input.superPunch = pendingPunch;
  input.advance = pendingAdvance;

  pendingAttack = false;
  pendingShield = false;
  pendingBlast = false;
  pendingPunch = false;
  pendingAdvance = false;

  // Freeze simulation while Dressing Booth or Leaderboard modal is open!
  if (!boothOpen && !boardOpen) {
    stepGame(state, input, dt);
    audio.playEvents(state.events);
  }

  if (state.bestStage !== savedBest) {
    savedBest = state.bestStage;
    saveBestStage(savedBest);
  }

  if (state.mode !== prevMode) {
    if (state.mode === 'stage_clear') {
      autoSaveProgress(false);
    } else if (state.mode === 'retry') {
      autoSaveProgress(true);
    }
    prevMode = state.mode;
  }

  renderer.render(state, outfit);
  hud.update(state, audio.isMuted());
  window.requestAnimationFrame(frame);
}

renderer.render(state, outfit);
hud.update(state, audio.isMuted());
window.requestAnimationFrame(frame);
