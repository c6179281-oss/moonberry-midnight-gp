// Rendering Moonberry Midnight GP: starry sky, big moon and layered ridge
// silhouettes, the pseudo-3D berry-jam road with glowing edges, roadside
// mushrooms and lanterns, rival karts, item orbs, boost pads, jam puddles,
// the player's kart with drift slip and shield bubble — then the full HUD:
// lap counter, position, standings tower, speed, item slot, starlight
// drift meter and race-progress dots.

import {
  SEG_LEN, ROAD_WIDTH, CAMERA_HEIGHT, CAMERA_DEPTH, DRAW_DISTANCE,
  FOG_DENSITY, PLAYER_Z, MAX_SPEED, TOTAL_LAPS, clamp, findSegment, seededRandom,
} from './track.js';
import { DRIVERS, ITEMS, standings, playerPosition } from './karts.js';
import { drawStar } from './sprites.js';

export const W = 960;
export const H = 600;

const COLORS = {
  roadA: '#4b2a6e', roadB: '#452663',
  grassA: '#0c3b47', grassB: '#0a3440',
  rumbleA: '#ff5d8f', rumbleB: '#fff8e7',
  lane: 'rgba(168,240,220,0.85)',
  edge: '#ffd166',
  fog: 'rgba(24,20,64,',
};

const stars = (() => {
  const rand = seededRandom(777);
  return Array.from({ length: 170 }, () => ({
    x: rand() * W, y: rand() * 300, r: 0.6 + rand() * 1.7, tw: rand() * 6.28,
  }));
})();

function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}

function project(p, cameraX, cameraY, cameraZ) {
  p.camera.x = (p.world.x || 0) - cameraX;
  p.camera.y = (p.world.y || 0) - cameraY;
  p.camera.z = (p.world.z || 0) - cameraZ;
  p.screen.scale = CAMERA_DEPTH / Math.max(1, p.camera.z);
  p.screen.x = Math.round(W / 2 + (p.screen.scale * p.camera.x * W) / 2);
  p.screen.y = Math.round(H / 2 - (p.screen.scale * p.camera.y * H) / 2);
  p.screen.w = Math.round((p.screen.scale * ROAD_WIDTH * W) / 2);
}

function drawSky(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, H * 0.62);
  grad.addColorStop(0, '#0a0e33');
  grad.addColorStop(0.55, '#1d1b57');
  grad.addColorStop(0.85, '#4b2a6e');
  grad.addColorStop(1, '#7b2d6e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // stars
  for (const s of stars) {
    const x = ((s.x - state.skyOffset * 14) % W + W) % W;
    const a = 0.45 + 0.55 * Math.abs(Math.sin(state.time * 1.3 + s.tw));
    ctx.fillStyle = `rgba(255,248,220,${a.toFixed(2)})`;
    ctx.beginPath(); ctx.arc(x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
  }
  // the big moon
  const mx = W * 0.78 - state.skyOffset * 22;
  const my = 104;
  const halo = ctx.createRadialGradient(mx, my, 30, mx, my, 190);
  halo.addColorStop(0, 'rgba(255,240,190,0.5)');
  halo.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(mx - 190, my - 190, 380, 380);
  const mg = ctx.createRadialGradient(mx - 26, my - 30, 10, mx, my, 84);
  mg.addColorStop(0, '#fffbe8'); mg.addColorStop(0.7, '#ffe9a8'); mg.addColorStop(1, '#f2c96b');
  ctx.fillStyle = mg;
  ctx.beginPath(); ctx.arc(mx, my, 76, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(214,178,106,0.55)';
  for (const [cx, cy, cr] of [[-30, -14, 13], [22, 26, 17], [38, -34, 10], [-8, 44, 9], [48, 8, 7]]) {
    ctx.beginPath(); ctx.arc(mx + cx, my + cy, cr, 0, Math.PI * 2); ctx.fill();
  }
  // ridge silhouettes, two parallax layers
  ridgeLayer(ctx, state.hillOffset * 30, 318, 64, '#241a52', 5);
  ridgeLayer(ctx, state.hillOffset * 58 + 400, 352, 46, '#17304a', 8);
  // forest floor base
  ctx.fillStyle = COLORS.grassB;
  ctx.fillRect(0, 352, W, H - 352);
}

function ridgeLayer(ctx, offset, baseY, amp, color, peaks) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, baseY + amp);
  for (let x = 0; x <= W; x += 24) {
    const t = (x + offset) / W;
    const y = baseY - Math.abs(Math.sin(t * Math.PI * peaks)) * amp
      - Math.sin(t * Math.PI * peaks * 2.7) * amp * 0.22;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, baseY + amp);
  ctx.closePath(); ctx.fill();
  // pine teeth on the ridge
  ctx.fillStyle = color;
  for (let x = 6; x < W; x += 34) {
    const t = (x + offset) / W;
    const y = baseY - Math.abs(Math.sin(t * Math.PI * peaks)) * amp
      - Math.sin(t * Math.PI * peaks * 2.7) * amp * 0.22;
    ctx.beginPath();
    ctx.moveTo(x - 9, y + 4); ctx.lineTo(x, y - 22); ctx.lineTo(x + 9, y + 4);
    ctx.closePath(); ctx.fill();
  }
}

