import * as T from 'three'
import {mantle,meteorPoint,meteorRadius,wake} from '../../meteor.js'
import {sat,smooth,stream} from '../../plan.js'
import {createArcs} from '../arcs.js'
import {createAureole} from '../aureole.js'
import {createBlast} from '../blast.js'
import {createHeart} from '../body.js'
import {createCrystals} from '../crystals.js'
import {createGround} from '../ground.js'
import {createRags} from '../rags.js'
import {createSparks} from '../sparks.js'
import {createStrands} from '../strands.js'
import {flightTable} from '../table.js'
import {createFragments} from './fragments.js'

const linger=1.5

// What falls is not one stone in six colours: fire sends a burning rock, ice
// a berg, wind the eye of a storm, light a star, the moon itself comes down,
// and an eclipse drops the hole where the sun has been.
export function createMeteors({group,c,plan,colors,tones}){
  const {skin,compact,variant,shore}=c,comet=variant==='comet',swarm=variant==='cataclysm',root=new T.Group()
  root.name='Meteor invocation'
  group.add(root)
  const rows=[],leads=plan.beats.map(b=>plan.events.find(e=>e.beat===b.i))
  for(const e of leads){
    const b=plan.beats[e.beat],radius=meteorRadius(e),axis=new T.Vector3().subVectors(e.origin,e.landing)
    if(e.groupWard)axis.y-=1.24*radius
    axis.normalize()
    const row={e,b,axis,radius,launch:e.launch,contact:e.strike,finish:e.strike,from:e.launch-.16,to:e.strike+linger,size:.86*radius,
      at:(t,out)=>meteorPoint(e,t,out)}
    rows.push(row)
    if(!swarm)continue
    // The great one does not come alone. The small ones fall beside it, each
    // a little later and from its own side.
    const random=stream(e.seed,531),side=new T.Vector3(axis.y,-axis.x,0).normalize(),cross=new T.Vector3().crossVectors(axis,side)
    for(let i=1;i<(compact?4:7);i++){
      const a=i*2.39996+random()*2,far=radius*(1.7+2.1*random()),late=.05+.05*i+.1*random(),scale=.2+.24*random()
      const aside=new T.Vector3().addScaledVector(side,Math.cos(a)*far).addScaledVector(cross,Math.sin(a)*far)
      const out1=T.MathUtils.clamp(random(),.2,.9)
      const strike=Math.min(e.strike+late,e.strike+.5)
      rows.push({...row,small:true,key:811+i,launch:e.launch+late,contact:strike,finish:strike,from:e.launch+late,to:strike+linger,size:.86*radius*scale,
        at:(t,out)=>{
          meteorPoint(e,Math.min(e.strike,t-late),out).add(aside)
          out.addScaledVector(axis,out1*radius)
          if(!e.groupWard)out.y=Math.max(out.y-(t-strike>-.3?out1*radius*sat((t-strike+.3)/.3):0),.1)
          return out
        }})
    }
  }
  const table=flightTable(rows),options={compact}
  // The rock keeps its crust and its plasma, only fire has them.
  const rocks=swarm?(compact?4:7):1,stone=skin==='fire'?mantle(root,colors,rocks,compact):null
  const crust=stone?root.children.slice(-2):[]
  const plume=wake(root,colors)
  if(skin==='ice')createCrystals(root,table,tones,{count:compact?18:38})
  else if(skin!=='fire')createHeart(root,table,tones,skin,options)
  if(skin==='light')createAureole(root,table,tones,options)
  createArcs(root,table,tones,skin,{compact,share:skin==='wind'?1.6:1})
  createStrands(root,table,tones,skin,{compact,far:comet?3.4:2.3,share:1.3})
  createRags(root,table,tones,skin,{compact,share:skin==='eclipse'?.5:1.2,big:skin==='eclipse'?.6:1.15})
  createSparks(root,table,tones,skin,{compact,share:skin==='eclipse'?.45:1.4})
  const fragments=createFragments(root,colors,skin,compact)
  const high={uFeet:{value:new T.Vector3()}},low={uFeet:{value:new T.Vector3()}}
  const gate=createGround(root,high,tones,skin,{sky:true,span:.7}),mark=createGround(root,low,tones,skin,{span:.16})
  const blast=createBlast(root,leads.filter(e=>!e.groupWard).map(e=>({e:{...e,heading:e.heading},at:e.strike,limit:meteorRadius(e)*3,jets:false,
    point:e.landing.clone().setY(e.landing.y+.5*meteorRadius(e))})),tones,skin,{compact})
  const p=new T.Vector3(),q=new T.Vector3()
  function update(t,b,muzzle,light){
    const e=leads[b.i],row=rows.find(r=>r.e===e&&!r.small),{axis,radius}=row,age=t-e.strike,elapsed=t-e.launch
    root.visible=t>=b.ready&&age<1.78
    if(!root.visible){table.update(-1);return}
    const fall=sat(elapsed/(e.strike-e.launch)),grow=smooth((elapsed+.16)/.38),heat=smooth((elapsed+.05)/.87)
    meteorPoint(e,t,p)
    // The sky opens before it comes and closes behind it.
    high.uFeet.value.copy(e.origin)
    gate.update(t,smooth((elapsed+.75)/.8),elapsed-.55,(3+2.4*smooth((elapsed+.5)/.6))*radius**.8,e.seed)
    low.uFeet.value.copy(e.landing)
    mark.update(-t*.8,e.groupWard?0:smooth((elapsed+.3)/1.2)*(.35+.65*fall*fall),age+.05,2.9*radius,e.seed+9)
    const fade=1-smooth(age/(e.groupWard?.29:.12))
    for(const part of crust)part.visible=elapsed>-.16
    if(stone){
      stone.seed.value=e.seed%811*.037
      stone.clock.value=t
      stone.heat.value=.23+.77*heat
      let i=0
      for(const r of rows)if(r.e===e){
        const own=1-smooth((t-r.contact)/.12)
        r.at(t,q)
        stone.heads.value[i].set(q.x,q.y,q.z,own)
        stone.roots.value[i].set(0,0,t-r.contact,(r.small?1.1*r.size*smooth((t-r.launch)/.3):radius*grow)*(r.small?own:fade))
        stone.tails.value[i++].set(-axis.x,-axis.y,-axis.z,1)
      }
    }
    // A thin smoke holds the wake together; the strands are drawn over it.
    plume(p,axis,radius*(skin==='fire'?1:.8),radius*(2+heat*(comet?13:9)),t,grow*(.2+.8*heat)*(skin==='fire'?.8:.34)*(1-smooth(age/.4)))
    fragments(t,e,p,axis,radius,grow*fade,comet&&!e.groupWard&&Number.isFinite(shore)?shore:undefined)
    for(const row of table.update(t)){
      const {uHead,uWay,uMood}=table.uniforms,k=row.slot,own=t-row.launch
      row.at(t,q)
      uHead.value[k].set(q.x,q.y,q.z,own)
      uWay.value[k].set(-row.axis.x,-row.axis.y,-row.axis.z,1)
      uMood.value[k].set(row.small?smooth(own/.3):grow,(row.small?.62:.8)+.45*heat,0,skin==='lunar'?.2+.8*fall:1.1*sat((own+.16)/.5))
    }
    blast(t)
    if(t>=e.launch&&t<e.strike)light?.(p,32*grow,colors[1],11)
    if(age>=0&&age<.6)light?.(q.copy(e.landing).setY(1.2),40*(1-smooth(age/.6)),colors[2],13)
  }
  return {root,table,update}
}
