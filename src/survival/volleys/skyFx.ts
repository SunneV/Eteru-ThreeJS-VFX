import {Color,Vector3} from 'three'
import {brush} from '../../packs/atlas/brush.js'
import {missilePoint} from '../../combat/flight.js'
import {sat,smooth} from '../../combat/math.js'
import {pulseFx} from './pulseFx.js'
import {crownFx} from './crownFx.js'
import {shadeFade} from './shades.js'
import {createPhantoms} from './phantom.js'
import {shadeAsh} from './nightBloom.js'
import {TAU} from '../arena.js'
import {WEAPONS} from '../data.js'

const white=new Color(0xeaffff).multiplyScalar(1.7)
const honey=new Color(0xff9918),lemon=new Color(0xffed9a)
const violet=new Color(WEAPONS.moon_crown.accent),azure=new Color(WEAPONS.moonstep.accent)
const {sin,cos,min}=Math

function seal(f,x,z,radius,angle,color,gain){
  for(let i=0;i<6;i++){
    const a=angle+i*TAU/6,b=a+.92
    f.line(x+cos(a)*radius,.064,z+sin(a)*radius,
      x+cos(b)*radius,.064,z+sin(b)*radius,.016,color,gain)
  }
}

function resin(f,s,lod){
  const {x,z,radius,p,settled}=s
  const u=settled/p.duration
  const gain=smooth(settled/.075)*(1-smooth((u-.83)/.17))
  const angle=s.index*2.39
  const h=.12+.03*sin(s.age*7)+.42*(p.evolved?u**4:0)
  seal(f,x,z,radius,angle,honey,gain*.73)
  f.fog(x,.07,z,radius*1.14,.13,radius*1.14,honey,gain*.46)
  const n=2+lod
  for(let i=0;i<n;i++){
    const a=angle+i*TAU/n,d=radius*(i===0?0:.53)
    const w=radius*(i===0?.146:.076),height=h*(i===0?1.43:1)
    f.gem(x+d*cos(a),height*.61,z+d*sin(a),w,height,w,i===0?lemon:honey,gain,.25,a,.35)
  }
}

const lilac=new Color(0xb675ff)
function apparition(f,s,lod){
  const {x,z,p,age,retire}=s
  const charge=smooth(age/Math.max(.18,s.launch))
  if(retire===Infinity||age<retire){
    const drawing=age<s.launch
    const r=p.trip||.53
    const gain=drawing?.83:.39+.1*sin(age*4)
    if(drawing)seal(f,x,z,r*.57,age,azure,gain)
    else f.ring(x,.075,z,r,.015,lilac,gain,0,0,0,age,TAU*(1-(age-s.launch)/s.life))
    f.fog(x,.6,z,.82,1.08,.82,lilac,(drawing?.73:.31)*charge)
    return
  }
  const t=sat((age-retire)/shadeFade)
  const fade=1-smooth(t)
  const r=s.detonated?p.blast*(1-(1-t)**3):.75*(1-t)
  if(s.detonated)f.ring(x,.12,z,r,.025+fade*.021,lilac,fade)
  const n=4+lod*2
  for(let i=0;i<n;i++){
    const a=TAU*i/n
    const h=(i%2?.62:1.55)*sin(t*Math.PI)
    const X=x+cos(a)*r,Z=z+sin(a)*r
    f.gem(X,h+.16,Z,.085,.24*fade,.068,i%2?lilac:azure,fade,cos(a)*t,a,sin(a)*t)
    f.line(x,.21,z,X,.17+h*.63,Z,.019,lilac,fade*.9)
  }
  f.fog(x,.63,z,.73+r,1.04+.46*fade,.73+r,lilac,fade*.74)
}

export function fallingLight(parent){
  const f=brush(parent,{seed:348,colors:[violet,azure,white],lod:2},'line crystal orb rock')
  const actors=createPhantoms(parent)
  const sample=new Vector3()
  let arrowSteps=18
  function projectile(s,stone,lod){
    const step=!stone&&s.variant==='spiral'
    const {x,y,z,age,launch,flight}=s
    const tint=stone?honey:step?azure:violet
    const energy=1-sat(Math.abs(age-launch)*6)
    const gain=smooth(age/.14)
    const r=(stone?.147*Math.sqrt(s.radius):s.radius)*(.7+.24*energy+.08*gain)
    f.gem(x,y,z,r,stone?r*2.94:r*1.76,r,tint,gain,.04,age*3.1,step?1.32:.17)
    f.gem(x,y,z,r*.56,r*1.91,r*.56,white,gain,.1,-age*4.3,.1)
    f.fog(x,y,z,3.8*r,4*r,3.8*r,tint,(.7+energy*.4)*gain)
    if(age<launch){
      if(stone)seal(f,s.end.x,s.end.z,s.radius*(.55+.45*age/launch),s.index,lemon,gain*.54)
      return
    }
    const length=min(age-launch,min(flight,step?.245:.154))
    const n=step?Math.max(3,Math.ceil(arrowSteps*length/flight)):3+2*lod
    let px=x,py=y,pz=z
    for(let i=1;i<=n;i++){
      const u=i/n
      missilePoint(s,step?'bow':'volley',age-length*u,sample)
      const width=r*(1-u*.86)
      f.line(px,py,pz,sample.x,sample.y,sample.z,width*.52,tint,1-u*.71)
      if(i<4)f.line(px,py,pz,sample.x,sample.y,sample.z,width*.21,stone?lemon:white,1-u*.84)
      px=sample.x;py=sample.y;pz=sample.z
    }
  }

  return (run,lod)=>{
    parent.visible=!!(run.shades.length||run.wardBlades.length||run.crowns.length||run.lunar.length||run.amber.length||run.afterimage||run.pulses.length)
    if(!parent.visible)return
    f.begin(.5,0,0,1,run.elapsed)
    for(const s of run.amber){
      if(s.settled)resin(f,s,lod)
      else projectile(s,true,lod)
    }
    // The spiral makes nearly two turns. Sample proportionally to the
    // exposed arc, keeping the total below the shared atlas line budget.
    arrowSteps=min(19+lod*9,Math.floor(632/Math.max(1,run.lunar.length)))
    for(const s of run.lunar)projectile(s,false,lod)
    for(const s of run.wardBlades)projectile(s,false,lod)
    for(const c of run.crowns)crownFx(f,c,lod)
    for(const s of run.shades){
      actors.place(s)
      shadeAsh(f,s,lod)
      apparition(f,s,lod)
    }
    actors.flush()
    for(const b of run.pulses)pulseFx(f,b,lod)
    if(run.afterimage){
      const u=run.afterimage.remaining/run.afterimage.cast.p.window
      f.ring(run.x,.09,run.z,1.1,.022,azure,.78,0,0,0,-.8,TAU*u)
    }
    f.end()
  }
}
