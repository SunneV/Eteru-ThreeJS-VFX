import {listeners} from '../engine/listeners.js'
import {formatNumber,label,onLanguageChange,t} from '../i18n/runtime.js'
import {attackName,npc as npcLabel,term,variantName} from './combatText.js'
import {attacks,elements,fromSky,impacts,movements,reactions} from '../combat/plan.js'
import {classes} from '../combat/space/classes.js'
import {responseName,weaponName,fieldName} from './combatSpace.js'
import {combatCameraCuts} from '../combat/direction.js'
import {icon} from './icons.js'

const spellTypes=new Set(['beam','lightning','meteor','volley','orb'])
const seconds=value=>t('common.timeSeconds',{time:formatNumber(value,2,2)})
const contactTime=value=>t('combatTimeline.contact',{time:seconds(value)})
const audienceSize=count=>t('combatTimeline.targets',{count},count)
const attackNumber=number=>t('combatTimeline.attack',{number})
const at=(x,d)=>(x/d*100).toFixed(6)+'%'
const human=clip=>label('combatTimeline',clip.replaceAll('_',' ').replace(/^./,c=>c.toUpperCase()))
const npc=i=>npcLabel(i+1)

// Cues use the plan's display seconds. Only the existing range/loop API expects fractions.
export function buildCombatTracks(plan,config=plan.config){
  const {beats,events,enemies,duration}=plan,c=plan.config
  const blade=c.type==='slash'
  const name=c.type==='space'?weaponName(c.weaponId):term(attacks[c.type]),element=term(elements[config.skin]?.name)
  const phases=[],rows=[]
  const row=(label,glyph,tone,target=false)=>{
    const clips=[]
    rows.push({label,glyph,tone,target,clips})
    return (start,end,title,detail='',type='',cue=start)=>{
      if(end>start)clips.push({start,end:Math.min(duration,end),title,detail,type,cue})
    }
  }
  if(c.type==='space'){
    spaceTracks(plan,row,phases,name)
    for(const entry of rows)mergeContacts(entry,duration,name)
    return {phases,rows,duration}
  }
  const motion=row(t('combatTimeline.motion'),'pulse','motion')
  const charge=row(t('combatTimeline.charge'),'layers','charge')
  const attack=row(t(blade?'combatTimeline.strike':'combatTimeline.flight'),'wind','attack')
  const contact=row(t('combatTimeline.impact'),'focus','contact')
  const field=plan.groupWard
  const hpMode=c.durability==='hp'
  if(field){
    const capacity=hpMode?field.hp+' '+t('combatTerms.healthUnit'):t('combatTimeline.hits',{count:field.fortitude},field.fortitude)
    const dome=row(t('combatTerms.dome'),'layers','dome')
    const hit=events.find(e=>e.groupWard?.primary&&e.groupWard.breaks)
    const source=t('combatTimeline.group',{caster:npc(field.caster)})
    dome(field.start,Math.min(field.breach,duration),source,t('combatTimeline.capacity',{capacity}))
    if(hit)dome(field.breach,duration,hpMode?t('combatTimeline.break',{capacity}):t('combatTimeline.breakHit',{count:field.fortitude}),
      source+' · '+attackNumber(hit.beat+1)+' · '+contactTime(hit.contact),'ctBreach')
  }
  const camera=config.camera==='cinema'&&c.type==='meteor'?row(t('combatTimeline.camera'),'film','camera'):null
  const targets=enemies.map(e=>row(npc(e.i),'focus','target',true))
  function reaction(e){
    if(e.groupWard){
      if(!e.groupWard.breaks)return t('combatTerms.dome')
      return hpMode?t('combatTimeline.domeBreakHealth',{hp:field.hp}):t('combatTimeline.domeBreakHit',{count:field.fortitude})
    }
    if(e.barrier)return t(e.barrier.breaks?'combatTimeline.shatter':'combatTerms.reactionFracture')
    return term(e.defense==='hit'?impacts[c.impact]:reactions[e.defense])
  }
  const target=e=>npc(e.target)+' · '+reaction(e)
  const shot=e=>attackNumber(e.beat+1)+(c.type==='volley'?' · '+t('combatTimeline.shot',{number:e.index+1}):'')
  const phase=(a,b,title,detail)=>{
    if(b>a)phases.push({start:a/duration,end:b/duration,title,detail})
  }
  const spell=spellTypes.has(c.type)
  const byBeat=new Map()
  for(const event of events){
    if(!byBeat.has(event.beat))byBeat.set(event.beat,[])
    byBeat.get(event.beat).push(event)
  }
  for(const beat of beats){
    const hits=byBeat.get(beat.i)
    const {start,ready,release,i}=beat
    const action=spell?t('combatTimeline.cast',{variant:variantName(c)}):c.type==='crossbow'?
      t(c.variant==='burst'?'combatTimeline.reload':'combatTimeline.fire'):human(beat.clip)
    const move=term(movements[c.motion])
    const byTarget=new Map()
    let finish=-Infinity
    for(const hit of hits){
      if(!byTarget.has(hit.target))byTarget.set(hit.target,[])
      byTarget.get(hit.target).push(hit)
      finish=Math.max(finish,hit.contact+hit.hold)
    }
    const audience=audienceSize(byTarget.size)
    const info=hits[0].blastRadius?t('combatTimeline.explosion')+' · '+audience:fromSky(c)?name+' · '+audience:
      hits.length>1?t('combatTimeline.shots',{count:hits.length})+' · '+audience:target(hits[0])
    const end=beats[i+1]?.start??duration
    if(camera){
      const {follow,landing,impact}=combatCameraCuts(beat,hits[0])
      camera(start,follow,t('combatTimeline.caster'),t('combatTimeline.pushIn'))
      camera(follow,landing,t('combatTimeline.follow'),t('combatTimeline.orbit'))
      camera(landing,impact,t('combatTimeline.landing'),t('combatTimeline.cut'))
      camera(impact,end,t('combatTimeline.impact'),t('combatTimeline.pullBack'))
    }
    const cut=blade?beat.cutStart??hits[0].contact-(hits[0].contact-ready)*.31:release
    const windup=(element?element+' · ':'')+attackName(c)
    phase(start,ready,move,attackNumber(i+1)+' · '+action)
    phase(ready,cut,t('combatTimeline.charge'),windup)
    phase(cut,finish,name,info)
    phase(finish,end,t('combatTimeline.recovery'),info)
    motion(start,ready,move,t('combatTimeline.approach')+' · '+npc(beat.main))
    motion(ready,beat.end,action,attackNumber(i+1))
    charge(ready,blade?hits[0].contact:release,windup,t('combatTimeline.charge')+' · '+shot(hits[0]))
    // The flight underlay spans the full volley. Each marker seeks to a distinct launch.
    if(hits.length>1)attack(release,finish,name,info,'band')
    for(const e of hits){
      const label=(e.secondary?t('combatTimeline.blast'):shot(e))+' · '+target(e)
      const strikeEnd=blade?beat.cutEnd??e.contact+.115:e.contact+e.hold
      const begin=blade?cut:e.launch
      const type=hits.length>1?'launch':''
      attack(begin,strikeEnd,e.secondary?t('combatTimeline.wave'):e.blastRadius?t('combatTimeline.orb'):hits.length>1?'#'+(e.index+1):name,label+' · '+contactTime(e.contact),type)
      const outcome=e.secondary?t('combatTimeline.blast'):e.defense==='evade'?t('combatTimeline.miss'):e.defense==='hit'?t('combatTerms.hit'):t('combatTimeline.intercept')
      const detail=outcome+' · '+shot(e)+' · '+target(e)
      const until=e.contact+e.hold+.69
      contact(e.contact,until,target(e),detail,'impact')
      targets[e.target](e.contact,until,'#'+(e.index+1),detail,'pin')
    }
    for(const [targetIndex,group] of byTarget){
      group.sort((a,b)=>a.contact-b.contact)
      const first=group[0],last=group.at(-1),hit=first.defense==='hit'
      const from=hit?first.contact+first.hold:Math.max(start,first.contact-.62)
      const until=Math.min(duration,last.contact+last.hold+(hit?.83:.58))
      targets[targetIndex](from,until,reaction(first),npc(targetIndex)+' · '+group.length+' × '+name,'response')
    }
  }
  for(const row of rows)mergeContacts(row,duration,name)
  return {phases,rows,duration}
}

