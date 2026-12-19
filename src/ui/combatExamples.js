import {attacks,combatConfig} from '../combat/plan.js'
import {icon} from './icons.js'
import {equipmentIcon} from './equipment.js'

function example(id,name,description,settings){
  const config=combatConfig({...settings,enemies:settings.defenses.length})
  return {id,name,description,config}
}

export const combatExamples=[
  example('seraph','Angelic Strike','Spread the wings, rise above the target and dive into a launching strike.',{
    type:'special',variant:'angelic',wingMotion:'falcon',power:'ultimate',defenses:['hit'],
    camera:'cinema',impact:'launch',force:154,skin:'light',seed:733
  }),
  example('third-cut','The Third Cut','Two sword strikes break the guard. The third launches the defender.',{
    type:'slash',variant:'chain',motion:'dash',count:3,power:'normal',defenses:['shatter'],
    aim:'focus',impact:'launch',force:140,skin:'eclipse',seed:179
  }),
  example('storm-relay','Storm Relay','A single arc jumps from the crystal through four opponents in turn.',{
    type:'lightning',variant:'chain',motion:'blink',power:'heavy',count:1,defenses:['hit','guard','ward','hit'],
    aim:'cycle',impact:'recoil',force:85,skin:'lunar',seed:810
  }),
  example('skyfall','Skyfall','Follow the meteor down as one blast launches four opponents.',{
    type:'meteor',variant:'cataclysm',motion:'step',power:'heavy',camera:'cinema',count:1,defenses:['hit','hit','hit','hit'],
    aim:'cycle',impact:'launch',force:155,skin:'fire',seed:326
  }),
  example('horizon','Horizon','Sweep one beam across a shield, a ward and two exposed targets.',{
    type:'beam',variant:'sweep',motion:'teleport',power:'heavy',count:1,defenses:['guard','ward','hit','hit'],
    aim:'cycle',impact:'push',force:130,skin:'light',seed:978
  }),
  example('last-stand','Last Stand','NPC 2 protects the group from the first twelve of twenty projectiles.',{
    type:'volley',variant:'fan',motion:'dash',count:1,shots:20,protector:2,fortitude:12,defenses:['hit','hit','hit','hit'],
    aim:'cycle',impact:'recoil',force:92,skin:'ice',seed:702
  }),
  example('crosswind','Crosswind','Three crescents. A block, a dodge and a clean hit.',{
    type:'wave',variant:'sway',wave:'arc',motion:'step',count:3,defenses:['guard','evade','hit'],
    aim:'cycle',impact:'push',force:130,skin:'wind',seed:2611
  }),
  example('sunbreak','Sunbreak','Break the guard first. Follow up on the exposed target.',{
    type:'beam',variant:'vortex',motion:'teleport',power:'heavy',count:3,defenses:['hit','shatter'],
    aim:'tactical',impact:'push',force:120,skin:'light',seed:684
  }),
  example('last-ember','Last Ember','Lob three fireballs. The last one cracks the barrier.',{
    type:'orb',variant:'lob',motion:'step',count:3,power:'heavy',defenses:['fracture'],
    aim:'focus',impact:'recoil',force:90,skin:'fire',seed:1416
  }),
  example('whiteout','Whiteout','Rain twelve ice shards on four different defenses.',{
    type:'volley',variant:'rain',motion:'blink',count:1,shots:12,defenses:['ward','hit','guard','evade'],
    aim:'cycle',impact:'recoil',force:80,skin:'ice',seed:902
  }),
  example('moonstep','Moonstep','Blink between shots. One target dodges, one staggers.',{
    type:'bow',variant:'spiral',motion:'blink',count:4,defenses:['evade','hit'],
    aim:'cycle',impact:'recoil',force:110,skin:'lunar',seed:561
  }),
  example('siege','Siege','Two guards face a burst of bolts. Which holds longer?',{
    type:'crossbow',variant:'burst',motion:'dash',count:2,shots:3,defenses:['shatter','fracture'],
    aim:'cycle',impact:'push',force:125,skin:'fire',seed:308
  })
]

const glyphs={slash:'sword',wave:'katana',beam:'wand',orb:'crystal_staff',volley:'crescent_staff',bow:'bow',crossbow:'crossbow'}

export function exampleMarkup(c){
  const current=JSON.stringify(combatConfig(c))
  let hint='Choose a fight to play it. Adjust the attack or opponents in the tabs above.'
  const cards=combatExamples.map(({id,name,description,config})=>{
    const active=current===JSON.stringify(config)
    if(active)hint=description
    const symbol=glyphs[config.type]?equipmentIcon(glyphs[config.type]):icon(config.type==='lightning'?'pulse':'star')
    const label=attacks[config.type]+' · '+config.enemies+' NPC'+(config.enemies===1?'':'s')
    return '<button type="button" class="cbPlan" data-battle="example:'+id+'" aria-pressed="'+active+
      '" aria-description="'+description+'" style="--plan-color:'+config.colors[2]+'" title="'+name+' · '+label+' · '+description+'">'+
      '<b>'+symbol+name+'</b><small>'+label+'</small></button>'
  })
  return '<section class="cbPlans"><h3>Fight plans</h3>'+
    '<div class="cbChoices" style="--n:2" role="group" aria-label="Fight plans">'+cards.join('')+'</div>'+
    '<p class="cbHint">'+hint+'</p></section>'
}
