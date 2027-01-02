import * as T from 'three'
import {RUIN_SPACING} from './districts.js'

// Cache a signed distance field around the entire district. Moving the solver
// or rotating the camera only changes the lookup offset. The terrain is the
// same for all heights and is shared by the pressure and shock front passes.
const CLEARANCE=1.5
const MAX_HEIGHT=4
// The outermost solver origin is half a district from the anchor.
const SIZE=3*RUIN_SPACING+4
const EMPTY=0x00ff8080
const encode=v=>Math.round((v+1)*127.5)

function stamp(data,count,originX,originZ,wall){
  const step=SIZE/count
  const x=wall.x-originX,z=wall.z-originZ
  const reachX=wall.hx+CLEARANCE,reachZ=wall.hz+CLEARANCE
  const x0=Math.max(0,Math.floor((x-reachX)/step))
  const z0=Math.max(0,Math.floor((z-reachZ)/step))
  const x1=Math.min(count,Math.ceil((x+reachX)/step))
  const z1=Math.min(count,Math.ceil((z+reachZ)/step))
  const height=Math.round(Math.min(wall.height/MAX_HEIGHT,1)*255)
  for(let j=z0;j<z1;j++){
    const dz=(j+.5)*step-z
    const v=Math.abs(dz)-wall.hz
    for(let i=x0;i<x1;i++){
      const dx=(i+.5)*step-x
      const u=Math.abs(dx)-wall.hx
      const a=Math.max(0,u),b=Math.max(0,v)
      const outside=Math.sqrt(a*a+b*b)
      const distance=outside+Math.min(0,Math.max(u,v))
      const code=encode(Math.max(-1,distance/CLEARANCE))
      const k=(j*count+i)*4
      if(code>=data[k+2])continue
      const nx=outside?a/outside:Number(u>=v),nz=outside?b/outside:Number(v>u)
      data[k]=encode(dx>=0?nx:-nx)
      data[k+1]=encode(dz>=0?nz:-nz)
      data[k+2]=code
      data[k+3]=height
    }
  }
}

export function createMistTerrain(cellSize,heights){
  const count=Math.ceil(SIZE/cellSize)
  const data=new Uint8Array(count*count*4)
  const pixels=new Uint32Array(data.buffer)
  const map=new T.DataTexture(data,count,count,T.RGBAFormat)
  map.needsUpdate=true
  const frame=new T.Vector4(0,0,1/SIZE,0),shield=new T.Vector3()
  const uniforms={boundaries:{value:map},terrainFrame:{value:frame},mistShield:{value:shield},
    sliceHeights:{value:heights}}
  let source,cx,cz,broken
  function update(run,origin){
    const walls=run?.walls
    const active=!!walls?.length
    const nextX=run?.cellX??0,nextZ=run?.cellZ??0
    const damage=run?.broken?.size??0
    if(active&&(source!==walls||cx!==nextX||cz!==nextZ||broken!==damage)){
      broken=damage
      source=walls;cx=nextX;cz=nextZ
      const x=cx*RUIN_SPACING-SIZE*.5,z=cz*RUIN_SPACING-SIZE*.5
      pixels.fill(EMPTY)
      for(const wall of walls)stamp(data,count,x,z,wall)
      map.needsUpdate=true
    }
    const radius=run?.shieldHits>0?run.shieldRadius:0
    shield.set(radius?run.x-origin.x:0,radius?run.z-origin.y:0,radius)
    frame.set(origin.x-nextX*RUIN_SPACING,origin.y-nextZ*RUIN_SPACING,1/SIZE,Number(active))
  }
  function dispose(){source=null;map.dispose()}
  return {uniforms,update,dispose}
}

export const terrainField=`
  uniform vec4 terrainFrame;
  uniform vec3 mistShield;
  vec4 terrain(vec2 p,float h){
    if(terrainFrame.w<.5)return vec4(0.,0.,4.,0.);
    vec2 uv=.5+(p+terrainFrame.xy)*terrainFrame.z;
    vec4 wall=texture2D(boundaries,uv);
    if(wall.w*${MAX_HEIGHT}.<h)return vec4(0.,0.,4.,0.);
    return vec4(wall.xy*2.-1.,(wall.z*2.-1.)*${CLEARANCE},0.);
  }
`
export const boundary=terrainField+`
  uniform vec4 sliceHeights;
  vec4 boundary(vec2 p){
    vec2 world=worldAt(p);
    float h=sliceHeights[int(layerId())];
    vec4 wall=terrain(world,h);
    if(mistShield.z>0.){
      vec2 d=world-mistShield.xy;
      float radius=sqrt(max(0.,mistShield.z*mistShield.z-h*h));
      float dist=length(d);
      if(radius>.01&&dist-radius<wall.z)wall=vec4(d/max(.01,dist),dist-radius,1.);
    }
    return wall;
  }
`

// A front is painted at its current radius each tick, so pressure projection
// alone would still let it reappear behind a tomb. Sample the swept path too.
// The upper slices may spill over a low headstone and fold back down.
export const passageField=`
  uniform sampler2D boundaries;
`+terrainField+`
  float exposure(vec2 a,vec2 b,float h){
    vec2 delta=b-a;
    float gain=1.;
    if(mistShield.z>h){
      float r=sqrt(mistShield.z*mistShield.z-h*h);
      vec2 d=mistShield.xy-a;
      if(length(d)>=r-.08){
        float t=clamp(dot(d,delta)/max(.0001,dot(delta,delta)),0.,1.);
        gain=smoothstep(r-.12,r+.13,length(d-delta*t));
      }
    }
    if(terrainFrame.w<.5)return gain;
    float span=length(delta);
    float steps=clamp(ceil(span/.54),1.,20.);
    for(int i=1;i<=20;i++){
      if(float(i)>steps)break;
      float s=terrain(a+delta*(float(i)/steps),h).z;
      gain=min(gain,smoothstep(-.09,.34,s));
      if(gain<=0.)break;
    }
    return gain;
  }
`
