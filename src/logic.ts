import {
  ARENA,
  DEMON_CFG,
  DOOR_POS,
  hasBoothOnStage,
  IVY_POWERS,
  MAX_STAGE,
  PAINT_COLORS,
  PLAYER_CFG,
  TABLE_POS,
  type DemonState,
  type GameEvent,
  type GameState,
  type InputState,
  type MiniZombieState,
  type PlayerState,
} from './types.ts';

export type RngFn = () => number;

export function zombieCountForStage(stage: number): number {
  const s = Math.max(1, Math.floor(stage));
  return Math.min(14, 1 + Math.floor((s - 1) / 2));
}

export function demonMaxHpForStage(stage: number): number {
  const s = Math.max(1, Math.floor(stage));
  // Keep S1-S20 crisp, then keep ramping forever so endless runs get tougher
  return DEMON_CFG.baseHp + Math.min(s - 1, 19) * DEMON_CFG.hpPerStage + Math.max(0, s - 20) * 18;
}

export function demonPunchDamageForStage(stage: number): number {
  const s = Math.max(1, Math.floor(stage));
  if (s >= 30) return 60; // 3 hearts
  if (s >= 15) return 40; // 2 hearts
  return DEMON_CFG.punchDamage; // 1 heart
}

function createPlayer(): PlayerState {
  return {
    x: 240,
    y: ARENA.floorY - 120,
    vx: 0,
    vy: 0,
    facing: 1,
    hp: PLAYER_CFG.maxHp,
    maxHp: PLAYER_CFG.maxHp,
    invulnTimer: 0.6,
    hasKeys: false,
    confettiAmmo: PLAYER_CFG.confettiClip,
    confettiCooldown: 0,
    confettiReloadTimer: 0,
    shieldCooldown: 0,
    shieldTimer: 0,
    sparkleBlastCooldown: 0,
    sparkleBlastFlash: 0,
    superPunchCooldown: 0,
    superPunchTimer: 0,
    superPunchDirX: 1,
    superPunchDirY: 0,
    superPunchHitIds: [],
    flyPhase: 0,
  };
}

function createDemon(stage: number): DemonState {
  const maxHp = demonMaxHpForStage(stage);
  return {
    x: 840,
    y: ARENA.floorY - 60,
    vx: 0,
    vy: 0,
    facing: -1,
    hp: maxHp,
    maxHp,
    aiState: 'chase',
    stateTimer: 0,
    hitFlashTimer: 0,
    punchDidHit: false,
    invisibleTimer: 0,
    invisCooldown: Math.max(2.0, DEMON_CFG.invisCooldownBase - stage * 0.18),
    splatCooldown: Math.max(1.5, DEMON_CFG.splatCooldownBase - stage * 0.14),
    punchCooldown: Math.max(0.75, 1.5 - stage * 0.025),
    bobPhase: 0,
  };
}

const KEY_SPOTS: ReadonlyArray<readonly [number, number]> = [
  [580, 178], // high center
  [335, 205], // high left
  [915, 208], // high right
  [650, 325], // mid center
  [470, 492], // low center-left
  [825, 488], // low center-right
  [960, 365], // mid right
  [380, 290], // upper-mid left
];

function pickKeySpot(stage: number, rng: RngFn): { x: number; y: number } {
  const idx = Math.floor(rng() * KEY_SPOTS.length);
  const [bx, by] = KEY_SPOTS[(idx + stage) % KEY_SPOTS.length];
  const x = Math.max(ARENA.minX + 120, Math.min(DOOR_POS.x - 160, bx + (rng() - 0.5) * 44));
  const y = Math.max(ARENA.minY + 68, Math.min(ARENA.floorY - 68, by + (rng() - 0.5) * 28));
  return { x, y };
}

export function createInitialState(bestStage = 1): GameState {
  const safeBest = Number.isFinite(bestStage) ? Math.max(1, Math.min(MAX_STAGE, Math.floor(bestStage))) : 1;
  return {
    mode: 'title',
    time: 0,
    stage: 1,
    bestStage: safeBest,
    retriesLeft: 1,
    keysCollected: 0,
    score: 0,
    stageClearTimer: 0,
    screenShake: 0,
    hasBooth: true,
    keyX: TABLE_POS.x + TABLE_POS.width * 0.5,
    keyY: TABLE_POS.y - 24,
    nextId: 1,
    player: createPlayer(),
    demon: createDemon(1),
    zombies: [],
    projectiles: [],
    splats: [],
    hearts: [],
    particles: [],
    callouts: [],
    events: [],
  };
}

function nextId(state: GameState): number {
  const id = state.nextId;
  state.nextId += 1;
  return id;
}

function pushEvent(state: GameState, ev: GameEvent): void {
  state.events.push(ev);
}

