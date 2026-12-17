import {forceStage,frontierScore} from '../../packs/frontier/score.js'
import {prismScore} from '../../packs/prism/score.js'
import {psycheScore} from '../../packs/psyche/score.js'
import {cataclysmClock} from '../../effects/collections/cataclysm.js'

// Positions on the stage are in metres. Convert contacts to a view-space
// impulse, conserving opposite directions when simultaneous attacks meet.
const decay={cut:.16,impact:.22,blast:.36,wave:.34,quake:.4,splash:.25}
const limit=x=>Math.min(1,Math.max(-1,x))
const noop=()=>{}
export function forceEvents(s){
  if(s.loop)return []
  const events=[]
  const add=(at,type,amount,x=0,y=0)=>{
    if(!(at>0&&at<1)||amount<.2)return
    const power=Math.min(1.5,amount)
    events.push({at,type,power,span:decay[type]*(.7+.3*power),x:limit(x),y:limit(y)})
  }
  if(s.kind==='cataclysm'){
    const v=s.variant??s.id-1501,i=Math.floor(v/12),water=v%12===6
    const {peak,height,bend,shards}=cataclysmClock(s)
    // The style eases the score clock. Invert that motion to get the moment
    // of contact in playback time instead of using shader time directly.
    const warp=p=>{
      let x=p
      for(let j=0;j<4&&bend;j++){
        const a=x*2*Math.PI
        x-=(x+bend*Math.sin(a)-p)/(1+bend*2*Math.PI*Math.cos(a))
      }
      return x
    }
    const land=(p,power,x=0)=>add(warp(p),water?'splash':'impact',power,x,-.9)
    const type=['blast','quake','quake','impact','blast','wave','quake','blast','quake','wave',
      'quake','impact','blast','impact','wave','impact','blast','quake','blast','blast'][i]
    const power=[1.29,1.08,1.49,1.18,1.33,.87,1.17,1.19,1.09,.93,1.17,1.12,1.1,1.11,1.12,1.27,1.14,1.43,1.5,1.47][i]
    add(warp(peak),water&&height<.5?'splash':type,power,i===12?.93:0,(height-2.1)*.52)
    if(i===2){
      // These eleven meteors survive the lowest density budget.
      for(let j=0;j<11;j++)land(.289+.39*shards[j][0],.25+.24*shards[j][3],2*shards[j][1]-1)
    }else if(i===3){
      for(const j of [0,6,12])land(.394+j*.014,.42,Math.cos(j*2*Math.PI/15))
    }else if(i===8){
      for(let j=0;j<23;j+=3)land(.21*shards[j][0],.31,Math.cos(j*2*Math.PI/23))
    }else if(i===10){
      for(let j=0;j<9;j+=3)land(.199+j*.04,.44,(j-4)*.25)
    }else if(i===12){
      // Inverse smoothstep of the orbital sweep's progress.
      for(const u of [.1666666667,.5,.8333333333])land(.74*(.5-Math.sin(Math.asin(1-2*u)/3)),.45,2*u-1)
    }else if(i===14){
      for(let j=0;j<21;j+=4)land(.14*shards[j][1],.32)
    }else if(i===15)add(warp(.71),'blast',1.33,0,.34)
    else if(i===17)for(const j of [2,5,8])add(warp(.041*j),'quake',.46,0,.64)
    else if(i===19)for(const j of [0,4,8])land(.37+.028*j,.5,Math.cos(j*Math.PI/8))
  }else if(s.kind==='rift'){
    const form=Math.floor((s.variant??s.id-2501)/10)
    // Only the violent tear, pressure crests and collapse have a recoil.
    // Permanent openings and quiet reveals have no physical contacts.
    if(form===1)add(.255,'cut',.65,.74,.68)
    if(form===3)for(const j of [1,2])add(Math.PI*(.5+2*j)/27,'wave',j===1?.46:.39)
    if(form===5)add(.83,'wave',.52,-.41,-.32)
    if(form===7){add(.255,'wave',.66,.22,.61);add(.83,'wave',.37,-.21,-.43)}
  }else if(['frontier','prism','psyche'].includes(s.kind)){
    // Read only contact primitives. No particle, geometry, material or texture
    // allocation is needed. A roar releases after the beam has crossed the gap.
    const stage=forceStage(),water=s.element==='Woda'
    const hit=(t,o=stage.G,m=1,d=[0,0],kind)=>{
      const ground=o[1]<.3
      const type=water&&ground?'splash':kind||(m>1.3?'blast':ground&&m>1.08?'quake':'impact')
      add(t/100,type,m*(ground?.79:.69),d[0]*.28+o[0]*.27,ground?-.93:d[1]*.26+(o[1]-2.12)*.41)
    }
    const tools={...stage,hit,random:()=>.5,
      path:noop,arc:noop,line:noop,circle:noop,spiral:noop,zap:noop,puff:noop,solid:noop,
      rock:noop,dust:noop,fissure:noop,wall:noop,lasso:noop,eddy:noop,slide:noop,panel:noop,
      burst:(t,p,m=1)=>hit(t,p,m*1.14,undefined,'quake'),
      roar:(t,p,q,m=1)=>hit(t+15,q,m,[q[0]-p[0],q[1]-p[1]],q[1]<.3?'impact':'wave')}
    if(s.kind==='frontier')frontierScore(s.variant??s.id-3001,tools)
    else if(s.script)(s.kind==='prism'?prismScore:psycheScore)(s.script,tools)
  }
  // Opposing contacts on one frame and clusters of micro-impacts should not
  // generate several additive camera kicks. Prefer the strongest actual beat.
  const selected=[]
  for(const event of events.sort((a,b)=>b.power-a.power)){
    const gap=s.kind==='cataclysm'?.365:.185
    const near=selected.find(e=>Math.abs(e.at-event.at)*(s.duration||3)<gap)
    if(!near)selected.push(event)
    else if(Math.abs(near.at-event.at)<.004){
      near.x=(near.x+event.x)*.5
      near.y=(near.y+event.y)*.5
    }
  }
  return selected.sort((a,b)=>a.at-b.at)
}
