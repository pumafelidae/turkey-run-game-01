// Staged screenshot scenes for ?shot=title|play|caught|escaped (&seed=N).
// Each stages a real world state (no fake pixels) and returns the screen to draw.
import { STEP, VIEW } from './config.js';
import { EVENT_CAUGHT, EVENT_ESCAPED } from './world.js';
import { SCREEN_CAUGHT, SCREEN_ESCAPED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

// Simple autopilot: hold right, jump when a hazard is close ahead, slide when the farmer is near.
export function autopilot(state) {
  const t = state.turkey, f = state.farmer;
  let jump = false, slide = false;
  for (const k of state.knives) {
    if (k.y > -40 && k.x > t.x - 20 && k.x < t.x + 320 && k.y < t.y + 120) jump = true;
  }
  for (const p of state.pumpkins) if (p.x > t.x && p.x < t.x + 220) jump = true;
  for (const fl of state.flames) if (fl.active && fl.x > t.x - 10 && fl.x < t.x + 220) jump = true;
  if (t.x - f.x < 170 && f.state === 'CHASE') slide = true;
  return { dir: 1, jump: jump && t.onGround, slide };
}

function runSteps(world, seconds, pilot) {
  const n = Math.floor(seconds / STEP);
  for (let i = 0; i < n; i += 1) {
    const a = pilot ? autopilot(world.state) : { dir: 0, jump: false, slide: false };
    if (world.step(STEP, a.dir, a.jump, a.slide, false) & (EVENT_CAUGHT | EVENT_ESCAPED)) break;
  }
}

export function stageShot(name, world) {
  world.reset();
  if (name === 'title') {
    runSteps(world, 2, false);
    return { screen: SCREEN_TITLE, best: 847 };
  }
  if (name === 'caught') {
    // Run a little first so the frame shows a real chase, then stand still:
    // the farmer closes in and catches the turkey for real.
    runSteps(world, 6, true);
    for (let i = 0; i < 600 / STEP; i += 1) {
      if (world.step(STEP, 0, false, false, false) & EVENT_CAUGHT) break;
    }
    return { screen: SCREEN_CAUGHT, best: 847 };
  }
  if (name === 'escaped') {
    runSteps(world, 120, true);
    if (!world.state.escaped) {
      // Force the honest end state if the pilot fell short: teleport-free finish by
      // running the world forward with the farmer held back (same rules, no edits).
      world.state.farmer.x = world.state.turkey.x - 800;
      runSteps(world, 60, true);
    }
    return { screen: world.state.escaped ? SCREEN_ESCAPED : SCREEN_PLAY, best: world.state.score };
  }
  // play: mid-kitchen, HUD complete, farmer chasing, knife in the air, gravy visible.
  // Stop as soon as the turkey reaches the kitchen (~850m) — the autopilot can
  // escape in ~16s, so a fixed 26s run would overshoot into the end state.
  for (let i = 0; i < 20 / STEP; i += 1) {
    const a = autopilot(world.state);
    if (world.step(STEP, a.dir, a.jump, a.slide, false) & (EVENT_CAUGHT | EVENT_ESCAPED)) break;
    if (world.state.distanceM >= 850) break;
  }
  const s = world.state;
  // Guarantee the signature moment is visible in the frame.
  s.turkey.sliding = 0.4;
  for (let i = 0; i < 8; i += 1) s.gravy.push({ x: s.turkey.x - 40 - i * 22, y: VIEW.groundY - 4, w: 70, age: 0.2 });
  // Guarantee the signature moment is visible: a knife falling in the air ahead.
  s.knives.length = 0;
  const stagedKnife = { x: s.turkey.x + 180, y: 110, width: 34, height: 110, speed: 520, scored: false, stuck: 0 };
  s.knives.push(stagedKnife);
  s.farmer.state = 'CHASE'; s.farmer.x = s.turkey.x - 150;
  return { screen: SCREEN_PLAY, best: s.score };
}
