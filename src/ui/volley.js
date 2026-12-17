import {timecode} from '../i18n/lang.js'
import {shotPlan,integrityAt,hasTarget,guided} from '../effects/ballistics/plan.js'
import {arrowTypes,targets,releases,fieldTypes} from '../effects/ballistics/catalog.js'
import {patternNames} from '../catalog/collection.js'
import {section} from './inspector.js'
import {sampleTime} from '../engine/clock.js'

export const volleyFields={arrow:arrowTypes,aim:targets,cadenceMode:releases,target:fieldTypes}
export const volleyRanges={
  count:['Projectiles',1,24,1,''],interval:['Interval',0,.25,.005,' s'],
  aimX:['Target X',-1.07,1.07,.01,'%'],aimY:['Target Y',-1.07,1.07,.01,'%'],
  lob:['Flight arc',0,1.42,.02,'%'],spread:['Spread',0,1,.01,'%'],
  damagePerHit:['Damage per hit',.05,1.25,.01,'%'],woundRadius:['Damage radius',.2,1.8,.01,' m'],
  healing:['Recovery / s',0,1,.01,'%'],flightSpeed:['Projectile speed',.5,2.4,.05,'×']
}
const names={
  arrow:['Original weapon','Hawk','Broadhead','Bodkin','Leaf','Crossbow bolt','Crescent','Barbed','Crystal'],
  aim:['Formation','One point','Cluster','Random area','Four sectors','Diagonal','Spiral impacts'],
  target:['No barrier','Hex shield','Glass wall','Runic seal','Frost glass','Magnetic lattice'],
  cadenceMode:['Even timing','Pairs','Accelerating','Random intervals','Triplets']
}
export function shotControls(s,{range,optionsList,btn,icon,span}){
  const picker=(key,caption,options)=>'<label class="picker">'+caption+'<select id="'+key+'" aria-label="'+caption+'">'+optionsList(options||Object.fromEntries(volleyFields[key].map((k,i)=>[k,names[key][i]])),key==='formation'?s.pattern:s[key])+'</select></label>'
  const pair=items=>'<div class="twinFields">'+items.map(range).join('')+'</div>'
  const buttons='<div class="presets">'+[['focus','Focus'],['scatter','Scatter'],['salvo','Volley']].map(([k,label])=>btn('salvo:'+k,label,label,'seg')).join('')+'</div>'
  const targeting=picker('target','Barrier')+
    (hasTarget(s)?'<p class="hint">Tap the shield to aim the full volley there.</p>':'')+picker('aim','Targeting')+
    (guided(s)?pair(['aimX','aimY'])+(s.aim==='focus'?'':range('spread')):'')
  return '<div class="volleyBox"><div class="row between"><b>Volley</b><span>'+timecode(span)+'</span></div>'+
    picker('arrow','Arrow profile')+range('count')+picker('formation','Launch formation',patternNames)+buttons+'</div>'+
    section('destination','Target and shield',targeting)+
    section('timing','Flight and timing',picker('cadenceMode','Volley rhythm')+range('interval')+
      range('flightSpeed')+(guided(s)?range('lob'):'')+btn('seed',icon('dice')+'Shuffle launch','Shuffle launch','action'),false)+
    (hasTarget(s)?section('weakness','Durability',['damagePerHit','woundRadius','healing'].map(range).join('')):'')
}
export function shotStatus(s,t,host){
  if(!host||s.kind!=='volley'||!hasTarget(s)||s.main===false)return
  const paths=shotPlan(s)
  const local=sampleTime(s,t*(s.energy||1)*(s.rate||1))
  let now=paths[0],count=0,passed=0
  for(const p of paths){
    if(local+1e-6<p.hit)break
    now=p
    if(p.passes)passed++;else count++
  }
  const health=Math.round(100*integrityAt(s,local+1e-6,...now.uv))
  const key=[count,passed,health].join('-')
  if(host.dataset.value===key)return
  host.dataset.value=key
  host.innerHTML='<span>Hits <b>'+count+'</b> · Passed <b>'+passed+'</b></span>'+
    '<span>Local shield <b>'+health+'%</b></span><i style="--hp:'+health+'%"></i>'
}
