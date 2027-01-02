import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {STUDIO_FLOOR_Y as floorY} from '../engine/soundstage.js'
import {waterWeight} from '../reactions/shoreMask.js'
import {stoneSurface,stoneTones} from '../core/matter/stone.js'
import {stream} from './math.js'

const tau=2*Math.PI
const sections=43

function surface(group,name,geometry,material){
  const mesh=new T.Mesh(geometry,material)
  mesh.name=name
  mesh.frustumCulled=false
  group.add(mesh)
  return mesh
}

// A triangulated basin with a continuous raised sill crossing the circular
// cut in the stage. Its outer course sinks back below the intact ground.
function basin(group,uniforms,rng,shore,rock,place){
  const indices=[],phase=rng()*tau
  const radii=[0,.21,.43,.61,.754,.97,1.09,1.29]
  // Geometry is uploaded as floats. Crack paths and stone transforms
  // retain the original double precision until their own upload.
  const points=new Float64Array(3*sections*radii.length)
  const heights=[-.39,-.36,-.31,-.178,.033,.125,.043,-.092]
  const roughness=[0,.045,.086,.173,.051,.172,.07,.07]
  const contour=Array.from({length:sections},(_,i)=>{
    const a=phase+tau*i/sections
    return 1+.067*Math.sin(5*a)+.035*Math.cos(8*a)+(rng()-.5)*.117
  })
  for(let j=0;j<radii.length;j++){
    for(let i=0;i<sections;i++){
      const angle=phase+tau*(i+(rng()-.5)*.49)/sections
      const r=radii[j]*contour[i]
      const y=heights[j]+(rng()-.5)*roughness[j]
      const x=r*Math.cos(angle),z=r*Math.sin(angle),k=(j*sections+i)*3
      points[k]=x
      points[k+1]=y>0&&Number.isFinite(shore)?y*(1-waterWeight(x,z,shore)):y
      points[k+2]=z
      if(j){
        const a=(j-1)*sections+i,b=(j-1)*sections+(i+1)%sections
        const c=a+sections,d=b+sections
        if(j>1)indices.push(a,b,c)
        indices.push(c,b,d)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setIndex(indices)
  // The same rock as the stones that were broken out of it.
  if(rock)surface(group,'Fractured basin',geo,fxMaterial({
    uniforms:{...uniforms,...rock,uPlace:{value:place}},
    vertex:`
      varying vec3 local,spot;
      void main(){
        local=position;
        vec4 world=modelMatrix*vec4(position,1.);
        spot=world.xyz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragment:stoneSurface+`
      varying vec3 local,spot;
      uniform float heat;
      uniform vec3 tint,edge,hot;
      uniform float uPlace;
      void main(){
        vec3 n=normalize(cross(dFdx(spot),dFdy(spot)));
        n*=sign(n.y+.0001);
        float r=length(local.xz),pit=1.-smoothstep(0.,.95,r),deep=smoothstep(-.02,-.36,local.y);
        vec3 col=stoneLight(local*vec3(2.1,2.6,2.1)+uPlace,fract(uPlace),spot,n,.34,heat*(.25+1.1*pit),vec3(-local.x,.75-local.y,-local.z)*1.6,heat*1.4,tint,edge,hot);
        // The bottom lies in its own shadow, unless it still glows.
        col*=mix(1.,.34,deep)*(.72+.28*smoothstep(1.3,.9,r));
        col+=hot*heat*heat*.12*pit;
        gl_FragColor=vec4(col,1.);
      }`
  }))
  else surface(group,'Fractured basin',geo,fxMaterial({
    uniforms,fragmentChunks:['hash21_a','noise2d'],
    vertex:`
      varying vec3 local;
      void main(){
        local=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragment:`
      varying vec3 local;
      uniform float heat;
      uniform vec3 tint,hot;
      void main(){
        vec3 n=normalize(cross(dFdx(local),dFdy(local)));
        float light=max(0.,dot(n,normalize(vec3(-.44,.86,.27))));
        float stone=noise(local.xz*17.)*.35+noise(local.xz*49.)*.24;
        float rim=smoothstep(-.36,.1,local.y);
        float pit=1.-smoothstep(.0,.85,length(local.xz));
        vec3 col=mix(vec3(.001,.002,.003),vec3(.108,.118,.138),rim*rim);
        col*=.14+light*.76+stone*.71;
        col+=heat*tint*(.15*rim+.25*stone+.34*pit);
        col+=hot*heat*heat*.17*pit;
        gl_FragColor=vec4(col,1.);
      }
    `
  }))
  return points
}

// Trace the actual fracture edges inside the depression. Outer cracks split
// into narrow branching faults drawn just above the surrounding floor.
function faults(group,uniforms,points,rng,marked){
  const pos=[],uv=[],indices=[]
  function trace(path,thickness){
    for(let i=0;i<path.length;i++){
      const p=path[i],a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)]
      const width=thickness*(.25+.75*(1-i/(path.length-1))**.61)*(.77+.48*rng())
      const k=width/Math.max(.001,Math.hypot(b.x-a.x,b.z-a.z))
      const dx=(b.z-a.z)*k,dz=(a.x-b.x)*k
      const r=Math.hypot(p.x,p.z)
      const y=p.y+.017
      const n=pos.length/3
      pos.push(p.x-dx,y,p.z-dz,p.x+dx,y,p.z+dz)
      uv.push(-1,r,1,r)
      if(i)indices.push(n-2,n-1,n,n,n-1,n+1)
    }
  }
  const path=n=>Array.from({length:n},()=>new T.Vector3())
  const main=path(9),offshoot=path(5)
  const rows=points.length/(3*sections)-1
  const inner=Array.from({length:3},(_,i)=>path(rows-i))
  function branch(path,start,angle,length,width){
    path[0].copy(start)
    const steps=path.length-1
    for(let j=0;j<steps;j++){
      const q=path[j],a=angle+(rng()-.5)*1.3
      const len=length*(.6+.7*rng())/steps
      path[j+1].set(q.x+Math.cos(a)*len,0,q.z+Math.sin(a)*len)
    }
    trace(path,width)
  }
  for(let i=0;i<13;i++){
    const index=Math.floor((i+rng()*.72)*sections/13)
    const first=i%3,course=inner[first]
    for(let j=first;j<rows;j++){
      const column=(index+(rng()<.35?1:0))%sections
      course[j-first].fromArray(points,3*(j*sections+column))
    }
    trace(course,.033+.028*rng())
    const edge=course.at(-1),angle=Math.atan2(edge.z,edge.x)
    const width=.034+.036*rng()
    branch(main,edge,angle,.74+1.04*rng(),width)
    for(let j=2;j<=4;j+=2)branch(offshoot,main[j],angle+(rng()-.5)*2.1,.28+.36*rng(),width*.51)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  const mesh=surface(group,'Radiating fractures',geo,fxMaterial({
    uniforms,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
    vertex:`
      varying vec2 coord;
      void main(){
        coord=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragment:`
      uniform vec3 tint,edge,hot;
      uniform float heat,reach,wave;
      varying vec2 coord;
      void main(){
        float x=abs(coord.x),r=coord.y;
        float alpha=(1.-smoothstep(.68,1.,x))*(1.-smoothstep(reach-.2,reach,r));
        if(alpha<.012)discard;
        float beam=exp(-abs(wave-r)*4.1);
        float strength=${marked?'(.05+heat*.91+.4*beam)*(1.-smoothstep(.5,.92,r))':'(.147+heat*.91+.56*beam)*(1.-smoothstep(1.13,2.59,r))'};
        float seam=1.-smoothstep(.08,.38+min(.51,fwidth(coord.x)),x);
        vec3 col=vec3(.001,.002,.003)+strength*(tint*.31+edge*seam+hot*exp(-x*5.)*heat*${marked?'heat*1.7':'1.85'});
        gl_FragColor=vec4(col,alpha);
      }
    `
  }))
  mesh.renderOrder=2
}

// `marked`: a strike leaves its own mark on the ground around this crater, so
// the faults glow inside the sill only.
// `skin`: the element whose rock it is cut into.
export function crater(group,site,colors,marked=false,skin=null){
  const root=new T.Group()
  root.name='Crater '+site.id
  root.position.set(site.x,floorY,site.z)
  group.add(root)
  const uniforms={
    tint:{value:colors[1]},edge:{value:colors[2]},hot:{value:colors[3]},
    heat:{value:0},reach:{value:0},wave:{value:0}
  }
  const rng=stream(site.seed,38)
  const points=basin(root,uniforms,rng,site.shore,skin&&stoneTones(skin),site.seed%97*.137)
  faults(root,uniforms,points,rng,marked)
  const lip=[]
  for(let i=0;i<sections;i++){
    const k=3*(5*sections+i),x=points[k],y=points[k+1],z=points[k+2]
    // Even an omitted stone consumes the same three seeded samples.
    const size=.065+.152*rng()**1.5,tip=.11+rng()*1.28,heat=.05+.62*rng()**2
    if(i%3===0)continue
    const bank=Number.isFinite(site.shore)?1-waterWeight(x,z,site.shore):1
    lip.push({x,y,z,angle:-Math.atan2(z,x),size,tip,heat,bank})
  }
  const cut=new T.Vector3(site.x,site.z,0)
  return {...site,root,lip,cut,uniforms}
}
