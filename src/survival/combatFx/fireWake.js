import * as T from 'three'
import {instancedFromOwned} from '../../core/geometry/instanced.js'
import {fxMaterial} from '../../core/material.js'
import {uploadPrefix} from '../../combat/uploads.js'
import {MAX_FIRE_ORBS,ORB_HEIGHT} from './limits.js'

// Velocity places the sections where the projectile passed. A widening
// updraft tears strands from the sphere and lifts them after impact.
const vertex=`
  attribute vec4 head,trail,heat;
  varying vec3 vGas;
  varying vec4 vState;
  void main(){
    float u=position.y+.5,seed=heat.x,death=heat.y,age=heat.z;
    float index=trail.w,r=head.w;
    vec3 travel=vec3(trail.x,0.,trail.y);
    float speed=max(length(travel),.01);
    vec3 forward=travel/speed;
    vec3 side=vec3(forward.z,0.,-forward.x);
    float a=seed*6.28+index*2.39996;
    float core=1.-step(.5,index);
    float strand=fract(index*.618);
    float scroll=age*9.+a;
    float reach=mix(.43+.48*strand,1.,core)+.085*sin(scroll);
    float maxAge=min(.49,1.05/speed+.232+.06*heat.w);
    float gasTime=u*min(trail.z,maxAge*reach);
    float t=gasTime/maxAge;
    float life=clamp(t+death,0.,1.);
    float turbulence=sin(gasTime*35.-scroll*1.14)+.46*sin(scroll*1.57-gasTime*61.);
    float swirl=a+1.94*t+.6*sin(8.*t-scroll*.69);
    float swell=.83+.24*sin(scroll*.77)+.12*sin(2.*scroll);
    float lift=smoothstep(.04,.31,t);
    float spread=(1.-core)*r*(.48+.38*strand+.42*turbulence*t+.34*lift)*swell;
    float eddy=t*sin(13.*t-scroll*.74+a)*1.21;
    float soften=1.-smoothstep(.07,.96,life);
    float width=r*mix(.09+.307*strand,.8,core)*(.082+.918*soften);
    width*=sqrt(max(0.,1.-u*u))*(1.+.34*turbulence)*(.72+.28*lift);
    float gust=.265*sin(12.*t-age*7.+seed*21.)+.51*sin(5.*t-age*5.2);
    vec3 pos=head.xyz-forward*(gasTime*speed+.29*r);
    pos+=side*(cos(swirl)*spread+r*(gust*life+eddy*.5)+position.x*width);
    pos.y+=sin(swirl)*spread+r*(life*life*2.12+turbulence*t*.81+eddy)+position.z*width;
    pos+=forward*(r*death*(.24+.4*strand));
    vGas=vec3(position.x,position.z,gasTime*speed/max(r,.03));
    vState=vec4(life,u,age+seed,heat.w);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
  }`

const fragment=`
  varying vec3 vGas;
  varying vec4 vState;
  void main(){
    float t=vState.x;
    vec2 p=vec2(vGas.z*.72-vState.z*12.,vGas.x+1.44*vGas.y);
    float gas=noise(p+vState.z*.67);
    float curl=noise(p*2.32+gas*2.1-vec2(vState.z*2.3,1.5*gas));
    float fire=.964-t+.69*(gas-.54)+.65*(curl-.42);
    float alpha=smoothstep(.15,.55,fire)*(1.-smoothstep(.43,1.,t));
    alpha*=(1.-smoothstep(.84,1.,vState.y))*smoothstep(.0,.13,vState.y);
    if(alpha<.012)discard;
    vec3 edge=mix(vec3(.39,.012,.001),vec3(1.69,.13,.006),smoothstep(.08,.51,fire));
    vec3 center=mix(vec3(2.07,.42,.018),vec3(2.36,1.23,.26),smoothstep(.63,1.12,fire));
    vec3 color=mix(edge,center,smoothstep(.53,1.05,fire));
    color+=vState.w*vec3(.29,.07,.27)*gas;
    gl_FragColor=vec4(color,alpha*.66);
  }`

export function fireWake(parent){
  const max=MAX_FIRE_ORBS*2,capacity=max*11
  const attrib=()=>[new Float32Array(4*capacity),4,true]
  const geometry=instancedFromOwned(new T.CylinderGeometry(1,1,1,7,19,true),0,
    {head:attrib(),trail:attrib(),heat:attrib()})
  const {head,trail,heat}=geometry.attributes
  const mesh=new T.Mesh(geometry,fxMaterial({vertex,fragment,fragmentChunks:['hash21_a','noise2d'],
    transparent:true,depthWrite:false,side:T.FrontSide}))
  mesh.name='Fire Orb · flame wake'
  mesh.frustumCulled=mesh.visible=false
  mesh.renderOrder=5
  parent.add(mesh)
  const slots=Array.from({length:max},()=>({shot:null,seen:false,age:0}))
  const layers=[2,6,11]
  let count=0
  function draw(o,dead,lod){
    for(let i=0;i<layers[lod];i++){
      head.setXYZW(count,o.x,o.y??ORB_HEIGHT,o.z,o.radius)
      trail.setXYZW(count,o.vx,o.vz,o.age,i)
      heat.setXYZW(count,o.fireSeed??.322,dead,o.age+dead*.27,Number(!!o.evolved))
      count++
    }
  }
  function flush(){
    geometry.instanceCount=count
    mesh.visible=count>0
    uploadPrefix(head,count)
    uploadPrefix(trail,count)
    uploadPrefix(heat,count)
    count=0
  }
  function sync(shots,dt,lod){
    for(const slot of slots)slot.seen=false
    for(let i=0;i<Math.min(shots.length,MAX_FIRE_ORBS);i++){
      const o=shots[i]
      let current=null,oldest=null
      for(const slot of slots){
        if(slot.shot===o){current=slot;break}
        if(!slot.seen&&(!oldest||!slot.shot||slot.age>oldest.age))oldest=slot
      }
      const slot=current||oldest
      slot.shot=o;slot.seen=true;slot.age=0
    }
    for(const slot of slots){
      if(!slot.shot)continue
      if(!slot.seen)slot.age+=dt
      if(slot.age>=.27){slot.shot=null;continue}
      draw(slot.shot,slot.age/.27,lod)
    }
    flush()
  }
  function reset(){
    for(const slot of slots)slot.shot=null
    flush()
  }
  return {sync,reset}
}
