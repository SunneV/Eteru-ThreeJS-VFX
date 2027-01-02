import {Vector3,Vector4} from 'three'
import {stepPhase,smooth,mix} from '../../../shared/meadow/motion.js'
import {skeleton,solve} from '../armature.js'
import {contacts} from '../contact.js'
import {blade,distance} from './motion.js'
import {land,lift,push} from './score.js'

const feet=[.893,.047,-.831],stance=[.428,.581,.553]
const femora=[.396,.438,1.164],tibiae=[.436,.459,1.204]

// Midpoint of the two contacts at the end of the power stroke.
export function thrustPoint(p,sag,out){
  const x=feet[2]*p.size,z=stance[2]*p.size
  out[0]=p.direction*x
  out[1]=.5*(blade(x,z,sag)+blade(x,-z,sag))
}

export function contact(t,row){
  const reach=land+.067*(row-1),free=[push-.168,push+.011,lift][row]
  return smooth(reach-.21,reach,t)*(1-smooth(free,free+(row<2?.132:.049),t))
}

function struts(p){
  const plant=new Vector3()
  return (i,f,bones,back,bend,axis)=>{
    const row=i>>1,side=i%2?1:-1,k=5*i,hind=row===2
    const hip=bones[k],knee=bones[k+1],ankle=bones[k+2],pad=bones[k+3],toe=bones[k+4]
    const step=stepPhase(f.walk,row,side),rise=Math.sin(Math.PI*step)
    const stride=distance*((Math.floor(f.walk)+step)/p.steps-1)
    const x=(feet[row]+(hind?0:side*.059))*p.size+stride,z=stance[row]*side*p.size
    const y=blade(x,z,f.stem)+rise*(hind?.146:.173)
    const size=Math.max(.71,f.scale),grip=contact(f.t,row)
    plant.set(x-f.x,y-f.y,z-f.z).applyMatrix3(back).multiplyScalar(1/size)
    hip.set(.4-.332*row,-.089,side*(hind?.409:.183)*p.girth)
    if(hind){
      const swing=side*(.119*f.sway-.105*f.bank)
      const kick=Math.max(smooth(push+.067,lift,f.t)*f.spring,.797*Math.max(f.fanL,f.fanR))*(1-.767*f.tuck)
      toe.set(mix(-1.419-.092*f.leg,-2.513,kick)+(swing-.906)*f.tuck,
        mix(-.602-.5*f.leg,-1.167,kick)+f.tuck*(.536+swing),
        side*(.456+.106*kick+.115*f.tuck)+f.sway*.36)
    }else{
      toe.set(.367-.61*row-.328*f.leg,-.53-.081*row+.115*f.leg,side*(.316+.062*row)+.32*f.sway)
    }
    toe.lerp(plant,grip)
    if(f.scale>.71){
      axis.copy(toe).applyMatrix3(back.transpose()).multiplyScalar(f.scale)
      const z=axis.z+f.z,overhang=Math.max(0,Math.abs(z)-2.36)
      const gap=f.y+axis.y-blade(f.x+axis.x,z,f.stem)+3.47*overhang*overhang
      back.transpose()
      if(gap<0)toe.add(bend.set(0,-gap/size,0).applyMatrix3(back))
    }
    // Keep the tip on the rib while the tarsus rolls through the stride.
    const roll=rise*(1-2*step)
    ankle.copy(toe)
    ankle.x+=(hind?.183:.118*(row-1))+.036*(1-grip)+.085*roll
    ankle.y+=.112+.075*rise+.042*roll
    ankle.z-=side*.041
    if(hind){
      // The tarsus takes the last few degrees of extension. A hard
      // stop at full length makes the knee snap straight for one frame.
      const d=hip.distanceTo(ankle),soft=.145*p.spring
      const onset=(femora[row]+tibiae[row]-.164)*p.spring
      if(d>onset){
        const reach=onset+soft*(1-Math.exp((onset-d)/soft))
        ankle.lerp(hip,1-reach/d)
      }
      // Opening the coxa splays the knees while the wings roll shut.
      // After the costal edges have passed, raise the knees for walking.
      const sweep=smooth(land-.393,land-.107,f.t)*(1-smooth(land+.629,land+.996,f.t))
      const receive=smooth(land-.231,land-.124,f.t)*(1-smooth(land+.021,land+.163,f.t))
      const trail=1-smooth(land-.54,land-.1,f.t)+smooth(push+.133,lift+.091,f.t)
      const brace=smooth(push-.023,push+.12,f.t)*(1-smooth(push+.144,lift+.031,f.t))
      const flex=1-.439*sweep-.183*receive-.593*trail-.506*f.tuck
      const spread=.197+.416*sweep+.148*receive+.59*trail+.207*brace
      bend.set((ankle.y-hip.y)*flex,(hip.x-ankle.x)*flex,side*spread)
    }else bend.set(.932-1.982*row,.541,.488*side)
    const scale=hind?p.spring:1
    solve(hip,knee,ankle,bend,axis,femora[row]*scale,tibiae[row]*scale)
    pad.copy(ankle).lerp(toe,.65)
    pad.z+=side*.034
    pad.y+=.041*roll+.003*grip
  }
}

export function rig(s,sample){
  const {pose,uniforms,joints,tools,effort}=skeleton(s.own.direction)
  const reed=new Vector4(),step=struts(s.own),f:Partial<Record<'t'|'feel'|'gaze'|'tail'|'charge'|'leading'|'trailing'|'fanL'|'fanR'|'phase'|'lag'|'bank'|'drive'|'stem'|'curl'|'x'|'reach',number>>={},stamp=contacts(uniforms)
  Object.assign(s.uniforms,uniforms,{uReed:{value:reed}})
  return t=>{
    sample(t,f)
    f.t=t
    pose(f,step)
    stamp()
    joints.set(f.feel,f.gaze,f.tail,f.charge)
    tools.set(f.leading,f.trailing,f.fanL,f.fanR)
    effort.set(f.phase,f.lag,f.bank,f.drive)
    reed.set(f.stem,f.curl,f.x,f.reach)
    return f
  }
}
