// Forms (src/effects/forms/<name>.js) that redraw a preset, by version. The
// original stays version 1 and is what a preset opens with. A correction
// replaces the form of version 2.
const second={
  snowVeil:[472],
  frozenWave:[476],
  flamingHoofprints:[445],
  lightningBlast:[506],
  dragonFire:[420],
  phoenix:[419],
  iceMeteor:[464],
  glacialSpike:[463],
  meteorShower:[410],
  giantMeteor:[411],
  waterPrison:[605],
  entanglingVines:[564],
  angelicWings:[710],
  divineHammer:[717],
  swordRain:[953]
}
// Index 0 holds the forms of version 2.
export const redraws=[second]
// These forms add to the original instead of replacing it. Each lists the extra
// layers of the original that it takes out.
export const accents={
  lightningBlast:[],
  lightningStrike:[],
  lightningSpear:[],
  fireball:['flame'],
  firebolt:[],
  fireSwords:['flame'],
  phoenix:['flame','leaves'],
  frostNova:['shards','snow'],
  iceBridge:[],
  snowVeil:[],
  thawingSpell:[],
  rockSpikes:[],
  treeAwakening:[],
  tidalWave:[],
  waterPrison:[],
  tinyBlackHole:[],
  goldenBolt:[],
  shadowBolt:[],
  voidTentacles:[],
  boneSpear:[]
}
