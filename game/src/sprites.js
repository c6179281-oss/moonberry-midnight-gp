// Prerendered canvas sprites for Moonberry Midnight GP: eight distinct karts
// (colour, ears, scarf, number), giant glowing mushrooms, pines, lanterns,
// berry bushes, the moon-gate arch and the floating starlight item orbs.
// Drawn once at load with plain 2D paths — no image files, no network.

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * f));
  const g = Math.min(255, Math.round(((n >> 8) & 255) * f));
  const b = Math.min(255, Math.round((n & 255) * f));
  return `rgb(${r},${g},${b})`;
}

// One kart seen from behind-three-quarter: fat rear wheels, berry-round body,
// driver with helmet + ears, fluttering scarf, exhausts and a number roundel.
export function drawKartSprite(driver) {
  const [c, ctx] = makeCanvas(240, 190);
  const body = driver.color;
  const dark = shade(body, 0.55);
  const light = shade(body, 1.35);
  // ground shadow
  ctx.fillStyle = 'rgba(4,6,24,0.45)';
  ctx.beginPath(); ctx.ellipse(120, 172, 104, 15, 0, 0, Math.PI * 2); ctx.fill();
  // rear wheels
  for (const wx of [26, 178]) {
    ctx.fillStyle = '#14142a';
    roundRect(ctx, wx, 104, 38, 66, 13); ctx.fill();
    ctx.fillStyle = '#2c2c52';
    roundRect(ctx, wx + 5, 110, 28, 54, 10); ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(wx + 19, 137, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a5a12';
    ctx.beginPath(); ctx.arc(wx + 19, 137, 4.5, 0, Math.PI * 2); ctx.fill();
  }
  // front wheels peeking out
  for (const wx of [52, 162]) {
    ctx.fillStyle = '#14142a';
    roundRect(ctx, wx, 128, 26, 42, 9); ctx.fill();
  }
  // body shell
  const grad = ctx.createLinearGradient(0, 78, 0, 168);
  grad.addColorStop(0, light); grad.addColorStop(0.45, body); grad.addColorStop(1, dark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(44, 158);
  ctx.quadraticCurveTo(38, 104, 74, 92);
  ctx.quadraticCurveTo(120, 78, 166, 92);
  ctx.quadraticCurveTo(202, 104, 196, 158);
  ctx.quadraticCurveTo(120, 176, 44, 158);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(10,10,40,0.55)'; ctx.lineWidth = 3; ctx.stroke();
  // berry spots on the shell
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (const [sx, sy, sr] of [[70, 122, 7], [168, 118, 6], [92, 142, 5], [150, 146, 5]]) {
    ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
  }
  // seat + driver torso
  ctx.fillStyle = '#23234a';
  roundRect(ctx, 88, 66, 64, 52, 16); ctx.fill();
  ctx.fillStyle = driver.suit;
  roundRect(ctx, 96, 74, 48, 44, 14); ctx.fill();
  // arms to the wheel
  ctx.strokeStyle = driver.suit; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(100, 92); ctx.quadraticCurveTo(78, 104, 72, 118); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(140, 92); ctx.quadraticCurveTo(162, 104, 168, 118); ctx.stroke();
  // scarf fluttering behind
  ctx.fillStyle = driver.scarf;
  ctx.beginPath();
  ctx.moveTo(104, 66);
  ctx.quadraticCurveTo(66, 58, 40, 74);
  ctx.quadraticCurveTo(64, 82, 78, 92);
  ctx.quadraticCurveTo(92, 80, 108, 80);
  ctx.closePath(); ctx.fill();
  // helmet with ears / antenna / horns by driver kind
  ctx.fillStyle = driver.helmet;
  if (driver.ears === 'fox' || driver.ears === 'cat') {
    for (const ex of [94, 132]) {
      ctx.beginPath();
      ctx.moveTo(ex, 40); ctx.lineTo(ex + 8, 8); ctx.lineTo(ex + 20, 38);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd9e8';
      ctx.beginPath();
      ctx.moveTo(ex + 6, 34); ctx.lineTo(ex + 9, 18); ctx.lineTo(ex + 15, 33);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = driver.helmet;
    }
  } else if (driver.ears === 'bunny') {
    for (const ex of [100, 126]) {
      ctx.beginPath(); ctx.ellipse(ex + 6, 16, 8, 24, ex < 120 ? -0.16 : 0.16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd9e8';
      ctx.beginPath(); ctx.ellipse(ex + 6, 18, 4, 16, ex < 120 ? -0.16 : 0.16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = driver.helmet;
    }
  } else if (driver.ears === 'antenna') {
    ctx.strokeStyle = driver.helmet; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(120, 34); ctx.quadraticCurveTo(128, 12, 142, 8); ctx.stroke();
    ctx.fillStyle = '#ffe66d';
    ctx.beginPath(); ctx.arc(144, 8, 8, 0, Math.PI * 2); ctx.fill();
  } else if (driver.ears === 'horns') {
    ctx.strokeStyle = '#f4ead8'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(96, 40); ctx.quadraticCurveTo(78, 30, 76, 12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(144, 40); ctx.quadraticCurveTo(162, 30, 164, 12); ctx.stroke();
  }
  const hg = ctx.createRadialGradient(106, 40, 6, 120, 56, 42);
  hg.addColorStop(0, shade(driver.helmet, 1.45)); hg.addColorStop(1, driver.helmet);
  ctx.fillStyle = hg;
  ctx.beginPath(); ctx.arc(120, 56, 34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(10,10,40,0.5)'; ctx.lineWidth = 3; ctx.stroke();
  // helmet stripe + star
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.ellipse(120, 40, 9, 20, 0, 0, Math.PI * 2); ctx.fill();
  drawStar(ctx, 120, 58, 9, '#ffb703');
  // number roundel on the back
  ctx.fillStyle = '#fff8e7';
  ctx.beginPath(); ctx.arc(120, 132, 21, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = dark; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#23234a';
  ctx.font = '900 26px "Trebuchet MS",sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(driver.number), 120, 134);
  // exhausts
  for (const ex of [72, 156]) {
    ctx.fillStyle = '#3a3a66';
    roundRect(ctx, ex, 150, 16, 14, 4); ctx.fill();
    ctx.fillStyle = '#10102a';
    ctx.beginPath(); ctx.ellipse(ex + 8, 157, 5, 4, 0, 0, Math.PI * 2); ctx.fill();
  }
  // headlight glow dots
  ctx.fillStyle = 'rgba(255,240,180,0.95)';
  for (const hx of [58, 182]) { ctx.beginPath(); ctx.arc(hx, 128, 5, 0, Math.PI * 2); ctx.fill(); }
  return c;
}

export function drawStar(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
}

function drawMushroom(capColor, glowColor) {
  const [c, ctx] = makeCanvas(300, 340);
  ctx.fillStyle = 'rgba(4,6,24,0.4)';
  ctx.beginPath(); ctx.ellipse(150, 326, 92, 13, 0, 0, Math.PI * 2); ctx.fill();
  // stem
  const sg = ctx.createLinearGradient(110, 0, 190, 0);
  sg.addColorStop(0, '#cbb8e8'); sg.addColorStop(0.5, '#f3e9ff'); sg.addColorStop(1, '#a98fd0');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.moveTo(112, 326);
  ctx.quadraticCurveTo(118, 220, 128, 168);
  ctx.lineTo(172, 168);
  ctx.quadraticCurveTo(182, 220, 188, 326);
  ctx.closePath(); ctx.fill();
  // glow under the cap
  const glow = ctx.createRadialGradient(150, 168, 8, 150, 168, 130);
  glow.addColorStop(0, glowColor); glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(10, 40, 280, 260);
  // cap
  const cg = ctx.createRadialGradient(112, 84, 16, 150, 130, 165);
  cg.addColorStop(0, shade(capColor, 1.5)); cg.addColorStop(0.6, capColor); cg.addColorStop(1, shade(capColor, 0.6));
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.moveTo(16, 172);
  ctx.quadraticCurveTo(26, 62, 150, 44);
  ctx.quadraticCurveTo(274, 62, 284, 172);
  ctx.quadraticCurveTo(150, 198, 16, 172);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(16,10,48,0.45)'; ctx.lineWidth = 4; ctx.stroke();
  // spots
  ctx.fillStyle = 'rgba(255,248,231,0.92)';
  for (const [sx, sy, sr] of [[84, 104, 20], [168, 76, 15], [222, 122, 17], [128, 138, 11], [196, 152, 9], [60, 146, 10]]) {
    ctx.beginPath(); ctx.ellipse(sx, sy, sr, sr * 0.72, 0.2, 0, Math.PI * 2); ctx.fill();
  }
  // hanging spores
  ctx.fillStyle = 'rgba(255,240,190,0.9)';
  for (const [sx, sy] of [[70, 210], [120, 238], [186, 222], [232, 200], [150, 262]]) {
    ctx.beginPath(); ctx.arc(sx, sy, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  return c;
}

function drawPine() {
  const [c, ctx] = makeCanvas(240, 380);
  ctx.fillStyle = 'rgba(4,6,24,0.4)';
  ctx.beginPath(); ctx.ellipse(120, 366, 74, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4a2f4f';
  ctx.fillRect(110, 300, 20, 66);
  const layers = [[366, 118], [300, 100], [238, 82], [182, 62], [132, 42]];
  for (const [baseY, half] of layers) {
    const g = ctx.createLinearGradient(120 - half, 0, 120 + half, 0);
    g.addColorStop(0, '#0d3b4c'); g.addColorStop(0.5, '#14635e'); g.addColorStop(1, '#0a2e42');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(120 - half, baseY);
    ctx.quadraticCurveTo(120, baseY - 86, 120 + half, baseY);
    ctx.quadraticCurveTo(120, baseY - 26, 120 - half, baseY);
    ctx.closePath(); ctx.fill();
  }
  // moonlit tips + berries
  ctx.fillStyle = 'rgba(168,240,220,0.8)';
  for (const [sx, sy] of [[120, 52], [86, 150], [156, 168], [70, 236], [172, 252], [96, 306]]) {
    ctx.beginPath(); ctx.arc(sx, sy, 3.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#ff5d8f';
  for (const [sx, sy] of [[104, 196], [140, 224], [88, 282], [152, 300]]) {
    ctx.beginPath(); ctx.arc(sx, sy, 4.6, 0, Math.PI * 2); ctx.fill();
  }
  return c;
}

function drawLantern() {
  const [c, ctx] = makeCanvas(150, 300);
  ctx.fillStyle = 'rgba(4,6,24,0.4)';
  ctx.beginPath(); ctx.ellipse(75, 288, 46, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3b2a56'; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(75, 290); ctx.quadraticCurveTo(72, 160, 78, 66); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(78, 66); ctx.quadraticCurveTo(104, 52, 116, 72); ctx.stroke();
  const glow = ctx.createRadialGradient(116, 104, 4, 116, 104, 74);
  glow.addColorStop(0, 'rgba(255,214,120,0.85)'); glow.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(36, 24, 114, 160);
  // paper lantern
  const lg = ctx.createRadialGradient(106, 92, 4, 116, 106, 38);
  lg.addColorStop(0, '#fff3c4'); lg.addColorStop(0.6, '#ffb703'); lg.addColorStop(1, '#fb8500');
  ctx.fillStyle = lg;
  ctx.beginPath(); ctx.ellipse(116, 106, 27, 34, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(146,64,14,0.65)'; ctx.lineWidth = 2.4;
  for (const off of [-16, -8, 0, 8, 16]) {
    ctx.beginPath(); ctx.ellipse(116 + off, 106, 5, 33, 0, -Math.PI / 2, Math.PI / 2, off < 0); ctx.stroke();
  }
  drawStar(ctx, 116, 106, 11, '#c2410c');
  ctx.fillStyle = '#7c2d12';
  ctx.fillRect(104, 66, 24, 8); ctx.fillRect(104, 138, 24, 8);
  return c;
}

function drawBerryBush() {
  const [c, ctx] = makeCanvas(240, 170);
  ctx.fillStyle = 'rgba(4,6,24,0.4)';
  ctx.beginPath(); ctx.ellipse(120, 156, 96, 11, 0, 0, Math.PI * 2); ctx.fill();
  for (const [x, y, r, col] of [[70, 104, 52, '#0f4c5c'], [128, 82, 62, '#14635e'], [176, 110, 48, '#0d4256'], [104, 122, 46, '#176b5e']]) {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(168,240,220,0.5)';
  for (const [x, y, r] of [[104, 58, 16], [158, 88, 12], [64, 88, 11]]) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  for (const [x, y] of [[66, 96], [112, 70], [150, 104], [188, 122], [92, 128], [132, 134], [170, 76]]) {
    ctx.fillStyle = '#ff5d8f';
    ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(x - 2.5, y - 2.5, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  return c;
}

function drawSign(arrowRight) {
  const [c, ctx] = makeCanvas(190, 230);
  ctx.fillStyle = 'rgba(4,6,24,0.4)';
  ctx.beginPath(); ctx.ellipse(95, 218, 56, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4a2f4f';
  ctx.fillRect(86, 96, 17, 122);
  ctx.save();
  ctx.translate(95, 62);
  if (!arrowRight) ctx.scale(-1, 1);
  const g = ctx.createLinearGradient(0, -44, 0, 44);
  g.addColorStop(0, '#ff8fab'); g.addColorStop(1, '#e53888');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-78, -40); ctx.lineTo(28, -40); ctx.lineTo(82, 0); ctx.lineTo(28, 40); ctx.lineTo(-78, 40);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#fff8e7'; ctx.lineWidth = 6; ctx.stroke();
  ctx.fillStyle = '#fff8e7';
  ctx.font = '900 40px "Trebuchet MS",sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('>>>', -6, 2);
  ctx.restore();
  return c;
}

function drawMoonGate() {
  const [c, ctx] = makeCanvas(900, 520);
  // twin mushroom pillars
  for (const px of [86, 814]) {
    const sg = ctx.createLinearGradient(px - 52, 0, px + 52, 0);
    sg.addColorStop(0, '#b79ede'); sg.addColorStop(0.5, '#f3e9ff'); sg.addColorStop(1, '#9a7fc4');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(px - 54, 520);
    ctx.quadraticCurveTo(px - 40, 300, px - 30, 190);
    ctx.lineTo(px + 30, 190);
    ctx.quadraticCurveTo(px + 40, 300, px + 54, 520);
    ctx.closePath(); ctx.fill();
    const cg = ctx.createRadialGradient(px - 30, 120, 12, px, 160, 150);
    cg.addColorStop(0, '#ff8fab'); cg.addColorStop(0.6, '#e53888'); cg.addColorStop(1, '#9d1c5c');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(px - 118, 206);
    ctx.quadraticCurveTo(px - 104, 78, px, 62);
    ctx.quadraticCurveTo(px + 104, 78, px + 118, 206);
    ctx.quadraticCurveTo(px, 232, px - 118, 206);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,248,231,0.92)';
    for (const [sx, sy, sr] of [[-52, 128, 17], [26, 102, 13], [58, 158, 12], [-8, 162, 9]]) {
      ctx.beginPath(); ctx.ellipse(px + sx, sy, sr, sr * 0.72, 0.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  // banner between the caps
  const bg = ctx.createLinearGradient(0, 84, 0, 196);
  bg.addColorStop(0, '#2b2d6e'); bg.addColorStop(1, '#171a45');
  ctx.fillStyle = bg;
  roundRect(ctx, 168, 88, 564, 104, 26); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 6; ctx.stroke();
  ctx.fillStyle = '#fff8e7';
  ctx.font = '900 58px "Trebuchet MS",sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('MOONBERRY GP', 450, 128);
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 30px "Trebuchet MS",sans-serif';
  ctx.fillText('★  MIDNIGHT  ★', 450, 168);
  // string of lanterns under the banner
  for (let i = 0; i <= 10; i++) {
    const x = 190 + i * 52;
    const y = 214 + Math.sin((i / 10) * Math.PI) * 34;
    const glow = ctx.createRadialGradient(x, y, 2, x, y, 30);
    glow.addColorStop(0, 'rgba(255,214,120,0.9)'); glow.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 30, y - 30, 60, 60);
    ctx.fillStyle = i % 2 ? '#ffb703' : '#ff5d8f';
    ctx.beginPath(); ctx.ellipse(x, y, 11, 14, 0, 0, Math.PI * 2); ctx.fill();
  }
  drawStar(ctx, 450, 52, 30, '#ffe66d');
  return c;
}

function drawItemOrb() {
  const [c, ctx] = makeCanvas(150, 150);
  const glow = ctx.createRadialGradient(75, 75, 6, 75, 75, 72);
  glow.addColorStop(0, 'rgba(255,230,109,0.75)'); glow.addColorStop(1, 'rgba(255,230,109,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 150, 150);
  const bubble = ctx.createRadialGradient(58, 52, 6, 75, 75, 52);
  bubble.addColorStop(0, 'rgba(255,255,255,0.95)');
  bubble.addColorStop(0.35, 'rgba(168,240,220,0.55)');
  bubble.addColorStop(1, 'rgba(72,202,228,0.35)');
  ctx.fillStyle = bubble;
  ctx.beginPath(); ctx.arc(75, 75, 50, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 4; ctx.stroke();
  drawStar(ctx, 75, 78, 30, '#ffb703');
  drawStar(ctx, 75, 78, 17, '#ffe66d');
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath(); ctx.ellipse(54, 48, 13, 7, -0.6, 0, Math.PI * 2); ctx.fill();
  return c;
}

export function buildSprites(drivers) {
  return {
    karts: drivers.map(drawKartSprite),
    mushroomPink: drawMushroom('#e53888', 'rgba(255,93,143,0.4)'),
    mushroomTeal: drawMushroom('#0ea5a4', 'rgba(45,212,191,0.38)'),
    mushroomGold: drawMushroom('#f59e0b', 'rgba(255,183,3,0.4)'),
    pine: drawPine(),
    lantern: drawLantern(),
    bush: drawBerryBush(),
    signRight: drawSign(true),
    signLeft: drawSign(false),
    gate: drawMoonGate(),
    orb: drawItemOrb(),
  };
}
