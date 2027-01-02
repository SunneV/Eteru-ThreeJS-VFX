// Who is what. The key is the name of the effect in the catalogue, so a
// barrier follows its idea and not its palette.
export const pieceSets={
  bricks:{body:'brick',seats:'wall',move:'shove',skin:'stone'},
  vault:{body:'brick',seats:'vault',move:'shove',skin:'stone'},
  boulders:{body:'boulder',seats:'comb',move:'shove',skin:'stone',size:1.12},
  plates:{body:'plate',seats:'rows',move:'ring',skin:'metal'},
  ram:{body:'cell',seats:'comb',move:'ring',skin:'metal'},
  mail:{body:'scale',seats:'rows',move:'ring',skin:'metal'},
  scales:{body:'scale',seats:'rows',move:'lift',skin:'shell'},
  shields:{body:'heater',seats:'orbit',move:'gather',skin:'metal',size:1.25},
  coins:{body:'coin',seats:'orbit',move:'gather',skin:'seal'},
  brambles:{body:'briar',seats:'bramble',move:'sprout',skin:'bark'},
  ribs:{body:'rib',seats:'ribs',move:'clench',skin:'bone'},
  bones:{body:'bone',seats:'palisade',move:'clench',skin:'bone'},
  thorns:{body:'thorn',seats:'burst',move:'sprout',skin:'bark'},
  hedge:{body:'thorn',seats:'palisade',move:'sprout',skin:'bark'},
  bark:{body:'scale',seats:'rows',move:'lift',skin:'bark'},
  petals:{body:'petal',seats:'bloom',move:'fold',skin:'petal'},
  lotus:{body:'lotus',seats:'bloom',move:'fold',skin:'petal'},
  leaves:{body:'leaf',seats:'bloom',move:'fold',skin:'leaf'},
  feathers:{body:'feather',seats:'wings',move:'fold',skin:'feather'},
  plume:{body:'feather',seats:'fan',move:'fold',skin:'feather'},
  crystals:{body:'crystal',seats:'burst',move:'sprout',skin:'ice'},
  icicles:{body:'crystal',seats:'palisade',move:'sprout',skin:'ice'},
  icewall:{body:'brick',seats:'wall',move:'shove',skin:'ice'},
  icecells:{body:'cell',seats:'comb',move:'shove',skin:'ice'},
  mirrors:{body:'mirror',seats:'bloom',move:'face',skin:'mirror',size:.62},
  mirrorwall:{body:'cell',seats:'comb',move:'face',skin:'mirror'},
  pages:{body:'page',seats:'orbit',move:'gather',skin:'paper',size:1.2},
  pikes:{body:'pike',seats:'palisade',move:'thrust',skin:'metal'},
  crown:{body:'ray',seats:'crown',move:'thrust',skin:'radiant'},
  cubes:{body:'cube',seats:'grid',move:'scatter',skin:'pixel'},
  iris:{body:'blade',seats:'iris',move:'iris',skin:'metal'},
  sail:{body:'sail',seats:'fan',move:'billow',skin:'cloth',size:.92},
  slag:{body:'boulder',seats:'comb',move:'shove',skin:'crust',size:1.12},
  cells:{body:'cell',seats:'comb',move:'ring',skin:'radiant'},
  helix:{body:'plate',seats:'helix',move:'gather',skin:'mirror'},
  spores:{body:'spore',seats:'swarm',move:'gather',skin:'radiant'},
  dust:{body:'spore',seats:'swarm',move:'scatter',skin:'metal',quiet:.6}
}
const of=(sheet,outline,more?)=>({sheet,outline,...more})
const solid=(set,more?)=>({pieces:set,...more})
const both=(sheet,pieces,outline,more?)=>({sheet,pieces,outline,...more})

