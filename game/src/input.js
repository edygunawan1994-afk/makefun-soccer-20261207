// Floodlight Final — keyboard and mouse. WASD/arrows move, Shift sprints,
// the mouse aims, left-click passes, holding right-click (or K) charges a
// shot, E tackles, Q switches player, P pauses, M mutes, R restarts.
export function createInput(canvas, view, handlers) {
  const keys = new Set();
  const input = {
    mx: 0, my: 0, sprint: false,
    mouseX: view.w / 2, mouseY: view.h / 2, mouseIn: false,
    passQueued: false, tackleQueued: false, switchQueued: false,
    chargeHeld: false,
  };

  function refreshAxes() {
    input.mx = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
    input.my = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
    input.sprint = keys.has('shift');
  }
  function toView(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * view.w,
      y: ((e.clientY - rect.top) / rect.height) * view.h,
    };
  }

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'tab'].includes(k)) e.preventDefault();
    if (e.repeat) return;
    keys.add(k === ' ' ? 'space' : k);
    refreshAxes();
    if (k === 'j' || k === ' ') input.passQueued = true;
    if (k === 'e' || k === 'l') input.tackleQueued = true;
    if (k === 'q' || k === 'tab') input.switchQueued = true;
    if (k === 'k') input.chargeHeld = true;
    if (k === 'p' || k === 'escape') handlers.onPause();
    if (k === 'm') handlers.onMute();
    if (k === 'r') handlers.onRestart();
    if (k === 'enter') handlers.onConfirm();
    handlers.onAnyKey();
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    keys.delete(k === ' ' ? 'space' : k);
    if (k === 'k') input.chargeHeld = false;
    refreshAxes();
  });
  window.addEventListener('blur', () => { keys.clear(); input.chargeHeld = false; refreshAxes(); });

  canvas.addEventListener('mousemove', (e) => {
    const p = toView(e); input.mouseX = p.x; input.mouseY = p.y; input.mouseIn = true;
  });
  canvas.addEventListener('mouseleave', () => { input.mouseIn = false; input.chargeHeld = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('mousedown', (e) => {
    const p = toView(e); input.mouseX = p.x; input.mouseY = p.y; input.mouseIn = true;
    handlers.onAnyKey();
    if (handlers.onClick(p.x, p.y)) return; // a menu button took it
    if (e.button === 0) input.passQueued = true;
    if (e.button === 2) input.chargeHeld = true;
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 2) input.chargeHeld = false;
  });
  return input;
}
