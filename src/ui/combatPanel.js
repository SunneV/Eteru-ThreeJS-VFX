import {escapeHtml as esc,hexColor} from './dom.js'
import {paletteMarkup} from './paletteEditor.js'
import {reactionChoices,reactionRanges} from '../core/reactionSettings.js'
import {barrierOf,barrierCatalog} from '../combat/barrierCatalog.js'
import {attackDamage} from '../combat/damage.js'
import {shells,wingMotions,attacks,elements,variants,powers,behaviors,movements,patterns,impacts,reactions,waves,maxShots,maxFurrows,maxOpponents,arenaRange,colorNames} from '../combat/plan.js'
import {mistControls} from '../combat/mistSettings.js'
import {icon} from './icons.js'
import {equipmentIcon} from './equipment.js'

export const pages=['Attack','Targets','Impact','VFX']
const attackIcons={slash:'sword',wave:'katana',beam:'wand',orb:'crystal_staff',volley:'crescent_staff',bow:'bow',crossbow:'crossbow',lightning:'lightning',meteor:'meteor',special:'angelic'}
const hints={lightning:'Channel an arc, chain between opponents or strike from above.',
  special:'Angelic Strike · Wings open at the shoulder blades. Climb, fold into a dive and drive the blade into the target. Power changes the ascent, wingspan and impact.',
  meteor:'Summon a meteor 54 m above the formation. Switch between Cinema and Side to inspect the fall.',
  slash:'Close in and follow the edge of the sword.',wave:'A crescent leaves the blade at the peak of each swing.',
  bow:'Draw the string and release a fletched arrow.',crossbow:'Fire a bolt from the stock or a burst of three bolts.',
  beam:'Channel a sustained ray from the crystal.',orb:'Charge the sphere, then release it from the staff.',volley:'Conjure shots overhead and release them in sequence.'}
const variantHints={
  wave:{furrows:'Each wave cuts its own path. Choose Rotate in Targets to hit a different opponent with each wave.'},
  beam:{pillar:'Open a gate over the target and call down a pillar of light.',sweep:'Sweep the beam across the formation in one continuous pass.'},
  lightning:{cloud:'Gather a storm cloud above the target and release a forked bolt.',chain:'Strike the first target and jump between opponents.',thunder:'Call simultaneous bolts down on the formation.'},
  orb:{detonate:'Detonate the fireball on contact. Its shockwave can hit nearby opponents.',supernova:'Release an expanding blast. Targets near the center take more damage.'}
}
const reactionIcons={hit:icon('pulse'),guard:equipmentIcon('shield'),ward:icon('layers'),evade:icon('wind'),fracture:icon('pulse')+icon('layers'),shatter:icon('star')}
const reactionHints={fracture:'Cracks with every hit. Breaks on the final attack.',shatter:'Breaks after two normal hits or one heavy hit. Later attacks get through.',hit:'React to the selected impact.',guard:'Brace a physical shield against the strike.',ward:'Intercept the attack with a magic field.',evade:'Slow incoming attacks and dodge without taking a hit.'}
export function button(key,label,active,title='',cls=''){
  return '<button type="button" class="'+cls+'" data-battle="'+esc(key)+'"'+(active==null?'':' aria-pressed="'+active+'"')+
    (title?' title="'+esc(title)+'" aria-label="'+esc(title)+'"':'')+'>'+label+'</button>'
}
export const field=(label,content)=>'<section><h3>'+label+'</h3>'+content+'</section>'
export const row=(content,n)=>'<div class="cbChoices" style="--n:'+n+'">'+content+'</div>'
const range=(key,value,min,max,unit='',step=1)=>'<label class="cbRange"><input type="range" aria-label="'+key+'" data-battle-field="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"><output>'+value+unit+'</output></label>'
function responseRange(key,value,label,unit=''){
  const [,min,max,step]=reactionRanges[key]
  return field(label,range(key,value,min,max,unit,step))
}
export const titleOf=c=>(c.power==='normal'?'':powers[c.power]+' ')+attacks[c.type]+(c.count>1?' ×'+c.count:'')
function mistPanel(c){
  const controls=Object.entries(mistControls).map(([key,{label,min,max}])=>
    '<label><span>'+label+'</span><input type="range" min="'+min+'" max="'+max+'" value="'+c[key]+
    '" data-mist="'+key+'" aria-label="'+label+'"><output>'+c[key]+'%</output></label>').join('')
  return '<section class="cbMist">'+
    '<button type="button" class="cbMistHead" data-battle="mistPanel" aria-expanded="false" aria-controls="mistFields">'+
    icon('mist')+'Mist settings<small></small>'+icon('chevron')+'</button>'+
    '<div id="mistFields" hidden>'+controls+'<div class="cbMistFoot">'+
    button('mist',icon('mist')+'<span>Mist</span>',c.mist)+
    button('mistReset',icon('undo')+'Reset',null,'Restore default mist settings')+'</div></div></section>'
}

