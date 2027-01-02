// Each row pairs an incoming motion with a distinct physical response.
// The cue times, focus and launch position are shared by both renderers and the camera.
const scores=[
  // Water against fire
  ['Clash of Tides','Surf hits a fire jet, erupting into a fan of scalding steam.',0,2.1,6.4,23,52,61,'13bff5 ff4918 fffadb'],
  ['Rime Channel','Converging currents heave up a comb of ice.',1,.9,5.5,19,46,57,'235dff 10d7a8 cfefff'],
  ['Storm on the Levee','Two swells break into a branching electrical storm.',2,2.8,5.2,28,59,64,'0897ff 947dff f2ffff'],
  ['Solstice Eye','Gold fire winds an oncoming current into a storm column.',3,1.4,6.8,26,48,57,'24d5c9 f7a027 fffaea'],
  ['Crown of Geysers','Two hot springs unfurl a flower of foam.',5,2.45,5.8,21,54,64,'19bed4 fa617c ffe7be'],

  // Glacial thrusts into a molten shelf
  ['Caldera Rupture','Glacial blades pierce a lava bed and erupt from the crater.',1,.48,5.7,23,47,55,'7feeff ff5112 fff9e7'],
  ['Glacial Siphon','An under-ice tremor releases tall plumes of water.',0,.35,5.2,28,56,67,'317fce ff833b e4ffff'],
  ['Aurora in Ash','Ice splinters discharge through hot volcanic dust.',2,1.2,6.1,32,51,59,'41c9ff e63f15 fdf9b4'],
  ['Obsidian Sword','Fire and frost forge diagonal blades of obsidian.',4,1.25,4.7,24,46,58,'61adff cd3307 ffb754'],
  ['Sun Crystal','A refracting crystal condenses inside ruptured magma.',6,.76,6.3,22,57,65,'96f9ff db4313 fff397'],

  // Thunder and basalt
  ['Giant’s Conductor','Lightning hits a basalt spire and forks through the cracks.',2,1.65,4.5,28,42,49,'6887ff eba862 fcf5ff'],
  ['Peak Crusher','A discharge splits a rocky tooth into smaller columns.',1,2.65,5.7,31,53,62,'af85ff b17b67 fffadb'],
  ['Cyclone Grit','A dust funnel lifts stones loosened by a strike.',3,1.1,5.1,21,44,55,'4acbe1 dc7642 fff7bb'],
  ['Thunder Under the Skin','Crimson arcs scythe across the slope after a strike.',4,1.98,4.9,25,48,54,'f04d71 987a6b ffecb2'],
  ['Mine Collapse','A lightning-struck pillar draws rubble into its collapsing core.',7,2.45,6.4,27,51,60,'4574ff a37e5e fbf6df'],

  // Frost cyclones
  ['Fang of Winter','A frost cyclone drives a crown of icicles into the ground.',1,.63,6.6,18,55,66,'befdff 258add ebf3ff'],
  ['Snow Flare','Arcs ignite where two spiralling winds intersect.',2,2.2,5.7,24,50,59,'21c7f5 4549ff efd7ff'],
  ['Northern Needles','Pressurised frost unleashes a crosswind of cutting needles.',4,2.87,5.3,18,49,57,'c4f8ff 566bdb ffecff'],
  ['Pole Star','Compressed snow blooms into six petals.',5,2.59,6.2,19,46,56,'50f3de 3263ee f4ffff'],
  ['Blizzard Prism','Ray-splitting amber crystallises in a whirling blizzard.',6,2.42,6.8,23,53,60,'abe8ff 357ac3 ffca67'],

  // Intersecting crescent blades
  ['Monsoon Sickles','Opposing crescents release a plume of water.',0,1.5,4.8,20,45,54,'32d8be 2b84fe ffdf87'],
  ['Split Sky','Crossing cuts tear open the sky with lightning.',2,2.55,4.5,18,46,55,'f24d98 a855fd fff3ff'],
  ['Crimson Typhoon','Two curved blades pull up a vortex of fire.',3,1.1,5.4,25,44,54,'ff3214 f59517 fffcc5'],
  ['Four Winds','Four cutting wakes rebound from a collision of blades.',4,2.4,4.6,17,40,47,'25cfff ff9675 fdf4da'],
  ['Horizon Cut','Twin arcs fold into a dark core that bursts with light.',7,2.84,5.8,23,50,59,'c12488 4348e5 fde9ef'],

  // Charged roots
  ['Mangrove Well','Interlacing roots draw an eruption of water from the soil.',0,1.46,6.9,22,56,67,'b7ea41 1b9f82 8feaff'],
  ['Glass Thorn','Sap from rising shoots freezes into pointed crystals.',1,1.18,6.2,20,54,62,'40e295 dfed65 ddffff'],
  ['Storm Veins','Vines gather charge and pass it through forked veins.',2,3.18,6.7,18,52,61,'5ec54c 12cdb2 fff774'],
  ['Volcanic Bloom','Flaming shoots unfold a blossom of embers.',5,2.32,7.2,22,53,64,'fb460b eaa329 ffffc1'],
  ['Forest Pearl','Vines cradle a dewdrop that splits light into rays.',6,2.78,6.6,25,55,63,'319849 70ec8a fdeb8e'],

  // Prism caustics
  ['Chalice of Light','Droplets meet at the focus of a lens and jet out in arcs.',0,2.42,6.3,24,51,61,'1ea2f7 f4b632 e3fcff'],
  ['Amethyst Rift','Concentrated rays split a shell of amethyst.',1,1.71,5.7,26,52,59,'8b35e6 ff93b3 d0faff'],
  ['Mirror Storm','Reflections set a column of storm clouds in motion.',3,1.98,6.4,26,55,65,'4e84f7 67fae9 ffdf97'],
  ['Solstice Rosette','Intersecting sunbeams open a golden rosette.',5,2.37,5.8,27,54,64,'f99936 ff5d4e fff6b0'],
  ['Spectral Split','Crystal faces deflect coloured beams outward.',6,2.92,5.4,24,48,55,'ed427b 4bbaf8 fff782'],

  // Tidal gravity
  ['Black Spring','Streams tighten their orbit and erupt under pressure.',0,1.8,6.2,20,56,64,'3e27c9 33bec9 e8fcff'],
  ['Star Entanglement','Clashing spirals cast lightning across the orbits.',2,2.82,5.9,22,51,58,'7433f3 ff339d cffeff'],
  ['Pressure Chamber','Collapsing rings channel energy vertically upward.',3,1.9,6.7,25,55,66,'2952cf 23efc7 d8f5ff'],
  ['Pericentre Tear','At its narrowest point the orbit breaks into diagonal cuts.',4,2.53,5.2,19,52,60,'8117df f74146 fffcb8'],
  ['Well of Two Suns','Twin stellar coronas collapse into a singularity and flare again.',7,2.54,7.1,26,54,67,'fe6734 4583fe fff2b5']
] as const
const charge=['Rising tide','Uplift','Ionisation','Gale','Wind-up','Sprouting','Refraction','Orbit']
const reaction=['Fountain','Crystallisation','Discharge','Cyclone','Severance','Bloom','Spectrum','Collapse']
export function confluxCatalog(){
  return scores.map(([short,name,response,h,duration,a,b,c,hex],variant)=>{
    const source=Math.floor(variant/5),launch=a/100,hit=b/100,wave=c/100
    const focus=[0,h,0]
    const origin=[[-5.1,.42,.3],[0,5.76,.18],[.6,6.35,-.3],[-1.95,5.7,0],[-4.7,h,.25],[-1.8,.2,.4],[-4.5,5,.3],[-4.3,h,.4]][source]
    const contacts=[{at:hit,type:['blast','quake','impact','wave','cut','impact','blast','blast'][source],power:[1.07,1.16,.83,.88,.95,.6,.77,.94][source],span:.31,x:source===4?.93:.12,y:source===5?.73:-.86},
      {at:wave,type:['splash','quake','impact','wave','cut','wave','blast','blast'][response],power:[.62,.76,.53,.6,.8,.39,.61,1.06][response],span:response===3?.46:.28,x:response===4?-.85:0,y:.84}]
    return {id:4681+variant,kind:'conflux',cat:'elemental-clashes',short,name,variant,
      size:1,energy:1,duration,loop:false,scaleTag:'epic',inspiration:'Elemental Clashes',mods:[],
      element:['Water','Ice','Lightning','Air','Fire','Nature','Light','Cosmos'][source],
      colors:hex.split(' ').map(x=>'#'+x),cine:{rig:'conflux',launch,hit,wave,origin,focus},contacts,
      phases:[[0,charge[source]],[launch,'Approach'],[hit,'Collision'],[wave,reaction[response]],[.845,'Dissipation']],
      sourceMotion:source,reaction:response}
  })
}
