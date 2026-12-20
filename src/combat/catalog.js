import {attacks,combatConfig,variants} from './plan.js'

const schools={
  special:['Special','Divine Arts','angel wings falcon dive anioł anielskie anielskiego uderzenie lot skrzydła pióra sokół'],
  slash:['Blade','Swordplay','miecz miecza mieczem szermierka cięcie cięcia cios katana'],
  wave:['Blade','Blade Waves','miecz fala fale ostrza ostrze cięcie dystansowe'],
  beam:['Magic','Beams','laser lasery promień promienie strumień wiązka wiązki'],
  lightning:['Magic','Stormcraft','burza piorun pioruny błyskawice błyskawica elektryczność prąd grom'],
  meteor:['Magic','Meteors','meteoryt meteoryty meteory meteor asteroida krater wybuch'],
  orb:['Magic','Fireballs','kula kule kulka ogień ognista ogniste pocisk'],
  volley:['Magic','Sky Barrages','salwa salwy grad ostrzał pociski pocisków zapora'],
  bow:['Ranged','Archery','łuk łuku łucznictwo łucznik strzała strzały strzał'],
  crossbow:['Ranged','Crossbows','kusza kuszy kusznik bełt bełty strzał']
}
const aliases={
  furrows:'bruzdy sierpy wachlarz fale ziemia',
  orchard:'lodowy sad kryształy',urchin:'jeż iskry',tempest:'wir ognisty tornado burzowe',
  Blade:'broń biała walka wręcz',Magic:'magia czary zaklęcia mag kostur laska',Ranged:'strzelanie broń dystansowa',
  chain:'łańcuch łańcuchowa seria combo',rise:'podcięcie wznoszące',plunge:'skok nurkowanie z góry',drive:'pchnięcie sztych',
  direct:'prosty lot',sway:'skręt zakrzywiony',spiral:'spirala wirujący',channel:'ciągły',vortex:'wir',
  pillar:'słup światła z nieba',cloud:'piorun z chmury grzmot',
  sweep:'zamiatanie szeroki przemiatanie',pulse:'puls impuls',arc:'wyładowanie elektryczne',thunder:'pioruny z nieba',
  comet:'kometa',fall:'upadek spadanie',cataclysm:'kataklizm eksplozja',lob:'parabola wysoki tor',
  detonate:'detonacja wybuch eksplozja fala uderzeniowa',supernova:'supernowa wybuch eksplozja',
  crown:'korona',rain:'deszcz',fan:'wachlarz',burst:'seria potrójna',pierce:'przebicie',
  fire:'ogień płomień płomienie ognia',wind:'wiatr powietrze',ice:'lód lodowy mróz',lunar:'księżyc księżycowy',light:'światło',eclipse:'zaćmienie',
  quick:'szybki',normal:'zwykły',heavy:'ciężki silny',ultimate:'ostateczny',
  ward:'bariera magiczna osłona',guard:'blok tarcza tarczą',evade:'unik',shatter:'przełamanie',fracture:'pęknięcie',
  dome:'kopuła ochrona grupowa osłona',launch:'podrzut wybicie',push:'odrzut',recoil:'zachwianie',blink:'błysk',dash:'doskok',teleport:'teleportacja'
}
function entry(id,title,summary,settings){
  const {skin,defenses}=settings
  const [type,variant]=id.split('-')
  const [family,school]=schools[type]
  const config=combatConfig({type,variant,count:1,enemies:defenses.length,...settings})
  const tags=[skin,config.power,config.motion,config.protector?'Dome':config.impact]
  return {id,type,variant,family,school,title,summary,tags,config}
}

