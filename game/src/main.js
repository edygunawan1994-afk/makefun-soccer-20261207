// Floodlight Final — entry point. Wires the simulation, renderer, input and
// synthesised audio together, runs the fixed-timestep match loop, and holds
// the deterministic ?shot= scenes still for screenshots.
import { createGame, update, startMatch, passBall, shootBall, tackle, switchPlayer, resetKickoff } from './simulation.js';
import { draw, VIEW, buttonsFor, unmapX, unmapY } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
canvas.width = VIEW.w; canvas.height = VIEW.h;

const g = createGame();
const audio = createAudio();
const shot = new URLSearchParams(location.search).get('shot');
if (shot && ['cover', 'attack', 'goal', 'fulltime'].includes(shot)) applyShot(g, shot);

function announce() {
  status.textContent = `Floodlight Final. Comets ${g.score[0]}, Rovers ${g.score[1]}. ${g.state}.`;
}
function toMenu() {
  g.state = 'menu'; g.score = [0, 0]; g.clockMin = 0; g.bannerT = 0; g.messageT = 0;
  g.confetti.length = 0; resetKickoff(g, 0); announce();
}

const input = createInput(canvas, VIEW, {
  onAnyKey() { audio.unlock(); },
  onPause() {
    if (g.state === 'playing' || g.state === 'restart' || g.state === 'goal') {
      g.prevState = g.state; g.state = 'paused'; announce();
    } else if (g.state === 'paused') { g.state = g.prevState; announce(); }
  },
  onMute() { g.muted = !g.muted; audio.setMuted(g.muted); },
  onRestart() { if (g.state !== 'menu') { startMatch(g); announce(); } },
  onConfirm() {
    if (g.state === 'menu' || g.state === 'fulltime') { startMatch(g); announce(); }
    else if (g.state === 'paused') g.state = g.prevState;
  },
  onClick(x, y) {
    for (const b of buttonsFor(g)) {
      if (x < b.x || x > b.x + b.w || y < b.y || y > b.y + b.h) continue;
      audio.play('click');
      if (b.id === 'difficulty') g.difficulty = (g.difficulty + 1) % 3;
      else if (b.id === 'length') g.matchMinutes = g.matchMinutes >= 6 ? 2 : g.matchMinutes + 2;
      else if (b.id === 'start' || b.id === 'restart') { startMatch(g); announce(); }
      else if (b.id === 'resume') g.state = g.prevState;
      else if (b.id === 'menu') toMenu();
      return true;
    }
    return false;
  },
});
if (shot) { input.mouseX = 1030; input.mouseY = 330; input.mouseIn = shot === 'attack'; }

let last = performance.now();
let accumulator = 0;
const STEP = 1 / 120;

function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (g.shotMode) {
    // Hold the composed scene; only the crowd/confetti shimmer moves.
    g.time += dt * 0.35;
    for (const c of g.confetti) { c.x += c.vx * dt * 0.35; c.y += c.vy * dt * 0.35; c.rot += c.vr * dt * 0.35; }
    draw(ctx, g, input);
    return;
  }
  accumulator += dt;
  while (accumulator >= STEP) {
    accumulator -= STEP;
    step(STEP);
  }
  draw(ctx, g, input);
  for (const e of g.events.splice(0)) audio.play(e);
}

function step(dt) {
  if (g.state === 'playing') {
    const me = g.players[g.controlled];
    const aimX = unmapX(input.mouseX), aimY = unmapY(input.mouseY);
    if (input.switchQueued) { switchPlayer(g); input.switchQueued = false; }
    if (input.passQueued) {
      input.passQueued = false;
      if (g.ball.owner === me.id) passBall(g, me, aimX, aimY);
      else tackle(g, me);
    }
    if (input.tackleQueued) { input.tackleQueued = false; tackle(g, me); }
    // Charged shot: hold to build power, release to strike at the mouse aim.
    if (input.chargeHeld && g.ball.owner === me.id) {
      g.charging = true;
      g.charge = Math.min(1, g.charge + dt * 1.35);
    } else if (g.charging) {
      g.charging = false;
      if (g.ball.owner === me.id) shootBall(g, me, aimX, aimY, 0.25 + g.charge * 0.75);
      g.charge = 0;
    }
  } else {
    input.passQueued = false; input.tackleQueued = false; input.switchQueued = false;
    g.charging = false; if (g.state !== 'goal') g.charge = 0;
  }
  const before = g.state;
  update(g, dt, input);
  if (g.state !== before) announce();
}

announce();
requestAnimationFrame(frame);
