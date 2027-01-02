// Picture of each library category, by category key: a new pack category
// names its own entry instead of relying on its position in the list.
import {categoryKeyOf} from '../catalog/collection.js'

export const categoryArt={
  'footsteps-movement':'stones','weather':'snow','wind-pollen':'wind','water-fluids':'drop',
  'environment':'leaf','melee-combat':'sword','hits-impacts':'spark','ranged-weapons':'sword',
  'fire-lava':'fire','ice-frost':'snow','lightning':'bolt','earth-nature':'leaf','water-blood-poison':'drop',
  'arcane-magic':'gem','light-healing':'sun','shadow-void':'moon','barriers-shields':'shield',
  'teleportation':'portal','status-effects-auras':'heart','ultimates-bosses-loot':'wand',
  'magic-volleys':'sword','smoke-eruptions':'smoke','cataclysms':'moon','elemental-control':'drop',
  'heavy-clashes':'sword','sword-arts':'sword','footprints-tracks':'leaf','spatial-rifts':'portal',
  'buffs-auras':'sun','relic-vault':'sword','spirit-arts':'sword','living-biomes':'leaf',
  'vanguard-combat':'fire','celestial-wings':'sun','arcane-summons':'moon','kinetic-gestures':'bolt',
  'ancient-grimoire':'gem','cursed-seals':'portal','pyrokinesis':'fire','neon-geometry':'gem',
  'elemental-swordplay':'drop','high-sorcery':'wind','psychic-force':'bolt','shadow-monarch':'moon',
  'grand-rituals':'sun','spellblade-duels':'snow','astral-arsenal':'portal','barriers':'shield','ocean':'drop',
  'combinations':'sword','sky-judgments':'sun','meteors':'fire','sieges':'shield','elemental-clashes':'bolt',
  'dimensional-fractures':'portal','light-vaults':'shield','water-choreography':'drop','living-fire':'fire',
  'electricity':'bolt','atelier-arcana':'wand','survival-ultimates':'sun','watercolor-grove':'leaf','archmage-duel':'wand','living-wonders':'gem','flags':'sun','dragons':'bolt',
  'space-fields':'shield','space-weapons':'bolt','refraction':'gem','butterflies':'wing','insects':'leaf','flowers-and-leaves':'leaf'
}
export const artOfCategory=e=>categoryArt[categoryKeyOf(e)]
