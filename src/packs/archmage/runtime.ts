import {Group,Quaternion,Vector3} from 'three'
import '../../blocks/spells.js'
import '../../blocks/impact.js'
import '../../blocks/cinematic.js'
import {blockBuilderOf,createBlockContext,defaultsForBlock} from '../../core/blocks.js'
import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {travelGain} from '../../engine/impactMotion.js'
import {decide} from './decide.js'
import {spells} from './spells.js'

const spellOf=s=>spells[s.variant]??spells[0]
const choices=s=>decide(s.seed??s.id,spellOf(s),s)
const strength=['power','intensity']
const ahead=new Vector3(1,0,0)

// One layer of a spell. Its block thinks in its own seconds and asks for its
// two ends by name, in the space of the whole spell.
function mount(root,recipe,v,layer,index,lights){
  const holder=new Group(),{block,at:[start,end],place=[0,0,0],from,to,facing,yaw=0,scale=1,palette,params}=layer,span=end-start
  const spot={from,to},point=new Vector3(),known=defaultsForBlock(block)
  const placeOf=(spot,t)=>{
    const [x,y,z]=typeof spot==='function'?spot(t):spot
    return point.set(x*v.reach,y,z)
  }
  const force=Object.fromEntries(strength.filter(k=>k in known).map(k=>[k,Math.min(k==='power'?3:2,(params[k]??known[k])*v.power)]))
  holder.name=block.replace('blk-','')
  if(facing)holder.quaternion.copy(new Quaternion().setFromUnitVectors(ahead,new Vector3(...facing).normalize()))
  else holder.rotation.y=yaw
  holder.scale.setScalar(scale)
  root.add(holder)
  const sample=(name,t)=>{
    return spot[name]?root.localToWorld(placeOf(spot[name],t)).toArray():null
  }
  const ctx=createBlockContext({group:holder,palette:palette??recipe.colors,seed:((recipe.seed??recipe.id)+index*977)>>>0,
    lod:recipe.quality==='eco'?Math.max(2,recipe.lod|0):recipe.lod|0,style:recipe.style??'cinematic',duration:span,
    anchors:{sample,get:name=>sample(name,0),set(){}},emitLight:light=>lights.push(light)})
  const inst=blockBuilderOf(block)(ctx,{...known,...params,...force,...(from&&{from:'from'}),...(to&&{to:'to'})})
  const extra={duration:span,when:t=>t+start}
  return {
    tick(t,wx,wz){
      const local=t-start,on=local>=0&&local<span
      holder.visible=on
      if(!on)return
      holder.position.copy(placeOf(place,t))
      inst.update(local,{...extra,wx,wz,t:local,tScene:t})
    },
    dispose(){
      inst.dispose?.()
      holder.removeFromParent()
    }
  }
}

function render(root,recipe){
  const spell=spellOf(recipe),v=choices(recipe),lights=[],layers=spell.build(v).map((layer,i)=>mount(root,recipe,v,layer,i,lights))
  const pace=spell.duration/(recipe.duration||spell.duration)
  const tick=(t,wx=0,wz=0)=>{
    root.updateWorldMatrix(true,false)
    lights.length=0
    for(const layer of layers)layer.tick(t*pace,wx,wz)
    // The stage has one lamp. It stands where the spell is brightest.
    // Its blocks ask for their ends in the space of the world.
    const best=lights.reduce((best,l)=>l.intensity>(best?.intensity??0)?l:best,null)
    root.userData.light=best&&{...best,world:true}
  }
  tick.dispose=()=>{for(const layer of layers)layer.dispose()}
  return tick
}

const smooth=u=>u*u*(3-2*u)
// The camera runs through the marks of the spell and turns round with it.
function frame(s,p){
  const camera=spellOf(s).camera as [time:number,eye:number[],aim:number[],lens:number][],v=choices(s),calm=s.viewMode==='normal'?0:Math.min(1,travelGain(s))
  let i=1
  while(i<camera.length-1&&camera[i][0]<p)i++
  const [a,b]=[camera[i-1],camera[i]],u=smooth(Math.min(1,Math.max(0,(p-a[0])/(b[0]-a[0]))))
  const wide=camera.reduce((far,k)=>Math.hypot(...k[1])>Math.hypot(...far[1])?k:far)
  const mix=(x,y,k)=>x+(y-x)*k,part=(n:1|2)=>a[n].map((x,j)=>mix(wide[n][j],mix(x,b[n][j],u),calm))
  const lens=mix(wide[3],mix(a[3],b[3],u),calm),far=(spellOf(s).shot?v.reach:s.spellReach??1)*(s.girth??1)
  const [ex,ey,ez]=part(1),[ax,ay,az]=part(2),eye=[ex*far*v.turn,ey*Math.sqrt(far),ez*far],aim=[ax*far*v.turn,ay,az*far]
  return {eye,aim,lens,bank:0,rush:0,half:Math.hypot(...eye.map((x,j)=>x-aim[j]))*Math.tan(lens*Math.PI/360),fitAspect:1.5,reach:17.5}
}
const camera={story:true,rail:true,frame,overview:s=>frame({...s,viewMode:'normal'},0),shots:s=>s.phases??[[0,'Gather']],cuts:()=>[]}

export default definePackRuntime({key:'archmage',kinds:[defineRuntime({kind:'archmage',render,camera,look:{glow:2,light:6},loopRestart:true})]})
