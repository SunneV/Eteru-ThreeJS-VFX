// Timed contacts of the classic kinds, on the normalized local clock of the
// emitter (descriptor field `contacts`). Cadence, world rate and playback
// direction are handled by the director, not by the individual emitters.
import {chainDelay} from '../../engine/events/flames.js'
import {classicLook,contact as event} from '../../engine/events/kit.js'

const ids=(...list)=>id=>list.includes(id)

// Arcane strikes, cuts and falls. Continuous beams, portals, orbiting
// globes and other static fields have no impact.
function bolt(s){
  if(s.loop)return []
  const {id,seed=id}=s,is=(...list)=>list.includes(id),classic=classicLook(s)
  if(is(329,533))return []
  const horizontal=is(502,503,517),strong=is(526,700,958)
  const duration=s.duration||1
  const hz=classic?7:3.85*(s.style==='natural'?.81:1)
  // Each discharge rebuilds on an integer leader frame. For the classic
  // renderer the brightest impact is selected with its own seeded hash.
  const shift=classic?0:seed*.013,flashes=[]
  for(let i=Math.ceil(shift);i<shift+duration*hz;i++){
    const at=(i-shift)/(duration*hz)
    if(at<.038||at>.85)continue
    const h=Math.sin(68.138*(i+8)+seed*.671)*31337.375
    const relative=classic?.61+.39*(h-Math.floor(h)):.82+.18*Math.cos(5.7*at*duration*(s.style==='natural'?.81:1))
    flashes.push(event(at,'impact',relative*(strong?.96:horizontal?.43:.69),strong?.31:.21,horizontal?1:.05,horizontal?.04:-1))
  }
  const selected=[]
  for(const e of flashes.sort((a,b)=>b.power-a.power)){
    if(selected.every(q=>Math.abs(q.at-e.at)*duration>.4))selected.push(e)
    if(selected.length===(id===958?3:duration>1?2:1))break
  }
  return selected.sort((a,b)=>a.at-b.at)
}
// These finite casts have a separate, timed contact layer.
const laser=s=>!s.loop&&ids(608,729)(s.id)?[event(.31,s.id===608?'splash':'impact',.48,.26,.96,.16)]:[]
const orb=s=>!s.loop&&ids(515,543)(s.id)?[event(.48,'blast',.62,.31,.17,.89)]:[]
const portal=s=>!s.loop&&s.id===685?[event(.32,'cut',.43,.22,.41,.88)]:[]
const beam=s=>!s.loop&&s.id===409?[event(.25,'blast',.64,.33,0,1)]:[]
function slash(s){
  if(s.loop)return []
  const {id}=s,is=(...list)=>list.includes(id)
  if(id===899)return []
  // wrap(t, period, .271 - stagger) sweeps the centre at t/period
  // ≈ .096. The secondary cross or sustained flurry follows it.
  const heavy=is(252,258,263,278,951,964)
  const first=event(.096,'cut',heavy?.66:.39,heavy?.24:.17,id===253?0:.89,id===253?-1:.43)
  if(is(256,267))return [first,event(.26,'cut',.43,.17,.82,-.56)]
  if(id===964)return [first,event(.424,'cut',.48,.18,-.9,.26),event(.752,'cut',.59,.23,.62,-.69)]
  return [first]
}
function meteor(s){
  if(s.loop)return []
  const {id}=s,is=(...list)=>list.includes(id)
  // phase = fract(t/period + .47 + offset). The secondary blast is
  // emitted at phase .88. Staggered formations retain their own offsets.
  if(id===443)return [event(.326,'impact',.81,.38,.06,-1)]
  if(is(652,953))return [.174,.41,.792].map((at,i)=>event(at,'impact',id===953?.63:.43,.24,[.32,0,-.32][i],-1))
  return [event(.41,'impact',is(411,463,549,717,959)?1.09:.78,.41,.21,-.98)]
}
function projectile(s){
  if(s.loop)return []
  const {id}=s,is=(...list)=>list.includes(id)
  // Bouncing trajectories have minima at 1/3 and 2/3 of the flight.
  if(is(378,392,484,686))return [event(2/3-.47,'impact',.41,.2,.53,-.85),event(1+1/3-.47,'impact',.27,.15,-.38,-.88)]
  if(is(361,380,401,403,511,530,554,582,601,774))return [event(.42,id===601?'splash':is(361,380,401,774)?'blast':'impact',is(380,554)?.72:.46,.28,.92,-.39)]
  return []
}
// The nova clock begins at +.2. The outgoing pulse resets at .80 and
// the reversed wave converges just before this wrap.
const nova=s=>!s.loop&&!ids(386,667,677,705)(s.id)?[event(.80,'blast',ids(663,952,980,1000)(s.id)?1.21:.63,.37,.11,.89)]:[]
const implosion=s=>!s.loop&&ids(333,349,437,580,675,978)(s.id)?[event(.787,'impact',.75,.31,.03,-.83)]:[]
// The visible fissure opens after fract(tm/3.66 + .25) wraps at .75.
const quake=s=>s.loop?[]:[event(.803,'quake',ids(38,41,259,556,587)(s.id)?1.03:.78,.52,.09,-.98)]
const crack=s=>!s.loop&&!ids(196,246,756)(s.id)?[event(.803,'quake',ids(100,658,960)(s.id)?.71:.38,.31,.38,-.72)]:[]

