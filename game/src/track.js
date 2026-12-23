// The Moonberry circuit: a closed pseudo-3D loop through a glowing mushroom
// forest — berry-jam asphalt, moonpetal shortcut lane, starlight item rows,
// comet boost pads, lantern straights, an S-curve under the big caps and a
// downhill run back to the moon gate. Segments carry curve, height, roadside
// sprites, item orbs, boost pads and dropped jam jars.

export const SEG_LEN = 200;          // world units per segment
export const RUMBLE = 3;             // segments per rumble-strip colour swap
export const ROAD_WIDTH = 2100;      // half-width of the road in world units
export const CAMERA_HEIGHT = 1150;
export const CAMERA_DEPTH = 0.84;
export const DRAW_DISTANCE = 110;    // segments drawn ahead
export const FOG_DENSITY = 4.2;
export const PLAYER_Z = CAMERA_HEIGHT * CAMERA_DEPTH;
export const MAX_SPEED = 9200;       // world units / second
export const BOOST_SPEED = 12800;
export const TOTAL_LAPS = 3;

export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function easeInOut(a, b, t) { return a + (b - a) * (-Math.cos(t * Math.PI) / 2 + 0.5); }
export function overlap(x1, w1, x2, w2, pct = 1) {
  const h1 = (w1 * pct) / 2, h2 = (w2 * pct) / 2;
  return !(x1 + h1 < x2 - h2 || x1 - h1 > x2 + h2);
}

// Deterministic seeded random so every race (and screenshot) is reproducible.
export function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const CURVE = { easy: 2, medium: 4, hard: 6 };
const HILL = { low: 22, medium: 42, high: 64 };