function spawnCallout(
  state: GameState,
  text: string,
  x: number,
  y: number,
  color: string,
  style: 'speech' | 'pop',
  lifespan = 0.95,
): void {
  if (state.callouts.length >= 20) state.callouts.shift();
  state.callouts.push({ id: nextId(state), text, x, y, vy: style === 'speech' ? -24 : -48, color, style, age: 0, lifespan });
}

function spawnParticle(
  state: GameState,
  kind: 'confetti' | 'star' | 'poof' | 'ring',
  x: number,
  y: number,
  vx: number,
  vy: number,
  size: number,
  color: string,
  lifespan: number,
  vRot = 0,
): void {
  if (state.particles.length >= 220) state.particles.shift();
  state.particles.push({ id: nextId(state), kind, x, y, vx, vy, size, color, rotation: 0, vRot, age: 0, lifespan });
}

function spawnPoof(state: GameState, x: number, y: number, rng: RngFn, count = 12): void {
  for (let i = 0; i < 3; i++) {
    spawnParticle(state, 'poof', x + (rng() - 0.5) * 20, y + (rng() - 0.5) * 16, (rng() - 0.5) * 60, -25, 20 + rng() * 10, '#fff7fc', 0.55);
  }
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const spd = 90 + rng() * 190;
    spawnParticle(
      state,
      i % 3 === 0 ? 'star' : 'confetti',
      x,
      y,
      Math.cos(a) * spd,
      Math.sin(a) * spd - 80,
      8 + rng() * 5,
      PAINT_COLORS[Math.floor(rng() * PAINT_COLORS.length)],
      0.7 + rng() * 0.4,
      (rng() - 0.5) * 12,
    );
  }
}

export function spawnMiniZombie(state: GameState, index: number, total: number, rng: RngFn = Math.random): MiniZombieState {
  const spreadX = 480 + (index / Math.max(1, total - 1 || 1)) * 430;
  const flying =
    state.stage >= 20
      ? true
      : state.stage >= 10
        ? index % 3 !== 0
        : state.stage >= 3 && index % 2 === 1;
  const maxHp = 32 + Math.floor(state.stage * 6);
  const z: MiniZombieState = {
    id: nextId(state),
    x: Math.min(970, Math.max(460, spreadX + (rng() - 0.5) * 60)),
    y: flying ? 230 + (index % 3) * 85 : ARENA.floorY,
    vx: 0,
    vy: 0,
    facing: -1,
    hp: maxHp,
    maxHp,
    hitFlashTimer: 0,
    stunTimer: 0,
    attackCooldown: 0.8,
    walkPhase: rng() * Math.PI * 2,
    flying,
  };
  state.zombies.push(z);
  return z;
}

function setupStage(state: GameState, stage: number, rng: RngFn, fullReset: boolean): void {
  state.stage = Math.max(1, Math.min(MAX_STAGE, Math.floor(stage)));
  state.bestStage = Math.max(state.bestStage, state.stage);
  state.hasBooth = hasBoothOnStage(state.stage);
  state.stageClearTimer = 0;
  state.screenShake = 0;
  state.zombies = [];
  state.projectiles = [];
  state.splats = [];
  state.hearts = [];
  state.particles = [];
  state.callouts = [];

  const prevHp = state.player.hp;
  state.player = createPlayer();
  if (!fullReset) {
    // Free heart refill tapers off after Stage 14 so deep survival relies on dodging & heart drops!
    state.player.hp = state.stage < 15 ? Math.min(PLAYER_CFG.maxHp, prevHp + 20) : Math.max(20, prevHp);
  }
  state.demon = createDemon(state.stage);
  const spot = pickKeySpot(state.stage, rng);
  state.keyX = spot.x;
  state.keyY = spot.y;

  const count = zombieCountForStage(state.stage);
  for (let i = 0; i < count; i++) {
    spawnMiniZombie(state, i, count, rng);
  }

  spawnCallout(state, 'I will try and get you!', state.demon.x - 20, state.demon.y - 148, '#7048e8', 'speech', 1.7);
  state.mode = 'playing';
}

export function startGame(state: GameState, rng: RngFn = Math.random): void {
  state.keysCollected = 0;
  state.score = 0;
  state.retriesLeft = 1;
  state.events = [];
  setupStage(state, 1, rng, true);
}

export function retryCurrentStage(state: GameState, rng: RngFn = Math.random): void {
  state.events = [];
  if (state.retriesLeft > 0) {
    state.retriesLeft -= 1;
    setupStage(state, state.stage, rng, true);
  } else {
    // No retries left: must start again from Stage 1!
    startGame(state, rng);
  }
}

export function restartFromStageOne(state: GameState, rng: RngFn = Math.random): void {
  startGame(state, rng);
}

export function togglePause(state: GameState): void {
  if (state.mode === 'playing') state.mode = 'paused';
  else if (state.mode === 'paused') state.mode = 'playing';
}

export function wipePaintSplats(state: GameState): number {
  const count = state.splats.length;
  if (count === 0) return 0;
  state.splats = [];
  pushEvent(state, { type: 'splat_wipe' });
  return count;
}

