export type GameMode = 'title' | 'playing' | 'paused' | 'stage_clear' | 'retry' | 'victory';

export type DressId = 'classic' | 'pocket' | 'star_patch' | 'bubblegum' | 'rainbow' | 'sky_hero';
export type RibbonId = 'pink' | 'purple' | 'teal' | 'gold';

export interface OutfitConfig {
  dress: DressId;
  ribbon: RibbonId;
}

export interface DressOption {
  readonly id: DressId;
  readonly label: string;
  readonly primary: string;
  readonly accent: string;
  readonly unlockStage: number;
  readonly style: 'plain' | 'pockets' | 'patches' | 'ruffle';
}

export const DRESS_OPTIONS: readonly DressOption[] = [
  { id: 'classic', label: 'Midnight Dress', primary: '#49425e', accent: '#ffd6e7', unlockStage: 1, style: 'plain' },
  { id: 'pocket', label: 'Pocket Dress', primary: '#f3d9fa', accent: '#9d7fe8', unlockStage: 1, style: 'pockets' },
  { id: 'star_patch', label: 'Patch Dress', primary: '#d0ebff', accent: '#ffd166', unlockStage: 1, style: 'patches' },
  { id: 'bubblegum', label: 'Bubblegum', primary: '#ffd6e7', accent: '#ff8cc6', unlockStage: 5, style: 'ruffle' },
  { id: 'rainbow', label: 'Rainbow Pop', primary: '#fff3bf', accent: '#72efdd', unlockStage: 10, style: 'patches' },
  { id: 'sky_hero', label: 'Sky Hero', primary: '#a5d8ff', accent: '#7048e8', unlockStage: 15, style: 'pockets' },
];

export const RIBBON_OPTIONS: ReadonlyArray<{ id: RibbonId; label: string; color: string }> = [
  { id: 'pink', label: 'Pink', color: '#ff8cc6' },
  { id: 'purple', label: 'Lilac', color: '#9d7fe8' },
  { id: 'teal', label: 'Mint', color: '#38d9a9' },
  { id: 'gold', label: 'Gold', color: '#ffd166' },
];

export const DEFAULT_OUTFIT: OutfitConfig = {
  dress: 'pocket',
  ribbon: 'pink',
};

export const ARENA = {
  width: 1280,
  height: 720,
  minX: 64,
  maxX: 1216,
  minY: 96,
  floorY: 576, // Bottom 144px (20%) strictly reserved for below-floor touch controls!
} as const;

export const MAX_STAGE = 9999;

export function hasBoothOnStage(stage: number): boolean {
  const s = Math.max(1, Math.floor(stage));
  return s === 1 || s % 4 === 0;
}

export const PLAYER_CFG = {
  flySpeed: 370,
  maxHp: 100,
  heartHp: 20,
  invulnDuration: 0.9,
  confettiClip: 8,
  confettiCooldown: 0.28,
  confettiReload: 0.72,
  confettiPellets: 5,
  confettiSpeed: 820,
  confettiRange: 540,
  confettiDamage: 12,
  radius: 30,
} as const;

export const IVY_POWERS = {
  shield: {
    cooldown: 10.0,
    duration: 3.5,
  },
  sparkleBlast: {
    cooldown: 7.0,
    radius: 250,
    damage: 30,
    knockback: 460,
    stun: 1.0,
  },
  superPunch: {
    cooldown: 4.5,
    duration: 0.24,
    speed: 860,
    damage: 54,
    knockback: 540,
    stun: 1.15,
    reach: 96,
  },
} as const;

export const DEMON_CFG = {
  baseHp: 130,
  hpPerStage: 24,
  baseSpeed: 102,
  speedPerStage: 6,
  maxBonusSpeed: 110,
  punchReach: 88,
  punchWindup: 0.52,
  punchDuration: 0.2,
  punchDamage: 20,
  invisDuration: 2.3,
  invisCooldownBase: 7.5,
  splatCooldownBase: 5.4,
  splatWindup: 0.55,
  splatFadeDuration: 2.5,
  paintGlobSpeed: 490,
} as const;

export const BOOTH_STAGES: readonly number[] = [1, 4, 8, 12, 16, 20, 24, 28, 32, 36, 40];

export const PAINT_COLORS = ['#ff99c8', '#72efdd', '#ffd166', '#b197fc', '#a5d8ff'] as const;

