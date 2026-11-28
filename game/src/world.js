// World rules: turkey, farmer AI, hazards, pickups, scoring. No drawing here.
import { FARMER, HAZARD, LIVES, PICKUP, STEP, TOTAL_METERS, TOTAL_PX, TURKEY, VIEW, zoneAt } from './config.js';

export const EVENT_HIT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_CAUGHT = 4;
export const EVENT_ESCAPED = 8;
export const EVENT_SLIP = 16;
export const EVENT_NEAR_MISS = 32;

export const FARMER_PATROL = 'PATROL';
export const FARMER_CHASE = 'CHASE';
export const FARMER_SEARCH = 'SEARCH';
export const FARMER_SLIP = 'SLIP';

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(random) {
  const turkey = {
    x: 120, y: VIEW.groundY - TURKEY.height, vx: 0, vy: 0, width: TURKEY.width, height: TURKEY.height,
    onGround: true, sliding: 0, hidden: false, invulnerable: 0, boost: 0, facing: 1, runPhase: 0,
  };
  const farmer = {
    x: -420, y: VIEW.groundY - FARMER.height, width: FARMER.width, height: FARMER.height,
    state: FARMER_PATROL, dir: 1, stateTime: 0, lastSeenX: 120, patrolMin: -460, patrolMax: 420,
    walkPhase: 0, slipX: 0,
  };
  const knives = [];
  const flames = [];
  const pumpkins = [];
  const pickups = [];
  const gravy = []; // {x, y, w, age} shiny trail left while sliding
  const bales = []; // hay bales: {x, width} — hiding spots, respawn per zone
  const state = {
    turkey, farmer, knives, flames, pumpkins, pickups, gravy, bales,
    score: 0, lives: LIVES, distanceM: 0, elapsed: 0, knifeTimer: 1.6, flameTimer: 3,
    pumpkinTimer: 4, pickupTimer: 1.2, over: false, escaped: false, caught: false,
    nearMissCount: 0, zoneName: 'FARMYARD', message: '', messageTime: 0,
  };

  function seedDecor() {
    bales.length = 0;
    for (let m = 60; m < TOTAL_METERS; m += 150) {
      bales.push({ x: m * 4 + 40 + random() * 80, width: 86 });
    }
    pickups.length = 0;
    for (let i = 0; i < 26; i += 1) {
      const mx = 120 + random() * (TOTAL_PX - 400);
      const r = random();
      pickups.push({
        x: mx, y: VIEW.groundY - 34, kind: r < 0.78 ? 'corn' : r < 0.9 ? 'feather' : 'pie',
        taken: false, bob: random() * 6,
      });
    }
  }

  function reset() {
    turkey.x = 120; turkey.y = VIEW.groundY - TURKEY.height; turkey.vx = 0; turkey.vy = 0;
    turkey.onGround = true; turkey.sliding = 0; turkey.hidden = false; turkey.invulnerable = 0;
    turkey.boost = 0; turkey.facing = 1; turkey.runPhase = 0;
    farmer.x = -420; farmer.y = VIEW.groundY - FARMER.height; farmer.state = FARMER_PATROL;
    farmer.dir = 1; farmer.stateTime = 0; farmer.lastSeenX = 120; farmer.patrolMin = -460; farmer.patrolMax = 420;
    knives.length = 0; flames.length = 0; pumpkins.length = 0; gravy.length = 0;
    state.score = 0; state.lives = LIVES; state.distanceM = 0; state.elapsed = 0;
    state.knifeTimer = 1.6; state.flameTimer = 3; state.pumpkinTimer = 4; state.pickupTimer = 1.2;
    state.over = false; state.escaped = false; state.caught = false; state.nearMissCount = 0;
    state.zoneName = 'FARMYARD'; state.message = ''; state.messageTime = 0;
    seedDecor();
  }

  function hurt(events) {
    if (turkey.invulnerable > 0 || state.over) return events;
    state.lives -= 1;
    turkey.invulnerable = 1.2;
    turkey.vx = -140; // knockback
    turkey.x = Math.max(0, turkey.x - 46);
    state.message = state.lives > 0 ? 'OUCH!' : 'CAUGHT!';
    state.messageTime = 1.2;
    if (state.lives <= 0) {
      state.over = true; state.caught = true;
      return events | EVENT_HIT | EVENT_CAUGHT;
    }
    return events | EVENT_HIT;
  }

  function spawnKnife() {
    const ahead = turkey.x + 240 + random() * 360;
    const fallSpeed = HAZARD.knifeFallSpeed + random() * 120;
    knives.push({ x: ahead, y: -90, width: 34, height: 110, speed: fallSpeed, scored: false, stuck: 0 });
  }
  function spawnFlame() {
    const ahead = turkey.x + 260 + random() * 380;
    flames.push({ x: ahead, y: VIEW.groundY - 70, width: 46, height: 70, phase: 0, telegraph: HAZARD.flameTelegraph, burn: HAZARD.flameBurn, active: false });
  }
  function spawnPumpkin() {
    pumpkins.push({ x: turkey.x + 700 + random() * 200, y: VIEW.groundY - 44, width: 44, height: 44, speed: HAZARD.pumpkinSpeed + random() * 60 });
  }

  function nearBale() {
    for (const b of bales) if (Math.abs(turkey.x + turkey.width / 2 - (b.x + b.width / 2)) < 70) return b;
    return null;
  }

  // dir -1/0/1, jump true on fresh press edge handled by caller via jumpHeld+onGround, slide = down held
  function step(dt, dir, jump, slide, harmless) {
    let events = 0;
    if (state.over) return events;
    state.elapsed += dt;
    const zone = zoneAt(state.distanceM);
    state.zoneName = zone.name;

    // --- turkey movement ---
    const sliding = slide && turkey.onGround && dir !== 0 && turkey.sliding <= 0;
    if (slide && turkey.onGround && dir !== 0) {
      if (turkey.sliding <= 0) turkey.sliding = TURKEY.slideTime;
    }
    const speed = turkey.boost > 0 ? TURKEY.runSpeed * 1.35 : TURKEY.runSpeed;
    if (turkey.sliding > 0) {
      turkey.sliding -= dt;
      turkey.vx = TURKEY.slideSpeed * (dir !== 0 ? dir : turkey.facing);
      gravy.push({ x: turkey.x, y: VIEW.groundY - 4, w: 70, age: 0 });
      if (gravy.length > 40) gravy.shift();
    } else {
      turkey.vx = dir * speed;
      if (dir !== 0) turkey.facing = dir;
    }
    if (jump && turkey.onGround && !turkey.hidden) {
      turkey.vy = -TURKEY.jumpSpeed; turkey.onGround = false; turkey.hidden = false;
    }
    turkey.vy += TURKEY.gravity * dt;
    turkey.x += turkey.vx * dt;
    turkey.y += turkey.vy * dt;
    if (turkey.y >= VIEW.groundY - turkey.height) { turkey.y = VIEW.groundY - turkey.height; turkey.vy = 0; turkey.onGround = true; }
    if (turkey.x < 0) turkey.x = 0;
    turkey.runPhase += Math.abs(turkey.vx) * dt * 0.05;
    if (turkey.invulnerable > 0) turkey.invulnerable -= dt;
    if (turkey.boost > 0) turkey.boost -= dt;
    for (const g of gravy) g.age += dt;
    while (gravy.length && gravy[0].age > 6) gravy.shift();

    // hiding: down + still + near a hay bale
    const bale = nearBale();
    turkey.hidden = Boolean(slide && dir === 0 && turkey.onGround && bale && !harmless);
    if (turkey.hidden) turkey.vx = 0;

    // distance + score from running (not on the title backdrop)
    const prevM = state.distanceM;
    state.distanceM = Math.max(state.distanceM, (turkey.x - 120) / 4);
    if (!harmless) state.score += Math.max(0, Math.floor(state.distanceM - prevM)) * 2;
    if (state.distanceM >= 1200) {
      state.over = true; state.escaped = true;
      state.score += 500;
      return events | EVENT_ESCAPED;
    }

    // --- hazards spawn ---
    if (!harmless) {
      state.knifeTimer -= dt;
      if (state.knifeTimer <= 0) { spawnKnife(); state.knifeTimer = Math.max(1.1, HAZARD.knifeInterval - state.elapsed * 0.002); }
      if (zone.name === 'KITCHEN') {
        state.flameTimer -= dt;
        if (state.flameTimer <= 0) { spawnFlame(); state.flameTimer = 2.6 + random() * 1.4; }
      }
      if (zone.name === 'BARN') {
        state.pumpkinTimer -= dt;
        if (state.pumpkinTimer <= 0) { spawnPumpkin(); state.pumpkinTimer = 3.2 + random() * 1.6; }
      }
    }

    // --- knives fall ---
    for (const k of knives) {
      if (k.stuck > 0) { k.stuck -= dt; continue; }
      k.y += k.speed * dt;
      if (k.y > VIEW.groundY - 10) { k.y = VIEW.groundY - 10; k.stuck = 0.9; }
      if (!k.scored && !harmless && turkey.invulnerable <= 0) {
        const dx = Math.abs((k.x + k.width / 2) - (turkey.x + turkey.width / 2));
        const dy = Math.abs((k.y + k.height / 2) - (turkey.y + turkey.height / 2));
        if (dx < 30 && dy < 90 && !overlaps(turkey, k)) {
          // passed close by without touching: near miss (once per knife)
          if (k.y > turkey.y + turkey.height) { k.scored = true; state.score += PICKUP.nearMiss; state.nearMissCount += 1; state.message = 'CLOSE ONE! +50'; state.messageTime = 1; events |= EVENT_NEAR_MISS; }
        }
      }
      if (!harmless && overlaps(turkey, k) && turkey.invulnerable <= 0 && !turkey.hidden) {
        events = hurt(events); k.stuck = 0.9; k.y = VIEW.groundY - 10;
      }
    }
    while (knives.length && (knives[0].stuck <= -2 || knives[0].x < turkey.x - 900)) knives.shift();

    // --- oven flames ---
    for (const f of flames) {
      f.phase += dt;
      f.active = f.phase > f.telegraph && f.phase < f.telegraph + f.burn;
      if (f.active && !harmless && overlaps(turkey, f) && turkey.invulnerable <= 0 && !turkey.hidden) events = hurt(events);
    }
    while (flames.length && flames[0].phase > flames[0].telegraph + flames[0].burn + 1) flames.shift();

    // --- pumpkins roll left ---
    for (const p of pumpkins) {
      p.x -= p.speed * dt;
      if (!harmless && overlaps(turkey, p) && turkey.invulnerable <= 0 && !turkey.hidden) events = hurt(events);
    }
    while (pumpkins.length && pumpkins[0].x < turkey.x - 900) pumpkins.shift();

    // --- pickups (not on the title backdrop) ---
    for (const p of pickups) {
      if (p.taken || harmless) continue;
      if (overlaps(turkey, { x: p.x - 16, y: p.y - 16, width: 32, height: 32 })) {
        p.taken = true;
        if (p.kind === 'corn') state.score += PICKUP.cornScore;
        if (p.kind === 'feather') { state.score += PICKUP.featherScore; turkey.boost = PICKUP.featherBoost; state.message = 'GOLDEN FEATHER! +250 SPEED!'; state.messageTime = 1.4; }
        if (p.kind === 'pie') { state.lives = Math.min(3, state.lives + 1); state.score += 50; state.message = 'PIE! +1 LIFE'; state.messageTime = 1.4; }
        if (p.kind === 'corn') { state.message = 'CORN! +100'; state.messageTime = 0.8; }
        events |= EVENT_PICKUP;
      }
    }

    // --- farmer AI ---
    const f = farmer;
    f.stateTime += dt;
    f.walkPhase += dt * 6;
    const dist = turkey.x - f.x; // positive: turkey ahead
    const seen = !turkey.hidden && Math.abs(dist) < FARMER.sightRange && !harmless;
    const onGravy = gravy.some((g) => Math.abs(f.x + f.width / 2 - (g.x + g.w / 2)) < 46 && g.age < 6);
    if (f.state !== FARMER_SLIP && onGravy && f.onGround !== false) {
      f.state = FARMER_SLIP; f.stateTime = 0; f.slipX = f.x;
      state.message = 'SLIP!'; state.messageTime = 1.2; events |= EVENT_SLIP;
    }
    if (f.state === FARMER_SLIP) {
      if (f.stateTime >= FARMER.slipTime) { f.state = FARMER_PATROL; f.stateTime = 0; f.patrolMin = Math.max(0, f.x - 200); f.patrolMax = f.x + 200; }
    } else if (seen) {
      f.state = FARMER_CHASE; f.stateTime = 0; f.lastSeenX = turkey.x;
      f.x += Math.sign(dist) * FARMER.chaseSpeed * dt;
    } else if (f.state === FARMER_CHASE) {
      // lost sight: keep chasing to last seen point for loseTime, then SEARCH
      f.x += Math.sign(f.lastSeenX - f.x || 1) * FARMER.chaseSpeed * dt;
      if (Math.abs(f.lastSeenX - f.x) < 12) {
        if (f.stateTime >= FARMER.loseTime) { f.state = FARMER_SEARCH; f.stateTime = 0; }
      }
    } else if (f.state === FARMER_SEARCH) {
      if (f.stateTime < FARMER.searchTime) {
        f.dir = Math.sin(f.stateTime * 4) > 0 ? 1 : -1; // looks around
      } else { f.state = FARMER_PATROL; f.stateTime = 0; f.patrolMin = Math.max(0, f.x - 200); f.patrolMax = f.x + 200; }
    } else {
      // PATROL: walk back and forth
      f.x += f.dir * FARMER.patrolSpeed * dt;
      if (f.x < f.patrolMin) { f.x = f.patrolMin; f.dir = 1; }
      if (f.x > f.patrolMax) { f.x = f.patrolMax; f.dir = -1; }
      // patrol drifts toward the turkey's trail so he eventually closes in
      if (turkey.x > f.patrolMax) { f.patrolMin += 120 * dt; f.patrolMax += 120 * dt; }
    }
    if (f.x < -600) f.x = -600;

    // caught?
    if (!harmless && !state.over && Math.abs(dist) < FARMER.catchRange && turkey.onGround && !turkey.hidden && turkey.invulnerable <= 0) {
      state.over = true; state.caught = true;
      return events | EVENT_CAUGHT;
    }
    if (state.messageTime > 0) state.messageTime -= dt;
    return events;
  }

  reset();
  return { state, reset, step, nearBale };
}
