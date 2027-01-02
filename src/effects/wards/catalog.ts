import {wardLoops} from '../../core/wardModes.js'

// Use the same identity for historical kinds (rain, smoke, aura, vortex),
// the editor, search and the lightweight Canvas preview.
const ward=(words,mode='impact',traits={})=>({words,mode,traits})
const designs={
  199:ward('tide crest water pearl kite waterfall','impact',{rain:true}),
  335:ward('impact resonant magical dome pulse shockwave ripples','impact',{cast:'comet'}),
  473:ward('ice enclosure frost spire ring','impact',{cast:'shard'}),
  477:ward('mirror octagon ice reflection','impact',{mirror:true,cast:'crescent'}),
  528:ward('faraday cage lightning electric prison arcs','impact',{cast:'lightning',damp:.68}),
  538:ward('lightning deflection steel kite metal countercharge thunderbolt','impact',{mirror:true,cast:'lightning',damp:.71}),
  584:ward('stone armor floating pauldrons','impact',{cast:'comet'}),
  599:ward('stone dome masonry vault','impact',{cast:'shard'}),
  611:ward('water droplet orbit bubble','absorb',{cast:'crescent'}),
  668:ward('time slow gears clock pendulum dome'),
  669:ward('time acceleration speed golden haste sparks'),
  718:ward('stained glass window rose prismatic coloured panes priest'),
  773:ward('ivory bone claw ribs cage','impact',{cast:'shard'}),
  801:ward('arcane bubble translucent celestial ecliptic'),
  802:ward('hex cells honeycomb mesh','impact',{cast:'comet'}),
  803:ward('party dome canopy heraldry emblem'),
  804:ward('runic buckler shield disk arm star runes'),
  805:ward('cathedral stained glass cross golden arches'),
  806:ward('flame barrier fire whirlwind heat tongues'),
  807:ward('ice crystal shell glacier'),
  808:ward('lightning sphere branching thunder storm electric'),
  809:ward('wind vortex spiral air eye tornado cyclone deflection','impact',{mirror:true}),
  810:ward('tidal spiral undertow water','absorb',{cast:'crescent'}),
  811:ward('shadow sphere darkness smoke','absorb'),
  812:ward('blood membrane veins pulse crimson heart','absorb'),
  813:ward('stone skin scales','impact',{cast:'shard'}),
  814:ward('ice armor spikes shoulders','impact',{cast:'crescent'}),
  815:ward('bone armor ribs spine','impact',{cast:'comet'}),
  816:ward('bark root thorns wood','impact',{cast:'shard'}),
  818:ward('spell reflection winged mirror silver reflect','impact',{mirror:true}),
  819:ward('spell absorption prismatic spiral charge core','absorb'),
  820:ward('cracking fragile dome fractured porcelain shards','break',{cast:'shard',damp:.46}),
  822:ward('restoration weave renewal mend jade knit lattice','raise',{cast:'comet'}),
  823:ward('ripples concentric vibration waves water sound pulse','impact',{cast:'crescent'}),
  828:ward('invulnerability crossed swords angel wings halo'),
  830:ward('volatile shell magma lava basalt explosion'),
  831:ward('three rotating shields kite crest orbit runes'),
  833:ward('petal shield flower lotus peony blossom pollen botanical','absorb',{bloom:true}),
  839:ward('bell silence sound muffled dome','absorb'),
  841:ward('flying library open book pages scrolls'),
  842:ward('sand sandstone pylons dunes grains cascades desert solar sun hourglass gold fissures','impact',{sand:true,cast:'comet',damp:.59}),
  843:ward('runic door red lock keyhole lattice gate'),
  844:ward('dismissal contraction singularity folding rings','raise',{cast:'shard'}),
  845:ward('overload fractured core unstable sparks discharge','break',{overload:true,cast:'comet'}),
  846:ward('air pocket bubble water','absorb',{cast:'crescent'}),
  848:ward('time barrier clock reversal reflection','impact',{mirror:true}),
  849:ward('smoke cloak veil shroud spectral cinders','powered',{cast:'lightning'}),
  850:ward('camp protection ward encampment fire fence'),
  945:ward('stealth hood cloak shadow silhouette')
}

export const wardTraits=e=>designs[e.id]?.traits??{}
export function setupWard(e){
  const design=designs[e.id]
  if(!design)return
  e.shieldMode=design.mode
  e.loop=wardLoops(design.mode)
  if(design.traits.bloom)e.wardShape='lotus'
  e.wardBreak='burst'
  const tags=['fantasy barrier shield ward defense impact absorb shatter breach implode cleave dissolve',
    design.words,design.traits.cast,design.traits.mirror?'reflection':'']
  e.keywords=[...new Set(tags.filter(Boolean).join(' ').split(' '))].join(' ')
  e.mods=[]
}