export const TABLE_POS = {
  x: 1056,
  y: ARENA.floorY - 64,
  width: 96,
  height: 64,
} as const;

export const DOOR_POS = {
  x: 1152,
  y: ARENA.floorY - 148,
  width: 82,
  height: 148,
} as const;

export const BOOTH_POS = {
  x: 86,
  y: ARENA.floorY - 160,
  width: 116,
  height: 160,
} as const;

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  invulnTimer: number;
  hasKeys: boolean;
  confettiAmmo: number;
  confettiCooldown: number;
  confettiReloadTimer: number;
  shieldCooldown: number;
  shieldTimer: number;
  sparkleBlastCooldown: number;
  sparkleBlastFlash: number;
  superPunchCooldown: number;
  superPunchTimer: number;
  superPunchDirX: number;
  superPunchDirY: number;
  superPunchHitIds: string[];
  flyPhase: number;
}

export type DemonAiState =
  | 'chase'
  | 'punch_windup'
  | 'punch'
  | 'splat_windup'
  | 'recover'
  | 'stunned'
  | 'ko';

export interface DemonState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  aiState: DemonAiState;
  stateTimer: number;
  hitFlashTimer: number;
  punchDidHit: boolean;
  invisibleTimer: number;
  invisCooldown: number;
  splatCooldown: number;
  punchCooldown: number;
  bobPhase: number;
}

export interface MiniZombieState {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  hitFlashTimer: number;
  stunTimer: number;
  attackCooldown: number;
  walkPhase: number;
  flying: boolean;
}

export interface ProjectileState {
  id: number;
  from: 'ivy' | 'demon';
  kind: 'confetti' | 'paint';
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  color: string;
  rotation: number;
  distanceLeft: number;
}

export interface PaintSplatState {
  id: number;
  x: number;
  y: number;
  radius: number;
  color: string;
  age: number;
  lifespan: number;
  seed: number;
}

export interface HeartBubbleState {
  id: number;
  x: number;
  y: number;
  baseY: number;
  age: number;
  lifespan: number;
  bobPhase: number;
}

export interface ParticleState {
  id: number;
  kind: 'confetti' | 'star' | 'poof' | 'ring';
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vRot: number;
  age: number;
  lifespan: number;
}

export interface CalloutState {
  id: number;
  text: string;
  x: number;
  y: number;
  vy: number;
  color: string;
  style: 'speech' | 'pop';
  age: number;
  lifespan: number;
}

export type GameEventType =
  | 'confetti'
  | 'shield'
  | 'sparkle_blast'
  | 'super_punch'
  | 'demon_invis'
  | 'demon_reveal'
  | 'paint_throw'
  | 'paint_splat'
  | 'splat_wipe'
  | 'hit'
  | 'demon_ko'
  | 'zombie_ko'
  | 'player_hit'
  | 'shield_block'
  | 'key_pickup'
  | 'door_unlock'
  | 'stage_clear'
  | 'heart_pickup'
  | 'player_ko'
  | 'victory';

export interface GameEvent {
  type: GameEventType;
  x?: number;
  y?: number;
}

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  joyX: number;
  joyY: number;
  attack: boolean;
  aimX: number | null;
  aimY: number | null;
  shield: boolean;
  sparkleBlast: boolean;
  superPunch: boolean;
  wipeSplats: boolean;
  advance: boolean;
}

export function emptyInput(): InputState {
  return {
    left: false,
    right: false,
    up: false,
    down: false,
    joyX: 0,
    joyY: 0,
    attack: false,
    aimX: null,
    aimY: null,
    shield: false,
    sparkleBlast: false,
    superPunch: false,
    wipeSplats: false,
    advance: false,
  };
}

export interface GameState {
  mode: GameMode;
  time: number;
  stage: number;
  bestStage: number;
  retriesLeft: number;
  keysCollected: number;
  score: number;
  stageClearTimer: number;
  screenShake: number;
  hasBooth: boolean;
  keyX: number;
  keyY: number;
  nextId: number;
  player: PlayerState;
  demon: DemonState;
  zombies: MiniZombieState[];
  projectiles: ProjectileState[];
  splats: PaintSplatState[];
  hearts: HeartBubbleState[];
  particles: ParticleState[];
  callouts: CalloutState[];
  events: GameEvent[];
}
