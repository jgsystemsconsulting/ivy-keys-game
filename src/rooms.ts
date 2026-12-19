import { ARENA } from './types.ts';

const INK = '#2f293d';
const LINE_SOFT = 'rgba(47, 41, 61, 0.72)';
const FONT = '"Comic Sans MS", "Chalkboard SE", "Segoe Print", system-ui, sans-serif';

export interface RoomTheme {
  readonly stage: number;
  readonly name: string;
  readonly wall: string;
  readonly stripe: string;
  readonly floor: string;
  readonly floorDark: string;
}

export const BASE_ROOM_THEMES: readonly RoomTheme[] = [
  { stage: 1, name: 'Lounge', wall: '#fff5eb', stripe: 'rgba(235, 190, 155, 0.25)', floor: '#d3f9d8', floorDark: '#8ce99a' },
  { stage: 2, name: 'Bathroom', wall: '#e4f7ff', stripe: 'rgba(116, 192, 252, 0.3)', floor: '#c3fae8', floorDark: '#63e6be' },
  { stage: 3, name: 'Garden', wall: '#d9f2ff', stripe: 'rgba(116, 198, 157, 0.16)', floor: '#b7e4c7', floorDark: '#74c69d' },
  { stage: 4, name: 'Shed', wall: '#f0dfcc', stripe: 'rgba(155, 115, 80, 0.28)', floor: '#e6ccb2', floorDark: '#c9a684' },
  { stage: 5, name: 'Kitchen', wall: '#fff8e6', stripe: 'rgba(255, 192, 120, 0.24)', floor: '#ffec99', floorDark: '#ffd43b' },
  { stage: 6, name: 'Bedroom', wall: '#f4ebfc', stripe: 'rgba(177, 151, 252, 0.22)', floor: '#e5dbff', floorDark: '#d0bfff' },
  { stage: 7, name: 'Art Studio', wall: '#fff2f5', stripe: 'rgba(247, 131, 172, 0.18)', floor: '#ffd6e7', floorDark: '#ffa8c5' },
  { stage: 8, name: 'Playroom', wall: '#fffbe6', stripe: 'rgba(116, 192, 252, 0.2)', floor: '#d0ebff', floorDark: '#a5d8ff' },
  { stage: 9, name: 'Music Room', wall: '#f1edff', stripe: 'rgba(140, 120, 230, 0.22)', floor: '#d0bfff', floorDark: '#b197fc' },
  { stage: 10, name: 'Library', wall: '#f5e8da', stripe: 'rgba(160, 120, 90, 0.22)', floor: '#e6ccb2', floorDark: '#c9a684' },
  { stage: 11, name: 'Candy Shop', wall: '#ffedf5', stripe: 'rgba(255, 140, 198, 0.28)', floor: '#ffdeeb', floorDark: '#fcc2d7' },
  { stage: 12, name: 'Treehouse', wall: '#e8f4df', stripe: 'rgba(130, 165, 100, 0.24)', floor: '#d8e2c8', floorDark: '#b7cc9a' },
  { stage: 13, name: 'Greenhouse', wall: '#e2fcf3', stripe: 'rgba(56, 217, 169, 0.24)', floor: '#b7e4c7', floorDark: '#74c69d' },
  { stage: 14, name: 'Bakery', wall: '#fff1e0', stripe: 'rgba(255, 169, 77, 0.24)', floor: '#ffd8a8', floorDark: '#ffc078' },
  { stage: 15, name: 'Pool Deck', wall: '#d6f5ff', stripe: 'rgba(34, 184, 207, 0.22)', floor: '#99e9f2', floorDark: '#66d9e8' },
  { stage: 16, name: 'Attic Nook', wall: '#eee4d7', stripe: 'rgba(155, 130, 110, 0.24)', floor: '#e6ccb2', floorDark: '#cbb092' },
  { stage: 17, name: 'Aquarium', wall: '#d8efff', stripe: 'rgba(77, 171, 247, 0.24)', floor: '#a5d8ff', floorDark: '#74c0fc' },
  { stage: 18, name: 'Observatory', wall: '#e4dcff', stripe: 'rgba(112, 72, 232, 0.18)', floor: '#d0bfff', floorDark: '#b197fc' },
  { stage: 19, name: 'Cloud Deck', wall: '#e8f5ff', stripe: 'rgba(255, 209, 102, 0.2)', floor: '#e7f5ff', floorDark: '#d0ebff' },
  { stage: 20, name: 'Throne Room', wall: '#fff0f7', stripe: 'rgba(255, 209, 102, 0.26)', floor: '#ffe082', floorDark: '#fcc419' },
];

const TIER_PREFIXES: readonly string[] = ['', 'Sunny ', 'Magic ', 'Royal ', 'Rainbow '];
const TIER_TINTS: readonly string[] = [
  '',
  'rgba(255, 224, 120, 0.08)',
  'rgba(190, 165, 255, 0.09)',
  'rgba(255, 180, 210, 0.09)',
  'rgba(114, 239, 221, 0.08)',
];

export const ROOM_THEMES: readonly RoomTheme[] = Array.from({ length: 100 }, (_, idx) => {
  const stage = idx + 1;
  const tier = Math.floor(idx / 20);
  const base = BASE_ROOM_THEMES[idx % 20];
  const name = stage === 100 ? 'Grand Throne' : `${TIER_PREFIXES[tier] ?? ''}${base.name}`;
  return { ...base, stage, name };
});

export function roomThemeForStage(stage: number): RoomTheme {
  const s = Math.max(1, Math.floor(stage));
  if (s <= ROOM_THEMES.length) {
    return ROOM_THEMES[s - 1];
  }
  const wing = Math.floor((s - 1) / 20) + 1;
  const base = BASE_ROOM_THEMES[(s - 1) % 20];
  return { ...base, stage: s, name: `W${wing} ${base.name}` };
}

