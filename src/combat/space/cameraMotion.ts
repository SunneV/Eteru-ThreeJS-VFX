import {sat,smooth} from '../math.js'
import {classes} from './classes.js'

const {sin,PI}=Math
const mix=(from,to,u)=>from+(to-from)*u

// Stern and bank move behind the firing ship. The battery pass instead
// travels parallel to its gun ports. Capital ships get a slower crane rise.
const moves={
  stern:{yaw:[-.72,-1.05],pitch:[.14,.28],arc:-.06},
  bank:{yaw:[-.52,-1.01],pitch:[.54,.21],arc:.14},
  deck:{yaw:[-.98,-.69],pitch:[.16,.33],arc:.08},
  battery:{yaw:[.46,.06],pitch:[.25,.51],arc:.13},
  overhead:{yaw:[-.69,-.27],pitch:[.48,.77],arc:-.1},
  flank:{yaw:[.32,-.16],pitch:[.31,.13],arc:.12}
}

export function lensMotion(plan,shots){
  const {style,hand,opening,pitch,bank,axis,tilt,angle}=shots.course
  const {fast,finish,span}=shots
  const lastSide=plan.units[shots.last].left?-1:1
  const duration=plan.duration*plan.rate
  const move=moves[style]
  const cross=style==='battery'||style==='flank'
  const speed=1-.31*fast
  const loss=finish?.loss?classes[plan.units[finish.target].key].mass:0
  const finalYaw=(-.43+.4*angle)*lastSide
  const finalPitch=finish?.loss ? .48 : .35-.17*tilt
  return (sec,frame)=>{
    const {primary,travel,passage,deck,exit,wide}=frame
    const through=sin(PI*travel),cycle=sec/duration*PI*2
    const drift=sin(cycle)
    const sweep=mix(...move.yaw as [number,number],deck)+.22*angle
    const rise=mix(...move.pitch as [number,number],deck)+.16*tilt
    const deckYaw=mix(opening,sweep,speed)
    const impactYaw=axis+passage*(cross?.16:-.12)
    const trackYaw=mix(deckYaw,impactYaw,travel)+move.arc*through
    const impactPitch=(style==='overhead'?.5:.23)+.16*tilt+.09*passage
    const trackPitch=mix(rise,impactPitch,travel)+through*(cross?-.095:.09)
    const settle=smooth(sec/1.26)
    const arc=.11*drift+.11*(1-settle)+.12*exit
    frame.yaw=hand*(wide*(opening-arc)+primary*trackYaw)+frame.finish*finalYaw
    frame.pitch=wide*(pitch+.076*drift+.083*(1-settle)+.076*exit)+primary*trackPitch+frame.finish*finalPitch
    frame.roll=hand*(wide*drift+primary*(bank*(1-travel)-1.21*travel+.8*through))-
      frame.finish*lastSide*(finish?.loss ? .65 : 1.55)
    frame.lens=39+primary*(3.28*through-1.76*travel)+frame.finish*(finish?.loss?1:-1)
    frame.entry=1+.13*(1-settle)
    frame.dolly=1+.084*through+.075*span*through-.047*passage
    frame.rake=style==='battery'?.88:style==='deck'?.53:.36
    frame.shift=sat((sec-shots.launch+.74)/1.21)
    // Let pressure reach the lens after the flash. A heavy reactor
    // displaces the rig in one long recoil followed by a smaller rebound.
    const age=loss?sec-finish.time-.057:-1
    frame.wave=age>0?smooth(age/.177)*(1-smooth((age-.19)/1.07))*(.29+.71*sat(loss/3.1)):0
    if(frame.wave){
      const rebound=Math.cos(5.9*age)
      frame.roll+=lastSide*frame.wave*(.67+1.12*rebound)
      frame.pitch+=frame.wave*(.042+.025*rebound)
      frame.lens+=1.46*frame.wave
    }
  }
}
