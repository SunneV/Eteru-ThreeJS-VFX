import {Color} from 'three'
import {smooth} from '../../combat/math.js'
import {TAU} from '../arena.js'

const tint=new Color(),hot=new Color(),white=new Color(0xfffcdd)
const {cos,sin,PI}=Math

export function pulseFx(f,b,lod){
  const {x,z,age,radius,duration,front,inward,range}=b
  tint.set(b.tone)
  hot.copy(tint).lerp(white,.65)
  const {twin,solar:sun,loft:launch}=front
  if(age<0){
    // The thin arcs show both zones while the delayed detonation arms.
    const u=b.delay?1+age/b.delay:0
    if(u<=0)return
    for(let i=0;i<3;i++)f.ring(x,.075,z,range,.012,tint,.37+u*.36,0,0,0,u*1.6+i*TAU/3,1.94*u)
    return
  }
  const u=age/duration,fade=1-smooth((u-.61)/.39)
  const sense=inward?-1:1
  const charge=(b.rank||1)-1
  const n=6+3*lod+2*Math.min(charge,lod)
  const spin=sun?u*.34:inward?-u*1.67:u*.86
  f.ring(x,.11,z,radius,.022+.012*charge+fade*(launch?.068:.021),hot,fade)
  if(launch)f.ring(x,.21+.27*sin(PI*u),z,radius*.98,.032,tint,fade*.9)
  f.ring(x,.15,z,radius*(inward?1.12:.9),.012,tint,fade*.81)
  for(let i=0;i<n;i++){
    const a=spin+i*TAU/n
    const c=cos(a),s=sin(a)
    const h=(i%2?.28:twin?1.21:launch?.96:.67)*(1+.23*charge)*sin(PI*u)
    const inner=radius*(1-sense*(inward?.31:.19))
    const turn=inward?.36:twin?-.19:0
    const bx=x+c*radius,bz=z+s*radius
    f.line(x+cos(a+turn)*inner,.06,z+sin(a+turn)*inner,bx,h+.1,bz,.023,tint,fade)
    if(i%2===0||lod===2&&i%3===0)f.fog(bx,h*.5+.09,bz,.45,h*.57+.12,.45,tint,fade*.8)
    if(launch&&lod){
      const edge=radius*.86
      f.line(x+c*edge,.086,z+s*edge,bx,.138+h*.8,bz,.04,hot,fade*.86)
      const spin=a+1.6*u
      const w=.063*(.46+.54*fade)
      f.gem(bx,h*1.32,bz,w,w*1.4,w*.78,tint,.83*fade,spin,a,-spin,'rock')
    }
    if(b.element==='ice'||b.element==='earth'){
      f.gem(bx,h*.27,bz,.12,h*.75,.13,tint,fade,.42*s,a,-.42*c)
    }else if(!sun&&lod){
      f.line(bx,h+.1,bz,bx+.16*c,h*1.42+.12,bz+.16*s,.012,hot,fade)
    }
  }
}
