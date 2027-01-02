// Canonical simulation fractions. The editor owns conversions to elapsed
// seconds, retiming and cadence. No display clock is sampled in this module.
import {onRoll} from '../engine/retime.js'
import {timeMarks} from './collection.js'
import {contacts,eventLabel} from '../engine/events/index.js'
import {landings} from '../core/forms.js'
import {scoreOf} from '../core/registry.js'
import {shared,readings,directed,accents} from './scoreCaptions.js'

const en=(_,text)=>text.split("|")[0]
const sentence=text=>/[.!?…]$/.test(text)?text:text+'.'
const unpack=(text,lang)=>text.split('/').map(t=>en(lang,t))
function fit(rows){
  const marks=new Map()
  for(const [time,title,detail] of rows){
    if(Number.isFinite(time)&&time>=0&&time<1)marks.set(time,{start:time,title,detail})
  }
  const slots=[...marks.values()].sort((a,b)=>a.start-b.start)
  return slots.map((slot,i)=>({...slot,end:slots[i+1]?.start??1}))
}

function barrier(s,l){
  const rows=[]
  const add=(at,label,text)=>rows.push([at,l(label),l(text)])
  if(s.shieldMode==='still'){
    add(0,'Static field','The surface and its highlights stay frozen.')
  }else if(s.shieldMode==='raise'){
    add(0,'Assembly','The first sections illuminate in sequence.')
    add(.24,'Lock','The complete shell holds its shape.')
    add(.8,'Dissolve','The field unravels and loses its glow.')
  }else if(s.shieldMode==='absorb'){
    add(0,'Guard','The shield holds its original shape.')
    add(.36,'Contact','A local flare spreads across the struck surface.')
    add(.52,'Inward spiral','Trails curl inwards from the surrounding ring.')
    add(.8,'Recovery','The shield returns to its original shape.')
  }else if(s.shieldMode==='break'||s.shieldMode==='impact'){
    const shatter=s.shieldMode==='break'
    add(0,'Guard','The shield holds its original shape.')
    if(s.force>0)add(Math.max(0,.36-1.04/s.duration),'Incoming lance',
      'A focused lance races towards the chosen point on the shield.')
    add(.36,'Contact','A flash radiates from the chosen hit point.')
    if(shatter){
      if(s.wardBreak==='implode')add(.52,'Implosion','The fragments rush towards the impact point.')
      else if(s.wardBreak==='cleave')add(.52,'Cleave','The two halves drift apart along the cut.')
      else add(.52,'Shatter','Detached fragments fly out from the damaged shell.')
      add(.8,'Debris','The scattered pieces dim and disappear.')
    }else if(scoreOf(s).ward){
      add(.52,'Pulse','A local flare spreads across the struck surface.')
      add(.72,'Recovery','The shield returns to its original shape.')
    }else{
      add(.52,'Cracks','Fracture lines stay lit around the point of contact.')
      add(.72,'Repair','The fractures close as the shield recharges.')
    }
  }else{
    add(0,'Power','Light gathers along the rigid surface.')
    add(.25,'Current','A luminous front moves along the pattern.')
    add(.5,'Resonance','A weaker glow follows the bright front.')
    add(.75,'Return','The light feeds back into the next cycle.')
  }
  return rows
}

const sequences={
  judgment:[
    'An incantation circle begins to form overhead.',
    'Segments join to complete the outer seal.',
    'Spiral pulses travel from the rim into the centre.',
    'Energy compresses at the core to charge the beam.',
    'The beam leaves the seal and races towards the ground.',
    'The tip strikes the ground in a concentrated flash.',
    'A shock front expands from the impact site.',
    'The column recedes and residual light fades.'],
  bolide:[
    'The incoming body comes into view high above the ground.',
    'The leading edge heats up as the descent steepens.',
    'Material peels away into a turbulent wake.',
    'The falling mass hits the ground and throws debris upwards.',
    'The front sweeps outwards across the terrain.',
    'Airborne fragments lose speed and settle.'],
  4767:[
    'Two koi trace opposite sides of the same whirlpool.',
    'The koi climb, lifting the outer edge of the current.',
    'Their wakes curl past each other above the pool.',
    'The leading edges bank inwards, drawing the water up behind them.',
    'Water gathers into a pearl between the tightening spirals.',
    'The two wakes wind around the suspended pearl.',
    'The pearl pulls both wakes down into the eye of the whirlpool.',
    'The first wave spreads, then draws back into the opening.',
    'Returning water launches a fan of spray and rock.',
    'The falling spray feeds the whirlpool as the koi resurface.']
}

