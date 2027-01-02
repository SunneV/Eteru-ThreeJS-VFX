import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {instancedPlane} from '../core/geometry/instanced.js'
import {lcg} from '../core/rng.js'
import {smooth} from '../combat/plan.js'
import {receivers,followSurface,surfaceMesh} from './cutsPlane.js'
import {waveStudy,iceSurface} from './frostWave.js'

export const frostSolo=waveStudy

// Sample only the part of the old frost sheet already solid at breach.
// The facet seeds, origin, and velocities do not depend on frame order.
function iceChips(group,receiver,colors,compact){
  const {hits,field,radius}=receiver
  const stop=hits.findLastIndex(h=>h.broken)
  if(stop<1)return null
  const prior=hits[0],hit=hits[stop]
  const dt=hit.event.contact-prior.event.contact
  const patch=new T.Vector3(prior.uv.x,prior.uv.y,0)
  const limit=Math.min(.80*radius,Math.max(0,dt-.046)*4)
  if(limit===0)return null
  const next=lcg(hit.event.seed),seeds=[]
  for(let i=0;i<(compact?5:28);i++){
    const a=next()*6.283185,r=limit*Math.sqrt(next())
    const x=patch.x+Math.cos(a)*r,y=patch.y+Math.sin(a)*r
    if(Math.hypot(x,y)>.93*radius)continue
    seeds.push(x,y,next(),next())
  }
  if(!seeds.length)return null
  const geo=instancedPlane({count:seeds.length/4,attributes:{seed4:[seeds,4]}})
  const age={value:0}
  const mat=fxMaterial({
    uniforms:{age,body:{value:colors[1]},hot:{value:colors[3]},sphere:{value:field?.radius??0}},
    side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
    vertex:`
      attribute vec4 seed4;
      uniform float age,sphere;
      varying vec2 q;
      varying float alive,turn;
      void main(){
        float t=age,theta=seed4.z*6.28;
        q=position.xy;
        vec3 p=vec3(seed4.xy,.01);
        if(sphere>0.)p=normalize(vec3(p.xy,sphere))*sphere-vec3(0.,0.,sphere);
        p+=vec3(seed4.xy*1.65+vec2(cos(theta),1.2+sin(theta)*2.),.38+seed4.w*3.)*t;
        p.y-=4.905*t*t;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        float ang=theta+t*(2.+seed4.w*9.);
        vec2 axis=vec2(cos(ang),sin(ang));
        mv.xy+=(axis*q.x*.074+vec2(-axis.y,axis.x)*q.y*.21)*(.45+seed4.z);
        turn=cos(ang*1.72);
        alive=(1.-smoothstep(.19,.62,t))*smoothstep(-.01,.12,(modelMatrix*vec4(p,1.)).y);
        gl_Position=projectionMatrix*mv;
      }
    `,
    fragment:`
      uniform vec3 hot,body;
      varying vec2 q;
      varying float alive,turn;
      void main(){
        float cut=abs(q.x)+abs(q.y-.21*q.x);
        if(cut>1.)discard;
        float side=.23+.38*step(0.,q.x+q.y*.11)+.34*turn;
        vec3 facet=mix(body*.46,hot,clamp(side,0.,1.));
        gl_FragColor=vec4(facet+hot*step(.81,cut),alive);
      }
    `
  })
  const mesh=new T.Mesh(geo,mat)
  mesh.name='Broken rime'
  const anchor=field?prior:hit
  mesh.position.copy(anchor.point)
  mesh.quaternion.copy(anchor.rotation)
  mesh.frustumCulled=false
  mesh.renderOrder=11
  group.add(mesh)
  return t=>{
    age.value=t-hit.event.contact-hit.event.hold
    mesh.visible=age.value>=0&&age.value<.62
  }
}

function coldGuard(group,receiver,colors,compact){
  const {hits,field,radius}=receiver
  // Each plane keeps its first origin. The next hit can fracture that patch,
  // but must not teleport frost to the next target or an unrelated plate.
  const first=hits[0]
  const centre=new T.Vector2().copy(first.uv)
  const uniforms={
    t:{value:0},gain:{value:0},origin:{value:centre},reach:{value:radius},
    damage:{value:0},base:{value:colors[0]},blue:{value:colors[1]},white:{value:colors[3]}
  }
  const mesh=surfaceMesh(group,receiver,'Frost contact',uniforms,`
    uniform vec2 origin;
    uniform float t,gain,reach,damage;
    ${iceSurface(compact)}
    vec4 shade(vec2 xy){
      vec2 p=xy-origin;
      float r=length(p);
      float noiseEdge=fbm(p*8.4);
      float front=r+.16*(noiseEdge-.48)-min(t*4.4,reach*.93);
      float glaze=1.-smoothstep(-.085,.033,front);
      float edge=exp(-abs(front)*32.)*(1.-smoothstep(.32,.54,t));
      vec3 ice=crystal(p*3.1,.42+noiseEdge*.5);
      float crack=abs(sin(atan(p.y,p.x)*4.5+.14*noiseEdge*8.));
      ice*=1.-damage*(1.-smoothstep(.02,.13,crack));
      float relief=.29+.58*noiseEdge;
      return vec4(ice+white*edge*1.3,gain*min(1.,glaze*relief+edge));
    }
  `,compact)
  const chips=iceChips(group,receiver,colors,compact)
  return t=>{
    chips?.(t)
    const n=hits.findLastIndex(hit=>hit.event.contact<=t)
    mesh.visible=n>=0
    if(!mesh.visible)return
    const latest=hits[n]
    const gain=followSurface(receiver,latest,t,mesh)
    if(field){
      mesh.position.copy(first.point)
      mesh.quaternion.copy(first.rotation)
    }
    uniforms.t.value=t-first.event.contact
    uniforms.damage.value=n?Math.min(1,(t-latest.event.contact)*26):0
    uniforms.gain.value=gain*smooth((t-first.event.contact)/.038)
    mesh.visible=uniforms.gain.value>.001
  }
}

// Successive targets on a large dome can be metres apart. The wave of
// removal travels outward from the breach; each older deposit breaks when
// the moving hole reaches it. Nearby hits share a single sheet of rime.
function patches(receiver,fractureMs){
  if(!receiver.field)return [receiver]
  const {hits,field,radius}=receiver,groups=[]
  for(const hit of hits){
    if(hit.broken){
      for(const patch of groups){
        const distance=hit.point.distanceTo(patch[0].point)
        const delay=Math.max(0,distance/field.radius-.22)/3.48*(fractureMs/1000)
        patch.push({...hit,event:{...hit.event,contact:hit.event.contact+delay}})
      }
      break
    }
    const match=groups.find(g=>hit.point.distanceTo(g[0].point)<radius*.72)
    if(match)match.push(hit)
    else groups.push([hit])
  }
  return groups.map(patches=>({...receiver,hits:patches}))
}

export function frostCombat(group,plan,cast,colors){
  const updates=receivers(plan,cast).flatMap(r=>patches(r,plan.config.fractureMs))
    .map(receiver=>coldGuard(group,receiver,colors,plan.config.compact))
  return t=>{for(const update of updates)update(t)}
}
