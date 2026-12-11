// Shared Canvas & Physical Print Calibration Utilities (Exact 300 DPI Physical Dimensions)

export const MM_TO_PX_300DPI = 300 / 25.4; // ~11.8110236 px per mm
export const ID_CARD_CR80_MM = { width: 85.6, height: 53.98 }; // ISO/IEC 7810 ID-1 (Aadhaar / PAN / DL)
export const ID_CARD_CR80_PX_300DPI = {
  width: Math.round(ID_CARD_CR80_MM.width * MM_TO_PX_300DPI), // 1011 px
  height: Math.round(ID_CARD_CR80_MM.height * MM_TO_PX_300DPI), // 638 px
};

export interface PhysicalPaperDimensions {
  widthMm: number;
  heightMm: number;
  widthPx: number;
  heightPx: number;
  label: string;
}

const BASE_PAPER_MM: Record<string, { w: number; h: number; label: string }> = {
  A4: { w: 210, h: 297, label: 'A4 (210 × 297 mm)' },
  LEGAL: { w: 215.9, h: 355.6, label: 'Legal (216 × 356 mm)' },
  A3: { w: 297, h: 420, label: 'A3 (297 × 420 mm)' },
  LETTER: { w: 215.9, h: 279.4, label: 'Letter (216 × 279 mm)' },
  PHOTO_4X6: { w: 101.6, h: 152.4, label: 'Photo 4×6 (102 × 152 mm)' },
  PHOTO_5X7: { w: 127, h: 177.8, label: 'Photo 5×7 (127 × 178 mm)' },
  PVC_CARD: { w: 85.6, h: 53.98, label: 'CR-80 Card (85.6 × 54 mm)' },
};

export type PassportPhotoSizeId = '2X2_INCH' | '35X45_MM' | '20X25_MM';

export interface PassportPhotoSpec {
  id: PassportPhotoSizeId;
  label: string;
  shortLabel: string;
  widthMm: number;
  heightMm: number;
  widthPx: number;
  heightPx: number;
}

export const PASSPORT_PHOTO_SPECS: Record<PassportPhotoSizeId, PassportPhotoSpec> = {
  '2X2_INCH': {
    id: '2X2_INCH',
    label: '2×2 Inch (50.8 × 50.8 mm)',
    shortLabel: '2×2 Inch',
    widthMm: 50.8,
    heightMm: 50.8,
    widthPx: 600,
    heightPx: 600,
  },
  '35X45_MM': {
    id: '35X45_MM',
    label: '35×45 mm (Indian Std)',
    shortLabel: '35×45 mm',
    widthMm: 35,
    heightMm: 45,
    widthPx: 413,
    heightPx: 531,
  },
  '20X25_MM': {
    id: '20X25_MM',
    label: '20×25 mm (Stamp Size)',
    shortLabel: '20×25 mm',
    widthMm: 20,
    heightMm: 25,
    widthPx: 236,
    heightPx: 295,
  },
};

export interface PassportGridLayout {
  paperSize: string;
  orientation: 'portrait' | 'landscape';
  sheetW: number;
  sheetH: number;
  photoW: number;
  photoH: number;
  cols: number;
  rows: number;
  maxPhotos: number;
  activeCount: number;
  usedCols: number;
  usedRows: number;
  gapX: number;
  gapY: number;
  startX: number;
  startY: number;
  showHeaderFooter: boolean;
  presets: number[];
}

/**
 * Computes exact @300 DPI passport photo tiling for any paper size & photo dimensions.
 * Guarantees exact physical dimensions (e.g. 600x600 px = exact 2x2 inches) with auto orientation on 4x6 35x45mm.
 */
export function computePassportGridSpec(
  paperSize: string,
  photoSizeId: PassportPhotoSizeId = '2X2_INCH',
  requestedCount?: number
): PassportGridLayout {
  const key = (paperSize || 'PHOTO_4X6').toUpperCase();
  const spec = PASSPORT_PHOTO_SPECS[photoSizeId] || PASSPORT_PHOTO_SPECS['2X2_INCH'];
  const photoW = spec.widthPx;
  const photoH = spec.heightPx;

  const evalOrientation = (ori: 'portrait' | 'landscape') => {
    const dim = getPhysicalPaper300Dpi(key, ori);
    const sW = dim.widthPx;
    const sH = dim.heightPx;
    const minMarginX = sW <= 1300 ? 0 : 45;
    const minMarginY = photoH >= 580 && sH <= 1900 ? 0 : sH <= 1300 ? 18 : 95;
    const minGap = sW <= 1300 && photoW >= 580 ? 0 : 18;

    const cols = Math.max(1, Math.floor((sW - 2 * minMarginX + minGap) / (photoW + minGap)));
    const rows = Math.max(1, Math.floor((sH - 2 * minMarginY + minGap) / (photoH + minGap)));
    return { ori, sW, sH, cols, rows, maxPhotos: cols * rows };
  };

  const port = evalOrientation('portrait');
  const land = evalOrientation('landscape');
  // Use landscape only when non-square photos strictly pack more onto that sheet (e.g. 4x6 with 35x45mm -> 8 vs 6)
  const chosen = land.maxPhotos > port.maxPhotos ? land : port;

  const { ori: orientation, sW: sheetW, sH: sheetH, cols, rows, maxPhotos } = chosen;
  const rawCount = requestedCount && requestedCount >= 1 ? Math.min(requestedCount, maxPhotos) : maxPhotos;
  const activeCount = Math.max(1, rawCount);

  const usedCols = Math.min(cols, activeCount);
  const usedRows = Math.max(1, Math.ceil(activeCount / cols));

  const freeW = Math.max(0, sheetW - usedCols * photoW);
  const gapX =
    usedCols > 1
      ? freeW < 40
        ? Math.floor(freeW / (usedCols + 1))
        : Math.min(48, Math.max(18, Math.floor((freeW * 0.4) / (usedCols - 1))))
      : 0;
  const gridW = usedCols * photoW + (usedCols - 1) * gapX;
  const startX = Math.max(0, Math.round((sheetW - gridW) / 2));

  const freeH = Math.max(0, sheetH - usedRows * photoH);
  const showHeaderFooter = freeH >= 220;
  const availH = showHeaderFooter ? Math.max(0, freeH - 165) : freeH;
  const gapY =
    usedRows > 1
      ? availH < 40
        ? Math.floor(availH / (usedRows + 1))
        : Math.min(54, Math.max(20, Math.floor((availH * 0.48) / (usedRows - 1))))
      : 0;
  const gridH = usedRows * photoH + (usedRows - 1) * gapY;
  const startY = showHeaderFooter
    ? Math.max(105, Math.round(95 + (sheetH - 165 - gridH) / 2))
    : Math.max(0, Math.round((sheetH - gridH) / 2));

  const presetSet = new Set<number>();
  if (maxPhotos <= 6) {
    if (cols * 1 >= 2 && cols < maxPhotos) presetSet.add(cols);
    if (maxPhotos >= 4 && 4 < maxPhotos) presetSet.add(4);
    presetSet.add(maxPhotos);
  } else {
    for (const r of [1, 2, Math.max(2, Math.floor(rows * 0.65)), rows - 1, rows]) {
      const cnt = Math.min(maxPhotos, cols * r);
      if (cnt >= 2) presetSet.add(cnt);
    }
    presetSet.add(maxPhotos);
  }
  const presets = Array.from(presetSet).sort((a, b) => a - b).slice(-4);

  return {
    paperSize: key,
    orientation,
    sheetW,
    sheetH,
    photoW,
    photoH,
    cols,
    rows,
    maxPhotos,
    activeCount,
    usedCols,
    usedRows,
    gapX,
    gapY,
    startX,
    startY,
    showHeaderFooter,
    presets,
  };
}

function isPortraitSkinPixel(r: number, g: number, b: number): boolean {
  if (r <= 75 || g <= 35 || b <= 15 || r - g < 15 || r <= b) return false;
  if (Math.max(r, g, b) - Math.min(r, g, b) <= 14) return false;
  const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
  const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
  return cb >= 76 && cb <= 126 && cr >= 138 && cr <= 174;
}

/**
 * Computes an automatic head-and-shoulders passport crop rectangle matching `targetRatio`,
 * ensuring clean top headroom above the person's hair/forehead (never slicing off the forehead)
 * while strictly locking aspect ratio even when zoomed out (< 1.0).
 */
export function computeSmartPortraitCropRect(
  rgba: Uint8Array | Uint8ClampedArray,
  srcW: number,
  srcH: number,
  targetRatio: number,
  zoom: number = 1,
  panX: number = 0,
  panY: number = 0
): { sx: number; sy: number; sw: number; sh: number; dstScale: number; faceDetected: boolean } {
  const srcRatio = srcW / Math.max(1, srcH);
  const safeZoom = Math.min(2.5, Math.max(0.85, zoom));

  let baseSw = srcW;
  let baseSh = srcH;
  if (srcRatio > targetRatio) {
    baseSh = srcH;
    baseSw = baseSh * targetRatio;
  } else {
    baseSw = srcW;
    baseSh = baseSw / targetRatio;
  }

  // Row-histogram YCbCr skin cluster detection (resists stray leaf/background outliers)
  const bins = 32;
  const rowCounts = new Int32Array(bins);
  const rowSumX = new Float64Array(bins);
  const rowMinX = new Int32Array(bins).fill(srcW);
  const rowMaxX = new Int32Array(bins).fill(0);

  const xMin = Math.floor(srcW * 0.18);
  const xMax = Math.ceil(srcW * 0.82);
  const yMaxFace = Math.ceil(srcH * 0.72);
  const step = Math.max(1, Math.floor(Math.max(srcW, srcH) / 240));

  for (let y = 0; y < yMaxFace; y += step) {
    const bin = Math.min(bins - 1, Math.floor((y / srcH) * bins));
    for (let x = xMin; x < xMax; x += step) {
      const p = (y * srcW + x) * 4;
      if (rgba[p + 3] < 30) continue;
      if (isPortraitSkinPixel(rgba[p], rgba[p + 1], rgba[p + 2])) {
        rowCounts[bin]++;
        rowSumX[bin] += x;
        if (x < rowMinX[bin]) rowMinX[bin] = x;
        if (x > rowMaxX[bin]) rowMaxX[bin] = x;
      }
    }
  }

  let peakBin = -1;
  let peakVal = 0;
  for (let b = 0; b < Math.floor(bins * 0.72); b++) {
    if (rowCounts[b] > peakVal) {
      peakVal = rowCounts[b];
      peakBin = b;
    }
  }

  let autoZoom = 1.0;
  let faceDetected = false;
  let faceMinY = srcH;
  let faceMaxY = 0;
  let faceCx = srcW * 0.5;
  let estFaceW = srcW * 0.25;

  if (peakBin >= 0 && peakVal >= 4) {
    let topB = peakBin;
    let botB = peakBin;
    const minRowThresh = Math.max(2, peakVal * 0.22);
    while (topB > 0 && rowCounts[topB - 1] >= minRowThresh) topB--;
    while (botB < bins - 1 && rowCounts[botB + 1] >= minRowThresh) botB++;

    let totalSkin = 0;
    let sumX = 0;
    const widths: number[] = [];
    for (let b = topB; b <= botB; b++) {
      if (rowCounts[b] > 0) {
        totalSkin += rowCounts[b];
        sumX += rowSumX[b];
        if (rowMaxX[b] > rowMinX[b]) widths.push(rowMaxX[b] - rowMinX[b]);
      }
    }
    if (totalSkin >= 16) {
      faceDetected = true;
      faceMinY = (topB / bins) * srcH;
      faceMaxY = ((botB + 1) / bins) * srcH;
      faceCx = sumX / totalSkin;
      widths.sort((a, b) => a - b);
      estFaceW = widths.length > 0 ? widths[Math.floor(widths.length * 0.65)] : srcW * 0.24;
      const effFaceH = Math.min(faceMaxY - faceMinY, Math.max(srcH * 0.16, estFaceW * 1.42));
      const headFullH = effFaceH * 1.28;
      const desiredSh = headFullH / 0.56;
      if (desiredSh < baseSh * 0.92 && desiredSh >= baseSh * 0.45) {
        autoZoom = baseSh / desiredSh;
      }
    }
  }

  const effectiveZoom = Math.min(2.6, Math.max(0.85, autoZoom * safeZoom));
  // Strictly lock sw/sh = targetRatio (when effectiveZoom < 1.0, zoom out via dstScale < 1.0 instead of clipping/stretching!)
  const cropZoom = Math.max(1.0, effectiveZoom);
  const dstScale = effectiveZoom < 1.0 ? effectiveZoom : 1.0;
  const sw = baseSw / cropZoom;
  const sh = baseSh / cropZoom;

  let sx = (srcW - sw) * 0.5;
  let sy = Math.max(0, (srcH - sh) * 0.10);

  if (faceDetected) {
    const effFaceH = Math.min(faceMaxY - faceMinY, Math.max(srcH * 0.16, estFaceW * 1.42));
    const crownY = Math.max(0, faceMinY - effFaceH * 0.28);
    const idealSy = crownY - sh * 0.09;
    sx = Math.min(srcW - sw, Math.max(0, faceCx - sw * 0.5));
    sy = Math.min(srcH - sh, Math.max(0, idealSy));
  }

  const travelX = Math.max(sw * 0.35, srcW - sw);
  const travelY = Math.max(sh * 0.35, srcH - sh);
  sx = Math.min(srcW - sw, Math.max(0, sx - (panX / 100) * travelX));
  sy = Math.min(srcH - sh, Math.max(0, sy - (panY / 100) * travelY));

  return { sx, sy, sw, sh, dstScale, faceDetected };
}

