// All art is drawn in code on canvas: a moonlit harbor scene behind the
// stage and a small original portrait for every enemy shape.

function gradient(ctx, w, h, stops) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  for (const [at, color] of stops) g.addColorStop(at, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

export function drawScene(canvas, mood = 'harbor', tick = 0) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const palettes = {
    harbor: [[0, '#0b1e3a'], [0.55, '#123a5e'], [0.78, '#0e4d5c'], [1, '#08222e']],
    combat: [[0, '#160f2e'], [0.55, '#2a1a4a'], [0.8, '#123a4e'], [1, '#081a26']],
    boss:   [[0, '#220a18'], [0.55, '#3d1226'], [0.8, '#1c2438'], [1, '#0a101e']],
    calm:   [[0, '#0a2a34'], [0.6, '#14505a'], [1, '#0a2e36']],
  };
  gradient(ctx, w, h, palettes[mood] || palettes.harbor);

  // Stars (deterministic pseudo-random positions).
  ctx.fillStyle = 'rgba(255,244,214,0.8)';
  for (let i = 0; i < 90; i++) {
    const x = (i * 173.3) % w;
    const y = (i * 97.7) % (h * 0.5);
    const r = 0.6 + ((i * 37) % 10) / 8;
    ctx.globalAlpha = 0.35 + ((i * 13) % 10) / 16;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Moon with a soft halo.
  const mx = w * 0.82, my = h * 0.2;
  const halo = ctx.createRadialGradient(mx, my, 10, mx, my, 130);
  halo.addColorStop(0, 'rgba(255,230,170,0.5)');
  halo.addColorStop(1, 'rgba(255,230,170,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(mx - 140, my - 140, 280, 280);
  ctx.fillStyle = '#f7e3b0';
  ctx.beginPath(); ctx.arc(mx, my, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(210,180,120,0.5)';
  ctx.beginPath(); ctx.arc(mx - 12, my + 6, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(mx + 14, my - 10, 5, 0, Math.PI * 2); ctx.fill();

  // Distant lighthouse silhouette with a sweeping beam.
  const lx = w * 0.07, ly = h * 0.78;
  ctx.fillStyle = '#0a1626';
  ctx.beginPath();
  ctx.moveTo(lx - 16, ly); ctx.lineTo(lx - 9, ly - 150); ctx.lineTo(lx + 9, ly - 150); ctx.lineTo(lx + 16, ly);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(lx - 13, ly - 168, 26, 20);
  const beamAngle = -0.35 + Math.sin(tick / 2600) * 0.22;
  ctx.save();
  ctx.translate(lx, ly - 158);
  ctx.rotate(beamAngle);
  const beam = ctx.createLinearGradient(0, 0, w * 0.55, 0);
  beam.addColorStop(0, 'rgba(255,220,150,0.34)');
  beam.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = beam;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w * 0.55, -46); ctx.lineTo(w * 0.55, 46); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.arc(lx, ly - 158, 7, 0, Math.PI * 2); ctx.fill();

  // Rocky shore silhouettes.
  ctx.fillStyle = '#0a1c2c';
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w; x += 64) ctx.lineTo(x, h * 0.86 + Math.sin(x / 130) * 14 - ((x * 7) % 23));
  ctx.lineTo(w, h); ctx.closePath(); ctx.fill();

  // Tide lines with lantern reflections.
  for (let row = 0; row < 5; row++) {
    const y = h * 0.8 + row * h * 0.042;
    ctx.strokeStyle = `rgba(140,220,230,${0.28 - row * 0.04})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 24) {
      const yy = y + Math.sin(x / 90 + tick / 700 + row) * 3;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  for (let i = 0; i < 14; i++) {
    const x = (i * 211.7 + 60) % w;
    const y = h * 0.82 + ((i * 53) % 70);
    ctx.fillStyle = 'rgba(255,190,90,0.55)';
    ctx.fillRect(x, y, 16 + (i % 3) * 8, 2.4);
  }
}

// --- Enemy portraits: one small canvas per enemy, shape-driven. ---
export function drawPortrait(canvas, enemy) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  const hue = enemy.hue;
  const body = `hsl(${hue} 55% 46%)`;
  const dark = `hsl(${hue} 60% 28%)`;
  const light = `hsl(${hue} 80% 72%)`;
  ctx.clearRect(0, 0, w, h);

  // Glow disc behind the creature.
  const glow = ctx.createRadialGradient(w / 2, h / 2, 8, w / 2, h / 2, w / 2);
  glow.addColorStop(0, `hsla(${hue}, 85%, 65%, 0.5)`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  const cx = w / 2, cy = h / 2 + 6;
  // Wet-stone reflection under the creature grounds it in the scene.
  ctx.fillStyle = `hsla(${hue}, 70%, 55%, 0.28)`;
  ctx.beginPath(); ctx.ellipse(cx, h - 18, 58, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = dark;
  ctx.fillStyle = body;

  const ellipse = (x, y, rx, ry) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); };
  const eye = (x, y, r = 5) => {
    ctx.fillStyle = '#fff6d8'; ctx.beginPath(); ctx.arc(x, y, r + 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#14202e'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = body;
  };
  const lantern = (x, y, s = 1) => {
    ctx.strokeStyle = dark; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y - 16 * s); ctx.lineTo(x, y - 6 * s); ctx.stroke();
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.arc(x, y + 4 * s, 9 * s, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a5a20'; ctx.lineWidth = 2.4;
    ctx.strokeRect(x - 8 * s, y - 6 * s, 16 * s, 20 * s);
    ctx.fillStyle = body; ctx.strokeStyle = dark; ctx.lineWidth = 5;
  };

  switch (enemy.shape) {
    case 'crab': {
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(cx + s * 30, cy + 22); ctx.lineTo(cx + s * 58, cy + 38); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + s * 34, cy + 8); ctx.lineTo(cx + s * 62, cy + 14); ctx.stroke();
        ellipse(cx + s * 56, cy - 16, 17, 13); // claw
      }
      ellipse(cx, cy, 44, 30);
      eye(cx - 15, cy - 16); eye(cx + 15, cy - 16);
      lantern(cx, cy - 52, 0.9);
      break;
    }
    case 'eel': {
      ctx.lineWidth = 17; ctx.strokeStyle = body; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 58, cy + 34);
      ctx.bezierCurveTo(cx - 20, cy - 34, cx + 26, cy + 40, cx + 52, cy - 26);
      ctx.stroke();
      ctx.lineWidth = 5; ctx.strokeStyle = dark;
      ellipse(cx + 54, cy - 28, 15, 12);
      eye(cx + 58, cy - 32, 4);
      lantern(cx - 52, cy - 8, 0.8);
      break;
    }
    case 'gull': {
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx, cy - 6);
        ctx.quadraticCurveTo(cx + s * 46, cy - 44, cx + s * 68, cy - 12);
        ctx.quadraticCurveTo(cx + s * 38, cy - 2, cx, cy + 8);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ellipse(cx, cy + 8, 26, 30);
      ctx.fillStyle = '#f2a541';
      ctx.beginPath(); ctx.moveTo(cx - 6, cy - 16); ctx.lineTo(cx + 20, cy - 10); ctx.lineTo(cx - 4, cy - 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = body;
      eye(cx + 2, cy - 16, 4.4);
      break;
    }
    case 'brute': {
      ellipse(cx, cy + 6, 48, 42);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI - Math.PI;
        ellipse(cx + Math.cos(a) * 40, cy + 2 + Math.sin(a) * 34, 11, 9);
      }
      eye(cx - 16, cy); eye(cx + 16, cy);
      ctx.strokeStyle = dark; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx, cy + 22, 15, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      lantern(cx + 52, cy - 30, 0.85);
      break;
    }
    case 'wisp': {
      ctx.beginPath();
      ctx.moveTo(cx - 30, cy + 40);
      ctx.bezierCurveTo(cx - 44, cy - 10, cx - 18, cy - 46, cx, cy - 52);
      ctx.bezierCurveTo(cx + 20, cy - 44, cx + 44, cy - 8, cx + 30, cy + 40);
      ctx.lineTo(cx + 14, cy + 26); ctx.lineTo(cx, cy + 42); ctx.lineTo(cx - 14, cy + 26);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      eye(cx - 13, cy - 14, 5.4); eye(cx + 13, cy - 14, 5.4);
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.ellipse(cx, cy + 6, 7, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = body;
      break;
    }
    case 'squid': {
      ellipse(cx, cy - 18, 34, 40);
      ctx.lineWidth = 9; ctx.strokeStyle = body; ctx.lineCap = 'round';
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(cx + i * 13, cy + 16);
        ctx.quadraticCurveTo(cx + i * 20, cy + 40, cx + i * 12, cy + 56);
        ctx.stroke();
      }
      ctx.lineWidth = 5; ctx.strokeStyle = dark;
      eye(cx - 14, cy - 20, 6); eye(cx + 14, cy - 20, 6);
      lantern(cx, cy - 70, 0.8);
      break;
    }
    case 'keeper': case 'admiral': {
      // A tall coat, a hat, and a lantern that has gone out.
      ctx.beginPath();
      ctx.moveTo(cx - 30, cy + 52); ctx.lineTo(cx - 20, cy - 18); ctx.lineTo(cx + 20, cy - 18); ctx.lineTo(cx + 30, cy + 52);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ellipse(cx, cy - 34, 19, 21);
      ctx.fillStyle = dark;
      ctx.fillRect(cx - 30, cy - 58, 60, 8);
      ctx.fillRect(cx - 19, cy - 82, 38, 26);
      ctx.fillStyle = body;
      eye(cx - 8, cy - 36, 3.6); eye(cx + 8, cy - 36, 3.6);
      ctx.strokeStyle = light; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx, cy - 14); ctx.lineTo(cx, cy + 48); ctx.stroke();
      lantern(cx + 46, cy - 6, 1.05);
      if (enemy.shape === 'admiral') lantern(cx - 46, cy - 6, 1.05);
      break;
    }
    case 'leviathan': {
      ctx.lineWidth = 26; ctx.strokeStyle = body; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 66, cy + 40);
      ctx.bezierCurveTo(cx - 30, cy - 30, cx + 20, cy + 34, cx + 56, cy - 30);
      ctx.stroke();
      ctx.lineWidth = 5; ctx.strokeStyle = dark;
      ellipse(cx + 58, cy - 34, 19, 15);
      eye(cx + 63, cy - 38, 4.6);
      ctx.fillStyle = '#fff6d8';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(cx + 46 + i * 8, cy - 22); ctx.lineTo(cx + 50 + i * 8, cy - 12); ctx.lineTo(cx + 54 + i * 8, cy - 22);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = body;
      break;
    }
    default:
      ellipse(cx, cy, 40, 36);
      eye(cx - 13, cy - 8); eye(cx + 13, cy - 8);
  }
}

// The keeper you play: a small hooded figure holding a lit lantern.
export function drawKeeper(canvas) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  const cx = w / 2, cy = h / 2 + 8;
  ctx.clearRect(0, 0, w, h);
  const glow = ctx.createRadialGradient(cx + 34, cy - 6, 4, cx + 34, cy - 6, 74);
  glow.addColorStop(0, 'rgba(255,205,110,0.75)');
  glow.addColorStop(1, 'rgba(255,205,110,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#1d4e5e';
  ctx.strokeStyle = '#0d2c38';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx - 30, cy + 54); ctx.lineTo(cx - 20, cy - 16); ctx.lineTo(cx + 20, cy - 16); ctx.lineTo(cx + 30, cy + 54);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(cx, cy - 32, 20, 23, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f2d5ae';
  ctx.beginPath(); ctx.ellipse(cx, cy - 28, 13, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#14202e';
  ctx.beginPath(); ctx.arc(cx - 5, cy - 30, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 5, cy - 30, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#0d2c38'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx + 16, cy + 2); ctx.lineTo(cx + 34, cy - 12); ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.arc(cx + 38, cy - 2, 11, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a20'; ctx.lineWidth = 3;
  ctx.strokeRect(cx + 28, cy - 14, 20, 24);
  ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx - 14, cy + 10); ctx.lineTo(cx + 14, cy + 10); ctx.stroke();
}