export function wipePaintSplatAt(state: GameState, x: number, y: number): boolean {
  for (let i = state.splats.length - 1; i >= 0; i--) {
    const s = state.splats[i];
    if (Math.hypot(x - s.x, y - s.y) <= s.radius + 20) {
      state.splats.splice(i, 1);
      pushEvent(state, { type: 'splat_wipe' });
      return true;
    }
  }
  return false;
}

export function triggerProtectionShield(state: GameState): boolean {
  const p = state.player;
  if (p.shieldCooldown > 0) return false;
  p.shieldCooldown = IVY_POWERS.shield.cooldown;
  p.shieldTimer = IVY_POWERS.shield.duration;
  wipePaintSplats(state);
  spawnCallout(state, 'Shield!', p.x, p.y - 68, '#1098ad', 'pop', 0.8);
  pushEvent(state, { type: 'shield', x: p.x, y: p.y });
  return true;
}

export function triggerSparkleBlast(state: GameState, rng: RngFn = Math.random): boolean {
  const p = state.player;
  if (p.sparkleBlastCooldown > 0) return false;
  p.sparkleBlastCooldown = IVY_POWERS.sparkleBlast.cooldown;
  p.sparkleBlastFlash = 0.52;
  state.screenShake = Math.max(state.screenShake, 8);
  wipePaintSplats(state);
  spawnCallout(state, "no you won't!!!", p.x, p.y - 76, '#e64980', 'speech', 1.15);
  spawnParticle(state, 'ring', p.x, p.y, 0, 0, IVY_POWERS.sparkleBlast.radius, '#ff99c8', 0.45);
  for (let i = 0; i < 18; i++) {
    const a = (Math.PI * 2 * i) / 18;
    spawnParticle(state, 'star', p.x, p.y, Math.cos(a) * 300, Math.sin(a) * 260, 10, PAINT_COLORS[i % PAINT_COLORS.length], 0.55, 7);
  }

  // Push and reveal Demon if in range (torso center d.y - 26)!
  const d = state.demon;
  if (d.aiState !== 'ko') {
    const dist = Math.hypot(d.x - p.x, (d.y - 26) - p.y);
    if (dist <= IVY_POWERS.sparkleBlast.radius) {
      if (d.invisibleTimer > 0) {
        d.invisibleTimer = 0;
        spawnCallout(state, 'FOUND YOU!', d.x, d.y - 96, '#f08c00', 'pop', 0.85);
        pushEvent(state, { type: 'demon_reveal', x: d.x, y: d.y });
      }
      damageDemon(state, IVY_POWERS.sparkleBlast.damage, d.x >= p.x ? 1 : -1, IVY_POWERS.sparkleBlast.knockback, IVY_POWERS.sparkleBlast.stun, rng);
    }
  }

  // Push and stun nearby mini-zombies!
  const targets = [...state.zombies];
  for (const z of targets) {
    if (Math.hypot(z.x - p.x, (z.y - 26) - p.y) <= IVY_POWERS.sparkleBlast.radius) {
      damageZombie(state, z, IVY_POWERS.sparkleBlast.damage, z.x >= p.x ? 1 : -1, 380, 0.9, rng);
    }
  }
  pushEvent(state, { type: 'sparkle_blast', x: p.x, y: p.y });
  return true;
}

export function triggerSuperPunch(state: GameState, aimX: number | null, aimY: number | null): boolean {
  const p = state.player;
  if (p.superPunchCooldown > 0) return false;
  p.superPunchCooldown = IVY_POWERS.superPunch.cooldown;
  p.superPunchTimer = IVY_POWERS.superPunch.duration;
  p.superPunchHitIds = [];
  p.invulnTimer = Math.max(p.invulnTimer, 0.34);

  let dx = aimX !== null ? aimX - p.x : p.facing;
  let dy = aimY !== null ? aimY - p.y : 0;
  const len = Math.hypot(dx, dy);
  if (len < 4) {
    dx = p.facing;
    dy = 0;
  } else {
    dx /= len;
    dy /= len;
  }
  p.superPunchDirX = dx;
  p.superPunchDirY = dy;
  p.facing = dx >= 0 ? 1 : -1;
  spawnCallout(state, 'SUPER PUNCH!', p.x, p.y - 68, '#f08c00', 'pop', 0.75);
  pushEvent(state, { type: 'super_punch', x: p.x, y: p.y });
  return true;
}

