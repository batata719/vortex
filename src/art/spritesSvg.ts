export type ShipSpriteId = 'vanguard' | 'specter' | 'titan';

const SVG_OPEN =
  '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">';

// All sprites point right (+X axis) so canvas ctx.rotate(angle) aligns naturally.
export const SHIP_SVGS: Record<ShipSpriteId, string> = {
  vanguard: `${SVG_OPEN}
  <defs>
    <linearGradient id="vgHull" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#0b2838"/>
      <stop offset="55%" stop-color="#134e6a"/>
      <stop offset="100%" stop-color="#00e5ff"/>
    </linearGradient>
    <linearGradient id="vgEdge" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#00f0ff"/>
      <stop offset="100%" stop-color="#22ffa8"/>
    </linearGradient>
    <radialGradient id="vgCore" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="45%" stop-color="#80faff"/>
      <stop offset="100%" stop-color="#00b8d4" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <!-- Rear stabilizers & thruster housings -->
  <polygon points="18,30 46,42 38,54 14,42" fill="#0d2a3a" stroke="#00f0ff" stroke-width="2" stroke-linejoin="round"/>
  <polygon points="18,98 46,86 38,74 14,86" fill="#0d2a3a" stroke="#00f0ff" stroke-width="2" stroke-linejoin="round"/>
  <rect x="12" y="47" width="18" height="10" rx="3" fill="#071923" stroke="#00c8ff" stroke-width="1.8"/>
  <rect x="12" y="71" width="18" height="10" rx="3" fill="#071923" stroke="#00c8ff" stroke-width="1.8"/>
  <!-- Swept primary wings -->
  <polygon points="116,64 62,36 22,18 38,50 28,64 38,78 22,110 62,92" fill="url(#vgHull)" stroke="url(#vgEdge)" stroke-width="2.6" stroke-linejoin="round"/>
  <!-- Wing arcane conduit lines -->
  <path d="M36 28 L72 48 L98 60 M36 100 L72 80 L98 68" fill="none" stroke="#22ffa8" stroke-width="2" stroke-opacity="0.75" stroke-linecap="round"/>
  <path d="M44 46 L68 56 M44 82 L68 72" fill="none" stroke="#00f0ff" stroke-width="2.2" stroke-linecap="round"/>
  <!-- Inner armor carapace -->
  <polygon points="104,64 66,46 38,54 44,64 38,74 66,82" fill="#0c2636" stroke="#8ff7ff" stroke-width="1.8" stroke-linejoin="round"/>
  <!-- Glowing forward canopy & reactor diamond -->
  <circle cx="64" cy="64" r="18" fill="url(#vgCore)" opacity="0.65"/>
  <polygon points="90,64 70,54 54,64 70,74" fill="#d9feff" stroke="#00f0ff" stroke-width="1.8"/>
  <circle cx="66" cy="64" r="5" fill="#ffffff"/>
  <circle cx="108" cy="64" r="2.6" fill="#e6ffff"/>
</svg>`,

  specter: `${SVG_OPEN}
  <defs>
    <linearGradient id="spHull" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#0a201b"/>
      <stop offset="55%" stop-color="#0e4a3d"/>
      <stop offset="100%" stop-color="#22ffa8"/>
    </linearGradient>
    <linearGradient id="spGold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ffe066"/>
      <stop offset="100%" stop-color="#ffb800"/>
    </linearGradient>
    <radialGradient id="spCore" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="45%" stop-color="#22ffa8"/>
      <stop offset="100%" stop-color="#00e5a3" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <!-- Crescent stealth outer blades -->
  <path d="M112,48 Q66,10 14,24 Q42,46 32,64 Q42,82 14,104 Q66,118 112,80 Q76,82 54,64 Q76,46 112,48 Z" fill="url(#spHull)" stroke="#22ffa8" stroke-width="2.4" stroke-linejoin="round"/>
  <!-- Forward split phase prongs -->
  <polygon points="120,54 78,44 88,58" fill="#ffe066" stroke="#ffb800" stroke-width="1.5" stroke-linejoin="round"/>
  <polygon points="120,74 78,84 88,70" fill="#ffe066" stroke="#ffb800" stroke-width="1.5" stroke-linejoin="round"/>
  <!-- Arcane gold inlay fins -->
  <path d="M30 34 Q62 32 82 48 M30 94 Q62 96 82 80" fill="none" stroke="url(#spGold)" stroke-width="2.4" stroke-linecap="round"/>
  <!-- Central dagger spine -->
  <polygon points="104,64 62,48 26,64 62,80" fill="#071b16" stroke="#85ffd2" stroke-width="2" stroke-linejoin="round"/>
  <circle cx="66" cy="64" r="16" fill="url(#spCore)" opacity="0.72"/>
  <polygon points="88,64 68,56 54,64 68,72" fill="#e8fff5" stroke="#22ffa8" stroke-width="1.6"/>
  <circle cx="66" cy="64" r="4.5" fill="#fff8d6"/>
</svg>`,

  titan: `${SVG_OPEN}
  <defs>
    <linearGradient id="ttHull" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#221912"/>
      <stop offset="50%" stop-color="#4e321a"/>
      <stop offset="100%" stop-color="#ff9933"/>
    </linearGradient>
    <linearGradient id="ttShield" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#00f0ff"/>
      <stop offset="100%" stop-color="#ffb800"/>
    </linearGradient>
    <radialGradient id="ttCore" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="50%" stop-color="#ffb800"/>
      <stop offset="100%" stop-color="#ff7a1a" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <!-- Heavy hexagonal bastion armor -->
  <polygon points="104,64 86,26 40,22 18,46 18,82 40,106 86,102" fill="url(#ttHull)" stroke="#ffb800" stroke-width="3" stroke-linejoin="round"/>
  <!-- Side Aegis emitter pylons -->
  <rect x="44" y="14" width="32" height="14" rx="4" fill="#0d2633" stroke="#00f0ff" stroke-width="2.2"/>
  <rect x="44" y="100" width="32" height="14" rx="4" fill="#0d2633" stroke="#00f0ff" stroke-width="2.2"/>
  <line x1="50" y1="21" x2="70" y2="21" stroke="#85f8ff" stroke-width="2.5" stroke-linecap="round"/>
  <line x1="50" y1="107" x2="70" y2="107" stroke="#85f8ff" stroke-width="2.5" stroke-linecap="round"/>
  <!-- Armored forward shield prow -->
  <path d="M98,40 Q120,64 98,88 L88,82 Q104,64 88,46 Z" fill="url(#ttShield)" opacity="0.92"/>
  <!-- Segmented shoulder plates -->
  <polygon points="84,42 50,36 32,50 44,58 78,56" fill="#2c1d13" stroke="#ffe066" stroke-width="1.6"/>
  <polygon points="84,86 50,92 32,78 44,70 78,72" fill="#2c1d13" stroke="#ffe066" stroke-width="1.6"/>
  <!-- Exposed forge core -->
  <circle cx="62" cy="64" r="22" fill="url(#ttCore)" opacity="0.8"/>
  <polygon points="82,64 72,48 52,48 42,64 52,80 72,80" fill="#17100b" stroke="#00f0ff" stroke-width="2"/>
  <circle cx="62" cy="64" r="10" fill="#ffe066" stroke="#ffffff" stroke-width="2"/>
  <!-- Twin rear thruster vents -->
  <rect x="10" y="50" width="12" height="9" rx="2" fill="#ff7a1a"/>
  <rect x="10" y="69" width="12" height="9" rx="2" fill="#ff7a1a"/>
</svg>`,
};

