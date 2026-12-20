import {seededVolume} from '../volumeNoise.js'
import {framePoints} from '../../core/framePoints.js'
import * as T from 'three'
import {impactBodies} from './impactBodies.js'
import {contactVolume} from './spatial.js'
import {cataclysmClock} from './catalog.js'
import {createBatches} from './cataclysmBatch.js'
import {collision,throne,rain,arsenal,hunger,eclipse,gates,spiral} from './cataclysmCelestial.js'
import {crown,bastion,cascade,hourglass,barrage,braid,awakening} from './cataclysmGround.js'
import {judgment,constellation,caldera,heart,apotheosis} from './cataclysmFinale.js'

// Ordinals belong to the preset format. Bind just one sequence per emitter.
const sequences=[
  collision,throne,rain,arsenal,hunger,eclipse,gates,spiral,
  crown,bastion,cascade,hourglass,barrage,braid,awakening,
  judgment,constellation,caldera,heart,apotheosis
]

// Angles for the impact fan depend only on handedness and particle index.
// The largest score asks for 42 shards at at most 1.238 times density.
const fanAngles=[-1,1].map(dir=>Array.from({length:52},(_,i)=>{
  const angle=i*2.39996+dir*.06
  return [Math.cos(angle),Math.sin(angle)]
}))
const rim=Array.from({length:13},(_,i)=>{
  const angle=2*Math.PI*i/13
  return {angle,x:Math.cos(angle),z:Math.sin(angle)}
})

