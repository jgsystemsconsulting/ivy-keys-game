import {
  DRESS_OPTIONS,
  MAX_STAGE,
  PLAYER_CFG,
  RIBBON_OPTIONS,
  type GameState,
  type OutfitConfig,
} from './types.ts';
import { roomThemeForStage } from './rooms.ts';

export interface HudCallbacks {
  onPlay: () => void;
  onRetryStage: () => void;
  onRestartAll: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onShield: () => void;
  onSparkleBlast: () => void;
  onSuperPunch: () => void;
  onAdvance: () => void;
  onOutfitChange: (next: OutfitConfig) => void;
  onBoothOpenChange: (open: boolean) => void;
  onJoystick: (x: number, y: number) => void;
  onAttackTouch: (active: boolean) => void;
}

export class GameHud {
  private root: HTMLElement;
  private cb: HudCallbacks;
  private outfit: OutfitConfig;
  private bestStage = 1;
  private boothOpen = false;
  private touchEnabled = false;
  private lastMode: GameState['mode'] = 'title';
  private lastKey = '';

  private heartsEl!: HTMLElement;
  private stageEl!: HTMLElement;
  private keysEl!: HTMLElement;
  private ammoEl!: HTMLElement;
  private shieldBtn!: HTMLButtonElement;
  private blastBtn!: HTMLButtonElement;
  private punchBtn!: HTMLButtonElement;
  private touchBtn!: HTMLButtonElement;
  private muteBtn!: HTMLButtonElement;
  private pauseBtn!: HTMLButtonElement;
  private floorBar!: HTMLElement;
  private titleOverlay!: HTMLElement;
  private pauseOverlay!: HTMLElement;
  private clearOverlay!: HTMLElement;
  private clearTitleEl!: HTMLElement;
  private clearSubEl!: HTMLElement;
  private retryOverlay!: HTMLElement;
  private retryBtn!: HTMLButtonElement;
  private victoryOverlay!: HTMLElement;
  private boothOverlay!: HTMLElement;
  private boothBodyEl!: HTMLElement;

