// ============================================================================
// TroughLine — Interactive Mobile Controller (Melbourne Beach, FL)
// ============================================================================
// Wires live NOAA + Open-Meteo telemetry, 12 Space Coast spots, 8 FWC-regulated
// species, interactive SVG bait/hook/rig technical sheets, catch logging, and
// a Condition Lab simulator so zero UI elements are dead or static.

(() => {
  const DATA = window.TROUGHLINES_DATA;
  const ENG = window.TROUGHLINES_ENGINE;
  const SVG = window.TROUGHLINES_SVG;
  const SCAN = window.TROUGHLINES_SCANNER;

  // Self-heal if an older iOS Service Worker served stale index.html missing scanner.js!
  if (!DATA || !ENG || !SVG || !SCAN || !document.getElementById("headerCatchBtn")) {
    if (typeof sessionStorage !== "undefined" && !sessionStorage.getItem("tl_app_healed_v7")) {
      sessionStorage.setItem("tl_app_healed_v7", "1");
      const p = ("serviceWorker" in navigator)
        ? navigator.serviceWorker.getRegistrations().then((rs) => Promise.all(rs.map((r) => r.unregister())))
        : Promise.resolve();
      p.then(() => ("caches" in window ? caches.keys().then((ks) => Promise.all(ks.map((k) => caches.delete(k)))) : null))
       .finally(() => window.location.replace("./?v=7"));
      return;
    }
  }

  const STORAGE_KEYS = {
    spotId: "tl_spot_id",
    speciesId: "tl_species_id",
    locker: "tl_locker_v1",
    catches: "tl_catches_v1",
    reports: "tl_reports_v1",
    liveCache: "tl_live_cache_v3"
  };

  // Default locker owns standard Melbourne Beach surf & light inshore gear
  const DEFAULT_LOCKER = [
    "rod_light_7_8",
    "rod_surf_9_10",
    "weight_pyramid",
    "weight_sputnik",
    "weight_egg",
    "rig_pompano_floats",
    "hook_circle_small",
    "hook_kahle_circle",
    "lure_goofy_jigs",
    "lure_soft_plastics",
    "bait_scent_strips",
    "tool_sand_flea_rake"
  ];

  const state = {
    tab: "conditions",
    tackleSubtab: "tonight",
    spotFilter: "ALL",
    lowSnagOnly: false,
    spotId: localStorage.getItem(STORAGE_KEYS.spotId) || "ocean_ave_melbeach",
    speciesId: localStorage.getItem(STORAGE_KEYS.speciesId) || "pompano",
    locker: new Set(JSON.parse(localStorage.getItem(STORAGE_KEYS.locker) || JSON.stringify(DEFAULT_LOCKER))),
    catches: JSON.parse(localStorage.getItem(STORAGE_KEYS.catches) || "[]"),
    userReports: JSON.parse(localStorage.getItem(STORAGE_KEYS.reports) || "[]"),
    datasetsBySpot: new Map(),
    loadingLive: false,
    lastSyncAt: null,
    simPreset: "LIVE", // LIVE | PRIME_POMPANO | BLOWOUT_NE | SANDBAR_BUG_TEST
    waterColorOverride: "AUTO", // AUTO | gin_clear | clean_green | sandy_chalky | tannic_tea | muddy_lowlight
    cameraStream: null,
    cameraActive: false,
    scanningBurst: false,
    scanVantage: "SAND", // SAND (eye-level ~5.5ft) | ELEVATED (walkover / pier ~14+ft)
    shoreMaskPct: 42, // Bottom % masked out for shorebreak & body shadow
    scanOverlayMode: "HUD", // HUD | HEATMAP | RAW
    lastScanFrames: null,
    lastScanSourceCanvas: null,
    lastScanResult: null
  };

  // Real-time auto-refresh cadences:
  // - Poll live NOAA / Open-Meteo / NWS feeds every 10 minutes while open
  // - Re-sync immediately on phone unlock (visibilitychange) if >= 2 min stale
  // - Tick the UI clock & curve markers every 60 seconds
  const AUTO_SYNC_MS = 10 * 60 * 1000;
  const WAKE_SYNC_MIN_AGE_MS = 2 * 60 * 1000;
  const CLOCK_TICK_MS = 60 * 1000;

  function getActiveSpot() {
    return DATA.SPOTS.find((s) => s.id === state.spotId) || DATA.SPOTS[0];
  }

  function getActiveSpecies() {
    return DATA.SPECIES.find((sp) => sp.id === state.speciesId) || DATA.SPECIES[0];
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEYS.spotId, state.spotId);
    localStorage.setItem(STORAGE_KEYS.speciesId, state.speciesId);
    localStorage.setItem(STORAGE_KEYS.locker, JSON.stringify([...state.locker]));
    localStorage.setItem(STORAGE_KEYS.catches, JSON.stringify(state.catches));
    localStorage.setItem(STORAGE_KEYS.reports, JSON.stringify(state.userReports));
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Apply Condition Simulator Preset if user is testing scenarios in the Lab
  function getEffectiveDataset(spot) {
    let ds = state.datasetsBySpot.get(spot.id);
    if (!ds) {
      ds = ENG.buildFallbackDataset(spot, new Date());
      state.datasetsBySpot.set(spot.id, ds);
    }
    if (state.simPreset === "LIVE") return ds;

    const clonedHours = ds.hours.map((h) => ({ ...h }));
    if (state.simPreset === "PRIME_POMPANO") {
      clonedHours.forEach((h) => {
        h.waterTempF = 70.5;
        h.oceanWaveHeightFt = 2.1;
        h.waveHeightFt = spot.waterType === "IRL" ? 0.2 : 2.1;
        h.wavePeriodS = 11;
        h.windMph = 8;
        h.windDirDeg = 260; // Clean offshore WSW!
        h.tideStage = "Incoming";
        h.pressureTrend3hHpa = -1.8;
        h.rain48hIn = 0.0;
        h.ripAdvisory = null;
      });
      return { ...ds, sourceMode: "SIM", sourceLabel: "SIM · Prime Winter Pompano Run", hours: clonedHours };
    }

    if (state.simPreset === "BLOWOUT_NE") {
      clonedHours.forEach((h) => {
        h.waterTempF = 71.0;
        h.oceanWaveHeightFt = 6.0;
        h.waveHeightFt = spot.waterType === "IRL" ? 0.4 : 6.0;
        h.wavePeriodS = 6;
        h.windMph = 19;
        h.windDirDeg = 40; // Howling NE onshore blowout!
        h.rain48hIn = 1.4;
        h.ripAdvisory = "High Surf Advisory & Strong Rip Currents (Simulated NE Blowout)";
      });
      return { ...ds, sourceMode: "SIM", sourceLabel: "SIM · 6.0ft NE Surf Blowout", hours: clonedHours };
    }

    if (state.simPreset === "SANDBAR_BUG_TEST") {
      // Reproduces IMG_3614 + IMG_3616: missing swell sensor + 55 min before sunset!
      clonedHours.forEach((h) => {
        const fakeSunset = new Date(h.time.getFullYear(), h.time.getMonth(), h.time.getDate(), 19, 43, 0);
        const fakeSunrise = new Date(h.time.getFullYear(), h.time.getMonth(), h.time.getDate(), 6, 35, 0);
        h.waveHeightFt = spot.waterType === "IRL" ? 0.2 : null;
        h.oceanWaveHeightFt = null;
        h.waterTempF = 74.0;
        h.windMph = 7;
        h.windDirDeg = 90;
        h.sunrise = fakeSunrise;
        h.sunset = fakeSunset;
      });
      return { ...ds, sourceMode: "SIM", sourceLabel: "SIM · Sensor Outage + Pre-Sunset Check", hours: clonedHours };
    }

    return ds;
  }

  function getCurrentHourIndex(hours) {
    if (state.simPreset === "SANDBAR_BUG_TEST") {
      return Math.min(18, hours.length - 1); // 6:00-6:48 PM slot (55m before 7:43 PM sunset)
    }
    const now = Date.now();
    let bestIdx = 0;
    let bestDiff = Infinity;
    hours.forEach((h, i) => {
      const diff = Math.abs(h.time.getTime() - now);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestIdx = i;
      }
    });
    return bestIdx;
  }

  async function refreshSpotLive(spot) {
    state.loadingLive = true;
    renderHeader();
    try {
      const liveDs = await ENG.fetchLiveDataset(spot);
      state.datasetsBySpot.set(spot.id, liveDs);
      state.lastSyncAt = new Date();
      persistLiveCache();
    } catch (_) {
      // Offline / cached fallback already populated
    } finally {
      state.loadingLive = false;
      renderAll();
    }
  }

  const STATION_REPS = [
    "ocean_ave_melbeach",    // 8721649 SURF
    "bonsteel_park",         // 8722004 SURF
    "sebastian_north_jetty", // 8722004 INLET
    "melbeach_pier_irl",     // 8721843 IRL
    "honest_johns_irl",      // 8722029 IRL
    "long_point_irl"         // 8722004 IRL
  ];

  function propagateStationDataset(sourceSpot, ds) {
    DATA.SPOTS.forEach((other) => {
      if (
        other.id !== sourceSpot.id &&
        other.waterType === sourceSpot.waterType &&
        other.noaaStationId === sourceSpot.noaaStationId &&
        (!state.datasetsBySpot.has(other.id) || state.datasetsBySpot.get(other.id).sourceMode !== "LIVE")
      ) {
        state.datasetsBySpot.set(other.id, ds);
      }
    });
  }

  // Persist last live NOAA/Marine telemetry to localStorage so reopening the app
  // on weak beach cell signal renders your real last reading in <20 ms.
  function persistLiveCache() {
    try {
      const savedSpots = {};
      const keysToKeep = new Set([getActiveSpot().id, ...STATION_REPS]);
      for (const id of keysToKeep) {
        const ds = state.datasetsBySpot.get(id);
        if (ds && ds.sourceMode === "LIVE") {
          savedSpots[id] = ds;
        }
      }
      if (Object.keys(savedSpots).length === 0) return;
      localStorage.setItem(
        STORAGE_KEYS.liveCache,
        JSON.stringify({
          lastSyncAt: state.lastSyncAt ? state.lastSyncAt.toISOString() : new Date().toISOString(),
          spots: savedSpots
        })
      );
    } catch (_) {
      // Ignore quota errors in private browsing
    }
  }

  // Hydrate persisted live readings synchronously on startup before frame 0 render.
  function hydrateLiveCache() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.liveCache);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.spots) return;
      // Discard cache older than 12 hours so stale curves aren't shown
      const syncDate = new Date(parsed.lastSyncAt);
      if (Number.isNaN(syncDate.getTime()) || Date.now() - syncDate.getTime() > 12 * 3600000) return;
      state.lastSyncAt = syncDate;

      for (const [id, ds] of Object.entries(parsed.spots)) {
        const hydrated = {
          ...ds,
          hours: (ds.hours || []).map((h) => ({
            ...h,
            time: new Date(h.time),
            sunrise: new Date(h.sunrise),
            sunset: new Date(h.sunset)
          })),
          tideExtremes: (ds.tideExtremes || []).map((ex) => ({
            ...ex,
            time: new Date(ex.time)
          }))
        };
        state.datasetsBySpot.set(id, hydrated);
        const sp = DATA.SPOTS.find((x) => x.id === id);
        if (sp) propagateStationDataset(sp, hydrated);
      }
    } catch (_) {
      // Ignore malformed cache
    }
  }

  // Two-stage LTE-optimized live sync:
  // Stage 1: Fetch active spot immediately (~350 ms on LTE) and share ONLY with identical
  //          (noaaStationId + waterType) spots so tide heights NEVER jump across stations.
  // Stage 2: Quietly warm all remaining Space Coast NOAA/GFS-Wave station groups in background.
  async function warmRepresentativeStations() {
    if (state.loadingLive) return;
    state.loadingLive = true;
    renderHeader();
    const activeSpot = getActiveSpot();
    try {
      const primaryDs = await ENG.fetchLiveDataset(activeSpot);
      state.datasetsBySpot.set(activeSpot.id, primaryDs);
      propagateStationDataset(activeSpot, primaryDs);
      state.lastSyncAt = new Date();
      state.loadingLive = false;
      persistLiveCache();
      if (state.cameraActive) {
        renderHeader();
        renderSpeciesStrip();
      } else {
        renderAll();
      }

      // Stage 2: Non-blocking background sync for remaining unique NOAA station groups
      const bgIds = STATION_REPS.filter((id) => id !== activeSpot.id);
      await Promise.allSettled(
        bgIds.map(async (id) => {
          const sp = DATA.SPOTS.find((x) => x.id === id);
          if (!sp) return;
          const liveDs = await ENG.fetchLiveDataset(sp);
          state.datasetsBySpot.set(sp.id, liveDs);
          propagateStationDataset(sp, liveDs);
        })
      );
      persistLiveCache();
      if (state.tab === "spots") renderAll();
    } catch (_) {
      state.loadingLive = false;
      renderAll();
    }
  }

  // Haversine distance in statute miles for 1-tap iPhone GPS Nearest-Spot snapping
  function haversineMiles(lat1, lon1, lat2, lon2) {
    const toRad = (d) => (d * Math.PI) / 180;
    const R = 3958.8;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(a));
  }

  let toastTimer = null;
  function showGpsToast(msg) {
    const el = document.getElementById("gpsToast");
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 4500);
  }

  function snapToNearestSpotGps() {
    if (!("geolocation" in navigator)) {
      showGpsToast("⚠️ Geolocation is not supported in this browser.");
      return;
    }
    const btn = document.getElementById("gpsNearestBtn");
    if (btn) btn.textContent = "📡 Locating…";
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (btn) btn.textContent = "🎯 GPS";
        const { latitude, longitude } = pos.coords;
        let closest = DATA.SPOTS[0];
        let bestDist = Infinity;
        for (const sp of DATA.SPOTS) {
          const d = haversineMiles(latitude, longitude, sp.lat, sp.lon);
          if (d < bestDist) {
            bestDist = d;
            closest = sp;
          }
        }
        state.spotId = closest.id;
        saveState();
        showGpsToast(`📍 Snapped to ${closest.shortName} (${bestDist.toFixed(1)} mi from your GPS)`);
        renderAll();
        warmRepresentativeStations();
      },
      (err) => {
        if (btn) btn.textContent = "🎯 GPS";
        const msg = err.code === 1
          ? "⚠️ Location permission denied — enable Location for Safari in iOS Settings."
          : "⚠️ GPS fix timed out — select your spot manually.";
        showGpsToast(msg);
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 45000 }
    );
  }

  function snagBadgeClass(snag) {
    if (snag <= 3) return "badge-snag-low";
    if (snag <= 6) return "badge-snag-mod";
    return "badge-snag-high";
  }

  function waterBadgeClass(wt) {
    if (wt === "INLET") return "badge-inlet";
    if (wt === "IRL") return "badge-irl";
    return "badge-surf";
  }

  function scoreColor(score) {
    if (score >= 80) return "#10b981";
    if (score >= 65) return "#38bdf8";
    if (score >= 46) return "#f59e0b";
    return "#94a3b8";
  }

  // Render Top Header + Species Strip
  function renderHeader() {
    const spot = getActiveSpot();
    const ds = getEffectiveDataset(spot);

    document.getElementById("headerSpotName").textContent = `${spot.shortName} · ${spot.milesFromHome} mi`;
    const simBtn = document.getElementById("simModalBtn");
    simBtn.textContent = state.simPreset === "LIVE" ? "⚡ Lab" : "🧪 Sim";
    simBtn.classList.toggle("sim-active", state.simPreset !== "LIVE");

    const meta = document.getElementById("headerMetaStrip");
    const wtLabel = spot.waterType === "IRL" ? "IRL Lagoon" : (spot.waterType === "INLET" ? "Sebastian Inlet" : "Atlantic Surf");
    const syncStamp = state.lastSyncAt ? ENG.formatClock(state.lastSyncAt) : "Starting…";
    const syncText = state.loadingLive
      ? "↻ Syncing NOAA/Marine…"
      : (ds.sourceMode === "LIVE" ? `🟢 Live · ${syncStamp} ↻` : `${escapeHtml(ds.sourceLabel)} ↻`);

    meta.innerHTML = `
      <span class="badge ${waterBadgeClass(spot.waterType)}">${wtLabel}</span>
      <button type="button" class="badge ${snagBadgeClass(spot.snagRisk)}" style="border:none;cursor:pointer;" id="snagInfoBtn">
        Snag Risk ${spot.snagRisk}/10 ⓘ
      </button>
      <button type="button" class="telemetry-source" id="manualSyncBtn" title="Auto-updates every 10m & on phone wake. Tap to sync now." style="background:none;border:none;padding:2px 4px;cursor:pointer;font-weight:600;">
        ${syncText}
      </button>
    `;

    document.getElementById("snagInfoBtn").onclick = () => openSnagModal(spot);
    document.getElementById("manualSyncBtn").onclick = () => warmRepresentativeStations();
  }

  function renderSpeciesStrip() {
    const spot = getActiveSpot();
    const ds = getEffectiveDataset(spot);
    const nowIdx = getCurrentHourIndex(ds.hours);
    const snap = ds.hours[nowIdx];

    const strip = document.getElementById("speciesStrip");
    strip.innerHTML = DATA.SPECIES.map((sp) => {
      const res = ENG.scoreSpeciesAtSpot(sp, spot, snap, state.locker);
      const isActive = sp.id === state.speciesId;
      return `
        <button type="button" class="species-chip ${isActive ? "active" : ""}" data-species="${sp.id}">
          <span>${escapeHtml(sp.shortName)}</span>
          <span class="chip-score">${res.score}</span>
        </button>
      `;
    }).join("");

    strip.querySelectorAll(".species-chip").forEach((btn) => {
      btn.onclick = () => {
        state.speciesId = btn.dataset.species;
        saveState();
        renderAll();
      };
    });
  }

  // Render 24-hour SVG Bite Curve inside Hero Card
  function render24hCurveSvg(scored24, activeOffset) {
    const W = 460, H = 96, padX = 12, padY = 14;
    const pts = scored24.map((item, i) => {
      const x = padX + (i / (scored24.length - 1)) * (W - 2 * padX);
      const y = H - padY - (item.eval.score / 100) * (H - 2 * padY);
      return { x, y, item };
    });
    const pathD = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
    const areaD = `${pathD} L${pts[pts.length - 1].x.toFixed(1)},${H - 6} L${pts[0].x.toFixed(1)},${H - 6} Z`;
    const cur = pts[activeOffset] || pts[0];

    const ticks = [0, 6, 12, 18, 23].filter((i) => pts[i]).map((i) => `
      <text x="${pts[i].x.toFixed(1)}" y="${H - 1}" fill="#94a3b8" font-size="9.5" text-anchor="${i === 0 ? "start" : i === 23 ? "end" : "middle"}">
        ${ENG.formatHourShort(pts[i].item.snap.time)}
      </text>
    `).join("");

    return `
      <svg viewBox="0 0 ${W} ${H + 8}" class="curve-svg" aria-label="24-hour Bite Score Forecast">
        <defs>
          <linearGradient id="biteGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.42"/>
            <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.0"/>
          </linearGradient>
        </defs>
        <path d="${areaD}" fill="url(#biteGrad)"/>
        <path d="${pathD}" fill="none" stroke="#38bdf8" stroke-width="2.8" stroke-linecap="round"/>
        <circle cx="${cur.x.toFixed(1)}" cy="${cur.y.toFixed(1)}" r="5" fill="#fbbf24" stroke="#091929" stroke-width="2"/>
        ${ticks}
      </svg>
    `;
  }

  // Render NOAA Tide Curve SVG
  function renderTideCurveSvg(slice24, activeOffset, spot, extremes) {
    const W = 460, H = 86, padX = 12, padY = 16;
    const vals = slice24.map((s) => s.tideFt);
    const minV = Math.min(...vals) - 0.15;
    const maxV = Math.max(...vals) + 0.15;
    const span = Math.max(0.4, maxV - minV);

    const pts = slice24.map((s, i) => {
      const x = padX + (i / (slice24.length - 1)) * (W - 2 * padX);
      const y = H - padY - ((s.tideFt - minV) / span) * (H - 2 * padY);
      return { x, y, s };
    });
    const d = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
    const cur = pts[activeOffset] || pts[0];

    const hiloPills = (extremes || []).slice(0, 4).map((ex) => `
      <span class="badge" style="background:#f1f5f9;color:#0f172a;">
        ${ex.type === "H" ? "▲ High" : "▼ Low"} ${ENG.formatClock(ex.time)} (${ex.heightFt.toFixed(1)} ft)
      </span>
    `).join(" ");

    return `
      <svg viewBox="0 0 ${W} ${H}" class="curve-svg" aria-label="NOAA Tide Curve">
        <path d="${d}" fill="none" stroke="#0284c7" stroke-width="2.6" stroke-linecap="round"/>
        <circle cx="${cur.x.toFixed(1)}" cy="${cur.y.toFixed(1)}" r="5" fill="#0284c7" stroke="#ffffff" stroke-width="2"/>
        <text x="${cur.x > 340 ? cur.x - 8 : cur.x + 8}" y="${Math.max(14, cur.y - 7)}" fill="#0f172a" font-size="10.5" font-weight="700" text-anchor="${cur.x > 340 ? "end" : "start"}">
          Now: ${cur.s.tideFt.toFixed(1)} ft (${cur.s.tideStage})
        </text>
      </svg>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">${hiloPills}</div>
    `;
  }

  // TAB 1: CONDITIONS
  function renderConditionsTab(container) {
    const spot = getActiveSpot();
    const species = getActiveSpecies();
    const ds = getEffectiveDataset(spot);
    const nowIdx = getCurrentHourIndex(ds.hours);
    const snap = ds.hours[nowIdx];
    const nowEval = ENG.scoreSpeciesAtSpot(species, spot, snap, state.locker);

    const slice24 = ds.hours.slice(nowIdx, nowIdx + 24);
    const scored24 = slice24.map((h) => ({
      snap: h,
      eval: ENG.scoreSpeciesAtSpot(species, spot, h, state.locker)
    }));
    const windows = ENG.findBestWindows(scored24);
    const peakToday = windows[0] || { score: nowEval.score, label: "Right now" };

    // Pivot Banner when Atlantic Surf is blown out (Poor wind/chop or >=4.5 ft) -> suggest sheltered IRL!
    let pivotHtml = "";
    if (
      spot.waterType !== "IRL" &&
      ((snap.oceanWaveHeightFt != null && snap.oceanWaveHeightFt >= 4.5) ||
       (nowEval.surfQuality && nowEval.surfQuality.label === "Poor" && (snap.windMph || 0) >= 16))
    ) {
      pivotHtml = `
        <div class="safety-banner safety-CAUTION" style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
          <div>
            <strong>🌊 Surf Quality: Poor (${snap.windMph} mph ${ENG.degToCompass(snap.windDirDeg)} · ${snap.oceanWaveHeightFt != null ? snap.oceanWaveHeightFt.toFixed(1) + " ft" : "choppy"})</strong>
            <div>Ocean surf is rough &amp; drifting weeds. Pivot 2–14 min west to sheltered IRL waters!</div>
          </div>
          <button type="button" class="btn btn-accent" id="pivotToIrlBtn" style="white-space:nowrap;">Pivot to IRL</button>
        </div>
      `;
    }

    const safetyHtml = nowEval.safetyWarning ? `
      <div class="safety-banner safety-${nowEval.safetyWarning.level}">
        <strong>⚠️ ${escapeHtml(nowEval.safetyWarning.headline)}</strong>
        <div>${escapeHtml(nowEval.safetyWarning.advice)}</div>
      </div>
    ` : "";

    // SurfGuru-aligned Breaking Surf + Primary GFS-Wave/ECMWF Swell readout
    const swellVal = spot.waterType === "IRL"
      ? "Sheltered"
      : (snap.waveHeightFt == null ? "Sensor Offline" : ENG.formatSurfRange(snap.waveHeightFt, snap.wavePeriodS, spot));
    const swellSub = spot.waterType === "IRL"
      ? `Lagoon chop · Ocean swell ${snap.oceanWaveHeightFt != null ? snap.oceanWaveHeightFt.toFixed(1) + " ft" : "unverified"}`
      : (snap.waveHeightFt == null
          ? "Never coerced to 0.0 ft · Check wash"
          : `${snap.waveHeightFt.toFixed(1)} ft @ ${snap.wavePeriodS}s ${ENG.degToCompass(snap.waveDirDeg)} swell · GFS-Wave`);

    const dp = snap.pressureTrend3hHpa || 0;
    const dpArrow = dp <= -1.0 ? "↘ Falling" : (dp >= 1.0 ? "↗ Rising" : "→ Steady");

    // Build 7-day Species x Day Matrix
    const dayStarts = [];
    for (let d = 0; d < 7; d++) {
      const idx = d * 24;
      if (idx < ds.hours.length) dayStarts.push({ d, startIdx: idx, date: ds.hours[idx].time });
    }
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    const matrixHeader = dayStarts.map((dsItem, idx) => {
      const daySlice = ds.hours.slice(dsItem.startIdx, dsItem.startIdx + 24);
      const q = ENG.scoreDaySummary(species, spot, daySlice, state.locker).surfQualityLabel;
      const qColor = q === "Excellent" ? "#059669" : q === "Good" ? "#16a34a" : q === "Fair" ? "#d97706" : "#dc2626";
      return `<th><div>${idx === 0 ? "Today" : dayNames[dsItem.date.getDay()]}</div><div style="font-size:9.5px;font-weight:800;color:${qColor};">${q}</div></th>`;
    }).join("");

    const matrixRows = DATA.SPECIES.map((sp) => {
      const cells = dayStarts.map((dsItem) => {
        const daySlice = ds.hours.slice(dsItem.startIdx, dsItem.startIdx + 24);
        const dayVal = ENG.scoreDaySummary(sp, spot, daySlice, state.locker).score;
        const cls = dayVal >= 80 ? "cell-prime" : dayVal >= 65 ? "cell-good" : dayVal >= 46 ? "cell-fair" : "cell-slow";
        return `<td><span class="cell-pill ${cls}">${dayVal}</span></td>`;
      }).join("");
      return `<tr><td>${escapeHtml(sp.shortName)}</td>${cells}</tr>`;
    }).join("");

    container.innerHTML = `
      <div class="fwc-banner fwc-${species.fwc2026.status}" id="fwcDetailBtn" title="Tap for 2026 FWC Regulations">
        <div>
          <strong>FWC 2026 · ${escapeHtml(species.fwc2026.badge)}</strong>
          <div style="font-size:11px;opacity:0.9;">${escapeHtml(species.fwc2026.detail)}</div>
        </div>
        <span style="font-weight:800;">ⓘ</span>
      </div>

      ${safetyHtml}
      ${pivotHtml}

      <section class="hero-card">
        <div class="hero-top">
          <div>
            <div style="font-size:12px;color:#93c5fd;font-weight:700;letter-spacing:0.04em;">
              ${escapeHtml(species.name.toUpperCase())} · ${escapeHtml(spot.shortName.toUpperCase())}
            </div>
            <div class="score-big">${nowEval.score}</div>
            <span class="score-pill tone-${nowEval.ratingTone}">${nowEval.ratingLabel}</span>
          </div>
          <div class="hero-kpis">
            <span>PEAK 24H WINDOW</span>
            <strong>${peakToday.score} · ${escapeHtml(peakToday.label)}</strong>
            <span>BOTTOM &amp; SNAG RISK</span>
            <strong>${spot.snagRisk}/10 · ${escapeHtml(spot.substrateLabel.split(" ")[0])}</strong>
          </div>
        </div>
        <div class="curve-wrap">
          ${render24hCurveSvg(scored24, 0)}
        </div>
      </section>

      <section class="card">
        <h2 class="section-title">
          <span>Best 2-Hour Bite Windows (Next 24h)</span>
          <button type="button" class="btn btn-outline" id="jumpToTackleBtn" style="padding:4px 9px;font-size:11px;">View Tonight's Rig →</button>
        </h2>
        ${windows.map((w) => `
          <div class="window-row">
            <div class="window-time">${escapeHtml(w.label)}</div>
            <div class="window-bar-track">
              <div class="window-bar-fill" style="width:${w.score}%;background:${scoreColor(w.score)};"></div>
            </div>
            <div class="window-score">${w.score}</div>
          </div>
          <div style="font-size:11px;color:var(--muted);margin:-4px 0 8px 122px;">${escapeHtml(w.reason)}</div>
        `).join("")}
      </section>

      <section class="telemetry-grid">
        <div class="tile">
          <div class="tile-label">Wind &amp; Surf Quality</div>
          <div class="tile-val">${snap.windMph} mph ${ENG.degToCompass(snap.windDirDeg)}</div>
          <div class="tile-sub">Surf Quality: <strong>${escapeHtml(nowEval.surfQuality ? nowEval.surfQuality.label : "Good")}</strong> (${snap.windDirDeg >= 195 && snap.windDirDeg <= 305 ? "Offshore" : "Onshore/Cross"})</div>
        </div>
        <div class="tile">
          <div class="tile-label">Swell &amp; Period</div>
          <div class="tile-val">${escapeHtml(swellVal)}</div>
          <div class="tile-sub">${escapeHtml(swellSub)}</div>
        </div>
        <div class="tile">
          <div class="tile-label">Water &amp; Air</div>
          <div class="tile-val">${Math.round(snap.waterTempF)}°F water</div>
          <div class="tile-sub">${snap.airTempF}°F air · Target ${species.tempIdealMin}–${species.tempIdealMax}°F</div>
        </div>
        <div class="tile">
          <div class="tile-label">Barometer (3h Δ)</div>
          <div class="tile-val">${Math.round(snap.pressureHpa)} hPa</div>
          <div class="tile-sub">${dpArrow} (${dp >= 0 ? "+" : ""}${dp} hPa)</div>
        </div>
        <div class="tile">
          <div class="tile-label">Light &amp; Solar</div>
          <div class="tile-val">${escapeHtml(nowEval.lightEval.label)}</div>
          <div class="tile-sub">${escapeHtml(nowEval.lightEval.shortSub)}</div>
        </div>
        <div class="tile">
          <div class="tile-label">Moon &amp; Runoff</div>
          <div class="tile-val">${nowEval.moon.illumPct}% · ${escapeHtml(nowEval.moon.phaseName.split(" ")[1] || nowEval.moon.phaseName)}</div>
          <div class="tile-sub">48h Rain: ${snap.rain48hIn}" ${snap.rain48hIn >= 0.6 ? "(C-54 stain)" : "(Clean)"}</div>
        </div>
      </section>

      <div style="display:flex;flex-wrap:wrap;gap:7px;align-items:center;justify-content:space-between;background:#f0f9ff;border:1px solid #bae6fd;border-radius:12px;padding:9px 12px;margin-bottom:12px;font-size:12px;">
        <div style="color:#0c4a6e;">
          <strong>🌊 Model Parity:</strong> NOAA GFS-Wave + ECMWF (matches SurfGuru GRIB)
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <a href="${escapeHtml(spot.surfguruUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline" style="padding:4px 9px;font-size:11px;text-decoration:none;background:#fff;">
            📹 ${escapeHtml(spot.surfguruLabel)} ↗
          </a>
          <a href="https://www.ndbc.noaa.gov/station_page.php?station=${escapeHtml(spot.ndbcBuoyId || "41113")}" target="_blank" rel="noopener noreferrer" class="btn btn-outline" style="padding:4px 9px;font-size:11px;text-decoration:none;background:#fff;">
            📡 Buoy ${escapeHtml(spot.ndbcBuoyId || "41113")} ↗
          </a>
        </div>
      </div>

      <section class="card">
        <h2 class="section-title">
          <span>Tide Curve · ${escapeHtml(spot.noaaStationName)}</span>
          <span>NOAA #${spot.noaaStationId}</span>
        </h2>
        ${renderTideCurveSvg(slice24, 0, spot, ds.tideExtremes)}
      </section>

      <section class="card">
        <h2 class="section-title">What's Helping &amp; Hurting Right Now</h2>
        ${nowEval.factors.map((f) => {
          const sCls = f.status === "+" ? "sign-plus" : f.status === "-" ? "sign-neg" : "sign-eq";
          return `
            <div class="factor-item">
              <div class="factor-sign ${sCls}">${f.status}</div>
              <div>
                <div class="factor-title">${escapeHtml(f.title)}</div>
                <div class="factor-detail">${escapeHtml(f.detail)}</div>
              </div>
            </div>
          `;
        }).join("")}
      </section>

      <section class="card">
        <h2 class="section-title">
          <span>7-Day SurfGuru-Aligned Bite Grid (${escapeHtml(spot.shortName)})</span>
          <span>Daylight Rating</span>
        </h2>
        <div class="matrix-scroll">
          <table class="matrix-table">
            <thead><tr><th>Species</th>${matrixHeader}</tr></thead>
            <tbody>${matrixRows}</tbody>
          </table>
        </div>
      </section>
    `;

    const jumpBtn = document.getElementById("jumpToTackleBtn");
    if (jumpBtn) {
      jumpBtn.onclick = () => {
        state.tab = "tackle";
        state.tackleSubtab = "tonight";
        renderAll();
        window.scrollTo({ top: 0, behavior: "smooth" });
      };
    }

    const pivotBtn = document.getElementById("pivotToIrlBtn");
    if (pivotBtn) {
      pivotBtn.onclick = () => {
        state.spotId = "honest_johns_irl";
        state.speciesId = "redfish";
        saveState();
        renderAll();
      };
    }
  }

  // TAB 2: SPOTS LEADERBOARD ("WHERE SHOULD I CAST RIGHT NOW?")
  function renderSpotsTab(container) {
    const species = getActiveSpecies();
    const ranked = DATA.SPOTS.map((sp) => {
      const ds = getEffectiveDataset(sp);
      const snap = ds.hours[getCurrentHourIndex(ds.hours)];
      const ev = ENG.scoreSpeciesAtSpot(species, sp, snap, state.locker);
      return { spot: sp, snap, ev };
    })
      .filter((item) => {
        if (state.spotFilter !== "ALL" && item.spot.waterType !== state.spotFilter) return false;
        if (state.lowSnagOnly && item.spot.snagRisk > 4) return false;
        return true;
      })
      .sort((a, b) => b.ev.score - a.ev.score || a.spot.milesFromHome - b.spot.milesFromHome);

    // Interactive Space Coast Barrier Island Schematic SVG Map
    const mapPins = DATA.SPOTS.map((sp) => {
      // Project lat (27.85..28.11) -> y (205..24) and waterType/lon -> x
      const y = Math.round(205 - ((sp.lat - 27.85) / 0.26) * 180);
      const x = sp.waterType === "IRL" ? 155 : (sp.waterType === "INLET" ? 292 : 305);
      const active = sp.id === state.spotId;
      return `
        <g class="map-pin" data-spot="${sp.id}" style="cursor:pointer;">
          <circle cx="${x}" cy="${y}" r="${active ? 8 : 5.5}" fill="${active ? "#fbbf24" : (sp.snagRisk >= 7 ? "#f87171" : "#38bdf8")}" stroke="#091929" stroke-width="2"/>
          <text x="${sp.waterType === "IRL" ? x - 10 : x + 11}" y="${y + 4}" fill="${active ? "#fde047" : "#e2e8f0"}" font-size="10" font-weight="${active ? "800" : "600"}" text-anchor="${sp.waterType === "IRL" ? "end" : "start"}">
            ${escapeHtml(sp.shortName)}
          </text>
        </g>
      `;
    }).join("");

    container.innerHTML = `
      <section class="card" style="background:#0d2235;color:#fff;padding:13px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
          <strong style="font-size:13px;color:#7dd3fc;">MELBOURNE BEACH -> SEBASTIAN CORRIDOR</strong>
          <span style="font-size:11px;color:#cbd5e1;">Tap any pin to load</span>
        </div>
        <svg viewBox="0 0 460 225" style="width:100%;height:auto;border-radius:12px;background:#091929;">
          <!-- IRL Lagoon Channel -->
          <rect x="0" y="0" width="245" height="225" fill="#0f293a"/>
          <!-- Mainland Left -->
          <path d="M0 0 L68 0 L95 225 L0 225 Z" fill="#1e293b"/>
          <text x="16" y="115" fill="#64748b" font-size="10" font-weight="700">MELBOURNE / PALM BAY</text>
          <text x="148" y="20" fill="#38bdf8" font-size="10" font-weight="700" opacity="0.7" text-anchor="middle">INDIAN RIVER LAGOON</text>
          <!-- Barrier Island A1A Strip -->
          <path d="M242 0 L282 0 L302 184 L278 184 Z" fill="#334155"/>
          <!-- Sebastian Inlet Cut -->
          <rect x="274" y="184" width="35" height="12" fill="#0284c7"/>
          <path d="M282 196 L306 196 L312 225 L286 225 Z" fill="#334155"/>
          <text x="405" y="20" fill="#7dd3fc" font-size="10" font-weight="700" opacity="0.8" text-anchor="middle">ATLANTIC SURF</text>
          ${mapPins}
        </svg>
      </section>

      <div class="filter-bar">
        <button type="button" class="filter-pill ${state.spotFilter === "ALL" ? "active" : ""}" data-wf="ALL">All Waters (12)</button>
        <button type="button" class="filter-pill ${state.spotFilter === "SURF" ? "active" : ""}" data-wf="SURF">Atlantic Surf (7)</button>
        <button type="button" class="filter-pill ${state.spotFilter === "INLET" ? "active" : ""}" data-wf="INLET">Sebastian Inlet (2)</button>
        <button type="button" class="filter-pill ${state.spotFilter === "IRL" ? "active" : ""}" data-wf="IRL">Lagoon / IRL (3)</button>
        <button type="button" class="filter-pill ${state.lowSnagOnly ? "active" : ""}" id="toggleLowSnagBtn">Low Snag ≤4</button>
      </div>

      <div style="font-size:12px;color:var(--muted);margin-bottom:8px;">
        Ranked live right now for <strong>${escapeHtml(species.name)}</strong> (from Ocean Ave &amp; A1A):
      </div>

      ${ranked.map(({ spot, ev }, rankIdx) => {
        const bgCls = ev.score >= 80 ? "bg-prime" : ev.score >= 65 ? "bg-good" : ev.score >= 46 ? "bg-fair" : "bg-slow";
        const mapsUrl = `https://maps.google.com/?q=${spot.lat},${spot.lon}`;
        return `
          <article class="spot-card ${spot.id === state.spotId ? "selected-spot" : ""}">
            <div class="spot-card-head">
              <div>
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <span style="font-weight:800;color:var(--accent);font-size:12px;">#${rankIdx + 1}</span>
                  <strong style="font-size:15px;">${escapeHtml(spot.name)}</strong>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">
                  <span class="badge ${waterBadgeClass(spot.waterType)}">${spot.waterType}</span>
                  <span class="badge ${snagBadgeClass(spot.snagRisk)}">Snag ${spot.snagRisk}/10 · ${escapeHtml(spot.substrateLabel)}</span>
                  <span class="badge" style="background:#f1f5f9;color:#334155;">🚗 ${spot.milesFromHome} mi (${spot.driveMin}m)</span>
                </div>
              </div>
              <div class="spot-score-badge ${bgCls}">${ev.score}</div>
            </div>
            <p style="font-size:12.5px;color:var(--text);margin:9px 0 4px;">${escapeHtml(spot.accessNotes)}</p>
            <p style="font-size:12px;color:var(--muted);margin:0;"><strong>Snag Tip:</strong> ${escapeHtml(spot.snagTip)}</p>
            <div style="font-size:11.5px;color:var(--muted);margin-top:5px;">🅿️ ${escapeHtml(spot.parking)}</div>
            <div class="spot-actions">
              <button type="button" class="btn btn-primary load-spot-btn" data-spot="${spot.id}">
                ${spot.id === state.spotId ? "✓ Active Spot" : "Load Conditions & Rig"}
              </button>
              <a href="${escapeHtml(spot.surfguruUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline" style="text-decoration:none;">🌊 SurfGuru ↗</a>
              <a href="${mapsUrl}" target="_blank" rel="noopener" class="btn btn-outline" style="text-decoration:none;">Directions ↗</a>
            </div>
          </article>
        `;
      }).join("")}
    `;

    container.querySelectorAll("[data-wf]").forEach((b) => {
      b.onclick = () => { state.spotFilter = b.dataset.wf; renderAll(); };
    });
    const lowSnagBtn = document.getElementById("toggleLowSnagBtn");
    if (lowSnagBtn) {
      lowSnagBtn.onclick = () => { state.lowSnagOnly = !state.lowSnagOnly; renderAll(); };
    }
    container.querySelectorAll(".load-spot-btn, .map-pin").forEach((el) => {
      el.onclick = () => {
        state.spotId = el.dataset.spot;
        saveState();
        state.tab = "conditions";
        refreshSpotLive(getActiveSpot());
        renderAll();
        window.scrollTo({ top: 0, behavior: "smooth" });
      };
    });
  }

  // TAB 3: JOURNAL & SPACE COAST REGIONAL INTEL
  function renderJournalTab(container) {
    const allReports = [...state.userReports, ...DATA.INITIAL_REPORTS];

    // Compute personal catch insights if user has logged fish
    let insightsHtml = "";
    if (state.catches.length > 0) {
      const tideCounts = {};
      state.catches.forEach((c) => { tideCounts[c.tideStage] = (tideCounts[c.tideStage] || 0) + 1; });
      const topTide = Object.entries(tideCounts).sort((a, b) => b[1] - a[1])[0][0];
      const avgScore = Math.round(state.catches.reduce((s, c) => s + (c.biteScore || 60), 0) / state.catches.length);
      insightsHtml = `
        <div class="telemetry-grid" style="margin-bottom:12px;">
          <div class="tile">
            <div class="tile-label">Logged Catches</div>
            <div class="tile-val">${state.catches.length}</div>
            <div class="tile-sub">Stored privately on device</div>
          </div>
          <div class="tile">
            <div class="tile-label">Your Best Tide</div>
            <div class="tile-val">${escapeHtml(topTide)}</div>
            <div class="tile-sub">Avg Bite Score: ${avgScore}</div>
          </div>
        </div>
      `;
    }

    container.innerHTML = `
      <section class="card">
        <div class="section-title">
          <span>Your Melbourne Beach Catch Log (${state.catches.length})</span>
          <button type="button" class="btn btn-accent" id="journalLogBtn" style="padding:5px 10px;font-size:11.5px;">+ Log Fish</button>
        </div>
        ${insightsHtml}
        ${state.catches.length === 0 ? `
          <p style="font-size:13px;color:var(--muted);margin:6px 0;">
            No catches logged yet. Tap <strong>+ Log Catch</strong> to stamp any fish with exact Melbourne Beach tide, swell, water temp, barometer, rig, and bait.
          </p>
        ` : state.catches.map((c) => `
          <div style="border:1px solid var(--border);border-radius:12px;padding:11px;margin-bottom:8px;background:#f8fafc;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong>${escapeHtml(c.speciesName)} ${c.lengthIn ? `· ${c.lengthIn}"` : ""}</strong>
              <span class="badge ${c.released ? "badge-irl" : "badge-surf"}">${c.released ? "Released" : "Kept"}</span>
            </div>
            <div style="font-size:12px;color:var(--muted);margin-top:3px;">
              📍 ${escapeHtml(c.spotName)} · ${escapeHtml(c.timestampLabel)}
            </div>
            <div style="font-size:12px;margin-top:5px;">
              🪝 ${escapeHtml(c.rigName)} · 🦐 ${escapeHtml(c.baitName)}
            </div>
            <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px;">
              <span class="badge" style="background:#e2e8f0;">Bite ${c.biteScore}</span>
              <span class="badge" style="background:#e2e8f0;">${c.waterTempF}°F</span>
              <span class="badge" style="background:#e2e8f0;">${escapeHtml(c.tideStage)}</span>
              <span class="badge" style="background:#e2e8f0;">${escapeHtml(c.windLabel)}</span>
            </div>
          </div>
        `).join("")}
      </section>

      <section class="card">
        <div class="section-title">
          <span>Space Coast Bite Reports &amp; Scouting</span>
          <button type="button" class="btn btn-outline" id="addScoutNoteBtn" style="padding:4px 9px;font-size:11px;">+ Add Beach Note</button>
        </div>
        ${allReports.map((r) => `
          <div style="padding:11px 0;border-bottom:1px solid #eef2f6;">
            <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--muted);font-weight:700;">
              <span>${escapeHtml(r.source)}</span>
              <span>${escapeHtml(r.date)}</span>
            </div>
            <div style="font-size:14px;font-weight:800;margin:3px 0;">${escapeHtml(r.headline)}</div>
            <div style="margin-bottom:5px;">
              <span class="badge badge-surf">Water: ${escapeHtml(r.waterClarity)}</span>
            </div>
            <p style="font-size:12.5px;color:var(--text);margin:0;">${escapeHtml(r.body)}</p>
          </div>
        `).join("")}
      </section>
    `;

    document.getElementById("journalLogBtn").onclick = openCatchModal;
    document.getElementById("addScoutNoteBtn").onclick = openAddReportModal;
  }

  // TAB 4: INTERACTIVE TACKLE, HOOKS, BAITS & MY LOCKER (ZERO DEAD BUTTONS!)
  function renderTackleTab(container) {
    const spot = getActiveSpot();
    const species = getActiveSpecies();
    const ds = getEffectiveDataset(spot);
    const snap = ds.hours[getCurrentHourIndex(ds.hours)];
    const rec = ENG.recommendTackle(species, spot, snap, state.locker, DATA, {
      waterColorOverride: state.waterColorOverride,
      lastScanResult: state.lastScanResult
    });
    const wcInfo = rec.waterColor;
    const wc = wcInfo.profile;

    let bodyHtml = "";

    if (state.tackleSubtab === "tonight") {
      const is2Drop = rec.rig.id === "pompano_2drop";
      const isCork = rec.rig.id === "irl_popping_cork";
      const isSlideSingle = rec.rig.id === "fish_finder_surf" || rec.rig.id === "inlet_carolina_flounder" || rec.rig.id === "wire_bluefish_surf";

      const row1Title = is2Drop
        ? "UPPER DROPPER FLOAT + BEAD"
        : (isCork
            ? "CLACKER POPPING CORK + BEAD"
            : (isSlideSingle ? "SLIDE / SWIVEL BUMPER BEAD + BAIT-LIFT FLOAT" : "OPTIONAL RIG FLOAT + BUMPER BEAD"));

      bodyHtml = `
        <section class="rig-hero">
          <div style="font-size:11px;font-weight:800;color:#7dd3fc;letter-spacing:0.06em;">
            MATCHED TO ${escapeHtml(species.shortName.toUpperCase())} AT ${escapeHtml(spot.shortName.toUpperCase())}
          </div>
          <h2 style="margin:5px 0 4px;font-size:20px;">${escapeHtml(rec.rig.name)}</h2>
          <div style="font-size:12.5px;color:#cbd5e1;">${escapeHtml(rec.rig.snagRating)}</div>

          ${rec.rigSwapReason ? `
            <div style="margin-top:9px;background:rgba(245,158,11,0.2);border:1px solid rgba(251,191,36,0.45);border-radius:10px;padding:8px 10px;font-size:12px;color:#fde68a;">
              <strong>🪨 Smart Snag Protection:</strong> ${escapeHtml(rec.rigSwapReason)}
            </div>
          ` : ""}

          <div style="margin-top:10px;cursor:pointer;" data-open-rig="${rec.rig.id}" title="Tap for step-by-step tying instructions">
            ${SVG.renderDiagram(rec.rig.svgType)}
          </div>

          <div style="margin-top:6px;font-size:11.5px;color:#93c5fd;font-weight:700;">
            TAP ANY CHIP FOR INTERACTIVE DIAGRAM &amp; SPECS:
          </div>
          <div class="interactive-chip-row">
            <button type="button" class="tackle-chip" data-open-rig="${rec.rig.id}">
              📐 Tying Steps ›
            </button>
            <button type="button" class="tackle-chip" id="floatColorHeroChip">
              🎨 Water-Color Match ›
            </button>
            ${rec.hooks.map((h) => `
              <button type="button" class="tackle-chip" data-open-hook="${h.id}">
                🪝 ${escapeHtml(h.sizeLabel)} ›
              </button>
            `).join("")}
            <button type="button" class="tackle-chip" id="sinkerExplainChip">
              ⚓ ${escapeHtml(rec.weightLabel)} ›
            </button>
            <button type="button" class="tackle-chip" data-open-knot="${rec.rig.knotIds[0]}">
              🪢 ${escapeHtml(rec.leaderLabel)} ›
            </button>
          </div>

          ${rec.missingLockerIds.length > 0 ? `
            <div style="margin-top:10px;font-size:11.5px;color:#fca5a5;">
              ⚠️ Unchecked in My Locker: ${rec.missingLockerIds.map((id) => {
                const item = DATA.LOCKER_ITEMS.find((x) => x.id === id);
                return item ? escapeHtml(item.name) : id;
              }).join(", ")}
            </div>
          ` : `
            <div style="margin-top:10px;font-size:11.5px;color:#86efac;">
              ✓ Ready to rig — all required gear is checked in your Locker!
            </div>
          `}
        </section>

        <section class="card">
          <div class="section-title" style="margin-bottom:7px;">
            <span>🎨 ${is2Drop ? "Float, Bead & Scent Color" : "Lure, Float & Bead Color"} by Water</span>
            <span class="badge badge-surf">${escapeHtml(wcInfo.sourceBadge)}</span>
          </div>

          <div class="filter-bar" style="margin-bottom:10px;">
            <button type="button" class="filter-pill ${state.waterColorOverride === "AUTO" ? "active" : ""}" data-wc="AUTO">⚡ Auto</button>
            ${Object.values(DATA.WATER_COLORS).map((p) => `
              <button type="button" class="filter-pill ${state.waterColorOverride === p.id || (state.waterColorOverride === "AUTO" && wc.id === p.id) ? "active" : ""}" data-wc="${p.id}">
                ${escapeHtml(p.shortLabel)}
              </button>
            `).join("")}
          </div>

          <div style="display:flex;align-items:center;gap:8px;margin-bottom:9px;padding:7px 10px;border-radius:10px;background:#0d2235;color:#e0f2fe;font-size:12px;">
            <span style="width:16px;height:16px;border-radius:50%;background:${wc.waterSwatch};border:2px solid #fff;flex-shrink:0;"></span>
            <div>
              <strong>${escapeHtml(wc.title)}</strong>
              <span style="color:#93c5fd;"> · ${escapeHtml(wc.visRange)}</span>
            </div>
          </div>

          <div class="color-rig-row" id="openFloatColorModalRow">
            <div>
              <div style="font-size:11px;font-weight:800;color:var(--muted);">${row1Title}</div>
              <div style="font-weight:800;font-size:13.5px;">${escapeHtml(wc.topFloat.name)}</div>
              <div style="font-size:12px;color:var(--muted);">+ ${escapeHtml(wc.topBead.name)} · ${escapeHtml(wc.topFloat.shape)}</div>
              <div class="amz-link-row">
                <a href="${escapeHtml(wc.topFloat.amazonUrl)}" target="_blank" rel="noopener noreferrer" class="amz-pill stop-prop">🛒 ${escapeHtml(wc.topFloat.amazonLabel)} ↗</a>
                <a href="${escapeHtml(wc.topBead.amazonUrl)}" target="_blank" rel="noopener noreferrer" class="amz-pill stop-prop">🛒 ${escapeHtml(wc.topBead.amazonLabel)} ↗</a>
              </div>
            </div>
            <div class="swatch-hardware">
              <span class="bead-dot" style="background:${wc.topBead.hex};" title="Bead"></span>
              <span class="float-pill" style="background:linear-gradient(90deg, ${wc.topFloat.hex} 55%, ${wc.topFloat.hex2} 100%);" title="Float"></span>
              <span class="row-chevron">›</span>
            </div>
          </div>

          ${is2Drop ? `
            <div class="color-rig-row" id="openFloatColorModalRow2">
              <div>
                <div style="font-size:11px;font-weight:800;color:var(--muted);">LOWER DROPPER FLOAT + BEAD</div>
                <div style="font-weight:800;font-size:13.5px;">${escapeHtml(wc.bottomFloat.name)}</div>
                <div style="font-size:12px;color:var(--muted);">+ ${escapeHtml(wc.bottomBead.name)} · ${escapeHtml(wc.bottomFloat.shape)}</div>
                <div class="amz-link-row">
                  <a href="${escapeHtml(wc.bottomFloat.amazonUrl)}" target="_blank" rel="noopener noreferrer" class="amz-pill stop-prop">🛒 ${escapeHtml(wc.bottomFloat.amazonLabel)} ↗</a>
                  <a href="${escapeHtml(wc.bottomBead.amazonUrl)}" target="_blank" rel="noopener noreferrer" class="amz-pill stop-prop">🛒 ${escapeHtml(wc.bottomBead.amazonLabel)} ↗</a>
                </div>
              </div>
              <div class="swatch-hardware">
                <span class="bead-dot" style="background:${wc.bottomBead.hex};" title="Bottom Bead"></span>
                <span class="float-pill" style="background:linear-gradient(90deg, ${wc.bottomFloat.hex} 55%, ${wc.bottomFloat.hex2} 100%);" title="Bottom Float"></span>
                <span class="row-chevron">›</span>
              </div>
            </div>
          ` : ""}

          <div style="background:#f8fafc;border:1px solid var(--border);border-radius:11px;padding:10px 11px;font-size:12px;margin-top:6px;">
            <div><strong>🪝 Primary Jig / Lure Color:</strong> ${escapeHtml(wc.jigLureMatch)}</div>
            <div style="margin-top:4px;"><strong>🍬 FishGum Match:</strong> ${escapeHtml(wc.fishGumMatch)}</div>
            <div style="margin-top:4px;"><strong>🎗️ Fishbites Match:</strong> ${escapeHtml(wc.fishbitesMatch)}</div>
            <div class="amz-link-row" style="margin-top:8px;">
              <a href="${escapeHtml(wc.jigAmazonUrl)}" target="_blank" rel="noopener noreferrer" class="amz-pill">🛒 ${escapeHtml(wc.jigAmazonLabel)} ↗</a>
              <a href="${escapeHtml(wc.fishGumAmazonUrl)}" target="_blank" rel="noopener noreferrer" class="amz-pill">🛒 FishGum ↗</a>
              <a href="${escapeHtml(wc.fishbitesAmazonUrl)}" target="_blank" rel="noopener noreferrer" class="amz-pill">🛒 Fishbites ↗</a>
            </div>
            <div style="margin-top:7px;color:var(--muted);">${escapeHtml(wc.whyOptics)}</div>
          </div>
        </section>

        <section class="card">
          <h3 class="section-title">
            <span>Best Baits Right Now (Tap to View Hook Placement)</span>
          </h3>
          ${rec.baits.map((b, idx) => `
            <div class="clickable-row" data-open-bait="${b.id}">
              <div>
                <div style="font-weight:800;font-size:14px;">${idx + 1}. ${escapeHtml(b.name)}</div>
                <div style="font-size:12px;color:var(--muted);">${escapeHtml(b.tag)}</div>
              </div>
              <span class="row-chevron">How to Hook ›</span>
            </div>
          `).join("")}
        </section>

        <section class="card">
          <h3 class="section-title">Essential Knots for This Setup</h3>
          ${rec.rig.knotIds.map((kid) => {
            const k = DATA.KNOTS[kid];
            return `
              <div class="clickable-row" data-open-knot="${k.id}">
                <div>
                  <div style="font-weight:800;font-size:13.5px;">🪢 ${escapeHtml(k.name)}</div>
                  <div style="font-size:12px;color:var(--muted);">${escapeHtml(k.strength)}</div>
                </div>
                <span class="row-chevron">Steps ›</span>
              </div>
            `;
          }).join("")}
        </section>
      `;
    } else if (state.tackleSubtab === "library") {
      bodyHtml = `
        <section class="card">
          <h3 class="section-title">All Interactive Bait Rigging Guides</h3>
          ${Object.values(DATA.BAITS).map((b) => `
            <div class="clickable-row" data-open-bait="${b.id}">
              <div>
                <div style="font-weight:800;font-size:14px;">${escapeHtml(b.name)}</div>
                <div style="font-size:12px;color:var(--muted);">${escapeHtml(b.tag)}</div>
              </div>
              <span class="row-chevron">SVG Guide ›</span>
            </div>
          `).join("")}
        </section>

        <section class="card">
          <h3 class="section-title">Space Coast Rigs &amp; Coquina Setups</h3>
          ${Object.values(DATA.RIGS).map((r) => `
            <div class="clickable-row" data-open-rig="${r.id}">
              <div>
                <div style="font-weight:800;font-size:14px;">${escapeHtml(r.name)}</div>
                <div style="font-size:12px;color:var(--muted);">${escapeHtml(r.bestFor)}</div>
              </div>
              <span class="row-chevron">Diagram ›</span>
            </div>
          `).join("")}
        </section>

        <section class="card">
          <h3 class="section-title">Hook Size &amp; Wire Selector</h3>
          ${Object.values(DATA.HOOKS).map((h) => `
            <div class="clickable-row" data-open-hook="${h.id}">
              <div>
                <div style="font-weight:800;font-size:14px;">${escapeHtml(h.name)}</div>
                <div style="font-size:12px;color:var(--muted);">${escapeHtml(h.wire)}</div>
              </div>
              <span class="row-chevron">Inspect ›</span>
            </div>
          `).join("")}
        </section>
      `;
    } else {
      // MY LOCKER
      const groups = [...new Set(DATA.LOCKER_ITEMS.map((i) => i.group))];
      bodyHtml = groups.map((grp) => `
        <section class="card">
          <h3 class="section-title">${escapeHtml(grp)}</h3>
          ${DATA.LOCKER_ITEMS.filter((i) => i.group === grp).map((item) => `
            <label class="locker-item">
              <input type="checkbox" data-locker-id="${item.id}" ${state.locker.has(item.id) ? "checked" : ""} />
              <div>
                <div style="font-weight:700;font-size:13.5px;">${escapeHtml(item.name)}</div>
                <div style="font-size:12px;color:var(--muted);">${escapeHtml(item.sub)}</div>
              </div>
            </label>
          `).join("")}
        </section>
      `).join("");
    }

    container.innerHTML = `
      <div class="subtab-bar">
        <button type="button" class="subtab-btn ${state.tackleSubtab === "tonight" ? "active" : ""}" data-st="tonight">Tonight's Rig</button>
        <button type="button" class="subtab-btn ${state.tackleSubtab === "library" ? "active" : ""}" data-st="library">Baits &amp; Rigs</button>
        <button type="button" class="subtab-btn ${state.tackleSubtab === "locker" ? "active" : ""}" data-st="locker">My Locker (${state.locker.size})</button>
      </div>
      ${bodyHtml}
    `;

    container.querySelectorAll("[data-st]").forEach((b) => {
      b.onclick = () => { state.tackleSubtab = b.dataset.st; renderAll(); };
    });
    container.querySelectorAll("[data-open-bait]").forEach((el) => {
      el.onclick = () => openBaitModal(DATA.BAITS[el.dataset.openBait]);
    });
    container.querySelectorAll("[data-open-hook]").forEach((el) => {
      el.onclick = () => openHookModal(DATA.HOOKS[el.dataset.openHook]);
    });
    container.querySelectorAll("[data-open-rig]").forEach((el) => {
      el.onclick = () => openRigModal(DATA.RIGS[el.dataset.openRig], rec);
    });
    container.querySelectorAll("[data-open-knot]").forEach((el) => {
      el.onclick = () => openKnotModal(DATA.KNOTS[el.dataset.openKnot]);
    });
    const sinkerChip = document.getElementById("sinkerExplainChip");
    if (sinkerChip) {
      sinkerChip.onclick = () => openSinkerModal(rec, spot, snap);
    }
    container.querySelectorAll("[data-wc]").forEach((btn) => {
      btn.onclick = () => {
        state.waterColorOverride = btn.dataset.wc;
        renderAll();
      };
    });
    ["floatColorHeroChip", "openFloatColorModalRow", "openFloatColorModalRow2"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.onclick = () => openFloatColorModal(wc, wcInfo, rec.rig);
    });
    container.querySelectorAll(".stop-prop").forEach((a) => {
      a.onclick = (ev) => ev.stopPropagation();
    });
    container.querySelectorAll("[data-locker-id]").forEach((cb) => {
      cb.onchange = () => {
        if (cb.checked) state.locker.add(cb.dataset.lockerId);
        else state.locker.delete(cb.dataset.lockerId);
        saveState();
        renderAll();
      };
    });
  }

  // ==========================================================================
  // SLIDE-UP TECHNICAL DRAWERS & MODALS
  // ==========================================================================
  function openModalHtml(html) {
    const backdrop = document.getElementById("modalBackdrop");
    const sheet = document.getElementById("modalSheet");
    sheet.innerHTML = html;
    backdrop.classList.add("open");
    const closeBtn = sheet.querySelector(".modal-close");
    if (closeBtn) closeBtn.onclick = closeModal;
  }

  function closeModal() {
    document.getElementById("modalBackdrop").classList.remove("open");
  }

  function openBaitModal(bait) {
    if (!bait) return;
    openModalHtml(`
      <div class="modal-header">
        <div>
          <div style="font-size:11px;font-weight:800;color:var(--accent);">BAIT RIGGING &amp; HOOK PLACEMENT</div>
          <h3 style="margin:2px 0 0;font-size:18px;">${escapeHtml(bait.name)}</h3>
        </div>
        <button type="button" class="modal-close" aria-label="Close">✕</button>
      </div>
      ${SVG.renderDiagram(bait.svgType)}
      <div style="background:#f0f9ff;border:1px solid #bae6fd;border-radius:11px;padding:10px 12px;font-size:12.5px;margin-bottom:10px;">
        <strong>📍 Where to Get Around Melbourne Beach:</strong><br/>${escapeHtml(bait.whereToGet)}
      </div>
      <strong style="font-size:13px;">Step-by-Step Hook Placement:</strong>
      <ol class="step-list">
        ${bait.riggingSteps.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}
      </ol>
      <div style="background:#ecfdf5;border:1px solid #a7f3d0;border-radius:11px;padding:10px 12px;font-size:12.5px;color:#065f46;">
        <strong>💡 Local Pro Tip:</strong> ${escapeHtml(bait.proTip)}
      </div>
    `);
  }

  function openHookModal(hook) {
    if (!hook) return;
    openModalHtml(`
      <div class="modal-header">
        <div>
          <div style="font-size:11px;font-weight:800;color:var(--accent);">HOOK SPEC &amp; HOOKSET TECHNIQUE</div>
          <h3 style="margin:2px 0 0;font-size:18px;">${escapeHtml(hook.name)}</h3>
        </div>
        <button type="button" class="modal-close" aria-label="Close">✕</button>
      </div>
      ${SVG.renderDiagram(hook.svgType)}
      <p style="font-size:13px;margin:4px 0 10px;"><strong>Wire &amp; Bend:</strong> ${escapeHtml(hook.wire)} (Gap ~${hook.gapMm} mm)</p>
      <p style="font-size:13px;margin:0 0 10px;"><strong>Why This Hook Works Here:</strong> ${escapeHtml(hook.whyUse)}</p>
      <div style="background:#ecfdf5;border:1px solid #a7f3d0;border-radius:11px;padding:10px 12px;font-size:12.5px;color:#065f46;margin-bottom:9px;">
        <strong>✅ Hookset Rule:</strong> ${escapeHtml(hook.hookupTip)}
      </div>
      <div style="background:#fef2f2;border:1px solid #fecaca;border-radius:11px;padding:10px 12px;font-size:12.5px;color:#991b1b;">
        <strong>🚫 Common Mistake:</strong> ${escapeHtml(hook.avoidMistake)}
      </div>
    `);
  }

  function openRigModal(rig, rec) {
    if (!rig) return;
    openModalHtml(`
      <div class="modal-header">
        <div>
          <div style="font-size:11px;font-weight:800;color:var(--accent);">TERMINAL RIG SCHEMATIC</div>
          <h3 style="margin:2px 0 0;font-size:18px;">${escapeHtml(rig.name)}</h3>
        </div>
        <button type="button" class="modal-close" aria-label="Close">✕</button>
      </div>
      ${SVG.renderDiagram(rig.svgType)}
      <p style="font-size:12.5px;color:var(--muted);margin:0 0 8px;"><strong>Leader Spec:</strong> ${escapeHtml(rig.leaderSpec)}</p>
      <p style="font-size:12.5px;color:var(--muted);margin:0 0 10px;"><strong>Snag Profile:</strong> ${escapeHtml(rig.snagRating)}</p>
      <strong style="font-size:13px;">How to Tie &amp; Fish It:</strong>
      <ol class="step-list">
        ${rig.tieSteps.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}
      </ol>
      ${rec ? `<div style="background:#f8fafc;border:1px solid var(--border);border-radius:11px;padding:10px 12px;font-size:12.5px;">
        <strong>Matched Weight Right Now:</strong> ${escapeHtml(rec.weightLabel)} — ${escapeHtml(rec.weightNote)}
      </div>` : ""}
    `);
  }

  function openKnotModal(knot) {
    if (!knot) return;
    openModalHtml(`
      <div class="modal-header">
        <div>
          <div style="font-size:11px;font-weight:800;color:var(--accent);">STEP-BY-STEP KNOT GUIDE</div>
          <h3 style="margin:2px 0 0;font-size:18px;">🪢 ${escapeHtml(knot.name)}</h3>
        </div>
        <button type="button" class="modal-close" aria-label="Close">✕</button>
      </div>
      <div style="background:#f0f9ff;border:1px solid #bae6fd;border-radius:11px;padding:9px 12px;font-size:12.5px;margin-bottom:10px;">
        <strong>Strength &amp; Role:</strong> ${escapeHtml(knot.strength)}
      </div>
      <ol class="step-list">
        ${knot.steps.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}
      </ol>
    `);
  }

  function openFloatColorModal(wc, wcInfo, rig) {
    if (!wc) return;
    openModalHtml(`
      <div class="modal-header">
        <div>
          <div style="font-size:11px;font-weight:800;color:var(--accent);">UNDERWATER OPTICS · ${escapeHtml(wcInfo.sourceBadge.toUpperCase())}</div>
          <h3 style="margin:2px 0 0;font-size:18px;">🎨 ${escapeHtml(wc.title)}</h3>
        </div>
        <button type="button" class="modal-close" aria-label="Close">✕</button>
      </div>
      ${SVG.renderFloatBeadColorSvg(wc, rig)}
      <div style="background:#f0f9ff;border:1px solid #bae6fd;border-radius:11px;padding:10px 12px;font-size:12.5px;margin-bottom:10px;">
        <strong>🔬 Why These Colors Win in ${escapeHtml(wc.shortLabel)} Water:</strong><br/>
        ${escapeHtml(wc.whyOptics)}
      </div>
      <div style="background:#ecfdf5;border:1px solid #a7f3d0;border-radius:11px;padding:10px 12px;font-size:12.5px;color:#065f46;margin-bottom:10px;">
        <strong>💡 Float Shape &amp; Rigging Tip:</strong><br/>
        ${escapeHtml(wc.floatShapeTip)}
      </div>
      <div style="background:#f8fafc;border:1px solid var(--border);border-radius:11px;padding:10px 12px;font-size:12.5px;margin-bottom:10px;">
        <div><strong>🍬 FishGum Match:</strong> ${escapeHtml(wc.fishGumMatch)}</div>
        <div style="margin-top:5px;"><strong>🎗️ Fishbites Match:</strong> ${escapeHtml(wc.fishbitesMatch)}</div>
        <div style="margin-top:5px;"><strong>🪝 Jig / Soft-Plastic Match:</strong> ${escapeHtml(wc.jigLureMatch)}</div>
      </div>
      <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:11px;padding:10px 12px;font-size:12px;">
        <strong style="color:#92400e;">🛒 Color-Specific Amazon Links:</strong>
        <div class="amz-link-row" style="margin-top:7px;">
          <a href="${escapeHtml(wc.topFloat.amazonUrl)}" target="_blank" rel="noopener noreferrer" class="amz-pill">🛒 ${escapeHtml(wc.topFloat.amazonLabel)} ↗</a>
          <a href="${escapeHtml(wc.topBead.amazonUrl)}" target="_blank" rel="noopener noreferrer" class="amz-pill">🛒 ${escapeHtml(wc.topBead.amazonLabel)} ↗</a>
          <a href="${escapeHtml(wc.bottomFloat.amazonUrl)}" target="_blank" rel="noopener noreferrer" class="amz-pill">🛒 ${escapeHtml(wc.bottomFloat.amazonLabel)} ↗</a>
          <a href="${escapeHtml(wc.bottomBead.amazonUrl)}" target="_blank" rel="noopener noreferrer" class="amz-pill">🛒 ${escapeHtml(wc.bottomBead.amazonLabel)} ↗</a>
          <a href="${escapeHtml(wc.jigAmazonUrl)}" target="_blank" rel="noopener noreferrer" class="amz-pill">🛒 ${escapeHtml(wc.jigAmazonLabel)} ↗</a>
          <a href="${escapeHtml(wc.fishGumAmazonUrl)}" target="_blank" rel="noopener noreferrer" class="amz-pill">🛒 FishGum ↗</a>
          <a href="${escapeHtml(wc.fishbitesAmazonUrl)}" target="_blank" rel="noopener noreferrer" class="amz-pill">🛒 Fishbites ↗</a>
        </div>
      </div>
    `);
  }

  function openSinkerModal(rec, spot, snap) {
    openModalHtml(`
      <div class="modal-header">
        <div>
          <div style="font-size:11px;font-weight:800;color:var(--accent);">LIVE SINKER &amp; CURRENT CALCULATOR</div>
          <h3 style="margin:2px 0 0;font-size:18px;">⚓ ${escapeHtml(rec.weightLabel)}</h3>
        </div>
        <button type="button" class="modal-close" aria-label="Close">✕</button>
      </div>
      <p style="font-size:13.5px;">${escapeHtml(rec.weightNote)}</p>
      <div class="card" style="background:#f8fafc;margin-bottom:0;">
        <div style="font-size:12.5px;margin-bottom:6px;"><strong>Melbourne Beach Lead Chart:</strong></div>
        <ul class="step-list" style="margin-bottom:0;">
          <li><strong>&lt; 1.5 ft clean surf:</strong> 1–2 oz Pyramid or Beach Bomb (stealth splash).</li>
          <li><strong>1.5 – 2.8 ft surf:</strong> 2–3 oz Pyramid holds the 8–10 ft inside trough.</li>
          <li><strong>3.0 – 4.3 ft or NNE sweep:</strong> 3–4 oz <strong>Sputnik Spider Sinker</strong> (wire legs lock sand; pops free on firm tug).</li>
          <li><strong>Coquina reefs (${escapeHtml(spot.shortName)} = ${spot.snagRisk}/10):</strong> Ditch bottom lead for a 3/8 oz Goofy Jig or popping cork when Snag Risk ≥ 6!</li>
          <li><strong>Missing buoy telemetry:</strong> Currently <code>${snap.waveHeightFt == null ? "OFFLINE" : snap.waveHeightFt + " ft"}</code> — TroughLine never fakes <code>0.0 ft</code> when a buoy drops offline.</li>
        </ul>
      </div>
    `);
  }

  function openSnagModal(spot) {
    openModalHtml(`
      <div class="modal-header">
        <div>
          <div style="font-size:11px;font-weight:800;color:var(--accent);">BOTTOM SUBSTRATE &amp; SNAG PROFILE</div>
          <h3 style="margin:2px 0 0;font-size:18px;">${escapeHtml(spot.name)}</h3>
        </div>
        <button type="button" class="modal-close" aria-label="Close">✕</button>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
        <span class="badge ${snagBadgeClass(spot.snagRisk)}">Snag Risk: ${spot.snagRisk} / 10</span>
        <span class="badge badge-surf">${escapeHtml(spot.substrateLabel)}</span>
      </div>
      <p style="font-size:13.5px;">${escapeHtml(spot.snagSummary)}</p>
      <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:11px;padding:10px 12px;font-size:12.5px;color:#92400e;">
        <strong>How to Fish It Cleanly:</strong> ${escapeHtml(spot.snagTip)}
      </div>
    `);
  }

  // Quick Spot Switcher Sheet
  function openSpotPickerModal() {
    const species = getActiveSpecies();
    openModalHtml(`
      <div class="modal-header">
        <div>
          <div style="font-size:11px;font-weight:800;color:var(--accent);">SWITCH MELBOURNE BEACH / SPACE COAST SPOT</div>
          <h3 style="margin:2px 0 0;font-size:18px;">Select Location (${escapeHtml(species.shortName)} Scores)</h3>
        </div>
        <button type="button" class="modal-close" aria-label="Close">✕</button>
      </div>
      ${DATA.SPOTS.map((sp) => {
        const ds = getEffectiveDataset(sp);
        const snap = ds.hours[getCurrentHourIndex(ds.hours)];
        const sc = ENG.scoreSpeciesAtSpot(species, sp, snap, state.locker).score;
        return `
          <div class="clickable-row pick-spot-row" data-spot="${sp.id}">
            <div>
              <div style="font-weight:800;font-size:13.5px;">${escapeHtml(sp.name)}</div>
              <div style="font-size:11.5px;color:var(--muted);">
                ${sp.waterType} · ${sp.milesFromHome} mi · Snag ${sp.snagRisk}/10
              </div>
            </div>
            <span class="badge" style="background:var(--navy-900);color:#fff;font-size:13px;padding:4px 9px;">${sc}</span>
          </div>
        `;
      }).join("")}
    `);

    document.querySelectorAll(".pick-spot-row").forEach((r) => {
      r.onclick = () => {
        state.spotId = r.dataset.spot;
        saveState();
        closeModal();
        refreshSpotLive(getActiveSpot());
        renderAll();
      };
    });
  }

  // Condition Simulator Lab Modal
  function openSimModal() {
    const presets = [
      { id: "LIVE", title: "📡 Live Space Coast Telemetry (Default)", desc: "Real-time NOAA CO-OPS tides + Open-Meteo Marine wave/SST + NWS Melbourne weather." },
      { id: "PRIME_POMPANO", title: "🔥 Prime Winter Pompano Run", desc: "70.5°F green water, 2.1 ft @ 11s groundswell, 8 mph WSW offshore breeze, falling barometer, incoming tide." },
      { id: "BLOWOUT_NE", title: "🌊 6.0 ft NE Surf Blowout + C-54 Rain Runoff", desc: "Tests ocean blowout warnings, Sputnik sinker step-up, Sebastian outgoing stain penalty, and IRL Lagoon pivot!" },
      { id: "SANDBAR_BUG_TEST", title: "🧪 SandBar Bug Regression Check", desc: "Sets wave sensor = null & clock = 55m before sunset. Verifies NO fake '0.0ft calm surf' and Golden Hour instead of 'Midday glare'." }
    ];

    openModalHtml(`
      <div class="modal-header">
        <div>
          <div style="font-size:11px;font-weight:800;color:var(--accent);">TELEMETRY &amp; SCENARIO LAB</div>
          <h3 style="margin:2px 0 0;font-size:18px;">Live Feed or Test Condition Preset</h3>
        </div>
        <button type="button" class="modal-close" aria-label="Close">✕</button>
      </div>
      ${presets.map((p) => `
        <div class="clickable-row sim-choice" data-sim="${p.id}" style="${state.simPreset === p.id ? "border-color:var(--accent);background:#f0f9ff;" : ""}">
          <div>
            <div style="font-weight:800;font-size:13.5px;">${p.title}</div>
            <div style="font-size:12px;color:var(--muted);margin-top:2px;">${p.desc}</div>
          </div>
          <span class="row-chevron">${state.simPreset === p.id ? "Active ✓" : "Apply"}</span>
        </div>
      `).join("")}
    `);

    document.querySelectorAll(".sim-choice").forEach((el) => {
      el.onclick = () => {
        state.simPreset = el.dataset.sim;
        closeModal();
        renderAll();
      };
    });
  }

  // Log Catch Modal (auto-stamped with live Melbourne Beach conditions!)
  function openCatchModal() {
    const spot = getActiveSpot();
    const species = getActiveSpecies();
    const ds = getEffectiveDataset(spot);
    const snap = ds.hours[getCurrentHourIndex(ds.hours)];
    const ev = ENG.scoreSpeciesAtSpot(species, spot, snap, state.locker);
    const rec = ENG.recommendTackle(species, spot, snap, state.locker, DATA);
    const forceRelease = species.fwc2026.status === "CATCH_RELEASE";

    openModalHtml(`
      <div class="modal-header">
        <div>
          <div style="font-size:11px;font-weight:800;color:var(--accent);">CONDITION-STAMPED CATCH BOOK</div>
          <h3 style="margin:2px 0 0;font-size:18px;">Log Catch at ${escapeHtml(spot.shortName)}</h3>
        </div>
        <button type="button" class="modal-close" aria-label="Close">✕</button>
      </div>
      <form id="catchForm">
        <div class="form-row-2">
          <div class="form-group">
            <label>Species</label>
            <select id="cfSpecies" class="form-control">
              ${DATA.SPECIES.map((sp) => `<option value="${sp.id}" ${sp.id === species.id ? "selected" : ""}>${escapeHtml(sp.name)}</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label>Length (inches, opt.)</label>
            <input id="cfLength" type="number" step="0.5" placeholder="e.g. 14.5" class="form-control" />
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-group">
            <label>Rig Used</label>
            <select id="cfRig" class="form-control">
              ${Object.values(DATA.RIGS).map((r) => `<option value="${escapeHtml(r.name)}" ${r.id === rec.rig.id ? "selected" : ""}>${escapeHtml(r.name)}</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label>Bait / Lure</label>
            <select id="cfBait" class="form-control">
              ${Object.values(DATA.BAITS).map((b) => `<option value="${escapeHtml(b.name)}">${escapeHtml(b.name)}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="form-group">
          <label style="display:flex;align-items:center;gap:8px;color:var(--text);cursor:pointer;">
            <input id="cfReleased" type="checkbox" ${forceRelease ? "checked" : "checked"} style="width:18px;height:18px;" />
            <span>Released alive ${forceRelease ? "(Required — FWC Catch & Release Zone)" : ""}</span>
          </label>
        </div>
        <div style="background:#f1f5f9;border-radius:11px;padding:9px 11px;margin-bottom:12px;font-size:11.5px;color:var(--muted);">
          <strong>Auto-Stamped Conditions:</strong> Bite ${ev.score} · ${Math.round(snap.waterTempF)}°F water · ${snap.tideStage} tide · ${snap.windMph} mph ${ENG.degToCompass(snap.windDirDeg)} · ${Math.round(snap.pressureHpa)} hPa
        </div>
        <button type="submit" class="btn btn-primary" style="width:100%;padding:12px;font-size:14.5px;">Save Catch to Device</button>
      </form>
    `);

    document.getElementById("catchForm").onsubmit = (e) => {
      e.preventDefault();
      const spId = document.getElementById("cfSpecies").value;
      const spObj = DATA.SPECIES.find((x) => x.id === spId) || species;
      state.catches.unshift({
        id: "c_" + Date.now(),
        speciesId: spObj.id,
        speciesName: spObj.name,
        lengthIn: document.getElementById("cfLength").value,
        rigName: document.getElementById("cfRig").value,
        baitName: document.getElementById("cfBait").value,
        released: document.getElementById("cfReleased").checked,
        spotId: spot.id,
        spotName: spot.shortName,
        timestampLabel: new Date().toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }),
        biteScore: ev.score,
        waterTempF: Math.round(snap.waterTempF),
        tideStage: snap.tideStage,
        windLabel: `${snap.windMph} mph ${ENG.degToCompass(snap.windDirDeg)}`
      });
      saveState();
      closeModal();
      state.tab = "journal";
      renderAll();
    };
  }

  function openAddReportModal() {
    const spot = getActiveSpot();
    openModalHtml(`
      <div class="modal-header">
        <div>
          <div style="font-size:11px;font-weight:800;color:var(--accent);">PERSONAL BEACH &amp; WATER CLARITY NOTE</div>
          <h3 style="margin:2px 0 0;font-size:18px;">Add Scouting Note</h3>
        </div>
        <button type="button" class="modal-close" aria-label="Close">✕</button>
      </div>
      <form id="scoutForm">
        <div class="form-group">
          <label>Water Clarity / Weed Check</label>
          <select id="sfClarity" class="form-control">
            <option>Clean Emerald Green — Zero Weed</option>
            <option>Light Green Wash — Fleas Present</option>
            <option>Cloudy / Sandy Churn</option>
            <option>Dirty Brown / Sargassum Weed Heavy</option>
            <option>Tannic Tea Lagoon Water — Moving Clean</option>
          </select>
        </div>
        <div class="form-group">
          <label>Headline</label>
          <input id="sfHead" required placeholder="e.g. Deep trough cut open 40 yds N of crossover" class="form-control" />
        </div>
        <div class="form-group">
          <label>Details (bars, bait pods, fleas, snags)</label>
          <textarea id="sfBody" rows="3" placeholder="Raked 2 dozen big sand fleas at low tide..." class="form-control"></textarea>
        </div>
        <button type="submit" class="btn btn-primary" style="width:100%;padding:11px;">Save Beach Note</button>
      </form>
    `);

    document.getElementById("scoutForm").onsubmit = (e) => {
      e.preventDefault();
      state.userReports.unshift({
        id: "ur_" + Date.now(),
        date: new Date().toLocaleDateString([], { month: "short", day: "numeric" }),
        source: `My Note · ${spot.shortName}`,
        spotId: spot.id,
        waterClarity: document.getElementById("sfClarity").value,
        headline: document.getElementById("sfHead").value,
        body: document.getElementById("sfBody").value
      });
      saveState();
      closeModal();
      renderAll();
    };
  }

  // ==========================================================================
  // TAB 5: OPTICAL SURF & STRUCTURE SPOT SCANNER (LIVE CAMERA + PHOTO + DEMO)
  // ==========================================================================
  function stopCameraStream() {
    if (state.cameraStream) {
      state.cameraStream.getTracks().forEach((t) => t.stop());
      state.cameraStream = null;
    }
    state.cameraActive = false;
    state.scanningBurst = false;
  }

  async function startCameraStream() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showGpsToast("⚠️ Live stream unsupported here — use 'Snap / Pick Photo' below!");
      return;
    }
    try {
      stopCameraStream();
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 960 } }
        });
      } catch (_) {
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: true });
      }
      state.cameraStream = stream;
      state.cameraActive = true;
      renderAll();
      const vid = document.getElementById("scanVideo");
      if (vid) {
        vid.srcObject = stream;
        await vid.play().catch(() => {});
      }
    } catch (_) {
      showGpsToast("⚠️ Camera permission blocked — use '📸 Snap / Pick Photo' instead!");
    }
  }

  async function runBurstWaveScan() {
    const vid = document.getElementById("scanVideo");
    if (!vid || !state.cameraActive || state.scanningBurst) return;
    if (!vid.videoWidth || !vid.videoHeight) {
      showGpsToast("⏳ Waiting for camera focus… try again in 1s");
      return;
    }

    state.scanningBurst = true;
    const progEl = document.getElementById("scanProgressPill");
    if (progEl) progEl.hidden = false;

    const small = document.createElement("canvas");
    small.width = SCAN.GRID_W;
    small.height = SCAN.GRID_H;
    const sCtx = small.getContext("2d", { willReadFrequently: true });

    const hiRes = document.createElement("canvas");
    hiRes.width = 480;
    hiRes.height = 360;
    const hCtx = hiRes.getContext("2d");

    const frames = [];
    const totalFrames = 14; // 14 frames * 250ms = 3.5-second wave-set persistence scan!
    for (let i = 0; i < totalFrames; i++) {
      if (!state.cameraActive) break;
      if (progEl) {
        progEl.textContent = `🌊 Reading wave sets… ${Math.round(((i + 1) / totalFrames) * 100)}%`;
      }
      // Exact center-crop (`object-fit: cover`) so portrait iPhone video never pulls
      // off-screen feet, wet sand, or shadows from below the 4:3 viewfinder!
      SCAN.drawCoverToCanvas(vid, small);
      frames.push(new Uint8ClampedArray(sCtx.getImageData(0, 0, SCAN.GRID_W, SCAN.GRID_H).data));
      if (i === Math.floor(totalFrames / 2)) {
        SCAN.drawCoverToCanvas(vid, hiRes);
      }
      if (i < totalFrames - 1) {
        await new Promise((r) => setTimeout(r, 250));
      }
    }

    // Stop camera stream after burst so iPhone battery stays cool on the beach
    stopCameraStream();

    if (frames.length > 0) {
      state.lastScanFrames = frames;
      state.lastScanSourceCanvas = hiRes;
      state.lastScanResult = SCAN.analyzeFrameStack(frames, {
        vantage: state.scanVantage,
        shoreMaskPct: state.shoreMaskPct,
        spot: getActiveSpot(),
        species: getActiveSpecies()
      });
      state.scanOverlayMode = "HUD";
    }
    renderAll();
  }

  function analyzeUploadedPhoto(file) {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      stopCameraStream();
      const hiRes = document.createElement("canvas");
      hiRes.width = 480;
      hiRes.height = 360;
      SCAN.drawCoverToCanvas(img, hiRes);

      const small = document.createElement("canvas");
      small.width = SCAN.GRID_W;
      small.height = SCAN.GRID_H;
      const sCtx = small.getContext("2d");
      SCAN.drawCoverToCanvas(img, small);
      const rgba = new Uint8ClampedArray(sCtx.getImageData(0, 0, SCAN.GRID_W, SCAN.GRID_H).data);

      URL.revokeObjectURL(url);
      state.lastScanFrames = [rgba];
      state.lastScanSourceCanvas = hiRes;
      state.lastScanResult = SCAN.analyzeFrameStack([rgba], {
        vantage: state.scanVantage,
        shoreMaskPct: state.shoreMaskPct,
        spot: getActiveSpot(),
        species: getActiveSpecies()
      });
      state.scanOverlayMode = "HUD";
      renderAll();
    };
    img.src = url;
  }

  function runDemoScan(presetId) {
    stopCameraStream();
    const { previewCanvas, frames } = SCAN.generateDemoScene(presetId);
    state.lastScanFrames = frames;
    state.lastScanSourceCanvas = previewCanvas;
    state.lastScanResult = SCAN.analyzeFrameStack(frames, {
      vantage: state.scanVantage,
      shoreMaskPct: state.shoreMaskPct,
      spot: getActiveSpot(),
      species: getActiveSpecies()
    });
    state.scanOverlayMode = "HUD";
    renderAll();
  }

  async function forceHardUpdate() {
    try {
      if ("serviceWorker" in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
    } catch (_) {}
    window.location.href = `./?v=${Date.now()}`;
  }

  function renderScannerTab(container) {
    const spot = getActiveSpot();
    const species = getActiveSpecies();
    const res = state.lastScanResult;
    const exclHeightPct = `${state.shoreMaskPct}%`;

    container.innerHTML = `
      <section class="card" style="padding:13px;">
        <div class="section-title" style="margin-bottom:6px;">
          <span>📷 Spot Scanner · Build v7</span>
          <button type="button" id="forceUpdateBtn" style="background:#e0f2fe;color:#0369a1;border:1px solid #bae6fd;border-radius:999px;padding:2px 8px;font-size:10.5px;font-weight:800;cursor:pointer;">
            ↻ Force Reload
          </button>
        </div>

        <div class="subtab-bar" style="grid-template-columns:1fr 1fr;margin-bottom:8px;">
          <button type="button" class="subtab-btn ${state.scanVantage === "SAND" ? "active" : ""}" data-vantage="SAND">🏖️ On Sand (42% Mask)</button>
          <button type="button" class="subtab-btn ${state.scanVantage === "ELEVATED" ? "active" : ""}" data-vantage="ELEVATED">🪜 Walkover (28% Mask)</button>
        </div>

        <div class="scanner-stage">
          ${state.cameraActive ? `
            <video id="scanVideo" class="scanner-video" playsinline webkit-playsinline muted autoplay></video>
            <div class="scanner-guide-overlay" style="padding:0;">
              <div class="horizon-guide-line" style="margin:14% 10px 0;">▲ Align distant horizon near this line</div>
              <div id="scanProgressPill" class="scan-progress-pill" hidden>🌊 Reading offshore wave sets…</div>
              <div id="liveMaskBox" style="height:${exclHeightPct};background:rgba(9,25,41,0.72);border-top:2.2px dashed #fbbf24;display:flex;align-items:center;justify-content:center;padding:6px 10px;text-align:center;">
                <span style="font-size:11px;font-weight:800;color:#fde68a;">
                  ⬇️ SHOREBREAK &amp; SHADOWS MASKED OUT (${state.shoreMaskPct}%)<br/>
                  <span style="font-weight:600;color:#cbd5e1;">Slide bar below to raise yellow line above shorebreak</span>
                </span>
              </div>
            </div>
          ` : `
            <canvas id="scanResultCanvas" width="480" height="360" class="scanner-canvas"></canvas>
            ${!res ? `
              <div class="scanner-guide-overlay" style="justify-content:center;align-items:center;text-align:center;background:rgba(9,25,41,0.74);">
                <div style="max-width:295px;color:#e2e8f0;">
                  <div style="font-size:28px;margin-bottom:6px;">🌊 🎯 🪨</div>
                  <strong style="font-size:15px;color:#fff;">Offshore Trough &amp; Rip-Cut Reader (v6)</strong>
                  <p style="font-size:12px;color:#cbd5e1;margin:6px 0 0;">
                    Center-crops camera accurately and masks out the bottom ${state.shoreMaskPct}% shorebreak &amp; body shadow so only offshore water (20–90 yds) is scored.
                  </p>
                </div>
              </div>
            ` : ""}
          `}
        </div>

        <div style="margin:9px 2px 4px;display:flex;align-items:center;gap:10px;">
          <label for="shoreMaskSlider" style="font-size:11.5px;font-weight:800;color:var(--text);white-space:nowrap;">
            Shore/Shadow Mask: <span id="shoreMaskVal">${state.shoreMaskPct}%</span>
          </label>
          <input id="shoreMaskSlider" type="range" min="20" max="66" step="2" value="${state.shoreMaskPct}" style="flex:1;accent-color:#d97706;" />
        </div>

        ${!state.cameraActive && res ? `
          <div class="subtab-bar" style="margin:10px 0 4px;">
            <button type="button" class="subtab-btn ${state.scanOverlayMode === "HUD" ? "active" : ""}" data-scanmode="HUD">🎯 Target HUD</button>
            <button type="button" class="subtab-btn ${state.scanOverlayMode === "HEATMAP" ? "active" : ""}" data-scanmode="HEATMAP">🔥 Wave Heatmap</button>
            <button type="button" class="subtab-btn ${state.scanOverlayMode === "RAW" ? "active" : ""}" data-scanmode="RAW">📷 Raw Photo</button>
          </div>
        ` : ""}

        <div class="scan-btn-grid">
          ${state.cameraActive ? `
            <button type="button" class="btn btn-accent" id="runBurstBtn" style="padding:12px;font-size:13.5px;">
              🌊 Scan 3.5s Wave Set
            </button>
            <button type="button" class="btn btn-outline" id="stopCamBtn">Cancel Camera</button>
          ` : `
            <button type="button" class="btn btn-primary" id="startCamBtn" style="padding:11px;">
              🎥 Live Camera Scan
            </button>
            <label class="btn btn-outline" style="text-align:center;padding:11px;display:inline-block;position:relative;overflow:hidden;">
              📸 Snap / Pick Photo
              <input type="file" id="scanPhotoInput" accept="image/*" style="position:absolute;inset:0;opacity:0;cursor:pointer;" />
            </label>
          `}
        </div>

        <div style="margin-top:11px;border-top:1px solid #eef2f6;padding-top:9px;">
          <div style="font-size:11px;font-weight:700;color:var(--muted);margin-bottom:6px;">
            INDOORS RIGHT NOW? TEST WITH 3 PROCEDURAL MELBOURNE BEACH SCENES:
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="filter-pill" data-demoscan="prime_rip_trough">✅ A+ Rip Cut &amp; Trough</button>
            <button type="button" class="filter-pill" data-demoscan="coquina_weed_pocket">🪨 Coquina Rock + Weed</button>
            <button type="button" class="filter-pill" data-demoscan="silty_blowout">⛔ Silty Blowout</button>
          </div>
        </div>
      </section>

      ${res ? `
        <section class="hero-card" style="padding:16px;">
          <div class="hero-top">
            <div>
              <div style="font-size:11px;color:#93c5fd;font-weight:800;">
                OPTICAL SPOT VERDICT ${res.framesUsed > 1 ? `(${res.framesUsed}-FRAME WAVE STACK)` : "(SINGLE PHOTO)"}
              </div>
              <div class="score-big">${res.validWaterScene ? res.score : "—"}</div>
              <span class="score-pill tone-${res.verdictTone}">${escapeHtml(res.verdict)}</span>
            </div>
            <div class="hero-kpis" style="max-width:54%;">
              <span>STRUCTURE READOUT</span>
              <strong>${escapeHtml(res.headline)}</strong>
            </div>
          </div>
          <p style="font-size:13px;color:#e2e8f0;margin:12px 0 0;line-height:1.45;">
            ${escapeHtml(res.coaching)}
          </p>
          ${res.validWaterScene ? `
            <div style="margin-top:10px;background:rgba(56,189,248,0.14);border:1px solid rgba(125,211,252,0.35);border-radius:10px;padding:9px 11px;font-size:12.5px;color:#e0f2fe;">
              <strong>🪝 Matched Setup for This Water:</strong> ${escapeHtml(res.rigAdvice)}
            </div>
            <div style="display:flex;gap:8px;margin-top:11px;flex-wrap:wrap;">
              <button type="button" class="btn btn-accent" id="saveScanToJournalBtn">📓 Save Scan to Beach Notes</button>
              <button type="button" class="btn btn-outline" id="scanJumpTackleBtn" style="background:rgba(255,255,255,0.12);color:#fff;border-color:rgba(255,255,255,0.25);">Open Tackle Diagrams →</button>
            </div>
          ` : ""}
        </section>

        ${res.metrics && res.metrics.length > 0 ? `
          <section class="telemetry-grid">
            ${res.metrics.map((m) => `
              <div class="tile">
                <div class="tile-label">${escapeHtml(m.label)}</div>
                <div class="tile-val">${escapeHtml(m.val)}</div>
                <div class="tile-sub">${escapeHtml(m.sub)}</div>
              </div>
            `).join("")}
          </section>
        ` : ""}
      ` : ""}
    `;

    // Repaint frozen canvas if available
    if (!state.cameraActive && state.lastScanSourceCanvas) {
      const c = document.getElementById("scanResultCanvas");
      if (c) {
        SCAN.renderAnnotatedCanvas(c, state.lastScanSourceCanvas, state.lastScanResult, state.scanOverlayMode);
      }
    } else if (state.cameraActive && state.cameraStream) {
      const vid = document.getElementById("scanVideo");
      if (vid && vid.srcObject !== state.cameraStream) {
        vid.srcObject = state.cameraStream;
        vid.play().catch(() => {});
      }
    }

    const startBtn = document.getElementById("startCamBtn");
    if (startBtn) startBtn.onclick = startCameraStream;

    const stopBtn = document.getElementById("stopCamBtn");
    if (stopBtn) stopBtn.onclick = () => { stopCameraStream(); renderAll(); };

    const burstBtn = document.getElementById("runBurstBtn");
    if (burstBtn) burstBtn.onclick = runBurstWaveScan;

    const fileInput = document.getElementById("scanPhotoInput");
    if (fileInput) {
      fileInput.onchange = (e) => analyzeUploadedPhoto(e.target.files && e.target.files[0]);
    }

    container.querySelectorAll("[data-scanmode]").forEach((btn) => {
      btn.onclick = () => {
        state.scanOverlayMode = btn.dataset.scanmode;
        renderAll();
      };
    });

    container.querySelectorAll("[data-vantage]").forEach((btn) => {
      btn.onclick = () => {
        state.scanVantage = btn.dataset.vantage;
        state.shoreMaskPct = state.scanVantage === "ELEVATED" ? 28 : 42;
        if (state.lastScanFrames && state.lastScanFrames.length > 0) {
          state.lastScanResult = SCAN.analyzeFrameStack(state.lastScanFrames, {
            vantage: state.scanVantage,
            shoreMaskPct: state.shoreMaskPct,
            spot: getActiveSpot(),
            species: getActiveSpecies()
          });
        }
        renderAll();
      };
    });

    const forceBtn = document.getElementById("forceUpdateBtn");
    if (forceBtn) forceBtn.onclick = forceHardUpdate;

    const maskSlider = document.getElementById("shoreMaskSlider");
    if (maskSlider) {
      maskSlider.oninput = () => {
        state.shoreMaskPct = Number(maskSlider.value);
        const lbl = document.getElementById("shoreMaskVal");
        if (lbl) lbl.textContent = `${state.shoreMaskPct}%`;
        const liveBox = document.getElementById("liveMaskBox");
        if (liveBox) {
          liveBox.style.height = `${state.shoreMaskPct}%`;
        } else if (state.lastScanFrames && state.lastScanFrames.length > 0) {
          state.lastScanResult = SCAN.analyzeFrameStack(state.lastScanFrames, {
            vantage: state.scanVantage,
            shoreMaskPct: state.shoreMaskPct,
            spot: getActiveSpot(),
            species: getActiveSpecies()
          });
          const c = document.getElementById("scanResultCanvas");
          if (c && state.lastScanSourceCanvas) {
            SCAN.renderAnnotatedCanvas(c, state.lastScanSourceCanvas, state.lastScanResult, state.scanOverlayMode);
          }
        }
      };
      maskSlider.onchange = () => {
        if (!state.cameraActive) renderAll();
      };
    }

    container.querySelectorAll("[data-demoscan]").forEach((btn) => {
      btn.onclick = () => runDemoScan(btn.dataset.demoscan);
    });

    const saveBtn = document.getElementById("saveScanToJournalBtn");
    if (saveBtn && res && res.validWaterScene) {
      saveBtn.onclick = () => {
        state.userReports.unshift({
          id: "scan_" + Date.now(),
          date: new Date().toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }),
          source: `📷 Camera Scan · ${spot.shortName} (Score ${res.score})`,
          spotId: spot.id,
          waterClarity: res.clarityLabel,
          headline: `${res.verdict}: ${res.headline}`,
          body: `${res.coaching} Recommended setup: ${res.rigAdvice}.`
        });
        saveState();
        showGpsToast("📓 Saved camera spot scan to your Journal!");
        state.tab = "journal";
        renderAll();
      };
    }

    const jumpTackle = document.getElementById("scanJumpTackleBtn");
    if (jumpTackle) {
      jumpTackle.onclick = () => {
        state.tab = "tackle";
        state.tackleSubtab = "tonight";
        renderAll();
        window.scrollTo({ top: 0, behavior: "smooth" });
      };
    }
  }

  // Main Render Router
  function renderAll() {
    renderHeader();
    renderSpeciesStrip();

    document.querySelectorAll(".nav-item[data-tab]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === state.tab);
    });

    const main = document.getElementById("mainView");
    if (state.tab === "conditions") renderConditionsTab(main);
    else if (state.tab === "spots") renderSpotsTab(main);
    else if (state.tab === "scanner") renderScannerTab(main);
    else if (state.tab === "journal") renderJournalTab(main);
    else if (state.tab === "tackle") renderTackleTab(main);
  }

  // Global Event Wiring (null-safe against any partial/cached DOM)
  const bindClick = (id, fn) => {
    const el = document.getElementById(id);
    if (el) el.onclick = fn;
  };
  bindClick("spotPickerBtn", openSpotPickerModal);
  bindClick("gpsNearestBtn", snapToNearestSpotGps);
  bindClick("headerCatchBtn", openCatchModal);
  bindClick("openCatchModalBtn", openCatchModal);
  bindClick("simModalBtn", openSimModal);
  bindClick("modalBackdrop", (e) => {
    if (e.target.id === "modalBackdrop") closeModal();
  });

  document.querySelectorAll(".nav-item[data-tab]").forEach((btn) => {
    btn.onclick = () => {
      if (state.tab === "scanner" && btn.dataset.tab !== "scanner") {
        stopCameraStream();
      }
      state.tab = btn.dataset.tab;
      renderAll();
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
  });

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker
      .register("./sw.js?v=12")
      .then((reg) => reg.update().catch(() => {}))
      .catch(() => {});
  }

  // Hands-free real-time loops:
  // 1. Re-fetch live NOAA / Marine / NWS telemetry every 10 minutes
  setInterval(() => {
    if (document.visibilityState === "visible" && !state.cameraActive) {
      warmRepresentativeStations();
    }
  }, AUTO_SYNC_MS);

  // 2. Advance curve markers, sunset countdown, and scores every 60 seconds
  setInterval(() => {
    const modalOpen = document.getElementById("modalBackdrop").classList.contains("open");
    if (document.visibilityState === "visible" && !modalOpen && !state.loadingLive && !state.cameraActive) {
      renderAll();
    }
  }, CLOCK_TICK_MS);

  // 3. Instant wake-up sync when unlocking phone at the beach or regaining cell signal
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      const ageMs = state.lastSyncAt ? Date.now() - state.lastSyncAt.getTime() : Infinity;
      if (ageMs >= WAKE_SYNC_MIN_AGE_MS) {
        warmRepresentativeStations();
      } else {
        renderAll();
      }
    }
  });
  window.addEventListener("online", () => warmRepresentativeStations());

  // Hydrate cached live readings (<20 ms), render frame 0 immediately, then priority-sync active beach!
  hydrateLiveCache();
  renderAll();
  warmRepresentativeStations();
})();
