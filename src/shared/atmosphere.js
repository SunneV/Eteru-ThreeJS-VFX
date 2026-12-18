// Slender rays, low eddies, ribbons, orbiting folds and suspended filaments
// have different spatial envelopes. A motion study owns its own composition.
const profiles=new Map()
export {profiles}
function register(kinds,profile){
  for(const kind of kinds.split(' '))profiles.set(kind,profile)
}
register('aura heal vines crystals runes empower vault biome celestia grimoire ritual',0)
register('dust ripple wave splash fountain waterfall burst quake crack cataclysm tide frontier',1)
register('trail slash blade spirit gesture breath duel',2)
register('orb implosion nova portal rift elemental curse psyche fracture',3)
register('bolt beam laser wall vortex flame plumes smoke pyre umbra tempest',4)
register('shards sparks web mythos prism babylon conflux',5)
register('wind',6)
export function supportsAtmosphere(s){
  return !s.mod&&s.main!==false&&s.shieldMode!=='still'&&profiles.has(s.kind)
}