/**
 * Replaces portrait/selfie background with a clean solid studio color (White/Sky/Govt Blue/Gray)
 * while preserving hair, skin, and inner clothing via border flood-fill + torso palette protection.
 */
export function replacePortraitBackgroundRgba(
  rgba: Uint8ClampedArray | Uint8Array,
  w: number,
  h: number,
  bgHex: string
): Uint8ClampedArray {
  const hex = bgHex.replace('#', '');
  const bgR = parseInt(hex.slice(0, 2), 16) || 255;
  const bgG = parseInt(hex.slice(2, 4), 16) || 255;
  const bgB = parseInt(hex.slice(4, 6), 16) || 255;

  const total = w * h;
  const Q = 8;
  const borderHist = new Float32Array(Q * Q * Q);
  let borderSamples = 0;
  const borderSamplesRgb: number[] = [];

  const bx = Math.max(4, Math.round(w * 0.09));
  const byTop = Math.max(4, Math.round(h * 0.07));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const isCenterHead = y < byTop * 2 && x > w * 0.28 && x < w * 0.72;
      const isBottomCenterShoulder = y > h * 0.74 && x > w * 0.16 && x < w * 0.84;
      const isBorder =
        ((y < byTop && !isCenterHead) || x < bx || x >= w - bx) && !isBottomCenterShoulder;
      if (!isBorder) continue;
      const p = (y * w + x) * 4;
      if (rgba[p + 3] < 20) continue;
      const r = rgba[p];
      const g = rgba[p + 1];
      const b = rgba[p + 2];
      if (isPortraitSkinPixel(r, g, b)) continue;
      const qr = Math.min(Q - 1, Math.floor((r * Q) / 256));
      const qg = Math.min(Q - 1, Math.floor((g * Q) / 256));
      const qb = Math.min(Q - 1, Math.floor((b * Q) / 256));
      borderHist[(qr * Q + qg) * Q + qb] += 1;
      borderSamples++;
      if ((x + y) % 3 === 0) borderSamplesRgb.push(r, g, b);
    }
  }
  if (borderSamples < 12) return new Uint8ClampedArray(rgba);

  const smoothHist = new Float32Array(Q * Q * Q);
  for (let r = 0; r < Q; r++) {
    for (let g = 0; g < Q; g++) {
      for (let b = 0; b < Q; b++) {
        let sum = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dg = -1; dg <= 1; dg++) {
            for (let db = -1; db <= 1; db++) {
              const rr = r + dr;
              const gg = g + dg;
              const bb = b + db;
              if (rr >= 0 && rr < Q && gg >= 0 && gg < Q && bb >= 0 && bb < Q) {
                const d = Math.abs(dr) + Math.abs(dg) + Math.abs(db);
                sum += borderHist[(rr * Q + gg) * Q + bb] * (d === 0 ? 1.0 : d === 1 ? 0.35 : 0.12);
              }
            }
          }
        }
        smoothHist[(r * Q + g) * Q + b] = sum / borderSamples;
      }
    }
  }

  const torsoHist = new Float32Array(Q * Q * Q);
  let torsoSamples = 0;
  for (let y = Math.floor(h * 0.78); y < Math.floor(h * 0.96); y++) {
    for (let x = Math.floor(w * 0.38); x < Math.floor(w * 0.62); x++) {
      const p = (y * w + x) * 4;
      const qr = Math.min(Q - 1, Math.floor((rgba[p] * Q) / 256));
      const qg = Math.min(Q - 1, Math.floor((rgba[p + 1] * Q) / 256));
      const qb = Math.min(Q - 1, Math.floor((rgba[p + 2] * Q) / 256));
      torsoHist[(qr * Q + qg) * Q + qb] += 1;
      torsoSamples++;
    }
  }

  const sampleStep = Math.max(1, Math.floor(borderSamplesRgb.length / 3 / 180));
  const repBg: [number, number, number][] = [];
  for (let i = 0; i < borderSamplesRgb.length; i += sampleStep * 3) {
    repBg.push([borderSamplesRgb[i], borderSamplesRgb[i + 1], borderSamplesRgb[i + 2]]);
  }

  const isBg = new Uint8Array(total);
  const visited = new Uint8Array(total);
  const qx: number[] = [];
  const qy: number[] = [];
  let qh = 0;

  const canStepBg = (x: number, y: number): boolean => {
    const p = (y * w + x) * 4;
    const r = rgba[p];
    const g = rgba[p + 1];
    const b = rgba[p + 2];

    const qr = Math.min(Q - 1, Math.floor((r * Q) / 256));
    const qg = Math.min(Q - 1, Math.floor((g * Q) / 256));
    const qb = Math.min(Q - 1, Math.floor((b * Q) / 256));
    const bgScore = smoothHist[(qr * Q + qg) * Q + qb];
    const torsoScore = torsoSamples > 0 ? torsoHist[(qr * Q + qg) * Q + qb] / torsoSamples : 0;

    // Protect inner face skin + glasses/hair core ONLY if it does NOT strongly belong to outer background palette
    const dxSkull = (x - w * 0.5) / (w * 0.13);
    const dySkull = (y - h * 0.33) / (h * 0.18);
    if (dxSkull * dxSkull + dySkull * dySkull < 0.85 && bgScore < 0.025) {
      return false;
    }

    if (isPortraitSkinPixel(r, g, b) && x > w * 0.25 && x < w * 0.75 && y > h * 0.12 && y < h * 0.76 && bgScore < 0.025) {
      return false;
    }

    if (y > h * 0.65 && Math.abs(x - w * 0.5) < w * 0.28 && torsoScore >= 0.015) {
      return false;
    }
    if (bgScore >= 0.010 && bgScore >= torsoScore * 0.45) return true;

    let minD = Infinity;
    for (let k = 0; k < repBg.length; k++) {
      const dr = r - repBg[k][0];
      const dg = g - repBg[k][1];
      const db = b - repBg[k][2];
      const d = dr * dr + dg * dg + db * db;
      if (d < minD) minD = d;
    }
    return minD <= 32 * 32 && torsoScore < 0.025;
  };

  const trySeed = (x: number, y: number) => {
    const i = y * w + x;
    if (!visited[i] && canStepBg(x, y)) {
      visited[i] = 1;
      isBg[i] = 1;
      qx.push(x);
      qy.push(y);
    }
  };

  for (let x = 0; x < w; x++) trySeed(x, 0);
  for (let y = 0; y < Math.floor(h * 0.78); y++) {
    trySeed(0, y);
    trySeed(w - 1, y);
  }

  while (qh < qx.length) {
    const cx = qx[qh];
    const cy = qy[qh];
    qh++;
    const nbs = [
      [cx + 1, cy],
      [cx - 1, cy],
      [cx, cy + 1],
      [cx, cy - 1],
    ];
    for (const [nx, ny] of nbs) {
      if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
      const ni = ny * w + nx;
      if (visited[ni]) continue;
      visited[ni] = 1;
      if (canStepBg(nx, ny)) {
        isBg[ni] = 1;
        qx.push(nx);
        qy.push(ny);
      }
    }
  }

  const out = new Uint8ClampedArray(rgba);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let fgVotes = 0;
      let cnt = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
            fgVotes += isBg[ny * w + nx] ? 0 : 1;
            cnt++;
          }
        }
      }
      const fg = fgVotes / Math.max(1, cnt);
      const p = (y * w + x) * 4;
      out[p] = Math.round(out[p] * fg + bgR * (1 - fg));
      out[p + 1] = Math.round(out[p + 1] * fg + bgG * (1 - fg));
      out[p + 2] = Math.round(out[p + 2] * fg + bgB * (1 - fg));
      out[p + 3] = 255;
    }
  }
  return out;
}

export interface PassportTileRenderOptions {
  rotationDeg?: number;
  brightnessPct?: number; // 100 = neutral
  contrastPct?: number; // 100 = neutral
  saturationPct?: number; // 100 = neutral
  warmth?: number; // -30..+30
  zoom?: number; // 0.85..2.5
  panX?: number; // -50..50
  panY?: number; // -50..50
  studioBgHex?: string | null; // null = keep original
  autoHeadroom?: boolean;
}

/**
 * Renders a crisp, exact-dimension passport/photo tile canvas with rotation,
 * automatic head-and-shoulders headroom framing (prevents forehead clipping),
 * optional studio background replacement, and color/brightness baking.
 */
export function renderCroppedPassportTileCanvas(
  img: HTMLImageElement,
  tileW: number,
  tileH: number,
  opts: PassportTileRenderOptions = {}
): HTMLCanvasElement {
  const {
    rotationDeg = 0,
    brightnessPct = 100,
    contrastPct = 100,
    saturationPct = 100,
    warmth = 0,
    zoom = 1,
    panX = 0,
    panY = 0,
    studioBgHex = null,
    autoHeadroom = true,
  } = opts;

  const origW = img.naturalWidth || img.width || tileW;
  const origH = img.naturalHeight || img.height || tileH;
  const rotNorm = ((rotationDeg % 360) + 360) % 360;
  const swap = rotNorm === 90 || rotNorm === 270;
  const rw = swap ? origH : origW;
  const rh = swap ? origW : origH;

  // 1. Rotate source onto working canvas
  const rotCanvas = document.createElement('canvas');
  rotCanvas.width = rw;
  rotCanvas.height = rh;
  const rCtx = rotCanvas.getContext('2d');
  if (rCtx) {
    rCtx.translate(rw / 2, rh / 2);
    rCtx.rotate((rotNorm * Math.PI) / 180);
    rCtx.drawImage(img, -origW / 2, -origH / 2, origW, origH);
  }

  // 2. Determine smart portrait crop rectangle at target aspect ratio
  const targetRatio = tileW / Math.max(1, tileH);
  let crop = {
    sx: 0,
    sy: 0,
    sw: rw,
    sh: rh,
    dstScale: 1,
  };
  if (autoHeadroom) {
    const probeScale = Math.min(1, 320 / Math.max(rw, rh));
    const pw = Math.max(20, Math.round(rw * probeScale));
    const ph = Math.max(20, Math.round(rh * probeScale));
    const pCanvas = document.createElement('canvas');
    pCanvas.width = pw;
    pCanvas.height = ph;
    const pCtx = pCanvas.getContext('2d');
    if (pCtx) {
      pCtx.drawImage(rotCanvas, 0, 0, pw, ph);
      const pData = pCtx.getImageData(0, 0, pw, ph).data;
      const pCrop = computeSmartPortraitCropRect(pData, pw, ph, targetRatio, zoom, panX, panY);
      crop = {
        sx: pCrop.sx / probeScale,
        sy: pCrop.sy / probeScale,
        sw: pCrop.sw / probeScale,
        sh: pCrop.sh / probeScale,
        dstScale: pCrop.dstScale,
      };
    }
  } else {
    const srcRatio = rw / Math.max(1, rh);
    let bSw = rw;
    let bSh = rh;
    if (srcRatio > targetRatio) bSw = rh * targetRatio;
    else bSh = rw / targetRatio;
    const safeZ = Math.min(2.5, Math.max(0.85, zoom));
    const cropZ = Math.max(1.0, safeZ);
    const sw = bSw / cropZ;
    const sh = bSh / cropZ;
    crop = {
      sx: Math.min(rw - sw, Math.max(0, (rw - sw) * 0.5 - (panX / 100) * (rw - sw) * 0.5)),
      sy: Math.min(rh - sh, Math.max(0, (rh - sh) * 0.15 - (panY / 100) * (rh - sh) * 0.5)),
      sw,
      sh,
      dstScale: safeZ < 1.0 ? safeZ : 1.0,
    };
  }

  // 3. Draw cropped tile onto exact target canvas (preserving exact aspect ratio even on zoom < 1.0)
  const out = document.createElement('canvas');
  out.width = tileW;
  out.height = tileH;
  const oCtx = out.getContext('2d');
  if (!oCtx) return out;

  oCtx.fillStyle = studioBgHex || '#FFFFFF';
  oCtx.fillRect(0, 0, tileW, tileH);

  const dw = tileW * crop.dstScale;
  const dh = tileH * crop.dstScale;
  const dx = (tileW - dw) * 0.5;
  const dy = tileH - dh; // Anchor bottom cleanly while adding studio headroom above crown when zoomed out
  oCtx.drawImage(rotCanvas, crop.sx, crop.sy, crop.sw, crop.sh, dx, dy, dw, dh);

  // 4. Apply Studio Background replacement if chosen (before tone filters so bg stays pure or evenly balanced)
  if (studioBgHex) {
    const tileImg = oCtx.getImageData(0, 0, tileW, tileH);
    const replaced = replacePortraitBackgroundRgba(tileImg.data, tileW, tileH, studioBgHex);
    tileImg.data.set(replaced);
    oCtx.putImageData(tileImg, 0, 0);
  }

  // 5. Bake brightness, contrast, saturation, and warmth cleanly into pixels
  if (brightnessPct !== 100 || contrastPct !== 100 || saturationPct !== 100 || warmth !== 0) {
    const bDelta = ((brightnessPct - 100) / 100) * 128;
    const cVal = contrastPct / 100;
    const sVal = saturationPct / 100;
    const pxData = oCtx.getImageData(0, 0, tileW, tileH);
    const d = pxData.data;
    for (let i = 0; i < d.length; i += 4) {
      let r = d[i];
      let g = d[i + 1];
      let b = d[i + 2];

      r = (r - 128) * cVal + 128 + bDelta;
      g = (g - 128) * cVal + 128 + bDelta;
      b = (b - 128) * cVal + 128 + bDelta;

      if (sVal !== 1) {
        const l = 0.299 * r + 0.587 * g + 0.114 * b;
        r = l + (r - l) * sVal;
        g = l + (g - l) * sVal;
        b = l + (b - l) * sVal;
      }

      if (warmth !== 0) {
        r += warmth * 0.85;
        b -= warmth * 0.85;
      }

      d[i] = Math.min(255, Math.max(0, Math.round(r)));
      d[i + 1] = Math.min(255, Math.max(0, Math.round(g)));
      d[i + 2] = Math.min(255, Math.max(0, Math.round(b)));
    }
    oCtx.putImageData(pxData, 0, 0);
  }

  return out;
}

