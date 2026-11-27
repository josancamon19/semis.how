import { makeCanvas, FONT_DISPLAY } from './palette.js';
import { rng } from '../lib/util.js';

// Block layout of one Blackwell Ultra die, traced from Nvidia's own floorplan figure.
// Rectangles are [x0, y0, x1, y1] in 0..1, left die. The right die is the mirror image,
// with NVLink-C2C on its outer edge instead of NVLink + PCIe.
const LEFT = [
  { id: 'pcie', type: 'pcie', r: [0.015, 0.015, 0.125, 0.2] },
  { id: 'nvlink', type: 'nvlink', r: [0.015, 0.215, 0.125, 0.985] },
  { id: 'hbmctl1', type: 'hbmctl', r: [0.145, 0.015, 0.525, 0.095] },
  { id: 'hbmctl2', type: 'hbmctl', r: [0.545, 0.015, 0.925, 0.095] },
  { id: 'gpc1', type: 'gpc', r: [0.145, 0.115, 0.455, 0.445] },
  { id: 'l2a', type: 'l2', r: [0.47, 0.115, 0.6, 0.445] },
  { id: 'gpc2', type: 'gpc', r: [0.615, 0.115, 0.925, 0.445] },
  { id: 'giga', type: 'giga', r: [0.145, 0.462, 0.79, 0.538] },
  { id: 'nvdec', type: 'nvdec', r: [0.805, 0.462, 0.925, 0.538] },
  { id: 'gpc3', type: 'gpc', r: [0.145, 0.555, 0.455, 0.885] },
  { id: 'l2b', type: 'l2', r: [0.47, 0.555, 0.6, 0.885] },
  { id: 'gpc4', type: 'gpc', r: [0.615, 0.555, 0.925, 0.885] },
  { id: 'hbmctl3', type: 'hbmctl', r: [0.145, 0.905, 0.525, 0.985] },
  { id: 'hbmctl4', type: 'hbmctl', r: [0.545, 0.905, 0.925, 0.985] },
  { id: 'hbi', type: 'hbi', r: [0.94, 0.015, 0.985, 0.985] },
];

const mirror = (r) => [1 - r[2], r[1], 1 - r[0], r[3]];

const RIGHT = LEFT.filter((b) => b.type !== 'pcie' && b.type !== 'nvlink')
  .map((b) => ({ ...b, r: mirror(b.r) }))
  .concat([{ id: 'c2c', type: 'c2c', r: mirror([0.015, 0.015, 0.125, 0.985]) }]);

export const DIE_LAYOUT = { L: LEFT, R: RIGHT };

const STYLE = {
  gpc: { base: '#4a3486', label: 'GPC', sub: '20 SMs' },
  l2: { base: '#255a86', label: 'L2 cache', vertical: true },
  hbmctl: { base: '#1b7a72', label: 'HBM ctrl' },
  giga: { base: '#6a3470', label: 'GigaThread engine + MIG control' },
  nvdec: { base: '#9c4571', label: 'NVDEC' },
  nvlink: { base: '#a07a25', label: 'NVLink', vertical: true },
  c2c: { base: '#a07a25', label: 'NVLink-C2C', vertical: true },
  pcie: { base: '#b8902f', label: 'PCIe 6' },
  hbi: { base: '#d0a637', label: 'NV-HBI', vertical: true },
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function pattern(ctx, type, x, y, w, h, rand) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  switch (type) {
    case 'gpc': {
      // 4 x 5 streaming multiprocessors, each with four tensor cores.
      const cols = 4;
      const rows = 5;
      const pad = 9;
      const tw = (w - pad * (cols + 1)) / cols;
      const th = (h - pad * (rows + 1)) / rows;
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const tx = x + pad + i * (tw + pad);
          const ty = y + pad + j * (th + pad);
          ctx.fillStyle = '#6a4fb0';
          roundRect(ctx, tx, ty, tw, th, 5);
          ctx.fill();
          ctx.strokeStyle = '#917ad8';
          ctx.lineWidth = 2;
          ctx.stroke();
          const s = Math.min(tw, th * 0.5) * 0.3;
          ctx.fillStyle = '#c3b1ef';
          for (let k = 0; k < 4; k++) {
            ctx.fillRect(tx + tw * 0.12 + k * (tw * 0.2), ty + th * 0.14, s * 0.62, th * 0.3);
          }
          ctx.strokeStyle = '#3a2970';
          ctx.lineWidth = 2;
          for (let k = 0; k < 3; k++) {
            const ly = ty + th * (0.6 + k * 0.12);
            ctx.beginPath();
            ctx.moveTo(tx + tw * 0.12, ly);
            ctx.lineTo(tx + tw * 0.88, ly);
            ctx.stroke();
          }
        }
      }
      break;
    }
    case 'l2': {
      ctx.strokeStyle = '#4f86bb';
      ctx.lineWidth = 2;
      for (let ly = y + 6; ly < y + h; ly += 7) {
        ctx.beginPath();
        ctx.moveTo(x + 6, ly);
        ctx.lineTo(x + w - 6, ly);
        ctx.stroke();
      }
      ctx.strokeStyle = '#1b4468';
      ctx.lineWidth = 5;
      for (let k = 1; k < 4; k++) {
        ctx.beginPath();
        ctx.moveTo(x, y + (h * k) / 4);
        ctx.lineTo(x + w, y + (h * k) / 4);
        ctx.stroke();
      }
      break;
    }
    case 'hbmctl': {
      ctx.strokeStyle = '#39a79c';
      ctx.lineWidth = 3;
      for (let lx = x + 6; lx < x + w; lx += 11) {
        ctx.beginPath();
        ctx.moveTo(lx, y + 5);
        ctx.lineTo(lx, y + h - 5);
        ctx.stroke();
      }
      break;
    }
    case 'giga':
    case 'nvdec': {
      ctx.fillStyle = type === 'giga' ? '#8a4d90' : '#bb6190';
      for (let k = 0; k < (w * h) / 900; k++) {
        ctx.fillRect(x + rand() * w, y + rand() * h, 6 + rand() * 26, 4 + rand() * 12);
      }
      break;
    }
    case 'nvlink':
    case 'c2c':
    case 'pcie': {
      ctx.strokeStyle = '#d3ad52';
      ctx.lineWidth = 4;
      for (let ly = y + 8; ly < y + h; ly += 14) {
        ctx.beginPath();
        ctx.moveTo(x + 6, ly);
        ctx.lineTo(x + w - 6, ly);
        ctx.stroke();
      }
      break;
    }
    case 'hbi': {
      ctx.strokeStyle = '#f0cf6e';
      ctx.lineWidth = 3;
      for (let ly = y + 5; ly < y + h; ly += 8) {
        ctx.beginPath();
        ctx.moveTo(x + 3, ly);
        ctx.lineTo(x + w - 3, ly);
        ctx.stroke();
      }
      break;
    }
    default:
  }
  ctx.restore();
}

