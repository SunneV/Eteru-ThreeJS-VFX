import * as T from 'three'
import {disposeTree} from '../core/dispose.js'
import {fxMaterial} from '../core/material.js'
import {lcg,randomFloats} from '../core/rng.js'
import {createMeadow} from './grass.js'
import {createGrove} from './grove/layer.js'
import {createPaving} from './paving.js'
import {hallAxis} from './passage.js'
import {createArcade,createRuins} from './ruins.js'

const vertex=`
  uniform vec2 center;
  uniform float seconds,scale;
  varying float glow;
  varying vec3 color;
  void main(){
    vec3 p=position*vec3(34.,4.,34.);
    float t=seconds*(.18+position.x*.28)+position.z*68.;
    p.xz=mod(p.xz-center+17.,34.)+center-17.;
    p.xz+=.4*vec2(cos(t),sin(t*1.42));
    p.y=mod(p.y+seconds*.19,4.);
    glow=sin(3.14159*p.y*.25)*(.6+.4*sin(t*4.));
    color=position.x>.48?vec3(.29,.76,1.):vec3(1.,.51,.18);
    vec4 v=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*v;
    gl_PointSize=clamp(scale*(.45+position.z)/max(.1,-v.z),1.,21.);
  }`
const fragment=`
  varying float glow;
  varying vec3 color;
  void main(){
    vec2 p=gl_PointCoord*2.-1.;
    float d=dot(p,p);
    float v=max(0.,1.-d);
    gl_FragColor=vec4(color*(.2+1.8*exp(-d*17.)),glow*v*v);
  }`

export function createGraveyardWorld(scene,mist?,phone?){
  const root=new T.Group()
  root.name='Graveyard'
  scene.add(root)
  const hall=new T.Group(),arena=new T.Group()
  hall.name='Chapter entrance'
  const front=createArcade(),rear=front.clone()
  rear.rotation.y+=Math.PI
  rear.position.set(1.7,0,1.7)
  rear.visible=false
  hall.add(front,rear)
  root.add(arena,hall)
  const paving=createPaving(arena,hall),ruins=createRuins(arena)
  const meadow=createMeadow(arena,paving.field,mist?.flow,phone)
  const grove=createGrove(arena,{field:paving.field,contact:meadow.contact,flow:mist?.flow})
  mist?.onImpulse?.(grove.shock)
  const u={center:{value:new T.Vector2()},seconds:{value:0},scale:{value:72}}
  const dust=new T.BufferGeometry()
  const seeds=randomFloats(720*3,lcg(713))
  dust.setAttribute('position',new T.BufferAttribute(seeds,3))
  const motes=new T.Points(dust,fxMaterial({
    uniforms:u,vertex,fragment,transparent:true,depthWrite:false,blending:T.AdditiveBlending
  }))
  motes.frustumCulled=false
  root.add(motes)
  function update(run,dt,lod,portrait,view?){
    const axis=run.specimen?0:hallAxis
    const pan=run.trip
    const travel=pan?(pan.offset-.92*pan.arc)*Math.SQRT1_2:0
    hall.position.set(axis-travel,0,axis+travel)
    hall.rotation.y=run.specimen?0:Math.PI
    hall.visible=portrait
    arena.visible=!portrait
    paving.update(run,dt,lod,portrait,travel)
    ruins.sync(run,portrait,lod,view)
    meadow.update(run,lod,portrait,view)
    grove.sync(run,dt,lod,portrait,view)
    u.center.value.set(run.entry?.x??run.x,run.entry?.z??run.z)
    if(pan)u.center.value.set(axis-travel,axis+travel)
    u.seconds.value=run.airTime
    u.scale.value=portrait?86:67
    dust.setDrawRange(0,200+lod*260)
  }
  let disposed=false
  function dispose(){
    if(disposed)return
    disposed=true
    meadow.dispose()
    disposeTree(root)
  }
  // The terrain keeps the active run frozen while a draft is rehearsed.
  function reset(mode){
    paving.reset(mode)
    meadow.reset(mode)
    grove.reset(mode)
  }
  return {update,hall,rear,arena,crater:paving.crater,reset,dispose}
}
