   import { PDFDocument, degrees, rgb, StandardFonts } from 'pdf-lib';
import sharp, { OutputInfo } from 'sharp';

export interface ResumeData {
  fullName: string;
  phone: string;
  email: string;
  address: string;
  summary?: string;
  education: {
    degree: string;
    institution: string;
    year: string;
    grade?: string;
  }[];
  experience: {
    role: string;
    company: string;
    duration: string;
    details?: string;
  }[];
  skills: string[];
}

export interface AutoCropBox {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  cropped: boolean;
  removedAreaPercent: number;
}

/**
 * Estimates document/card tilt angle (-16..+16 deg) via folded gradient orientation histogram.
 * Returns counter-rotation deskew angle (e.g. -8 to straighten a +8 deg tilted doc), or 0 if straight/uncertain.
 */
export function estimateSkewAngleFromRgba(
  rgba: Uint8Array | Uint8ClampedArray,
  dw: number,
  dh: number
): number {
  if (dw < 40 || dh < 40) return 0;
  const total = dw * dh;
  const lum1 = new Float32Array(total);
  const lum2 = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    const p = i * 4;
    lum1[i] = rgba[p + 3] < 20 ? -1 : 0.299 * rgba[p] + 0.587 * rgba[p + 1] + 0.114 * rgba[p + 2];
  }

  // Two-pass separable binomial blur suppresses pixel-staircase quantization on tilted edges
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < dh; y++) {
      for (let x = 0; x < dw; x++) {
        const i = y * dw + x;
        if (lum1[i] < 0) {
          lum2[i] = -1;
          continue;
        }
        const a = lum1[y * dw + Math.max(0, x - 1)];
        const b = lum1[i];
        const c = lum1[y * dw + Math.min(dw - 1, x + 1)];
        lum2[i] = a < 0 || c < 0 ? b : (a + 2 * b + c) * 0.25;
      }
    }
    for (let y = 0; y < dh; y++) {
      for (let x = 0; x < dw; x++) {
        const i = y * dw + x;
        if (lum2[i] < 0) {
          lum1[i] = -1;
          continue;
        }
        const a = lum2[Math.max(0, y - 1) * dw + x];
        const b = lum2[i];
        const c = lum2[Math.min(dh - 1, y + 1) * dw + x];
        lum1[i] = a < 0 || c < 0 ? b : (a + 2 * b + c) * 0.25;
      }
    }
  }

  const bins = new Float32Array(180);
  let edgeCount = 0;
  const y0 = Math.max(2, Math.floor(dh * 0.04));
  const y1 = Math.min(dh - 2, Math.ceil(dh * 0.96));
  const x0 = Math.max(2, Math.floor(dw * 0.04));
  const x1 = Math.min(dw - 2, Math.ceil(dw * 0.96));

  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const idx = y * dw + x;
      if (lum1[idx] < 0) continue;
      const lL = lum1[idx - 1];
      const lR = lum1[idx + 1];
      const lU = lum1[idx - dw];
      const lD = lum1[idx + dw];
      if (lL < 0 || lR < 0 || lU < 0 || lD < 0) continue;
      const gx = (lR - lL) * 0.5;
      const gy = (lD - lU) * 0.5;
      const mag = Math.hypot(gx, gy);
      if (mag < 8) continue;

      let deg = (Math.atan2(gy, gx) * 180) / Math.PI;
      while (deg <= -45) deg += 90;
      while (deg > 45) deg -= 90;
      const b = Math.min(179, Math.max(0, Math.floor((deg + 45) * 2)));
      bins[b] += mag;
      edgeCount++;
    }
  }

  if (edgeCount < 110) return 0;

  const smooth = new Float32Array(180);
  for (let i = 0; i < 180; i++) {
    const g = (k: number) => bins[(i + k + 180) % 180];
    smooth[i] = g(-2) * 0.3 + g(-1) * 0.7 + g(0) + g(1) * 0.7 + g(2) * 0.3;
  }

  const sorted = Array.from(smooth).sort((a, b) => a - b);
  const medE = sorted[Math.floor(sorted.length / 2)] || 1;

  let zeroE = 0;
  for (let b = 87; b <= 93; b++) {
    if (smooth[b] > zeroE) zeroE = smooth[b];
  }

  let bestIdx = -1;
  let bestE = 0;
  for (let b = 58; b <= 122; b++) {
    if (b >= 87 && b <= 93) continue;
    if (smooth[b] > bestE) {
      bestE = smooth[b];
      bestIdx = b;
    }
  }
  if (bestIdx < 0) return 0;

  const oppCenter = 180 - bestIdx;
  let oppE = 0;
  for (let d = -3; d <= 3; d++) {
    const ob = (oppCenter + d + 180) % 180;
    if (smooth[ob] > oppE) oppE = smooth[ob];
  }

  if (bestE > medE * 2.8 && bestE > zeroE * 1.45 && bestE > oppE * 1.35) {
    let wSum = 0;
    let wAng = 0;
    for (let d = -3; d <= 3; d++) {
      const b = bestIdx + d;
      if (b >= 56 && b <= 124) {
        const ang = (b + 0.5) / 2 - 45;
        wSum += bins[b];
        wAng += ang * bins[b];
      }
    }
    const tiltDeg = wSum > 0 ? wAng / wSum : (bestIdx + 0.5) / 2 - 45;
    return Math.round(-tiltDeg * 2) / 2;
  }
  return 0;
}

/**
 * Trims leftover transparent rotation triangles inside an already-rotated RGBA image
 * to produce the tightest opaque edge-to-edge rectangle with zero blank corner wedges.
 */
export function computeOpaqueInscribedBoxFromRgba(
  rgba: Uint8Array | Uint8ClampedArray,
  pw: number,
  ph: number,
  origW: number,
  origH: number
): AutoCropBox {
  const isOpaqueEdgeRow = (y: number, a0: number, a1: number) => {
    let trans = 0;
    const span = a1 - a0 + 1;
    for (let x = a0; x <= a1; x++) {
      if (rgba[(y * pw + x) * 4 + 3] < 210) trans++;
    }
    return trans / Math.max(1, span);
  };
  const isOpaqueEdgeCol = (x: number, b0: number, b1: number) => {
    let trans = 0;
    const span = b1 - b0 + 1;
    for (let y = b0; y <= b1; y++) {
      if (rgba[(y * pw + x) * 4 + 3] < 210) trans++;
    }
    return trans / Math.max(1, span);
  };

  let x0 = 0;
  let x1 = pw - 1;
  let y0 = 0;
  let y1 = ph - 1;
  if (
    Math.max(
      isOpaqueEdgeRow(y0, x0, x1),
      isOpaqueEdgeRow(y1, x0, x1),
      isOpaqueEdgeCol(x0, y0, y1),
      isOpaqueEdgeCol(x1, y0, y1)
    ) <= 0.015
  ) {
    return { sx: 0, sy: 0, sw: origW, sh: origH, cropped: false, removedAreaPercent: 0 };
  }

  while (x1 - x0 > pw * 0.35 && y1 - y0 > ph * 0.35) {
    const rTop = isOpaqueEdgeRow(y0, x0, x1);
    const rBot = isOpaqueEdgeRow(y1, x0, x1);
    const rLeft = isOpaqueEdgeCol(x0, y0, y1);
    const rRight = isOpaqueEdgeCol(x1, y0, y1);
    const mx = Math.max(rTop, rBot, rLeft, rRight);
    if (mx <= 0.015) break;
    if (rTop >= mx) y0++;
    else if (rBot >= mx) y1--;
    else if (rLeft >= mx) x0++;
    else x1--;
  }

  const sx = Math.min(origW - 10, Math.max(0, Math.ceil((x0 * origW) / pw) + 1));
  const sy = Math.min(origH - 10, Math.max(0, Math.ceil((y0 * origH) / ph) + 1));
  const ex = Math.max(sx + 10, Math.min(origW, Math.floor(((x1 + 1) * origW) / pw) - 1));
  const ey = Math.max(sy + 10, Math.min(origH, Math.floor(((y1 + 1) * origH) / ph) - 1));
  const sw = ex - sx;
  const sh = ey - sy;
  if (sw < origW * 0.35 || sh < origH * 0.35) {
    return { sx: 0, sy: 0, sw: origW, sh: origH, cropped: false, removedAreaPercent: 0 };
  }
  const removedAreaPercent = Math.max(0, Math.round((1 - (sw * sh) / (origW * origH)) * 100));
  return { sx, sy, sw, sh, cropped: removedAreaPercent >= 2, removedAreaPercent };
}

