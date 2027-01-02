import {foldSearch} from '../catalog/searchText.js'
import english from '../i18n/en/combatCatalog.js'
import {attacks,combatConfig,variants} from './plan.js'

const schools={
  special:['Special','Divine Arts','angel wings falcon dive anioł anielskie anielskiego uderzenie lot skrzydła pióra sokół feniks ptak ognisty przywołanie'],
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
  phoenix:'feniks ognisty ptak przywołanie krąg wybuch',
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
  entry('special-angelic',english.specialAngelic,english.specialAngelicDescription,
    {seed:733,skin:'light',defenses:['hit'],power:'ultimate',camera:'cinema',impact:'launch',force:154}),
  entry('special-phoenix',english.specialPhoenix,english.specialPhoenixDescription,
    {seed:419,skin:'fire',defenses:['hit','hit','hit'],power:'ultimate',camera:'cinema',impact:'launch',force:160}),
  entry('slash-chain',english.slashChain,english.slashChainDescription,
    {seed:179,skin:'eclipse',defenses:['shatter'],count:3,motion:'dash',impact:'launch',force:142}),
  entry('slash-rise',english.slashRise,english.slashRiseDescription,
    {seed:228,skin:'ice',defenses:['hit'],power:'quick',impact:'launch',force:130}),
  entry('slash-plunge',english.slashPlunge,english.slashPlungeDescription,
    {seed:45,skin:'light',defenses:['fracture'],power:'heavy',motion:'teleport'}),
  entry('slash-drive',english.slashDrive,english.slashDriveDescription,
    {seed:760,skin:'wind',defenses:['evade','hit'],power:'quick',motion:'blink',count:2,impact:'recoil'}),
  entry('wave-direct',english.waveDirect,english.waveDirectDescription,
    {seed:121,skin:'fire',defenses:['hit'],motion:'dash',power:'heavy',force:147}),
  entry('wave-sway',english.waveSway,english.waveSwayDescription,
    {seed:2611,skin:'wind',defenses:['guard','evade'],wave:'cross',count:2}),
  entry('wave-spiral',english.waveSpiral,english.waveSpiralDescription,
    {seed:302,skin:'lunar',defenses:['fracture'],wave:'rift',power:'heavy',motion:'blink'}),
  entry('wave-furrows',english.waveFurrows,english.waveFurrowsDescription,
    {seed:4850,skin:'ice',defenses:['hit','hit','hit'],shots:3,aim:'cycle',mistDensity:28,impact:'recoil'}),
  entry('beam-channel',english.beamChannel,english.beamChannelDescription,
    {seed:1024,skin:'light',defenses:['guard'],power:'heavy'}),
  entry('beam-pulse',english.beamPulse,english.beamPulseDescription,
    {seed:186,skin:'ice',defenses:['ward'],power:'quick',motion:'dash'}),
  entry('beam-vortex',english.beamVortex,english.beamVortexDescription,
    {seed:684,skin:'fire',defenses:['shatter'],count:2,power:'heavy',motion:'teleport',aim:'tactical'}),
  entry('beam-pillar',english.beamPillar,english.beamPillarDescription,
    {seed:604,skin:'light',defenses:['ward','hit'],power:'heavy',count:2}),
  entry('beam-sweep',english.beamSweep,english.beamSweepDescription,
    {seed:978,skin:'eclipse',defenses:['hit','guard','ward','hit'],power:'heavy',motion:'dash',force:132}),
  entry('lightning-arc',english.lightningArc,english.lightningArcDescription,
    {seed:715,skin:'ice',defenses:['guard'],power:'quick',motion:'blink'}),
  entry('lightning-chain',english.lightningChain,english.lightningChainDescription,
    {seed:810,skin:'lunar',defenses:['hit','guard','ward','hit'],power:'heavy',impact:'recoil',motion:'blink'}),
  entry('lightning-cloud',english.lightningCloud,english.lightningCloudDescription,
    {seed:651,skin:'lunar',defenses:['hit','guard'],power:'heavy',count:2}),
  entry('lightning-thunder',english.lightningThunder,english.lightningThunderDescription,
    {seed:447,skin:'light',defenses:['hit','ward','hit'],power:'ultimate',motion:'teleport',impact:'recoil'}),
  entry('lightning-urchin',english.lightningUrchin,english.lightningUrchinDescription,
    {seed:742,skin:'lunar',defenses:['hit'],mistDensity:42,power:'quick',camera:'cinema'}),
  entry('lightning-tempest',english.lightningTempest,english.lightningTempestDescription,
    {seed:578,skin:'fire',defenses:['hit'],mistDensity:52,power:'heavy',impact:'launch'}),
  entry('meteor-fall',english.meteorFall,english.meteorFallDescription,
    {seed:307,skin:'ice',defenses:['hit','hit','hit'],power:'heavy',protector:2,fortitude:2}),
  entry('meteor-comet',english.meteorComet,english.meteorCometDescription,
    {seed:659,skin:'eclipse',defenses:['hit','hit'],force:146,motion:'dash',power:'heavy'}),
  entry('meteor-cataclysm',english.meteorCataclysm,english.meteorCataclysmDescription,
    {seed:326,skin:'fire',defenses:['hit','hit','hit','hit'],power:'ultimate',impact:'launch',force:160,camera:'cinema'}),
  entry('orb-direct',english.orbDirect,english.orbDirectDescription,
    {seed:973,skin:'fire',defenses:['hit'],power:'quick',motion:'dash',impact:'recoil'}),
  entry('orb-lob',english.orbLob,english.orbLobDescription,
    {seed:1416,skin:'fire',defenses:['fracture'],count:3,power:'heavy'}),
  entry('orb-spiral',english.orbSpiral,english.orbSpiralDescription,
    {seed:805,skin:'lunar',defenses:['ward'],motion:'teleport'}),
  entry('orb-detonate',english.orbDetonate,english.orbDetonateDescription,
    {seed:801,skin:'fire',defenses:['hit'],power:'heavy',motion:'dash',force:151}),
  entry('orb-supernova',english.orbSupernova,english.orbSupernovaDescription,
    {seed:663,skin:'fire',defenses:['hit'],power:'ultimate',impact:'launch',force:174,camera:'cinema'}),
  entry('orb-orchard',english.orbOrchard,english.orbOrchardDescription,
    {seed:352,skin:'ice',defenses:['hit'],mistDensity:44,power:'heavy',impact:'recoil'}),
  entry('volley-crown',english.volleyCrown,english.volleyCrownDescription,
    {seed:348,skin:'lunar',defenses:['fracture'],shots:9,aim:'focus',power:'heavy'}),
  entry('volley-fan',english.volleyFan,english.volleyFanDescription,
    {seed:702,skin:'ice',defenses:['hit','hit','hit','hit'],shots:20,protector:2,fortitude:12,impact:'recoil',motion:'dash'}),
  entry('volley-rain',english.volleyRain,english.volleyRainDescription,
    {seed:915,skin:'light',defenses:['guard','evade','ward'],shots:12,motion:'blink'}),
  entry('bow-direct',english.bowDirect,english.bowDirectDescription,
    {seed:105,skin:'wind',defenses:['guard'],power:'quick',motion:'dash'}),
  entry('bow-lob',english.bowLob,english.bowLobDescription,
    {seed:247,skin:'light',defenses:['ward'],power:'heavy'}),
  entry('bow-spiral',english.bowSpiral,english.bowSpiralDescription,
    {seed:561,skin:'lunar',defenses:['evade','hit'],motion:'blink',count:2,impact:'recoil'}),
  entry('crossbow-direct',english.crossbowDirect,english.crossbowDirectDescription,
    {seed:109,skin:'ice',defenses:['hit'],power:'quick',motion:'dash',impact:'recoil'}),
  entry('crossbow-pierce',english.crossbowPierce,english.crossbowPierceDescription,
    {seed:530,skin:'eclipse',defenses:['shatter'],power:'heavy',motion:'teleport'}),
  entry('crossbow-burst',english.crossbowBurst,english.crossbowBurstDescription,
    {seed:308,skin:'fire',defenses:['shatter','fracture'],count:2,shots:3,motion:'dash',force:125})
]