export const SPRITE_SVGS: Record<string, string> = {
  ship_vanguard: SHIP_SVGS.vanguard,
  ship_specter: SHIP_SVGS.specter,
  ship_titan: SHIP_SVGS.titan,

  ship_shield_halo: `${SVG_OPEN}
  <defs>
    <radialGradient id="shGlow" cx="50%" cy="50%" r="50%">
      <stop offset="68%" stop-color="#00f0ff" stop-opacity="0"/>
      <stop offset="86%" stop-color="#00f0ff" stop-opacity="0.32"/>
      <stop offset="100%" stop-color="#22ffa8" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <circle cx="64" cy="64" r="60" fill="url(#shGlow)"/>
  <circle cx="64" cy="64" r="51" fill="none" stroke="#00f0ff" stroke-width="3.5" stroke-dasharray="28 12" stroke-linecap="round" opacity="0.9"/>
  <circle cx="64" cy="64" r="45" fill="none" stroke="#85ffff" stroke-width="1.4" stroke-dasharray="8 16" opacity="0.65"/>
  <polygon points="64,6 68,14 60,14" fill="#e8ffff"/>
  <polygon points="64,122 68,114 60,114" fill="#e8ffff"/>
  <polygon points="6,64 14,60 14,68" fill="#e8ffff"/>
  <polygon points="122,64 114,60 114,68" fill="#e8ffff"/>
</svg>`,

  // Swarmer cyber-insect drone (Frame A & B wings)
  enemy_swarmer_a: `${SVG_OPEN}
  <defs>
    <linearGradient id="swBody" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#360914"/>
      <stop offset="60%" stop-color="#a81234"/>
      <stop offset="100%" stop-color="#ff3355"/>
    </linearGradient>
  </defs>
  <!-- Outstretched insectoid cyber-wings -->
  <polygon points="68,54 32,12 18,30 46,56" fill="#5e0d22" stroke="#ff5c77" stroke-width="2" stroke-linejoin="round" opacity="0.9"/>
  <polygon points="68,74 32,116 18,98 46,72" fill="#5e0d22" stroke="#ff5c77" stroke-width="2" stroke-linejoin="round" opacity="0.9"/>
  <path d="M52 40 L26 24 M52 88 L26 104" stroke="#ff99aa" stroke-width="1.5"/>
  <!-- Abdomen tail segments -->
  <polygon points="44,64 16,52 8,64 16,76" fill="#3a0814" stroke="#ff3355" stroke-width="1.8"/>
  <!-- Thorax carapace -->
  <ellipse cx="62" cy="64" rx="28" ry="18" fill="url(#swBody)" stroke="#ff6b85" stroke-width="2.2"/>
  <!-- Mandibles -->
  <path d="M84,52 Q108,42 118,54 Q102,54 88,58 Z" fill="#ff3355" stroke="#ffd1da" stroke-width="1.4"/>
  <path d="M84,76 Q108,86 118,74 Q102,74 88,70 Z" fill="#ff3355" stroke="#ffd1da" stroke-width="1.4"/>
  <!-- Glowing optic cluster -->
  <circle cx="80" cy="59" r="4.2" fill="#ffe066"/>
  <circle cx="80" cy="69" r="4.2" fill="#ffe066"/>
  <circle cx="86" cy="64" r="3" fill="#ffffff"/>
</svg>`,

  enemy_swarmer_b: `${SVG_OPEN}
  <defs>
    <linearGradient id="swBodyB" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#360914"/>
      <stop offset="60%" stop-color="#a81234"/>
      <stop offset="100%" stop-color="#ff3355"/>
    </linearGradient>
  </defs>
  <!-- Swept-back wingbeat pose -->
  <polygon points="62,56 16,28 10,44 42,60" fill="#701028" stroke="#ff5c77" stroke-width="2" stroke-linejoin="round" opacity="0.92"/>
  <polygon points="62,72 16,100 10,84 42,68" fill="#701028" stroke="#ff5c77" stroke-width="2" stroke-linejoin="round" opacity="0.92"/>
  <polygon points="44,64 14,54 6,64 14,74" fill="#3a0814" stroke="#ff3355" stroke-width="1.8"/>
  <ellipse cx="62" cy="64" rx="28" ry="18" fill="url(#swBodyB)" stroke="#ff6b85" stroke-width="2.2"/>
  <path d="M84,53 Q106,46 115,57 Q101,56 88,60 Z" fill="#ff3355" stroke="#ffd1da" stroke-width="1.4"/>
  <path d="M84,75 Q106,82 115,71 Q101,72 88,68 Z" fill="#ff3355" stroke="#ffd1da" stroke-width="1.4"/>
  <circle cx="80" cy="59" r="4.2" fill="#ffe066"/>
  <circle cx="80" cy="69" r="4.2" fill="#ffe066"/>
  <circle cx="86" cy="64" r="3" fill="#ffffff"/>
</svg>`,

  // Tank armored colossus (intact + cracked molten fissures)
  enemy_tank_intact: `${SVG_OPEN}
  <defs>
    <linearGradient id="tkHull" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#3a1c0c"/>
      <stop offset="50%" stop-color="#7a3511"/>
      <stop offset="100%" stop-color="#ff7a1a"/>
    </linearGradient>
    <radialGradient id="tkCore" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#fff4cc"/>
      <stop offset="55%" stop-color="#ff9900"/>
      <stop offset="100%" stop-color="#ff4500" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <!-- Outer hexagonal bastion plates -->
  <polygon points="116,64 90,18 38,18 12,64 38,110 90,110" fill="#211008" stroke="#ff7a1a" stroke-width="4" stroke-linejoin="round"/>
  <!-- Bolt-on heavy shield segments -->
  <polygon points="104,64 84,28 44,28 24,64 44,100 84,100" fill="url(#tkHull)" stroke="#ffc285" stroke-width="2.2" stroke-linejoin="round"/>
  <line x1="64" y1="18" x2="64" y2="42" stroke="#1a0c05" stroke-width="5"/>
  <line x1="64" y1="86" x2="64" y2="110" stroke="#1a0c05" stroke-width="5"/>
  <line x1="12" y1="64" x2="40" y2="64" stroke="#1a0c05" stroke-width="5"/>
  <line x1="88" y1="64" x2="116" y2="64" stroke="#1a0c05" stroke-width="5"/>
  <!-- Corner rivets -->
  <circle cx="44" cy="36" r="3.5" fill="#ffd9b3"/>
  <circle cx="84" cy="36" r="3.5" fill="#ffd9b3"/>
  <circle cx="44" cy="92" r="3.5" fill="#ffd9b3"/>
  <circle cx="84" cy="92" r="3.5" fill="#ffd9b3"/>
  <!-- Inner reactor chamber -->
  <circle cx="64" cy="64" r="28" fill="url(#tkCore)" opacity="0.8"/>
  <polygon points="84,64 74,46 54,46 44,64 54,82 74,82" fill="#180a04" stroke="#ffaa33" stroke-width="2.6"/>
  <circle cx="64" cy="64" r="10" fill="#ffe066"/>
</svg>`,

  enemy_tank_cracked: `${SVG_OPEN}
  <defs>
    <linearGradient id="tkCrackHull" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#2b0f08"/>
      <stop offset="50%" stop-color="#692310"/>
      <stop offset="100%" stop-color="#ff551a"/>
    </linearGradient>
    <radialGradient id="tkCrackCore" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="45%" stop-color="#ffe066"/>
      <stop offset="100%" stop-color="#ff2a00" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <polygon points="116,64 90,18 38,18 12,64 38,110 90,110" fill="#1c0905" stroke="#ff551a" stroke-width="4" stroke-linejoin="round"/>
  <polygon points="104,64 84,28 44,28 24,64 44,100 84,100" fill="url(#tkCrackHull)" stroke="#ffaa66" stroke-width="2.2" stroke-linejoin="round"/>
  <!-- Glowing molten battle fissures -->
  <path d="M52,50 L36,34 L42,24 M76,52 L94,38 L100,48 M50,78 L34,92 L24,84 M78,76 L92,98 M64,46 L68,26 L58,20" fill="none" stroke="#ff3300" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.85"/>
  <path d="M52,50 L36,34 L42,24 M76,52 L94,38 L100,48 M50,78 L34,92 L24,84 M78,76 L92,98 M64,46 L68,26 L58,20" fill="none" stroke="#fff3a1" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  <!-- Overheating unstable core -->
  <circle cx="64" cy="64" r="32" fill="url(#tkCrackCore)" opacity="0.95"/>
  <polygon points="84,64 74,46 54,46 44,64 54,82 74,82" fill="#2a0804" stroke="#ffe066" stroke-width="3"/>
  <circle cx="64" cy="64" r="12" fill="#ffffff"/>
</svg>`,

  // Dasher predatory blade + charging aura
  enemy_dasher: `${SVG_OPEN}
  <defs>
    <linearGradient id="dsBlade" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#3b0612"/>
      <stop offset="65%" stop-color="#d60032"/>
      <stop offset="100%" stop-color="#ff6b81"/>
    </linearGradient>
  </defs>
  <!-- Twin predatory scythe blades -->
  <path d="M122,64 L76,34 L22,12 L48,48 L36,64 L48,80 L22,116 L76,94 Z" fill="url(#dsBlade)" stroke="#ff8599" stroke-width="2.2" stroke-linejoin="round"/>
  <polygon points="108,64 66,46 50,64 66,82" fill="#1b0308" stroke="#ff1e42" stroke-width="2"/>
  <path d="M54 34 L88 54 M54 94 L88 74" fill="none" stroke="#ffe5ea" stroke-width="1.8" stroke-linecap="round"/>
  <circle cx="72" cy="64" r="8" fill="#ff1e42"/>
  <circle cx="76" cy="64" r="4" fill="#ffffff"/>
</svg>`,

  enemy_dasher_aura: `${SVG_OPEN}
  <defs>
    <radialGradient id="daAura" cx="50%" cy="50%" r="50%">
      <stop offset="40%" stop-color="#ff1e42" stop-opacity="0"/>
      <stop offset="72%" stop-color="#ff1e42" stop-opacity="0.65"/>
      <stop offset="100%" stop-color="#ffb800" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <circle cx="64" cy="64" r="60" fill="url(#daAura)"/>
  <circle cx="64" cy="64" r="46" fill="none" stroke="#ff1e42" stroke-width="3" stroke-dasharray="16 10"/>
  <polygon points="122,64 98,52 98,76" fill="#ffe066"/>
</svg>`,

  // Splitter crystalline cell showing 3 inner nuclei
  enemy_splitter: `${SVG_OPEN}
  <defs>
    <linearGradient id="splOuter" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#193b0a"/>
      <stop offset="55%" stop-color="#62a80f"/>
      <stop offset="100%" stop-color="#c8ff2e"/>
    </linearGradient>
    <radialGradient id="splNuc" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="55%" stop-color="#d4ff4d"/>
      <stop offset="100%" stop-color="#4ca800" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <polygon points="64,8 106,32 114,82 78,118 28,108 10,60 32,20" fill="url(#splOuter)" stroke="#e5ff80" stroke-width="2.8" stroke-linejoin="round"/>
  <!-- Internal crystal fracture lines -->
  <path d="M64,64 L64,8 M64,64 L114,82 M64,64 L10,60" fill="none" stroke="#f0ffcc" stroke-width="2.2" opacity="0.8"/>
  <polygon points="64,22 96,42 90,84 52,98 26,64" fill="#132e06" opacity="0.55"/>
  <!-- Three visible inner nuclei waiting to split -->
  <circle cx="64" cy="40" r="16" fill="url(#splNuc)"/>
  <circle cx="84" cy="78" r="16" fill="url(#splNuc)"/>
  <circle cx="44" cy="78" r="16" fill="url(#splNuc)"/>
  <circle cx="64" cy="40" r="6" fill="#f7ffe0"/>
  <circle cx="84" cy="78" r="6" fill="#f7ffe0"/>
  <circle cx="44" cy="78" r="6" fill="#f7ffe0"/>
</svg>`,

  enemy_mini_splitter: `${SVG_OPEN}
  <polygon points="114,64 44,18 20,64 44,110" fill="#a8e619" stroke="#f2ffba" stroke-width="3.5" stroke-linejoin="round"/>
  <polygon points="94,64 52,38 36,64 52,90" fill="#3a6b06"/>
  <circle cx="58" cy="64" r="11" fill="#ffffff"/>
</svg>`,

  // Boss multi-part assembly
  boss_outer_ring: `${SVG_OPEN}
  <circle cx="64" cy="64" r="56" fill="none" stroke="#ff1744" stroke-width="3.5" stroke-dasharray="24 10" opacity="0.9"/>
  <circle cx="64" cy="64" r="49" fill="none" stroke="#ffb800" stroke-width="1.6" stroke-dasharray="6 14" opacity="0.85"/>
  <!-- 4 Heavy cardinal weapon pylons -->
  <g fill="#2b0811" stroke="#ff3355" stroke-width="2.4">
    <polygon points="64,2 74,16 64,24 54,16"/>
    <polygon points="64,126 74,112 64,104 54,112"/>
    <polygon points="2,64 16,54 24,64 16,74"/>
    <polygon points="126,64 112,54 104,64 112,74"/>
  </g>
  <!-- 4 Diagonal rune emitter nodes -->
  <g fill="#ffb800">
    <circle cx="24" cy="24" r="5"/>
    <circle cx="104" cy="24" r="5"/>
    <circle cx="24" cy="104" r="5"/>
    <circle cx="104" cy="104" r="5"/>
  </g>
</svg>`,

  boss_hull_1: `${SVG_OPEN}
  <defs>
    <linearGradient id="bh1" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1e080f"/>
      <stop offset="50%" stop-color="#590c20"/>
      <stop offset="100%" stop-color="#cc123c"/>
    </linearGradient>
  </defs>
  <polygon points="64,12 100,28 116,64 100,100 64,116 28,100 12,64 28,28" fill="url(#bh1)" stroke="#ff3355" stroke-width="3.6" stroke-linejoin="round"/>
  <polygon points="64,24 90,38 104,64 90,90 64,104 38,90 24,64 38,38" fill="#17060b" stroke="#ffb800" stroke-width="2"/>
  <path d="M24,64 L44,64 M84,64 L104,64 M64,24 L64,44 M64,84 L64,104" stroke="#ff5c77" stroke-width="3"/>
</svg>`,

  boss_hull_2: `${SVG_OPEN}
  <defs>
    <linearGradient id="bh2" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#2b1205"/>
      <stop offset="50%" stop-color="#8c3208"/>
      <stop offset="100%" stop-color="#ff7a1a"/>
    </linearGradient>
  </defs>
  <polygon points="64,8 88,30 118,38 104,64 118,90 88,98 64,120 40,98 10,90 24,64 10,38 40,30" fill="url(#bh2)" stroke="#ffe066" stroke-width="3.4" stroke-linejoin="round"/>
  <polygon points="64,26 92,48 92,80 64,102 36,80 36,48" fill="#1e0b03" stroke="#ff9933" stroke-width="2.4"/>
</svg>`,

  boss_hull_3: `${SVG_OPEN}
  <defs>
    <linearGradient id="bh3" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#071f1a"/>
      <stop offset="45%" stop-color="#4d081c"/>
      <stop offset="100%" stop-color="#ff1744"/>
    </linearGradient>
  </defs>
  <polygon points="64,4 94,20 124,48 112,86 84,118 44,118 16,86 4,48 34,20" fill="url(#bh3)" stroke="#00e5a3" stroke-width="3.4" stroke-linejoin="round"/>
  <polygon points="64,20 96,40 100,82 64,108 28,82 32,40" fill="#12060c" stroke="#ffb800" stroke-width="2.6"/>
  <path d="M18,50 L44,56 M110,50 L84,56 M64,8 L64,34" stroke="#00f0ff" stroke-width="2.6"/>
</svg>`,

  boss_core: `${SVG_OPEN}
  <defs>
    <radialGradient id="bcGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="32%" stop-color="#ffe066"/>
      <stop offset="68%" stop-color="#ff2a55"/>
      <stop offset="100%" stop-color="#ff1744" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <circle cx="64" cy="64" r="54" fill="url(#bcGlow)"/>
  <polygon points="64,28 94,64 64,100 34,64" fill="none" stroke="#fff3c4" stroke-width="3"/>
  <circle cx="64" cy="64" r="18" fill="#ffffff" stroke="#ffb800" stroke-width="3"/>
</svg>`,

  // Orbital blades (normal + evolved flaming sawblade)
  orbital_blade: `${SVG_OPEN}
  <defs>
    <radialGradient id="obG" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="55%" stop-color="#22ffa8"/>
      <stop offset="100%" stop-color="#22ffa8" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <circle cx="64" cy="64" r="46" fill="url(#obG)" opacity="0.5"/>
  <polygon points="118,64 78,48 64,14 50,48 10,64 50,80 64,114 78,80" fill="#22ffa8" stroke="#eafff5" stroke-width="2.4" stroke-linejoin="round"/>
  <circle cx="64" cy="64" r="14" fill="#082419" stroke="#80ffd0" stroke-width="2.4"/>
  <circle cx="64" cy="64" r="6" fill="#ffffff"/>
</svg>`,

  orbital_blade_evo: `${SVG_OPEN}
  <defs>
    <radialGradient id="obeG" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="40%" stop-color="#ffe066"/>
      <stop offset="72%" stop-color="#ff5500"/>
      <stop offset="100%" stop-color="#ff1744" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <circle cx="64" cy="64" r="60" fill="url(#obeG)" opacity="0.72"/>
  <path d="M64,4 L76,28 L104,16 L94,44 L124,52 L98,70 L114,96 L84,92 L78,122 L60,98 L34,116 L40,86 L10,82 L32,62 L14,34 L44,40 L48,10 L62,32 Z" fill="#ff7a1a" stroke="#ffe066" stroke-width="2.6" stroke-linejoin="round"/>
  <circle cx="64" cy="64" r="24" fill="#2b0c06" stroke="#ffe066" stroke-width="3"/>
  <circle cx="64" cy="64" r="11" fill="#ffffff"/>
</svg>`,

  // Destructible world props
  prop_crystal: `${SVG_OPEN}
  <defs>
    <linearGradient id="pcGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#9cfaff"/>
      <stop offset="45%" stop-color="#00d8f5"/>
      <stop offset="100%" stop-color="#0c465c"/>
    </linearGradient>
    <radialGradient id="pcGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#00f0ff" stop-opacity="0.5"/>
      <stop offset="100%" stop-color="#00f0ff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <circle cx="64" cy="64" r="56" fill="url(#pcGlow)"/>
  <polygon points="64,10 92,38 82,102 64,118 46,102 36,38" fill="url(#pcGrad)" stroke="#d9feff" stroke-width="2.6" stroke-linejoin="round"/>
  <polygon points="64,10 78,42 64,118 50,42" fill="#ffffff" opacity="0.22"/>
  <polygon points="36,52 22,68 40,94 46,72" fill="#00b4cc" stroke="#a6f9ff" stroke-width="1.8"/>
  <polygon points="92,52 106,68 88,94 82,72" fill="#0095b3" stroke="#a6f9ff" stroke-width="1.8"/>
</svg>`,

  prop_crystal_cracked: `${SVG_OPEN}
  <polygon points="64,10 92,38 82,102 64,118 46,102 36,38" fill="#009bb8" stroke="#ffe066" stroke-width="3" stroke-linejoin="round"/>
  <path d="M44,44 L66,58 L56,82 L76,94 M84,48 L66,58" fill="none" stroke="#ffffff" stroke-width="3.6" stroke-linecap="round"/>
  <polygon points="36,52 22,68 40,94 46,72" fill="#007e94" stroke="#a6f9ff" stroke-width="1.8"/>
  <polygon points="92,52 106,68 88,94 82,72" fill="#007e94" stroke="#a6f9ff" stroke-width="1.8"/>
</svg>`,

  prop_capsule: `${SVG_OPEN}
  <defs>
    <linearGradient id="capGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffe066"/>
      <stop offset="50%" stop-color="#a66800"/>
      <stop offset="100%" stop-color="#2b1e08"/>
    </linearGradient>
  </defs>
  <rect x="28" y="20" width="72" height="88" rx="18" fill="url(#capGrad)" stroke="#fff1a8" stroke-width="3"/>
  <rect x="38" y="34" width="52" height="60" rx="8" fill="#17120a" stroke="#ffb800" stroke-width="2"/>
  <polygon points="64,44 80,64 64,84 48,64" fill="#22ffa8" stroke="#e8fff5" stroke-width="2"/>
  <rect x="20" y="54" width="12" height="20" rx="3" fill="#ffe066"/>
  <rect x="96" y="54" width="12" height="20" rx="3" fill="#ffe066"/>
</svg>`,

  prop_capsule_cracked: `${SVG_OPEN}
  <rect x="28" y="20" width="72" height="88" rx="18" fill="#593608" stroke="#ffe066" stroke-width="3"/>
  <rect x="38" y="34" width="52" height="60" rx="8" fill="#1f0e06" stroke="#ff7a1a" stroke-width="2"/>
  <polygon points="64,44 80,64 64,84 48,64" fill="#ffe066"/>
  <path d="M36,42 L64,62 L90,46 M50,90 L64,62 L84,88" fill="none" stroke="#ffffff" stroke-width="3.4"/>
</svg>`,

  // Pickups & Powerups
  pickup_xp_small: `${SVG_OPEN}
  <polygon points="64,18 96,64 64,110 32,64" fill="#22ffa8" stroke="#e8fff5" stroke-width="4" stroke-linejoin="round"/>
  <polygon points="64,34 80,64 64,94 48,64" fill="#a8ffe0"/>
</svg>`,

  pickup_xp_large: `${SVG_OPEN}
  <polygon points="64,10 102,42 92,98 64,118 36,98 26,42" fill="#00f0ff" stroke="#e6feff" stroke-width="4" stroke-linejoin="round"/>
  <polygon points="64,28 84,56 64,96 44,56" fill="#ffffff" opacity="0.8"/>
</svg>`,

  pickup_fragment: `${SVG_OPEN}
  <defs>
    <radialGradient id="frG" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#fff4b8"/>
      <stop offset="55%" stop-color="#ffb800"/>
      <stop offset="100%" stop-color="#ff8c00" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <circle cx="64" cy="64" r="54" fill="url(#frG)"/>
  <polygon points="64,16 102,64 64,112 26,64" fill="#ffb800" stroke="#fff7cc" stroke-width="3.5" stroke-linejoin="round"/>
  <polygon points="64,34 82,64 64,94 46,64" fill="#fff8d6"/>
</svg>`,

  pickup_chest: `${SVG_OPEN}
  <defs>
    <radialGradient id="chG" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ffe066" stop-opacity="0.85"/>
      <stop offset="100%" stop-color="#ffb800" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <circle cx="64" cy="64" r="60" fill="url(#chG)"/>
  <rect x="20" y="34" width="88" height="62" rx="12" fill="#2b1e07" stroke="#ffe066" stroke-width="5"/>
  <path d="M20,58 L108,58" stroke="#ffb800" stroke-width="5"/>
  <rect x="50" y="48" width="28" height="24" rx="5" fill="#ffe066" stroke="#ffffff" stroke-width="2.5"/>
  <circle cx="64" cy="60" r="4.5" fill="#2b1e07"/>
</svg>`,

  powerup_magnet: `${SVG_OPEN}
  <circle cx="64" cy="64" r="52" fill="#07212a" stroke="#00f0ff" stroke-width="5"/>
  <path d="M38,42 L38,70 A26,26 0 0 0 90,70 L90,42" fill="none" stroke="#00f0ff" stroke-width="14" stroke-linecap="butt"/>
  <rect x="31" y="32" width="14" height="16" fill="#ff3355"/>
  <rect x="83" y="32" width="14" height="16" fill="#22ffa8"/>
</svg>`,

  powerup_bomb: `${SVG_OPEN}
  <circle cx="64" cy="64" r="52" fill="#240b08" stroke="#ff7a1a" stroke-width="5"/>
  <polygon points="64,18 76,48 108,48 82,66 92,98 64,78 36,98 46,66 20,48 52,48" fill="#ffb800" stroke="#fff3c4" stroke-width="2.5"/>
  <circle cx="64" cy="62" r="14" fill="#ffffff"/>
</svg>`,

  powerup_heal: `${SVG_OPEN}
  <circle cx="64" cy="64" r="52" fill="#07241a" stroke="#22ffa8" stroke-width="5"/>
  <rect x="52" y="28" width="24" height="72" rx="6" fill="#22ffa8"/>
  <rect x="28" y="52" width="72" height="24" rx="6" fill="#22ffa8"/>
  <rect x="58" y="36" width="12" height="56" rx="4" fill="#e8fff5"/>
</svg>`,

  powerup_frenzy: `${SVG_OPEN}
  <circle cx="64" cy="64" r="52" fill="#26080f" stroke="#ffe066" stroke-width="5"/>
  <polygon points="72,18 32,68 60,68 52,110 96,56 68,56" fill="#ffe066" stroke="#ff3355" stroke-width="3" stroke-linejoin="round"/>
</svg>`,
};

