// Moonberry Midnight GP — game shell: state machine (menu, countdown, race,
// pause, finish), fixed-step loop, screenshot staging (?shot=cover|grid|
// item|finish, real renders of this same code) and a headless self-test
// (?test=1) that autopilots a full three-lap race and reports TEST_PASS.

import { buildTrack, findSegment, SEG_LEN, MAX_SPEED, TOTAL_LAPS, clamp } from './track.js';
import { buildSprites } from './sprites.js';
import {
  DRIVERS, createPlayer, createRivals, updatePlayer, updateRivals,
  useItem, awardItem, playerPosition,
} from './karts.js';
import { render, W, H } from './render.js';
import { keys, bindInput, clearKeys } from './input.js';
import * as sfx from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const sprites = buildSprites(DRIVERS);

let state;
function newState() {
  return {
    mode: 'menu',
    time: 0,
    raceTime: 0,
    countdown: 0,
    lastBeep: 99,
    track: buildTrack(sprites),
    sprites,
    player: createPlayer(),
    rivals: createRivals(),
    particles: [],
    message: null,
    shake: 0,
    skyOffset: 0,
    hillOffset: 0,
    playerScreen: { x: W / 2, y: H - 90 },
    finishAt: 0,
  };
}
state = newState();

function startRace() {
  const keepTime = state.time;
  state = newState();
  state.time = keepTime;
  state.mode = 'countdown';
  state.countdown = 3.2;
  state.lastBeep = 99;
  clearKeys();
}

function step(dt) {
  state.time += dt;
  state.shake = Math.max(0, state.shake - dt * 1.8);
  state.particles = state.particles.filter((pt) => state.time - pt.born < pt.life);
  if (state.particles.length > 700) state.particles.splice(0, state.particles.length - 700);

  const seg = findSegment(state.track, state.player.distance);
  const speedPct = state.player.speed / MAX_SPEED;
  state.skyOffset += seg.curve * speedPct * dt * 0.55;
  state.hillOffset += seg.curve * speedPct * dt;

  if (state.mode === 'countdown') {
    state.countdown -= dt;
    const whole = Math.ceil(state.countdown);
    if (whole !== state.lastBeep && whole >= 1 && whole <= 3) {
      state.lastBeep = whole;
      sfx.beep(false);
    }
    // rivals rev on the grid, player can hold the gas
    if (state.countdown <= 0) {
      state.mode = 'race';
      state.raceTime = 0;
      state.player.lapStart = 0;
      state.message = { text: 'GO! GO! GO!', until: state.time + 1.2, color: '#57cc99' };
      sfx.beep(true);
    }
  } else if (state.mode === 'race') {
    state.raceTime += dt;
    updatePlayer(state, dt, keys);
    updateRivals(state, dt);
  } else if (state.mode === 'finished') {
    state.raceTime += dt;
    updatePlayer(state, dt, { left: false, right: false, gas: false, brake: false, drift: false });
    updateRivals(state, dt);
  } else if (state.mode === 'menu') {
    state.skyOffset += dt * 0.12;
    state.hillOffset += dt * 0.05;
  }
  sfx.setEngine(speedPct, state.player.drifting, state.mode === 'race');
}

bindInput({
  anyGesture: () => sfx.initAudio(),
  useItemOrStart: () => {
    if (state.mode === 'menu') startRace();
    else if (state.mode === 'finished') startRace();
    else useItem(state);
  },
  canvasTap: () => {
    if (state.mode === 'menu' || state.mode === 'finished') startRace();
  },
  pause: () => {
    if (state.mode === 'race') state.mode = 'paused';
    else if (state.mode === 'paused') state.mode = 'race';
  },
  mute: () => {
    const muted = sfx.toggleMute();
    state.message = { text: muted ? '🔇 MUTED' : '🔊 SOUND ON', until: state.time + 1.1, color: '#fff8e7' };
  },
  restart: () => {
    if (state.mode === 'finished' || state.mode === 'race' || state.mode === 'paused') startRace();
  },
});

// ---------- screenshot staging: real game state, rendered by render() ----------
function placeRival(rival, gapAheadOfPlayer, offset) {
  // distance drives where the kart renders; progress (distance - gridAhead)
  // drives the standings, so add gridAhead back to keep both truthful.
  rival.gridAhead = 0;
  rival.distance = state.player.distance + gapAheadOfPlayer;
  rival.offset = offset;
  rival.speed = MAX_SPEED * 0.9;
}

