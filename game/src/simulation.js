// Floodlight Final — match simulation. World units are pitch pixels in a
// 1050 x 600 playing rectangle; the renderer maps that rectangle onto the
// stadium bowl. Everything here is deterministic given the same inputs and
// the seeded random generator, which is what makes the ?shot= scenes stable.

export const PITCH = { w: 1050, h: 600, goalHalf: 62, boxW: 150, boxH: 300, sixW: 58, sixH: 170 };
export const TEAMS = [
  { id: 0, name: 'COMETS', short: 'COM', shirt: '#1d7fe0', shirt2: '#0b4f96', trim: '#eaf6ff', shorts: '#0a2e57', socks: '#1d7fe0', skin: ['#f2c79b', '#c98a5a', '#8a5a38', '#f6d7b8', '#a06a42', '#e8b98d', '#6f452a'], hair: ['#1c1410', '#3a2415', '#0d0d0d', '#5a3a1a', '#222', '#7a5a2a', '#111'] },
  { id: 1, name: 'ROVERS', short: 'ROV', shirt: '#d92b3a', shirt2: '#8f1220', trim: '#ffe9b0', shorts: '#f4f1e8', socks: '#d92b3a', skin: ['#c98a5a', '#f2c79b', '#6f452a', '#e8b98d', '#8a5a38', '#f6d7b8', '#a06a42'], hair: ['#0d0d0d', '#5a3a1a', '#1c1410', '#222', '#3a2415', '#111', '#7a5a2a'] },
];
export const DIFFICULTY = [
  { name: 'ROOKIE', oppSpeed: 0.82, oppReact: 0.55, oppShot: 0.7, keeper: 0.75 },
  { name: 'PRO', oppSpeed: 0.97, oppReact: 0.85, oppShot: 0.92, keeper: 1.0 },
  { name: 'LEGEND', oppSpeed: 1.1, oppReact: 1.15, oppShot: 1.12, keeper: 1.22 },
];
// 7-a-side: keeper, two defenders, two midfielders, two forwards (x from own goal).
const FORMATION = [
  { role: 'GK', x: 34, y: 300, num: 1 },
  { role: 'DF', x: 190, y: 165, num: 4 },
  { role: 'DF', x: 190, y: 435, num: 5 },
  { role: 'MF', x: 390, y: 205, num: 8 },
  { role: 'MF', x: 390, y: 395, num: 10 },
  { role: 'FW', x: 560, y: 225, num: 9 },
  { role: 'FW', x: 560, y: 375, num: 11 },
];

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const len = (x, y) => Math.hypot(x, y) || 1;

function makePlayers() {
  const players = [];
  for (const team of TEAMS) {
    FORMATION.forEach((f, i) => {
      const homeX = team.id === 0 ? f.x : PITCH.w - f.x;
      players.push({
        id: team.id * 7 + i, team: team.id, role: f.role, num: f.num,
        x: homeX, y: f.y, vx: 0, vy: 0, homeX, homeY: f.y,
        face: team.id === 0 ? 0 : Math.PI, runPhase: i * 1.7 + team.id,
        speed: f.role === 'GK' ? 235 : 252 + (i % 3) * 14,
        tackleCd: 0, stumble: 0, celebrate: 0, dive: 0, diveDir: 0,
        skin: team.skin[i], hair: team.hair[i], aiSeed: i * 13.7 + team.id * 7.1,
      });
    });
  }
  return players;
}

export function createGame() {
  const g = {
    state: 'menu', // menu | playing | goal | restart | paused | fulltime
    prevState: 'playing',
    players: makePlayers(),
    ball: { x: PITCH.w / 2, y: PITCH.h / 2, vx: 0, vy: 0, owner: null, lastTouch: 0, spin: 0, trail: [] },
    score: [0, 0], clockMin: 0, matchMinutes: 4, difficulty: 1,
    controlled: 5, stamina: 1, charge: 0, charging: false,
    banner: '', bannerSub: '', bannerT: 0, stateT: 0,
    stats: { shots: [0, 0], onTarget: [0, 0], possession: [0, 0], passes: [0, 0] },
    confetti: [], spray: [], events: [], time: 0, kickoffTeam: 0,
    message: '', messageT: 0, shotMode: null, muted: false,
  };
  resetKickoff(g, 0);
  return g;
}