export function getShipSvg(shipId: ShipSpriteId): string {
  return SHIP_SVGS[shipId];
}

export function getBossPortraitSvg(bossTier: number): string {
  const variant = ((bossTier - 1) % 3) + 1;
  const primary = variant === 1 ? '#ff2a55' : variant === 2 ? '#ff7a1a' : '#00e5a3';
  const secondary = variant === 1 ? '#ffb800' : variant === 2 ? '#ffe066' : '#ff2a55';
  const bg = variant === 1 ? '#260811' : variant === 2 ? '#291104' : '#071d18';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">
  <defs>
    <radialGradient id="bpBg${variant}" cx="50%" cy="45%" r="60%">
      <stop offset="0%" stop-color="${primary}" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="${bg}"/>
    </radialGradient>
  </defs>
  <rect width="96" height="96" rx="14" fill="url(#bpBg${variant})" stroke="${primary}" stroke-width="3"/>
  <circle cx="48" cy="48" r="36" fill="none" stroke="${secondary}" stroke-width="1.6" stroke-dasharray="10 6" opacity="0.7"/>
  <!-- Dreadnought crown & armor horns -->
  <polygon points="48,10 62,24 84,26 76,50 84,72 48,86 12,72 20,50 12,26 34,24" fill="#12070b" stroke="${primary}" stroke-width="2.6" stroke-linejoin="round"/>
  <polygon points="48,20 72,38 66,68 48,78 30,68 24,38" fill="#1f0a12" stroke="${secondary}" stroke-width="1.8"/>
  <!-- Glowing visor / exposed boss eyes -->
  <polygon points="28,44 44,48 38,54 26,50" fill="${secondary}"/>
  <polygon points="68,44 52,48 58,54 70,50" fill="${secondary}"/>
  <circle cx="48" cy="36" r="6" fill="#ffffff" stroke="${primary}" stroke-width="2"/>
  <!-- Reactor jaw vents -->
  <path d="M36,64 L60,64 M40,70 L56,70" stroke="${primary}" stroke-width="2.8" stroke-linecap="round"/>
</svg>`;
}