function fireConfetti(state: GameState, aimX: number | null, aimY: number | null, rng: RngFn): void {
  const p = state.player;
  if (p.confettiCooldown > 0 || p.confettiReloadTimer > 0) return;
  if (p.confettiAmmo <= 0) {
    p.confettiReloadTimer = PLAYER_CFG.confettiReload;
    return;
  }

  p.confettiAmmo -= 1;
  p.confettiCooldown = PLAYER_CFG.confettiCooldown;

  let baseAngle = p.facing > 0 ? 0 : Math.PI;
  if (aimX !== null && aimY !== null) {
    baseAngle = Math.atan2(aimY - p.y, aimX - p.x);
    p.facing = Math.cos(baseAngle) >= 0 ? 1 : -1;
  }

  const spawnX = p.x + Math.cos(baseAngle) * 32;
  const spawnY = p.y + Math.sin(baseAngle) * 18;
  for (let i = 0; i < PLAYER_CFG.confettiPellets; i++) {
    const spread = (i - (PLAYER_CFG.confettiPellets - 1) * 0.5) * 0.14;
    const ang = baseAngle + spread;
    state.projectiles.push({
      id: nextId(state),
      from: 'ivy',
      kind: 'confetti',
      x: spawnX,
      y: spawnY,
      vx: Math.cos(ang) * PLAYER_CFG.confettiSpeed,
      vy: Math.sin(ang) * PLAYER_CFG.confettiSpeed,
      damage: PLAYER_CFG.confettiDamage,
      color: PAINT_COLORS[(i + Math.floor(rng() * 3)) % PAINT_COLORS.length],
      rotation: rng() * Math.PI,
      distanceLeft: PLAYER_CFG.confettiRange,
    });
  }
  pushEvent(state, { type: 'confetti', x: spawnX, y: spawnY });

  if (p.confettiAmmo <= 0) {
    p.confettiReloadTimer = PLAYER_CFG.confettiReload;
  }
}

function damageDemon(
  state: GameState,
  damage: number,
  knockDir: 1 | -1,
  knockSpeed: number,
  stunDuration: number,
  rng: RngFn,
): void {
  const d = state.demon;
  if (d.aiState === 'ko') return;
  d.hp -= damage;
  d.hitFlashTimer = 0.12;
  d.vx = knockDir * knockSpeed;
  if (d.invisibleTimer > 0) {
    d.invisibleTimer = 0;
    spawnCallout(state, 'AHA!', d.x, d.y - 96, '#7048e8', 'pop', 0.7);
    pushEvent(state, { type: 'demon_reveal', x: d.x, y: d.y });
  }
  if (stunDuration >= 0.4) {
    d.aiState = 'stunned';
    d.stateTimer = Math.max(d.stateTimer, stunDuration);
  }
  spawnPoof(state, d.x, d.y - 30, rng, 3);
  pushEvent(state, { type: 'hit', x: d.x, y: d.y });

  if (d.hp <= 0) {
    d.hp = 0;
    d.aiState = 'ko';
    d.stateTimer = 4.2; // Dizzy KO breather so Ivy can grab keys triumphantly!
    state.score += 5;
    spawnPoof(state, d.x, d.y - 36, rng, 18);
    spawnCallout(state, 'DIZZY!', d.x, d.y - 108, '#9d7fe8', 'pop', 1.1);
    spawnHeartBubble(state, d.x, Math.min(ARENA.floorY - 48, Math.max(180, d.y)), rng);
    pushEvent(state, { type: 'demon_ko', x: d.x, y: d.y });
  }
}

function damageZombie(
  state: GameState,
  z: MiniZombieState,
  damage: number,
  knockDir: 1 | -1,
  knockSpeed: number,
  stunDuration: number,
  rng: RngFn,
): void {
  z.hp -= damage;
  z.hitFlashTimer = 0.12;
  z.vx = knockDir * knockSpeed;
  if (stunDuration > 0.25) z.stunTimer = Math.max(z.stunTimer, stunDuration);
  pushEvent(state, { type: 'hit', x: z.x, y: z.y });

  if (z.hp <= 0) {
    const idx = state.zombies.indexOf(z);
    if (idx !== -1) state.zombies.splice(idx, 1);
    state.score += 1;
    spawnPoof(state, z.x, z.y - 26, rng, 9);
    spawnCallout(state, 'POOF!', z.x, z.y - 54, '#9d7fe8', 'pop', 0.65);
    if (rng() < 0.32 && state.hearts.length < 3) {
      spawnHeartBubble(state, z.x, z.flying ? z.y : ARENA.floorY - 48, rng);
    }
    pushEvent(state, { type: 'zombie_ko', x: z.x, y: z.y });
  }
}

function spawnHeartBubble(state: GameState, x: number, y: number, rng: RngFn): void {
  state.hearts.push({
    id: nextId(state),
    x: Math.max(ARENA.minX + 28, Math.min(ARENA.maxX - 28, x)),
    y,
    baseY: y,
    age: 0,
    lifespan: 10,
    bobPhase: rng() * Math.PI * 2,
  });
}

function spawnPaintSplats(state: GameState, rng: RngFn): void {
  const count = 2 + Math.floor(rng() * 2);
  for (let i = 0; i < count; i++) {
    if (state.splats.length >= 6) state.splats.shift();
    state.splats.push({
      id: nextId(state),
      x: 240 + rng() * 800,
      y: 170 + rng() * 260,
      radius: 48 + rng() * 34,
      color: PAINT_COLORS[Math.floor(rng() * PAINT_COLORS.length)],
      age: 0,
      lifespan: DEMON_CFG.splatFadeDuration,
      seed: rng() * 100,
    });
  }
  pushEvent(state, { type: 'paint_splat' });
}