function stageShot(name) {
  state = newState();
  state.mode = 'race';
  const track = state.track;
  const p = state.player;

  if (name === 'grid') {
    state.mode = 'countdown';
    state.countdown = 2.55;
    state.time = 4;
    p.distance = 0;
    p.offset = 0.3;
    p.speed = 0;
    return;
  }

  if (name === 'cover') {
    // mid-drift on lap 2, gold sparks flying, three rivals in reach,
    // a starlight orb row just ahead, comet item in the slot
    const rowSeg = track.itemRows[2];
    p.distance = track.trackLength + (rowSeg - 7) * SEG_LEN;
    p.lap = 2;
    p.offset = 0.1;
    p.speed = MAX_SPEED * 1.18;
    p.drifting = true;
    p.driftCharge = 1.55;
    p.slip = 0.58;
    p.boostUntil = state.time + 2;
    p.item = 'comet';
    state.raceTime = 83.4;
    state.time = 40;
    p.bestLap = 41.2;
    placeRival(state.rivals[0], 920, -0.3);
    placeRival(state.rivals[1], 1520, 0.42);
    placeRival(state.rivals[2], 2350, -0.02);
    state.rivals.slice(3).forEach((r, i) => placeRival(r, -2600 - i * 1800, (i % 2 ? 0.4 : -0.4)));
    state.message = { text: '★ GOLD STARLIGHT CHARGED!', until: state.time + 5, color: '#ffe66d' };
    for (let i = 0; i < 46; i++) {
      state.particles.push({
        kind: 'spark', x: W / 2 - 52 + Math.random() * 30, y: H - 78 + Math.random() * 22,
        vx: -160 - Math.random() * 240, vy: -40 - Math.random() * 130,
        life: 0.9, born: state.time - Math.random() * 0.4,
        color: ['#ffe66d', '#ffb703', '#fff3c4'][i % 3], size: 2.5 + Math.random() * 3.5,
      });
    }
    return;
  }

  if (name === 'item') {
    // bubble shield up, jam jar just dropped, a rival spinning in it,
    // orb row ahead on lap 2
    const rowSeg = track.itemRows[3];
    p.distance = track.trackLength + (rowSeg - 11) * SEG_LEN;
    p.lap = 2;
    p.offset = -0.22;
    p.speed = MAX_SPEED * 0.94;
    p.slip = -0.12;
    p.shield = true;
    p.item = 'jam';
    state.raceTime = 97.8;
    state.time = 52;
    p.bestLap = 42.6;
    placeRival(state.rivals[0], 1750, 0.34);
    placeRival(state.rivals[1], 2550, -0.42);
    placeRival(state.rivals[2], 3450, 0.08);
    const spun = state.rivals[3];
    placeRival(spun, 1380, -0.52);
    spun.slip = 0.95;
    spun.speed = 1400;
    state.rivals.slice(4).forEach((r, i) => placeRival(r, -2400 - i * 1900, (i % 2 ? -0.42 : 0.42)));
    const jamSeg = findSegment(track, p.distance + SEG_LEN * 4);
    jamSeg.jam = { x: -0.48, until: state.time + 30 };
    state.message = { text: '⬢ JAM JAR — VELVET SPUN OUT!', until: state.time + 5, color: '#ff8fab' };
    return;
  }

  if (name === 'finish') {
    // crossing the moon gate first on lap 3, confetti in the air
    p.distance = TOTAL_LAPS * track.trackLength - SEG_LEN * 9;
    p.lap = TOTAL_LAPS;
    p.offset = 0.05;
    p.speed = MAX_SPEED * 1.12;
    p.boostUntil = state.time + 2;
    p.finished = true;
    p.finishTime = 126.4;
    p.bestLap = 40.8;
    p.driftsBoosted = 9;
    p.itemsUsed = 5;
    state.mode = 'finished';
    state.raceTime = 126.4;
    state.time = 70;
    state.rivals.forEach((r, i) => {
      placeRival(r, -3200 - i * 2600, (i % 2 ? 0.44 : -0.44));
      r.finished = i < 3;
      r.finishTime = 128.1 + i * 2.7;
    });
    for (let i = 0; i < 110; i++) {
      state.particles.push({
        kind: 'confetti', x: 90 + Math.random() * (W - 180), y: 60 + Math.random() * 300,
        vx: (Math.random() - 0.5) * 90, vy: 30 + Math.random() * 70,
        life: 1.6, born: state.time - Math.random() * 0.5,
        color: ['#ff5d8f', '#ffd166', '#57cc99', '#48cae4', '#c4b5fd'][i % 5],
        size: 3 + Math.random() * 4,
      });
    }
    return;
  }
}

