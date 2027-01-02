import {contacts} from '../../../src/engine/events/index.js'
import {gpuTimer} from '../perfStage.js'
import {amount,contrastOf,difference,fingerprint,frameStats,outside,overlap} from './frame.js'

// Looks at one effect the way a careful viewer does: the whole take in small
// steps, chosen moments up close, the best moment from every side, and other
// seeds. Returns numbers only, and a sheet of pictures on request.
const scan=[96,54],shot=[256,144],angle=[160,90],film=[1280,720],tile=[240,135]
const wide=2.5
const round=n=>+n.toFixed(5)
const tidy=stats=>Object.fromEntries(Object.entries(stats).map(([key,value])=>
  [key,Array.isArray(value)?value.map(round):typeof value==='number'?round(value):value]))

export const sides=[['front',0],['right',90],['back',180],['left',270],['top',0]]

function reader(width,height){
  const canvas=document.createElement('canvas')
  canvas.width=width;canvas.height=height
  const context=canvas.getContext('2d',{willReadFrequently:true})
  return image=>{
    context.clearRect(0,0,width,height)
    context.drawImage(image,0,0)
    return context.getImageData(0,0,width,height)
  }
}

// Turns the resting camera around its target. The next begin() restores it.
function turn({camera,controls},eye,degrees,top){
  const target=controls.target,x=eye.x-target.x,y=eye.y-target.y,z=eye.z-target.z
  const angle=degrees*Math.PI/180,cos=Math.cos(angle),sin=Math.sin(angle)
  const far=Math.hypot(x,y,z),flat=Math.hypot(x,z)
  const height=top?far*Math.cos(.16):y,reach=top?far*Math.sin(.16)/flat:1
  camera.position.set(target.x+(x*cos+z*sin)*reach,target.y+height,target.z+(z*cos-x*sin)*reach)
  camera.lookAt(target)
  camera.updateMatrixWorld()
}

function walk(frame,read,duration,loop){
  // Two steps past the end of a loop show its seam like any other step.
  const count=Math.min(200,Math.max(24,Math.ceil(duration*24))),step=duration/count
  const rows=[],changes=[]
  const [w,h]=scan
  let last=null,cpu=[]
  for(let i=0;i<count+(loop?3:0);i++){
    const t=loop||i<count-1?(i+.5)*step:duration-.0005
    const start=performance.now()
    const image=frame(t)
    cpu.push(performance.now()-start)
    const contrast=contrastOf(read(image))
    rows.push({t,...amount(contrast,w,h)})
    if(last)changes.push(difference(last,contrast))
    last=contrast
  }
  cpu=cpu.slice(2).sort((a,b)=>a-b)
  return {count,step,rows,changes,cpu:cpu[cpu.length>>1]??0}
}

// Up to seven moments between the first and the last visible one.
function moments({rows,count},duration,hits){
  const take=rows.slice(0,count),seen=take.filter(row=>row.coverage>.0008)
  if(!seen.length)return {times:[.15,.4,.65,.9].map(p=>p*duration),peak:duration*.5,second:duration*.8,seen:null}
  const first=seen[0].t,last=seen.at(-1).t,span=last-first
  const peak=seen.reduce((a,b)=>b.energy>a.energy?b:a).t
  const apart=seen.filter(row=>Math.abs(row.t-peak)>.18*duration)
  const second=apart.length?apart.reduce((a,b)=>b.energy>a.energy?b:a).t:peak
  const wanted=[...[.04,.25,.5,.75,.96].map(p=>first+p*span),...hits.slice(0,2).map(hit=>Math.min(duration-.001,hit+.04))]
  const times=[peak,...second===peak?[]:[second]]
  for(const t of wanted)if(times.every(other=>Math.abs(other-t)>.02*duration))times.push(t)
  times.sort((a,b)=>a-b)
  return {times,peak,second,seen:[first,last]}
}

async function price(batch,t){
  const {renderer}=batch.profileContext(),{info}=renderer
  const auto=info.autoReset,gpu=[]
  batch.frame(t)
  try{
    info.autoReset=false
    for(let i=0;i<3;i++){
      const timer=gpuTimer(renderer.getContext())
      info.reset()
      timer.begin()
      try{batch.frame(t)}finally{timer.end()}
      const ms=await timer.result()
      if(ms!=null)gpu.push(ms)
    }
    const {calls,triangles}=info.render
    return {calls,triangles,gpu:gpu.length?round(Math.min(...gpu)):null}
  }finally{info.autoReset=auto}
}

// A block that brings its own camera is drawn from there, whatever the stage does.
function ownCamera(instance){
  let found=false
  instance?.group?.traverse(o=>{found||=!!o.userData.blockCamera})
  return found
}

