// Racers of Moonberry Midnight GP: the player kart (drift-charged starlight
// boost, off-road slowdown, moonpetal shortcut, item use) and seven AI rivals
// with their own pace, racing lines, rubber-banding and jam-jar spins.
// Items: COMET boost, BUBBLE shield, JAM JAR dropped behind, MOONSTAR
// invincible surge for whoever is trailing — comebacks are built in.

import { SEG_LEN, MAX_SPEED, BOOST_SPEED, TOTAL_LAPS, clamp, findSegment, overlap } from './track.js';
import * as sfx from './audio.js';

export const DRIVERS = [
  { name: 'YOU',     color: '#12b5a5', helmet: '#0e7c86', suit: '#0b4f5c', scarf: '#ffd166', ears: 'fox',     number: 7 },
  { name: 'POPPY',   color: '#e53888', helmet: '#ff8fab', suit: '#7c1d4e', scarf: '#fff3c4', ears: 'bunny',   number: 3 },
  { name: 'BRAMBLE', color: '#7c3aed', helmet: '#4c1d95', suit: '#2e1065', scarf: '#a7f3d0', ears: 'horns',   number: 9 },
  { name: 'BISCUIT', color: '#f59e0b', helmet: '#b45309', suit: '#78350f', scarf: '#ffe4e6', ears: 'cat',     number: 5 },
  { name: 'VELVET',  color: '#3b5bdb', helmet: '#1e3a8a', suit: '#172554', scarf: '#fbcfe8', ears: 'antenna', number: 2 },
  { name: 'PICO',    color: '#65a30d', helmet: '#3f6212', suit: '#1a2e05', scarf: '#fef08a', ears: 'fox',     number: 8 },
  { name: 'NOCTURNE',color: '#475569', helmet: '#0f172a', suit: '#020617', scarf: '#c4b5fd', ears: 'cat',     number: 1 },
  { name: 'JUNIPER', color: '#dc2626', helmet: '#7f1d1d', suit: '#450a0a', scarf: '#bbf7d0', ears: 'bunny',   number: 4 },
];

export const ITEMS = {
  comet:  { label: 'COMET BOOST', icon: '☄', color: '#fb8500' },
  bubble: { label: 'BUBBLE SHIELD', icon: '◯', color: '#48cae4' },
  jam:    { label: 'JAM JAR', icon: '⬢', color: '#e53888' },
  moonstar:{ label: 'MOONSTAR SURGE', icon: '★', color: '#ffe66d' },
};

const ACCEL = 3400;
const BRAKE = 9800;
const NATURAL_DECEL = 1500;
const OFFROAD_LIMIT = 3300;
const OFFROAD_DECEL = 8200;
const CENTRIFUGAL = 0.30;

export function createPlayer() {
  return {
    isPlayer: true, driver: 0,
    offset: 0, speed: 0, distance: 0, lap: 1,
    item: null, rouletteUntil: 0, roulettePick: null,
    boostUntil: 0, starUntil: 0, shield: false,
    drifting: false, driftCharge: 0, slip: 0, spinUntil: 0,
    finished: false, finishTime: 0, lapStart: 0, bestLap: 0, lastLap: 0,
    itemsUsed: 0, driftsBoosted: 0, topSpeed: 0,
  };
}

export function createRivals() {
  // grid: two abreast ahead of the player, fastest at the front
  const grid = [
    { driver: 6, ahead: 5200, offset: -0.42, pace: 0.965 },
    { driver: 1, ahead: 5200, offset: 0.42, pace: 0.955 },
    { driver: 2, ahead: 4000, offset: -0.42, pace: 0.945 },
    { driver: 4, ahead: 4000, offset: 0.42, pace: 0.935 },
    { driver: 3, ahead: 2800, offset: -0.42, pace: 0.925 },
    { driver: 7, ahead: 2800, offset: 0.42, pace: 0.915 },
    { driver: 5, ahead: 1600, offset: 0, pace: 0.905 },
  ];
  return grid.map((g, i) => ({
    isPlayer: false, driver: g.driver,
    offset: g.offset, speed: 0, distance: g.ahead, gridAhead: g.ahead,
    pace: g.pace, wobble: i * 1.7, spinUntil: 0, slip: 0,
    finished: false, finishTime: 0, boostUntil: 0,
  }));
}

export function progressOf(racer) {
  return racer.distance - (racer.gridAhead || 0);
}

export function standings(state) {
  const all = [state.player, ...state.rivals];
  return all.slice().sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    const d = progressOf(b) - progressOf(a);
    return d !== 0 ? d : (b.gridAhead || -1) - (a.gridAhead || -1);
  });
}

