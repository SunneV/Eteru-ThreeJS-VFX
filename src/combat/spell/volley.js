import * as T from 'three'
import {missilePoint,missedTail} from '../flight.js'
import {flightPhase,sat,smooth} from '../plan.js'
import {createArcs} from './arcs.js'
import {createHeart} from './body.js'
import {createCrystals} from './crystals.js'
import {createLaunch} from './launch.js'
import {createRags} from './rags.js'
import {createSparks} from './sparks.js'
import {createStrands} from './strands.js'
import {flightTable} from './table.js'
import {createTrace} from './trace.js'

const linger=1.2,notes=9
const up=new T.Vector3(0,1,0)

// How a formation holds its pieces while they wait: a crown points outwards
// and turns as one, a fan opens from one hand, rain already looks down.
const poses={
  crown:(e,centre,t,out)=>out.subVectors(e.origin,centre).setY(0).applyAxisAngle(up,.5*Math.sin(t*2.6)).normalize().addScaledVector(up,1.1),
  fan:(e,centre,t,out)=>out.subVectors(e.origin,centre).addScaledVector(up,.5+.12*Math.sin(t*7+e.index)),
  rain:(e,centre,t,out)=>out.set(.05*Math.sin(t*5+e.index),-1,.05*Math.cos(t*4+e.index))
}

export function createVolleys({group,c,plan,cast,eventsByBeat,colors,tones}){
  const {skin,compact,variant}=c,root=new T.Group()
  root.name='Spell volley'
  group.add(root)
  const p=new T.Vector3(),q=new T.Vector3()
  // The pieces are poured out of the staff, so its way is noted once.
  const pours=plan.beats.map(b=>{
    const from=b.release-Math.min(.53,b.release-b.ready),points=[]
    for(let i=0;i<notes;i++){cast.poseHero(from+(b.release-from)*i/(notes-1),b);points.push(cast.hero.point('staff_orb'))}
    return {from,points}
  })
  const poured=(b,t,out)=>{
    const {from,points}=pours[b.i],x=sat((t-from)/Math.max(.001,b.release-from))*(notes-1),i=Math.min(Math.floor(x),notes-2)
    return out.lerpVectors(points[i],points[i+1],x-i)
  }
  const centres=eventsByBeat.map(shots=>shots.reduce((v,e)=>v.addScaledVector(e.origin,1/shots.length),new T.Vector3()))
  const rows=plan.events.filter(e=>!e.secondary).map(e=>{
    const b=plan.beats[e.beat],born=b.release-Math.min(.53,b.release-b.ready)+.19*e.index/c.shots,finish=e.contact+(e.defense==='evade'?missedTail:0)
    return {e,b,born,launch:born,contact:e.contact,finish,from:born,to:finish+linger,size:.27*e.radius,at(t,out){
      if(t>=e.launch)return missilePoint(e,'volley',t,out)
      const k=1-(1-sat((t-born)/Math.min(.39,Math.max(.05,e.launch-born))))**2.4
      poured(b,t,out).lerp(e.origin,k)
      out.y+=.45*Math.sin(k*Math.PI)
      return out
    }}
  })
  const table=flightTable(rows),few={compact,share:.42}
  const leaves=flightTable(plan.events.filter(e=>!e.secondary).map(e=>({e,launch:e.launch,contact:e.launch+.05,finish:e.launch+.05,from:e.launch,to:e.launch+.6,
    size:.2*e.radius,weight:e.radius,at:(t,out)=>out.copy(e.origin)})))
  if(skin==='ice')createCrystals(root,table,tones,{count:compact?7:13})
  else createHeart(root,table,tones,skin,{compact:true})
  // The floor answers only to what flies along it, not to what hangs above.
  const along=variant==='rain'?null:flightTable(rows.map(row=>({...row,launch:row.e.launch,from:row.e.launch})))
  if(along)createTrace(root,along,tones,skin,{compact:true,wide:1.3,low:.6,pool:.45})
  createStrands(root,table,tones,skin,{...few,far:variant==='rain'?1.7:1.15,fat:1.05})
  createRags(root,table,tones,skin,{...few,share:.3})
  createArcs(root,table,tones,skin,{...few,share:skin==='wind'?.8:.34})
  createSparks(root,table,tones,skin,{...few,share:.35})
  createLaunch(root,leaves,tones,skin,{compact,reach:.3,share:.36})
  function update(t,b,muzzle,light){
    for(const row of leaves.update(t)){
      leaves.uniforms.uMood.value[row.slot].set(1,1,0,1)
      row.at(t,leaves.uniforms.uHead.value[row.slot])
    }
    if(along)for(const row of along.update(t)){
      const {uHead,uMood}=along.uniforms
      row.at(t,p)
      uHead.value[row.slot].set(p.x,p.y,p.z,t-row.launch)
      uMood.value[row.slot].set(1,1.1,0,1)
    }
    for(const row of table.update(t)){
      const {e,slot}=row,{uHead,uWay,uMood}=table.uniforms,waits=t<e.launch,age=t-e.launch
      row.at(t,p)
      if(waits){
        poses[variant](e,centres[row.b.i],t,q).normalize()
        // Just before it goes it turns its point to the target.
        q.lerp(e.heading,smooth((age+.13)/.11)).normalize()
      }else{
        row.at(Math.min(t+.006,row.finish),q)
        q.sub(p)
        if(q.lengthSq()<1e-9)q.copy(e.heading)
        q.normalize()
      }
      const grown=smooth((t-row.born)/.3),u=flightPhase(e,t)
      const size=waits?grown*(.78-.18*smooth((age+.16)/.1)):1+.5*Math.exp(-age*10)*Math.cos(age*22)
      uHead.value[slot].set(p.x,p.y,p.z,t-row.born)
      uWay.value[slot].set(q.x,q.y,q.z,1)
      uMood.value[slot].set(size,waits?.5+.45*grown+.4*smooth((age+.12)/.12):1.05+.6*Math.exp(-age*12),0,skin==='lunar'?(waits?.12:.2+.8*u):1.05*grown)
      // Six lights are all there are, so only every fourth piece brings one.
      if(t<row.finish&&e.index%4===0)light?.(p,waits?1.5*grown:4*e.radius,colors[1],5)
    }
  }
  return {root,table,update}
}
