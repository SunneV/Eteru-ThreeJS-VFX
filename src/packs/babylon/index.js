import * as T from 'three'
import {gateContact} from '../../engine/events/flames.js'
import {framePoints} from '../../core/framePoints.js'
import {babylonCatalog} from './catalog.js'
import {bindSurfaces} from './materials.js'
import {bindCast} from './cast.js'
import {bindLaunch} from './launch.js'
import {bindSandStair} from './sandStair.js'
import {bindFinish} from './finish.js'

export function babylon(group,r){
  const {sin:S,cos:C,abs:A,PI:pi,min,max}=Math,tau=2*pi
  const k=r.variant%100,scene=r.source&&r.flight&&r.impact?r:babylonCatalog()[k]
  // Match each seal to the ward it conjures.
  const engraving=['wall','fence','prison'].includes(scene.impact)&&r.variationProfile
  const aperture=engraving?.width??1
  const spread=engraving?.scatter??1
  const mode={natural:1,stylized:2,toon:3}[r.style]||0,lod=min(3,max(0,r.lod|0))
  const detail=lod<2&&r.quality!=='eco',steps=[detail?(r.quality==='ultra'?108:84):42,62,42,27][lod],u=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
  const shrine=scene.source==='steps'&&scene.flight==='rake'&&scene.impact==='wall'
  const {draw,uni,gateGeo,streamGeo,gates,streams,gp,guv,xyz,dir,style,cap}=bindSurfaces(group,r,{mode,lod,detail,shrine})
  let t=0,h=0,n=0,m=0,wx=0,wz=0
  const {shift:add,mix:between,reset}=framePoints()
  function polar(p,radius,angle,tilt=0){
    const height=radius*S(angle)
    return add(p,radius*C(angle),height*C(tilt),height*S(tilt))
  }
  const each=(count,fn)=>{for(let i=0;i<count;i++)fn(i*tau/count,i,i/count)}
  const both=fn=>{fn(-1);fn(1)}
  const down=pi/2
  function portal(p,W,H,{type=0,spin=0,tilt=0,opacity=1}={}){
    if(n>=72||W<.002||H<.002||opacity<.005)return
    const cs=C(spin),sn=S(spin),a=C(tilt),b=S(tilt)
    for(let i=0;i<6;i++){
      const x=i===0||i>=4?-1.21:1.21,y=i<2||i===5?-1.21:1.21
      const dx=x*W,dy=y*H,z=dx*sn+dy*cs
      gp[3*n]=p[0]+dx*cs-dy*sn;gp[3*n+1]=p[1]+z*a;gp[3*n+2]=p[2]+z*b
      guv[4*n]=x;guv[4*n+1]=y;guv[4*n+2]=type;guv[4*n+3]=opacity;n++
    }
  }
  function writePair(a,p,b,f,weight,energy){
    const v=6*m,c=8*m
    xyz[v]=xyz[v+3]=p[0]
    xyz[v+1]=xyz[v+4]=p[1]
    xyz[v+2]=xyz[v+5]=p[2]
    dir[v]=dir[v+3]=b[0]-a[0]
    dir[v+1]=dir[v+4]=b[1]-a[1]
    dir[v+2]=dir[v+5]=b[2]-a[2]
    style[c]=-1;style[c+1]=-weight;style[c+4]=1;style[c+5]=weight
    style[c+2]=style[c+6]=f
    style[c+3]=style[c+7]=energy
    m++
  }
  function path(N,width,energy,fn,fade=.0){
    if(m+N+4>=cap||width<.0002||A(energy)<.005)return
    let a=fn(0),p=a
    for(let i=0;i<=N;i++){
      const b=i===N?p:fn((i+1)/N),f=i/N,w=(1.-fade+fade*4*f*(1.-f))*width
      if(!i)writePair(a,p,b,f,0,energy)
      writePair(a,p,b,f,w,energy)
      if(i===N)writePair(a,p,b,f,0,energy)
      a=p;p=b
    }
  }
  const line=(a,b,w=.045,e=.88)=>path(1,w,e,f=>f?b:a)
  const flare=(p,R,f=.87)=>path(1,R,-f,v=>add(p,0,(2*v-1)*R))
  function arc(p,R,angle=0,len=tau,w=.048,{tilt=0,bright=.92,fade=0}={}){
    const up=C(tilt),depth=S(tilt)
    path(max(6,Math.ceil(steps*A(len)/tau)),w,bright,v=>{
      const a=angle+len*v,height=R*S(a)
      return add(p,R*C(a),height*up,height*depth)
    },fade)
  }
  function rune(p,R,angle=0,tilt=0){
    const plane={tilt}
    arc(p,R,0,tau,.041,plane)
    arc(p,R*.91,0,tau,.019,plane)
    const N=detail?36:18
    each(N,(a,i)=>{
      const f=a+angle
      if(i%3===0){
        const outer=polar(p,R*1.14,f,tilt)
        line(polar(p,R*.92,f,tilt),outer,.054)
        flare(outer,.16)
        arc(p,R*1.064,f+.06,3*tau/N-.12,.022,plane)
      }else line(polar(p,R*.94,f,tilt),polar(p,R*1.039,f+.031,tilt),.023)
    })
  }
  function rayBeam(a,b,W=.36){
    line(a,b,W*1.91,.24);line(a,b,W,2.1)
    if(detail)both(s=>path(39,W*.127,.86,f=>add(between(a,b,f),s*W*(.48+.38*S(13.*f+t*4))*S(pi*f),0,W*.3*C(10*f-t)),.89))
  }
  function links(a,b,sag=.51,R=.15){
    const L=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),N=max(3,Math.floor(L/(R*1.51)))
    const at=v=>add(between(a,b,v),0,-sag*S(v*pi),.11*S(v*tau)*C(t))
    path(N,.25,.25,at)
    for(let i=0;i<N;i++){
      const d=at(i/N),e=at((i+1)/N),p=between(d,e,.5),ang=Math.atan2(e[1]-d[1],e[0]-d[0])
      const cosine=C(ang),sine=S(ang)
      path(detail?12:7,.039,.93,g=>{
        const w=S(tau*g)*R*(i%2?.42:.73),l=C(tau*g)*R*1.18
        return add(p,cosine*l-sine*w,sine*l+cosine*w,S(tau*g)*R*(i%2?.72:.24))
      })
    }
  }
  function shard(a,b,wide=.21){
    const angle=Math.atan2(b[1]-a[1],b[0]-a[0]),h=between(a,b,.36)
    line(a,b,wide*1.68,.74)
    both(i=>{
      const g=polar(h,wide*i,angle+down)
      line(a,g,.042);line(g,b,.042)
    })
  }
  const floor=[0,.092,0],up=[0,4.36,-.62],left=[-2.85,3.98,-.4],right=[2.6,.83,.5]
  const frame={t,h,wx,wz}
  const ctx={r,frame,scene,engraving,steps,detail,u,add,between,polar,each,both,down,portal,path,line,flare,
    arc,rune,rayBeam,links,shard,floor,up,left,right}
  const cast=shrine?bindSandStair(ctx,draw):bindCast(ctx)
  const launch=bindLaunch(ctx)
  const finish=bindFinish(ctx)
  const gateBuffers=Object.values(gateGeo.attributes),streamBuffers=Object.values(streamGeo.attributes)
  const hasShock=['crater','wall','lava','wave','cuts','shard','cross','prison','fence'].includes(scene.impact)
  function upload(buffers,count){
    for(const attr of buffers){
      attr.clearUpdateRanges()
      if(count>0){attr.addUpdateRange(0,count*attr.itemSize);attr.needsUpdate=true}
    }
  }
  let initialized=false
  return (time,windX=0,windZ=0)=>{
    if(initialized&&time===t&&windX===wx&&windZ===wz)return
    reset()
    t=time
    h=min(1,max(0,time/r.duration));wx=windX;wz=windZ;m=n=0
    frame.t=t;frame.h=h;frame.wx=wx;frame.wz=wz
    uni.t.value=t;uni.phase.value=h;uni.air.value.set(wx,wz)
    uni.strength.value=u(h,0,.12)*(1-u(h,.82,1))
    const b=u(h,.49,.79),g=u(h,.01,.26)*(1-.79*u(h,.67,.95))
    const [a,p]=cast(g*aperture,b)
    uni.center.value.set(...p)
    if(!shrine){
      launch(a,p,u(h,.29,gateContact),u(h,.17,.37)*(1.-u(h,.64,.82)))
      finish(p,u(h,.49,.65),u(h,.59,.9))
    }
    if(hasShock){
      // An initial compressed rim precedes the wider kick of displaced ground.
      const shock=delay=>{
        const age=(h-gateContact+.024-delay)/.245
        if(age<=0||age>=1)return
        const reach=(delay?3.5:4.7)*(1-(1-age)**3)*spread
        portal(add(p,0,.066),reach,reach,{type:5,spin:.17*t,tilt:down,opacity:u(age,0,.1)*(1-u(age,.12,.95))*(delay?.61:1)})
      }
      shock(0)
      if(scene.impact==='wall'||scene.impact==='crater')shock(.1)
    }
    gateGeo.setDrawRange(0,n);streamGeo.setDrawRange(0,max(0,m-1)*6)
    gates.visible=n>0;streams.visible=m>0
    upload(gateBuffers,n)
    upload(streamBuffers,m*2)
    initialized=true
  }
}