export function buildTrack(sprites) {
  const segments = [];
  const rand = seededRandom(20261223);

  function lastY() { return segments.length === 0 ? 0 : segments[segments.length - 1].p2.world.y; }

  function addSegment(curve, y) {
    const n = segments.length;
    segments.push({
      index: n,
      curve,
      p1: { world: { x: 0, y: lastY(), z: n * SEG_LEN }, camera: {}, screen: {} },
      p2: { world: { x: 0, y, z: (n + 1) * SEG_LEN }, camera: {}, screen: {} },
      sprites: [],
      karts: [],
      item: null,        // {x, taken, respawnAt}
      boostPad: false,
      shortcut: false,   // moonpetal lane: no off-road slowdown, gentle push
      jam: null,         // {x, until} dropped jam jar puddle
      fog: 0,
      clip: 0,
      looped: false,
      alt: Math.floor(n / RUMBLE) % 2 === 0,
    });
  }

  function addRoad(enter, hold, leave, curve, y) {
    const startY = lastY();
    const endY = startY + y * SEG_LEN;
    const total = enter + hold + leave;
    for (let n = 0; n < enter; n++) addSegment(easeInOut(0, curve, n / enter), easeInOut(startY, endY, n / total));
    for (let n = 0; n < hold; n++) addSegment(curve, easeInOut(startY, endY, (enter + n) / total));
    for (let n = 0; n < leave; n++) addSegment(easeInOut(curve, 0, n / leave), easeInOut(startY, endY, (enter + hold + n) / total));
  }

  const straight = (n = 34) => addRoad(n, n, n, 0, 0);
  const curveRoad = (n, curve, y = 0) => addRoad(n, n, n, curve, y);

  // ---- circuit layout (named corners, ~1,350 segments ≈ 40 s a lap) ----
  straight(26);                                   // moon-gate start straight
  curveRoad(30, CURVE.easy, HILL.low);            // Lantern Rise
  curveRoad(30, -CURVE.medium, 0);                // Berry Bend
  straight(22);
  curveRoad(34, CURVE.hard, HILL.medium);         // Big Cap Climb
  curveRoad(26, -CURVE.easy, -HILL.low);          // Spore Drift
  straight(30);                                   // Firefly Flats (item row + pads)
  curveRoad(28, -CURVE.hard, 0);                  // Jam Jar Hairpin approach
  curveRoad(28, CURVE.medium, HILL.low);          // hairpin exit
  curveRoad(24, -CURVE.medium, 0);                // S-curve left
  curveRoad(24, CURVE.medium, HILL.medium);       // S-curve right, climbing
  straight(24);
  curveRoad(36, CURVE.easy, HILL.high);           // Moonrise Ridge
  curveRoad(30, -CURVE.easy, -HILL.medium);       // Ridge descent
  straight(20);
  curveRoad(32, -CURVE.hard, 0);                  // Velvet Corner
  curveRoad(26, CURVE.easy, -HILL.low);
  straight(34);                                   // Comet Straight (boost pads)
  curveRoad(28, CURVE.medium, 0);                 // Last Lanterns
  curveRoad(24, -CURVE.medium, -HILL.low);
  // close the loop back to height 0 at the gate
  const closing = 40;
  const yNow = lastY();
  for (let n = 0; n < closing; n++) {
    addSegment(easeInOut(0, CURVE.easy, n / closing) * (n > closing - 12 ? (closing - n) / 12 : 1),
      easeInOut(yNow, 0, n / closing));
  }

  const trackLength = segments.length * SEG_LEN;
  const segAt = (i) => segments[((i % segments.length) + segments.length) % segments.length];

  // ---- roadside dressing: mushrooms, pines, lanterns, bushes, signs ----
  const roadside = [
    { sprite: sprites.mushroomPink, scale: 3.4 },
    { sprite: sprites.pine, scale: 3.1 },
    { sprite: sprites.mushroomTeal, scale: 3.0 },
    { sprite: sprites.lantern, scale: 2.0 },
    { sprite: sprites.bush, scale: 2.2 },
    { sprite: sprites.mushroomGold, scale: 2.7 },
    { sprite: sprites.pine, scale: 2.6 },
    { sprite: sprites.lantern, scale: 2.0 },
  ];
  for (let i = 8; i < segments.length; i += 2) {
    const seg = segments[i];
    if (rand() < 0.9) {
      const pick = roadside[Math.floor(rand() * roadside.length)];
      seg.sprites.push({ ...pick, x: -(1.55 + rand() * 2.3) });
    }
    if (rand() < 0.9) {
      const pick = roadside[Math.floor(rand() * roadside.length)];
      seg.sprites.push({ ...pick, x: 1.55 + rand() * 2.3 });
    }
    // chevron signs on the outside of hard corners
    if (Math.abs(seg.curve) >= CURVE.hard - 0.5 && i % 9 === 0) {
      seg.sprites.push({
        sprite: seg.curve > 0 ? sprites.signLeft : sprites.signRight,
        scale: 1.7,
        x: seg.curve > 0 ? 1.55 : -1.55,
      });
    }
    // lantern pairs light the straights
    if (seg.curve === 0 && i % 14 === 0) {
      seg.sprites.push({ sprite: sprites.lantern, scale: 2.0, x: -1.45 });
      seg.sprites.push({ sprite: sprites.lantern, scale: 2.0, x: 1.45 });
    }
  }
  // hero mushrooms framing the start
  for (const [i, x, s] of [[6, -2.2, sprites.mushroomPink], [6, 2.2, sprites.mushroomTeal],
                           [16, -2.6, sprites.mushroomGold], [16, 2.6, sprites.mushroomPink]]) {
    segAt(i).sprites.push({ sprite: s, scale: 4.2, x });
  }

  // ---- starlight item rows: three floating orbs across the road ----
  const itemRows = [];
  for (let i = 150; i < segments.length - 40; i += 295) {
    for (const x of [-0.55, 0, 0.55]) {
      segAt(i).item = segAt(i).item || [];
      segAt(i).item.push({ x, taken: false, respawnAt: 0 });
    }
    itemRows.push(i);
  }

  // ---- comet boost pads: glowing moon rings on the racing line ----
  for (const start of [300, 640, 1010]) {
    for (let i = start; i < start + 7 && i < segments.length; i++) segAt(i).boostPad = true;
  }

  // ---- moonpetal shortcut: a glowing side lane through the hairpin ----
  // Riding the pale petals (far left, segments 470–545) skips the slowdown
  // of the grass and feeds a gentle push — found by trying, signposted by
  // gold mushrooms.
  for (let i = 470; i < 545 && i < segments.length; i++) {
    segAt(i).shortcut = true;
    if (i % 8 === 0) segAt(i).sprites.push({ sprite: sprites.mushroomGold, scale: 2.4, x: -2.05 });
  }

  return { segments, trackLength, itemRows };
}

export function findSegment(track, z) {
  const n = track.segments.length;
  const idx = Math.floor(z / SEG_LEN) % n;
  return track.segments[(idx + n) % n];
}
