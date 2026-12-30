// Forms (src/effects/forms/<name>.js) that redraw a preset, by version. The
// original stays version 1 and is what a preset opens with. A correction
// replaces the form of version 2.
const second={
  layeredCrown:Array.from({length:80},(_,i)=>5109+i),
  snowVeil:[472],
  frozenWave:[476],
  flamingHoofprints:[445],
  lightningBlast:[506],
  dragonFire:[420],
  iceMeteor:[464],
  glacialSpike:[463],
  meteorShower:[410],
  giantMeteor:[411],
  waterPrison:[605],
  entanglingVines:[564],
  divineHammer:[717],
  swordRain:[953]
}
// Redraws that took the place of the original. The preset has one version again
// and opens with its form.
export const successors={
  angelicWings:710,
  searingPinions:3107,
  crownwardFlight:3180,
  starBurial:3195,
  zenithWings:3101,
  exilesTears:3136,
  letterToTheSky:3162,
  ashenStair:3127,
  flightAgainstTime:3108,
  endlessFlight:3193,
  stormFan:3102,
  crystalLullaby:3167,
  midnightPlume:3103,
  moonMoth:2849,
  foundryPhoenix:3678,
  wingsOfFire:433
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
