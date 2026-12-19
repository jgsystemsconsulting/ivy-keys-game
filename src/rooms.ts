import { ARENA } from './types.ts';

const INK = '#2f293d';
const FONT = '"Comic Sans MS", "Chalkboard SE", "Segoe Print", system-ui, sans-serif';

export interface RoomTheme {
  readonly stage: number;
  readonly name: string;
  readonly wall: string;
  readonly stripe: string;
  readonly floor: string;
  readonly floorDark: string;
}

export const ROOM_THEMES: readonly RoomTheme[] = [
  { stage: 1, name: 'Lounge', wall: '#fffdf6', stripe: 'rgba(230, 185, 160, 0.2)', floor: '#d3f9d8', floorDark: '#8ce99a' },
  { stage: 2, name: 'Bathroom', wall: '#e7f8ff', stripe: 'rgba(116, 192, 252, 0.28)', floor: '#c3fae8', floorDark: '#63e6be' },
  { stage: 3, name: 'Garden', wall: '#f2fff5', stripe: 'rgba(116, 198, 157, 0.18)', floor: '#b7e4c7', floorDark: '#74c69d' },
  { stage: 4, name: 'Shed', wall: '#f7ece0', stripe: 'rgba(176, 137, 104, 0.28)', floor: '#e6ccb2', floorDark: '#ddb892' },
  { stage: 5, name: 'Kitchen', wall: '#fff9e8', stripe: 'rgba(255, 192, 120, 0.22)', floor: '#ffec99', floorDark: '#ffd43b' },
  { stage: 6, name: 'Bedroom', wall: '#f8f0fc', stripe: 'rgba(177, 151, 252, 0.2)', floor: '#e5dbff', floorDark: '#d0bfff' },
  { stage: 7, name: 'Art Studio', wall: '#fff5f7', stripe: 'rgba(247, 131, 172, 0.18)', floor: '#ffd6e7', floorDark: '#ffa8c5' },
  { stage: 8, name: 'Playroom', wall: '#fffbe6', stripe: 'rgba(116, 192, 252, 0.18)', floor: '#d0ebff', floorDark: '#a5d8ff' },
  { stage: 9, name: 'Music Room', wall: '#f3f0ff', stripe: 'rgba(140, 120, 230, 0.2)', floor: '#d0bfff', floorDark: '#b197fc' },
  { stage: 10, name: 'Library', wall: '#faf0e6', stripe: 'rgba(160, 120, 90, 0.18)', floor: '#e6ccb2', floorDark: '#c9a684' },
  { stage: 11, name: 'Candy Shop', wall: '#fff0f6', stripe: 'rgba(255, 140, 198, 0.26)', floor: '#ffdeeb', floorDark: '#fcc2d7' },
  { stage: 12, name: 'Treehouse', wall: '#eef7e8', stripe: 'rgba(130, 165, 100, 0.22)', floor: '#d8e2c8', floorDark: '#b7cc9a' },
  { stage: 13, name: 'Greenhouse', wall: '#e8fff7', stripe: 'rgba(56, 217, 169, 0.22)', floor: '#b7e4c7', floorDark: '#74c69d' },
  { stage: 14, name: 'Bakery', wall: '#fff4e6', stripe: 'rgba(255, 169, 77, 0.22)', floor: '#ffd8a8', floorDark: '#ffc078' },
  { stage: 15, name: 'Pool Deck', wall: '#e3f9ff', stripe: 'rgba(34, 184, 207, 0.2)', floor: '#99e9f2', floorDark: '#66d9e8' },
  { stage: 16, name: 'Attic Nook', wall: '#f4ede4', stripe: 'rgba(155, 130, 110, 0.22)', floor: '#e6ccb2', floorDark: '#cbb092' },
  { stage: 17, name: 'Aquarium', wall: '#e2f4ff', stripe: 'rgba(77, 171, 247, 0.22)', floor: '#a5d8ff', floorDark: '#74c0fc' },
  { stage: 18, name: 'Observatory', wall: '#ede8ff', stripe: 'rgba(132, 94, 247, 0.18)', floor: '#d0bfff', floorDark: '#b197fc' },
  { stage: 19, name: 'Cloud Deck', wall: '#f0f8ff', stripe: 'rgba(255, 209, 102, 0.2)', floor: '#e7f5ff', floorDark: '#d0ebff' },
  { stage: 20, name: 'Throne Room', wall: '#fff6fa', stripe: 'rgba(255, 209, 102, 0.26)', floor: '#ffe082', floorDark: '#fcc419' },
];

