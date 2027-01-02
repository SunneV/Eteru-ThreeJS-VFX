import {t} from '../i18n/runtime.js'
import {spaceLabels,spacePage} from './combatSpace.js'
import {attackName,npc,rangeValue,term,variantName} from './combatText.js'
import {escapeHtml as esc,hexColor,translatedHtml as th} from './dom.js'
import {paletteMarkup} from './paletteEditor.js'
import {reactionChoices,reactionRanges} from '../core/reactionSettings.js'
import {barrierOf,barrierCatalog} from '../combat/barrierCatalog.js'
import {attackDamage} from '../combat/damage.js'
import {isAngelic,shells,wingMotions,attacks,elements,powers,behaviors,movements,patterns,impacts,reactions,waves,maxShots,maxFurrows,maxOpponents,arenaRange,colorNames} from '../combat/plan.js'
import {mistControls} from '../combat/mistSettings.js'
import {icon} from './icons.js'
import {equipmentIcon} from './equipment.js'

export const pages=()=>[t('combat.attack'),t('combat.targets'),t('combat.impact'),'VFX']
export const tabs=['sword','focus','pulse','layers']
const attackIcons={slash:'sword',wave:'katana',beam:'wand',orb:'crystal_staff',volley:'crescent_staff',bow:'bow',crossbow:'crossbow',lightning:'lightning',meteor:'meteor',special:'angelic'}
const reactionIcons={hit:icon('pulse'),guard:equipmentIcon('shield'),ward:icon('layers'),evade:icon('wind'),fracture:icon('pulse')+icon('layers'),shatter:icon('star')}
const hints={
  slash:'combatHints.attackSlash',wave:'combatHints.attackWave',beam:'combatHints.attackBeam',
  orb:'combatHints.attackOrb',volley:'combatHints.attackVolley',bow:'combatHints.attackBow',
  crossbow:'combatHints.attackCrossbow',lightning:'combatHints.attackLightning',
  meteor:'combatHints.attackMeteor',special:'combatHints.attackSpecial'
}
const variantHints={
  wave:{furrows:'combatHints.variantWaveFurrows'},
  beam:{pillar:'combatHints.variantBeamPillar',sweep:'combatHints.variantBeamSweep'},
  lightning:{cloud:'combatHints.variantLightningCloud',chain:'combatHints.variantLightningChain',thunder:'combatHints.variantLightningThunder'},
  orb:{detonate:'combatHints.variantOrbDetonate',supernova:'combatHints.variantOrbSupernova'},
  special:{phoenix:'combatHints.variantSpecialPhoenix'}
}
const reactionHints={
  fracture:'combatHints.reactionFracture',shatter:'combatHints.reactionShatter',hit:'combatHints.reactionHit',
  guard:'combatHints.reactionGuard',ward:'combatHints.reactionWard',evade:'combatHints.reactionEvade'
}

export function button(key,label,active,title='',cls=''){
  return '<button type="button" class="'+cls+'" data-battle="'+esc(key)+'"'+(active==null?'':' aria-pressed="'+active+'"')+
    (title?' title="'+esc(title)+'" aria-label="'+esc(title)+'"':'')+'>'+label+'</button>'
}
export const field=(label,content)=>'<section><h3>'+label+'</h3>'+content+'</section>'
export const row=(content,n,flow=false)=>'<div class="cbChoices'+(flow?' cbFlow':'')+'" style="--n:'+n+'">'+content+'</div>'

function range(c,key,title,min,max,step=1){
  const value=c[key],output=esc(rangeValue(key,value))
  return field(th(title),'<label class="cbRange"><input type="range" aria-label="'+th(title)+'" aria-valuetext="'+output+
    '" data-battle-field="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"><output>'+output+'</output></label>')
}
function responseRange(c,key,title){
  const [,min,max,step]=reactionRanges[key]
  return range(c,key,title,min,max,step)
}

export function titleOf(c){
  if(c.type==='space')return spaceLabels(c)[0]
  const attack=attackName(c)
  return c.count>1?t('combatTerms.attackCount',{attack,count:c.count}):attack
}

