// Timed contacts of the classic kinds, on the normalized local clock of the
// emitter (descriptor field `contacts`). Cadence, world rate and playback
// direction are handled by the director, not by the individual emitters.
import {chainDelay} from '../../engine/events/flames.js'
import {classicLook,contact as event} from '../../engine/events/kit.js'

// Arcane strikes, cuts and falls. Continuous beams, portals, orbiting
// globes and other static fields have no impact.
function bolt(s){
  if(s.loop||s.quietBolt)return []
  const {id,seed=id}=s,classic=classicLook(s)
  const horizontal=!!s.horizontalBolt,strong=!!s.strongBolt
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
    if(selected.length===(s.boltContacts??(duration>1?2:1)))break
  }
  return selected.sort((a,b)=>a.at-b.at)
}
// These finite casts have a separate, timed contact layer.
const laser=s=>!s.loop&&s.strikeAt!=null?[event(s.strikeAt,s.strikeType??'impact',.48,.26,.96,.16)]:[]
const orb=s=>!s.loop&&s.strikeAt!=null?[event(s.strikeAt,'blast',.62,.31,.17,.89)]:[]
const portal=s=>!s.loop&&s.strikeAt!=null?[event(s.strikeAt,'cut',.43,.22,.41,.88)]:[]
const beam=s=>!s.loop&&s.strikeAt!=null?[event(s.strikeAt,'blast',.64,.33,0,1)]:[]
function slash(s){
  if(s.loop||s.quietSlash)return []
  // wrap(t, period, .271 - stagger) sweeps the centre at t/period
  // ≈ .096. The secondary cross or sustained flurry follows it.
  const heavy=!!s.heavySlash
  const first=event(.096,'cut',heavy?.66:.39,heavy?.24:.17,s.verticalSlash?0:.89,s.verticalSlash?-1:.43)
  if(s.crossSlash)return [first,event(.26,'cut',.43,.17,.82,-.56)]
  if(s.flurrySlash)return [first,event(.424,'cut',.48,.18,-.9,.26),event(.752,'cut',.59,.23,.62,-.69)]
  return [first]
}
function meteor(s){
  if(s.loop)return []
  // phase = fract(t/period + .47 + offset). The secondary blast is
  // emitted at phase .88. Staggered formations retain their own offsets.
  if(s.ringMeteor)return [event(.326,'impact',.81,.38,.06,-1)]
  if(s.tripleMeteor)return [.174,.41,.792].map((at,i)=>event(at,'impact',s.heavyTripleMeteor?.63:.43,.24,[.32,0,-.32][i],-1))
  return [event(.41,'impact',s.heavyMeteor?1.09:.78,.41,.21,-.98)]
}
function projectile(s){
  if(s.loop)return []
  // Bouncing trajectories have minima at 1/3 and 2/3 of the flight.
  if(s.reboundPath)return [event(2/3-.47,'impact',.41,.2,.53,-.85),event(1+1/3-.47,'impact',.27,.15,-.38,-.88)]
  if(s.earlyContact)return [event(.42,s.contactType??'impact',s.heavyContact?.72:.46,.28,.92,-.39)]
  return []
}
// The nova clock begins at +.2. The outgoing pulse resets at .80 and
// the reversed wave converges just before this wrap.
const nova=s=>!s.loop&&!s.quietNova?[event(.80,'blast',s.heavyNova?1.21:.63,.37,.11,.89)]:[]
const implosion=s=>!s.loop&&s.implosionImpact?[event(.787,'impact',.75,.31,.03,-.83)]:[]
// The visible fissure opens after fract(tm/3.66 + .25) wraps at .75.
const quake=s=>s.loop?[]:[event(.803,'quake',s.heavyQuake?1.03:.78,.52,.09,-.98)]
const crack=s=>!s.loop&&!s.quietCrack?[event(.803,'quake',s.heavyCrack?.71:.38,.31,.38,-.72)]:[]

// Water. Positions live on the same normalized local clock as the shaders.
function wave(s){
  const classic=classicLook(s)
  // River beds and low-amplitude ambient currents have no breaking front.
  if(s.calmWave)return []
  const epic=!!s.epicWave
  const power=epic?1.06:(s.wavePower??.44)
  // Classic's moving sheet crosses x=0 just before mid-cycle. Cinema's
  // curve peaks at .49 and plunges at .68 at the centre of the frame.
  if(classic)return [event(.44,'wave',power,.43,.98,.18)]
  return [event(.49,'wave',power*.68,.55,-.33,.75),event(.68,epic?'impact':'splash',power,.49,.42,-.86)]
}
function splash(s){
  const classic=classicLook(s)
  if(s.slashSplash)return [event(.12,'cut',s.heavySlashSplash?.53:.3,.18,.93,.29)]
  if(!s.splashImpact)return []
  const heavy=!!s.heavySplash
  const impact=event(.09,s.blastSplash?'blast':'splash',heavy?.7:s.lightSplash?.2:.43,.32,.1,.96)
  return heavy?[impact,event(classic?.78:.836,'splash',.28,.19,.33,-.74)]:[impact]
}
// Existing one-shots have a 3.8% attack envelope in the engine.
const ripple=s=>s.rippleWave?[event(.085,'wave',s.heavyRipple?.57:.33,.31,.23,.68)]:[]
const fountain=s=>!s.loop&&s.fountainBlast?[event(.057,'blast',s.heavyFountain?.84:.43,.36,.19,.87)]:[]
const waterfall=s=>s.waterfallSplash?[event(.058,'splash',.54,.44,.2,.9)]:[]

// Fire, sparks and dust.
function burst(s){
  if(s.loop||s.quietBurst)return []
  const classic=classicLook(s)
  const peak=classic?.082:.038
  if(s.chainBurst)return [0,1,2].map(i=>event(peak+i*(classic?.15:chainDelay),'blast',[.81,.94,1.08][i],.23,i-1,.61))
  if(s.heavyBurst)return [event(peak,s.quakeBurst?'quake':'blast',s.megaBurst?1.31:1.04,.38,.16,.84)]
  return [event(peak,'impact',.46,.17,.31,.52)]
}
const sparks=s=>!s.loop&&s.steelSparks?[event(classicLook(s)?.05:.07,'impact',.24,.11,.73,.11)]:[]
const dust=s=>!s.loop&&s.landingDust?[event(.068,'impact',.19,.15,s.sideDust?.92:0,-.74)]:[]

export const classicContacts={bolt,laser,orb,portal,beam,slash,meteor,projectile,nova,implosion,quake,crack,
  wave,splash,ripple,fountain,waterfall,burst,sparks,dust}