export function phaseScore(s,lang='en'){
  const phases=authoredScore(s,lang)
  return s.phaseTiming?phases.map(p=>({...p,start:onRoll(s,p.start),end:onRoll(s,p.end)})):phases
}
export function authoredScore(s,lang='en'){
  const l=text=>en(lang,text)
  if(s.main===false)return fit([[0,l('Layers'),l('Only the enabled secondary layers are visible.')]])
  // A form that took the place of its original no longer plays the cues of the kind.
  if(s.form&&landings[s.form])s={...s,kind:'aura'}
  // A kind may author its own phases (score.author) or read as a barrier.
  const own=scoreOf(s)
  if(own.author)return fit(own.author(s,l))
  if(own.barrier||own.ward&&s.shieldMode||s.shieldMode==='still')return fit(barrier(s,l))
  return fit(materialize(s,lang,l))
}

// Additional readings of the motion score. The source keys stay in the
// renderer files and are never exposed to either language of the editor.
const expandedMotifs={reverberate:'Echo',brush:'Brushstroke',inward:'Inward pull',tri:'Triangle',zig:'Zigzag',creep:'Roots',press:'Pressure',refract:'Refraction',tidal:'Tidal wave',twin:'Doubling',hanging:'Tendrils',stalk:'Stem',invert:'Inversion',roar:'Pressure wave'}
function motif(code){
  return code?(expandedMotifs[code]||code[0].toUpperCase()+code.slice(1)):null
}
function timedMotifs(s,_lang?:string){
  if(s.loop)return null
  const byTime=new Map()
  const assign=(t,key)=>{
    const label=motif(key)
    if(label&&!byTime.has(t))byTime.set(t,label)
  }
  switch(s.kind){
    case 'gesture':s.sequence.forEach((v,i)=>assign([0,.14,.31,.57][i],v));break
    case 'spirit':s.spiritScore.split(' ').forEach(word=>assign(parseInt(word,10)/100,word.match(/[a-z]+/)[0]));break
    case 'biome':s.cues.split(' ').forEach(word=>{
      const [key,start]=word.split(':')
      assign(start/100,key)
    });break
    case 'celestia':s.score.forEach((v,i)=>assign([0,.088,.29,.505][i],v));break
    case 'babylon':[s.source,s.flight,s.impact].forEach((v,i)=>assign([0,.18,.526][i],v));break
    default:return null
  }
  return byTime
}
const scripted=new Set(['mythos','grimoire','curse','pyre','prism','breath','tempest','psyche','umbra','ritual','duel'])
const action={
  impact:'The moving front strikes its target.',
  cut:'The leading edge cuts across the point of contact.',
  blast:'A flash expands outwards from the impact.',
  wave:'A wave sweeps outwards through the scene.',
  quake:'The force reaches the ground and kicks up debris.',
  splash:'Liquid breaks into a spray at the contact point.'
}
const startLabels='Onset/Build-up/Peak/Fade'
const loopLabels='Source/Flow/Crest/Return'
const markTime=(s,lang)=>{
  const own=scoreOf(s).marks?.(s)
  if(own)return own
  return timeMarks(s,lang)
}
function scriptedReading(s,l,caption,i,num,code=caption){
  if(!caption.includes(' + ')){
    const motion=accents.find(([test])=>test.test(code))
    if(motion)return l(motion[1])
  }
  if(i===0&&s.script)return l('The opening pose holds for the first gesture.')
  // Motif words come from the bilingual pack's own glossary.
  const parts=caption.split(' + ')
  const label=parts.map(part=>'“'+part+'”').join(l(' and '))
  if(i===0)return l('The first motif appears — ')+label+'.'
  if(i===num-1)return l('The final gesture leaves its trace — ')+label+'.'
  if(parts.length>1)return l('Two layers overlap — ')+label+'.'
  return l('The next gesture comes into view — ')+label+'.'
}
function proseReading(s,l,lines,i,n,caption){
  if(i===0)return sentence(lines[0])
  if(i===n-1){
    if(s.loop)return l('The movement carries into the next cycle.')
    return l(scoreOf(s).ending??'The last traces dim and disappear.')
  }
  if(i>1&&lines[1]&&!lines[1].includes('→'))return sentence(lines[Math.min(i-1,lines.length-1)])
  const reading=readings[s.kind]
  if(reading)return l(reading[Math.min(i-1,1)])
  if(scoreOf(s).layered||s.loop)return i===1?
    l('The first layer spreads from the centre of the field.'):
    l('The overlapping layers reach full intensity.')
  return scriptedReading(s,l,caption,i,n)
}
function directedReading(s,l,i,key,lines){
  if(key==='Second pulse')return l('A second discharge strikes the same point.')
  if(key==='Aftermath')return l(sequences.judgment.at(-1))
  // A kind's own reading of a stage (score.direct): text, or a line of the
  // summary by index.
  const own=scoreOf(s).direct?.(s,i,key,lines)
  if(typeof own==='number')return sentence(lines[own])
  if(own)return l(own)
  const text=sequences[s.kind]?.[i]||directed[s.kind]?.[key]
  return text?l(text):sentence(lines[Math.min(i,lines.length-1)])
}
// Contacts are sorted by the simulation clock. Only the two neighbors
// around a caption can decide whether a real hit supersedes its estimate.
function nearContact(hits,time){
  let lo=0,hi=hits.length
  while(lo<hi){
    const mid=(lo+hi)>>>1
    if(hits[mid].at<time)lo=mid+1
    else hi=mid
  }
  return (lo>0&&Math.abs(time-hits[lo-1].at)<.04)||(lo<hits.length&&Math.abs(time-hits[lo].at)<.04)
}