export function playerPosition(state) {
  return standings(state).indexOf(state.player) + 1;
}

function spawnParticles(state, kind, x, y, n, colors) {
  for (let i = 0; i < n; i++) {
    state.particles.push({
      kind, x, y,
      vx: (Math.random() - 0.5) * 260,
      vy: -Math.random() * 190 - 30,
      life: 0.45 + Math.random() * 0.5,
      born: state.time,
      color: colors[Math.floor(Math.random() * colors.length)],
      size: 2 + Math.random() * 4,
    });
  }
}

export function awardItem(state) {
  const pos = playerPosition(state);
  const roll = Math.random();
  let item;
  if (pos >= 6) item = roll < 0.42 ? 'moonstar' : roll < 0.78 ? 'comet' : 'bubble';
  else if (pos >= 3) item = roll < 0.4 ? 'comet' : roll < 0.7 ? 'bubble' : 'jam';
  else item = roll < 0.45 ? 'jam' : roll < 0.8 ? 'bubble' : 'comet';
  state.player.roulettePick = item;
  state.player.rouletteUntil = state.time + 0.75;
  sfx.pickupJingle();
}

export function useItem(state) {
  const p = state.player;
  if (state.mode !== 'race' || !p.item || p.finished) return false;
  const item = p.item;
  p.item = null;
  p.itemsUsed++;
  if (item === 'comet') {
    p.boostUntil = state.time + 2.3;
    sfx.boostWhoosh();
    state.message = { text: '☄ COMET BOOST!', until: state.time + 1.4, color: '#ffb703' };
  } else if (item === 'bubble') {
    p.shield = true;
    state.message = { text: '◯ BUBBLE SHIELD UP', until: state.time + 1.4, color: '#90e0ef' };
  } else if (item === 'moonstar') {
    p.starUntil = state.time + 4.2;
    p.boostUntil = state.time + 4.2;
    sfx.boostWhoosh();
    state.message = { text: '★ MOONSTAR SURGE!', until: state.time + 1.6, color: '#ffe66d' };
  } else if (item === 'jam') {
    const seg = findSegment(state.track, p.distance - SEG_LEN * 2);
    seg.jam = { x: clamp(p.offset, -0.85, 0.85), until: state.time + 24 };
    state.message = { text: '⬢ JAM JAR DROPPED!', until: state.time + 1.3, color: '#ff8fab' };
  }
  return true;
}

function spinOut(state, racer, seconds) {
  if (racer.isPlayer && state.player.shield) {
    state.player.shield = false;
    state.message = { text: '◯ BUBBLE POPPED — SAVED!', until: state.time + 1.4, color: '#90e0ef' };
    return;
  }
  if (racer.isPlayer && state.time < state.player.starUntil) return;
  racer.spinUntil = state.time + seconds;
  racer.speed *= 0.32;
  if (racer.isPlayer) {
    state.shake = 0.55;
    sfx.spinWhistle();
    state.message = { text: 'SPUN OUT!', until: state.time + 1.2, color: '#ff8fab' };
  }
}

