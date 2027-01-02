import * as T from 'three'
import {sat,smooth} from '../../combat/math.js'
import {DASH_LEVELS,ELEMENTS} from '../data.js'
import {fronts} from '../shockwaves.js'
import {dashProgress,dashTransfer} from '../movement.js'

const {PI,cos,sin}=Math
const levels=DASH_LEVELS.map(form=>new T.Color(form.accent))
const blocked=new T.Color('#ff5947')
const tones=Object.fromEntries(Object.values(ELEMENTS).map(e=>[e.id,new T.Color(e.accent)]))
const startTone=new T.Color(fronts.undertow.color),endTone=new T.Color(fronts.aftershock.color)
const white=new T.Color('#f2ffff')

// Coordinates along the route use metres. A positive offset is always to
// the same side of the player's path, whatever the current camera bearing.
export function setPath(p,d){
  const dx=d.bx-d.ax,dz=d.bz-d.az
  const length=Math.hypot(dx,dz)
  p.dx=dx/(length||1)
  p.dz=dz/(length||1)
  p.length=length
  p.ax=d.ax
  p.az=d.az
  p.radius=d.radius
  p.tone=d.age===undefined&&d.blocked?blocked:tones[d.element]??levels[d.level-1]
  p.progress=d.age===undefined?1:dashProgress(d)
  return length>1e-4&&d.radius>0
}

export function previewRoute(f,p,d,t){
  const {dx,dz,ax,az,radius:r,length,tone}=p
  const {bx,bz}=d
  const angle=Math.atan2(dz,dx)
  const w=Math.min(r*.42,length*.36)
  for(let side=-1;side<=1;side+=2){
    const x=dz*r*side,z=-dx*r*side
    f.line(ax+x,.055,az+z,bx+x,.055,bz+z,.012,tone,.83)
  }
  f.ring(ax,.055,az,r,.012,tone,.56,0,0,0,angle+PI/2,PI)
  f.ring(bx,.055,bz,r,.018,tone,1)
  f.ring(bx,.074,bz,r*.74,.012,white,.78,0,0,0,t*3,PI*1.45)
  f.fog(bx,.1,bz,r,.22,r,tone,.39)
  if(d.valid){
    if(d.undertow)rangeHint(f,ax,az,d.undertow.range,startTone,-t)
    if(d.aftershock)rangeHint(f,bx,bz,d.aftershock.range,endTone,t)
    if(d.collapse){
      rangeHint(f,ax,az,d.collapse.range,white,-t*.54)
      rangeHint(f,bx,bz,d.collapse.range,white,t*.54)
    }
    if(d.crossing){
      // A raised chevron remains visible above the far side of a wall.
      const h=1.86+.16*sin(t*5)
      f.line(bx,.11,bz,bx,h-.28,bz,.013,tone,.62)
      for(let s=-1;s<=1;s+=2)f.line(bx,h-.17,bz,bx+dz*s*.3,h+.16,bz-dx*s*.3,.041,white,.92)
    }
  }
  const count=Math.max(1,Math.min(11,Math.floor(length/.94)))
  for(let i=0;i<count;i++){
    const u=(i+t*1.73)%count/count
    const x=ax+dx*length*u,z=az+dz*length*u
    const power=.91*sin(u*PI)
    for(let sign=-1;sign<=1;sign+=2){
      f.line(x,.09,z,x+(dz*sign-dx)*w,.09,z-(dx*sign+dz)*w,.026,tone,power)
    }
  }
}

function rangeHint(f,x,z,r,tone,t){
  for(let i=0;i<12;i++){
    const a=i*PI/6+t*.43
    f.ring(x,.071,z,r,.015,tone,.65,0,0,0,a,.341)
  }
}