function materialize(s,lang,l){
  const marks=markTime(s,lang),n=marks.length
  const summary=s.name||s.short||s.kind
  const lines=summary.split(' — ').at(-1).split(/(?<=[.!?…])\s+/u)
  const custom=Boolean(scoreOf(s).marks?.(s)?.[0]?.[1])||(Array.isArray(s.phases?.[0])&&s.phases.length>0)
  const poses=timedMotifs(s,lang)
  const canonical=lang==='en'?marks:markTime(s,'en')
  const engl=lang==='en'?poses:poses&&timedMotifs(s,'en')
  const stages=unpack(shared[s.kind]||(s.loop?loopLabels:startLabels),lang)
  const prose=!custom&&!poses&&(!scripted.has(s.kind)||s.loop)
  const rows=marks.map(([start,title],i)=>{
    if(custom){
      const key=s.phases?.[i]?.[1]||title
      return [start,title,directedReading(s,l,i,key,lines)]
    }
    const role=stages[i===n-1?3:Math.min(i,2)]
    if(prose){
      const prepared=scripted.has(s.kind)?summary.split(' — ').at(-1).split(' → '):lines
      const caption=scripted.has(s.kind)?prepared[i]||role:role
      const source=s.name?.split(' — ').at(-1).split(' → ')[i]
      const detail=scripted.has(s.kind)?scriptedReading(s,l,caption,i,n,source):proseReading(s,l,prepared,i,n,caption)
      return [start,caption,detail]
    }
    if(poses){
      const caption=poses.get(start)||role
      if(i===0||i===n-1&&lines.length>1)return [start,caption,sentence(lines[i===0?0:lines.length-1])]
      return [start,caption,scriptedReading(s,l,caption,i,n,engl.get(start)||'Fade')]
    }
    // A non-zero first action leaves a brief neutral preparation interval.
    const caption=(s.script&&i===0&&start===0&&Number(s.script.split(' ')[0].slice(1))!==0)||!title||['Start','Omen','Build-up','Impact','Expansion','Echo'].includes(title)?role:title
    const visible=caption.split(' + ')[0]
    return [start,visible,scriptedReading(s,l,caption,i,n,canonical[i]?.[1])]
  })
  // Authored multitrack packs already annotate every onset. For classic
  // casts replace estimated contacts with the renderer's actual clock.
  if(prose&&!s.loop&&!scripted.has(s.kind)){
    const hits=contacts(s)
    if(hits.length){
      const first=hits[0]
      if(scoreOf(s).trim){
        const pre=[rows[0]]
        if(first.at>.17)pre.push([Math.min(rows[1][0],first.at*.61),...rows[1].slice(1)])
        if(first.at>.57&&rows[2][0]<first.at-.08)pre.push(rows[2])
        rows.splice(0,rows.length,...pre,rows.at(-1))
      }
      let write=1
      for(let i=1;i<rows.length;i++){
        const row=rows[i]
        if(row.length!==3||!nearContact(hits,row[0]))rows[write++]=row
      }
      rows.length=Math.min(write,rows.length)
      for(const h of hits){
        const detail=action[h.type]||action.impact
        rows.push([h.at,eventLabel(h,lang),l(detail),true])
      }
      if(first.at<.15&&hits.length===1&&rows.length<=3)rows.push([first.at+.29,...(scoreOf(s).debris?[stages[2],l('Debris fans out behind the pressure front.')]:[stages[1],l('The leading stroke leaves a bright arc in the air.')])])
    }
  }
  return rows
}