export function roomThemeForStage(stage: number): RoomTheme {
  const idx = Math.max(0, Math.min(ROOM_THEMES.length - 1, Math.floor(stage) - 1));
  return ROOM_THEMES[idx];
}

export function drawRoomDecor(ctx: CanvasRenderingContext2D, stage: number, time: number): void {
  const fy = ARENA.floorY;
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  switch (Math.max(1, Math.min(20, Math.floor(stage)))) {
    case 1: {
      // Lounge: cozy sofa, floor lamp, framed picture, oval rug
      ctx.fillStyle = 'rgba(255, 181, 217, 0.4)';
      ctx.beginPath();
      ctx.ellipse(540, fy - 4, 150, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(47,41,61,0.3)';
      ctx.stroke();

      ctx.strokeStyle = INK;
      // Framed picture
      ctx.fillStyle = '#fff3bf';
      ctx.fillRect(465, 185, 110, 74);
      ctx.strokeRect(465, 185, 110, 74);
      ctx.fillStyle = '#a5d8ff';
      ctx.fillRect(475, 195, 90, 54);
      drawMiniHeart(ctx, 520, 222, 12, '#ff8cc6');

      // Sofa
      ctx.fillStyle = '#ffd6e7';
      ctx.beginPath();
      ctx.roundRect(410, fy - 96, 220, 56, 14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffdeeb';
      ctx.beginPath();
      ctx.roundRect(398, fy - 62, 244, 48, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.roundRect(426, fy - 86, 36, 30, 8);
      ctx.roundRect(578, fy - 86, 36, 30, 8);
      ctx.fill();
      ctx.stroke();

      // Floor lamp
      ctx.beginPath();
      ctx.moveTo(710, fy);
      ctx.lineTo(710, fy - 165);
      ctx.stroke();
      ctx.fillStyle = '#fff3bf';
      ctx.beginPath();
      ctx.moveTo(682, fy - 150);
      ctx.lineTo(696, fy - 196);
      ctx.lineTo(724, fy - 196);
      ctx.lineTo(738, fy - 150);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 2: {
      // Bathroom: tiled grid, mirror, clawfoot bathtub with bubbles + rubber ducky!
      ctx.strokeStyle = 'rgba(77, 171, 247, 0.25)';
      ctx.lineWidth = 1.6;
      for (let y = fy - 240; y < fy; y += 44) {
        ctx.beginPath();
        ctx.moveTo(64, y);
        ctx.lineTo(1040, y);
        ctx.stroke();
      }
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;

      // Mirror
      ctx.fillStyle = '#e7f5ff';
      ctx.beginPath();
      ctx.roundRect(230, 210, 96, 126, 40);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(252, 245);
      ctx.lineTo(290, 295);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;

      // Bathtub
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(450, fy - 88, 220, 74, [12, 12, 36, 36]);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#74c0fc';
      ctx.fillRect(462, fy - 92, 196, 14);
      // Floating bubbles
      for (let i = 0; i < 6; i++) {
        const bx = 480 + i * 30;
        const by = fy - 102 - Math.abs(Math.sin(time * 2.5 + i)) * 22;
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.beginPath();
        ctx.arc(bx, by, 10 + (i % 2) * 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // Cute rubber ducky
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath();
      ctx.arc(540, fy - 100, 12, 0, Math.PI * 2);
      ctx.arc(552, fy - 112, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Shower curtain / towel rack
      ctx.fillStyle = '#ffd6e7';
      ctx.fillRect(790, fy - 180, 74, 16);
      ctx.strokeRect(790, fy - 180, 74, 16);
      ctx.fillRect(800, fy - 164, 54, 70);
      ctx.strokeRect(800, fy - 164, 54, 70);
      break;
    }
    case 3: {
      // Garden: picket fence, sunflowers, drifting butterflies, watering can
      ctx.strokeStyle = 'rgba(90, 140, 100, 0.35)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(70, fy - 62);
      ctx.lineTo(1030, fy - 62);
      ctx.moveTo(70, fy - 32);
      ctx.lineTo(1030, fy - 32);
      ctx.stroke();
      for (let x = 90; x < 1020; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, fy);
        ctx.lineTo(x, fy - 86);
        ctx.lineTo(x + 12, fy - 98);
        ctx.lineTo(x + 24, fy - 86);
        ctx.lineTo(x + 24, fy);
        ctx.stroke();
      }
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      // Sunflowers
      for (const sx of [250, 480, 740, 910]) {
        const sway = Math.sin(time * 2 + sx) * 4;
        ctx.strokeStyle = '#40916c';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(sx, fy);
        ctx.quadraticCurveTo(sx + sway, fy - 60, sx + sway, fy - 115);
        ctx.stroke();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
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
      // Cute butterfly
      const bx = 380 + Math.sin(time * 1.4) * 140;
      const by = 220 + Math.cos(time * 2.2) * 32;
      ctx.fillStyle = '#ff8cc6';
      ctx.beginPath();
      ctx.ellipse(bx - 8, by, 10, 6, -0.3, 0, Math.PI * 2);
      ctx.ellipse(bx + 8, by, 10, 6, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Watering can
      ctx.fillStyle = '#74c0fc';
      ctx.beginPath();
      ctx.roundRect(610, fy - 42, 46, 36, 6);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 4: {
      // Shed: vertical wooden planks, tool rack (rake/trowel), potted plant shelf
      ctx.strokeStyle = 'rgba(139, 98, 66, 0.25)';
      ctx.lineWidth = 2;
      for (let x = 110; x < 1040; x += 58) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, fy);
        ctx.stroke();
      }
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      // Tool board
      ctx.fillStyle = '#ddb892';
      ctx.fillRect(360, 210, 240, 22);
      ctx.strokeRect(360, 210, 240, 22);
      // Hanging rake & shovel
      for (const tx of [410, 480, 550]) {
        ctx.beginPath();
        ctx.moveTo(tx, 232);
        ctx.lineTo(tx, 345);
        ctx.stroke();
      }
      ctx.fillStyle = '#95d5b2';
      ctx.fillRect(390, 342, 40, 14);
      ctx.strokeRect(390, 342, 40, 14);
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(480, 355, 16, 0, Math.PI);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ff99c8';
      ctx.fillRect(536, 338, 28, 26);
      ctx.strokeRect(536, 338, 28, 26);

      // Potted plants shelf
      ctx.fillStyle = '#b08968';
      ctx.fillRect(690, fy - 120, 220, 14);
      ctx.strokeRect(690, fy - 120, 220, 14);
      for (const px of [730, 800, 870]) {
        ctx.fillStyle = '#e07a5f';
        ctx.beginPath();
        ctx.moveTo(px - 14, fy - 148);
        ctx.lineTo(px + 14, fy - 148);
        ctx.lineTo(px + 10, fy - 120);
        ctx.lineTo(px - 10, fy - 120);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#74c69d';
        ctx.beginPath();
        ctx.arc(px, fy - 160, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }
    case 5: {
      // Kitchen: fridge, cupcake counter, sunny window
      ctx.fillStyle = '#e7f5ff';
      ctx.fillRect(420, 170, 160, 120);
      ctx.strokeRect(420, 170, 160, 120);
      ctx.beginPath();
      ctx.moveTo(500, 170);
      ctx.lineTo(500, 290);
      ctx.moveTo(420, 230);
      ctx.lineTo(580, 230);
      ctx.stroke();

      // Fridge
      ctx.fillStyle = '#c3fae8';
      ctx.beginPath();
      ctx.roundRect(190, fy - 205, 110, 205, 10);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(190, fy - 120);
      ctx.lineTo(300, fy - 120);
      ctx.stroke();

      // Counter with cupcake
      ctx.fillStyle = '#fff3bf';
      ctx.fillRect(620, fy - 92, 240, 92);
      ctx.strokeRect(620, fy - 92, 240, 92);
      ctx.fillStyle = '#ff99c8';
      ctx.beginPath();
      ctx.arc(710, fy - 114, 18, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(694, fy - 114, 32, 22);
      ctx.strokeRect(694, fy - 114, 32, 22);
      break;
    }
    case 6: {
      // Bedroom: cozy bed, bookshelf, star mobile
      ctx.fillStyle = '#ffd6e7';
      ctx.beginPath();
      ctx.roundRect(350, fy - 96, 280, 74, 14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(365, fy - 112, 72, 34, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#d0bfff';
      ctx.fillRect(720, fy - 170, 140, 170);
      ctx.strokeRect(720, fy - 170, 140, 170);
      for (let y = fy - 130; y < fy; y += 40) {
        ctx.beginPath();
        ctx.moveTo(720, y);
        ctx.lineTo(860, y);
        ctx.stroke();
      }
      break;
    }
    case 7: {
      // Art Studio: easel + paint jars
      ctx.fillStyle = '#fffdf6';
      ctx.strokeStyle = '#c28e5c';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(460, fy - 170);
      ctx.lineTo(420, fy);
      ctx.moveTo(540, fy - 170);
      ctx.lineTo(580, fy);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.fillRect(430, fy - 210, 140, 108);
      ctx.strokeRect(430, fy - 210, 140, 108);
      ctx.fillStyle = '#ff99c8';
      ctx.beginPath();
      ctx.arc(475, fy - 155, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#72efdd';
      ctx.beginPath();
      ctx.arc(525, fy - 140, 16, 0, Math.PI * 2);
      ctx.fill();
      // Paint jars
      const jars = ['#ff99c8', '#72efdd', '#ffd166', '#b197fc'];
      for (let i = 0; i < jars.length; i++) {
        ctx.fillStyle = jars[i];
        ctx.fillRect(670 + i * 44, fy - 42, 30, 42);
        ctx.strokeRect(670 + i * 44, fy - 42, 30, 42);
      }
      break;
    }
    case 8: {
      // Playroom: toy blocks, big bouncy ball, toy chest
      const bCols = ['#ff99c8', '#ffd166', '#72efdd'];
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = bCols[i];
        ctx.fillRect(430 + i * 46, fy - 46, 42, 46);
        ctx.strokeRect(430 + i * 46, fy - 46, 42, 46);
      }
      ctx.fillStyle = '#a5d8ff';
      ctx.fillRect(455, fy - 92, 42, 46);
      ctx.strokeRect(455, fy - 92, 42, 46);
      ctx.fillStyle = '#ff8cc6';
      ctx.beginPath();
      ctx.arc(710, fy - 36, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.roundRect(790, fy - 76, 130, 76, 8);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 9: {
      // Music Room: piano decal + floating notes
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(400, fy - 90, 260, 90);
      ctx.strokeRect(400, fy - 90, 260, 90);
      for (let x = 426; x < 660; x += 26) {
        ctx.beginPath();
        ctx.moveTo(x, fy - 90);
        ctx.lineTo(x, fy);
        ctx.stroke();
      }
      for (const x of [417, 443, 495, 521, 547, 599, 625]) {
        ctx.fillStyle = INK;
        ctx.fillRect(x, fy - 90, 16, 48);
      }
      ctx.fillStyle = '#7048e8';
      ctx.font = `900 34px ${FONT}`;
      ctx.fillText('♪', 420, 230 + Math.sin(time * 3) * 10);
      ctx.fillText('♫', 560, 200 + Math.cos(time * 2.6) * 10);
      ctx.fillText('♪', 700, 240 + Math.sin(time * 3.4) * 10);
      break;
    }
    case 10: {
      // Library: tall colorful bookshelves
      const bookCols = ['#ff8cc6', '#ffd166', '#72efdd', '#b197fc', '#74c0fc'];
      for (const sx of [290, 620]) {
        ctx.fillStyle = '#e6ccb2';
        ctx.fillRect(sx, fy - 240, 200, 240);
        ctx.strokeRect(sx, fy - 240, 200, 240);
        for (let row = 0; row < 4; row++) {
          const ry = fy - 200 + row * 56;
          ctx.beginPath();
          ctx.moveTo(sx, ry);
          ctx.lineTo(sx + 200, ry);
          ctx.stroke();
          for (let b = 0; b < 8; b++) {
            ctx.fillStyle = bookCols[(b + row) % bookCols.length];
            ctx.fillRect(sx + 10 + b * 22, ry - 38, 18, 38);
            ctx.strokeRect(sx + 10 + b * 22, ry - 38, 18, 38);
          }
        }
      }
      break;
    }
    case 11: {
      // Candy Shop: giant lollipops + striped awning
      for (const [lx, lc] of [[280, '#ff8cc6'], [520, '#72efdd'], [780, '#ffd166']] as const) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(lx - 5, fy - 140, 10, 140);
        ctx.strokeRect(lx - 5, fy - 140, 10, 140);
        ctx.fillStyle = lc;
        ctx.beginPath();
        ctx.arc(lx, fy - 165, 40, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(lx, fy - 165, 22, 0, Math.PI * 1.4);
        ctx.stroke();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.6;
      }
      break;
    }
    case 12: {
      // Treehouse: leafy window + rope ladder
      ctx.fillStyle = '#b7e4c7';
      ctx.beginPath();
      ctx.arc(260, 180, 90, 0, Math.PI * 2);
      ctx.arc(820, 180, 90, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#a5d8ff';
      ctx.beginPath();
      ctx.arc(540, 260, 68, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 13: {
      // Greenhouse: glass arches + potted sprouts
      ctx.strokeStyle = 'rgba(56, 217, 169, 0.4)';
      ctx.lineWidth = 4;
      for (let x = 220; x <= 900; x += 220) {
        ctx.beginPath();
        ctx.arc(x, fy, 150, Math.PI, Math.PI * 2);
        ctx.stroke();
      }
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      for (const px of [300, 480, 660, 840]) {
        ctx.fillStyle = '#e07a5f';
        ctx.fillRect(px - 18, fy - 42, 36, 42);
        ctx.strokeRect(px - 18, fy - 42, 36, 42);
        ctx.fillStyle = '#52b788';
        ctx.beginPath();
        ctx.ellipse(px - 12, fy - 58, 16, 8, -0.5, 0, Math.PI * 2);
        ctx.ellipse(px + 12, fy - 58, 16, 8, 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }
    case 14: {
      // Bakery: brick oven + tiered cake display
      ctx.fillStyle = '#f7c59f';
      ctx.beginPath();
      ctx.arc(380, fy, 92, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffe066';
      ctx.beginPath();
      ctx.arc(380, fy, 46, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffd6e7';
      ctx.fillRect(640, fy - 58, 140, 58);
      ctx.strokeRect(640, fy - 58, 140, 58);
      ctx.fillStyle = '#fff3bf';
      ctx.fillRect(664, fy - 102, 92, 44);
      ctx.strokeRect(664, fy - 102, 92, 44);
      ctx.fillStyle = '#ff8cc6';
      ctx.fillRect(688, fy - 134, 44, 32);
      ctx.strokeRect(688, fy - 134, 44, 32);
      break;
    }
    case 15: {
      // Pool Deck: aqua shimmering pool + striped beach umbrella + float ring
      ctx.fillStyle = '#66d9e8';
      ctx.fillRect(260, fy - 36, 560, 36);
      ctx.strokeRect(260, fy - 36, 560, 36);
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 6; i++) {
        const wx = 290 + i * 86 + Math.sin(time * 3 + i) * 10;
        ctx.beginPath();
        ctx.moveTo(wx, fy - 18);
        ctx.lineTo(wx + 36, fy - 18);
        ctx.stroke();
      }
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(890, fy);
      ctx.lineTo(890, fy - 180);
      ctx.stroke();
      ctx.fillStyle = '#ff8cc6';
      ctx.beginPath();
      ctx.arc(890, fy - 170, 68, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 16: {
      // Attic Nook: round window + treasure chest + boxes
      ctx.fillStyle = '#e7f5ff';
      ctx.beginPath();
      ctx.arc(540, 220, 64, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(476, 220);
      ctx.lineTo(604, 220);
      ctx.moveTo(540, 156);
      ctx.lineTo(540, 284);
      ctx.stroke();
      ctx.fillStyle = '#d4a373';
      ctx.beginPath();
      ctx.roundRect(680, fy - 76, 120, 76, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(728, fy - 46, 24, 18);
      ctx.strokeRect(728, fy - 46, 24, 18);
      break;
    }
    case 17: {
      // Aquarium: big blue tank window with swimming cartoon fish!
      ctx.fillStyle = '#74c0fc';
      ctx.beginPath();
      ctx.roundRect(240, 165, 620, 260, 24);
      ctx.fill();
      ctx.stroke();
      const fish = [
        [340, 240, '#ffd166'],
        [520, 310, '#ff8cc6'],
        [710, 250, '#a8e6cf'],
      ] as const;
      for (let i = 0; i < fish.length; i++) {
        const [fx0, fy0, fc] = fish[i];
        const fx = 280 + ((fx0 - 280 + time * (32 + i * 10)) % 520);
        ctx.fillStyle = fc;
        ctx.beginPath();
        ctx.ellipse(fx, fy0 + Math.sin(time * 3 + i) * 10, 22, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(fx - 20, fy0);
        ctx.lineTo(fx - 34, fy0 - 12);
        ctx.lineTo(fx - 34, fy0 + 12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      break;
    }
    case 18: {
      // Observatory: telescope + Saturn mobile + twilight stars
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(460, 220, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#ff8cc6';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(460, 220, 56, 12, -0.3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(740, fy);
      ctx.lineTo(760, fy - 96);
      ctx.lineTo(780, fy);
      ctx.stroke();
      ctx.fillStyle = '#a5d8ff';
      ctx.save();
      ctx.translate(760, fy - 110);
      ctx.rotate(-0.45);
      ctx.fillRect(-54, -14, 118, 28);
      ctx.strokeRect(-54, -14, 118, 28);
      ctx.restore();
      break;
    }
    case 19: {
      // Cloud Deck: giant rainbow arch + puffy clouds
      const rCols = ['#ff99c8', '#ffd166', '#a8e6cf', '#74c0fc', '#b197fc'];
      for (let i = 0; i < rCols.length; i++) {
        ctx.strokeStyle = rCols[i];
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.arc(540, fy + 20, 320 - i * 16, Math.PI, Math.PI * 2);
        ctx.stroke();
      }
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      for (const cx of [250, 560, 840]) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cx - 26, fy - 16, 28, Math.PI, Math.PI * 2);
        ctx.arc(cx + 8, fy - 28, 36, Math.PI, Math.PI * 2);
        ctx.arc(cx + 42, fy - 16, 26, Math.PI, Math.PI * 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      break;
    }
    case 20: {
      // Throne Room: grand golden arches + royal carpet + confetti chandelier!
      ctx.fillStyle = 'rgba(255, 140, 198, 0.35)';
      ctx.fillRect(280, fy - 14, 680, 14);
      ctx.strokeStyle = '#fab005';
      ctx.lineWidth = 6;
      for (const ax of [340, 560, 780]) {
        ctx.beginPath();
        ctx.arc(ax, 270, 80, Math.PI, Math.PI * 2);
        ctx.stroke();
      }
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      // Golden Crown Banner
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
      break;
    }
  }

  ctx.restore();
}

function drawMiniHeart(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, fill: string): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.65);
  ctx.bezierCurveTo(x - s * 1.1, y + s * 0.1, x - s * 1.1, y - s * 0.85, x, y - s * 0.25);
  ctx.bezierCurveTo(x + s * 1.1, y - s * 0.85, x + s * 1.1, y + s * 0.1, x, y + s * 0.65);
  ctx.fill();
}
