// The text beside the glyph supplies its accessible name. Each path is drawn
// on a 24 px grid so labels, menus and the graph can share the same silhouettes.
const outlines={
  angelic:'M12 19 9 13Q4 14 2 4l8 4 2 5 2-5 8-4q-2 10-7 9ZM4 9l5 2M20 9l-5 2M6 14l4 2M18 14l-4 2M9 4q3-2 6 0-3 2-6 0Z',
  lightning:'M14 2 4 14h7l-2 8L20 9h-7Z',
  meteor:'M19 3 9 10a6 6 0 1 0 6 7l7-12-6 4ZM5 16a3 3 0 1 0 6 0 3 3 0 0 0-6 0ZM3 10l5-5M16 21l5-5',
  sword:'M8 16 19 3l2 0 0 3L10 18M5 13l6 6M8 16l-5 5M3 19l2 2',
  katana:'M8 16C14 11 19 6 22 2c-1 6-5 12-12 16M6 14l5 5M8 17l-5 4M5 18l1 1',
  greatsword:'M7 15 15 4l7-2-2 7-11 8ZM10 14l8-8M3 13l3 1 4 4 1 3M7 17l-4 4M2 20l2 2',
  axe:'M3 21 18 5M9 5c4 1 7 0 10-3l3 3c-3 3-4 6-3 10-5-1-9-5-10-10ZM8 14l2 2',
  hammer:'M4 20 14 10M6 22 16 12M9 5l3-3 10 10-4 4L8 6ZM10 8l4-4M16 14l4-4',
  scythe:'M5 22 14 3M5 4c9-3 15 0 17 10-4-5-9-7-17-7ZM7 17l3 1',
  dagger:'M10 14 13 7l8-4-4 8-7 3ZM7 11l6 6M10 14l-6 6M6 16l2 2M3 19l2 2',
  spear:'M3 21 15 9M12 9l2-4 8-3-3 8-4 2ZM15 9l5-5M9 11l4 4M5 16l3 3',
  bow:'M6 2c12 3 12 17 0 20L3 12ZM3 12h19M18 9l4 3-4 3',
  crossbow:'M2 11Q12 1 22 11L12 17ZM10 8V21H14V8M12 12V2M9 5L12 2L15 5',
  shield:'M12 2c2 2 6 3 9 3v6c0 5-4 9-9 11-5-2-9-6-9-11V5c3 0 7-1 9-3ZM12 6v12M7 10h10',
  staff:'M4 21 15 10M6 22 17 11M14 11c-2-5 2-10 6-8s1 7-2 5M12 12l3 3M7 17l3 3',
  crescent_staff:'M4 21 14 11M11 12l3 3M17 2a6 6 0 1 0 5 7 5 5 0 0 1-5-7ZM18 4l1 1',
  crystal_staff:'M3 21 13 11M9 12l3 3M12 8l3-5 6-1-1 6-5 3ZM15 8l6-6',
  wand:'M3 21 14 10M5 17l2 2M18 2l1 4 3 1-3 1-1 4-1-4-3-1 3-1ZM9 3v4M7 5h4M17 17h4M19 15v4',
  none:'M7 20l-4-7a2 2 0 0 1 3-2l2 2V6a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-5a1.5 1.5 0 0 1 3 0v6-3a1.5 1.5 0 0 1 3 0v6l-3 6H8Z'
}

export function equipmentIcon(id){
  const d=Object.hasOwn(outlines,id)?outlines[id]:outlines.none
  return '<svg class="equipmentIcon" aria-hidden="true" focusable="false" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>'
}
