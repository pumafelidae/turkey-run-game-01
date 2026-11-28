// All drawing: turkey, farmer, scenery per zone, HUD, screens. Canvas 2D only.
import { TOTAL_METERS, VIEW, zoneAt } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_CAUGHT = 'caught';
export const SCREEN_ESCAPED = 'escaped';

// Button rects (logical coords) shared with main.js click handling.
export const BUTTONS = {
  start: { x: 490, y: 330, w: 300, h: 64 },
  again: { x: 490, y: 350, w: 300, h: 64 },
  mute: { x: 1180, y: 12, w: 88, h: 34 },
};

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW.width; canvas.height = VIEW.height;
  let scale = 1, ox = 0, oy = 0;
  function fit() {
    const s = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
    scale = s; ox = (window.innerWidth - VIEW.width * s) / 2; oy = (window.innerHeight - VIEW.height * s) / 2;
    canvas.style.width = `${VIEW.width * s}px`; canvas.style.height = `${VIEW.height * s}px`;
    canvas.style.left = `${ox}px`; canvas.style.top = `${oy}px`; canvas.style.position = 'absolute';
  }
  window.addEventListener('resize', fit); fit();

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function text(str, x, y, size, color, align, bold) {
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 0; ctx.shadowOffsetX = 3; ctx.shadowOffsetY = 3;
    ctx.fillStyle = color; ctx.font = `${bold ? 'bold ' : ''}${size}px Trebuchet MS, Verdana, sans-serif`;
    ctx.textAlign = align || 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillText(str, x, y);
    ctx.restore(); } // plain-text shadow done
  // Big display titles: thick white rim plus a hard dark drop shadow.
  function titleText(str, x, y, size, color, align, bold) {
    ctx.save(); ctx.font = `${bold ? 'bold ' : ''}${size}px Trebuchet MS, Verdana, sans-serif`;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round'; ctx.lineWidth = 8;
    ctx.strokeStyle = '#fff';
    ctx.shadowColor = 'rgba(0,0,0,0.95)'; ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 4; ctx.shadowOffsetY = 5;
    ctx.strokeText(str, x, y); ctx.fillStyle = color; ctx.fillText(str, x, y);
    ctx.restore(); } // titleText
  // Dark translucent rounded backing for one line of text.
  function chip(cx, y, w, h, alpha) {
    const shade = alpha ?? 0.62;
    ctx.save(); ctx.fillStyle = `rgba(15,10,5,${shade})`;
    rr(cx - w / 2, y - h / 2, w, h, h / 2);
    ctx.fill();
    ctx.restore(); } // chip
  function heart(x, y, s, filled) {
    ctx.fillStyle = filled ? '#e63946' : '#5b4a3a';
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.35);
    ctx.bezierCurveTo(x - s, y - s * 0.4, x - s * 0.35, y - s, x, y - s * 0.25);
    ctx.bezierCurveTo(x + s * 0.35, y - s, x + s, y - s * 0.4, x, y + s * 0.35);
    ctx.fill();
  }

  // --- the turkey: brown body, red wattle, fan tail, beak, legs ---
  function drawTurkey(t, hidden) {
    if (hidden) return; // tucked inside the hay bale
    const x = t.x, y = t.y, w = t.width, h = t.height;
    const blink = t.invulnerable > 0 && Math.floor(t.invulnerable * 12) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.35;
    const legSwing = t.onGround ? Math.sin(t.runPhase) * 8 : 4;
    ctx.save();
    ctx.translate(x + w / 2, y + h);
    if (t.facing < 0) ctx.scale(-1, 1);
    // fan tail
    ctx.fillStyle = '#7a4a21';
    for (let i = -2; i <= 2; i += 1) {
      ctx.save(); ctx.rotate(i * 0.32);
      ctx.beginPath(); ctx.ellipse(-16, -34, 7, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    ctx.fillStyle = '#a8642c';
    for (let i = -2; i <= 2; i += 1) {
      ctx.save(); ctx.rotate(i * 0.32);
      ctx.beginPath(); ctx.ellipse(-16, -32, 4, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    // legs
    ctx.strokeStyle = '#e8a13c'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-6, -8); ctx.lineTo(-6 + legSwing, 0); ctx.moveTo(6, -8); ctx.lineTo(6 - legSwing, 0); ctx.stroke();
    // body
    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath(); ctx.ellipse(0, -26, 26, 24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#a06a35';
    ctx.beginPath(); ctx.ellipse(2, -22, 18, 16, 0, 0, Math.PI * 2); ctx.fill();
    // wing
    ctx.fillStyle = '#6e451f';
    ctx.beginPath(); ctx.ellipse(-4, -26, 14, 10, -0.4, 0, Math.PI * 2); ctx.fill();
    // neck + head
    ctx.fillStyle = '#8b5a2b'; ctx.fillRect(14, -52, 10, 26);
    ctx.fillStyle = '#c98a4b';
    ctx.beginPath(); ctx.arc(19, -56, 11, 0, Math.PI * 2); ctx.fill();
    // wattle (red) + beak
    ctx.fillStyle = '#d62828';
    ctx.beginPath(); ctx.ellipse(24, -48, 4, 8, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f4a71d';
    ctx.beginPath(); ctx.moveTo(28, -58); ctx.lineTo(40, -54); ctx.lineTo(28, -50); ctx.closePath(); ctx.fill();
    // eye
    ctx.fillStyle = '#1d1d1d'; ctx.beginPath(); ctx.arc(22, -59, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;
    if (t.sliding > 0) {
      text('SLIDE!', x + w / 2, y - 14, 16, '#fff', 'center', true);
    }
  }

  // --- the farmer: overalls, straw hat, pitchfork ---
  function drawFarmer(f) {
    const x = f.x, y = f.y;
    ctx.save();
    ctx.translate(x + f.width / 2, y + f.height);
    const slipping = f.state === 'SLIP';
    if (slipping) ctx.rotate(-0.5);
    const step = Math.sin(f.walkPhase) * 6;
    // legs (overalls)
    ctx.strokeStyle = '#2f5d8a'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-6, -44); ctx.lineTo(-6 + step, 0); ctx.moveTo(6, -44); ctx.lineTo(6 - step, 0); ctx.stroke();
    // shirt + overalls body
    ctx.fillStyle = '#c94f3d'; ctx.fillRect(-16, -78, 32, 36);
    ctx.fillStyle = '#2f5d8a'; ctx.fillRect(-14, -66, 28, 24);
    // head + straw hat
    ctx.fillStyle = '#e8b98a'; ctx.beginPath(); ctx.arc(0, -86, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e9c46a';
    ctx.beginPath(); ctx.ellipse(0, -94, 24, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(-11, -106, 22, 12);
    // eyes (angry when chasing)
    ctx.fillStyle = '#1d1d1d';
    ctx.beginPath(); ctx.arc(-4, -88, 1.8, 0, Math.PI * 2); ctx.arc(5, -88, 1.8, 0, Math.PI * 2); ctx.fill();
    // pitchfork
    ctx.strokeStyle = '#8a6b3d'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(20, -80); ctx.lineTo(30, 0); ctx.stroke();
    ctx.strokeStyle = '#c0c0c0'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(20, -80); ctx.lineTo(14, -96); ctx.moveTo(20, -80); ctx.lineTo(20, -98); ctx.moveTo(20, -80); ctx.lineTo(26, -96); ctx.stroke();
    ctx.restore();
    if (slipping) {
      text('SLIP!', x + f.width / 2, y - 18, 20, '#ffd60a', 'center', true);
      text('✦ ✦', x + f.width / 2, y - 38, 16, '#ffd60a', 'center', true);
    } else if (f.state === 'CHASE') {
      text('!', x + f.width / 2, y - 14, 26, '#ff2e2e', 'center', true);
    } else if (f.state === 'SEARCH') {
      text('?', x + f.width / 2, y - 14, 22, '#fff', 'center', true);
    }
  }

  function drawScenery(state, camX) {
    const zone = zoneAt(state.distanceM);
    // sky
    ctx.fillStyle = zone.sky; ctx.fillRect(0, 0, VIEW.width, VIEW.groundY);
    // sun / moon + clouds
    ctx.fillStyle = zone.name === 'BARN' ? '#f4e3c2' : '#ffd93b';
    ctx.beginPath(); ctx.arc(1120, 70, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 3; i += 1) {
      const cx = ((i * 430 - camX * 0.2) % 1400 + 1400) % 1400 - 60;
      ctx.beginPath(); ctx.ellipse(cx, 60 + i * 36, 52, 16, 0, 0, Math.PI * 2); ctx.fill();
    }
    // distant silhouettes per zone
    if (zone.name === 'FARMYARD') {
      ctx.fillStyle = '#a33b2e';
      ctx.fillRect(700 - ((camX * 0.4) % 1400), 260, 150, 140);
      ctx.beginPath(); ctx.moveTo(690 - ((camX * 0.4) % 1400), 260); ctx.lineTo(775 - ((camX * 0.4) % 1400), 200); ctx.lineTo(860 - ((camX * 0.4) % 1400), 260); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#6b4a1f';
      for (let i = 0; i < 8; i += 1) {
        const fx = ((i * 190 - camX * 0.6) % 1400 + 1400) % 1400 - 40;
        ctx.fillRect(fx, 330, 6, 70); ctx.fillRect(fx - 14, 350, 34, 5); ctx.fillRect(fx - 14, 372, 34, 5);
      }
    } else if (zone.name === 'BARN') {
      ctx.fillStyle = '#3a2418';
      ctx.fillRect(0, 120, VIEW.width, 280);
      ctx.fillStyle = '#2c1a10';
      for (let i = 0; i < 6; i += 1) ctx.fillRect(i * 220 - ((camX * 0.3) % 220), 120, 10, 280);
      ctx.fillStyle = '#ffb703';
      for (let i = 0; i < 3; i += 1) {
        const lx = 200 + i * 420 - ((camX * 0.5) % 420);
        ctx.beginPath(); ctx.arc(lx, 180, 10, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,183,3,0.18)'; ctx.beginPath(); ctx.arc(lx, 180, 60, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffb703';
      }
    } else {
      // KITCHEN: checker floor wall, hanging pots, oven glow
      ctx.fillStyle = '#f2e8d5'; ctx.fillRect(0, 0, VIEW.width, VIEW.groundY);
      ctx.fillStyle = '#e0d3b8';
      for (let r = 0; r < 4; r += 1) for (let c = 0; c < 16; c += 1) if ((r + c) % 2 === 0) ctx.fillRect(c * 80 - ((camX * 0.3) % 80), r * 60 + 40, 80, 60);
      ctx.fillStyle = '#7d7466';
      for (let i = 0; i < 4; i += 1) {
        const px = 180 + i * 300 - ((camX * 0.4) % 300);
        ctx.beginPath(); ctx.arc(px, 90, 26, 0, Math.PI); ctx.fill();
        ctx.fillRect(px - 2, 30, 4, 34);
      }
      ctx.fillStyle = '#4a4a4a'; ctx.fillRect(60, 250, 130, 150);
      ctx.fillStyle = '#ff7b00'; ctx.fillRect(80, 330, 90, 40);
    }
    // ground
    ctx.fillStyle = zone.ground; ctx.fillRect(0, VIEW.groundY, VIEW.width, VIEW.height - VIEW.groundY);
    ctx.fillStyle = zone.grass; ctx.fillRect(0, VIEW.groundY, VIEW.width, 10);
    if (zone.name === 'KITCHEN') {
      ctx.fillStyle = '#8d7a5f';
      for (let x = -((camX) % 80); x < VIEW.width; x += 80) ctx.fillRect(x, VIEW.groundY, 3, 80);
    }
  }

  function drawWorld(state) {
    const camX = Math.max(0, state.turkey.x - 300);
    drawScenery(state, camX);
    ctx.save(); ctx.translate(-camX, 0);
    // hay bales
    for (const b of state.bales) {
      if (b.x < camX - 120 || b.x > camX + 1400) continue;
      ctx.fillStyle = '#d9a441';
      rr(b.x, VIEW.groundY - 52, b.width, 52, 10); ctx.fill();
      ctx.strokeStyle = '#a67c2e'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(b.x + 10, VIEW.groundY - 40); ctx.lineTo(b.x + b.width - 10, VIEW.groundY - 40); ctx.moveTo(b.x + 10, VIEW.groundY - 22); ctx.lineTo(b.x + b.width - 10, VIEW.groundY - 22); ctx.stroke();
      if (state.turkey.hidden) text('HIDDEN', b.x + b.width / 2, VIEW.groundY - 62, 16, '#fff', 'center', true);
    }
    // gravy trail (shiny)
    for (const g of state.gravy) {
      ctx.fillStyle = `rgba(122, 74, 20, ${Math.max(0, 0.85 - g.age * 0.12)})`;
      rr(g.x, g.y - 8, g.w, 12, 6); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      rr(g.x + 8, g.y - 6, g.w * 0.5, 4, 2); ctx.fill();
    }
    // pickups
    for (const p of state.pickups) {
      if (p.taken || p.x < camX - 60 || p.x > camX + 1340) continue;
      const bob = Math.sin((state.elapsed * 2 + p.bob)) * 3;
      if (p.kind === 'corn') {
        ctx.fillStyle = '#f4c542'; rr(p.x - 8, p.y - 26 + bob, 16, 26, 7); ctx.fill();
        ctx.fillStyle = '#2f9e44'; ctx.beginPath(); ctx.moveTo(p.x - 8, p.y - 26 + bob); ctx.lineTo(p.x - 18, p.y - 36 + bob); ctx.lineTo(p.x, p.y - 28 + bob); ctx.closePath(); ctx.fill();
      } else if (p.kind === 'feather') {
        ctx.fillStyle = '#ffd60a';
        ctx.beginPath(); ctx.ellipse(p.x, p.y - 16 + bob, 8, 20, 0.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(p.x - 2, p.y - 20 + bob, 3, 10, 0.5, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = '#d64550'; ctx.beginPath(); ctx.arc(p.x, p.y - 14 + bob, 13, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f2e8d5'; ctx.beginPath(); ctx.arc(p.x, p.y - 14 + bob, 8, 0, Math.PI * 2); ctx.fill();
      }
    }
    // knives (with telegraph shadow on the ground)
    for (const k of state.knives) {
      if (k.y < 0) {
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        ctx.ellipse(k.x + k.width / 2, VIEW.groundY + 4, 26, 6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffd60a'; ctx.beginPath(); ctx.moveTo(k.x + 4, VIEW.groundY - 4); ctx.lineTo(k.x + 22, VIEW.groundY - 4); ctx.lineTo(k.x + 13, VIEW.groundY + 6); ctx.closePath(); ctx.fill();
      }
      // Carving knife, drawn big and bright so it reads instantly: silver edge, dark grip, white sparkle.
      const kW = k.width, kH = k.height, kX = k.x, kY = k.y;
      const edge = kH - 26; // blade length; the rest is the grip
      // near-black silhouette behind the knife so it stands out on any ground
      ctx.fillStyle = '#1a1a1a'; ctx.beginPath(); ctx.moveTo(kX + 2, kY - 3); ctx.lineTo(kX + kW - 2, kY - 3); ctx.lineTo(kX + kW * 0.5 + 3, kY + edge + 3); ctx.closePath(); ctx.fill();
      ctx.fillRect(kX + 4, kY + edge - 3, kW - 8, 32);
      // the blade itself: bright silver, pointed tip
      ctx.fillStyle = '#E8E8E8'; ctx.beginPath(); ctx.moveTo(kX + 5, kY); ctx.lineTo(kX + kW - 5, kY); ctx.lineTo(kX + kW * 0.5, kY + edge); ctx.closePath(); ctx.fill();
      // pale stripe running down the blade
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(kX + kW * 0.5 - 6, kY + 4); ctx.lineTo(kX + kW * 0.5 - 1, kY + 4); ctx.lineTo(kX + kW * 0.5 - 2, kY + edge - 8); ctx.closePath(); ctx.fill();
      // dark grip with brass rivets
      ctx.fillStyle = '#3a2317'; ctx.fillRect(kX + 7, kY + edge, kW - 14, 26);
      ctx.fillStyle = '#c9a227'; ctx.beginPath(); ctx.arc(kX + kW * 0.5, kY + edge + 8, 2.5, 0, Math.PI * 2); ctx.arc(kX + kW * 0.5, kY + edge + 18, 2.5, 0, Math.PI * 2); ctx.fill();
      // sparkle star on the blade
      const sparkX = kX + kW * 0.72, sparkY = kY + edge * 0.3, sparkR = 9;
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(sparkX, sparkY - sparkR); ctx.lineTo(sparkX + 2.5, sparkY - 2.5); ctx.lineTo(sparkX + sparkR, sparkY); ctx.lineTo(sparkX + 2.5, sparkY + 2.5); ctx.lineTo(sparkX, sparkY + sparkR); ctx.lineTo(sparkX - 2.5, sparkY + 2.5); ctx.lineTo(sparkX - sparkR, sparkY); ctx.lineTo(sparkX - 2.5, sparkY - 2.5); ctx.closePath(); ctx.fill();
    }
    // oven flames
    for (const f of state.flames) {
      if (f.phase < f.telegraph) {
        ctx.fillStyle = 'rgba(255,123,0,0.45)';
        ctx.beginPath(); ctx.ellipse(f.x + f.width / 2, VIEW.groundY - 6, 30, 8, 0, 0, Math.PI * 2); ctx.fill();
      } else if (f.active) {
        ctx.fillStyle = '#ff7b00';
        ctx.beginPath(); ctx.moveTo(f.x, VIEW.groundY); ctx.quadraticCurveTo(f.x + 10, VIEW.groundY - 90, f.x + 23, VIEW.groundY - 55); ctx.quadraticCurveTo(f.x + 36, VIEW.groundY - 90, f.x + 46, VIEW.groundY); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffd60a';
        ctx.beginPath(); ctx.moveTo(f.x + 12, VIEW.groundY); ctx.quadraticCurveTo(f.x + 18, VIEW.groundY - 50, f.x + 23, VIEW.groundY - 30); ctx.quadraticCurveTo(f.x + 28, VIEW.groundY - 50, f.x + 34, VIEW.groundY); ctx.closePath(); ctx.fill();
      }
    }
    // pumpkins
    for (const p of state.pumpkins) {
      ctx.fillStyle = '#e67e22'; ctx.beginPath(); ctx.arc(p.x + 22, p.y + 22, 22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c85f10'; ctx.beginPath(); ctx.ellipse(p.x + 22, p.y + 22, 4, 18, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2f9e44'; ctx.fillRect(p.x + 19, p.y - 4, 6, 10);
    }
    drawFarmer(state.farmer);
    drawTurkey(state.turkey, state.turkey.hidden);
    ctx.restore();
    // floating message
    if (state.messageTime > 0 && state.message) {
      if (state.message === 'OUCH!') { titleText(state.message, VIEW.width / 2, 110, 34, '#ff1e1e', 'center', true); }
      else { text(state.message, VIEW.width / 2, 110, 30, '#ffd60a', 'center', true); }
    }
    // forest gate at the end (world-space, drawn when near)
    if (state.distanceM > 1120) {
      const gateX = TOTAL_METERS * 4 - camX;
      ctx.fillStyle = '#2d6a2e'; ctx.fillRect(gateX - 20, 180, 120, 220);
      text('🌲 FOREST GATE 🌲', gateX + 40, 170, 20, '#fff', 'center', true);
    }
  }

  function drawHUD(state, muted) {
    ctx.fillStyle = 'rgba(20,14,8,0.72)'; ctx.fillRect(0, 0, VIEW.width, 52);
    text(`SCORE ${state.score}`, 16, 34, 24, '#fff', 'left', true);
    const left = Math.max(0, Math.ceil(TOTAL_METERS - state.distanceM));
    text(`DISTANCE ${left}m to freedom`, 300, 34, 24, '#ffd60a', 'left', true);
    for (let i = 0; i < 3; i += 1) heart(640 + i * 34, 30, 13, i < state.lives);
    text(`${state.zoneName}`, 750, 34, 20, '#fff', 'left', true);
    // farmer distance meter
    const gap = Math.max(0, Math.round((state.turkey.x - state.farmer.x) / 4));
    text(`FARMER ${gap}m`, 980, 34, 20, state.farmer.state === 'CHASE' ? '#ff5a5a' : '#fff', 'left', true);
    if (state.farmer.state === 'CHASE') text('!', 1135, 34, 26, '#ff2e2e', 'left', true);
    const m = BUTTONS.mute;
    ctx.fillStyle = 'rgba(255,255,255,0.2)'; rr(m.x, m.y, m.w, m.h, 6); ctx.fill();
    text(muted ? 'MUTED' : 'SOUND', m.x + m.w / 2, m.y + 23, 16, '#fff', 'center', true);
    // progress bar
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(16, 56, 300, 8);
    ctx.fillStyle = '#7fae4e'; ctx.fillRect(16, 56, 300 * (state.distanceM / TOTAL_METERS), 8);
  }

  function drawButton(b, label) {
    ctx.fillStyle = '#d62828'; rr(b.x, b.y, b.w, b.h, 12); ctx.fill();
    ctx.fillStyle = '#a31f1f'; rr(b.x, b.y + b.h - 10, b.w, 10, 6); ctx.fill();
    text(label, b.x + b.w / 2, b.y + b.h / 2 + 9, 26, '#fff', 'center', true);
  }

  function draw(state, screen, best, muted) {
    ctx.clearRect(0, 0, VIEW.width, VIEW.height);
    if (screen === SCREEN_TITLE) {
      drawWorld(state);
      const titleShade = ctx.createLinearGradient(0, 0, 0, VIEW.height);
      titleShade.addColorStop(0, 'rgba(180,83,9,0.62)');
      titleShade.addColorStop(0.6, 'rgba(124,45,18,0.66)');
      titleShade.addColorStop(1, 'rgba(69,26,3,0.72)');
      ctx.fillStyle = titleShade; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      titleText('GOBBLE DASH', VIEW.width * 0.5, 120, 72, '#ffd60a', 'center', true);
      text('— The Great Gravy Escape —', VIEW.width / 2, 160, 28, '#fff', 'center');
      text('A turkey, a farmer, one Thanksgiving to survive. Run 1200m to the forest!', VIEW.width / 2, 200, 20, '#ffe8a3', 'center');
      chip(VIEW.width * 0.5, 252, 760, 62, 0.62);
      text('← → / A D move    ↑ / W / Space jump    ↓ slide & hide in hay', VIEW.width * 0.5, 244, 20, '#fff', 'center');
      text('Slide leaves gravy — the farmer slips on it!   P pause   M mute', VIEW.width * 0.5, 272, 20, '#fff', 'center');
      if (best > 0) { chip(VIEW.width * 0.5, 302, 340, 36, 0.7); text(`BEST DISTANCE: ${best}m`, VIEW.width * 0.5, 310, 22, '#ffd60a', 'center', true); }
      drawButton(BUTTONS.start, '▶  START');
      return;
    }
    if (screen === SCREEN_PAUSED) {
      drawWorld(state); drawHUD(state, muted);
      ctx.fillStyle = 'rgba(20,10,4,0.6)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      text('PAUSED', VIEW.width / 2, 220, 56, '#fff', 'center', true);
      text('Press P or click START to keep running', VIEW.width / 2, 260, 20, '#ffe8a3', 'center');
      drawButton(BUTTONS.start, '▶  RESUME');
      return;
    }
    if (screen === SCREEN_CAUGHT) {
      state.messageTime = 0; // keep the big CAUGHT! title clean
      drawWorld(state);
      const caughtShade = ctx.createLinearGradient(0, 0, 0, VIEW.height);
      caughtShade.addColorStop(0, 'rgba(146,64,14,0.66)');
      caughtShade.addColorStop(1, 'rgba(69,26,3,0.78)');
      ctx.fillStyle = caughtShade; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      titleText('CAUGHT!', VIEW.width * 0.5, 150, 64, '#ff5a5a', 'center', true);
      text('The farmer got his Thanksgiving dinner…', VIEW.width / 2, 195, 22, '#fff', 'center');
      chip(VIEW.width * 0.5, 238, 560, 44, 0.68);
      text(`SCORE ${state.score}    DISTANCE ${Math.floor(state.distanceM)}m / 1200m`, VIEW.width * 0.5, 246, 24, '#ffd60a', 'center', true);
      chip(VIEW.width * 0.5, 282, 320, 36, 0.68);
      text(`BEST DISTANCE: ${Math.max(best, Math.floor(state.distanceM))}m`, VIEW.width * 0.5, 290, 20, '#fff', 'center');
      drawButton(BUTTONS.again, '↻  PLAY AGAIN');
      return;
    }
    if (screen === SCREEN_ESCAPED) {
      ctx.fillStyle = '#2d6a2e'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      ctx.fillStyle = '#7fae4e'; ctx.fillRect(0, 320, VIEW.width, 160);
      // pine trees in two greens with brown trunks
      for (let tree = 0; tree < 9; tree += 1) {
        const treeX = 60 + tree * 140;
        ctx.fillStyle = '#5a3a1e'; ctx.fillRect(treeX + 44, 310, 12, 30);
        ctx.fillStyle = '#1b4d1c'; ctx.beginPath();
        ctx.moveTo(treeX, 330); ctx.lineTo(treeX + 50, 150); ctx.lineTo(treeX + 100, 330); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#7fae6b'; ctx.beginPath();
        ctx.moveTo(treeX + 14, 330); ctx.lineTo(treeX + 50, 190); ctx.lineTo(treeX + 86, 330); ctx.closePath(); ctx.fill();
      } // pines done
      // hero turkey, scaled up 25% and facing right toward the middle
      ctx.save(); ctx.translate(196, VIEW.groundY);
      ctx.scale(1.25, 1.25); ctx.translate(-196, -VIEW.groundY);
      drawTurkey({ ...state.turkey, x: 170, y: VIEW.groundY - 56, sliding: 0, invulnerable: 0, runPhase: 0, onGround: true, facing: 1 }, false);
      ctx.restore(); // back to normal scale
      titleText('ESCAPED!', VIEW.width * 0.5, 110, 64, '#ffd60a', 'center', true);
      text('The turkey made it to the forest — no Thanksgiving dinner today!', VIEW.width / 2, 150, 22, '#fff', 'center');
      ctx.fillStyle = 'rgba(27,77,28,0.85)'; rr(VIEW.width * 0.5 - 260, 172, 520, 44, 22); ctx.fill();
      text(`SCORE ${state.score}    1200m in ${state.elapsed.toFixed(1)}s`, VIEW.width * 0.5, 202, 24, '#fff', 'center', true);
      drawButton(BUTTONS.again, '↻  PLAY AGAIN');
      return;
    }
    drawWorld(state);
    drawHUD(state, muted);
  }

  return { draw, fit };
}
