import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const PUBLIC_DIR = path.resolve(process.cwd(), 'public');
fs.mkdirSync(PUBLIC_DIR, { recursive: true });

// CRC32 table for valid PNG chunks
const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[i] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0; // filter type None
    rgba.copy(raw, rowStart + 1, y * stride, y * stride + stride);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function blendPixel(buf, idx, r, g, b, a) {
  if (a <= 0) return;
  const alpha = clamp01(a);
  const inv = 1 - alpha;
  buf[idx] = Math.round(buf[idx] * inv + r * alpha);
  buf[idx + 1] = Math.round(buf[idx + 1] * inv + g * alpha);
  buf[idx + 2] = Math.round(buf[idx + 2] * inv + b * alpha);
  buf[idx + 3] = 255;
}

function addGlow(buf, idx, r, g, b, intensity) {
  if (intensity <= 0) return;
  buf[idx] = Math.min(255, Math.round(buf[idx] + r * intensity));
  buf[idx + 1] = Math.min(255, Math.round(buf[idx + 1] + g * intensity));
  buf[idx + 2] = Math.min(255, Math.round(buf[idx + 2] + b * intensity));
  buf[idx + 3] = 255;
}

function renderVortexIcon(size, maskable = false) {
  const rgba = Buffer.alloc(size * size * 4);
  const cx = (size - 1) / 2;
  const cy = (size - 1) / 2;
  const scale = maskable ? 0.68 : 0.84;
  const maxR = (size * 0.5) * scale;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const nx = (x - cx) / maxR;
      const ny = (y - cy) / maxR;
      const d = Math.hypot(nx, ny);
      const angle = Math.atan2(ny, nx);

      // Base obsidian void #07070c with soft radial vignette depth
      const bgGlow = Math.exp(-d * d * 1.45);
      rgba[idx] = Math.round(7 + bgGlow * 8);
      rgba[idx + 1] = Math.round(7 + bgGlow * 18);
      rgba[idx + 2] = Math.round(12 + bgGlow * 30);
      rgba[idx + 3] = 255;

      // Subtle outer energy ring
      const outerRingDist = Math.abs(d - 0.86);
      if (outerRingDist < 0.08) {
        const arcMod = 0.55 + 0.45 * Math.sin(angle * 3 - Math.PI / 6);
        const alpha = (1 - smoothstep(0.012, 0.036, outerRingDist)) * 0.9 * arcMod;
        blendPixel(rgba, idx, 0, 240, 255, alpha);
        addGlow(rgba, idx, 0, 240, 255, Math.exp(-outerRingDist * 45) * 0.25 * arcMod);
      }

      // Three sweeping vortex spiral arcs (cyan -> mint -> gold hints)
      for (let arm = 0; arm < 3; arm++) {
        const armBase = (arm * Math.PI * 2) / 3 - Math.PI / 2;
        if (d > 0.19 && d < 0.80) {
          const targetAngle = armBase + (d - 0.2) * 1.85;
          let diff = Math.atan2(Math.sin(angle - targetAngle), Math.cos(angle - targetAngle));
          const arcDist = Math.abs(diff) * d;
          const thickness = 0.052 * (1 - d * 0.35);
          if (arcDist < thickness + 0.06) {
            const coreAlpha = 1 - smoothstep(thickness * 0.55, thickness, arcDist);
            const fadeEnds = smoothstep(0.19, 0.28, d) * (1 - smoothstep(0.68, 0.80, d));
            const glow = Math.exp(-arcDist * 28) * 0.36 * fadeEnds;
            if (arm === 0) {
              // Electric Cyan
              addGlow(rgba, idx, 0, 240, 255, glow);
              blendPixel(rgba, idx, 0, 240, 255, coreAlpha * fadeEnds);
            } else if (arm === 1) {
              // Hyper Mint
              addGlow(rgba, idx, 34, 255, 168, glow);
              blendPixel(rgba, idx, 34, 255, 168, coreAlpha * fadeEnds);
            } else {
              // Solar Gold
              addGlow(rgba, idx, 255, 184, 0, glow * 0.9);
              blendPixel(rgba, idx, 255, 184, 0, coreAlpha * fadeEnds * 0.95);
            }
          }
        }
      }

      // Inner crisp vector chevron/diamond ship pointing up
      const shipY = ny * 1.0 + 0.02;
      const shipX = Math.abs(nx);
      const outerTri = Math.max(shipX * 1.9 + shipY * 0.95, -shipY * 1.35 + shipX * 0.45);
      if (outerTri < 0.30 && d < 0.34) {
        const edge = 1 - smoothstep(0.24, 0.285, outerTri);
        const hollow = smoothstep(0.06, 0.10, Math.abs(ny - 0.14 + shipX * 0.7));
        blendPixel(rgba, idx, 0, 240, 255, edge * (0.45 + 0.55 * hollow));
      }

      // Glowing white-cyan core star
      const coreGlow = Math.exp(-d * d * 48);
      addGlow(rgba, idx, 180, 252, 255, coreGlow * 0.95);
      const coreDot = 1 - smoothstep(0.065, 0.095, d);
      blendPixel(rgba, idx, 245, 254, 255, coreDot);

      // Orbiting XP crystal dots
      const dots = [
        { x: 0.58, y: -0.58, r: 0.055, col: [34, 255, 168] },
        { x: -0.66, y: 0.28, r: 0.048, col: [255, 184, 0] },
        { x: 0.35, y: 0.68, r: 0.042, col: [0, 240, 255] },
      ];
      for (const dot of dots) {
        const dd = Math.hypot(nx - dot.x, ny - dot.y);
        if (dd < dot.r * 3) {
          addGlow(rgba, idx, dot.col[0], dot.col[1], dot.col[2], Math.exp(-dd * 22) * 0.45);
          blendPixel(rgba, idx, dot.col[0], dot.col[1], dot.col[2], 1 - smoothstep(dot.r * 0.55, dot.r, dd));
        }
      }

      // Rounded frame border for non-maskable icons only
      if (!maskable) {
        const ux = Math.abs((x - cx) / (size * 0.5));
        const uy = Math.abs((y - cy) / (size * 0.5));
        const cornerR = 0.22;
        const dx = Math.max(ux - (1 - cornerR), 0);
        const dy = Math.max(uy - (1 - cornerR), 0);
        const roundedDist = Math.hypot(dx, dy) - cornerR;
        if (roundedDist > 0.005) {
          rgba[idx + 3] = 0;
        }
      }
    }
  }

  return encodePng(size, size, rgba);
}

const iconSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <radialGradient id="bg" cx="50%" cy="46%" r="60%">
      <stop offset="0%" stop-color="#112233"/>
      <stop offset="65%" stop-color="#0a0d16"/>
      <stop offset="100%" stop-color="#07070c"/>
    </radialGradient>
    <filter id="glow" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="8" result="blur"/>
      <feMerge>
        <feMergeNode in="blur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
  </defs>
  <rect width="512" height="512" rx="112" fill="url(#bg)"/>
  <circle cx="256" cy="256" r="186" fill="none" stroke="#00f0ff" stroke-opacity="0.32" stroke-width="5" stroke-dasharray="140 48 92 40"/>
  <g filter="url(#glow)" fill="none" stroke-linecap="round">
    <path d="M256 118 C328 118 378 182 362 260" stroke="#00f0ff" stroke-width="20"/>
    <path d="M368 318 C332 384 252 402 184 358" stroke="#22ffa8" stroke-width="20"/>
    <path d="M144 254 C140 176 188 122 256 118" stroke="#ffb800" stroke-width="18" stroke-opacity="0.92"/>
  </g>
  <polygon points="256,178 308,292 256,268 204,292" fill="#00f0ff" filter="url(#glow)"/>
  <circle cx="256" cy="252" r="16" fill="#f2feff"/>
  <circle cx="384" cy="136" r="12" fill="#22ffa8" filter="url(#glow)"/>
  <circle cx="118" cy="316" r="10" fill="#ffb800" filter="url(#glow)"/>
  <circle cx="332" cy="400" r="9" fill="#00f0ff" filter="url(#glow)"/>
</svg>
`;

fs.writeFileSync(path.join(PUBLIC_DIR, 'icon.svg'), iconSvg, 'utf8');
fs.writeFileSync(path.join(PUBLIC_DIR, 'pwa-192x192.png'), renderVortexIcon(192, false));
fs.writeFileSync(path.join(PUBLIC_DIR, 'pwa-512x512.png'), renderVortexIcon(512, false));
fs.writeFileSync(path.join(PUBLIC_DIR, 'pwa-maskable-512x512.png'), renderVortexIcon(512, true));
fs.writeFileSync(path.join(PUBLIC_DIR, 'apple-touch-icon.png'), renderVortexIcon(180, true));

console.log('Generated PWA icons successfully in public/');
