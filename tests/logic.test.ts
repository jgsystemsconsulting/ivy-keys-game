import { describe, expect, it } from 'vitest';
import {
  createInitialState,
  demonMaxHpForStage,
  demonPunchDamageForStage,
  retryCurrentStage,
  startGame,
  stepGame,
  triggerProtectionShield,
  triggerSparkleBlast,
  triggerSuperPunch,
  wipePaintSplatAt,
  wipePaintSplats,
  zombieCountForStage,
} from '../src/logic.ts';
import { ARENA, DOOR_POS, emptyInput, PLAYER_CFG } from '../src/types.ts';
import { ROOM_THEMES, roomThemeForStage } from '../src/rooms.ts';

describe("Ivy's Keys: Confetti Heist logic", () => {
  it('defines 100 unique named rooms and keeps naming endless rooms past 100', () => {
    expect(ROOM_THEMES.length).toBe(100);
    const names = new Set(ROOM_THEMES.map((r) => r.name));
    expect(names.size).toBe(100);
    expect(ROOM_THEMES[0].name).toBe('Lounge');
    expect(ROOM_THEMES[1].name).toBe('Bathroom');
    expect(ROOM_THEMES[2].name).toBe('Garden');
    expect(ROOM_THEMES[3].name).toBe('Shed');
    expect(ROOM_THEMES[99].name).toBe('Grand Throne');
    expect(roomThemeForStage(101).name).toBe('W6 Lounge');
  });

  it('keeps ramping mini-zombies, demon HP, and punch damage endlessly', () => {
    expect(zombieCountForStage(1)).toBe(1);
    expect(zombieCountForStage(5)).toBeGreaterThan(zombieCountForStage(1));
    expect(zombieCountForStage(30)).toBe(14);
    expect(demonMaxHpForStage(20)).toBe(586);
    expect(demonMaxHpForStage(100)).toBeGreaterThan(demonMaxHpForStage(20));
    expect(demonMaxHpForStage(150)).toBeGreaterThan(demonMaxHpForStage(100));
    expect(demonPunchDamageForStage(1)).toBe(20);
    expect(demonPunchDamageForStage(15)).toBe(40);
    expect(demonPunchDamageForStage(30)).toBe(60);
  });

  it('supports free 2D flying clamped inside the room above the floor line', () => {
    const state = createInitialState();
    startGame(state);

    for (let i = 0; i < 60; i++) stepGame(state, { ...emptyInput(), up: true, left: true }, 0.04);
    expect(state.player.x).toBeGreaterThanOrEqual(ARENA.minX);
    expect(state.player.y).toBeGreaterThanOrEqual(ARENA.minY);

    for (let i = 0; i < 80; i++) stepGame(state, { ...emptyInput(), down: true, right: true }, 0.04);
    expect(state.player.x).toBeLessThanOrEqual(ARENA.maxX);
    expect(state.player.y).toBeLessThanOrEqual(ARENA.floorY);

    // Analog lean joystick vector flies diagonally smoothly
    const startX = state.player.x;
    const startY = state.player.y;
    for (let i = 0; i < 20; i++) stepGame(state, { ...emptyInput(), joyX: -0.7, joyY: -0.7 }, 0.04);
    expect(state.player.x).toBeLessThan(startX - 40);
    expect(state.player.y).toBeLessThan(startY - 40);
  });

  it('fires Confetti Shooter spread and auto-reloads seamlessly', () => {
    const state = createInitialState();
    startGame(state);
    state.demon.x = 1000;

    for (let s = 0; s < PLAYER_CFG.confettiClip; s++) {
      stepGame(state, { ...emptyInput(), attack: true }, 0.02);
      for (let t = 0; t < 15; t++) stepGame(state, emptyInput(), 0.02);
    }
    expect(state.player.confettiReloadTimer).toBeGreaterThan(0);

    for (let t = 0; t < 50; t++) stepGame(state, emptyInput(), 0.02);
    expect(state.player.confettiAmmo).toBe(PLAYER_CFG.confettiClip);
  });

  it('runs Ivy powers: Protection Shield wipes splats, Sparkle Blast reveals Demon, Super Punch bonks', () => {
    const state = createInitialState();
    startGame(state);
    state.splats.push({ id: 99, x: 400, y: 300, radius: 50, color: '#ff99c8', age: 0, lifespan: 2.6, seed: 1 });
    expect(triggerProtectionShield(state)).toBe(true);
    expect(state.splats.length).toBe(0);
    expect(state.player.shieldTimer).toBeGreaterThan(0);

    // Sparkle blast reveals invisible Demon!
    state.demon.x = state.player.x + 120;
    state.demon.y = state.player.y;
    state.demon.invisibleTimer = 2.0;
    expect(triggerSparkleBlast(state, () => 0.5)).toBe(true);
    expect(state.demon.invisibleTimer).toBe(0);
    expect(state.demon.hp).toBeLessThan(state.demon.maxHp);

    // Super Punch dashes & damages Demon
    const prevHp = state.demon.hp;
    state.demon.x = state.player.x + 70;
    state.demon.y = state.player.y;
    expect(triggerSuperPunch(state, state.demon.x, state.demon.y)).toBe(true);
    for (let i = 0; i < 6; i++) stepGame(state, emptyInput(), 0.02);
    expect(state.demon.hp).toBeLessThan(prevHp);
  });

  it('wipes paint splats on demand and one-at-a-time by tap coordinate', () => {
    const state = createInitialState();
    startGame(state);
    state.splats.push({ id: 1, x: 300, y: 300, radius: 50, color: '#72efdd', age: 0, lifespan: 2.5, seed: 2 });
    state.splats.push({ id: 2, x: 700, y: 300, radius: 50, color: '#ff99c8', age: 0, lifespan: 2.5, seed: 3 });
    expect(wipePaintSplatAt(state, 305, 300)).toBe(true);
    expect(state.splats.length).toBe(1);
    expect(wipePaintSplats(state)).toBe(1);
    expect(state.splats.length).toBe(0);
  });

  it('blocks demon paint glob with Protection Shield and applies paint splat when unshielded', () => {
    const state = createInitialState();
    startGame(state);
    state.player.invulnTimer = 0;
    state.player.x = 500;
    state.player.y = 350;

    // Unshielded paint glob splats the screen
    state.projectiles.push({
      id: 500, from: 'demon', kind: 'paint', x: 500, y: 350, vx: -10, vy: 0,
      damage: 0, color: '#ff99c8', rotation: 0, distanceLeft: 400,
    });
    stepGame(state, emptyInput(), 0.02, () => 0.5);
    expect(state.splats.length).toBeGreaterThan(0);

    // Shielded paint glob is blocked and adds no new splats
    triggerProtectionShield(state);
    state.projectiles.push({
      id: 501, from: 'demon', kind: 'paint', x: 500, y: 350, vx: -10, vy: 0,
      damage: 0, color: '#72efdd', rotation: 0, distanceLeft: 400,
    });
    stepGame(state, emptyInput(), 0.02, () => 0.5);
    expect(state.splats.length).toBe(0);
  });

  it('steals keys from table, unlocks door, and keeps advancing endlessly past Stage 20 and Stage 100', () => {
    const state = createInitialState();
    startGame(state);
    state.demon.aiState = 'ko';
    state.demon.stateTimer = 10;
    state.zombies = [];

    // Fly to keys placed around the room -> unlocks door (distinct two-beat heist!)
    state.player.x = state.keyX;
    state.player.y = state.keyY;
    stepGame(state, emptyInput(), 0.02);
    expect(state.player.hasKeys).toBe(true);
    expect(state.mode).toBe('playing');
    expect(state.events.some((e) => e.type === 'door_unlock')).toBe(true);

    // Now fly into unlocked door
    state.player.x = DOOR_POS.x + DOOR_POS.width * 0.5;
    state.player.y = DOOR_POS.y + DOOR_POS.height * 0.5;
    stepGame(state, emptyInput(), 0.02);
    expect(state.mode).toBe('stage_clear');

    // Stage 20 and Stage 100 both keep climbing endlessly (never stop at a victory screen!)
    for (const st of [20, 100]) {
      state.mode = 'playing';
      state.stage = st;
      state.player.hasKeys = true;
      state.player.x = DOOR_POS.x + DOOR_POS.width * 0.5;
      state.player.y = DOOR_POS.y + DOOR_POS.height * 0.5;
      stepGame(state, emptyInput(), 0.02);
      expect(state.mode).toBe('stage_clear');
      expect(state.bestStage).toBeGreaterThanOrEqual(st + 1);
    }
  });

  it('places keys around the room away from Ivy spawn and the exit door', () => {
    const state = createInitialState();
    const seen = new Set<string>();
    for (let i = 0; i < 12; i++) {
      startGame(state, () => ((i * 37) % 100) / 100);
      expect(state.keyX).toBeGreaterThanOrEqual(ARENA.minX + 120);
      expect(state.keyX).toBeLessThanOrEqual(DOOR_POS.x - 160);
      expect(state.keyY).toBeGreaterThanOrEqual(ARENA.minY + 68);
      expect(state.keyY).toBeLessThanOrEqual(ARENA.floorY - 68);
      seen.add(`${Math.round(state.keyX / 40)},${Math.round(state.keyY / 40)}`);
    }
    expect(seen.size).toBeGreaterThan(2);
  });

  it('lets Ivy fly through mini-zombies without bounce-back and loses 1 heart', () => {
    const state = createInitialState();
    startGame(state);
    state.demon.aiState = 'ko';
    state.demon.stateTimer = 10;
    state.player.invulnTimer = 0;
    state.zombies = [
      {
        id: 999,
        x: 500,
        y: 420,
        vx: 0,
        vy: 0,
        hp: 40,
        maxHp: 40,
        facing: -1,
        flying: true,
        hitFlashTimer: 0,
        stunTimer: 0,
        attackCooldown: 0,
        walkPhase: 0,
      },
    ];
    state.player.x = 468;
    state.player.y = 420;
    const hpBefore = state.player.hp;

    for (let i = 0; i < 8; i++) {
      stepGame(state, { ...emptyInput(), right: true }, 0.04);
    }

    expect(state.player.x).toBeGreaterThan(510);
    expect(state.player.hp).toBe(hpBefore - PLAYER_CFG.heartHp);
  });

  it('gives exactly 1 retry per run, then restarts at Stage 1 on second KO', () => {
    const state = createInitialState();
    startGame(state);
    expect(state.retriesLeft).toBe(1);
    state.stage = 4;
    state.player.hp = 0;
    state.mode = 'retry';
    // First retry stays on Stage 4 and uses up the 1 retry
    retryCurrentStage(state);
    expect(state.mode).toBe('playing');
    expect(state.stage).toBe(4);
    expect(state.retriesLeft).toBe(0);
    expect(state.player.hp).toBe(PLAYER_CFG.maxHp);

    // Dying again with 0 retries resets back to Stage 1 with 1 fresh retry
    state.player.hp = 0;
    state.mode = 'retry';
    retryCurrentStage(state);
    expect(state.mode).toBe('playing');
    expect(state.stage).toBe(1);
    expect(state.retriesLeft).toBe(1);
    expect(state.player.hp).toBe(PLAYER_CFG.maxHp);
  });
});