function mistPanel(c){
  const controls=Object.entries(mistControls).map(([key,{label,min,max}])=>{
    const title=esc(term(label))
    return '<label><span>'+title+'</span><input type="range" min="'+min+'" max="'+max+'" value="'+c[key]+
      '" data-mist="'+key+'" aria-label="'+title+'"><output>'+c[key]+'%</output></label>'
  }).join('')
  return '<section class="cbMist">'+
    '<button type="button" class="cbMistHead" data-battle="mistPanel" aria-expanded="false" aria-controls="mistFields">'+
    icon('mist')+th('combat.mistSettings')+'<small></small>'+icon('chevron')+'</button>'+
    '<div id="mistFields" hidden>'+controls+'<div class="cbMistFoot">'+
    button('mist',icon('mist')+'<span>'+th('combat.mist')+'</span>',c.mist)+
    button('mistReset',icon('undo')+th('common.reset'),null,t('combat.mistReset'))+'</div></div></section>'
}

function defenses(c){
  if(c.behavior!=='scripted'){
    return field(th('combat.npcSeed',{seed:c.brainSeed}),
      button('randomNPC',icon('dice')+' '+th('combat.rerollOpponents'),null,t('combat.keepVariation'),'cbSummary'))+
      '<p class="cbHint">'+th(c.behavior==='wild'?'combatHints.wild':'combatHints.random')+'</p>'
  }
  const headers=['combatTerms.hit','combatTerms.reactionGuard','combatTerms.ward','combatTerms.dodge','combatTerms.reactionFracture','combatTerms.reactionShatter']
  const captions=headers.map(id=>t(id))
  const expanded=captions.some(name=>name.length>8)||captions.join('').length>37
  // Keep the six reaction choices in the same order. Wide translations
  // get labels on the buttons, grouped under each opponent's name.
  const layout=expanded?'<div class="cbReactions cbNamed">':
    '<div class="cbReactions"><div></div>'+captions.map(name=>'<small>'+esc(name)+'</small>').join('')
  return layout+c.defenses.map((d,i)=>'<b>'+esc(npc(i+1))+'</b>'+Object.entries(reactions).map(([v,name],j)=>{
    const text=expanded?'<span>'+esc(captions[j])+'</span>':''
    return button('npc'+i+':'+v,reactionIcons[v]+text,v===d,npc(i+1)+' · '+term(name)+' · '+t(reactionHints[v]))
  }).join('')).join('')+'</div><p class="cbHint">'+th('combatHints.custom')+'</p>'
}