export function drawRoomDecor(ctx: CanvasRenderingContext2D, stage: number, time: number): void {
  const fy = ARENA.floorY;
  const clamped = Math.max(1, Math.floor(stage));
  const tier = Math.floor((clamped - 1) / 20) % TIER_TINTS.length;
  const s = ((clamped - 1) % 20) + 1;
  const theme = roomThemeForStage(clamped);

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Full backdrop interior base (replaces blank paper!)
  ctx.fillStyle = theme.wall;
  ctx.fillRect(0, 0, ARENA.width, fy);

  // Subtle room-appropriate wall surface texture
  if (s === 2 || s === 5 || s === 15 || s === 17) {
    drawTileWall(ctx, s === 2 ? 'rgba(77, 171, 247, 0.22)' : 'rgba(255,255,255,0.45)', s === 2 ? 44 : 52);
  } else if (s === 4 || s === 12 || s === 16) {
    drawWoodPlanks(ctx, s === 4 ? 'rgba(139, 98, 66, 0.22)' : 'rgba(120, 100, 75, 0.18)');
  } else if (s === 3 || s === 19) {
    drawOutdoorSky(ctx, s === 19);
  } else {
    drawWallpaperStripes(ctx, theme.stripe);
    drawWainscoting(ctx, fy, s === 10 || s === 20 ? '#e6ccb2' : '#ffffff', 'rgba(47,41,61,0.16)');
  }

  // Slight soft dimming veil keeps foreground characters/keys/demon super readable!
  ctx.strokeStyle = LINE_SOFT;
  ctx.lineWidth = 2.4;

  switch (s) {
    case 1:
      drawLounge(ctx, fy, time);
      break;
    case 2:
      drawBathroom(ctx, fy, time);
      break;
    case 3:
      drawGarden(ctx, fy, time);
      break;
    case 4:
      drawShed(ctx, fy);
      break;
    case 5:
      drawKitchen(ctx, fy, time);
      break;
    case 6:
      drawBedroom(ctx, fy, time);
      break;
    case 7:
      drawArtStudio(ctx, fy);
      break;
    case 8:
      drawPlayroom(ctx, fy);
      break;
    case 9:
      drawMusicRoom(ctx, fy, time);
      break;
    case 10:
      drawLibrary(ctx, fy);
      break;
    case 11:
      drawCandyShop(ctx, fy);
      break;
    case 12:
      drawTreehouse(ctx, fy);
      break;
    case 13:
      drawGreenhouse(ctx, fy);
      break;
    case 14:
      drawBakery(ctx, fy);
      break;
    case 15:
      drawPoolDeck(ctx, fy, time);
      break;
    case 16:
      drawAtticNook(ctx, fy);
      break;
    case 17:
      drawAquarium(ctx, fy, time);
      break;
    case 18:
      drawObservatory(ctx, fy, time);
      break;
    case 19:
      drawCloudDeck(ctx, fy, time);
      break;
    case 20:
      drawThroneRoom(ctx, fy, time);
      break;
  }

  // Cozy baseboard molding along the bottom edge of every indoor room
  if (s !== 3 && s !== 19) {
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillRect(0, fy - 14, ARENA.width, 14);
    ctx.strokeStyle = 'rgba(47,41,61,0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, fy - 14);
    ctx.lineTo(ARENA.width, fy - 14);
    ctx.stroke();
  }

  // Subtle tier lighting tint for floors 2-5 (S21-S100) so higher wings feel distinct
  const tierTint = TIER_TINTS[tier] ?? '';
  if (tierTint) {
    ctx.fillStyle = tierTint;
    ctx.fillRect(0, 0, ARENA.width, fy);
  }

  ctx.restore();
}

// --- Shared Architectural Helpers ---
function drawWallpaperStripes(ctx: CanvasRenderingContext2D, color: string): void {
  ctx.fillStyle = color;
  for (let x = 0; x < ARENA.width; x += 64) {
    ctx.fillRect(x, 0, 28, ARENA.floorY);
  }
}

function drawWainscoting(ctx: CanvasRenderingContext2D, fy: number, fill: string, line: string): void {
  ctx.fillStyle = fill;
  ctx.globalAlpha = 0.65;
  ctx.fillRect(0, fy - 126, ARENA.width, 126);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, fy - 126);
  ctx.lineTo(ARENA.width, fy - 126);
  ctx.stroke();
  for (let x = 40; x < ARENA.width; x += 84) {
    ctx.strokeRect(x, fy - 112, 68, 88);
  }
}

function drawTileWall(ctx: CanvasRenderingContext2D, stroke: string, size: number): void {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.6;
  for (let y = 0; y < ARENA.floorY; y += size) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(ARENA.width, y);
    ctx.stroke();
    const offset = ((y / size) % 2) * (size * 0.5);
    for (let x = -size + offset; x < ARENA.width; x += size) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, Math.min(ARENA.floorY, y + size));
      ctx.stroke();
    }
  }
}

function drawWoodPlanks(ctx: CanvasRenderingContext2D, stroke: string): void {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  for (let x = 0; x < ARENA.width; x += 56) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, ARENA.floorY);
    ctx.stroke();
  }
}

function drawOutdoorSky(ctx: CanvasRenderingContext2D, cloudMode: boolean): void {
  const grad = ctx.createLinearGradient(0, 0, 0, ARENA.floorY);
  grad.addColorStop(0, cloudMode ? '#d0ebff' : '#bae6fd');
  grad.addColorStop(1, '#fffdf6');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, ARENA.width, ARENA.floorY);
}