const normalize=s=>foldSearch(s).replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim()
const index=combatCatalog.map(e=>{
  const keys=[e.family,e.variant,...e.tags.map(s=>s.toLowerCase()),...e.config.defenses]
  return normalize([e.id,e.school,e.title,e.summary,attacks[e.type],variants[e.type][e.variant],
    ...keys,schools[e.type][2],...keys.map(k=>aliases[k]??'')].join(' ')).split(' ')
})

export function filterCombatCatalog({family='all',type='all',query='',aliasesFor}:{family?:string,type?:string,query?:string,aliasesFor?:(entry:typeof combatCatalog[number])=>string}={}){
  const terms=normalize(query).split(' ').filter(Boolean)
  const group=normalize(family),attack=normalize(type)
  const id=terms.join('-')
  const exact=combatCatalog.some(e=>e.id===id)
  return combatCatalog.filter((e,i)=>(group==='all'||group===normalize(e.family))&&(attack==='all'||attack===e.type)&&
    (exact?e.id===id:matches(e,index[i])))
  function matches(entry,words){
    let translated
    return terms.every(term=>{
      if(words.some(word=>word.startsWith(term)))return true
      if(!aliasesFor)return false
      translated??=normalize(aliasesFor(entry))
      return translated.includes(term)
    })
  }
}