export function getPhysicalPaper300Dpi(
  paperSize: string,
  orientation: 'portrait' | 'landscape' = 'portrait'
): PhysicalPaperDimensions {
  const key = (paperSize || 'A4').toUpperCase();
  const base = BASE_PAPER_MM[key] || BASE_PAPER_MM.A4;
  const isLandscape = orientation === 'landscape';

  const widthMm = isLandscape ? Math.max(base.w, base.h) : Math.min(base.w, base.h);
  const heightMm = isLandscape ? Math.min(base.w, base.h) : Math.max(base.w, base.h);

  // For PVC_CARD keep horizontal default if portrait wasn't forced
  const finalW = key === 'PVC_CARD' && !isLandscape ? base.w : widthMm;
  const finalH = key === 'PVC_CARD' && !isLandscape ? base.h : heightMm;

  return {
    widthMm: finalW,
    heightMm: finalH,
    widthPx: Math.round(finalW * MM_TO_PX_300DPI),
    heightPx: Math.round(finalH * MM_TO_PX_300DPI),
    label: base.label,
  };
}

export function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/**
 * Stamps JFIF APP0 density metadata to 300 DPI so Windows Print Drivers & PDF converters
 * respect exact real-world physical measurements (1011x638px = exact 85.6x53.98mm).
 */
export async function stampJpeg300Dpi(blob: Blob): Promise<Blob> {
  try {
    const buf = new Uint8Array(await blob.arrayBuffer());
    // Standard JFIF APP0 starts at offset 2: FF E0 [lenH lenL] 4A 46 49 46 00 [verH verL] [units] [xH xL] [yH yL]
    if (
      buf.length > 20 &&
      buf[0] === 0xff &&
      buf[1] === 0xd8 &&
      buf[2] === 0xff &&
      buf[3] === 0xe0 &&
      buf[6] === 0x4a && // 'J'
      buf[7] === 0x46 && // 'F'
      buf[8] === 0x49 && // 'I'
      buf[9] === 0x46    // 'F'
    ) {
      buf[13] = 1; // units: 1 = dots per inch
      buf[14] = (300 >> 8) & 0xff;
      buf[15] = 300 & 0xff;
      buf[16] = (300 >> 8) & 0xff;
      buf[17] = 300 & 0xff;
      return new Blob([buf], { type: 'image/jpeg' });
    }
  } catch (_) {}
  return blob;
}

export interface AutoCropBox {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  cropped: boolean;
  removedAreaPercent: number;
}

export interface QuadPoint {
  x: number;
  y: number;
}

export interface DetectedDocumentQuad {
  detected: boolean;
  corners: [QuadPoint, QuadPoint, QuadPoint, QuadPoint]; // TL, TR, BR, BL in original image coords
  removedAreaPercent: number;
  detectedSkewDeg: number;
  isDocumentLikely: boolean;
}

function fitRobustEdgeLine(
  pts: QuadPoint[],
  hintDx: number,
  hintDy: number
): { a: number; b: number; c: number } | null {
  if (pts.length < 4) return null;
  let active = pts;
  let a = -hintDy;
  let b = hintDx;
  let c = 0;

  for (let iter = 0; iter < 4; iter++) {
    if (active.length < 3) break;
    let mx = 0;
    let my = 0;
    for (const p of active) {
      mx += p.x;
      my += p.y;
    }
    mx /= active.length;
    my /= active.length;

    let sxx = 0;
    let syy = 0;
    let sxy = 0;
    for (const p of active) {
      const dx = p.x - mx;
      const dy = p.y - my;
      sxx += dx * dx;
      syy += dy * dy;
      sxy += dx * dy;
    }

    const angle = 0.5 * Math.atan2(2 * sxy, sxx - syy);
    const tx = Math.cos(angle);
    const ty = Math.sin(angle);
    const nx = -ty;
    const ny = tx;
    const varT = sxx * tx * tx + 2 * sxy * tx * ty + syy * ty * ty;
    const varN = sxx * nx * nx + 2 * sxy * nx * ny + syy * ny * ny;
    if (varN <= varT) {
      a = nx;
      b = ny;
    } else {
      a = tx;
      b = ty;
    }
    c = -(a * mx + b * my);

    if (iter < 3) {
      const dists = active.map((p) => Math.abs(a * p.x + b * p.y + c)).sort((u, v) => u - v);
      const med = dists[Math.floor(dists.length * 0.5)] || 0;
      const thresh = Math.max(1.4, med * 2.0);
      const next = active.filter((p) => Math.abs(a * p.x + b * p.y + c) <= thresh);
      if (next.length >= Math.max(4, Math.floor(pts.length * 0.4))) {
        active = next;
      }
    }
  }
  return { a, b, c };
}

function intersectEdgeLines(
  l1: { a: number; b: number; c: number },
  l2: { a: number; b: number; c: number }
): QuadPoint | null {
  const det = l1.a * l2.b - l2.a * l1.b;
  if (Math.abs(det) < 1e-6) return null;
  return {
    x: (l1.b * l2.c - l2.b * l1.c) / det,
    y: (l2.a * l1.c - l1.a * l2.c) / det,
  };
}

function computeConvexHull2D(points: QuadPoint[]): QuadPoint[] {
  if (points.length <= 3) return points;
  const pts = points.slice().sort((a, b) => (a.x !== b.x ? a.x - b.x : a.y - b.y));
  const cross = (o: QuadPoint, a: QuadPoint, b: QuadPoint) =>
    (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower: QuadPoint[] = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
      lower.pop();
    }
    lower.push(p);
  }
  const upper: QuadPoint[] = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
      upper.pop();
    }
    upper.push(p);
  }
  lower.pop();
  upper.pop();
  return lower.concat(upper);
}

/**
 * Orders 4 quad corners clockwise [TL, TR, BR, BL] while preserving upright orientation
 * so cards tilted up to +/-44 deg never accidentally rotate 90 degrees.
 */
function orderQuadCorners(pts: QuadPoint[]): [QuadPoint, QuadPoint, QuadPoint, QuadPoint] {
  const cx = pts.reduce((s, p) => s + p.x, 0) / 4;
  const cy = pts.reduce((s, p) => s + p.y, 0) / 4;
  const sorted = pts
    .slice()
    .sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
  let bestShift = 0;
  let bestAlign = -Infinity;
  for (let shift = 0; shift < 4; shift++) {
    const cTL = sorted[shift];
    const cTR = sorted[(shift + 1) % 4];
    const cBR = sorted[(shift + 2) % 4];
    const cBL = sorted[(shift + 3) % 4];
    const topVecX = cTR.x - cTL.x;
    const topVecY = cTR.y - cTL.y;
    const leftVecY = cBL.y - cTL.y;
    const rightVecY = cBR.y - cTR.y;
    const score = topVecX + leftVecY * 0.8 + rightVecY * 0.8 - Math.abs(topVecY) * 0.35;
    if (score > bestAlign) {
      bestAlign = score;
      bestShift = shift;
    }
  }
  return [
    sorted[bestShift],
    sorted[(bestShift + 1) % 4],
    sorted[(bestShift + 2) % 4],
    sorted[(bestShift + 3) % 4],
  ];
}

function quadAreaShoelace(pts: QuadPoint[]): number {
  let area2 = 0;
  for (let i = 0; i < 4; i++) {
    const p1 = pts[i];
    const p2 = pts[(i + 1) % 4];
    area2 += p1.x * p2.y - p2.x * p1.y;
  }
  return Math.abs(area2) * 0.5;
}

function isPaperPixelTone(satVal: number, lumVal: number): boolean {
  return (satVal <= 34 && lumVal >= 120) || (lumVal >= 185 && satVal <= 68);
}