// Water. Positions live on the same normalized local clock as the shaders.
function wave(s){
  const {id}=s,classic=classicLook(s)
  // River beds and low-amplitude ambient currents have no breaking front.
  if([39,159,161,181,185,191,192,414,691,745,725].includes(id))return []
  const epic=[475,476,560,596,603,957,963].includes(id)
  const power=epic?1.06:id===163?.19:id===165?.56:.44
  // Classic's moving sheet crosses x=0 just before mid-cycle. Cinema's
  // curve peaks at .49 and plunges at .68 at the centre of the frame.
  if(classic)return [event(.44,'wave',power,.43,.98,.18)]
  return [event(.49,'wave',power*.68,.55,-.33,.75),event(.68,epic?'impact':'splash',power,.49,.42,-.86)]
}
function splash(s){
  const {id}=s,classic=classicLook(s)
  if([301,302,303,309,310,323].includes(id))return [event(.12,'cut',id===302?.53:.3,.18,.93,.29)]
  if(![44,154,162,340,384,430,606].includes(id))return []
  const heavy=id===606||id===162
  const impact=event(.09,id===606?'blast':'splash',heavy?.7:id===154?.2:.43,.32,.1,.96)
  return heavy?[impact,event(classic?.78:.836,'splash',.28,.19,.33,-.74)]:[impact]
}
// Existing one-shots have a 3.8% attack envelope in the engine.
const ripple=s=>[350,516,541,546,780,966].includes(s.id)?[event(.085,'wave',s.id===966?.57:.33,.31,.23,.68)]:[]
const fountain=s=>!s.loop&&[195,342,413,956].includes(s.id)?[event(.057,'blast',s.id===956?.84:.43,.36,.19,.87)]:[]
const waterfall=s=>s.id===179?[event(.058,'splash',.54,.44,.2,.9)]:[]

// Fire, sparks and dust.
const heavy=new Set([49,217,221,377,381,382,402,416,418,506,617,653,797,854,884,968])
const quietBursts=new Set([305,330,337,488,629,646,696,707,730,736,743,755,826,875,879,950,983,996])
const steel=new Set([299,311,314,316,339,344,523])
function burst(s){
  if(s.loop)return []
  const id=s.id,classic=classicLook(s)
  if(quietBursts.has(id))return []
  const peak=classic?.082:.038
  if(id===418)return [0,1,2].map(i=>event(peak+i*(classic?.15:chainDelay),'blast',[.81,.94,1.08][i],.23,i-1,.61))
  if(heavy.has(id))return [event(peak,id===49?'quake':'blast',id===377?1.31:1.04,.38,.16,.84)]
  return [event(peak,'impact',.46,.17,.31,.52)]
}
const sparks=s=>!s.loop&&steel.has(s.id)?[event(classicLook(s)?.05:.07,'impact',.24,.11,.73,.11)]:[]
const dust=s=>!s.loop&&[27,34,47].includes(s.id)?[event(.068,'impact',.19,.15,s.id===34?.92:0,-.74)]:[]

export const classicContacts={bolt,laser,orb,portal,beam,slash,meteor,projectile,nova,implosion,quake,crack,
  wave,splash,ripple,fountain,waterfall,burst,sparks,dust}