function drawWindow(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, curtains: string, sky = '#bae6fd'): void {
  ctx.fillStyle = sky;
  ctx.strokeStyle = LINE_SOFT;
  ctx.lineWidth = 2.6;
  ctx.fillRect(x, y, w, h);
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath();
  ctx.moveTo(x + w * 0.5, y);
  ctx.lineTo(x + w * 0.5, y + h);
  ctx.moveTo(x, y + h * 0.5);
  ctx.lineTo(x + w, y + h * 0.5);
  ctx.stroke();
  // Cute curtains
  ctx.fillStyle = curtains;
  ctx.beginPath();
  ctx.moveTo(x - 10, y - 6);
  ctx.lineTo(x + 28, y - 6);
  ctx.quadraticCurveTo(x + 14, y + h * 0.6, x + 16, y + h + 10);
  ctx.lineTo(x - 14, y + h + 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + w + 10, y - 6);
  ctx.lineTo(x + w - 28, y - 6);
  ctx.quadraticCurveTo(x + w - 14, y + h * 0.6, x + w - 16, y + h + 10);
  ctx.lineTo(x + w + 14, y + h + 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawCeilingLamp(ctx: CanvasRenderingContext2D, cx: number, shade: string): void {
  ctx.strokeStyle = LINE_SOFT;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx, 0);
  ctx.lineTo(cx, 72);
  ctx.stroke();
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.arc(cx, 96, 36, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 243, 191, 0.5)';
  ctx.beginPath();
  ctx.arc(cx, 98, 12, 0, Math.PI);
  ctx.fill();
}

function drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, fill: string): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.65);
  ctx.bezierCurveTo(x - s * 1.1, y + s * 0.1, x - s * 1.1, y - s * 0.85, x, y - s * 0.25);
  ctx.bezierCurveTo(x + s * 1.1, y - s * 0.85, x + s * 1.1, y + s * 0.1, x, y + s * 0.65);
  ctx.fill();
}

