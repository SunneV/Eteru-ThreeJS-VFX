// Crisp duotone inline SVG icon library for Eteru Survival.
// Zero url(), zero data:image base64, scales cleanly at any DPI.

const S=(body)=>`<svg class="__CLS__" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`

export const ICONS=Object.freeze({
  // ── Weapons (7) ──────────────────────────────────────────────
  slash:S('<path d="M18.5 3.5C13.5 5 8 10 4.5 16.5" opacity=".4"/><path d="M20 4l-9.5 9.5"/><path d="M7.5 10.5l6 6"/><path d="M4.5 19.5l3.5-3.5"/><path d="M13 3c4.2 1.2 6.8 3.8 8 8" stroke-width="1.4" opacity=".85"/>'),
  bolt:S('<path d="M3 19c2-7 8-12 16-14"/><path d="M6 20c3.5-5 8-8 14-9" opacity=".75"/><path d="M4 13c3-4 7-7 13-9" opacity=".6"/><path d="M16 4l4 1-2.5 3.2"/><path d="M17 10l3.5 1-2.5 2.5"/>'),
  aura:S('<circle cx="12" cy="12" r="2.6" fill="currentColor" opacity=".85"/><circle cx="12" cy="12" r="6" stroke-dasharray="3 2.2"/><circle cx="12" cy="12" r="9.6" opacity=".6"/>'),
  shield_parry:S('<path d="M12 2.8l7 2.8v5.8c0 4.6-2.9 8.2-7 9.8-4.1-1.6-7-5.2-7-9.8V5.6l7-2.8z" fill="currentColor" fill-opacity=".18"/><path d="M12 2.8v18.4"/><circle cx="12" cy="11" r="2" fill="currentColor"/>'),
  orbit:S('<ellipse cx="12" cy="12" rx="9.2" ry="4.4" transform="rotate(-24 12 12)" opacity=".75"/><path d="M5.5 7.2l2.4 2.4M16.1 14.4l2.4 2.4" stroke-width="2.1"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/>'),
  lightning:S('<path d="M13.5 2.5L6.5 13h5l-1 8.5 7-10.5h-5l1-8.5z" fill="currentColor" fill-opacity=".22"/>'),
  meteor:S('<circle cx="10" cy="14" r="5" fill="currentColor" fill-opacity=".24"/><path d="M13.6 10.4L20.5 3.5"/><path d="M11 8.5L16.5 3" opacity=".7"/><path d="M15.5 13L21 7.5" opacity=".7"/>'),

  // ── Eteru Slash Modular Upgrades & Traits (11) ───────────────
  slash_angle:S('<path d="M4 17a9.5 9.5 0 0 1 16 0" stroke-width="2.1"/><path d="M4 17L12 9l8 8" opacity=".65"/><path d="M12 9v8" stroke-dasharray="2 2"/>'),
  slash_range:S('<path d="M4 19L19 4"/><path d="M13 4h6v6"/><path d="M4 12a8 8 0 0 1 8 8" opacity=".6"/>'),
  slash_size:S('<path d="M5 17C6 9 12 4.5 19.5 4.5c-1.5 6.5-5.5 11.5-11.5 13.5L5 17z" fill="currentColor" fill-opacity=".24"/><path d="M5 17l-1.5 3.5L7 19"/>'),
  slash_speed:S('<path d="M3 8h9M5 12h12M3 16h8"/><path d="M16 6l5 6-5 6"/>'),
  slash_count:S('<path d="M5 18L15 8M9 19L19 9" stroke-width="2"/><path d="M3 13l7-7" opacity=".7"/><circle cx="18.5" cy="5.5" r="1.4" fill="currentColor"/>'),
  aether_wave:S('<path d="M3 14c4-5 8-5 12 0s6 4 6-2"/><path d="M3 9c4-4 8-4 12 0s5 3 6-1" opacity=".65"/><path d="M4 18.5c3.5-2.5 7.5-2.5 11 0" opacity=".45"/>'),
  cinder_burn:S('<path d="M12 2.8c1.4 3.3 4.8 5.2 4.8 9.2a4.8 4.8 0 0 1-9.6 0c0-2.2 1-3.8 2.2-5.2-.1 1.6.7 2.4 1.4 2.4-.2-2.6.4-4.5 1.2-6.4z" fill="currentColor" fill-opacity=".22"/>'),
  frost_edge:S('<path d="M12 2.5v19M3.5 7.5l17 9M20.5 7.5l-17 9"/><path d="M12 5.5l-2-1.5M12 5.5l2-1.5M12 18.5l-2 1.5M12 18.5l2 1.5" stroke-width="1.5"/>'),
  storm_arc:S('<path d="M4 13l4-4 2.5 3.5L15 6l2 5 3-2"/><circle cx="4" cy="13" r="1.4" fill="currentColor"/><circle cx="20" cy="9" r="1.4" fill="currentColor"/>'),
  vortex_draw:S('<path d="M12 12m-1 0a1 1 0 1 0 2 0 3 3 0 1 0-6 0 6 6 0 1 0 12 0 9 9 0 0 0-16-5.5"/>'),
  soul_siphon:S('<path d="M12 3.2c-3.2 4.5-6 7.8-6 11a6 6 0 0 0 12 0c0-3.2-2.8-6.5-6-11z" fill="currentColor" fill-opacity=".24"/><path d="M12 10.5v5.5M9.2 13.2h5.6"/>'),

  // ── Passives (11) ────────────────────────────────────────────
  iron_band:S('<path d="M7 10a5 5 0 0 1 10 0v2c0 4-2.2 7-5 7s-5-3-5-7v-2z" fill="currentColor" fill-opacity=".18"/><path d="M9.5 11.5L12 9l2.5 2.5M12 9v6"/>'),
  quick_tome:S('<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4.2l3 1.8"/><path d="M9.5 3h5M12 3v2.5"/>'),
  silver_wings:S('<path d="M3.5 14c4-6 9.5-8.5 17-7.5-2.5 3-5.2 5.4-8.8 6.8 2.2.2 4-.1 5.6-.7-2.6 2.8-6.4 4.4-11 4.2L3.5 14z" fill="currentColor" fill-opacity=".18"/>'),
  lucky_clover:S('<circle cx="12" cy="7.5" r="3" fill="currentColor" fill-opacity=".22"/><circle cx="7.5" cy="12" r="3" fill="currentColor" fill-opacity=".22"/><circle cx="16.5" cy="12" r="3" fill="currentColor" fill-opacity=".22"/><circle cx="12" cy="15.5" r="2.6" fill="currentColor" fill-opacity=".22"/><path d="M12 16.5c0 2.5-1.2 4-2.6 5"/>'),
  vital_heart:S('<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20z" fill="currentColor" fill-opacity=".24"/><path d="M9.2 12h2l1.2-2.2 1.4 4.4 1-2.2h1.5" stroke-width="1.5"/>'),
  warden_plate:S('<path d="M5 7l7-3.5L19 7v5.5c0 4-3 7-7 8.5-4-1.5-7-4.5-7-8.5V7z" fill="currentColor" fill-opacity=".16"/><path d="M8.5 11.5L12 14l3.5-2.5"/>'),
  soul_magnet:S('<path d="M6 5v7a6 6 0 0 0 12 0V5"/><path d="M6 8h3.5M14.5 8H18"/><path d="M6 5h3.5v4H6zM14.5 5H18v4h-3.5z" fill="currentColor" fill-opacity=".28"/>'),
  scholar_crown:S('<path d="M4 17L6 8l6 4 6-4 2 9H4z" fill="currentColor" fill-opacity=".22"/><circle cx="6" cy="6.5" r="1.1" fill="currentColor"/><circle cx="12" cy="5" r="1.2" fill="currentColor"/><circle cx="18" cy="6.5" r="1.1" fill="currentColor"/>'),
  gilded_mask:S('<circle cx="12" cy="12" r="8.2" fill="currentColor" fill-opacity=".2"/><circle cx="12" cy="12" r="5.2" stroke-dasharray="2.5 2"/><path d="M12 8.2v7.6M10.2 10.2h3.6M10.2 13.8h3.6"/>'),
  crimson_candelabra:S('<circle cx="12" cy="12" r="7.2" fill="currentColor" fill-opacity=".16"/><circle cx="12" cy="12" r="3" fill="currentColor"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6"/>'),
  echo_duplicator:S('<circle cx="9.2" cy="12" r="5.5" fill="currentColor" fill-opacity=".16"/><circle cx="14.8" cy="12" r="5.5" fill="currentColor" fill-opacity=".16"/>'),

  // ── HUD, Actions, Rewards & Marker Toggles ───────────────────
  dash:S('<path d="M3 12h11M11 6l6 6-6 6"/><path d="M5 7h4M5 17h4" opacity=".6"/>'),
  ultima:S('<circle cx="12" cy="12" r="4.2" fill="currentColor" fill-opacity=".35"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.2 2.2M16.9 16.9l2.2 2.2M19.1 4.9l-2.2 2.2M7.1 16.9l-2.2 2.2"/>'),
  evolution:S('<path d="M12 2.5l2.8 6.1 6.7.7-5 4.5 1.5 6.5-6-3.5-6 3.5 1.5-6.5-5-4.5 6.7-.7L12 2.5z" fill="currentColor" fill-opacity=".3"/>'),
  heal:S('<path d="M12 5v14M5 12h14" stroke-width="2.6"/><circle cx="12" cy="12" r="9.2" opacity=".5"/>'),
  coins:S('<circle cx="12" cy="12" r="7.5" fill="currentColor" fill-opacity=".28"/><path d="M12 8v8M9.8 10h4.4M9.8 14h4.4"/>'),
  kills:S('<circle cx="12" cy="10.5" r="5.8" fill="currentColor" fill-opacity=".18"/><circle cx="9.8" cy="10.2" r="1.2" fill="currentColor"/><circle cx="14.2" cy="10.2" r="1.2" fill="currentColor"/><path d="M9.5 16.2v2.3h5v-2.3"/>'),
  barrier:S('<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" fill="currentColor" fill-opacity=".16"/><rect x="8.5" y="10.5" width="7" height="5" rx="1"/>'),
  gold:S('<rect x="4.5" y="8" width="15" height="10.5" rx="1.6" fill="currentColor" fill-opacity=".22"/><path d="M4.5 12h15M10.5 12v2.5h3V12"/>'),
  elite:S('<path d="M4 18l1.8-9 4.5 3.6L12 5l1.7 7.6L18.2 9 20 18H4z" fill="currentColor" fill-opacity=".24"/>'),
  marker_danger:S('<path d="M12 3.5l9 16H3l9-16z" fill="currentColor" fill-opacity=".22"/><path d="M12 9.5v4.5M12 17v.2"/>'),
  marker_heal:S('<circle cx="12" cy="12" r="8.2" fill="currentColor" fill-opacity=".2"/><path d="M12 8v8M8 12h8"/>'),
  marker_player:S('<circle cx="12" cy="12" r="8" stroke-dasharray="3 2"/><circle cx="12" cy="12" r="2.6" fill="currentColor"/>')
})

export function renderIcon(id,cls='svSvgIcon'){
  const raw=ICONS[id]||ICONS.evolution
  return raw.replace('__CLS__',cls)
}
