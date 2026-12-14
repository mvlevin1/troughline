// ============================================================================
// TroughLine — Perspective & Shadow-Immune Spot Scanner v6 (scanner.js)
// ============================================================================
// Solves real-world iPhone beach camera physics:
// 1. Exact Aspect-Ratio Center Crop (`drawCoverToCanvas`): Prevents portrait
//    iPhone video (9:16 / 3:4) from pulling hidden feet, wet sand, and body
//    shadows from below the 4:3 viewfinder into the analysis buffer.
// 2. Bottom-Up Shorebreak Apron Detector: Scans UPWARD from the bottom of the
//    frame through wet reflective sand (which reflects blue sky!) and crashing
//    shorebreak rollers until foam drops into calmer water, excluding the
//    entire nearshore shorebreak zone from bar/trough/clarity scoring.
// 3. Row-Relative Shadow Rejection: Detects shadows by comparing each pixel
//    against its own horizontal row's median brightness (`lum < rowMedian * 0.84`),
//    catching shadows on bright wet sand, shallow swash, and open water alike.

(function (root) {
  const GRID_W = 160;
  const GRID_H = 120;

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  // Matches CSS `object-fit: cover` pixel-for-pixel AND avoids iOS Safari's
  // 9-arg EXIF orientation crop bug on <img> elements by normalizing via 4-arg drawImage first.
  function drawCoverToCanvas(source, destCanvas) {
    let drawSrc = source;
    let srcW = source.videoWidth || source.naturalWidth || source.width;
    let srcH = source.videoHeight || source.naturalHeight || source.height;
    const dstW = destCanvas.width;
    const dstH = destCanvas.height;
    const ctx = destCanvas.getContext("2d", { willReadFrequently: true });
    if (!srcW || !srcH) {
      ctx.drawImage(source, 0, 0, dstW, dstH);
      return;
    }

    if (source.tagName === "IMG" && typeof document !== "undefined") {
      const scale = Math.min(1, 960 / Math.max(srcW, srcH));
      const norm = document.createElement("canvas");
      norm.width = Math.max(1, Math.round(srcW * scale));
      norm.height = Math.max(1, Math.round(srcH * scale));
      norm.getContext("2d").drawImage(source, 0, 0, norm.width, norm.height);
      drawSrc = norm;
      srcW = norm.width;
      srcH = norm.height;
    }

    const srcAspect = srcW / srcH;
    const dstAspect = dstW / dstH;
    let sx = 0, sy = 0, sw = srcW, sh = srcH;
    if (srcAspect > dstAspect) {
      sw = srcH * dstAspect;
      sx = (srcW - sw) / 2;
    } else {
      sh = srcW / dstAspect;
      sy = (srcH - sh) / 2;
    }
    ctx.drawImage(drawSrc, sx, sy, sw, sh, 0, 0, dstW, dstH);
  }

  function rgbToHsvLum(r, g, b) {
    const rf = r / 255;
    const gf = g / 255;
    const bf = b / 255;
    const max = Math.max(rf, gf, bf);
    const min = Math.min(rf, gf, bf);
    const d = max - min;
    let h = 0;
    if (d > 1e-4) {
      if (max === rf) h = ((gf - bf) / d + (gf < bf ? 6 : 0)) * 60;
      else if (max === gf) h = ((bf - rf) / d + 2) * 60;
      else h = ((rf - gf) / d + 4) * 60;
    }
    const s = max < 1e-4 ? 0 : d / max;
    const lum = 0.299 * rf + 0.587 * gf + 0.114 * bf;
    return { h, s, v: max, lum };
  }

  function medianOfRow(arr, rowOffset, len) {
    const copy = new Float32Array(len);
    for (let i = 0; i < len; i++) copy[i] = arr[rowOffset + i];
    copy.sort();
    return copy[Math.floor(len * 0.60)]; // 60th percentile = unshadowed ambient row brightness!
  }

  /**
   * Analyze a stack of RGBA frames (GRID_W * GRID_H * 4).
   * context.shoreMaskPct: user-adjustable minimum bottom exclusion % (default 42 on sand, 28 on walkover)
   */
  function analyzeFrameStack(rgbaFrames, context = {}) {
    const vantage = context.vantage || "SAND";
    const defaultMaskPct = vantage === "ELEVATED" ? 28 : 42;
    const minBottomMaskPct = clamp(
      context.shoreMaskPct != null ? Number(context.shoreMaskPct) : defaultMaskPct,
      18,
      68
    );

    const nFrames = rgbaFrames.length;
    const N = GRID_W * GRID_H;

    const foamSum = new Float32Array(N);
    const lumSum = new Float32Array(N);
    const lumSqSum = new Float32Array(N);
    const motionSum = new Float32Array(N);
    const prevLum = new Float32Array(N);
    const rSum = new Float32Array(N);
    const gSum = new Float32Array(N);
    const bSum = new Float32Array(N);
    const rWaterSum = new Float32Array(N);
    const gWaterSum = new Float32Array(N);
    const bWaterSum = new Float32Array(N);
    const nonFoamFrames = new Uint16Array(N);
    const satSum = new Float32Array(N);
    const hueSin = new Float32Array(N);
    const hueCos = new Float32Array(N);

    for (let f = 0; f < nFrames; f++) {
      const data = rgbaFrames[f];
      for (let i = 0; i < N; i++) {
        const p = i * 4;
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        const { h, s, lum } = rgbToHsvLum(r, g, b);

        const isFoam = (lum > 0.73 && s < 0.25) ? 1.0 : (lum > 0.63 && s < 0.16 ? 0.65 : 0.0);
        foamSum[i] += isFoam;
        lumSum[i] += lum;
        lumSqSum[i] += lum * lum;
        if (f > 0) {
          motionSum[i] += Math.abs(lum - prevLum[i]);
        }
        prevLum[i] = lum;

        if (isFoam < 0.5) {
          rWaterSum[i] += r;
          gWaterSum[i] += g;
          bWaterSum[i] += b;
          nonFoamFrames[i]++;
        }

        rSum[i] += r;
        gSum[i] += g;
        bSum[i] += b;
        satSum[i] += s;
        const rad = (h * Math.PI) / 180;
        hueSin[i] += Math.sin(rad);
        hueCos[i] += Math.cos(rad);
      }
    }

    const foamMean = new Float32Array(N);
    const lumMean = new Float32Array(N);
    const lumStd = new Float32Array(N);
    const motionMean = new Float32Array(N);
    const rMean = new Float32Array(N);
    const gMean = new Float32Array(N);
    const bMean = new Float32Array(N);
    const satMean = new Float32Array(N);
    const hueMean = new Float32Array(N);

    for (let i = 0; i < N; i++) {
      foamMean[i] = foamSum[i] / nFrames;
      const lm = lumSum[i] / nFrames;
      lumMean[i] = lm;
      lumStd[i] = Math.sqrt(Math.max(0, lumSqSum[i] / nFrames - lm * lm));
      motionMean[i] = nFrames > 1 ? motionSum[i] / (nFrames - 1) : 0.0;
      rMean[i] = rSum[i] / nFrames;
      gMean[i] = gSum[i] / nFrames;
      bMean[i] = bSum[i] / nFrames;
      satMean[i] = satSum[i] / nFrames;
      let deg = (Math.atan2(hueSin[i] / nFrames, hueCos[i] / nFrames) * 180) / Math.PI;
      if (deg < 0) deg += 360;
      hueMean[i] = deg;
    }

    // ------------------------------------------------------------------------
    // Step 1: Row-Relative Shadow Mask (Catches Shadows on Bright Sand & Water!)
    // ------------------------------------------------------------------------
    // A body/phone/walkover shadow makes pixels 16–75% darker than unshadowed
    // pixels on the SAME horizontal row! Flood-filling row-relative dark pixels
    // from the bottom & lower sides catches shadows even on bright glazed wet sand.
    const rowRefLum = new Float32Array(GRID_H);
    const rowWaterLike = new Float32Array(GRID_H);
    const rowDrySandLike = new Float32Array(GRID_H);
    const rowFoamRaw = new Float32Array(GRID_H);

    for (let y = 0; y < GRID_H; y++) {
      rowRefLum[y] = medianOfRow(lumMean, y * GRID_W, GRID_W);
      let wAcc = 0, sAcc = 0, fAcc = 0;
      for (let x = 0; x < GRID_W; x++) {
        const i = y * GRID_W + x;
        const h = hueMean[i];
        const l = lumMean[i];
        const r = rMean[i], b = bMean[i];
        fAcc += foamMean[i];

        const s = satMean[i];
        // Space Coast water: sea-green / emerald / cyan / blue (82..256°), aerated white foam,
        // or overcast silver-grey sky-reflecting water (`s < 0.16` with neutral R/B balance)
        const coolWater = h >= 82 && h <= 256 && l > 0.10 && l < 0.90 && b >= r * 0.72;
        const overcastWater = s < 0.16 && l >= 0.20 && l <= 0.86 && Math.abs(r - b) < 22;
        const foamPixel = foamMean[i] > 0.40;
        if (coolWater || overcastWater || foamPixel) wAcc += 1;

        const litSand = h >= 12 && h <= 58 && r > b * 1.12 && l > 0.24 && foamMean[i] < 0.35;
        if (litSand) sAcc += 1;
      }
      rowWaterLike[y] = wAcc / GRID_W;
      rowDrySandLike[y] = sAcc / GRID_W;
      rowFoamRaw[y] = fAcc / GRID_W;
    }

    // Find TRUE sky-to-ocean horizon scanning top-down (continuous bright sky at top)
    let horizonY = 3;
    if (rowRefLum[1] >= 0.48 && rowRefLum[2] >= 0.48) {
      for (let y = 5; y < Math.round(GRID_H * 0.54); y++) {
        const aboveLum = (rowRefLum[y - 3] + rowRefLum[y - 2] + rowRefLum[y - 1]) / 3;
        const belowLum = (rowRefLum[y + 1] + rowRefLum[y + 2] + rowRefLum[y + 3]) / 3;
        if ((aboveLum - belowLum >= 0.08 && belowLum < 0.68 && rowWaterLike[Math.min(GRID_H - 1, y + 3)] >= 0.36) ||
            (rowRefLum[y] < 0.46 && rowWaterLike[y] >= 0.50)) {
          horizonY = y;
          break;
        }
      }
    }

    // Flood-fill foreground shadows starting from bottom 30% & lower side borders
    const shadowMask = new Uint8Array(N);
    const isShadowCandidate = (idx, y) => {
      const l = lumMean[idx];
      const ref = rowRefLum[y];
      return foamMean[idx] < 0.28 && (l < ref * 0.83 || l < 0.22);
    };

    const queue = [];
    const seedStartY = Math.round(GRID_H * 0.68);
    for (let y = seedStartY; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        const i = y * GRID_W + x;
        if (isShadowCandidate(i, y)) {
          shadowMask[i] = 1;
          queue.push(i);
        }
      }
    }
    let qHead = 0;
    while (qHead < queue.length) {
      const curr = queue[qHead++];
      const cy = Math.floor(curr / GRID_W);
      const cx = curr % GRID_W;
      if (cy <= horizonY + 3) continue;
      const nbs = [
        curr - GRID_W,
        curr + GRID_W,
        cx > 0 ? curr - 1 : -1,
        cx + 1 < GRID_W ? curr + 1 : -1
      ];
      for (const nb of nbs) {
        if (nb >= 0 && nb < N && !shadowMask[nb]) {
          const ny = Math.floor(nb / GRID_W);
          if (isShadowCandidate(nb, ny)) {
            shadowMask[nb] = 1;
            queue.push(nb);
          }
        }
      }
    }

    // Dilate shadowMask by 3 pixels so shadow penumbra edges NEVER create fake seams/targets!
    const dilatedShadow = new Uint8Array(shadowMask);
    for (let y = horizonY; y < GRID_H - 3; y++) {
      for (let x = 3; x < GRID_W - 3; x++) {
        if (shadowMask[y * GRID_W + x]) {
          for (let dy = -3; dy <= 3; dy++) {
            for (let dx = -3; dx <= 3; dx++) {
              dilatedShadow[(y + dy) * GRID_W + (x + dx)] = 1;
            }
          }
        }
      }
    }

    // ------------------------------------------------------------------------
    // Step 2: Bottom-Up Shorebreak Apron & Wet-Sand Exclusion (`swashStartY`)
    // ------------------------------------------------------------------------
    // Start with the perspective geometric cutoff (`100% - minBottomMaskPct`)
    let rawSandY = GRID_H - 3;
    for (let y = Math.round(GRID_H * 0.25); y < GRID_H - 3; y++) {
      if (rowDrySandLike[y] >= 0.45 && rowDrySandLike[y + 2] >= 0.45) {
        rawSandY = y;
        break;
      }
    }

    let swashStartY = Math.min(
      rawSandY - 4,
      Math.round(GRID_H * (1 - minBottomMaskPct / 100))
    );

    // Bottom-Up Shorebreak Climb: always preserve at least 18 rows of offshore water
    // below `horizonY` so normal beach horizon framing never collapses the window!
    const maxClimbTop = Math.max(horizonY + 18, horizonY + Math.round((swashStartY - horizonY) * 0.52));
    let yScan = Math.min(GRID_H - 4, swashStartY + 8);
    let inShorebreakApron = false;
    if (swashStartY > maxClimbTop) {
      for (let y = yScan; y >= Math.max(maxClimbTop, swashStartY - 12); y--) {
        if (rowFoamRaw[y] >= 0.30) {
          inShorebreakApron = true;
          swashStartY = Math.max(maxClimbTop, Math.min(swashStartY, y - 3));
        } else if (inShorebreakApron && rowFoamRaw[y] < 0.20) {
          swashStartY = Math.max(maxClimbTop, Math.min(swashStartY, y));
          break;
        }
      }
    }

    const fishableRows = swashStartY - horizonY;
    let waterPixelRatio = 0;
    let sandInBandRatio = 0;
    for (let y = horizonY; y < Math.max(horizonY + 1, swashStartY); y++) {
      waterPixelRatio += rowWaterLike[y];
      sandInBandRatio += rowDrySandLike[y];
    }
    if (fishableRows > 0) {
      waterPixelRatio /= fishableRows;
      sandInBandRatio /= fishableRows;
    }

    if (fishableRows < 12 || waterPixelRatio < 0.36 || sandInBandRatio > 0.34) {
      return {
        validWaterScene: false,
        gridW: GRID_W,
        gridH: GRID_H,
        horizonY,
        shoreY: Math.max(horizonY + 8, swashStartY),
        rawSandY,
        score: 0,
        verdict: "TILT UP TOWARD HORIZON",
        verdictTone: "slow",
        headline: "Frame is mostly shorebreak, sand, shadow, or indoors",
        coaching: "Tilt your phone UP 15–20° so the distant ocean/lagoon horizon sits near the top guide line. That pushes your shadow and the shorebreak down into the dark excluded bottom box so the scanner reads the real trough 20–90 yards out!",
        metrics: [],
        targets: [],
        hazards: [],
        foamMean,
        shadowMask: dilatedShadow,
        weedMask: new Float32Array(N),
        rockMask: new Float32Array(N)
      };
    }

    // ------------------------------------------------------------------------
    // Step 3: Offshore Zone Clarity, Sargassum & Boil-Verified Reefs
    // ------------------------------------------------------------------------
    const weedMask = new Float32Array(N);
    const rockMask = new Float32Array(N);

    let bgR = 0, bgG = 0, bgB = 0, bgCnt = 0;
    for (let y = horizonY + 2; y < swashStartY; y++) {
      for (let x = 0; x < GRID_W; x++) {
        const i = y * GRID_W + x;
        if (!dilatedShadow[i] && foamMean[i] < 0.35 && lumMean[i] > 0.18 && lumMean[i] < 0.82) {
          bgR += rMean[i]; bgG += gMean[i]; bgB += bMean[i]; bgCnt++;
        }
      }
    }
    if (bgCnt > 0) { bgR /= bgCnt; bgG /= bgCnt; bgB /= bgCnt; }

    let cleanColorAcc = 0;
    let siltColorAcc = 0;
    let nonFoamCount = 0;
    let weedPixels = 0;
    let rockPixels = 0;
    let validZonePixels = 0;
    let totalFoamAcc = 0;

    for (let y = horizonY + 2; y < swashStartY; y++) {
      for (let x = 0; x < GRID_W; x++) {
        const i = y * GRID_W + x;
        if (dilatedShadow[i]) continue;

        validZonePixels++;
        const f = foamMean[i];
        const l = lumMean[i];
        const s = satMean[i];
        const h = hueMean[i];
        const r = rMean[i], b = bMean[i];
        totalFoamAcc += f;

        // Offshore Reef / Rock Boil: dark, stationary, NOT blue shadow, NOT bottom-connected,
        // AND surrounded by breaking whitewater boil (`maxNearFoam >= 0.20`)!
        const stationaryEnough = nFrames >= 4 ? motionMean[i] < 0.038 : l < 0.15;
        const notBlueShadow = b <= r * 1.08 + 4;
        if (f < 0.18 && l < 0.20 && s < 0.36 && stationaryEnough && notBlueShadow && y > horizonY + 4 && y < swashStartY - 5) {
          let maxNearFoam = 0;
          for (let dy = -4; dy <= 4; dy += 2) {
            for (let dx = -4; dx <= 4; dx += 2) {
              const nf = foamMean[clamp(y + dy, horizonY, swashStartY - 1) * GRID_W + clamp(x + dx, 0, GRID_W - 1)];
              if (nf > maxNearFoam) maxNearFoam = nf;
            }
          }
          if (maxNearFoam >= 0.20) {
            rockMask[i] = 1.0;
            rockPixels++;
            continue;
          }
        }

        const warmerThanBg = (r - b) - (bgR - bgB) > 22;
        if (f < 0.35 && h >= 24 && h <= 72 && s >= 0.32 && l >= 0.14 && l <= 0.56 && warmerThanBg) {
          weedMask[i] = 1.0;
          weedPixels++;
          continue;
        }

        if (nonFoamFrames[i] > 0 && l > 0.14 && l < 0.88) {
          const wr = rWaterSum[i] / nonFoamFrames[i];
          const wg = gWaterSum[i] / nonFoamFrames[i];
          const wb = bWaterSum[i] / nonFoamFrames[i];

          const emeraldRatio = (wg + 0.90 * wb) / (2.0 * wr + 16);
          cleanColorAcc += clamp((emeraldRatio - 0.82) / 0.50, 0, 1);

          const mudRatio = (wr - 0.95 * wb) / (wg + 20);
          siltColorAcc += clamp(mudRatio / 0.26, 0, 1);
          nonFoamCount++;
        }
      }
    }

    validZonePixels = Math.max(1, validZonePixels);
    const avgFoam = totalFoamAcc / validZonePixels;
    const clarityScore01 = nonFoamCount > 20 ? cleanColorAcc / nonFoamCount : 0.45;
    const siltScore01 = nonFoamCount > 20 ? siltColorAcc / nonFoamCount : 0.30;
    const weedPct = (weedPixels / validZonePixels) * 100;
    const rockPct = (rockPixels / validZonePixels) * 100;

    // ------------------------------------------------------------------------
    // Step 4: Offshore Sandbar, Inside Trough & Rip-Cut Topology
    // ------------------------------------------------------------------------
    let maxRowFoam = 0;
    const rowFoam = new Float32Array(GRID_H);
    for (let y = horizonY + 2; y < swashStartY; y++) {
      let s = 0, cnt = 0;
      for (let x = 8; x < GRID_W - 8; x++) {
        const idx = y * GRID_W + x;
        if (!dilatedShadow[idx]) {
          s += foamMean[idx];
          cnt++;
        }
      }
      rowFoam[y] = cnt > 0 ? s / cnt : 0;
      if (rowFoam[y] > maxRowFoam) maxRowFoam = rowFoam[y];
    }

    const isCalmLagoon = avgFoam < 0.05 && maxRowFoam < 0.20;
    let outerBarY = null;
    let outerBarStrength = 0;
    let troughY = null;
    let troughCalmDepth = 0;
    let ripCutX = null;
    let ripCutContrast = 0;

    if (!isCalmLagoon) {
      const barSearchEnd = horizonY + Math.round(fishableRows * 0.68);
      let bestWeightedBar = 0;
      for (let y = horizonY + 3; y < barSearchEnd; y++) {
        const localPeak = Math.max(rowFoam[y], (rowFoam[y - 1] + rowFoam[y] + rowFoam[y + 1]) / 3);
        const zFrac = (y - horizonY) / fishableRows;
        const perspBoost = 1.28 - 0.38 * zFrac;
        if (localPeak >= 0.22 && localPeak * perspBoost > bestWeightedBar) {
          bestWeightedBar = localPeak * perspBoost;
          outerBarStrength = localPeak;
          outerBarY = y;
        }
      }

      if (outerBarY != null && outerBarY + 4 < swashStartY - 1 && avgFoam < 0.46) {
        let minTroughFoam = 1.0;
        for (let y = outerBarY + 4; y < swashStartY; y++) {
          const smooth = (rowFoam[y - 1] + rowFoam[y] + rowFoam[Math.min(swashStartY - 1, y + 1)]) / 3;
          if (smooth < minTroughFoam) {
            minTroughFoam = smooth;
            troughY = y;
          }
        }
        troughCalmDepth = clamp(outerBarStrength - minTroughFoam, 0, 1);
        if (troughCalmDepth < 0.12 || minTroughFoam > 0.28) {
          troughY = null;
        }
      }

      if (outerBarY != null) {
        const colFoam = new Float32Array(GRID_W);
        for (let x = 0; x < GRID_W; x++) {
          let acc = 0, cnt = 0;
          for (let dy = -3; dy <= 3; dy++) {
            const yy = clamp(outerBarY + dy, horizonY + 2, swashStartY - 1);
            acc += foamMean[yy * GRID_W + x];
            cnt++;
          }
          colFoam[x] = acc / cnt;
        }

        const win = 13;
        for (let cx = 24; cx < GRID_W - 24; cx++) {
          let centerGap = 0, leftShoulder = 0, rightShoulder = 0;
          for (let k = -win; k <= win; k++) centerGap += colFoam[cx + k];
          centerGap /= (2 * win + 1);
          for (let k = 1; k <= 18; k++) {
            leftShoulder += colFoam[Math.max(4, cx - win - k)];
            rightShoulder += colFoam[Math.min(GRID_W - 5, cx + win + k)];
          }
          leftShoulder /= 18;
          rightShoulder /= 18;
          const contrast = Math.min(leftShoulder, rightShoulder) - centerGap;
          if (contrast > ripCutContrast && contrast >= 0.15 && centerGap < 0.34) {
            ripCutContrast = contrast;
            ripCutX = cx;
          }
        }
      }
    }

    const hazards = [];
    const rockBox = findLargestBlobBox(rockMask, horizonY + 4, swashStartY - 3, 10);
    if (rockBox && rockPct >= 0.8) {
      hazards.push({ type: "ROCK", label: "🪨 Offshore Reef / Rock Boil", ...rockBox });
    }
    const weedBox = findLargestBlobBox(weedMask, horizonY + 4, swashStartY - 2, 14);
    if (weedBox && weedPct >= 1.8) {
      hazards.push({ type: "WEED", label: "🌿 Sargassum Weed", ...weedBox });
    }

    // ------------------------------------------------------------------------
    // Step 5: Score & Place Target Strictly in Offshore / Trough Window
    // ------------------------------------------------------------------------
    let structurePts = 48;
    let structureText = "Featureless open water — walk 50 yds to find an offshore bar or cut";

    if (isCalmLagoon) {
      const seam = findCalmSeamTarget(lumMean, dilatedShadow, horizonY + 4, swashStartY - 4);
      structurePts = seam.strength > 0.09 ? 82 : 66;
      structureText = seam.strength > 0.09
        ? "Visible grass/sand depth seam in calm water"
        : "Calm flat water — fan-cast search lures ahead of your walk";
    } else if (ripCutX != null && troughY != null) {
      structurePts = 96;
      structureText = "A+ Offshore Rip Cut feeding calm Inside Trough!";
    } else if (ripCutX != null) {
      structurePts = 88;
      structureText = "Defined Rip Cut channel breaking through offshore sandbar";
    } else if (troughY != null && troughCalmDepth >= 0.16) {
      structurePts = 85;
      structureText = "Clean Inside Trough (20–45 yds out) buffered by outer bar";
    } else if ((avgFoam > 0.42 || siltScore01 > 0.45) && troughY == null) {
      structurePts = 18;
      structureText = "Closed-out offshore whitewater churn — no reformed trough";
    }

    const clarityPts = clamp(Math.round(clarityScore01 * 95 - siltScore01 * 55 + 22), 12, 98);
    let clarityLabel = "Clean Emerald/Green";
    if (clarityPts < 40) clarityLabel = "Silty Brown ('Catfish Mud')";
    else if (clarityPts < 64) clarityLabel = "Slightly Stained / Sandy";

    let hazardPenalty = 0;
    if (weedPct >= 6.0) hazardPenalty += 26;
    else if (weedPct >= 2.0) hazardPenalty += 10;
    if (rockPct >= 0.8) hazardPenalty += 8;

    const finalScore = clamp(Math.round(0.50 * structurePts + 0.36 * clarityPts + 14 - hazardPenalty), 8, 98);

    let verdict = "BAD SPOT — KEEP WALKING";
    let verdictTone = "slow";
    if (finalScore >= 75) { verdict = "PRIME HOLDING SPOT"; verdictTone = "prime"; }
    else if (finalScore >= 54) { verdict = "FISHABLE POCKET"; verdictTone = "good"; }
    else if (finalScore >= 38) { verdict = "MARGINAL WATER"; verdictTone = "fair"; }

    const targets = [];
    if (finalScore >= 38) {
      if (isCalmLagoon) {
        const seam = findCalmSeamTarget(lumMean, dilatedShadow, horizonY + 4, swashStartY - 4);
        targets.push({ x: seam.x, y: seam.y, label: "🎯 #1 Cast: Offshore Seam" });
      } else if (ripCutX != null) {
        const ty = troughY != null ? Math.round((outerBarY + troughY) / 2) : outerBarY + 3;
        targets.push({
          x: ripCutX,
          y: clamp(ty, horizonY + 5, swashStartY - 5),
          label: "🎯 #1 Cast: Offshore Rip-Cut Slot"
        });
      } else if (troughY != null) {
        const bestX = findCleanestColumn(troughY, foamMean, weedMask, rockMask, dilatedShadow);
        targets.push({
          x: bestX,
          y: clamp(troughY, horizonY + 5, swashStartY - 5),
          label: "🎯 #1 Cast: Inside Trough (20–45 yds)"
        });
      } else if (rockBox) {
        const edgeX = rockBox.cx < GRID_W / 2 ? clamp(rockBox.x2 + 12, 16, GRID_W - 16) : clamp(rockBox.x1 - 12, 16, GRID_W - 16);
        targets.push({
          x: edgeX,
          y: clamp(rockBox.cy, horizonY + 5, swashStartY - 5),
          label: "🎯 #1 Cast: Sand Pocket Beside Reef"
        });
      }
    }

    const speciesName = (context.species && context.species.shortName) || "Pompano";
    let rigAdvice = "2-Drop Pompano Float Rig + 2–3 oz Pyramid";
    let coaching = "";

    if (finalScore < 38) {
      rigAdvice = "Relocate before rigging up";
      coaching = avgFoam > 0.42 && clarityPts < 45
        ? "Offshore zone beyond the shorebreak is blown-out brown churn. Walk 75–150 yds down the beach or pivot across A1A to the IRL."
        : "No defined offshore sandbar trough here (shorebreak & foreground shadows masked out). Walk 60–100 yds looking for an offshore whitewater line with calm green water inside it.";
    } else if (rockPct >= 0.8 || weedPct >= 3.0) {
      rigAdvice = weedPct >= 3.0
        ? "Weedless 3.5\" Paddle Tail on 1/4 oz EWG (30 lb Fluoro)"
        : "Single 3/8 oz Pink/Yellow 'Goofy' Jig (No Bottom Lead!)";
      coaching = `Good ${speciesName} holding water, but offshore ${rockPct >= 0.8 ? "reef boils" : "floating sargassum"} will foul bottom lead. Cast ${rigAdvice} to Target 🎯1.`;
    } else if (isCalmLagoon) {
      rigAdvice = "Clacker Popping Cork + Live Shrimp or DOA Paddle Tail";
      coaching = `Calm clean water (${clarityLabel}). Cast well past the shallow bank toward Target 🎯1.`;
    } else {
      rigAdvice = avgFoam > 0.34
        ? "2-Drop Float Rig + 3–4 oz Sputnik Spider Sinker"
        : "2-Drop Float Rig + 2 oz Pyramid (Sand Flea + Pink Fishbites)";
      coaching = ripCutX != null
        ? "Jackpot offshore structure! Shorebreak & body shadow are masked out below the yellow line — cast past the shorebreak straight into Target 🎯1."
        : "Clean parallel Melbourne Beach trough beyond the shorebreak wash. Flip your cast over the shorebreak lip into the green trough at Target 🎯1.";
    }

    return {
      validWaterScene: true,
      framesUsed: nFrames,
      vantage,
      shoreMaskPct: Math.round(((GRID_H - swashStartY) / GRID_H) * 100),
      gridW: GRID_W,
      gridH: GRID_H,
      horizonY,
      shoreY: swashStartY,
      rawSandY,
      outerBarY,
      troughY,
      ripCutX,
      isCalmLagoon,
      score: finalScore,
      verdict,
      verdictTone,
      headline: structureText,
      coaching,
      rigAdvice,
      clarityLabel,
      metrics: [
        { label: "Offshore Struct", val: `${structurePts}/100`, sub: ripCutX != null ? "Bar + Trough + Rip Cut" : (troughY != null ? "Bar + Inside Trough" : (isCalmLagoon ? "Calm Seam" : "No Offshore Bar")) },
        { label: "Water Clarity", val: `${clarityPts}/100`, sub: clarityLabel },
        { label: "Offshore Foam", val: `${Math.round(avgFoam * 100)}%`, sub: `Bottom ${Math.round(((GRID_H - swashStartY) / GRID_H) * 100)}% shore masked` },
        { label: "Snag & Weed", val: rockPct >= 0.8 ? "Reef Boil" : (weedPct >= 2.0 ? "Weed" : "Clean"), sub: "Body shadow masked" }
      ],
      targets,
      hazards,
      foamMean,
      shadowMask: dilatedShadow,
      weedMask,
      rockMask
    };
  }

  function findCleanestColumn(yRow, foamMean, weedMask, rockMask, shadowMask) {
    let bestX = Math.round(GRID_W * 0.5);
    let bestScore = -999;
    for (let x = 24; x < GRID_W - 24; x += 4) {
      let penalty = 0;
      for (let dy = -4; dy <= 4; dy++) {
        for (let dx = -8; dx <= 8; dx++) {
          const idx = clamp(yRow + dy, 0, GRID_H - 1) * GRID_W + clamp(x + dx, 0, GRID_W - 1);
          penalty += foamMean[idx] * 1.2 + weedMask[idx] * 3.5 + rockMask[idx] * 3.5 + (shadowMask[idx] ? 5.0 : 0);
        }
      }
      const centerBias = 1 - Math.abs(x - GRID_W / 2) / GRID_W;
      const sc = centerBias * 5 - penalty;
      if (sc > bestScore) {
        bestScore = sc;
        bestX = x;
      }
    }
    return bestX;
  }

  function findCalmSeamTarget(lumMean, shadowMask, yMin, yMax) {
    let bestX = Math.round(GRID_W * 0.52);
    let bestY = Math.round((yMin + yMax) * 0.45);
    let bestGrad = 0;
    for (let y = yMin + 4; y < yMax - 4; y += 2) {
      for (let x = 20; x < GRID_W - 20; x += 4) {
        const idx = y * GRID_W + x;
        if (
          shadowMask[idx] ||
          shadowMask[idx - 5] ||
          shadowMask[idx + 5] ||
          shadowMask[(y - 4) * GRID_W + x] ||
          shadowMask[(y + 4) * GRID_W + x]
        ) continue;
        const g1 = Math.abs(lumMean[y * GRID_W + (x + 4)] - lumMean[y * GRID_W + (x - 4)]);
        const g2 = Math.abs(lumMean[(y + 3) * GRID_W + x] - lumMean[(y - 3) * GRID_W + x]);
        const grad = g1 + g2;
        if (grad > bestGrad && grad < 0.30) {
          bestGrad = grad;
          bestX = x;
          bestY = y;
        }
      }
    }
    return { x: bestX, y: bestY, strength: bestGrad };
  }

  function findLargestBlobBox(mask, yMin, yMax, minCount) {
    if (yMax <= yMin + 4) return null;
    const tile = 8;
    let bestCount = 0;
    let bestTx = -1, bestTy = -1;
    for (let ty = Math.floor(yMin / tile); ty < Math.ceil(yMax / tile); ty++) {
      for (let tx = 1; tx < Math.floor(GRID_W / tile) - 1; tx++) {
        let cnt = 0;
        for (let dy = -3; dy < tile + 3; dy++) {
          for (let dx = -3; dx < tile + 3; dx++) {
            const yy = clamp(ty * tile + dy, yMin, yMax - 1);
            const xx = clamp(tx * tile + dx, 0, GRID_W - 1);
            if (mask[yy * GRID_W + xx] > 0.5) cnt++;
          }
        }
        if (cnt > bestCount) {
          bestCount = cnt;
          bestTx = tx;
          bestTy = ty;
        }
      }
    }
    if (bestCount < minCount) return null;
    const cx = bestTx * tile + 4;
    const cy = clamp(bestTy * tile + 4, yMin + 4, yMax - 4);
    return {
      x1: clamp(cx - 13, 4, GRID_W - 20),
      y1: clamp(cy - 8, yMin, yMax - 10),
      x2: clamp(cx + 13, 20, GRID_W - 4),
      y2: clamp(cy + 8, yMin + 8, yMax),
      cx,
      cy
    };
  }

  function renderAnnotatedCanvas(canvas, sourceImageCanvas, result, mode = "HUD") {
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(sourceImageCanvas, 0, 0, W, H);

    if (mode === "RAW" || !result) return;

    const sx = W / result.gridW;
    const sy = H / result.gridH;
    const swashPxY = result.shoreY * sy;

    // Paint excluded shadow pixels + Heatmap
    const overlay = document.createElement("canvas");
    overlay.width = result.gridW;
    overlay.height = result.gridH;
    const oCtx = overlay.getContext("2d");
    const img = oCtx.createImageData(result.gridW, result.gridH);

    for (let y = result.horizonY; y < result.shoreY; y++) {
      for (let x = 0; x < result.gridW; x++) {
        const i = y * result.gridW + x;
        const p = i * 4;
        if (result.shadowMask && result.shadowMask[i]) {
          // Tint masked body/boardwalk shadows slate-navy so user sees they are excluded!
          img.data[p] = 15; img.data[p + 1] = 23; img.data[p + 2] = 42; img.data[p + 3] = 165;
        } else if (mode === "HEATMAP" && result.validWaterScene) {
          if (result.rockMask[i] > 0.5) {
            img.data[p] = 239; img.data[p + 1] = 68; img.data[p + 2] = 68; img.data[p + 3] = 195;
          } else if (result.weedMask[i] > 0.5) {
            img.data[p] = 245; img.data[p + 1] = 158; img.data[p + 2] = 11; img.data[p + 3] = 195;
          } else {
            const f = result.foamMean[i];
            if (f >= 0.34) {
              img.data[p] = 224; img.data[p + 1] = 242; img.data[p + 2] = 254; img.data[p + 3] = Math.round(135 + f * 85);
            } else {
              img.data[p] = 16; img.data[p + 1] = 185; img.data[p + 2] = 129; img.data[p + 3] = Math.round((0.36 - f) * 350);
            }
          }
        }
      }
    }
    oCtx.putImageData(img, 0, 0);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(overlay, 0, 0, W, H);
    ctx.restore();

    // Shade out the entire Shorebreak / Swash / Foreground Shadow Zone below `swashPxY`!
    ctx.save();
    ctx.fillStyle = "rgba(9, 25, 41, 0.68)";
    ctx.fillRect(0, swashPxY, W, H - swashPxY);
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 2.2;
    ctx.setLineDash([7, 4]);
    ctx.beginPath();
    ctx.moveTo(0, swashPxY);
    ctx.lineTo(W, swashPxY);
    ctx.stroke();
    drawPillLabel(ctx, 10, Math.min(H - 8, swashPxY + 18), "⬇️ SHOREBREAK & BODY SHADOW MASKED OUT", "#b45309");

    if (!result.validWaterScene) {
      ctx.restore();
      return;
    }

    // Horizon Line
    ctx.strokeStyle = "rgba(125, 211, 252, 0.75)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, result.horizonY * sy);
    ctx.lineTo(W, result.horizonY * sy);
    ctx.stroke();

    if (result.outerBarY != null) {
      const by = result.outerBarY * sy;
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 5]);
      ctx.beginPath();
      if (result.ripCutX != null) {
        const gapLeft = (result.ripCutX - 13) * sx;
        const gapRight = (result.ripCutX + 13) * sx;
        ctx.moveTo(10, by);
        ctx.lineTo(Math.max(10, gapLeft), by);
        ctx.moveTo(Math.min(W - 10, gapRight), by);
        ctx.lineTo(W - 10, by);
      } else {
        ctx.moveTo(10, by);
        ctx.lineTo(W - 10, by);
      }
      ctx.stroke();
      drawPillLabel(ctx, 10, Math.max(18, by - 8), "OFFSHORE SANDBAR", "#0284c7");
    }

    if (result.troughY != null) {
      const ty = result.troughY * sy;
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(16, 185, 129, 0.20)";
      ctx.fillRect(0, ty - 11, W, 22);
      drawPillLabel(ctx, 10, Math.min(swashPxY - 6, ty + 9), "INSIDE TROUGH (20–45 YDS)", "#059669");
    }

    if (result.ripCutX != null && result.outerBarY != null) {
      const rx = result.ripCutX * sx;
      const topY = Math.max(result.horizonY * sy + 6, (result.outerBarY - 8) * sy);
      const botY = Math.min(swashPxY - 8, (result.troughY != null ? result.troughY : result.outerBarY + 12) * sy);
      ctx.setLineDash([]);
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(rx, botY);
      ctx.lineTo(rx, topY);
      ctx.lineTo(rx - 6, topY + 8);
      ctx.moveTo(rx, topY);
      ctx.lineTo(rx + 6, topY + 8);
      ctx.stroke();
      drawPillLabel(ctx, clamp(rx - 48, 8, W - 125), Math.max(18, topY - 10), "⚡ RIP CUT FUNNEL", "#ca8a04");
    }

    ctx.setLineDash([]);
    for (const hz of result.hazards) {
      const x = hz.x1 * sx;
      const y = hz.y1 * sy;
      const w = (hz.x2 - hz.x1) * sx;
      const h = (hz.y2 - hz.y1) * sy;
      ctx.strokeStyle = hz.type === "ROCK" ? "#ef4444" : "#f59e0b";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x, y, w, h);
      drawPillLabel(ctx, clamp(x, 6, W - 165), Math.max(18, y - 6), hz.label, hz.type === "ROCK" ? "#b91c1c" : "#b45309");
    }

    for (const tgt of result.targets) {
      const tx = tgt.x * sx;
      const ty = tgt.y * sy;
      ctx.strokeStyle = "#22c55e";
      ctx.fillStyle = "rgba(34, 197, 94, 0.28)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(tx, ty, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(tx, ty, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = "#fef08a";
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(tx - 25, ty); ctx.lineTo(tx - 10, ty);
      ctx.moveTo(tx + 10, ty); ctx.lineTo(tx + 25, ty);
      ctx.moveTo(tx, ty - 25); ctx.lineTo(tx, ty - 10);
      ctx.moveTo(tx, ty + 10); ctx.lineTo(tx, ty + 25);
      ctx.stroke();

      drawPillLabel(ctx, clamp(tx - 85, 8, W - 195), clamp(ty - 26, 18, swashPxY - 10), tgt.label, "#15803d");
    }

    if (result.score < 38) {
      drawPillLabel(ctx, W / 2 - 118, (result.horizonY * sy + swashPxY) / 2, "⛔ BLOWN OUT — WALK 75 YDS / PIVOT IRL", "#991b1b");
    }

    ctx.restore();
  }

  function drawPillLabel(ctx, x, y, text, bgColor) {
    ctx.save();
    ctx.font = "bold 10.5px -apple-system, BlinkMacSystemFont, sans-serif";
    const padX = 7;
    const tw = ctx.measureText(text).width;
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(x, y - 12, tw + padX * 2, 17, 6);
      ctx.fill();
    } else {
      ctx.fillRect(x, y - 12, tw + padX * 2, 17);
    }
    ctx.fillStyle = "#ffffff";
    ctx.fillText(text, x + padX, y);
    ctx.restore();
  }

  function generateDemoScene(presetId) {
    const W = 480, H = 360;
    const previewCanvas = document.createElement("canvas");
    previewCanvas.width = W;
    previewCanvas.height = H;
    const pCtx = previewCanvas.getContext("2d");

    const smallCanvas = document.createElement("canvas");
    smallCanvas.width = GRID_W;
    smallCanvas.height = GRID_H;
    const sCtx = smallCanvas.getContext("2d");

    const frames = [];
    const nFrames = 12;

    for (let f = 0; f < nFrames; f++) {
      const skyGrad = pCtx.createLinearGradient(0, 0, 0, 72);
      skyGrad.addColorStop(0, presetId === "silty_blowout" ? "#94a3b8" : "#60a5fa");
      skyGrad.addColorStop(1, presetId === "silty_blowout" ? "#cbd5e1" : "#bae6fd");
      pCtx.fillStyle = skyGrad;
      pCtx.fillRect(0, 0, W, 72);

      const waterGrad = pCtx.createLinearGradient(0, 72, 0, 272);
      if (presetId === "silty_blowout") {
        waterGrad.addColorStop(0, "#786652");
        waterGrad.addColorStop(1, "#9a7b5c");
      } else {
        waterGrad.addColorStop(0, "#0369a1");
        waterGrad.addColorStop(0.35, "#0d9488");
        waterGrad.addColorStop(1, "#115e59");
      }
      pCtx.fillStyle = waterGrad;
      pCtx.fillRect(0, 72, W, 200);

      pCtx.fillStyle = "#c2a882";
      pCtx.fillRect(0, 272, W, 88);

      const jitter = Math.sin(f * 0.9) * 3;

      if (presetId === "prime_rip_trough") {
        pCtx.fillStyle = "rgba(248, 250, 252, 0.92)";
        pCtx.fillRect(0, 102 + jitter * 0.6, 252, 12);
        pCtx.fillRect(330, 103 - jitter * 0.6, W - 330, 12);

        pCtx.fillStyle = "rgba(6, 95, 70, 0.42)";
        pCtx.fillRect(0, 124, W, 62);

        pCtx.fillStyle = "rgba(248, 250, 252, 0.95)";
        pCtx.fillRect(0, 224 + jitter * 1.5, W, 34);

        pCtx.fillStyle = "rgba(15, 23, 42, 0.58)";
        pCtx.beginPath();
        pCtx.ellipse(235, 315, 58, 130, 0, 0, Math.PI * 2);
        pCtx.fill();
      } else if (presetId === "coquina_weed_pocket") {
        pCtx.fillStyle = "rgba(248, 250, 252, 0.86)";
        pCtx.fillRect(0, 100 + jitter * 0.6, W, 11);

        pCtx.fillStyle = "rgba(241, 245, 249, 0.82)";
        pCtx.beginPath();
        pCtx.ellipse(118, 150 + jitter * 0.5, 44, 18, 0, 0, Math.PI * 2);
        pCtx.fill();
        pCtx.fillStyle = "#292524";
        pCtx.beginPath();
        pCtx.ellipse(118, 150, 32, 11, 0, 0, Math.PI * 2);
        pCtx.fill();

        pCtx.fillStyle = "#854d0e";
        pCtx.beginPath();
        pCtx.ellipse(368 + jitter, 148, 42, 15, 0.1, 0, 0, Math.PI * 2);
        pCtx.fill();

        pCtx.fillStyle = "rgba(248, 250, 252, 0.92)";
        pCtx.fillRect(0, 228 + jitter, W, 28);
      } else {
        for (let row = 86; row < 268; row += 19) {
          pCtx.fillStyle = "rgba(241, 245, 249, 0.85)";
          pCtx.fillRect(0, row + ((f * 4 + row) % 10) - 5, W, 13);
        }
      }

      sCtx.drawImage(previewCanvas, 0, 0, GRID_W, GRID_H);
      frames.push(sCtx.getImageData(0, 0, GRID_W, GRID_H).data);
    }

    return { previewCanvas, frames };
  }

  const API = {
    GRID_W,
    GRID_H,
    drawCoverToCanvas,
    analyzeFrameStack,
    renderAnnotatedCanvas,
    generateDemoScene
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = API;
  }
  root.TROUGHLINES_SCANNER = API;
})(typeof window !== "undefined" ? window : globalThis);