/**
 * Shared Pure RGBA Smart Auto-Crop Engine:
 * Stage 1: Border-zone sampling + 4-connected BFS flood-fill removes any unwanted outer surface
 *          (wooden desk, bedsheet, dark floor, solid margins, screenshot bars, or rotated diamond margin).
 * Stage 2: Inner uniform scanner whitespace / black bar row-col trim removes remaining empty borders.
 */
export function computeAutoCropBoxFromRgba(
  rgba: Uint8Array | Uint8ClampedArray,
  dw: number,
  dh: number,
  origW: number = dw,
  origH: number = dh
): AutoCropBox {
  if (dw < 16 || dh < 16 || origW < 16 || origH < 16) {
    return { sx: 0, sy: 0, sw: origW, sh: origH, cropped: false, removedAreaPercent: 0 };
  }

  const totalPixels = dw * dh;
  const lum = new Float32Array(totalPixels);
  const grad = new Float32Array(totalPixels);

  for (let i = 0; i < totalPixels; i++) {
    const p = i * 4;
    lum[i] = 0.299 * rgba[p] + 0.587 * rgba[p + 1] + 0.114 * rgba[p + 2];
  }

  for (let y = 0; y < dh; y++) {
    const yPrev = Math.max(0, y - 1);
    const yNext = Math.min(dh - 1, y + 1);
    for (let x = 0; x < dw; x++) {
      const idx = y * dw + x;
      if (rgba[idx * 4 + 3] < 20) {
        grad[idx] = 0;
        continue;
      }
      const xPrev = Math.max(0, x - 1);
      const xNext = Math.min(dw - 1, x + 1);
      const pL = (y * dw + xPrev) * 4;
      const pR = (y * dw + xNext) * 4;
      const pU = (yPrev * dw + x) * 4;
      const pD = (yNext * dw + x) * 4;
      const gx =
        rgba[pL + 3] < 20 || rgba[pR + 3] < 20
          ? 0
          : (Math.abs(rgba[pR] - rgba[pL]) +
              Math.abs(rgba[pR + 1] - rgba[pL + 1]) +
              Math.abs(rgba[pR + 2] - rgba[pL + 2])) /
            3;
      const gy =
        rgba[pU + 3] < 20 || rgba[pD + 3] < 20
          ? 0
          : (Math.abs(rgba[pD] - rgba[pU]) +
              Math.abs(rgba[pD + 1] - rgba[pU + 1]) +
              Math.abs(rgba[pD + 2] - rgba[pU + 2])) /
            3;
      grad[idx] = (gx + gy) * 0.5;
    }
  }

  const bgColorDist = (r1: number, g1: number, b1: number, r2: number, g2: number, b2: number) => {
    const lum1 = 0.299 * r1 + 0.587 * g1 + 0.114 * b1;
    const lum2 = 0.299 * r2 + 0.587 * g2 + 0.114 * b2;
    const dLum = Math.abs(lum1 - lum2);
    const dChroma = Math.hypot((r1 - g1) - (r2 - g2), (g1 - b1) - (g2 - b2));
    return dChroma * 0.85 + dLum * 0.65;
  };

  // Sample 8 perimeter zones — if rotated transparent corners exist, ray-march inward to actual opaque diamond border
  const ps = Math.max(4, Math.min(16, Math.round(Math.min(dw, dh) * 0.065)));
  const rawAnchors = [
    { ax: ps * 0.5, ay: ps * 0.5 },
    { ax: dw - ps * 0.5, ay: ps * 0.5 },
    { ax: ps * 0.5, ay: dh - ps * 0.5 },
    { ax: dw - ps * 0.5, ay: dh - ps * 0.5 },
    { ax: dw * 0.5, ay: ps * 0.5 },
    { ax: dw * 0.5, ay: dh - ps * 0.5 },
    { ax: ps * 0.5, ay: dh * 0.5 },
    { ax: dw - ps * 0.5, ay: dh * 0.5 },
  ];
  const zonesRects = rawAnchors.map(({ ax, ay }) => {
    const dirX = dw * 0.5 - ax;
    const dirY = dh * 0.5 - ay;
    const steps = 28;
    let cx = ax;
    let cy = ay;
    for (let s = 0; s <= steps; s++) {
      const tx = Math.min(dw - 1, Math.max(0, Math.round(ax + (dirX * s) / steps)));
      const ty = Math.min(dh - 1, Math.max(0, Math.round(ay + (dirY * s) / steps)));
      if (rgba[(ty * dw + tx) * 4 + 3] >= 20) {
        cx = Math.min(dw - ps * 0.5, Math.max(ps * 0.5, tx + (dirX === 0 ? 0 : Math.sign(dirX) * ps * 0.25)));
        cy = Math.min(dh - ps * 0.5, Math.max(ps * 0.5, ty + (dirY === 0 ? 0 : Math.sign(dirY) * ps * 0.25)));
        break;
      }
    }
    return {
      x0: Math.max(0, Math.round(cx - ps * 0.5)),
      y0: Math.max(0, Math.round(cy - ps * 0.5)),
      x1: Math.min(dw, Math.round(cx + ps * 0.5)),
      y1: Math.min(dh, Math.round(cy + ps * 0.5)),
    };
  });

  interface PerimeterZone {
    cx: number;
    cy: number;
    r: number;
    g: number;
    b: number;
    zoneTol: number;
    stepTol: number;
    isClean: boolean;
  }

  const zones: PerimeterZone[] = zonesRects.map((rect) => {
    const rs: number[] = [];
    const gs: number[] = [];
    const bs: number[] = [];
    let highGradCount = 0;
    let total = 0;

    for (let y = rect.y0; y < rect.y1; y++) {
      for (let x = rect.x0; x < rect.x1; x++) {
        const idx = y * dw + x;
        const p = idx * 4;
        if (rgba[p + 3] < 20) continue;
        total++;
        rs.push(rgba[p]);
        gs.push(rgba[p + 1]);
        bs.push(rgba[p + 2]);
        if (grad[idx] > 28) highGradCount++;
      }
    }

    if (rs.length < 4) {
      return {
        cx: (rect.x0 + rect.x1) / 2,
        cy: (rect.y0 + rect.y1) / 2,
        r: 255,
        g: 255,
        b: 255,
        zoneTol: 44,
        stepTol: 32,
        isClean: false,
      };
    }

    rs.sort((a, b) => a - b);
    gs.sort((a, b) => a - b);
    bs.sort((a, b) => a - b);
    const mid = Math.floor(rs.length / 2);
    const medR = rs[mid];
    const medG = gs[mid];
    const medB = bs[mid];

    const devs: number[] = [];
    for (let i = 0; i < rs.length; i++) {
      devs.push(bgColorDist(rs[i], gs[i], bs[i], medR, medG, medB));
    }
    devs.sort((a, b) => a - b);
    const mad = devs[Math.floor(devs.length / 2)] || 0;
    const edgeRatio = highGradCount / Math.max(1, total);

    const isClean = edgeRatio < 0.42 && mad < 54;
    return {
      cx: (rect.x0 + rect.x1) / 2,
      cy: (rect.y0 + rect.y1) / 2,
      r: medR,
      g: medG,
      b: medB,
      zoneTol: Math.min(92, Math.max(36, 32 + mad * 2.4)),
      stepTol: Math.min(54, Math.max(26, 22 + mad * 1.6)),
      isClean,
    };
  });

  // Prune isolated single-edge foreground blocks (e.g. dark coat/shirt touching bottom edge of portrait)
  for (let zi = 0; zi < zones.length; zi++) {
    const z = zones[zi];
    if (!z.isClean) continue;
    const zLum = 0.299 * z.r + 0.587 * z.g + 0.114 * z.b;
    const zSat = Math.max(z.r, z.g, z.b) - Math.min(z.r, z.g, z.b);
    if ((zLum > 218 || zLum < 38) && zSat < 22) continue;
    const hasPeer = zones.some(
      (o, oi) =>
        oi !== zi &&
        o.isClean &&
        bgColorDist(z.r, z.g, z.b, o.r, o.g, o.b) <= 58
    );
    if (!hasPeer) z.isClean = false;
  }

  const cleanZones = zones.filter((z) => z.isClean);

  // Stage 1: Seeded Shadow-Invariant BFS Outer Background Flood-Fill
  const bgMask = new Uint8Array(totalPixels);
  const ownerZone = new Int8Array(totalPixels).fill(-1);
  const queueX: number[] = [];
  const queueY: number[] = [];
  let qHead = 0;

  if (cleanZones.length >= 2) {
    const pickZoneForEdge = (x: number, y: number): number => {
      let bestIdx = -1;
      let bestScore = Infinity;
      const p = (y * dw + x) * 4;
      for (let zi = 0; zi < zones.length; zi++) {
        const z = zones[zi];
        if (!z.isClean) continue;
        const cDist = rgba[p + 3] < 20 ? 0 : bgColorDist(rgba[p], rgba[p + 1], rgba[p + 2], z.r, z.g, z.b);
        if (cDist <= z.zoneTol) {
          const score = cDist + Math.hypot(x - z.cx, y - z.cy) * 0.2;
          if (score < bestScore) {
            bestScore = score;
            bestIdx = zi;
          }
        }
      }
      return bestIdx;
    };

    const trySeed = (x: number, y: number) => {
      const idx = y * dw + x;
      if (bgMask[idx] === 1) return;
      const p = idx * 4;
      if (rgba[p + 3] < 20) {
        bgMask[idx] = 1;
        return;
      }
      if (grad[idx] > 38) return;
      const zi = pickZoneForEdge(x, y);
      if (zi >= 0) {
        bgMask[idx] = 1;
        ownerZone[idx] = zi;
        queueX.push(x);
        queueY.push(y);
      }
    };

    for (let x = 0; x < dw; x++) {
      trySeed(x, 0);
      trySeed(x, dh - 1);
    }
    for (let y = 1; y < dh - 1; y++) {
      trySeed(0, y);
      trySeed(dw - 1, y);
    }

    const dirs4 = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    for (let y = 0; y < dh; y++) {
      for (let x = 0; x < dw; x++) {
        const idx = y * dw + x;
        if (rgba[idx * 4 + 3] >= 20) continue;
        bgMask[idx] = 1;
        for (const [dx, dy] of dirs4) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && nx < dw && ny >= 0 && ny < dh && rgba[(ny * dw + nx) * 4 + 3] >= 20) {
            trySeed(nx, ny);
          }
        }
      }
    }

    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];

    while (qHead < queueX.length) {
      const cx = queueX[qHead];
      const cy = queueY[qHead];
      qHead++;

      const cIdx = cy * dw + cx;
      const cp = cIdx * 4;
      const zi = ownerZone[cIdx];
      const z = zones[Math.max(0, zi)];

      for (const [dx, dy] of dirs) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx < 0 || nx >= dw || ny < 0 || ny >= dh) continue;
        const nIdx = ny * dw + nx;
        if (bgMask[nIdx] !== 0) continue;

        const np = nIdx * 4;
        if (rgba[np + 3] < 20) {
          bgMask[nIdx] = 1;
          ownerZone[nIdx] = zi;
          queueX.push(nx);
          queueY.push(ny);
          continue;
        }

        if (grad[nIdx] > 38) continue;
        if (bgColorDist(rgba[np], rgba[np + 1], rgba[np + 2], z.r, z.g, z.b) > z.zoneTol) continue;

        const distStep =
          rgba[cp + 3] < 20
            ? 0
            : bgColorDist(rgba[np], rgba[np + 1], rgba[np + 2], rgba[cp], rgba[cp + 1], rgba[cp + 2]);
        if (distStep > z.stepTol) continue;

        bgMask[nIdx] = 1;
        ownerZone[nIdx] = zi;
        queueX.push(nx);
        queueY.push(ny);
      }
    }
  }

  // Row/Col foreground counts from Stage 1 with outlier speck rejection + slanted-corner stepback
  const rowFg = new Int32Array(dh);
  const colFg = new Int32Array(dw);
  for (let y = 0; y < dh; y++) {
    for (let x = 0; x < dw; x++) {
      const idx = y * dw + x;
      if (bgMask[idx] === 0 && rgba[idx * 4 + 3] >= 20) {
        rowFg[y]++;
        colFg[x]++;
      }
    }
  }

  const minColBody = Math.max(3, Math.round(dh * 0.03));
  const minRowBody = Math.max(3, Math.round(dw * 0.03));
  let totalFgCount = 0;
  for (let x = 0; x < dw; x++) totalFgCount += colFg[x];

  const findEdge = (arr: Int32Array, len: number, bodyThresh: number, fromStart: boolean): number => {
    let idx = fromStart ? 0 : len - 1;
    const step = fromStart ? 1 : -1;
    const edgeLimit = fromStart ? Math.floor(len * 0.42) : Math.ceil(len * 0.58);
    while (fromStart ? idx < len - 1 : idx > 0) {
      while ((fromStart ? idx < len - 1 : idx > 0) && arr[idx] < bodyThresh) idx += step;
      if (fromStart ? idx >= edgeLimit : idx <= edgeLimit) break;

      let scan = idx;
      let runMass = 0;
      let emptyStreak = 0;
      let hitGap = false;
      while (fromStart ? scan < len : scan >= 0) {
        if (arr[scan] >= 1) {
          runMass += arr[scan];
          emptyStreak = 0;
        } else {
          emptyStreak++;
          if (emptyStreak >= 2) {
            hitGap = true;
            break;
          }
        }
        scan += step;
      }

      if (hitGap && (fromStart ? scan < len * 0.35 : scan > len * 0.65) && runMass < totalFgCount * 0.015) {
        idx = scan;
        continue;
      }
      break;
    }
    while ((fromStart ? idx > 0 : idx < len - 1) && arr[idx - step] >= 1) idx -= step;
    return idx;
  };

  let minX = findEdge(colFg, dw, minColBody, true);
  let maxX = Math.max(minX, findEdge(colFg, dw, minColBody, false));
  let minY = findEdge(rowFg, dh, minRowBody, true);
  let maxY = Math.max(minY, findEdge(rowFg, dh, minRowBody, false));

  // Stage 2: Peel any remaining off-white or dark scanner/screenshot bars (including mobile status/nav chrome)
  const checkUniformRowOrCol = (isRow: boolean, pos: number, a0: number, a1: number, isWhite: boolean): boolean => {
    let fg = 0;
    const span = a1 - a0 + 1;
    const allowedSpecks = Math.max(1, Math.floor(span * 0.015));
    for (let t = a0; t <= a1; t++) {
      const idx = isRow ? pos * dw + t : t * dw + pos;
      const p = idx * 4;
      if (rgba[p + 3] < 20) continue;
      const sat = Math.max(Math.abs(rgba[p] - rgba[p + 1]), Math.abs(rgba[p + 1] - rgba[p + 2]));
      const isMatchBg = isWhite ? lum[idx] > 212 && sat < 22 : lum[idx] < 40 && sat < 24;
      if (!isMatchBg) fg++;
      if (fg > allowedSpecks) return false;
    }
    return true;
  };

  // Handle mobile phone screenshots (9:16 status/nav bar icons sitting above empty letterbox margins)
  const findUniformBandPastChrome = (fromTop: boolean, isWhite: boolean): number | null => {
    const chromeMax = Math.min(Math.floor(dh * 0.09), Math.floor((maxY - minY) * 0.25));
    const minBand = Math.max(8, Math.round(dh * 0.04));
    let consecUniform = 0;
    let maxHeaderNonBg = 0;
    const totalLimit = chromeMax + minBand;
    for (let step = 0; step < totalLimit; step++) {
      const y = fromTop ? minY + step : maxY - step;
      let nonBg = 0;
      const span = maxX - minX + 1;
      for (let x = minX; x <= maxX; x++) {
        const idx = y * dw + x;
        const p = idx * 4;
        if (rgba[p + 3] < 20) continue;
        const sat = Math.max(Math.abs(rgba[p] - rgba[p + 1]), Math.abs(rgba[p + 1] - rgba[p + 2]));
        const ok = isWhite ? lum[idx] > 212 && sat < 22 : lum[idx] < 40 && sat < 24;
        if (!ok) nonBg++;
      }
      if (nonBg <= Math.max(1, Math.floor(span * 0.015))) {
        consecUniform++;
        if (consecUniform >= minBand && maxHeaderNonBg <= span * 0.48) {
          return y;
        }
      } else {
        if (step >= chromeMax) return null;
        consecUniform = 0;
        if (nonBg > maxHeaderNonBg) maxHeaderNonBg = nonBg;
      }
    }
    return null;
  };

  const edgeMedLum = (row: number): number => {
    const vals: number[] = [];
    const stride = Math.max(1, Math.floor((maxX - minX + 1) / 24));
    for (let x = minX; x <= maxX; x += stride) {
      if (rgba[(row * dw + x) * 4 + 3] >= 20) vals.push(lum[row * dw + x]);
    }
    vals.sort((a, b) => a - b);
    return vals[Math.floor(vals.length / 2)] ?? 128;
  };

  const outerRowPolarity = (row: number, isWhite: boolean): boolean => {
    if (minX <= 3 && maxX >= dw - 4) return true;
    let xL = 0;
    while (xL < dw && rgba[(row * dw + xL) * 4 + 3] < 20) xL++;
    let xR = dw - 1;
    while (xR >= 0 && rgba[(row * dw + xR) * 4 + 3] < 20) xR--;
    if (xL >= xR) return true;
    const pL = (row * dw + xL) * 4;
    const pR = (row * dw + xR) * 4;
    const satL = Math.max(Math.abs(rgba[pL] - rgba[pL + 1]), Math.abs(rgba[pL + 1] - rgba[pL + 2]));
    const satR = Math.max(Math.abs(rgba[pR] - rgba[pR + 1]), Math.abs(rgba[pR + 1] - rgba[pR + 2]));
    return isWhite
      ? lum[row * dw + xL] > 210 && lum[row * dw + xR] > 210 && satL < 24 && satR < 24
      : lum[row * dw + xL] < 45 && lum[row * dw + xR] < 45 && satL < 26 && satR < 26;
  };

  const cTopLum = edgeMedLum(minY);
  const cBotLum = edgeMedLum(maxY);
  const isTallScreenOrDarkViewer = dh / dw >= 1.45 || cTopLum < 45 || cBotLum < 45;
  if (isTallScreenOrDarkViewer) {
    if (minY <= Math.ceil(dh * 0.09) && cTopLum > 212 && outerRowPolarity(minY, true)) {
      const past = findUniformBandPastChrome(true, true);
      if (past !== null) minY = past;
    } else if (minY <= Math.ceil(dh * 0.09) && cTopLum < 42 && outerRowPolarity(minY, false)) {
      const past = findUniformBandPastChrome(true, false);
      if (past !== null) minY = past;
    }
    if (maxY >= Math.floor(dh * 0.91) && cBotLum > 212 && outerRowPolarity(maxY, true)) {
      const past = findUniformBandPastChrome(false, true);
      if (past !== null) maxY = past;
    } else if (maxY >= Math.floor(dh * 0.91) && cBotLum < 42 && outerRowPolarity(maxY, false)) {
      const past = findUniformBandPastChrome(false, false);
      if (past !== null) maxY = past;
    }
  }

  const reTopLum = edgeMedLum(minY);
  const reBotLum = edgeMedLum(maxY);
  if ((reTopLum > 212 && outerRowPolarity(minY, true)) || (reBotLum > 212 && outerRowPolarity(maxY, true))) {
    while (minY < maxY - 10 && outerRowPolarity(minY, true) && checkUniformRowOrCol(true, minY, minX, maxX, true)) minY++;
    while (maxY > minY + 10 && outerRowPolarity(maxY, true) && checkUniformRowOrCol(true, maxY, minX, maxX, true)) maxY--;
    if (minY <= 3 && maxY >= dh - 4) {
      while (minX < maxX - 10 && checkUniformRowOrCol(false, minX, minY, maxY, true)) minX++;
      while (maxX > minX + 10 && checkUniformRowOrCol(false, maxX, minY, maxY, true)) maxX--;
    }
  } else if ((reTopLum < 40 && outerRowPolarity(minY, false)) || (reBotLum < 40 && outerRowPolarity(maxY, false))) {
    while (minY < maxY - 10 && outerRowPolarity(minY, false) && checkUniformRowOrCol(true, minY, minX, maxX, false)) minY++;
    while (maxY > minY + 10 && outerRowPolarity(maxY, false) && checkUniformRowOrCol(true, maxY, minX, maxX, false)) maxY--;
    if (minY <= 3 && maxY >= dh - 4) {
      while (minX < maxX - 10 && checkUniformRowOrCol(false, minX, minY, maxY, false)) minX++;
      while (maxX > minX + 10 && checkUniformRowOrCol(false, maxX, minY, maxY, false)) maxX--;
    }
  }

  // Stage 3 Fallback: 2-palette outer-border surround isolation (works on light wood, marble, bedsheets, rotated edges, & colored ID cards)
  if (maxX - minX + 1 >= dw * 0.92 && maxY - minY + 1 >= dh * 0.92) {
    const ringDepth = Math.max(2, Math.round(Math.min(dw, dh) * 0.03));
    const samplePx = (x: number, y: number) => {
      const p = (y * dw + x) * 4;
      return [rgba[p], rgba[p + 1], rgba[p + 2]];
    };
    const edgeSamples: { edge: number; rgb: number[] }[] = [];
    for (let x = 0; x < dw; x += 2) {
      let yT = 0;
      while (yT < dh && rgba[(yT * dw + x) * 4 + 3] < 20) yT++;
      for (let d = 0; d < ringDepth && yT + d < dh; d++) {
        if (rgba[((yT + d) * dw + x) * 4 + 3] >= 20) edgeSamples.push({ edge: 0, rgb: samplePx(x, yT + d) });
      }
      let yB = dh - 1;
      while (yB >= 0 && rgba[(yB * dw + x) * 4 + 3] < 20) yB--;
      for (let d = 0; d < ringDepth && yB - d >= 0; d++) {
        if (rgba[((yB - d) * dw + x) * 4 + 3] >= 20) edgeSamples.push({ edge: 1, rgb: samplePx(x, yB - d) });
      }
    }
    for (let y = 0; y < dh; y += 2) {
      let xL = 0;
      while (xL < dw && rgba[(y * dw + xL) * 4 + 3] < 20) xL++;
      for (let d = 0; d < ringDepth && xL + d < dw; d++) {
        if (rgba[(y * dw + xL + d) * 4 + 3] >= 20) edgeSamples.push({ edge: 2, rgb: samplePx(xL + d, y) });
      }
      let xR = dw - 1;
      while (xR >= 0 && rgba[(y * dw + xR) * 4 + 3] < 20) xR--;
      for (let d = 0; d < ringDepth && xR - d >= 0; d++) {
        if (rgba[(y * dw + xR - d) * 4 + 3] >= 20) edgeSamples.push({ edge: 3, rgb: samplePx(xR - d, y) });
      }
    }

    if (edgeSamples.length >= 24) {
      const medRgb = (pts: number[][]) => {
        const rs = pts.map((c) => c[0]).sort((a, b) => a - b);
        const gs = pts.map((c) => c[1]).sort((a, b) => a - b);
        const bs = pts.map((c) => c[2]).sort((a, b) => a - b);
        const m = Math.floor(pts.length / 2);
        return [rs[m], gs[m], bs[m]];
      };
      const c1 = medRgb(edgeSamples.map((s) => s.rgb));
      const farPts = edgeSamples
        .map((s) => s.rgb)
        .filter((c) => bgColorDist(c[0], c[1], c[2], c1[0], c1[1], c1[2]) > 28);
      const c2 = farPts.length >= edgeSamples.length * 0.08 ? medRgb(farPts) : c1;

      const outerDists = edgeSamples
        .map((s) =>
          Math.min(
            bgColorDist(s.rgb[0], s.rgb[1], s.rgb[2], c1[0], c1[1], c1[2]),
            bgColorDist(s.rgb[0], s.rgb[1], s.rgb[2], c2[0], c2[1], c2[2])
          )
        )
        .sort((a, b) => a - b);
      const outerP85 = outerDists[Math.floor(outerDists.length * 0.85)] || 18;
      const bgTol = Math.min(68, Math.max(32, outerP85 + 14));

      let matchedEdges = 0;
      for (let e = 0; e < 4; e++) {
        const grp = edgeSamples.filter((s) => s.edge === e);
        const ok = grp.filter(
          (s) =>
            Math.min(
              bgColorDist(s.rgb[0], s.rgb[1], s.rgb[2], c1[0], c1[1], c1[2]),
              bgColorDist(s.rgb[0], s.rgb[1], s.rgb[2], c2[0], c2[1], c2[2])
            ) <= bgTol
        ).length;
        if (grp.length > 0 && ok / grp.length >= 0.72) matchedEdges++;
      }

      if (matchedEdges >= 3) {
        const rowFg3 = new Int32Array(dh);
        const colFg3 = new Int32Array(dw);
        const isFg3 = new Uint8Array(totalPixels);
        for (let y = 0; y < dh; y++) {
          for (let x = 0; x < dw; x++) {
            const p = (y * dw + x) * 4;
            if (rgba[p + 3] < 20) continue;
            const d1 = bgColorDist(rgba[p], rgba[p + 1], rgba[p + 2], c1[0], c1[1], c1[2]);
            const d2 = bgColorDist(rgba[p], rgba[p + 1], rgba[p + 2], c2[0], c2[1], c2[2]);
            if (Math.min(d1, d2) > bgTol) {
              isFg3[y * dw + x] = 1;
              rowFg3[y]++;
              colFg3[x]++;
            }
          }
        }

        const cMin3 = Math.max(4, Math.round(dh * 0.08));
        const rMin3 = Math.max(4, Math.round(dw * 0.08));
        let pMinX = 0;
        while (pMinX < dw - 1 && colFg3[pMinX] < cMin3) pMinX++;
        let pMaxX = dw - 1;
        while (pMaxX > pMinX && colFg3[pMaxX] < cMin3) pMaxX--;
        let pMinY = 0;
        while (pMinY < dh - 1 && rowFg3[pMinY] < rMin3) pMinY++;
        let pMaxY = dh - 1;
        while (pMaxY > pMinY && rowFg3[pMaxY] < rMin3) pMaxY--;

        const boxW = pMaxX - pMinX + 1;
        const boxH = pMaxY - pMinY + 1;
        const areaDrop = 1 - (boxW * boxH) / (dw * dh);
        if (boxW >= dw * 0.16 && boxH >= dh * 0.16 && areaDrop >= 0.12) {
          let inFg = 0;
          let inTotal = 0;
          let outFg = 0;
          let outTotal = 0;
          for (let y = 0; y < dh; y++) {
            for (let x = 0; x < dw; x++) {
              const fg = isFg3[y * dw + x];
              if (x >= pMinX && x <= pMaxX && y >= pMinY && y <= pMaxY) {
                inFg += fg;
                inTotal++;
              } else {
                outFg += fg;
                outTotal++;
              }
            }
          }
          const inDensity = inFg / Math.max(1, inTotal);
          const outDensity = outFg / Math.max(1, outTotal);
          if (inDensity >= 0.3 && outDensity < 0.18 && inDensity > outDensity * 2.4) {
            minX = pMinX;
            maxX = pMaxX;
            minY = pMinY;
            maxY = pMaxY;
          }
        }
      }
    }
  }

  // Guard: keep substantial foreground content (avoid false tiny crops)
  const cropWProbe = maxX - minX + 1;
  const cropHProbe = maxY - minY + 1;
  if (cropWProbe < dw * 0.14 || cropHProbe < dh * 0.14) {
    return { sx: 0, sy: 0, sw: origW, sh: origH, cropped: false, removedAreaPercent: 0 };
  }

  // Protect framed portraits / passport photos whose subject touches bottom/top frame under backdrop/sky
  const touchBottom = maxY >= dh - 4 && minY > dh * 0.08;
  const touchTop = minY <= 3 && maxY < dh - Math.max(4, Math.round(dh * 0.08));
  if ((touchBottom || touchTop) && cleanZones.length >= 2) {
    const zoneSats = cleanZones
      .map((z) => Math.max(z.r, z.g, z.b) - Math.min(z.r, z.g, z.b))
      .sort((a, b) => a - b);
    const medBgSat = zoneSats[Math.floor(zoneSats.length / 2)] || 0;
    const headRow = touchBottom
      ? Math.min(dh - 1, minY + Math.round(cropHProbe * 0.12))
      : Math.max(0, maxY - Math.round(cropHProbe * 0.12));
    const baseRow = touchBottom ? Math.max(0, dh - 4) : Math.min(dh - 1, 3);
    const rowWidth = (ry: number) => {
      let c = 0;
      for (let x = 0; x < dw; x++) if (bgMask[ry * dw + x] === 0) c++;
      return c;
    };
    const isPortraitShape = rowWidth(headRow) < rowWidth(baseRow) * 0.78;
    if (medBgSat > 24 || isPortraitShape) {
      return { sx: 0, sy: 0, sw: origW, sh: origH, cropped: false, removedAreaPercent: 0 };
    }
  }

  // Require meaningful margin removal (at least 4% area removed OR >3.5% along width/height)
  const rawAreaRatio = (cropWProbe * cropHProbe) / (dw * dh);
  if (rawAreaRatio > 0.96 && cropWProbe > dw * 0.965 && cropHProbe > dh * 0.965) {
    return { sx: 0, sy: 0, sw: origW, sh: origH, cropped: false, removedAreaPercent: 0 };
  }

  const scaleX = origW / dw;
  const scaleY = origH / dh;
  const estSw = cropWProbe * scaleX;
  const estSh = cropHProbe * scaleY;
  const padX = Math.max(2, Math.min(24, Math.round(estSw * 0.008)));
  const padY = Math.max(2, Math.min(24, Math.round(estSh * 0.008)));

  const sx = Math.max(0, Math.floor(minX * scaleX) - padX);
  const sy = Math.max(0, Math.floor(minY * scaleY) - padY);
  const ex = Math.min(origW, Math.ceil((maxX + 1) * scaleX) + padX);
  const ey = Math.min(origH, Math.ceil((maxY + 1) * scaleY) + padY);
  const sw = Math.max(10, ex - sx);
  const sh = Math.max(10, ey - sy);
  const removedAreaPercent = Math.max(0, Math.round((1 - (sw * sh) / (origW * origH)) * 100));

  if (removedAreaPercent < 3 && sw > origW * 0.96 && sh > origH * 0.96) {
    return { sx: 0, sy: 0, sw: origW, sh: origH, cropped: false, removedAreaPercent: 0 };
  }

  return { sx, sy, sw, sh, cropped: true, removedAreaPercent };
}

