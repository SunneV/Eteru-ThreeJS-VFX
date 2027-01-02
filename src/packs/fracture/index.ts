import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {frame,paths} from './score.js'
import {aperture} from './aperture.js'
import {ejecta} from './ejecta.js'

const shader=`
  uniform vec3 abyss,plasma,sun;
  uniform vec2 breeze;
  uniform float clock,phase,age,wave,charge,grow,hit,burst,life,level,seed,edition,programID,family,styleId,chaos;
  const float TAU=6.28318530718;
  float line(float d,float w){return exp(-abs(d)/w);}
  vec3 grade(vec3 col){
    if(styleId==1.)return mix(col,vec3(dot(col,vec3(.25,.65,.1))),.25)*.87;
    if(styleId==2.)return floor(col*11.+.35)/10.;
    if(styleId==3.)return floor(col*4.+.39)/4.;
    return col;
  }
`
function streamers(draw,s,section){
  // One indexed strip per curve. Reuse the buffers and upload only the
  // written spans. The view-space normal keeps edge-on blades readable.
  const steps=[68,51,37,24][s.lod]||48,N=61*(steps+1)*2
  const g=new T.BufferGeometry(),index=new T.Uint16BufferAttribute(6*61*steps,1)
  function attr(name,n){
    const a=new T.BufferAttribute(new Float32Array(N*n),n).setUsage(T.DynamicDrawUsage)
    g.setAttribute(name,a)
    return a
  }
  const pos=attr('position',3),vector=attr('slope',3),shape=attr('strip',4)
  const attributes=[pos,shape,vector]
  let at=0
  for(let i=0;i<61;i++)for(let j=0;j<steps;j++){
    const k=2*(i*(steps+1)+j),ids=index.array
    ids[at++]=k;ids[at++]=k+1;ids[at++]=k+3
    ids[at++]=k+3;ids[at++]=k+2;ids[at++]=k
  }
  g.setIndex(index)
  draw(section||'Caustics and cutting edges',g,`
    attribute vec3 slope;
    attribute vec4 strip;
    varying vec4 detail;
    varying float side;
    void main(){
      vec4 mv=modelViewMatrix*vec4(position,1.);
      vec3 tangent=mat3(modelViewMatrix)*slope;
      vec2 n=normalize(vec2(-tangent.y,tangent.x)+vec2(.000001));
      float taper=.17+.83*sqrt(max(.0,sin(abs(strip.x)*3.14159)));
      side=sign(strip.x);
      mv.xy+=n*strip.y*.5*side*taper*length(modelViewMatrix[0].xyz);
      detail=vec4(abs(strip.x),strip.z,strip.w,taper);
      gl_Position=projectionMatrix*mv;
    }`,`
    varying vec4 detail;
    varying float side;
    void main(){
      float f=detail.x;
      float tear=cloud(vec2(13.*f-2.7*clock,side*3.+clock));
      float edge=side+.19*(tear-.5)*chaos;
      float core=line(edge,.16),aura=line(edge,.52);
      float cap=.69+.31*sin(f*23.54+tear-clock*4.);
      vec3 col=mix(plasma,sun,detail.z*.61)*(.38+cap)+sun*core*1.76;
      float opacity=(1.03*core+.74*aura)*detail.y*life*detail.w*(.7+tear*.54);
      opacity*=1.-smoothstep(.72,.99,abs(side));
      gl_FragColor=vec4(grade(col),sat(opacity));
      FINAL
    }`,4)
  const v=[0,0,0]
  let count=0
  function line(width,opacity,tone,fn){
    if(opacity<.003||count>=61)return
    const base=2*count*(steps+1)
    for(let i=0;i<=steps;i++){
      const n=base+i*2,u=i/steps
      fn(u,v)
      pos.setXYZ(n,v[0],v[1],v[2]);pos.setXYZ(n+1,v[0],v[1],v[2])
      shape.setXYZW(n,u+.00001,width,opacity,tone);shape.setXYZW(n+1,-u-.00001,width,opacity,tone)
    }
    const a=pos.array
    for(let i=0;i<=steps;i++){
      const n=base+i*2,l=(i?n-2:n)*3,h=(i<steps?n+2:n)*3
      const x=a[h]-a[l],y=a[h+1]-a[l+1],z=a[h+2]-a[l+2]
      vector.setXYZ(n,x,y,z);vector.setXYZ(n+1,x,y,z)
    }
    count++
  }
  return state=>{
    count=0;paths(state,line,section)
    g.setDrawRange(0,count*steps*6)
    if(!count)return
    for(const a of attributes){
      a.clearUpdateRanges()
      a.addUpdateRange(0,count*(steps+1)*2*a.itemSize)
      a.needsUpdate=true
    }
  }
}

export function fracture(group,r){
  const u=value=>({value}),lod=Math.min(3,Math.max(0,r.lod|0))
  const [ink,gem,warm]=r.colors.map(c=>new T.Color(c))
  const uniforms={abyss:u(ink),plasma:u(gem),sun:u(warm),breeze:u(new T.Vector2()),
    clock:u(0),phase:u(0),age:u(0),wave:u(0),charge:u(0),grow:u(0),hit:u(0),burst:u(0),life:u(0),
    level:u(lod),seed:u(((r.seed??r.id)%703)*.431),edition:u(r.variant%5),programID:u(r.variant),family:u(Math.floor(r.variant/5)),
    styleId:u({natural:1,stylized:2,toon:3}[r.style]||0),chaos:u(r.turbulence??1)}
  function draw(label,g,v,f,order,solid=false){
    const m=fxMaterial({uniforms,side:T.DoubleSide,transparent:true,forceSinglePass:true,
      depthWrite:solid,blending:solid?T.NormalBlending:T.AdditiveBlending,
      chunks:['sat','hash21_a','rot'],
      fragmentChunks:['cloud2d'],
      vertex:shader+v,fragment:shader+f.replace('FINAL','')})
    const mesh=new T.Mesh(g,m)
    mesh.name='Fracture / '+label;mesh.renderOrder=order;mesh.frustumCulled=false;group.add(mesh)
    return mesh
  }
  const split=r.splitParts&&Math.floor(r.variant/5)===3
  const mouths=aperture(draw),silk=streamers(draw,r,split?'Threads':null)
  const rings=split?streamers(draw,r,'Rings'):null
  ejecta(draw,r)
  const channels=['clock','age','wave','charge','grow','hit','burst','life']
  let state,lastTime
  return (t,wx=0,wz=0)=>{
    if(!state||lastTime!==t){
      state=frame(r,t)
      lastTime=t
      uniforms.phase.value=state.p
      for(const key of channels)uniforms[key].value=state[key]
      mouths(state);silk(state);rings?.(state)
    }
    uniforms.breeze.value.set(wx*state.windGain,wz*state.windGain)
  }
}