export function combatPage(c,page,mode?){
  const options=(key,values,columns?,translate=term)=>{
    const entries=Object.entries(values)
    const flow=!columns&&typeof entries[0][1]==='string'
    const buttons=entries.map(([v,text])=>button(key+':'+v,esc(translate(text)),String(c[key])===v))
    return row(buttons.join(''),columns??entries.length,flow)
  }
  if(c.type==='space')return spacePage(c,page,mode,{button,field,range,row,options})
  const furrows=c.variant==='furrows'
  const numbers=(key,max)=>options(key,Object.fromEntries(Array.from({length:max},(_,i)=>[i+1,i+1])),max>6?5:max)
  const choices=(title,keys)=>field(title,row(keys.map(k=>button('type:'+k,equipmentIcon(attackIcons[k]),c.type===k,term(attacks[k])+' · '+t(hints[k]),'cbAttack')).join(''),keys.length))
  if(page===0)return choices(th('combat.attack')+' · '+esc(term(attacks[c.type])),Object.keys(attackIcons))+
    button('variants',icon('layers')+'<b>'+esc(variantName(c))+'</b><span>'+th('combat.browse')+'</span>'+icon('right'),null,t('combat.chooseVariant'),'cbVariant')+
    (furrows?range(c,'shots','combat.waves',1,maxFurrows):c.type==='wave'?field(th('combat.waveShape'),options('wave',waves)):'')+
    field(th('combat.power',{damage:attackDamage(c)}),options('power',powers))+
    (isAngelic(c)?field(th('combat.wingMotion'),options('wingMotion',wingMotions))+
      range(c,'wingPitch','combat.tilt',0,60):'')+
    field(c.count===1?th('combat.single'):th('combat.combo',{count:c.count}),numbers('count',6))+
    (c.type==='volley'?range(c,'shots','combat.shots',1,maxShots):'')+
    field(th('combat.approach'),options('motion',movements))+
    '<p class="cbHint">'+th(variantHints[c.type]?.[c.variant]??hints[c.type])+'</p>'+mistPanel(c)
  if(page===1){
    const dome=c.protector?th('combat.domeOwner',{index:c.protector}):th('combatTerms.dome')
    const protection='<div class="cbShieldChoices">'+button('page:6',equipmentIcon('shield')+dome,!!c.protector,t('combat.groupBarrier'))+
      button('barrierLibrary',icon('layers')+th('combat.barriers',{count:barrierCatalog.length}),null,t('combat.chooseBarrier'))+'</div>'
    const focus=c.aim==='focus'?field(th('combat.aim'),row(c.defenses.map((_,i)=>button('focus:'+i,esc(npc(i+1)),c.focus===i)).join(''),Math.min(c.enemies,5))):''
    return field(th('combat.opponents'),numbers('enemies',maxOpponents))+
      range(c,'distance','combat.distance',arenaRange.min,arenaRange.max)+field(th('combat.behavior'),options('behavior',behaviors))+
      (c.enemies>1?field(th('combat.selection'),options('aim',patterns))+focus:'')+protection+defenses(c)
  }
  if(page===6){
    const material=barrierOf(c.barrierId)
    return button('page:1',icon('left')+' '+th('combat.targets'),null,t('combat.backTargets'),'cbSummary')+
      field(th('combat.caster'),row([button('protector:0',th('common.off'),!c.protector),
        ...c.defenses.map((_,i)=>button('protector:'+(i+1),esc(npc(i+1)),c.protector===i+1))].join(''),Math.min(c.enemies+1,4)))+
      field(th('combat.material'),options('shell',shells))+
      button('barrierLibrary',icon('layers')+esc(material?.name??t('combat.browseBarriers')),null,t('combat.barrierLibrary'),'cbSummary')+
      field(th('combat.durability'),options('durability',{hits:'combatTerms.byHits',hp:'combatTerms.byHealth'},null,t))+
      (c.durability==='hp'?range(c,'wardHp','combat.health',50,1500):range(c,'fortitude','combat.maxHits',1,40))+
      range(c,'fractureMs','combat.fracture',350,3000)+
      '<p class="cbHint">'+th('combatHints.dome')+'</p>'
  }
  if(page===2)return field(th('combat.direct'),options('impact',impacts))+
    range(c,'force','combat.force',30,180)+
    '<p class="cbHint">'+th(c.defenses.includes('hit')||c.defenses.includes('shatter')?'combatHints.impact':'combatHints.allDefending')+'</p>'+
    field(th('combat.contact'),c.defenses.map((v,i)=>button('page:1',esc(npc(i+1)+' · '+term(v==='hit'?impacts[c.impact]:reactions[v])),null,t('combat.editNpc',{index:i+1}),'cbSummary')).join(''))
  const detail=field(th('combat.detail'),options('compact',{false:'combatTerms.full',true:'combatTerms.compact'},null,t))
  const response=c.type==='meteor'&&c.variant==='comet'?responseRange(c,'shore','combat.waterline'):
    c.type==='lightning'&&c.variant==='chain'?field(th('combat.wetPath'),options('wetPath',reactionChoices.wetPath,2)):
    c.type==='slash'?field(th('combat.cut'),options('guardSurface',reactionChoices.guardSurface)):
    c.type==='volley'&&c.variant==='rain'?field(th('combat.ground'),options('soil',reactionChoices.soil)):
    c.type==='beam'&&c.variant==='channel'?responseRange(c,'transferSpeed','combat.speed'):''
  return detail+response+field(th('combat.element')+button('resetColors',icon('undo')+' '+th('common.reset'),null,t('combat.resetPalette'),'cbReset'),row(Object.entries(elements).map(([k,e])=>button('skin:'+k,
    '<i style="background:linear-gradient(112deg,'+e.colors.slice(0,4).map(hexColor).join(',')+')"></i>'+esc(term(e.name)),c.skin===k,'','cbSwatch')).join(''),3))+
    paletteMarkup(c.colors,colorNames.map(term),mode)
}