export class DocumentStudioService {
  /**
   * 1. Merge multiple PDFs into a single continuous PDF document
   */
  static async mergePdfs(pdfBuffers: Buffer[]): Promise<Uint8Array> {
    if (pdfBuffers.length === 0) {
      throw new Error('At least one PDF buffer is required for merging');
    }

    const mergedPdf = await PDFDocument.create();

    for (const buf of pdfBuffers) {
      const srcDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
      const copiedPages = await mergedPdf.copyPages(srcDoc, srcDoc.getPageIndices());
      copiedPages.forEach((page) => mergedPdf.addPage(page));
    }

    return await mergedPdf.save();
  }

  /**
   * 2. Split or Extract specific pages from a PDF
   * pageIndices is 0-indexed. If not provided or empty, extracts first page.
   */
  static async splitPdf(pdfBuffer: Buffer, pageIndices: number[] = [0]): Promise<Uint8Array> {
    const srcDoc = await PDFDocument.load(pdfBuffer, { ignoreEncryption: true });
    const splitDoc = await PDFDocument.create();

    const validIndices = pageIndices.filter(
      (idx) => idx >= 0 && idx < srcDoc.getPageCount()
    );

    const targetIndices = validIndices.length > 0 ? validIndices : [0];
    const copiedPages = await splitDoc.copyPages(srcDoc, targetIndices);
    copiedPages.forEach((page) => splitDoc.addPage(page));

    return await splitDoc.save();
  }