export function combatPage(c,page,mode){
  const options=(key,values,columns=Object.keys(values).length)=>row(Object.entries(values).map(([v,label])=>
    button(key+':'+v,esc(label),String(c[key])===v)).join(''),columns)
  const furrows=c.variant==='furrows'
  const numbers=(key,max)=>options(key,Object.fromEntries(Array.from({length:max},(_,i)=>[i+1,i+1])),max>6?5:max)
  const choices=(label,keys)=>field(label,row(keys.map(k=>button('type:'+k,equipmentIcon(attackIcons[k]),c.type===k,attacks[k]+' · '+hints[k],'cbAttack')).join(''),keys.length))
  if(page===0)return choices('Attack · '+attacks[c.type],['slash','wave','beam','orb','volley','bow','crossbow','lightning','meteor','special'])+
    button('variants',icon('layers')+'<b>'+variants[c.type][c.variant]+'</b><span>Browse variants</span>'+icon('right'),null,'Choose a variant and power','cbVariant')+
    (furrows?field('Waves per swing',range('shots',c.shots,1,maxFurrows)):c.type==='wave'?field('Wave shape',options('wave',waves)):'')+
    field('Power · '+attackDamage(c)+' damage per hit',options('power',powers))+
    (c.type==='special'?field('Wing motion',options('wingMotion',wingMotions))+
      field('Forward tilt °',range('wingPitch',c.wingPitch,0,60)):'')+
    field(c.count===1?'Single attack':'Combo · '+c.count+' attacks',numbers('count',6))+
    (c.type==='volley'?field('Projectiles per cast',range('shots',c.shots,1,maxShots)):'')+
    field('Approach',options('motion',movements))+
    '<p class="cbHint">'+(variantHints[c.type]?.[c.variant]??hints[c.type])+'</p>'+mistPanel(c)
  if(page===1){
    const protection='<div class="cbShieldChoices">'+button('page:6',equipmentIcon('shield')+(c.protector?'NPC '+c.protector+' dome':'Dome'),!!c.protector,'Group barrier and durability')+
      button('barrierLibrary',icon('layers')+'Barriers · '+barrierCatalog.length,null,'Choose a barrier from the library')+'</div>'
    const focus=c.aim==='focus'?field('Aim at',row(c.defenses.map((_,i)=>button('focus:'+i,'NPC '+(i+1),c.focus===i)).join(''),Math.min(c.enemies,5))):''
    const behavior=field('NPC behavior',options('behavior',behaviors))
    return field('Opponent count',numbers('enemies',maxOpponents))+
      field('Starting distance',range('distance',c.distance,arenaRange.min,arenaRange.max,' m'))+behavior+
      (c.enemies>1?field('Target selection',options('aim',patterns))+focus:'')+
      protection+(c.behavior!=='scripted'?
        field('NPC seed · '+c.brainSeed,button('randomNPC',icon('dice')+' Reroll opponents',null,'Keep attack variation','cbSummary'))+
        '<p class="cbHint">'+(c.behavior==='wild'?'New movement and defenses on each loop.':'Movement, feints and defenses follow the NPC seed.')+'</p>':
        '<div class="cbReactions"><div></div>'+['Hit','Block','Ward','Dodge','Crack','Break'].map(label=>'<small>'+label+'</small>').join('')+
      c.defenses.map((d,i)=>'<b>NPC '+(i+1)+'</b>'+Object.entries(reactions).map(([v,name])=>
        button('npc'+i+':'+v,reactionIcons[v],v===d,'NPC '+(i+1)+' · '+name+' · '+reactionHints[v])).join('')).join('')+'</div>'+
      '<p class="cbHint">Crack breaks on the final hit. Break holds for two hits or one heavy hit. Dodge slows the attack.</p>')
  }
  if(page===6){
    const material=barrierOf(c.barrierId)
    return button('page:1',icon('left')+' Targets',null,'Back to targets','cbSummary')+
      field('Group barrier · caster',row([button('protector:0','Off',!c.protector),
        ...c.defenses.map((_,i)=>button('protector:'+(i+1),'NPC '+(i+1),c.protector===i+1))].join(''),Math.min(c.enemies+1,4)))+
      field('Dome material',options('shell',shells))+
      button('barrierLibrary',icon('layers')+esc(material?.name??'Browse all barriers'),null,'Barrier library','cbSummary')+
      field('Durability',options('durability',{hits:'Hit count',hp:'Damage · HP'}))+
      (c.durability==='hp'?field('Barrier health',range('wardHp',c.wardHp,50,1500,' HP')):field('Hits to break the dome',range('fortitude',c.fortitude,1,40)))+
      field('Fracture duration',range('fractureMs',c.fractureMs,350,3000,' ms'))+
      '<p class="cbHint">The caster shields all opponents. A broken dome lets the next attack through.</p>'
  }
  if(page===2)return field('On a direct hit',options('impact',impacts))+
    field('Force',range('force',c.force,30,180,'%'))+
    '<p class="cbHint">'+(c.defenses.includes('hit')||c.defenses.includes('shatter')?'A blocked strike stops at the shield. A missed attack continues past its target.':'All opponents defend or dodge. Choose Take hit on a target to see the full force.')+'</p>'+
    field('On contact',c.defenses.map((v,i)=>button('page:1','NPC '+(i+1)+' · '+(v==='hit'?impacts[c.impact]:reactions[v]),null,'Edit NPC '+(i+1),'cbSummary')).join(''))
  const detail=field('Effect detail',options('compact',{false:'Full',true:'Compact'}))
  const response=c.type==='meteor'&&c.variant==='comet'?responseRange('shore',c.shore,'Waterline · dry to wet'):
    c.type==='lightning'&&c.variant==='chain'?field('Wet path',options('wetPath',reactionChoices.wetPath,2)):
    c.type==='slash'?field('Cut response',options('guardSurface',reactionChoices.guardSurface)):
    c.type==='volley'&&c.variant==='rain'?field('Ground',options('soil',reactionChoices.soil)):
    c.type==='beam'&&c.variant==='channel'?responseRange('transferSpeed',c.transferSpeed,'Return speed',' m/s'):''
  return detail+response+field('Element'+button('resetColors',icon('undo')+' Reset',null,'Restore this element’s palette','cbReset'),row(Object.entries(elements).map(([k,e])=>button('skin:'+k,
    '<i style="background:linear-gradient(112deg,'+e.colors.slice(0,4).map(hexColor).join(',')+')"></i>'+esc(e.name),c.skin===k,'','cbSwatch')).join(''),3))+
    paletteMarkup(c.colors,colorNames,mode)
}

export const tabs=['sword','focus','pulse','layers']