function hitPlayer(
  state: GameState,
  sourceX: number,
  damage: number,
  rng: RngFn,
  knockback = true,
  calloutText = 'OOPS!',
): void {
  const p = state.player;
  if (p.shieldTimer > 0) {
    spawnCallout(state, 'BLOCKED!', p.x, p.y - 68, '#1098ad', 'pop', 0.65);
    pushEvent(state, { type: 'shield_block', x: p.x, y: p.y });
    return;
  }
  if (p.invulnTimer > 0) return;

  p.hp = Math.max(0, p.hp - damage);
  p.invulnTimer = PLAYER_CFG.invulnDuration;
  if (knockback) {
    p.vx = (p.x >= sourceX ? 1 : -1) * 260;
    p.vy = -120;
  }
  state.screenShake = Math.max(state.screenShake, 7);
  spawnPoof(state, p.x, p.y, rng, 5);
  spawnCallout(state, calloutText, p.x, p.y - 68, '#e64980', 'pop', 0.65);
  pushEvent(state, { type: 'player_hit', x: p.x, y: p.y });

  if (p.hp <= 0) {
    state.mode = 'retry';
    pushEvent(state, { type: 'player_ko' });
  }
}

function updateDemon(state: GameState, dt: number, rng: RngFn): void {
  const d = state.demon;
  const p = state.player;
  const speed = DEMON_CFG.baseSpeed + Math.min(240, (state.stage - 1) * 7);

  d.bobPhase += dt * 4.5;
  d.hitFlashTimer = Math.max(0, d.hitFlashTimer - dt);
  d.invisibleTimer = Math.max(0, d.invisibleTimer - dt);
  d.invisCooldown = Math.max(0, d.invisCooldown - dt);
  d.splatCooldown = Math.max(0, d.splatCooldown - dt);
  d.punchCooldown = Math.max(0, d.punchCooldown - dt);

  if (d.aiState === 'ko') {
    d.vx *= Math.max(0, 1 - dt * 5);
    d.vy *= Math.max(0, 1 - dt * 5);
    d.stateTimer -= dt;
    if (d.stateTimer <= 0) {
      d.hp = Math.round(d.maxHp * 0.55);
      d.aiState = 'chase';
      spawnCallout(state, "I'm back!", d.x, d.y - 102, '#7048e8', 'speech', 0.9);
    }
  } else if (d.aiState === 'stunned') {
    d.stateTimer -= dt;
    d.vx *= Math.max(0, 1 - dt * 6);
    d.vy *= Math.max(0, 1 - dt * 6);
    if (d.stateTimer <= 0) d.aiState = 'chase';
  } else if (d.aiState === 'punch_windup') {
    d.vx *= Math.max(0, 1 - dt * 8);
    d.vy *= Math.max(0, 1 - dt * 8);
    d.stateTimer -= dt;
    if (d.stateTimer <= 0) {
      d.aiState = 'punch';
      d.stateTimer = DEMON_CFG.punchDuration;
      d.punchDidHit = false;
      const dx = p.x - d.x;
      const dy = p.y - d.y;
      const len = Math.max(1, Math.hypot(dx, dy));
      d.vx = (dx / len) * 520;
      d.vy = (dy / len) * 520;
    }
  } else if (d.aiState === 'punch') {
    d.stateTimer -= dt;
    if (!d.punchDidHit && Math.hypot(p.x - d.x, p.y - d.y) <= DEMON_CFG.punchReach) {
      d.punchDidHit = true;
      hitPlayer(state, d.x, demonPunchDamageForStage(state.stage), rng);
      if (state.mode !== 'playing') return;
    }
    if (d.stateTimer <= 0) {
      d.aiState = 'recover';
      d.stateTimer = 0.6;
    }
  } else if (d.aiState === 'splat_windup') {
    d.vx *= Math.max(0, 1 - dt * 8);
    d.vy *= Math.max(0, 1 - dt * 8);
    d.stateTimer -= dt;
    if (d.stateTimer <= 0) {
      const dx = p.x - d.x;
      const dy = p.y - d.y;
      const len = Math.max(1, Math.hypot(dx, dy));
      const color = PAINT_COLORS[Math.floor(rng() * PAINT_COLORS.length)];
      const globSpeed = DEMON_CFG.paintGlobSpeed + Math.min(280, (state.stage - 1) * 8);
      state.projectiles.push({
        id: nextId(state),
        from: 'demon',
        kind: 'paint',
        x: d.x + d.facing * 26,
        y: d.y - 26,
        vx: (dx / len) * globSpeed,
        vy: (dy / len) * globSpeed,
        damage: 0,
        color,
        rotation: 0,
        distanceLeft: 950,
      });
      pushEvent(state, { type: 'paint_throw', x: d.x, y: d.y });
      d.aiState = 'recover';
      d.stateTimer = 0.55;
    }
  } else if (d.aiState === 'recover') {
    d.vx *= Math.max(0, 1 - dt * 8);
    d.vy *= Math.max(0, 1 - dt * 8);
    d.stateTimer -= dt;
    if (d.stateTimer <= 0) d.aiState = 'chase';
  } else {
    const dx = p.x - d.x;
    const dy = p.y - d.y;
    const dist = Math.hypot(dx, dy);
    d.facing = dx >= 0 ? 1 : -1;

    // Demon power 1: Invisibility!
    if (d.invisCooldown <= 0 && d.invisibleTimer <= 0 && dist > 120) {
      d.invisibleTimer = DEMON_CFG.invisDuration;
      d.invisCooldown = Math.max(2.0, DEMON_CFG.invisCooldownBase - state.stage * 0.18);
      spawnCallout(state, 'BOO!', d.x, d.y - 96, '#8d5cf6', 'pop', 0.7);
      pushEvent(state, { type: 'demon_invis', x: d.x, y: d.y });
    }

    // Demon power 2: Paint Splat!
    if (d.splatCooldown <= 0 && dist > 140 && dist < 760) {
      d.splatCooldown = Math.max(1.5, DEMON_CFG.splatCooldownBase - state.stage * 0.14);
      d.aiState = 'splat_windup';
      d.stateTimer = Math.max(0.28, DEMON_CFG.splatWindup - state.stage * 0.008);
      spawnCallout(state, 'PAINT!', d.x, d.y - 96, '#ff8cc6', 'pop', 0.65);
    } else if (d.punchCooldown <= 0 && dist <= 135) {
      // Demon power 3: Super Punch!
      d.punchCooldown = Math.max(0.75, 2.0 - state.stage * 0.04);
      d.aiState = 'punch_windup';
      d.stateTimer = Math.max(0.28, DEMON_CFG.punchWindup - state.stage * 0.007);
    } else {
      const targetVx = (dx / Math.max(1, dist)) * speed;
      const targetVy = (dy / Math.max(1, dist)) * speed * 0.85;
      d.vx += (targetVx - d.vx) * Math.min(1, dt * 5);
      d.vy += (targetVy - d.vy) * Math.min(1, dt * 5);
    }
  }

  d.x = Math.max(ARENA.minX + 20, Math.min(ARENA.maxX - 20, d.x + d.vx * dt));
  d.y = Math.max(ARENA.minY + 46, Math.min(ARENA.floorY, d.y + d.vy * dt));
}

