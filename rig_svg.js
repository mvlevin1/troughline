// ============================================================================
// TroughLine — Interactive SVG Technical Diagrams (Baits, Hooks & Rigs)
// ============================================================================
// Replaces SandBar's dead/non-clickable text rows with crisp vector diagrams
// showing exact hook-point entry/exit on baits, rig geometry, and Space Coast
// trough vs. coquina reef structure.

window.TROUGHLINES_SVG = (() => {
  function renderDiagram(svgType) {
    switch (svgType) {
      case "bait_sand_flea":
        return `
          <svg viewBox="0 0 540 250" class="tech-svg" role="img" aria-label="Live Sand Flea Hook Placement">
            <rect width="540" height="250" rx="14" fill="#0d2235"/>
            <text x="20" y="28" fill="#93c5fd" font-size="12" font-weight="700" letter-spacing="0.08em">HOOK PLACEMENT · LIVE SAND FLEA (MOLE CRAB)</text>
            <!-- Sand Flea Carapace Side/3-Quarter Cutaway -->
            <ellipse cx="260" cy="135" rx="95" ry="54" fill="#d6c3a5" stroke="#fde68a" stroke-width="2.5"/>
            <path d="M175 142 Q260 95 348 135" fill="none" stroke="#a89070" stroke-width="2" stroke-dasharray="4 3"/>
            <!-- Bright Orange Egg Clutch -->
            <ellipse cx="228" cy="172" rx="34" ry="15" fill="#fb923c" opacity="0.92"/>
            <text x="145" y="218" fill="#fdba74" font-size="11" font-weight="600">Orange Roe (Eggs) Under Tail</text>
            <line x1="205" y1="204" x2="222" y2="184" stroke="#fb923c" stroke-width="1.5"/>
            <!-- Swimmerets / Diggers -->
            <path d="M255 186 L246 205 M272 187 L266 207 M288 184 L285 204 M304 178 L305 198" stroke="#e7d8c1" stroke-width="3" stroke-linecap="round"/>
            <!-- Eyes & Antennae -->
            <circle cx="342" cy="122" r="4" fill="#0f172a"/>
            <path d="M352 128 Q380 122 396 112 M352 136 Q382 138 398 134" fill="none" stroke="#f59e0b" stroke-width="2"/>
            <!-- Pink Fishbites Stopper Pennant -->
            <polygon points="266,192 296,198 286,216" fill="#ec4899" stroke="#fbcfe8" stroke-width="1.2"/>
            <text x="320" y="222" fill="#f472b6" font-size="11" font-weight="600">Optional 1/2" Pink Fishbites Lock</text>
            <!-- 1/0 Circle Hook Entering Bottom -> Exiting Top Shell -->
            <path d="M278 228 L278 145 Q278 62 232 62 Q198 62 204 90 L212 83" fill="none" stroke="#38bdf8" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
            <circle cx="278" cy="232" r="6" fill="none" stroke="#38bdf8" stroke-width="3.5"/>
            <!-- Entry / Exit Markers -->
            <circle cx="278" cy="186" r="5" fill="#22c55e"/>
            <text x="358" y="176" fill="#86efac" font-size="11.5" font-weight="700">1. ENTER bottom diggers</text>
            <line x1="352" y1="173" x2="285" y2="185" stroke="#22c55e" stroke-width="1.5"/>
            <circle cx="276" cy="82" r="5" fill="#38bdf8"/>
            <text x="310" y="64" fill="#7dd3fc" font-size="11.5" font-weight="700">2. EXIT top shell (point 100% exposed!)</text>
            <line x1="305" y1="62" x2="245" y2="66" stroke="#38bdf8" stroke-width="1.5"/>
          </svg>`;

      case "bait_fish_gum":
        return `
          <svg viewBox="0 0 540 250" class="tech-svg" role="img" aria-label="FishGum Folded Pillow vs Fishbites Pennant">
            <rect width="540" height="250" rx="14" fill="#0d2235"/>
            <text x="20" y="28" fill="#93c5fd" font-size="12" font-weight="700" letter-spacing="0.08em">SCENT STRIP RIGGING · FISHGUM (FOLDED PILLOW) vs. FISHBITES</text>
            <!-- Left Panel: FishGum Folded Double-Mesh Pillow -->
            <rect x="20" y="44" width="240" height="190" rx="11" fill="rgba(255,255,255,0.04)" stroke="#1e3a5f"/>
            <text x="34" y="66" fill="#fde047" font-size="12" font-weight="800">A. FishGum (Fold &amp; Double-Hook)</text>
            <path d="M72 130 L152 130 Q196 130 196 168 Q196 200 166 196 Q152 192 157 178" fill="none" stroke="#38bdf8" stroke-width="4.2" stroke-linecap="round"/>
            <!-- Swirled Pomp Candy / Fleasicle Folded Pillow -->
            <path d="M108 106 Q135 94 156 112 Q162 132 152 152 Q128 162 108 148 Z" fill="#ec4899" stroke="#fde047" stroke-width="3"/>
            <text x="34" y="218" fill="#cbd5e1" font-size="10.5">Fold 3/8"×3/4" strip in half; pierce mesh twice</text>

            <!-- Right Panel: Fishbites Pennant + Point Clearance -->
            <rect x="280" y="44" width="240" height="190" rx="11" fill="rgba(255,255,255,0.04)" stroke="#1e3a5f"/>
            <text x="294" y="66" fill="#86efac" font-size="12" font-weight="800">B. Fishbites (1/2" Pennant Flag)</text>
            <path d="M326 130 L406 130 Q450 130 450 168 Q450 200 420 196 Q406 192 411 178" fill="none" stroke="#38bdf8" stroke-width="4.2" stroke-linecap="round"/>
            <polygon points="374,116 468,98 456,142 376,144" fill="#a3e635" stroke="#fef08a" stroke-width="1.8"/>
            <text x="294" y="218" fill="#cbd5e1" font-size="10.5">Hook once near wide base; keep gap 100% open</text>
          </svg>`;

      case "bait_shrimp_fishbites":
        return `
          <svg viewBox="0 0 540 250" class="tech-svg" role="img" aria-label="Peeled Shrimp and Fishbites Combo">
            <rect width="540" height="250" rx="14" fill="#0d2235"/>
            <text x="20" y="28" fill="#93c5fd" font-size="12" font-weight="700" letter-spacing="0.08em">HOOK PLACEMENT · THUMBNAIL SHRIMP + FISHBITES STOPPER</text>
            <!-- Hook Eye + Leader -->
            <line x1="80" y1="125" x2="178" y2="125" stroke="#94a3b8" stroke-width="2.5" stroke-dasharray="5 3"/>
            <text x="35" y="114" fill="#cbd5e1" font-size="11">20 lb Fluoro</text>
            <circle cx="186" cy="125" r="7" fill="none" stroke="#38bdf8" stroke-width="4"/>
            <!-- Peeled Shrimp Chunk on Shank -->
            <path d="M205 98 Q265 88 292 122 Q285 162 222 156 Q196 144 205 98 Z" fill="#fda4af" stroke="#fecdd3" stroke-width="2.5"/>
            <path d="M228 98 Q242 125 232 154 M258 98 Q270 125 260 152" fill="none" stroke="#fb7185" stroke-width="2"/>
            <!-- Circle Hook Curve & Exposed Point -->
            <path d="M193 125 L312 125 Q372 125 372 172 Q372 212 332 208 Q312 205 318 188" fill="none" stroke="#38bdf8" stroke-width="4.5" stroke-linecap="round"/>
            <!-- Fishbites Strip Pennant -->
            <polygon points="348,140 442,118 430,158 352,162" fill="#f97316" stroke="#fed7aa" stroke-width="1.8"/>
            <text x="366" y="104" fill="#fdba74" font-size="11.5" font-weight="700">2. Impale 1/2" Fishbites Strip Once</text>
            <text x="195" y="74" fill="#fda4af" font-size="11.5" font-weight="700">1. Thumbnail Peeled Fresh Shrimp</text>
            <text x="242" y="234" fill="#86efac" font-size="11.5" font-weight="700">3. Keep Circle Hook Gap & Turned-In Point Wide Open!</text>
          </svg>`;

      case "bait_live_shrimp":
        return `
          <svg viewBox="0 0 540 250" class="tech-svg" role="img" aria-label="Horn Hooked Live Select Shrimp">
            <rect width="540" height="250" rx="14" fill="#0d2235"/>
            <text x="20" y="28" fill="#93c5fd" font-size="12" font-weight="700" letter-spacing="0.08em">LIVE SHRIMP · HORN-HOOK AVOIDING DARK BRAIN SPOT</text>
            <!-- Shrimp Carapace & Segmented Tail -->
            <path d="M115 152 Q165 102 255 104 Q335 106 392 128 L435 118 L392 142 Q325 162 245 158 Q168 158 115 178 Z" fill="#cbd5e1" fill-opacity="0.32" stroke="#fcd34d" stroke-width="2.5"/>
            <!-- Tail Fan -->
            <polygon points="115,152 78,136 92,166 76,188 115,178" fill="#fb7185" opacity="0.8"/>
            <text x="36" y="214" fill="#fda4af" font-size="11" font-weight="600">Optional: Pinch tail fan for scent</text>
            <!-- Dark Brain / Organ Spot (DO NOT PIERCE!) -->
            <ellipse cx="318" cy="128" rx="18" ry="12" fill="#451a03" stroke="#ef4444" stroke-width="2"/>
            <text x="235" y="76" fill="#fca5a5" font-size="11.5" font-weight="700">AVOID Dark Brain Spot (Kills Shrimp)</text>
            <line x1="305" y1="82" x2="315" y2="114" stroke="#ef4444" stroke-width="1.8"/>
            <!-- Clear Window Target -->
            <circle cx="358" cy="126" r="9" fill="#22c55e" fill-opacity="0.35" stroke="#4ade80" stroke-width="2"/>
            <!-- Hook Passing Sideways Through Clear Window -->
            <path d="M358 175 L358 92 Q358 66 382 70" fill="none" stroke="#38bdf8" stroke-width="4" stroke-linecap="round"/>
            <text x="372" y="198" fill="#86efac" font-size="11.5" font-weight="700">HOOK HERE: Clear Window Under Horn</text>
            <line x1="378" y1="184" x2="363" y2="136" stroke="#4ade80" stroke-width="1.8"/>
            <!-- Eye -->
            <circle cx="382" cy="120" r="4.5" fill="#020617"/>
          </svg>`;

      case "bait_finger_mullet":
        return `
          <svg viewBox="0 0 540 250" class="tech-svg" role="img" aria-label="Live Finger Mullet Rigging Zones">
            <rect width="540" height="250" rx="14" fill="#0d2235"/>
            <text x="20" y="28" fill="#93c5fd" font-size="12" font-weight="700" letter-spacing="0.08em">LIVE FINGER MULLET (3"–5") · 3 TARGET HOOK ZONES</text>
            <!-- Mullet Body -->
            <path d="M120 135 Q215 84 365 112 Q408 122 428 135 Q408 150 365 158 Q215 182 120 135 Z" fill="#94a3b8" stroke="#e2e8f0" stroke-width="2.5"/>
            <polygon points="120,135 78,102 94,135 78,168" fill="#64748b" stroke="#cbd5e1" stroke-width="1.8"/>
            <polygon points="248,101 278,76 286,102" fill="#64748b"/>
            <circle cx="395" cy="128" r="5.5" fill="#fef08a"/><circle cx="395" cy="128" r="2.8" fill="#020617"/>
            <!-- Zone A: Nose Hook -->
            <circle cx="414" cy="132" r="8" fill="#22c55e" fill-opacity="0.35" stroke="#4ade80" stroke-width="2.2"/>
            <text x="355" y="72" fill="#86efac" font-size="11.5" font-weight="700">A. Chin-to-Nostrils (Flounder / Current)</text>
            <line x1="414" y1="78" x2="414" y2="122" stroke="#4ade80" stroke-width="1.6"/>
            <!-- Zone B: Dorsal Shoulder -->
            <circle cx="298" cy="108" r="8" fill="#38bdf8" fill-opacity="0.35" stroke="#38bdf8" stroke-width="2.2"/>
            <text x="165" y="62" fill="#7dd3fc" font-size="11.5" font-weight="700">B. Ahead of Dorsal (Under Cork / Calm Surf)</text>
            <line x1="275" y1="68" x2="295" y2="99" stroke="#38bdf8" stroke-width="1.6"/>
            <!-- Zone C: Anal Vent -->
            <circle cx="195" cy="154" r="8" fill="#f59e0b" fill-opacity="0.35" stroke="#fbbf24" stroke-width="2.2"/>
            <text x="125" y="220" fill="#fde68a" font-size="11.5" font-weight="700">C. Behind Anal Fin (Swims Down Into Jetty Rocks!)</text>
            <line x1="205" y1="205" x2="197" y2="164" stroke="#fbbf24" stroke-width="1.6"/>
          </svg>`;

      case "bait_fiddler_crab":
        return `
          <svg viewBox="0 0 540 250" class="tech-svg" role="img" aria-label="Fiddler Crab Sheepshead Rigging">
            <rect width="540" height="250" rx="14" fill="#0d2235"/>
            <text x="20" y="28" fill="#93c5fd" font-size="12" font-weight="700" letter-spacing="0.08em">FIDDLER / MUD CRAB · CORNER-SOCKET SHEEPSHEAD RIG</text>
            <rect x="205" y="96" width="126" height="86" rx="34" fill="#92400e" stroke="#fbbf24" stroke-width="2.5"/>
            <path d="M205 118 L162 104 M205 138 L158 138 M205 158 L166 176 M331 118 L374 104 M331 138 L378 138 M331 158 L370 176" stroke="#d97706" stroke-width="4" stroke-linecap="round"/>
            <line x1="248" y1="96" x2="244" y2="76" stroke="#fbbf24" stroke-width="3"/><circle cx="244" cy="74" r="4" fill="#fef08a"/>
            <line x1="288" y1="96" x2="292" y2="76" stroke="#fbbf24" stroke-width="3"/><circle cx="292" cy="74" r="4" fill="#fef08a"/>
            <path d="M312 216 L312 126 Q312 72 346 80" fill="none" stroke="#38bdf8" stroke-width="4.5" stroke-linecap="round"/>
            <circle cx="312" cy="170" r="6" fill="#22c55e"/>
            <circle cx="316" cy="102" r="6" fill="#38bdf8"/>
            <text x="355" y="206" fill="#86efac" font-size="11.5" font-weight="700">Enter Back Leg Socket -> Exit Corner Edge</text>
            <text x="44" y="218" fill="#fca5a5" font-size="11" font-weight="600">Never pierce center heart — keeps crab kicking by pilings!</text>
          </svg>`;

      case "bait_paddle_tail":
        return `
          <svg viewBox="0 0 540 250" class="tech-svg" role="img" aria-label="DOA CAL Paddle Tail Weedless and Jighead Rigging">
            <rect width="540" height="250" rx="14" fill="#0d2235"/>
            <text x="20" y="28" fill="#93c5fd" font-size="12" font-weight="700" letter-spacing="0.08em">3.5"–4" PADDLE TAIL · WEEDLESS EWG vs. OPEN JIGHEAD</text>
            <!-- Soft Plastic Shad Body + Thumper Tail -->
            <path d="M135 128 Q230 96 365 118 L435 124 L456 98 L466 152 L434 136 Q350 156 225 158 Q155 154 135 128 Z" fill="#e2e8f0" fill-opacity="0.88" stroke="#fde047" stroke-width="2.2"/>
            <circle cx="166" cy="126" r="5" fill="#ef4444"/><circle cx="166" cy="126" r="2.2" fill="#020617"/>
            <!-- Belly-Weighted Weedless Hook -->
            <line x1="58" y1="128" x2="134" y2="128" stroke="#94a3b8" stroke-width="2.4"/>
            <path d="M135 128 L156 154 Q212 186 268 150 L276 112 L266 117" fill="none" stroke="#38bdf8" stroke-width="4" stroke-linecap="round"/>
            <ellipse cx="208" cy="168" rx="18" ry="7" fill="#fbbf24" stroke="#fef08a" stroke-width="1.5"/>
            <text x="155" y="204" fill="#fde68a" font-size="11.5" font-weight="700">1/4 oz Belly Keel Weight (Swims Level Over Grass/Rock)</text>
            <text x="240" y="84" fill="#86efac" font-size="11.5" font-weight="700">Skin-Hook Tip Into Back Slot (100% Weedless!)</text>
            <line x1="286" y1="90" x2="277" y2="109" stroke="#4ade80" stroke-width="1.6"/>
          </svg>`;

      case "bait_cut_mullet":
        return `
          <svg viewBox="0 0 540 250" class="tech-svg" role="img" aria-label="Diagonal Fresh Cut Mullet Steak Rigging">
            <rect width="540" height="250" rx="14" fill="#0d2235"/>
            <text x="20" y="28" fill="#93c5fd" font-size="12" font-weight="700" letter-spacing="0.08em">FRESH CUT MULLET / LADYFISH STEAK · REDFISH &amp; BLUEFISH</text>
            <!-- Diagonal Scaled Steak -->
            <polygon points="180,95 315,82 348,168 208,180" fill="#cbd5e1" stroke="#f8fafc" stroke-width="2.5"/>
            <ellipse cx="268" cy="132" rx="34" ry="26" fill="#be123c" opacity="0.82"/>
            <circle cx="268" cy="128" r="8" fill="#f8fafc"/>
            <text x="165" y="214" fill="#fda4af" font-size="11.5" font-weight="700">1.5" Diagonal Cut Leaves Tough Skin + Scent Trail</text>
            <!-- 4/0 Inline Circle Once Through Upper Skin Corner -->
            <line x1="78" y1="104" x2="196" y2="104" stroke="#e2e8f0" stroke-width="2.8"/>
            <path d="M196 104 L288 104 Q352 104 352 146 Q352 184 316 180 L322 166" fill="none" stroke="#38bdf8" stroke-width="4.6" stroke-linecap="round"/>
            <text x="275" y="64" fill="#86efac" font-size="11.5" font-weight="700">Pass Once Through Upper Tough Skin — 70% Bend Exposed!</text>
          </svg>`;

      case "bait_silver_spoon":
      case "rig_casting_spoon":
        return `
          <svg viewBox="0 0 540 250" class="tech-svg" role="img" aria-label="Surf Silver Casting Spoon with Dark Wire Bite Guard">
            <rect width="540" height="250" rx="14" fill="#0d2235"/>
            <text x="20" y="28" fill="#93c5fd" font-size="12" font-weight="700" letter-spacing="0.08em">SURF &amp; JETTY BLITZ SPOON · DARK WIRE BITE GUARD (BLUEFISH)</text>
            <!-- Braid -> Fluoro -> Tiny Black Swivel -> 5" Dark Wire -> Silver Spoon -->
            <line x1="28" y1="132" x2="165" y2="132" stroke="#e2e8f0" stroke-width="2.4"/>
            <text x="34" y="116" fill="#cbd5e1" font-size="11">30 lb Fluoro Leader</text>
            <rect x="165" y="126" width="16" height="12" rx="4" fill="#1e293b" stroke="#94a3b8" stroke-width="1.5"/>
            <text x="122" y="164" fill="#fca5a5" font-size="10.5" font-weight="700">Black #7 Swivel (Never Shiny Brass!)</text>
            <line x1="181" y1="132" x2="292" y2="132" stroke="#64748b" stroke-width="3"/>
            <text x="195" y="114" fill="#fde047" font-size="11" font-weight="700">5" Dark #3 Wire Bite Guard</text>
            <!-- Chrome Kastmaster / Surf Spoon + Single Inline Hook -->
            <ellipse cx="364" cy="132" rx="58" ry="22" transform="rotate(-6 364 132)" fill="#e2e8f0" stroke="#ffffff" stroke-width="2.5"/>
            <polygon points="325,126 396,118 388,136 318,140" fill="#38bdf8" opacity="0.35"/>
            <path d="M422 128 Q468 124 468 156 Q468 180 444 174 L449 164" fill="none" stroke="#f8fafc" stroke-width="4" stroke-linecap="round"/>
            <text x="305" y="208" fill="#86efac" font-size="11.5" font-weight="700">3/4–1 oz Silver Spoon + Single 3/0 Inline Hook</text>
          </svg>`;

      case "rig_pompano_2drop":
        return `
          <svg viewBox="0 0 540 260" class="tech-svg" role="img" aria-label="Space Coast 2-Drop Pompano Float Rig">
            <rect width="540" height="260" rx="14" fill="#0d2235"/>
            <text x="20" y="26" fill="#93c5fd" font-size="12" font-weight="700" letter-spacing="0.08em">SPACE COAST 2-DROP POMPANO FLOAT RIG (36" 20–25 LB FLUORO)</text>
            <!-- Sandy Trough Floor -->
            <path d="M0 228 Q140 218 270 230 T540 222 L540 260 L0 260 Z" fill="#78350f" opacity="0.55"/>
            <!-- Barrel Swivel Top -->
            <rect x="164" y="42" width="12" height="18" rx="4" fill="#94a3b8"/>
            <text x="52" y="55" fill="#cbd5e1" font-size="11">Mainline Braid -> Swivel</text>
            <!-- Vertical 20-25 lb Fluoro Spine -->
            <line x1="170" y1="60" x2="170" y2="205" stroke="#e2e8f0" stroke-width="2.5"/>
            <!-- Upper 4" Dropper Loop -->
            <line x1="170" y1="98" x2="295" y2="98" stroke="#e2e8f0" stroke-width="2.5"/>
            <circle cx="252" cy="98" r="5" fill="#fef08a"/>
            <rect x="262" y="89" width="22" height="18" rx="7" fill="#ec4899" stroke="#fbcfe8" stroke-width="1.5"/>
            <path d="M295 98 Q318 98 318 114 Q318 126 304 123" fill="none" stroke="#38bdf8" stroke-width="3.2" stroke-linecap="round"/>
            <text x="332" y="104" fill="#f472b6" font-size="11.5" font-weight="700">Upper Float + 1/0 Circle (Sand Flea)</text>
            <!-- Lower 4" Dropper Loop -->
            <line x1="170" y1="158" x2="295" y2="158" stroke="#e2e8f0" stroke-width="2.5"/>
            <circle cx="252" cy="158" r="5" fill="#fef08a"/>
            <rect x="262" y="149" width="22" height="18" rx="7" fill="#facc15" stroke="#fef9c3" stroke-width="1.5"/>
            <path d="M295 158 Q318 158 318 174 Q318 186 304 183" fill="none" stroke="#38bdf8" stroke-width="3.2" stroke-linecap="round"/>
            <text x="332" y="164" fill="#fde047" font-size="11.5" font-weight="700">Lower Float + 1/0 Circle (Shrimp + Fishbites)</text>
            <!-- Pyramid / Sputnik Sinker -->
            <polygon points="154,208 186,208 170,242" fill="#94a3b8" stroke="#f8fafc" stroke-width="1.8"/>
            <text x="200" y="222" fill="#7dd3fc" font-size="11.5" font-weight="700">Duo-Lock Snap -> Matched Pyramid or Sputnik</text>
          </svg>`;

      case "rig_goofy_jig":
      case "hook_goofy_jig":
        return `
          <svg viewBox="0 0 540 250" class="tech-svg" role="img" aria-label="Snag-Safe Banana Goofy Jig Over Coquina Rock">
            <rect width="540" height="250" rx="14" fill="#0d2235"/>
            <text x="20" y="26" fill="#93c5fd" font-size="12" font-weight="700" letter-spacing="0.08em">SNAG-SAFE COQUINA REEF RIG · 3/8 OZ GOOFY JIG + TEASER</text>
            <!-- Jagged Coquina Rock Ledges + Sand Pocket -->
            <path d="M0 218 L75 182 L135 215 L235 220 L295 176 L355 218 L445 185 L540 218 L540 250 L0 250 Z" fill="#57534e" stroke="#a8a29e" stroke-width="2"/>
            <text x="34" y="238" fill="#fde68a" font-size="11" font-weight="600">Coquina Ledge</text>
            <text x="155" y="238" fill="#86efac" font-size="11" font-weight="700">Sand Pocket Strike Zone</text>
            <!-- Hopping Trajectory -->
            <path d="M90 135 Q145 70 190 210 Q242 92 315 145" fill="none" stroke="#38bdf8" stroke-width="2" stroke-dasharray="5 4"/>
            <!-- Puff of Sand -->
            <circle cx="190" cy="206" r="14" fill="#fde68a" opacity="0.35"/>
            <!-- Banana Jig Head + Upward Hook -->
            <path d="M302 142 Q325 162 350 144" fill="none" stroke="#facc15" stroke-width="11" stroke-linecap="round"/>
            <path d="M302 142 Q314 152 326 147" fill="none" stroke="#ec4899" stroke-width="11" stroke-linecap="round"/>
            <path d="M348 142 Q368 130 362 110 L355 116" fill="none" stroke="#f8fafc" stroke-width="3.5" stroke-linecap="round"/>
            <text x="342" y="96" fill="#86efac" font-size="11.5" font-weight="700">Upward Hook Rides Above Rock!</text>
          </svg>`;

      case "rig_carolina":
        return `
          <svg viewBox="0 0 540 250" class="tech-svg" role="img" aria-label="Sebastian Inlet Carolina Flounder Rig">
            <rect width="540" height="250" rx="14" fill="#0d2235"/>
            <text x="20" y="26" fill="#93c5fd" font-size="12" font-weight="700" letter-spacing="0.08em">SEBASTIAN INLET CAROLINA FLOUNDER RIG (16" 30–40 LB FLUORO)</text>
            <path d="M0 215 L140 192 L220 218 L540 218 L540 250 L0 250 Z" fill="#475569"/>
            <!-- Mainline + Egg Sinker + Bead + Swivel -->
            <line x1="55" y1="125" x2="235" y2="178" stroke="#94a3b8" stroke-width="2.5"/>
            <ellipse cx="185" cy="163" rx="22" ry="12" transform="rotate(16 185 163)" fill="#cbd5e1" stroke="#f8fafc" stroke-width="1.5"/>
            <circle cx="214" cy="172" r="5" fill="#ef4444"/>
            <rect x="224" y="170" width="16" height="9" rx="4" fill="#64748b"/>
            <text x="108" y="132" fill="#7dd3fc" font-size="11.5" font-weight="700">1–2 oz Sliding Egg + Red Bead</text>
            <!-- 16" Fluoro Leader + Live Finger Mullet -->
            <path d="M240 175 Q315 190 385 168" fill="none" stroke="#e2e8f0" stroke-width="2.5"/>
            <ellipse cx="424" cy="166" rx="38" ry="13" fill="#94a3b8" stroke="#f8fafc" stroke-width="2"/>
            <polygon points="462,166 482,153 476,166 482,179" fill="#64748b"/>
            <text x="315" y="138" fill="#86efac" font-size="11.5" font-weight="700">Live Finger Mullet Hovering Just Off Rock/Sand Seam</text>
          </svg>`;

      case "rig_popping_cork":
        return `
          <svg viewBox="0 0 540 250" class="tech-svg" role="img" aria-label="Indian River Lagoon Popping Cork Rig">
            <rect width="540" height="250" rx="14" fill="#0d2235"/>
            <text x="20" y="26" fill="#93c5fd" font-size="12" font-weight="700" letter-spacing="0.08em">INDIAN RIVER LAGOON CLACKER POPPING CORK (18–24" FLUORO)</text>
            <path d="M0 78 Q90 70 180 78 T360 78 T540 78" fill="none" stroke="#38bdf8" stroke-width="2.5"/>
            <path d="M120 245 Q128 205 118 192 M145 245 Q155 202 148 188 M245 245 Q235 205 248 190 M310 245 Q320 205 312 192" fill="none" stroke="#16a34a" stroke-width="4" stroke-linecap="round"/>
            <text x="60" y="235" fill="#86efac" font-size="11" font-weight="600">IRL Seagrass &amp; Oyster Clumps</text>
            <line x1="230" y1="45" x2="230" y2="112" stroke="#cbd5e1" stroke-width="2.5"/>
            <polygon points="214,62 246,62 238,98 222,98" fill="#facc15" stroke="#fef08a" stroke-width="2"/>
            <circle cx="230" cy="105" r="5" fill="#b45309"/>
            <text x="262" y="70" fill="#fde047" font-size="11.5" font-weight="700">Cupped Clacker Cork ('Chug-Click!')</text>
            <line x1="230" y1="112" x2="230" y2="174" stroke="#e2e8f0" stroke-width="2.2"/>
            <circle cx="230" cy="150" r="3.5" fill="#94a3b8"/>
            <ellipse cx="255" cy="176" rx="26" ry="9" fill="#fda4af" stroke="#fecdd3" stroke-width="1.8"/>
            <text x="292" y="180" fill="#7dd3fc" font-size="11.5" font-weight="700">Suspends Live Shrimp 6" Above Grass!</text>
          </svg>`;

      case "rig_fish_finder":
        return `
          <svg viewBox="0 0 540 255" class="tech-svg" role="img" aria-label="Heavy Surf and Jetty Fish-Finder Slide Rig">
            <rect width="540" height="255" rx="14" fill="#0d2235"/>
            <text x="20" y="26" fill="#93c5fd" font-size="12" font-weight="700" letter-spacing="0.08em">HEAVY SURF &amp; JETTY FISH-FINDER SLIDE RIG (SNOOK &amp; REDFISH)</text>
            <path d="M0 220 Q160 212 330 224 T540 218 L540 255 L0 255 Z" fill="#78350f" opacity="0.55"/>
            <!-- Mainline Braid + Nylon Sinker Slide + Bumper Bead + Heavy Swivel -->
            <line x1="26" y1="108" x2="225" y2="148" stroke="#94a3b8" stroke-width="2.8"/>
            <text x="30" y="95" fill="#cbd5e1" font-size="11">Mainline Braid (Zero Resistance!)</text>
            <!-- Sinker Slide + Duo-Lock + Pyramid Lead -->
            <rect x="166" y="128" width="16" height="14" rx="4" fill="#38bdf8"/>
            <line x1="174" y1="142" x2="174" y2="184" stroke="#cbd5e1" stroke-width="2.2"/>
            <polygon points="156,184 192,184 174,222" fill="#94a3b8" stroke="#f8fafc" stroke-width="1.8"/>
            <text x="64" y="238" fill="#7dd3fc" font-size="11" font-weight="700">Slide + 2–4 oz Pyramid / Sputnik</text>
            <!-- Bumper Bead + 75lb Swivel -->
            <circle cx="212" cy="145" r="6" fill="#f97316" stroke="#fff" stroke-width="1.4"/>
            <rect x="223" y="142" width="18" height="10" rx="4" fill="#64748b"/>
            <!-- 24-30" 40-50lb Fluoro Leader + 4/0 Heavy Inline Circle + Mullet -->
            <path d="M241 147 Q322 164 405 142" fill="none" stroke="#e2e8f0" stroke-width="3"/>
            <text x="255" y="126" fill="#fde047" font-size="11" font-weight="700">24–30" of 40–60 lb Fluoro Leader</text>
            <path d="M405 142 Q436 142 436 164 Q436 182 418 176" fill="none" stroke="#fbbf24" stroke-width="4.2" stroke-linecap="round"/>
            <ellipse cx="464" cy="150" rx="38" ry="13" fill="#cbd5e1" stroke="#f8fafc" stroke-width="1.8"/>
            <polygon points="502,150 520,137 514,150 520,163" fill="#64748b"/>
            <text x="355" y="206" fill="#86efac" font-size="11.5" font-weight="700">4/0 Inline Circle + Live or Cut Mullet</text>
          </svg>`;

      case "rig_weedless":
      case "hook_weedless":
        return `
          <svg viewBox="0 0 540 250" class="tech-svg" role="img" aria-label="Weedless Fluoro Swimbait Coquina and Mangrove Rig">
            <rect width="540" height="250" rx="14" fill="#0d2235"/>
            <text x="20" y="26" fill="#93c5fd" font-size="12" font-weight="700" letter-spacing="0.08em">WEEDLESS SWIMBAIT SEARCH RIG · COQUINA REEFS &amp; MANGROVES</text>
            <!-- Coquina Rocks + Seagrass -->
            <path d="M0 218 L92 184 L165 218 L280 190 L360 218 L540 218 L540 250 L0 250 Z" fill="#475569" stroke="#94a3b8" stroke-width="1.6"/>
            <path d="M410 218 Q418 182 408 168 M435 218 Q446 180 436 165" fill="none" stroke="#16a34a" stroke-width="4" stroke-linecap="round"/>
            <!-- Double Uni -> 30-40lb Fluoro -> Loop Knot -> Weedless Paddle Tail -->
            <line x1="28" y1="120" x2="128" y2="120" stroke="#38bdf8" stroke-width="2.4" stroke-dasharray="5 3"/>
            <circle cx="132" cy="120" r="4.5" fill="#fde047"/>
            <text x="64" y="102" fill="#fde047" font-size="10.5" font-weight="700">Double-Uni Knot</text>
            <line x1="137" y1="120" x2="262" y2="128" stroke="#e2e8f0" stroke-width="2.6"/>
            <text x="156" y="108" fill="#cbd5e1" font-size="11">30" of 30–40 lb Fluoro</text>
            <ellipse cx="272" cy="128" rx="9" ry="5" fill="none" stroke="#e2e8f0" stroke-width="2.2"/>
            <!-- Paddle Tail + Keel Weight + Skin-Hooked Point -->
            <path d="M282 126 Q348 104 428 120 L468 124 L484 106 L490 144 L468 134 Q412 148 338 148 Q295 144 282 126 Z" fill="#f8fafc" stroke="#fde047" stroke-width="2"/>
            <ellipse cx="336" cy="154" rx="15" ry="6" fill="#fbbf24"/>
            <text x="275" y="76" fill="#86efac" font-size="11.5" font-weight="700">Non-Slip Loop + 1/4 oz Belly-Weighted 3/0 EWG (Zero Snags!)</text>
          </svg>`;

      case "rig_knocker":
        return `
          <svg viewBox="0 0 540 255" class="tech-svg" role="img" aria-label="Tight-Piling Sheepshead Knocker Rig">
            <rect width="540" height="255" rx="14" fill="#0d2235"/>
            <text x="20" y="26" fill="#93c5fd" font-size="12" font-weight="700" letter-spacing="0.08em">TIGHT-PILING SHEEPSHEAD KNOCKER RIG (EGG RIGHT ON HOOK)</text>
            <!-- Barnacle-Covered Pier Piling -->
            <rect x="122" y="42" width="58" height="213" rx="6" fill="#57534e" stroke="#a8a29e" stroke-width="2"/>
            <circle cx="178" cy="110" r="6" fill="#d6d3d1"/><circle cx="180" cy="146" r="7" fill="#d6d3d1"/><circle cx="177" cy="184" r="6" fill="#d6d3d1"/>
            <text x="28" y="135" fill="#fde68a" font-size="11" font-weight="700">Pier / Bridge</text>
            <text x="34" y="150" fill="#fde68a" font-size="11" font-weight="700">Barnacles</text>
            <!-- Vertical Fluoro Leader + Free-Sliding Egg Resting Directly on 1/0 3X Hook -->
            <line x1="226" y1="44" x2="226" y2="162" stroke="#e2e8f0" stroke-width="2.6"/>
            <ellipse cx="226" cy="154" rx="11" ry="18" fill="#cbd5e1" stroke="#f8fafc" stroke-width="1.8"/>
            <path d="M226 172 L226 196 Q226 216 248 214 Q262 212 256 196" fill="none" stroke="#38bdf8" stroke-width="4.2" stroke-linecap="round"/>
            <rect x="242" y="192" width="32" height="22" rx="9" fill="#92400e" stroke="#fbbf24" stroke-width="2"/>
            <text x="262" y="106" fill="#cbd5e1" font-size="11.5" font-weight="700">25–30 lb Fluoro Tied Direct (No Swivel to Snag!)</text>
            <text x="262" y="156" fill="#7dd3fc" font-size="11.5" font-weight="700">1/2–1 oz Egg Slides Right to Hook Eye</text>
            <text x="286" y="208" fill="#86efac" font-size="11.5" font-weight="700">1/0 3X Chinu Hook + Fiddler Crab</text>
          </svg>`;

      case "rig_bucktail_flounder":
        return `
          <svg viewBox="0 0 540 250" class="tech-svg" role="img" aria-label="Sebastian Inlet Bucktail Jig and Strip Trailer Rig">
            <rect width="540" height="250" rx="14" fill="#0d2235"/>
            <text x="20" y="26" fill="#93c5fd" font-size="12" font-weight="700" letter-spacing="0.08em">SEBASTIAN ROCK-EDGE FLOUNDER · BUCKTAIL JIG + BELLY STRIP</text>
            <path d="M0 218 L110 182 L185 216 L310 218 L390 184 L540 218 L540 250 L0 250 Z" fill="#475569" stroke="#94a3b8" stroke-width="1.8"/>
            <path d="M88 122 Q165 76 238 206 Q296 112 348 148" fill="none" stroke="#38bdf8" stroke-width="2" stroke-dasharray="5 4"/>
            <!-- Bucktail Head + Deer Hair + Mullet Belly Strip -->
            <ellipse cx="356" cy="148" rx="16" ry="12" fill="#f8fafc" stroke="#ef4444" stroke-width="2"/>
            <circle cx="352" cy="145" r="3.5" fill="#020617"/>
            <path d="M372 142 L438 126 M372 148 L446 148 M372 154 L438 168" stroke="#f8fafc" stroke-width="4" stroke-linecap="round"/>
            <path d="M372 148 Q425 162 478 148" fill="none" stroke="#fda4af" stroke-width="7" stroke-linecap="round"/>
            <path d="M368 144 Q404 140 404 114 L396 120" fill="none" stroke="#38bdf8" stroke-width="3.8" stroke-linecap="round"/>
            <text x="280" y="88" fill="#86efac" font-size="11.5" font-weight="700">3/8–1/2 oz White Bucktail + Upward Hook</text>
            <text x="315" y="196" fill="#fde047" font-size="11.5" font-weight="700">Fluttering Mullet Belly / Shrimp Strip Trailer</text>
          </svg>`;

      case "rig_wire_bluefish":
        return `
          <svg viewBox="0 0 540 255" class="tech-svg" role="img" aria-label="Tooth-Proof Wire-Trace Bluefish Float Rig">
            <rect width="540" height="255" rx="14" fill="#0d2235"/>
            <text x="20" y="26" fill="#93c5fd" font-size="12" font-weight="700" letter-spacing="0.08em">TOOTH-PROOF WIRE-TRACE BLUEFISH FLOAT RIG (SURF TROUGH)</text>
            <path d="M0 222 Q180 212 360 224 T540 218 L540 255 L0 255 Z" fill="#78350f" opacity="0.55"/>
            <!-- Mainline + Sinker Slide + Pyramid + Black Swivel -->
            <line x1="28" y1="152" x2="188" y2="164" stroke="#94a3b8" stroke-width="2.6"/>
            <polygon points="142,182 174,182 158,220" fill="#94a3b8" stroke="#f8fafc" stroke-width="1.8"/>
            <line x1="158" y1="162" x2="158" y2="182" stroke="#cbd5e1" stroke-width="2"/>
            <rect x="188" y="159" width="16" height="10" rx="4" fill="#1e293b" stroke="#cbd5e1" stroke-width="1.4"/>
            <text x="42" y="238" fill="#7dd3fc" font-size="11" font-weight="700">Pyramid + Black Swivel</text>
            <!-- Rising 18" 30-40lb Coated Wire Trace + Cork Float + 3/0 Long-Shank Hook + Cut Mullet -->
            <path d="M204 164 Q282 154 345 108" fill="none" stroke="#94a3b8" stroke-width="3"/>
            <text x="208" y="132" fill="#fde047" font-size="11" font-weight="700">18" 30–40 lb Coated Wire</text>
            <circle cx="335" cy="114" r="6" fill="#ef4444"/>
            <rect x="344" y="92" width="38" height="24" rx="11" fill="#f97316" stroke="#fde047" stroke-width="2"/>
            <path d="M382 104 L436 104 Q464 104 464 128 Q464 146 446 140" fill="none" stroke="#f8fafc" stroke-width="4" stroke-linecap="round"/>
            <polygon points="432,92 488,86 496,132 440,136" fill="#cbd5e1" stroke="#be123c" stroke-width="2"/>
            <text x="310" y="72" fill="#86efac" font-size="11.5" font-weight="700">Float Lifts Cut Mullet Off Crabs + Long-Shank 3/0 Beats Teeth!</text>
          </svg>`;

      case "hook_sheepshead_j":
      case "hook_long_shank_3_0":
      case "hook_circle_1_0":
      case "hook_kahle_1":
      case "hook_circle_4_0":
      default:
        return `
          <svg viewBox="0 0 540 250" class="tech-svg" role="img" aria-label="Space Coast Hook Geometry Reference">
            <rect width="540" height="250" rx="14" fill="#0d2235"/>
            <text x="20" y="28" fill="#93c5fd" font-size="12" font-weight="700" letter-spacing="0.08em">SPACE COAST HOOK GEOMETRY &amp; WIRE GAUGE COMPARISON</text>
            <path d="M72 75 L72 148 Q72 182 101 182 Q123 182 119 162 L112 167" fill="none" stroke="#38bdf8" stroke-width="3.5" stroke-linecap="round"/>
            <text x="42" y="212" fill="#7dd3fc" font-size="11" font-weight="700">1/0 Light Circle</text>
            <text x="40" y="228" fill="#94a3b8" font-size="10">Pompano / Whiting</text>

            <path d="M196 75 L196 136 Q196 186 238 178 Q258 172 248 145" fill="none" stroke="#4ade80" stroke-width="3.5" stroke-linecap="round"/>
            <text x="182" y="212" fill="#86efac" font-size="11" font-weight="700">#1 Wide Kahle</text>
            <text x="176" y="228" fill="#94a3b8" font-size="10">Flounder / Live Bait</text>

            <path d="M322 62 L322 152 Q322 194 360 194 Q388 194 382 166 L374 173" fill="none" stroke="#fbbf24" stroke-width="5" stroke-linecap="round"/>
            <text x="302" y="212" fill="#fde68a" font-size="11" font-weight="700">4/0 2X Circle</text>
            <text x="300" y="228" fill="#94a3b8" font-size="10">Snook / Redfish</text>

            <path d="M446 52 L446 160 Q446 194 480 194 Q504 194 498 164 L490 172" fill="none" stroke="#f87171" stroke-width="4.2" stroke-linecap="round"/>
            <text x="422" y="212" fill="#fca5a5" font-size="11" font-weight="700">3/0 Long-Shank</text>
            <text x="422" y="228" fill="#94a3b8" font-size="10">Bluefish + Wire</text>
          </svg>`;
    }
  }

  // Dynamic SVG renderer showing exact Float/Bead/Lure colors matched to BOTH water tint AND active rig!
  function renderFloatBeadColorSvg(profile, rig) {
    if (!profile) return "";
    const rigId = rig && rig.id ? rig.id : "pompano_2drop";

    // Single-leader / Cork / Lure-specific color diagrams when NOT fishing a 2-drop pompano rig!
    if (rigId === "irl_popping_cork") {
      return `
        <svg viewBox="0 0 540 265" class="tech-svg" role="img" aria-label="Matched Popping Cork and Bead Color Setup">
          <defs>
            <linearGradient id="wcWaterBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#0d2235"/>
              <stop offset="35%" stop-color="${profile.waterSwatch}" stop-opacity="0.62"/>
              <stop offset="100%" stop-color="#091929"/>
            </linearGradient>
          </defs>
          <rect width="540" height="265" rx="14" fill="url(#wcWaterBg)"/>
          <text x="18" y="25" fill="#e0f2fe" font-size="11.5" font-weight="800" letter-spacing="0.06em">
            POPPING CORK COLOR MATCH · ${profile.title.toUpperCase()}
          </text>
          <line x1="160" y1="42" x2="160" y2="195" stroke="#e2e8f0" stroke-width="2.4"/>
          <polygon points="140,62 180,62 170,104 150,104" fill="${profile.topFloat.hex}" stroke="#ffffff" stroke-width="2"/>
          <circle cx="160" cy="114" r="8" fill="${profile.topBead.hex}" stroke="#ffffff" stroke-width="1.8"/>
          <circle cx="160" cy="129" r="7" fill="${profile.bottomBead.hex}" stroke="#ffffff" stroke-width="1.8"/>
          <ellipse cx="192" cy="195" rx="34" ry="11" fill="${profile.bottomFloat.hex}" stroke="#ffffff" stroke-width="1.8"/>
          <text x="215" y="78" fill="#ffffff" font-size="12.5" font-weight="800">Cork Color: ${profile.topFloat.name}</text>
          <text x="215" y="98" fill="#bae6fd" font-size="11" font-weight="600">Clacker Beads: ${profile.topBead.name}</text>
          <text x="242" y="198" fill="#fde047" font-size="11.5" font-weight="700">Under-Cork Lure: ${profile.jigLureMatch}</text>
          <rect x="16" y="220" width="508" height="34" rx="8" fill="rgba(9,25,41,0.78)"/>
          <text x="26" y="241" fill="#93c5fd" font-size="11" font-weight="700">Optional Scent Tip: ${profile.fishGumMatch}</text>
        </svg>`;
    }

    if (rigId === "fish_finder_surf" || rigId === "inlet_carolina_flounder" || rigId === "wire_bluefish_surf") {
      return `
        <svg viewBox="0 0 540 265" class="tech-svg" role="img" aria-label="Matched Single-Leader Bead and Bait-Float Color Setup">
          <defs>
            <linearGradient id="wcWaterBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#0d2235"/>
              <stop offset="35%" stop-color="${profile.waterSwatch}" stop-opacity="0.62"/>
              <stop offset="100%" stop-color="#091929"/>
            </linearGradient>
          </defs>
          <rect width="540" height="265" rx="14" fill="url(#wcWaterBg)"/>
          <text x="18" y="25" fill="#e0f2fe" font-size="11.5" font-weight="800" letter-spacing="0.06em">
            ${rig.name.toUpperCase()} · COLOR MATCH
          </text>
          <line x1="42" y1="132" x2="210" y2="132" stroke="#94a3b8" stroke-width="2.6"/>
          <circle cx="195" cy="132" r="9" fill="${profile.topBead.hex}" stroke="#ffffff" stroke-width="1.8"/>
          <rect x="210" y="127" width="18" height="10" rx="4" fill="#475569"/>
          <line x1="228" y1="132" x2="392" y2="116" stroke="#e2e8f0" stroke-width="2.8"/>
          <circle cx="328" cy="122" r="7.5" fill="${profile.bottomBead.hex}" stroke="#ffffff" stroke-width="1.6"/>
          <rect x="340" y="108" width="40" height="24" rx="11" fill="${profile.topFloat.hex}" stroke="#ffffff" stroke-width="1.8"/>
          <path d="M392 116 Q424 116 424 138 Q424 156 406 150" fill="none" stroke="#38bdf8" stroke-width="4" stroke-linecap="round"/>
          <text x="95" y="98" fill="#ffffff" font-size="12" font-weight="800">Slide / Knot Bumper Bead: ${profile.topBead.name}</text>
          <text x="245" y="82" fill="#fde047" font-size="12" font-weight="800">Optional Bait-Lift Float: ${profile.topFloat.name}</text>
          <rect x="16" y="218" width="508" height="36" rx="8" fill="rgba(9,25,41,0.78)"/>
          <text x="26" y="240" fill="#86efac" font-size="11" font-weight="700">Lifts Cut/Live Bait Off Sand Crabs in ${profile.shortLabel} Water</text>
        </svg>`;
    }

    if (rigId !== "pompano_2drop") {
      return `
        <svg viewBox="0 0 540 265" class="tech-svg" role="img" aria-label="Matched Lure and Jig Color Setup">
          <defs>
            <linearGradient id="wcWaterBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#0d2235"/>
              <stop offset="35%" stop-color="${profile.waterSwatch}" stop-opacity="0.62"/>
              <stop offset="100%" stop-color="#091929"/>
            </linearGradient>
          </defs>
          <rect width="540" height="265" rx="14" fill="url(#wcWaterBg)"/>
          <text x="18" y="25" fill="#e0f2fe" font-size="11.5" font-weight="800" letter-spacing="0.06em">
            LURE &amp; ACCENT COLOR MATCH · ${profile.title.toUpperCase()}
          </text>
          <line x1="55" y1="126" x2="215" y2="126" stroke="#e2e8f0" stroke-width="2.6"/>
          <circle cx="202" cy="126" r="8" fill="${profile.topBead.hex}" stroke="#ffffff" stroke-width="1.8"/>
          <path d="M220 124 Q285 98 375 118 L428 124 L446 102 L454 148 L428 136 Q356 154 275 150 Q232 146 220 124 Z" fill="${profile.topFloat.hex}" stroke="${profile.bottomFloat.hex}" stroke-width="3"/>
          <text x="72" y="76" fill="#ffffff" font-size="13" font-weight="800">Primary Lure / Jig Color: ${profile.jigLureMatch}</text>
          <text x="72" y="96" fill="#bae6fd" font-size="11.5" font-weight="600">Knocker / Bumper Bead Accent: ${profile.topBead.name}</text>
          <rect x="16" y="218" width="508" height="36" rx="8" fill="rgba(9,25,41,0.78)"/>
          <text x="26" y="240" fill="#fde047" font-size="11" font-weight="700">Scent Trailer Option: ${profile.fishGumMatch}</text>
        </svg>`;
    }

    return `
      <svg viewBox="0 0 540 265" class="tech-svg" role="img" aria-label="Matched Float and Bead Color Setup">
        <defs>
          <linearGradient id="wcWaterBg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#0d2235"/>
            <stop offset="35%" stop-color="${profile.waterSwatch}" stop-opacity="0.58"/>
            <stop offset="100%" stop-color="#091929"/>
          </linearGradient>
          <linearGradient id="topFloatGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="${profile.topFloat.hex}"/>
            <stop offset="100%" stop-color="${profile.topFloat.hex2}"/>
          </linearGradient>
          <linearGradient id="botFloatGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="${profile.bottomFloat.hex}"/>
            <stop offset="100%" stop-color="${profile.bottomFloat.hex2}"/>
          </linearGradient>
        </defs>
        <rect width="540" height="265" rx="14" fill="url(#wcWaterBg)"/>
        <text x="18" y="25" fill="#e0f2fe" font-size="11.5" font-weight="800" letter-spacing="0.06em">
          2-DROP POMPANO COLOR MATCH · ${profile.title.toUpperCase()} (${profile.visRange.toUpperCase()})
        </text>

        <!-- Vertical 20-25 lb Fluoro Leader Spine -->
        <line x1="92" y1="44" x2="92" y2="245" stroke="#e2e8f0" stroke-width="2.6"/>
        <text x="22" y="54" fill="#cbd5e1" font-size="10.5" font-weight="700">Fluoro Spine</text>

        <!-- UPPER DROPPER LOOP: Bead + Matched Float + Hook -->
        <line x1="92" y1="96" x2="236" y2="96" stroke="#e2e8f0" stroke-width="2.4"/>
        <!-- Faceted Bead -->
        <circle cx="152" cy="96" r="8.5" fill="${profile.topBead.hex}" stroke="#ffffff" stroke-width="1.8"/>
        <!-- Two-Tone Float -->
        <rect x="167" y="83" width="44" height="26" rx="12" fill="url(#topFloatGrad)" stroke="#ffffff" stroke-width="1.8"/>
        <!-- 1/0 Circle Hook -->
        <path d="M236 96 Q262 96 262 114 Q262 128 246 124" fill="none" stroke="#38bdf8" stroke-width="3.5" stroke-linecap="round"/>
        <text x="280" y="92" fill="#ffffff" font-size="12.5" font-weight="800">Upper Float: ${profile.topFloat.name}</text>
        <text x="280" y="109" fill="#bae6fd" font-size="11" font-weight="600">+ ${profile.topBead.name} (${profile.topFloat.shape})</text>

        <!-- LOWER DROPPER LOOP: Bead + Matched Float + Hook -->
        <line x1="92" y1="176" x2="236" y2="176" stroke="#e2e8f0" stroke-width="2.4"/>
        <circle cx="152" cy="176" r="8.5" fill="${profile.bottomBead.hex}" stroke="#ffffff" stroke-width="1.8"/>
        <rect x="167" y="163" width="44" height="26" rx="12" fill="url(#botFloatGrad)" stroke="#ffffff" stroke-width="1.8"/>
        <path d="M236 176 Q262 176 262 194 Q262 208 246 204" fill="none" stroke="#38bdf8" stroke-width="3.5" stroke-linecap="round"/>
        <text x="280" y="172" fill="#ffffff" font-size="12.5" font-weight="800">Lower Float: ${profile.bottomFloat.name}</text>
        <text x="280" y="189" fill="#bae6fd" font-size="11" font-weight="600">+ ${profile.bottomBead.name} (${profile.bottomFloat.shape})</text>

        <!-- Bottom Bar Summary -->
        <rect x="16" y="218" width="508" height="38" rx="8" fill="rgba(9,25,41,0.78)"/>
        <text x="26" y="234" fill="#fde047" font-size="10.5" font-weight="700">
          FishGum Match: ${profile.fishGumMatch}
        </text>
        <text x="26" y="249" fill="#93c5fd" font-size="10.5" font-weight="700">
          Fishbites Match: ${profile.fishbitesMatch}
        </text>
      </svg>`;
  }

  return { renderDiagram, renderFloatBeadColorSvg };
})();
