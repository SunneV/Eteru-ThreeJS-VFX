import {instancedFromOwned} from '../../core/geometry/instanced.js'
import {ejecta} from '../../shared/ejecta.js'
import {fxMaterial} from '../../core/material.js'
import {sat,hash11_siege,rot} from '../../core/glsl/index.js'
import {collarVertex,collarFragment,guardVertex,guardFragment} from './coils.js'
import * as T from 'three'
import {score,names} from './score.js'
import {sealVertex,sealFragment} from './seals.js'
import {metalVertex,metalFragment,trailVertex,trailFragment,sparkVertex,sparkFragment} from './projectiles.js'

function instanceRows(base,rows){
  if(!rows.length){base.dispose();return null}
  const geo=instancedFromOwned(base,rows.length)
  for(let i=0;i<rows[0].length/4;i++){
    const data=new T.InstancedBufferAttribute(new Float32Array(rows.length*4),4)
    const k=4*i
    for(let j=0;j<rows.length;j++){
      const row=rows[j]
      data.setXYZW(j,row[k],row[k+1],row[k+2],row[k+3])
    }
    geo.setAttribute('a'+i,data)
  }
  return geo
}

// Thousands of particles share a handful of emission records. Expand each
// record directly into the four shader attributes, keeping draw order.
function particleRows(base,groups){
  const total=groups.reduce((n,g)=>n+g.count,0)
  if(!total){base.dispose();return null}
  const geo=instancedFromOwned(base,total)
  const [start,finish,params,trail]=Array.from({length:4},(_,i)=>{
    const attr=new T.InstancedBufferAttribute(new Float32Array(total*4),4)
    geo.setAttribute('a'+i,attr)
    return attr
  })
  let at=0
  for(const {count,index,origin,size,path,id,time,end} of groups){
    for(let j=0;j<count;j++,at++){
      start.setXYZW(at,origin[0],origin[1],origin[2],size)
      if(path){
        const {b,to,arc,bank,curl,width}=path
        finish.setXYZW(at,b[0],b[1],b[2],to)
        params.setXYZW(at,arc,bank,curl,width)
        trail.setXYZW(at,j,index,1,count)
      }else{
        finish.setXYZW(at,id,time,end,j)
        params.setXYZW(at,count,index,0,0)
      }
    }
  }
  return geo
}

