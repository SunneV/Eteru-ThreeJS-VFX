import {lcg} from '../../core/rng.js'
import {fxMaterial} from '../../core/material.js'
import * as T from 'three'
import {instancedPlane} from '../../core/geometry/instanced.js'
import {prismGeometry} from './prismGeometry.js'
import * as layers from './prismShaders.js'

function grid(count,segX=1,segY=1){
  const layer=Float32Array.from({length:count},(_,i)=>i)
  return instancedPlane({count,segX,segY,attributes:{layer:[layer,1]}})
}

// A cut jewel with a rotating gold setting. The two sides of the fan
// retain their own departure times, independent of the playback direction.
export function royalPrism(group,r){
  const {sin:S,cos:C,PI:pi}=Math,tau=2*pi
  const lod=T.MathUtils.clamp(r.lod|0,0,3),detail=lod<2
  const mode={natural:1,stylized:2,toon:3}[r.style]||0
  const U=value=>({value}),[ink,amethyst,honey]=r.colors.map(c=>new T.Color(c))
  const uniforms={ink:U(ink),amethyst:U(amethyst),honey:U(honey),
    t:U(0),life:U(0),h:U(2.45),lock:U(0),power:U(0),flare:U(0),openFan:U(0),burst:U(0),
    styleId:U(mode),lod:U(lod),wind:U(new T.Vector2()),noiseLevel:U(r.turbulence??1)}
  function draw(geometry,{name,vertex,fragment,order,solid}){
    const material=fxMaterial({uniforms,side:T.DoubleSide,transparent:true,forceSinglePass:true,
      depthWrite:solid,blending:solid?T.NormalBlending:T.AdditiveBlending,chunks:['sat','hash21_a'],
      vertex,fragment})
    const mesh=new T.Mesh(geometry,material)
    mesh.name='Royal prism / '+name;mesh.renderOrder=order;mesh.frustumCulled=false;group.add(mesh)
    return mesh
  }
  const jewel=prismGeometry(lod,detail)
  const main=draw(jewel,layers.crystal)
  draw(grid(6,[40,34,26,18][lod],detail?16:8),layers.blades)
  draw(grid(18,[44,36,22,18][lod]),layers.sheets)
  // Incoming pulse, its corkscrew filaments and a pair of dispersed spectra
  // on the exit side of the crown.
  draw(grid(13,detail?52:24),layers.beam)
  draw(grid(6),layers.aperture)
  draw(new T.PlaneGeometry(2,2),layers.focus)
  const amount=Math.max(54,Math.round((r.density??1)*[1250,919,566,324][lod]))
  const dust=grid(amount)
  const rng=lcg(r.seed??2733)
  dust.setAttribute('particle',new T.InstancedBufferAttribute(Float32Array.from({length:4*amount},rng),4))
  draw(dust,layers.dust)
  const smooth=T.MathUtils.smoothstep
  const ground=[0,.12,0],bursts=[[1.26,1.37],[3.9,2.33]]
  return (time,wx=0,wz=0,kit)=>{
    const t=time*5.2/(r.duration||5.2)
    const phase=(a,b)=>smooth(t,a,b)
    const g=phase(.02,.84),tail=phase(4.21,5.13),contact=phase(1.16,1.42),power=contact*(1.-phase(3.88,4.52))
    const h=1.16+1.24*g+.109*S(t*2.24)+.19*contact-.66*tail
    const flash=(x,d)=>Math.exp(-((t-x)**2)/(d*d))
    const size=.13+.87*g-.76*tail+.072*flash(1.37,.19)
    uniforms.wind.value.set(wx,wz);uniforms.life.value=phase(.01,.4)*(1-phase(4.38,5.19))
    uniforms.t.value=t;uniforms.h.value=h;uniforms.lock.value=phase(.81,1.72);uniforms.power.value=power
    uniforms.openFan.value=phase(1.69,2.4);uniforms.burst.value=phase(3.88,4.98)
    uniforms.flare.value=flash(1.26,.15)+.37*flash(1.72,.1)+.67*flash(3.9,.18)
    // The light expelled by the prism follows the bevels into the fan.
    const {arc,hor,flare,ribbon,seed}=kit
    const air=phase(.63,1.26)*(1-phase(1.98,2.77))
    const after=phase(3.9,4.76),source=[0,h,0]
    const rise=.107*air,spread=.19*S(after*pi)
    if(rise>.0001||spread>.0001)for(let i=0;i<6;i++){
      const a=i*tau/6+seed*.12+.51*t
      if(rise>.0001)ribbon(f=>hor(ground,(1-f)*1.36+.39,a+f*4.18,f*h),rise,3.56,t+i)
      if(spread>.0001)ribbon(f=>hor(source,.39+f*3.91*after,a+.31*f,S(f*4+i)*after*1.3),spread,2.8,t+i)
    }
    for(const [stamp,amount] of bursts){
      const f=phase(stamp,stamp+.87)
      flare(source,2.43,flash(stamp,.13))
      arc([0,.14,0],.62+amount*f,0,tau,{width:.126,brightness:S(f*pi),tilt:pi/2})
    }
    main.position.y=h
    main.rotation.set(.078*C(t*2.3),t*.72+g*1.41+phase(3.4,4.91)*1.82,.095*S(t*1.89))
    main.scale.setScalar(size)
  }
}