export function resetKickoff(g, team) {
  for (const p of g.players) {
    p.x = p.homeX; p.y = p.homeY; p.vx = 0; p.vy = 0;
    p.face = p.team === 0 ? 0 : Math.PI; p.celebrate = 0; p.dive = 0; p.stumble = 0;
  }
  // Kickoff pair stands over the ball.
  const taker = g.players[team * 7 + 5];
  taker.x = PITCH.w / 2 + (team === 0 ? -26 : 26); taker.y = PITCH.h / 2;
  g.ball.x = PITCH.w / 2; g.ball.y = PITCH.h / 2; g.ball.vx = 0; g.ball.vy = 0;
  g.ball.owner = taker.id; g.ball.lastTouch = team; g.ball.trail.length = 0;
  if (team === 0) g.controlled = taker.id;
  g.charge = 0; g.charging = false;
}

export function startMatch(g) {
  g.score = [0, 0]; g.clockMin = 0; g.stamina = 1;
  g.stats = { shots: [0, 0], onTarget: [0, 0], possession: [0, 0], passes: [0, 0] };
  g.confetti.length = 0;
  resetKickoff(g, 0);
  g.state = 'playing'; g.stateT = 0;
  g.banner = 'KICK OFF'; g.bannerSub = 'Comets to play — attack the right-hand goal'; g.bannerT = 1.6;
  g.events.push('whistle');
}

function goalX(team) { return team === 0 ? PITCH.w : 0; } // goal a team attacks
function ownGoalX(team) { return team === 0 ? 0 : PITCH.w; }

