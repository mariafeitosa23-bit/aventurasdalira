import * as THREE from 'three';
import { WorldId } from '../types/game';

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.55)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.22)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMysteryBoxTexture(maxAniso = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#fde047');
  grad.addColorStop(1, '#f59e0b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Decorative border rivets
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 236, 236);

  ctx.fillStyle = '#92400e';
  const corners = [
    [28, 28],
    [228, 28],
    [28, 228],
    [228, 228],
  ];
  corners.forEach(([cx, cy]) => {
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();
  });

  // Big bold ? symbol
  ctx.font = 'bold 164px Fredoka, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#78350f';
  ctx.fillText('?', 134, 142);
  ctx.fillStyle = '#fffbeb';
  ctx.fillText('?', 128, 136);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createPlatformTexture(
  worldId: WorldId,
  kind: string,
  maxAniso = 4
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  if (kind === 'bridge') {
    ctx.fillStyle = '#9a6338';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32) {
      ctx.fillStyle = y % 64 === 0 ? '#85522c' : '#a96e40';
      ctx.fillRect(0, y, 256, 30);
      ctx.fillStyle = '#5c361a';
      ctx.fillRect(0, y + 30, 256, 2);
    }
  } else if (kind === 'ice') {
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, '#bae6fd');
    grad.addColorStop(0.5, '#e0f2fe');
    grad.addColorStop(1, '#7dd3fc');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 36, 0);
      ctx.lineTo(i * 36 + 60, 256);
      ctx.stroke();
    }
  } else if (kind === 'secret') {
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 6;
    for (let x = 0; x < 256; x += 64) {
      for (let y = 0; y < 256; y += 64) {
        ctx.strokeRect(x + 4, y + 4, 56, 56);
      }
    }
  } else if (worldId === 'flowers') {
    ctx.fillStyle = '#34d399';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 36; i++) {
      ctx.fillStyle = i % 3 === 0 ? '#22c55e' : '#4ade80';
      ctx.beginPath();
      ctx.arc((i * 73) % 256, (i * 137) % 256, 14 + (i % 8), 0, Math.PI * 2);
      ctx.fill();
    }
    const petals = ['#f472b6', '#facc15', '#ffffff'];
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = petals[i % petals.length];
      ctx.beginPath();
      ctx.arc((i * 97 + 30) % 256, (i * 59 + 20) % 256, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (worldId === 'volcano') {
    ctx.fillStyle = '#44403c';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#ea580c';
    ctx.lineWidth = 3;
    for (let i = 0; i < 14; i++) {
      ctx.beginPath();
      const sx = (i * 53) % 256;
      const sy = (i * 89) % 256;
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 28, sy + 18);
      ctx.lineTo(sx + 16, sy + 42);
      ctx.stroke();
    }
  } else if (worldId === 'ice') {
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 30; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#e2e8f0' : '#ffffff';
      ctx.beginPath();
      ctx.arc((i * 67) % 256, (i * 113) % 256, 16, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (worldId === 'enchanted') {
    ctx.fillStyle = '#4c1d95';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#6d28d9' : '#7e22ce';
      ctx.beginPath();
      ctx.arc((i * 83) % 256, (i * 47) % 256, 18, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#f0abfc' : '#67e8f9';
      ctx.beginPath();
      ctx.arc((i * 101) % 256, (i * 71) % 256, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Castle marble checkerboard
    const size = 64;
    for (let x = 0; x < 256; x += size) {
      for (let y = 0; y < 256; y += size) {
        const even = ((x / size) + (y / size)) % 2 === 0;
        ctx.fillStyle = even ? '#e0e7ff' : '#4338ca';
        ctx.fillRect(x, y, size, size);
      }
    }
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.4)';
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, 252, 252);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createHazardTexture(
  hazardType: 'water' | 'lava' | 'iceWater' | 'mist' | 'void',
  maxAniso = 4
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  if (hazardType === 'lava') {
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#f97316' : '#facc15';
      ctx.beginPath();
      ctx.ellipse((i * 59) % 256, (i * 97) % 256, 24, 10, i * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (hazardType === 'water' || hazardType === 'iceWater') {
    ctx.fillStyle = hazardType === 'water' ? '#0284c7' : '#0ea5e9';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.35)';
    ctx.lineWidth = 4;
    for (let y = 16; y < 256; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(64, y - 10, 192, y + 10, 256, y);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = hazardType === 'mist' ? '#2e1065' : '#0f172a';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 28; i++) {
      ctx.fillStyle = hazardType === 'mist' ? 'rgba(192, 132, 252, 0.2)' : 'rgba(99, 102, 241, 0.25)';
      ctx.beginPath();
      ctx.arc((i * 71) % 256, (i * 89) % 256, 18, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.anisotropy = maxAniso;
  return tex;
}

export function createSkyDomeTexture(topColor: string, bottomColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, topColor);
  grad.addColorStop(0.65, bottomColor);
  grad.addColorStop(1, bottomColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export type FabricPattern =
  | 'floral'
  | 'stars'
  | 'denim'
  | 'unicorn'
  | 'winter'
  | 'pleats'
  | 'hoodieStripes';

export function createFabricTexture(
  pattern: FabricPattern,
  baseColor: string,
  accentColor: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);

  if (pattern === 'floral') {
    const flowers = [
      [42, 46], [128, 36], [210, 56],
      [78, 128], [176, 134],
      [38, 206], [134, 214], [218, 198],
    ];
    flowers.forEach(([fx, fy], idx) => {
      const petalCol = idx % 2 === 0 ? accentColor : '#fde047';
      ctx.fillStyle = petalCol;
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(fx + Math.cos(a) * 10, fy + Math.sin(a) * 10, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(fx, fy, 5, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (pattern === 'stars') {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, baseColor);
    grad.addColorStop(1, '#581c87');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 24; i++) {
      const sx = (i * 73 + 20) % 240 + 8;
      const sy = (i * 119 + 14) % 240 + 8;
      const r = i % 3 === 0 ? 9 : 4.5;
      ctx.fillStyle = i % 4 === 0 ? '#ffffff' : accentColor;
      ctx.beginPath();
      ctx.arc(sx, sy, r * 0.55, 0, Math.PI * 2);
      ctx.fill();
      if (i % 3 === 0) {
        ctx.fillRect(sx - r, sy - 1.5, r * 2, 3);
        ctx.fillRect(sx - 1.5, sy - r, 3, r * 2);
      }
    }
  } else if (pattern === 'denim') {
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    for (let i = -256; i < 512; i += 8) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 256, 256);
      ctx.stroke();
    }
    ctx.strokeStyle = '#fde047';
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 3;
    ctx.strokeRect(8, 8, 240, 240);
  } else if (pattern === 'unicorn') {
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, '#fbcfe8');
    grad.addColorStop(0.35, '#e9d5ff');
    grad.addColorStop(0.7, '#a5f3fc');
    grad.addColorStop(1, '#fef08a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    for (let i = 0; i < 16; i++) {
      ctx.beginPath();
      ctx.arc((i * 59) % 256, (i * 97) % 256, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === 'winter') {
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 5;
    for (let y = 24; y < 256; y += 48) {
      ctx.beginPath();
      for (let x = 0; x <= 256; x += 32) {
        ctx.lineTo(x, y + (x % 64 === 0 ? -8 : 8));
      }
      ctx.stroke();
    }
  } else if (pattern === 'hoodieStripes') {
    // Pink hoodie sleeves with soft pastel-pink/white horizontal stripes
    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
    for (let y = 28; y < 230; y += 54) {
      ctx.fillRect(0, y, 256, 20);
    }
    ctx.fillStyle = accentColor;
    ctx.fillRect(0, 224, 256, 32);
  } else {
    // Pink & white gingham / plaid pleated skirt pattern matching reference sheet
    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, 256, 256);

    // Soft white plaid check bands (vertical & horizontal)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
    for (let x = 0; x < 256; x += 32) {
      ctx.fillRect(x, 0, 14, 256);
    }
    for (let y = 0; y < 256; y += 36) {
      ctx.fillRect(0, y, 256, 15);
    }

    // Subtle deeper rose accent check threads
    ctx.fillStyle = 'rgba(244, 114, 182, 0.25)';
    for (let x = 16; x < 256; x += 32) {
      ctx.fillRect(x, 0, 4, 256);
    }
    for (let y = 18; y < 256; y += 36) {
      ctx.fillRect(0, y, 256, 4);
    }

    // Crisp pleat shadow folds + white bottom hem
    ctx.fillStyle = 'rgba(190, 24, 93, 0.1)';
    for (let x = 0; x < 256; x += 24) {
      ctx.fillRect(x, 0, 3, 256);
    }
    ctx.fillStyle = accentColor;
    ctx.fillRect(0, 228, 256, 28);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createBoutiqueFloorTexture(maxAniso = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const size = 64;
  for (let x = 0; x < 256; x += size) {
    for (let y = 0; y < 256; y += size) {
      const even = ((x / size) + (y / size)) % 2 === 0;
      ctx.fillStyle = even ? '#fdf2f8' : '#f3e8ff';
      ctx.fillRect(x, y, size, size);
    }
  }
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, 252, 252);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.anisotropy = maxAniso;
  return tex;
}

export function createCliffSideTexture(worldId: WorldId, maxAniso = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const dirtTop =
    worldId === 'flowers'
      ? '#b45309'
      : worldId === 'volcano'
      ? '#44403c'
      : worldId === 'ice'
      ? '#64748b'
      : worldId === 'enchanted'
      ? '#4c1d95'
      : '#4338ca';
  const dirtBot =
    worldId === 'flowers'
      ? '#78350f'
      : worldId === 'volcano'
      ? '#1c1917'
      : worldId === 'ice'
      ? '#334155'
      : worldId === 'enchanted'
      ? '#2e1065'
      : '#1e1b4b';

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, dirtTop);
  grad.addColorStop(1, dirtBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Sculpted stylized stone blocks / pebbles
  for (let i = 0; i < 24; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.16)';
    const rx = (i * 67) % 230;
    const ry = 54 + ((i * 89) % 185);
    ctx.beginPath();
    ctx.ellipse(rx + 12, ry, 18 + (i % 3) * 6, 10 + (i % 2) * 5, (i % 4) * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Lush overhanging turf lip along top edge
  const turfColor =
    worldId === 'flowers'
      ? '#22c55e'
      : worldId === 'volcano'
      ? '#ea580c'
      : worldId === 'ice'
      ? '#f8fafc'
      : worldId === 'enchanted'
      ? '#9333ea'
      : '#facc15';
  const turfShadow =
    worldId === 'flowers'
      ? '#15803d'
      : worldId === 'volcano'
      ? '#9a3412'
      : worldId === 'ice'
      ? '#cbd5e1'
      : worldId === 'enchanted'
      ? '#6b21a8'
      : '#ca8a04';

  ctx.fillStyle = turfShadow;
  ctx.fillRect(0, 0, 256, 52);
  ctx.fillStyle = turfColor;
  ctx.fillRect(0, 0, 256, 36);
  for (let x = 0; x < 256; x += 32) {
    ctx.beginPath();
    ctx.arc(x + 16, 36, 16, 0, Math.PI);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createWaterfallTexture(maxAniso = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 128, 0);
  grad.addColorStop(0, '#38bdf8');
  grad.addColorStop(0.5, '#7dd3fc');
  grad.addColorStop(1, '#38bdf8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 256);

  // Flowing white foam streaks
  for (let i = 0; i < 18; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.65)' : 'rgba(224,242,254,0.45)';
    const x = (i * 19) % 118;
    const y = (i * 41) % 220;
    ctx.fillRect(x, y, 5 + (i % 3) * 2, 34 + (i % 4) * 10);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createCheekBlushTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 58);
  grad.addColorStop(0, 'rgba(251, 113, 133, 0.72)');
  grad.addColorStop(0.55, 'rgba(251, 113, 133, 0.34)');
  grad.addColorStop(1, 'rgba(251, 113, 133, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
