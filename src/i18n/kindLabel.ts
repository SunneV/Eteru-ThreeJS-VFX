import {lang,t} from './runtime.js'
import kinds from './en/extraKinds.js'

// A renderer covering an entire collection uses that collection's label.
// Shared renderers keep their own visual names. Unknown IDs stay untouched.
const collections={
  plumes:'smokeEruptions',
  cataclysm:'cataclysms',
  elemental:'elementalControl',
  tracks:'footprintsTracks',
  rift:'spatialRifts',
  empower:'buffsAuras',
  vault:'relicVault',
  spirit:'spiritArts',
  biome:'livingBiomes',
  frontier:'vanguardCombat',
  celestia:'celestialWings',
  mythos:'arcaneSummons',
  gesture:'kineticGestures',
  grimoire:'ancientGrimoire',
  curse:'cursedSeals',
  pyre:'pyrokinesis',
  prism:'neonGeometry',
  breath:'elementalSwordplay',
  tempest:'highSorcery',
  psyche:'psychicForce',
  umbra:'shadowMonarch',
  ritual:'grandRituals',
  duel:'spellbladeDuels',
  babylon:'astralArsenal',
  bastion:'barriers',
  tide:'ocean',
  judgment:'skyJudgments',
  bolide:'meteors',
  siege:'sieges',
  conflux:'elementalClashes',
  fracture:'dimensionalFractures',
  aureole:'lightVaults',
  current:'waterChoreography',
  kiln:'livingFire',
  electric:'electricity',
  breaker:'waterImpacts',
  atelier:'atelierArcana',
  legends:'arcaneForms',
  atlas:'volumeAtlas',
  ultimates:'survivalUltimates',
  grove:'watercolorGrove',
  archmage:'archmageDuel',
  wonder:'livingWonders',gift:'livingWonders',midnight:'livingWonders',wish:'livingWonders',yearfire:'livingWonders',firewords:'livingWonders',
  countryflag:'flags',dragon:'dragons',summons:'dragons',refraction:'refraction',butterflies:'butterflies',butterflystorm:'butterflies',insects:'insects',meadow:'flowersAndLeaves',
  spacefield:'forceFields',spaceweapon:'spaceWeapons'
}

export function kindLabel(kind){
  if(lang==='en'||!kind)return kind
  if(Object.hasOwn(collections,kind))return t('catalogTerms.'+collections[kind])
  return Object.hasOwn(kinds,kind)?t('extraKinds.'+kind):kind
}