function spaceTracks(plan,row,phases,name){
  const {config:c,duration,shots,strikes,units,entry,rate,beats,batteries,enemies}=plan
  const first=shots[0],last=shots.at(-1),breach=strikes.length>0
  const charge=t('combatTimeline.charge'),hull=t('combat.hull'),response=responseName(c)
  const shield=fieldName(units[first.target].fieldId)
  const title=actor=>classes[actor.key].name+(actor.index?' '+(actor.index+1):'')
  const description=shot=>title(units[shot.source])+' → '+title(units[shot.target])
  const phase=(start,end,title,detail)=>{
    if(end>start)phases.push({start:start/duration,end:end/duration,title,detail})
  }
  const motion=row(t('combatTimeline.motion'),'pulse','motion')
  const buildup=row(charge,'layers','charge')
  const launch=beats[0].release,arrival=t('combat.fleet_'+(c.entry==='none'?'skip':c.entry))
  const tactic=t('combat.fleet_'+c.tactic)
  const tail=breach?strikes.at(-1).contact:last.contact+.31/rate
  phase(0,entry,arrival,tactic)
  phase(entry,beats[0].ready,t('combat.fleet_formation'),tactic)
  phase(beats[0].ready,launch,charge,name)
  phase(launch,first.contact,t('combatTimeline.flight'),description(first))
  phase(first.contact,tail,breach?t('combat.fleet_overload'):response,shield)
  const ending=enemies.some(unit=>Number.isFinite(unit.destroyed))?t('combat.fleet_wreckage'):t('combatTimeline.recovery')
  phase(tail,duration,ending,breach?hull:title(units[last.target]))
  motion(0,entry,arrival)
  motion(entry,duration,tactic)
  for(const beat of beats)buildup(beat.ready,beat.release,charge,attackNumber(beat.i+1))
  const flight=row(c.returnFire?t('combat.fleet_leftFleet'):t('combatTimeline.flight'),'wind','attack')
  const counter=c.returnFire?row(t('combat.fleet_rightFleet'),'wind','attack'):null
  const hit=row(t('combatTimeline.impact'),'focus','contact')
  const field=row(t('combat.shield'),'layers','dome')
  const targets=enemies.map(actor=>row((actor.left?'◀ ':'▶ ')+title(actor),'pulse','target',true))
  field(entry,first.contact,shield,response)
  field(first.contact,duration,response,shield,breach?'ctBreach':'response')
  for(const shot of shots){
    const number=t('combatTimeline.shot',{number:shot.index+1})
    const detail=description(shot)+' · '+number
    const weapon=weaponName(batteries[shot.battery].weaponId)
    const lane=units[shot.source].left?flight:counter
    lane(shot.launch,shot.contact,weapon,detail+' · '+contactTime(shot.contact),shots.length>1?'launch':'')
    hit(shot.contact,shot.contact+.58/rate,response,weapon+' · '+detail,'impact')
    if(!breach)targets[shot.target](shot.contact,shot.contact+.63/rate,response,detail,'pin')
  }
  for(const strike of strikes)targets[strike.target](strike.contact,strike.contact+.68/rate,hull,
    description(strike)+' · '+t('combat.damage')+' · '+strike.damage+' HP','pin')
  for(const unit of enemies){
    if(unit.destroyed<duration)targets[unit.id](unit.destroyed,duration,t('combat.fleet_wreckage'),title(unit),'ctBreach')
  }
}