  /**
   * 3. Rotate PDF pages (90, 180, 270 degrees)
   */
  static async rotatePdfPages(
    pdfBuffer: Buffer,
    rotationAngle: number = 90,
    targetPages?: number[]
  ): Promise<Uint8Array> {
    const pdfDoc = await PDFDocument.load(pdfBuffer, { ignoreEncryption: true });
    const pages = pdfDoc.getPages();

    pages.forEach((page, idx) => {
      if (!targetPages || targetPages.includes(idx)) {
        const currentRotation = page.getRotation().angle;
        page.setRotation(degrees((currentRotation + rotationAngle) % 360));
      }
    });

    return await pdfDoc.save();
  }

  /**
   * 4. Convert multiple JPG/PNG images into a multi-page PDF document
   */
  static async imagesToPdf(
    images: { buffer: Buffer; mime: string }[]
  ): Promise<Uint8Array> {
    const pdfDoc = await PDFDocument.create();

    for (const img of images) {
      let embeddedImg;
      if (img.mime === 'image/png') {
        embeddedImg = await pdfDoc.embedPng(img.buffer);
      } else {
        embeddedImg = await pdfDoc.embedJpg(img.buffer);
      }

      // Default A4 dimensions: 595.28 x 841.89 pt
      const page = pdfDoc.addPage([595.28, 841.89]);
      const { width: imgW, height: imgH } = embeddedImg;

      // Fit within page maintaining aspect ratio with 30pt margin
      const margin = 30;
      const maxW = 595.28 - margin * 2;
      const maxH = 841.89 - margin * 2;
      const scale = Math.min(maxW / imgW, maxH / imgH, 1.0);

      const drawW = imgW * scale;
      const drawH = imgH * scale;
      const x = (595.28 - drawW) / 2;
      const y = (841.89 - drawH) / 2;

      page.drawImage(embeddedImg, { x, y, width: drawW, height: drawH });
    }

    return await pdfDoc.save();
  }

