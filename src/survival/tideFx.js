import {createZoneFx} from './countZoneFx.js'
import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {sparks} from '../combat/surfaces.js'
import {disposeTree} from '../core/dispose.js'
import {TIDE_RADIUS,TIDE_WIDTH} from './patterns.js'

// Local +Z points into the same angular opening used for hit testing.
const vertex=`
  varying vec2 offset;
  void main(){
    offset=position.xz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`
const fragment=`
  uniform float opening,limit,clock,charge,crest,halfWidth;
  varying vec2 offset;
  void main(){
    float d=length(offset);
    if(d>limit+.03||d<.44)discard;
    float a=atan(offset.x,offset.y);
    float side=(abs(a)-opening)*d;
    float rim=1.-smoothstep(.0,.11,abs(side));
    float unsafe=smoothstep(-.05,.05,side);
    float outer=1.-smoothstep(0.,.16,abs(d-limit+.11));
    float fade=smoothstep(.55,1.3,d);
    float base=.055+.035*cos(d*3.-clock*4.);
    float dash=smoothstep(.08,.38,cos(48.*a));
    float guides=rim*.81+outer*dash*.65;
    vec3 blood=vec3(1.,.026,.091),safe=vec3(.04,1.,.7);
    vec3 ink=mix(safe,blood,unsafe);
    if(crest<0.){
      float trace=abs(d-(limit-1.)*(1.-charge)-1.);
      float load=(1.-smoothstep(.02,.23,trace))*charge;
      float chevron=abs(fract(d*.49-clock*.44+abs(offset.x)*.18)-.47);
      float arrows=(1.-smoothstep(.025,.092,chevron))*(1.-unsafe)*(1.-smoothstep(.51,.91,abs(offset.x)));
      float alpha=base+arrows*.38+guides+.23*load+.06*unsafe*charge;
      gl_FragColor=vec4(ink*1.48+safe*rim,alpha*fade);
    }else{
      float w=d-crest;
      float fire=sin(a*39.+clock*8.)*.5+.5;
      float border=1.-smoothstep(.015,.09,abs(w));
      float wash=exp(-abs(w)*3.)*(.46+.47*fire);
      float band=1.-smoothstep(halfWidth*.68,halfWidth,abs(w));
      float scorch=exp(-abs(w+.46)*1.76)*smoothstep(.35,1.,fire);
      float hot=(1.68*border+.74*wash+.55*band+scorch*.42)*unsafe;
      float edge=rim*(1.-smoothstep(0.,3.2,abs(w)));
      gl_FragColor=vec4(blood*hot+vec3(.78,.32,.11)*border*unsafe+safe*edge*1.72,fade);
    }
  }`

export function createTideFx(parent){
  const root=new T.Group()
  root.name='Crimson tide'
  parent.add(root)
  const uniforms={opening:{value:0},limit:{value:TIDE_RADIUS},clock:{value:0},
    halfWidth:{value:TIDE_WIDTH},charge:{value:0},crest:{value:-1}}
  const size=2*TIDE_RADIUS
  const mesh=new T.Mesh(new T.PlaneGeometry(size,size).rotateX(-Math.PI*.5),
    fxMaterial({vertex,fragment,uniforms,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
  mesh.renderOrder=3
  root.add(mesh)
  const embers=sparks(root,248),p=new T.Vector3(),v=new T.Vector3()
  const zones=createZoneFx(root,embers)
  const red=new T.Color('#ff183c'),hot=new T.Color('#ff904e'),green=new T.Color('#50ffb1')
  function sync(run,show,lod){
    // The Count never releases two specials together. Reuse the tide's
    // spark pool for the line and ring cues.
    const zone=run.boss?.zone
    if(zone&&(show||zone.released)){
      root.visible=true
      mesh.visible=false
      root.position.set(0,0,0)
      root.rotation.y=0
      zones.sync(run.boss,run.elapsed,lod)
      return
    }
    zones.hide()
    mesh.visible=true
    const t=run.tides?.[0]
    const e=!t&&show&&run.boss?.action==='tide'&&run.boss.windup>0&&run.boss
    root.visible=!!(t||e)
    if(!root.visible)return
    const source=t||e
    const radius=t?t.radius:1.55
    const start=source.opening
    root.position.set(source.x,.082,source.z)
    root.rotation.y=t?t.angle:e.gap
    uniforms.charge.value=t?1:1-e.windup/e.windupMax
    uniforms.crest.value=t?radius:-1
    uniforms.clock.value=run.elapsed
    uniforms.opening.value=start
    embers.clear()
    const n=78+lod*78
    for(let i=0;i<n;i++){
      const u=(i*.382+run.elapsed*2.7)%1
      const a=start+(Math.PI-start)*2*i/(n-1)
      const edge=i===0||i===n-1
      const dist=radius-.46*u
      const h=.14+.74*u*(.5+.5*Math.sin(i*17.4))
      p.set(Math.sin(a)*dist,h,Math.cos(a)*dist)
      v.set(-.37*Math.sin(a),1,-.37*Math.cos(a))
      embers.emit(p,v,edge?.12:.046,edge?.96:.44*(1-u),edge?green:i%7?red:hot,edge?3:2.84*(1-u))
    }
    embers.flush()
  }
  function reset(){root.visible=false}
  reset()
  return {sync,reset,dispose:()=>disposeTree(root)}
}
