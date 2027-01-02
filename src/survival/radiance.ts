import {sat,smooth} from '../combat/math.js'
import {ELEMENTS,WEAPONS} from './data.js'
import {dashProgress,dashTransfer} from './movement.js'
import {waveGain,waveSpan,WAVE_Y} from './beamFx/profile.js'
import {bladeRise,edgeHeight,swingBearing,swingFraction} from './swings.js'
import {ultimateWave} from './ultimateFx/timing.js'

interface Flash {
  x?:number
  z?:number
  radius?:number
  color?:import('three').Color
  gain?:number
  duration?:number
}


const ember=0xff6419,electric=0x5ca7ff,hostile=0xf82974,ice=0x4bddff,stellar=0xab5aff
const colors={orb:ember,lightning:electric,needles:0x62c8ff,bolt:ice,meteor:0xf84214}
const tint=id=>colors[id]||WEAPONS[id].accent

// Only fast transients outlive their projectile. Other light positions are
// sampled from the live geometry, once per frame before the mist composite.
export function createRadiance(){
  const flashes=Array.from({length:16},():{age:number} & Flash=>({age:1}))
  let next=0
  function flash(x,z,radius,color,gain=2.3,duration=.36){
    const l=flashes[next++%flashes.length]
    l.x=x;l.z=z;l.radius=radius;l.color=color;l.gain=gain
    l.duration=duration;l.age=0
  }
  function line(emit,a,b,radius,color,strength){
    const n=Math.min(6,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/radius*1.1))
    for(let i=0;i<n;i++){
      const v=(i+.5)/n
      emit(a.x+(b.x-a.x)*v,.71,a.z+(b.z-a.z)*v,radius,color,strength)
    }
  }
  const a:{x?:number,z?:number}={},b:{x?:number,z?:number}={}
  function ribbon(emit,r,radius,color,strength){
    a.x=r.ax;a.z=r.az;b.x=r.bx;b.z=r.bz
    line(emit,a,b,radius,color,strength)
  }
  function sync(run,dt){
    const emit=run.mist?.emitLight
    if(!emit)return
    const {x,z,cast,shieldHits,shieldFlash,shieldRadius,reap:g}=run
    if(cast){
      const k=smooth(cast.age/cast.impact)
      const wave=ultimateWave(cast)
      emit(cast.x,1.18,cast.z,cast.radius*(.22+.78*k),cast.accent,1.7*k)
      const gain=2.65*(1-smooth((cast.age-cast.impact)/.94))
      if(wave>0)for(let i=0;i<8;i++){
        const angle=i*Math.PI*.25
        emit(cast.x+Math.cos(angle)*wave,.7,cast.z+Math.sin(angle)*wave,cast.radius*.46,cast.accent,gain)
      }
    }
    const tide=run.tides?.[0]
    if(tide){
      for(let i=0;i<16;i++){
        const a=tide.angle+tide.opening+(Math.PI-tide.opening)*2*i/15
        emit(tide.x+Math.sin(a)*tide.radius,.57,tide.z+Math.cos(a)*tide.radius,
          Math.min(3.21,1.27+.16*tide.radius),i===0||i===15?0x33ffaf:0xff152f,2.52)
      }
    }
    for(const l of flashes){
      if(l.age>=1)continue
      l.age+=dt/l.duration
      emit(l.x,.62,l.z,l.radius*(.69+.41*l.age),l.color,l.gain*(1-smooth(l.age)))
    }
    for(const w of run.shrines){
      if(run.spentShrines.has(w.id))continue
      if((w.x-x)**2+(w.z-z)**2>155)continue
      emit(w.x,.54,w.z,3.8,0x24cfed,.54+(w.id===run.shrineAt?run.shrineTime*.43:0))
    }
    if(run.sanctuary)emit(x,1.1,z,1.45,0x63ffe5,.58)
    if(run.blessing){
      const b=run.blessing
      emit(b.x,.67,b.z,4.2,0x59ffec,3.8*(1-smooth(b.age)))
    }
    for(const p of run.pickups)if(p.ultima)emit(p.x,.44,p.z,1.9,0x569bff,1.25+.28*Math.sin(run.elapsed*4.8))
    if(shieldHits||shieldFlash)emit(x,.96,z,shieldRadius*1.38,0x21c8ee,.35+1.12*shieldFlash)
    if(run.hurtFlash)emit(x,.61,z,1.54,hostile,run.hurtFlash*1.6)
    if(g.active){
      const r=g.profile.range*.86
      const gain=.63+.97*Math.sin(g.progress*Math.PI)
      emit(x+Math.sin(g.bearing)*r,.88,z+Math.cos(g.bearing)*r,r*.76,0xc340ff,gain*1.72)
      emit(x,.41,z,r,0x7933ff,gain)
    }
    for(const s of run.swings){
      const k=swingFraction(s),p=s.profile,t=p.traits
      const color=t.frost_edge?ice:t.storm_arc?electric:t.vortex_draw||p.evolved?stellar:t.soul_siphon?hostile:ember
      const angle=swingBearing(s,k),d=p.range*.72
      const gain=smooth(k*3)*(1-smooth((s.age/p.swingDuration-.62)/.33))
      const y=edgeHeight(s,bladeRise(s),k,k)
      emit(x+d*Math.sin(angle),y,z+d*Math.cos(angle),1.25+p.sizeMult*1.34,color,gain*2.35)
    }
    for(const o of run.fireOrbs)emit(o.x,o.y,o.z,1.12+5*o.radius,ember,2.24)
    for(const o of run.enemyOrbs)emit(o.x,o.y,o.z,1.02+4.4*o.radius,o.reflected?ice:hostile,o.guided?2.45:1.75)
    for(const h of run.hazards){
      const u=sat(h.t/h.delay)
      const color=h.hostile?hostile:tint(h.hazardType)
      emit(h.x,.36,h.z,h.radius*1.34,color,.3+.81*u)
      if(h.height>0)emit(h.x+h.offset,h.height,h.z,h.radius,color,2.53)
    }
    for(const id in run.sigils){
      const s=run.sigils[id]
      if(s.strength>0)emit(s.x,s.y,s.z,s.radius*2.65,tint(id),s.strength*(s.release?1.52:1.04))
    }
    for(const w of run.aetherWaves){
      const tint=w.source==='slash'?ember:w.side?w.side>0?0x5bcaff:0xf564cf:stellar
      const d=w.radius*.86,half=waveSpan(w),gain=waveGain(w)
      const n=run.aetherWaves.length>6?1:2
      for(let j=-n;j<=n;j++){
        const a=w.angle+.81*half*j/n
        emit(w.x+Math.sin(a)*d,WAVE_Y,w.z+Math.cos(a)*d,.94+w.radius*(n===2?.41:.62),tint,gain*(j?.96:1.55))
      }
    }
    for(const r of run.beams)ribbon(emit,r,1.21+2.35*r.radius,r.evolved?stellar:WEAPONS.beam.accent,1.55)
    for(const d of run.dashes){
      const color=ELEMENTS[d.element]?.accent||ice
      const strength=1-sat(d.age/d.life)
      if(dashProgress(d)>=1)ribbon(emit,d,d.radius*1.9,color,strength*1.67)
      if(dashTransfer(d.level))emit(d.bx,1,d.bz,2.7,color,strength*1.45)
    }
    for(const p of run.magicArrows)emit(p.x,p.y,p.z,.8+5*p.radius,ice,1.59)
    for(const p of run.needles)emit(p.x,p.y,p.z,.87+4*p.radius,colors.needles,1.48)
    for(const b of run.pulses)if(b.age>=0)emit(b.x,.23,b.z,b.radius+.82,b.tone,2.1)
    for(const b of run.furrows)emit(b.x,.54,b.z,1+b.radius*1.78,ice,1.58*(1-sat(b.cooling/.38)))
    for(const s of run.shades)emit(s.x,.71,s.z,1.37,s.detonated?0xf9a8ff:0x6844ff,s.retire===Infinity?.78:1.52)
    for(const c of run.crowns)emit(c.x,1.24,c.z,c.marching?1.91:c.p.radius+.42,0xba52ff,c.age>=c.end?2.54:1.63)
    for(const s of run.wardBlades)emit(s.x,s.y,s.z,1.32,0xffdb91,1.64)
    for(const s of run.lunar)emit(s.x,s.y,s.z,.83+4*s.radius,tint(s.id),1.37)
    for(const s of run.amber)emit(s.x,s.y,s.z,.74+s.radius,tint('amber'),s.settled?.48:1.55)
    for(const p of run.orbit){
      emit(p.x,.88,p.z,p.size*1.98,p.inner?stellar:ice,1.18)
    }
    for(const c of run.chests){
      if(c.flash>0)emit(c.x,.62,c.z,c.radius*2.2,ice,c.flash*9)
    }
  }
  return {
    sync,flash,reset(){for(const l of flashes)l.age=1},
    blast(x,z,r,electricHit){flash(x,z,r*1.53,electricHit?electric:ember,2.7,.56)},
    orb(x,z,r,enemy){flash(x,z,1+r*1.1,enemy?hostile:ember,2.8,.47)},
    bolt(x,z,ax,az){
      flash(x,z,2.36,electric,2.51,.22)
      if(ax!=null)flash((ax+x)*.5,(az+z)*.5,2.14,electric,1.66,.25)
    }
  }
}