function nearest(g, x, y, team = null, excludeGk = false) {
  let best = null, bd = 1e9;
  for (const p of g.players) {
    if (team !== null && p.team !== team) continue;
    if (excludeGk && p.role === 'GK') continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

export function switchPlayer(g) {
  // Control the outfield Comet nearest the ball (never the keeper).
  let best = null, bd = 1e9;
  for (const p of g.players) {
    if (p.team !== 0 || p.role === 'GK' || p.id === g.controlled) continue;
    const d = dist(p, g.ball);
    if (d < bd) { bd = d; best = p; }
  }
  if (best) { g.controlled = best.id; g.events.push('switch'); }
}

function kickBall(g, p, tx, ty, power, lift = 0) {
  const dx = tx - g.ball.x, dy = ty - g.ball.y, d = len(dx, dy);
  g.ball.vx = (dx / d) * power; g.ball.vy = (dy / d) * power;
  g.ball.owner = null; g.ball.lastTouch = p.team; g.ball.spin = lift;
  p.face = Math.atan2(dy, dx);
}

export function passBall(g, p, aimX, aimY) {
  if (g.ball.owner !== p.id) return false;
  // Best teammate: close to the aim direction, preferring forward options.
  let best = null, bs = -1e9;
  const ax = aimX - p.x, ay = aimY - p.y, al = len(ax, ay);
  for (const m of g.players) {
    if (m.team !== p.team || m.id === p.id || m.role === 'GK') continue;
    const dx = m.x - p.x, dy = m.y - p.y, d = len(dx, dy);
    const align = (dx * ax + dy * ay) / (d * al);
    const fwd = p.team === 0 ? dx : -dx;
    const s = align * 320 - d * 0.35 + fwd * 0.25;
    if (s > bs) { bs = s; best = m; }
  }
  if (!best) return false;
  const lead = 0.32;
  const tx = best.x + best.vx * lead, ty = best.y + best.vy * lead;
  const d = Math.hypot(tx - g.ball.x, ty - g.ball.y);
  kickBall(g, p, tx, ty, clamp(330 + d * 1.15, 380, 820));
  g.ball.intended = best.id;
  g.stats.passes[p.team]++;
  g.events.push('kick');
  return true;
}

export function shootBall(g, p, aimX, aimY, power01) {
  if (g.ball.owner !== p.id) return false;
  const gx = goalX(p.team);
  // Aim nudges the target point inside the goal mouth.
  const ty = clamp(aimY, PITCH.h / 2 - PITCH.goalHalf - 26, PITCH.h / 2 + PITCH.goalHalf + 26);
  const tx = aimX === null ? gx : gx + (p.team === 0 ? 30 : -30);
  kickBall(g, p, tx, ty, 620 + power01 * 640, power01);
  g.ball.intended = null; g.ball.shotBy = p.team;
  g.stats.shots[p.team]++;
  g.events.push(power01 > 0.65 ? 'bigkick' : 'kick');
  return true;
}

export function tackle(g, p) {
  if (p.tackleCd > 0 || p.stumble > 0) return false;
  p.tackleCd = 0.85;
  const owner = g.ball.owner !== null ? g.players[g.ball.owner] : null;
  g.events.push('slide');
  for (let i = 0; i < 10; i++) g.spray.push({ x: p.x, y: p.y + 8, vx: -p.vx * 0.3 + (Math.sin(i * 2.4) * 60), vy: -30 - i * 6, t: 0.45, max: 0.45 });
  if (owner && owner.team !== p.team && dist(p, owner) < 52) {
    // Win the ball cleanly; the beaten player stumbles.
    owner.stumble = 0.9;
    g.ball.owner = p.id; g.ball.lastTouch = p.team; g.ball.vx = 0; g.ball.vy = 0;
    if (p.team === 0) g.controlled = p.id;
    g.events.push('tackleWin');
    g.message = 'Clean tackle!'; g.messageT = 1.1;
    return true;
  }
  if (!owner && dist(p, g.ball) < 46) { gainPossession(g, p); return true; }
  p.stumble = 0.45; // lunged at air
  return false;
}

function gainPossession(g, p) {
  g.ball.owner = p.id; g.ball.lastTouch = p.team; g.ball.vx = 0; g.ball.vy = 0; g.ball.intended = null; g.ball.shotBy = null;
  if (p.team === 0 && p.role !== 'GK') g.controlled = p.id;
}

function moveToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
  if (d < 4) { p.vx *= 0.7; p.vy *= 0.7; return d; }
  const s = Math.min(speed, d / Math.max(dt, 0.001));
  p.vx = (dx / d) * s; p.vy = (dy / d) * s;
  p.face = Math.atan2(dy, dx);
  return d;
}

function aiPlayer(g, p, dt, input) {
  const diff = DIFFICULTY[g.difficulty];
  const ball = g.ball;
  const owner = ball.owner !== null ? g.players[ball.owner] : null;
  const myTeamHas = owner && owner.team === p.team;
  const oppHas = owner && owner.team !== p.team;
  const loose = !owner;
  const dir = p.team === 0 ? 1 : -1;
  const speedMul = p.team === 1 ? diff.oppSpeed : 1;
  let speed = p.speed * speedMul;

  if (p.role === 'GK') {
    const gx = ownGoalX(p.team) + (p.team === 0 ? 30 : -30);
    // Track the ball's line, step out when it comes close.
    const ballDist = Math.abs(ball.x - ownGoalX(p.team));
    const out = clamp(150 - ballDist * 0.22, 0, 74);
    const tx = gx + dir * out * 0.55;
    const ty = clamp(PITCH.h / 2 + (ball.y - PITCH.h / 2) * 0.62, PITCH.h / 2 - 96, PITCH.h / 2 + 96);
    // Dive at a fast shot heading for goal.
    const shotComing = loose && Math.sign(ball.vx) === (p.team === 0 ? -1 : 1) && Math.abs(ball.vx) > 430 && ballDist < 330;
    if (shotComing) {
      const tHit = Math.abs((gx - ball.x) / (ball.vx || 1));
      const predY = ball.y + ball.vy * tHit;
      if (Math.abs(predY - PITCH.h / 2) < PITCH.goalHalf + 30) {
        p.dive = 0.55; p.diveDir = Math.sign(predY - p.y) || 1;
        moveToward(p, gx, predY, p.speed * 2.5 * (p.team === 1 ? diff.keeper : 1.05), dt);
        return;
      }
    }
    moveToward(p, tx, ty, speed * 1.15, dt);
    // Keeper with the ball punts it upfield after a beat.
    if (owner && owner.id === p.id) {
      p.holdT = (p.holdT || 0) + dt;
      if (p.holdT > 0.9) {
        p.holdT = 0;
        const mate = g.players[p.team * 7 + (ball.y < PITCH.h / 2 ? 3 : 4)];
        kickBall(g, p, mate.x + dir * 60, mate.y, 780, 0.7);
        ball.intended = mate.id;
        g.events.push('bigkick');
      }
    } else p.holdT = 0;
    return;
  }

  if (owner && owner.id === p.id) {
    // AI ball carrier: dribble at goal, pass under pressure, shoot in range.
    const gx = goalX(p.team);
    const distGoal = Math.abs(gx - p.x);
    const pressure = nearest(g, p.x, p.y, 1 - p.team, true);
    const pressD = pressure ? dist(p, pressure) : 999;
    p.decideT = (p.decideT || 0) - dt;
    if (distGoal < 272 && Math.abs(p.y - PITCH.h / 2) < 230 && p.decideT <= 0) {
      const aimY = PITCH.h / 2 + (p.y < PITCH.h / 2 ? 38 : -38) + Math.sin(g.time * 3 + p.aiSeed) * 14;
      shootBall(g, p, null, aimY, clamp(0.45 + (300 - distGoal) / 420, 0.4, 0.95) * (p.team === 1 ? diff.oppShot : 1));
      return;
    }
    if (pressD < 66 && p.decideT <= 0) {
      p.decideT = 0.95 / (p.team === 1 ? diff.oppReact : 1);
      if (passBall(g, p, gx, PITCH.h / 2 + (p.y < PITCH.h / 2 ? 130 : -130))) return;
    }
    // Weave toward goal, steering away from the nearest opponent.
    let tx = gx, ty = PITCH.h / 2 + Math.sin(g.time * 1.4 + p.aiSeed) * 90;
    if (pressure && pressD < 130) {
      tx += (p.x - pressure.x) * 0.8; ty += (p.y - pressure.y) * 1.6;
    }
    moveToward(p, tx, clamp(ty, 40, PITCH.h - 40), speed * 0.94, dt);
    return;
  }

  // Off the ball.
  const mates = g.players.filter((q) => q.team === p.team && q.role !== 'GK');
  const rankByBall = [...mates].sort((a, b) => dist(a, ball) - dist(b, ball)).indexOf(p);
  if (loose && ball.intended === p.id) { moveToward(p, ball.x, ball.y, speed * 1.06, dt); return; }
  if (loose && rankByBall === 0 && Math.hypot(ball.vx, ball.vy) < 560) {
    // Chase a loose ball (but the human's team-mate only if not controlled).
    if (!(p.team === 0 && p.id === g.controlled)) { moveToward(p, ball.x + ball.vx * 0.18, ball.y + ball.vy * 0.18, speed * 1.05, dt); return; }
  }
  if (oppHas && rankByBall === 0) {
    // First presser hunts the carrier; the second cuts the lane.
    if (!(p.team === 0 && p.id === g.controlled)) {
      moveToward(p, owner.x + owner.vx * 0.22, owner.y + owner.vy * 0.22, speed * 1.04, dt);
      if (dist(p, owner) < 44 && p.tackleCd <= 0 && Math.sin(g.time * 2.1 + p.aiSeed) > -0.2) tackle(g, p);
      return;
    }
  }
  if (oppHas && rankByBall === 1 && !(p.team === 0 && p.id === g.controlled)) {
    moveToward(p, (owner.x + ownGoalX(p.team)) / 2, (owner.y + PITCH.h / 2) / 2, speed, dt);
    return;
  }
  // Formation shape, shifted with the ball; forwards make runs when attacking.
  const shiftX = (ball.x - PITCH.w / 2) * (myTeamHas ? 0.34 : 0.22);
  const shiftY = (ball.y - PITCH.h / 2) * 0.18;
  let tx = p.homeX + shiftX, ty = p.homeY + shiftY;
  if (myTeamHas && p.role === 'FW') { tx += dir * 130; ty += (p.homeY < PITCH.h / 2 ? -46 : 46); }
  if (myTeamHas && p.role === 'MF') tx += dir * 70;
  if (oppHas && p.role === 'DF') tx -= dir * 36;
  tx = clamp(tx, 26, PITCH.w - 26); ty = clamp(ty, 30, PITCH.h - 30);
  const d = Math.hypot(tx - p.x, ty - p.y);
  moveToward(p, tx, ty, speed * clamp(d / 130, 0.35, 1), dt);
  if (owner) p.face = Math.atan2(ball.y - p.y, ball.x - p.x) * 0.35 + p.face * 0.65;
}

function awardRestart(g, kind, team, x, y) {
  // Throw-in / corner / goal kick: ball placed, nearest outfielder of the
  // awarded team takes it, everyone else keeps playing shape.
  const taker = nearest(g, x, y, team, true);
  taker.x = clamp(x, 18, PITCH.w - 18); taker.y = clamp(y, 18, PITCH.h - 18);
  g.ball.x = taker.x + (team === 0 ? 16 : -16); g.ball.y = taker.y;
  g.ball.vx = 0; g.ball.vy = 0; g.ball.owner = taker.id; g.ball.lastTouch = team; g.ball.intended = null;
  if (team === 0) g.controlled = taker.id;
  g.banner = kind; g.bannerSub = `${TEAMS[team].name} ball`; g.bannerT = 1.15;
  g.state = 'restart'; g.stateT = 0.85;
  g.events.push('whistleShort');
}

function goalScored(g, team) {
  g.score[team]++;
  g.stats.onTarget[team]++;
  g.state = 'goal'; g.stateT = 3.1;
  g.banner = 'GOAL!'; g.bannerSub = `${TEAMS[team].name}  ${g.score[0]} – ${g.score[1]}  ${TEAMS[1 - team].name}`;
  g.bannerT = 3.0;
  for (const p of g.players) if (p.team === team) p.celebrate = 3.0;
  const gx = goalX(team);
  const rng = mulberry(1234 + g.score[0] * 77 + g.score[1] * 131);
  const colors = ['#ffd23f', '#1d7fe0', '#d92b3a', '#ffffff', '#37d67a', '#ff8ac2'];
  for (let i = 0; i < 170; i++) {
    g.confetti.push({
      x: gx + (team === 0 ? -30 : 30) + (rng() - 0.5) * 320, y: 40 + rng() * 160,
      vx: (rng() - 0.5) * 130, vy: 60 + rng() * 150, rot: rng() * 6.28, vr: (rng() - 0.5) * 9,
      w: 5 + rng() * 6, h: 3 + rng() * 5, color: colors[i % colors.length], t: 3.4,
    });
  }
  g.events.push('goal');
  g.kickoffTeam = 1 - team;
}

export function update(g, dt, input) {
  g.time += dt;
  g.bannerT = Math.max(0, g.bannerT - dt);
  g.messageT = Math.max(0, g.messageT - dt);
  for (const c of g.confetti) { c.t -= dt; c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 55 * dt; c.vx *= (1 - 0.7 * dt); c.rot += c.vr * dt; }
  g.confetti = g.confetti.filter((c) => c.t > 0 && c.y < PITCH.h + 90);
  for (const s of g.spray) { s.t -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 260 * dt; }
  g.spray = g.spray.filter((s) => s.t > 0);

  if (g.state === 'menu' || g.state === 'paused' || g.state === 'fulltime') {
    for (const p of g.players) { p.runPhase += dt * 2; }
    return;
  }
  if (g.state === 'goal' || g.state === 'restart') {
    g.stateT -= dt;
    for (const p of g.players) {
      p.celebrate = Math.max(0, p.celebrate - dt);
      p.x += p.vx * dt * 0.25; p.y += p.vy * dt * 0.25; p.vx *= 0.9; p.vy *= 0.9;
      p.runPhase += dt * (p.celebrate > 0 ? 11 : 3);
    }
    if (g.stateT <= 0) {
      if (g.state === 'goal') {
        if (g.clockMin >= 90) { endMatch(g); return; }
        resetKickoff(g, g.kickoffTeam);
      }
      g.state = 'playing';
    }
    return;
  }

  // Clock: matchMinutes of real time stand for ninety match minutes.
  g.clockMin += dt * (90 / (g.matchMinutes * 60));
  if (g.clockMin >= 90) { g.clockMin = 90; endMatch(g); return; }

  const owner = g.ball.owner !== null ? g.players[g.ball.owner] : null;
  if (owner) g.stats.possession[owner.team] += dt;

  // Human-controlled Comet.
  const me = g.players[g.controlled];
  const sprinting = input.sprint && g.stamina > 0.02 && (input.mx !== 0 || input.my !== 0);
  if (sprinting) g.stamina = Math.max(0, g.stamina - dt * 0.24);
  else g.stamina = Math.min(1, g.stamina + dt * 0.11);
  if (me.stumble > 0) { me.vx *= 0.85; me.vy *= 0.85; }
  else if (input.mx !== 0 || input.my !== 0) {
    const d = len(input.mx, input.my);
    const sp = me.speed * (sprinting ? 1.42 : 1) * (owner && owner.id === me.id ? 0.96 : 1);
    me.vx = (input.mx / d) * sp; me.vy = (input.my / d) * sp;
    me.face = Math.atan2(input.my, input.mx);
    if (sprinting && Math.random() < 0.35) g.spray.push({ x: me.x, y: me.y + 9, vx: -me.vx * 0.25, vy: -24, t: 0.35, max: 0.35 });
  } else { me.vx *= 0.72; me.vy *= 0.72; }

  for (const p of g.players) {
    p.tackleCd = Math.max(0, p.tackleCd - dt);
    p.stumble = Math.max(0, p.stumble - dt);
    p.dive = Math.max(0, p.dive - dt);
    if (p.id !== g.controlled) aiPlayer(g, p, dt, input);
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.x = clamp(p.x, 8, PITCH.w - 8); p.y = clamp(p.y, 10, PITCH.h - 10);
    const spd = Math.hypot(p.vx, p.vy);
    p.runPhase += dt * (2 + spd * 0.045);
  }
  // Gentle separation so players never stack into one blob.
  for (let i = 0; i < g.players.length; i++) {
    for (let j = i + 1; j < g.players.length; j++) {
      const a = g.players[i], b = g.players[j];
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d > 0.01 && d < 26) {
        const push = (26 - d) * 0.32;
        a.x -= (dx / d) * push; a.y -= (dy / d) * push;
        b.x += (dx / d) * push; b.y += (dy / d) * push;
      }
    }
  }

  // Ball.
  const ball = g.ball;
  if (ball.owner !== null) {
    const o = g.players[ball.owner];
    const ahead = 21 + Math.hypot(o.vx, o.vy) * 0.045;
    ball.x = o.x + Math.cos(o.face) * ahead;
    ball.y = o.y + Math.sin(o.face) * ahead + 6;
    ball.vx = o.vx; ball.vy = o.vy;
  } else {
    ball.x += ball.vx * dt; ball.y += ball.vy * dt;
    const fr = Math.pow(0.32, dt); // rolling friction
    ball.vx *= fr; ball.vy *= fr;
    if (Math.hypot(ball.vx, ball.vy) < 14) { ball.vx = 0; ball.vy = 0; }
    // Posts.
    for (const gx of [0, PITCH.w]) {
      for (const gy of [PITCH.h / 2 - PITCH.goalHalf, PITCH.h / 2 + PITCH.goalHalf]) {
        const d = Math.hypot(ball.x - gx, ball.y - gy);
        if (d < 13 && Math.hypot(ball.vx, ball.vy) > 60) {
          const nx = (ball.x - gx) / (d || 1), ny = (ball.y - gy) / (d || 1);
          const dot = ball.vx * nx + ball.vy * ny;
          ball.vx = (ball.vx - 2 * dot * nx) * 0.72; ball.vy = (ball.vy - 2 * dot * ny) * 0.72;
          ball.x = gx + nx * 14; ball.y = gy + ny * 14;
          g.events.push('post'); g.message = 'Off the post!'; g.messageT = 1.2;
        }
      }
    }
    // Goals / out of bounds.
    const inMouth = Math.abs(ball.y - PITCH.h / 2) < PITCH.goalHalf - 4;
    if (ball.x > PITCH.w + 16 && inMouth) { goalScored(g, 0); return; }
    if (ball.x < -16 && inMouth) { goalScored(g, 1); return; }
    if (ball.y < -14 || ball.y > PITCH.h + 14) {
      const team = 1 - ball.lastTouch;
      awardRestart(g, 'THROW-IN', team, clamp(ball.x, 30, PITCH.w - 30), ball.y < 0 ? 16 : PITCH.h - 16);
      return;
    }
    if (ball.x < -14 || ball.x > PITCH.w + 14) {
      const defending = ball.x < 0 ? 0 : 1;
      if (ball.lastTouch === defending) {
        awardRestart(g, 'CORNER', 1 - defending, defending === 0 ? 22 : PITCH.w - 22, ball.y < PITCH.h / 2 ? 22 : PITCH.h - 22);
      } else {
        awardRestart(g, 'GOAL KICK', defending, defending === 0 ? 92 : PITCH.w - 92, PITCH.h / 2 + (ball.y < PITCH.h / 2 ? -60 : 60));
      }
      return;
    }
    // Interceptions, keeper saves and pickups.
    const speed = Math.hypot(ball.vx, ball.vy);
    for (const p of g.players) {
      const d = Math.hypot(p.x - ball.x, p.y - (ball.y - 4));
      const reach = p.role === 'GK' ? 34 : 25;
      if (d > reach) continue;
      if (p.role === 'GK' && speed > 380 && p.team !== ball.lastTouch) {
        // Parry: punch it away from goal, or catch a tame one.
        if (speed < 560 && Math.abs(ball.y - PITCH.h / 2) < 40) {
          gainPossession(g, p); g.message = 'Held by the keeper!'; g.messageT = 1.2; g.events.push('catch');
        } else {
          const dir = p.team === 0 ? 1 : -1;
          ball.vx = dir * (240 + speed * 0.22); ball.vy = (ball.y < PITCH.h / 2 ? -1 : 1) * (150 + speed * 0.18);
          ball.lastTouch = p.team; ball.intended = null;
          g.message = 'What a save!'; g.messageT = 1.3; g.events.push('save');
          if (ball.shotBy !== undefined && ball.shotBy !== null && ball.shotBy !== p.team) { g.stats.onTarget[ball.shotBy]++; ball.shotBy = null; }
        }
        break;
      }
      if (speed < 620 || ball.intended === p.id) {
        if (ball.intended !== null && ball.intended !== undefined && ball.intended !== p.id && p.team === ball.lastTouch && speed > 300) continue;
        gainPossession(g, p);
        g.events.push('touch');
        break;
      }
    }
  }
  ball.trail.push({ x: ball.x, y: ball.y });
  if (ball.trail.length > 14) ball.trail.shift();
}

function endMatch(g) {
  g.state = 'fulltime'; g.stateT = 0;
  g.banner = 'FULL TIME'; g.bannerT = 0;
  g.events.push('whistleLong');
}

export function clockText(g) {
  const totalSec = Math.floor(g.clockMin * 60);
  const mm = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const ss = String(totalSec % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}
export function possessionPct(g) {
  const [a, b] = g.stats.possession;
  if (a + b < 0.01) return [50, 50];
  const pa = Math.round((a / (a + b)) * 100);
  return [pa, 100 - pa];
}
