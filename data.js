// ============================================================================
// TroughLine — Melbourne Beach & Space Coast Domain Knowledge Base
// ============================================================================
// Why this module exists:
// SandBar uses generic coastal templates that ignore Space Coast geology
// (coquina/worm-rock reefs vs. steep south-Brevard sand troughs), Indian River
// Lagoon micro-tides (~0.2 ft astronomical swing), Sebastian Inlet C-54 runoff,
// and FWC regional harvest closures. Every spot, species, bait, hook, and rig
// below encodes verified Melbourne Beach -> Sebastian Inlet local knowledge.

window.TROUGHLINES_DATA = (() => {
  const HOME_BASE = {
    name: "Melbourne Beach (Ocean Ave & A1A)",
    lat: 28.0683,
    lon: -80.5562
  };

  // 12 Melbourne Beach & Space Coast Spots across Atlantic Surf, Sebastian Inlet, and IRL.
  const SPOTS = [
    {
      id: "ocean_ave_melbeach",
      name: "Ocean Ave Crossover — Melbourne Beach",
      shortName: "Ocean Ave Surf",
      waterType: "SURF",
      lat: 28.0683,
      lon: -80.5562,
      milesFromHome: 0.2,
      driveMin: 2,
      noaaStationId: "8721649",
      noaaStationName: "Cocoa Beach / Port Canaveral Ocean",
      buoyRef: "41113 (Canaveral Nearshore)",
      ndbcBuoyId: "41113",
      surfExposureFactor: 1.0,
      surfguruLabel: "Melbourne Beach / Ocean Ave SurfGuru",
      surfguruUrl: "https://surfguru.com/melbourne-beach-surf-report-live-surf-cam-conditions-forecast/",
      substrate: "sand_shell_hash",
      substrateLabel: "Steep Sand & Shell-Hash Trough",
      snagRisk: 3,
      snagSummary: "Low-moderate snag risk — clean sand/shell trough with rare scattered coquina.",
      snagTip: "Standard 2-drop pompano rig with pyramid or Sputnik lead holds cleanly in the first trough.",
      parking: "Free town street/crossover parking at Ocean Ave & A1A",
      accessNotes: "Narrow, steep beach face drops rapidly into an 8–10 ft trough at high tide within an easy flip cast.",
      speciesAffinity: {
        pompano: 10, whiting: 10, snook: 4, redfish: 3, bluefish: 6,
        sheepshead: 2, black_drum: 5, flounder: 1, seatrout: -20
      }
    },
    {
      id: "spessard_holland",
      name: "Spessard Holland Park (North & South)",
      shortName: "Spessard Holland",
      waterType: "SURF",
      lat: 28.0535,
      lon: -80.5489,
      milesFromHome: 1.2,
      driveMin: 4,
      noaaStationId: "8721649",
      noaaStationName: "Cocoa Beach / Port Canaveral Ocean",
      buoyRef: "41113 (Canaveral Nearshore)",
      ndbcBuoyId: "41113",
      surfExposureFactor: 1.0,
      surfguruLabel: "Spessard Holland SurfGuru",
      surfguruUrl: "https://surfguru.com/spessard-holland-park-surf-report-live-surf-conditions-forecast/",
      substrate: "clean_sand_trough",
      substrateLabel: "Clean Sand Trough & Outer Bar",
      snagRisk: 2,
      snagSummary: "Very low snag risk — cleanest sand bottom near town for multi-rod soaking.",
      snagTip: "Ideal beach to run two sand-spiked pompano rods (one short in the trough, one long on the outer bar edge).",
      parking: "Large free county lots, restrooms & outdoor showers (0.8–1.4 mi S of Ocean Ave)",
      accessNotes: "Defined parallel trough filled with sand fleas and coquina clams; watch for sandbar cuts at low tide.",
      speciesAffinity: {
        pompano: 11, whiting: 10, snook: 4, redfish: 3, bluefish: 9,
        sheepshead: 1, black_drum: 5, flounder: 1, seatrout: -20
      }
    },
    {
      id: "indialantic_coquina",
      name: "Indialantic / Canova Coquina Ledges",
      shortName: "Indialantic Rocks",
      waterType: "SURF",
      lat: 28.0985,
      lon: -80.5695,
      milesFromHome: 2.4,
      driveMin: 6,
      noaaStationId: "8721649",
      noaaStationName: "Cocoa Beach Ocean",
      buoyRef: "41113 (Canaveral Nearshore)",
      ndbcBuoyId: "41113",
      surfExposureFactor: 1.0,
      surfguruLabel: "Indialantic Boardwalk SurfGuru",
      surfguruUrl: "https://surfguru.com/melbourne-beach-surf-report-live-surf-cam-conditions-forecast/",
      substrate: "coquina_worm_reef",
      substrateLabel: "Exposed Coquina & Sabellariid Worm Rock",
      snagRisk: 7,
      snagSummary: "High snag risk — fossilized coquina ledges & worm-rock heads slice light leaders.",
      snagTip: "Avoid dragging multi-hook pyramid rigs blind; cast into sand pockets between ledges or throw single jigs / swimbaits on 40 lb fluoro.",
      parking: "Boardwalk metered parking (Indialantic) or free at Canova Beach Park",
      accessNotes: "Rock ledges hold crabs, shrimp, sheepshead, and big cruising snook at dawn/dusk during clean water.",
      speciesAffinity: {
        pompano: 4, whiting: 5, snook: 11, redfish: 5, bluefish: 8,
        sheepshead: 11, black_drum: 7, flounder: 3, seatrout: -18
      }
    },
    {
      id: "coconut_point",
      name: "Coconut Point (Val M. Steele Park)",
      shortName: "Coconut Point",
      waterType: "SURF",
      lat: 28.0222,
      lon: -80.5360,
      milesFromHome: 3.3,
      driveMin: 7,
      noaaStationId: "8721649",
      noaaStationName: "Cocoa Beach Ocean",
      buoyRef: "41113 / 41114 Bracket",
      ndbcBuoyId: "41113",
      surfExposureFactor: 1.0,
      surfguruLabel: "Spessard / South MelBeach SurfGuru",
      surfguruUrl: "https://surfguru.com/spessard-holland-park-surf-report-live-surf-conditions-forecast/",
      substrate: "patchy_coquina",
      substrateLabel: "Sand Bars + Patchy Low-Tide Coquina",
      snagRisk: 4,
      snagSummary: "Moderate snag risk — mostly sand troughs with isolated low-tide coquina outcrops.",
      snagTip: "Scout exposed rock patches at low water, then fish the clean sand rip-cuts between surfer breaks on incoming high.",
      parking: "Free 37-acre county park at 3535 S A1A; restrooms, showers, 2 crossovers",
      accessNotes: "Northern boundary of Archie Carr NWR; unguarded natural beach where walking with a light rod pays off.",
      speciesAffinity: {
        pompano: 9, whiting: 9, snook: 8, redfish: 5, bluefish: 9,
        sheepshead: 5, black_drum: 5, flounder: 2, seatrout: -20
      }
    },
    {
      id: "ponce_landing",
      name: "Juan Ponce de Leon Landing",
      shortName: "Ponce Landing",
      waterType: "SURF",
      lat: 28.0068,
      lon: -80.5297,
      milesFromHome: 4.1,
      driveMin: 8,
      noaaStationId: "8721649",
      noaaStationName: "Cocoa Beach Ocean",
      buoyRef: "41113 / 41114 Bracket",
      ndbcBuoyId: "41113",
      surfExposureFactor: 1.02,
      surfguruLabel: "Melbourne Beach SurfGuru",
      surfguruUrl: "https://surfguru.com/melbourne-beach-surf-report-live-surf-cam-conditions-forecast/",
      substrate: "sand_shell_hash",
      substrateLabel: "Wide Low-Tide Sand & Shell Trough",
      snagRisk: 3,
      snagSummary: "Low-moderate snag risk — wide 50–75 ft low-tide beach makes trough mapping easy.",
      snagTip: "Arrive 2 hours before high tide to spot dark-water cuts in the outer bar.",
      parking: "Free county park (~40 spaces), restrooms & dune walkover at 4005 S A1A",
      accessNotes: "Less crowded than town crossovers; strong winter pompano and whiting corridor.",
      speciesAffinity: {
        pompano: 10, whiting: 9, snook: 7, redfish: 4, bluefish: 10,
        sheepshead: 3, black_drum: 5, flounder: 2, seatrout: -20
      }
    },
    {
      id: "bonsteel_park",
      name: "Bonsteel Park (Archie Carr NWR)",
      shortName: "Bonsteel Park",
      waterType: "SURF",
      lat: 27.9016,
      lon: -80.4712,
      milesFromHome: 12.5,
      driveMin: 19,
      noaaStationId: "8722004",
      noaaStationName: "Sebastian Inlet / South Brevard Ocean",
      buoyRef: "41114 (Fort Pierce Nearshore)",
      ndbcBuoyId: "41114",
      surfExposureFactor: 1.06,
      surfguruLabel: "Spanish House / Bonsteel SurfGuru",
      surfguruUrl: "https://surfguru.com/spanish-house-surf-report-live-surf-conditions-forecast/",
      substrate: "sand_shell_hash",
      substrateLabel: "Deep 10–12 ft Shorebreak Trough",
      snagRisk: 3,
      snagSummary: "Low-moderate snag risk — steep slope drops straight into a 10–12 ft trough.",
      snagTip: "Don't overcast! At high tide the prime pompano & snook highway is only 15–30 yards off the wet sand.",
      parking: "Free county lot (~25 spaces) & restrooms at 8455 S A1A next to Barrier Island Center",
      accessNotes: "Heart of the south-Brevard pompano & surf-snook run, 3 miles north of Sebastian Inlet.",
      speciesAffinity: {
        pompano: 12, whiting: 10, snook: 10, redfish: 6, bluefish: 11,
        sheepshead: 4, black_drum: 6, flounder: 3, seatrout: -18
      }
    },
    {
      id: "ambersands_reef",
      name: "Ambersands Beach Access (Refuge Reef)",
      shortName: "Ambersands Reef",
      waterType: "SURF",
      lat: 27.8765,
      lon: -80.4582,
      milesFromHome: 14.1,
      driveMin: 21,
      noaaStationId: "8722004",
      noaaStationName: "Sebastian Inlet / South Brevard Ocean",
      buoyRef: "41114 (Fort Pierce Nearshore)",
      ndbcBuoyId: "41114",
      surfExposureFactor: 1.06,
      surfguruLabel: "Spanish House / Ambersands SurfGuru",
      surfguruUrl: "https://surfguru.com/spanish-house-surf-report-live-surf-conditions-forecast/",
      substrate: "coquina_worm_reef",
      substrateLabel: "Nearshore Coquina & Worm-Rock Reef",
      snagRisk: 8,
      snagSummary: "Very high snag risk — inshore reef eats bottom pyramid rigs on nearly every retrieve.",
      snagTip: "Skip multi-drop sinker rigs here; work Goofy Jigs, bucktails, or topwater/swimbaits above the reef.",
      parking: "Small roadside crossover parking along S A1A north of Sebastian Inlet",
      accessNotes: "Magnet for big surf snook, sheepshead, Spanish mackerel, and reef-edge pompano.",
      speciesAffinity: {
        pompano: 5, whiting: 5, snook: 12, redfish: 6, bluefish: 10,
        sheepshead: 10, black_drum: 6, flounder: 3, seatrout: -18
      }
    },
    {
      id: "sebastian_north_jetty",
      name: "Sebastian Inlet — North Jetty & Surf Pocket",
      shortName: "Sebastian N. Jetty",
      waterType: "INLET",
      lat: 27.8615,
      lon: -80.4468,
      milesFromHome: 15.5,
      driveMin: 23,
      noaaStationId: "8722004",
      noaaStationName: "Sebastian Inlet Bridge",
      buoyRef: "41114 (Fort Pierce Nearshore)",
      ndbcBuoyId: "41114",
      surfExposureFactor: 1.16,
      surfguruLabel: "Sebastian Inlet First Peak SurfGuru",
      surfguruUrl: "https://surfguru.com/sebastian-inlet-surf-report-live-surf-cam-conditions-forecast/",
      substrate: "jetty_boulders",
      substrateLabel: "Granite Jetty Rocks + Clean North Surf Pocket",
      snagRisk: 9,
      snagSummary: "Extreme snag risk on jetty rocks (9/10); Low risk (3/10) in the North Surf sand pocket.",
      snagTip: "Use 40–60 lb leader & pin/croaker/bucktail on the rocks; fish standard pompano rigs on the north beach side.",
      parking: "Sebastian Inlet State Park ($8/vehicle, $4 single occupant; open 24/7)",
      accessNotes: "Incoming tide pushes clean, salty ocean water down from Melbourne Beach — best choice when lagoon runoff is dirty.",
      speciesAffinity: {
        pompano: 9, whiting: 7, snook: 14, redfish: 13, bluefish: 12,
        sheepshead: 11, black_drum: 12, flounder: 8, seatrout: 2
      }
    },
    {
      id: "sebastian_south_jetty",
      name: "Sebastian Inlet — South Jetty, Bridge & T-Dock",
      shortName: "Sebastian S. / T-Dock",
      waterType: "INLET",
      lat: 27.8582,
      lon: -80.4485,
      milesFromHome: 16.0,
      driveMin: 25,
      noaaStationId: "8722004",
      noaaStationName: "Sebastian Inlet Bridge",
      buoyRef: "41114 (Fort Pierce Nearshore)",
      ndbcBuoyId: "41114",
      surfExposureFactor: 1.05,
      surfguruLabel: "Sebastian Inlet SurfGuru Cam",
      surfguruUrl: "https://surfguru.com/sebastian-inlet-surf-report-live-surf-cam-conditions-forecast/",
      substrate: "jetty_boulders",
      substrateLabel: "Broken Rock/Sand Pockets & Bridge Pilings",
      snagRisk: 8,
      snagSummary: "High snag risk — boulders, bridge fender pilings, and shoreline riprap.",
      snagTip: "For winter doormat flounder, bounce live finger mullet or mud minnows right at your feet along the rock-sand transition!",
      parking: "Sebastian Inlet State Park South Entrance (just across A1A inlet bridge)",
      accessNotes: "#1 Space Coast December flounder & sheepshead zone along shoreline from bridge west to T-Dock. Watch south-flowing stained water on outgoing tide.",
      speciesAffinity: {
        pompano: 8, whiting: 6, snook: 11, redfish: 10, bluefish: 9,
        sheepshead: 13, black_drum: 12, flounder: 15, seatrout: 4
      }
    },
    {
      id: "melbeach_pier_irl",
      name: "Historic Melbourne Beach Pier (Lagoon)",
      shortName: "Mel Beach Pier (IRL)",
      waterType: "IRL",
      lat: 28.0672,
      lon: -80.5639,
      milesFromHome: 0.4,
      driveMin: 2,
      noaaStationId: "8721843",
      noaaStationName: "Melbourne Causeway (Indian River)",
      buoyRef: "IRL Sheltered (No Ocean Swell)",
      ndbcBuoyId: "41113",
      surfExposureFactor: 0.0,
      surfguruLabel: "Melbourne Beach Ocean Check (SurfGuru)",
      surfguruUrl: "https://surfguru.com/melbourne-beach-surf-report-live-surf-cam-conditions-forecast/",
      substrate: "pilings_oyster",
      substrateLabel: "Lagoon Sand/Mud Bottom & Wood Pilings",
      snagRisk: 5,
      snagSummary: "Moderate snag risk — barnacle-encrusted dock & pier pilings.",
      snagTip: "Astronomical tide here is tiny (~0.2 ft); fish wind-driven current streaks, dawn/dusk, or shadow lines with 25–30 lb fluoro.",
      parking: "Free parking at west end of Ocean Ave (Ryckman Park)",
      accessNotes: "2 minutes from home! Sheltered from big E/NE ocean swell; holds trout, catch-&-release reds, black drum, and sheepshead.",
      speciesAffinity: {
        pompano: 1, whiting: -8, snook: 6, redfish: 9, bluefish: 2,
        sheepshead: 10, black_drum: 11, flounder: 6, seatrout: 12
      }
    },
    {
      id: "honest_johns_irl",
      name: "Honest John's Fish Camp / Mullet Creek (IRL)",
      shortName: "Honest John's / Mullet Crk",
      waterType: "IRL",
      lat: 27.9472,
      lon: -80.5034,
      milesFromHome: 9.2,
      driveMin: 14,
      noaaStationId: "8722029",
      noaaStationName: "Sebastian / Central IRL",
      buoyRef: "IRL Backwater (Wind-Protected)",
      ndbcBuoyId: "41114",
      surfExposureFactor: 0.0,
      surfguruLabel: "Spanish House Ocean Check (SurfGuru)",
      surfguruUrl: "https://surfguru.com/spanish-house-surf-report-live-surf-conditions-forecast/",
      substrate: "pilings_oyster",
      substrateLabel: "Mangrove Roots, Oyster Bars & Grass Flats",
      snagRisk: 4,
      snagSummary: "Low-moderate snag risk — overhanging mangrove roots & shallow oyster clumps.",
      snagTip: "Rig soft-plastic paddle tails weedless on a weighted swimbait hook or under a popping cork to glide over grass & oysters.",
      parking: "750 Old Florida Trail, Melbourne Beach (historic fish camp launch, rentals & shoreline/kayak access)",
      accessNotes: "#1 foul-weather refuge when 5–8 ft surf blows out the Atlantic beach. Loaded with winter reds, trout, and laid-up snook.",
      speciesAffinity: {
        pompano: -5, whiting: -15, snook: 10, redfish: 14, bluefish: -12,
        sheepshead: 6, black_drum: 8, flounder: 5, seatrout: 14
      }
    },
    {
      id: "long_point_irl",
      name: "Long Point / Scout Island Spoil Flats (IRL)",
      shortName: "Long Point Flats",
      waterType: "IRL",
      lat: 27.8835,
      lon: -80.4785,
      milesFromHome: 13.8,
      driveMin: 20,
      noaaStationId: "8722004",
      noaaStationName: "Sebastian Inlet / South IRL Flush",
      buoyRef: "South IRL Tidal Flats",
      ndbcBuoyId: "41114",
      surfExposureFactor: 0.0,
      surfguruLabel: "Sebastian Inlet Ocean Check (SurfGuru)",
      surfguruUrl: "https://surfguru.com/sebastian-inlet-surf-report-live-surf-cam-conditions-forecast/",
      substrate: "clean_sand_trough",
      substrateLabel: "Clean Sand Drop-Offs & Seagrass Edges",
      snagRisk: 2,
      snagSummary: "Very low snag risk — clean sandy spoil-island drop-offs and potholes.",
      snagTip: "Bounce pink/chartreuse Goofy Jigs along spoil drop-offs for winter inshore pompano, or work DOA jerkbaits over sand potholes for trout & reds.",
      parking: "Long Point County Park (700 Long Point Rd, Melbourne Beach; day-use fee, piers, shoreline & kayak launch)",
      accessNotes: "Gets clean Atlantic ocean flush from Sebastian Inlet just 2 miles south without the ocean surf chop.",
      speciesAffinity: {
        pompano: 8, whiting: -5, snook: 9, redfish: 12, bluefish: 5,
        sheepshead: 5, black_drum: 7, flounder: 10, seatrout: 14
      }
    }
  ];

  // 8 Target Space Coast Species with monthly curves (Jan..Dec) & 2026 FWC Regulations.
  const SPECIES = [
    {
      id: "pompano",
      name: "Florida Pompano",
      shortName: "Pompano",
      tempIdealMin: 66,
      tempIdealMax: 75,
      tempHardMin: 58,
      tempHardMax: 84,
      // Jan..Dec Space Coast surf abundance (peaks Nov-Jan & Mar-Apr)
      seasonMonths: [92, 82, 95, 88, 60, 35, 30, 32, 45, 68, 90, 96],
      preferredTides: { Incoming: 95, High: 92, Outgoing: 72, Low: 45 },
      nightFriendly: false,
      glareSensitive: false,
      preferredSwellMin: 1.0,
      preferredSwellMax: 3.2,
      dirtyWaterPenalty: 22,
      bottomRigDependent: true,
      fwc2026: {
        status: "OPEN",
        badge: "HARVEST OPEN · 11\" MIN FORK",
        detail: "11\" minimum fork length · 6 fish per person/day · Hook & line only."
      },
      primaryRigId: "pompano_2drop",
      snagSafeRigId: "snag_safe_goofy",
      irlRigId: "snag_safe_goofy",
      topBaits: ["sand_flea", "fish_gum", "shrimp_fishbites", "peeled_shrimp"],
      recommendedHookIds: ["circle_1_0", "kahle_1", "goofy_jig_3_8"]
    },
    {
      id: "snook",
      name: "Common Snook",
      shortName: "Snook",
      tempIdealMin: 72,
      tempIdealMax: 84,
      tempHardMin: 60, // Below 60°F lethal thermal stress threshold!
      tempHardMax: 90,
      seasonMonths: [40, 52, 70, 82, 88, 94, 96, 95, 98, 92, 76, 58],
      preferredTides: { Incoming: 92, Outgoing: 94, High: 78, Low: 50 },
      nightFriendly: true,
      glareSensitive: true,
      preferredSwellMin: 0.3,
      preferredSwellMax: 2.5,
      dirtyWaterPenalty: 18,
      bottomRigDependent: false,
      fwc2026: {
        status: "CLOSING_SOON",
        badge: "ATLANTIC OPEN THRU DEC 14 · CLOSES DEC 15",
        detail: "28\"–32\" slot (pinched tail) · 1/person · Snook permit req. Closed Dec 15–Jan 31 & Jun 1–Aug 31."
      },
      primaryRigId: "fish_finder_surf",
      snagSafeRigId: "weedless_swimbait",
      irlRigId: "weedless_swimbait",
      topBaits: ["finger_mullet", "doa_paddle_tail", "peeled_shrimp"],
      recommendedHookIds: ["inline_circle_4_0", "jighead_1_4"]
    },
    {
      id: "flounder",
      name: "Southern Flounder",
      shortName: "Flounder",
      tempIdealMin: 62,
      tempIdealMax: 74,
      tempHardMin: 52,
      tempHardMax: 85,
      // December inlet migration is peak doormat season!
      seasonMonths: [78, 70, 65, 62, 58, 55, 55, 58, 68, 82, 90, 98],
      preferredTides: { Outgoing: 94, Incoming: 88, Low: 76, High: 68 },
      nightFriendly: true,
      glareSensitive: false,
      preferredSwellMin: 0.2,
      preferredSwellMax: 2.8,
      dirtyWaterPenalty: 14,
      bottomRigDependent: true,
      fwc2026: {
        status: "OPEN",
        badge: "REOPENED DEC 1 · 14\" MIN TOTAL",
        detail: "14\" minimum total length · 5 fish per person/day (Closed Oct 15–Nov 30; OPEN Dec 1!)."
      },
      primaryRigId: "inlet_carolina_flounder",
      snagSafeRigId: "jighead_bucktail_flounder",
      irlRigId: "inlet_carolina_flounder",
      topBaits: ["finger_mullet", "doa_paddle_tail", "peeled_shrimp"],
      recommendedHookIds: ["kahle_1", "jighead_1_4", "inline_circle_4_0"]
    },
    {
      id: "redfish",
      name: "Redfish (Red Drum)",
      shortName: "Redfish",
      tempIdealMin: 64,
      tempIdealMax: 80,
      tempHardMin: 50,
      tempHardMax: 89,
      seasonMonths: [80, 78, 82, 84, 80, 76, 75, 78, 94, 98, 90, 85],
      preferredTides: { Incoming: 92, Outgoing: 88, High: 82, Low: 68 },
      nightFriendly: true,
      glareSensitive: true,
      preferredSwellMin: 0.5,
      preferredSwellMax: 4.0,
      dirtyWaterPenalty: 8,
      bottomRigDependent: false,
      fwc2026: {
        status: "CATCH_RELEASE",
        badge: "IRL REGION: CATCH & RELEASE ONLY",
        detail: "Redfish = Red Drum (exact same species!). Indian River Lagoon region (New Smyrna to Palm Beach): 100% Catch & Release."
      },
      primaryRigId: "fish_finder_surf",
      snagSafeRigId: "weedless_swimbait",
      irlRigId: "irl_popping_cork",
      topBaits: ["finger_mullet", "cut_ladyfish_mullet", "doa_paddle_tail", "peeled_shrimp"],
      recommendedHookIds: ["inline_circle_4_0", "jighead_1_4", "circle_1_0"]
    },
    {
      id: "bluefish",
      name: "Bluefish",
      shortName: "Bluefish",
      tempIdealMin: 62,
      tempIdealMax: 74,
      tempHardMin: 52,
      tempHardMax: 84,
      // Peak winter-spring Melbourne Beach surf & inlet blitzes (Nov–Apr)
      seasonMonths: [92, 94, 95, 86, 62, 42, 36, 38, 52, 74, 88, 92],
      preferredTides: { Incoming: 94, High: 88, Outgoing: 86, Low: 62 },
      nightFriendly: true,
      glareSensitive: false,
      preferredSwellMin: 1.0,
      preferredSwellMax: 4.2,
      dirtyWaterPenalty: 8, // Aggressive surf feeder even in choppy whitewater!
      bottomRigDependent: false,
      fwc2026: {
        status: "OPEN",
        badge: "HARVEST OPEN · 12\" MIN FORK · 3/DAY",
        detail: "12\" minimum fork length · 3 fish per person/day on FL Atlantic coast · Bleed & ice immediately for table fare."
      },
      primaryRigId: "wire_bluefish_surf",
      snagSafeRigId: "silver_spoon_gotcha",
      irlRigId: "silver_spoon_gotcha",
      topBaits: ["cut_ladyfish_mullet", "silver_spoon", "finger_mullet"],
      recommendedHookIds: ["long_shank_3_0", "inline_circle_4_0"]
    },
    {
      id: "sheepshead",
      name: "Sheepshead",
      shortName: "Sheepshead",
      tempIdealMin: 60,
      tempIdealMax: 73,
      tempHardMin: 50,
      tempHardMax: 84,
      seasonMonths: [96, 98, 94, 78, 55, 45, 42, 45, 52, 68, 86, 95],
      preferredTides: { Incoming: 92, High: 88, Outgoing: 84, Low: 60 },
      nightFriendly: false,
      glareSensitive: false,
      preferredSwellMin: 0.2,
      preferredSwellMax: 2.6,
      dirtyWaterPenalty: 12,
      bottomRigDependent: false,
      fwc2026: {
        status: "OPEN",
        badge: "HARVEST OPEN · 12\" MIN TOTAL",
        detail: "12\" minimum total length · 8 fish per person/day · Peak winter jetty & coquina biter."
      },
      primaryRigId: "sheepshead_knocker",
      snagSafeRigId: "sheepshead_knocker",
      irlRigId: "sheepshead_knocker",
      topBaits: ["fiddler_crab", "sand_flea", "peeled_shrimp"],
      recommendedHookIds: ["sheepshead_j_1_0", "circle_1_0"]
    },
    {
      id: "black_drum",
      name: "Black Drum",
      shortName: "Black Drum",
      tempIdealMin: 60,
      tempIdealMax: 74,
      tempHardMin: 50,
      tempHardMax: 85,
      seasonMonths: [94, 92, 86, 75, 60, 52, 50, 52, 62, 76, 88, 95],
      preferredTides: { Incoming: 90, High: 86, Outgoing: 85, Low: 65 },
      nightFriendly: true,
      glareSensitive: false,
      preferredSwellMin: 0.5,
      preferredSwellMax: 3.8,
      dirtyWaterPenalty: 5, // Scent feeder — handles murky winter water well!
      bottomRigDependent: true,
      fwc2026: {
        status: "OPEN",
        badge: "HARVEST OPEN · 14\"–24\" SLOT",
        detail: "14\"–24\" total length slot (may keep 1 fish over 24\") · 5 fish per person/day."
      },
      primaryRigId: "pompano_2drop",
      snagSafeRigId: "sheepshead_knocker",
      irlRigId: "sheepshead_knocker",
      topBaits: ["peeled_shrimp", "sand_flea", "fish_gum", "fiddler_crab"],
      recommendedHookIds: ["circle_1_0", "inline_circle_4_0"]
    },
    {
      id: "whiting",
      name: "Whiting (Southern Kingfish)",
      shortName: "Whiting",
      tempIdealMin: 64,
      tempIdealMax: 79,
      tempHardMin: 54,
      tempHardMax: 87,
      seasonMonths: [88, 86, 90, 92, 85, 78, 75, 76, 82, 88, 92, 90],
      preferredTides: { Incoming: 92, High: 90, Outgoing: 82, Low: 65 },
      nightFriendly: false,
      glareSensitive: false,
      preferredSwellMin: 0.8,
      preferredSwellMax: 3.5,
      dirtyWaterPenalty: 12,
      bottomRigDependent: true,
      fwc2026: {
        status: "OPEN",
        badge: "UNREGULATED · NO SIZE LIMIT",
        detail: "Unregulated species in FL state waters (100 lb aggregate limit) · Sweet, firm white fillets right in the first wash."
      },
      primaryRigId: "pompano_2drop",
      snagSafeRigId: "snag_safe_goofy",
      irlRigId: "sheepshead_knocker",
      topBaits: ["shrimp_fishbites", "fish_gum", "sand_flea", "peeled_shrimp"],
      recommendedHookIds: ["circle_1_0", "kahle_1"]
    },
    {
      id: "seatrout",
      name: "Spotted Seatrout",
      shortName: "Seatrout",
      tempIdealMin: 64,
      tempIdealMax: 78,
      tempHardMin: 52,
      tempHardMax: 87,
      seasonMonths: [88, 86, 92, 94, 88, 78, 74, 74, 80, 86, 90, 90],
      preferredTides: { Incoming: 88, Outgoing: 88, High: 80, Low: 70 },
      nightFriendly: true, // Dock lights at Mel Beach Pier!
      glareSensitive: true,
      preferredSwellMin: 0.0,
      preferredSwellMax: 1.5,
      dirtyWaterPenalty: 16,
      bottomRigDependent: false,
      fwc2026: {
        status: "CATCH_RELEASE",
        badge: "CENTRAL EAST CLOSED NOV–DEC · REOPENS JAN 1",
        detail: "Central East zone closed to harvest Nov 1–Dec 31 (Catch & Release now; reopens Jan 1 at 15\"–19\" slot, 2/day)."
      },
      primaryRigId: "irl_popping_cork",
      snagSafeRigId: "weedless_swimbait",
      irlRigId: "irl_popping_cork",
      topBaits: ["doa_paddle_tail", "peeled_shrimp", "finger_mullet"],
      recommendedHookIds: ["jighead_1_4", "kahle_1"]
    }
  ];

  // Interactive Hook Catalog — every hook chip in the app opens an SVG sheet.
  const HOOKS = {
    circle_1_0: {
      id: "circle_1_0",
      name: "1/0–2/0 Light-Wire Inline Circle",
      sizeLabel: "1/0–2/0 Circle",
      wire: "1X Fine Black Nickel (Owner Mutu Light / Gamakatsu Octopus Circle)",
      gapMm: 11.5,
      whyUse: "Curved point rolls into the corner of a pompano or whiting's small, rubbery mouth while the rod sits unattended in a sand spike.",
      hookupTip: "NEVER swing-set! Reel down steadily until the rod loads up, then lift smoothly. Leave the hook point 100% exposed past the sand flea shell.",
      avoidMistake: "Don't bury the turned-in point inside thick shrimp or Fishbites — if the gap is choked, circle hooks bounce right out.",
      svgType: "hook_circle_1_0"
    },
    kahle_1: {
      id: "kahle_1",
      name: "#1–1/0 Wide-Gap Kahle Hook",
      sizeLabel: "#1 Kahle",
      wire: "Light Wire Wide-Bend (Eagle Claw L141 / Mustad Kahle)",
      gapMm: 13.0,
      whyUse: "Wide throat cradles live finger mullet, mud minnows, or whole sand fleas with maximum exposed gap — deadly for Sebastian flounder & pompano.",
      hookupTip: "For flounder, feel the 'thump-weight', count 5–8 seconds as it turns the mullet head-first, then sweep firmly.",
      avoidMistake: "Don't horse heavy fish around barnacle pilings on thin #1 wire — let the drag work.",
      svgType: "hook_kahle_1"
    },
    goofy_jig_3_8: {
      id: "goofy_jig_3_8",
      name: "3/8 oz Banana 'Goofy' Jig + Teaser",
      sizeLabel: "3/8 oz Goofy Jig",
      wire: "2/0 Heavy Short-Shank O'Shaughnessy (Pink/Yellow or Chartreuse)",
      gapMm: 12.0,
      whyUse: "Puffs sand clouds on the drop to imitate fleeing mole crabs while gliding above coquina rock ledges that snag pyramid sinkers.",
      hookupTip: "Snap-hop 12–18 inches off bottom with slack-line drops; 90% of pompano strikes happen as the jig falls.",
      avoidMistake: "Don't reel straight in — let it puff the sand bottom between hops.",
      svgType: "hook_goofy_jig"
    },
    inline_circle_4_0: {
      id: "inline_circle_4_0",
      name: "4/0–5/0 Heavy Inline Circle",
      sizeLabel: "4/0 Heavy Circle",
      wire: "2X Strong Non-Offset Inline (FWC Reef/Snook/Redfish Safe)",
      gapMm: 17.5,
      whyUse: "Jaw-hooks slot snook and bull redfish cleanly in the hinge so gill plates don't fray your 40–50 lb fluorocarbon leader — and ensures healthy release.",
      hookupTip: "Point the rod tip at the fish when it picks up a live mullet, engage drag, and wind tight until the rod doubles over.",
      avoidMistake: "Using light wire at Sebastian North Jetty — big inlet snook and reds will straighten standard 1X hooks.",
      svgType: "hook_circle_4_0"
    },
    sheepshead_j_1_0: {
      id: "sheepshead_j_1_0",
      name: "1/0 Short-Shank 3X Octopus / Chinu Hook",
      sizeLabel: "1/0 3X Chinu",
      wire: "3X Forged Heavy Cutting Point (Owner Cutting Point / Gamakatsu Octopus)",
      gapMm: 11.0,
      whyUse: "Sheepshead crush crabs and barnacles with human-like molars; short, thick forged wire won't bend or snap between their teeth.",
      hookupTip: "Set the hook BEFORE you think they bit — lift slightly every 10 seconds; if it feels 'mushy' or heavy, set immediately!",
      avoidMistake: "Long-shank Aberdeen hooks get crushed or levered right out of a sheepshead's bony jaw.",
      svgType: "hook_sheepshead_j"
    },
    jighead_1_4: {
      id: "jighead_1_4",
      name: "1/4 oz Weedless Swimbait / Jig Hook",
      sizeLabel: "1/4 oz Weedless",
      wire: "3/0 Wide-Gap Belly-Weighted EWG or 1/4 oz Red Jighead",
      gapMm: 15.0,
      whyUse: "Skims cleanly over Honest John's seagrass/oyster bars and Indialantic coquina ledges without hanging bottom.",
      hookupTip: "Tex-skin the very tip of the hook point into the plastic back groove so floating sargassum weed slides right off.",
      avoidMistake: "Using 1/2 oz heads on 2-ft IRL flats — too heavy plows up slimy bottom muck.",
      svgType: "hook_weedless"
    },
    long_shank_3_0: {
      id: "long_shank_3_0",
      name: "3/0 Long-Shank O'Shaughnessy + Wire Bite Trace",
      sizeLabel: "3/0 Long-Shank + Wire",
      wire: "2X Stainless / Tinned Long-Shank (Mustad 34007 / Eagle Claw) + 30 lb Coated Wire",
      gapMm: 15.5,
      whyUse: "Bluefish have razor-sharp interlocking teeth that snip 20–30 lb fluorocarbon pompano rigs instantly. Long shank + 6\" wire keeps teeth away from your line and fingers.",
      hookupTip: "Keep steady rod tension — jumping surf bluefish throw slack-line hooks easily! Use long-nose pliers at the beach.",
      avoidMistake: "Never lip-grip a bluefish with your thumb!",
      svgType: "hook_long_shank_3_0"
    }
  };

  // Interactive Bait Catalog — tapping any bait row opens an SVG hook-placement diagram!
  const BAITS = {
    sand_flea: {
      id: "sand_flea",
      name: "Live Sand Fleas (Mole Crabs)",
      tag: "#1 Melbourne Beach Pompano Candy",
      whereToGet: "Rake the receding wave wash at low tide (look for V-ripples in wet sand at Spessard Holland / Bonsteel) or buy blanched/live at Whitey's Bait & Tackle.",
      riggingSteps: [
        "Hold the sand flea belly-up — bonus points if she has bright orange roe (eggs) tucked under the tail flap.",
        "Push your 1/0 circle or #1 Kahle hook point UP through the underside swimmerets (diggers) between the back legs.",
        "Rotate the curve cleanly out through the center of the top carapace shell so the barb & point stand completely proud.",
        "Optional killer combo: slide a 1/2\" pink or orange Fishbites triangle onto the shank BEFORE hooking the flea to lock it on in heavy surf."
      ],
      proTip: "Never push the hook top-down through the hard shell first — it cracks the carapace and washes off on your first 60-yard cast.",
      svgType: "bait_sand_flea"
    },
    fish_gum: {
      id: "fish_gum",
      name: "FishGum & Fishbites Scent Strips",
      tag: "Real Crustacean Puree (FishGum) + Mesh Strips (Fishbites)",
      whereToGet: "Whitey's Bait & Tackle on A1A in Melbourne Beach, local surf shops, or Amazon (FishGum Pomp Candy / Fleasicle / Fleaclipse + Fishbites E-Z Flea & Shrimp).",
      riggingSteps: [
        "FISHGUM (Fold & Double-Hook): Cut a 3/8\" × 3/4\" strip of FishGum, fold it in half into a plump 'pillow', and pierce through both layers of cotton mesh so it won't spin in the current.",
        "FISHBITES (Pennant or Collar): Cut a 1/2\" triangle pennant and hook once near the wide end — choose 'Fast Acting' (red bag) below 65°F winter cold snaps, or 'Longer Lasting' (blue bag) in 68°F+ surf.",
        "COCKTAIL LOCK: Slide a small 1/4\" square of FishGum or Fishbites onto the point AFTER hooking a live sand flea or fresh shrimp to lock natural bait through 70-yard casts!",
        "CRITICAL CIRCLE HOOK RULE: Push the strip down onto the bend/shank so the turned-in circle hook gap & point stay 100% unobstructed."
      ],
      proTip: "FishGum combines real shrimp, crab, clam & sand flea puree — keep the zip-pouch in the shade or top of your cooler so direct Florida sun doesn't soften the gel!",
      svgType: "bait_fish_gum"
    },
    shrimp_fishbites: {
      id: "shrimp_fishbites",
      name: "Fresh Peeled Shrimp + FishGum / Fishbites",
      tag: "High-Scent Trough Cocktail",
      whereToGet: "Fresh table/bait shrimp (never grey refrozen mush!) tipped with FishGum (Pomp Candy / Fleasicle) or Fishbites.",
      riggingSteps: [
        "Peel the shell off fresh dead shrimp and cut into thumbnail-sized (3/4\") chunks — pompano and whiting have small mouths!",
        "Thread the shrimp chunk straight onto the 1/0 circle hook shank leaving the gap & point wide open.",
        "Cut a 3/8\" square of FishGum or pennant of Fishbites (matched to today's water color!) and impale it right behind the barb as a scent-and-bait stopper.",
        "Even if pickers strip the shrimp in 3 minutes, the FishGum / Fishbites keeps fishing in the trough."
      ],
      proTip: "Lightly salt leftover fresh peeled shrimp in kosher salt on ice — toughens the meat 3x so it survives long casts.",
      svgType: "bait_shrimp_fishbites"
    },
    finger_mullet: {
      id: "finger_mullet",
      name: "Live Finger Mullet (3\"–5\")",
      tag: "#1 Sebastian Flounder, Snook & Redfish Bait",
      whereToGet: "Cast-net shallow lagoon coves, Ryckman Park shoreline, or Sebastian tide pool / north beach wash.",
      riggingSteps: [
        "SURF / CALM FLAT (Nose-Hook): Pass hook UP from under the chin straight out between the nostrils (never hit the dark brain spot behind the eyes!).",
        "JETTY / CURRENT RIP ( Collar / Anal-Fin): Hook lightly under the dorsal or behind the anal vent when pitching up-current so the mullet swims frantically downward.",
        "SEBASTIAN FLOUNDER: Nose-hook on an 18\" fluorocarbon Carolina leader behind a 1–2 oz egg sinker and walk it slowly along rock-sand edges."
      ],
      proTip: "Keep an aerator stone running — crisp, lively silver mullet outfish sluggish grey ones 5-to-1 on slot snook.",
      svgType: "bait_finger_mullet"
    },
    fiddler_crab: {
      id: "fiddler_crab",
      name: "Live Fiddler / Mud Crab",
      tag: "#1 Jetty & Pier Sheepshead Bait",
      whereToGet: "Local Space Coast tackle shops (Whitey's / Sebastian bait shops) or flip rocks/mangrove mud edges.",
      riggingSteps: [
        "Pinch off the single oversized claw (leave all walking legs attached for natural movement).",
        "Insert the 1/0 3X short-shank hook UP into the bottom corner socket where a back leg meets the body.",
        "Bring the sharp cutting point cleanly out the top corner edge of the carapace — never straight through the middle heart cavity.",
        "Drop straight down within 6 inches of barnacle pilings or jetty rocks."
      ],
      proTip: "Chum by scraping a few barnacles off the piling at Melbourne Beach Pier or T-Dock with a flat shovel first!",
      svgType: "bait_fiddler_crab"
    },
    peeled_shrimp: {
      id: "peeled_shrimp",
      name: "Live Select Shrimp (Horn-Hooked)",
      tag: "Universal Lagoon, Pier & Inlet Producer",
      whereToGet: "Any Melbourne / Causeway / A1A live-shrimp tank.",
      riggingSteps: [
        "Hold the shrimp up to the sunlight — notice the darkspot (brain/organs) inside the head and the clear window right in front of it.",
        "Slide a #1 Kahle or 1/0–2/0 circle hook sideways through that CLEAR gap just beneath the horn (rostrum).",
        "Avoid the dark brain spot completely — a clean horn-hooked shrimp kicks naturally under a popping cork or free-line for 20+ minutes!",
        "For bottom-casting in surf, pinch the tail fan off and thread tail-first instead so it flies aerodynamic."
      ],
      proTip: "Pinching off the tail fan releases an instant scent plume on IRL grass flats for redfish and seatrout.",
      svgType: "bait_live_shrimp"
    },
    doa_paddle_tail: {
      id: "doa_paddle_tail",
      name: "3\"–4\" Soft Plastic Paddle Tail / Jerkbait",
      tag: "Snag-Free Coquina & IRL Search Lure",
      whereToGet: "DOA CAL Shad, Z-Man DieZel MinnowZ, or Flair Hawk (Pearl White, Gold Rush, or Rootbeer/Chartreuse).",
      riggingSteps: [
        "Measure the hook bend against the plastic body so the exit point lands squarely on top without bunching.",
        "For weedless EWG rigging (Honest John's / Canova rocks): insert 1/4\" into nose, exit chin, slide up eye, twist 180°, and pass straight through belly.",
        "Tex-pose the point flush in the dorsal slot so sargassum grass and coquina fuzz slide right past."
      ],
      proTip: "Clean Atlantic water = Pearl/Silver; Tannic IRL tea-colored water = Gold Flake or Rootbeer/Chartreuse tail.",
      svgType: "bait_paddle_tail"
    },
    cut_ladyfish_mullet: {
      id: "cut_ladyfish_mullet",
      name: "Fresh Cut Mullet / Ladyfish Steak",
      tag: "Rough-Surf Bull Redfish & Bluefish Magnet",
      whereToGet: "Freshly caught surf mullet or ladyfish sliced on a bait board (bleed immediately for maximum scent).",
      riggingSteps: [
        "Slice diagonal 1.5\" steaks leaving tough scaly skin on both sides so the hook holds in pounding 4-ft surf.",
        "Pass a 4/0–5/0 inline circle hook once cleanly through the upper corner of skin & backbone.",
        "Leave 70% of the hook bend completely exposed so the circle hook rolls into the jaw hinge."
      ],
      proTip: "Ladyfish is oily and bloody — the #1 scent beacon when NE winds turn south-Brevard surf cloudy.",
      svgType: "bait_cut_mullet"
    },
    silver_spoon: {
      id: "silver_spoon",
      name: "Silver / Gold Casting Spoon or Gotcha Plug",
      tag: "#1 Surf & Jetty Blitz Lure (Bluefish & Mackerel)",
      whereToGet: "1 oz Acme Kastmaster, Sea Striker Surf Spoon, Johnson Silver Minnow, or 7/8 oz Gotcha Plug.",
      riggingSteps: [
        "Tie 24\" of 30–40 lb fluorocarbon to mainline, then add a short 5\" trace of #3 single-strand dark wire (or 50–60 lb mono) via small black barrel swivel.",
        "Avoid bright brass/silver swivels ahead of the lure — toothy bluefish & mackerel strike shiny swivels and cut your mainline!",
        "Swap treble hooks for a single 2/0–3/0 inline hook for safer surf unhooking and fewer coquina rock snags."
      ],
      proTip: "Retrieve fast in the top half of the water column when birds and bait showers erupt off Spessard Holland or Sebastian North Jetty.",
      svgType: "bait_silver_spoon"
    }
  };

  // Interactive Rig Catalog — dynamically selected by species + surf + snag risk + locker!
  const RIGS = {
    pompano_2drop: {
      id: "pompano_2drop",
      name: "Space Coast 2-Drop Pompano Float Rig",
      bestFor: "Clean sand troughs (Ocean Ave, Spessard Holland, Ponce, Bonsteel)",
      snagRating: "Best for Snag Risk 1–4 (Clean Sand / Shell)",
      leaderSpec: "20–25 lb Fluorocarbon · Two 4\" dropper loops spaced 14\" apart · Fluorescent pink/yellow floats + beads",
      knotIds: ["dropper_loop", "improved_clinch"],
      lockerReqIds: ["rod_surf_9_10", "rig_pompano_floats", "hook_circle_small"],
      tieSteps: [
        "Cut 36\" of 20–25 lb fluorocarbon. Tie a small swivel at the top and a duo-lock sinker snap at the bottom.",
        "Tie two 4\" T-standoff Dropper Loops 12\" below the swivel and 12\" above the sinker snap so hooks never tangle.",
        "Pinch one loop, slide on a 6mm bead + foam pompano float (keeps bait above sand crabs!), then loop-to-loop attach your 1/0 circle hook.",
        "Clip on the live-condition-matched Pyramid or Sputnik sinker below."
      ],
      svgType: "rig_pompano_2drop"
    },
    snag_safe_goofy: {
      id: "snag_safe_goofy",
      name: "Snag-Safe Banana 'Goofy' Jig + Teaser",
      bestFor: "Coquina rock beaches (Indialantic, Ambersands), Sebastian North Surf & Long Point drop-offs",
      snagRating: "Built for High Snag Risk 5–8 (Glides over Coquina Reefs)",
      leaderSpec: "20–30 lb Fluorocarbon (30\") · Single upward-riding 3/8 oz Goofy Jig + optional feather teaser",
      knotIds: ["uni_to_uni", "non_slip_loop"],
      lockerReqIds: ["rod_light_7_8", "lure_goofy_jigs"],
      tieSteps: [
        "Join 10–15 lb braid mainline to 30\" of 20–30 lb fluorocarbon using a slim Uni-to-Uni knot.",
        "Tie a Non-Slip Loop Knot to the eye of a 3/8 oz pink/yellow Goofy Jig (thread teaser loop onto the eye before closing).",
        "Upward-pointing hook rides above coquina rock heads while hopping sand pockets between waves."
      ],
      svgType: "rig_goofy_jig"
    },
    inlet_carolina_flounder: {
      id: "inlet_carolina_flounder",
      name: "Sebastian Inlet Carolina Flounder & Jetty Rig",
      bestFor: "Sebastian South Jetty, Bridge Pilings, T-Dock & Inlet Channel Edges",
      snagRating: "Tuned for Rock-Sand Pockets (Short 14–18\" Abrasion Leader)",
      leaderSpec: "30–40 lb Fluorocarbon leader (16\") · Sliding 1–2 oz Egg Sinker + Glass Bead + Barrel Swivel",
      knotIds: ["improved_clinch", "uni_to_uni"],
      lockerReqIds: ["rod_light_7_8", "weight_egg", "hook_kahle_circle"],
      tieSteps: [
        "Slide a 1–2 oz egg sinker and protective bead onto your braid mainline above a #5 black barrel swivel.",
        "Tie 14–18\" of 30–40 lb fluorocarbon leader to a #1 Kahle or 3/0 circle hook.",
        "Nose-hook a live finger mullet or mud minnow and hop it inches at a time tight along the rock-to-sand transition right near your feet."
      ],
      svgType: "rig_carolina"
    },
    fish_finder_surf: {
      id: "fish_finder_surf",
      name: "Heavy Surf & Jetty Fish-Finder Slide Rig",
      bestFor: "Trough Snook, Bull Redfish, Big Black Drum & Inlet Current",
      snagRating: "Moderate Snag Tolerance (Use 40–60 lb Fluoro near Coquina/Jetty)",
      leaderSpec: "40–50 lb Fluorocarbon (24–30\") · Heavy Sinkerslide on mainline · 4/0–5/0 Inline Circle",
      knotIds: ["uni_to_uni", "non_slip_loop"],
      lockerReqIds: ["rod_surf_9_10", "weight_pyramid", "hook_circle_heavy"],
      tieSteps: [
        "Thread a nylon fish-finder sinker slide + bead onto mainline so big snook/reds feel zero lead resistance when picking up bait.",
        "Tie a heavy 75-lb barrel swivel, then 24–30\" of 40–50 lb fluorocarbon (upgrade to 60 lb at Indialantic coquina or Sebastian North Jetty!).",
        "Finish with a 4/0–5/0 inline circle hook for clean corner-jaw hookups."
      ],
      svgType: "rig_fish_finder"
    },
    irl_popping_cork: {
      id: "irl_popping_cork",
      name: "Indian River Lagoon Popping-Cork Float Rig",
      bestFor: "Melbourne Beach Pier, Honest John's Grass Flats & Long Point Seatrout/Reds",
      snagRating: "Snag-Proof Above Grass & Oyster Bars (Suspends Bait Off Bottom)",
      leaderSpec: "20 lb Fluorocarbon (18–24\" under cork depending on flat depth) · Cupped Clacker Cork",
      knotIds: ["non_slip_loop", "improved_clinch"],
      lockerReqIds: ["rod_light_7_8", "float_popping_cork", "hook_kahle_circle"],
      tieSteps: [
        "Tie mainline to the top brass swivel of a cupped clacker popping cork.",
        "Tie 18–24\" of 20 lb fluorocarbon to the bottom cork swivel so bait hovers 6\" above seagrass & oysters.",
        "Add a small split-shot 6\" above a #1 Kahle hook (for live horn-hooked shrimp) OR tie directly to a 1/8 oz jighead + paddle tail.",
        "Pop briskly twice every 8 seconds — mimics snapping shrimp and feeding trout!"
      ],
      svgType: "rig_popping_cork"
    },
    weedless_swimbait: {
      id: "weedless_swimbait",
      name: "Weedless Fluoro Swimbait / Coquina Search Rig",
      bestFor: "Cruising Surf Snook, Honest John's Mangroves & Ambersands Reef",
      snagRating: "Maximum Snag Immunity (9/10 — Rides Over Rocks, Roots & Weed)",
      leaderSpec: "30–40 lb Fluorocarbon (30\") · Non-Slip Loop Knot · 3/0 Weighted Weedless EWG",
      knotIds: ["uni_to_uni", "non_slip_loop"],
      lockerReqIds: ["rod_light_7_8", "lure_soft_plastics"],
      tieSteps: [
        "Connect 10–20 lb braid to 30\" of 30–40 lb fluorocarbon via a compact Uni-to-Uni knot so it flies smoothly through rod guides.",
        "Tie a Non-Slip Loop Knot to a 1/4 oz belly-weighted weedless swimbait hook.",
        "Rig a 3.5\"–4\" paddle tail straight and skin-hook the point into the back slot."
      ],
      svgType: "rig_weedless"
    },
    sheepshead_knocker: {
      id: "sheepshead_knocker",
      name: "Tight-Piling Sheepshead Knocker Rig",
      bestFor: "Melbourne Beach Pier Pilings, Sebastian T-Dock & Coquina Pockets",
      snagRating: "Vertical Drop Rig — Egg Sinker Slides Right to the Hook",
      leaderSpec: "25–30 lb Fluorocarbon (18\") · Free-sliding 1/2–1 oz Egg Sinker right on top of 1/0 3X Hook",
      knotIds: ["uni_to_uni", "improved_clinch"],
      lockerReqIds: ["rod_light_7_8", "weight_egg", "hook_sheepshead"],
      tieSteps: [
        "Tie 24\" of 25–30 lb abrasion-resistant fluorocarbon directly to braid with a Uni-to-Uni knot (no bulky swivel to catch barnacles).",
        "Slide a 1/2–1 oz egg sinker directly onto the fluorocarbon leader so it rests right on the eye of the 1/0 3X short-shank hook.",
        "Lower vertically down the shadow side of pier pilings or jetty rocks with a fiddler crab or sand flea."
      ],
      svgType: "rig_knocker"
    },
    jighead_bucktail_flounder: {
      id: "jighead_bucktail_flounder",
      name: "Bucktail / Jig + Cut-Strip Trailer",
      bestFor: "High-snag Sebastian Inlet rocks & channel edges",
      snagRating: "Single Upward Hook — Bounces Cleanly Over Broken Rock",
      leaderSpec: "30 lb Fluorocarbon · 3/8–1/2 oz White Spro Bucktail + Shrimp/Mullet Strip",
      knotIds: ["uni_to_uni", "non_slip_loop"],
      lockerReqIds: ["rod_light_7_8", "lure_soft_plastics"],
      tieSteps: [
        "Tie 30\" of 30 lb fluorocarbon to mainline.",
        "Attach a 3/8–1/2 oz white bucktail jig via Non-Slip Loop Knot and tip with a thin belly strip of mullet or peeled shrimp.",
        "Hop slowly down-current along broken rock-sand transitions."
      ],
      svgType: "rig_bucktail_flounder"
    },
    wire_bluefish_surf: {
      id: "wire_bluefish_surf",
      name: "Tooth-Proof Wire-Trace Bluefish Float Rig",
      bestFor: "Melbourne Beach, Spessard, Ponce & Bonsteel Surf Troughs",
      snagRating: "Cork Float Suspends Cut Mullet Above Bottom Crabs & Shell",
      leaderSpec: "30–40 lb Nylon-Coated Wire (18\") · High-Vis Cigar/Oval Float + Bead · 3/0 Long-Shank Hook",
      knotIds: ["improved_clinch", "uni_to_uni"],
      lockerReqIds: ["rod_surf_9_10", "weight_pyramid"],
      tieSteps: [
        "Thread a fish-finder sinker slide + bead onto mainline above a black #5 barrel swivel (never bright silver swivels!).",
        "Attach 18\" of 30–40 lb nylon-coated wire (figure-8 knot or crimp sleeve) with a fluorescent cork float pegged 2\" ahead of a 3/0 long-shank hook.",
        "Float lifts bloody cut mullet right into the mid-trough strike zone where cruising bluefish hunt."
      ],
      svgType: "rig_wire_bluefish"
    },
    silver_spoon_gotcha: {
      id: "silver_spoon_gotcha",
      name: "High-Speed Surf Spoon / Gotcha Blitz Rig",
      bestFor: "Coquina reefs, Sebastian North Jetty & Long Point Channel Blitzes",
      snagRating: "Snag-Safe Mid-Column Retrieve — Rides Well Above Bottom Rocks",
      leaderSpec: "30 lb Fluoro + 5\" Dark Wire / 60 lb Mono Bite Guard · 3/4–1 oz Silver/Gold Spoon",
      knotIds: ["uni_to_uni", "non_slip_loop"],
      lockerReqIds: ["rod_light_7_8"],
      tieSteps: [
        "Join braid to 24\" of 30 lb fluorocarbon via Double Uni knot.",
        "Add a 5\" dark #3 wire trace (via tiny black #7 swivel or Albright knot — shiny swivels draw bite-offs!).",
        "Clip or Haywire-twist a 3/4–1 oz silver/gold casting spoon or Gotcha plug with a single inline hook."
      ],
      svgType: "rig_casting_spoon"
    }
  };

  // Knot Reference Sheets
  const KNOTS = {
    dropper_loop: {
      id: "dropper_loop",
      name: "Stand-Off Dropper Loop",
      strength: "~85% line strength · Keeps surf hooks standing away from leader",
      steps: [
        "Form a 4-inch overhand loop in the middle of your 20–25 lb fluorocarbon leader.",
        "Hold the crossover point between thumb and forefinger and wrap one side around the double strand 5 full turns.",
        "Push the center bight of the original loop cleanly through the center opening between the twists.",
        "Wet with saliva, hold the loop in your teeth (or on a rig peg), and pull both standing ends tight so the loop stands out at 90°."
      ]
    },
    uni_to_uni: {
      id: "uni_to_uni",
      name: "Double Uni (Braid-to-Fluoro Leader)",
      strength: "~90% strength · Slim profile casts cleanly through spinning guides",
      steps: [
        "Overlap 8 inches of braid mainline and fluorocarbon leader in opposite directions.",
        "Form a loop with the fluorocarbon tag end and make 4–5 wraps around both lines; wet and snug lightly.",
        "Repeat with the braid tag end, making 7–8 wraps (braid is slicker than fluoro!); wet and snug.",
        "Pull both standing mainlines smoothly in opposite directions until the two knots slide together and lock tight. Trim tags close."
      ]
    },
    non_slip_loop: {
      id: "non_slip_loop",
      name: "Non-Slip Mono/Fluoro Loop Knot",
      strength: "~95% strength · Gives Goofy Jigs & swimbaits wide side-to-side darting action",
      steps: [
        "Tie a loose overhand knot 5 inches up the leader, then pass the tag end through the lure/hook eye.",
        "Pass the tag end back through the overhand knot going the SAME side it exited.",
        "Wrap the tag end 4 times around the standing line, then pass back through the overhand knot.",
        "Wet thoroughly and pull the standing line + lure so the knot seats 1/2 inch above the eye leaving a free-swinging teardrop loop."
      ]
    },
    improved_clinch: {
      id: "improved_clinch",
      name: "5-Turn Improved Clinch / Uni Terminal Knot",
      strength: "~92% strength · Fast, rock-solid swivel & sinker-snap knot",
      steps: [
        "Pass tag end through hook or swivel eye and make 5 neat wraps up the standing line.",
        "Thread tag end through the small gap right above the eye, then back through the big outer loop you just formed.",
        "Lubricate with water/saliva and cinch smoothly until coils stack neatly against the eye."
      ]
    }
  };

  // Gear Locker Items (persisted in localStorage, actively customizes Tackle advice!)
  const LOCKER_ITEMS = [
    { id: "rod_light_7_8", group: "Rods & Reels", name: "7–8 ft Inshore / Light Surf Spinning", sub: "2500–4000 reel · 10–15 lb braid (Jigs, IRL, Flounder)" },
    { id: "rod_surf_9_10", group: "Rods & Reels", name: "9–11 ft Pompano Surf Rod", sub: "4000–6000 long-cast reel · 15–20 lb braid + sand spike" },
    { id: "rod_heavy_11_12", group: "Rods & Reels", name: "11–12 ft Heavy Surf / Jetty Stick", sub: "6000–8000 reel · 30–40 lb braid (Big Snook, Bull Reds, 4–6 oz lead)" },
    { id: "weight_pyramid", group: "Sinkers & Lead", name: "Pyramid Sinkers (1–4 oz)", sub: "Standard flat-sided surf sand weights" },
    { id: "weight_sputnik", group: "Sinkers & Lead", name: "Sputnik Spider Sinkers (2–4 oz)", sub: "Breakaway wire legs lock bottom in sweeping Space Coast current" },
    { id: "weight_egg", group: "Sinkers & Lead", name: "Egg Sinkers (1/2–2 oz)", sub: "Inlet Carolina flounder & sheepshead knocker rigs" },
    { id: "rig_pompano_floats", group: "Hooks & Rigs", name: "2-Drop Pompano Float Rigs", sub: "20–25 lb fluoro with pink/chartreuse floats & beads" },
    { id: "hook_circle_small", group: "Hooks & Rigs", name: "1/0–2/0 Light-Wire Circle Hooks", sub: "Pompano, whiting & black drum" },
    { id: "hook_kahle_circle", group: "Hooks & Rigs", name: "#1 Kahle & Live-Bait Hooks", sub: "Flounder finger mullet & IRL live shrimp" },
    { id: "hook_circle_heavy", group: "Hooks & Rigs", name: "4/0–5/0 Heavy Inline Circle Hooks", sub: "Slot snook & catch-and-release bull redfish" },
    { id: "hook_sheepshead", group: "Hooks & Rigs", name: "1/0 3X Short-Shank Sheepshead Hooks", sub: "Forged crab/barnacle hooks for pier & jetty" },
    { id: "lure_goofy_jigs", group: "Lures & Corks", name: "Pink/Yellow 'Goofy' Pompano Jigs (3/8 oz)", sub: "Snag-safe coquina reef & spoil-island pompano jigging" },
    { id: "lure_soft_plastics", group: "Lures & Corks", name: "3\"–4\" Paddle Tails & Weedless Hooks", sub: "DOA CAL / Z-Man swimbaits for IRL & surf snook" },
    { id: "float_popping_cork", group: "Lures & Corks", name: "Cupped Clacker Popping Corks", sub: "Melbourne Beach Pier & Honest John's grass flats" },
    { id: "bait_scent_strips", group: "Beach Tools", name: "FishGum & Fishbites Scent Strips", sub: "Pomp Candy, Fleasicle, Atomic Yabby & E-Z Shrimp/Flea" },
    { id: "tool_sand_flea_rake", group: "Beach Tools", name: "Sand Flea Rake + Bait Bucket", sub: "Dig fresh mole crabs right in the Melbourne Beach wash" }
  ];

  // Curated December 2026 Space Coast Regional Scouting Reports
  const INITIAL_REPORTS = [
    {
      id: "rep_dec_surf",
      date: "Dec 2026 · Space Coast Surf",
      source: "Melbourne Beach -> Bonsteel Surf Intel",
      spotId: "bonsteel_park",
      waterClarity: "Clean Green-Tint on Incoming",
      headline: "Winter pompano & whiting pushing into the 8–10 ft trough",
      body: "High tide is key along Spessard Holland, Ponce Landing, and Bonsteel so fish push into the inside trough within an easy cast. Live sand fleas and fresh shrimp + pink Fishbites are outproducing frozen bait; if you hit sail/hardhead catfish, water has silted up — slide north or across A1A."
    },
    {
      id: "rep_dec_inlet",
      date: "Dec 2026 · Sebastian Inlet",
      source: "Sebastian Inlet Jetty & Shoreline Report",
      spotId: "sebastian_south_jetty",
      waterClarity: "Clean on Incoming / Tannic on Outgoing",
      headline: "Flounder reopened Dec 1; incoming tide cleanest on North Side",
      body: "C-54 / Sebastian River freshwater still stains the outgoing plume heading south, so prioritize INCOMING tide on the North Jetty & North Surf for pompano, black drum, and snook (reminder: Snook closes Dec 15; Redfish are 100% Catch & Release). Flounder up to 3–5 lbs biting live finger mullet tight to the rocks from the bridge west to T-Dock."
    },
    {
      id: "rep_dec_irl",
      date: "Dec 2026 · Indian River Lagoon",
      source: "Melbourne Beach -> Sebastian IRL Backwaters",
      spotId: "long_point_irl",
      waterClarity: "Clearing Behind Cool Fronts",
      headline: "Reds & trout steady on paddle tails; inshore pompano on Goofy Jigs",
      body: "Cool fronts knocking water temps into the low 70s have redfish and seatrout (both Catch & Release in Dec) active along Honest John's mangrove edges and Long Point grass flats on DOA CAL jerkbaits. Bounce pink/yellow Goofy Jigs off spoil island drop-offs for bonus inshore pompano."
    }
  ];

  // Space Coast Underwater Optics: Float, Bead, FishGum, Fishbites & Lure Color Profiles + Distinct Verified Amazon Links
  const WATER_COLORS = {
    gin_clear: {
      id: "gin_clear",
      shortLabel: "💎 Gin-Clear",
      title: "Gin-Clear / Calm Blue-Green Water",
      waterSwatch: "#0891b2",
      visRange: "5–10+ ft visibility",
      topFloat: {
        name: "Coral / Sand-Flea Orange",
        hex: "#fb923c",
        hex2: "#fed7aa",
        shape: "Slim Foam Pompano Float",
        amazonLabel: "Orange Floats (50pk)",
        amazonUrl: "https://www.amazon.com/dp/B0C5C4MG11"
      },
      topBead: {
        name: "6mm Silver-Pearl Rig Bead",
        hex: "#f8fafc",
        amazonLabel: "6mm Pearl Beads (200pk)",
        amazonUrl: "https://www.amazon.com/dp/B0CLVDDCFG"
      },
      bottomFloat: {
        name: "Coral-Red & White Two-Tone",
        hex: "#f472b6",
        hex2: "#fbcfe8",
        shape: "2/3\" Slim Snell Float",
        amazonLabel: "Red/White Slim Floats",
        amazonUrl: "https://www.amazon.com/dp/B0BWF9JR34"
      },
      bottomBead: {
        name: "6mm Pink Pearl Rig Bead",
        hex: "#fb7185",
        amazonLabel: "6mm Pink Pearl Beads",
        amazonUrl: "https://www.amazon.com/dp/B0CLVF3V4D"
      },
      jigAmazonLabel: "Pink/White 3/8oz Pompano Jigs",
      jigAmazonUrl: "https://www.amazon.com/dp/B0D8KSHQ96",
      fishGumMatch: "Fleaclipse, Fleasicle (Orange/White) or Pomp-A-Licious",
      fishGumAmazonUrl: "https://www.amazon.com/dp/B0GRSM7BMN",
      fishbitesMatch: "Flesh/White Crab or Natural Orange Sand Flea",
      fishbitesAmazonUrl: "https://www.amazon.com/dp/B005Z818DU",
      jigLureMatch: "Pink/White 3/8oz Banana Jig · Pearl White Paddle Tail",
      floatShapeTip: "Use slim 2/3\" floats + 15–20 lb clear fluoro so wary pompano don't spook in gin-clear surf.",
      whyOptics: "Full solar spectrum penetrates clear calm water — oversized neon floats can spook line-shy pompano and whiting. Natural coral-orange and FishGum 'Fleaclipse / Fleasicle' mimic real mole-crab egg clutches while 6mm pearl beads flash like tumbling coquina shells."
    },
    clean_green: {
      id: "clean_green",
      shortLabel: "🟢 Clean Green",
      title: "Clean Emerald-Green Atlantic Surf",
      waterSwatch: "#0d9488",
      visRange: "2.5–5 ft visibility",
      topFloat: {
        name: "Chartreuse / Yellow ('Lemon-Lime')",
        hex: "#a3e635",
        hex2: "#fde047",
        shape: "Cigar / Cylindrical Float",
        amazonLabel: "Green/Yellow Cigar Floats",
        amazonUrl: "https://www.amazon.com/dp/B0CWXRPY9N"
      },
      topBead: {
        name: "Ruby Pearl Rigging Bead",
        hex: "#ef4444",
        amazonLabel: "Ruby Pearl Beads (200pk)",
        amazonUrl: "https://www.amazon.com/dp/B0CLVCGYQL"
      },
      bottomFloat: {
        name: "Hot Coral-Red / Pink Snell Float",
        hex: "#ec4899",
        hex2: "#f9a8d4",
        shape: "Medium Cigar Snell Float",
        amazonLabel: "Dr.Fish Coral-Red Floats",
        amazonUrl: "https://www.amazon.com/dp/B07TJGFD7X"
      },
      bottomBead: {
        name: "6mm Orange Pearl Rigging Bead",
        hex: "#f97316",
        amazonLabel: "6mm Orange Pearl Beads",
        amazonUrl: "https://www.amazon.com/dp/B0CLVCBWS6"
      },
      jigAmazonLabel: "3/8oz Pink/White Teaser Jigs",
      jigAmazonUrl: "https://www.amazon.com/dp/B0DM1KXB9Z",
      fishGumMatch: "Pomp Candy (Pink/Yellow) or Fleasicle",
      fishGumAmazonUrl: "https://www.amazon.com/dp/B0GS3RNDNG",
      fishbitesMatch: "Pink Shrimp (top) + Chartreuse Clam (bottom)",
      fishbitesAmazonUrl: "https://www.amazon.com/dp/B07C4J1P7Q",
      jigLureMatch: "Banana Yellow / Pink 'Goofy' Jig + Teaser Hook",
      floatShapeTip: "Stagger colors (Lemon-Lime top, Hot Coral/Pink bottom) — let the first two fish tell you today's hot wavelength!",
      whyOptics: "Green coastal surf peaks in 510–555 nm transmission: Green-Yellow glows brightest at distance while Coral/Pink + FishGum 'Pomp Candy' create sharp close-range contrast against emerald water."
    },
    sandy_chalky: {
      id: "sandy_chalky",
      shortLabel: "🌫️ Sandy / Milky",
      title: "Slightly Stained / Chalky Sand & Shell Wash",
      waterSwatch: "#5f8d8b",
      visRange: "1–2.5 ft visibility",
      topFloat: {
        name: "Neon Chartreuse (Large 1.2\")",
        hex: "#84cc16",
        hex2: "#d9f99d",
        shape: "High-Buoyancy Pompano Float",
        amazonLabel: "Dr.Fish Chartreuse Floats",
        amazonUrl: "https://www.amazon.com/dp/B0B9346H53"
      },
      topBead: {
        name: "8mm Chartreuse Rigging Bead",
        hex: "#bef264",
        amazonLabel: "8mm Chartreuse Beads",
        amazonUrl: "https://www.amazon.com/dp/B0CLVB3TJP"
      },
      bottomFloat: {
        name: "Blaze Orange + Yellow/Green Bullet",
        hex: "#f97316",
        hex2: "#a3e635",
        shape: "Two-Tone Bullet Float",
        amazonLabel: "Orange/Chartreuse Bullets",
        amazonUrl: "https://www.amazon.com/dp/B0CWXSHNJX"
      },
      bottomBead: {
        name: "6/8mm High-Flash Reflective Orange Bead",
        hex: "#dc2626",
        amazonLabel: "360° Flash Orange Beads",
        amazonUrl: "https://www.amazon.com/dp/B0D7TGPTDH"
      },
      jigAmazonLabel: "1/2oz Surf Pompano Teaser Jigs",
      jigAmazonUrl: "https://www.amazon.com/dp/B0CVVPDZGC",
      fishGumMatch: "Atomic Yabby or Pomp Smash (Chartreuse/Orange)",
      fishGumAmazonUrl: "https://www.amazon.com/dp/B0GS3RNDNG",
      fishbitesMatch: "Chartreuse Fast-Acting Shrimp",
      fishbitesAmazonUrl: "https://www.amazon.com/dp/B008SQREHA",
      jigLureMatch: "Solid Chartreuse Goofy Jig or Gold Johnson Sprite Spoon",
      floatShapeTip: "Step up to larger 1.2\" Chartreuse & Bullet floats + 8mm flash beads to lift bait above tumbling bottom sand.",
      whyOptics: "Suspended white sand and crushed coquina shell scatter short blue wavelengths into a milky haze. High-saturation Neon Chartreuse, Blaze Orange, and FishGum 'Atomic Yabby' punch farthest through chalky surf."
    },
    tannic_tea: {
      id: "tannic_tea",
      shortLabel: "🍂 Tea / Tannic",
      title: "Tannic 'Lipton-Tea' Lagoon / Outgoing Plume",
      waterSwatch: "#854d0e",
      visRange: "1.5–3.5 ft amber tint",
      topFloat: {
        name: "Yellow/Orange Weighted Clacker Cork",
        hex: "#eab308",
        hex2: "#fef08a",
        shape: "Inshore Brass-Bead Clacker",
        amazonLabel: "Yellow/Orange Clacker Corks",
        amazonUrl: "https://www.amazon.com/dp/B0D9MHK4TQ"
      },
      topBead: {
        name: "Solid Brass Acoustic Clacker Bead",
        hex: "#f59e0b",
        amazonLabel: "Solid Brass Clacker Beads",
        amazonUrl: "https://www.amazon.com/dp/B0CTSX7B5P"
      },
      bottomFloat: {
        name: "Bright Yellow + Orange Cylinder Float",
        hex: "#84cc16",
        hex2: "#fde047",
        shape: "Yellow/Orange Cigar Float",
        amazonLabel: "Yellow/Orange Cigar Floats",
        amazonUrl: "https://www.amazon.com/dp/B0CWXR5DTN"
      },
      bottomBead: {
        name: "6mm Metallic Gold Rigging Bead",
        hex: "#ea580c",
        amazonLabel: "6mm Metallic Gold Beads",
        amazonUrl: "https://www.amazon.com/dp/B0CLVCZR3R"
      },
      jigAmazonLabel: "Four Horsemen Acoustic Corks",
      jigAmazonUrl: "https://www.amazon.com/dp/B0BLC83WX8",
      fishGumMatch: "Tequila Sunrise / Atomic Yabby (Yellow-Orange)",
      fishGumAmazonUrl: "https://www.amazon.com/dp/B0GS3RNDNG",
      fishbitesMatch: "Chartreuse Sand Flea or Yellow Crab",
      fishbitesAmazonUrl: "https://www.amazon.com/dp/B008SQREHA",
      jigLureMatch: "Gold Flake Shad or Rootbeer / Chartreuse Tail",
      floatShapeTip: "Solid brass clacker beads clicking under a yellow popping cork pull IRL redfish and trout from 30 feet away in tea-stained water.",
      whyOptics: "Dissolved mangrove & C-54 canal tannins absorb blue and violet light, shifting underwater light warm amber-red. Metallic Gold, Yellow, and Orange reflect the exact warm wavelengths still reaching bottom."
    },
    muddy_lowlight: {
      id: "muddy_lowlight",
      shortLabel: "🌑 Muddy / Dark",
      title: "Silty Brown Churn or Dawn/Dusk Low Light",
      waterSwatch: "#574c3f",
      visRange: "< 12 in visibility",
      topFloat: {
        name: "Winged Spinner / Vibration Float",
        hex: "#fb923c",
        hex2: "#ecfccb",
        shape: "Hydro-Spin Winged Float",
        amazonLabel: "Winged Spinner Floats",
        amazonUrl: "https://www.amazon.com/dp/B0GD17VVLJ"
      },
      topBead: {
        name: "8mm Orange Glow-in-the-Dark Bead (USA)",
        hex: "#d9f99d",
        amazonLabel: "8mm USA Orange Glow Beads",
        amazonUrl: "https://www.amazon.com/dp/B0FFXWH4TM"
      },
      bottomFloat: {
        name: "High-Contrast Red + Chartreuse Float",
        hex: "#db2777",
        hex2: "#1e293b",
        shape: "Two-Tone Contrast Snell Float",
        amazonLabel: "Red+Chartreuse Floats",
        amazonUrl: "https://www.amazon.com/dp/B0832WRQM6"
      },
      bottomBead: {
        name: "8mm Fire-Polished Red Glass + Brass Ticker",
        hex: "#ef4444",
        amazonLabel: "8mm Red Glass + Brass Clicker",
        amazonUrl: "https://www.amazon.com/dp/B0D8JZSZMF"
      },
      jigAmazonLabel: "8mm Multi-Color Super-Glow Beads",
      jigAmazonUrl: "https://www.amazon.com/dp/B0GZ3FY52S",
      fishGumMatch: "Panhandle Punch (Magenta/Orange) or Thick Folded Fleasicle",
      fishGumAmazonUrl: "https://www.amazon.com/dp/B0GS3RNDNG",
      fishbitesMatch: "Double-Pennant Pink Shrimp (Max Scent)",
      fishbitesAmazonUrl: "https://www.amazon.com/dp/B003OC1CP8",
      jigLureMatch: "Dark Rootbeer / Black-Purple Silhouette or Glow-White",
      floatShapeTip: "Winged spin floats + 8mm red glass beads clicking against brass tickers add hydro-vibration & sound when visibility drops under 12 inches!",
      whyOptics: "When heavy silt or darkness drops sight distance under a foot, fish track real crustacean puree plumes (FishGum), winged spinner vibration, acoustic glass-on-brass clicks, and UV glow beads."
    }
  };

  return {
    HOME_BASE,
    SPOTS,
    SPECIES,
    HOOKS,
    BAITS,
    RIGS,
    KNOTS,
    LOCKER_ITEMS,
    INITIAL_REPORTS,
    WATER_COLORS
  };
})();
