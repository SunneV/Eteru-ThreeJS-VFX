import * as T from 'three'
import {sat,smooth} from '../plan.js'
import {createArcs} from './arcs.js'
import {createAureole} from './aureole.js'
import {createCrystals} from './crystals.js'
import {createLaunch} from './launch.js'
import {createRags} from './rags.js'
import {flightTable} from './table.js'

const up=new T.Vector3(0,1,0),span=.95

// What stands in the middle of a great blow. The strike has its own splinters
// and flash; this is the body that grows out of it, and it is another one for
// every element: a flower of ice, a ring of wind around nothing, a sun laid on
// the floor, a tide, a hole that takes back what it gave.
// blasts: {e, at (time), point, limit (metres), jets}
export function createBlast(group,blasts,tones,skin,{compact=false}={}){
  const root=new T.Group()
  root.name='Spell blast'
  group.add(root)
  const rows=[],forces=[]
  for(const {e,at,point,limit,jets} of blasts){
    const place=(t,out)=>out.copy(point),base={e,at:place,limit,start:at,launch:at,contact:at+span*.6,finish:at+span,from:at,to:at+span+.9,size:1}
    rows.push({...base,way:skin==='light'?up:e.heading})
    if(skin==='light')rows.push({...base,key:77,way:e.heading,small:.62})
    const push=(heading,power,key)=>forces.push({e:{...e,heading,side:e.side},at:place,launch:at,contact:at+.05,finish:at+.05,from:at,to:at+.7,size:power,weight:power,key})
    push(up,limit*.3,1)
    // A star that dies throws two lances out of its poles.
    if(jets){
      const pole=new T.Vector3().copy(e.side).multiplyScalar(.22).addScaledVector(up,1).normalize()
      push(pole,limit*.62,2)
      push(pole.clone().multiplyScalar(-1).setY(.12).normalize(),limit*.4,3)
    }
  }
  if(!rows.length)return ()=>{}
  const table=flightTable(rows),force=flightTable(forces)
  if(skin==='ice')createCrystals(root,table,tones,{count:compact?20:46})
  else if(skin==='light')createAureole(root,table,tones,{compact})
  createArcs(root,table,tones,skin,{compact,share:skin==='wind'?1.8:1.4})
  if(skin==='eclipse')createRags(root,table,tones,skin,{compact,big:1.2})
  createLaunch(root,force,tones,skin,{compact,cone:1.9,share:1.5,name:'Blast plume'})
  return function update(t){
    for(const row of force.update(t)){
      force.uniforms.uMood.value[row.slot].set(1,1,0,1)
      row.at(t,force.uniforms.uHead.value[row.slot])
    }
    for(const row of table.update(t)){
      const {uHead,uWay,uMood}=table.uniforms,k=row.slot,age=t-row.start,u=sat(age/span),L=row.limit*(row.small??1)
      // It is nearly as big as it will be after two frames, then only drifts.
      const open=1-.8*Math.exp(-age*15)-.2*Math.exp(-age*4),worn=smooth((u-.42)/.58)
      let size=L*open,made=1.1,erosion=worn,heat=1.05*(1-.5*u)+.7*Math.exp(-age*11)
      if(skin==='ice'){size*=.4;made=1.15*sat(age/.16)*(1-smooth((u-.72)/.28));erosion=0}
      else if(skin==='light'){size*=.44;made=1.1*smooth(age/.2)*(1-smooth((u-.55)/.45));erosion=0}
      else if(skin==='wind')size*=.62+.3*u
      else if(skin==='lunar')size*=.5+.26*u
      else if(skin==='eclipse'){size=L*(.52*Math.min(1,open)*(1-smooth((u-.38)/.5)));erosion=0;heat*=1.2}
      const v=uHead.value[k]
      row.at(t,v)
      if(row.way===up)v.y=Math.max(.3,Math.min(v.y,.5))
      v.w=age
      uWay.value[k].set(row.way.x,row.way.y,row.way.z,1+(erosion>.999?1:erosion))
      uMood.value[k].set(u<1?size:0,heat,0,made)
    }
  }
}