function validateAndRefineQuadFromMask(
  compId: Int32Array,
  bestComp: number,
  bestCount: number,
  dw: number,
  dh: number,
  origW: number,
  origH: number,
  grad: Float32Array,
  sat: Float32Array,
  lum: Float32Array,
  medBorderSat: number,
  compTouchTop: boolean,
  compTouchBot: boolean
): DetectedDocumentQuad | null {
  const total = dw * dh;
  let minY = dh;
  let maxY = 0;
  let compPaperCount = 0;
  const boundaryPts: QuadPoint[] = [];

  for (let y = 0; y < dh; y++) {
    for (let x = 0; x < dw; x++) {
      const idx = y * dw + x;
      if (compId[idx] !== bestComp) continue;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (isPaperPixelTone(sat[idx], lum[idx])) compPaperCount++;
      const isEdge =
        x === 0 ||
        x === dw - 1 ||
        y === 0 ||
        y === dh - 1 ||
        compId[idx - 1] !== bestComp ||
        compId[idx + 1] !== bestComp ||
        compId[idx - dw] !== bestComp ||
        compId[idx + dw] !== bestComp;
      if (isEdge) boundaryPts.push({ x, y });
    }
  }

  // Portrait headroom protection
  const cropH = maxY - minY + 1;
  if (
    (compTouchBot && !compTouchTop && minY > dh * 0.08) ||
    (compTouchTop && !compTouchBot && maxY < dh * 0.92)
  ) {
    const rowWidth = (ry: number) => {
      let c = 0;
      for (let x = 0; x < dw; x++) if (compId[ry * dw + x] === bestComp) c++;
      return c;
    };
    const headY = compTouchBot
      ? Math.min(dh - 1, minY + Math.round(cropH * 0.12))
      : Math.max(0, maxY - Math.round(cropH * 0.12));
    const baseY = compTouchBot ? Math.max(0, dh - 4) : Math.min(dh - 1, 3);
    if (medBorderSat > 24 && rowWidth(headY) < rowWidth(baseY) * 0.78) {
      return null;
    }
  }

  if (boundaryPts.length < 16) return null;
  const hull = computeConvexHull2D(boundaryPts);
  if (hull.length < 4) return null;

  const poly = hull.slice();
  const triArea = (a: QuadPoint, b: QuadPoint, c: QuadPoint) =>
    Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) * 0.5;
  while (poly.length > 4) {
    let minDropIdx = 0;
    let minDropArea = Infinity;
    for (let i = 0; i < poly.length; i++) {
      const loss = triArea(
        poly[(i - 1 + poly.length) % poly.length],
        poly[i],
        poly[(i + 1) % poly.length]
      );
      if (loss < minDropArea) {
        minDropArea = loss;
        minDropIdx = i;
      }
    }
    poly.splice(minDropIdx, 1);
  }
  if (poly.length !== 4) return null;

  const initQuad = orderQuadCorners(poly);
  const sidePts: [QuadPoint[], QuadPoint[], QuadPoint[], QuadPoint[]] = [[], [], [], []];
  const sideThresh = Math.max(4, Math.min(dw, dh) * 0.065);
  for (let s = 0; s < 4; s++) {
    const pA = initQuad[s];
    const pB = initQuad[(s + 1) % 4];
    const ex = pB.x - pA.x;
    const ey = pB.y - pA.y;
    const eLen = Math.hypot(ex, ey);
    if (eLen < 12) return null;
    const ux = ex / eLen;
    const uy = ey / eLen;
    for (const bp of boundaryPts) {
      const vx = bp.x - pA.x;
      const vy = bp.y - pA.y;
      const t = (vx * ux + vy * uy) / eLen;
      if (t >= 0.12 && t <= 0.88) {
        const perp = Math.abs(vx * -uy + vy * ux);
        if (perp <= sideThresh) sidePts[s].push(bp);
      }
    }
  }

  const lines = [0, 1, 2, 3].map((s) => {
    const pA = initQuad[s];
    const pB = initQuad[(s + 1) % 4];
    return fitRobustEdgeLine(sidePts[s], pB.x - pA.x, pB.y - pA.y);
  });

  let finalQuadProbe: [QuadPoint, QuadPoint, QuadPoint, QuadPoint] = initQuad;
  if (lines[0] && lines[1] && lines[2] && lines[3]) {
    const cTL = intersectEdgeLines(lines[3], lines[0]);
    const cTR = intersectEdgeLines(lines[0], lines[1]);
    const cBR = intersectEdgeLines(lines[1], lines[2]);
    const cBL = intersectEdgeLines(lines[2], lines[3]);
    if (cTL && cTR && cBR && cBL) {
      const refined = [cTL, cTR, cBR, cBL];
      const okBounds = refined.every(
        (p) => p.x >= -dw * 0.08 && p.x <= dw * 1.08 && p.y >= -dh * 0.08 && p.y <= dh * 1.08
      );
      if (okBounds) finalQuadProbe = orderQuadCorners(refined);
    }
  }

  const quadAreaProbe = quadAreaShoelace(finalQuadProbe);
  if (quadAreaProbe < total * 0.10 || bestCount / quadAreaProbe < 0.65) {
    return null;
  }

  for (let i = 0; i < 4; i++) {
    const prev = finalQuadProbe[(i + 3) % 4];
    const cur = finalQuadProbe[i];
    const next = finalQuadProbe[(i + 1) % 4];
    const v1x = prev.x - cur.x;
    const v1y = prev.y - cur.y;
    const v2x = next.x - cur.x;
    const v2y = next.y - cur.y;
    const d1 = Math.hypot(v1x, v1y);
    const d2 = Math.hypot(v2x, v2y);
    if (d1 < dw * 0.10 || d2 < dh * 0.10) return null;
    const cos = (v1x * v2x + v1y * v2y) / (d1 * d2);
    const deg = (Math.acos(Math.min(1, Math.max(-1, cos))) * 180) / Math.PI;
    if (deg < 50 || deg > 130) return null;
  }

  // Verify real contrast/edge support along perimeter (blocks cropping inner blobs inside full-bleed photos)
  let edgeHits = 0;
  let edgeSamples = 0;
  for (let s = 0; s < 4; s++) {
    const pA = finalQuadProbe[s];
    const pB = finalQuadProbe[(s + 1) % 4];
    for (let k = 2; k <= 18; k++) {
      const px = Math.round(pA.x + ((pB.x - pA.x) * k) / 20);
      const py = Math.round(pA.y + ((pB.y - pA.y) * k) / 20);
      if (px <= 1 || px >= dw - 2 || py <= 1 || py >= dh - 2) continue;
      edgeSamples++;
      let maxG = 0;
      for (let oy = -2; oy <= 2; oy++) {
        for (let ox = -2; ox <= 2; ox++) {
          const g = grad[Math.min(dh - 1, Math.max(0, py + oy)) * dw + Math.min(dw - 1, Math.max(0, px + ox))];
          if (g > maxG) maxG = g;
        }
      }
      if (maxG >= 10) edgeHits++;
    }
  }
  if (edgeSamples >= 16 && edgeHits / edgeSamples < 0.35) {
    return null;
  }

  const sx = origW / dw;
  const sy = origH / dh;
  const cxO = finalQuadProbe.reduce((s, p) => s + p.x * sx, 0) / 4;
  const cyO = finalQuadProbe.reduce((s, p) => s + p.y * sy, 0) / 4;
  const corners = finalQuadProbe.map((p) => ({
    x: Math.min(origW, Math.max(0, cxO + (p.x * sx - cxO) * 0.998)),
    y: Math.min(origH, Math.max(0, cyO + (p.y * sy - cyO) * 0.998)),
  })) as [QuadPoint, QuadPoint, QuadPoint, QuadPoint];

  const origQuadArea = quadAreaShoelace(corners);
  const removedAreaPercent = Math.max(0, Math.round((1 - origQuadArea / (origW * origH)) * 100));
  const topAngleDeg = (Math.atan2(corners[1].y - corners[0].y, corners[1].x - corners[0].x) * 180) / Math.PI;
  const detectedSkewDeg = Math.round(-topAngleDeg * 2) / 2;

  if (removedAreaPercent < 4 && Math.abs(detectedSkewDeg) < 1.5) return null;

  return {
    detected: true,
    corners,
    removedAreaPercent,
    detectedSkewDeg,
    isDocumentLikely: compPaperCount / Math.max(1, bestCount) >= 0.32,
  };
}

