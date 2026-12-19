import {
  ARENA,
  BOOTH_POS,
  DEFAULT_OUTFIT,
  DOOR_POS,
  DRESS_OPTIONS,
  MAX_STAGE,
  RIBBON_OPTIONS,
  TABLE_POS,
  type CalloutState,
  type DemonState,
  type GameState,
  type HeartBubbleState,
  type MiniZombieState,
  type OutfitConfig,
  type PaintSplatState,
  type ParticleState,
  type PlayerState,
} from './types.ts';

const INK = '#2f293d';
const FONT = '"Comic Sans MS", "Chalkboard SE", "Segoe Print", system-ui, sans-serif';

interface RoomTheme {
  wall: string;
  stripe: string;
  floor: string;
  floorDark: string;
}

function themeForStage(stage: number): RoomTheme {
  const idx = Math.floor((Math.max(1, stage) - 1) / 4) % 5;
  const themes: RoomTheme[] = [
    { wall: '#fffdf6', stripe: 'rgba(130, 178, 224, 0.22)', floor: '#d3f9d8', floorDark: '#8ce99a' },
    { wall: '#fff4e6', stripe: 'rgba(255, 169, 77, 0.18)', floor: '#ffec99', floorDark: '#ffd43b' },
    { wall: '#f3f0ff', stripe: 'rgba(151, 117, 250, 0.16)', floor: '#d0bfff', floorDark: '#b197fc' },
    { wall: '#fff0f6', stripe: 'rgba(247, 131, 172, 0.16)', floor: '#c3fae8', floorDark: '#63e6be' },
    { wall: '#e7f5ff', stripe: 'rgba(77, 171, 247, 0.16)', floor: '#ffd8a8', floorDark: '#ffc078' },
  ];
  return themes[idx];
}

export class GameRenderer {
  private ctx: CanvasRenderingContext2D;

  constructor(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not acquire 2D canvas context');
    this.ctx = ctx;
  }

  public render(state: GameState, outfit: OutfitConfig = DEFAULT_OUTFIT): void {
    const ctx = this.ctx;
    const theme = themeForStage(state.mode === 'title' ? 1 : state.stage);
    ctx.save();

    if (state.screenShake > 0.2) {
      const m = state.screenShake;
      ctx.translate(Math.sin(state.time * 59) * m, Math.cos(state.time * 51) * m * 0.65);
    }

    this.drawRoomBackground(ctx, theme, state.stage);
    if (state.hasBooth || state.mode === 'title') {
      this.drawDressingBooth(ctx);
    }
    this.drawDoorAndTable(ctx, state);

    for (const h of state.hearts) {
      this.drawHeartBubble(ctx, h, state.time);
    }

    if (state.player.sparkleBlastFlash > 0) {
      this.drawSparkleBlastRing(ctx, state.player);
    }

    if (state.mode === 'title') {
      this.drawTitleDiorama(ctx, state.time, outfit);
    } else {
      for (const z of state.zombies) this.drawMiniZombie(ctx, z, state.time);
      this.drawDemon(ctx, state.demon, state.time);
      this.drawFlyingIvy(ctx, state.player, outfit, state.time);
    }

    for (const pr of state.projectiles) {
      this.drawProjectile(ctx, pr);
    }

    for (const pt of state.particles) {
      this.drawParticle(ctx, pt);
    }

    for (const c of state.callouts) {
      this.drawCallout(ctx, c);
    }

    // Pastel screen paint splats (never red/blood!)
    for (const s of state.splats) {
      this.drawPaintSplat(ctx, s);
    }

    ctx.restore();
  }