// The ordinal selects one of twenty scores, then one of twelve materials.
// Each material has a different time profile, secondary motion and impact.
export function cataclysm(group,r){
  const key=r.variant??r.id-1501,sequence=Math.floor(key/12),flavor=key%12
  const {sin,cos,exp,max,min,floor,PI}=Math,tau=2*PI
  const sat=x=>max(0,min(1,x)),ease=x=>sat(x)**2*(3-2*sat(x)),out=x=>1.-(1.-sat(x))**3
  const pulse=(p,b,w)=>exp(-((p-b)**2)/(w*w))
  const cinematic=r.style==='cinematic',cut=r.style==='toon',quality=r.quality==='eco'?0:cinematic?2:1
  const lod=max(0,min(3,r.lod|0))
  const fine=quality>0&&lod<2
  const seed=(r.seed??r.id)>>>0
  const {noise:tex,random}=seededVolume(seed^0xad1bb472)
  const up=[0,1,0],front=[0,0,1],origin=[0,.036,0],none=[0,0,0]
  const {point,shift,mix,reset}=framePoints()
  const polar=(angle,radius,height,depth=1)=>point(radius*cos(angle),height,radius*sin(angle)*depth)
  const u=value=>({value})
  const params={clockX:u(0),phaseX:u(0),windX:u(new T.Vector2()),startX:u(random()*9.7),vitalX:u(1),
    darkX:u(new T.Color(r.colors[0])),midX:u(new T.Color(r.colors[1])),lightX:u(new T.Color(r.colors[2])),
    noiseX:u(tex),fluxX:u(r.turbulence??1),modeX:u(cut?0:cinematic?3:r.style==='natural'?2:1),affinityX:u(flavor)}
  const {peak,height,shards,bend}=cataclysmClock(r,random)
  const {pools,glyphs,globe,flash,beams}=createBatches(group,params,none,{
    fine,quality,lod,cut,density:r.density??1,rain:{random,peak,height}
  })
  const toy=cut,paint=r.style==='stylized',plain=r.style==='natural'
  const styleAmp=plain?.73:toy?.93:1
  const flow=(quality===2?1:.8)*(.66+.34*min(1.7,r.density??1))
  const dir=flavor%2?1:-1
  const angles=fanAngles[flavor%2?1:0]
  const widthScale=toy?1.32:paint?1.13:plain?.81:1
  const sphere=(p,radius,a=1,k=0,heat=1,s=0)=>globe.write(p,none,radius,k,heat,a,s)
  const flare=(p,radius,a=1,angle=.17)=>flash.write(p,none,radius,0,0,a,angle)
  const rays=(p,q,width,a=1,brush=0,phi=0,c=none)=>beams.write(p,q,width*widthScale,brush,1,a,phi,0,c)
  const disc=(p,normal,size,a=1,kind=0,spin=0)=>glyphs.write(p,normal,size,kind,0,a,spin)
  const glyph=(p,normal,radius,a,spin)=>disc(p,normal,radius,a*(plain?.38:1),plain?1:0,spin)
  const ground=(radius,a=1,p=origin)=>disc(p,up,radius,a,3)
  const shock=(p,age,radius=3.9,a=1,n=up)=>{
    if(age<=0||age>=1)return
    disc(p,n,radius*out(age),a*(1.-age)*1.23,1,.65*age)
  }
  function impact(p,x,rad=1,level=1){
    if(x<0||x>1)return
    const a=level*(1.-x)
    flare(p,rad*(.59+2.42*out(x*4.)),a*(.48+den(x)*1.27),.37)
    const floorP=point(p[0],.047,p[2])
    ground(rad*3.,a*.75,floorP)
    shock(floorP,x*1.1,rad*2.8,a)
    if(rad>.71){
      disc(floorP,up,rad*2.6*out(x*6.),a*.93,2,.0)
      shock(floorP,x*1.27-.23,3.7*rad,a*.73)
    }
  }
  const den=x=>exp(-6.*x)
  function burst(p,x,scale=1,count=26){
    if(x<=0||x>=1)return
    const n=max(6,floor(count*flow))
    for(let i=0;i<n;i++){
      const s=shards[i%48],angle=angles[i]
      const age=sat(x-s[1]*.047)
      const length=(1.-exp(-age*5.4))*scale*(1.3+s[0]*2.91)
      const v=angle[1]*length*(.47+.46*s[3])
      const end=shift(p,angle[0]*length,v+3.9*age*(1.-age)*s[2],length*.77*(s[1]*2.-1.))
      end[1]=max(.073,end[1])
      const start=mix(p,end,.28+.66*out(age*1.23))
      rays(start,end,(.043+s[2]*.147)*scale,(1.-age)**2*(.64+.62*s[0]),paint?4:flavor===2?3:0,i*3.8)
      if(s[2]>.77)flare(end,.17+.28*s[1],1.-age,.1)
    }
  }
  // Secondary materials alter motion, silhouettes and impact timings.
  function reaction(center,x,t){
    if(x<=0||x>=1)return
    const fade=(1.-x)**1.37
    if(flavor===3||flavor===6){
      for(let j=0;j<4;j++)shock(flavor===3?center:origin,x*1.4-j*.092,4.14+j*.31,.78,flavor===3?[cos(j),.25+j*.09,sin(j)]:up)
    }else if(flavor===5){
      const size=sin(PI*x)*1.4
      sphere(shift(origin,0,1.29,.0),size,fade,2)
      disc(center,front,3.2*(1.-x),fade,1,t)
    }else if(flavor===8){
      for(let j=0;j<3;j++)glyph(shift(center,0,j*.57,0),[.13*cos(t),1,.21*sin(t)],2.+x*1.6,fade,t*dir+j*.7)
    }else if(flavor===7){
      disc(origin,up,5.*out(x*6.),fade*1.36,2,1.58)
    }else{
      for(let i=0;i<rim.length;i++){
        const s=shards[i],{angle:a,x:dx,z:dz}=rim[i],rad=1.6+1.66*s[0]
        const base=point(rad*dx,.07,rad*dz*.63)
        const rise=(.51+1.9*s[1])*sin(PI*sat((x-s[2]*.14)*1.17))
        const end=shift(base,dx*rise*.28,rise,dz*rise*.28)
        if(flavor===1)rays(end,base,.094+s[3]*.28,fade,1,a)
        else if(flavor===2)rays(center,end,.069,fade,3,a,[.21,.97,0])
        else if(flavor===9||flavor===4)rays(shift(base,0,3.2*den(x),0),shift(end,.0,.78,.0),.38,fade,flavor===9?2:0,a)
        else if(flavor===10)rays(base,end,.164,fade,4,a,point(sin(t+a)*.81,.47,dx))
        else{
          const pos=mix(center,end,sat(x*3.))
          rays(mix(base,pos,.44),pos,.093,fade,4,a,point(.21*dz,.73,.14))
          if(flavor===0)flare(pos,.47,fade*.56)
        }
      }
    }
  }
  // Each number is one independent sequence. Tracks can run backwards,
  // freeze or scrub to arbitrary timestamps without a particle simulation.
  const bodies=sequence===0||sequence===2?impactBodies(group,r,flavor):null
  const attack=sequences[sequence]({
    flavor,ease,out,pulse,mix,shards,flare,rays,shock,impact,burst,bodies,origin,polar,dir,glyph,
    fine,shift,flow,sat,front,sphere,disc,up
  })
  const target=[0,height,0]
  const volume=contactVolume(group,r,[{point:target,at:peak,power:1,ground:height<.57}],tex,{cataclysm:true})
  let p=0,lastTime,lastX,lastZ,lastDuration
  const w=(a,b)=>ease((p-a)/.073)*(1.-ease((p-b+.083)/.083))
  return (time,wx=0,wz=0)=>{
    if(time===lastTime&&wx===lastX&&wz===lastZ&&lastDuration===r.duration)return
    reset()
    const x=sat(time/(r.duration||6.))
    p=sat(x+bend*sin(x*tau))
    const t=(time)+params.startX.value
    params.clockX.value=t
    volume(p,wx,wz)
    params.phaseX.value=p
    params.windX.value.set(wx,wz)
    params.vitalX.value=styleAmp*ease(p/.043)*(1.-ease((p-.874)/.126))
    for(const pool of pools)pool.n=0
    attack(p,t,w,peak)
    reaction(target,(p-peak)/(1.-peak),t)
    ground(3.21,w(.0,.94)*.39)
    if(plain){
      const k=ease((p-peak+.12)*7.4)
      for(let j=0;j<12;j++){
        const a=tau*j/12,b=shards[j]
        const pos=polar(a,.36+(1.46+b[1]*2.05)*k,.08+(b[0]+.43)*k,.69)
        flash.write(shift(pos,wx*.116*k,0,wz*.116*k),none,(.31+1.24*k)*(.51+b[2]),4,0,w(.03,.96)*(.16+.51*k))
      }
    }else if(toy){
      const pop=sin(PI*sat((p-peak+.05)/.21))
      for(let j=0;j<20;j++){
        const angle=j*tau/20
        const reach=pop*(3.25+shards[j][1]*1.42)
        const end=shift(target,reach*cos(angle),reach*sin(angle)*.76,shards[j][0]*.27)
        rays(mix(target,end,.29),end,.24*pop,pop,4,j)
      }
    }else if(paint){
      for(let j=0;j<8;j++){
        const a=t*.59+j*tau/8
        const start=polar(a,3.8,.24+shards[j][2]*.94,.72)
        const end=polar(a+1.63,3.44,2.52+shards[j][1],.72)
        rays(start,end,.34,w(.01+j*.031,.78+j*.018)*.61,4,j,[.92*cos(a),.13,.77*sin(a)])
      }
    }
    for(const pool of pools)pool.finish()
    lastTime=time;lastX=wx;lastZ=wz;lastDuration=r.duration
  }
}