function updateZombies(state: GameState, dt: number, rng: RngFn): void {
  const p = state.player;
  const speed = 72 + Math.min(190, (state.stage - 1) * 6);

  for (const z of state.zombies) {
    z.hitFlashTimer = Math.max(0, z.hitFlashTimer - dt);
    z.attackCooldown = Math.max(0, z.attackCooldown - dt);
    z.walkPhase += dt * 7;

    if (z.stunTimer > 0) {
      z.stunTimer -= dt;
      z.vx *= Math.max(0, 1 - dt * 6);
      z.vy *= Math.max(0, 1 - dt * 6);
    } else {
      const dx = p.x - z.x;
      const dy = p.y - (z.flying ? z.y : z.y - 36);
      z.facing = dx >= 0 ? 1 : -1;
      z.vx += (z.facing * speed - z.vx) * Math.min(1, dt * 6);
      if (z.flying) {
        const dist = Math.max(1, Math.hypot(dx, dy));
        z.vy += ((dy / dist) * speed * 0.75 - z.vy) * Math.min(1, dt * 4);
      }

      if (Math.hypot(p.x - z.x, p.y - (z.flying ? z.y : z.y - 36)) <= 50 && z.attackCooldown <= 0) {
        z.attackCooldown = 1.25;
        // Pass-through contact: Ivy keeps moving right through zombies and loses 1 heart (no bounce back)
        hitPlayer(state, z.x, PLAYER_CFG.heartHp, rng, false, '-1 ♥');
        if (state.mode !== 'playing') return;
      }
    }

    z.x = Math.max(ARENA.minX + 16, Math.min(ARENA.maxX - 16, z.x + z.vx * dt));
    if (z.flying) {
      z.y = Math.max(ARENA.minY + 34, Math.min(ARENA.floorY - 30, z.y + z.vy * dt));
    }
  }
}