  private drawRoomBackground(ctx: CanvasRenderingContext2D, theme: RoomTheme, stage: number): void {
    // Wall
    ctx.fillStyle = theme.wall;
    ctx.fillRect(0, 0, ARENA.width, ARENA.floorY);

    // Notebook ruled lines + subtle vertical stripes
    ctx.strokeStyle = theme.stripe;
    ctx.lineWidth = 2;
    for (let x = 80; x < ARENA.width; x += 96) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, ARENA.floorY);
      ctx.stroke();
    }
    ctx.lineWidth = 1.2;
    for (let y = 52; y < ARENA.floorY; y += 38) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(ARENA.width, y);
      ctx.stroke();
    }

    // Soft pink notebook margin line
    ctx.strokeStyle = 'rgba(244, 155, 180, 0.45)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(64, 0);
    ctx.lineTo(64, ARENA.floorY);
    ctx.stroke();

    // Cute ceiling string lights / bunting flags
    const flagColors = ['#ffd6e7', '#fff3bf', '#d0ebff', '#d3f9d8', '#e5dbff'];
    ctx.strokeStyle = 'rgba(47,41,61,0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(100, 62);
    ctx.quadraticCurveTo(640, 102, 1180, 62);
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const fx = 150 + i * 88;
      const t = (fx - 100) / 1080;
      const fy = (1 - t) * (1 - t) * 62 + 2 * (1 - t) * t * 102 + t * t * 62;
      ctx.fillStyle = flagColors[(i + stage) % flagColors.length];
      ctx.strokeStyle = 'rgba(47,41,61,0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(fx - 14, fy);
      ctx.lineTo(fx + 14, fy);
      ctx.lineTo(fx, fy + 24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Floor baseboard strip (bottom 144px strictly reserved for below-floor controls!)
    ctx.fillStyle = theme.floor;
    ctx.fillRect(0, ARENA.floorY, ARENA.width, ARENA.height - ARENA.floorY);
    ctx.fillStyle = theme.floorDark;
    ctx.globalAlpha = 0.25;
    ctx.fillRect(0, ARENA.floorY, ARENA.width, 16);
    ctx.globalAlpha = 1;

    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, ARENA.floorY);
    ctx.lineTo(ARENA.width, ARENA.floorY);
    ctx.stroke();
  }

  private drawDressingBooth(ctx: CanvasRenderingContext2D): void {
    const { x, y, width, height } = BOOTH_POS;
    ctx.save();
    ctx.fillStyle = '#fff0f6';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, [12, 12, 0, 0]);
    ctx.fill();
    ctx.stroke();

    // Sign header
    ctx.fillStyle = '#ffd6e7';
    ctx.fillRect(x, y, width, 28);
    ctx.strokeRect(x, y, width, 28);
    ctx.fillStyle = INK;
    ctx.font = `900 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('Dressing Booth', x + width * 0.5, y + 18);
    ctx.font = `700 10px ${FONT}`;
    ctx.fillStyle = '#7048e8';
    ctx.fillText('Tap to dress!', x + width * 0.5, y + height - 10);

    // Hanger rod
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 12, y + 54);
    ctx.lineTo(x + width - 12, y + 54);
    ctx.stroke();

    // 3 cute dresses on hangers matching Ivy's drawing!
    const miniDresses = [
      { cx: x + 28, color: '#49425e', kind: 'plain' },
      { cx: x + 58, color: '#f3d9fa', kind: 'pockets' },
      { cx: x + 88, color: '#d0ebff', kind: 'patches' },
    ];
    for (const md of miniDresses) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(md.cx, y + 58, 4, Math.PI, 0);
      ctx.lineTo(md.cx + 10, y + 68);
      ctx.moveTo(md.cx - 4, y + 58);
      ctx.lineTo(md.cx - 10, y + 68);
      ctx.stroke();

      ctx.fillStyle = md.color;
      ctx.beginPath();
      ctx.moveTo(md.cx - 7, y + 68);
      ctx.lineTo(md.cx + 7, y + 68);
      ctx.lineTo(md.cx + 13, y + 114);
      ctx.lineTo(md.cx - 13, y + 114);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      if (md.kind === 'pockets') {
        ctx.fillStyle = '#ffd6e7';
        ctx.fillRect(md.cx - 7, y + 84, 5, 6);
        ctx.fillRect(md.cx + 2, y + 84, 5, 6);
        ctx.fillRect(md.cx - 6, y + 96, 5, 6);
        ctx.fillRect(md.cx + 1, y + 96, 5, 6);
      } else if (md.kind === 'patches') {
        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.arc(md.cx, y + 90, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private drawDoorAndTable(ctx: CanvasRenderingContext2D, state: GameState): void {
    // Locked / Unlocked Door right behind the table!
    const unlocked = state.player.hasKeys;
    ctx.save();
    ctx.fillStyle = unlocked ? '#c3fae8' : '#e5dbff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(DOOR_POS.x, DOOR_POS.y, DOOR_POS.width, DOOR_POS.height, [18, 18, 0, 0]);
    ctx.fill();
    ctx.stroke();

    // Door arch sparkle glow when unlocked!
    if (unlocked) {
      const pulse = 0.5 + Math.sin(state.time * 8) * 0.25;
      ctx.strokeStyle = `rgba(255, 209, 102, ${pulse})`;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.roundRect(DOOR_POS.x - 4, DOOR_POS.y - 4, DOOR_POS.width + 8, DOOR_POS.height + 6, [20, 20, 0, 0]);
      ctx.stroke();
    }

    // Door knob & label
    ctx.fillStyle = '#ffd166';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(DOOR_POS.x + 18, DOOR_POS.y + 84, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = INK;
    ctx.font = `900 12px ${FONT}`;
    ctx.textAlign = 'center';
    const nextLabel = state.stage >= MAX_STAGE ? 'CROWN!' : `STAGE ${state.stage + 1}`;
    ctx.fillText(nextLabel, DOOR_POS.x + DOOR_POS.width * 0.5, DOOR_POS.y + 38);
    ctx.fillText(unlocked ? 'GO IN!' : 'LOCKED', DOOR_POS.x + DOOR_POS.width * 0.5, DOOR_POS.y + 56);
    ctx.restore();

    // Wooden Doodle Table right in front of the door
    ctx.save();
    ctx.fillStyle = '#e6c8a8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.fillRect(TABLE_POS.x, TABLE_POS.y, TABLE_POS.width, 16);
    ctx.strokeRect(TABLE_POS.x, TABLE_POS.y, TABLE_POS.width, 16);
    ctx.fillRect(TABLE_POS.x + 10, TABLE_POS.y + 16, 12, TABLE_POS.height - 16);
    ctx.strokeRect(TABLE_POS.x + 10, TABLE_POS.y + 16, 12, TABLE_POS.height - 16);
    ctx.fillRect(TABLE_POS.x + TABLE_POS.width - 22, TABLE_POS.y + 16, 12, TABLE_POS.height - 16);
    ctx.strokeRect(TABLE_POS.x + TABLE_POS.width - 22, TABLE_POS.y + 16, 12, TABLE_POS.height - 16);

    // Golden Keys sitting on top of the table (until Ivy steals them!)
    if (!state.player.hasKeys) {
      const kx = TABLE_POS.x + TABLE_POS.width * 0.5;
      const ky = TABLE_POS.y - 24 + Math.sin(state.time * 5) * 5;
      this.drawGlow(ctx, kx, ky, 28, 'rgba(255, 224, 102, 0.55)');
      this.drawKeyIcon(ctx, kx - 10, ky - 4, 0.85);
      this.drawKeyIcon(ctx, kx + 10, ky + 4, 0.85);
      ctx.fillStyle = '#d9480f';
      ctx.font = `900 12px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('KEYS!', kx, ky - 26);
    }
    ctx.restore();
  }

  private drawTitleDiorama(ctx: CanvasRenderingContext2D, time: number, outfit: OutfitConfig): void {
    const demoDemon: DemonState = {
      x: 760,
      y: ARENA.floorY - 40,
      vx: 0,
      vy: 0,
      facing: -1,
      hp: 130,
      maxHp: 130,
      aiState: 'chase',
      stateTimer: 0,
      hitFlashTimer: 0,
      punchDidHit: false,
      invisibleTimer: 0,
      invisCooldown: 5,
      splatCooldown: 5,
      punchCooldown: 5,
      bobPhase: time * 3.5,
    };
    this.drawDemon(ctx, demoDemon, time);
    this.drawCallout(ctx, {
      id: 1,
      text: 'I will try and get you!',
      x: 740,
      y: ARENA.floorY - 190 + Math.sin(time * 2.5) * 4,
      vy: 0,
      color: '#7048e8',
      style: 'speech',
      age: 0.2,
      lifespan: 2,
    });

    const demoIvy: PlayerState = {
      x: 360,
      y: ARENA.floorY - 140 + Math.sin(time * 3.2) * 10,
      vx: 100,
      vy: 0,
      facing: 1,
      hp: 100,
      maxHp: 100,
      invulnTimer: 0,
      hasKeys: false,
      confettiAmmo: 8,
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
      flyPhase: time * 6,
    };
    this.drawFlyingIvy(ctx, demoIvy, outfit, time);
    this.drawCallout(ctx, {
      id: 2,
      text: "no you won't!!!",
      x: 360,
      y: demoIvy.y - 72,
      vy: 0,
      color: '#e64980',
      style: 'speech',
      age: 0.2,
      lifespan: 2,
    });
  }

  private drawFlyingIvy(ctx: CanvasRenderingContext2D, p: PlayerState, outfit: OutfitConfig, time: number): void {
    const dress = DRESS_OPTIONS.find((d) => d.id === outfit.dress) ?? DRESS_OPTIONS[1];
    const ribbon = RIBBON_OPTIONS.find((r) => r.id === outfit.ribbon)?.color ?? '#ff8cc6';
    const blink = p.invulnTimer > 0 && Math.floor(p.invulnTimer * 16) % 2 === 0;
    const tilt = Math.max(-0.28, Math.min(0.28, p.vy * 0.0005)) * p.facing + (p.superPunchTimer > 0 ? 0.16 : 0.08);

    ctx.save();
    ctx.translate(p.x, p.y + Math.sin(p.flyPhase) * 4);
    if (blink) ctx.globalAlpha = 0.55;
    ctx.scale(p.facing, 1);
    ctx.rotate(tilt);

    // Sparkly flying trail dots behind feet!
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(-44, 6 + Math.sin(time * 16) * 3, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = ribbon;
    ctx.beginPath();
    ctx.arc(-56, 12, 3, 0, Math.PI * 2);
    ctx.fill();

    // Cute flying legs
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-14, 14);
    ctx.lineTo(-34, 18);
    ctx.moveTo(-10, 22);
    ctx.lineTo(-30, 28);
    ctx.stroke();

    // Flowing hair
    ctx.fillStyle = '#704843';
    ctx.beginPath();
    ctx.arc(-8, -16, 17, Math.PI * 0.7, Math.PI * 2.1);
    ctx.lineTo(-28, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Selected dress from Dressing Booth!
    ctx.fillStyle = dress.primary;
    ctx.beginPath();
    ctx.moveTo(-14, -2);
    ctx.lineTo(14, -2);
    ctx.lineTo(12, 24);
    ctx.lineTo(-24, 28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Ribbon belt
    ctx.fillStyle = ribbon;
    ctx.fillRect(-13, 0, 26, 7);
    ctx.strokeRect(-13, 0, 26, 7);

    // Dress details (pockets / patches / ruffle)
    if (dress.style === 'pockets') {
      ctx.fillStyle = '#ffd6e7';
      ctx.fillRect(-14, 10, 9, 9);
      ctx.strokeRect(-14, 10, 9, 9);
      ctx.fillStyle = '#d0ebff';
      ctx.fillRect(-2, 10, 9, 9);
      ctx.strokeRect(-2, 10, 9, 9);
    } else if (dress.style === 'patches') {
      this.drawStarShape(ctx, -4, 15, 6, 2.8, dress.accent, INK, 1.3);
    } else if (dress.style === 'ruffle') {
      ctx.strokeStyle = dress.accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-22, 26);
      ctx.quadraticCurveTo(-6, 32, 10, 24);
      ctx.stroke();
    }

    // Head
    ctx.fillStyle = '#ffe5cf';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(8, -14, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Bangs + ribbon bow
    ctx.fillStyle = '#704843';
    ctx.beginPath();
    ctx.arc(8, -17, 17, Math.PI * 0.9, Math.PI * 2.05);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ribbon;
    ctx.beginPath();
    ctx.ellipse(2, -29, 7, 4.5, -0.3, 0, Math.PI * 2);
    ctx.ellipse(14, -29, 7, 4.5, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Determined happy face
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(12, -13, 2.4, 0, Math.PI * 2);
    ctx.arc(19, -13, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(15, -7, 4, 0.1, Math.PI * 0.9);
    ctx.stroke();

    // Confetti Shooter OR Giant Golden Super Punch fist!
    if (p.superPunchTimer > 0) {
      ctx.fillStyle = '#ffd43b';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(38, 2, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      this.drawStarShape(ctx, 38, 2, 8, 3.6, '#fff9db', INK, 1.3);
    } else {
      ctx.fillStyle = '#ff8cc6';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(12, -2);
      ctx.lineTo(38, -9);
      ctx.lineTo(38, 9);
      ctx.lineTo(12, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(20, -3, 6, 9);
      ctx.strokeRect(20, -3, 6, 9);
    }

    ctx.restore();

    // Floating Keys icon beside Ivy once stolen!
    if (p.hasKeys) {
      this.drawKeyIcon(ctx, p.x - p.facing * 26, p.y - 34 + Math.sin(time * 8) * 3, 0.72);
    }

    // Protection Shield bubble!
    if (p.shieldTimer > 0) {
      const pulse = 1 + Math.sin(time * 9) * 0.04;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = 'rgba(114, 239, 221, 0.24)';
      ctx.strokeStyle = '#22b8cf';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 56, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.88)';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(-8, -8, 42, Math.PI * 1.15, Math.PI * 1.55);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawDemon(ctx: CanvasRenderingContext2D, d: DemonState, time: number): void {
    const invis = d.invisibleTimer > 0;
    const bob = Math.sin(d.bobPhase) * 6;
    ctx.save();
    ctx.translate(d.x, d.y + bob);
    if (invis) ctx.globalAlpha = 0.16;
    ctx.scale(d.facing, 1);
    if (d.aiState === 'punch_windup' || d.aiState === 'splat_windup') {
      ctx.translate(Math.sin(time * 52) * 2.5, 0);
    }

    const fill = d.hitFlashTimer > 0 ? '#fff9db' : '#b197fc';
    const skin = d.hitFlashTimer > 0 ? '#fff9db' : '#e5dbff';

    // Cute goofy cape
    ctx.fillStyle = '#ff8cc6';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    if (invis) ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(-10, -40);
    ctx.lineTo(-34, 8);
    ctx.lineTo(0, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Torso
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(-20, -52, 40, 48, 12);
    ctx.fill();
    ctx.stroke();

    // Little bowtie
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(0, -44);
    ctx.lineTo(-9, -49);
    ctx.lineTo(-9, -39);
    ctx.closePath();
    ctx.moveTo(0, -44);
    ctx.lineTo(9, -49);
    ctx.lineTo(9, -39);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Legs
    ctx.beginPath();
    ctx.moveTo(-9, -6);
    ctx.lineTo(-10, 14);
    ctx.moveTo(9, -6);
    ctx.lineTo(10, 14);
    ctx.stroke();

    // Head
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(0, -70, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cute curved little cartoon horns (matching Ivy's sketch!)
    ctx.fillStyle = '#5f3dc4';
    ctx.beginPath();
    ctx.moveTo(-12, -88);
    ctx.quadraticCurveTo(-22, -108, -6, -100);
    ctx.closePath();
    ctx.moveTo(12, -88);
    ctx.quadraticCurveTo(22, -108, 6, -100);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Silly grin & expressive eyes
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-4, -73, 6.5, 0, Math.PI * 2);
    ctx.arc(10, -72, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-2, -73, 2.5, 0, Math.PI * 2);
    ctx.arc(12, -72, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Silly toothy cartoon smile
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-6, -60);
    ctx.quadraticCurveTo(5, -52, 14, -61);
    ctx.stroke();

    // Held action: Paintbrush for Paint Splat OR giant fist for Super Punch!
    if (d.aiState === 'splat_windup') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(16, -34);
      ctx.lineTo(44, -52);
      ctx.stroke();
      ctx.fillStyle = '#ff99c8';
      ctx.beginPath();
      ctx.arc(46, -54, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (d.aiState === 'punch_windup') {
      ctx.fillStyle = '#ffe066';
      ctx.beginPath();
      ctx.arc(-28, -32, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (d.aiState === 'punch') {
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath();
      ctx.arc(42, -32, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.setLineDash([]);
    ctx.restore();

    // Alert ! or dizzy stars
    if (d.aiState === 'punch_windup' || d.aiState === 'splat_windup') {
      ctx.save();
      ctx.fillStyle = '#fff3bf';
      ctx.strokeStyle = '#f08c00';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(d.x, d.y - 118 + bob, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#d9480f';
      ctx.font = `900 22px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', d.x, d.y - 117 + bob);
      ctx.restore();
    } else if (d.aiState === 'stunned' || d.aiState === 'ko') {
      for (let i = 0; i < 3; i++) {
        const a = time * 6.5 + (i * Math.PI * 2) / 3;
        this.drawStarShape(ctx, d.x + Math.cos(a) * 28, d.y - 110 + bob + Math.sin(a) * 7, 8, 3.5, '#ffd166', INK, 1.4);
      }
    }

    // Demon HP bar (hidden while invisible!)
    if (!invis && d.aiState !== 'ko') {
      const bw = 72;
      const bx = d.x - bw * 0.5;
      const by = d.y - 110 + bob;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.fillRect(bx, by, bw, 8);
      ctx.fillStyle = '#ff8cc6';
      ctx.fillRect(bx + 1, by + 1, Math.max(0, (bw - 2) * (d.hp / d.maxHp)), 6);
      ctx.strokeRect(bx, by, bw, 8);
    }
  }

  private drawMiniZombie(ctx: CanvasRenderingContext2D, z: MiniZombieState, time: number): void {
    ctx.save();
    ctx.translate(z.x, z.y + (z.flying ? Math.sin(z.walkPhase) * 6 : 0));
    ctx.scale(z.facing, 1);

    const flash = z.hitFlashTimer > 0;
    ctx.fillStyle = flash ? '#fff9db' : '#98d8c8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-13, -38, 26, 26, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = flash ? '#fff9db' : '#b9e4b0';
    ctx.beginPath();
    ctx.arc(0, -49, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (z.flying) {
      ctx.fillStyle = '#e5dbff';
      ctx.beginPath();
      ctx.ellipse(-10, -28, 10, 5, -0.5 + Math.sin(time * 14) * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-6, -12);
      ctx.lineTo(-6, 0);
      ctx.moveTo(6, -12);
      ctx.lineTo(6, 0);
      ctx.stroke();
    }

    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(2, -50, 5, 0, Math.PI * 2);
    ctx.arc(10, -49, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(3.5, -50, 2, 0, Math.PI * 2);
    ctx.arc(11, -49, 1.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawProjectile(ctx: CanvasRenderingContext2D, pr: GameState['projectiles'][number]): void {
    ctx.save();
    ctx.translate(pr.x, pr.y);
    ctx.rotate(pr.rotation);
    if (pr.kind === 'paint') {
      ctx.fillStyle = pr.color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath();
      ctx.arc(-4, -4, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      this.drawStarShape(ctx, 0, 0, 9, 4, pr.color, INK, 1.4);
    }
    ctx.restore();
  }

  private drawPaintSplat(ctx: CanvasRenderingContext2D, s: PaintSplatState): void {
    const t = s.age / s.lifespan;
    const alpha = t < 0.65 ? 0.88 : Math.max(0, 0.88 * (1 - (t - 0.65) / 0.35));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(s.x, s.y);
    ctx.fillStyle = s.color;
    ctx.strokeStyle = 'rgba(47,41,61,0.35)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const ang = (i * Math.PI * 2) / 12;
      const wobble = 0.72 + Math.abs(Math.sin(s.seed + i * 2.1)) * 0.52;
      const px = Math.cos(ang) * s.radius * wobble;
      const py = Math.sin(ang) * s.radius * wobble;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cute tiny drip dots
    ctx.beginPath();
    ctx.arc(s.radius * 0.75, -s.radius * 0.45, 9, 0, Math.PI * 2);
    ctx.arc(-s.radius * 0.68, s.radius * 0.52, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(47,41,61,0.65)';
    ctx.font = `900 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('WIPE!', 0, 4);
    ctx.restore();
  }

  private drawHeartBubble(ctx: CanvasRenderingContext2D, h: HeartBubbleState, _time: number): void {
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.fillStyle = 'rgba(205, 250, 240, 0.8)';
    ctx.strokeStyle = '#38d9a9';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ff8cc6';
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.bezierCurveTo(-11, 1, -11, -9, 0, -2);
    ctx.bezierCurveTo(11, -9, 11, 1, 0, 8);
    ctx.fill();
    ctx.restore();
  }

  private drawSparkleBlastRing(ctx: CanvasRenderingContext2D, p: PlayerState): void {
    const progress = 1 - p.sparkleBlastFlash / 0.52;
    const radius = 40 + progress * 220;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.globalAlpha = Math.max(0, 1 - progress);
    const colors = ['#ff8cc6', '#ffd166', '#72efdd', '#9d7fe8'];
    for (let i = 0; i < colors.length; i++) {
      ctx.strokeStyle = colors[i];
      ctx.lineWidth = 9 - i * 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(8, radius - i * 14), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawParticle(ctx: CanvasRenderingContext2D, pt: ParticleState): void {
    const t = pt.age / pt.lifespan;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - t);
    ctx.translate(pt.x, pt.y);
    ctx.rotate(pt.rotation);
    if (pt.kind === 'poof') {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(0, 0, pt.size * (0.7 + t * 0.7), 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.kind === 'confetti') {
      ctx.fillStyle = pt.color;
      ctx.fillRect(-pt.size * 0.5, -pt.size * 0.3, pt.size, pt.size * 0.6);
    } else if (pt.kind === 'star') {
      this.drawStarShape(ctx, 0, 0, pt.size, pt.size * 0.42, pt.color, 'rgba(47,41,61,0.45)', 1.2);
    } else if (pt.kind === 'ring') {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 4 * (1 - t);
      ctx.beginPath();
      ctx.arc(0, 0, pt.size * (0.3 + t * 0.8), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawCallout(ctx: CanvasRenderingContext2D, c: CalloutState): void {
    const t = c.age / c.lifespan;
    const alpha = t < 0.7 ? 1 : Math.max(0, 1 - (t - 0.7) / 0.3);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(c.x, c.y);
    if (c.style === 'speech') {
      ctx.font = `900 18px ${FONT}`;
      const w = ctx.measureText(c.text).width + 24;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.roundRect(-w * 0.5, -17, w, 34, 15);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(c.text, 0, 1);
    } else {
      ctx.font = `900 22px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#fff';
      ctx.strokeText(c.text, 0, 0);
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, 0, 0);
    }
    ctx.restore();
  }

  private drawKeyIcon(ctx: CanvasRenderingContext2D, x: number, y: number, s: number): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = '#ffd166';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-10, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-1, 0);
    ctx.lineTo(18, 0);
    ctx.moveTo(11, 0);
    ctx.lineTo(11, 8);
    ctx.moveTo(16, 0);
    ctx.lineTo(16, 6);
    ctx.stroke();
    ctx.restore();
  }

  private drawGlow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawStarShape(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    outerR: number,
    innerR: number,
    fill: string,
    stroke: string,
    lw: number,
  ): void {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      if (i === 0) ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      else ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}
