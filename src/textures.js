import * as THREE from 'three';

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalize(c, rx = 1, ry = 1) {
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createCobbleTexture() {
  const rng = mulberry32(101);
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#aba69a';
  ctx.fillRect(0, 0, 512, 512);

  const rowH = 32;
  for (let row = 0; row < 512 / rowH; row++) {
    const off = (row % 2) * 24;
    for (let x = -32; x < 544; x += 48) {
      const shade = 158 + Math.floor((rng() - 0.5) * 34);
      ctx.fillStyle = `rgb(${shade + 8}, ${shade + 4}, ${shade - 4})`;
      ctx.fillRect(x + off + 2, row * rowH + 2, 44, rowH - 4);
      ctx.strokeStyle = 'rgba(72, 68, 62, 0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + off + 2, row * rowH + 2, 44, rowH - 4);
    }
  }
  return finalize(c, 16, 16);
}

export function createLimestoneTexture(baseHex = '#e6dac4') {
  const rng = mulberry32(204);
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle European ashlar stone block grid
  ctx.strokeStyle = 'rgba(110, 96, 78, 0.18)';
  ctx.lineWidth = 2;
  for (let y = 0; y < 512; y += 64) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
    const off = ((y / 64) % 2) * 48;
    for (let x = -48; x < 560; x += 96) {
      ctx.beginPath(); ctx.moveTo(x + off, y); ctx.lineTo(x + off, y + 64); ctx.stroke();
    }
  }
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = rng() < 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(90,74,56,0.08)';
    ctx.fillRect(rng() * 512, rng() * 512, 3 + rng() * 10, 2 + rng() * 6);
  }
  return finalize(c, 2, 2);
}

export function createTerracottaRoofTexture() {
  const rng = mulberry32(309);
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#bc5a3c';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 16) {
    for (let x = 0; x < 256; x += 24) {
      const tone = (rng() - 0.5) * 28;
      ctx.fillStyle = `rgb(${188 + tone|0}, ${90 + tone * 0.5|0}, ${60 + tone * 0.4|0})`;
      ctx.fillRect(x + 1, y + 1, 22, 14);
    }
  }
  return finalize(c, 4, 3);
}

export function createSponsorBannerTexture(brand = 'APEX', bg = '#ff2e4c', accent = '#ffd12b', sub = 'LIVE IN THE ARENA') {
  const c = makeCanvas(1024, 320);
  const ctx = c.getContext('2d');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 320);

  // Diagonal dynamic broadcast stripes
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(130, 0); ctx.lineTo(40, 320); ctx.lineTo(0, 320);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.beginPath();
  ctx.moveTo(820, 0); ctx.lineTo(1024, 0); ctx.lineTo(1024, 320); ctx.lineTo(720, 320);
  ctx.closePath();
  ctx.fill();

  // Bold italicized brand typography
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'italic 900 132px "Barlow Condensed", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(brand, 512, 146);

  ctx.fillStyle = bg === '#ffd12b' ? '#111827' : accent;
  ctx.font = '700 32px monospace';
  ctx.fillText(sub, 512, 248);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createMonacoSkyTexture() {
  const c = makeCanvas(2048, 1024);
  const ctx = c.getContext('2d');
  const rng = mulberry32(777);

  // Crisp Mediterranean game-show daylight blue sky
  const g = ctx.createLinearGradient(0, 0, 0, 1024);
  g.addColorStop(0.0, '#1864bf');
  g.addColorStop(0.32, '#4192e0');
  g.addColorStop(0.56, '#8ac6f5');
  g.addColorStop(0.78, '#d4eafb');
  g.addColorStop(1.0, '#e6f1fa');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 2048, 1024);

  // Bright sun glow
  const sun = ctx.createRadialGradient(1360, 290, 10, 1360, 290, 360);
  sun.addColorStop(0, 'rgba(255, 252, 232, 0.92)');
  sun.addColorStop(0.3, 'rgba(255, 245, 210, 0.35)');
  sun.addColorStop(1, 'rgba(255, 245, 210, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, 2048, 1024);

  // Soft white cumulus clouds
  for (let i = 0; i < 42; i++) {
    const cx = rng() * 2048;
    const cy = 220 + rng() * 260;
    const span = 100 + rng() * 200;
    for (let p = 0; p < 8; p++) {
      const px = cx + (p / 8 - 0.5) * span;
      const py = cy + (rng() - 0.5) * 20;
      const r = 24 + rng() * 38;
      const cg = ctx.createRadialGradient(px, py, 2, px, py, r);
      cg.addColorStop(0, 'rgba(255,255,255,0.72)');
      cg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  return tex;
}
