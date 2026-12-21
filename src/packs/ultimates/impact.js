import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {createAngelDebris} from '../../combat/angelImpactDust.js'
import {sat,smooth} from '../../combat/math.js'
import {seal} from '../../combat/surfaces.js'
import {ULTIMATE_WAVE_TIME} from './timing.js'

const up=new T.Vector3(0,1,0)
const center=new T.Vector3(0,.039,0)

// The hot edge sits on the damage front. Turbulence only distorts its wake.
function waveMesh(parent,u){
  const mat=fxMaterial({
    uniforms:u,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    fragmentChunks:['hash21_a','noise2d','ridge'],
    vertex:`
      varying vec2 xz;
      void main(){
        xz=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragment:`
      varying vec2 xz;
      uniform float phase,glow;
      uniform vec3 amber,gold,hot;
      void main(){
        float r=length(xz),d=1.-r;
        vec2 dir=xz/r;
        float detail=noise(dir*49.+phase*6.)-.5;
        float ripple=noise(dir*14.-phase*4.)+.39*detail;
        float crest=ridge(d,85.)+.54*ridge(d-.023,190.);
        float foam=ridge(d-.07-.055*ripple,31.)*(.46+.47*detail);
        float heat=exp(-abs(d)*10.)*smoothstep(.0,.56,ripple);
        float taper=smoothstep(.71,.81,r)*(1.-smoothstep(1.,1.05,r));
        gl_FragColor=vec4((hot*crest+gold*foam+amber*heat)*glow,taper);
      }`
  })
  const geometry=new T.RingGeometry(.71,1.05,144).rotateX(-Math.PI/2)
  const mesh=new T.Mesh(geometry,mat)
  mesh.name='Ultimate pressure crest'
  mesh.position.y=.083
  mesh.renderOrder=5
  parent.add(mesh)
  return mesh
}

function chargeAndEject(emit,extent,density){
  const p=new T.Vector3(),v=new T.Vector3()
  return function sample(cast,lod,power,colors){
    const t=cast.age-cast.impact
    const gathering=t<0
    const count=Math.floor((64+lod*78)*(1+.45*power)*density)
    const spin=cast.seed*.17
    const swirl=cast.turbulence??1
    for(let i=0;i<count;i++){
      const jitter=(i*.414214)%1
      const u=gathering?sat((cast.age/cast.impact-jitter*.48)/.54):sat((t-.05*jitter)/(.56+.87*jitter))
      if(u<=0||u>=1)continue
      const arc=gathering?u*(2+jitter)*swirl:(swirl-1)*u*(jitter-.5)*3
      const a=i*2.39996+spin+arc
      const dx=Math.cos(a),dz=Math.sin(a)
      const g=1-u
      const r=extent*(gathering?.039+g*g*(.63+.32*jitter):(.35+.68*((i*.7531)%1))*(1-g*g))
      const lift=.12+((i*.429)%1)**4
      p.set(dx*r,.1+lift*u*(gathering?1.26:9.75*g),dz*r)
      if(gathering)v.set(-dx-dz*swirl,.18,-dz+dx*swirl)
      else v.set(dx,lift*(1-2*u),dz)
      const fade=Math.sin(Math.PI*u)**.58
      const w=(.013+.016*jitter)*fade
      emit(p,v,w,(gathering?.28:.58)*g+.035,colors[i%6===0?4:i%3?2:3],fade*(1.6+power))
    }
    if(t<0||t>.28)return
    const flash=Math.exp(-14*t)
    p.set(0,.46,0)
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8
      v.set(Math.cos(a),Math.sin(a),0)
      emit(p,v,.14*flash,(i%4?.64:3.64)*flash,colors[3],2.1*flash)
    }
  }
}

export function impactField(root,emit,extent,density){
  const colors=Array.from({length:4},()=>new T.Color())
  const u={phase:{value:0},glow:{value:0},reach:{value:extent},front:{value:0},
    amber:{value:colors[1]},gold:{value:colors[2]},hot:{value:colors[3]}}
  const debrisRoot=new T.Group()
  root.add(debrisRoot)
  const debris=createAngelDebris(debrisRoot,u,true)
  // Lift only the soft billboards. The fissures stay on the floor plane.
  debrisRoot.getObjectByName('Expanding dust bank')?.translateY(.37)
  const crest=waveMesh(root,u)
  const circle=seal(root,colors)
  const spray=chargeAndEject(emit,extent,density)
  return (cast,lod,power,tones,front)=>{
    for(let i=0;i<colors.length;i++)colors[i].copy(tones[i])
    const t=cast.age-cast.impact
    const duration=cast.duration-cast.impact
    const phase=sat(t/duration)
    const wind=smooth(cast.age/cast.impact)
    const inward=1-smooth(1+t/.31)
    circle(center,up,extent*(.1+.52*wind)*inward,.87*smooth(wind*4)*inward,wind*2.7)
    u.phase.value=phase
    u.front.value=front
    u.glow.value=(1.19+.57*power)*(1-smooth((t-ULTIMATE_WAVE_TIME)/.3))
    crest.visible=front>0&&u.glow.value>.001
    crest.scale.setScalar(extent*front)
    debrisRoot.visible=t>0&&lod>0
    if(debrisRoot.visible)debris(phase,extent,duration,lod===2?1:.5)
    spray(cast,lod,power,tones)
  }
}