// The instance batches share the same immutable score. Only phase and
// wind are updated per frame, even when replaying a large chain reaction.
export function siege(group,r){
  const {nodes,paths,hits,cine}=score(r.variant)
  // The reflecting cannon, mine ring and pike volley keep their
  // strike points. Bend the wake only between its endpoints.
  const reflected=nodes.length===2&&nodes[0].kind==='wall'&&paths[0].kind==='lance'
  const ring=nodes[1]?.kind==='mine'&&paths.at(-1)?.kind==='lance'
  const volley=nodes[0].kind==='wall'&&nodes.at(-1).kind==='gate'
  const profile=(reflected||ring||volley)&&r.variationProfile
  if(profile){
    r={...r,shockRadius:(r.shockRadius??1)*profile.scatter}
    for(const path of paths){
      path.bank+=profile.spin*1.6
      path.arc*=profile.depth
      path.width*=profile.height
    }
  }
  const detail=[1,.77,.53,.29][r.lod]??1
  const wallScars=Array.from({length:8},()=>new T.Vector4(0,0,0,0))
  const uniforms={wallScars:{value:wallScars},blastReach:{value:r.shockRadius??1},phase:{value:0},wind:{value:new T.Vector2()},elapsed:{value:0},duration:{value:r.duration},
    variety:{value:r.variant},seed:{value:(r.seed??r.id)%379},styleID:{value:['cinematic','natural','stylized','toon'].indexOf(r.style)},
    tint:{value:new T.Color(r.colors[1])},bright:{value:new T.Color(r.colors[2])},dark:{value:new T.Color(r.colors[0])}}
  function batch(name,geometry,rows,vs,fs,{order,additive=true,pack=instanceRows}){
    const geo=pack(geometry,rows)
    if(!geo)return
    const mat=fxMaterial({uniforms,transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
      blending:additive?T.AdditiveBlending:T.NormalBlending,colorspace:false,
      vertex:shared+vertex+vs,fragment:shared+fragment+fs})
    const mesh=new T.Mesh(geo,mat)
    mesh.name=name;mesh.renderOrder=order;mesh.frustumCulled=false;group.add(mesh)
  }
  const plane=(n?)=>new T.PlaneGeometry(2,2,n||1,1)
  const glyphs=[],spray=[],ribbons=[],facets=[],walls=[],collars=[]
  const kinds=['wall','cannon','lens','mine','well','gate']
  const dist=(x,y)=>Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2])
  const amount=Math.max(.16,Math.min(1.6,r.density??1))
  const particles=(origin,size,{id,at,dt,count,index})=>{
    spray.push({origin,size,id,time:at,end:dt,index,count})
  }
  nodes.forEach(({kind,o,r:size,tilt,mode},i)=>{
    const start=i*.009+.014
    const type=kinds.indexOf(kind)
    if(profile)size*=type===0?profile.width:profile.height
    if(type===1&&o[0]>0&&Math.cos(tilt)>0)tilt=Math.PI-tilt
    const impacts=hits.filter(h=>dist(h.o,o)<(type===0?2.36:.73))
    const last=impacts.at(-1),first=impacts[0]
    const open=first?.at??cine.hit
    const end=mode&&last?last.at:cine.hit+.122
    const seal=[...o,size,type,tilt,start,end,i,mode,open,last?.at??.953,0,0,0,0]
    const launch=paths.find(path=>dist(path.a,o)<size*.98)?.from??open
    collars.push([...o,size,type,tilt,start,end,launch,mode,i,0,0,0,0,0])
    if(type===0){
      walls.push(seal)
      if(detail>.53)walls.push([...seal.slice(0,12),1,0,0,0])
      impacts.slice(0,8).forEach(({at,power,o:point},j)=>{
        const x=(point[0]-o[0])*Math.cos(tilt)-(point[2]-o[2])*Math.sin(tilt)
        wallScars[j].set(x/size,(point[1]-o[1])/size,at,power)
      })
    }else glyphs.push(seal)
    // Separate engraved hoops and spaced brass teeth give each aperture
    // parallax instead of treating a firing mechanism as a single decal.
    if(type!==3){
      const teeth=[20,12,8,0,7,12][type]
      const count=profile?2*Math.round(teeth*(.65+.35*profile.density)/2):teeth
      for(let j=0;j<count;j++)facets.push([...o,size,type,tilt,start,end,j,count,mode,open,0,0,0,0])
      if(type===1||type===5)glyphs.push([...o,size*.79,type,tilt,start+.043,end,i,mode,open,last?.at??.953,-.41,1,0,0])
    }
    particles(o,size,{id:0,at:start,dt:end,count:Math.ceil(amount*(type===0?86:39)),index:i})
  })
  paths.forEach(({a,b,from,to,kind,arc,bank,curl,width},i)=>{
    const id=names.indexOf(kind)
    const n=(kind==='arc'?5:kind==='vortex'?4:kind==='lance'?3:4)+(detail>.72?2:0)
    for(let j=0;j<n;j++)ribbons.push([...a,from,...b,to,arc,bank,curl,width,id,i,j,n])
    // Embers shed from earlier points of the exact trajectory.
    const count=Math.ceil(54*amount*width*(.42+.58*detail))
    spray.push({origin:a,size:from,path:paths[i],index:i,count})
    if(kind==='lance'||kind==='shard'||kind==='bolt'||kind==='shell'){
      const multi=kind==='lance'?6:kind==='shard'?4:1
      for(let j=0;j<multi;j++)facets.push([...a,from,...b,to,arc,bank,curl,width,id,i,j,multi])
    }
  })
  hits.forEach(({at,o,power},i)=>{
    const big=power>1
    glyphs.push([...o,power,6,0,at,at+.213,i,0,0,0,0,0,0,0])
    if(big||o[1]<.35)glyphs.push([o[0],.053,o[2],power,7,0,at,at+.32,i,0,0,0,0,0,0,0])
    if(big)glyphs.push([...o,power,8,0,cine.wave,cine.wave+.2,i,0,0,0,0,0,0,0])
    particles(o,power,{id:1,at,dt:1,count:Math.ceil(amount*(big?428:101)*(.48+.52*detail)),index:i})
    if(big)particles(o,power,{id:2,at,dt:1,count:Math.ceil(34*amount*(.4+.6*detail)),index:i})
  })
  const bursts=hits.map(({at,o,power})=>{
    const ground=o[1]<.37
    const through=nodes.find(node=>node.kind==='wall'&&dist(node.o,o)<2.36)
    const n=through?[Math.sin(through.tilt),0,Math.cos(through.tilt)]:ground?[0,1,0]:[0,0,1]
    return {at,point:o,n,power}
  })
  const shock=ejecta(group,r,bursts,uniforms)
  if(walls.length)batch('Layered siege glass',new T.PlaneGeometry(2,2,Math.ceil(detail*44),3),walls,guardVertex,guardFragment,{order:3,additive:false})
  batch('Aperture induction coils',new T.PlaneGeometry(1,1,Math.ceil(24+detail*62),Math.ceil(4+detail*8)),collars,collarVertex,collarFragment,{order:2,additive:false})
  batch('Etched firing apertures',plane(),glyphs,sealVertex,sealFragment,{order:3,additive:false})
  batch('Inlaid metal and crystalline warheads',new T.OctahedronGeometry(1,0),facets,metalVertex,metalFragment,{order:4,additive:false})
  batch('Guided plasma and braided wakes',plane(Math.ceil(24+59*detail)),ribbons,trailVertex,trailFragment,{order:5})
  batch('Plasma droplets and impact fragments',plane(),spray,sparkVertex,sparkFragment,{order:6,pack:particleRows})
  return (t,wx=0,wz=0)=>{
    uniforms.phase.value=Math.min(1,Math.max(0,t/r.duration))
    uniforms.elapsed.value=t
    uniforms.wind.value.set(wx*.023,wz*.027)
    shock(t,wx,wz)
  }
}
const shared=`
uniform float phase,elapsed,duration,variety,seed,styleID,blastReach;
uniform vec2 wind;
uniform vec3 tint,dark,bright;
varying vec2 tile;
varying vec4 data,extra;
const float TAU=6.28318530718;
${sat}
${hash11_siege}
${rot}
float peak(float d,float s){return exp(-abs(d)*s);}
`
const vertex=`
attribute vec4 a0,a1,a2,a3;
vec3 flight(float u){
  vec3 p=mix(a0.xyz,a1.xyz,u);
  float e=4.*u*(1.-u),z=a2.z;
  float a=TAU*(u*z+.195*a3.y);
  p.yz+=(a2.xy+vec2(sin(a),cos(a))*abs(z)*.63+vec2(0.,wind.y*.48))*e;
  p.x+=wind.x*e*.49;
  return p;
}
vec3 rightOf(vec3 dir){
  return normalize(cross(dir,abs(dir.y)<.94?vec3(0.,1.,0.):vec3(1.,0.,0.)));
}
void place(vec3 pos){gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);}
`
const fragment=`
float band(float x,float w){return 1.-smoothstep(w,w+max(.0001,fwidth(x)),abs(x));}
void outputLight(vec3 color,float strength){
  strength*=1.-smoothstep(.943,1.,phase);
  if(strength<.001)discard;
  if(styleID>2.5)color=floor(color*4.+.39)*.26;
  else if(styleID>1.5)color=pow(max(color,vec3(0.)),vec3(.86));
  else if(styleID>.5)color*=.84;
  gl_FragColor=vec4(color,sat(strength));
  #include <colorspace_fragment>
}
`