function detectQuadByEdgeProjection(
  gradX: Float32Array,
  gradY: Float32Array,
  gradMag: Float32Array,
  lum: Float32Array,
  sat: Float32Array,
  dw: number,
  dh: number,
  origW: number,
  origH: number
): DetectedDocumentQuad | null {
  const cx = dw * 0.5;
  const cy = dh * 0.5;
  const diag = Math.ceil(Math.hypot(dw, dh));

  const edges: { x: number; y: number; gx: number; gy: number; m: number }[] = [];
  for (let y = 1; y < dh - 1; y++) {
    for (let x = 1; x < dw - 1; x++) {
      const i = y * dw + x;
      const m = gradMag[i];
      if (m >= 9) {
        edges.push({ x, y, gx: gradX[i], gy: gradY[i], m });
      }
    }
  }
  if (edges.length < 60) return null;

  const evalAngle = (deg: number) => {
    const rad = (deg * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const projU = new Float32Array(diag * 2);
    const projV = new Float32Array(diag * 2);
    const offset = diag;

    for (const e of edges) {
      const dx = e.x - cx;
      const dy = e.y - cy;
      const dotU = Math.abs(e.gx * cos + e.gy * sin) / e.m;
      const dotV = Math.abs(-e.gx * sin + e.gy * cos) / e.m;
      if (dotU > 0.88) {
        const u = Math.round(dx * cos + dy * sin) + offset;
        if (u >= 0 && u < diag * 2) projU[u] += Math.min(45, e.m);
      }
      if (dotV > 0.88) {
        const v = Math.round(-dx * sin + dy * cos) + offset;
        if (v >= 0 && v < diag * 2) projV[v] += Math.min(45, e.m);
      }
    }

    const sm = (arr: Float32Array) => {
      const out = new Float32Array(arr.length);
      for (let i = 1; i < arr.length - 1; i++) {
        out[i] = arr[i - 1] * 0.25 + arr[i] * 0.5 + arr[i + 1] * 0.25;
      }
      return out;
    };
    const sU = sm(projU);
    const sV = sm(projV);

    const findPair = (arr: Float32Array, minGap: number) => {
      let maxVal = 0;
      for (let i = 0; i < arr.length; i++) if (arr[i] > maxVal) maxVal = arr[i];
      if (maxVal < 80) return null;

      const peaks: { pos: number; val: number }[] = [];
      for (let i = 2; i < arr.length - 2; i++) {
        if (
          arr[i] >= maxVal * 0.28 &&
          arr[i] >= arr[i - 1] &&
          arr[i] >= arr[i + 1] &&
          arr[i] >= arr[i - 2] &&
          arr[i] >= arr[i + 2]
        ) {
          peaks.push({ pos: i, val: arr[i] });
        }
      }
      if (peaks.length < 2) return null;

      let bestPairScore = -1;
      let pL = 0;
      let pR = 0;
      for (let a = 0; a < peaks.length; a++) {
        for (let b = a + 1; b < peaks.length; b++) {
          const gap = peaks[b].pos - peaks[a].pos;
          if (gap < minGap) continue;
          const sc = (peaks[a].val + peaks[b].val) * Math.pow(gap / minGap, 0.25);
          if (sc > bestPairScore) {
            bestPairScore = sc;
            pL = peaks[a].pos - offset;
            pR = peaks[b].pos - offset;
          }
        }
      }
      return bestPairScore > 0 ? { lo: pL, hi: pR, score: bestPairScore } : null;
    };

    const uPair = findPair(sU, dw * 0.22);
    const vPair = findPair(sV, dh * 0.22);
    if (!uPair || !vPair) return null;

    const cornersRot = [
      { u: uPair.lo, v: vPair.lo },
      { u: uPair.hi, v: vPair.lo },
      { u: uPair.hi, v: vPair.hi },
      { u: uPair.lo, v: vPair.hi },
    ];
    const cornersImg = cornersRot.map(({ u, v }) => ({
      x: cx + u * cos - v * sin,
      y: cy + u * sin + v * cos,
    }));
    if (!cornersImg.every((p) => p.x >= -dw * 0.05 && p.x <= dw * 1.05 && p.y >= -dh * 0.05 && p.y <= dh * 1.05)) {
      return null;
    }
    const areaFrac = ((uPair.hi - uPair.lo) * (vPair.hi - vPair.lo)) / (dw * dh);
    if (areaFrac < 0.10 || areaFrac > 0.94) return null;

    return {
      totalScore: uPair.score + vPair.score,
      u0: uPair.lo,
      u1: uPair.hi,
      v0: vPair.lo,
      v1: vPair.hi,
    };
  };

  let bestScore = -Infinity;
  let bestAngleDeg = 0;
  let bestBounds = { u0: 0, u1: 0, v0: 0, v1: 0 };

  for (let deg = -42; deg <= 42; deg += 2) {
    const r = evalAngle(deg);
    if (r && r.totalScore > bestScore) {
      bestScore = r.totalScore;
      bestAngleDeg = deg;
      bestBounds = { u0: r.u0, u1: r.u1, v0: r.v0, v1: r.v1 };
    }
  }
  if (bestScore < 0) return null;

  for (let deg = bestAngleDeg - 2; deg <= bestAngleDeg + 2; deg += 0.25) {
    const r = evalAngle(deg);
    if (r && r.totalScore > bestScore) {
      bestScore = r.totalScore;
      bestAngleDeg = deg;
      bestBounds = { u0: r.u0, u1: r.u1, v0: r.v0, v1: r.v1 };
    }
  }

  const rad = (bestAngleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const rawCorners = [
    { u: bestBounds.u0, v: bestBounds.v0 },
    { u: bestBounds.u1, v: bestBounds.v0 },
    { u: bestBounds.u1, v: bestBounds.v1 },
    { u: bestBounds.u0, v: bestBounds.v1 },
  ].map(({ u, v }) => ({
    x: cx + u * cos - v * sin,
    y: cy + u * sin + v * cos,
  }));

  let outsideHighLumCnt = 0;
  let outsideTotal = 0;
  let insidePaperCnt = 0;
  let insideTotal = 0;
  const { u0, u1, v0, v1 } = bestBounds;
  for (let y = 0; y < dh; y += 2) {
    for (let x = 0; x < dw; x += 2) {
      const dx = x - cx;
      const dy = y - cy;
      const u = dx * cos + dy * sin;
      const v = -dx * sin + dy * cos;
      const idx = y * dw + x;
      if (u >= u0 + 3 && u <= u1 - 3 && v >= v0 + 3 && v <= v1 - 3) {
        insideTotal++;
        if (isPaperPixelTone(sat[idx], lum[idx])) insidePaperCnt++;
      } else {
        outsideTotal++;
        if (gradMag[idx] > 18) outsideHighLumCnt++;
      }
    }
  }

  const ordered = orderQuadCorners(rawCorners);
  let hit = 0;
  let tot = 0;
  for (let s = 0; s < 4; s++) {
    const pA = ordered[s];
    const pB = ordered[(s + 1) % 4];
    for (let k = 2; k <= 18; k++) {
      const px = Math.round(pA.x + ((pB.x - pA.x) * k) / 20);
      const py = Math.round(pA.y + ((pB.y - pA.y) * k) / 20);
      if (px <= 1 || px >= dw - 2 || py <= 1 || py >= dh - 2) continue;
      tot++;
      let mx = 0;
      for (let oy = -2; oy <= 2; oy++) {
        for (let ox = -2; ox <= 2; ox++) {
          mx = Math.max(mx, gradMag[(py + oy) * dw + (px + ox)]);
        }
      }
      if (mx >= 9) hit++;
    }
  }
  if (tot < 16 || hit / tot < 0.62) return null;

  const outGradRatio = outsideHighLumCnt / Math.max(1, outsideTotal);
  const inPaperRatio = insidePaperCnt / Math.max(1, insideTotal);
  if ((outGradRatio > 0.16 && inPaperRatio < 0.65) || outGradRatio > 0.30) {
    return null;
  }

  const sx = origW / dw;
  const sy = origH / dh;
  const scaled = ordered.map((p) => ({
    x: Math.min(origW, Math.max(0, p.x * sx)),
    y: Math.min(origH, Math.max(0, p.y * sy)),
  })) as [QuadPoint, QuadPoint, QuadPoint, QuadPoint];
  const area = quadAreaShoelace(scaled);
  const removedAreaPercent = Math.max(0, Math.round((1 - area / (origW * origH)) * 100));
  const topDeg = (Math.atan2(scaled[1].y - scaled[0].y, scaled[1].x - scaled[0].x) * 180) / Math.PI;
  const detectedSkewDeg = Math.round(-topDeg * 2) / 2;
  if (removedAreaPercent < 5 && Math.abs(detectedSkewDeg) < 1.5) return null;

  return {
    detected: true,
    corners: scaled,
    removedAreaPercent,
    detectedSkewDeg,
    isDocumentLikely: inPaperRatio >= 0.32,
  };
}

/**
 * Multi-strategy 4-corner perspective document/card detector:
 * 1) Coarse 3D outer border histogram (colorful woven mats, bedsheets, patterned desks)
 * 2) Bilinear shadow-field background normalization (unequal room lighting & diagonal shadows)
 * 3) Fine 3D border histogram + morphological opening protrusion detachment (fingers/pens gripping card edges)
 * 4) Orientation-swept -42..+42 deg edge-projection detector (white/cream cards on marble/tile floors)
 */
export function detectDocumentQuadFromRgba(
  rgba: Uint8Array | Uint8ClampedArray,
  dw: number,
  dh: number,
  origW: number = dw,
  origH: number = dh
): DetectedDocumentQuad {
  const fail: DetectedDocumentQuad = {
    detected: false,
    corners: [
      { x: 0, y: 0 },
      { x: origW, y: 0 },
      { x: origW, y: origH },
      { x: 0, y: origH },
    ],
    removedAreaPercent: 0,
    detectedSkewDeg: 0,
    isDocumentLikely: false,
  };
  if (dw < 24 || dh < 24 || origW < 24 || origH < 24) return fail;

  const total = dw * dh;
  const lum = new Float32Array(total);
  const sat = new Float32Array(total);
  const gradX = new Float32Array(total);
  const gradY = new Float32Array(total);
  const gradMag = new Float32Array(total);

  for (let i = 0; i < total; i++) {
    const p = i * 4;
    const r = rgba[p];
    const g = rgba[p + 1];
    const b = rgba[p + 2];
    lum[i] = 0.299 * r + 0.587 * g + 0.114 * b;
    sat[i] = Math.max(r, g, b) - Math.min(r, g, b);
  }

  for (let y = 1; y < dh - 1; y++) {
    for (let x = 1; x < dw - 1; x++) {
      const i = y * dw + x;
      const gx = (lum[i + 1] - lum[i - 1]) * 0.5;
      const gy = (lum[i + dw] - lum[i - dw]) * 0.5;
      gradX[i] = gx;
      gradY[i] = gy;
      gradMag[i] = Math.hypot(gx, gy);
    }
  }

  const sampleEdgeBand = (x0: number, y0: number, x1: number, y1: number) => {
    const rs: number[] = [];
    const gs: number[] = [];
    const bs: number[] = [];
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const p = (y * dw + x) * 4;
        if (rgba[p + 3] < 20) continue;
        rs.push(rgba[p]);
        gs.push(rgba[p + 1]);
        bs.push(rgba[p + 2]);
      }
    }
    if (rs.length === 0) return [245, 245, 245];
    rs.sort((a, b) => a - b);
    gs.sort((a, b) => a - b);
    bs.sort((a, b) => a - b);
    const m = Math.floor(rs.length / 2);
    return [rs[m], gs[m], bs[m]];
  };

  const bx = Math.max(3, Math.round(dw * 0.045));
  const by = Math.max(3, Math.round(dh * 0.045));
  const cTL = sampleEdgeBand(0, 0, bx, by);
  const cTR = sampleEdgeBand(dw - bx - 1, 0, dw - 1, by);
  const cBL = sampleEdgeBand(0, dh - by - 1, bx, dh - 1);
  const cBR = sampleEdgeBand(dw - bx - 1, dh - by - 1, dw - 1, dh - 1);

  const morphOp = (src: Uint8Array, isDilate: boolean): Uint8Array => {
    const out = new Uint8Array(total);
    for (let y = 0; y < dh; y++) {
      for (let x = 0; x < dw; x++) {
        let hit = isDilate ? 0 : 1;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx;
            const ny = y + dy;
            const v = nx >= 0 && nx < dw && ny >= 0 && ny < dh ? src[ny * dw + nx] : 0;
            if (isDilate && v === 1) {
              hit = 1;
              break;
            }
            if (!isDilate && v === 0) {
              hit = 0;
              break;
            }
          }
          if ((isDilate && hit === 1) || (!isDilate && hit === 0)) break;
        }
        out[y * dw + x] = hit;
      }
    }
    return out;
  };

  const runHistogramPass = (Q: number, useShadowField: boolean): DetectedDocumentQuad | null => {
    const borderHist = new Float32Array(Q * Q * Q);
    let bCnt = 0;
    const bSats: number[] = [];

    for (let y = 0; y < dh; y++) {
      for (let x = 0; x < dw; x++) {
        const idx = y * dw + x;
        const p = idx * 4;
        if (rgba[p + 3] >= 20 && (x < bx || x >= dw - bx || y < by || y >= dh - by)) {
          const qr = Math.min(Q - 1, Math.floor((rgba[p] * Q) / 256));
          const qg = Math.min(Q - 1, Math.floor((rgba[p + 1] * Q) / 256));
          const qb = Math.min(Q - 1, Math.floor((rgba[p + 2] * Q) / 256));
          borderHist[(qr * Q + qg) * Q + qb] += 1;
          bCnt++;
          bSats.push(sat[idx]);
        }
      }
    }
    if (bCnt < 16) return null;

    bSats.sort((a, b) => a - b);
    const medBorderSat = bSats[Math.floor(bSats.length * 0.5)] || 0;

    const smoothHist = new Float32Array(Q * Q * Q);
    for (let r = 0; r < Q; r++) {
      for (let g = 0; g < Q; g++) {
        for (let b = 0; b < Q; b++) {
          let sum = 0;
          for (let dr = -1; dr <= 1; dr++) {
            for (let dg = -1; dg <= 1; dg++) {
              for (let db = -1; db <= 1; db++) {
                const rr = r + dr;
                const gg = g + dg;
                const bb = b + db;
                if (rr >= 0 && rr < Q && gg >= 0 && gg < Q && bb >= 0 && bb < Q) {
                  const d = Math.abs(dr) + Math.abs(dg) + Math.abs(db);
                  const w = d === 0 ? 1.0 : d === 1 ? 0.30 : 0.12;
                  sum += borderHist[(rr * Q + gg) * Q + bb] * w;
                }
              }
            }
          }
          smoothHist[(r * Q + g) * Q + b] = sum / bCnt;
        }
      }
    }

    const fgMask = new Uint8Array(total);
    for (let y = 0; y < dh; y++) {
      const ty = y / Math.max(1, dh - 1);
      for (let x = 0; x < dw; x++) {
        const idx = y * dw + x;
        const p = idx * 4;
        if (rgba[p + 3] < 20) continue;
        const qr = Math.min(Q - 1, Math.floor((rgba[p] * Q) / 256));
        const qg = Math.min(Q - 1, Math.floor((rgba[p + 1] * Q) / 256));
        const qb = Math.min(Q - 1, Math.floor((rgba[p + 2] * Q) / 256));
        const borderFreq = smoothHist[(qr * Q + qg) * Q + qb];
        const isPaper = sat[idx] <= 38 && lum[idx] >= 105;

        let isBgByField = false;
        if (useShadowField) {
          const tx = x / Math.max(1, dw - 1);
          const fR =
            (1 - tx) * (1 - ty) * cTL[0] +
            tx * (1 - ty) * cTR[0] +
            (1 - tx) * ty * cBL[0] +
            tx * ty * cBR[0];
          const fG =
            (1 - tx) * (1 - ty) * cTL[1] +
            tx * (1 - ty) * cTR[1] +
            (1 - tx) * ty * cBL[1] +
            tx * ty * cBR[1];
          const fB =
            (1 - tx) * (1 - ty) * cTL[2] +
            tx * (1 - ty) * cTR[2] +
            (1 - tx) * ty * cBL[2] +
            tx * ty * cBR[2];
          if (Math.hypot(rgba[p] - fR, rgba[p + 1] - fG, rgba[p + 2] - fB) < 38) {
            isBgByField = true;
          }
        }

        if (Q === 6) {
          if ((borderFreq < 0.014 || (isPaper && borderFreq < 0.036)) && !isBgByField) fgMask[idx] = 1;
        } else {
          if ((borderFreq < 0.008 || (isPaper && borderFreq < 0.022)) && !isBgByField) fgMask[idx] = 1;
        }
      }
    }

    let cleanFg = morphOp(fgMask, false);
    cleanFg = morphOp(cleanFg, true);
    cleanFg = morphOp(cleanFg, true);
    cleanFg = morphOp(cleanFg, false);

    // Fill enclosed holes inside documents/IDs by flood-filling outside from borders
    const visitedBg = new Uint8Array(total);
    const qx: number[] = [];
    const qy: number[] = [];
    let qh = 0;
    const seedBg = (x: number, y: number) => {
      const idx = y * dw + x;
      if (cleanFg[idx] === 0 && !visitedBg[idx]) {
        visitedBg[idx] = 1;
        qx.push(x);
        qy.push(y);
      }
    };
    for (let x = 0; x < dw; x++) {
      seedBg(x, 0);
      seedBg(x, dh - 1);
    }
    for (let y = 0; y < dh; y++) {
      seedBg(0, y);
      seedBg(dw - 1, y);
    }
    while (qh < qx.length) {
      const cx = qx[qh];
      const cy = qy[qh];
      qh++;
      const nbs = [
        [cx + 1, cy],
        [cx - 1, cy],
        [cx, cy + 1],
        [cx, cy - 1],
      ];
      for (const [nx, ny] of nbs) {
        if (nx >= 0 && nx < dw && ny >= 0 && ny < dh) {
          const ni = ny * dw + nx;
          if (cleanFg[ni] === 0 && !visitedBg[ni]) {
            visitedBg[ni] = 1;
            qx.push(nx);
            qy.push(ny);
          }
        }
      }
    }
    const filledFg = new Uint8Array(total);
    for (let i = 0; i < total; i++) filledFg[i] = visitedBg[i] ? 0 : 1;

    // Morphological opening (erode x2 then dilate x2) detaches thin gripping fingers/pens/clutter stalks
    let detachedFg = morphOp(filledFg, false);
    detachedFg = morphOp(detachedFg, false);
    detachedFg = morphOp(detachedFg, true);
    detachedFg = morphOp(detachedFg, true);

    const findBestComponentQuad = (mask: Uint8Array): DetectedDocumentQuad | null => {
      const compId = new Int32Array(total).fill(-1);
      let bestComp = -1;
      let bestCount = 0;
      let curComp = 0;
      let compTouchTop = false;
      let compTouchBot = false;

      for (let y = 0; y < dh; y++) {
        for (let x = 0; x < dw; x++) {
          const startIdx = y * dw + x;
          if (mask[startIdx] === 1 && compId[startIdx] < 0) {
            const cqx = [x];
            const cqy = [y];
            let cqh = 0;
            let tT = false;
            let tB = false;
            compId[startIdx] = curComp;
            while (cqh < cqx.length) {
              const cx = cqx[cqh];
              const cy = cqy[cqh];
              cqh++;
              if (cy <= 1) tT = true;
              if (cy >= dh - 2) tB = true;
              const nbs = [
                [cx + 1, cy],
                [cx - 1, cy],
                [cx, cy + 1],
                [cx, cy - 1],
              ];
              for (const [nx, ny] of nbs) {
                if (nx >= 0 && nx < dw && ny >= 0 && ny < dh) {
                  const ni = ny * dw + nx;
                  if (mask[ni] === 1 && compId[ni] < 0) {
                    compId[ni] = curComp;
                    cqx.push(nx);
                    cqy.push(ny);
                  }
                }
              }
            }
            if (cqx.length > bestCount) {
              bestCount = cqx.length;
              bestComp = curComp;
              compTouchTop = tT;
              compTouchBot = tB;
            }
            curComp++;
          }
        }
      }

      if (bestComp < 0 || bestCount < total * 0.10 || bestCount > total * 0.94) {
        return null;
      }

      return validateAndRefineQuadFromMask(
        compId,
        bestComp,
        bestCount,
        dw,
        dh,
        origW,
        origH,
        gradMag,
        sat,
        lum,
        medBorderSat,
        compTouchTop,
        compTouchBot
      );
    };

    const qFill = findBestComponentQuad(filledFg);
    const qDet = findBestComponentQuad(detachedFg);
    if (qFill && qDet) {
      return qDet.removedAreaPercent > qFill.removedAreaPercent + 3 ? qDet : qFill;
    }
    return qFill || qDet;
  };

  return (
    runHistogramPass(6, false) ||
    runHistogramPass(6, true) ||
    runHistogramPass(10, false) ||
    detectQuadByEdgeProjection(gradX, gradY, gradMag, lum, sat, dw, dh, origW, origH) ||
    fail
  );
}

