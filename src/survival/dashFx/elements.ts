import * as T from 'three'
import {sat,smooth} from '../../combat/math.js'
import {dashTransfer} from '../movement.js'

const {PI,sin,cos,min,max}=Math
const ember=new T.Color('#ff400e')
const heat=new T.Color('#ffe177')
const frost=new T.Color('#2284f4')
const glint=new T.Color('#d9ffff')
const stone=new T.Color('#80563e')
const basalt=new T.Color('#392f32')

function fire(f,p,x,z,width,h,key,age,alpha,lod){
  const pulse=.79+.21*sin(age*12+key)
  const lift=h*pulse
  const tilt=.17*sin(age*6+key)+.15
  f.fog(x,lift*.48,z,width,lift,width*.94,ember,.98*alpha,2,-p.dz*tilt,0,p.dx*tilt)
  if(lod>0){
    f.fog(x,.15,z,width*1.14,lift*.52,width,p.tone,.66*alpha,2)
    for(let i=0;i<lod;i++){
      const u=(f.rand(key+17*i)+age*(.91+i*.45))%1
      const offset=width*(.23+u)*sin(key+age*2+i)
      const X=x+p.dz*offset,Z=z-p.dx*offset
      const y=lift*(.29+u*1.21)
      f.line(X,y,Z,X+p.dx*.044,y+.17*(1-u),Z+p.dz*.044,.013,heat,alpha*(1-u))
    }
  }
}

function ice(f,p,x,z,width,h,key,age,alpha,lod){
  const a=f.rand(key)*PI*2
  const turn=.32*cos(a),lean=.33*sin(a)
  const lift=h*.88*(1+.07*sin(age*10+key)+.45*max(0,sin(age*18))*(1-smooth(age/.28)))
  const w=width*.57
  f.gem(x,lift*.6,z,w,lift,w*.88,frost,alpha,turn,a,lean)
  f.gem(x,lift*.82,z,w*.63,lift*.91,w*.57,p.tone,.84*alpha,turn,a,lean)
  if(!lod)return
  f.fog(x,.17,z,width,.46,width,p.tone,.49*alpha,1)
  const shine=.22+.78*Math.max(0,cos(age*6+key))**4
  f.line(x,.04,z,x+p.dx*w,.16+lift*1.28,z+p.dz*w,.012,glint,shine*alpha)
  if(lod>1){
    const u=(f.rand(key+51)+age*.82)%1
    const size=.059*sin(PI*u)
    f.gem(x+width*cos(age*2+key),.25+u*h,z+width*sin(age*2+key),size,size*1.9,size,
      glint,alpha,age*2,a,key)
  }
}

function earth(f,p,x,z,width,h,key,age,alpha,lod){
  const yaw=f.rand(key)*PI*2
  const rise=sin(PI*sat(age*2.9))
  const lift=h*(.41+.36*rise)
  const tilt=sin(yaw)*.41+.24*rise
  f.gem(x,lift*.61,z,width*.72,lift,width*.65,stone,alpha,tilt,yaw,.24*cos(yaw),'rock')
  if(!lod)return
  f.fog(x,.1,z,width*1.35,.49+.43*rise,width*1.24,p.tone,(.18+.45*rise)*alpha,1)
  for(let i=0;i<lod;i++){
    const u=min(.61,age*(.8+f.rand(key+i)*.4))
    const y=max(.06,.14+u*(2.71-4.9*u))
    const a=yaw+PI*i
    const w=width*(.13+.14*f.rand(key+i+83))
    const side=width*(.46+u)*sin(a)
    f.gem(x+p.dz*side,y,z-p.dx*side,w,w*1.38,w,basalt,alpha,u*9,a,u*6,'rock')
  }
}

const effects={fire,ice,earth}

function fissure(f,p,x,z,side,key,alpha){
  const drift=(f.rand(key+7)-.5)*p.radius
  const offset=p.dz*side,depth=-p.dx*side
  const X=x+offset*.55+p.dx*drift,Z=z+depth*.55+p.dz*drift
  f.line(x,.04,z,X,.038,Z,.014,p.tone,.5*alpha)
  f.line(X,.038,Z,x+offset,.035,z+depth,.009,p.tone,.37*alpha)
  if(f.rand(key)>.4){
    f.line(X,.038,Z,X+offset*.31+p.dx*drift,.036,Z+depth*.31+p.dz*drift,.006,p.tone,.26*alpha)
  }
}

// Each wake uses at most 32 volume cells and 48 solid instances. With
// six overlapping dashes this leaves space for the transient entry bursts.
export function paintTrail(f,p,dash,lod,floor){
  const paint=effects[dash.element]
  if(!paint||!p.progress)return
  const fade=1-smooth((dash.age/dash.life-.74)/.26)
  const transfer=dashTransfer(dash.level)
  floor.put(dash,dash.age-transfer*dash.duration,fade,p.progress)
  const n=min(8+4*lod,max(3,Math.ceil(p.length/(p.radius*.42))))
  const stride=p.length/n
  const w=min(p.radius*.78,max(p.radius*.48,stride*.84))
  let prevX=p.ax,prevZ=p.az,connected=true,segment=0
  for(let i=0;i<n;i++){
    const u=(i+.5)/n
    if(u>p.progress)break
    if(dash.segments){
      while(segment<dash.segments.length&&u>dash.segments[segment].to){segment++;connected=false}
      if(!dash.segments[segment]||u<dash.segments[segment].from)continue
    }
    const key=dash.id*73+i*19
    const offset=(f.rand(key+1)-.5)*p.radius*.92
    const x=p.ax+u*p.length*p.dx+p.dz*offset
    const z=p.az+u*p.length*p.dz-p.dx*offset
    const age=dash.age-dash.duration*(transfer||1-Math.sqrt(1-u))-(transfer?u*p.length/42:0)
    if(age<0)break
    const grow=smooth(age/.13)
    const h=(.58+.57*f.rand(key+3))*min(1.37,p.radius)*grow*fade
    paint(f,p,x,z,w,h,key,age,fade,lod)
    if(connected)f.line(prevX,.045,prevZ,x,.045,z,.021,p.tone,fade*(.41+.28*grow))
    connected=true
    if(lod&&dash.element!=='fire'){
      const side=(i%2?1:-1)*p.radius*(.57+.4*f.rand(key+91))-offset
      fissure(f,p,x,z,side,key,fade*grow)
    }
    prevX=x;prevZ=z
  }
}
