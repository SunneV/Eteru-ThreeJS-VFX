import * as T from 'three'
import {atlasWard} from './atlas.js'
import {byId} from '../catalog/collection.js'
import {disposeTree} from '../engine/engine.js'
import {fxMaterial} from '../core/material.js'
import {impactSite} from '../shared/ejecta.js'
import {bastion} from '../packs/bastion/renderer.js'
import {aureole,legacyAureole} from '../shared/aureole/index.js'
import {barrierOf} from './barrierCatalog.js'

const forward=new T.Vector3(0,0,1)
const contacts=[
  [0,2.1,3.02,3.62],[0,2.98,2.63,2.63],[0,2.8,2.42,3.04],
  [0,2.4,3.0,3.4],[0,2.15,2.91,2.91],[0,2.93,.58,2.74]
]

// Hold only the original contact surface. Floor engravings, automatic
// projectiles and breaks belong to the standalone catalogue presentation.
function surface(root,entry){
  const recipe={...byId.get(entry.id),lod:2,density:.12,shieldMode:'powered',damage:0}
  if(entry.renderer==='atlas')return atlasWard(root,recipe)
  if(entry.renderer==='bastion'){
    const tick=bastion(root,recipe)
    const panel=root.children.find(n=>n.userData.pickShield)
    for(const n of root.children)n.visible=n===panel
    const u=panel.material.uniforms
    panel.geometry.computeBoundingBox()
    const box=panel.geometry.boundingBox
    const size=box.getSize(new T.Vector3())
    const query={...recipe,shieldMode:'impact'}
    let {p:anchor}=impactSite(panel.geometry,query)
    // Open helixes and orbital rings have a gap on the central ray. Snap
    // to the nearest forward pane rather than a rear arc or the floor.
    if(anchor.z<0||anchor.y<1)anchor=impactSite(panel.geometry,{...query,impactZ:box.max.z}).p
    return {
      anchor,span:Math.max(size.x,size.y,2)*.5,
      tick(t,point,age,gain){
        tick(t)
        root.userData.setGuarded()
        u.site.value.copy(point)
        u.shine.value=gain
        u.hit.value=age
        u.force.value=recipe.force??1
      }
    }
  }
  const tick=(entry.renderer==='legacy'?legacyAureole:aureole)(root,recipe)
  const panel=root.getObjectByName('Aureole / Laminated light')
  for(const n of root.children)n.visible=n===panel
  const u=panel.material.uniforms
  const [x,y,z,span]=contacts[u.hand.value]
  return {
    anchor:new T.Vector3(x,y,z),span,
    tick(t,point,age,gain){
      tick(.47*recipe.duration)
      u.zt.value=t
      u.hitA.value.copy(point)
      u.phaseA.value=age
      u.forceA.value=age<0?0:Math.exp(-5.3*age)
      u.afterglow.value=gain
      u.restore.value=gain
    }
  }
}

// Composed recipes contain attacks and scenery. Project their palette onto
// a segmented ward instead of spawning an unrelated second fight.
function projected(root,entry){
  const [low,mid,high]=entry.colors.map(c=>new T.Color(c))
  const u={low:{value:low},mid:{value:mid},high:{value:high},clock:{value:0},
    mode:{value:['hex','prism','tide','glass'].indexOf(entry.profile)},
    contact:{value:new T.Vector3()},age:{value:-1},gain:{value:1}}
  const panel=new T.Mesh(new T.CircleGeometry(1,80),fxMaterial({
    uniforms:u,transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
    vertexShader:`
      varying vec2 p;
      void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader:`
      uniform vec3 low,mid,high,contact;
      uniform float clock,mode,age,gain;
      varying vec2 p;
      void main(){
        float r=length(p);
        vec2 q=5.*p;
        vec2 period=vec2(1.,1.73205);
        vec2 a=mod(q+.5*period,period)-.5*period,b=mod(q,period)-.5*period;
        vec2 delta=dot(a,a)<dot(b,b)?a:b;
        vec2 d=abs(delta);
        float edge=.5-max(d.x,dot(d,vec2(.5,.866025)));
        float detail=1.-smoothstep(.0,.038+fwidth(edge),edge);
        if(mode==1.)detail=1.-smoothstep(.0,.07,abs(fract(q.x+q.y)-.5));
        if(mode==2.)detail=pow(.5+.5*cos(r*43.+2.*sin(p.x*8.)-clock*4.),6.);
        if(mode==3.)detail=pow(r,6.);
        float dist=length(p-contact.xy);
        float cellDist=length(p-delta/5.-contact.xy);
        float delay=max(.0,cellDist-.12)*.17;
        float hit=step(delay,age)*exp(-9.*max(0.,age-delay)-2.*cellDist);
        float wave=step(0.,age)*exp(-32.*abs(dist-4.*age)-4.*max(age,0.));
        float rim=smoothstep(.949,.99,r);
        float line=detail*.41+rim*.88+hit+wave;
        vec3 c=mix(low,mid,.39+.41*r)+high*(.76*line+hit*.3);
        gl_FragColor=vec4(c,gain*min(.92,.17+.72*line));
        #include <colorspace_fragment>
      }
    `
  }))
  panel.name='Projected barrier'
  panel.renderOrder=4
  root.add(panel)
  return {anchor:new T.Vector3(),span:1,tick(t,point,age,gain){
    u.clock.value=t;u.contact.value.copy(point);u.age.value=age;u.gain.value=gain
  }}
}

// Preserve positional calls from standalone previews.
export function createBarrierOverlay(parent,id){
  const overlay=bindBarrierOverlay(parent,id)
  if(!overlay)return null
  const contact={point:null,age:-1,gain:1}
  function update(t,center,normal,radius,point=null,age=-1,gain=1){
    contact.point=point
    contact.age=age
    contact.gain=gain
    overlay.update(t,center,normal,radius,contact)
    contact.point=null
  }
  return {update,dispose:overlay.dispose}
}

// Coordinates are relative to parent. The impact moves independently of
// the ward so off-centre hits do not drag the model along the tangent plane.
export function bindBarrierOverlay(parent,id){
  const entry=barrierOf(id)
  if(!entry)return null
  const root=new T.Group()
  root.name=entry.name
  root.visible=false
  const layer=entry.native?surface(root,entry):projected(root,entry)
  const tmp=new T.Vector3(),inverse=new T.Quaternion()
  parent.add(root)
  function update(t,center,normal,radius,{point=null,age=-1,gain=1}){
    root.visible=gain>0&&radius>0
    if(!root.visible)return
    root.quaternion.setFromUnitVectors(forward,tmp.copy(normal).normalize())
    root.scale.setScalar(radius/layer.span)
    root.position.copy(center).sub(tmp.copy(layer.anchor).multiplyScalar(root.scale.x).applyQuaternion(root.quaternion))
    inverse.copy(root.quaternion).invert()
    tmp.copy(point??center).sub(root.position).applyQuaternion(inverse).divideScalar(root.scale.x)
    layer.tick(t,tmp,point?age:-1,Math.min(1,gain))
  }
  let disposed=false
  function dispose(){
    if(disposed)return
    disposed=true
    disposeTree(root)
  }
  return {update,dispose}
}