// A row of the same name in ten versions: the same matter, another movement.
const directions=['source','reverse','sweep','counter','rise','low-arc','cascade','weave','blade','crescendo']
const tides=[
  of('water','wave',{grain:.3}),of('water','wall',{lean:3.14,grain:.5}),of('water','banner',{lean:1.2,grain:.4}),both('water',{set:'scales',skin:'aqua',size:.9},'heater',{lean:-.8,grain:.9}),both('water',{set:'icicles',skin:'aqua'},'curtain',{lean:3.14,grain:.2}),
  of('water','arch',{grain:.7}),both('water','dust','curtain',{grain:0}),both('water',{set:'helix',skin:'aqua'},'disc',{lean:.8,grain:1.6}),both('water',{set:'pikes',body:'blade',seats:'fan',skin:'aqua'},'eye',{lean:1.57,grain:.6}),both('water','spores','wave',{grain:1.})
]
const gales=[
  of('gale','disc'),of('gale','wall',{lean:3.14}),both('gale',{set:'feathers',seats:'swarm',move:'scatter',size:3.6},'banner',{lean:.5}),of('gale','disc',{grain:2}),of('gale','curtain',{lean:1.57}),
  of('gale','arch',{lean:.2}),both('gale',{set:'petals',seats:'swarm',move:'scatter',size:2.8},'curtain',{lean:-1.57}),both('gale',{set:'leaves',seats:'swarm',move:'scatter',size:3.4},'disc',{grain:2}),of('gale','eye'),both('gale','dust','crown',{grain:2})
]
const series=Object.fromEntries(directions.flatMap((d,i)=>[['elemental:tidal-wall-'+d,tides[i]],['elemental:gale-wall-'+d,gales[i]]]))