// `started` is the time before the effect was built.
export async function survey({stage,prepare,settings,doc=null,duration:asked,seeds=[],sheet=false,started=performance.now()}){
  // A document keeps its own length and lets its clock run on. The editor wraps it.
  const instance=stage.getSceneInstance(),duration=instance?.duration??asked,held=ownCamera(instance)
  const {camera,controls}=stage
  let batch
  const begin=(size,transparent)=>{
    batch?.close()
    batch=stage.beginCapture(...size,transparent)
    return batch
  }
  const readShot=reader(...shot as Parameters<typeof reader>),readAngle=reader(...angle as Parameters<typeof reader>)
  try{
    begin(scan,true).frame(.0001)
    const ready=performance.now()-started
    const hits=doc&&!doc.render?[]:contacts(settings).map(hit=>hit.at*duration)
    const take=walk(t=>batch.frame(instance?t%duration:t),reader(...scan as Parameters<typeof reader>),duration,!!settings.repeat)
    const plan=moments(take,duration,hits)

    begin(shot,true)
    const frames=[],prints=[]
    for(const t of plan.times){
      const picture=readShot(batch.frame(t)),contrast=contrastOf(picture)
      const lit=readShot(batch.frame(t,{black:true})),stats=frameStats(picture,contrast,lit)
      if(t===plan.peak||t===plan.second)prints.push(btoa(String.fromCharCode(...fingerprint(lit))))
      const [w,h]=shot
      camera.setViewOffset(w,h,w*(1-wide)/2,h*(1-wide)/2,w*wide,h*wide)
      camera.updateProjectionMatrix()
      stats.outside=outside(contrastOf(readShot(batch.frame(t))),w,h,1/wide)
      camera.clearViewOffset()
      camera.updateProjectionMatrix()
      frames.push({t:round(t),...tidy(stats)})
    }

    begin(angle,true)
    const eye=camera.position.clone(),views=[]
    let front=held?contrastOf(readAngle(batch.frame(plan.peak))):null
    for(const t of held?[]:new Set([plan.peak,plan.second])){
      const seen=new Map()
      for(const [name,degrees] of sides){
        turn(stage,eye,degrees,name==='top')
        const contrast=contrastOf(readAngle(batch.frame(t))),{coverage,energy}=amount(contrast,...angle as [number,number])
        seen.set(name,contrast)
        views.push({t:round(t),name,coverage:round(coverage),energy:round(energy)})
      }
      camera.position.copy(eye);camera.lookAt(controls.target);camera.updateMatrixWorld()
      const [w]=angle,[a,b,c]=['front','right','back'].map(name=>seen.get(name))
      front??=a
      Object.assign(views.at(-5),{back:round(overlap(a,c)),mirrored:round(overlap(a,c,w)),
        side:round(overlap(a,b)),own:round(overlap(a,a,w))})
    }

    // The studio picture at film size, for the cost of the busiest moment.
    begin(film,false)
    const cost=await price(batch,plan.peak)

    const pictures=sheet?contactSheet():null
    const changed=[]
    for(const seed of seeds){
      batch?.close();batch=null
      prepare({...settings,seed},doc&&{...doc,seed})
      const contrast=contrastOf(readAngle(begin(angle,true).frame(plan.peak)))
      changed.push(round(difference(front,contrast)))
      if(pictures&&changed.length===1)pictures.add(begin(tile,false).frame(plan.peak),7)
    }
    function contactSheet(){
      const canvas=document.createElement('canvas'),[w,h]=tile
      canvas.width=4*w;canvas.height=2*h
      const context=canvas.getContext('2d')
      const add=(image,index)=>context.drawImage(image,index%4*w,Math.floor(index/4)*h)
      const [first,last]=plan.seen??[0,duration],span=last-first
      begin(tile,false)
      const eye=camera.position.clone()
      for(const [index,[name,degrees]] of [sides[0],sides[1],sides[4]].entries()){
        turn(stage,eye,degrees,name==='top')
        add(batch.frame(plan.peak),4+index)
      }
      if(!doc||doc.level==='effect'){
        batch.close();batch=null
        prepare({...settings,viewMode:'cinema',shot:'auto'},doc)
        begin(tile,false)
      }
      for(const [index,t] of [first+.1*span,first+.36*span,plan.peak,first+.8*span].sort((a,b)=>a-b).entries())add(batch.frame(t),index)
      return {add,url:()=>canvas.toDataURL('image/jpeg',.86)}
    }
    return {
      duration:round(duration),loop:!!settings.repeat,hits:hits.map(round),peak:round(plan.peak),seen:plan.seen?.map(round)??null,
      step:round(take.step),energy:take.rows.map(row=>round(row.energy)),coverage:take.rows.map(row=>round(row.coverage)),
      changes:take.changes.map(round),frames,prints,views,seeds:changed,
      cost:{...cost,cpu:round(take.cpu),ready:Math.round(ready)},
      ms:Math.round(performance.now()-started),sheet:pictures?.url().split(',')[1]??null
    }
  }finally{
    camera.clearViewOffset?.()
    batch?.close()
  }
}