function label(ctx, st, x, y, w, h) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.save();
  ctx.translate(cx, cy);
  let bw = w;
  let bh = h;
  if (st.vertical) {
    ctx.rotate(-Math.PI / 2);
    bw = h;
    bh = w;
  }
  let size = Math.min(bh * 0.52, 120);
  ctx.font = `700 ${size}px ${FONT_DISPLAY}`;
  const fit = (bw * 0.86) / ctx.measureText(st.label).width;
  if (fit < 1) size *= fit;
  size = Math.max(size, 20);
  ctx.font = `700 ${size}px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const tw = ctx.measureText(st.label).width;
  const subSize = size * 0.42;
  const plateH = size * (st.sub ? 1.75 : 1.16);
  ctx.fillStyle = 'rgba(16,14,26,0.62)';
  roundRect(ctx, -tw / 2 - size * 0.3, -plateH / 2, tw + size * 0.6, plateH, size * 0.16);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillText(st.label, 0, st.sub ? -size * 0.22 : size * 0.04);
  if (st.sub) {
    ctx.font = `600 ${subSize}px ${FONT_DISPLAY}`;
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillText(st.sub, 0, size * 0.5);
  }
  ctx.restore();
}

const W = 1404;
const H = 1612;

export function drawFloorplan(side) {
  const [cv, ctx] = makeCanvas(W, H);
  paint(ctx, side);
  return cv;
}

/**
 * One part of the floorplan, redrawn sharp at a higher magnification. `rect` is
 * [x0, y0, x1, y1] in 0..1 of the die; the canvas comes out `width` pixels wide.
 */
export function drawFloorplanRegion(side, rect, width, { labels = true } = {}) {
  const k = width / ((rect[2] - rect[0]) * W);
  const [cv, ctx] = makeCanvas(Math.round(width), Math.round((rect[3] - rect[1]) * H * k));
  ctx.scale(k, k);
  ctx.translate(-rect[0] * W, -rect[1] * H);
  paint(ctx, side, labels);
  ctx.setTransform(1, 0, 0, 1, 0, 0); // hand the canvas back in its own pixels
  return cv;
}

function paint(ctx, side, labels = true) {
  const rand = rng(side === 'L' ? 11 : 23);
  ctx.fillStyle = '#1d1b28';
  ctx.fillRect(0, 0, W, H);
  // routing haze between the blocks
  ctx.strokeStyle = 'rgba(140,130,190,0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 520; i++) {
    const x = rand() * W;
    const y = rand() * H;
    ctx.beginPath();
    ctx.moveTo(x, y);
    if (rand() > 0.5) ctx.lineTo(x + 20 + rand() * 90, y);
    else ctx.lineTo(x, y + 20 + rand() * 90);
    ctx.stroke();
  }
  for (const b of DIE_LAYOUT[side]) {
    const st = STYLE[b.type];
    const x = b.r[0] * W;
    const y = b.r[1] * H;
    const w = (b.r[2] - b.r[0]) * W;
    const h = (b.r[3] - b.r[1]) * H;
    ctx.fillStyle = st.base;
    ctx.fillRect(x, y, w, h);
    pattern(ctx, b.type, x, y, w, h, rand);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
    if (labels) label(ctx, st, x, y, w, h);
  }
  ctx.strokeStyle = '#77708f';
  ctx.lineWidth = 8;
  ctx.strokeRect(5, 5, W - 10, H - 10);
}

/** Which block of a die sits under a point given in 0..1 canvas coordinates. */
export function blockAt(side, cx, cy) {
  for (const b of DIE_LAYOUT[side]) {
    if (cx >= b.r[0] && cx <= b.r[2] && cy >= b.r[1] && cy <= b.r[3]) return b;
  }
  return null;
}