const table={
  ...series,
  // Atlas, aureole
  'atlas:cipher-vault':of('script','heater',{letters:1}),'atlas:prism-rampart':both('water','icewall','wall',{grain:.4}),
  'atlas:sunstone-parry':both('stained','crown','disc',{grain:1}),'atlas:pulse-mantle':both('hush','spores','heater'),'atlas:winter-buckler':both('bubble','icecells','disc'),
  'aureole:golden-firmament':both('stars','coins','disc'),'aureole:conjunction':of('eclipse','disc',{letters:2}),'aureole:winter-glass':both('stained','crystals','disc'),
  'aureole:lotus-guardian':both('water',{set:'lotus',size:.95},'disc'),'aureole:ash-citadel':both('fire','slag','disc'),'aureole:solstice-eye':both('eyes','crown','disc',{grain:1}),
  // Bastion
  'bastion:sovereign-mirror':solid('mirrorwall'),'bastion:dawn-crest':both('fire','plume','arch'),'bastion:last-watch':both('eyes','shields','heater'),
  'bastion:thousand-scales':solid('scales'),'bastion:magnetosphere':of('magnet','disc'),'bastion:sealed-well':both('void','vault','disc'),
  'bastion:raven-wings':solid({set:'feathers',skin:'shade'}),'bastion:garden-arch':both('cloud','leaves','arch'),'bastion:glass-phalanx':solid({set:'shields',skin:'mirror',seats:'rows'}),
  'bastion:glacier-curtain':both('aurora','icicles','curtain'),'bastion:observer-cage':both('cage','iris','disc'),'bastion:sixfold-keep':solid({set:'cells',skin:'mirror',move:'shove'}),
  'bastion:time-vault':of('hours','disc'),'bastion:hourglass':of('sand','diamond',{grain:1.4}),'bastion:vernal-lotus':solid('lotus'),
  'bastion:double-helix':both('force','helix','curtain'),'bastion:atlantean-ring':both('water',{set:'helix',body:'coin',skin:'aqua'},'disc',{grain:.5}),'bastion:three-orbits':both('force','coins','disc'),
  'bastion:vanguard-wedge':solid({set:'pikes',body:'blade',skin:'crust',seats:'fan'}),'bastion:rose-window':of('stained','disc',{grain:1}),'bastion:breakwater':both('water','boulders','wave'),
  'bastion:dusk-boundary':of('shadow','wall'),'bastion:crown-of-thorns':both('blood','thorns','disc'),'bastion:sanctuary':both('stained','feathers','arch'),
  'bastion:void-diamond':both('void',{set:'mirrors',seats:'crown',body:'mirror',size:.6},'diamond'),'bastion:storm-pavilion':both('storm','sail','arch',{grain:.6}),'bastion:carapace':solid({set:'scales',move:'shove',size:1.25}),
  'bastion:silk-snare':of('web','disc'),'bastion:light-cathedral':of('stained','arch'),'bastion:cyclone-arc':both('gale',{set:'dust',skin:'shade'},'disc',{grain:2}),
  'bastion:titan-ribs':both('blood','ribs','heater'),'bastion:endless-ribbon':both('aurora','sail','banner'),'bastion:light-shutter':both('fire',{set:'iris',skin:'crust'},'disc'),
  'bastion:mirror-flower':solid('mirrors'),'bastion:twin-bastion':both('force',{set:'shields',seats:'helix',size:1.7},'disc'),'bastion:avalanche':both('cloud',{set:'boulders',skin:'ice',move:'scatter'},'wave'),
  'bastion:sunshade':solid({set:'sail',seats:'bloom',size:1}),'bastion:iris-shutter':solid('iris'),'bastion:rolling-wave':of('water','wave',{grain:.8}),
  'bastion:broken-sky':both('stars',{set:'mirrors',move:'scatter',seats:'comb',size:.95},'disc'),
  // Bastions of the elements
  'cataclysm:bastion-of-ashes':both('fire','slag','heater'),'cataclysm:bastion-of-frost':solid('crystals'),'cataclysm:bastion-of-the-storm':of('storm','heater',{grain:1}),
  'cataclysm:bastion-of-dead-stars':both('void','dust','disc'),'cataclysm:bastion-of-dawn':both('aurora','crown','arch'),'cataclysm:bastion-of-night':of('eyes','disc'),
  'cataclysm:bastion-of-the-tide':both('water',{set:'lotus',skin:'aqua'},'wave'),'cataclysm:bastion-of-the-monolith':solid({set:'bricks',size:1.06}),'cataclysm:bastion-of-the-magi':of('force','disc',{letters:3}),
  'cataclysm:bastion-of-steel':solid('plates'),'cataclysm:bastion-of-the-forest':both('web','leaves','disc'),'cataclysm:bastion-of-crimson':of('blood','heater'),
  // Babylon, breath, biome
  'babylon:storm-border':of('storm','wall',{grain:1}),'babylon:sand-stair':both('sand','bricks','wall'),'babylon:copper-bastion':solid('ram'),'babylon:sky-commutator':both('cage','coins','disc'),
  'babylon:bronze-ram':solid('mail'),'babylon:high-voltage':of('cage','disc',{grain:1}),'babylon:procession-of-light':both('stained','pages','banner'),'babylon:desert-wedge':of('sand','diamond',{grain:.4}),
  'babylon:step-voltage':both('storm','ram','diamond'),'biome:flood-barrier':of('water','wall',{grain:.6}),'biome:pollen-ward':both('gale','petals','disc',{grain:2}),
  'breath:cloud-ribbon':of('cloud','banner'),'breath:dune-wall':of('sand','wave',{lean:.5}),
  // Archmage, celestia
  'archmage:cathedral-ward':both('stained','ribs','arch',{grain:1}),'archmage:twin-gale':of('gale','eye',{grain:2}),'celestia:mirror-ward':solid({set:'mirrors',seats:'comb',size:1.02}),
  // Classic
  'classic:droplet-shield':both('water','spores','heater'),'classic:barrier-impact':of('force','disc'),'classic:ice-enclosure':solid('icecells'),'classic:ice-mirror':solid({set:'mirrorwall',skin:'ice'}),
  'classic:faraday-cage':of('cage','disc'),'classic:lightning-deflection':both('storm','iris','disc'),'classic:stone-armor':solid({set:'mail',skin:'stone',move:'shove'}),'classic:stone-dome':solid('vault'),
  'classic:slow-dome':both('hours','dust','eye'),'classic:time-acceleration':both('hours',{set:'coins',size:.7},'disc'),'classic:stained-glass-shield':of('stained','heater'),'classic:bone-shield':solid('ribs'),
  'classic:arcane-bubble':of('bubble','disc'),'classic:hex-shield':solid('cells'),'classic:party-dome':both('bubble','coins','disc'),'classic:runic-buckler':of('force','disc',{letters:2}),
  'classic:cathedral-ward':both('stained','feathers','disc'),'classic:flame-barrier':of('fire','curtain'),'classic:ice-barrier':solid('icewall'),'classic:lightning-barrier':of('storm','disc',{grain:.5}),
  'classic:water-barrier':of('water','disc',{grain:.4}),'classic:shadow-barrier':of('shadow','disc'),'classic:blood-barrier':of('blood','disc'),'classic:stone-skin':solid('boulders'),
  'classic:ice-armor':solid({set:'mail',skin:'ice',move:'sprout'}),'classic:bone-armor':solid('bones'),'classic:bark-armor':solid('bark'),'classic:spell-reflection':solid({set:'mirrors',seats:'rows',size:.95}),
  'classic:spell-absorption':of('void','disc',{letters:1}),'classic:cracking-ward':both('force',{set:'mirrors',seats:'comb',move:'shove',size:1.05},'disc'),'classic:ward-renewal':both('force','leaves','disc'),
  'classic:shield-ripples':of('bubble','heater'),'classic:invulnerability':both('aurora',{set:'shields',skin:'radiant'},'disc'),'classic:volatile-shell':both('fire',{set:'slag',move:'scatter'},'disc'),
  'classic:orbiting-shields':solid('shields'),'classic:petal-shield':solid('petals'),'classic:dome-of-silence':of('hush','disc',{grain:1}),'classic:flying-library':solid({set:'pages',size:1.45}),
  'classic:runic-door-lock':both('hours','iris','disc',{letters:1}),'classic:dismiss-barrier':both('force',{set:'cubes',skin:'radiant'},'disc'),'classic:barrier-overload':both('storm','cells','disc'),
  'classic:air-pocket':of('bubble','eye'),'classic:time-barrier':of('hours','disc',{letters:1}),'classic:camp-ward':both('fire','coins','arch'),'classic:stealth':of('shadow','curtain'),
  'classic:wall-of-fire':of('fire','wall'),'classic:grass-fire':both('fire',{set:'hedge',body:'leaf',move:'fold',skin:'crust',size:.6},'wall'),'classic:wall-of-ice':solid({set:'icewall',size:1.05}),
  'classic:stone-wall':solid('bricks'),'classic:thorn-wall':solid('brambles'),'classic:invisible-barrier':of('bubble','wall'),'classic:bone-prison':solid({set:'ribs',seats:'ribs',size:1.05,move:'clench'}),
  'classic:projectile-wall':both('gale','pikes','wall'),'classic:suspended-shots':both('hours',{set:'pikes',body:'crystal',seats:'swarm',move:'gather',skin:'radiant',size:3.2},'disc'),'classic:phase-walk':of('aurora','eye'),
  'classic:elemental-shield':of('water','heater',{grain:1.2}),'classic:wind-barrier':of('gale','disc',{lean:.3}),'classic:sand-barrier':of('sand','disc'),
  // Curse, duel, frontier, gesture
  'curse:wall-piercer':of('void','wall'),'curse:thunder-wall':both('storm','bricks','wall'),'duel:shield-ricochet':both('storm','shields','disc'),'frontier:drawing-bastion':of('ink','wall'),
  'gesture:frozen-curtain':both('bubble','icicles','curtain'),'gesture:pixel-scatter':solid('cubes'),'gesture:scroll-unfurling':of('script','banner'),'gesture:shrine-collapse':solid({set:'vault',move:'scatter'}),
  'gesture:red-hot-wire':of('web','disc',{grain:0}),'gesture:gravity-shear':both('void','cubes','disc'),'gesture:verdant-maze':both('web','brambles','heater',{grain:1}),
  // Grimoire, mythos, prism, psyche, pyre, ritual
  'grimoire:amber-bastion':both('bubble',{set:'boulders',skin:'mirror'},'disc'),'grimoire:pollen-ward':both('gale','spores','disc',{grain:2}),'grimoire:beyond-the-water-wall':of('water','curtain',{grain:.1}),
  'grimoire:final-bulwark':both('storm','plates','heater'),'mythos:the-everlasting-bastion':both('stars','vault','disc'),'prism:mirror-bastion':solid({set:'mirrorwall',body:'brick',seats:'wall'}),
  'prism:tidal-wall':both('water',{set:'mirrors',seats:'comb',skin:'aqua',size:1},'wave'),'psyche:wrist-barrier':both('hush','coins','eye'),'psyche:protection-sphere':both('bubble','spores','disc'),
  'pyre:gale-wall':of('fire','wave',{grain:2.5}),'pyre:cooling-dome':both('cloud','iris','disc'),'pyre:reactor-shield':both('magnet','cells','disc'),
  'ritual:frozen-bastion':both('cloud','crystals','disc'),'ritual:spiny-bastion':solid('thorns'),'ritual:shield-of-seven-vows':both('script',{set:'shields',seats:'crown',size:.62},'heater',{letters:1}),'ritual:the-last-wall':both('fire','plates','wall'),
  // Refraction
  'refraction:storm-kite':both('storm',{set:'plates',seats:'bloom',size:.82},'diamond'),
  // Siege, space
  'siege:aegis-reversal':both('force','mail','disc'),'siege:battery-splitter':both('storm',{set:'mirrors',seats:'crown',size:.7},'disc'),'siege:double-guard':both('blood',{set:'shields',seats:'helix',size:1.9},'heater'),
  'siege:broken-bulwark':both('fire',{set:'bricks',move:'scatter',skin:'crust'},'wall'),'siege:ice-fan':solid({set:'crystals',seats:'fan',size:.85}),'siege:pike-wall':solid('pikes'),
  'space:ion-honeycomb':both('storm','cells','disc',{grain:.4}),'space:viridian-bow':of('magnet','arch',{lean:1.57}),'space:quasar-lattice':both('cage',{set:'mirrors',seats:'grid',body:'cube',move:'face'},'disc',{grain:1}),
  'space:solar-sail':solid('sail'),'space:redoubt-plates':solid({set:'plates',move:'lift'}),'space:polar-magnetosphere':both('magnet','dust','disc'),
  'space:constellation-net':of('stars','disc'),'space:vesper-prism':solid({set:'mirrors',body:'crystal',seats:'burst',size:1}),'space:cryo-hull':solid({set:'plates',skin:'ice',move:'sprout'}),
  'space:event-horizon':of('void','disc'),'space:aurora-curtain':of('aurora','curtain'),'space:heliocentric-crown':both('eclipse','crown','disc'),
  'space:stillwater':of('water','disc',{grain:.05}),'space:scarab-mail':solid({set:'scales',size:1.12}),'space:tempest-meridian':both('cage','spores','disc'),
  'space:nacre-tide':both('bubble',{set:'scales',move:'fold',seats:'bloom',size:.75},'disc'),'space:night-garden':both('stars','petals','disc'),'space:silent-script':of('script','disc'),
  // Spirit, tempest, umbra, vault
  'spirit:empty-bell':of('hush','disc'),'spirit:warden-touch':both('eyes','feathers','disc',{grain:1}),'spirit:luminous-spores':both('web','spores','disc'),'spirit:lightning-parry':both('storm','iris','eye'),
  'spirit:eclipse-ward':of('eclipse','disc'),'spirit:palm-intercept':of('force','eye',{grain:1}),'spirit:feather-sanctuary':solid('feathers'),'spirit:book-of-tides':both('water','pages','disc'),
  'tempest:dome-eruption':solid('slag'),'umbra:under-the-shield':both('shadow','shields','heater'),'vault:eclipse-buckler':both('eclipse','mail','disc'),
  'vault:bastion-maze':both('hours','vault','disc'),'vault:law-of-weight':both('magnet','boulders','disc'),'vault:northern-rampart':both('aurora','icewall','wall')
}

