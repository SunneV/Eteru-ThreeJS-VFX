// Four distinct Atelier Arcana flagship compositions (#4813..#4816).
// Each entry uses a completely different physical and visual domain:
//   0: Golden Loom             (tailored standing-wave threads & seam snap)
//   1: Chronoshatter Astrolabe (armillary clockwork, stasis freeze & temporal rewind)
//   2: Mycelial Nocturne Bloom (creeping bioluminescent hyphae, chalices & medusa spores)
//   3: Ferrofluid Crucible     (magnetic Rosensweig liquid-metal core & anvil ricochets)

export function atelierCatalog(){
  return [
    {
      id:4813,
      cat:'atelier-arcana',
      kind:'atelier',
      variant:0,
      short:'Golden Loom',
      name:'Six needles stitch a taut corset of golden threads that vibrate in standing-wave harmonics before cinching shut.',
      inspiration:'Atelier Arcana',
      element:'Light',
      scaleTag:'epic',
      colors:['#2c1808','#e69c24','#fff7d6'],
      mods:[],
      size:1,
      energy:1,
      weaveSpan:1,
      harmonicDrive:1,
      duration:3.6,
      loop:false,
      phases:[[0,'Needle Draw'],[0.28,'Harmonic Tension'],[0.74,'Seam Snap'],[0.90,'Golden Dust']],
      contacts:[
        {at:0.32,type:'contact',power:0.48,span:0.24,x:0,y:1.25,point:[0,1.25,0]},
        {at:0.74,type:'cut',power:0.95,span:0.22,x:0,y:1.30,point:[0,1.30,0]}
      ],
      keywords:'loom needle thread stitch seam tailor corset harmonic string gold bind atelier'
    },
    {
      id:4814,
      cat:'atelier-arcana',
      kind:'atelier',
      variant:1,
      short:'Chronoshatter Astrolabe',
      name:'Tri-axial armillary rings erupt prismatic time-shards, freeze them motionless in mid-air stasis, and rewind them into the core.',
      inspiration:'Atelier Arcana',
      element:'Arcane',
      scaleTag:'epic',
      colors:['#0c1a3e','#3da9fc','#ffe7a3'],
      mods:[],
      size:1,
      energy:1,
      weaveSpan:1,
      harmonicDrive:1,
      duration:4.6,
      loop:false,
      phases:[[0,'Clockwork Spin'],[0.26,'Temporal Stasis'],[0.70,'Reverse Rewind'],[0.92,'Core Implosion']],
      contacts:[
        {at:0.26,type:'wave',power:0.68,span:0.36,x:0,y:1.42,point:[0,1.42,0]},
        {at:0.92,type:'blast',power:0.92,span:0.18,x:0,y:1.42,point:[0,1.42,0]}
      ],
      keywords:'time clock astrolabe armillary freeze stasis rewind prism glass shard chronos dilation'
    },
    {
      id:4815,
      cat:'atelier-arcana',
      kind:'atelier',
      variant:2,
      short:'Mycelial Nocturne Bloom',
      name:'Branching bioluminescent hyphae creep across the soil, sprouting translucent chalices that exhale drifting medusa spores.',
      inspiration:'Atelier Arcana',
      element:'Nature',
      scaleTag:'medium',
      colors:['#052226','#1be3b2','#ffe89c'],
      mods:[],
      size:1,
      energy:1,
      weaveSpan:1,
      harmonicDrive:1,
      duration:6.4,
      loop:true,
      phases:[[0,'Hyphae Pulse'],[0.25,'Chalice Breath'],[0.50,'Spore Exhale'],[0.75,'Canopy Drift']],
      contacts:[],
      keywords:'mycelium mushroom spore bioluminescent root hyphae forest sanctuary heal jellyfish bloom'
    },
    {
      id:4816,
      cat:'atelier-arcana',
      kind:'atelier',
      variant:3,
      short:'Ferrofluid Crucible',
      name:'An obsidian liquid-metal sphere bristles with magnetic spikes over molten fissures before hurling slag and ricocheting forge sparks.',
      inspiration:'Atelier Arcana',
      element:'Fire',
      scaleTag:'epic',
      colors:['#16080a','#ff4719','#ffe89e'],
      mods:[],
      size:1,
      energy:1,
      weaveSpan:1,
      harmonicDrive:1,
      duration:3.8,
      loop:false,
      phases:[[0,'Dipole Charge'],[0.28,'Magnetic Spikes'],[0.56,'Slag Eruption'],[0.82,'Anvil Ricochet']],
      contacts:[
        {at:0.56,type:'blast',power:1.0,span:0.30,x:0,y:0.2,point:[0,0.2,0]}
      ],
      keywords:'ferrofluid liquid metal magnetic obsidian magma forge anvil slag ricochet iron crucible'
    }
  ]
}