function updateProjectiles(state: GameState, dt: number, rng: RngFn): void {
  const p = state.player;
  const d = state.demon;

  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const pr = state.projectiles[i];
    pr.rotation += dt * 11;
    const mx = pr.vx * dt;
    const my = pr.vy * dt;
    pr.x += mx;
    pr.y += my;
    pr.distanceLeft -= Math.hypot(mx, my);

    if (
      pr.distanceLeft <= 0 ||
      pr.x < 0 ||
      pr.x > ARENA.width ||
      pr.y < 0 ||
      pr.y > ARENA.floorY + 12
    ) {
      state.projectiles.splice(i, 1);
      continue;
    }

    if (pr.from === 'demon') {
      if (Math.hypot(pr.x - p.x, pr.y - p.y) <= 42) {
        state.projectiles.splice(i, 1);
        if (p.shieldTimer > 0) {
          spawnCallout(state, 'WIPED!', p.x, p.y - 64, '#1098ad', 'pop', 0.65);
          pushEvent(state, { type: 'shield_block', x: p.x, y: p.y });
        } else {
          spawnPaintSplats(state, rng);
          spawnCallout(state, 'SPLAT!', p.x, p.y - 64, pr.color, 'pop', 0.75);
        }
      }
      continue;
    }

    // Ivy's confetti shooter!
    let hit = false;
    if (d.aiState !== 'ko' && Math.hypot(pr.x - d.x, pr.y - (d.y - 26)) <= 46) {
      damageDemon(state, pr.damage, pr.vx >= 0 ? 1 : -1, 130, 0, rng);
      hit = true;
    } else {
      for (const z of [...state.zombies]) {
        if (Math.hypot(pr.x - z.x, pr.y - (z.flying ? z.y : z.y - 34)) <= 36) {
          damageZombie(state, z, pr.damage, pr.vx >= 0 ? 1 : -1, 110, 0.08, rng);
          hit = true;
          break;
        }
      }
    }
    if (hit) state.projectiles.splice(i, 1);
  }
}

function updateRoomGoal(state: GameState, rng: RngFn): void {
  const p = state.player;
  const keyCenterX = state.keyX;
  const keyCenterY = state.keyY;

  let pickedKeysThisTick = false;
  if (!p.hasKeys && Math.hypot(p.x - keyCenterX, p.y - keyCenterY) <= 52) {
    p.hasKeys = true;
    pickedKeysThisTick = true;
    state.keysCollected += 1;
    state.score += 10;
    spawnPoof(state, keyCenterX, keyCenterY, rng, 14);
    spawnCallout(state, 'GOT KEYS!', keyCenterX, keyCenterY - 36, '#f08c00', 'speech', 1.1);
    pushEvent(state, { type: 'key_pickup', x: keyCenterX, y: keyCenterY });
    pushEvent(state, { type: 'door_unlock', x: DOOR_POS.x + DOOR_POS.width * 0.5, y: DOOR_POS.y + DOOR_POS.height * 0.5 });
  }

  const doorCenterX = DOOR_POS.x + DOOR_POS.width * 0.5;
  const doorCenterY = DOOR_POS.y + DOOR_POS.height * 0.5;
  if (p.hasKeys && !pickedKeysThisTick && Math.hypot(p.x - doorCenterX, p.y - doorCenterY) <= 54) {
    // Endless progression! Never stops at Stage 20 or Stage 100 — keep going up levels forever!
    state.bestStage = Math.max(state.bestStage, state.stage + 1);
    state.mode = 'stage_clear';
    state.stageClearTimer = 1.8;
    spawnPoof(state, doorCenterX, doorCenterY, rng, 20);
    pushEvent(state, { type: 'stage_clear', x: doorCenterX, y: doorCenterY });
  }
}

function updateEffects(state: GameState, dt: number): void {
  state.screenShake = Math.max(0, state.screenShake - dt * 28);

  for (let i = state.splats.length - 1; i >= 0; i--) {
    state.splats[i].age += dt;
    if (state.splats[i].age >= state.splats[i].lifespan) {
      state.splats.splice(i, 1);
    }
  }

  for (let i = state.hearts.length - 1; i >= 0; i--) {
    const h = state.hearts[i];
    h.age += dt;
    h.bobPhase += dt * 4;
    h.y = h.baseY + Math.sin(h.bobPhase) * 8;
    if (Math.hypot(state.player.x - h.x, state.player.y - h.y) <= 54) {
      state.player.hp = Math.min(PLAYER_CFG.maxHp, state.player.hp + 20);
      spawnCallout(state, '+1 ♥', h.x, h.y - 24, '#e64980', 'pop', 0.75);
      pushEvent(state, { type: 'heart_pickup', x: h.x, y: h.y });
      state.hearts.splice(i, 1);
      continue;
    }
    if (h.age >= h.lifespan) state.hearts.splice(i, 1);
  }

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.age += dt;
    if (pt.age >= pt.lifespan) {
      state.particles.splice(i, 1);
      continue;
    }
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    if (pt.kind === 'confetti' || pt.kind === 'star') {
      pt.vy += 320 * dt;
      pt.rotation += pt.vRot * dt;
    }
  }

  for (let i = state.callouts.length - 1; i >= 0; i--) {
    const c = state.callouts[i];
    c.age += dt;
    if (c.age >= c.lifespan) {
      state.callouts.splice(i, 1);
      continue;
    }
    c.y += c.vy * dt;
  }
}