// Armour and resistance come in eight spells each: plates against a sheet.
const spells={
  amber:['bubble',{set:'mail',skin:'mirror'},'heater'],embers:['fire',{set:'mail',skin:'crust'},'heater'],frost:['cloud',{set:'mail',skin:'ice',move:'sprout'},'heater'],
  jade:['web',{set:'mail',skin:'shell',move:'lift'},'heater'],amethyst:['force',{set:'crystals',skin:'mirror'},'heater'],crimson:['blood',{set:'mail',skin:'metal'},'heater'],
  storm:['storm',{set:'plates',move:'ring'},'heater'],eclipse:['eclipse',{set:'mail',skin:'shade'},'heater']
}
const resistances={
  amber:of('force','disc',{lean:.5}),embers:of('fire','crown'),frost:both('aurora',{set:'dust',skin:'ice',move:'gather'},'disc'),jade:both('force','leaves','eye'),
  amethyst:of('hush','crown'),crimson:of('blood','eye'),storm:of('magnet','disc',{letters:1}),eclipse:of('void','crown')
}
for(const [name,row] of Object.entries(spells))table['empower:enchanted-armor-'+name]=both(...row as Parameters<typeof both>)
for(const [name,row] of Object.entries(resistances))table['empower:resistance-'+name]=row

// A barrier that joins the catalogue later is judged by its element.
const elements={
  Fire:of('fire','disc'),Water:of('water','disc',{grain:.5}),Air:of('gale','disc'),Ice:solid('icecells'),Lightning:of('storm','disc'),Earth:solid('boulders'),Metal:solid('plates'),
  Nature:solid('leaves'),Shadow:of('shadow','disc'),Blood:of('blood','disc'),Cosmos:of('stars','disc'),Void:of('void','disc'),Light:of('stained','disc',{grain:1}),Poison:both('web','spores','disc')
}
export const recipeOf=(entry,key)=>table[key]??elements[entry.element]??of('force','disc')
export const recipes=table