function streamers(f,p,d,phase,lod){
  const {dx,dz,ax,az,tone,radius}=p
  const shift=dashTransfer(d.level)
  const fade=1-smooth((phase-.67)/(shift?1.36:1.04))
  const head=shift?smooth((phase-.18)/.42):p.progress
  const tail=shift?smooth((phase-.51)/1.44):smooth((phase-.32)/1.3)
  const strips=1+Math.min(2,d.level)+(lod&&d.level===2?1:0)
  const segments=8+lod*7
  for(let i=0;i<strips;i++){
    let X,Y,Z
    for(let j=0;j<=segments;j++){
      const u=j/segments,k=tail+(head-tail)*u
      const a=i/strips*2*PI+k*(shift?7:2)-phase*3+.4*sin(11*k+2*i)
      const r=radius*(shift?.44:.51)*Math.sqrt(sat(sin(PI*k)))*(.74+.26*cos(a*2))
      const side=r*sin(a),h=.73+r*cos(a)
      const x=ax+dx*p.length*k+dz*side,z=az+dz*p.length*k-dx*side
      if(j)f.line(X,Y,Z,x,h,z,.006+.016*sin(u*PI),i?tone:white,.81*fade)
      X=x;Y=h;Z=z
    }
  }
}

function wake(f,p,d,phase,lod){
  const {dx,dz,ax,az,tone,radius}=p
  const jump=dashTransfer(d.level)
  const front=jump?smooth((phase-.16)/.55):p.progress
  const alpha=(1-smooth((phase-.57)/.79))*smooth(phase*5)
  if(!alpha)return
  const n=7+lod*8
  for(let i=0;i<n;i++){
    const seed=d.id*97+i
    const k=front*sat(f.rand(seed)+phase*.29)
    const offset=(f.rand(seed+49)-.5)*radius*1.52
    const h=.14+1.24*f.rand(seed+78)
    const x=ax+dx*p.length*k+dz*offset,z=az+dz*p.length*k-dx*offset
    const size=.14+f.rand(seed+177)*Math.min(p.length*.38,1.3)
    f.line(x,h,z,x-dx*size,h+.1*offset,z-dz*size,.009,i%3?tone:white,.56*alpha)
  }
  const cells=3+2*lod
  for(let i=0;i<cells;i++){
    const k=(i+.5)/cells
    const u=front*(.07+.88*k)
    const x=ax+dx*p.length*u,z=az+dz*p.length*u
    const w=radius*(.37+.24*k)
    f.fog(x,.68,z,w*1.28,w*1.58,w*1.28,tone,.27*alpha,1)
  }
}

function flash(f,p,d,exit,phase,lod){
  const x=exit?d.bx:d.ax,z=exit?d.bz:d.az
  const {tone,dx,dz}=p
  const r=Math.min(1.43,p.radius)
  const pulse=sin(phase*PI)
  const span=r*(exit?.34+smooth(phase)*1.21:1.28-smooth(phase))
  f.fog(x,.84,z,span,1.35,span,tone,.81*pulse,3)
  f.ring(x,.06,z,span,.024,tone,pulse)
  const n=7+5*lod
  for(let i=0;i<n;i++){
    const a=2*PI*i/n+.86*phase
    const lift=.12+f.rand(27*i)*1.52
    const X=x+cos(a)*span,Z=z+sin(a)*span
    const length=.32*pulse*(exit?1:-1)
    f.line(X,lift,Z,X-dx*length,lift+.22*length,Z-dz*length,.012,i%3?tone:white,pulse)
  }
}

export function dashMotion(f,p,d,lod){
  const phase=d.age/d.duration
  if(phase>2.42)return
  streamers(f,p,d,phase,lod)
  wake(f,p,d,phase,lod)
  if(dashTransfer(d.level)){
    const transfer=dashTransfer(d.level)
    const arrival=sat((phase-transfer)/1.54)
    if(phase<.97)flash(f,p,d,false,phase/.97,lod)
    if(arrival>0&&arrival<1)flash(f,p,d,true,arrival,lod)
  }else{
    const lift=sat(phase/1.82)
    const radius=p.radius*(.54+.77*lift)
    f.ring(d.ax,.051,d.az,radius,.022,p.tone,1-lift)
    if(phase<1){
      const a=Math.atan2(p.dx,p.dz)
      const x=d.ax+(d.bx-d.ax)*p.progress,z=d.az+(d.bz-d.az)*p.progress
      f.ring(x,.76,z,p.radius*.94,.022,p.tone,sin(phase*PI),PI/2,0,-a)
    }
  }
}
