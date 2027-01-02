import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {disposeTree} from '../core/dispose.js'
import {sat,smooth} from '../combat/math.js'
import {uploadPrefix} from '../combat/uploads.js'
import {aimGuide,guideAngle,manualShot} from './targeting.js'
import {wallContact} from './arena.js'
import {WEAPONS} from './data.js'
import {CHAIN_RANGE,linkTargets} from './melee.js'

// One instanced draw for dashed perimeters, the outward timer and target links.
// Arc length in world space keeps the dash spacing constant across upgrades.
const vertex=`
  attribute vec4 bounds,tint,params;
  varying vec2 uvLocal;
  varying vec4 color,shape;
  void main(){
    vec2 p=position.xy;
    vec2 v=p*abs(bounds.zw);
    if(bounds.w<0.)v.y=position.y*(-bounds.w);
    float c=cos(params.x),s=sin(params.x);
    vec2 xz=bounds.xy+vec2(c*v.x+s*v.y,c*v.y-s*v.x);
    uvLocal=p;
    color=tint;
    shape=vec4(bounds.z,bounds.w,params.y,params.z);
    gl_Position=projectionMatrix*viewMatrix*vec4(xz.x,.048,xz.y,1.);
  }`
const fragment=`
  varying vec2 uvLocal;
  varying vec4 color,shape;
  void main(){
    vec2 p=uvLocal;
    float angle=atan(p.x,p.y);
    float r=length(p);
    float progress=shape.z;
    float a=0.;
    if(shape.y<0.){
      float x=abs(p.x);
      float y=(1.+p.y)*-shape.y;
      float dash=smoothstep(.04,.18,fract(y*2.15))*(1.-smoothstep(.62,.85,fract(y*2.15)));
      float head=exp(-abs((p.y+1.)*.5-progress)*18.);
      a=(.62*dash+.56*head)*(1.-smoothstep(.27,1.,x));
    }else{
      float w=clamp(fwidth(r)*.89,.014/shape.x,.033);
      float edge=1.-smoothstep(w,w*2.,abs(r-(1.-w*2.)));
      float spacing=max(7.,floor(9.*shape.x));
      float u=fract(angle*spacing/6.2831853);
      float dash=smoothstep(.02,.16,u)*(1.-smoothstep(.56,.77,u));
      float crest=1.-smoothstep(w,w+.085/shape.x,abs(r-progress*.985));
      float mask=1.-smoothstep(shape.w-.022,shape.w+.01,abs(angle));
      float side=shape.w>3.13?0.:1.-smoothstep(0.,w*1.6,abs(abs(angle)-shape.w)*r);
      a=(edge*(.25+.75*dash)+crest*(.25+.60*progress)*smoothstep(.05,.4,r)+side*.6)*mask;
      if(r>1.)discard;
    }
    if(a<.006)discard;
    gl_FragColor=vec4(color.rgb*1.5,min(1.,a*color.a));
  }`

export function createGuides(parent){
  const max=40
  const meshGeo=new T.InstancedBufferGeometry()
  const plane=new T.PlaneGeometry(2,2)
  meshGeo.setIndex(plane.index)
  meshGeo.setAttribute('position',plane.attributes.position)
  plane.dispose()
  const attrs=['bounds','tint','params'].map(name=>{
    const a=new T.InstancedBufferAttribute(new Float32Array(max*4),4).setUsage(T.DynamicDrawUsage)
    meshGeo.setAttribute(name,a)
    return a
  })
  const mat=fxMaterial({vertex,fragment,transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,colorspace:true})
  const mesh=new T.Mesh(meshGeo,mat)
  mesh.renderOrder=3
  mesh.frustumCulled=false
  parent.add(mesh)
  const tint=new T.Color(),end={},lane:{x?:number,z?:number}={}
  let n=0,charge=0,alpha=0
  function mark(x,z,w,h,angle,arc,opacity){
    if(n>=max)return
    attrs[0].setXYZW(n,x,z,w,h)
    attrs[1].setXYZW(n,tint.r,tint.g,tint.b,opacity)
    attrs[2].setXYZW(n,angle,charge,arc,0)
    n++
  }
  function link(a,b){
    const dx=b.x-a.x,dz=b.z-a.z
    const half=Math.hypot(dx,dz)*0.5
    if(half<0.04)return
    mark((a.x+b.x)*0.5,(a.z+b.z)*0.5,0.043,-half,Math.atan2(dx,dz),0,alpha)
  }
  function volley(run,p,first){
    const from=run.sigils.bolt?.strength>0?run.sigils.bolt:run
    const bearing=Math.atan2(first.x-from.x,first.z-from.z)
    const reach=p.range-Math.hypot(from.x-run.x,from.z-run.z)
    const opacity=alpha
    for(let i=0;i<p.count;i++){
      const angle=bearing+p.volley[i].fanOffset
      const x=Math.sin(angle)*reach,z=Math.cos(angle)*reach
      const t=Math.min(1,wallContact(run.walls,from.x,1.04,from.z,from.x+x,1.04,from.z+z,p.radius))
      lane.x=from.x+x*t
      lane.z=from.z+z*t
      alpha=opacity*(i===0||i===p.count-1?.89:.46)
      link(from,lane)
    }
    alpha=opacity
  }
  function chainLink(a,b){
    link(a,b)
    mark(a.x,a.z,CHAIN_RANGE,CHAIN_RANGE,0,Math.PI,0.4*alpha)
    mark(b.x,b.z,b.radius,b.radius,0,Math.PI,alpha)
  }
  function sync(run,show,focus=null){
    n=0
    if(show&&!run.cast){
      for(const id in run.weapons){
        const p=run.profiles[id]
        if(!p.range)continue
        const fixed=id==='orbit'&&!p.cycle
        charge=fixed?0:sat(1-run.cooldowns[id]/(p.cycle||p.cooldown))
        const imminent=smooth((charge-0.60)/0.38)
        alpha=focus===id?.72:focus?.045:fixed?.14:.12+.29*imminent
        tint.set(WEAPONS[id].accent)
        const x=run.x+(p.cycle?run.attackCenter.x:0),z=run.z+(p.cycle?run.attackCenter.z:0)
        mark(x,z,p.range,p.range,guideAngle(run,id),(p.arcRad||Math.PI*2)/2,alpha)
        if((imminent<0.1&&focus!==id&&!manualShot(run,id))||p.cycle||fixed||id==='aura')continue
        const first=aimGuide(run,id,p,end)
        if(!first)continue
        if(id==='bolt'&&p.count>1)volley(run,p,first)
        else if(id!=='slash')link(run,first)
        if(id==='moon_crown')mark(first.x,first.z,p.radius,p.radius,0,Math.PI,.78*alpha)
        if(first===end){
          const radius=id==='meteor'?p.radius:.28
          mark(first.x,first.z,radius,radius,0,Math.PI,.82)
        }
        const jumps=id==='lightning'?p.jumps:p.traits?.storm_arc?1+p.traits.storm_arc.rank:0
        if(jumps){
          tint.set(WEAPONS.lightning.accent)
          linkTargets(run,first,jumps,chainLink)
        }
      }
      for(const h of run.hazards){
        if(h.hazardType!=='lightning')continue
        tint.set(WEAPONS.lightning.accent)
        alpha=0.81
        charge=sat(h.t/h.delay)
        linkTargets(run,h.origin,h.jumps,chainLink)
      }
    }
    mesh.visible=n>0
    meshGeo.instanceCount=n
    if(n)for(const attr of attrs)uploadPrefix(attr,n)
  }
  return {sync,dispose:()=>disposeTree(mesh)}
}