function drawSegment(ctx, seg, state) {
  const p1 = seg.p1.screen;
  const p2 = seg.p2.screen;
  const r1 = p1.w * 1.16;
  const r2 = p2.w * 1.16;
  // grass / forest floor
  ctx.fillStyle = seg.alt ? COLORS.grassA : COLORS.grassB;
  ctx.fillRect(0, p2.y, W, p1.y - p2.y);
  // moonpetal shortcut lane glows pale gold on the left
  if (seg.shortcut) {
    polygon(ctx,
      p1.x - p1.w * 2.15, p1.y, p1.x - p1.w * 1.04, p1.y,
      p2.x - p2.w * 1.04, p2.y, p2.x - p2.w * 2.15, p2.y,
      seg.alt ? 'rgba(255,209,102,0.5)' : 'rgba(255,183,3,0.42)');
  }
  // rumble strips
  polygon(ctx, p1.x - r1, p1.y, p1.x + r1, p1.y, p2.x + r2, p2.y, p2.x - r2, p2.y,
    seg.alt ? COLORS.rumbleA : COLORS.rumbleB);
  // road
  polygon(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y,
    seg.alt ? COLORS.roadA : COLORS.roadB);
  // glowing gold edges
  const e1 = Math.max(1, p1.w * 0.028);
  const e2 = Math.max(1, p2.w * 0.028);
  polygon(ctx, p1.x - p1.w, p1.y, p1.x - p1.w + e1, p1.y, p2.x - p2.w + e2, p2.y, p2.x - p2.w, p2.y, COLORS.edge);
  polygon(ctx, p1.x + p1.w - e1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w - e2, p2.y, COLORS.edge);
  // lane dashes
  if (seg.alt) {
    const l1 = Math.max(1, p1.w * 0.022);
    const l2 = Math.max(1, p2.w * 0.022);
    for (const lx of [-0.34, 0.34]) {
      polygon(ctx,
        p1.x + p1.w * lx - l1, p1.y, p1.x + p1.w * lx + l1, p1.y,
        p2.x + p2.w * lx + l2, p2.y, p2.x + p2.w * lx - l2, p2.y, COLORS.lane);
    }
  }
  // comet boost pad: a glowing moon ring across the racing line
  if (seg.boostPad) {
    const pulse = 0.65 + 0.35 * Math.sin(state.time * 9 + seg.index);
    polygon(ctx,
      p1.x - p1.w * 0.8, p1.y, p1.x + p1.w * 0.8, p1.y,
      p2.x + p2.w * 0.8, p2.y, p2.x - p2.w * 0.8, p2.y,
      `rgba(255,183,3,${(0.4 * pulse).toFixed(2)})`);
    polygon(ctx,
      p1.x - p1.w * 0.8, p1.y, p1.x - p1.w * 0.68, p1.y,
      p2.x - p2.w * 0.68, p2.y, p2.x - p2.w * 0.8, p2.y, '#ffe66d');
    polygon(ctx,
      p1.x + p1.w * 0.68, p1.y, p1.x + p1.w * 0.8, p1.y,
      p2.x + p2.w * 0.8, p2.y, p2.x + p2.w * 0.68, p2.y, '#ffe66d');
  }
  // start / finish checker line
  if (seg.index === 0 || seg.index === 1) {
    const cols = 8;
    for (let i = 0; i < cols; i++) {
      const fx1 = -1 + (i * 2) / cols;
      const fx2 = -1 + ((i + 1) * 2) / cols;
      polygon(ctx,
        p1.x + p1.w * fx1, p1.y, p1.x + p1.w * fx2, p1.y,
        p2.x + p2.w * fx2, p2.y, p2.x + p2.w * fx1, p2.y,
        (i + seg.index) % 2 ? '#14142a' : '#fff8e7');
    }
  }
  if (seg.fog > 0.02) {
    ctx.fillStyle = `${COLORS.fog}${clamp(seg.fog, 0, 0.92).toFixed(2)})`;
    ctx.fillRect(0, p2.y, W, p1.y - p2.y);
  }
}

