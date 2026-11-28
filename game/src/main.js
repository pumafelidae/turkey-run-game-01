// Boot + fixed 1/60 loop + screens + shot hook + autoplay test bot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { EVENT_CAUGHT, EVENT_ESCAPED, EVENT_HIT, EVENT_NEAR_MISS, EVENT_PICKUP, EVENT_SLIP, createWorld } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { BUTTONS, SCREEN_CAUGHT, SCREEN_ESCAPED, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, createRenderer } from './render.js';
import { autopilot, stageShot } from './shots.js';
import { createAudio } from './audio.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const autoplay = params.get('autoplay') === '1';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
const input = createInput(canvas);

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { return 0; }
}
function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, String(value)); } catch { /* storage off: best lasts this visit */ }
}

function exposeDebug(screen) {
  const s = world.state;
  window.__turkey = {
    screen, score: s.score, distanceLeft: Math.max(0, Math.ceil(1200 - s.distanceM)),
    lives: s.lives, farmerState: s.farmer.state, turkeyX: Math.round(s.turkey.x),
    zone: s.zoneName, distanceM: Math.floor(s.distanceM),
  };
}

if (shot) {
  const scene = stageShot(shot, world);
  let painted = 0;
  const paint = () => {
    renderer.draw(world.state, scene.screen, scene.best, false);
    exposeDebug(scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  };
  requestAnimationFrame(paint);
} else {
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let jumpEdge = false;
  let prevJump = false;

  function announce(msg) { status.textContent = msg; }
  function startGame() {
    world.reset(); accumulator = 0; screen = SCREEN_PLAY;
    audio.unlock(); audio.gobble();
    announce(`Playing. ${3} lives. Run 1200 metres to the forest!`);
  }
  function endGame(escaped) {
    screen = escaped ? SCREEN_ESCAPED : SCREEN_CAUGHT;
    const d = Math.floor(world.state.distanceM);
    if (d > best) { best = d; saveBest(best); }
    if (escaped) { audio.escaped(); announce(`Escaped! Score ${world.state.score}.`); }
    else { audio.caught(); announce(`Caught. Score ${world.state.score}. Best distance ${best} metres.`); }
  }
  function inButton(click, b) {
    return click && click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h;
  }
  function handleActions() {
    const actions = input.takeActions();
    const click = input.takeClick();
    if (actions & ACTION_MUTE) { const m = audio.toggleMute(); announce(m ? 'Muted.' : 'Sound on.'); }
    if (click && inButton(click, BUTTONS.mute)) { const m = audio.toggleMute(); announce(m ? 'Muted.' : 'Sound on.'); }
    if (screen === SCREEN_TITLE || screen === SCREEN_CAUGHT || screen === SCREEN_ESCAPED) {
      if ((actions & ACTION_CONFIRM) || (click && inButton(click, screen === SCREEN_TITLE ? BUTTONS.start : BUTTONS.again))) startGame();
    } else if (screen === SCREEN_PLAY) {
      if (actions & ACTION_PAUSE) { screen = SCREEN_PAUSED; announce('Paused.'); }
    } else if (screen === SCREEN_PAUSED) {
      if ((actions & ACTION_PAUSE) || (actions & ACTION_CONFIRM) || (click && inButton(click, BUTTONS.start))) { screen = SCREEN_PLAY; announce('Playing.'); }
    }
    if (input.anyKey()) audio.unlock();
  }
  function step() {
    if (screen === SCREEN_TITLE) { world.step(STEP, 0, false, false, true); return; }
    let dir = input.direction(), jump = false, slide = input.downHeld();
    const jumpHeld = input.jumpHeld();
    jumpEdge = jumpHeld && !prevJump; prevJump = jumpHeld;
    if (autoplay) { const a = autopilot(world.state); dir = a.dir; jump = a.jump; slide = a.slide; }
    else jump = jumpEdge;
    const events = world.step(STEP, dir, jump, slide, false);
    if (events & EVENT_HIT) audio.hurt();
    if (events & EVENT_PICKUP) audio.pickup();
    if (events & EVENT_SLIP) audio.slip();
    if (events & EVENT_NEAR_MISS) audio.pickup();
    if (events & EVENT_CAUGHT) endGame(false);
    else if (events & EVENT_ESCAPED) endGame(true);
  }
  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) { step(); accumulator -= STEP; }
    } else accumulator = 0;
    renderer.draw(world.state, screen, best, audio.muted);
    exposeDebug(screen);
  }
  if (autoplay) startGame();
  requestAnimationFrame(frame);
}
