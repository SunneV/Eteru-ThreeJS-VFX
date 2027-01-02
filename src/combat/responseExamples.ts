// Intentional fixtures for the seven existing cards. Keep previews out of
// the published attack catalog and preserve the artist's material settings.
const previews={
  dissolve:{type:'slash',motion:'teleport',defenses:['guard']},
  conduct:{type:'lightning',variant:'chain',enemies:3,defenses:['hit','ward','hit']},
  freeze:{type:'wave',skin:'ice',count:3,defenses:['shatter']},
  cuts:{type:'slash',skin:'eclipse',motion:'dash',count:3,defenses:['shatter']},
  shore:{type:'meteor',variant:'comet',power:'heavy'},
  drain:{type:'beam',variant:'channel',skin:'eclipse'},
  bloom:{type:'volley',variant:'rain',skin:'wind',shots:9,enemies:3,defenses:['hit','evade','hit']}
}

export function responseExample(s){
  return {count:1,enemies:1,seed:s.seed,behavior:'scripted',shuffle:false,camera:'cinema',
    ...previews[s.surfaceResponse],compact:Number(s.lod)>=2,wetPath:s.wetPath,shore:s.shore,
    soil:s.soil,guardSurface:s.guardSurface,transferSpeed:s.transferSpeed}
}
