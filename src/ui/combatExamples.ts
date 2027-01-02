import english from '../i18n/en/combatCatalog.js'
import {t} from '../i18n/runtime.js'
import {escapeHtml as esc,translatedHtml as th} from './dom.js'
import {term,attackText,npcCount} from './combatText.js'
import {attacks,combatConfig} from '../combat/plan.js'
import {icon} from './icons.js'
import {equipmentIcon} from './equipment.js'

function example(id,name,description,settings){
  const config=combatConfig({...settings,enemies:settings.defenses.length})
  return {id,name,description,config}
}

export const combatExamples=[
  example('seraph',english.specialAngelic,english.exampleSeraphDescription,{
    type:'special',variant:'angelic',wingMotion:'falcon',power:'ultimate',defenses:['hit'],
    camera:'cinema',impact:'launch',force:154,skin:'light',seed:733
  }),
  example('third-cut',english.exampleThirdCut,english.exampleThirdCutDescription,{
    type:'slash',variant:'chain',motion:'dash',count:3,power:'normal',defenses:['shatter'],
    aim:'focus',impact:'launch',force:140,skin:'eclipse',seed:179
  }),
  example('storm-relay',english.lightningChain,english.exampleStormRelayDescription,{
    type:'lightning',variant:'chain',motion:'blink',power:'heavy',count:1,defenses:['hit','guard','ward','hit'],
    aim:'cycle',impact:'recoil',force:85,skin:'lunar',seed:810
  }),
  example('skyfall',english.meteorCataclysm,english.exampleSkyfallDescription,{
    type:'meteor',variant:'cataclysm',motion:'step',power:'heavy',camera:'cinema',count:1,defenses:['hit','hit','hit','hit'],
    aim:'cycle',impact:'launch',force:155,skin:'fire',seed:326
  }),
  example('horizon',english.exampleHorizon,english.exampleHorizonDescription,{
    type:'beam',variant:'sweep',motion:'teleport',power:'heavy',count:1,defenses:['guard','ward','hit','hit'],
    aim:'cycle',impact:'push',force:130,skin:'light',seed:978
  }),
  example('last-stand',english.volleyFan,english.exampleLastStandDescription,{
    type:'volley',variant:'fan',motion:'dash',count:1,shots:20,protector:2,fortitude:12,defenses:['hit','hit','hit','hit'],
    aim:'cycle',impact:'recoil',force:92,skin:'ice',seed:702
  }),
  example('crosswind',english.waveSway,english.exampleCrosswindDescription,{
    type:'wave',variant:'sway',wave:'arc',motion:'step',count:3,defenses:['guard','evade','hit'],
    aim:'cycle',impact:'push',force:130,skin:'wind',seed:2611
  }),
  example('sunbreak',english.beamVortex,english.exampleSunbreakDescription,{
    type:'beam',variant:'vortex',motion:'teleport',power:'heavy',count:3,defenses:['hit','shatter'],
    aim:'tactical',impact:'push',force:120,skin:'light',seed:684
  }),
  example('last-ember',english.orbLob,english.exampleLastEmberDescription,{
    type:'orb',variant:'lob',motion:'step',count:3,power:'heavy',defenses:['fracture'],
    aim:'focus',impact:'recoil',force:90,skin:'fire',seed:1416
  }),
  example('whiteout',english.exampleWhiteout,english.exampleWhiteoutDescription,{
    type:'volley',variant:'rain',motion:'blink',count:1,shots:12,defenses:['ward','hit','guard','evade'],
    aim:'cycle',impact:'recoil',force:80,skin:'ice',seed:902
  }),
  example('moonstep',english.bowSpiral,english.exampleMoonstepDescription,{
    type:'bow',variant:'spiral',motion:'blink',count:4,defenses:['evade','hit'],
    aim:'cycle',impact:'recoil',force:110,skin:'lunar',seed:561
  }),
  example('siege',english.crossbowBurst,english.exampleSiegeDescription,{
    type:'crossbow',variant:'burst',motion:'dash',count:2,shots:3,defenses:['shatter','fracture'],
    aim:'cycle',impact:'push',force:125,skin:'fire',seed:308
  })
]

const glyphs={slash:'sword',wave:'katana',beam:'wand',orb:'crystal_staff',volley:'crescent_staff',bow:'bow',crossbow:'crossbow'}

export function exampleMarkup(c){
  const current=JSON.stringify(combatConfig(c))
  let hint=t('combatHints.fightPlans')
  const cards=combatExamples.map(example=>{
    const {id,config}=example
    const name=attackText(example.name),description=attackText(example.description)
    const active=current===JSON.stringify(config)
    if(active)hint=description
    const symbol=glyphs[config.type]?equipmentIcon(glyphs[config.type]):icon(config.type==='lightning'?'pulse':'star')
    const label=term(attacks[config.type])+' · '+npcCount(config.enemies)
    return '<button type="button" class="cbPlan" data-battle="example:'+id+'" aria-pressed="'+active+
      '" aria-description="'+esc(description)+'" style="--plan-color:'+config.colors[2]+'" title="'+esc(name+' · '+label+' · '+description)+'">'+
      '<b>'+symbol+esc(name)+'</b><small>'+esc(label)+'</small></button>'
  })
  const title=th('combat.plans')
  return '<section class="cbPlans"><h3>'+title+'</h3>'+
    '<div class="cbChoices" style="--n:2" role="group" aria-label="'+title+'">'+cards.join('')+'</div>'+
    '<p class="cbHint">'+esc(hint)+'</p></section>'
}