function solveHomographyMatrix(
  dstPts: [QuadPoint, QuadPoint, QuadPoint, QuadPoint],
  srcPts: [QuadPoint, QuadPoint, QuadPoint, QuadPoint]
): number[] | null {
  const A: number[][] = [];
  const b: number[] = [];
  for (let i = 0; i < 4; i++) {
    const { x, y } = dstPts[i];
    const { x: u, y: v } = srcPts[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    b.push(v);
  }
  const n = 8;
  for (let i = 0; i < n; i++) {
    let maxRow = i;
    for (let k = i + 1; k < n; k++) {
      if (Math.abs(A[k][i]) > Math.abs(A[maxRow][i])) maxRow = k;
    }
    const tmpA = A[i];
    A[i] = A[maxRow];
    A[maxRow] = tmpA;
    const tmpB = b[i];
    b[i] = b[maxRow];
    b[maxRow] = tmpB;
    if (Math.abs(A[i][i]) < 1e-10) return null;
    for (let k = i + 1; k < n; k++) {
      const f = A[k][i] / A[i][i];
      for (let j = i; j < n; j++) A[k][j] -= f * A[i][j];
      b[k] -= f * b[i];
    }
  }
  const h = new Array(8).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = b[i];
    for (let j = i + 1; j < n; j++) s -= A[i][j] * h[j];
    h[i] = s / A[i][i];
  }
  return [...h, 1];
}

/**
 * Projective 4-point homography rectification mapping detected card/sheet quad into an upright flat rectangle.
 */
export function warpPerspectiveRgba(
  srcRgba: Uint8Array | Uint8ClampedArray,
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
  corners: [QuadPoint, QuadPoint, QuadPoint, QuadPoint]
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(dstW * dstH * 4);
  const H = solveHomographyMatrix(
    [
      { x: 0, y: 0 },
      { x: dstW - 1, y: 0 },
      { x: dstW - 1, y: dstH - 1 },
      { x: 0, y: dstH - 1 },
    ],
    corners
  );
  if (!H) return out;

  for (let y = 0; y < dstH; y++) {
    for (let x = 0; x < dstW; x++) {
      const wDiv = H[6] * x + H[7] * y + H[8];
      const sx = (H[0] * x + H[1] * y + H[2]) / wDiv;
      const sy = (H[3] * x + H[4] * y + H[5]) / wDiv;
      const dp = (y * dstW + x) * 4;
      const x0 = Math.floor(sx);
      const y0 = Math.floor(sy);
      if (x0 < 0 || x0 >= srcW || y0 < 0 || y0 >= srcH) {
        out[dp] = 255;
        out[dp + 1] = 255;
        out[dp + 2] = 255;
        out[dp + 3] = 255;
        continue;
      }
      const x1 = Math.min(srcW - 1, x0 + 1);
      const y1 = Math.min(srcH - 1, y0 + 1);
      const tx = sx - x0;
      const ty = sy - y0;
      const w00 = (1 - tx) * (1 - ty);
      const w10 = tx * (1 - ty);
      const w01 = (1 - tx) * ty;
      const w11 = tx * ty;
      const p00 = (y0 * srcW + x0) * 4;
      const p10 = (y0 * srcW + x1) * 4;
      const p01 = (y1 * srcW + x0) * 4;
      const p11 = (y1 * srcW + x1) * 4;
      out[dp] = Math.round(srcRgba[p00] * w00 + srcRgba[p10] * w10 + srcRgba[p01] * w01 + srcRgba[p11] * w11);
      out[dp + 1] = Math.round(srcRgba[p00 + 1] * w00 + srcRgba[p10 + 1] * w10 + srcRgba[p01 + 1] * w01 + srcRgba[p11 + 1] * w11);
      out[dp + 2] = Math.round(srcRgba[p00 + 2] * w00 + srcRgba[p10 + 2] * w10 + srcRgba[p01 + 2] * w01 + srcRgba[p11 + 2] * w11);
      out[dp + 3] = 255;
    }
  }
  return out;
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

  const bins = new Float32Array(180); // [-45..+45) in 0.5-deg steps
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

  // Peak energy around 0 deg (bins 87..93 cover -1.5..+1.5 deg)
  let zeroE = 0;
  for (let b = 87; b <= 93; b++) {
    if (smooth[b] > zeroE) zeroE = smooth[b];
  }

  // Search tilt angles outside [-1.8..+1.8] deg up to +-16 deg (bins 58..86 & 94..122)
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
 * Pure RGBA Smart Auto-Crop Engine:
 * Stage 1: Border-zone sampling + 4-connected BFS flood-fill removes any unwanted outer surface
 *          (wooden desk, bedsheet, floor, solid borders, screenshot chrome, or rotated diamond margin).
 * Stage 2: Inner uniform white/black scanner margin & mobile chrome peel.
 * Stage 3: 2-palette outer-border surround isolation for light tables, marble, & colored cards.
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

    // Seed any opaque perimeter pixel bordering rotated transparent padding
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

  // Outlier-resilient edge trim: step inward to contiguous foreground body (>=3% span),
  // skip isolated tiny corner dust specks (<1.5% total foreground separated by empty gap),
  // then step back smoothly while foreground pixels touch the body (preserves angled card corners!)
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

      // Measure contiguous island mass before next empty gap (>=2 empty slots)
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

  // Stage 2: Peel remaining off-white or dark scanner/screenshot bars (including mobile status/nav chrome)
  const checkUniformRowOrCol = (
    isRow: boolean,
    pos: number,
    a0: number,
    a1: number,
    isWhite: boolean
  ): boolean => {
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

  const cropWProbe = maxX - minX + 1;
  const cropHProbe = maxY - minY + 1;
  if (cropWProbe < dw * 0.14 || cropHProbe < dh * 0.14) {
    return { sx: 0, sy: 0, sw: origW, sh: origH, cropped: false, removedAreaPercent: 0 };
  }

  // Protect framed portraits / passport photos / graphics whose subject reaches top/bottom frame under backdrop/sky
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

/**
 * Finds non-empty content bounding box by trimming excess table/bedsheet/scan/screenshot borders
 */
export function detectContentBoundingBox(canvas: HTMLCanvasElement): AutoCropBox {
  const w = canvas.width;
  const h = canvas.height;
  if (w < 20 || h < 20) return { sx: 0, sy: 0, sw: w, sh: h, cropped: false, removedAreaPercent: 0 };

  const scale = Math.min(1, 360 / Math.max(w, h));
  const dw = Math.max(16, Math.round(w * scale));
  const dh = Math.max(16, Math.round(h * scale));

  const probe = document.createElement('canvas');
  probe.width = dw;
  probe.height = dh;
  const pCtx = probe.getContext('2d');
  if (!pCtx) return { sx: 0, sy: 0, sw: w, sh: h, cropped: false, removedAreaPercent: 0 };

  pCtx.drawImage(canvas, 0, 0, dw, dh);
  const imgData = pCtx.getImageData(0, 0, dw, dh).data;
  return computeAutoCropBoxFromRgba(imgData, dw, dh, w, h);
}

/**
 * Automatically crops extra background/padding out of any uploaded image File before upload.
 */
export async function autoCropImageFile(
  file: File,
  options: { cleanMode?: ProcessImageOptions['cleanMode'] } = {}
): Promise<{
  file: File;
  previewUrl: string;
  originalPreviewUrl: string;
  cropped: boolean;
  enhanced: boolean;
  removedAreaPercent: number;
  detectedSkewDeg?: number;
}> {
  const originalPreviewUrl = URL.createObjectURL(file);
  try {
    const img = await loadHtmlImage(originalPreviewUrl);
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    if (w < 20 || h < 20) {
      return {
        file,
        previewUrl: originalPreviewUrl,
        originalPreviewUrl,
        cropped: false,
        enhanced: false,
        removedAreaPercent: 0,
      };
    }

    const res = processImageWithStats(img, {
      autoTrim: true,
      autoDeskew: true,
      cleanMode: options.cleanMode ?? 'auto_smart',
    });
    if (!res.cropped && !res.enhanced) {
      return {
        file,
        previewUrl: originalPreviewUrl,
        originalPreviewUrl,
        cropped: false,
        enhanced: false,
        removedAreaPercent: 0,
      };
    }

    const blob: Blob | null = await new Promise((resolve) =>
      res.canvas.toBlob(resolve, 'image/jpeg', 0.94)
    );
    if (!blob) {
      return {
        file,
        previewUrl: originalPreviewUrl,
        originalPreviewUrl,
        cropped: false,
        enhanced: false,
        removedAreaPercent: 0,
      };
    }

    const dpiBlob = await stampJpeg300Dpi(blob);
    const croppedUrl = URL.createObjectURL(dpiBlob);
    const baseName = file.name.replace(/\.[^.]+$/, '');
    const outFile = new File([dpiBlob], `${baseName}_AutoCropped.jpg`, { type: 'image/jpeg' });

    return {
      file: outFile,
      previewUrl: croppedUrl,
      originalPreviewUrl,
      cropped: res.cropped || res.enhanced,
      enhanced: res.enhanced,
      removedAreaPercent: res.removedAreaPercent,
      detectedSkewDeg: res.detectedSkewDeg,
    };
  } catch {
    return {
      file,
      previewUrl: originalPreviewUrl,
      originalPreviewUrl,
      cropped: false,
      enhanced: false,
      removedAreaPercent: 0,
    };
  }
}

/**
 * Estimates smooth local paper illumination map strictly from valid neutral paper pixels,
 * diffusing paper illumination smoothly across embedded faces, photos, stamps, and ink.
 * Detects whether input is a photo/graphic vs an already-clean document vs a shadowed page.
 */
function buildLocalBackgroundMap(
  rgba: Uint8ClampedArray,
  w: number,
  h: number
): {
  bgMap: Float32Array;
  gw: number;
  gh: number;
  isDocument: boolean;
  isAlreadyClean: boolean;
  isUniformRoomLit: boolean;
  globalPaper: number;
} {
  const scale = Math.min(1, 100 / Math.max(w, h));
  const gw = Math.max(8, Math.round(w * scale));
  const gh = Math.max(8, Math.round(h * scale));
  const total = gw * gh;

  const srcR = new Float32Array(total).fill(-1);
  const srcG = new Float32Array(total).fill(-1);
  const srcB = new Float32Array(total).fill(-1);
  const paperLums: number[] = [];
  let brightNeutralCount = 0;

  for (let gy = 0; gy < gh; gy++) {
    const sy = Math.min(h - 1, Math.floor((gy * h) / gh));
    for (let gx = 0; gx < gw; gx++) {
      const sx = Math.min(w - 1, Math.floor((gx * w) / gw));
      const sp = (sy * w + sx) * 4;
      const pr = rgba[sp];
      const pg = rgba[sp + 1];
      const pb = rgba[sp + 2];
      const sat = Math.max(pr, pg, pb) - Math.min(pr, pg, pb);
      const lum = 0.299 * pr + 0.587 * pg + 0.114 * pb;
      if (sat <= 34 && lum >= 95) {
        paperLums.push(lum);
        if (lum >= 190 && sat <= 24) brightNeutralCount++;
      }
    }
  }

  paperLums.sort((a, b) => a - b);
  const paperRatio = paperLums.length / Math.max(1, total);
  const brightRatio = brightNeutralCount / Math.max(1, total);
  const isDocument = paperRatio >= 0.22 || brightRatio >= 0.14;

  const globalPaper =
    paperLums.length > 0 ? Math.max(145, paperLums[Math.floor(paperLums.length * 0.85)]) : 242;
  const paperLow =
    paperLums.length > 0 ? paperLums[Math.floor(paperLums.length * 0.15)] : 242;
  const isAlreadyClean = isDocument && paperLow >= 222 && globalPaper - paperLow <= 24;
  const isUniformRoomLit = isDocument && !isAlreadyClean && paperLow >= 182 && globalPaper - paperLow <= 28;

  // Populate only genuinely valid paper cells (leaves faces, photos, headers, ink invalid for diffusion)
  const minPaperLum = Math.max(92, globalPaper * 0.4);
  for (let gy = 0; gy < gh; gy++) {
    const sy = Math.min(h - 1, Math.floor((gy * h) / gh));
    for (let gx = 0; gx < gw; gx++) {
      const sx = Math.min(w - 1, Math.floor((gx * w) / gw));
      const sp = (sy * w + sx) * 4;
      const gi = gy * gw + gx;
      const pr = rgba[sp];
      const pg = rgba[sp + 1];
      const pb = rgba[sp + 2];
      const sat = Math.max(pr, pg, pb) - Math.min(pr, pg, pb);
      const lum = 0.299 * pr + 0.587 * pg + 0.114 * pb;
      if (sat <= 34 && lum >= minPaperLum) {
        srcR[gi] = pr;
        srcG[gi] = pg;
        srcB[gi] = pb;
      }
    }
  }

  // Pass 1: Local max strictly across valid paper cells (bridges thin ink lines)
  const radMax = Math.max(3, Math.min(9, Math.round(Math.min(gw, gh) * 0.08)));
  const hMaxR = new Float32Array(total).fill(-1);
  const hMaxG = new Float32Array(total).fill(-1);
  const hMaxB = new Float32Array(total).fill(-1);
  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) {
      let mR = -1, mG = -1, mB = -1;
      const x0 = Math.max(0, x - radMax);
      const x1 = Math.min(gw - 1, x + radMax);
      for (let kx = x0; kx <= x1; kx++) {
        const ki = y * gw + kx;
        if (srcR[ki] >= 0) {
          if (srcR[ki] > mR) mR = srcR[ki];
          if (srcG[ki] > mG) mG = srcG[ki];
          if (srcB[ki] > mB) mB = srcB[ki];
        }
      }
      const oi = y * gw + x;
      hMaxR[oi] = mR;
      hMaxG[oi] = mG;
      hMaxB[oi] = mB;
    }
  }

  let curR = new Float32Array(total).fill(-1);
  let curG = new Float32Array(total).fill(-1);
  let curB = new Float32Array(total).fill(-1);
  for (let y = 0; y < gh; y++) {
    const y0 = Math.max(0, y - radMax);
    const y1 = Math.min(gh - 1, y + radMax);
    for (let x = 0; x < gw; x++) {
      let mR = -1, mG = -1, mB = -1;
      for (let ky = y0; ky <= y1; ky++) {
        const ki = ky * gw + x;
        if (hMaxR[ki] >= 0) {
          if (hMaxR[ki] > mR) mR = hMaxR[ki];
          if (hMaxG[ki] > mG) mG = hMaxG[ki];
          if (hMaxB[ki] > mB) mB = hMaxB[ki];
        }
      }
      const oi = y * gw + x;
      curR[oi] = mR;
      curG[oi] = mG;
      curB[oi] = mB;
    }
  }

  // Pass 2: Diffuse valid paper illumination smoothly across invalid boxes (embedded photos, stamps, QR)
  for (let iter = 0; iter < 10; iter++) {
    const nxtR = new Float32Array(curR);
    const nxtG = new Float32Array(curG);
    const nxtB = new Float32Array(curB);
    let anyMissing = false;
    for (let y = 0; y < gh; y++) {
      for (let x = 0; x < gw; x++) {
        const oi = y * gw + x;
        if (curR[oi] >= 0) continue;
        anyMissing = true;
        let sR = 0, sG = 0, sB = 0, cnt = 0;
        if (x > 0 && curR[oi - 1] >= 0) { sR += curR[oi - 1]; sG += curG[oi - 1]; sB += curB[oi - 1]; cnt++; }
        if (x + 1 < gw && curR[oi + 1] >= 0) { sR += curR[oi + 1]; sG += curG[oi + 1]; sB += curB[oi + 1]; cnt++; }
        if (y > 0 && curR[oi - gw] >= 0) { sR += curR[oi - gw]; sG += curG[oi - gw]; sB += curB[oi - gw]; cnt++; }
        if (y + 1 < gh && curR[oi + gw] >= 0) { sR += curR[oi + gw]; sG += curG[oi + gw]; sB += curB[oi + gw]; cnt++; }
        if (cnt > 0) {
          nxtR[oi] = sR / cnt;
          nxtG[oi] = sG / cnt;
          nxtB[oi] = sB / cnt;
        }
      }
    }
    curR = nxtR;
    curG = nxtG;
    curB = nxtB;
    if (!anyMissing) break;
  }

  for (let i = 0; i < total; i++) {
    if (curR[i] < 0) {
      curR[i] = globalPaper;
      curG[i] = globalPaper;
      curB[i] = globalPaper;
    }
  }

  // Pass 3: Smooth separable blur across shadow transitions
  const radBlur = 3;
  const hBlurR = new Float32Array(total);
  const hBlurG = new Float32Array(total);
  const hBlurB = new Float32Array(total);
  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) {
      const x0 = Math.max(0, x - radBlur);
      const x1 = Math.min(gw - 1, x + radBlur);
      let sR = 0, sG = 0, sB = 0;
      const cnt = x1 - x0 + 1;
      for (let kx = x0; kx <= x1; kx++) {
        const ki = y * gw + kx;
        sR += curR[ki];
        sG += curG[ki];
        sB += curB[ki];
      }
      const oi = y * gw + x;
      hBlurR[oi] = sR / cnt;
      hBlurG[oi] = sG / cnt;
      hBlurB[oi] = sB / cnt;
    }
  }

  const bgFloor = Math.max(105, globalPaper * 0.45);
  const bgMap = new Float32Array(total * 3);
  for (let y = 0; y < gh; y++) {
    const y0 = Math.max(0, y - radBlur);
    const y1 = Math.min(gh - 1, y + radBlur);
    const cnt = y1 - y0 + 1;
    for (let x = 0; x < gw; x++) {
      let sR = 0, sG = 0, sB = 0;
      for (let ky = y0; ky <= y1; ky++) {
        const ki = ky * gw + x;
        sR += hBlurR[ki];
        sG += hBlurG[ki];
        sB += hBlurB[ki];
      }
      const oi = (y * gw + x) * 3;
      bgMap[oi] = Math.max(bgFloor, sR / cnt);
      bgMap[oi + 1] = Math.max(bgFloor, sG / cnt);
      bgMap[oi + 2] = Math.max(bgFloor, sB / cnt);
    }
  }

  return { bgMap, gw, gh, isDocument, isAlreadyClean, isUniformRoomLit, globalPaper };
}