// Slowed shots can arrive out of launch order. Merge coincident contacts
// in a single stable pass while keeping the actual ends for the tooltips.
function mergeContacts({clips},duration,name){
  clips.sort((a,b)=>a.start-b.start)
  const last={launch:null,impact:null,pin:null}
  let count=0
  for(const clip of clips){
    const type=clip.type
    if(Object.hasOwn(last,type)){
      const prior=last[type]
      if(prior?.start===clip.start){
        prior.count=(prior.count??1)+1
        prior.end=Math.max(prior.end,clip.end)
        prior.detail+=' / '+clip.detail
        prior.title=(type==='launch'?name:t('combatTimeline.impact'))+' · '+audienceSize(prior.count)
        continue
      }
      if(prior)prior.right=Math.min(prior.end,clip.start)
      last[type]=clip
    }
    clips[count++]=clip
  }
  clips.length=count
  for(const clip of Object.values(last))if(clip)clip.right=Math.min(clip.end,duration)
}

export function mountCombatTracks(root,plan,config,esc,seek){
  const tracks=buildCombatTracks(plan,config)
  const {rows,duration}=tracks
  const labels=root.querySelector('.labels'),roll=root.querySelector('#roll')
  const nodes=[],buttons=[],lines=[],bindings=listeners()
  const tooltip=({start,end,title,detail})=>title+' · '+seconds(start)+' – '+seconds(end)+' · '+detail
  function append(parent,cls,html){
    const el=document.createElement('div')
    el.className='ctTrack '+cls
    el.innerHTML=html
    parent.appendChild(el)
    nodes.push(el)
    return el
  }
  for(const row of rows){
    const cls='ct-'+row.tone
    const heading=append(labels,cls,icon(row.glyph)+'<span>'+esc(row.label)+'</span>')
    heading.title=row.label
    const track=append(roll,cls,row.clips.map(clip=>{
      const {start,end,right,title,type}=clip
      const tip=esc(tooltip(clip))
      const width=(right??end)-start
      const style='left:'+at(start,duration)+';width:'+at(width,duration)
      if(type==='band')return '<i class="ctBand" style="'+style+'"></i>'
      return '<button type="button" class="ctClip '+type+'" data-cue-time="'+clip.cue+'" style="'+style+
        '" title="'+tip+'" aria-label="'+tip+'"><span>'+esc(title)+'</span></button>'
    }).join('')||'<span class="ctIdle">'+esc(t('combatTimeline.idle'))+'</span>')
    track.setAttribute('role','group')
    track.setAttribute('aria-label',row.label)
    const elements=track.querySelectorAll('button')
    lines.push({heading,track,elements})
    let index=0
    for(const clip of row.clips){
      if(clip.type==='band')continue
      const el=elements[index++]
      buttons.push({el,clip,active:false})
      if(elements.length>8)el.tabIndex=index===1?0:-1
    }
    if(elements.length>8)track.setAttribute('aria-description',t('combatTimeline.selectCue'))
    bindings.on(track,'click',e=>{
      const btn=e.target.closest('[data-cue-time]')
      if(btn)seek(Number(btn.dataset.cueTime))
    })
    bindings.on(track,'keydown',e=>{
      if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return
      e.stopPropagation()
      e.preventDefault()
      const current=e.target.closest('[data-cue-time]')
      if(!current)return
      const direction=e.key==='ArrowRight'?'nextElementSibling':'previousElementSibling'
      let next=current[direction]
      while(next&&!next.hasAttribute('data-cue-time'))next=next[direction]
      if(!next)return
      if(elements.length>8){current.tabIndex=-1;next.tabIndex=0}
      next.focus()
    })
  }
  // A language switch must leave scrubbing, focus, active cues and the
  // phase array held by the timeline intact. Only update visible labels.
  const offLanguage=onLanguageChange(()=>{
    const next=buildCombatTracks(plan,config)
    tracks.phases.splice(0,tracks.phases.length,...next.phases)
    next.rows.forEach((row,i)=>{
      const {heading,track,elements}=lines[i]
      heading.title=heading.querySelector('span').textContent=row.label
      track.setAttribute('aria-label',row.label)
      if(!row.clips.length)track.querySelector('.ctIdle').textContent=t('combatTimeline.idle')
      if(elements.length>8)track.setAttribute('aria-description',t('combatTimeline.selectCue'))
      let index=0
      for(const clip of row.clips){
        if(clip.type==='band')continue
        const button=elements[index++]
        button.title=tooltip(clip)
        button.setAttribute('aria-label',button.title)
        button.querySelector('span').textContent=clip.title
      }
    })
  })
  return {phases:tracks.phases,duration,dispose(){offLanguage();bindings.dispose();for(const el of nodes)el.remove()},
    sync(time){
      for(const entry of buttons){
        const {clip,el}=entry
        const active=clip.start<=time&&time<clip.end
        if(active===entry.active)continue
        entry.active=active
        if(active)el.setAttribute('aria-current','step')
        else el.removeAttribute('aria-current')
      }
    }}
}