export function stepGame(state: GameState, input: InputState, rawDt: number, rng: RngFn = Math.random): void {
  const dt = Math.min(0.05, Math.max(0, rawDt));
  state.events = [];
  state.time += dt;

  if (state.mode === 'paused' || state.mode === 'title' || state.mode === 'retry' || state.mode === 'victory') {
    updateEffects(state, dt);
    return;
  }

  if (state.mode === 'stage_clear') {
    updateEffects(state, dt);
    state.stageClearTimer -= dt;
    if (state.stageClearTimer <= 0 || input.advance) {
      setupStage(state, state.stage + 1, rng, false);
    }
    return;
  }

  const p = state.player;
  p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  p.confettiCooldown = Math.max(0, p.confettiCooldown - dt);
  p.shieldCooldown = Math.max(0, p.shieldCooldown - dt);
  p.shieldTimer = Math.max(0, p.shieldTimer - dt);
  p.sparkleBlastCooldown = Math.max(0, p.sparkleBlastCooldown - dt);
  p.sparkleBlastFlash = Math.max(0, p.sparkleBlastFlash - dt);
  p.superPunchCooldown = Math.max(0, p.superPunchCooldown - dt);

  if (p.confettiReloadTimer > 0) {
    p.confettiReloadTimer = Math.max(0, p.confettiReloadTimer - dt);
    if (p.confettiReloadTimer === 0) p.confettiAmmo = PLAYER_CFG.confettiClip;
  }

  if (input.wipeSplats) wipePaintSplats(state);
  if (input.shield) triggerProtectionShield(state);
  if (input.sparkleBlast) triggerSparkleBlast(state, rng);
  if (input.superPunch) triggerSuperPunch(state, input.aimX, input.aimY);

  // Free 2D flying movement!
  if (p.superPunchTimer > 0) {
    p.superPunchTimer = Math.max(0, p.superPunchTimer - dt);
    p.vx = p.superPunchDirX * IVY_POWERS.superPunch.speed;
    p.vy = p.superPunchDirY * IVY_POWERS.superPunch.speed;

    // Super Punch hits Demon & mini-zombies (torso center d.y - 26)!
    const d = state.demon;
    if (d.aiState !== 'ko' && !p.superPunchHitIds.includes('demon') && Math.hypot(d.x - p.x, (d.y - 26) - p.y) <= IVY_POWERS.superPunch.reach) {
      p.superPunchHitIds.push('demon');
      damageDemon(state, IVY_POWERS.superPunch.damage, p.superPunchDirX >= 0 ? 1 : -1, IVY_POWERS.superPunch.knockback, IVY_POWERS.superPunch.stun, rng);
      state.screenShake = Math.max(state.screenShake, 9);
      spawnCallout(state, 'BONK!', d.x, d.y - 84, '#f08c00', 'pop', 0.65);
    }
    for (const z of [...state.zombies]) {
      const key = `z-${z.id}`;
      if (!p.superPunchHitIds.includes(key) && Math.hypot(z.x - p.x, (z.flying ? z.y : z.y - 34) - p.y) <= IVY_POWERS.superPunch.reach) {
        p.superPunchHitIds.push(key);
        damageZombie(state, z, IVY_POWERS.superPunch.damage, p.superPunchDirX >= 0 ? 1 : -1, IVY_POWERS.superPunch.knockback, IVY_POWERS.superPunch.stun, rng);
      }
    }
  } else {
    let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0) + input.joyX;
    let my = (input.down ? 1 : 0) - (input.up ? 1 : 0) + input.joyY;
    const len = Math.hypot(mx, my);
    if (len > 1) {
      mx /= len;
      my /= len;
    }
    p.vx += (mx * PLAYER_CFG.flySpeed - p.vx) * Math.min(1, dt * 14);
    p.vy += (my * PLAYER_CFG.flySpeed - p.vy) * Math.min(1, dt * 14);
    if (input.aimX !== null && Math.abs(input.aimX - p.x) > 6) {
      p.facing = input.aimX >= p.x ? 1 : -1;
    } else if (Math.abs(mx) > 0.12) {
      p.facing = mx > 0 ? 1 : -1;
    }
  }

  p.x = Math.max(ARENA.minX + 18, Math.min(ARENA.maxX - 18, p.x + p.vx * dt));
  p.y = Math.max(ARENA.minY + 24, Math.min(ARENA.floorY - 18, p.y + p.vy * dt));
  p.flyPhase += dt * 7;

  if (input.attack) fireConfetti(state, input.aimX, input.aimY, rng);

  updateProjectiles(state, dt, rng);
  updateDemon(state, dt, rng);
  if (state.mode !== 'playing') {
    updateEffects(state, dt);
    return;
  }
  updateZombies(state, dt, rng);
  if (state.mode !== 'playing') {
    updateEffects(state, dt);
    return;
  }
  updateRoomGoal(state, rng);
  updateEffects(state, dt);
}