export const combatCatalog=[
  entry('special-angelic','Angelic Strike','Unfurl radiant wings, rise above the field and dive into a golden shockwave.',
    {seed:733,skin:'light',defenses:['hit'],power:'ultimate',camera:'cinema',impact:'launch',force:154}),
  entry('slash-chain','Three Red Cuts','Two cuts split the shield and the third lifts its bearer off the ground.',
    {seed:179,skin:'eclipse',defenses:['shatter'],count:3,motion:'dash',impact:'launch',force:142}),
  entry('slash-rise','Rising Tide','A quick step closes the gap before an icy upward cut launches the foe.',
    {seed:228,skin:'ice',defenses:['hit'],power:'quick',impact:'launch',force:130}),
  entry('slash-plunge','Falling Sun','A heavy overhead cleave meets a golden barrier and shatters it on contact.',
    {seed:45,skin:'light',defenses:['fracture'],power:'heavy',motion:'teleport'}),
  entry('slash-drive','Needle Point','A sudden thrust misses a sidestepping rival, then staggers the next.',
    {seed:760,skin:'wind',defenses:['evade','hit'],power:'quick',motion:'blink',count:2,impact:'recoil'}),
  entry('wave-direct','Red Horizon','A burning crescent leaves the sword tip and drives the defender back.',
    {seed:121,skin:'fire',defenses:['hit'],motion:'dash',power:'heavy',force:147}),
  entry('wave-sway','Crosswind','A shield stops the first pair of waves and the next defender dodges both.',
    {seed:2611,skin:'wind',defenses:['guard','evade'],wave:'cross',count:2}),
  entry('wave-spiral','Moon Spiral','A violet blade wave twists through the air and cracks a magic barrier.',
    {seed:302,skin:'lunar',defenses:['fracture'],wave:'rift',power:'heavy',motion:'blink'}),
  entry('wave-furrows','Crescent Furrows','Rising pulses race along a fan of blades that plough separate glowing furrows.',
    {seed:4850,skin:'ice',defenses:['hit','hit','hit'],shots:3,aim:'cycle',mistDensity:28,impact:'recoil'}),
  entry('beam-channel','Noon Duel','A steady ray of light connects the staff crystal to a raised shield.',
    {seed:1024,skin:'light',defenses:['guard'],power:'heavy'}),
  entry('beam-pulse','Frost Pulse','An icy ray pulses against a ward as the caster holds the staff steady.',
    {seed:186,skin:'ice',defenses:['ward'],power:'quick',motion:'dash'}),
  entry('beam-vortex','Sunbreak','The first vortex breaks a shield and the second hits its exposed bearer.',
    {seed:684,skin:'fire',defenses:['shatter'],count:2,power:'heavy',motion:'teleport',aim:'tactical'}),
  entry('beam-pillar','Pillar of Dawn','A solar gate opens overhead and drops a column of light onto the marked target.',
    {seed:604,skin:'light',defenses:['ward','hit'],power:'heavy',count:2}),
  entry('beam-sweep','Scarlet Sweep','One crimson beam sweeps across four rivals and meets two kinds of cover.',
    {seed:978,skin:'eclipse',defenses:['hit','guard','ward','hit'],power:'heavy',motion:'dash',force:132}),
  entry('lightning-arc','Short Circuit','A bright arc leaps from the crystal and snaps against a waiting shield.',
    {seed:715,skin:'ice',defenses:['guard'],power:'quick',motion:'blink'}),
  entry('lightning-chain','Storm Relay','The first bolt jumps from the staff and arcs between four opponents.',
    {seed:810,skin:'lunar',defenses:['hit','guard','ward','hit'],power:'heavy',impact:'recoil',motion:'blink'}),
  entry('lightning-cloud','Thunderhead','A rolling storm cloud gathers above the target and drops a forked bolt.',
    {seed:651,skin:'lunar',defenses:['hit','guard'],power:'heavy',count:2}),
  entry('lightning-thunder','Thunder Court','Three bolts fall together, pinning the defenders under a canopy of sparks.',
    {seed:447,skin:'light',defenses:['hit','ward','hit'],power:'ultimate',motion:'teleport',impact:'recoil'}),
  entry('lightning-urchin','Arc Urchin','A lightning dart plants a branching electric burst at the opponent’s feet.',
    {seed:742,skin:'lunar',defenses:['hit'],mistDensity:42,power:'quick',camera:'cinema'}),
  entry('lightning-tempest','Thunder Kiln','A direct arc wraps the target in a rising spiral of flame and lightning.',
    {seed:578,skin:'fire',defenses:['hit'],mistDensity:52,power:'heavy',impact:'launch'}),
  entry('meteor-fall','Frozen Star','A blue meteor drops onto the defenders and slams into their shared dome.',
    {seed:307,skin:'ice',defenses:['hit','hit','hit'],power:'heavy',protector:2,fortitude:2}),
  entry('meteor-comet','Crimson Comet','A comet cuts diagonally across the sky and knocks two opponents away.',
    {seed:659,skin:'eclipse',defenses:['hit','hit'],force:146,motion:'dash',power:'heavy'}),
  entry('meteor-cataclysm','Skyfall','The camera follows a blazing meteor down as its blast launches four rivals.',
    {seed:326,skin:'fire',defenses:['hit','hit','hit','hit'],power:'ultimate',impact:'launch',force:160,camera:'cinema'}),
  entry('orb-direct','Fire Dart','A small fireball shoots straight from the staff and staggers its target.',
    {seed:973,skin:'fire',defenses:['hit'],power:'quick',motion:'dash',impact:'recoil'}),
  entry('orb-lob','Last Ember','Three fireballs sail high over the field and the last one cracks the ward.',
    {seed:1416,skin:'fire',defenses:['fracture'],count:3,power:'heavy'}),
  entry('orb-spiral','Lunar Orbit','A violet sphere curls around the line of fire and lands on the barrier.',
    {seed:805,skin:'lunar',defenses:['ward'],motion:'teleport'}),
  entry('orb-detonate','Blast Wave','A fireball bursts on contact and sends a ring of flame across the ground.',
    {seed:801,skin:'fire',defenses:['hit'],power:'heavy',motion:'dash',force:151}),
  entry('orb-supernova','Supernova','The charged sphere erupts in a towering blast and hurls its target skyward.',
    {seed:663,skin:'fire',defenses:['hit'],power:'ultimate',impact:'launch',force:174,camera:'cinema'}),
  entry('orb-orchard','Glass Orchard','An icy orb raises a crown of frost that breaks into tumbling crystal shards.',
    {seed:352,skin:'ice',defenses:['hit'],mistDensity:44,power:'heavy',impact:'recoil'}),
  entry('volley-crown','Moon Crown','Nine violet projectiles gather above the mage and batter a single ward.',
    {seed:348,skin:'lunar',defenses:['fracture'],shots:9,aim:'focus',power:'heavy'}),
  entry('volley-fan','Last Stand','A shared dome catches twelve of twenty shots before the rest break through.',
    {seed:702,skin:'ice',defenses:['hit','hit','hit','hit'],shots:20,protector:2,fortitude:12,impact:'recoil',motion:'dash'}),
  entry('volley-rain','Amber Rain','Twelve golden shards rain down as one opponent dodges and two take cover.',
    {seed:915,skin:'light',defenses:['guard','evade','ward'],shots:12,motion:'blink'}),
  entry('bow-direct','First Arrow','The archer dashes into position and sends a single arrow into a shield.',
    {seed:105,skin:'wind',defenses:['guard'],power:'quick',motion:'dash'}),
  entry('bow-lob','High Noon','An arrow climbs high above the archer before plunging into a magic ward.',
    {seed:247,skin:'light',defenses:['ward'],power:'heavy'}),
  entry('bow-spiral','Moonstep','One rival dodges the first curling arrow, but the second catches its target.',
    {seed:561,skin:'lunar',defenses:['evade','hit'],motion:'blink',count:2,impact:'recoil'}),
  entry('crossbow-direct','Cold Steel','A quick bolt leaves the crossbow and staggers an unprotected opponent.',
    {seed:109,skin:'ice',defenses:['hit'],power:'quick',motion:'dash',impact:'recoil'}),
  entry('crossbow-pierce','Red Rail','A single heavy bolt races across the arena and breaks a reinforced ward.',
    {seed:530,skin:'eclipse',defenses:['shatter'],power:'heavy',motion:'teleport'}),
  entry('crossbow-burst','Siege','Two bursts of three bolts test a brittle barrier against a stronger one.',
    {seed:308,skin:'fire',defenses:['shatter','fracture'],count:2,shots:3,motion:'dash',force:125})
]

const normalize=s=>String(s??'').toLowerCase().replaceAll('ł','l').normalize('NFD')
  .replace(/\p{M}/gu,'').replace(/[^a-z0-9]+/g,' ').trim()
const index=combatCatalog.map(e=>{
  const keys=[e.family,e.variant,...e.tags.map(s=>s.toLowerCase()),...e.config.defenses]
  return normalize([e.id,e.school,e.title,e.summary,attacks[e.type],variants[e.type][e.variant],
    ...keys,schools[e.type][2],...keys.map(k=>aliases[k]??'')].join(' ')).split(' ')
})

export function filterCombatCatalog({family='all',type='all',query=''}={}){
  const terms=normalize(query).split(' ').filter(Boolean)
  const group=normalize(family),attack=normalize(type)
  const id=terms.join('-')
  const exact=combatCatalog.some(e=>e.id===id)
  return combatCatalog.filter((e,i)=>(group==='all'||group===normalize(e.family))&&(attack==='all'||attack===e.type)&&
    (exact?e.id===id:terms.every(term=>index[i].some(word=>word.startsWith(term)))))
}
