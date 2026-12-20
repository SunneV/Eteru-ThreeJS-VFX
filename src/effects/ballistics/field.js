import {fieldMaterial} from './fieldMaterial.js'
import {impulseChart} from './compression.js'
import {armature} from './armature.js'
import * as T from 'three'
import {fieldTypes} from './catalog.js'
import {surfacePoint,surfaceRadius,shotPlan,LIMIT} from './plan.js'
import {fxMaterial} from '../../core/material.js'
import {instancedFromOwned} from '../../core/geometry/index.js'

// The face and the endpoint solver deliberately use the same local chart.
// Each fragment integrates the contacts visible at this time. No mutable HP
// texture has to be replayed after a timeline jump or a change of LOD.
export function makeField(group,s,chart=impulseChart(s,shotPlan(s))){
  const steps=[64,48,32,20][s.lod]||48,R=surfaceRadius
  const square=['glass','frost'].includes(s.target),type=fieldTypes.indexOf(s.target)
  const geometry=new T.PlaneGeometry(2*R,2*R,steps,steps)
  const pos=geometry.attributes.position,sample=[0,0,0]
  for(let i=0;i<pos.count;i++){
    surfacePoint(pos.getX(i),pos.getY(i),s.target,sample)
    pos.setXYZ(i,sample[0],sample[1],sample[2])
  }
  geometry.computeVertexNormals()
  const shots=shotPlan(s).filter(a=>!a.passes)
  const impacts=Array.from({length:LIMIT},(_,i)=>{
    const a=shots[i]
    return a?new T.Vector4(...a.uv,a.hit,i+(chart[a.i].breach?64:0)):new T.Vector4(0,0,1e4,0)
  })
  const tone=['#5dd4ff','#5dd4ff','#9a8aff','#ffd177','#95efed','#ca87ff'][type]
  const u=value=>({value})
  const uniforms={tick:u(0),flare:u(0),base:u(shots[0].base),contacts:u(impacts),amount:u(shots.length),power:u(s.damagePerHit??.39),repair:u(s.healing??0),
    reach:u(s.woundRadius??.68),tint:u(new T.Color(tone)),wound:u(new T.Color(s.colors[1])),white:u(new T.Color(s.colors[2]))}
  const simple=s.lod>1||s.quality==='eco'
  if(!simple)armature(group,uniforms,square,type)
  const mat=fieldMaterial(uniforms,s,{square,type,simple})
  const wall=new T.Mesh(geometry,mat)
  wall.userData.pickShield=true
  wall.name='Localized impact surface';wall.renderOrder=2;group.add(wall)
  // Tangential chips fly back toward the emitter rather than through the shield.
  const n=simple?9:Math.round(22*minDensity(s.density)),count=shots.length*n
  const ids=new Float32Array(count),data=new Float32Array(4*count),size=new Float32Array(count)
  let index=0
  for(const p of shots){
    const hit=chart[p.i],mass=(hit.breach?2.36:1.04)+.24*hit.gain
    for(let k=0;k<n;k++,index++){
      ids[index]=k+31.7*p.i
      data.set(p.end,index*4)
      data[index*4+3]=p.hit
      size[index]=mass
    }
  }
  const g=instancedFromOwned(new T.OctahedronGeometry(1),ids.length,{mass:[size,1],sparkID:[ids,1],origin:[data,4]})
  const fragments=fxMaterial({uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertex:`
    attribute float sparkID,mass;attribute vec4 origin;
    uniform float tick;varying float strength;varying vec3 shade;
    void main(){
      float t=tick-origin.w;
      if(t<0.||t>1.){gl_Position=vec4(2.,2.,2.,1.);strength=0.;shade=vec3(0.);return;}
      float a=fract(sin(sparkID*29.+3.)*4375.4),b=fract(cos(sparkID*20.)*8725.3),angle=6.283*a;
      vec3 v=vec3(.8*cos(angle)-.62,sin(angle)+.54,.6*cos(angle)+.92)*(1.8+2.42*b);
      vec3 loc=origin.xyz+t*v;loc.y-=5.81*t*t;
      float life=1.-smoothstep(.15,.55+.45*b,t);
      vec3 delta=position*vec3(.056,.178,.034)*(.45+.56*b)*life*mass;
      float turn=angle+7.*t;
      mat2 spin=mat2(cos(turn),sin(turn),-sin(turn),cos(turn));
      delta.xy=spin*delta.xy;delta.xz=spin*delta.xz;
      shade=vec3(a,b,normal.z*.5+.5);
      strength=smoothstep(.0,.11,loc.y)*life;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(loc+delta,1.);
    }`,
    fragment:`
      uniform vec3 tint,white;
      varying vec3 shade;varying float strength;
      void main(){
        vec3 glass=mix(tint*.16,mix(tint,white,.48),shade.z);
        gl_FragColor=vec4(glass*(.62+1.41*shade.y),strength);
      }`
  })
  const chips=new T.Mesh(g,fragments);chips.name='Ejected prisms';chips.frustumCulled=false;chips.renderOrder=8;group.add(chips)
  return t=>{
    uniforms.tick.value=t
    chips.visible=t>=shots[0].hit&&t<shots.at(-1).hit+1
    let flash=0
    for(const p of shots){
      const age=t-p.hit
      if(age>.71)continue
      if(age<0)break
      flash+=chart[p.i].gain*Math.exp(-age*5.7)
    }
    uniforms.flare.value=Math.min(1,flash)
  }
}
const minDensity=d=>Math.max(.5,Math.min(1.7,d??1))