  constructor(root: HTMLElement, callbacks: HudCallbacks, initialOutfit: OutfitConfig) {
    this.root = root;
    this.cb = callbacks;
    this.outfit = { ...initialOutfit };
    this.touchEnabled =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || (navigator.maxTouchPoints ?? 0) > 0);
    this.injectStyles();
    this.buildDom();
  }

  private injectStyles(): void {
    const style = document.createElement('style');
    style.textContent = `
      * { box-sizing: border-box; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
      html, body {
        margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden;
        background: #f3e8ff; touch-action: manipulation;
        font-family: "Comic Sans MS", "Chalkboard SE", "Segoe Print", system-ui, sans-serif;
        color: #2f293d;
      }
      #app { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; padding: 10px; }
      #stage-wrap {
        position: relative;
        width: min(100vw - 20px, calc((100vh - 20px) * 16 / 9));
        aspect-ratio: 16 / 9;
        border: 4px solid #2f293d; border-radius: 18px;
        box-shadow: 0 12px 0 rgba(47,41,61,0.16);
        overflow: hidden; background: #fffdf6;
      }
      #game-canvas { display: block; width: 100%; height: 100%; cursor: crosshair; }
      #hud-root { position: absolute; inset: 0; pointer-events: none; }
      .hud-top {
        position: absolute; top: 8px; left: 10px; right: 10px;
        display: flex; justify-content: space-between; align-items: center; gap: 5px;
      }
      .hud-group { display: flex; align-items: center; gap: 4px; flex-wrap: nowrap; }
      .chip {
        pointer-events: auto;
        background: rgba(255,253,246,0.95);
        border: 2.5px solid #2f293d; border-radius: 11px;
        padding: 3px 8px; font-weight: 800; font-size: clamp(9.5px, 1.05vw, 13.5px);
        box-shadow: 0 2px 0 #2f293d; display: inline-flex; align-items: center; gap: 4px;
        white-space: nowrap; font-family: inherit; color: #2f293d;
      }
      .btn { cursor: pointer; }
      .btn:active { transform: translateY(2px); }
      .hearts { font-size: clamp(13px, 1.5vw, 19px); color: #e64980; letter-spacing: 1px; }
      /* Strictly BELOW the room floor line (y=576/720 = 80% -> bottom 20% baseboard strip!) */
      .floor-bar {
        position: absolute; bottom: 0; left: 0; right: 0; height: 19.5%;
        display: flex; align-items: center; justify-content: space-between;
        padding: 0 2%; pointer-events: none; z-index: 4;
      }
      .fly-pad { display: flex; align-items: center; height: 84%; gap: 6px; pointer-events: auto; }
      .joystick {
        position: relative;
        height: 100%;
        aspect-ratio: 1 / 1;
        border-radius: 50%;
        border: 3px solid #2f293d;
        background: rgba(243, 240, 255, 0.94);
        box-shadow: inset 0 3px 6px rgba(47,41,61,0.14), 0 3px 0 rgba(47,41,61,0.45);
        touch-action: none;
        display: flex; align-items: center; justify-content: center;
        cursor: grab;
      }
      .joystick:active { cursor: grabbing; }
      .joy-pip {
        position: absolute; font-size: clamp(7px, 0.95vw, 12px);
        color: rgba(47,41,61,0.42); font-weight: 900; pointer-events: none; line-height: 1;
      }
      .joy-pip.n { top: 6%; left: 50%; transform: translateX(-50%); }
      .joy-pip.s { bottom: 6%; left: 50%; transform: translateX(-50%); }
      .joy-pip.w { left: 7%; top: 50%; transform: translateY(-50%); }
      .joy-pip.e { right: 7%; top: 50%; transform: translateY(-50%); }
      .joy-knob {
        width: 44%; height: 44%; border-radius: 50%;
        border: 2.8px solid #2f293d;
        background: radial-gradient(circle at 35% 30%, #ffffff 0%, #ffd6e7 55%, #ff8cc6 100%);
        box-shadow: 0 2.5px 0 rgba(47,41,61,0.4);
        pointer-events: none;
        transition: transform 0.08s ease-out;
        will-change: transform;
      }
      .joy-knob.dragging { transition: none; }
      .tbtn {
        border: 3px solid #2f293d; border-radius: 50%;
        background: rgba(255,253,246,0.94); box-shadow: 0 3px 0 rgba(47,41,61,0.45);
        font-family: inherit; font-weight: 900; color: #2f293d;
        cursor: pointer; touch-action: none; padding: 0;
        display: flex; align-items: center; justify-content: center;
      }
      .tbtn.shoot { height: 92%; aspect-ratio: 1 / 1; font-size: clamp(9px, 1.25vw, 15px); background: #ffd6e7; }
      .tbtn.pressed { transform: translateY(2px) scale(0.95); }
      .powers-mid { display: flex; align-items: center; gap: 6px; pointer-events: auto; }
      .pwr-btn {
        padding: 6px 10px; border: 2.5px solid #2f293d; border-radius: 13px;
        font-family: inherit; font-weight: 900; font-size: clamp(9.5px, 1.05vw, 13px);
        box-shadow: 0 3px 0 #2f293d; cursor: pointer; color: #2f293d; white-space: nowrap;
      }
      .pwr-btn.shield { background: #e3fafc; }
      .pwr-btn.blast { background: #fff0f6; }
      .pwr-btn.punch { background: #fff3bf; }
      .pwr-btn.cooling { opacity: 0.6; background: #f1f3f5; }
      .overlay {
        position: absolute; inset: 0; display: none; align-items: center; justify-content: center;
        pointer-events: auto; z-index: 6;
      }
      .overlay.visible { display: flex; }
      .overlay.title-pos { align-items: flex-start; padding-top: clamp(38px, 8vh, 66px); pointer-events: none; }
      .overlay.title-pos .card { pointer-events: auto; }
      .card {
        background: rgba(255,253,246,0.96); border: 4px solid #2f293d; border-radius: 22px;
        padding: clamp(12px, 1.8vw, 22px) clamp(18px, 2.6vw, 32px);
        box-shadow: 0 8px 0 #2f293d; text-align: center; max-width: min(560px, 88%);
      }
      .title { margin: 0 0 6px; font-size: clamp(20px, 2.8vw, 36px); color: #7048e8; line-height: 1.1; }
      .sub { margin: 0 0 12px; font-size: clamp(11px, 1.2vw, 15px); color: #495057; }
      .cta {
        background: #ffd166; border: 3px solid #2f293d; border-radius: 14px;
        padding: 8px 20px; font-family: inherit; font-weight: 900;
        font-size: clamp(13px, 1.5vw, 19px); color: #2f293d;
        box-shadow: 0 4px 0 #2f293d; cursor: pointer; margin: 3px 5px;
      }
      .cta.alt { background: #ffd6e7; font-size: clamp(11px, 1.25vw, 15px); padding: 6px 14px; }
      .cta.sec { background: #e7f5ff; font-size: clamp(11px, 1.25vw, 15px); padding: 6px 14px; }
      .rack { display: grid; grid-template-columns: repeat(3, minmax(96px, 1fr)); gap: 8px; margin: 8px 0 12px; }
      .hanger-btn {
        border: 2.5px solid #2f293d; border-radius: 14px; padding: 8px 6px;
        background: #fffdf6; font-family: inherit; font-weight: 800; font-size: 11px;
        cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 3px;
      }
      .hanger-btn.selected { outline: 3px solid #7048e8; background: #f3f0ff; }
      .hanger-btn:disabled { opacity: 0.45; cursor: not-allowed; }
      .ribbon-row { display: flex; justify-content: center; gap: 6px; margin: 6px 0 12px; flex-wrap: wrap; }
      .hidden { display: none !important; }
    `;
    document.head.appendChild(style);
  }

  private buildDom(): void {
    const top = document.createElement('div');
    top.className = 'hud-top';

    const left = document.createElement('div');
    left.className = 'hud-group';
    const hc = document.createElement('div');
    hc.className = 'chip';
    this.heartsEl = document.createElement('span');
    this.heartsEl.className = 'hearts';
    hc.appendChild(this.heartsEl);

    const boothBtn = document.createElement('button');
    boothBtn.type = 'button';
    boothBtn.className = 'chip btn';
    boothBtn.style.background = '#ffd6e7';
    boothBtn.textContent = 'Booth';
    boothBtn.addEventListener('click', () => this.toggleBooth());

    this.ammoEl = document.createElement('div');
    this.ammoEl.className = 'chip';
    this.ammoEl.style.background = '#fff9db';
    left.append(hc, boothBtn, this.ammoEl);

    const right = document.createElement('div');
    right.className = 'hud-group';
    this.stageEl = document.createElement('div');
    this.stageEl.className = 'chip';
    this.keysEl = document.createElement('div');
    this.keysEl.className = 'chip';

    this.touchBtn = document.createElement('button');
    this.touchBtn.type = 'button';
    this.touchBtn.className = 'chip btn';
    this.touchBtn.addEventListener('click', () => {
      this.touchEnabled = !this.touchEnabled;
      this.lastKey = '';
      this.syncFloorBar();
    });

    this.pauseBtn = document.createElement('button');
    this.pauseBtn.type = 'button';
    this.pauseBtn.className = 'chip btn';
    this.pauseBtn.textContent = '⏸';
    this.pauseBtn.addEventListener('click', () => this.cb.onTogglePause());

    this.muteBtn = document.createElement('button');
    this.muteBtn.type = 'button';
    this.muteBtn.className = 'chip btn';
    this.muteBtn.addEventListener('click', () => this.cb.onToggleMute());

    right.append(this.stageEl, this.keysEl, this.touchBtn, this.pauseBtn, this.muteBtn);
    top.append(left, right);

    // Below-floor controls bar (bottom 19.5% baseboard strip, zero gameplay overlap!)
    this.floorBar = document.createElement('div');
    this.floorBar.className = 'floor-bar';

    const makeShoot = () => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tbtn shoot';
      b.textContent = 'Confetti!';
      const on = (e: Event) => {
        e.preventDefault();
        b.classList.add('pressed');
        this.cb.onAttackTouch(true);
      };
      const off = (e: Event) => {
        e.preventDefault();
        b.classList.remove('pressed');
        this.cb.onAttackTouch(false);
      };
      b.addEventListener('pointerdown', on);
      b.addEventListener('pointerup', off);
      b.addEventListener('pointercancel', off);
      b.addEventListener('pointerleave', off);
      return b;
    };

    // Cute 360-degree lean toggle / thumbstick strictly below the floor line
    const flyPad = document.createElement('div');
    flyPad.className = 'fly-pad';
    flyPad.id = 'fly-pad';
    const joy = document.createElement('div');
    joy.className = 'joystick';
    joy.setAttribute('aria-label', 'Lean joystick to fly');
    joy.innerHTML = '<span class="joy-pip n">▲</span><span class="joy-pip s">▼</span><span class="joy-pip w">◄</span><span class="joy-pip e">►</span>';
    const knob = document.createElement('div');
    knob.className = 'joy-knob';
    joy.appendChild(knob);

    let activePointerId: number | null = null;
    const resetJoy = () => {
      activePointerId = null;
      knob.classList.remove('dragging');
      knob.style.transform = 'translate(0px, 0px)';
      this.cb.onJoystick(0, 0);
    };
    const updateJoy = (clientX: number, clientY: number) => {
      const rect = joy.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const maxR = rect.width * 0.32;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR && dist > 0) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      knob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
      const nx = maxR > 0 ? dx / maxR : 0;
      const ny = maxR > 0 ? dy / maxR : 0;
      const mag = Math.hypot(nx, ny);
      if (mag < 0.14) {
        this.cb.onJoystick(0, 0);
      } else {
        this.cb.onJoystick(nx, ny);
      }
    };
    joy.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      activePointerId = e.pointerId;
      try {
        joy.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failure on synthetic pointers
      }
      knob.classList.add('dragging');
      updateJoy(e.clientX, e.clientY);
    });
    joy.addEventListener('pointermove', (e) => {
      if (activePointerId !== e.pointerId) return;
      e.preventDefault();
      updateJoy(e.clientX, e.clientY);
    });
    const endJoy = (e: PointerEvent) => {
      if (activePointerId !== e.pointerId) return;
      resetJoy();
    };
    joy.addEventListener('pointerup', endJoy);
    joy.addEventListener('pointercancel', endJoy);
    window.addEventListener('blur', resetJoy);

    flyPad.appendChild(joy);

    const powersMid = document.createElement('div');
    powersMid.className = 'powers-mid';
    this.shieldBtn = document.createElement('button');
    this.shieldBtn.type = 'button';
    this.shieldBtn.className = 'pwr-btn shield';
    this.shieldBtn.addEventListener('click', () => this.cb.onShield());
    this.blastBtn = document.createElement('button');
    this.blastBtn.type = 'button';
    this.blastBtn.className = 'pwr-btn blast';
    this.blastBtn.addEventListener('click', () => this.cb.onSparkleBlast());
    this.punchBtn = document.createElement('button');
    this.punchBtn.type = 'button';
    this.punchBtn.className = 'pwr-btn punch';
    this.punchBtn.addEventListener('click', () => this.cb.onSuperPunch());
    powersMid.append(this.shieldBtn, this.blastBtn, this.punchBtn);

    const rightPad = document.createElement('div');
    rightPad.className = 'fly-pad';
    rightPad.id = 'shoot-pad';
    rightPad.append(makeShoot());

    this.floorBar.append(flyPad, powersMid, rightPad);

    // Title overlay (lifted high, pointer-events: none outside card!)
    this.titleOverlay = document.createElement('div');
    this.titleOverlay.className = 'overlay title-pos';
    const tCard = document.createElement('div');
    tCard.className = 'card';
    tCard.innerHTML = `<h1 class="title">Ivy's Keys: Confetti Heist!</h1><p class="sub">Fly past the goofy Demon, dodge paint splats, steal the Keys &amp; unlock all ${MAX_STAGE} rooms!</p>`;
    const playBtn = document.createElement('button');
    playBtn.type = 'button';
    playBtn.className = 'cta';
    playBtn.textContent = 'Play!';
    playBtn.addEventListener('click', () => this.cb.onPlay());
    const tBoothBtn = document.createElement('button');
    tBoothBtn.type = 'button';
    tBoothBtn.className = 'cta alt';
    tBoothBtn.textContent = 'Dressing Booth';
    tBoothBtn.addEventListener('click', () => this.toggleBooth());
    tCard.append(playBtn, tBoothBtn);
    this.titleOverlay.appendChild(tCard);

    // Pause overlay
    this.pauseOverlay = document.createElement('div');
    this.pauseOverlay.className = 'overlay';
    const pCard = document.createElement('div');
    pCard.className = 'card';
    pCard.innerHTML = `<h2 class="title">Paused!</h2><p class="sub">Take a breather or visit the Dressing Booth.</p>`;
    const resBtn = document.createElement('button');
    resBtn.type = 'button';
    resBtn.className = 'cta';
    resBtn.textContent = 'Keep Flying';
    resBtn.addEventListener('click', () => this.cb.onTogglePause());
    const rstBtn = document.createElement('button');
    rstBtn.type = 'button';
    rstBtn.className = 'cta sec';
    rstBtn.textContent = 'Stage 1';
    rstBtn.addEventListener('click', () => this.cb.onRestartAll());
    pCard.append(resBtn, rstBtn);
    this.pauseOverlay.appendChild(pCard);

    // Stage clear overlay
    this.clearOverlay = document.createElement('div');
    this.clearOverlay.className = 'overlay';
    this.clearOverlay.style.cursor = 'pointer';
    this.clearOverlay.addEventListener('click', () => this.cb.onAdvance());
    const cCard = document.createElement('div');
    cCard.className = 'card';
    this.clearTitleEl = document.createElement('h2');
    this.clearTitleEl.className = 'title';
    this.clearSubEl = document.createElement('p');
    this.clearSubEl.className = 'sub';
    this.clearSubEl.style.margin = '0';
    cCard.append(this.clearTitleEl, this.clearSubEl);
    this.clearOverlay.appendChild(cCard);

    // Retry overlay
    this.retryOverlay = document.createElement('div');
    this.retryOverlay.className = 'overlay';
    const rCard = document.createElement('div');
    rCard.className = 'card';
    rCard.innerHTML = `<h2 class="title">Oops! Paint-tastic tussle!</h2><p class="sub">Try this room again with full hearts.</p>`;
    this.retryBtn = document.createElement('button');
    this.retryBtn.type = 'button';
    this.retryBtn.className = 'cta';
    this.retryBtn.addEventListener('click', () => this.cb.onRetryStage());
    const rStart = document.createElement('button');
    rStart.type = 'button';
    rStart.className = 'cta sec';
    rStart.textContent = 'Stage 1';
    rStart.addEventListener('click', () => this.cb.onRestartAll());
    rCard.append(this.retryBtn, rStart);
    this.retryOverlay.appendChild(rCard);

    // Final Victory overlay
    this.victoryOverlay = document.createElement('div');
    this.victoryOverlay.className = 'overlay';
    const vCard = document.createElement('div');
    vCard.className = 'card';
    vCard.innerHTML = `<h2 class="title">YOU BEAT STAGE ${MAX_STAGE}!</h2><p class="sub">All ${MAX_STAGE} keys stolen! Ivy Sparkle rules every room!</p>`;
    const vPlay = document.createElement('button');
    vPlay.type = 'button';
    vPlay.className = 'cta';
    vPlay.textContent = 'Play Again!';
    vPlay.addEventListener('click', () => this.cb.onRestartAll());
    vCard.appendChild(vPlay);
    this.victoryOverlay.appendChild(vCard);

    // Dressing Booth modal (3 dresses on hangers from drawing + unlocks!)
    this.boothOverlay = document.createElement('div');
    this.boothOverlay.className = 'overlay';
    const bCard = document.createElement('div');
    bCard.className = 'card';
    const bh = document.createElement('h2');
    bh.className = 'title';
    bh.textContent = 'Dressing Booth!';
    const bs = document.createElement('p');
    bs.className = 'sub';
    bs.textContent = 'Pick a dress on the hanger & your favorite ribbon color!';
    this.boothBodyEl = document.createElement('div');
    const bDone = document.createElement('button');
    bDone.type = 'button';
    bDone.className = 'cta';
    bDone.textContent = 'Done!';
    bDone.addEventListener('click', () => this.toggleBooth(false));
    bCard.append(bh, bs, this.boothBodyEl, bDone);
    this.boothOverlay.appendChild(bCard);

    this.root.append(
      top,
      this.floorBar,
      this.titleOverlay,
      this.pauseOverlay,
      this.clearOverlay,
      this.retryOverlay,
      this.victoryOverlay,
      this.boothOverlay,
    );
  }

  public toggleBooth(force?: boolean): void {
    const next = force !== undefined ? force : !this.boothOpen;
    if (next === this.boothOpen) return;
    this.boothOpen = next;
    if (this.boothOpen) this.renderBooth();
    this.boothOverlay.classList.toggle('visible', this.boothOpen);
    this.cb.onBoothOpenChange(this.boothOpen);
    this.syncFloorBar();
  }

  private renderBooth(): void {
    this.boothBodyEl.innerHTML = '';
    const rack = document.createElement('div');
    rack.className = 'rack';
    for (const d of DRESS_OPTIONS) {
      const locked = this.bestStage < d.unlockStage;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `hanger-btn${this.outfit.dress === d.id ? ' selected' : ''}`;
      btn.disabled = locked;
      btn.innerHTML = `<svg viewBox="0 0 40 44" width="38" height="42"><path d="M20 4C16 4 16 9 20 9L8 15H32L20 9" fill="none" stroke="#2f293d" stroke-width="2"/><path d="M12 15H28L35 39H5Z" fill="${d.primary}" stroke="#2f293d" stroke-width="2.2" stroke-linejoin="round"/></svg><span>${locked ? `${d.label} (S${d.unlockStage})` : d.label}</span>`;
      btn.addEventListener('click', () => {
        this.outfit = { ...this.outfit, dress: d.id };
        this.cb.onOutfitChange(this.outfit);
        this.renderBooth();
      });
      rack.appendChild(btn);
    }

    const rRow = document.createElement('div');
    rRow.className = 'ribbon-row';
    for (const r of RIBBON_OPTIONS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chip btn${this.outfit.ribbon === r.id ? ' selected' : ''}`;
      btn.style.background = r.color;
      btn.style.outline = this.outfit.ribbon === r.id ? '3px solid #7048e8' : 'none';
      btn.textContent = r.label;
      btn.addEventListener('click', () => {
        this.outfit = { ...this.outfit, ribbon: r.id };
        this.cb.onOutfitChange(this.outfit);
        this.renderBooth();
      });
      rRow.appendChild(btn);
    }

    this.boothBodyEl.append(rack, rRow);
  }

  private syncFloorBar(): void {
    const showBar = (this.lastMode === 'playing' || this.lastMode === 'stage_clear') && !this.boothOpen;
    this.floorBar.classList.toggle('hidden', !showBar);
    const flyPad = document.getElementById('fly-pad');
    const shootPad = document.getElementById('shoot-pad');
    if (flyPad) flyPad.style.visibility = this.touchEnabled ? 'visible' : 'hidden';
    if (shootPad) shootPad.style.visibility = this.touchEnabled ? 'visible' : 'hidden';
    this.touchBtn.textContent = this.touchEnabled ? 'Touch On' : 'Touch';
  }

  public update(state: GameState, muted: boolean): void {
    this.bestStage = Math.max(this.bestStage, state.bestStage);
    this.lastMode = state.mode;
    const p = state.player;
    const hearts = Math.ceil(p.hp / PLAYER_CFG.heartHp);
    const maxHearts = Math.floor(p.maxHp / PLAYER_CFG.heartHp);
    const shCd = Math.ceil(p.shieldCooldown);
    const blCd = Math.ceil(p.sparkleBlastCooldown);
    const pnCd = Math.ceil(p.superPunchCooldown);
    const ammoStr = p.confettiReloadTimer > 0 ? 'Reload...' : `Confetti ${p.confettiAmmo}/${PLAYER_CFG.confettiClip}`;

    const key = [
      state.mode, hearts, state.stage, state.bestStage, p.hasKeys ? 1 : 0, ammoStr,
      shCd, p.shieldTimer > 0 ? 1 : 0, blCd, pnCd, muted ? 1 : 0, this.boothOpen ? 1 : 0,
      this.touchEnabled ? 1 : 0, state.zombies.length,
    ].join('|');
    if (key === this.lastKey) return;
    this.lastKey = key;

    this.heartsEl.textContent = '♥'.repeat(Math.max(0, hearts)) + '♡'.repeat(Math.max(0, maxHearts - hearts));
    this.ammoEl.textContent = ammoStr;
    this.stageEl.textContent = `S${state.stage}/${MAX_STAGE} ${roomThemeForStage(state.stage).name}`;
    this.keysEl.textContent = p.hasKeys ? 'KEY! → Door' : `Demon + ${state.zombies.length}`;
    this.muteBtn.textContent = muted ? '🔇' : '🔊';
    this.pauseBtn.textContent = state.mode === 'paused' ? '▶' : '⏸';

    this.shieldBtn.textContent = p.shieldTimer > 0 ? 'Shield ON!' : shCd > 0 ? `Shield ${shCd}s` : 'Shield [E]';
    this.shieldBtn.classList.toggle('cooling', shCd > 0 && p.shieldTimer <= 0);
    this.blastBtn.textContent = blCd > 0 ? `Sparkle ${blCd}s` : 'Sparkle [Space]';
    this.blastBtn.classList.toggle('cooling', blCd > 0);
    this.punchBtn.textContent = pnCd > 0 ? `Punch ${pnCd}s` : 'Punch [Shift]';
    this.punchBtn.classList.toggle('cooling', pnCd > 0);

    this.titleOverlay.classList.toggle('visible', state.mode === 'title' && !this.boothOpen);
    this.pauseOverlay.classList.toggle('visible', state.mode === 'paused' && !this.boothOpen);
    this.clearOverlay.classList.toggle('visible', state.mode === 'stage_clear' && !this.boothOpen);
    const nextRoom = state.stage < MAX_STAGE ? roomThemeForStage(state.stage + 1).name : 'Crown Room';
    this.clearTitleEl.textContent = `${roomThemeForStage(state.stage).name} Cleared!`;
    this.clearSubEl.textContent = `Next room: ${nextRoom}! Tap or Enter...`;
    this.retryOverlay.classList.toggle('visible', state.mode === 'retry' && !this.boothOpen);
    this.retryBtn.textContent = `Retry Stage ${state.stage}`;
    this.victoryOverlay.classList.toggle('visible', state.mode === 'victory' && !this.boothOpen);
    this.boothOverlay.classList.toggle('visible', this.boothOpen);
    this.syncFloorBar();
  }
}