  /**
   * 5. Sarkari Exam Photo & Signature Resizer:
   * Resizes image to exact target pixel dimensions and compresses into exact KB target budget (e.g. 20KB - 50KB)
   */
  static async resizeExamAsset(input: {
    buffer: Buffer;
    targetWidth?: number;
    targetHeight?: number;
    maxKb: number;
    minKb?: number;
  }): Promise<{
    buffer: Buffer;
    sizeKb: number;
    width: number;
    height: number;
    format: string;
  }> {
    const { buffer, targetWidth = 200, targetHeight = 230, maxKb } = input;
    const maxBytes = maxKb * 1024;

    let quality = 90;
    let outputBuffer: Buffer;
    let meta: OutputInfo;

    // First attempt at high quality
    let pipeline = sharp(buffer).resize(targetWidth, targetHeight, {
      fit: 'fill',
    });

    const res = await pipeline.jpeg({ quality }).toBuffer({ resolveWithObject: true });
    outputBuffer = res.data;
    meta = res.info;

    // Binary / iterative step down if file size exceeds budget
    while (outputBuffer.length > maxBytes && quality > 15) {
      quality -= 10;
      const recompress = await sharp(buffer)
        .resize(targetWidth, targetHeight, { fit: 'fill' })
        .jpeg({ quality })
        .toBuffer({ resolveWithObject: true });

      outputBuffer = recompress.data;
      meta = recompress.info;
    }

    return {
      buffer: outputBuffer,
      sizeKb: parseFloat((outputBuffer.length / 1024).toFixed(2)),
      width: meta.width,
      height: meta.height,
      format: 'jpeg',
    };
  }

