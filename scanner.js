// ============================================================================
// TroughLine — Perspective-Aware Optical Spot Scanner v2 (scanner.js)
// ============================================================================
// Fixes two major real-world beach vision failure modes:
// 1. Foreshore / Shorebreak Exclusion: On a smartphone lens (~26mm), the ankle-
//    deep swash & shorebreak lip 10–25 ft at your feet occupies the bottom
//    38–48% of pixels below the horizon, while the real 15–90 yd trough & outer
//    sandbar are compressed near the top 8–55% below the horizon. v2 explicitly
//    detects and masks out the foreshore swash/shorebreak zone so shorebreak
//    never masquerades as an outer bar or muddies water-clarity readings.
// 2. Angler / Walkover Shadow Rejection: Rejects shadows via three physical laws:
//    (a) Foreground/bottom-edge connectivity flood-fill (body & boardwalk shadows
//        originate from the bottom/foreshore),
//    (b) Skylight chromaticity (shadows are cool blue-shifted B >= R, whereas
//        coquina/worm-rock is warm/neutral dark brown-grey), and
//    (c) Hydrodynamic boil collar (waves break/foam around real shallow rocks,
//        whereas waves pass smoothly through a shadow without breaking!).

(function (root) {
  const GRID_W = 160;
  const GRID_H = 120;

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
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

  /**
   * Analyze a stack of RGBA frames (each GRID_W * GRID_H * 4).
   * context.vantage: "SAND" (eye-level ~5.5 ft on beach) | "ELEVATED" (dune walkover / pier ~14+ ft)
   */
  function analyzeFrameStack(rgbaFrames, context = {}) {
    const vantage = context.vantage || "SAND";
    const nFrames = rgbaFrames.length;
    const N = GRID_W * GRID_H;

    const foamSum = new Float32Array(N);
    const lumSum = new Float32Array(N);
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

        const isFoam = (lum > 0.74 && s < 0.24) ? 1.0 : (lum > 0.64 && s < 0.15 ? 0.65 : 0.0);
        foamSum[i] += isFoam;
        lumSum[i] += lum;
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
    const motionMean = new Float32Array(N);
    const rMean = new Float32Array(N);
    const gMean = new Float32Array(N);
    const bMean = new Float32Array(N);
    const satMean = new Float32Array(N);
    const hueMean = new Float32Array(N);

    for (let i = 0; i < N; i++) {
      foamMean[i] = foamSum[i] / nFrames;
      lumMean[i] = lumSum[i] / nFrames;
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
    // Step 1: Horizon Finder + Foreshore / Shorebreak / Shadow Cutoff (`swashStartY`)
    // ------------------------------------------------------------------------
    const rowLum = new Float32Array(GRID_H);
    const rowWaterLike = new Float32Array(GRID_H);
    const rowSandOrShadowLike = new Float32Array(GRID_H);
    const rowFoamFull = new Float32Array(GRID_H);

    for (let y = 0; y < GRID_H; y++) {
      let lAcc = 0, wAcc = 0, sAcc = 0, fAcc = 0;
      for (let x = 0; x < GRID_W; x++) {
        const i = y * GRID_W + x;
        const h = hueMean[i];
        const l = lumMean[i];
        const r = rMean[i], b = bMean[i];
        lAcc += l;
        fAcc += foamMean[i];

        const coolWater = h >= 135 && h <= 252 && l > 0.10 && l < 0.90;
        const foamPixel = foamMean[i] > 0.42;
        if (coolWater || foamPixel) wAcc += 1;

        // Lit beach sand (warm tan) OR shadowed beach sand (very dark low-motion foreground)
        const litSand = h >= 14 && h <= 56 && r > b * 1.14 && l > 0.25 && foamMean[i] < 0.35;
        const shadowedGround = y > GRID_H * 0.52 && l < 0.26 && foamMean[i] < 0.18 && (nFrames > 1 ? motionMean[i] < 0.03 : true);
        if (litSand || shadowedGround) sAcc += 1;
      }
      rowLum[y] = lAcc / GRID_W;
      rowWaterLike[y] = wAcc / GRID_W;
      rowSandOrShadowLike[y] = sAcc / GRID_W;
      rowFoamFull[y] = fAcc / GRID_W;
    }

    // Find TRUE sky-to-ocean horizon by scanning TOP-DOWN from the top of the frame.
    // Crucial optical rule: every row ABOVE the true horizon must be continuous sky
    // (`rowLum >= 0.48`), so a bright white offshore sandbar (which has darker ocean
    // water above it!) can NEVER be mistaken for the sky horizon!
    let horizonY = 3;
    let foundSkyTop = rowLum[1] >= 0.48 && rowLum[2] >= 0.48;
    if (foundSkyTop) {
      for (let y = 5; y < Math.round(GRID_H * 0.56); y++) {
        const aboveLum = (rowLum[y - 3] + rowLum[y - 2] + rowLum[y - 1]) / 3;
        const belowLum = (rowLum[y + 1] + rowLum[y + 2] + rowLum[y + 3]) / 3;
        const drop = aboveLum - belowLum;
        if (drop >= 0.08 && belowLum < 0.68 && rowWaterLike[Math.min(GRID_H - 1, y + 3)] >= 0.38) {
          horizonY = y;
          break; // Stop at FIRST sky->ocean transition so offshore whitewater bars stay below horizonY!
        }
        // If luminance already dropped into dark ocean water gradually (hazy horizon), lock here:
        if (rowLum[y] < 0.46 && rowWaterLike[y] >= 0.50) {
          horizonY = y;
          break;
        }
      }
    }

    // Find raw sand edge starting from 25% height (catches camera aimed steeply down at sand/feet!)
    let rawSandY = GRID_H - 4;
    for (let y = Math.round(GRID_H * 0.25); y < GRID_H - 3; y++) {
      if (rowSandOrShadowLike[y] >= 0.48 && rowSandOrShadowLike[y + 2] >= 0.50) {
        rawSandY = y;
        break;
      }
    }

    // CRITICAL PERSPECTIVE CUTOFF (`swashStartY`):
    // Even before dry sand starts at `rawSandY`, the ankle-deep shorebreak lip &
    // receding swash (and your body shadow!) sit immediately above `rawSandY`.
    // On eye-level beach sand ("SAND"), fishable water (>15 yds out) sits in the
    // upper 58% of the horizon-to-sand span; on an elevated walkover ("ELEVATED"),
    // fishable water extends down to ~72% of the horizon-to-sand span.
    const maxFishableFrac = vantage === "ELEVATED" ? 0.72 : 0.58;
    let swashStartY = Math.min(
      rawSandY - 4,
      horizonY + Math.round((GRID_H - horizonY) * maxFishableFrac)
    );

    // Also look for a prominent inshore shorebreak foam band right above rawSandY
    // and place `swashStartY` ABOVE that shorebreak band so we never confuse the
    // shorebreak slap with an offshore sandbar!
    const shorebreakSearchTop = Math.max(horizonY + 18, Math.round(horizonY + (rawSandY - horizonY) * 0.52));
    for (let y = shorebreakSearchTop; y < rawSandY - 2; y++) {
      if (rowFoamFull[y] >= 0.42) {
        swashStartY = Math.min(swashStartY, y - 3);
        break;
      }
    }
    swashStartY = Math.min(rawSandY - 3, Math.max(horizonY + 6, swashStartY));

    // Validate that the fishable band (`horizonY .. swashStartY`) actually contains open water
    const fishableRows = swashStartY - horizonY;
    let waterPixelRatio = 0;
    let sandInBandRatio = 0;
    for (let y = horizonY; y < Math.max(horizonY + 1, swashStartY); y++) {
      waterPixelRatio += rowWaterLike[y];
      sandInBandRatio += rowSandOrShadowLike[y];
    }
    if (fishableRows > 0) {
      waterPixelRatio /= fishableRows;
      sandInBandRatio /= fishableRows;
    }

    if (fishableRows < 14 || waterPixelRatio < 0.36 || sandInBandRatio > 0.35) {
      return {
        validWaterScene: false,
        gridW: GRID_W,
        gridH: GRID_H,
        horizonY,
        shoreY: swashStartY,
        rawSandY,
        score: 0,
        verdict: "AIM HIGHER AT OPEN WATER",
        verdictTone: "slow",
        headline: "Camera is aimed too low at sand/shorebreak or indoors",
        coaching: "Tilt your phone slightly UP so the horizon sits near the top dashed line and open water 20–100 yards out fills the center of the screen (keeping your shadow and the shorebreak at the very bottom).",
        metrics: [],
        targets: [],
        hazards: [],
        foamMean,
        shadowMask: new Uint8Array(N),
        weedMask: new Float32Array(N),
        rockMask: new Float32Array(N)
      };
    }

    // ------------------------------------------------------------------------
    // Step 2: Bottom-Connected Shadow Mask (Eliminates Angler & Walkover Shadows!)
    // ------------------------------------------------------------------------
    // Any dark patch (`lum < ambientWaterLum * 0.72`) that touches `y >= swashStartY - 2`
    // (or left/right bottom corners) is flood-filled as FOREGROUND SHADOW and ignored!
    let sumWaterLum = 0, cntWaterLum = 0;
    let bgR = 0, bgG = 0, bgB = 0, bgCnt = 0;
    for (let y = horizonY + 2; y < swashStartY; y++) {
      for (let x = 0; x < GRID_W; x++) {
        const i = y * GRID_W + x;
        if (foamMean[i] < 0.35 && lumMean[i] > 0.18 && lumMean[i] < 0.82) {
          sumWaterLum += lumMean[i];
          cntWaterLum++;
          bgR += rMean[i]; bgG += gMean[i]; bgB += bMean[i]; bgCnt++;
        }
      }
    }
    const ambientLum = cntWaterLum > 20 ? sumWaterLum / cntWaterLum : 0.42;
    if (bgCnt > 0) { bgR /= bgCnt; bgG /= bgCnt; bgB /= bgCnt; }

    const shadowMask = new Uint8Array(N);
    const darkThresh = Math.max(0.24, ambientLum * 0.74);
    const queue = [];

    // Seed flood-fill along the foreshore boundary (`swashStartY - 2 .. GRID_H - 1`)
    for (let y = Math.max(horizonY + 6, swashStartY - 2); y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        const i = y * GRID_W + x;
        if (lumMean[i] < darkThresh && foamMean[i] < 0.25) {
          shadowMask[i] = 1;
          queue.push(i);
        }
      }
    }

    // Propagate connected dark shadow region upward so tall angler/boardwalk/pier
    // shadows projecting out onto the water are completely masked out!
    let qHead = 0;
    while (qHead < queue.length) {
      const curr = queue[qHead++];
      const cy = Math.floor(curr / GRID_W);
      const cx = curr % GRID_W;
      if (cy <= horizonY + 4) continue;
      const neighbors = [
        curr - GRID_W,
        curr + GRID_W,
        cx > 0 ? curr - 1 : -1,
        cx + 1 < GRID_W ? curr + 1 : -1
      ];
      for (const nb of neighbors) {
        if (nb >= 0 && nb < N && !shadowMask[nb]) {
          if (lumMean[nb] < darkThresh && foamMean[nb] < 0.25) {
            shadowMask[nb] = 1;
            queue.push(nb);
          }
        }
      }
    }

    // ------------------------------------------------------------------------
    // Step 3: Fishable Zone Clarity, Sargassum Weed & Boil-Verified Coquina Rock
    // ------------------------------------------------------------------------
    // Notice we ONLY analyze `y = horizonY + 2 .. swashStartY` (excluding shorebreak!)
    // AND skip `shadowMask[i] === 1`!
    const weedMask = new Float32Array(N);
    const rockMask = new Float32Array(N);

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
        if (shadowMask[i]) continue; // Never score your own shadow!

        validZonePixels++;
        const f = foamMean[i];
        const l = lumMean[i];
        const s = satMean[i];
        const h = hueMean[i];
        const r = rMean[i], g = gMean[i], b = bMean[i];
        totalFoamAcc += f;

        // Coquina / Jetty Rock Verification (3 Physical Checks):
        // 1. Dark & stationary (`l < 0.22`, low motion, NOT bottom-connected shadow),
        // 2. NOT cool blue-sky shadow (`b <= r * 1.12` — rock/algae is warm/neutral dark),
        // 3. Hydrodynamic wave boil/foam collar within ±5 px (`perimeterFoam >= 0.16`)!
        const stationaryEnough = nFrames >= 4 ? motionMean[i] < 0.042 : l < 0.16;
        const notBlueShadow = b <= r * 1.12 + 6;
        if (f < 0.20 && l < 0.22 && s < 0.38 && stationaryEnough && notBlueShadow && y > horizonY + 5 && y < swashStartY - 4) {
          let maxNearFoam = 0;
          for (let dy = -5; dy <= 5; dy += 2) {
            for (let dx = -5; dx <= 5; dx += 2) {
              const ny = clamp(y + dy, horizonY, swashStartY - 1);
              const nx = clamp(x + dx, 0, GRID_W - 1);
              const nf = foamMean[ny * GRID_W + nx];
              if (nf > maxNearFoam) maxNearFoam = nf;
            }
          }
          if (maxNearFoam >= 0.16) {
            rockMask[i] = 1.0;
            rockPixels++;
            continue;
          }
        }

        // Floating sargassum / sea-weed mats: golden-olive clumps warmer than ambient water
        const warmerThanBg = (r - b) - (bgR - bgB) > 22;
        if (f < 0.35 && h >= 24 && h <= 72 && s >= 0.32 && l >= 0.14 && l <= 0.56 && warmerThanBg) {
          weedMask[i] = 1.0;
          weedPixels++;
          continue;
        }

        // Evaluate clarity on un-foamed water frames inside the offshore/trough zone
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
    // Step 4: Perspective-Weighted Offshore Bar, Inside Trough & Rip-Cut Finder
    // ------------------------------------------------------------------------
    let maxRowFoam = 0;
    const rowFoam = new Float32Array(GRID_H);
    for (let y = horizonY + 2; y < swashStartY; y++) {
      let s = 0, cnt = 0;
      for (let x = 8; x < GRID_W - 8; x++) {
        const idx = y * GRID_W + x;
        if (!shadowMask[idx]) {
          s += foamMean[idx];
          cnt++;
        }
      }
      rowFoam[y] = cnt > 0 ? s / cnt : 0;
      if (rowFoam[y] > maxRowFoam) maxRowFoam = rowFoam[y];
    }

    // A thin 3–5 px offshore sandbar only covers ~5% of total ocean pixels in perspective,
    // so only classify as calm lagoon when NO breaking wave line exists (`maxRowFoam < 0.20`).
    const isCalmLagoon = avgFoam < 0.05 && maxRowFoam < 0.20;
    let outerBarY = null;
    let outerBarStrength = 0;
    let troughY = null;
    let troughCalmDepth = 0;
    let ripCutX = null;
    let ripCutContrast = 0;

    if (!isCalmLagoon) {
      // Offshore breaking bar sits in the upper 62% of the FISHABLE zone (well offshore of shorebreak!).
      // Weight upper rows slightly higher (perspective compensation: 75-yd bar is thinner in pixels).
      const barSearchEnd = horizonY + Math.round(fishableRows * 0.65);
      let bestWeightedBar = 0;
      for (let y = horizonY + 3; y < barSearchEnd; y++) {
        const localPeak = Math.max(rowFoam[y], (rowFoam[y - 1] + rowFoam[y] + rowFoam[y + 1]) / 3);
        const zFrac = (y - horizonY) / fishableRows; // 0 near horizon .. 0.65 mid-surf
        const perspBoost = 1.25 - 0.35 * zFrac;
        if (localPeak >= 0.22 && localPeak * perspBoost > bestWeightedBar) {
          bestWeightedBar = localPeak * perspBoost;
          outerBarStrength = localPeak;
          outerBarY = y;
        }
      }

      // Search shoreward of `outerBarY` (but STILL above `swashStartY` shorebreak!) for calm Inside Trough
      if (outerBarY != null && outerBarY + 4 < swashStartY - 2 && avgFoam < 0.46) {
        let minTroughFoam = 1.0;
        for (let y = outerBarY + 4; y < swashStartY - 1; y++) {
          const smooth = (rowFoam[y - 1] + rowFoam[y] + rowFoam[y + 1]) / 3;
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

      // Scan laterally along `outerBarY` (±3 rows) for a dark Rip Cut channel breaking the offshore bar!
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

    // Hazard bounding boxes strictly within the fishable zone (`horizonY + 4 .. swashStartY - 3`)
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
    // Step 5: Score & Place Cast Target Strictly Outside Shorebreak & Shadow
    // ------------------------------------------------------------------------
    let structurePts = 48;
    let structureText = "Open surf — walk 50 yds to find a bar cut or deeper green trough";

    if (isCalmLagoon) {
      const seam = findCalmSeamTarget(lumMean, shadowMask, horizonY + 4, swashStartY - 4);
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
      structureText = "Clean Inside Trough (15–40 yds out) buffered by outer bar";
    } else if ((avgFoam > 0.42 || siltScore01 > 0.45) && troughY == null) {
      structurePts = 18;
      structureText = "Closed-out offshore whitewater churn — no reformed trough";
    }

    const clarityPts = clamp(Math.round(clarityScore01 * 95 - siltScore01 * 55 + 22), 12, 98);
    let clarityLabel = "Clean Emerald/Green";
    if (clarityPts < 40) clarityLabel = "Silty Brown ('Catfish Mud')";
    else if (clarityPts < 64) clarityLabel = "Slightly Stained / Sandy";

    let hazardPenalty = 0;
    let hazardSummary = "Clean fishable trough";
    if (weedPct >= 6.0) {
      hazardPenalty += 26;
      hazardSummary = `Heavy sargassum (${weedPct.toFixed(0)}%) — fouls dropper rigs`;
    } else if (weedPct >= 2.0) {
      hazardPenalty += 10;
      hazardSummary = `Scattered weed (${weedPct.toFixed(1)}%) — cast clean lanes`;
    }
    if (rockPct >= 0.8) {
      hazardPenalty += 8;
      hazardSummary = weedPct >= 2.0
        ? "Reef boil + floating weed — weedless swimbait / Goofy Jig ONLY"
        : "Offshore rock boil — holds snook & sheepshead, snags pyramid lead!";
    }

    const finalScore = clamp(Math.round(0.50 * structurePts + 0.36 * clarityPts + 14 - hazardPenalty), 8, 98);

    let verdict = "BAD SPOT — KEEP WALKING";
    let verdictTone = "slow";
    if (finalScore >= 75) { verdict = "PRIME HOLDING SPOT"; verdictTone = "prime"; }
    else if (finalScore >= 54) { verdict = "FISHABLE POCKET"; verdictTone = "good"; }
    else if (finalScore >= 38) { verdict = "MARGINAL WATER"; verdictTone = "fair"; }

    const targets = [];
    if (finalScore >= 38) {
      if (isCalmLagoon) {
        const seam = findCalmSeamTarget(lumMean, shadowMask, horizonY + 4, swashStartY - 4);
        targets.push({ x: seam.x, y: seam.y, label: "🎯 #1 Cast: Depth / Grass Seam" });
      } else if (ripCutX != null) {
        const ty = troughY != null ? Math.round((outerBarY + troughY) / 2) : outerBarY + 3;
        targets.push({
          x: ripCutX,
          y: clamp(ty, horizonY + 5, swashStartY - 5),
          label: "🎯 #1 Cast: Offshore Rip-Cut Slot"
        });
      } else if (troughY != null) {
        const bestX = findCleanestColumn(troughY, foamMean, weedMask, rockMask, shadowMask);
        targets.push({
          x: bestX,
          y: clamp(troughY, horizonY + 6, swashStartY - 5),
          label: "🎯 #1 Cast: Inside Trough (20–40 yds)"
        });
      } else if (rockBox) {
        const edgeX = rockBox.cx < GRID_W / 2 ? clamp(rockBox.x2 + 12, 16, GRID_W - 16) : clamp(rockBox.x1 - 12, 16, GRID_W - 16);
        targets.push({
          x: edgeX,
          y: clamp(rockBox.cy, horizonY + 6, swashStartY - 6),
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
        ? "Offshore zone (past the shorebreak) is blown-out brown churn. Walk 75–150 yds down the beach to find a clean green corner, or pivot across A1A to the IRL."
        : "No defined offshore sandbar trough in front of you (shorebreak & shadows ignored). Walk 60–100 yds north or south looking for an offshore whitewater bar with calmer green water inside it.";
    } else if (rockPct >= 0.8 || weedPct >= 3.0) {
      rigAdvice = weedPct >= 3.0
        ? "Weedless 3.5\" Paddle Tail on 1/4 oz EWG (30 lb Fluoro)"
        : "Single 3/8 oz Pink/Yellow 'Goofy' Jig (No Bottom Lead!)";
      coaching = `Strong ${speciesName} ambush zone, but offshore ${rockPct >= 0.8 ? "reef/rock boils" : "floating sargassum"} will snag or foul a 2-drop sinker rig. Cast ${rigAdvice} to Target 🎯1.`;
    } else if (isCalmLagoon) {
      rigAdvice = "Clacker Popping Cork + Live Shrimp or DOA Paddle Tail";
      coaching = `Clean calm water (${clarityLabel}). Cast past the shallow edge toward the bottom transition at Target 🎯1.`;
    } else {
      rigAdvice = avgFoam > 0.34
        ? "2-Drop Float Rig + 3–4 oz Sputnik Spider Sinker"
        : "2-Drop Float Rig + 2 oz Pyramid (Sand Flea + Pink Fishbites)";
      coaching = ripCutX != null
        ? "Prime surf setup! Shorebreak & foreground shadows masked out — cast past the shorebreak wash straight into Target 🎯1 where the offshore Rip Cut meets the inside trough."
        : "Clean parallel Melbourne Beach trough sitting beyond the shorebreak wash. Cast right over the shorebreak lip into the calm green band at Target 🎯1.";
    }

    return {
      validWaterScene: true,
      framesUsed: nFrames,
      vantage,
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
        { label: "Offshore Struct", val: `${structurePts}/100`, sub: ripCutX != null ? "Bar + Trough + Rip Cut" : (troughY != null ? "Bar + Inside Trough" : (isCalmLagoon ? "Calm Seam" : "No Trough")) },
        { label: "Water Clarity", val: `${clarityPts}/100`, sub: clarityLabel },
        { label: "Offshore Foam", val: `${Math.round(avgFoam * 100)}%`, sub: "Shorebreak excluded" },
        { label: "Snag & Weed", val: rockPct >= 0.8 ? "Reef Boil" : (weedPct >= 2.0 ? "Weed" : "Clean"), sub: "Shadows ignored" }
      ],
      targets,
      hazards,
      foamMean,
      shadowMask,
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
          penalty += foamMean[idx] * 1.2 + weedMask[idx] * 3.5 + rockMask[idx] * 3.5 + (shadowMask[idx] ? 2.5 : 0);
        }
      }
      const centerBias = 1 - Math.abs(x - GRID_W / 2) / GRID_W;
      const sc = centerBias * 6 - penalty;
      if (sc > bestScore) {
        bestScore = sc;
        bestX = x;
      }
    }
    return bestX;
  }

  function findCalmSeamTarget(lumMean, shadowMask, yMin, yMax) {
    let bestX = Math.round(GRID_W * 0.52);
    let bestY = Math.round((yMin + yMax) * 0.50);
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
        if (grad > bestGrad && grad < 0.32) {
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

  // Render Annotated HUD showing excluded Shorebreak/Shadow zone + Offshore Targets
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

    if (mode === "HEATMAP" && result.validWaterScene) {
      const heat = document.createElement("canvas");
      heat.width = result.gridW;
      heat.height = result.gridH;
      const hCtx = heat.getContext("2d");
      const img = hCtx.createImageData(result.gridW, result.gridH);
      for (let y = result.horizonY; y < result.shoreY; y++) {
        for (let x = 0; x < result.gridW; x++) {
          const i = y * result.gridW + x;
          const p = i * 4;
          if (result.shadowMask && result.shadowMask[i]) {
            img.data[p] = 30; img.data[p + 1] = 41; img.data[p + 2] = 59; img.data[p + 3] = 150;
          } else if (result.rockMask[i] > 0.5) {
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
      hCtx.putImageData(img, 0, 0);
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(heat, 0, 0, W, H);
      ctx.restore();
    }

    // Dim out the Excluded Shorebreak / Swash / Foreground Shadow Zone at bottom!
    ctx.save();
    ctx.fillStyle = "rgba(9, 25, 41, 0.52)";
    ctx.fillRect(0, swashPxY, W, H - swashPxY);
    ctx.strokeStyle = "rgba(251, 191, 36, 0.85)";
    ctx.lineWidth = 1.8;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(0, swashPxY);
    ctx.lineTo(W, swashPxY);
    ctx.stroke();
    drawPillLabel(ctx, 10, Math.min(H - 8, swashPxY + 17), "⬇️ SHOREBREAK & FOREGROUND SHADOWS IGNORED", "#334155");

    if (!result.validWaterScene) {
      ctx.restore();
      return;
    }

    // Horizon Line
    ctx.strokeStyle = "rgba(148, 163, 184, 0.65)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, result.horizonY * sy);
    ctx.lineTo(W, result.horizonY * sy);
    ctx.stroke();

    // Outer Sandbar Line
    if (result.outerBarY != null) {
      const by = result.outerBarY * sy;
      ctx.strokeStyle = "rgba(56, 189, 248, 0.95)";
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
      drawPillLabel(ctx, 10, Math.max(18, by - 8), "OUTER SANDBAR (45–90 YDS)", "#0284c7");
    }

    // Inside Trough Band
    if (result.troughY != null) {
      const ty = result.troughY * sy;
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(16, 185, 129, 0.18)";
      ctx.fillRect(0, ty - 12, W, 24);
      drawPillLabel(ctx, 10, Math.min(swashPxY - 6, ty + 10), "INSIDE TROUGH (15–40 YDS)", "#059669");
    }

    // Rip Cut Funnel Arrow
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

    // Offshore Hazard Boxes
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

    // Primary Cast Bullseye
    for (const tgt of result.targets) {
      const tx = tgt.x * sx;
      const ty = tgt.y * sy;
      ctx.strokeStyle = "#22c55e";
      ctx.fillStyle = "rgba(34, 197, 94, 0.25)";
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
    ctx.roundRect(x, y - 12, tw + padX * 2, 17, 6);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(text, x + padX, y);
    ctx.restore();
  }

  // Updated realistic perspective demo scenes INCLUDING heavy shorebreak + angler shadow!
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
      // Sky (y = 0..76)
      const skyGrad = pCtx.createLinearGradient(0, 0, 0, 76);
      skyGrad.addColorStop(0, presetId === "silty_blowout" ? "#94a3b8" : "#60a5fa");
      skyGrad.addColorStop(1, presetId === "silty_blowout" ? "#cbd5e1" : "#bae6fd");
      pCtx.fillStyle = skyGrad;
      pCtx.fillRect(0, 0, W, 76);

      // Water Body (y = 76..278)
      const waterGrad = pCtx.createLinearGradient(0, 76, 0, 278);
      if (presetId === "silty_blowout") {
        waterGrad.addColorStop(0, "#786652");
        waterGrad.addColorStop(1, "#9a7b5c");
      } else {
        waterGrad.addColorStop(0, "#0369a1");
        waterGrad.addColorStop(0.35, "#0d9488");
        waterGrad.addColorStop(1, "#115e59");
      }
      pCtx.fillStyle = waterGrad;
      pCtx.fillRect(0, 76, W, 202);

      // Wet Sand Foreshore (y = 278..360)
      pCtx.fillStyle = "#c2a882";
      pCtx.fillRect(0, 278, W, 82);

      const jitter = Math.sin(f * 0.9) * 3;

      if (presetId === "prime_rip_trough") {
        // Perspective-compressed Offshore Bar at y = 108..122 with Rip Cut at x = 255..328
        pCtx.fillStyle = "rgba(248, 250, 252, 0.92)";
        pCtx.fillRect(0, 108 + jitter * 0.6, 252, 12);
        pCtx.fillRect(330, 109 - jitter * 0.6, W - 330, 12);

        // Calm Emerald Inside Trough at y = 132..192
        pCtx.fillStyle = "rgba(6, 95, 70, 0.42)";
        pCtx.fillRect(0, 130, W, 64);

        // Heavy Shorebreak Lip slapping sand at y = 232..268 (should be IGNORED!)
        pCtx.fillStyle = "rgba(248, 250, 252, 0.94)";
        pCtx.fillRect(0, 234 + jitter * 1.5, W, 28);

        // Angler's Own Body Shadow projecting from bottom center onto swash & water (should be IGNORED!)
        pCtx.fillStyle = "rgba(15, 23, 42, 0.58)";
        pCtx.beginPath();
        pCtx.ellipse(235, 315, 58, 125, 0, 0, Math.PI * 2);
        pCtx.fill();
      } else if (presetId === "coquina_weed_pocket") {
        pCtx.fillStyle = "rgba(248, 250, 252, 0.86)";
        pCtx.fillRect(0, 106 + jitter * 0.6, W, 11);

        // Offshore Coquina Reef Head at y = 148..172 WITH hydrodynamic whitewater boil collar!
        pCtx.fillStyle = "rgba(241, 245, 249, 0.78)";
        pCtx.beginPath();
        pCtx.ellipse(118, 160 + jitter * 0.5, 44, 18, 0, 0, Math.PI * 2);
        pCtx.fill();
        pCtx.fillStyle = "#292524";
        pCtx.beginPath();
        pCtx.ellipse(118, 160, 32, 12, 0, 0, Math.PI * 2);
        pCtx.fill();

        // Floating Sargassum Mat in Fishable Zone
        pCtx.fillStyle = "#854d0e";
        pCtx.beginPath();
        pCtx.ellipse(368 + jitter, 158, 42, 15, 0.1, 0, Math.PI * 2);
        pCtx.fill();

        // Shorebreak at bottom
        pCtx.fillStyle = "rgba(248, 250, 252, 0.90)";
        pCtx.fillRect(0, 240 + jitter, W, 24);
      } else {
        // Silty Offshore-to-Inshore Blowout
        for (let row = 92; row < 270; row += 20) {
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
    analyzeFrameStack,
    renderAnnotatedCanvas,
    generateDemoScene
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = API;
  }
  root.TROUGHLINES_SCANNER = API;
})(typeof window !== "undefined" ? window : globalThis);
