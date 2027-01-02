import {escapeHtml as esc,translatedHtml as th} from './dom.js'
import {t as msg,label as term} from '../i18n/runtime.js'
import {timecode} from '../i18n/lang.js'
import {controlsOf} from '../core/registry.js'
import {section} from './inspector.js'
import {sampleTime} from '../engine/clock.js'

const names={
  arrow:['Original weapon','Hawk','Broadhead','Bodkin','Leaf','Crossbow bolt','Crescent','Barbed','Crystal'],
  aim:['Formation','One point','Cluster','Random area','Four sectors','Diagonal','Spiral impacts'],
  target:['No barrier','Hex shield','Glass wall','Runic seal','Frost glass','Magnetic lattice'],
  cadenceMode:['Even timing','Pairs','Accelerating','Random intervals','Triplets']
}
const projectiles={
  native:['Original','M3 9a9 9 0 1 1 1 9M3 3v6h6'],
  arrow:['Arrow','M4 20 19 5M14 5l7-2-2 7-5-5M9 15l-1-4-5 5 1 4 4 1 5-5-4-1'],
  orb:['Orb','M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M7 12a5 5 0 0 1 5-5M16 16l.5-.5'],
  icicle:['Ice spike','M3 21 5 12 21 3 12 19 3 21M3 21 21 3M5 12l7 7'],
  dagger:['Dagger','M9 15 13 6 21 3 18 11 9 15M6 12l6 6M9 15l-6 6M3 18l3 3'],
  star:['Star','M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z'],
  rock:['Rock','M3 15 6 6 15 3 21 10 18 19 9 21ZM6 6l6 6 9-2M12 12 9 21']
}
// Tiny diagrams show the launch pattern independently of the payload.
const formations={
  fan:'M2 9l18-6M2 9h18M2 9l18 6',
  line:'M2 9h4m3 0h4m3 0h4',
  helix:'M2 9Q6-2 11 9T20 9M2 9q4 11 9 0t9 0',
  rain:'M6 3l-4 9M12 5l-4 10M19 3l-4 9',
  swarm:'M2 7l5-3 6 6 7-5M2 12l5 2 7-7 6 6',
  orbit:'M2 10a9 6 0 1 1 18 0 9 6 0 1 1-18 0M11 8v2',
  barrage:'M3 3h7M7 8h13M2 14h12',
  pincer:'M2 3Q15 1 20 9Q15 17 2 15',
  cascade:'M2 3h5l1 5h6l1 6h5',
  serpent:'M2 9Q5-3 11 9T20 9',
  bow:'M2 14Q11-8 20 14',
  sweep:'M2 14L18 3m-6 0h6v6'
}

function choices(key,title,options,selected,btn){
  const buttons=Object.entries(options).map(([value,text])=>{
    const label=term(key==='pattern'?'editorTerms':'volley',text)
    const active=value===selected
    const miniature=key==='pattern'?'<svg viewBox="0 0 22 18" aria-hidden="true"><path d="'+formations[value]+'"/></svg>':''
    return btn('volley:'+key+':'+value,miniature+'<span>'+esc(label)+'</span>',label,
      'shotChoice'+(active?' active':''),'aria-pressed="'+active+'"')
  }).join('')
  return '<div class="shotField"><strong>'+title+'</strong><div class="shotChoices" data-shot-field="'+key+
    '" role="group" aria-label="'+title+'">'+buttons+'</div></div>'
}

function payloadStrip(value,options,btn){
  const selected=options.includes(value)?value:'native'
  const buttons=options.map(key=>{
    const [text,d]=projectiles[key],on=key===selected
    const label=term('volley',text)
    const glyph='<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg>'
    return btn('payload:'+key,glyph+'<span>'+esc(label)+'</span>',label,on?'shotChoice active':'shotChoice','aria-pressed="'+on+'"')
  }).join('')
  return `<div class="shotField"><strong>${th('volley.projectile')}</strong><div class="shotChoices" data-shot-field="payload" role="group" aria-label="${th('volley.projectileShape')}">`+buttons+'</div></div>'
}

export function shotControls(s,{range,btn,span,encounter}){
  const {options:fields,active:hasTarget,guided,patterns}=controlsOf(s)
  const npc=encounter==='crowd'||encounter==='passive'
  const visible=npc?{...s,target:'none'}:s
  const picker=(key,caption)=>{
    const options=key==='pattern'?patterns:Object.fromEntries(fields[key].map((k,i)=>[k,names[key][i]]))
    return choices(key,caption,options,visible[key]??Object.keys(options)[0],btn)
  }
  const pair=items=>'<div class="twinFields">'+items.map(range).join('')+'</div>'
  const buttons='<div class="presets">'+[['focus',msg('volley.focus')],['scatter',msg('volley.scatter')],['salvo',msg('volley.volley')]].map(([k,label])=>btn('salvo:'+k,label,label,'seg')).join('')+'</div>'
  const notice=npc?'<p class="shotOverride" role="status">'+(encounter==='crowd'?
    msg('volley.text10TargetsUseAtLeast10Projectiles'):
    msg('volley.thePassiveOpponentReceivesTheFullVolley'))+` ${th('volley.barriersAreOffChooseABarrierTo')}</p>`:''
  const targeting=picker('target',msg('volley.barrier'))+
    (hasTarget(visible)?`<p class="hint">${th('volley.tapTheShieldToAimTheFull')}</p>`:'')+picker('aim',msg('volley.targeting'))+
    (guided(visible)?pair(['aimX','aimY'])+(s.aim==='focus'?'':range('spread')):'')
  return `<div class="volleyBox"><div class="row between"><b>${th('volley.volley')}</b><span>`+timecode(span)+'</span></div>'+
    payloadStrip(s.payload,fields.payload,btn)+range('count',encounter==='crowd'?msg('volley.savedProjectileCount'):msg('filters.projectiles'))+
    notice+picker('pattern',msg('volley.launchFormation'))+buttons+'</div>'+
    (s.payload==='arrow'||!s.payload||s.payload==='native'?section('arrowProfile',msg('volley.arrowProfile'),picker('arrow',msg('volley.arrowDesign')),false):'')+
    section('destination',msg('volley.targetAndShield'),targeting)+
    section('timing',msg('volley.flightAndTiming'),picker('cadenceMode',msg('volley.volleyRhythm'))+range('interval')+
      range('flightSpeed')+(guided(visible)?range('lob'):''),false)+
    (hasTarget(visible)?section('weakness',msg('volley.durability'),['damagePerHit','woundRadius','healing'].map(range).join('')):'')
}
export function shotStatus(s,t,host){
  const own=controlsOf(s)
  if(!host||!own.status||!own.active(s)||s.main===false)return
  const local=sampleTime(s,t*(s.energy||1)*(s.rate||1))
  const {count,passed,health}=own.status(s,local)
  const key=count+'-'+passed+'-'+health
  if(host.dataset.value===key)return
  host.dataset.value=key
  if(!host.firstElementChild)host.innerHTML=`<span>${th('volley.hits')} <b></b> ${th('volley.passed')} <b></b></span>`+
    `<span>${th('volley.localShield')} <b></b></span><i></i>`
  const labels=host.querySelectorAll('b')
  labels[0].textContent=count
  labels[1].textContent=passed
  labels[2].textContent=health+'%'
  host.lastElementChild.style.setProperty('--hp',health+'%')
}