export function updatePlayer(state, dt, input) {
  const p = state.player;
  const track = state.track;
  const seg = findSegment(track, p.distance);
  const speedPct = p.speed / MAX_SPEED;
  const boosting = state.time < p.boostUntil;
  const topSpeed = boosting ? BOOST_SPEED : MAX_SPEED;
  const spinning = state.time < p.spinUntil;

  // steering + drift
  const steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const wantDrift = input.drift && steer !== 0 && p.speed > MAX_SPEED * 0.42 && !spinning;
  if (wantDrift && !p.drifting) { p.drifting = true; p.driftCharge = 0; }
  if (p.drifting) {
    if (!input.drift || steer === 0 || p.speed < MAX_SPEED * 0.3) {
      // release: charged starlight becomes boost
      if (p.driftCharge > 0.55) {
        p.boostUntil = Math.max(p.boostUntil, state.time + 0.55 + p.driftCharge * 0.6);
        p.driftsBoosted++;
        sfx.boostWhoosh();
        state.message = {
          text: p.driftCharge > 1.35 ? '★ GOLD STARLIGHT BOOST!' : '✦ STARLIGHT BOOST!',
          until: state.time + 1.1, color: p.driftCharge > 1.35 ? '#ffe66d' : '#90e0ef',
        };
      }
      p.drifting = false;
      p.driftCharge = 0;
    } else {
      p.driftCharge = Math.min(1.8, p.driftCharge + dt * (0.45 + Math.abs(seg.curve) * 0.07));
      spawnParticles(state, 'spark', state.playerScreen.x + (steer > 0 ? -46 : 46),
        state.playerScreen.y + 52, 3,
        p.driftCharge > 1.35 ? ['#ffe66d', '#ffb703', '#fff3c4'] : ['#90e0ef', '#48cae4', '#caf0f8']);
    }
  }
  p.slip += ((p.drifting ? steer * 0.62 : steer * 0.14) - p.slip) * Math.min(1, dt * 9);

  const dx = dt * 2.15 * speedPct * (p.drifting ? 1.55 : 1);
  if (!spinning) p.offset += steer * dx;
  p.offset -= dx * speedPct * seg.curve * CENTRIFUGAL * (p.drifting ? 0.45 : 1);
  p.offset = clamp(p.offset, -2.6, 2.6);

  // speed
  if (spinning) {
    p.speed = Math.max(0, p.speed - OFFROAD_DECEL * dt);
  } else if (input.gas) {
    p.speed += (boosting ? ACCEL * 1.7 : ACCEL) * dt;
  } else if (input.brake) {
    p.speed -= BRAKE * dt;
  } else {
    p.speed -= NATURAL_DECEL * dt;
  }
  const onShortcut = seg.shortcut && p.offset < -1.05 && p.offset > -2.1;
  const offRoad = Math.abs(p.offset) > 1 && !onShortcut;
  if (offRoad && p.speed > OFFROAD_LIMIT) {
    p.speed -= OFFROAD_DECEL * dt;
    if (Math.random() < 0.5) {
      spawnParticles(state, 'petal', state.playerScreen.x, state.playerScreen.y + 56, 2,
        ['#2a9d8f', '#57cc99', '#c7f9cc']);
    }
  }
  if (onShortcut && input.gas) p.speed += 900 * dt; // moonpetals push you along
  if (seg.boostPad && Math.abs(p.offset) < 0.8 && p.speed > 2000) {
    if (state.time >= p.boostUntil) sfx.boostWhoosh();
    p.boostUntil = Math.max(p.boostUntil, state.time + 0.85);
    spawnParticles(state, 'spark', state.playerScreen.x, state.playerScreen.y + 50, 2,
      ['#ffe66d', '#ffb703']);
  }
  p.speed = clamp(p.speed, 0, topSpeed);
  p.topSpeed = Math.max(p.topSpeed, p.speed);
  if (boosting && p.speed > MAX_SPEED * 0.5) {
    spawnParticles(state, 'flame', state.playerScreen.x + (Math.random() < 0.5 ? -34 : 34),
      state.playerScreen.y + 58, 2, ['#fb8500', '#ffb703', '#ffe66d']);
  }
  if (state.time < p.starUntil) {
    spawnParticles(state, 'spark', state.playerScreen.x + (Math.random() - 0.5) * 90,
      state.playerScreen.y + Math.random() * 60, 2, ['#ffe66d', '#fff3c4', '#ffb703']);
  }

  const prevDistance = p.distance;
  p.distance += p.speed * dt;

  // lap crossing
  const lapLen = track.trackLength;
  if (Math.floor(prevDistance / lapLen) < Math.floor(p.distance / lapLen)) {
    const lapTime = state.raceTime - p.lapStart;
    p.lapStart = state.raceTime;
    if (p.lap >= 1 && lapTime > 5) {
      p.lastLap = lapTime;
      p.bestLap = p.bestLap === 0 ? lapTime : Math.min(p.bestLap, lapTime);
    }
    p.lap++;
    if (p.lap === TOTAL_LAPS) {
      state.message = { text: '🏁 FINAL LAP!', until: state.time + 2.0, color: '#ffe66d' };
      sfx.lapChime(true);
    } else if (p.lap > TOTAL_LAPS && !p.finished) {
      p.finished = true;
      p.finishTime = state.raceTime;
      state.mode = 'finished';
      state.finishAt = state.time;
      sfx.fanfare();
      for (let i = 0; i < 130; i++) {
        spawnParticles(state, 'confetti', 480 + (Math.random() - 0.5) * 700, 120, 1,
          ['#ff5d8f', '#ffd166', '#57cc99', '#48cae4', '#c4b5fd']);
      }
    } else if (p.lap > 1) {
      state.message = { text: `LAP ${p.lap} / ${TOTAL_LAPS}`, until: state.time + 1.5, color: '#fff8e7' };
      sfx.lapChime(false);
    }
  }

  // item orbs
  if (seg.item && !p.item && state.time >= p.rouletteUntil) {
    for (const orb of seg.item) {
      if (!orb.taken && overlap(p.offset, 0.55, orb.x, 0.4)) {
        orb.taken = true;
        orb.respawnAt = state.time + 9;
        awardItem(state);
        break;
      }
    }
  }
  if (p.roulettePick && state.time >= p.rouletteUntil) {
    p.item = p.roulettePick;
    p.roulettePick = null;
    state.message = {
      text: `${ITEMS[p.item].icon} ${ITEMS[p.item].label} — press E`,
      until: state.time + 1.6, color: ITEMS[p.item].color,
    };
  }

  // jam jars (rivals' or your own old one) spin you once
  if (seg.jam && state.time < seg.jam.until && overlap(p.offset, 0.5, seg.jam.x, 0.45)) {
    seg.jam = null;
    spinOut(state, p, 1.5);
  }

  // roadside sprites are solid
  if (Math.abs(p.offset) > 1) {
    for (const spr of seg.sprites) {
      if (Math.abs(spr.x) < 2.4 && overlap(p.offset, 0.55, spr.x, 0.7)) {
        if (p.speed > OFFROAD_LIMIT) {
          p.speed = OFFROAD_LIMIT * 0.55;
          state.shake = 0.4;
          sfx.bumpThud();
        }
        p.offset += (p.offset < spr.x ? -1 : 1) * dt * 1.6;
      }
    }
  }

  // bumping rivals
  for (const rival of state.rivals) {
    const dz = rival.distance - p.distance;
    if (Math.abs(dz) < SEG_LEN * 1.15 && overlap(p.offset, 0.52, rival.offset, 0.52)) {
      if (state.time < p.starUntil) {
        spinOut(state, rival, 1.7);
      } else if (p.speed > rival.speed + 600) {
        p.speed = rival.speed * 0.82;
        rival.offset = clamp(rival.offset + (rival.offset >= p.offset ? 0.35 : -0.35), -0.92, 0.92);
        state.shake = 0.32;
        sfx.bumpThud();
      } else {
        p.offset += (p.offset < rival.offset ? -1 : 1) * dt * 1.1;
      }
    }
  }
}