export function applyPixelCleanFilter(
  canvas: HTMLCanvasElement,
  cleanMode: 'none' | 'auto_smart' | 'document_clean' | 'xerox_bw' | 'vibrant_color' | 'shadow_remover',
  brightness: number = 0,
  contrast: number = 0
): boolean {
  if (cleanMode === 'none' && brightness === 0 && contrast === 0) return false;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  try {
    const w = canvas.width;
    const h = canvas.height;
    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;
    const bFactor = (brightness * 255) / 100;
    const cFactor = (contrast + 100) / 100;
    const cFactorSq = cFactor * cFactor;

    const useAdaptiveMap = cleanMode === 'auto_smart' || cleanMode === 'document_clean' || cleanMode === 'xerox_bw';
    const localBg = useAdaptiveMap ? buildLocalBackgroundMap(d, w, h) : null;
    if (cleanMode === 'auto_smart') {
      if (!localBg || !localBg.isDocument || localBg.isAlreadyClean) {
        if (brightness === 0 && contrast === 0) return false;
      }
    }
    const effectiveMode =
      cleanMode === 'auto_smart'
        ? localBg && localBg.isDocument && !localBg.isAlreadyClean
          ? 'document_clean'
          : 'none'
        : cleanMode;
    if (effectiveMode === 'none' && brightness === 0 && contrast === 0) return false;

    for (let y = 0; y < h; y++) {
      const gyF = localBg ? Math.min(localBg.gh - 1.001, (y * localBg.gh) / h) : 0;
      const gy0 = Math.floor(gyF);
      const gy1 = Math.min(localBg ? localBg.gh - 1 : 0, gy0 + 1);
      const ty = gyF - gy0;

      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        let r = d[i];
        let g = d[i + 1];
        let b = d[i + 2];

        if (localBg) {
          const { bgMap, gw, isDocument, isAlreadyClean, isUniformRoomLit, globalPaper } = localBg;
          const gxF = Math.min(gw - 1.001, (x * gw) / w);
          const gx0 = Math.floor(gxF);
          const gx1 = Math.min(gw - 1, gx0 + 1);
          const tx = gxF - gx0;

          const p00 = (gy0 * gw + gx0) * 3;
          const p10 = (gy0 * gw + gx1) * 3;
          const p01 = (gy1 * gw + gx0) * 3;
          const p11 = (gy1 * gw + gx1) * 3;

          const w00 = (1 - tx) * (1 - ty);
          const w10 = tx * (1 - ty);
          const w01 = (1 - tx) * ty;
          const w11 = tx * ty;

          const bgR = bgMap[p00] * w00 + bgMap[p10] * w10 + bgMap[p01] * w01 + bgMap[p11] * w11;
          const bgG = bgMap[p00 + 1] * w00 + bgMap[p10 + 1] * w10 + bgMap[p01 + 1] * w01 + bgMap[p11 + 1] * w11;
          const bgB = bgMap[p00 + 2] * w00 + bgMap[p10 + 2] * w10 + bgMap[p01 + 2] * w01 + bgMap[p11 + 2] * w11;
          const bgLum = 0.299 * bgR + 0.587 * bgG + 0.114 * bgB;

          const nrDiv = Math.min(255, (r * 255) / bgR);
          const ngDiv = Math.min(255, (g * 255) / bgG);
          const nbDiv = Math.min(255, (b * 255) / bgB);
          const nLumDiv = 0.299 * nrDiv + 0.587 * ngDiv + 0.114 * nbDiv;

          if (cleanMode === 'xerox_bw') {
            const threshold = 166 - brightness;
            const val = nLumDiv > threshold ? 255 : 0;
            d[i] = val;
            d[i + 1] = val;
            d[i + 2] = val;
            continue;
          }

          if (!isDocument) {
            // Regular photo / colorful graphic: gentle natural vibrancy polish without bleaching skin/highlights
            const mean = (r + g + b) / 3;
            r = mean + (r - mean) * 1.1;
            g = mean + (g - mean) * 1.1;
            b = mean + (b - mean) * 1.1;
          } else if (isAlreadyClean) {
            // Already bright, evenly lit doc/card: preserve faces, pastel watermarks, & gray borders cleanly
            const lum = 0.299 * r + 0.587 * g + 0.114 * b;
            const sat = Math.max(r, g, b) - Math.min(r, g, b);
            if (lum > 234 && sat < 18) {
              const blend = Math.min(1, (lum - 234) / 18);
              r = r + (255 - r) * blend;
              g = g + (255 - g) * blend;
              b = b + (255 - b) * blend;
            } else if (lum < 110 && sat < 28) {
              const targetLum = Math.pow(lum / 110, 1.12) * 110;
              const ratio = targetLum / Math.max(1, lum);
              r *= ratio;
              g *= ratio;
              b *= ratio;
            }
          } else if (isUniformRoomLit) {
            // Evenly lit indoor doc photo (no harsh shadow): gentle uniform lift preserving cream tints & photos
            const lift = Math.min(1.24, 248 / Math.max(165, globalPaper));
            const rawMax = Math.max(r, g, b);
            const safeLift = rawMax > 0 ? Math.min(lift, 250 / rawMax) : 1;
            r = Math.min(255, r * safeLift);
            g = Math.min(255, g * safeLift);
            b = Math.min(255, b * safeLift);
            const lum2 = 0.299 * r + 0.587 * g + 0.114 * b;
            const sat2 = Math.max(r, g, b) - Math.min(r, g, b);
            if (lum2 < 120 && sat2 < 30) {
              const targetLum = Math.pow(lum2 / 120, 1.15) * 120;
              const ratio = targetLum / Math.max(1, lum2);
              r *= ratio;
              g *= ratio;
              b *= ratio;
            }
          } else {
            // Shadowed / dim document photo: normalize shadow illumination while preserving stamp/photo hues
            const rawMax = Math.max(r, g, b);
            const rawSat = rawMax - Math.min(r, g, b);
            const colorBlend = Math.max(0, Math.min(1, (rawSat - 24) / 36));
            const safeScale =
              rawMax > 0
                ? Math.min(Math.min(2.6, 250 / Math.max(95, bgLum)), 246 / rawMax)
                : 1;

            const pr = r * safeScale;
            const pg = g * safeScale;
            const pb = b * safeScale;

            let nr = nrDiv + (pr - nrDiv) * colorBlend;
            let ng = ngDiv + (pg - ngDiv) * colorBlend;
            let nb = nbDiv + (pb - nbDiv) * colorBlend;

            const nLum = 0.299 * nr + 0.587 * ng + 0.114 * nb;
            const nSat = Math.max(nr, ng, nb) - Math.min(nr, ng, nb);

            if (nLum > 222 && nSat < 24 && colorBlend < 0.3) {
              const blend = Math.min(1, (nLum - 222) / 26);
              nr = nr + (255 - nr) * blend;
              ng = ng + (255 - ng) * blend;
              nb = nb + (255 - nb) * blend;
            } else if (nLum < 165 && colorBlend < 0.45) {
              const targetLum = Math.pow(nLum / 165, 1.2) * 165;
              const ratio = targetLum / Math.max(1, nLum);
              nr = Math.min(255, nr * ratio);
              ng = Math.min(255, ng * ratio);
              nb = Math.min(255, nb * ratio);
            }
            r = nr;
            g = ng;
            b = nb;
          }
        } else {
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          if (cleanMode === 'shadow_remover') {
            if (lum < 160) {
              const boost = (160 - lum) * 0.45;
              r = Math.min(255, r + boost);
              g = Math.min(255, g + boost);
              b = Math.min(255, b + boost);
            }
          } else if (cleanMode === 'vibrant_color') {
            const mean = (r + g + b) / 3;
            r = mean + (r - mean) * 1.25 + 6;
            g = mean + (g - mean) * 1.25 + 6;
            b = mean + (b - mean) * 1.25 + 6;
          }
        }

        if (brightness !== 0) {
          r += bFactor;
          g += bFactor;
          b += bFactor;
        }
        if (contrast !== 0) {
          r = (r - 128) * cFactorSq + 128;
          g = (g - 128) * cFactorSq + 128;
          b = (b - 128) * cFactorSq + 128;
        }

        d[i] = Math.min(255, Math.max(0, r));
        d[i + 1] = Math.min(255, Math.max(0, g));
        d[i + 2] = Math.min(255, Math.max(0, b));
      }
    }
    ctx.putImageData(imgData, 0, 0);
    return true;
  } catch (_) {}
  return false;
}