  /**
   * 6. Generate Clean Professional A4 Resume / Biodata PDF
   */
  static async generateResumePdf(data: ResumeData): Promise<Uint8Array> {
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([595.28, 841.89]); // A4
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

    let y = 800;
    const leftMargin = 50;

    // Header Name
    page.drawText(data.fullName || 'Candidate Name', {
      x: leftMargin,
      y,
      size: 22,
      font: fontBold,
      color: rgb(0.12, 0.23, 0.54), // Brand Indigo
    });

    y -= 22;

    // Contact info
    const contactLine = `${data.phone || ''} | ${data.email || ''} | ${data.address || ''}`;
    page.drawText(contactLine, {
      x: leftMargin,
      y,
      size: 10,
      font: fontRegular,
      color: rgb(0.4, 0.45, 0.5),
    });

    y -= 25;
    // Horizontal divider
    page.drawLine({
      start: { x: leftMargin, y },
      end: { x: 545, y },
      thickness: 1,
      color: rgb(0.85, 0.88, 0.92),
    });

    y -= 25;

    // Professional Summary
    if (data.summary) {
      page.drawText('PROFESSIONAL SUMMARY', {
        x: leftMargin,
        y,
        size: 12,
        font: fontBold,
        color: rgb(0.1, 0.1, 0.1),
      });
      y -= 16;
      page.drawText(data.summary, {
        x: leftMargin,
        y,
        size: 10,
        font: fontRegular,
        color: rgb(0.2, 0.2, 0.2),
      });
      y -= 25;
    }

    // Education
    if (data.education && data.education.length > 0) {
      page.drawText('EDUCATION & QUALIFICATIONS', {
        x: leftMargin,
        y,
        size: 12,
        font: fontBold,
        color: rgb(0.1, 0.1, 0.1),
      });
      y -= 18;

      for (const edu of data.education) {
        page.drawText(`• ${edu.degree} - ${edu.institution} (${edu.year})`, {
          x: leftMargin + 10,
          y,
          size: 10,
          font: fontRegular,
          color: rgb(0.2, 0.2, 0.2),
        });
        y -= 15;
      }
      y -= 15;
    }

    // Experience
    if (data.experience && data.experience.length > 0) {
      page.drawText('WORK EXPERIENCE', {
        x: leftMargin,
        y,
        size: 12,
        font: fontBold,
        color: rgb(0.1, 0.1, 0.1),
      });
      y -= 18;

      for (const exp of data.experience) {
        page.drawText(`• ${exp.role} at ${exp.company} (${exp.duration})`, {
          x: leftMargin + 10,
          y,
          size: 10,
          font: fontBold,
          color: rgb(0.2, 0.2, 0.2),
        });
        y -= 15;
        if (exp.details) {
          page.drawText(`  ${exp.details}`, {
            x: leftMargin + 15,
            y,
            size: 9,
            font: fontRegular,
            color: rgb(0.4, 0.4, 0.4),
          });
          y -= 15;
        }
      }
      y -= 15;
    }

    // Skills
    if (data.skills && data.skills.length > 0) {
      page.drawText('KEY SKILLS', {
        x: leftMargin,
        y,
        size: 12,
        font: fontBold,
        color: rgb(0.1, 0.1, 0.1),
      });
      y -= 18;

      page.drawText(data.skills.join('  •  '), {
        x: leftMargin + 10,
        y,
        size: 10,
        font: fontRegular,
        color: rgb(0.2, 0.2, 0.2),
      });
    }

    return await pdfDoc.save();
  }