export function updateRivals(state, dt) {
  const track = state.track;
  const playerProgress = progressOf(state.player);
  for (const rival of state.rivals) {
    const seg = findSegment(track, rival.distance);
    const spinning = state.time < rival.spinUntil;
    // pace: base skill, slowed by corners, mild rubber-band toward the player
    let target = MAX_SPEED * rival.pace * (1 - Math.min(0.34, Math.abs(seg.curve) * 0.045));
    const gap = progressOf(rival) - playerProgress;
    if (gap > track.trackLength * 0.35) target *= 0.93;
    if (gap < -track.trackLength * 0.35) target *= 1.06;
    if (state.time < rival.boostUntil) target = BOOST_SPEED * 0.92;
    if (spinning) target = 900;
    rival.speed += clamp(target - rival.speed, -5200 * dt, 2100 * dt);
    rival.distance += rival.speed * dt;
    rival.slip = spinning ? Math.sin(state.time * 14 + rival.wobble) * 0.9
      : clamp(seg.curve * 0.05, -0.3, 0.3);

    // racing line: wander, hug the inside of corners, dodge jam
    let line = Math.sin(rival.distance / 5200 + rival.wobble) * 0.52
      - clamp(seg.curve * 0.07, -0.4, 0.4);
    if (seg.jam && state.time < seg.jam.until && Math.abs(rival.offset - seg.jam.x) < 0.5) {
      if (Math.random() < 0.72) line = seg.jam.x > 0 ? -0.7 : 0.7;
      else if (overlap(rival.offset, 0.5, seg.jam.x, 0.45)) {
        seg.jam = null;
        spinOut(state, rival, 1.8);
      }
    }
    // rivals grab orbs too and sometimes fire a comet
    if (seg.item && Math.random() < 0.012) {
      for (const orb of seg.item) {
        if (!orb.taken && overlap(rival.offset, 0.55, orb.x, 0.4)) {
          orb.taken = true;
          orb.respawnAt = state.time + 9;
          if (Math.random() < 0.55) rival.boostUntil = state.time + 1.8;
          break;
        }
      }
    }
    rival.offset += clamp(line - rival.offset, -dt * 0.85, dt * 0.85);
    rival.offset = clamp(rival.offset, -0.94, 0.94);

    if (!rival.finished && progressOf(rival) >= TOTAL_LAPS * track.trackLength) {
      rival.finished = true;
      rival.finishTime = state.raceTime;
    }
  }
  // respawn orbs
  for (const seg of track.segments) {
    if (seg.item) {
      for (const orb of seg.item) {
        if (orb.taken && state.time >= orb.respawnAt) orb.taken = false;
      }
    }
    if (seg.jam && state.time >= seg.jam.until) seg.jam = null;
  }
}