function drawSprite(ctx, sprite, scale, destX, destY, scaleFactor, clipY) {
  const destW = sprite.width * scale * (W / 2) * scaleFactor;
  const destH = sprite.height * scale * (W / 2) * scaleFactor;
  const x = destX - destW / 2;
  const y = destY - destH;
  const clipH = clipY ? Math.max(0, y + destH - clipY) : 0;
  if (clipH >= destH) return;
  ctx.drawImage(sprite, 0, 0, sprite.width, sprite.height * (1 - clipH / destH),
    x, y, destW, destH - clipH);
}

function drawKart(ctx, state, racer, scale, destX, destY, isPlayerKart) {
  const sprite = state.sprites.karts[racer.driver];
  const scaleFactor = 2.05;
  const destW = sprite.width * scale * (W / 2) * scaleFactor;
  const destH = sprite.height * scale * (W / 2) * scaleFactor;
  const bob = Math.sin(state.time * 18 + racer.driver * 2.2) * destH * 0.012
    * clamp(racer.speed / MAX_SPEED, 0, 1);
  ctx.save();
  ctx.translate(destX, destY + bob);
  ctx.rotate((racer.slip || 0) * 0.34);
  // boost flames
  if (state.time < racer.boostUntil) {
    const flick = 0.75 + Math.random() * 0.55;
    for (const fx of [-0.17, 0.17]) {
      const fg = ctx.createLinearGradient(0, -destH * 0.06, 0, destH * 0.34 * flick);
      fg.addColorStop(0, 'rgba(255,243,196,0.95)');
      fg.addColorStop(0.4, 'rgba(255,183,3,0.9)');
      fg.addColorStop(1, 'rgba(251,133,0,0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(destW * fx - destW * 0.055, -destH * 0.05);
      ctx.lineTo(destW * fx + destW * 0.055, -destH * 0.05);
      ctx.lineTo(destW * fx, destH * 0.36 * flick);
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.drawImage(sprite, -destW / 2, -destH, destW, destH);
  // bubble shield
  if (isPlayerKart && state.player.shield) {
    const bg = ctx.createRadialGradient(-destW * 0.16, -destH * 0.78, 4, 0, -destH * 0.48, destW * 0.62);
    bg.addColorStop(0, 'rgba(255,255,255,0.5)');
    bg.addColorStop(0.55, 'rgba(144,224,239,0.16)');
    bg.addColorStop(1, 'rgba(72,202,228,0.34)');
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.ellipse(0, -destH * 0.48, destW * 0.6, destH * 0.62, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(202,240,248,0.85)';
    ctx.lineWidth = Math.max(1.5, destW * 0.012);
    ctx.stroke();
  }
  // moonstar aura
  if (isPlayerKart && state.time < state.player.starUntil) {
    ctx.strokeStyle = 'rgba(255,230,109,0.9)';
    ctx.lineWidth = Math.max(2, destW * 0.02);
    ctx.beginPath(); ctx.ellipse(0, -destH * 0.48, destW * 0.58, destH * 0.6, 0, 0, Math.PI * 2); ctx.stroke();
    drawStar(ctx, -destW * 0.42, -destH * 0.95, destW * 0.07, '#ffe66d');
    drawStar(ctx, destW * 0.44, -destH * 0.8, destW * 0.055, '#fff3c4');
  }
  ctx.restore();
  if (isPlayerKart) {
    state.playerScreen.x = destX;
    state.playerScreen.y = destY - destH * 0.45;
  }
}

export function render(ctx, state) {
  const track = state.track;
  const player = state.player;
  const position = ((player.distance % track.trackLength) + track.trackLength) % track.trackLength;
  const baseSegment = findSegment(track, position);
  const basePct = (position % SEG_LEN) / SEG_LEN;
  const playerSegment = findSegment(track, player.distance + PLAYER_Z);
  const playerPct = ((player.distance + PLAYER_Z) % SEG_LEN) / SEG_LEN;
  const playerY = playerSegment.p1.world.y
    + (playerSegment.p2.world.y - playerSegment.p1.world.y) * playerPct;

  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake * 22, (Math.random() - 0.5) * state.shake * 14);
  }
  drawSky(ctx, state);

  // place rivals + orbs into their segments for this frame
  for (const seg of track.segments) seg.karts.length = 0;
  for (const rival of state.rivals) {
    findSegment(track, rival.distance).karts.push(rival);
  }

  let maxY = H;
  let x = 0;
  let dx = -(baseSegment.curve * basePct);
  const drawn = [];
  for (let n = 0; n < DRAW_DISTANCE; n++) {
    const seg = track.segments[(baseSegment.index + n) % track.segments.length];
    seg.looped = seg.index < baseSegment.index;
    seg.fog = Math.pow(n / DRAW_DISTANCE, 2) * FOG_DENSITY / 4.6;
    seg.clip = maxY;
    const cameraZ = position - (seg.looped ? track.trackLength : 0);
    project(seg.p1, player.offset * ROAD_WIDTH - x, playerY + CAMERA_HEIGHT, cameraZ);
    project(seg.p2, player.offset * ROAD_WIDTH - x - dx, playerY + CAMERA_HEIGHT, cameraZ);
    x += dx;
    dx += seg.curve;
    if (seg.p1.camera.z <= CAMERA_DEPTH) continue;
    // every segment joins the sprite pass (karts/mushrooms on a hill crest
    // still show); only the road polygon is skipped when hidden by a crest
    drawn.push(seg);
    if (seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxY) continue;
    drawSegment(ctx, seg, state);
    maxY = seg.p1.screen.y;
  }

  // sprites, orbs, jam and rival karts, far to near
  for (let n = drawn.length - 1; n >= 0; n--) {
    const seg = drawn[n];
    const scale = seg.p1.screen.scale;
    const roadX = seg.p1.screen.x;
    const roadY = seg.p1.screen.y;
    for (const spr of seg.sprites) {
      const destX = roadX + scale * spr.x * ROAD_WIDTH * (W / 2);
      drawSprite(ctx, spr.sprite, scale, destX, roadY, spr.scale, seg.clip);
    }
    // the moon gate arch over the start line
    if (seg.index === 14) {
      drawSprite(ctx, state.sprites.gate, scale, roadX, roadY, 2.35, 0);
    }
    if (seg.jam && state.time < seg.jam.until) {
      const destX = roadX + scale * seg.jam.x * ROAD_WIDTH * (W / 2);
      const jw = scale * ROAD_WIDTH * (W / 2) * 0.2;
      ctx.fillStyle = 'rgba(157,28,92,0.88)';
      ctx.beginPath(); ctx.ellipse(destX, roadY, jw, jw * 0.24, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,143,171,0.9)';
      ctx.beginPath(); ctx.ellipse(destX - jw * 0.3, roadY - jw * 0.05, jw * 0.34, jw * 0.1, 0, 0, Math.PI * 2); ctx.fill();
    }
    if (seg.item) {
      for (const orb of seg.item) {
        if (orb.taken) continue;
        const destX = roadX + scale * orb.x * ROAD_WIDTH * (W / 2);
        const floatY = roadY - scale * ROAD_WIDTH * (W / 2) * 0.34
          + Math.sin(state.time * 3.4 + orb.x * 5) * 6 * clamp(scale * 900, 0.2, 1);
        drawSprite(ctx, state.sprites.orb, scale, destX, floatY, 0.85, seg.clip);
      }
    }
    for (const rival of seg.karts) {
      const pct = (rival.distance % SEG_LEN) / SEG_LEN;
      const rScale = seg.p1.screen.scale + (seg.p2.screen.scale - seg.p1.screen.scale) * pct;
      const rX = seg.p1.screen.x + (seg.p2.screen.x - seg.p1.screen.x) * pct
        + rScale * rival.offset * ROAD_WIDTH * (W / 2);
      const rY = seg.p1.screen.y + (seg.p2.screen.y - seg.p1.screen.y) * pct;
      drawKart(ctx, state, rival, rScale, rX, rY, false);
      // name tag over close rivals
      if (rScale > 0.00042) {
        ctx.font = '800 13px "Trebuchet MS",sans-serif';
        ctx.textAlign = 'center';
        const label = DRIVERS[rival.driver].name;
        const tw = ctx.measureText(label).width + 14;
        const ty = rY - 240 * 0.79 * rScale * (W / 2) * 2.05 - 16;
        ctx.fillStyle = 'rgba(16,16,48,0.66)';
        ctx.beginPath(); ctx.roundRect(rX - tw / 2, ty - 11, tw, 19, 9); ctx.fill();
        ctx.fillStyle = '#fff8e7';
        ctx.fillText(label, rX, ty + 3);
      }
    }
  }

  // fireflies drifting over the road
  for (let i = 0; i < 26; i++) {
    const fx = ((i * 173 + state.time * (14 + (i % 5) * 6)) % (W + 60)) - 30;
    const fy = 300 + ((i * 97) % 240) + Math.sin(state.time * 2 + i * 1.9) * 14;
    const a = 0.35 + 0.65 * Math.abs(Math.sin(state.time * 2.4 + i));
    ctx.fillStyle = `rgba(255,240,170,${(a * 0.85).toFixed(2)})`;
    ctx.beginPath(); ctx.arc(fx, fy, 2.1, 0, Math.PI * 2); ctx.fill();
  }

  // the player's kart, big in the foreground
  const speedPct = player.speed / MAX_SPEED;
  const bounce = Math.sin(state.time * 26) * 2.2 * speedPct * (Math.abs(player.offset) > 1 ? 2.4 : 1);
  const playerScale = CAMERA_DEPTH / PLAYER_Z;
  const playerX = W / 2;
  const playerDestY = H - 56 + bounce;
  drawKart(ctx, state, player, playerScale, playerX, playerDestY, true);

  // particles (drift sparks, flames, petals, confetti)
  for (const pt of state.particles) {
    const age = state.time - pt.born;
    if (age > pt.life) continue;
    const px = pt.x + pt.vx * age;
    const py = pt.y + pt.vy * age + (pt.kind === 'confetti' ? 300 * age * age : 160 * age * age);
    ctx.globalAlpha = clamp(1 - age / pt.life, 0, 1);
    ctx.fillStyle = pt.color;
    if (pt.kind === 'confetti') ctx.fillRect(px, py, pt.size * 1.7, pt.size);
    else { ctx.beginPath(); ctx.arc(px, py, pt.size, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.globalAlpha = 1;

  // speed lines at boost
  if (state.time < player.boostUntil && player.speed > MAX_SPEED * 0.75) {
    ctx.strokeStyle = 'rgba(255,248,220,0.4)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 12; i++) {
      const side = i % 2 ? 1 : -1;
      const ly = 90 + ((i * 83 + state.time * 900) % 430);
      const lx = W / 2 + side * (330 + (i % 4) * 34);
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + side * 56, ly + 20);
      ctx.stroke();
    }
  }
  ctx.restore();

  drawHUD(ctx, state);
  if (state.mode === 'menu') drawMenu(ctx, state);
  if (state.mode === 'countdown') drawCountdown(ctx, state);
  if (state.mode === 'paused') drawPaused(ctx);
  if (state.mode === 'finished') drawFinish(ctx, state);
}

function panel(ctx, x, y, w, h, radius = 14) {
  ctx.fillStyle = 'rgba(13,14,46,0.72)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, radius); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.55)';
  ctx.lineWidth = 2; ctx.stroke();
}

export function formatTime(seconds) {
  if (!seconds || seconds <= 0) return '--:--.-';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

const ORDINALS = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];

function drawHUD(ctx, state) {
  const player = state.player;
  if (state.mode === 'menu') return;
  ctx.textBaseline = 'middle';

  // lap counter + race clock (top left)
  panel(ctx, 16, 14, 196, 74);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166';
  ctx.font = '900 30px "Trebuchet MS",sans-serif';
  ctx.fillText(`LAP ${Math.min(player.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, 30, 40);
  ctx.fillStyle = '#fff8e7';
  ctx.font = '700 19px "Trebuchet MS",sans-serif';
  ctx.fillText(`⏱ ${formatTime(state.raceTime)}`, 30, 70);
  if (player.bestLap > 0) {
    ctx.fillStyle = '#a8f0dc';
    ctx.font = '700 15px "Trebuchet MS",sans-serif';
    ctx.fillText(`best ${formatTime(player.bestLap)}`, 128, 70);
  }

  // position (top centre)
  const pos = playerPosition(state);
  panel(ctx, W / 2 - 92, 14, 184, 74);
  ctx.textAlign = 'center';
  ctx.fillStyle = pos === 1 ? '#ffe66d' : '#fff8e7';
  ctx.font = '900 44px "Trebuchet MS",sans-serif';
  ctx.fillText(ORDINALS[pos - 1], W / 2 - 18, 48);
  ctx.fillStyle = '#c4b5fd';
  ctx.font = '800 22px "Trebuchet MS",sans-serif';
  ctx.fillText('/ 8', W / 2 + 48, 54);
  // race progress dots
  const order = standings(state);
  const total = TOTAL_LAPS * state.track.trackLength;
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath(); ctx.roundRect(W / 2 - 76, 74, 152, 5, 3); ctx.fill();
  for (const racer of order) {
    const prog = clamp((racer.distance - (racer.gridAhead || 0)) / total, 0, 1);
    ctx.fillStyle = DRIVERS[racer.driver].color;
    ctx.beginPath();
    ctx.arc(W / 2 - 76 + prog * 152, 76.5, racer.isPlayer ? 5 : 3.6, 0, Math.PI * 2);
    ctx.fill();
    if (racer.isPlayer) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.stroke(); }
  }

  // speed + item slot (top right)
  panel(ctx, W - 228, 14, 212, 74);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff8e7';
  ctx.font = '900 38px "Trebuchet MS",sans-serif';
  ctx.fillText(String(Math.round((player.speed / MAX_SPEED) * 168)), W - 96, 42);
  ctx.fillStyle = '#c4b5fd';
  ctx.font = '800 15px "Trebuchet MS",sans-serif';
  ctx.fillText('km/h', W - 96, 68);
  // item slot
  const slotX = W - 52;
  const slotY = 51;
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.beginPath(); ctx.roundRect(slotX - 26, slotY - 20, 52, 40, 10); ctx.fill();
  ctx.strokeStyle = player.item ? ITEMS[player.item].color : 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2.4; ctx.stroke();
  ctx.textAlign = 'center';
  if (player.roulettePick) {
    const spin = Object.values(ITEMS)[Math.floor(state.time * 11) % 4];
    ctx.fillStyle = spin.color;
    ctx.font = '900 26px "Trebuchet MS",sans-serif';
    ctx.fillText(spin.icon, slotX, slotY + 1);
  } else if (player.item) {
    ctx.fillStyle = ITEMS[player.item].color;
    ctx.font = '900 27px "Trebuchet MS",sans-serif';
    ctx.fillText(ITEMS[player.item].icon, slotX, slotY + 1);
  } else {
    ctx.fillStyle = 'rgba(255,248,231,0.5)';
    ctx.font = '800 13px "Trebuchet MS",sans-serif';
    ctx.fillText('ITEM', slotX, slotY + 1);
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#a8f0dc';
  ctx.font = '800 11px "Trebuchet MS",sans-serif';
  ctx.fillText(player.shield ? '◯ SHIELD' : (state.time < player.starUntil ? '★ SURGE!' : ''), slotX, 80);

  // standings tower (left)
  panel(ctx, 16, 100, 158, 8 * 25 + 16, 12);
  ctx.font = '800 16px "Trebuchet MS",sans-serif';
  order.forEach((racer, i) => {
    const y = 122 + i * 25;
    if (racer.isPlayer) {
      ctx.fillStyle = 'rgba(255,209,102,0.28)';
      ctx.beginPath(); ctx.roundRect(22, y - 11, 146, 22, 7); ctx.fill();
    }
    ctx.fillStyle = '#c4b5fd';
    ctx.textAlign = 'left';
    ctx.fillText(String(i + 1), 30, y);
    ctx.fillStyle = DRIVERS[racer.driver].color;
    ctx.beginPath(); ctx.arc(52, y, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = racer.isPlayer ? '#ffe66d' : '#fff8e7';
    ctx.fillText(DRIVERS[racer.driver].name, 66, y);
    if (racer.finished) {
      ctx.fillStyle = '#a8f0dc';
      ctx.textAlign = 'right';
      ctx.fillText('🏁', 166, y);
    }
  });

  // starlight drift meter (bottom centre)
  const meterW = 300;
  const meterX = W / 2 - meterW / 2;
  const meterY = H - 34;
  ctx.fillStyle = 'rgba(13,14,46,0.72)';
  ctx.beginPath(); ctx.roundRect(meterX - 12, meterY - 24, meterW + 24, 46, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '900 14px "Trebuchet MS",sans-serif';
  ctx.fillText(player.drifting ? '★ STARLIGHT CHARGING — RELEASE TO BOOST!' : '★ STARLIGHT  (hold SPACE + steer to drift)', W / 2, meterY - 11);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(meterX, meterY + 2, meterW, 12, 6); ctx.fill();
  const charge = clamp(player.driftCharge / 1.8, 0, 1);
  if (charge > 0) {
    const cg = ctx.createLinearGradient(meterX, 0, meterX + meterW, 0);
    cg.addColorStop(0, '#48cae4'); cg.addColorStop(0.62, '#90e0ef');
    cg.addColorStop(0.78, '#ffb703'); cg.addColorStop(1, '#ffe66d');
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.roundRect(meterX, meterY + 2, meterW * charge, 12, 6); ctx.fill();
  }
  // tier ticks
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  for (const t of [0.55 / 1.8, 1.35 / 1.8]) ctx.fillRect(meterX + meterW * t - 1, meterY, 2, 16);

  // centre message banner
  if (state.message && state.time < state.message.until) {
    ctx.font = '900 34px "Trebuchet MS",sans-serif';
    const tw = ctx.measureText(state.message.text).width + 48;
    ctx.fillStyle = 'rgba(13,14,46,0.78)';
    ctx.beginPath(); ctx.roundRect(W / 2 - tw / 2, 104, tw, 52, 16); ctx.fill();
    ctx.strokeStyle = state.message.color; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.fillStyle = state.message.color;
    ctx.textAlign = 'center';
    ctx.fillText(state.message.text, W / 2, 131);
  }
}

function drawMenu(ctx, state) {
  ctx.fillStyle = 'rgba(8,8,36,0.34)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  drawStar(ctx, W / 2 - 318, 118, 20, '#ffe66d');
  drawStar(ctx, W / 2 + 318, 118, 20, '#ffe66d');
  ctx.font = '900 66px "Trebuchet MS",sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(23,16,64,0.9)';
  ctx.strokeText('MOONBERRY', W / 2, 112);
  const tg = ctx.createLinearGradient(0, 76, 0, 148);
  tg.addColorStop(0, '#fff3c4'); tg.addColorStop(0.55, '#ffd166'); tg.addColorStop(1, '#ff8fab');
  ctx.fillStyle = tg;
  ctx.fillText('MOONBERRY', W / 2, 112);
  ctx.font = '900 40px "Trebuchet MS",sans-serif';
  ctx.strokeText('MIDNIGHT  GP', W / 2, 164);
  ctx.fillStyle = '#a8f0dc';
  ctx.fillText('MIDNIGHT  GP', W / 2, 164);
  ctx.font = '700 20px "Trebuchet MS",sans-serif';
  ctx.fillStyle = '#fff8e7';
  ctx.fillText('Drift the glowing mushroom forest. Charge starlight sideways.', W / 2, 206);
  ctx.fillText('Grab comet, bubble and jam-jar items — steal 1st at the moon gate.', W / 2, 234);

  panel(ctx, W / 2 - 330, 262, 660, 128, 16);
  ctx.font = '800 19px "Trebuchet MS",sans-serif';
  ctx.fillStyle = '#fff8e7';
  ctx.fillText('🏁  3 laps  ·  8 karts  ·  items, boost pads & a moonpetal shortcut', W / 2, 292);
  ctx.font = '700 18px "Trebuchet MS",sans-serif';
  ctx.fillStyle = '#c4b5fd';
  ctx.fillText('Drive: ↑↓←→ or WASD      Drift: hold SPACE + steer, release to boost', W / 2, 328);
  ctx.fillText('Item: E      Pause: P      Mute: M      Touch buttons on mobile', W / 2, 358);

  const pulse = 0.72 + 0.28 * Math.sin(state.time * 4.4);
  ctx.font = '900 30px "Trebuchet MS",sans-serif';
  ctx.fillStyle = `rgba(255,230,109,${pulse.toFixed(2)})`;
  ctx.fillText('▶  PRESS ENTER OR TAP TO RACE', W / 2, 438);
}

function drawCountdown(ctx, state) {
  const n = Math.ceil(state.countdown);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const frac = state.countdown - Math.floor(state.countdown);
  const scale = 1 + frac * 0.35;
  ctx.save();
  ctx.translate(W / 2, 198);
  ctx.scale(scale, scale);
  ctx.font = '900 120px "Trebuchet MS",sans-serif';
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(23,16,64,0.9)';
  const label = state.countdown > 0.15 ? String(Math.max(1, n)) : 'GO!';
  ctx.strokeText(label, 0, 0);
  ctx.fillStyle = label === 'GO!' ? '#57cc99' : '#ffe66d';
  ctx.fillText(label, 0, 0);
  ctx.restore();
  ctx.font = '800 21px "Trebuchet MS",sans-serif';
  ctx.fillStyle = '#fff8e7';
  ctx.fillText('Hold ↑ to launch — drift the corners, grab the starlight orbs!', W / 2, 508);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(8,8,36,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 52px "Trebuchet MS",sans-serif';
  ctx.fillStyle = '#fff8e7';
  ctx.fillText('⏸ PAUSED', W / 2, 270);
  ctx.font = '700 20px "Trebuchet MS",sans-serif';
  ctx.fillStyle = '#c4b5fd';
  ctx.fillText('Press P to keep racing', W / 2, 322);
}

function drawFinish(ctx, state) {
  const pos = playerPosition(state);
  const order = standings(state);
  panel(ctx, W / 2 - 268, 76, 536, 388, 20);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  drawStar(ctx, W / 2 - 196, 142, 17, '#ffe66d');
  drawStar(ctx, W / 2 + 196, 142, 17, '#ffe66d');
  ctx.font = '900 52px "Trebuchet MS",sans-serif';
  ctx.fillStyle = pos === 1 ? '#ffe66d' : '#fff8e7';
  ctx.fillText(pos === 1 ? '🏆 1st PLACE!' : `🏁 ${ORDINALS[pos - 1]} PLACE`, W / 2, 142);
  ctx.font = '700 19px "Trebuchet MS",sans-serif';
  ctx.fillStyle = '#c4b5fd';
  ctx.fillText(
    `time ${formatTime(state.player.finishTime)} · best lap ${formatTime(state.player.bestLap)} · `
    + `${state.player.driftsBoosted} drift boosts · ${state.player.itemsUsed} items`,
    W / 2, 182);
  ctx.font = '800 20px "Trebuchet MS",sans-serif';
  order.forEach((racer, i) => {
    const y = 222 + i * 31;
    if (racer.isPlayer) {
      ctx.fillStyle = 'rgba(255,209,102,0.3)';
      ctx.beginPath(); ctx.roundRect(W / 2 - 220, y - 14, 440, 28, 9); ctx.fill();
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = '#c4b5fd';
    ctx.fillText(ORDINALS[i], W / 2 - 196, y);
    ctx.fillStyle = DRIVERS[racer.driver].color;
    ctx.beginPath(); ctx.arc(W / 2 - 128, y, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = racer.isPlayer ? '#ffe66d' : '#fff8e7';
    ctx.fillText(DRIVERS[racer.driver].name, W / 2 - 108, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#a8f0dc';
    ctx.fillText(racer.finished ? formatTime(racer.finishTime) : 'racing…', W / 2 + 196, y);
  });
  ctx.textAlign = 'center';
  const pulse = 0.72 + 0.28 * Math.sin(state.time * 4.4);
  ctx.font = '900 24px "Trebuchet MS",sans-serif';
  ctx.fillStyle = `rgba(255,230,109,${pulse.toFixed(2)})`;
  ctx.fillText('Press R or tap to race again', W / 2, 466);
}
