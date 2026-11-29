// Ember Clash — everything drawn: the dusk rooftop stage, the four fighters
// (procedural vector characters, posed per state), particles, the HUD and
// every screen. No images: all art is canvas paths.

import { ARENA, FIGHTER_ORDER, FIGHTERS, FLOOR_Y, VIEW } from './config.js';
import { BODY_H, BODY_W, CROUCH_H } from './fighters.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_SELECT = 'select';
export const SCREEN_FIGHT = 'fight';
export const SCREEN_PAUSED = 'paused';

/** Create the renderer for a canvas. */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
    offsetX = (canvas.width - VIEW.width * scale) / 2;
    offsetY = (canvas.height - VIEW.height * scale) / 2;
  }
  resize();
  window.addEventListener('resize', resize);

  function begin(shake) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#14090f';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const sx = shake ? (Math.random() * 2 - 1) * shake : 0;
    const sy = shake ? (Math.random() * 2 - 1) * shake * 0.6 : 0;
    ctx.setTransform(scale, 0, 0, scale, offsetX + sx * scale, offsetY + sy * scale);
  }

  function text(str, x, y, size, color, align = 'center', weight = 800, font = 'Arial, sans-serif') {
    ctx.font = `${weight} ${size}px ${font}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }
  function textOutline(str, x, y, size, color, outline, align = 'center', weight = 900) {
    ctx.font = `${weight} ${size}px Arial, sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.lineWidth = Math.max(2, size / 8);
    ctx.strokeStyle = outline;
    ctx.lineJoin = 'round';
    ctx.strokeText(str, x, y);
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }

  /** A thick round-capped line: the limb primitive. */
  function limb(x1, y1, x2, y2, w, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  function circle(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  /** The dusk rooftop: sky, sun, skyline, torii, lanterns, wooden floor. */
  function drawStage(time) {
    // Sky.
    const sky = ctx.createLinearGradient(0, 0, 0, 620);
    sky.addColorStop(0, '#2a1245');
    sky.addColorStop(0.45, '#7a2d52');
    sky.addColorStop(0.75, '#e2603f');
    sky.addColorStop(1, '#ffb347');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW.width, 640);
    // Sun.
    const sunX = 640;
    const sunY = 300;
    const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
    glow.addColorStop(0, 'rgba(255, 214, 120, 0.95)');
    glow.addColorStop(0.35, 'rgba(255, 150, 80, 0.55)');
    glow.addColorStop(1, 'rgba(255, 120, 60, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
    circle(sunX, sunY, 62, '#ffe9a8');
    circle(sunX, sunY, 48, '#fff3c4');
    // Clouds.
    ctx.fillStyle = 'rgba(255, 190, 150, 0.35)';
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 340 + time * 6) % 1500) - 120;
      const cy = 90 + i * 42;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 90, 16, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 55, cy + 6, 60, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Skyline, two layers.
    drawSkyline(0.5, '#3a1c4d', 470, 150);
    drawSkyline(0.8, '#241031', 500, 190);
    // Torii gate behind the arena.
    drawTorii(640, 500);
    // Hanging lanterns.
    drawLantern(150, 150, time);
    drawLantern(1130, 150, time + 2);
    // Wooden floor.
    const floor = ctx.createLinearGradient(0, FLOOR_Y, 0, VIEW.height);
    floor.addColorStop(0, '#8a5a33');
    floor.addColorStop(0.12, '#6e4525');
    floor.addColorStop(1, '#3c2412');
    ctx.fillStyle = floor;
    ctx.fillRect(0, FLOOR_Y, VIEW.width, VIEW.height - FLOOR_Y);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 9; i += 1) {
      const y = FLOOR_Y + 12 + i * 12;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(VIEW.width, y);
      ctx.stroke();
    }
    // Plank seams.
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    for (let x = 60; x < VIEW.width; x += 160) {
      ctx.beginPath();
      ctx.moveTo(x, FLOOR_Y);
      ctx.lineTo(x - 24, VIEW.height);
      ctx.stroke();
    }
    // Arena edge glow.
    ctx.strokeStyle = 'rgba(255, 180, 90, 0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ARENA.left - 30, FLOOR_Y);
    ctx.lineTo(ARENA.right + 30, FLOOR_Y);
    ctx.stroke();
  }

  function drawSkyline(parallax, color, baseY, hMax) {
    ctx.fillStyle = color;
    let x = -40;
    let i = 0;
    while (x < VIEW.width + 40) {
      const w = 46 + ((i * 53) % 70);
      const h = 40 + ((i * 97) % hMax);
      ctx.fillRect(x, baseY - h, w, h + 40);
      // Lit windows.
      ctx.fillStyle = 'rgba(255, 200, 110, 0.75)';
      for (let wy = baseY - h + 12; wy < baseY - 12; wy += 22) {
        for (let wx = x + 8; wx < x + w - 8; wx += 18) {
          if ((wx * 7 + wy * 13) % 5 === 0) ctx.fillRect(wx, wy, 6, 8);
        }
      }
      ctx.fillStyle = color;
      x += w + 14;
      i += 1;
    }
  }

  function drawTorii(cx, baseY) {
    ctx.fillStyle = '#8c1f28';
    // Pillars.
    ctx.fillRect(cx - 150, baseY - 190, 26, 190);
    ctx.fillRect(cx + 124, baseY - 190, 26, 190);
    // Top beams.
    ctx.fillStyle = '#a32430';
    ctx.beginPath();
    ctx.moveTo(cx - 190, baseY - 190);
    ctx.quadraticCurveTo(cx, baseY - 214, cx + 190, baseY - 190);
    ctx.lineTo(cx + 178, baseY - 168);
    ctx.quadraticCurveTo(cx, baseY - 190, cx - 178, baseY - 168);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8c1f28';
    ctx.fillRect(cx - 168, baseY - 152, 336, 16);
    // Centre plaque.
    ctx.fillStyle = '#d8a24a';
    ctx.fillRect(cx - 16, baseY - 152, 32, 40);
  }

  function drawLantern(x, y, time) {
    const sway = Math.sin(time * 0.9) * 6;
    ctx.strokeStyle = '#2a1608';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y - 70);
    ctx.lineTo(x + sway, y);
    ctx.stroke();
    const glow = ctx.createRadialGradient(x + sway, y + 26, 4, x + sway, y + 26, 60);
    glow.addColorStop(0, 'rgba(255, 170, 80, 0.5)');
    glow.addColorStop(1, 'rgba(255, 170, 80, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x + sway - 60, y - 34, 120, 120);
    ctx.fillStyle = '#ff5a3c';
    ctx.beginPath();
    ctx.ellipse(x + sway, y + 26, 22, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.ellipse(x + sway, y + 26, 13, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2a1608';
    ctx.fillRect(x + sway - 8, y - 8, 16, 5);
    ctx.fillRect(x + sway - 8, y + 51, 16, 5);
  }

  /** Draw one fighter, posed by state, at logical coordinates. */
  function drawFighter(f, time) {
    const def = f.def;
    const face = f.facing;
    const x = f.x;
    const y = f.y;
    const crouched = f.state === 'crouch' || f.state === 'block' || f.state === 'blockstun';
    const ko = f.state === 'ko';
    const bob = f.state === 'idle' ? Math.sin(time * 2.4 + f.x * 0.01) * 2 : 0;
    const hipY = y - (crouched ? 58 : 80) + (ko ? 52 : 0) - bob;
    const shoulderY = hipY - (crouched ? 34 : 44);
    const headY = shoulderY - 24;

    // Ground shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(x, FLOOR_Y + 8, ko ? 70 : 46, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(x, y);
    if (ko) {
      // Lying flat, head toward the side that hit them.
      ctx.rotate(face * -1.35 * Math.min(1, f.stateFrame / 28));
      ctx.translate(0, -14);
    }

    if (ko) {
      // Lying flat: the rotation lays the upright figure on its back.
      drawBody(def, face, -80, -124, -148, 0, f, time);
      ctx.restore();
      // Dizzy stars.
      for (let i = 0; i < 3; i += 1) {
        const a = time * 3 + (i * Math.PI * 2) / 3;
        const sx = x + Math.cos(a) * 34;
        const sy = y - 150 + Math.sin(a) * 10;
        text('✦', sx, sy, 16, '#ffe27a');
      }
      return;
    }

    const walkSwing = f.state === 'walk' ? Math.sin(f.walkPhase) : 0;
    // Legs.
    const frontFootX = face * (14 + walkSwing * 12);
    const backFootX = face * (-14 - walkSwing * 12);
    const frontKneeX = face * (20 + walkSwing * 6);
    const backKneeX = face * (-20 - walkSwing * 6);
    const footY = 0;
    const kneeY = crouched ? -26 : -40;
    limb(backFootX * 0.4 + backKneeX * 0.6, kneeY, backFootX, footY, 13, def.pants);
    limb(0, hipY - y, backFootX * 0.4 + backKneeX * 0.6, kneeY, 13, def.pants);
    limb(frontFootX * 0.4 + frontKneeX * 0.6, kneeY, frontFootX, footY, 13, def.pants);
    limb(0, hipY - y, frontFootX * 0.4 + frontKneeX * 0.6, kneeY, 13, def.pants);

    drawBody(def, face, hipY - y, shoulderY - y, headY - y, walkSwing, f, time);
    ctx.restore();
  }

  /** Torso, arms and head, posed for the fighter's current state. */
  function drawBody(def, face, hipY, shoulderY, headY, walkSwing, f, time) {
    const attacking = f.attack;
    const moveFrame = f.stateFrame;
    const recoil = f.state === 'hitstun' ? -face * 10 : 0;
    const lean = f.state === 'walk' ? face * 4 : f.state === 'block' ? face * 6 : recoil;

    // Torso (gi top).
    ctx.fillStyle = def.cloth;
    ctx.beginPath();
    ctx.roundRect(-24 + lean * 0.4, shoulderY - 4, 48, hipY - shoulderY + 10, 10);
    ctx.fill();
    // Belt.
    ctx.fillStyle = def.dark;
    ctx.fillRect(-25 + lean * 0.4, hipY - 8, 50, 9);
    ctx.fillStyle = def.accent;
    ctx.fillRect(-6 + lean * 0.4, hipY - 8, 12, 9);

    // Back arm (guard).
    const guardX = face * 16;
    const guardY = shoulderY + 16;
    limb(-face * 6, shoulderY + 6, guardX * 0.5, guardY, 11, def.cloth);
    limb(guardX * 0.5, guardY, guardX, shoulderY - 2, 10, def.skin);

    // Attack limbs.
    if (attacking === 'punch' || attacking === 'airPunch') {
      const prog = punchProgress(moveFrame);
      const ext = 26 + prog * 62;
      const ay = shoulderY + 4;
      limb(face * 8, ay, face * ext, ay - 4, 12, def.cloth);
      limb(face * ext, ay - 4, face * (ext + 12), ay - 4, 10, def.skin);
      circle(face * (ext + 14), ay - 4, 8, def.skin);
      // Speed lines.
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.moveTo(face * (ext - 30 - i * 12), ay - 16 + i * 10);
        ctx.lineTo(face * (ext - 6 - i * 12), ay - 16 + i * 10);
        ctx.stroke();
      }
    } else if (attacking === 'kick' || attacking === 'airKick') {
      const prog = punchProgress(moveFrame);
      const ext = 30 + prog * 78;
      const ky = hipY + 8;
      limb(0, hipY, face * (ext * 0.6), ky - 18, 13, def.pants);
      limb(face * (ext * 0.6), ky - 18, face * ext, ky - 34, 12, def.pants);
      circle(face * (ext + 4), ky - 34, 8, '#1d1a24');
    } else if (attacking === 'special') {
      const glow = 0.5 + 0.5 * Math.sin(time * 10);
      const gc = ctx.createRadialGradient(face * 40, shoulderY, 2, face * 40, shoulderY, 34 + glow * 10);
      gc.addColorStop(0, def.specialColor);
      gc.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gc;
      ctx.beginPath();
      ctx.arc(face * 40, shoulderY, 34 + glow * 10, 0, Math.PI * 2);
      ctx.fill();
      limb(face * 6, shoulderY + 6, face * 34, shoulderY + 2, 11, def.cloth);
      limb(face * 6, shoulderY + 10, face * 34, shoulderY + 12, 11, def.cloth);
      circle(face * 36, shoulderY + 4, 8, def.skin);
    } else if (f.state === 'block' || f.state === 'blockstun') {
      // Crossed forearms in front.
      limb(face * 4, shoulderY + 6, face * 30, shoulderY - 12, 11, def.cloth);
      limb(face * 4, shoulderY + 12, face * 28, shoulderY + 22, 11, def.cloth);
      circle(face * 30, shoulderY - 12, 7, def.skin);
      circle(face * 28, shoulderY + 22, 7, def.skin);
    } else {
      // Idle / walk guard: front fist up near the chin.
      const sway = f.state === 'walk' ? walkSwing * 4 : Math.sin(time * 2.4) * 2;
      limb(face * 6, shoulderY + 6, face * 26, shoulderY - 6 + sway, 11, def.cloth);
      circle(face * 28, shoulderY - 8 + sway, 8, def.skin);
    }

    // Head.
    const hx = lean * 0.4;
    circle(hx, headY, 17, def.skin);
    // Hair / headgear per fighter.
    if (def.id === 'kai') {
      ctx.fillStyle = '#1d1a24';
      ctx.beginPath();
      ctx.arc(hx, headY - 4, 17, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = def.accent;
      ctx.fillRect(hx - 18, headY - 10, 36, 5);
      ctx.fillRect(hx - 18 - face * 14, headY - 8, 5, 22);
    } else if (def.id === 'mira') {
      ctx.fillStyle = '#123a33';
      ctx.beginPath();
      ctx.arc(hx, headY - 5, 17, Math.PI * 0.9, Math.PI * 2.05);
      ctx.fill();
      // Ponytail.
      ctx.strokeStyle = '#123a33';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hx - face * 14, headY - 10);
      ctx.quadraticCurveTo(hx - face * 34, headY - 6, hx - face * 30, headY + 22);
      ctx.stroke();
      ctx.fillStyle = def.accent;
      ctx.fillRect(hx - 17, headY - 12, 34, 4);
    } else if (def.id === 'bruto') {
      // Heavy brow band and topknot.
      ctx.fillStyle = '#3d332a';
      ctx.beginPath();
      ctx.arc(hx, headY - 6, 16, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = def.accent;
      ctx.fillRect(hx - 16, headY - 12, 32, 6);
      circle(hx, headY - 22, 6, '#3d332a');
    } else {
      // Sable: hood and mask.
      ctx.fillStyle = def.cloth;
      ctx.beginPath();
      ctx.arc(hx, headY - 2, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = def.skin;
      ctx.beginPath();
      ctx.arc(hx + face * 4, headY + 2, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = def.dark;
      ctx.fillRect(hx + face * 2, headY - 2, 14, 7);
    }
    // Eyes.
    ctx.fillStyle = '#1d1a24';
    const eyeY = headY - 2;
    circle(hx + face * 7, eyeY, 2.4, '#1d1a24');
    circle(hx + face * 13, eyeY, 2, '#1d1a24');
    if (f.state === 'win') {
      // Raised fist.
      limb(face * 6, shoulderY + 6, face * 20, shoulderY - 52, 11, def.cloth);
      circle(face * 20, shoulderY - 56, 9, def.skin);
    }
  }

  /** 0..1 extension of a strike across its frames (fast out, slow back). */
  function punchProgress(frame) {
    if (frame < 6) return frame / 6;
    if (frame < 9) return 1;
    return Math.max(0, 1 - (frame - 9) / 9);
  }


  /** Projectiles and particles. */
  function drawProjectiles(projectiles, time) {
    for (const p of projectiles) {
      const glow = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.radius * 2.4);
      glow.addColorStop(0, '#ffffff');
      glow.addColorStop(0.35, p.color);
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius * 2.4, 0, Math.PI * 2);
      ctx.fill();
      circle(p.x, p.y, p.radius * 0.55, '#ffffff');
      // Trail.
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.x - p.facing * p.radius * 2.6, p.y);
      ctx.lineTo(p.x - p.facing * p.radius * 0.8, p.y);
      ctx.stroke();
      void time;
    }
  }

  function drawParticles(particles) {
    for (const p of particles.list) {
      const alpha = Math.max(0, 1 - p.age / p.life);
      ctx.globalAlpha = alpha;
      if (p.kind === 'spark') {
        ctx.fillStyle = p.color;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.age * 12);
        ctx.fillRect(-p.size / 2, -p.size / 6, p.size, p.size / 3);
        ctx.fillRect(-p.size / 6, -p.size / 2, p.size / 3, p.size);
        ctx.restore();
      } else {
        circle(p.x, p.y, p.size * (1 + p.age), p.color);
      }
    }
    ctx.globalAlpha = 1;
  }

  /** Health bar, meter, timer, round pips and combo readouts. */
  function drawHud(match, mode) {
    const { a, b } = match;
    drawHealthBar(60, 36, 480, 26, a, false);
    drawHealthBar(740, 36, 480, 26, b, true);
    // Names.
    text(a.def.name, 64, 84, 22, '#ffffff', 'left');
    text(b.def.name, 1216, 84, 22, '#ffffff', 'right');
    text(a.def.title.toUpperCase(), 64, 106, 12, a.def.accent, 'left', 700);
    text(b.def.title.toUpperCase(), 1216, 106, 12, b.def.accent, 'right', 700);
    // Round pips.
    for (let i = 0; i < 2; i += 1) {
      circle(64 + i * 26, 126, 8, i < a.wins ? a.def.color : 'rgba(255,255,255,0.25)');
      circle(1216 - i * 26, 126, 8, i < b.wins ? b.def.color : 'rgba(255,255,255,0.25)');
    }
    // Timer.
    ctx.fillStyle = '#1d1a24';
    ctx.beginPath();
    ctx.arc(640, 52, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = match.timer <= 10 ? '#ff5a3c' : '#ffd76a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(640, 52, 34, 0, Math.PI * 2);
    ctx.stroke();
    text(String(Math.max(0, Math.ceil(match.timer))), 640, 54, 30, match.timer <= 10 ? '#ff8a70' : '#ffffff');
    // Meter bars.
    drawMeter(60, 660, 340, 14, a, false);
    drawMeter(880, 660, 340, 14, b, true);
    text('METER — H: SPECIAL', 60, 688, 13, 'rgba(255,255,255,0.75)', 'left', 700);
    text('METER — ; : SPECIAL', 1220, 688, 13, 'rgba(255,255,255,0.75)', 'right', 700);
    if (mode === 'cpu') text('1P vs CPU', 640, 688, 13, 'rgba(255,255,255,0.6)', 'center', 700);
    // Combo readouts.
    if (a.combo >= 2) text(`${a.combo} HITS!`, 200, 190, 34, '#ffd76a', 'left');
    if (b.combo >= 2) text(`${b.combo} HITS!`, 1080, 190, 34, '#ffd76a', 'right');
  }

  function drawHealthBar(x, y, w, h, f, flip) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath();
    ctx.roundRect(x - 4, y - 4, w + 8, h + 8, 6);
    ctx.fill();
    // Drain (white) then red then green/yellow fill.
    const frac = Math.max(0, f.hp / 100);
    const fillX = flip ? x + w * (1 - frac) : x;
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#7ddc4a');
    grad.addColorStop(0.6, '#ffd23e');
    grad.addColorStop(1, '#ff5a3c');
    ctx.fillStyle = frac > 0.5 ? '#7ddc4a' : frac > 0.25 ? '#ffd23e' : '#ff5a3c';
    ctx.beginPath();
    ctx.roundRect(fillX, y, w * frac, h, 4);
    ctx.fill();
    void grad;
    // Low-health pulse.
    if (frac <= 0.25 && frac > 0) {
      ctx.strokeStyle = `rgba(255,90,60,${0.4 + 0.4 * Math.sin(Date.now() / 120)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(x - 4, y - 4, w + 8, h + 8, 6);
      ctx.stroke();
    }
  }

  function drawMeter(x, y, w, h, f, flip) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath();
    ctx.roundRect(x - 3, y - 3, w + 6, h + 6, 5);
    ctx.fill();
    const frac = f.meter / 100;
    const fillX = flip ? x + w * (1 - frac) : x;
    ctx.fillStyle = f.meter >= 25 ? f.def.specialColor : '#7a6a9a';
    ctx.beginPath();
    ctx.roundRect(fillX, y, w * frac, h, 4);
    ctx.fill();
    if (f.meter >= 25) {
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x - 3, y - 3, w + 6, h + 6, 5);
      ctx.stroke();
    }
  }

  /** Centre banner text with a dark ribbon behind it. */
  function banner(main, sub, color = '#ffd76a') {
    ctx.fillStyle = 'rgba(10, 6, 14, 0.55)';
    ctx.fillRect(0, 268, VIEW.width, 132);
    textOutline(main, 640, 318, 84, color, '#1d0a12');
    if (sub) text(sub, 640, 372, 22, '#ffffff');
  }

  /** Title screen. */
  function drawTitle(time, modeIndex) {
    drawStage(time);
    // Embers rising.
    drawEmbers(time);
    textOutline('EMBER', 640, 180, 110, '#ff5a3c', '#1d0a12');
    textOutline('CLASH', 640, 288, 110, '#ffd76a', '#1d0a12');
    text('A TWO-PLAYER FIGHTING GAME — ONE KEYBOARD, TWO FISTS', 640, 368, 20, '#ffffff', 'center', 700);
    const modes = ['1  —  1 PLAYER vs CPU', '2  —  2 PLAYERS, ONE KEYBOARD'];
    modes.forEach((m, i) => {
      const y = 448 + i * 52;
      const selected = i === modeIndex;
      if (selected) {
        ctx.fillStyle = 'rgba(255, 215, 106, 0.18)';
        ctx.beginPath();
        ctx.roundRect(390, y - 24, 500, 44, 8);
        ctx.fill();
        text('▶  ' + m, 640, y, 24, '#ffd76a');
      } else {
        text('     ' + m, 640, y, 24, 'rgba(255,255,255,0.75)');
      }
    });
    text('UP / DOWN to choose — ENTER to start — M to mute', 640, 580, 16, 'rgba(255,255,255,0.65)');
    text('P1: A D move · W jump · S block · F punch · G kick · H special', 640, 622, 16, '#ffb347', 'center', 700);
    text('P2: ← → move · ↑ jump · ↓ block · K punch · L kick · ; special', 640, 650, 16, '#b678ff', 'center', 700);
  }

  function drawEmbers(time) {
    for (let i = 0; i < 26; i += 1) {
      const speed = 12 + (i % 5) * 6;
      const y = VIEW.height - ((time * speed + i * 67) % 760);
      const x = (i * 97 + Math.sin(time * 0.7 + i) * 18) % VIEW.width;
      ctx.globalAlpha = 0.25 + 0.35 * ((i * 37) % 10) / 10;
      circle(x, y, 1.5 + (i % 3), '#ffb347');
    }
    ctx.globalAlpha = 1;
  }

  /** Character select: each side picks one of four fighters. */
  function drawSelect(sel) {
    drawStage(0);
    ctx.fillStyle = 'rgba(10, 6, 14, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    textOutline('CHOOSE YOUR FIGHTER', 640, 84, 52, '#ffd76a', '#1d0a12');
    const cardW = 250;
    const cardH = 352;
    const gap = 26;
    const totalW = cardW * 4 + gap * 3;
    const startX = (VIEW.width - totalW) / 2;
    FIGHTER_ORDER.forEach((id, i) => {
      const def = FIGHTERS[id];
      const x = startX + i * (cardW + gap);
      const y = 140;
      const p1Here = sel.p1 === i;
      const p2Here = sel.p2 === i;
      ctx.fillStyle = '#1d1420';
      ctx.beginPath();
      ctx.roundRect(x, y, cardW, cardH, 12);
      ctx.fill();
      ctx.strokeStyle = p1Here || p2Here ? def.color : 'rgba(255,255,255,0.2)';
      ctx.lineWidth = p1Here || p2Here ? 5 : 2;
      ctx.beginPath();
      ctx.roundRect(x, y, cardW, cardH, 12);
      ctx.stroke();
      // Portrait: a big head + shoulders in the fighter's colours.
      circle(x + cardW / 2, y + 110, 62, def.cloth);
      circle(x + cardW / 2, y + 78, 34, def.skin);
      ctx.fillStyle = def.color;
      ctx.beginPath();
      ctx.arc(x + cardW / 2, y + 70, 34, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1d1a24';
      circle(x + cardW / 2 - 12, y + 76, 4, '#1d1a24');
      circle(x + cardW / 2 + 12, y + 76, 4, '#1d1a24');
      text(def.name, x + cardW / 2, y + 210, 34, def.color);
      text(def.title, x + cardW / 2, y + 244, 16, '#ffffff', 'center', 700);
      text(def.specialName, x + cardW / 2, y + 272, 14, def.specialColor, 'center', 700);
      const words = def.blurb.split(' ');
      let line = '';
      let ly = 296;
      ctx.font = '400 13px Arial, sans-serif';
      ctx.textAlign = 'center';
      for (const w of words) {
        if ((line + ' ' + w).trim().length > 26) {
          ctx.fillStyle = 'rgba(255,255,255,0.8)';
          ctx.fillText(line.trim(), x + cardW / 2, y + ly);
          line = w;
          ly += 17;
        } else line += ' ' + w;
      }
      if (line.trim()) {
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.fillText(line.trim(), x + cardW / 2, y + ly);
      }
      if (p1Here) text('▼ P1 ▼', x + cardW / 2, y - 16, 20, '#ff5a3c');
      if (p2Here) text('▼ P2 ▼', x + cardW / 2, y + cardH + 22, 20, '#b678ff');
    });
    const p1Name = FIGHTERS[FIGHTER_ORDER[sel.p1]].name;
    const p2Name = FIGHTERS[FIGHTER_ORDER[sel.p2]].name;
    text(`P1: ${p1Name}   —   A/D to move, F to lock in`, 640, 540, 18, '#ffb347', 'center', 700);
    if (sel.mode === '2p') {
      text(`P2: ${p2Name}   —   ←/→ to move, K to lock in`, 640, 572, 18, '#d9c2ff', 'center', 700);
    } else {
      text('P2: CPU picks at random', 640, 572, 18, '#d9c2ff', 'center', 700);
    }
    if (sel.p1Locked && (sel.mode === '1p' || sel.p2Locked)) {
      text('FIGHT!', 640, 630, 30, '#ffd76a');
    }
  }

  /** Pause overlay. */
  function drawPaused() {
    ctx.fillStyle = 'rgba(10, 6, 14, 0.65)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    textOutline('PAUSED', 640, 320, 72, '#ffd76a', '#1d0a12');
    text('P / ESC to resume — R to restart the match', 640, 392, 20, '#ffffff');
  }

  /** Match-end screen. */
  function drawMatchEnd(match) {
    const w = match.winner;
    ctx.fillStyle = 'rgba(10, 6, 14, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    textOutline(`${w.def.name} WINS!`, 640, 300, 84, w.def.color, '#1d0a12');
    text(`${w.def.title} takes the match ${w.wins} — ${w === match.a ? match.b.wins : match.a.wins}`, 640, 372, 22, '#ffffff');
    text('R — rematch    ·    ESC — back to the title', 640, 440, 20, '#ffd76a', 'center', 700);
  }

  return {
    resize, begin, text, textOutline, drawStage, drawFighter,
    drawProjectiles, drawParticles, drawHud, banner,
    drawTitle, drawSelect, drawPaused, drawMatchEnd, drawEmbers,
  };
}
