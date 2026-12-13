export interface SystemSlice {
  index: number;
  base64: string;
  mimeType: string;
  yStartRatio: number;
  yEndRatio: number;
}

/**
 * Loads a sheet music image File, applies rotation (0/90/180/270), enhances contrast
 * to remove smartphone shadows, and slices the page horizontally into grand-staff systems
 * using a horizontal ink-density projection profile.
 */
export async function preprocessAndSliceScorePage(
  file: File,
  rotationDeg = 0
): Promise<SystemSlice[]> {
  const img = await loadImageFromFile(file);
  const rot = ((rotationDeg % 360) + 360) % 360;
  const swapDims = rot === 90 || rot === 270;

  const maxDim = 1800;
  let w = img.width;
  let h = img.height;
  if (w > maxDim || h > maxDim) {
    const ratio = Math.min(maxDim / w, maxDim / h);
    w = Math.round(w * ratio);
    h = Math.round(h * ratio);
  }

  const canvas = document.createElement('canvas');
  canvas.width = swapDims ? h : w;
  canvas.height = swapDims ? w : h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context unavailable');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((rot * Math.PI) / 180);
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();

  const cw = canvas.width;
  const ch = canvas.height;

  // Gentle contrast & shadow cleanup so smartphone lighting unevenness disappears
  const imgData = ctx.getImageData(0, 0, cw, ch);
  const data = imgData.data;
  const rowDarkCounts = new Float32Array(ch);

  // Sample average luminance to find paper brightness
  let sumLum = 0;
  let samples = 0;
  for (let i = 0; i < data.length; i += 64) {
    sumLum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    samples++;
  }
  const avgLum = samples > 0 ? sumLum / samples : 200;
  const inkThreshold = Math.max(95, Math.min(185, avgLum * 0.72));

  for (let y = 0; y < ch; y++) {
    let darkInRow = 0;
    const rowOffset = y * cw * 4;
    for (let x = 0; x < cw; x++) {
      const idx = rowOffset + x * 4;
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      // Boost contrast cleanly (brighten paper, crisp up black notes/staves)
      let enhanced: number;
      if (lum > avgLum * 0.88) {
        enhanced = 255;
      } else if (lum < inkThreshold) {
        enhanced = Math.max(0, Math.round(lum * 0.55));
        darkInRow++;
      } else {
        const t = (lum - inkThreshold) / Math.max(1, avgLum * 0.88 - inkThreshold);
        enhanced = Math.round(60 + t * 195);
      }
      data[idx] = enhanced;
      data[idx + 1] = enhanced;
      data[idx + 2] = enhanced;
    }
    rowDarkCounts[y] = darkInRow / cw;
  }
  ctx.putImageData(imgData, 0, 0);

  // Detect horizontal staff bands separated by white gaps
  const bands = detectStaffSystemBands(rowDarkCounts, ch);

  const slices: SystemSlice[] = bands.map(([y0, y1], index) => {
    const sliceH = Math.max(40, y1 - y0);
    const sliceCanvas = document.createElement('canvas');
    sliceCanvas.width = cw;
    sliceCanvas.height = sliceH;
    const sCtx = sliceCanvas.getContext('2d')!;
    sCtx.fillStyle = '#ffffff';
    sCtx.fillRect(0, 0, cw, sliceH);
    sCtx.drawImage(canvas, 0, y0, cw, sliceH, 0, 0, cw, sliceH);
    const dataUrl = sliceCanvas.toDataURL('image/jpeg', 0.88);
    return {
      index,
      base64: dataUrl.split(',')[1] || '',
      mimeType: 'image/jpeg',
      yStartRatio: y0 / ch,
      yEndRatio: y1 / ch,
    };
  });

  return slices;
}

function detectStaffSystemBands(rowDark: Float32Array, height: number): Array<[number, number]> {
  // Smooth density slightly over 5px window
  const smooth = new Float32Array(height);
  for (let y = 0; y < height; y++) {
    let acc = 0;
    let cnt = 0;
    for (let dy = -2; dy <= 2; dy++) {
      const yy = y + dy;
      if (yy >= 0 && yy < height) {
        acc += rowDark[yy];
        cnt++;
      }
    }
    smooth[y] = acc / cnt;
  }

  // Rows with >1.6% dark pixels are considered content
  const contentThreshold = 0.016;
  const rawBands: Array<[number, number]> = [];
  let inBand = false;
  let startY = 0;

  for (let y = 0; y < height; y++) {
    const isDark = smooth[y] >= contentThreshold;
    if (isDark && !inBand) {
      inBand = true;
      startY = y;
    } else if (!isDark && inBand) {
      inBand = false;
      if (y - startY >= Math.max(12, height * 0.015)) {
        rawBands.push([startY, y]);
      }
    }
  }
  if (inBand && height - startY >= Math.max(12, height * 0.015)) {
    rawBands.push([startY, height]);
  }

  if (rawBands.length <= 1) {
    // If image is tall (portrait full page) and no clean gaps were detected, split into 2 overlapping halves
    if (height > 900) {
      return [
        [0, Math.round(height * 0.54)],
        [Math.round(height * 0.46), height],
      ];
    }
    return [[0, height]];
  }

  // Merge treble + bass staves that belong to the same grand staff system
  // Gap between treble & bass in one system is smaller than gap between systems
  const gaps: number[] = [];
  for (let i = 1; i < rawBands.length; i++) {
    gaps.push(rawBands[i][0] - rawBands[i - 1][1]);
  }
  const sortedGaps = [...gaps].sort((a, b) => a - b);
  const splitGapThreshold = Math.max(
    height * 0.028,
    sortedGaps[Math.floor(sortedGaps.length * 0.65)] * 0.85
  );

  const merged: Array<[number, number]> = [rawBands[0]];
  for (let i = 1; i < rawBands.length; i++) {
    const prev = merged[merged.length - 1];
    const curr = rawBands[i];
    const gap = curr[0] - prev[1];
    const combinedH = curr[1] - prev[0];

    // Merge if close enough AND combined height stays within ~32% of page (one grand staff)
    if (gap < splitGapThreshold && combinedH < height * 0.34) {
      prev[1] = curr[1];
    } else {
      merged.push([...curr]);
    }
  }

  // Merge tiny top title band into the first staff system so Gemini reads the title & tempo
  if (merged.length >= 2 && merged[0][1] - merged[0][0] < height * 0.09) {
    merged[1][0] = merged[0][0];
    merged.shift();
  }

  // Cap at max 6 systems per page by merging shortest adjacent pairs if needed
  while (merged.length > 6) {
    let bestIdx = 0;
    let smallestGap = Infinity;
    for (let i = 1; i < merged.length; i++) {
      const g = merged[i][0] - merged[i - 1][1];
      if (g < smallestGap) {
        smallestGap = g;
        bestIdx = i;
      }
    }
    merged[bestIdx - 1][1] = merged[bestIdx][1];
    merged.splice(bestIdx, 1);
  }

  // Add comfortable padding around each system
  const pad = Math.round(height * 0.018);
  return merged.map(([y0, y1]) => [Math.max(0, y0 - pad), Math.min(height, y1 + pad)]);
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('画像の読み込みに失敗しました'));
    };
    img.src = url;
  });
}
