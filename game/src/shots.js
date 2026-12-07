// Deterministic screenshot scenes (?shot=cover|attack|goal|fulltime). Each
// composes a real match moment with the game's own players, ball, HUD and
// overlays, then holds it still so a headless browser can photograph it.
import { PITCH, resetKickoff, mulberry } from './simulation.js';

function place(g, id, x, y, face = null, vx = 0, vy = 0) {
  const p = g.players[id];
  p.x = x; p.y = y; p.vx = vx; p.vy = vy;
  if (face !== null) p.face = face;
  p.runPhase = id * 1.35 + 0.6;
  return p;
}

export function applyShot(g, name) {
  g.shotMode = name;
  g.time = 12.4;
  g.difficulty = 1; g.matchMinutes = 4; g.muted = false;
  if (name === 'cover') {
    g.state = 'menu'; g.score = [0, 0]; g.clockMin = 0; g.stamina = 1;
    resetKickoff(g, 0);
    // Spread both teams a little so the menu sits over a living pitch.
    place(g, 5, 178, 452, 0.35); place(g, 6, 548, 392, -0.15);
    place(g, 12, 558, 268, Math.PI - 0.2); place(g, 13, 502, 392, Math.PI + 0.15);
    g.ball.x = 202; g.ball.y = 462; g.ball.owner = 5;
    return;
  }
  if (name === 'attack') {
    g.state = 'playing'; g.score = [1, 1]; g.clockMin = 63.3; g.stamina = 0.72; g.charge = 0.45;
    // Comets break down the right: winger on the ball, support arriving,
    // Rovers scrambling back, keeper set on his line.
    place(g, 0, 40, 292, 0.1);
    place(g, 1, 238, 150, 0.3, 90, 20); place(g, 2, 262, 452, -0.2, 80, -14);
    place(g, 3, 512, 196, 0.25, 150, 30); place(g, 4, 598, 428, -0.35, 165, -42);
    place(g, 5, 742, 300, 0.05, 190, 8);           // controlled striker, on the ball
    place(g, 6, 828, 168, 0.4, 175, 52);           // winger overlapping
    place(g, 7, 1006, 318, Math.PI, 0, 26);        // Rovers keeper
    place(g, 8, 884, 238, Math.PI + 0.5, -120, 30);
    place(g, 9, 902, 404, Math.PI - 0.4, -110, -26);
    place(g, 10, 694, 118, Math.PI + 0.7, -150, 60);
    place(g, 11, 652, 492, Math.PI - 0.6, -140, -55);
    place(g, 12, 806, 330, Math.PI + 0.15, -170, 12); // pressing the carrier
    place(g, 13, 470, 330, Math.PI, -90, 0);
    g.controlled = 5;
    g.ball.owner = 5; g.ball.x = 766; g.ball.y = 308; g.ball.lastTouch = 0;
    g.ball.trail = Array.from({ length: 12 }, (_, i) => ({ x: 700 + i * 5.5, y: 312 - i * 0.4 }));
    g.message = 'Comets on the break!'; g.messageT = 2;
    return;
  }
  if (name === 'goal') {
    g.state = 'goal'; g.stateT = 3; g.score = [2, 1]; g.clockMin = 78.7; g.stamina = 0.58;
    place(g, 0, 42, 300, 0); place(g, 1, 300, 170, 0.4); place(g, 2, 330, 440, -0.3);
    place(g, 3, 640, 210, 0.3); place(g, 4, 700, 430, -0.4);
    place(g, 5, 918, 286, 0.2); place(g, 6, 872, 392, -0.5);
    place(g, 7, 1002, 372, Math.PI, 0, 0); g.players[7].dive = 0.5; g.players[7].diveDir = 1;
    place(g, 8, 896, 196, Math.PI + 0.4); place(g, 9, 910, 452, Math.PI - 0.3);
    place(g, 10, 560, 140, Math.PI); place(g, 11, 580, 470, Math.PI);
    place(g, 12, 790, 320, Math.PI); place(g, 13, 470, 300, Math.PI);
    for (const p of g.players) if (p.team === 0) p.celebrate = 3;
    g.controlled = 5;
    g.ball.owner = null; g.ball.x = PITCH.w + 20; g.ball.y = 272; g.ball.vx = 0; g.ball.vy = 0;
    g.ball.trail = Array.from({ length: 12 }, (_, i) => ({ x: 958 + i * 9.5, y: 292 - i * 1.7 }));
    g.banner = 'GOAL!'; g.bannerSub = 'COMETS  2 – 1  ROVERS'; g.bannerT = 2.6;
    const rng = mulberry(987654);
    const colors = ['#ffd23f', '#1d7fe0', '#d92b3a', '#ffffff', '#37d67a', '#ff8ac2'];
    g.confetti = Array.from({ length: 190 }, (_, i) => ({
      x: 120 + rng() * 880, y: -30 + rng() * 430,
      vx: (rng() - 0.5) * 60, vy: 70 + rng() * 120, rot: rng() * 6.28, vr: (rng() - 0.5) * 8,
      w: 5 + rng() * 6, h: 3 + rng() * 5, color: colors[i % colors.length], t: 3,
    }));
    return;
  }
  if (name === 'fulltime') {
    g.state = 'fulltime'; g.score = [2, 1]; g.clockMin = 90; g.stamina = 0.4;
    g.stats = { shots: [9, 7], onTarget: [5, 4], passes: [38, 31], possession: [54, 46] };
    place(g, 0, 120, 300, 0.2); place(g, 1, 330, 180, 0.5); place(g, 2, 350, 430, -0.4);
    place(g, 3, 520, 240, 0.3); place(g, 4, 545, 385, -0.2);
    place(g, 5, 640, 300, 0.1); place(g, 6, 150, 452, 0.6);
    place(g, 7, 960, 300, Math.PI); place(g, 8, 820, 190, Math.PI + 0.3);
    place(g, 9, 835, 425, Math.PI - 0.3); place(g, 10, 610, 140, Math.PI);
    place(g, 11, 625, 475, Math.PI); place(g, 12, 745, 345, Math.PI + 0.2);
    place(g, 13, 455, 315, Math.PI);
    for (const p of g.players) if (p.team === 0) p.celebrate = 2;
    g.controlled = 5;
    g.ball.owner = null; g.ball.x = 176; g.ball.y = 462; g.ball.vx = 0; g.ball.vy = 0;
    const rng = mulberry(13579);
    const colors = ['#ffd23f', '#1d7fe0', '#ffffff', '#37d67a'];
    g.confetti = Array.from({ length: 110 }, (_, i) => ({
      x: 80 + rng() * 920, y: -20 + rng() * 380,
      vx: (rng() - 0.5) * 50, vy: 60 + rng() * 100, rot: rng() * 6.28, vr: (rng() - 0.5) * 8,
      w: 5 + rng() * 6, h: 3 + rng() * 5, color: colors[i % colors.length], t: 3,
    }));
  }
}
