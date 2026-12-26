const BASE =
  '<svg xmlns="http://www.w3.org/2000/svg" width="68" height="68" viewBox="0 0 68 68">';

export const CARD_ILLUSTRATIONS: Record<string, string> = {
  multishot: `${BASE}
  <rect width="68" height="68" rx="14" fill="#071a24"/>
  <circle cx="14" cy="34" r="7" fill="#00f0ff"/>
  <path d="M18,34 L56,14 M18,34 L58,34 M18,34 L56,54" stroke="#00f0ff" stroke-width="3.6" stroke-linecap="round"/>
  <polygon points="58,14 48,12 51,21" fill="#e6feff"/>
  <polygon points="60,34 50,29 50,39" fill="#e6feff"/>
  <polygon points="58,54 51,47 48,56" fill="#e6feff"/>
</svg>`,

  firerate: `${BASE}
  <rect width="68" height="68" rx="14" fill="#061f18"/>
  <g fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12,20 L26,34 L12,48" stroke="#00b894" stroke-width="4.5"/>
    <path d="M28,16 L44,34 L28,52" stroke="#22ffa8" stroke-width="4.5"/>
    <path d="M44,12 L60,34 L44,56" stroke="#e8fff5" stroke-width="4.5"/>
  </g>
</svg>`,

  orbitals: `${BASE}
  <rect width="68" height="68" rx="14" fill="#061d17"/>
  <circle cx="34" cy="34" r="20" fill="none" stroke="#22ffa8" stroke-width="2" stroke-dasharray="6 4"/>
  <circle cx="34" cy="34" r="6" fill="#00f0ff"/>
  <polygon points="34,4 39,14 34,20 29,14" fill="#22ffa8" stroke="#eafff5" stroke-width="1.2"/>
  <polygon points="34,64 39,54 34,48 29,54" fill="#22ffa8" stroke="#eafff5" stroke-width="1.2"/>
  <polygon points="4,34 14,29 20,34 14,39" fill="#22ffa8" stroke="#eafff5" stroke-width="1.2"/>
  <polygon points="64,34 54,29 48,34 54,39" fill="#22ffa8" stroke="#eafff5" stroke-width="1.2"/>
</svg>`,

  lightning: `${BASE}
  <rect width="68" height="68" rx="14" fill="#071926"/>
  <circle cx="14" cy="18" r="5" fill="#00f0ff"/>
  <circle cx="52" cy="34" r="5" fill="#ffe066"/>
  <circle cx="22" cy="54" r="5" fill="#00f0ff"/>
  <polyline points="14,18 32,20 26,32 52,34 34,42 38,50 22,54" fill="none" stroke="#00f0ff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  <polyline points="14,18 32,20 26,32 52,34 34,42 38,50 22,54" fill="none" stroke="#f0ffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`,

  nova: `${BASE}
  <rect width="68" height="68" rx="14" fill="#210f05"/>
  <circle cx="34" cy="34" r="24" fill="none" stroke="#ff7a1a" stroke-width="2.5" stroke-dasharray="10 5"/>
  <circle cx="34" cy="34" r="16" fill="none" stroke="#ffb800" stroke-width="3.5"/>
  <polygon points="34,12 40,28 56,34 40,40 34,56 28,40 12,34 28,28" fill="#ffe066"/>
  <circle cx="34" cy="34" r="6" fill="#ffffff"/>
</svg>`,

  magnet_speed: `${BASE}
  <rect width="68" height="68" rx="14" fill="#071f1a"/>
  <path d="M20,20 L20,38 A14,14 0 0 0 48,38 L48,20" fill="none" stroke="#22ffa8" stroke-width="8"/>
  <rect x="16" y="14" width="8" height="9" fill="#ff3355"/>
  <rect x="44" y="14" width="8" height="9" fill="#00f0ff"/>
  <path d="M12,56 L28,56 M40,56 L56,56" stroke="#80ffd0" stroke-width="2.5" stroke-linecap="round"/>
</svg>`,

  aegis_regen: `${BASE}
  <rect width="68" height="68" rx="14" fill="#071d26"/>
  <path d="M34,8 L56,16 V34 C56,47 46,56 34,61 C22,56 12,47 12,34 V16 Z" fill="#0c3445" stroke="#00f0ff" stroke-width="3"/>
  <rect x="30" y="22" width="8" height="24" rx="2" fill="#22ffa8"/>
  <rect x="22" y="30" width="24" height="8" rx="2" fill="#22ffa8"/>
</svg>`,

  crit_matrix: `${BASE}
  <rect width="68" height="68" rx="14" fill="#211805"/>
  <circle cx="34" cy="34" r="20" fill="none" stroke="#ffb800" stroke-width="2.6"/>
  <path d="M34,6 V18 M34,50 V62 M6,34 H18 M50,34 H62" stroke="#ffe066" stroke-width="3" stroke-linecap="round"/>
  <polygon points="34,20 40,34 34,48 28,34" fill="#ffe066"/>
  <circle cx="34" cy="34" r="4" fill="#ffffff"/>
</svg>`,

  pierce_power: `${BASE}
  <rect width="68" height="68" rx="14" fill="#071a26"/>
  <line x1="28" y1="14" x2="28" y2="54" stroke="#ff5c77" stroke-width="3" stroke-linecap="round" opacity="0.7"/>
  <line x1="44" y1="14" x2="44" y2="54" stroke="#ff5c77" stroke-width="3" stroke-linecap="round" opacity="0.7"/>
  <polygon points="60,34 36,20 40,30 8,30 8,38 40,38 36,48" fill="#00f0ff" stroke="#e8ffff" stroke-width="1.6"/>
</svg>`,

  heavy_caliber: `${BASE}
  <rect width="68" height="68" rx="14" fill="#241506"/>
  <polygon points="34,8 56,21 56,47 34,60 12,47 12,21" fill="#472a0b" stroke="#ffb800" stroke-width="3"/>
  <polygon points="34,18 46,26 46,42 34,50 22,42 22,26" fill="#ffb800"/>
  <circle cx="34" cy="34" r="6" fill="#fff8d6"/>
</svg>`,

  // Evolutions (Golden Arcane Artworks)
  evo_plasma_storm: `${BASE}
  <defs>
    <linearGradient id="epBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0d2b3b"/>
      <stop offset="100%" stop-color="#2b1e05"/>
    </linearGradient>
  </defs>
  <rect width="68" height="68" rx="14" fill="url(#epBg)" stroke="#ffe066" stroke-width="2.5"/>
  <path d="M6,24 L62,16 M6,34 L64,34 M6,44 L62,52" stroke="#00f0ff" stroke-width="5.5" stroke-linecap="round"/>
  <path d="M6,24 L62,16 M6,34 L64,34 M6,44 L62,52" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>
  <circle cx="16" cy="34" r="10" fill="#ffe066" stroke="#ffffff" stroke-width="2"/>
</svg>`,

  evo_serrated_vortex: `${BASE}
  <rect width="68" height="68" rx="14" fill="#2b1005" stroke="#ffe066" stroke-width="2.5"/>
  <path d="M34,4 L41,18 L56,12 L50,27 L64,32 L50,40 L58,54 L42,50 L36,64 L28,50 L12,56 L18,40 L4,34 L18,26 L10,12 L26,18 Z" fill="#ff7a1a" stroke="#ffe066" stroke-width="1.8"/>
  <circle cx="34" cy="34" r="12" fill="#1a0702" stroke="#ffe066" stroke-width="2.4"/>
  <circle cx="34" cy="34" r="5" fill="#ffffff"/>
</svg>`,

  evo_electric_judgment: `${BASE}
  <rect width="68" height="68" rx="14" fill="#091f2e" stroke="#ffe066" stroke-width="2.5"/>
  <ellipse cx="34" cy="54" rx="22" ry="7" fill="none" stroke="#ffe066" stroke-width="2.5"/>
  <polygon points="40,4 18,32 32,32 24,54 50,24 36,24" fill="#ffe066" stroke="#ffffff" stroke-width="1.5"/>
</svg>`,

  evo_blood_nova: `${BASE}
  <rect width="68" height="68" rx="14" fill="#290711" stroke="#ffe066" stroke-width="2.5"/>
  <circle cx="34" cy="34" r="24" fill="none" stroke="#ff2a55" stroke-width="4"/>
  <circle cx="34" cy="34" r="16" fill="none" stroke="#ffe066" stroke-width="2.5" stroke-dasharray="6 4"/>
  <path d="M34,16 C34,16 48,32 48,40 A14,14 0 0 1 20,40 C20,32 34,16 34,16 Z" fill="#ff2a55" stroke="#ffe066" stroke-width="2"/>
  <circle cx="34" cy="40" r="4" fill="#ffffff"/>
</svg>`,

  // Overclock Infinite Cards
  oc_damage: `${BASE}
  <rect width="68" height="68" rx="14" fill="#1f1706" stroke="#ffb800" stroke-width="2"/>
  <polygon points="34,10 56,52 34,42 12,52" fill="#ffb800" stroke="#fff3c4" stroke-width="2"/>
  <circle cx="34" cy="34" r="5" fill="#ffffff"/>
</svg>`,

  oc_haste: `${BASE}
  <rect width="68" height="68" rx="14" fill="#06211c" stroke="#22ffa8" stroke-width="2"/>
  <circle cx="34" cy="34" r="21" fill="none" stroke="#22ffa8" stroke-width="3" stroke-dasharray="14 6"/>
  <path d="M34,20 V34 L46,42" fill="none" stroke="#e8fff5" stroke-width="4" stroke-linecap="round"/>
</svg>`,

  oc_mend_blast: `${BASE}
  <rect width="68" height="68" rx="14" fill="#0a241d" stroke="#00f0ff" stroke-width="2"/>
  <circle cx="34" cy="34" r="22" fill="none" stroke="#00f0ff" stroke-width="2.5" stroke-dasharray="6 4"/>
  <rect x="29" y="18" width="10" height="32" rx="3" fill="#22ffa8"/>
  <rect x="18" y="29" width="32" height="10" rx="3" fill="#22ffa8"/>
</svg>`,

  oc_fortune: `${BASE}
  <rect width="68" height="68" rx="14" fill="#241a05" stroke="#ffe066" stroke-width="2"/>
  <polygon points="34,8 56,34 34,60 12,34" fill="#ffb800" stroke="#ffffff" stroke-width="2"/>
  <polygon points="34,20 44,34 34,48 24,34" fill="#fff7cc"/>
</svg>`,
};

export function getUpgradeIllustrationSvg(id: string): string {
  return CARD_ILLUSTRATIONS[id] ?? CARD_ILLUSTRATIONS.heavy_caliber;
}