  /**
   * Resolves exact physical PDF dimensions in points (72 pt = 1 inch)
   */
  static getPaperSizePoints(paperSize: string): [number, number] {
    switch ((paperSize || 'A4').toUpperCase()) {
      case 'LEGAL':
        return [612, 1008]; // 8.5 x 14 in (215.9 x 355.6 mm)
      case 'A3':
        return [841.89, 1190.55]; // 297 x 420 mm
      case 'LETTER':
        return [612, 792]; // 8.5 x 11 in
      case 'PHOTO_4X6':
        return [288, 432]; // 4 x 6 in
      case 'PHOTO_5X7':
        return [360, 504]; // 5 x 7 in
      case 'PVC_CARD':
        return [242.65, 153.01]; // CR-80 85.6 x 53.98 mm
      case 'A4':
      default:
        return [595.28, 841.89]; // 210 x 297 mm
    }
  }

  /**
   * 7. Auto-Adjust Any PDF to Exact Target Paper Size with Safe Margins & Auto-Orientation
   * Guarantees zero edge cut-off and proportional scaling per page.
   */
  static async autoAdjustPdfToPaper(
    pdfBuffer: Buffer,
    options: {
      paperSize?: string;
      orientation?: 'AUTO' | 'PORTRAIT' | 'LANDSCAPE';
      marginPt?: number;
    } = {}
  ): Promise<{ pdfBytes: Uint8Array; pageCount: number; detectedOrientation: 'PORTRAIT' | 'LANDSCAPE' }> {
    const srcDoc = await PDFDocument.load(pdfBuffer, { ignoreEncryption: true });
    const outDoc = await PDFDocument.create();
    const [baseW, baseH] = DocumentStudioService.getPaperSizePoints(options.paperSize || 'A4');
    const margin = options.marginPt ?? 18; // ~6.35mm printer safe margin
    const requestedOri = options.orientation || 'AUTO';

    let firstOrientation: 'PORTRAIT' | 'LANDSCAPE' = 'PORTRAIT';
    const srcPages = srcDoc.getPages();

    for (let i = 0; i < srcPages.length; i++) {
      const srcPage = srcPages[i];
      const { width: rawW, height: rawH } = srcPage.getSize();
      const rot = ((srcPage.getRotation()?.angle || 0) % 360 + 360) % 360;
      const effW = rot === 90 || rot === 270 ? rawH : rawW;
      const effH = rot === 90 || rot === 270 ? rawW : rawH;

      const isLandscape =
        requestedOri === 'LANDSCAPE' ||
        (requestedOri === 'AUTO' && effW > effH * 1.05);

      if (i === 0) {
        firstOrientation = isLandscape ? 'LANDSCAPE' : 'PORTRAIT';
      }

      const targetW = isLandscape ? Math.max(baseW, baseH) : Math.min(baseW, baseH);
      const targetH = isLandscape ? Math.min(baseW, baseH) : Math.max(baseW, baseH);
      const outPage = outDoc.addPage([targetW, targetH]);

      if (rawW > 0 && rawH > 0) {
        try {
          if (srcPage.node.Contents()) {
            const embedded = await outDoc.embedPage(srcPage);
            const maxW = Math.max(10, targetW - margin * 2);
            const maxH = Math.max(10, targetH - margin * 2);
            const scale = Math.min(maxW / rawW, maxH / rawH);
            const drawW = rawW * scale;
            const drawH = rawH * scale;

            outPage.drawPage(embedded, {
              x: (targetW - drawW) / 2,
              y: (targetH - drawH) / 2,
              width: drawW,
              height: drawH,
            });
          }
        } catch {
          // Leave clean resized blank page if source page has no drawable content stream
        }
      }
    }

    const pdfBytes = await outDoc.save();
    return {
      pdfBytes,
      pageCount: Math.max(1, srcPages.length),
      detectedOrientation: firstOrientation,
    };
  }

  /**
   * 8. Convert Plain Text / CSV File into a Clean Margin-Safe PDF
   */
  static async textToAutoAdjustedPdf(
    textContent: string,
    options: { paperSize?: string } = {}
  ): Promise<{ pdfBytes: Uint8Array; pageCount: number }> {
    const outDoc = await PDFDocument.create();
    const font = await outDoc.embedFont(StandardFonts.Helvetica);
    const [pageW, pageH] = DocumentStudioService.getPaperSizePoints(options.paperSize || 'A4');
    const margin = 36;
    const fontSize = 10.5;
    const lineHeight = 14.5;
    const maxCharsPerLine = Math.max(40, Math.floor((pageW - margin * 2) / (fontSize * 0.55)));

    const rawLines = (textContent || '').replace(/\t/g, '    ').split(/\r?\n/);
    const wrappedLines: string[] = [];
    for (const raw of rawLines) {
      // Strip characters outside WinAnsi ASCII range to prevent pdf-lib encoding errors
      const safe = raw.replace(/[^\x20-\x7E]/g, ' ');
      if (safe.length <= maxCharsPerLine) {
        wrappedLines.push(safe);
      } else {
        for (let idx = 0; idx < safe.length; idx += maxCharsPerLine) {
          wrappedLines.push(safe.slice(idx, idx + maxCharsPerLine));
        }
      }
    }
    if (wrappedLines.length === 0) wrappedLines.push('');

    const linesPerPage = Math.max(10, Math.floor((pageH - margin * 2) / lineHeight));
    const pageCount = Math.max(1, Math.ceil(wrappedLines.length / linesPerPage));

    for (let p = 0; p < pageCount; p++) {
      const page = outDoc.addPage([pageW, pageH]);
      const chunk = wrappedLines.slice(p * linesPerPage, (p + 1) * linesPerPage);
      let y = pageH - margin - fontSize;
      for (const line of chunk) {
        page.drawText(line, {
          x: margin,
          y,
          size: fontSize,
          font,
          color: rgb(0.1, 0.1, 0.1),
        });
        y -= lineHeight;
      }
    }

    const pdfBytes = await outDoc.save();
    return { pdfBytes, pageCount };
  }

