import {createVolumes} from './magicVolumes.js'
import {createStrokes} from './magicStrokes.js'
import {createEmblems} from './magicEmblems.js'
import {createMagicDraw} from './magicMaterials.js'
import * as T from 'three'
import {createFilaments} from './filaments.js';
import {classicHash} from './period.js'
import {magicShape} from './magicShapes.js'

/**
 * Non-particle layers. Every animation can be evaluated at any absolute time.
 * Volumes and decals share palette uniforms. Streaks are one indexed mesh per
 * emitter, expanded perpendicular to their tangent in camera space.
 */
export function magic(group,recipe) {
  const {kind,colors,style='stylized',seed=1,density=1,turbulence=1,mod=false}=recipe;
  const shape=magicShape(kind)
  const {min,max,PI}=Math,tau=2*PI
  const fract=x=>x-Math.floor(x), hash=x=>classicHash(seed,x);
  let stream=0;
  const rnd=()=>hash(++stream), clamp=x=>max(0,min(1,x));
  const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
  const wrap=(t,period=1,offset=0)=>fract(t/period+offset);
  const root=new T.Group();
  group.add(root);
  let anchor=null;
  const attach=()=>anchor={point:new T.Vector3(),back:new T.Vector3(0,1,0),strength:1};
  const cinematic=style==='cinematic',lod=recipe.lod||0,detail=lod<2&&recipe.quality!=='eco';
  const action=[],toon=style==='toon'?1:(style==='natural'||cinematic)?0:.44;
  const push=f=>action.push(f), child=(parent=root)=>{const a=new T.Group();parent.add(a);return a};
  const u=value=>({value});
  const base={
    c0:u(new T.Color(colors[0])),c1:u(new T.Color(colors[1])),c2:u(new T.Color(colors[2])),
    tm:u(0),mode:u(toon),turb:u(turbulence),wind:u(new T.Vector2()),variation:u(rnd()*8+1)
  };
  const draw=createMagicDraw({root,cinematic,detail,u,base})
  const filaments=createFilaments({draw,recipe,hash,detail,root});
  const opacity=(obj,x)=>obj.material.uniforms.alpha.value=x;
  const plane=(size,frag,parent,order)=>draw(new T.PlaneGeometry(size,size),frag,{parent,order});
  const {glint,pool,waves,seal}=createEmblems({recipe,seed,ease,wrap,root,cinematic,push,u,draw,opacity,plane})
  const {ribbons,suspension}=createStrokes({recipe,style,density,mod,shape,hash,root,cinematic,lod,detail,push,u,draw})
  const {core,swirl,pillar,pressure}=createVolumes({recipe,seed,shape,tau,hash,clamp,root,cinematic,lod,detail,push,u,draw,opacity,ribbons})
  const context={
    shape,colors,style,seed,density,turbulence,mod,tau,fract,hash,rnd,clamp,
    ease,wrap,root,attach,cinematic,detail,push,child,u,draw,filaments,opacity,
    plane,glint,pool,waves,seal,ribbons,suspension,core,swirl,pillar,recipe,group
  }
  shape?.build(context)
  if(!mod&&!recipe.loop&&recipe.shieldMode!=='still')shape?.contact?.(context,pressure)
  const update=(t,wx=0,wz=0)=>{
    base.tm.value=t;
    base.wind.value.set(wx,wz);
    for(let j=0;j<action.length;j++)action[j](t,wx,wz);
  };
  // Keep the modifier's origin on the moving tip, even when seeking or pausing.
  if(anchor) update.bindLayer=(type,node)=>{
    const ratio={flame:.57,smoke:.56,sparks:.61,motes:.64,stars:.57,bolt:.41}[type];
    if(!ratio)return;
    const up=new T.Vector3(0,1,0);
    push(()=>{
      node.position.copy(anchor.point);
      node.quaternion.setFromUnitVectors(up,anchor.back);
      node.scale.setScalar(Math.max(.001,ratio*anchor.strength));
    });
  };
  return update;
}