// ---------- headless self-test: autopilot a full race ----------
function runSelfTest() {
  const results = [];
  const check = (name, ok) => results.push(`${ok ? 'ok' : 'FAIL'}:${name}`);
  state = newState();
  state.mode = 'race';
  state.raceTime = 0;
  const dt = 1 / 60;
  let driftTimer = 0;
  let itemTimer = 0;
  let sawItem = false;
  let steps = 0;
  while (!state.player.finished && steps < 60 * 300) {
    const p = state.player;
    const seg = findSegment(state.track, p.distance + SEG_LEN * 6);
    let target = clamp(-seg.curve * 0.085, -0.62, 0.62);
    for (const rival of state.rivals) {
      const dz = rival.distance - p.distance;
      if (dz > 0 && dz < SEG_LEN * 7 && Math.abs(rival.offset - p.offset) < 0.5) {
        target = rival.offset > 0 ? -0.72 : 0.72;
      }
    }
    const input = {
      gas: true, brake: false,
      left: p.offset > target + 0.06,
      right: p.offset < target - 0.06,
      drift: false,
    };
    if (Math.abs(seg.curve) > 3.4 && p.speed > MAX_SPEED * 0.55) {
      driftTimer += dt;
      input.drift = driftTimer < 0.95;
      if (input.drift) { input.left = seg.curve < 0; input.right = seg.curve > 0; }
      if (driftTimer > 1.5) driftTimer = 0;
    } else {
      driftTimer = 0;
    }
    if (p.item) {
      sawItem = true;
      itemTimer += dt;
      if (itemTimer > 0.8) { useItem(state); itemTimer = 0; }
    }
    state.time += dt;
    state.raceTime += dt;
    state.particles.length = 0;
    updatePlayer(state, dt, input);
    updateRivals(state, dt);
    steps++;
  }
  const p = state.player;
  check('finished-3-laps', p.finished && p.lap > TOTAL_LAPS);
  check('race-time-sane', p.finishTime > 60 && p.finishTime < 300);
  check('drift-boost-fired', p.driftsBoosted > 0);
  check('item-picked-up', sawItem);
  check('item-used', p.itemsUsed > 0);
  check('position-valid', playerPosition(state) >= 1 && playerPosition(state) <= 8);
  check('rivals-progressed', state.rivals.every((r) => r.distance > r.gridAhead + state.track.trackLength));
  // jam jar spins a rival; bubble shield saves the player
  state.mode = 'race';
  p.finished = false;
  p.item = 'jam';
  check('jam-drops', useItem(state) === true);
  p.shield = true;
  const seg = findSegment(state.track, p.distance);
  seg.jam = { x: p.offset, until: state.time + 5 };
  updatePlayer(state, dt, { gas: true, brake: false, left: false, right: false, drift: false });
  check('shield-saves-once', p.shield === false && state.time >= p.spinUntil);
  awardItem(state);
  check('roulette-awards', state.player.roulettePick !== null);
  const pass = results.every((r) => r.startsWith('ok:'));
  const text = `${pass ? 'TEST_PASS' : 'TEST_FAIL'} pos=${playerPosition(state)} `
    + `time=${p.finishTime.toFixed(1)} bestLap=${p.bestLap.toFixed(1)} `
    + `drifts=${p.driftsBoosted} items=${p.itemsUsed} steps=${steps} [${results.join(' ')}]`;
  document.getElementById('test-result').textContent = text;
  document.title = text;
  render(ctx, state);
}

if (params.has('test')) {
  runSelfTest();
} else if (params.has('shot')) {
  stageShot(params.get('shot'));
  render(ctx, state);
} else {
  let last = performance.now();
  let acc = 0;
  const frame = (now) => {
    acc += Math.min(0.12, (now - last) / 1000);
    last = now;
    const dt = 1 / 60;
    while (acc >= dt) { step(dt); acc -= dt; }
    render(ctx, state);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
