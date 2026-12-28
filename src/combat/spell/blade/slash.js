import * as T from 'three'
import {sat} from '../../plan.js'
import {createLaunch} from '../launch.js'
import {createRags} from '../rags.js'
import {createSparks} from '../sparks.js'
import {flightTable} from '../table.js'
import {createTrace} from '../trace.js'
import {createSwing} from './swing.js'

// Where the force of a blow goes on to when the blade has stopped.
const throws={
  chain:(e,out)=>out.copy(e.side).multiplyScalar(.8).add(e.heading),
  rise:(e,out)=>out.copy(e.heading).multiplyScalar(.45).setY(1.5),
  plunge:(e,out)=>out.copy(e.heading).setY(-.25),
  drive:(e,out)=>out.copy(e.heading)
}

// The swing of every blade: a wake on the true way of the edge, matter that
// is thrown off its point, light on the floor below it. A slash also throws
// its force on in the direction its name promises.
export function createSlash({group,c,plan,eventsByBeat,colors,tones}){
  const {skin,compact,type,variant}=c,root=new T.Group(),melee=type==='slash'
  root.name='Spell swing'
  group.add(root)
  const swing=createSwing(root,plan,tones,skin,{compact})
  const edge=(b,t,out)=>{
    const x=sat((t-b.cutStart)/(b.cutEnd-b.cutStart))*(b.path.length-1),i=Math.min(Math.floor(x),b.path.length-2)
    return out.lerpVectors(b.path[i].tip,b.path[i+1].tip,x-i)
  }
  const rows=plan.beats.map(b=>{
    const e=eventsByBeat[b.i][0],from=b.cutStart+.3*(b.cutEnd-b.cutStart)
    return {e,b,launch:from,contact:b.cutEnd,finish:b.cutEnd,from,to:b.cutEnd+1.3,size:.3*b.power**.6,at:(t,out)=>edge(b,t,out)}
  })
  const table=flightTable(rows)
  createTrace(root,table,tones,skin,{compact,wide:1.3,low:.7})
  createRags(root,table,tones,skin,{compact,share:.6})
  createSparks(root,table,tones,skin,{compact,share:.8})
  let force=null
  if(melee){
    force=flightTable(plan.beats.map(b=>{
      const e=eventsByBeat[b.i][0],heading=(throws[variant]??throws.chain)(e,new T.Vector3()).normalize()
      const at=e.contact-.025
      return {e:{...e,heading},b,launch:at,contact:at+.05,finish:at+.05,from:at,to:at+.7,size:.5*b.power,weight:b.power,
        at:(t,out)=>out.copy(e.end).addScaledVector(e.heading,-.35)}
    }))
    createLaunch(root,force,tones,skin,{compact,reach:variant==='drive'?1.7:1,share:variant==='drive'?1.6:.8})
  }
  const p=new T.Vector3()
  function update(t,b,tip,light,base){
    swing.update(t,b,base,tip)
    for(const row of table.update(t)){
      const {uHead,uWay,uMood}=table.uniforms,k=row.slot
      edge(row.b,t,p)
      uHead.value[k].set(p.x,p.y,p.z,t-row.launch)
      uWay.value[k].set(row.e.side.x,row.e.side.y,row.e.side.z,1)
      uMood.value[k].set(1,1,0,1)
      if(t<row.finish)light?.(p,5*row.b.power,colors[1],5)
    }
    if(force)for(const row of force.update(t)){
      force.uniforms.uMood.value[row.slot].set(1,1,0,1)
      row.at(t,p)
      force.uniforms.uHead.value[row.slot].set(p.x,p.y,p.z,t-row.launch)
    }
  }
  return {root,table,swing,update}
}
