import {gateContact} from '../../engine/events/flames.js'
import {mulberry32} from '../../core/rng.js'
import {createRelief} from './sandRelief.js'
import {castSand} from './sandFall.js'

const {sin,cos,abs,PI,max,min,exp}=Math
const count=7,span=5,launch=.19
const base=.065
const source=[-3.23,4.36,.52],strike=[.46,.21,.65]
const flash=(age,fall)=>age<0?0:exp(-age*fall)

// One score for the moving endpoint, the lifted blocks and the grains they shed.
// Landing positions do not depend on frame order or the particle budget.
function layout(ctx){
  const next=mulberry32(ctx.r.seed??ctx.r.id)
  const {height=1,width=1,spin=0}=ctx.engraving||{}
  const stairs=Array.from({length:count},(_,i)=>{
    const x=source[0]+.49*i,z=-.84+.15*i,y=3.19-.441*i
    const radius=.89+.041*i
    return {x,z,y,radius,key:next(),hit:launch+(gateContact-launch)*(i+1)/(count+1),
      nose:[x+.18,y,z+radius*.993]}
  })
  const ribs=Array.from({length:2*span+1},(_,i)=>{
    const j=i-span,f=j/span,tall=j%2===0
    const key=next(),w=width*.77
    const peak=(4.78-2.67*abs(f)-(tall?0:.39)+.32*(key-.5))*height
    const yaw=.59*f+spin*.54
    const x=strike[0]+j*w,z=strike[2]-.42+1.14*f*f+.54*spin*j*w
    const hit=gateContact+abs(f)*.092+.01*f
    return {x,z,peak,yaw,key,w,hit,f,tall,release:.762+.066*(1.-abs(f))}
  })
  return {ribs,stairs,strike}
}

export function bindSandStair(ctx,draw){
  const {frame,add,between,u,portal,arc,rayBeam,flare,line,path,down,detail}=ctx
  const scene=layout(ctx),{ribs,stairs}=scene
  const relief=createRelief(draw,ribs.length+stairs.length)
  function crest(rib,h){
    const elapsed=h-rib.hit
    const lift=u(elapsed,0,.094)*(1-u(h,rib.release,rib.release+.139))
    const recoil=.067*sin(97*(elapsed-.091))*flash(elapsed-.091,22)
    return rib.peak*lift*(1.+recoil)
  }
  castSand(ctx,draw,scene,crest)
  const cap=Array.from(ribs,({x,z})=>[x,base,z])
  const stops=[source,...stairs.map(s=>s.nose),strike]
  // Trace the upper lip of a tread, then drop to the following tread.
  function rake(h){
    const p=max(0,min(1,(h-launch)/(gateContact-launch)))*(count+1)
    const i=min(count,Math.floor(p)),v=p-i
    const a=stops[i],b=stops[i+1]
    const q=between(a,b,u(v,0,1))
    q[1]=a[1]+(b[1]-a[1])*u(v,i?.39:0,1)
    return q
  }
  return function shrine(g){
    const {h,t}=frame
    const sun=g*(1-u(h,.544,.75))
    const heat=u(h,.135,.252)*(1.-u(h,.569,.725))
    const collapse=u(h,.49,.59)
    if(sun>.001){
      portal(source,.89*sun,.89*sun,{type:0,spin:.18*t})
      arc(source,1.05*sun,-t*.77,PI*1.62,.041,{fade:.62})
      arc(source,1.13*sun,t,PI*1.45,.026,{fade:.44})
      for(let j=0;j<12;j++){
        const a=j*PI/6+t*.36
        const point=r=>add(source,cos(a)*r*sun,sin(a)*r*sun)
        line(point(1.02),point(j%3?1.13:1.26),.037,.93*sun)
      }
    }
    for(let i=0;i<stairs.length;i++){
      const s=stairs[i],age=h-s.hit
      const lift=u(h,.013+i*.024,.137+i*.024)
      const sink=u(h,.50+i*.014,.626+i*.009)
      const size=lift*(1-sink)
      const charge=flash(age,29)+.48*flash(h-.09-i*.024,25)
      const top=(s.y-base)*size
      relief.block(i,s.x,base,s.z,0,.483,top,2*s.radius,0,charge,s.key,min(1,size*3),0)
      const at=add(s.nose,0,top+base-s.y+.026)
      if(size>.03){
        line(add(at,-.42,0,-1.945*s.radius),add(at,.04,0,-1.945*s.radius),.064*size,.84)
        line(add(at,.049,0,-1.945*s.radius),add(at,.049,0,.004*s.radius),.059*size,.86+charge)
        flare(at,charge*.63,charge*1.32)
      }
    }
    const age=h-gateContact
    for(let i=0;i<ribs.length;i++){
      const rib=ribs[i],{x,z,yaw,hit,f,w,tall,key,release}=rib
      const elapsed=h-hit,top=crest(rib,h)
      const power=flash(elapsed,14)+.46*flash(elapsed-.094,16)+.68*flash(h-release,27)
      const display=min(1,top*4/rib.peak)
      relief.block(i+count,x,base,z,yaw,w*1.07,top,tall?.86:.64,1,power,key,display,+tall)
      const p=cap[i]
      p[1]=base+top
      if(display<.02)continue
      const front=(side,y)=>add(p,cos(yaw)*w*side-sin(yaw)*.47,-top*y,sin(yaw)*w*side+cos(yaw)*.47)
      line(front(-.41,.17),front(.41,.17),.058*display,.83+power*.4)
      flare(p,(.21+.53*power)*display,.54+power*.62)
      if(tall){
        const half=front(0,.39)
        flare(half,.27*display,.77)
        for(const side of [-1,1]){
          line(front(side*.41,.18),front(side*.49,.97),.051*display,.53+power*.34)
        }
      }
      if(detail&&power>.03)arc(add(p,0,-top+.08),w*(1.3+power),t+f,4.2,.047,{tilt:down,fade:.8,bright:power})
    }
    relief.upload()
    const focus=rake(h)
    if(age>=0){
      const lift=u(age,0,.095),c=cap[span]
      focus[1]=strike[1]+(c[1]-.14)*lift
      focus[2]+=lift*.068
    }
    if(heat>.001){
      flare(source,.96*heat,1.1)
      rayBeam(source,focus,.223*heat)
      flare(focus,.79*heat+.86*flash(age,21),1.27)
      if(collapse<1&&h>launch){
        path(23,.083,.92*(1-collapse),v=>rake(h-(1-v)*.061),.85)
      }
    }
    if(age>=0){
      const blast=flash(age,20)
      flare(strike,1.96*blast,1.65)
      const head=min(1,age/.107)
      for(const sign of [-1,1]){
        const v=span+span*sign*head
        const low=min(cap.length-2,Math.floor(v))
        const lead=between(cap[low],cap[low+1],v-low)
        flare(add(lead,0,.03,.19),.78*(1.-u(age,.09,.16)),.94)
      }
    }
    return [source,strike]
  }
}
