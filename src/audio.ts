import type { GameEvent } from './types.ts';

type AudioCtor = typeof AudioContext;

export class GameAudio {
  private ctx: AudioContext | null = null;
  private muted = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  public unlock(): void {
    try {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {});
        return;
      }
      const win = window as unknown as { AudioContext?: AudioCtor; webkitAudioContext?: AudioCtor };
      const Ctor = win.AudioContext ?? win.webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
      if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {});
    } catch {
      this.ctx = null;
    }
  }

  public playEvents(events: readonly GameEvent[]): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    for (const ev of events) {
      try {
        this.playOne(ev);
      } catch {
        // Ignore individual synth hiccups
      }
    }
  }

  private playOne(ev: GameEvent): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;

    switch (ev.type) {
      case 'confetti':
        this.tone(ctx, now, 'triangle', 620, 280, 0.08, 0.07);
        this.tone(ctx, now + 0.02, 'sine', 880, 460, 0.08, 0.05);
        break;
      case 'shield':
        this.tone(ctx, now, 'sine', 420, 740, 0.18, 0.1);
        break;
      case 'sparkle_blast':
        this.tone(ctx, now, 'triangle', 460, 1020, 0.25, 0.11);
        this.tone(ctx, now + 0.05, 'sine', 690, 1340, 0.22, 0.08);
        break;
      case 'super_punch':
        this.tone(ctx, now, 'sawtooth', 260, 95, 0.16, 0.12);
        break;
      case 'demon_invis':
        this.tone(ctx, now, 'sine', 720, 320, 0.2, 0.06);
        break;
      case 'demon_reveal':
        this.tone(ctx, now, 'sine', 380, 820, 0.12, 0.08);
        break;
      case 'paint_throw':
        this.tone(ctx, now, 'triangle', 340, 520, 0.09, 0.07);
        break;
      case 'paint_splat':
        this.tone(ctx, now, 'sawtooth', 190, 85, 0.14, 0.09);
        break;
      case 'splat_wipe':
        this.tone(ctx, now, 'sine', 520, 920, 0.08, 0.07);
        break;
      case 'hit':
        this.tone(ctx, now, 'triangle', 260, 140, 0.06, 0.07);
        break;
      case 'demon_ko':
      case 'zombie_ko':
        this.tone(ctx, now, 'sine', 440, 920, 0.14, 0.09);
        break;
      case 'player_hit':
        this.tone(ctx, now, 'sawtooth', 170, 75, 0.16, 0.12);
        break;
      case 'shield_block':
        this.tone(ctx, now, 'sine', 580, 840, 0.12, 0.1);
        break;
      case 'key_pickup':
        this.tone(ctx, now, 'sine', 880, 880, 0.09, 0.1);
        this.tone(ctx, now + 0.08, 'sine', 1174.66, 1174.66, 0.14, 0.11);
        this.tone(ctx, now + 0.17, 'triangle', 1567.98, 1567.98, 0.22, 0.1);
        break;
      case 'heart_pickup':
        this.tone(ctx, now, 'sine', 660, 1180, 0.14, 0.09);
        break;
      case 'door_unlock':
      case 'stage_clear':
        this.tone(ctx, now, 'triangle', 523.25, 523.25, 0.11, 0.1);
        this.tone(ctx, now + 0.1, 'triangle', 659.25, 659.25, 0.11, 0.1);
        this.tone(ctx, now + 0.2, 'triangle', 783.99, 783.99, 0.2, 0.1);
        break;
      case 'victory':
        this.tone(ctx, now, 'triangle', 523.25, 523.25, 0.14, 0.11);
        this.tone(ctx, now + 0.12, 'triangle', 659.25, 659.25, 0.14, 0.11);
        this.tone(ctx, now + 0.24, 'triangle', 783.99, 783.99, 0.14, 0.11);
        this.tone(ctx, now + 0.36, 'sine', 1046.5, 1046.5, 0.36, 0.12);
        break;
      case 'player_ko':
        this.tone(ctx, now, 'triangle', 320, 240, 0.2, 0.1);
        this.tone(ctx, now + 0.2, 'triangle', 220, 160, 0.26, 0.1);
        break;
    }
  }

  private tone(
    ctx: AudioContext,
    start: number,
    type: OscillatorType,
    freqStart: number,
    freqEnd: number,
    duration: number,
    peakGain: number,
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peakGain, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }
}