export interface ProcessImageOptions {
  autoTrim?: boolean;
  autoDeskew?: boolean;
  autoRotateToLandscape?: boolean;
  rotationDeg?: number;
  fineAngleDeg?: number;
  brightness?: number;
  contrast?: number;
  manualCrop?: { top: number; bottom: number; left: number; right: number };
  cleanMode?: 'none' | 'auto_smart' | 'document_clean' | 'xerox_bw' | 'vibrant_color' | 'shadow_remover';
}

function estimateSkewForImage(img: HTMLImageElement, baseRotDeg: number): number {
  const ow = img.naturalWidth || img.width;
  const oh = img.naturalHeight || img.height;
  if (ow < 40 || oh < 40) return 0;
  const swap = Math.abs(baseRotDeg % 180) === 90;
  const rw = swap ? oh : ow;
  const rh = swap ? ow : oh;
  const scale = Math.min(1, 200 / Math.max(rw, rh));
  const dw = Math.max(32, Math.round(rw * scale));
  const dh = Math.max(32, Math.round(rh * scale));
  const probe = document.createElement('canvas');
  probe.width = dw;
  probe.height = dh;
  const ctx = probe.getContext('2d');
  if (!ctx) return 0;
  ctx.save();
  ctx.translate(dw / 2, dh / 2);
  ctx.rotate((baseRotDeg * Math.PI) / 180);
  const drawW = swap ? dh : dw;
  const drawH = swap ? dw : dh;
  ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();
  const data = ctx.getImageData(0, 0, dw, dh).data;
  return estimateSkewAngleFromRgba(data, dw, dh);
}

function trimTransparentRotationWedges(canvas: HTMLCanvasElement): {
  canvas: HTMLCanvasElement;
  cropped: boolean;
  removedAreaPercent: number;
} {
  const w = canvas.width;
  const h = canvas.height;
  if (w < 20 || h < 20) return { canvas, cropped: false, removedAreaPercent: 0 };
  const scale = Math.min(1, 180 / Math.max(w, h));
  const pw = Math.max(16, Math.round(w * scale));
  const ph = Math.max(16, Math.round(h * scale));
  const probe = document.createElement('canvas');
  probe.width = pw;
  probe.height = ph;
  const pCtx = probe.getContext('2d');
  if (!pCtx) return { canvas, cropped: false, removedAreaPercent: 0 };
  pCtx.drawImage(canvas, 0, 0, pw, ph);
  const data = pCtx.getImageData(0, 0, pw, ph).data;
  const box = computeOpaqueInscribedBoxFromRgba(data, pw, ph, w, h);
  if (!box.cropped) return { canvas, cropped: false, removedAreaPercent: 0 };

  const cropped = document.createElement('canvas');
  cropped.width = box.sw;
  cropped.height = box.sh;
  const cCtx = cropped.getContext('2d');
  if (!cCtx) return { canvas, cropped: false, removedAreaPercent: 0 };
  cCtx.drawImage(canvas, box.sx, box.sy, box.sw, box.sh, 0, 0, box.sw, box.sh);
  return { canvas: cropped, cropped: true, removedAreaPercent: box.removedAreaPercent };
}

export function processImageWithStats(
  img: HTMLImageElement,
  options: ProcessImageOptions = {}
): { canvas: HTMLCanvasElement; cropped: boolean; enhanced: boolean; removedAreaPercent: number; detectedSkewDeg: number } {
  const {
    autoTrim = true,
    autoDeskew = true,
    autoRotateToLandscape = false,
    rotationDeg = 0,
    fineAngleDeg = 0,
    brightness = 0,
    contrast = 0,
    manualCrop,
    cleanMode = 'none',
  } = options;

  const origW = img.naturalWidth || img.width;
  const origH = img.naturalHeight || img.height;

  // Step 1: Resolve orientation + try universal 4-corner perspective quad rectification first
  let baseRot = rotationDeg;
  if (autoRotateToLandscape) {
    const radCheck = ((baseRot % 360) + 360) % 360;
    const effectivePortrait =
      radCheck === 0 || radCheck === 180 ? origH > origW * 1.06 : origW > origH * 1.06;
    if (effectivePortrait) {
      baseRot = (baseRot + 90) % 360;
    }
  }

  let quadWarpedCanvas: HTMLCanvasElement | null = null;
  let quadRemovedPercent = 0;
  let quadSkewDeg = 0;

  if (autoTrim && fineAngleDeg === 0 && !manualCrop) {
    const swap = Math.abs(baseRot % 180) === 90;
    const rw = swap ? origH : origW;
    const rh = swap ? origW : origH;
    const scale = Math.min(1, 360 / Math.max(rw, rh));
    const dw = Math.max(24, Math.round(rw * scale));
    const dh = Math.max(24, Math.round(rh * scale));

    const pCanvas = document.createElement('canvas');
    pCanvas.width = dw;
    pCanvas.height = dh;
    const pCtx = pCanvas.getContext('2d');
    if (pCtx) {
      pCtx.save();
      pCtx.translate(dw / 2, dh / 2);
      pCtx.rotate((baseRot * Math.PI) / 180);
      pCtx.drawImage(img, -(swap ? dh : dw) / 2, -(swap ? dw : dh) / 2, swap ? dh : dw, swap ? dw : dh);
      pCtx.restore();

      const quad = detectDocumentQuadFromRgba(pCtx.getImageData(0, 0, dw, dh).data, dw, dh, rw, rh);
      if (quad.detected) {
        const [tl, tr, br, bl] = quad.corners;
        const rawOutW = Math.max(
          Math.hypot(tr.x - tl.x, tr.y - tl.y),
          Math.hypot(br.x - bl.x, br.y - bl.y)
        );
        const rawOutH = Math.max(
          Math.hypot(bl.x - tl.x, bl.y - tl.y),
          Math.hypot(br.x - tr.x, br.y - tr.y)
        );
        const capScale = Math.min(1, 2400 / Math.max(rawOutW, rawOutH, 1));
        const outW = Math.max(20, Math.round(rawOutW * capScale));
        const outH = Math.max(20, Math.round(rawOutH * capScale));

        if (autoRotateToLandscape && outH > outW * 1.06 && baseRot === rotationDeg) {
          return processImageWithStats(img, {
            ...options,
            autoRotateToLandscape: false,
            rotationDeg: (rotationDeg + 90) % 360,
          });
        }

        const srcCanvas = document.createElement('canvas');
        srcCanvas.width = rw;
        srcCanvas.height = rh;
        const sCtx = srcCanvas.getContext('2d');
        if (sCtx) {
          sCtx.save();
          sCtx.translate(rw / 2, rh / 2);
          sCtx.rotate((baseRot * Math.PI) / 180);
          sCtx.drawImage(img, -origW / 2, -origH / 2, origW, origH);
          sCtx.restore();

          const srcRgba = sCtx.getImageData(0, 0, rw, rh).data;
          const warpedRgba = warpPerspectiveRgba(srcRgba, rw, rh, outW, outH, quad.corners);
          const outCanvas = document.createElement('canvas');
          outCanvas.width = outW;
          outCanvas.height = outH;
          const outCtx = outCanvas.getContext('2d');
          if (outCtx) {
            const imgDataOut = outCtx.createImageData(outW, outH);
            imgDataOut.data.set(warpedRgba);
            outCtx.putImageData(imgDataOut, 0, 0);
            quadWarpedCanvas = outCanvas;
            quadRemovedPercent = quad.removedAreaPercent;
            quadSkewDeg = quad.detectedSkewDeg;
          }
        }
      }
    }
  }

  let finalCanvas: HTMLCanvasElement;
  let cropped = false;
  let removedAreaPercent = 0;
  let detectedSkewDeg = quadSkewDeg;

  if (quadWarpedCanvas) {
    finalCanvas = quadWarpedCanvas;
    cropped = true;
    removedAreaPercent = quadRemovedPercent;
  } else {
    detectedSkewDeg =
      autoTrim && autoDeskew && fineAngleDeg === 0 ? estimateSkewForImage(img, baseRot) : 0;
    const effectiveFineDeg = fineAngleDeg !== 0 ? fineAngleDeg : detectedSkewDeg;
    const totalAngleRad = ((baseRot + effectiveFineDeg) * Math.PI) / 180;
    const absCos = Math.abs(Math.cos(totalAngleRad));
    const absSin = Math.abs(Math.sin(totalAngleRad));
    const rotW = Math.max(1, Math.round(origW * absCos + origH * absSin));
    const rotH = Math.max(1, Math.round(origW * absSin + origH * absCos));

    const workCanvas = document.createElement('canvas');
    workCanvas.width = rotW;
    workCanvas.height = rotH;
    const wCtx = workCanvas.getContext('2d');
    if (!wCtx) {
      return {
        canvas: workCanvas,
        cropped: false,
        enhanced: false,
        removedAreaPercent: 0,
        detectedSkewDeg,
      };
    }

    wCtx.save();
    wCtx.translate(rotW / 2, rotH / 2);
    wCtx.rotate(totalAngleRad);
    wCtx.drawImage(img, -origW / 2, -origH / 2, origW, origH);
    wCtx.restore();

    finalCanvas = workCanvas;
    cropped = detectedSkewDeg !== 0;

    if (autoTrim) {
      const box = detectContentBoundingBox(workCanvas);
      if (autoRotateToLandscape && box.sh > box.sw * 1.06 && baseRot === rotationDeg) {
        return processImageWithStats(img, {
          ...options,
          autoRotateToLandscape: false,
          rotationDeg: (rotationDeg + 90) % 360,
        });
      }
      if (box.cropped && (box.sx > 0 || box.sy > 0 || box.sw < rotW || box.sh < rotH)) {
        const trimmed = document.createElement('canvas');
        trimmed.width = box.sw;
        trimmed.height = box.sh;
        const tCtx = trimmed.getContext('2d');
        if (tCtx) {
          tCtx.drawImage(workCanvas, box.sx, box.sy, box.sw, box.sh, 0, 0, box.sw, box.sh);
          finalCanvas = trimmed;
          cropped = true;
          removedAreaPercent = box.removedAreaPercent;
        }
      }

      if (Math.abs(effectiveFineDeg) >= 0.25) {
        const wedgeTrim = trimTransparentRotationWedges(finalCanvas);
        if (wedgeTrim.cropped) {
          finalCanvas = wedgeTrim.canvas;
          cropped = true;
          removedAreaPercent = Math.max(
            removedAreaPercent,
            Math.round((1 - (finalCanvas.width * finalCanvas.height) / (rotW * rotH)) * 100)
          );
        }
      }
    }

    const opaqueCanvas = document.createElement('canvas');
    opaqueCanvas.width = finalCanvas.width;
    opaqueCanvas.height = finalCanvas.height;
    const oCtx = opaqueCanvas.getContext('2d');
    if (oCtx) {
      oCtx.fillStyle = '#FFFFFF';
      oCtx.fillRect(0, 0, opaqueCanvas.width, opaqueCanvas.height);
      oCtx.drawImage(finalCanvas, 0, 0);
      finalCanvas = opaqueCanvas;
    }

    if (
      manualCrop &&
      (manualCrop.top > 0 || manualCrop.bottom > 0 || manualCrop.left > 0 || manualCrop.right > 0)
    ) {
      const cw = finalCanvas.width;
      const ch = finalCanvas.height;
      const mx = Math.round((cw * Math.min(40, Math.max(0, manualCrop.left))) / 100);
      const my = Math.round((ch * Math.min(40, Math.max(0, manualCrop.top))) / 100);
      const mw = Math.max(20, cw - mx - Math.round((cw * Math.min(40, Math.max(0, manualCrop.right))) / 100));
      const mh = Math.max(20, ch - my - Math.round((ch * Math.min(40, Math.max(0, manualCrop.bottom))) / 100));
      const mCanvas = document.createElement('canvas');
      mCanvas.width = mw;
      mCanvas.height = mh;
      const mCtx = mCanvas.getContext('2d');
      if (mCtx) {
        mCtx.fillStyle = '#FFFFFF';
        mCtx.fillRect(0, 0, mw, mh);
        mCtx.drawImage(finalCanvas, mx, my, mw, mh, 0, 0, mw, mh);
        finalCanvas = mCanvas;
        cropped = true;
        removedAreaPercent = Math.max(removedAreaPercent, Math.round((1 - (mw * mh) / (rotW * rotH)) * 100));
      }
    }
  }

  let enhanced = false;
  if (cleanMode !== 'none' || brightness !== 0 || contrast !== 0) {
    enhanced = applyPixelCleanFilter(finalCanvas, cleanMode, brightness, contrast);
  }

  return { canvas: finalCanvas, cropped, enhanced, removedAreaPercent, detectedSkewDeg };
}

export function processImageToCanvas(
  img: HTMLImageElement,
  options: ProcessImageOptions = {}
): HTMLCanvasElement {
  return processImageWithStats(img, options).canvas;
}

export function drawRoundedClip(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
