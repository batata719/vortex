export type AriaMood = 'calm' | 'alert' | 'danger';

export function getAriaPortraitSvg(mood: AriaMood): string {
  if (mood === 'danger') {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56" viewBox="0 0 56 56">
  <defs>
    <radialGradient id="ariaDangerG" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#fff0f5"/>
      <stop offset="40%" stop-color="#ff1e56"/>
      <stop offset="100%" stop-color="#ff1e56" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="56" height="56" rx="14" fill="#260711" stroke="#ff1e56" stroke-width="2"/>
  <circle cx="28" cy="28" r="22" fill="url(#ariaDangerG)" opacity="0.65"/>
  <!-- High-alert crimson spikes -->
  <path d="M28,5 L32,12 H24 Z M28,51 L32,44 H24 Z M5,28 L12,24 V32 Z M51,28 L44,24 V32 Z" fill="#ff3b6b"/>
  <circle cx="28" cy="28" r="15" fill="none" stroke="#ff80ab" stroke-width="1.8" stroke-dasharray="6 4"/>
  <!-- Contracted tactical iris -->
  <polygon points="28,17 39,28 28,39 17,28" fill="#18040a" stroke="#ff1e56" stroke-width="2.2"/>
  <polygon points="28,22 33,28 28,34 23,28" fill="#fff0f5"/>
</svg>`;
  }

  if (mood === 'alert') {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56" viewBox="0 0 56 56">
  <defs>
    <radialGradient id="ariaAlertG" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#fff8d6"/>
      <stop offset="44%" stop-color="#ffb800"/>
      <stop offset="100%" stop-color="#ffb800" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="56" height="56" rx="14" fill="#211705" stroke="#ffb800" stroke-width="2"/>
  <circle cx="28" cy="28" r="21" fill="url(#ariaAlertG)" opacity="0.6"/>
  <!-- Amber telemetry arcs -->
  <circle cx="28" cy="28" r="18" fill="none" stroke="#ffe066" stroke-width="1.8" stroke-dasharray="14 8"/>
  <circle cx="28" cy="28" r="13" fill="none" stroke="#ffb800" stroke-width="1.5"/>
  <!-- Focused triangular aperture -->
  <polygon points="28,16 39,35 17,35" fill="#1a1204" stroke="#ffe066" stroke-width="2" stroke-linejoin="round"/>
  <circle cx="28" cy="29" r="4.5" fill="#fff8d6"/>
</svg>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56" viewBox="0 0 56 56">
  <defs>
    <radialGradient id="ariaCalmG" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#e8ffff"/>
      <stop offset="42%" stop-color="#00e8ff"/>
      <stop offset="100%" stop-color="#00e8ff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="56" height="56" rx="14" fill="#071926" stroke="#00e8ff" stroke-width="2"/>
  <circle cx="28" cy="28" r="21" fill="url(#ariaCalmG)" opacity="0.6"/>
  <!-- Serene harmonic holographic rings -->
  <circle cx="28" cy="28" r="19" fill="none" stroke="#22ffa8" stroke-width="1.4" stroke-dasharray="18 10" opacity="0.85"/>
  <circle cx="28" cy="28" r="14" fill="none" stroke="#00e8ff" stroke-width="1.8"/>
  <!-- Open serene diamond iris -->
  <polygon points="28,17 40,28 28,39 16,28" fill="#05131c" stroke="#8ff7ff" stroke-width="1.8"/>
  <circle cx="28" cy="28" r="5" fill="#e8ffff"/>
  <circle cx="28" cy="11" r="2" fill="#22ffa8"/>
  <circle cx="28" cy="45" r="2" fill="#22ffa8"/>
</svg>`;
}