  /**
   * 9. Smart Auto-Crop Any Image Buffer (Removes unwanted table/bedsheet/scan/screenshot borders)
   * Respects EXIF camera rotation before analyzing pixels.
   */
  static async autoCropImageBuffer(imageBuffer: Buffer): Promise<{
    outputBuffer: Buffer;
    width: number;
    height: number;
    originalWidth: number;
    originalHeight: number;
    cropped: boolean;
    removedAreaPercent: number;
    detectedSkewDeg: number;
  }> {
    let workingBuf = await sharp(imageBuffer).rotate().png().toBuffer();
    const initMeta = await sharp(workingBuf).metadata();
    const origW = initMeta.width || 0;
    const origH = initMeta.height || 0;

    if (origW < 20 || origH < 20) {
      const fallback = await sharp(workingBuf).jpeg({ quality: 92 }).withMetadata({ density: 300 }).toBuffer();
      return {
        outputBuffer: fallback,
        width: origW,
        height: origH,
        originalWidth: origW,
        originalHeight: origH,
        cropped: false,
        removedAreaPercent: 0,
        detectedSkewDeg: 0,
      };
    }

    // Automatic skew / tilt detection (-16..+16 deg) for crooked mobile shots
    const { data: skewRgba, info: skewInfo } = await sharp(workingBuf)
      .ensureAlpha()
      .resize({ width: 200, height: 200, fit: 'inside' })
      .raw()
      .toBuffer({ resolveWithObject: true });
    const detectedSkewDeg = estimateSkewAngleFromRgba(skewRgba, skewInfo.width, skewInfo.height);
    if (detectedSkewDeg !== 0) {
      workingBuf = await sharp(workingBuf)
        .rotate(detectedSkewDeg, { background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toBuffer();
    }

    const workMeta = await sharp(workingBuf).metadata();
    const wW = workMeta.width || origW;
    const wH = workMeta.height || origH;

    const { data: probeRgba, info: probeInfo } = await sharp(workingBuf)
      .ensureAlpha()
      .resize({ width: 360, height: 360, fit: 'inside' })
      .raw()
      .toBuffer({ resolveWithObject: true });

    const box = computeAutoCropBoxFromRgba(
      probeRgba,
      probeInfo.width,
      probeInfo.height,
      wW,
      wH
    );

    let extractedBuf = box.cropped
      ? await sharp(workingBuf).extract({ left: box.sx, top: box.sy, width: box.sw, height: box.sh }).png().toBuffer()
      : workingBuf;
    let totalRemoved = box.cropped ? box.removedAreaPercent : 0;
    let didCrop = box.cropped || detectedSkewDeg !== 0;

    if (detectedSkewDeg !== 0) {
      const exMeta = await sharp(extractedBuf).metadata();
      const exW = exMeta.width || wW;
      const exH = exMeta.height || wH;
      const { data: wRgba, info: wInfo } = await sharp(extractedBuf)
        .ensureAlpha()
        .resize({ width: 180, height: 180, fit: 'inside' })
        .raw()
        .toBuffer({ resolveWithObject: true });
      const wedgeBox = computeOpaqueInscribedBoxFromRgba(wRgba, wInfo.width, wInfo.height, exW, exH);
      if (wedgeBox.cropped) {
        extractedBuf = await sharp(extractedBuf)
          .extract({ left: wedgeBox.sx, top: wedgeBox.sy, width: wedgeBox.sw, height: wedgeBox.sh })
          .png()
          .toBuffer();
        didCrop = true;
        totalRemoved = Math.max(totalRemoved, Math.round((1 - (wedgeBox.sw * wedgeBox.sh) / (wW * wH)) * 100));
      }
    }

    const { data: outBuf, info: outInfo } = await sharp(extractedBuf)
      .flatten({ background: '#ffffff' })
      .jpeg({ quality: 94 })
      .withMetadata({ density: 300 })
      .toBuffer({ resolveWithObject: true });

    return {
      outputBuffer: outBuf,
      width: outInfo.width,
      height: outInfo.height,
      originalWidth: origW,
      originalHeight: origH,
      cropped: didCrop,
      removedAreaPercent: totalRemoved,
      detectedSkewDeg,
    };
  }

  /**
   * 10. Auto-Crop & Fit Any Uploaded Image to Target 300 DPI Physical Paper with Safe Margins
   */
  static async autoCropAndFitImageToPaper(
    imageBuffer: Buffer,
    options: {
      paperSize?: string;
      orientation?: 'AUTO' | 'PORTRAIT' | 'LANDSCAPE';
      autoCrop?: boolean;
      marginPt?: number;
    } = {}
  ): Promise<{
    outputBuffer: Buffer;
    detectedOrientation: 'PORTRAIT' | 'LANDSCAPE';
    cropped: boolean;
    removedAreaPercent: number;
    width: number;
    height: number;
  }> {
    const useAutoCrop = options.autoCrop !== false;
    let workingBuf = imageBuffer;
    let cropped = false;
    let removedAreaPercent = 0;

    if (useAutoCrop) {
      const res = await DocumentStudioService.autoCropImageBuffer(imageBuffer);
      workingBuf = res.outputBuffer;
      cropped = res.cropped;
      removedAreaPercent = res.removedAreaPercent;
    } else {
      workingBuf = await sharp(imageBuffer).rotate().flatten({ background: '#ffffff' }).toBuffer();
    }

    const workMeta = await sharp(workingBuf).metadata();
    const wW = workMeta.width || 1000;
    const wH = workMeta.height || 1000;

    const reqOri = options.orientation || 'AUTO';
    const isLandscape =
      reqOri === 'LANDSCAPE' || (reqOri === 'AUTO' && wW > wH * 1.05);
    const detectedOrientation: 'PORTRAIT' | 'LANDSCAPE' = isLandscape ? 'LANDSCAPE' : 'PORTRAIT';

    const [basePtW, basePtH] = DocumentStudioService.getPaperSizePoints(options.paperSize || 'A4');
    const ptW = isLandscape ? Math.max(basePtW, basePtH) : Math.min(basePtW, basePtH);
    const ptH = isLandscape ? Math.min(basePtW, basePtH) : Math.max(basePtW, basePtH);

    // 72 pt = 1 inch => 300 DPI pixels = Math.round(pt * (300 / 72))
    const targetPxW = Math.max(100, Math.round((ptW * 300) / 72));
    const targetPxH = Math.max(100, Math.round((ptH * 300) / 72));
    const marginPx = Math.round(((options.marginPt ?? 18) * 300) / 72); // ~75px (~6.35mm)
    const innerW = Math.max(50, targetPxW - marginPx * 2);
    const innerH = Math.max(50, targetPxH - marginPx * 2);

    const fittedBuf = await sharp(workingBuf)
      .resize({
        width: innerW,
        height: innerH,
        fit: 'inside',
        background: { r: 255, g: 255, b: 255, alpha: 1 },
      })
      .toBuffer();

    const { data: finalBuf, info: finalInfo } = await sharp({
      create: {
        width: targetPxW,
        height: targetPxH,
        channels: 3,
        background: { r: 255, g: 255, b: 255 },
      },
    })
      .composite([{ input: fittedBuf, gravity: 'center' }])
      .jpeg({ quality: 94 })
      .withMetadata({ density: 300 })
      .toBuffer({ resolveWithObject: true });

    return {
      outputBuffer: finalBuf,
      detectedOrientation,
      cropped,
      removedAreaPercent,
      width: finalInfo.width,
      height: finalInfo.height,
    };
  }
}
