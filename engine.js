// ============================================================================
// TroughLine — Physics, Telemetry & Bite-Score Engine (Melbourne Beach, FL)
// ============================================================================
// Key engineering guarantees:
// 1. Null-safe swell handling: missing wave telemetry is NEVER coerced to 0.0 ft.
// 2. Solar-relative light curve: golden hour is computed against daily astronomical
//    sunrise/sunset so 55 minutes pre-sunset scores as Prime Dusk, never "Midday glare".
// 3. Water-body-specific physics: Atlantic SURF, Sebastian INLET (with C-54 runoff
//    salinity logic), and Indian River Lagoon IRL (wind-driven micro-tidal model).
// 4. Snag-aware rig & spot ranking: coquina reefs and jetty rocks adjust both spot
//    convenience and terminal tackle recommendations.

(function (root) {
  const COMPASS = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];

  function degToCompass(deg) {
    if (deg == null || Number.isNaN(deg)) return "—";
    const idx = Math.round(((deg % 360) + 360) % 360 / 22.5) % 16;
    return COMPASS[idx];
  }

  function clamp(val, lo, hi) {
    return Math.max(lo, Math.min(hi, val));
  }

  // Synodic lunar illumination + Astronomical Solunar Major (Overhead/Underfoot) & Minor windows
  function getMoonInfo(dateObj) {
    const synodicDays = 29.53058867;
    // Known reference New Moon: Jan 18, 2026 19:52 UTC
    const refNewMoonMs = Date.UTC(2026, 0, 18, 19, 52, 0);
    const daysSince = (dateObj.getTime() - refNewMoonMs) / 86400000;
    const phase = ((daysSince % synodicDays) + synodicDays) % synodicDays / synodicDays; // 0..1
    const illumPct = Math.round(0.5 * (1 - Math.cos(2 * Math.PI * phase)) * 100);

    let phaseName = "Waxing Crescent";
    if (phase < 0.04 || phase > 0.96) phaseName = "New Moon";
    else if (phase < 0.22) phaseName = "Waxing Crescent";
    else if (phase < 0.28) phaseName = "First Quarter";
    else if (phase < 0.46) phaseName = "Waxing Gibbous";
    else if (phase < 0.54) phaseName = "Full Moon";
    else if (phase < 0.72) phaseName = "Waning Gibbous";
    else if (phase < 0.78) phaseName = "Last Quarter";
    else phaseName = "Waning Crescent";

    // Tidal spring-tide strength peaks near New (0/1) and Full (0.5)
    const springStrength = Math.abs(Math.cos(2 * Math.PI * phase)); // 0 (quarter) .. 1 (new/full)

    // Local lunar transit hour (New Moon transits overhead near solar noon ~12.3h local;
    // lags ~0.829h/day -> phase * 24h)
    const localDecimalHr = dateObj.getHours() + dateObj.getMinutes() / 60;
    const overheadHr = (12.3 + phase * 24) % 24;
    const underfootHr = (overheadHr + 12) % 24;
    const moonriseHr = (overheadHr + 18) % 24;
    const moonsetHr = (overheadHr + 6) % 24;

    const circDistHr = (a, b) => {
      const d = Math.abs(a - b) % 24;
      return d > 12 ? 24 - d : d;
    };

    const distMajor = Math.min(circDistHr(localDecimalHr, overheadHr), circDistHr(localDecimalHr, underfootHr));
    const distMinor = Math.min(circDistHr(localDecimalHr, moonriseHr), circDistHr(localDecimalHr, moonsetHr));

    let solunarType = null;
    let solunarBonus = 0;
    if (distMajor <= 1.05) {
      solunarType = "Major Solunar";
      solunarBonus = 8;
    } else if (distMinor <= 0.75) {
      solunarType = "Minor Solunar";
      solunarBonus = 4;
    }

    return { phase, illumPct, phaseName, springStrength, solunarType, solunarBonus };
  }

  // SurfGuru-aligned East Central Florida Surf & Wind Cleanliness Classifier
  // Melbourne Beach barrier island faces ~70° ENE (offshore wind = 195°..300° SSW-W-WNW;
  // onshore/sideshore chop = 350°..165° N-NNE-NE-ENE-E-SE).
  function evaluateSurfQuality(snap, spot) {
    if (spot && spot.waterType === "IRL") {
      const ws = snap.windMph != null ? snap.windMph : 8;
      if (ws <= 13) return { label: "Good", tone: "good", score: 82, mult: 1.0 };
      if (ws <= 19) return { label: "Fair", tone: "fair", score: 66, mult: 0.90 };
      return { label: "Poor", tone: "slow", score: 42, mult: 0.72 };
    }

    const wh = snap.waveHeightFt;
    const wp = snap.wavePeriodS || 9;
    const ws = snap.windMph != null ? snap.windMph : 10;
    const wd = snap.windDirDeg != null ? ((snap.windDirDeg % 360) + 360) % 360 : 90;

    if (wh == null) {
      return { label: "Fair", tone: "fair", score: 60, mult: 0.86 };
    }

    const isCleanOffshore = wd >= 195 && wd <= 300; // SSW, SW, WSW, W, WNW
    const isCrossOffshore = (wd > 300 && wd <= 345) || (wd >= 172 && wd < 195); // NW, NNW, S
    const isOnshoreOrNorthSweep = !isCleanOffshore && !isCrossOffshore; // N, NNE, NE, ENE, E, ESE, SE, SSE

    // Blown-out / heavy cross-current sweep -> SurfGuru "Poor"
    if (
      (isOnshoreOrNorthSweep && ws >= 13.5) ||
      (isCrossOffshore && ws >= 19.5) ||
      ws >= 23 ||
      (wh >= 5.2 && !isCleanOffshore)
    ) {
      const severity = clamp((ws - 13) * 0.025 + Math.max(0, wh - 3.5) * 0.05, 0, 0.22);
      return { label: "Poor", tone: "slow", score: 30, mult: +(0.64 - severity).toFixed(2) };
    }

    // Offshore-groomed long-period groundswell -> SurfGuru "Excellent"
    if (isCleanOffshore && ws <= 17 && wp >= 10 && wh >= 1.8 && wh <= 5.0) {
      return { label: "Excellent", tone: "prime", score: 94, mult: 1.04 };
    }

    // Clean offshore/light wind + organized swell -> SurfGuru "Good"
    if (
      (isCleanOffshore && ws <= 19 && wp >= 8) ||
      (isCrossOffshore && ws <= 13 && wp >= 8.5) ||
      (ws <= 9.5 && wp >= 8.5 && wh <= 4.7) ||
      (ws <= 10.5 && wp >= 10.5 && wh <= 4.7)
    ) {
      return { label: "Good", tone: "good", score: 80, mult: 0.98 };
    }

    // Moderate cross-offshore NW breeze (13-19 mph) or 11-13 mph onshore or short 5-7s chop -> SurfGuru "Fair"
    return { label: "Fair", tone: "fair", score: 58, mult: 0.82 };
  }

  // Continuous solar-relative light scorer — fixes SandBar's hardcoded "Midday glare" bug.
  function evaluateLight(dateObj, sunriseDate, sunsetDate, cloudCoverPct, species, waterType) {
    const minFromSunrise = (dateObj.getTime() - sunriseDate.getTime()) / 60000;
    const minToSunset = (sunsetDate.getTime() - dateObj.getTime()) / 60000;
    const clouds = cloudCoverPct != null ? cloudCoverPct : 35;

    // Dawn Golden Window: 40 min before sunrise -> 90 min after sunrise
    if (minFromSunrise >= -40 && minFromSunrise <= 90) {
      return {
        score: 96,
        label: minFromSunrise < 0 ? "First Light" : "Dawn Window",
        shortSub: `Sunrise ${formatClock(sunriseDate)}`,
        status: "+",
        reason: "First-light feeding window — predators push tight into shallow troughs & shorelines"
      };
    }

    // Dusk Golden Window: 90 min before sunset -> 40 min after sunset
    if (minToSunset >= -40 && minToSunset <= 90) {
      return {
        score: 95,
        label: minToSunset >= 0 ? "Golden Hour" : "Last Light",
        shortSub: `Sunset ${formatClock(sunsetDate)}`,
        status: "+",
        reason: `${Math.max(0, Math.round(minToSunset))}m to sunset — fading light triggers aggressive shallow feeding`
      };
    }

    // Daytime (between sunrise + 90m and sunset - 90m)
    if (minFromSunrise > 90 && minToSunset > 90) {
      const solarMidpointDist = Math.min(minFromSunrise, minToSunset); // minutes from nearest horizon
      if (clouds >= 68) {
        return {
          score: 80,
          label: "Overcast Day",
          shortSub: `${clouds}% cloud deck`,
          status: "+",
          reason: `Overcast sky (${clouds}% clouds) cuts surface glare so fish stay shallow all day`
        };
      }
      if (solarMidpointDist <= 165) {
        return {
          score: 70,
          label: minFromSunrise < minToSunset ? "Morning Light" : "Late Afternoon",
          shortSub: `Sunset ${formatClock(sunsetDate)}`,
          status: "=",
          reason: "Angled sun — fish holding along trough edges and outer sandbar cuts"
        };
      }
      // True high-sun midday window (>2.75 hrs after sunrise and >2.75 hrs before sunset, clear sky)
      const glareScore = species.glareSensitive ? 36 : 58;
      return {
        score: glareScore,
        label: "High Sun",
        shortSub: `Sunset ${formatClock(sunsetDate)}`,
        status: species.glareSensitive ? "-" : "=",
        reason: species.glareSensitive
          ? "High sun & bright glare — snook, trout & reds slide deeper or tuck under dock/jetty shade"
          : "Bright midday sun — crustacean feeders still eat in deeper 8–10 ft troughs"
      };
    }

    // Nighttime (>40m past sunset or >40m before sunrise)
    if (species.nightFriendly) {
      const nightBonus = waterType === "INLET" || waterType === "IRL" ? 88 : 76;
      return {
        score: nightBonus,
        label: "Night Bite",
        shortSub: `Sunrise ${formatClock(sunriseDate)}`,
        status: "+",
        reason: waterType === "IRL"
          ? "Night shadow lines at pier & dock lights concentrate shrimp, trout & snook"
          : "Nocturnal ambush feed active around inlet bridges, jetties & quiet troughs"
      };
    }
    return {
      score: 30,
      label: "Night",
      shortSub: `Sunrise ${formatClock(sunriseDate)}`,
      status: "-",
      reason: `${species.shortName} are primarily visual day/twilight feeders — action slows after dark`
    };
  }

  function formatClock(d) {
    if (!(d instanceof Date) || Number.isNaN(d.getTime())) return "—";
    let h = d.getHours();
    const m = String(d.getMinutes()).padStart(2, "0");
    const ampm = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    return `${h}:${m} ${ampm}`;
  }

  function formatHourShort(d) {
    let h = d.getHours();
    const ampm = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    return `${h} ${ampm}`;
  }

  // Water-body weight tables (sum = 1.00)
  const WEIGHTS = {
    SURF:  { season: 0.18, temp: 0.18, tide: 0.20, swell: 0.20, wind: 0.12, light: 0.07, baroMoon: 0.05 },
    INLET: { season: 0.16, temp: 0.18, tide: 0.28, swell: 0.12, wind: 0.10, light: 0.08, baroMoon: 0.08 },
    IRL:   { season: 0.16, temp: 0.20, tide: 0.08, swell: 0.00, wind: 0.24, light: 0.18, baroMoon: 0.14 }
  };

  // Evaluate a single (species, spot, hourSnapshot, lockerSet) -> full breakdown
  function scoreSpeciesAtSpot(species, spot, snap, lockerSet) {
    const w = WEIGHTS[spot.waterType] || WEIGHTS.SURF;
    const factors = [];

    // 1. Seasonality
    const monthIdx = snap.time.getMonth();
    const seasonSub = species.seasonMonths[monthIdx];
    factors.push({
      key: "season",
      weight: w.season,
      subScore: seasonSub,
      status: seasonSub >= 80 ? "+" : seasonSub >= 58 ? "=" : "-",
      title: seasonSub >= 80
        ? `Peak Space Coast season for ${species.shortName}`
        : seasonSub >= 58
          ? `Transitional season for ${species.shortName}`
          : `Off-peak month for ${species.shortName}`,
      detail: seasonSub >= 80
        ? "Migratory & resident schools are concentrated along Brevard waters right now."
        : seasonSub >= 58
          ? "Fish are present in pockets when local water temp and clean tide align."
          : "Sparse winter/summer numbers — target thermal refuges or switch primary species."
    });

    // 2. Water Temperature
    const wt = snap.waterTempF;
    let tempSub = 70;
    let tempStatus = "=";
    let tempTitle = `Water temp ${wt != null ? Math.round(wt) + "°F" : "Unavailable"}`;
    let tempDetail = "";
    if (wt == null) {
      tempSub = 65;
      tempDetail = "Live SST sensor unavailable — using seasonal baseline.";
    } else if (wt >= species.tempIdealMin && wt <= species.tempIdealMax) {
      tempSub = 95;
      tempStatus = "+";
      tempTitle = `${Math.round(wt)}°F water is right in the ${species.tempIdealMin}–${species.tempIdealMax}°F strike zone`;
      tempDetail = `Optimal metabolic feeding window for ${species.shortName}.`;
    } else if (wt < species.tempHardMin || wt > species.tempHardMax) {
      tempSub = 18;
      tempStatus = "-";
      tempTitle = `${Math.round(wt)}°F water is outside safe thermal range`;
      tempDetail = wt < species.tempHardMin
        ? `Cold-shock lethargy below ${species.tempHardMin}°F — fish lock jaw in deep holes.`
        : `Warm, low-oxygen water above ${species.tempHardMax}°F — fish only early dawn.`;
    } else {
      const dist = wt < species.tempIdealMin
        ? species.tempIdealMin - wt
        : wt - species.tempIdealMax;
      tempSub = clamp(Math.round(82 - dist * 7.5), 32, 80);
      tempStatus = tempSub >= 65 ? "=" : "-";
      tempTitle = `${Math.round(wt)}°F water (${wt < species.tempIdealMin ? "cooler" : "warmer"} than ${species.tempIdealMin}–${species.tempIdealMax}°F prime)`;
      tempDetail = wt > species.tempIdealMax
        ? "Slightly warm — focus on moving ocean water and dawn/dusk windows."
        : "Cool water — slow down your retrieve and soak natural scent baits.";
    }
    factors.push({ key: "temp", weight: w.temp, subScore: tempSub, status: tempStatus, title: tempTitle, detail: tempDetail });

    // 3. Tide Stage & Space Coast Hydrology (Surf Trough vs. Inlet C-54 Runoff vs. IRL Micro-Tide)
    const tideStage = snap.tideStage || "Incoming";
    let tideSub = species.preferredTides[tideStage] || 72;
    let tideStatus = tideSub >= 85 ? "+" : tideSub >= 65 ? "=" : "-";
    let tideTitle = `${tideStage} tide`;
    let tideDetail = "";

    if (spot.waterType === "SURF") {
      if (tideStage === "Incoming" || tideStage === "High") {
        tideDetail = "Flooding water fills Melbourne Beach's 8–12 ft inside trough within easy casting range.";
      } else if (tideStage === "Outgoing") {
        tideDetail = "Pulling water concentrates bait in rip cuts through the outer sandbar.";
      } else {
        tideDetail = "Dead low water exposes troughs — great for scouting bars & raking sand fleas, slower bite.";
      }
    } else if (spot.waterType === "INLET") {
      // Sebastian Inlet C-54 freshwater discharge rule!
      const highRunoff = (snap.rain48hIn || 0) >= 0.6;
      if (tideStage === "Incoming") {
        tideSub = clamp(tideSub + (highRunoff ? 8 : 4), 0, 100);
        tideStatus = "+";
        tideTitle = "Incoming ocean flood at Sebastian Inlet";
        tideDetail = "Clean, high-salinity Atlantic water pushes down from Melbourne Beach into the inlet throat.";
      } else if (tideStage === "Outgoing" && highRunoff) {
        const runoffDrop = Math.round(species.dirtyWaterPenalty * 1.1);
        tideSub = clamp(tideSub - runoffDrop, 25, 90);
        tideStatus = tideSub < 62 ? "-" : "=";
        tideTitle = "Outgoing tide pushing stained lagoon runoff";
        tideDetail = `Recent rain (${snap.rain48hIn.toFixed(1)}") flushes tannic freshwater out C-54/Sebastian River and southward.`;
      } else {
        tideDetail = "Strong inlet current sweeping baitfish past jetty rock piles and bridge pilings.";
      }
    } else {
      // IRL Micro-tidal logic
      tideTitle = `Lagoon micro-tide (${spot.id === "long_point_irl" ? "~0.4 ft flush" : "~0.2 ft swing"})`;
      tideDetail = spot.id === "long_point_irl"
        ? "Clean Sebastian Inlet tidal exchange gently flushes spoil-island grass edges."
        : "Minimal astronomical tide near Melbourne Causeway — wind breeze & light drive the bite.";
    }
    factors.push({ key: "tide", weight: w.tide, subScore: tideSub, status: tideStatus, title: tideTitle, detail: tideDetail });

    // 4. Swell, Period & Water Clarity (Never coerces null -> 0.0 ft!)
    if (w.swell > 0) {
      let swellSub = 70;
      let swellStatus = "=";
      let swellTitle = "";
      let swellDetail = "";

      if (snap.waveHeightFt == null) {
        // Explicit unknown handling — fixes SandBar's null -> 0.0ft bug!
        swellSub = 64;
        swellStatus = "=";
        swellTitle = "Wave sensor unavailable (unverified surf)";
        swellDetail = "Never assuming 0.0ft surf — visually check shorebreak & water clarity before choosing lead.";
      } else {
        const wh = snap.waveHeightFt;
        const wp = snap.wavePeriodS || 9;
        if (wh >= species.preferredSwellMin && wh <= species.preferredSwellMax) {
          swellSub = wp >= 9 ? 94 : 80;
          swellStatus = "+";
          swellTitle = `Clean ${wh.toFixed(1)} ft surf @ ${Math.round(wp)}s period`;
          swellDetail = wp >= 9
            ? "Long-period groundswell tumbles sand fleas off the bar without muddying the trough."
            : "Manageable surf wash — plenty of whitewater oxygen over the bar.";
        } else if (wh > 4.5) {
          swellSub = clamp(Math.round(35 - (wh - 4.5) * 10), 10, 40);
          swellStatus = "-";
          swellTitle = `Rough ${wh.toFixed(1)} ft surf blowout`;
          swellDetail = "Heavy pounding surf stirs up silt, sargassum & catfish — consider pivoting to IRL flats!";
        } else if (wh > species.preferredSwellMax) {
          swellSub = wp < 7 ? 42 : 56;
          swellStatus = "-";
          swellTitle = `Bumpy ${wh.toFixed(1)} ft surf (${Math.round(wp)}s period)`;
          swellDetail = wp < 7
            ? "Short-period wind chop muddies the beach — switch to Sputnik sinkers & high-scent bait."
            : "Elevated swell — step up lead weight to hold the inside trough.";
        } else {
          // Very flat (< preferredSwellMin)
          swellSub = 68;
          swellStatus = "=";
          swellTitle = `Glass-calm ${wh.toFixed(1)} ft surf`;
          swellDetail = "Gin-clear water — downsize fluorocarbon leader to 15–20 lb so fish don't spot line.";
        }
      }
      factors.push({ key: "swell", weight: w.swell, subScore: swellSub, status: swellStatus, title: swellTitle, detail: swellDetail });
    }

    // 5. Wind Speed, Direction & SurfGuru Cleanliness Quality
    const ws = snap.windMph != null ? snap.windMph : 8;
    const wd = snap.windDirDeg != null ? snap.windDirDeg : 90;
    const wComp = degToCompass(wd);
    const surfQual = evaluateSurfQuality(snap, spot);
    const isOffshoreWest = wd >= 195 && wd <= 305;
    let windSub = 70;
    let windStatus = "=";
    let windTitle = `${Math.round(ws)} mph ${wComp} wind · Surf Quality: ${surfQual.label}`;
    let windDetail = "";

    if (spot.waterType === "SURF" || spot.waterType === "INLET") {
      if (surfQual.label === "Excellent" || (ws <= 13 && isOffshoreWest)) {
        windSub = 94;
        windStatus = "+";
        windDetail = "Offshore W/SW breeze grooms wave faces, cleans water green, and adds 20 yds to casts.";
      } else if (surfQual.label === "Good") {
        windSub = 82;
        windStatus = "+";
        windDetail = "Manageable breeze & clean groundswell — lines hold steady in the inside trough.";
      } else if (surfQual.label === "Fair") {
        windSub = 56;
        windStatus = "=";
        windDetail = "Cross-breeze or moderate chop — angle rod tips low and step up lead weight.";
      } else {
        windSub = 24;
        windStatus = "-";
        windDetail = `Rough ${Math.round(ws)} mph ${wComp} blow drives heavy side-current, weeds & turbid washout (SurfGuru: Poor).`;
      }
    } else {
      windTitle = `${Math.round(ws)} mph ${wComp} lagoon breeze`;
      if (ws >= 5 && ws <= 14) {
        windSub = 88;
        windStatus = "+";
        windDetail = "Ideal 6–14 mph lagoon breeze pushes baitfish across grass flats and pier pilings.";
      } else if (ws < 5) {
        windSub = 68;
        windStatus = "=";
        windDetail = "Slick-calm lagoon glass — great for sight-casting tailing reds, use stealthy long casts.";
      } else if (ws <= 20 && spot.id === "honest_johns_irl") {
        windSub = 78;
        windStatus = "+";
        windDetail = "Mangrove islands at Mullet Creek block the heavy wind while keeping water moving.";
      } else {
        windSub = 44;
        windStatus = "-";
        windDetail = "Gusty lagoon chop — tuck tight against leeward mangrove shorelines.";
      }
    }
    factors.push({ key: "wind", weight: w.wind, subScore: windSub, status: windStatus, title: windTitle, detail: windDetail });

    // 6. Solar / Twilight Light
    const lightEval = evaluateLight(snap.time, snap.sunrise, snap.sunset, snap.cloudCoverPct, species, spot.waterType);
    factors.push({
      key: "light",
      weight: w.light,
      subScore: lightEval.score,
      status: lightEval.status,
      title: `${lightEval.label} (${lightEval.shortSub})`,
      detail: lightEval.reason
    });

    // 7. Barometer Trend + Moon Spring Current + Astronomical Solunar Period
    const dp = snap.pressureTrend3hHpa || 0;
    const moon = getMoonInfo(snap.time);
    let baroSub = 66 + Math.round(moon.springStrength * 12) + moon.solunarBonus;
    let baroStatus = moon.solunarType ? "+" : "=";
    let baroTitle = `${Math.round(snap.pressureHpa || 1016)} hPa · ${moon.phaseName}${moon.solunarType ? " · " + moon.solunarType : ""}`;
    let baroDetail = "";

    if (dp <= -1.5) {
      baroSub = clamp(baroSub + 14, 0, 96);
      baroStatus = "+";
      baroDetail = `Falling barometer (${dp.toFixed(1)} hPa/3h) ahead of a front triggers aggressive pre-storm feeding.`;
    } else if (dp >= 2.0) {
      baroSub = clamp(baroSub - 16, 25, 80);
      baroStatus = "-";
      baroDetail = `Rapid post-front pressure spike (+${dp.toFixed(1)} hPa/3h) slows shallow strikes.`;
    } else if (moon.solunarType) {
      baroStatus = "+";
      baroDetail = `${moon.solunarType} transit window active right now — stack with moving tide!`;
    } else if (moon.springStrength >= 0.78) {
      baroStatus = "+";
      baroDetail = `${moon.phaseName} (${moon.illumPct}%) builds stronger tidal flush through Sebastian Inlet & surf cuts.`;
    } else {
      baroDetail = "Steady barometric pressure — fish following tide, wind cleanliness, and light windows.";
    }
    factors.push({ key: "baroMoon", weight: w.baroMoon, subScore: clamp(baroSub, 20, 98), status: baroStatus, title: baroTitle, detail: baroDetail });

    // Weighted sum (calibrated without artificial grade inflation)
    let rawScore = 0;
    for (const f of factors) {
      rawScore += f.weight * f.subScore;
    }

    // Centered Spot Habitat Affinity (-20..+15 centered around +7 so good habitat doesn't inflate 80 -> 99!)
    const affinity = (spot.speciesAffinity && spot.speciesAffinity[species.id]) || 0;
    if (affinity < 0) {
      rawScore += affinity * 1.15;
    } else {
      rawScore += (affinity - 7) * 0.7;
    }

    // Multiplicative SurfGuru Surf-Fishability Coupling on SURF & INLET:
    // When 17–23 mph N/NNE/ENE winds blow out the beach ("Poor" on SurfGuru), lines wash down
    // the beach in weeds & silt — ocean bite scores MUST drop to Poor/Fair instead of staying 90+!
    if (spot.waterType === "SURF" || spot.waterType === "INLET") {
      let mult = surfQual.mult;
      // Rough-surf scent/blitz feeders (Redfish, Bluefish, Black Drum) tolerate chop slightly better than Pompano
      if (surfQual.label === "Poor" && (species.id === "redfish" || species.id === "bluefish" || species.id === "black_drum")) {
        mult = Math.min(0.76, mult + 0.10);
      }
      // Protected Sebastian T-Dock / Bridge back-side retains partial shelter vs open beach
      if (spot.id === "sebastian_south_jetty" && surfQual.label === "Poor") {
        mult = Math.min(0.80, mult + 0.12);
      }
      // Heavy >4.0ft clean groundswell is awesome for Snook/Redfish/Bluefish, but tough for light Pompano rigs
      if (surfQual.label === "Excellent" && species.id === "pompano" && (snap.waveHeightFt || 0) >= 4.0) {
        mult = 0.88;
      }
      rawScore *= mult;
    }

    // Strict Diurnal Sight-Feeder Gate: Pompano, Whiting & Sheepshead shut down after dark!
    if (!species.nightFriendly && lightEval.label === "Night") {
      rawScore = Math.min(rawScore * 0.44, 34);
    }

    // Foul-weather Lagoon Refuge Bonus: when ocean surf is Poor or >= 4.0 ft, sheltered IRL spots shine!
    if (spot.waterType === "IRL" && affinity > 0 && ((snap.oceanWaveHeightFt || 0) >= 4.0 || ws >= 15)) {
      rawScore += 5;
      factors.push({
        key: "shelter",
        weight: 0,
        subScore: 92,
        status: "+",
        title: "Sheltered from rough Atlantic surf/wind",
        detail: "Protected Indian River Lagoon shoreline stays fishable while ocean beaches are blown out."
      });
    }

    // Bottom Structure & Snag-Risk adjustment
    let snagAdjusted = false;
    if (species.bottomRigDependent && spot.snagRisk >= 7) {
      const hasGoofyJigs = lockerSet && lockerSet.has("lure_goofy_jigs");
      const penalty = hasGoofyJigs ? 4 : 9;
      rawScore -= penalty;
      snagAdjusted = true;
      factors.push({
        key: "snag",
        weight: 0,
        subScore: 35,
        status: "-",
        title: `High snag risk (${spot.snagRisk}/10 — ${spot.substrateLabel})`,
        detail: spot.snagTip
      });
    } else if (spot.snagRisk <= 3 && species.bottomRigDependent && spot.waterType === "SURF") {
      factors.push({
        key: "snag",
        weight: 0,
        subScore: 92,
        status: "+",
        title: `Low snag risk (${spot.snagRisk}/10 — Clean Trough)`,
        detail: spot.snagSummary
      });
    }

    // Safety Override Check (NWS Warning / Dangerous Jetty Surf)
    let safetyWarning = null;
    if (snap.severeAlert) {
      safetyWarning = {
        level: "DANGER",
        headline: snap.severeAlert,
        advice: "Safety gate active: bite alerts muted. Wait out lightning / marine warning."
      };
      if (spot.waterType !== "IRL") rawScore = Math.min(rawScore, 25);
    } else if (spot.waterType === "INLET" && snap.waveHeightFt != null && snap.waveHeightFt >= 5.0) {
      safetyWarning = {
        level: "CAUTION",
        headline: `Wet Jetty Hazard (${snap.waveHeightFt.toFixed(1)} ft swells)`,
        advice: "Waves breaking over Sebastian jetty rocks — fish back west by the bridge/T-Dock or pivot to IRL."
      };
    } else if (spot.waterType === "SURF" && snap.ripAdvisory) {
      safetyWarning = {
        level: "ADVISORY",
        headline: snap.ripAdvisory,
        advice: "Strong surf rip currents — keep feet on wet sand; those same rip cuts hold feeding pompano!"
      };
    }

    // SurfGuru-aligned 4-tier rating labels (Excellent / Good / Fair / Poor)
    const finalScore = clamp(Math.round(rawScore), 5, 98);
    let ratingLabel = "Poor";
    let ratingTone = "slow";
    if (finalScore >= 80) { ratingLabel = "Excellent"; ratingTone = "prime"; }
    else if (finalScore >= 65) { ratingLabel = "Good"; ratingTone = "good"; }
    else if (finalScore >= 46) { ratingLabel = "Fair"; ratingTone = "fair"; }

    return {
      score: finalScore,
      ratingLabel,
      ratingTone,
      surfQuality: surfQual,
      factors,
      lightEval,
      moon,
      snagAdjusted,
      safetyWarning
    };
  }

  // Infer active water color from (1) manual beach override, (2) recent Camera Spot Scan,
  // or (3) live Space Coast wave/wind/runoff/waterType physics.
  function resolveWaterColor(spot, snap, dataCatalog, options = {}) {
    const profiles = (dataCatalog && dataCatalog.WATER_COLORS) || {};
    const overrideId = options.waterColorOverride;
    const scanRes = options.lastScanResult;

    if (overrideId && overrideId !== "AUTO" && profiles[overrideId]) {
      return {
        profile: profiles[overrideId],
        mode: "MANUAL",
        sourceBadge: "👀 Manual Water Pick"
      };
    }

    // Sync automatically with Camera Spot Scanner if user scanned water!
    if (scanRes && scanRes.validWaterScene && scanRes.clarityLabel) {
      let id = "clean_green";
      if (scanRes.clarityLabel.includes("Silty")) id = "muddy_lowlight";
      else if (scanRes.clarityLabel.includes("Stained") || scanRes.clarityLabel.includes("Sandy")) id = "sandy_chalky";
      else if (spot.waterType === "IRL") id = "tannic_tea";
      else if ((snap.waveHeightFt != null && snap.waveHeightFt < 1.5)) id = "gin_clear";
      return {
        profile: profiles[id] || profiles.clean_green,
        mode: "CAMERA",
        sourceBadge: "📷 Synced from Camera Scan"
      };
    }

    // Live environmental physics inference
    const light = evaluateLight(snap.time, snap.sunrise, snap.sunset, snap.cloudCoverPct, { glareSensitive: false, nightFriendly: true }, spot.waterType);
    const isNight = light.label === "Night" || light.label === "Night Bite";
    const wh = snap.waveHeightFt;
    const ws = snap.windMph || 8;
    const wd = snap.windDirDeg != null ? snap.windDirDeg : 90;
    const isOffshoreWest = wd >= 200 && wd <= 325;
    const isHardOnshore = (wd <= 115 || wd >= 345) && ws >= 15;

    let inferredId = "clean_green";
    if (spot.waterType === "IRL" && spot.id !== "long_point_irl") {
      inferredId = isNight ? "muddy_lowlight" : "tannic_tea";
    } else if (spot.waterType === "INLET" && snap.tideStage === "Outgoing" && (snap.rain48hIn || 0) >= 0.5) {
      inferredId = "tannic_tea";
    } else if (isNight || (wh != null && wh >= 4.2)) {
      inferredId = "muddy_lowlight";
    } else if ((wh != null && wh >= 2.9) || isHardOnshore) {
      inferredId = "sandy_chalky";
    } else if (wh != null && wh < 1.5 && (ws <= 10 || isOffshoreWest) && spot.waterType === "SURF") {
      inferredId = "gin_clear";
    } else if (spot.id === "long_point_irl" && snap.tideStage !== "Incoming") {
      inferredId = "tannic_tea";
    }

    return {
      profile: profiles[inferredId] || profiles.clean_green,
      mode: "AUTO",
      sourceBadge: "🌊 Auto from Live Surf & Tide"
    };
  }

  // Dynamic Snag-Aware, Null-Safe & Water-Color-Matched Tackle Recommender
  function recommendTackle(species, spot, snap, lockerSet, dataCatalog, options = {}) {
    const { RIGS, HOOKS, BAITS } = dataCatalog;

    // Choose rig ID based on waterType + snagRisk
    let rigId = species.primaryRigId;
    let rigSwapReason = null;

    if (spot.waterType === "IRL" && species.irlRigId) {
      rigId = species.irlRigId;
      rigSwapReason = `Adapted for sheltered Indian River Lagoon flats & pilings at ${spot.shortName}.`;
    } else if (spot.snagRisk >= 6 && species.snagSafeRigId && species.snagSafeRigId !== species.primaryRigId) {
      rigId = species.snagSafeRigId;
      rigSwapReason = `Auto-swapped from dragging bottom sinker rig because ${spot.shortName} has ${spot.snagRisk}/10 Snag Risk (${spot.substrateLabel}).`;
    }

    const rig = RIGS[rigId] || RIGS.pompano_2drop;

    // Safe Sinker / Weight Recommendation (NEVER turns null waveHeight into 0.0ft!)
    let weightLabel = "3/8 oz Jig / Light Lead";
    let weightNote = "";

    if (rigId === "snag_safe_goofy" || rigId === "jighead_bucktail_flounder") {
      weightLabel = (snap.windMph || 8) >= 14 ? "1/2 oz Goofy / Bucktail Jig" : "3/8 oz Goofy Jig";
      weightNote = "Single upward hook hops cleanly over coquina rock ledges without bottom lead.";
    } else if (rigId === "silver_spoon_gotcha") {
      weightLabel = (snap.windMph || 8) >= 14 ? "1 oz Silver Casting Spoon" : "3/4 oz Silver/Gold Spoon";
      weightNote = "Aerodynamic metal spoon casts 70+ yards into headwinds and swims mid-column over rocks.";
    } else if (rigId === "irl_popping_cork") {
      weightLabel = "Cupped Cork + Split-Shot / 1/8 oz Jig";
      weightNote = "Suspends shrimp or paddle tail 6\" above seagrass and oyster clumps.";
    } else if (rigId === "weedless_swimbait") {
      weightLabel = "1/4 oz Belly-Weighted EWG";
      weightNote = "Keel weight swims level over shallow rocks, roots, and sargassum.";
    } else if (spot.waterType === "INLET") {
      weightLabel = "1.5–3 oz Egg / Bank Sinker";
      weightNote = "Match just enough lead to tick bottom along the Sebastian Inlet current seam.";
    } else if (spot.waterType === "IRL") {
      weightLabel = "1/2–1 oz Egg Sinker";
      weightNote = "Light vertical hold right beside Melbourne Beach Pier pilings.";
    } else {
      // Atlantic SURF bottom sinker logic — null-safe!
      if (snap.waveHeightFt == null) {
        weightLabel = "Pack 2–4 oz Pyramid + 3 oz Sputnik";
        weightNote = "Wave sensor offline — read the shorebreak wash on arrival before clipping on lead.";
      } else if (snap.waveHeightFt < 1.5 && (snap.windMph || 0) < 12) {
        weightLabel = "1–2 oz Pyramid Sinker";
        weightNote = `Calm ${snap.waveHeightFt.toFixed(1)} ft surf — downsize lead for stealthy presentation in clear water.`;
      } else if (snap.waveHeightFt <= 2.8 && (snap.windMph || 0) <= 14) {
        weightLabel = "2–3 oz Pyramid Sinker";
        weightNote = `Clean ${snap.waveHeightFt.toFixed(1)} ft surf wash — holds steady in the 8–10 ft inside trough.`;
      } else if (snap.waveHeightFt <= 4.3) {
        const hasSputnik = !lockerSet || lockerSet.has("weight_sputnik");
        weightLabel = hasSputnik ? "3–4 oz Sputnik Spider Sinker" : "4 oz Pyramid Sinker (Pack 3 oz Sputnik!)";
        weightNote = `Sweeping ${snap.waveHeightFt.toFixed(1)} ft surf / ${Math.round(snap.windMph || 12)} mph wind — Sputnik wire legs lock into sand.`;
      } else {
        weightLabel = "4–6 oz Sputnik (or Pivot to IRL!)";
        weightNote = `Heavy ${snap.waveHeightFt.toFixed(1)} ft surf — tough to hold bottom on the ocean beach today.`;
      }
    }

    // Abrasion- & Tooth-aware leader pound test
    let leaderLabel = "20 lb Fluoro";
    if (species.id === "bluefish") {
      leaderLabel = rigId === "silver_spoon_gotcha" ? "30 lb Fluoro + 5\" Dark Wire" : "30–40 lb Coated Wire Trace";
    } else if (species.id === "snook" || (species.id === "redfish" && spot.snagRisk >= 6)) {
      leaderLabel = spot.snagRisk >= 7 ? "50–60 lb Fluoro (Rock Guard)" : "40 lb Fluoro";
    } else if (spot.snagRisk >= 7) {
      leaderLabel = "30–40 lb Fluoro (Coquina Guard)";
    } else if (snap.waveHeightFt != null && snap.waveHeightFt < 1.4 && spot.waterType === "SURF") {
      leaderLabel = "15–20 lb Clear Fluoro";
    } else {
      leaderLabel = "20–25 lb Fluoro";
    }

    const hooks = species.recommendedHookIds.map((hid) => HOOKS[hid]).filter(Boolean);
    const baits = species.topBaits.map((bid) => BAITS[bid]).filter(Boolean);

    // Check Gear Locker coverage
    const missingLockerIds = (rig.lockerReqIds || []).filter((id) => lockerSet && !lockerSet.has(id));

    // Match float, bead, Fishbites & lure colors to active water color
    const waterColor = resolveWaterColor(spot, snap, dataCatalog, options);

    return {
      rig,
      rigSwapReason,
      weightLabel,
      weightNote,
      leaderLabel,
      hooks,
      baits,
      missingLockerIds,
      waterColor
    };
  }

  // Build deterministic realistic 7-day hourly timeline fallback when offline or if an API times out
  function buildFallbackDataset(spot, baseNow) {
    const startOfToday = new Date(baseNow.getFullYear(), baseNow.getMonth(), baseNow.getDate(), 0, 0, 0);
    const hours = [];
    const dailySun = [];

    // Real December Melbourne Beach sunrise ~7:04 AM, sunset ~5:29 PM EST
    for (let d = 0; d < 7; d++) {
      const dayDate = new Date(startOfToday.getTime() + d * 86400000);
      const sr = new Date(dayDate.getFullYear(), dayDate.getMonth(), dayDate.getDate(), 7, 4, 0);
      const ss = new Date(dayDate.getFullYear(), dayDate.getMonth(), dayDate.getDate(), 17, 29, 0);
      dailySun.push({ date: dayDate, sunrise: sr, sunset: ss });
    }

    // Semidiurnal M2 tide period = 12.4206 hours
    const m2Hours = 12.4206;
    const tideAmp = spot.waterType === "IRL" ? (spot.id === "long_point_irl" ? 0.22 : 0.09) : (spot.waterType === "INLET" ? 1.15 : 1.75);
    const tideMean = spot.waterType === "IRL" ? 0.28 : (spot.waterType === "INLET" ? 1.25 : 2.05);

    for (let h = 0; h < 24 * 7; h++) {
      const t = new Date(startOfToday.getTime() + h * 3600000);
      const dayIdx = Math.floor(h / 24);
      const hrOfDay = h % 24;
      const sun = dailySun[dayIdx];

      // Realistic 7-day synoptic weather progression (pleasant E/SE -> midweek front -> W offshore cleanup!)
      const frontWave = Math.sin((h - 30) / 28);
      const tidePhaseRad = (2 * Math.PI * (h - 8.4)) / m2Hours;
      const tideFt = +(tideMean + tideAmp * Math.cos(tidePhaseRad)).toFixed(2);
      const tideSlope = -Math.sin(tidePhaseRad); // >0 rising, <0 falling

      let tideStage = "Incoming";
      if (Math.cos(tidePhaseRad) > 0.82) tideStage = "High";
      else if (Math.cos(tidePhaseRad) < -0.82) tideStage = "Low";
      else if (tideSlope >= 0) tideStage = "Incoming";
      else tideStage = "Outgoing";

      const oceanWave = +(clamp(2.1 + 1.15 * frontWave + 0.25 * Math.sin(h / 5), 1.1, 4.4)).toFixed(1);
      const wavePeriod = Math.round(clamp(10.5 - 2.2 * frontWave, 7, 13));
      const windMph = +(clamp(9.5 + 4.8 * frontWave + (hrOfDay >= 11 && hrOfDay <= 17 ? 2.5 : -1.0), 4, 21)).toFixed(0);
      const windDirDeg = frontWave < -0.35 ? 255 : (frontWave > 0.45 ? 45 : 95); // WSW clean day vs NE bumpy vs E trade
      const pressureHpa = +(1017.5 - 3.8 * frontWave).toFixed(1);
      const prevPressureHpa = +(1017.5 - 3.8 * Math.sin((h - 3 - 30) / 28)).toFixed(1);
      const airTempF = Math.round(71 + 6 * Math.sin(((hrOfDay - 9) * Math.PI) / 12) - 3 * frontWave);
      const waterTempF = +(74.5 - 1.2 * (dayIdx * 0.15)).toFixed(1);

      hours.push({
        time: t,
        tideFt,
        tideStage,
        oceanWaveHeightFt: oceanWave,
        waveHeightFt: spot.waterType === "IRL" ? 0.2 : oceanWave,
        wavePeriodS: wavePeriod,
        waveDirDeg: 68,
        waterTempF,
        airTempF,
        windMph,
        windDirDeg,
        pressureHpa,
        pressureTrend3hHpa: +(pressureHpa - prevPressureHpa).toFixed(1),
        cloudCoverPct: Math.round(clamp(38 + 30 * frontWave, 10, 92)),
        rain48hIn: 0.35,
        sunrise: sun.sunrise,
        sunset: sun.sunset,
        ripAdvisory: oceanWave >= 3.2 ? "Moderate-High Surf Rip Current Risk (NWS Melbourne)" : null,
        severeAlert: null
      });
    }

    return {
      sourceMode: "FALLBACK",
      sourceLabel: "Space Coast Calibrated Baseline (Offline Ready)",
      hours,
      tideExtremes: extractTideExtremes(hours.slice(0, 30))
    };
  }

  function extractTideExtremes(hourSlice) {
    const extremes = [];
    for (let i = 1; i < hourSlice.length - 1; i++) {
      const prev = hourSlice[i - 1].tideFt;
      const curr = hourSlice[i].tideFt;
      const next = hourSlice[i + 1].tideFt;
      if (curr >= prev && curr > next) {
        extremes.push({ type: "H", time: hourSlice[i].time, heightFt: curr });
      } else if (curr <= prev && curr < next) {
        extremes.push({ type: "L", time: hourSlice[i].time, heightFt: curr });
      }
    }
    return extremes;
  }

  function formatNoaaDate(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}${m}${day}`;
  }

  // SurfGuru-aligned breaking surf face range (e.g. "2–3 ft Surf" from 3.0ft @ 9s E swell,
  // with Sebastian North Jetty refraction wedge & groundswell period shoaling).
  function formatSurfRange(waveHeightFt, wavePeriodS, spot) {
    if (spot && spot.waterType === "IRL") return "Sheltered";
    if (waveHeightFt == null) return "Sensor Offline";
    const exposure = (spot && spot.surfExposureFactor) || 1.0;
    const periodBoost = wavePeriodS >= 10 ? 1.06 : (wavePeriodS <= 6 ? 0.88 : 0.96);
    const eff = waveHeightFt * exposure * periodBoost;
    const lo = Math.max(0, Math.floor(eff * 0.78));
    const hi = Math.max(lo + 1, Math.round(eff * 1.03));
    return `${lo}–${hi} ft Surf`;
  }

  // Live SurfGuru-Aligned Multi-Source Fetcher:
  // - Waves/Swell: NOAA GFS-Wave (0.16° & 0.25°) + ECMWF WAM (0.25°) — the exact model stack
  //   powering SurfGuru's Florida East Coast forecast!
  // - Tides: NOAA CO-OPS (yesterday -> +7d so subordinate stations never have a 00:00–05:30 AM gap)
  // - SST: Live satellite/buoy-assimilated Atlantic SST + shallow IRL thermal adjustment
  // - Weather & Alerts: NWS Melbourne (KMLB) + Open-Meteo HRRR/GFS
  async function fetchLiveDataset(spot) {
    const now = new Date();
    const fallback = buildFallbackDataset(spot, now);

    // Start 1 day early so subordinate `hilo` stations (8722004 Sebastian, 8722029 IRL)
    // interpolate smoothly across midnight and early dawn with zero synthetic fallback jump!
    const yesterday = new Date(now.getTime() - 86400000);
    const beginStr = formatNoaaDate(yesterday);
    const endDay = new Date(now.getTime() + 7 * 86400000);
    const endStr = formatNoaaDate(endDay);

    // Ensure marine coordinate sits cleanly offshore of the barrier island (~6–8 mi E, never land-masked)
    const marineLat = spot.lat;
    const marineLon = Math.max(spot.lon + 0.085, -80.43);

    const noaaPredUrl = `https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?begin_date=${beginStr}&end_date=${endStr}&station=${spot.noaaStationId}&product=predictions&datum=MLLW&time_zone=lst_ldt&interval=h&units=english&application=troughline_melbeach&format=json`;
    const noaaHiloUrl = `https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?begin_date=${beginStr}&end_date=${endStr}&station=${spot.noaaStationId}&product=predictions&datum=MLLW&time_zone=lst_ldt&interval=hilo&units=english&application=troughline_melbeach&format=json`;
    const marineWaveUrl = `https://marine-api.open-meteo.com/v1/marine?latitude=${marineLat.toFixed(4)}&longitude=${marineLon.toFixed(4)}&hourly=wave_height,wave_direction,wave_period,swell_wave_height,swell_wave_period,swell_wave_direction&models=ncep_gfswave016,ncep_gfswave025,ecmwf_wam025&length_unit=imperial&timezone=America%2FNew_York&forecast_days=7`;
    const marineSstUrl = `https://marine-api.open-meteo.com/v1/marine?latitude=${marineLat.toFixed(4)}&longitude=${marineLon.toFixed(4)}&hourly=sea_surface_temperature&temperature_unit=fahrenheit&timezone=America%2FNew_York&forecast_days=7`;
    // Over-water GFS 10m coastal wind matches SurfGuru's exact marine wind field (avoids inland tree-friction damping!)
    const marineWindUrl = `https://api.open-meteo.com/v1/forecast?latitude=${marineLat.toFixed(4)}&longitude=${marineLon.toFixed(4)}&hourly=wind_speed_10m,wind_direction_10m&models=gfs_seamless&wind_speed_unit=mph&timezone=America%2FNew_York&forecast_days=7`;
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${spot.lat.toFixed(4)}&longitude=${spot.lon.toFixed(4)}&hourly=temperature_2m,wind_speed_10m,wind_direction_10m,surface_pressure,cloud_cover,precipitation&daily=sunrise,sunset&temperature_unit=fahrenheit&wind_speed_unit=mph&precipitation_unit=inch&timezone=America%2FNew_York&past_days=2&forecast_days=7`;
    const nwsAlertsUrl = `https://api.weather.gov/alerts/active?point=${spot.lat.toFixed(4)},${spot.lon.toFixed(4)}`;

    const fetchWithTimeout = (url, ms = 6500) => {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), ms);
      return fetch(url, { signal: ctrl.signal }).then((r) => {
        clearTimeout(timer);
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      });
    };

    const [noaaPredRes, noaaHiloRes, marineWaveRes, marineSstRes, marineWindRes, weatherRes, nwsRes] = await Promise.allSettled([
      fetchWithTimeout(noaaPredUrl),
      fetchWithTimeout(noaaHiloUrl),
      fetchWithTimeout(marineWaveUrl),
      fetchWithTimeout(marineSstUrl),
      fetchWithTimeout(marineWindUrl),
      fetchWithTimeout(weatherUrl),
      fetchWithTimeout(nwsAlertsUrl)
    ]);

    const liveSources = [];
    const tideByHourKey = new Map();
    let liveExtremes = null;

    const toHourKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}T${String(d.getHours()).padStart(2, "0")}`;

    if (noaaPredRes.status === "fulfilled" && Array.isArray(noaaPredRes.value.predictions)) {
      liveSources.push(`NOAA ${spot.noaaStationId}`);
      for (const p of noaaPredRes.value.predictions) {
        const dt = new Date(p.t.replace(" ", "T"));
        tideByHourKey.set(toHourKey(dt), parseFloat(p.v));
      }
    }

    if (noaaHiloRes.status === "fulfilled" && Array.isArray(noaaHiloRes.value.predictions)) {
      const rawHilo = noaaHiloRes.value.predictions.map((p) => ({
        type: p.type,
        time: new Date(p.t.replace(" ", "T")),
        heightFt: parseFloat(p.v)
      }));
      // Keep upcoming extremes starting from 2 hours ago so Today's next High/Low always match SurfGuru/NOAA
      liveExtremes = rawHilo.filter((ex) => ex.time.getTime() >= now.getTime() - 2 * 3600000).slice(0, 8);

      // Subordinate NOAA stations (8722004 Sebastian Inlet, 8722029 IRL) serve `hilo`;
      // reconstruct smooth continuous cosine tide curve across yesterday -> +7d!
      if (tideByHourKey.size === 0 && rawHilo.length >= 2) {
        liveSources.push(`NOAA ${spot.noaaStationId}`);
        for (let i = 0; i < rawHilo.length - 1; i++) {
          const a = rawHilo[i];
          const b = rawHilo[i + 1];
          const spanMs = b.time.getTime() - a.time.getTime();
          if (spanMs <= 0) continue;
          const startHr = new Date(a.time.getFullYear(), a.time.getMonth(), a.time.getDate(), a.time.getHours(), 0, 0);
          for (let tMs = startHr.getTime(); tMs <= b.time.getTime(); tMs += 3600000) {
            const frac = clamp((tMs - a.time.getTime()) / spanMs, 0, 1);
            const cosVal = a.heightFt + (b.heightFt - a.heightFt) * 0.5 * (1 - Math.cos(Math.PI * frac));
            tideByHourKey.set(toHourKey(new Date(tMs)), +cosVal.toFixed(2));
          }
        }
      }
    }

    const sstByKey = new Map();
    if (marineSstRes.status === "fulfilled" && marineSstRes.value.hourly && Array.isArray(marineSstRes.value.hourly.time)) {
      const sh = marineSstRes.value.hourly;
      sh.time.forEach((iso, idx) => {
        if (sh.sea_surface_temperature && sh.sea_surface_temperature[idx] != null) {
          sstByKey.set(iso.slice(0, 13), sh.sea_surface_temperature[idx]);
        }
      });
    }

    // Blend NOAA GFS-Wave (0.16°/0.25°) + ECMWF WAM (0.25°) — SurfGuru's exact wave model stack!
    const marineByKey = new Map();
    if (marineWaveRes.status === "fulfilled" && marineWaveRes.value.hourly && Array.isArray(marineWaveRes.value.hourly.time)) {
      liveSources.push("GFS-Wave/ECMWF");
      const mh = marineWaveRes.value.hourly;
      const pick = (arr, i) => (Array.isArray(arr) && arr[i] != null ? arr[i] : null);
      const pickPos = (arr, i) => (Array.isArray(arr) && arr[i] != null && arr[i] > 0.5 ? arr[i] : null);

      mh.time.forEach((iso, idx) => {
        const g16Wh = pick(mh.wave_height_ncep_gfswave016, idx);
        const g25Wh = pick(mh.wave_height_ncep_gfswave025, idx);
        const ecWh = pick(mh.wave_height_ecmwf_wam025, idx);
        const gfsWh = g16Wh != null ? g16Wh : g25Wh;
        const vals = [gfsWh, ecWh].filter((v) => v != null);
        const blendedWh = vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : null;

        // Primary groundswell period (>0.5s guard prevents 0.0s wind-only slots!)
        const swellPer = pickPos(mh.swell_wave_period_ncep_gfswave016, idx)
          ?? pickPos(mh.wave_period_ncep_gfswave016, idx)
          ?? pickPos(mh.swell_wave_period_ncep_gfswave025, idx)
          ?? pickPos(mh.wave_period_ncep_gfswave025, idx)
          ?? pickPos(mh.wave_period_ecmwf_wam025, idx);

        const swellDir = pick(mh.swell_wave_direction_ncep_gfswave016, idx)
          ?? pick(mh.wave_direction_ncep_gfswave016, idx)
          ?? pick(mh.wave_direction_ncep_gfswave025, idx)
          ?? pick(mh.wave_direction_ecmwf_wam025, idx);

        marineByKey.set(iso.slice(0, 13), {
          waveHeightFt: blendedWh,
          waveDirDeg: swellDir,
          wavePeriodS: swellPer
        });
      });
    }

    const marineWindByKey = new Map();
    if (marineWindRes.status === "fulfilled" && marineWindRes.value.hourly && Array.isArray(marineWindRes.value.hourly.time)) {
      const mw = marineWindRes.value.hourly;
      mw.time.forEach((iso, idx) => {
        marineWindByKey.set(iso.slice(0, 13), {
          windMph: mw.wind_speed_10m ? mw.wind_speed_10m[idx] : null,
          windDirDeg: mw.wind_direction_10m ? mw.wind_direction_10m[idx] : null
        });
      });
    }

    const weatherByKey = new Map();
    const sunByDateKey = new Map();
    let rainPast48h = 0.2;
    if (weatherRes.status === "fulfilled" && weatherRes.value.hourly && Array.isArray(weatherRes.value.hourly.time)) {
      liveSources.push("NWS/GFS Weather");
      const wh = weatherRes.value.hourly;
      const nowKey = toHourKey(now);
      const nowWhIdx = wh.time.findIndex((t) => t.slice(0, 13) === nowKey);
      if (nowWhIdx >= 0 && Array.isArray(wh.precipitation)) {
        const startRain = Math.max(0, nowWhIdx - 48);
        rainPast48h = wh.precipitation.slice(startRain, nowWhIdx + 1).reduce((acc, v) => acc + (v || 0), 0);
      }

      wh.time.forEach((iso, idx) => {
        const pNow = wh.surface_pressure ? wh.surface_pressure[idx] : null;
        const pPrev = wh.surface_pressure && idx >= 3 ? wh.surface_pressure[idx - 3] : pNow;
        weatherByKey.set(iso.slice(0, 13), {
          airTempF: wh.temperature_2m ? wh.temperature_2m[idx] : null,
          windMph: wh.wind_speed_10m ? wh.wind_speed_10m[idx] : null,
          windDirDeg: wh.wind_direction_10m ? wh.wind_direction_10m[idx] : null,
          pressureHpa: pNow,
          pressureTrend3hHpa: pNow != null && pPrev != null ? +(pNow - pPrev).toFixed(1) : 0,
          cloudCoverPct: wh.cloud_cover ? wh.cloud_cover[idx] : null
        });
      });

      if (weatherRes.value.daily && Array.isArray(weatherRes.value.daily.time)) {
        const wd = weatherRes.value.daily;
        wd.time.forEach((dayStr, i) => {
          sunByDateKey.set(dayStr, {
            sunrise: new Date(wd.sunrise[i]),
            sunset: new Date(wd.sunset[i])
          });
        });
      }
    }

    let severeAlert = null;
    let ripAdvisory = null;
    if (nwsRes.status === "fulfilled" && Array.isArray(nwsRes.value.features)) {
      liveSources.push("NWS KMLB");
      for (const feat of nwsRes.value.features) {
        const ev = (feat.properties && feat.properties.event) || "";
        if (/Thunderstorm|Tornado|Marine Warning|Hurricane|Tropical|Gale/i.test(ev)) {
          severeAlert = ev;
        } else if (/Rip Current|High Surf|Small Craft|Coastal Flood/i.test(ev)) {
          ripAdvisory = ev;
        }
      }
    }

    if (liveSources.length === 0) {
      return fallback;
    }

    // Merge live feeds onto the 7-day hourly timeline
    const mergedHours = fallback.hours.map((fbHr, idx, arr) => {
      const hKey = toHourKey(fbHr.time);
      const dayKey = hKey.slice(0, 10);
      const liveTide = tideByHourKey.get(hKey);
      const m = marineByKey.get(hKey);
      const w = weatherByKey.get(hKey);
      const sun = sunByDateKey.get(dayKey);

      const tideFt = liveTide != null ? liveTide : fbHr.tideFt;
      const nextKey = idx + 1 < arr.length ? toHourKey(arr[idx + 1].time) : null;
      const prevKey = idx > 0 ? toHourKey(arr[idx - 1].time) : null;
      const prevTide = prevKey && tideByHourKey.has(prevKey) ? tideByHourKey.get(prevKey) : (idx > 0 ? arr[idx - 1].tideFt : tideFt);
      const nextTide = nextKey && tideByHourKey.has(nextKey) ? tideByHourKey.get(nextKey) : (idx + 1 < arr.length ? arr[idx + 1].tideFt : tideFt);

      let tideStage = fbHr.tideStage;
      if (liveTide != null) {
        if (tideFt >= prevTide && tideFt > nextTide) tideStage = "High";
        else if (tideFt <= prevTide && tideFt < nextTide) tideStage = "Low";
        else if (nextTide >= tideFt) tideStage = "Incoming";
        else tideStage = "Outgoing";
      }

      const oceanWave = m && m.waveHeightFt != null ? +m.waveHeightFt.toFixed(1) : fbHr.oceanWaveHeightFt;
      const rawSst = sstByKey.get(hKey);
      const airNow = w && w.airTempF != null ? w.airTempF : fbHr.airTempF;
      // Shallow 3–5 ft IRL flats respond ~25% toward ambient air temp relative to nearshore Atlantic SST
      let waterTemp = rawSst != null ? +rawSst.toFixed(1) : fbHr.waterTempF;
      if (spot.waterType === "IRL" && rawSst != null && airNow != null) {
        waterTemp = +(rawSst * 0.78 + airNow * 0.22).toFixed(1);
      }

      const mw = marineWindByKey.get(hKey);
      // SURF & INLET beaches experience unobstructed over-water GFS wind (matches SurfGuru);
      // sheltered IRL backwaters experience slightly reduced coastal land wind.
      const effWindMph = (spot.waterType !== "IRL" && mw && mw.windMph != null)
        ? Math.round(mw.windMph)
        : (w && w.windMph != null ? Math.round(w.windMph) : fbHr.windMph);
      const effWindDir = (spot.waterType !== "IRL" && mw && mw.windDirDeg != null)
        ? mw.windDirDeg
        : (w && w.windDirDeg != null ? w.windDirDeg : fbHr.windDirDeg);

      return {
        time: fbHr.time,
        tideFt,
        tideStage,
        oceanWaveHeightFt: oceanWave,
        waveHeightFt: spot.waterType === "IRL" ? 0.2 : oceanWave,
        wavePeriodS: m && m.wavePeriodS != null ? Math.round(m.wavePeriodS) : fbHr.wavePeriodS,
        waveDirDeg: m && m.waveDirDeg != null ? m.waveDirDeg : fbHr.waveDirDeg,
        waterTempF: waterTemp,
        airTempF: w && w.airTempF != null ? Math.round(w.airTempF) : fbHr.airTempF,
        windMph: effWindMph,
        windDirDeg: effWindDir,
        pressureHpa: w && w.pressureHpa != null ? +w.pressureHpa.toFixed(1) : fbHr.pressureHpa,
        pressureTrend3hHpa: w ? w.pressureTrend3hHpa : fbHr.pressureTrend3hHpa,
        cloudCoverPct: w && w.cloudCoverPct != null ? w.cloudCoverPct : fbHr.cloudCoverPct,
        rain48hIn: +rainPast48h.toFixed(2),
        sunrise: sun ? sun.sunrise : fbHr.sunrise,
        sunset: sun ? sun.sunset : fbHr.sunset,
        ripAdvisory: idx < 36 ? (ripAdvisory || fbHr.ripAdvisory) : null,
        severeAlert: idx < 12 ? severeAlert : null
      };
    });

    return {
      sourceMode: "LIVE",
      sourceLabel: `LIVE · ${liveSources.join(" + ")}`,
      hours: mergedHours,
      tideExtremes: liveExtremes || extractTideExtremes(mergedHours.slice(0, 30))
    };
  }

  // Compute a realistic SurfGuru-consistent daily bite score (6 AM – 7 PM daylight window
  // blending daytime mean conditions 55% + best 2-hour window 45% so a single midnight or
  // 1-hour wind lull never stamps a blown-out day as "Good/Excellent").
  function scoreDaySummary(species, spot, dayHours24, lockerSet) {
    if (!dayHours24 || dayHours24.length === 0) return { score: 40, surfQualityLabel: "Fair" };
    const daylight = dayHours24.filter((h) => {
      const hr = h.time.getHours();
      return species.nightFriendly ? (hr >= 5 && hr <= 21) : (hr >= 6 && hr <= 19);
    });
    const slice = daylight.length >= 2 ? daylight : dayHours24;
    const scores = slice.map((h) => scoreSpeciesAtSpot(species, spot, h, lockerSet).score);
    let best2h = scores[0];
    let sum = 0;
    for (let i = 0; i < scores.length; i++) {
      sum += scores[i];
      if (i + 1 < scores.length) {
        best2h = Math.max(best2h, (scores[i] + scores[i + 1]) / 2);
      }
    }
    const mean = sum / scores.length;
    const dayScore = clamp(Math.round(mean * 0.58 + best2h * 0.42), 5, 98);

    // Dominant daylight SurfGuru surf quality
    const qCounts = { Excellent: 0, Good: 0, Fair: 0, Poor: 0 };
    slice.forEach((h) => {
      const q = evaluateSurfQuality(h, spot).label;
      qCounts[q] = (qCounts[q] || 0) + 1;
    });
    const domQual = Object.entries(qCounts).sort((a, b) => b[1] - a[1])[0][0];
    return { score: dayScore, surfQualityLabel: domQual };
  }

  // Find contiguous best 2-hour bite windows in a 24-hour scored array
  function findBestWindows(scored24) {
    if (!scored24 || scored24.length < 2) return [];
    const pairs = [];
    for (let i = 0; i < scored24.length - 1; i++) {
      const avg = Math.round((scored24[i].eval.score + scored24[i + 1].eval.score) / 2);
      const peak = Math.max(scored24[i].eval.score, scored24[i + 1].eval.score);
      const endHr = new Date(scored24[i + 1].snap.time.getTime() + 3600000);
      pairs.push({
        idx: i,
        start: scored24[i].snap.time,
        end: endHr,
        label: `${formatHourShort(scored24[i].snap.time)} – ${formatHourShort(endHr)}`,
        score: peak,
        avg,
        reason: `${scored24[i].snap.tideStage} tide · ${scored24[i].eval.lightEval.label}`
      });
    }
    pairs.sort((a, b) => b.score - a.score || b.avg - a.avg);
    const chosen = [];
    for (const cand of pairs) {
      if (chosen.every((c) => Math.abs(c.idx - cand.idx) >= 3)) {
        chosen.push(cand);
      }
      if (chosen.length === 3) break;
    }
    return chosen;
  }

  const API = {
    degToCompass,
    formatClock,
    formatHourShort,
    formatSurfRange,
    getMoonInfo,
    evaluateLight,
    evaluateSurfQuality,
    scoreSpeciesAtSpot,
    scoreDaySummary,
    resolveWaterColor,
    recommendTackle,
    buildFallbackDataset,
    fetchLiveDataset,
    findBestWindows
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = API;
  }
  root.TROUGHLINES_ENGINE = API;
})(typeof window !== "undefined" ? window : globalThis);
