import * as T from 'three'
import {stream} from '../plan.js'

// Every projectile of a cast is one row of a small float map: its times, its
// size and the path it really flies. The layers read the map in the vertex
// shader, so a flame shed half a second ago still knows where it was shed, and
// twenty projectiles cost as many draws as one.
export const samples=48
const header=4,columns=samples+header

// Rows that are on screen at the same time get different slots.
export function assign(rows){
  const free=[]
  for(const row of [...rows].sort((a,b)=>a.from-b.from)){
    let k=free.findIndex(until=>until<=row.from)
    if(k<0)k=free.push(0)-1
    free[k]=row.to
    row.slot=k
  }
  return Math.max(1,free.length)
}

// rows: {e, launch, contact, finish, from, to, size, at(t,out)}
export function flightTable(rows){
  const slots=assign(rows),data=new Float32Array(columns*Math.max(1,rows.length)*4)
  const v=new T.Vector3(),w=new T.Vector3()
  rows.forEach((row,i)=>{
    row.index=i
    const o=i*columns*4,span=row.finish-row.launch
    let length=0
    for(let j=0;j<samples;j++){
      row.at(row.launch+span*j/(samples-1),v)
      if(j)length+=v.distanceTo(w)
      w.copy(v)
      v.toArray(data,o+(header+j)*4)
      data[o+(header+j)*4+3]=length
    }
    const random=stream(row.e.seed,row.key??811)
    data.set([row.launch,row.contact,row.finish,random()*89],o)
    data.set([row.size,row.weight??1,random(),length/Math.max(.001,span)],o+4)
    data.set([row.e.heading.x,row.e.heading.y,row.e.heading.z,row.e.defense==='evade'?1:row.e.defense==='hit'?2:0],o+8)
    data.set([row.e.side.x,row.e.side.y,row.e.side.z,row.e.roll??0],o+12)
  })
  const map=new T.DataTexture(data,columns,Math.max(1,rows.length),T.RGBAFormat,T.FloatType)
  map.needsUpdate=true
  const uniforms={
    uFlight:{value:map},uTime:{value:0},
    uRow:{value:new Float32Array(slots).fill(-1)},
    // Where the head is now and which way it points. Before the launch it
    // sits on the staff, and only the runtime knows where that is.
    uHead:{value:Array.from({length:slots},()=>new T.Vector4())},
    uWay:{value:Array.from({length:slots},()=>new T.Vector4(0,0,1,1))},
    // Size now, heat, unrest and phase: how a variant tells its own story.
    uMood:{value:Array.from({length:slots},()=>new T.Vector4(1,1,0,0))}
  }
  const active=[]
  function update(t){
    uniforms.uTime.value=t
    uniforms.uRow.value.fill(-1)
    active.length=0
    for(const row of rows)if(t>=row.from&&t<row.to){
      uniforms.uRow.value[row.slot]=row.index
      active.push(row)
    }
    return active
  }
  return {rows,slots,uniforms,update,active,dispose:()=>map.dispose()}
}

export const tableChunk=slots=>/* glsl */`
  attribute vec4 aSeed;
  attribute float aSlot;
  uniform highp sampler2D uFlight;
  uniform float uTime,uRow[${slots}];
  uniform vec4 uHead[${slots}],uWay[${slots}],uMood[${slots}];
  vec4 dice(vec4 s,float seed){return fract(s*vec4(1.,1.7,2.3,3.1)+seed*vec4(.7548,.5698,.3819,.2360)+s.wxyz*.61);}
  vec4 cell(float row,float column){return texelFetch(uFlight,ivec2(int(column),int(row)),0);}
  // Where the projectile was at a time, and how far it had flown.
  vec4 flown(float row,vec4 when,float t){
    float x=clamp((t-when.x)/max(.0001,when.z-when.x),0.,1.)*${samples-1}.;
    float i=min(floor(x),${samples-2}.);
    return mix(cell(row,${header}.+i),cell(row,${header+1}.+i),x-i);
  }
  float burst(float t,float k){return 1.-exp(-max(0.,t)*k);}
  // Two axes across a direction that never flip on a steep shot.
  void across(vec3 f,out vec3 s,out vec3 u){
    s=normalize(cross(f,abs(f.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.)));
    u=cross(s,f);
  }
  void nowhere(){gl_Position=vec4(2.,2.,2.,1.);}
`

// Copies of one shape, dealt out evenly to the slots, with four stable
// random numbers each.
export function dealt(source,perSlot,slots,seed=1){
  const geometry=new T.InstancedBufferGeometry()
  geometry.index=source.index
  for(const [key,value] of Object.entries<import('three').BufferAttribute>(source.attributes))geometry.setAttribute(key,value)
  const random=stream(seed,919),count=perSlot*slots
  const dice=new Float32Array(count*4),slot=new Float32Array(count),order=new Float32Array(count)
  for(let i=0;i<count;i++){
    slot[i]=i%slots
    order[i]=(Math.floor(i/slots)+.5)/perSlot
    for(let k=0;k<4;k++)dice[i*4+k]=random()
  }
  geometry.setAttribute('aSeed',new T.InstancedBufferAttribute(dice,4))
  geometry.setAttribute('aSlot',new T.InstancedBufferAttribute(slot,1))
  geometry.setAttribute('aOrder',new T.InstancedBufferAttribute(order,1))
  geometry.instanceCount=count
  return geometry
}

export const premultiplied={transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}

export function layer(group,name,geometry,material,order){
  const mesh=new T.Mesh(geometry,material)
  mesh.name=name
  mesh.frustumCulled=false
  mesh.renderOrder=order
  group.add(mesh)
  return mesh
}
