// Aurora Derby — keyboard and mouse input, resolved into per-tick intents.
export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const input = {
    mx: 0, my: 0, sprint: false,
    pass: false, through: false, tackle: false, switchPlayer: false,
    shootHeld: false, shootReleased: false,
    aimX: null, aimY: null, mouseDown: false,
    anyKey: false,
  };
  let shootWasHeld = false;

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (!keys.has(k)) pressed.add(k);
    keys.add(k);
    input.anyKey = true;
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());

  function canvasPoint(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  }
  canvas.addEventListener('mousemove', (e) => {
    const p = canvasPoint(e);
    input.aimX = p.x; input.aimY = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = canvasPoint(e);
    input.aimX = p.x; input.aimY = p.y;
    input.anyKey = true;
    if (e.button === 0) { pressed.add('mouse-pass'); input.mouseDown = true; }
    if (e.button === 2) pressed.add('mouse-shoot');
  });
  window.addEventListener('mouseup', (e) => { if (e.button === 0) input.mouseDown = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // Called once per frame: folds held keys and one-frame presses together.
  input.poll = () => {
    const left = keys.has('a') || keys.has('arrowleft');
    const right = keys.has('d') || keys.has('arrowright');
    const up = keys.has('w') || keys.has('arrowup');
    const down = keys.has('s') || keys.has('arrowdown');
    input.mx = (right ? 1 : 0) - (left ? 1 : 0);
    input.my = (down ? 1 : 0) - (up ? 1 : 0);
    input.sprint = keys.has('shift');
    input.pass = pressed.has('j') || pressed.has('z') || pressed.has('mouse-pass');
    input.through = pressed.has('l') || pressed.has('c');
    input.tackle = pressed.has('j') || pressed.has('z') || pressed.has('mouse-pass') || pressed.has('k') || pressed.has('x');
    input.switchPlayer = pressed.has('q') || pressed.has('tab');
    const shootHeld = keys.has('k') || keys.has('x') || keys.has(' ') || pressed.has('mouse-shoot');
    input.shootHeld = shootHeld;
    input.shootReleased = shootWasHeld && !shootHeld;
    shootWasHeld = shootHeld;
    input.pausePressed = pressed.has('p') || pressed.has('escape');
    input.mutePressed = pressed.has('m');
    input.confirmPressed = pressed.has('enter') || pressed.has(' ') || pressed.has('mouse-pass');
    pressed.clear();
    return input;
  };
  return input;
}