function drawPottedPlant(ctx: CanvasRenderingContext2D, cx: number, fy: number): void {
  ctx.fillStyle = '#e07a5f';
  ctx.beginPath();
  ctx.moveTo(cx - 20, fy - 42);
  ctx.lineTo(cx + 20, fy - 42);
  ctx.lineTo(cx + 15, fy);
  ctx.lineTo(cx - 15, fy);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#74c69d';
  for (const [ox, oy, ang] of [[-14, -56, -0.5], [14, -56, 0.5], [0, -68, 0]] as const) {
    ctx.beginPath();
    ctx.ellipse(cx + ox, fy + oy, 16, 9, ang, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

// --- 20 Rich Real Room Interiors ---

function drawLounge(ctx: CanvasRenderingContext2D, fy: number, _time: number): void {
  drawCeilingLamp(ctx, 560, '#fff3bf');
  drawWindow(ctx, 250, 140, 150, 140, '#ffd6e7');

  // Framed heart painting
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(520, 160, 128, 90);
  ctx.strokeRect(520, 160, 128, 90);
  ctx.fillStyle = '#e7f5ff';
  ctx.fillRect(530, 170, 108, 70);
  drawHeart(ctx, 584, 204, 15, '#ff8cc6');

  // Cozy oval rug
  ctx.fillStyle = 'rgba(255, 198, 224, 0.65)';
  ctx.beginPath();
  ctx.ellipse(570, fy - 8, 215, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Bookshelf on right
  ctx.fillStyle = '#e6ccb2';
  ctx.fillRect(880, fy - 205, 118, 205);
  ctx.strokeRect(880, fy - 205, 118, 205);
  const bCols = ['#ff8cc6', '#72efdd', '#ffd166', '#b197fc'];
  for (let r = 0; r < 3; r++) {
    const ry = fy - 150 + r * 52;
    ctx.beginPath();
    ctx.moveTo(880, ry);
    ctx.lineTo(998, ry);
    ctx.stroke();
    for (let b = 0; b < 5; b++) {
      ctx.fillStyle = bCols[(b + r) % bCols.length];
      ctx.fillRect(890 + b * 20, ry - 34, 15, 34);
      ctx.strokeRect(890 + b * 20, ry - 34, 15, 34);
    }
  }

  // Cozy Sofa
  ctx.fillStyle = '#f3a6c8';
  ctx.beginPath();
  ctx.roundRect(435, fy - 112, 260, 62, 16);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffd6e7';
  ctx.beginPath();
  ctx.roundRect(418, fy - 72, 294, 54, 14);
  ctx.fill();
  ctx.stroke();
  // Cushions & pillows
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.roundRect(444, fy - 96, 40, 32, 9);
  ctx.roundRect(646, fy - 96, 40, 32, 9);
  ctx.fill();
  ctx.stroke();

  // Small Coffee table + mug in front of sofa
  ctx.fillStyle = '#ddb892';
  ctx.fillRect(500, fy - 42, 130, 12);
  ctx.strokeRect(500, fy - 42, 130, 12);
  ctx.fillRect(512, fy - 30, 10, 30);
  ctx.fillRect(608, fy - 30, 10, 30);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(556, fy - 58, 18, 16);
  ctx.strokeRect(556, fy - 58, 18, 16);

  // Tall floor lamp
  ctx.beginPath();
  ctx.moveTo(760, fy);
  ctx.lineTo(760, fy - 180);
  ctx.stroke();
  ctx.fillStyle = '#fff3bf';
  ctx.beginPath();
  ctx.moveTo(728, fy - 166);
  ctx.lineTo(744, fy - 216);
  ctx.lineTo(776, fy - 216);
  ctx.lineTo(792, fy - 166);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  drawPottedPlant(ctx, 295, fy);
}

function drawBathroom(ctx: CanvasRenderingContext2D, fy: number, time: number): void {
  drawCeilingLamp(ctx, 560, '#e3fafc');

  // Frosted bathroom window
  drawWindow(ctx, 520, 152, 130, 96, '#c3fae8', '#f0faff');

  // Towel rack with 2 fluffy hanging towels on right
  ctx.fillStyle = '#adb5bd';
  ctx.fillRect(830, fy - 196, 135, 10);
  ctx.strokeRect(830, fy - 196, 135, 10);
  ctx.fillStyle = '#ffd6e7';
  ctx.beginPath();
  ctx.roundRect(844, fy - 186, 46, 86, [0, 0, 8, 8]);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#a5d8ff';
  ctx.beginPath();
  ctx.roundRect(906, fy - 186, 46, 74, [0, 0, 8, 8]);
  ctx.fill();
  ctx.stroke();

  // Sink Vanity + Oval Mirror + Toothbrush cup (left side!)
  ctx.fillStyle = '#e7f5ff';
  ctx.beginPath();
  ctx.ellipse(215, 250, 52, 68, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(192, 224);
  ctx.lineTo(222, 276);
  ctx.stroke();
  ctx.strokeStyle = LINE_SOFT;
  ctx.lineWidth = 2.4;

  // Vanity cabinet & sink basin
  ctx.fillStyle = '#fffdf6';
  ctx.fillRect(145, fy - 106, 140, 106);
  ctx.strokeRect(145, fy - 106, 140, 106);
  ctx.fillStyle = '#c3fae8';
  ctx.fillRect(156, fy - 92, 54, 78);
  ctx.strokeRect(156, fy - 92, 54, 78);
  ctx.fillRect(220, fy - 92, 54, 78);
  ctx.strokeRect(220, fy - 92, 54, 78);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(136, fy - 120, 158, 18, 6);
  ctx.fill();
  ctx.stroke();
  // Faucet + toothbrush cup
  ctx.fillStyle = '#ced4da';
  ctx.fillRect(210, fy - 144, 10, 24);
  ctx.strokeRect(210, fy - 144, 10, 24);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(160, fy - 142, 18, 22);
  ctx.strokeRect(160, fy - 142, 18, 22);
  ctx.strokeStyle = '#ff8cc6';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(165, fy - 142);
  ctx.lineTo(162, fy - 160);
  ctx.moveTo(172, fy - 142);
  ctx.lineTo(176, fy - 158);
  ctx.stroke();
  ctx.strokeStyle = LINE_SOFT;
  ctx.lineWidth = 2.4;

  // REAL CARTOON TOILET + TP ROLL (center-left!)
  // Toilet tank
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(350, fy - 134, 58, 72, 8);
  ctx.fill();
  ctx.stroke();
  // Tank lid
  ctx.fillStyle = '#f1f3f5';
  ctx.beginPath();
  ctx.roundRect(344, fy - 144, 70, 14, 5);
  ctx.fill();
  ctx.stroke();
  // Flush handle
  ctx.fillStyle = '#adb5bd';
  ctx.fillRect(396, fy - 122, 16, 6);
  ctx.strokeRect(396, fy - 122, 16, 6);
  // Bowl & pedestal
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(356, fy - 62);
  ctx.lineTo(434, fy - 62);
  ctx.quadraticCurveTo(434, fy - 18, 404, fy - 18);
  ctx.lineTo(408, fy);
  ctx.lineTo(362, fy);
  ctx.lineTo(368, fy - 18);
  ctx.quadraticCurveTo(356, fy - 24, 356, fy - 62);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Seat rim
  ctx.fillStyle = '#e7f5ff';
  ctx.beginPath();
  ctx.roundRect(358, fy - 68, 78, 12, 6);
  ctx.fill();
  ctx.stroke();
  // Toilet paper roll holder
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(450, fy - 108, 30, 32, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#dee2e6';
  ctx.beginPath();
  ctx.arc(465, fy - 92, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(450, fy - 80, 16, 26);
  ctx.strokeRect(450, fy - 80, 16, 26);

  // Clawfoot BATHTUB + shower curtain pipe + bubbles + RUBBER DUCKY!
  ctx.strokeStyle = '#adb5bd';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(748, fy - 64);
  ctx.lineTo(748, fy - 214);
  ctx.lineTo(718, fy - 214);
  ctx.stroke();
  ctx.fillStyle = '#ced4da';
  ctx.strokeStyle = LINE_SOFT;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(718, fy - 208, 11, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Gentle falling water droplets from showerhead
  ctx.fillStyle = '#74c0fc';
  for (let d = 0; d < 4; d++) {
    const dy = fy - 190 + ((time * 160 + d * 32) % 105);
    ctx.beginPath();
    ctx.ellipse(710 + (d % 2) * 14, dy, 3, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fluffy bath mat
  ctx.fillStyle = '#ffd6e7';
  ctx.beginPath();
  ctx.roundRect(545, fy - 10, 190, 14, 7);
  ctx.fill();
  ctx.stroke();

  // Bathtub body + cute feet
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(530, fy - 98, 240, 82, [10, 10, 38, 38]);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(562, fy - 8, 10, 0, Math.PI * 2);
  ctx.arc(738, fy - 8, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Water & foam bubbles
  ctx.fillStyle = '#74c0fc';
  ctx.fillRect(542, fy - 102, 216, 14);
  for (let i = 0; i < 8; i++) {
    const bx = 556 + i * 27;
    const by = fy - 108 - Math.abs(Math.sin(time * 2.4 + i * 0.9)) * 16;
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(bx, by, 10 + (i % 3) * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  // Rubber ducky
  ctx.fillStyle = '#ffd43b';
  ctx.beginPath();
  ctx.arc(624, fy - 112, 13, 0, Math.PI * 2);
  ctx.arc(638, fy - 125, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ff922b';
  ctx.beginPath();
  ctx.moveTo(646, fy - 126);
  ctx.lineTo(656, fy - 122);
  ctx.lineTo(646, fy - 118);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tiny "Bubble Bath!" label well clear of rising bubbles and ducky
  ctx.fillStyle = 'rgba(47,41,61,0.5)';
  ctx.font = `900 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('Bubble Bath!', 625, fy - 166);
}

function drawCloud(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale = 1): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(-48, 0);
  ctx.arc(-26, 0, 22, Math.PI, Math.PI * 1.85);
  ctx.arc(4, -10, 28, Math.PI * 1.1, Math.PI * 1.9);
  ctx.arc(32, 0, 20, Math.PI * 1.25, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawGarden(ctx: CanvasRenderingContext2D, fy: number, time: number): void {
  // Smiling sun + clouds
  ctx.fillStyle = '#ffd43b';
  ctx.beginPath();
  ctx.arc(210, 140, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  drawCloud(ctx, 490, 138, 1);
  drawCloud(ctx, 820, 162, 1.05);

  // Rolling background bushes
  ctx.fillStyle = '#95d5b2';
  for (const bx of [160, 340, 560, 790, 960]) {
    ctx.beginPath();
    ctx.arc(bx, fy - 42, 72, Math.PI, Math.PI * 2);
    ctx.fill();
  }

  // White picket fence
  ctx.fillStyle = '#fffdf6';
  ctx.fillRect(0, fy - 72, ARENA.width, 14);
  ctx.fillRect(0, fy - 38, ARENA.width, 14);
  for (let x = 20; x < ARENA.width; x += 62) {
    ctx.beginPath();
    ctx.moveTo(x, fy);
    ctx.lineTo(x, fy - 96);
    ctx.lineTo(x + 13, fy - 110);
    ctx.lineTo(x + 26, fy - 96);
    ctx.lineTo(x + 26, fy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Apple tree on left
  ctx.fillStyle = '#c28e5c';
  ctx.fillRect(190, fy - 180, 38, 180);
  ctx.strokeRect(190, fy - 180, 38, 180);
  ctx.fillStyle = '#74c69d';
  ctx.beginPath();
  ctx.arc(209, fy - 220, 78, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  for (const [ax, ay] of [[182, fy - 230], [234, fy - 210], [202, fy - 185]] as const) {
    ctx.fillStyle = '#ff8cc6';
    ctx.beginPath();
    ctx.arc(ax, ay, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Garden bench
  ctx.fillStyle = '#ddb892';
  ctx.fillRect(500, fy - 86, 170, 26);
  ctx.strokeRect(500, fy - 86, 170, 26);
  ctx.fillRect(492, fy - 52, 186, 16);
  ctx.strokeRect(492, fy - 52, 186, 16);
  ctx.fillRect(506, fy - 36, 12, 36);
  ctx.fillRect(652, fy - 36, 12, 36);

  // Sunflowers + watering can
  for (const sx of [360, 760, 880]) {
    const sway = Math.sin(time * 2 + sx) * 4;
    ctx.strokeStyle = '#40916c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(sx, fy);
    ctx.quadraticCurveTo(sx + sway, fy - 60, sx + sway, fy - 115);
    ctx.stroke();
    ctx.strokeStyle = LINE_SOFT;
    ctx.lineWidth = 2.2;
    ctx.fillStyle = '#ffd43b';
    ctx.beginPath();
    ctx.arc(sx + sway, fy - 118, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8d6e63';
    ctx.beginPath();
    ctx.arc(sx + sway, fy - 118, 10, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#74c0fc';
  ctx.beginPath();
  ctx.roundRect(410, fy - 42, 46, 36, 6);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(456, fy - 24);
  ctx.lineTo(478, fy - 40);
  ctx.stroke();
}

function drawShed(ctx: CanvasRenderingContext2D, fy: number): void {
  // Diagonal wood ceiling rafters
  ctx.strokeStyle = '#b08968';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(0, 120);
  ctx.lineTo(640, 0);
  ctx.lineTo(1280, 120);
  ctx.stroke();
  ctx.strokeStyle = LINE_SOFT;
  ctx.lineWidth = 2.4;

  // Small window
  drawWindow(ctx, 260, 165, 110, 96, '#ffe8cc', '#d9f2ff');

  // Pegboard with hanging tools (rake, shovel, trowel, hammer, coiled hose)
  ctx.fillStyle = '#e6ccb2';
  ctx.fillRect(430, 160, 290, 175);
  ctx.strokeRect(430, 160, 290, 175);
  for (const tx of [475, 535, 595, 655]) {
    ctx.beginPath();
    ctx.moveTo(tx, 184);
    ctx.lineTo(tx, 290);
    ctx.stroke();
  }
  // Rake head
  ctx.fillStyle = '#95d5b2';
  ctx.fillRect(457, 290, 36, 12);
  ctx.strokeRect(457, 290, 36, 12);
  // Shovel
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(535, 298, 16, 0, Math.PI);
  ctx.fill();
  ctx.stroke();
  // Trowel
  ctx.fillStyle = '#ff99c8';
  ctx.fillRect(582, 286, 26, 24);
  ctx.strokeRect(582, 286, 26, 24);
  // Hammer
  ctx.fillStyle = '#74c0fc';
  ctx.fillRect(636, 282, 38, 14);
  ctx.strokeRect(636, 282, 38, 14);

  // Workbench with clay pots & paint cans
  ctx.fillStyle = '#c9a684';
  ctx.fillRect(440, fy - 92, 310, 18);
  ctx.strokeRect(440, fy - 92, 310, 18);
  ctx.fillRect(456, fy - 74, 16, 74);
  ctx.fillRect(718, fy - 74, 16, 74);
  ctx.fillStyle = '#72efdd';
  ctx.fillRect(475, fy - 128, 34, 36);
  ctx.strokeRect(475, fy - 128, 34, 36);
  ctx.fillStyle = '#ff99c8';
  ctx.fillRect(524, fy - 122, 30, 30);
  ctx.strokeRect(524, fy - 122, 30, 30);
  drawPottedPlant(ctx, 640, fy - 92);

  // Cute wheelbarrow on right
  ctx.fillStyle = '#ff8cc6';
  ctx.beginPath();
  ctx.moveTo(810, fy - 68);
  ctx.lineTo(940, fy - 68);
  ctx.lineTo(918, fy - 24);
  ctx.lineTo(830, fy - 24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#495057';
  ctx.beginPath();
  ctx.arc(928, fy - 16, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(820, fy - 62);
  ctx.lineTo(775, fy - 78);
  ctx.stroke();
}

function drawKitchen(ctx: CanvasRenderingContext2D, fy: number, _time: number): void {
  drawCeilingLamp(ctx, 620, '#ffd8a8');
  drawWindow(ctx, 430, 145, 160, 120, '#ffd6e7');
  // Upper cabinets
  ctx.fillStyle = '#fff3bf';
  ctx.fillRect(630, 130, 210, 86);
  ctx.strokeRect(630, 130, 210, 86);
  ctx.beginPath();
  ctx.moveTo(735, 130);
  ctx.lineTo(735, 216);
  ctx.stroke();
  // Pastel fridge
  ctx.fillStyle = '#c3fae8';
  ctx.beginPath();
  ctx.roundRect(220, fy - 215, 118, 215, 12);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(220, fy - 130);
  ctx.lineTo(338, fy - 130);
  ctx.stroke();
  ctx.fillStyle = '#ff8cc6';
  ctx.fillRect(245, fy - 175, 14, 14);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(275, fy - 165, 16, 12);
  // Stove + Counter
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(420, fy - 102, 420, 102);
  ctx.strokeRect(420, fy - 102, 420, 102);
  ctx.fillStyle = '#dee2e6';
  ctx.fillRect(460, fy - 76, 86, 62);
  ctx.strokeRect(460, fy - 76, 86, 62);
  // Bubbling pot + cupcake stand
  ctx.fillStyle = '#74c0fc';
  ctx.fillRect(480, fy - 132, 46, 30);
  ctx.strokeRect(480, fy - 132, 46, 30);
  ctx.fillStyle = '#ff99c8';
  ctx.beginPath();
  ctx.arc(710, fy - 126, 20, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(692, fy - 126, 36, 24);
  ctx.strokeRect(692, fy - 126, 36, 24);
}

function drawBedroom(ctx: CanvasRenderingContext2D, fy: number, _time: number): void {
  drawWindow(ctx, 260, 140, 130, 125, '#e5dbff', '#d0ebff');
  // Cozy bed with fluffy quilt & pillows
  ctx.fillStyle = '#d4a373';
  ctx.fillRect(390, fy - 136, 22, 136);
  ctx.strokeRect(390, fy - 136, 22, 136);
  ctx.fillRect(690, fy - 96, 18, 96);
  ctx.strokeRect(690, fy - 96, 18, 96);
  ctx.fillStyle = '#ffd6e7';
  ctx.beginPath();
  ctx.roundRect(412, fy - 86, 280, 62, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(418, fy - 106, 72, 32, 12);
  ctx.fill();
  ctx.stroke();
  // Cute nightstand + lamp
  ctx.fillStyle = '#fff3bf';
  ctx.fillRect(740, fy - 72, 70, 72);
  ctx.strokeRect(740, fy - 72, 70, 72);
  ctx.fillStyle = '#ff99c8';
  ctx.beginPath();
  ctx.moveTo(754, fy - 94);
  ctx.lineTo(766, fy - 126);
  ctx.lineTo(786, fy - 126);
  ctx.lineTo(798, fy - 94);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  drawPottedPlant(ctx, 900, fy);
}

function drawArtStudio(ctx: CanvasRenderingContext2D, fy: number): void {
  drawWindow(ctx, 230, 135, 160, 125, '#ffd6e7');
  // Easel
  ctx.strokeStyle = '#c28e5c';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(500, fy - 180);
  ctx.lineTo(445, fy);
  ctx.moveTo(590, fy - 180);
  ctx.lineTo(645, fy);
  ctx.stroke();
  ctx.strokeStyle = LINE_SOFT;
  ctx.lineWidth = 2.6;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(465, fy - 220, 160, 118);
  ctx.strokeRect(465, fy - 220, 160, 118);
  ctx.fillStyle = '#ff99c8';
  ctx.beginPath();
  ctx.arc(515, fy - 165, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#72efdd';
  ctx.beginPath();
  ctx.arc(572, fy - 148, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(542, fy - 185, 14, 0, Math.PI * 2);
  ctx.fill();
  // Paint table with jars
  ctx.fillStyle = '#e6ccb2';
  ctx.fillRect(690, fy - 62, 220, 14);
  ctx.strokeRect(690, fy - 62, 220, 14);
  const jars = ['#ff99c8', '#72efdd', '#ffd166', '#b197fc'];
  for (let i = 0; i < jars.length; i++) {
    ctx.fillStyle = jars[i];
    ctx.fillRect(710 + i * 48, fy - 102, 32, 40);
    ctx.strokeRect(710 + i * 48, fy - 102, 32, 40);
  }
}

function drawPlayroom(ctx: CanvasRenderingContext2D, fy: number): void {
  drawWindow(ctx, 270, 140, 140, 115, '#ffd166');
  const bCols = ['#ff99c8', '#ffd166', '#72efdd', '#a5d8ff'];
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = bCols[i];
    ctx.fillRect(460 + i * 52, fy - 52, 48, 52);
    ctx.strokeRect(460 + i * 52, fy - 52, 48, 52);
  }
  ctx.fillStyle = bCols[3];
  ctx.fillRect(486, fy - 104, 48, 52);
  ctx.strokeRect(486, fy - 104, 48, 52);
  // Bouncy ball + toy chest
  ctx.fillStyle = '#ff8cc6';
  ctx.beginPath();
  ctx.arc(710, fy - 38, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.roundRect(790, fy - 86, 150, 86, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#72efdd';
  ctx.fillRect(784, fy - 100, 162, 18);
  ctx.strokeRect(784, fy - 100, 162, 18);
}

function drawMusicRoom(ctx: CanvasRenderingContext2D, fy: number, time: number): void {
  // Big upright piano
  ctx.fillStyle = '#5f3dc4';
  ctx.beginPath();
  ctx.roundRect(380, fy - 165, 290, 165, [14, 14, 0, 0]);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(398, fy - 90, 254, 46);
  ctx.strokeRect(398, fy - 90, 254, 46);
  for (let x = 422; x < 650; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, fy - 90);
    ctx.lineTo(x, fy - 44);
    ctx.stroke();
  }
  for (const x of [414, 438, 486, 510, 534, 582, 606]) {
    ctx.fillStyle = INK;
    ctx.fillRect(x, fy - 90, 14, 26);
  }
  // Boombox on right
  ctx.fillStyle = '#ff99c8';
  ctx.beginPath();
  ctx.roundRect(760, fy - 76, 140, 76, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(796, fy - 38, 22, 0, Math.PI * 2);
  ctx.arc(864, fy - 38, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Floating musical notes
  ctx.fillStyle = '#7048e8';
  ctx.font = `900 36px ${FONT}`;
  ctx.fillText('♪', 420, 230 + Math.sin(time * 3) * 10);
  ctx.fillText('♫', 560, 195 + Math.cos(time * 2.6) * 10);
  ctx.fillText('♪', 700, 235 + Math.sin(time * 3.4) * 10);
}

function drawLibrary(ctx: CanvasRenderingContext2D, fy: number): void {
  const bookCols = ['#ff8cc6', '#ffd166', '#72efdd', '#b197fc', '#74c0fc'];
  for (const sx of [250, 590]) {
    ctx.fillStyle = '#c9a684';
    ctx.fillRect(sx, fy - 255, 220, 255);
    ctx.strokeRect(sx, fy - 255, 220, 255);
    for (let row = 0; row < 4; row++) {
      const ry = fy - 208 + row * 58;
      ctx.beginPath();
      ctx.moveTo(sx, ry);
      ctx.lineTo(sx + 220, ry);
      ctx.stroke();
      for (let b = 0; b < 9; b++) {
        ctx.fillStyle = bookCols[(b + row) % bookCols.length];
        ctx.fillRect(sx + 10 + b * 22, ry - 40, 18, 40);
        ctx.strokeRect(sx + 10 + b * 22, ry - 40, 18, 40);
      }
    }
  }
  // Cozy reading armchair
  ctx.fillStyle = '#ffd6e7';
  ctx.beginPath();
  ctx.roundRect(845, fy - 96, 110, 96, 18);
  ctx.fill();
  ctx.stroke();
}

function drawCandyShop(ctx: CanvasRenderingContext2D, fy: number): void {
  // Striped candy awning
  for (let x = 0; x < ARENA.width; x += 64) {
    ctx.fillStyle = (x / 64) % 2 === 0 ? '#ff8cc6' : '#ffffff';
    ctx.fillRect(x, 0, 64, 72);
    ctx.strokeRect(x, 0, 64, 72);
  }
  for (const [lx, lc] of [[280, '#ff8cc6'], [520, '#72efdd'], [780, '#ffd166']] as const) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(lx - 6, fy - 145, 12, 145);
    ctx.strokeRect(lx - 6, fy - 145, 12, 145);
    ctx.fillStyle = lc;
    ctx.beginPath();
    ctx.arc(lx, fy - 170, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(lx, fy - 170, 24, 0, Math.PI * 1.4);
    ctx.stroke();
    ctx.strokeStyle = LINE_SOFT;
    ctx.lineWidth = 2.4;
  }
}

function drawTreehouse(ctx: CanvasRenderingContext2D, fy: number): void {
  ctx.fillStyle = '#95d5b2';
  ctx.beginPath();
  ctx.arc(240, 175, 100, 0, Math.PI * 2);
  ctx.arc(820, 175, 100, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Round lookout window
  ctx.fillStyle = '#bae6fd';
  ctx.beginPath();
  ctx.arc(540, 250, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(466, 250);
  ctx.lineTo(614, 250);
  ctx.moveTo(540, 176);
  ctx.lineTo(540, 324);
  ctx.stroke();
  // Cozy beanbag
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.ellipse(380, fy - 34, 62, 42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawGreenhouse(ctx: CanvasRenderingContext2D, fy: number): void {
  ctx.strokeStyle = 'rgba(56, 217, 169, 0.45)';
  ctx.lineWidth = 5;
  for (let x = 220; x <= 900; x += 220) {
    ctx.beginPath();
    ctx.arc(x, fy, 170, Math.PI, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = LINE_SOFT;
  ctx.lineWidth = 2.4;
  for (const px of [280, 460, 640, 820]) {
    drawPottedPlant(ctx, px, fy);
  }
}

function drawBakery(ctx: CanvasRenderingContext2D, fy: number): void {
  // Brick oven
  ctx.fillStyle = '#f7c59f';
  ctx.beginPath();
  ctx.arc(380, fy, 102, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffe066';
  ctx.beginPath();
  ctx.arc(380, fy, 50, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Display counter + tiered cake!
  ctx.fillStyle = '#fffdf6';
  ctx.fillRect(610, fy - 76, 260, 76);
  ctx.strokeRect(610, fy - 76, 260, 76);
  ctx.fillStyle = '#ffd6e7';
  ctx.fillRect(665, fy - 126, 150, 50);
  ctx.strokeRect(665, fy - 126, 150, 50);
  ctx.fillStyle = '#fff3bf';
  ctx.fillRect(692, fy - 166, 96, 40);
  ctx.strokeRect(692, fy - 166, 96, 40);
  ctx.fillStyle = '#ff8cc6';
  ctx.fillRect(716, fy - 196, 48, 30);
  ctx.strokeRect(716, fy - 196, 48, 30);
}

function drawPoolDeck(ctx: CanvasRenderingContext2D, fy: number, time: number): void {
  ctx.fillStyle = '#66d9e8';
  ctx.fillRect(240, fy - 42, 580, 42);
  ctx.strokeRect(240, fy - 42, 580, 42);
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    const wx = 270 + i * 90 + Math.sin(time * 3 + i) * 12;
    ctx.beginPath();
    ctx.moveTo(wx, fy - 22);
    ctx.lineTo(wx + 38, fy - 22);
    ctx.stroke();
  }
  ctx.strokeStyle = LINE_SOFT;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(890, fy);
  ctx.lineTo(890, fy - 190);
  ctx.stroke();
  ctx.fillStyle = '#ff8cc6';
  ctx.beginPath();
  ctx.arc(890, fy - 180, 74, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawAtticNook(ctx: CanvasRenderingContext2D, fy: number): void {
  ctx.strokeStyle = '#b08968';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(0, 150);
  ctx.lineTo(640, 0);
  ctx.lineTo(1280, 150);
  ctx.stroke();
  ctx.strokeStyle = LINE_SOFT;
  ctx.lineWidth = 2.6;
  ctx.fillStyle = '#e7f5ff';
  ctx.beginPath();
  ctx.arc(540, 220, 68, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(472, 220);
  ctx.lineTo(608, 220);
  ctx.moveTo(540, 152);
  ctx.lineTo(540, 288);
  ctx.stroke();
  // Treasure chest
  ctx.fillStyle = '#d4a373';
  ctx.beginPath();
  ctx.roundRect(690, fy - 80, 130, 80, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(742, fy - 50, 26, 20);
  ctx.strokeRect(742, fy - 50, 26, 20);
}

function drawAquarium(ctx: CanvasRenderingContext2D, _fy: number, time: number): void {
  ctx.fillStyle = '#74c0fc';
  ctx.beginPath();
  ctx.roundRect(220, 150, 660, 290, 26);
  ctx.fill();
  ctx.stroke();
  const fish = [
    [340, 240, '#ffd166'],
    [520, 320, '#ff8cc6'],
    [710, 250, '#a8e6cf'],
    [430, 380, '#ffa94d'],
  ] as const;
  for (let i = 0; i < fish.length; i++) {
    const [fx0, fy0, fc] = fish[i];
    const fx = 260 + ((fx0 - 260 + time * (32 + i * 10)) % 560);
    const fy = fy0 + Math.sin(time * 3 + i) * 10;
    ctx.fillStyle = fc;
    ctx.beginPath();
    ctx.ellipse(fx, fy, 22, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(fx - 20, fy);
    ctx.lineTo(fx - 34, fy - 12);
    ctx.lineTo(fx - 34, fy + 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

function drawObservatory(ctx: CanvasRenderingContext2D, fy: number, _time: number): void {
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(460, 220, 32, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#ff8cc6';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(460, 220, 58, 13, -0.3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = LINE_SOFT;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(740, fy);
  ctx.lineTo(760, fy - 102);
  ctx.lineTo(780, fy);
  ctx.stroke();
  ctx.fillStyle = '#a5d8ff';
  ctx.save();
  ctx.translate(760, fy - 116);
  ctx.rotate(-0.45);
  ctx.fillRect(-58, -14, 126, 28);
  ctx.strokeRect(-58, -14, 126, 28);
  ctx.restore();
}

function drawCloudDeck(ctx: CanvasRenderingContext2D, fy: number, _time: number): void {
  const rCols = ['#ff99c8', '#ffd166', '#a8e6cf', '#74c0fc', '#b197fc'];
  for (let i = 0; i < rCols.length; i++) {
    ctx.strokeStyle = rCols[i];
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(540, fy + 20, 320 - i * 16, Math.PI, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = LINE_SOFT;
  ctx.lineWidth = 2.4;
  for (const cx of [250, 560, 840]) {
    drawCloud(ctx, cx, fy - 14, 1.25);
  }
}

function drawThroneRoom(ctx: CanvasRenderingContext2D, fy: number, _time: number): void {
  ctx.fillStyle = 'rgba(255, 140, 198, 0.35)';
  ctx.fillRect(260, fy - 16, 720, 16);
  ctx.strokeStyle = '#fab005';
  ctx.lineWidth = 6;
  for (const ax of [340, 560, 780]) {
    ctx.beginPath();
    ctx.arc(ax, 270, 84, Math.PI, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = LINE_SOFT;
  ctx.lineWidth = 2.6;
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(490, 210);
  ctx.lineTo(500, 152);
  ctx.lineTo(525, 184);
  ctx.lineTo(540, 140);
  ctx.lineTo(555, 184);
  ctx.lineTo(580, 152);
  ctx.lineTo(590, 210);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}
