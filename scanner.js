// ============================================================================
// TroughLine — Optical Surf & Structure Spot Scanner (scanner.js)
// ============================================================================
// Client-side computer vision engine for reading Melbourne Beach surf, inlet,
// and lagoon water directly from an iPhone camera (3.5s multi-frame wave burst
// or single photo). Measures foam persistence, trough calm bands, rip-cut gaps
// in outer sandbars, water-clarity chromaticity, sargassum weed mats, and
// stationary coquina rock / snag hazards with zero external API keys.

(function (root) {
  const GRID_W = 160;
  const GRID_H = 120;

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  // Fast RGB (0..255) -> { h: 0..360, s: 0..1, v: 0..1, lum: 0..1 }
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

  // Analyze an array of RGBA Uint8ClampedArrays (each sized GRID_W * GRID_H * 4)
  function analyzeFrameStack(rgbaFrames, context = {}) {
    const nFrames = rgbaFrames.length;
    const N = GRID_W * GRID_H;

    const foamSum = new Float32Array(N);
    const lumSum = new Float32Array(N);
    const motionSum = new Float32Array(N);
    const prevLum = new Float32Array(N);
    const rSum = new Float32Array(N);
    const gSum = new Float32Array(N);
    const bSum = new Float32Array(N);
    const satSum = new Float32Array(N);
    const hueSin = new Float32Array(N);
    const hueCos = new Float32Array(N);

    const rWaterSum = new Float32Array(N);
    const gWaterSum = new Float32Array(N);
    const bWaterSum = new Float32Array(N);
    const nonFoamFrames = new Uint16Array(N);

    for (let f = 0; f < nFrames; f++) {
      const data = rgbaFrames[f];
      for (let i = 0; i < N; i++) {
        const p = i * 4;
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        const { h, s, lum } = rgbToHsvLum(r, g, b);

        // Whitewater foam detector: bright, low-saturation aerated water
        const isFoam = (lum > 0.74 && s < 0.24) ? 1.0 : (lum > 0.64 && s < 0.15 ? 0.65 : 0.0);
        foamSum[i] += isFoam;
        lumSum[i] += lum;
        if (f > 0) {
          motionSum[i] += Math.abs(lum - prevLum[i]);
        }
        prevLum[i] = lum;

        // Integrate true water-leaving color ONLY on frames without whitewater foam
        // so breaking surf doesn't bleach brown silt or emerald green water!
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
      motionMean[i] = nFrames > 1 ? motionSum[i] / (nFrames - 1) : 0.05;
      rMean[i] = rSum[i] / nFrames;
      gMean[i] = gSum[i] / nFrames;
      bMean[i] = bSum[i] / nFrames;
      satMean[i] = satSum[i] / nFrames;
      let deg = (Math.atan2(hueSin[i] / nFrames, hueCos[i] / nFrames) * 180) / Math.PI;
      if (deg < 0) deg += 360;
      hueMean[i] = deg;
    }

    // ------------------------------------------------------------------------
    // Step 1: Horizon & Shoreline Segmentation + Water Scene Validation
    // ------------------------------------------------------------------------
    const rowLum = new Float32Array(GRID_H);
    const rowWaterLike = new Float32Array(GRID_H);
    const rowSandLike = new Float32Array(GRID_H);

    for (let y = 0; y < GRID_H; y++) {
      let lAcc = 0, wAcc = 0, sAcc = 0;
      for (let x = 0; x < GRID_W; x++) {
        const i = y * GRID_W + x;
        const h = hueMean[i];
        const s = satMean[i];
        const l = lumMean[i];
        const r = rMean[i], g = gMean[i], b = bMean[i];
        lAcc += l;

        // Coastal water hues: blue/cyan/emerald (135..252°) or aerated white surf foam
        const coolWater = h >= 135 && h <= 252 && l > 0.10 && l < 0.90;
        const foamPixel = foamMean[i] > 0.42;
        if (coolWater || foamPixel) wAcc += 1;

        // Wet/dry foreshore sand: warm tan/beige (R > B * 1.18, hue 18..52°)
        if (h >= 16 && h <= 54 && r > b * 1.18 && l > 0.28 && foamMean[i] < 0.35) {
          sAcc += 1;
        }
      }
      rowLum[y] = lAcc / GRID_W;
      rowWaterLike[y] = wAcc / GRID_W;
      rowSandLike[y] = sAcc / GRID_W;
    }

    // Detect sky-to-water horizon in upper 58% of frame via sharpest downward luminance drop
    let horizonY = Math.round(GRID_H * 0.22);
    let bestDrop = 0.04;
    for (let y = 6; y < Math.round(GRID_H * 0.58); y++) {
      const aboveLum = (rowLum[y - 3] + rowLum[y - 2] + rowLum[y - 1]) / 3;
      const belowLum = (rowLum[y + 1] + rowLum[y + 2] + rowLum[y + 3]) / 3;
      const drop = aboveLum - belowLum;
      if (drop > bestDrop && rowWaterLike[y + 4] >= 0.42) {
        bestDrop = drop;
        horizonY = y;
      }
    }
    // If angler pointed straight down at the water with no sky in frame:
    if (rowWaterLike[4] > 0.65 && bestDrop <= 0.06) {
      horizonY = 4;
    }

    // Detect wet-sand shoreline in lower 35% of frame
    let shoreY = GRID_H - 6;
    for (let y = Math.round(GRID_H * 0.62); y < GRID_H - 4; y++) {
      if (rowSandLike[y] >= 0.46 && rowSandLike[y + 2] >= 0.48) {
        shoreY = y;
        break;
      }
    }

    const waterBandRows = Math.max(1, shoreY - horizonY);
    let waterPixelRatio = 0;
    let sunGlareRatio = 0;
    for (let y = horizonY; y < shoreY; y++) {
      waterPixelRatio += rowWaterLike[y];
      for (let x = 0; x < GRID_W; x++) {
        const i = y * GRID_W + x;
        if (lumMean[i] > 0.94 && satMean[i] < 0.06) sunGlareRatio += 1;
      }
    }
    waterPixelRatio /= waterBandRows;
    sunGlareRatio /= (waterBandRows * GRID_W);

    // Guardrail: reject indoor rooms / walls / non-water photos honestly!
    if (waterBandRows < 18 || waterPixelRatio < 0.36) {
      return {
        validWaterScene: false,
        gridW: GRID_W,
        gridH: GRID_H,
        horizonY,
        shoreY,
        score: 0,
        verdict: "NO WATER DETECTED",
        verdictTone: "slow",
        headline: "Point camera at the surf, inlet, or lagoon water",
        coaching: "Hold your phone chest-high on the walkover or shoreline so the water fills the middle of the frame (keep blinding sun glare out of the center). Indoors right now? Tap one of the 3 Demo Surf Scenes below to test the detector!",
        metrics: [],
        targets: [],
        hazards: [],
        foamMean,
        weedMask: new Float32Array(N),
        rockMask: new Float32Array(N)
      };
    }

    // ------------------------------------------------------------------------
    // Step 2: Water Clarity, Sargassum Weed & Stationary Coquina Rock Masks
    // ------------------------------------------------------------------------
    const weedMask = new Float32Array(N);
    const rockMask = new Float32Array(N);

    let cleanColorAcc = 0;
    let siltColorAcc = 0;
    let nonFoamCount = 0;
    let weedPixels = 0;
    let rockPixels = 0;
    let totalWaterRoiPixels = waterBandRows * GRID_W;
    let totalFoamAcc = 0;

    // First compute median background water R, G, B on non-foam water pixels so
    // localized sargassum weed mats are distinguished from uniform silty water!
    let bgR = 0, bgG = 0, bgB = 0, bgCnt = 0;
    for (let y = horizonY; y < shoreY; y++) {
      for (let x = 0; x < GRID_W; x++) {
        const i = y * GRID_W + x;
        if (foamMean[i] < 0.38 && lumMean[i] > 0.22 && lumMean[i] < 0.82) {
          bgR += rMean[i]; bgG += gMean[i]; bgB += bMean[i]; bgCnt++;
        }
      }
    }
    if (bgCnt > 0) { bgR /= bgCnt; bgG /= bgCnt; bgB /= bgCnt; }

    for (let y = horizonY; y < shoreY; y++) {
      for (let x = 0; x < GRID_W; x++) {
        const i = y * GRID_W + x;
        const f = foamMean[i];
        const l = lumMean[i];
        const s = satMean[i];
        const h = hueMean[i];
        const r = rMean[i], g = gMean[i], b = bMean[i];
        totalFoamAcc += f;

        // Exposed / shallow coquina rock ledges: very dark patches inside surf zone
        // whose temporal motion stays low across multi-frame wave bursts!
        const stationaryEnough = nFrames >= 4 ? motionMean[i] < 0.045 : l < 0.18;
        if (f < 0.22 && l < 0.23 && s < 0.36 && stationaryEnough && y > horizonY + 8) {
          rockMask[i] = 1.0;
          rockPixels++;
          continue;
        }

        // Floating sargassum / sea-weed mats: golden-olive clumps (hue 24..72°) that
        // are noticeably warmer/darker/richer than the surrounding water background!
        const warmerThanBg = (r - b) - (bgR - bgB) > 22;
        if (f < 0.35 && h >= 24 && h <= 72 && s >= 0.32 && l >= 0.14 && l <= 0.56 && warmerThanBg) {
          weedMask[i] = 1.0;
          weedPixels++;
          continue;
        }

        // Evaluate clarity on un-foamed water frames (un-bleached water-leaving color!)
        if (nonFoamFrames[i] > 0 && l > 0.14 && l < 0.88) {
          const wr = rWaterSum[i] / nonFoamFrames[i];
          const wg = gWaterSum[i] / nonFoamFrames[i];
          const wb = bWaterSum[i] / nonFoamFrames[i];

          // Clean emerald/blue-green requires G & B to dominate R
          const emeraldRatio = (wg + 0.90 * wb) / (2.0 * wr + 16);
          cleanColorAcc += clamp((emeraldRatio - 0.82) / 0.50, 0, 1);

          // Muddy / silty brown churn: R exceeds B and warm sediment dominates
          const mudRatio = (wr - 0.95 * wb) / (wg + 20);
          siltColorAcc += clamp(mudRatio / 0.26, 0, 1);
          nonFoamCount++;
        }
      }
    }

    const avgFoam = totalFoamAcc / totalWaterRoiPixels;
    const clarityScore01 = nonFoamCount > 20 ? cleanColorAcc / nonFoamCount : 0.45;
    const siltScore01 = nonFoamCount > 20 ? siltColorAcc / nonFoamCount : 0.30;
    const weedPct = (weedPixels / totalWaterRoiPixels) * 100;
    const rockPct = (rockPixels / totalWaterRoiPixels) * 100;

    // ------------------------------------------------------------------------
    // Step 3: Surf Sandbar, Inside Trough & Rip-Cut Topology Extraction
    // ------------------------------------------------------------------------
    const rowFoam = new Float32Array(GRID_H);
    for (let y = horizonY; y < shoreY; y++) {
      let s = 0;
      for (let x = 8; x < GRID_W - 8; x++) s += foamMean[y * GRID_W + x];
      rowFoam[y] = s / (GRID_W - 16);
    }

    const isCalmLagoon = avgFoam < 0.09;
    let outerBarY = null;
    let outerBarStrength = 0;
    let troughY = null;
    let troughCalmDepth = 0;
    let ripCutX = null;
    let ripCutContrast = 0;

    if (!isCalmLagoon) {
      // Search upper 65% of water ROI for primary outer breaking sandbar
      const barSearchEnd = horizonY + Math.round(waterBandRows * 0.68);
      for (let y = horizonY + 4; y < barSearchEnd; y++) {
        const smooth = (rowFoam[y - 1] + rowFoam[y] + rowFoam[y + 1]) / 3;
        if (smooth > outerBarStrength && smooth >= 0.26) {
          outerBarStrength = smooth;
          outerBarY = y;
        }
      }

      // Search shoreward (below outerBarY) for calm green Inside Trough!
      // A real trough must actually calm down (< 0.28 foam); if foam stays >= 0.28
      // or overall surf foam >= 0.45, it's closed-out washing-machine surf!
      if (outerBarY != null && outerBarY + 6 < shoreY - 4 && avgFoam < 0.45) {
        let minTroughFoam = 1.0;
        for (let y = outerBarY + 5; y < shoreY - 3; y++) {
          const smooth = (rowFoam[y - 1] + rowFoam[y] + rowFoam[y + 1]) / 3;
          if (smooth < minTroughFoam) {
            minTroughFoam = smooth;
            troughY = y;
          }
        }
        troughCalmDepth = clamp(outerBarStrength - minTroughFoam, 0, 1);
        if (troughCalmDepth < 0.14 || minTroughFoam > 0.28) {
          troughY = null; // Closed-out wall-to-wall whitewater (no reformed trough!)
        }
      }

      // Scan laterally along outerBarY (±4 rows) for a dark Rip Cut channel breaking the bar!
      if (outerBarY != null) {
        const colFoam = new Float32Array(GRID_W);
        for (let x = 0; x < GRID_W; x++) {
          let acc = 0, cnt = 0;
          for (let dy = -4; dy <= 4; dy++) {
            const yy = clamp(outerBarY + dy, horizonY, shoreY - 1);
            acc += foamMean[yy * GRID_W + x];
            cnt++;
          }
          colFoam[x] = acc / cnt;
        }

        const win = 14; // ~9% width rip channel window
        for (let cx = 26; cx < GRID_W - 26; cx++) {
          let centerGap = 0, leftShoulder = 0, rightShoulder = 0;
          for (let k = -win; k <= win; k++) centerGap += colFoam[cx + k];
          centerGap /= (2 * win + 1);

          for (let k = 1; k <= 20; k++) {
            leftShoulder += colFoam[Math.max(4, cx - win - k)];
            rightShoulder += colFoam[Math.min(GRID_W - 5, cx + win + k)];
          }
          leftShoulder /= 20;
          rightShoulder /= 20;

          const shoulderMin = Math.min(leftShoulder, rightShoulder);
          const contrast = shoulderMin - centerGap;
          if (contrast > ripCutContrast && contrast >= 0.16 && centerGap < 0.34) {
            ripCutContrast = contrast;
            ripCutX = cx;
          }
        }
      }
    }

    // Locate largest weed cluster & stationary rock cluster bounding boxes for HUD callouts
    const hazards = [];
    const rockBox = findLargestBlobBox(rockMask, horizonY, shoreY, 14);
    if (rockBox && rockPct >= 1.2) {
      hazards.push({
        type: "ROCK",
        label: "🪨 Coquina / Rock Snag",
        ...rockBox
      });
    }
    const weedBox = findLargestBlobBox(weedMask, horizonY, shoreY, 16);
    if (weedBox && weedPct >= 1.8) {
      hazards.push({
        type: "WEED",
        label: "🌿 Sargassum Weed",
        ...weedBox
      });
    }

    // ------------------------------------------------------------------------
    // Step 4: Score Good Spot vs. Bad Spot (0..100) + Cast Target Placement
    // ------------------------------------------------------------------------
    let structurePts = 45;
    let structureText = "Moderate open wash";

    if (isCalmLagoon) {
      // Calm IRL flat or ultra-calm morning surf: check sand-to-grass contrast seams
      const contrastSeam = findCalmSeamTarget(lumMean, horizonY, shoreY);
      structurePts = contrastSeam.strength > 0.10 ? 82 : 64;
      structureText = contrastSeam.strength > 0.10
        ? "Clear bottom depth/grass transition seam visible"
        : "Calm flat water — fan-cast search lures to cover water";
    } else if (ripCutX != null && troughY != null) {
      structurePts = 96;
      structureText = "A+ Rip Cut funneling into calm Inside Trough!";
    } else if (ripCutX != null) {
      structurePts = 88;
      structureText = "Defined Rip Cut channel breaking through outer sandbar";
    } else if (troughY != null && troughCalmDepth >= 0.22) {
      structurePts = 84;
      structureText = "Clean green Inside Trough buffered by outer sandbar";
    } else if ((avgFoam > 0.42 || siltScore01 > 0.45) && troughY == null) {
      structurePts = 18;
      structureText = "Closed-out washing-machine whitewater — no holding trough";
    } else {
      structurePts = 52;
      structureText = "Uniform shorebreak — walk 60 yds to find a bar cut or dark pocket";
    }

    const clarityPts = clamp(Math.round(clarityScore01 * 95 - siltScore01 * 55 + 22), 12, 98);
    let clarityLabel = "Clean Emerald/Green";
    if (clarityPts < 40) clarityLabel = "Silty Brown ('Catfish Mud')";
    else if (clarityPts < 64) clarityLabel = "Slightly Stained / Sandy";

    // Hazard penalty: heavy floating weed ruins bait-soaking; rock requires jig/edge cast
    let hazardPenalty = 0;
    let hazardSummary = "Clean fishable water";
    if (weedPct >= 6.0) {
      hazardPenalty += 26;
      hazardSummary = `Heavy sargassum weed (${weedPct.toFixed(0)}%) — will foul multi-hook rigs fast`;
    } else if (weedPct >= 2.0) {
      hazardPenalty += 10;
      hazardSummary = `Scattered weed clumps (${weedPct.toFixed(1)}%) — cast into clean gaps`;
    }
    if (rockPct >= 2.0) {
      hazardPenalty += 8;
      hazardSummary = weedPct >= 2.0
        ? "Rock heads + floating weed — fish single jig or weedless swimbait ONLY"
        : "Exposed/shallow rock structure — prime snook/sheepshead edge, HIGH sinker snag risk!";
    }

    if (sunGlareRatio > 0.28) {
      hazardSummary += " · High sun glare (angle slightly left/right)";
    }

    const rawVisualScore = Math.round(0.50 * structurePts + 0.36 * clarityPts + 14 - hazardPenalty);
    const finalScore = clamp(rawVisualScore, 8, 98);

    // Choose Verdict & Primary Cast Bullseye Coordinates
    let verdict = "BAD SPOT — KEEP WALKING";
    let verdictTone = "slow";
    if (finalScore >= 75) { verdict = "PRIME HOLDING SPOT"; verdictTone = "prime"; }
    else if (finalScore >= 54) { verdict = "FISHABLE POCKET"; verdictTone = "good"; }
    else if (finalScore >= 38) { verdict = "MARGINAL WATER"; verdictTone = "fair"; }

    const targets = [];
    if (finalScore >= 38) {
      if (isCalmLagoon) {
        const seam = findCalmSeamTarget(lumMean, horizonY, shoreY);
        targets.push({
          x: seam.x,
          y: seam.y,
          label: "🎯 #1 Cast: Pothole / Depth Edge",
          sub: "Work popping cork or paddle tail along dark-to-light bottom edge"
        });
      } else if (ripCutX != null) {
        const ty = troughY != null ? Math.round((outerBarY + troughY) / 2) : outerBarY + 4;
        targets.push({
          x: ripCutX,
          y: clamp(ty, horizonY + 6, shoreY - 6),
          label: "🎯 #1 Cast: Rip-Cut Throat",
          sub: " Sand fleas & bait wash straight out this dark slot!"
        });
      } else if (troughY != null) {
        // Pick cleanest x-column inside the trough away from weed/rock!
        const bestX = findCleanestColumn(troughY, foamMean, weedMask, rockMask);
        targets.push({
          x: bestX,
          y: troughY,
          label: "🎯 #1 Cast: Clean Inside Trough",
          sub: "Short 20–35 yd flip cast right into the deeper green channel"
        });
      } else if (rockBox) {
        const edgeX = rockBox.cx < GRID_W / 2 ? clamp(rockBox.x2 + 12, 16, GRID_W - 16) : clamp(rockBox.x1 - 12, 16, GRID_W - 16);
        targets.push({
          x: edgeX,
          y: clamp(rockBox.cy, horizonY + 8, shoreY - 8),
          label: "🎯 #1 Cast: Sand Pocket Beside Reef",
          sub: "Hop Goofy Jig or swimbait tight to rock edge — NO pyramid lead!"
        });
      }
    }

    // Build concrete Rig & Action Coaching tailored to what the camera actually saw!
    const speciesName = (context.species && context.species.shortName) || "Pompano";
    let rigAdvice = "2-Drop Pompano Float Rig + 2–3 oz Pyramid";
    let coaching = "";

    if (finalScore < 38) {
      rigAdvice = "Don't rig up here — relocate first!";
      coaching = avgFoam > 0.50 && clarityPts < 45
        ? `This stretch is blown-out brown washing-machine surf (high catfish/weed frustration). Walk 75–150 yds down the beach looking for a dark green corner, or tap 'Pivot to IRL' to fish sheltered Honest John's / Melbourne Beach Pier.`
        : `Heavy fouling / featureless wash right in front of you. Walk 60–100 yds north or south until you see waves breaking offshore and reforming into a darker green inside trough.`;
    } else if (rockPct >= 1.5 || weedPct >= 3.5) {
      rigAdvice = weedPct >= 3.5
        ? "Weedless 3.5\" Paddle Tail on 1/4 oz EWG (30 lb Fluoro)"
        : "Single 3/8 oz Pink/Yellow 'Goofy' Jig (No Bottom Lead!)";
      coaching = `Good ambush structure for ${speciesName}, but ${rockPct >= 1.5 ? "dark stationary reef/rock" : "floating sargassum"} will snag or foul a 2-drop sinker rig immediately. Work ${rigAdvice} right along Target 🎯1.`;
    } else if (isCalmLagoon) {
      rigAdvice = "Clacker Popping Cork + Horn-Hooked Live Shrimp (or DOA CAL)";
      coaching = `Clean calm water (${clarityLabel}). Fan-cast toward the darker bottom transition at Target 🎯1 where bait holds along the grass/drop-off edge.`;
    } else {
      rigAdvice = avgFoam > 0.36
        ? "2-Drop Float Rig + 3–4 oz Sputnik Spider Sinker"
        : "2-Drop Float Rig + 2 oz Pyramid (Sand Flea + Pink Fishbites)";
      coaching = ripCutX != null
        ? `Jackpot surf structure! Breaking shoulders flank a deeper Rip Cut slot feeding the inside trough. Drop one rod right in Target 🎯1 (rip throat) and a second short flip cast in the inside trough.`
        : `Defined parallel Melbourne Beach trough with ${clarityLabel.toLowerCase()} water. Don't overcast the fish — flip ${rigAdvice} right into the calm green band at Target 🎯1!`;
    }

    return {
      validWaterScene: true,
      framesUsed: nFrames,
      gridW: GRID_W,
      gridH: GRID_H,
      horizonY,
      shoreY,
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
        { label: "Structure", val: `${structurePts}/100`, sub: ripCutX != null ? "Bar + Trough + Rip Cut" : (troughY != null ? "Bar + Inside Trough" : (isCalmLagoon ? "Calm Seam" : "Flat / Closed-Out")) },
        { label: "Water Clarity", val: `${clarityPts}/100`, sub: clarityLabel },
        { label: "Whitewater", val: `${Math.round(avgFoam * 100)}%`, sub: avgFoam > 0.48 ? "Heavy churn" : (avgFoam < 0.10 ? "Calm / Flat" : "Healthy bar wash") },
        { label: "Snag & Weed", val: rockPct >= 1.5 ? "Rock Alert" : (weedPct >= 2.0 ? "Weed Present" : "Clean"), sub: hazardSummary.slice(0, 34) }
      ],
      targets,
      hazards,
      foamMean,
      weedMask,
      rockMask
    };
  }

  function findCleanestColumn(yRow, foamMean, weedMask, rockMask) {
    let bestX = Math.round(GRID_W * 0.5);
    let bestScore = -999;
    for (let x = 24; x < GRID_W - 24; x += 4) {
      let penalty = 0;
      for (let dy = -5; dy <= 5; dy++) {
        for (let dx = -8; dx <= 8; dx++) {
          const idx = clamp(yRow + dy, 0, GRID_H - 1) * GRID_W + clamp(x + dx, 0, GRID_W - 1);
          penalty += foamMean[idx] * 1.2 + weedMask[idx] * 3.0 + rockMask[idx] * 3.0;
        }
      }
      const centerBias = 1 - Math.abs(x - GRID_W / 2) / GRID_W;
      const sc = centerBias * 8 - penalty;
      if (sc > bestScore) {
        bestScore = sc;
        bestX = x;
      }
    }
    return bestX;
  }

  function findCalmSeamTarget(lumMean, horizonY, shoreY) {
    let bestX = Math.round(GRID_W * 0.52);
    let bestY = Math.round((horizonY + shoreY) * 0.56);
    let bestGrad = 0;
    for (let y = horizonY + 10; y < shoreY - 10; y += 3) {
      for (let x = 20; x < GRID_W - 20; x += 4) {
        const g1 = Math.abs(lumMean[y * GRID_W + (x + 4)] - lumMean[y * GRID_W + (x - 4)]);
        const g2 = Math.abs(lumMean[(y + 4) * GRID_W + x] - lumMean[(y - 4) * GRID_W + x]);
        const grad = g1 + g2;
        if (grad > bestGrad && grad < 0.35) {
          bestGrad = grad;
          bestX = x;
          bestY = y;
        }
      }
    }
    return { x: bestX, y: bestY, strength: bestGrad };
  }

  function findLargestBlobBox(mask, yMin, yMax, minCount) {
    // Coarse 8x8 tile density finder for clean HUD bounding box
    const tile = 8;
    let bestCount = 0;
    let bestTx = -1, bestTy = -1;
    for (let ty = Math.floor(yMin / tile); ty < Math.ceil(yMax / tile); ty++) {
      for (let tx = 1; tx < Math.floor(GRID_W / tile) - 1; tx++) {
        let cnt = 0;
        for (let dy = -4; dy < tile + 4; dy++) {
          for (let dx = -4; dx < tile + 4; dx++) {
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
    const cy = bestTy * tile + 4;
    return {
      x1: clamp(cx - 14, 4, GRID_W - 20),
      y1: clamp(cy - 10, yMin, yMax - 14),
      x2: clamp(cx + 14, 20, GRID_W - 4),
      y2: clamp(cy + 10, yMin + 10, yMax - 2),
      cx,
      cy
    };
  }

  // Render Annotated HUD or Scientific Wave-Persistence Heatmap onto display <canvas>
  function renderAnnotatedCanvas(canvas, sourceImageCanvas, result, mode = "HUD") {
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(sourceImageCanvas, 0, 0, W, H);

    if (mode === "RAW" || !result) return;

    const sx = W / result.gridW;
    const sy = H / result.gridH;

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
          if (result.rockMask[i] > 0.5) {
            img.data[p] = 239; img.data[p + 1] = 68; img.data[p + 2] = 68; img.data[p + 3] = 185;
          } else if (result.weedMask[i] > 0.5) {
            img.data[p] = 245; img.data[p + 1] = 158; img.data[p + 2] = 11; img.data[p + 3] = 185;
          } else {
            const f = result.foamMean[i];
            if (f >= 0.36) {
              // Breaking shallow sandbar -> Cyan/White
              img.data[p] = 224; img.data[p + 1] = 242; img.data[p + 2] = 254; img.data[p + 3] = Math.round(130 + f * 90);
            } else {
              // Deeper calm holding water -> Emerald Green!
              img.data[p] = 16; img.data[p + 1] = 185; img.data[p + 2] = 129; img.data[p + 3] = Math.round((0.38 - f) * 340);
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

    if (!result.validWaterScene) return;

    // Draw Horizon & Foreshore Guide Lines
    ctx.save();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(0, result.horizonY * sy);
    ctx.lineTo(W, result.horizonY * sy);
    ctx.stroke();

    // Outer Sandbar Line
    if (result.outerBarY != null) {
      const by = result.outerBarY * sy;
      ctx.strokeStyle = "rgba(56, 189, 248, 0.9)";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 5]);
      ctx.beginPath();
      if (result.ripCutX != null) {
        // Leave visual opening right through the Rip Cut!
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
      drawPillLabel(ctx, 12, by - 18, "OUTER SANDBAR (BREAKING)", "#0284c7");
    }

    // Inside Trough Zone Band
    if (result.troughY != null) {
      const ty = result.troughY * sy;
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(16, 185, 129, 0.16)";
      ctx.fillRect(0, ty - 16, W, 32);
      drawPillLabel(ctx, 12, ty + 6, "DEEP INSIDE TROUGH (HOLDING ZONE)", "#059669");
    }

    // Rip-Cut Outflow Channel Funnel
    if (result.ripCutX != null && result.outerBarY != null) {
      const rx = result.ripCutX * sx;
      const topY = Math.max(result.horizonY * sy + 8, (result.outerBarY - 10) * sy);
      const botY = (result.troughY != null ? result.troughY : result.outerBarY + 14) * sy;
      ctx.setLineDash([]);
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(rx, botY);
      ctx.lineTo(rx, topY);
      ctx.lineTo(rx - 7, topY + 9);
      ctx.moveTo(rx, topY);
      ctx.lineTo(rx + 7, topY + 9);
      ctx.stroke();
      drawPillLabel(ctx, clamp(rx - 48, 8, W - 125), topY - 18, "⚡ RIP CUT FUNNEL", "#ca8a04");
    }

    // Hazard Callout Boxes (Coquina Rock / Sargassum Weed)
    ctx.setLineDash([]);
    for (const hz of result.hazards) {
      const x = hz.x1 * sx;
      const y = hz.y1 * sy;
      const w = (hz.x2 - hz.x1) * sx;
      const h = (hz.y2 - hz.y1) * sy;
      ctx.strokeStyle = hz.type === "ROCK" ? "#ef4444" : "#f59e0b";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x, y, w, h);
      drawPillLabel(ctx, clamp(x, 6, W - 155), Math.max(18, y - 8), hz.label, hz.type === "ROCK" ? "#b91c1c" : "#b45309");
    }

    // Primary Cast Target Crosshair (#1 CAST HERE)
    for (const tgt of result.targets) {
      const tx = tgt.x * sx;
      const ty = tgt.y * sy;
      ctx.strokeStyle = "#22c55e";
      ctx.fillStyle = "rgba(34, 197, 94, 0.24)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(tx, ty, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(tx, ty, 5, 0, Math.PI * 2);
      ctx.fillStyle = "#fef08a";
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(tx - 28, ty); ctx.lineTo(tx - 12, ty);
      ctx.moveTo(tx + 12, ty); ctx.lineTo(tx + 28, ty);
      ctx.moveTo(tx, ty - 28); ctx.lineTo(tx, ty - 12);
      ctx.moveTo(tx, ty + 12); ctx.lineTo(tx, ty + 28);
      ctx.stroke();

      drawPillLabel(ctx, clamp(tx - 82, 8, W - 185), clamp(ty - 32, 18, H - 14), tgt.label, "#15803d");
    }

    if (result.score < 38) {
      drawPillLabel(ctx, W / 2 - 118, H / 2 - 10, "⛔ BLOWN OUT — WALK 75 YDS / PIVOT IRL", "#991b1b");
    }

    ctx.restore();
  }

  function drawPillLabel(ctx, x, y, text, bgColor) {
    ctx.save();
    ctx.font = "bold 11px -apple-system, BlinkMacSystemFont, sans-serif";
    const padX = 7;
    const tw = ctx.measureText(text).width;
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect(x, y - 12, tw + padX * 2, 18, 6);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(text, x + padX, y + 1);
    ctx.restore();
  }

  // Generate realistic multi-frame procedural surf scenes for indoor / couch testing!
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
      // Sky
      const skyGrad = pCtx.createLinearGradient(0, 0, 0, 92);
      skyGrad.addColorStop(0, presetId === "silty_blowout" ? "#94a3b8" : "#60a5fa");
      skyGrad.addColorStop(1, presetId === "silty_blowout" ? "#cbd5e1" : "#bae6fd");
      pCtx.fillStyle = skyGrad;
      pCtx.fillRect(0, 0, W, 92);

      // Base Water Body (y = 92..312)
      const waterGrad = pCtx.createLinearGradient(0, 92, 0, 312);
      if (presetId === "silty_blowout") {
        waterGrad.addColorStop(0, "#786652");
        waterGrad.addColorStop(1, "#9a7b5c");
      } else {
        waterGrad.addColorStop(0, "#0369a1");
        waterGrad.addColorStop(0.45, "#0d9488");
        waterGrad.addColorStop(1, "#115e59");
      }
      pCtx.fillStyle = waterGrad;
      pCtx.fillRect(0, 92, W, 220);

      // Wet Sand Shoreline (y = 312..360)
      pCtx.fillStyle = "#c2a882";
      pCtx.fillRect(0, 312, W, 48);

      const jitter = Math.sin(f * 0.9) * 5;

      if (presetId === "prime_rip_trough") {
        // Breaking Left & Right Sandbar Shoulders with Dark Emerald Rip Cut at x = 265..335!
        pCtx.fillStyle = "rgba(248, 250, 252, 0.92)";
        for (let b = 0; b < 3; b++) {
          const yy = 152 + b * 8 + jitter * (b % 2 ? 1 : -1);
          pCtx.fillRect(0, yy, 252, 12);
          pCtx.fillRect(342, yy + 2, W - 342, 12);
        }
        // Deep Emerald Inside Trough (y = 205..278) stays dark calm green!
        pCtx.fillStyle = "rgba(6, 95, 70, 0.42)";
        pCtx.fillRect(0, 200, W, 78);
        // Gentle shorebreak lip
        pCtx.fillStyle = "rgba(241, 245, 249, 0.78)";
        pCtx.fillRect(0, 296 + jitter * 0.5, W, 10);
      } else if (presetId === "coquina_weed_pocket") {
        // Moderate outer bar
        pCtx.fillStyle = "rgba(248, 250, 252, 0.85)";
        pCtx.fillRect(0, 148 + jitter, W, 16);
        // Stationary Dark Coquina Rock Heads on Left (zero jitter!)
        pCtx.fillStyle = "#1c1917";
        pCtx.beginPath();
        pCtx.ellipse(105, 232, 46, 22, 0, 0, Math.PI * 2);
        pCtx.fill();
        // Floating Golden-Olive Sargassum Weed Mat on Right
        pCtx.fillStyle = "#854d0e";
        pCtx.beginPath();
        pCtx.ellipse(378 + jitter, 225, 48, 20, 0.15, 0, Math.PI * 2);
        pCtx.fill();
      } else {
        // Silty Blown-Out Washing Machine: wall-to-wall whitewater churn
        for (let row = 118; row < 304; row += 22) {
          pCtx.fillStyle = "rgba(241, 245, 249, 0.84)";
          pCtx.fillRect(0, row + ((f * 4 + row) % 10) - 5, W, 14);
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
