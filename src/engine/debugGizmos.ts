import {colors} from './gizmoColors.js'
import * as T from 'three'
import {disposeChildren} from '../core/dispose.js'
import {planPaths,positionAt,sceneSpawnPaths} from '../core/ballistics.js'
import {createDebugMarkers} from './debugMarkers.js'

function snapshotTree(group){
  if(!group)return []
  group.updateMatrixWorld(true)
  const snap=[]
  const walk=(o,branchVis)=>{
    const vis=branchVis&&Boolean(o.visible)
    snap.push({
      name:o.name||o.type,
      visible:Boolean(o.visible),
      effectiveVisible:vis,
      pos:[o.position.x,o.position.y,o.position.z],
      rot:[o.rotation.x,o.rotation.y,o.rotation.z],
      scl:[o.scale.x,o.scale.y,o.scale.z],
      mw:Array.from(o.matrixWorld.elements)
    })
    for(const c of o.children)walk(c,vis)
  }
  walk(group,true)
  return snap
}

export function checkSeekDeterminism(target,duration=4,{t1,t2,restoreAt=0,epsilon=1e-4}:{t1?:number,t2?:number,restoreAt?:number,epsilon?:number}={}){
  if(!target||typeof target.update!=='function'){
    return {ok:false,t1:0,t2:0,maxDelta:Infinity,comparedNodes:0,mismatches:['No active simulation instance'],summary:'No active instance',issue:{code:'noInstance'}}
  }
  const span=Math.max(0.4,Number(duration)||4)
  const a=Number.isFinite(t1)?t1:+(span*0.37).toFixed(4)
  const b=Number.isFinite(t2)?t2:+(span*0.81).toFixed(4)

  target.update(0)
  target.update(a)
  const snapA=snapshotTree(target.group)
  const diagA=target.getDiagnostics?JSON.stringify(target.getDiagnostics()):null
  const layersA=target.layers?JSON.stringify(target.layers.map(l=>({as:l.as,u:l.u,active:l.active}))):null

  target.update(b)
  target.update(0)
  target.update(a)
  const snapB=snapshotTree(target.group)
  const diagB=target.getDiagnostics?JSON.stringify(target.getDiagnostics()):null
  const layersB=target.layers?JSON.stringify(target.layers.map(l=>({as:l.as,u:l.u,active:l.active}))):null

  target.update(restoreAt)

  let maxDelta=0
  const mismatches=[]
  // Keep the text report for API consumers and identify the first failure
  // separately so a debugger can describe it in the active UI language.
  let issue
  const count=Math.min(snapA.length,snapB.length)
  if(snapA.length!==snapB.length){
    issue={code:'countMismatch',values:{first:snapA.length,second:snapB.length}}
    mismatches.push(`Node count mismatch: ${snapA.length} vs ${snapB.length}`)
  }
  for(let i=0;i<count;i++){
    const sa=snapA[i],sb=snapB[i]
    if(sa.visible!==sb.visible){
      issue??={code:'visibilityMismatch',values:{name:sa.name,first:sa.visible,second:sb.visible}}
      mismatches.push(`${sa.name} visibility ${sa.visible} != ${sb.visible}`)
    }
    if(!sa.effectiveVisible&&!sb.effectiveVisible)continue
    for(let j=0;j<16;j++){
      const d=Math.abs(sa.mw[j]-sb.mw[j])
      if(!Number.isFinite(d)){
        maxDelta=Infinity
        issue??={code:'matrixError',values:{name:sa.name}}
        mismatches.push(`${sa.name} non-finite matrix element`)
        break
      }
      if(d>maxDelta)maxDelta=d
    }
  }
  if(diagA!==diagB){
    issue??={code:'sceneError'}
    mismatches.push('Scene diagnostics diverged across seek')
  }
  if(layersA!==layersB){
    issue??={code:'compositionError'}
    mismatches.push('Composition layer progress diverged across seek')
  }
  if(maxDelta>epsilon){
    issue??={code:'tooFar',values:{delta:maxDelta.toExponential(2),epsilon}}
    mismatches.push(`Transform delta ${maxDelta.toExponential(2)} > ${epsilon}`)
  }

  const ok=mismatches.length===0&&maxDelta<=epsilon
  return {
    ok,
    t1:a,
    t2:b,
    maxDelta:+maxDelta.toExponential(3),
    comparedNodes:count,
    mismatches,
    ...(issue?{issue}:{}),
    summary:ok?`PASS · Δ ${maxDelta.toExponential(2)} across ${count} nodes (${a.toFixed(2)}s vs ${b.toFixed(2)}s→0→${a.toFixed(2)}s)`:`FAIL · ${mismatches[0]}`
  }
}

export function createDebugGizmos(){
  const group=new T.Group()
  group.name='debugGizmos'

  const anchorsGroup=new T.Group();anchorsGroup.name='debugAnchors';anchorsGroup.visible=false
  const trajGroup=new T.Group();trajGroup.name='debugTrajectories';trajGroup.visible=false
  const boundsGroup=new T.Group();boundsGroup.name='debugBounds';boundsGroup.visible=false
  const gridGroup=new T.Group();gridGroup.name='debugGrid';gridGroup.visible=false
  group.add(gridGroup,anchorsGroup,trajGroup,boundsGroup)

  const flags={anchors:false,trajectories:false,bounds:false,grid:false}
  let currentDoc=null,currentSchedule=null,currentState=null
  const markers=createDebugMarkers(anchorsGroup,boundsGroup)
  let lastTrajectoryCount=0
  let trajDirty=true,gridBuilt=false

  function ensureGrid(){
    if(gridBuilt)return
    gridBuilt=true
    const grid=new T.GridHelper(16,16,colors.cyan,colors.debugGrid)
    grid.position.y=0.008
    if(grid.material){
      for(const m of [].concat(grid.material)){m.transparent=true;m.opacity=0.35}
    }
    gridGroup.add(grid)
    for(const [rad,col] of [[2,colors.green],[4,colors.cyan],[6,colors.origin]]){
      const points=new T.BufferAttribute(new Float32Array(65*3),3)
      for(let i=0;i<=64;i++){
        const a=(i/64)*Math.PI*2
        points.setXYZ(i,Math.cos(a)*rad,0.012,Math.sin(a)*rad)
      }
      const geo=new T.BufferGeometry().setAttribute('position',points)
      const mat=new T.LineBasicMaterial({color:col,transparent:true,opacity:0.45})
      gridGroup.add(new T.LineLoop(geo,mat))
    }
  }

  function rebuildTrajectories(){
    disposeChildren(trajGroup)
    lastTrajectoryCount=0
    const pathSets=[]
    if(currentSchedule?.spawns?.length){
      for(const sp of currentSchedule.spawns)pathSets.push({paths:sp.paths,color:colors.cyan})
    }else if(currentDoc?.actors?.length){
      const dur=currentDoc.duration??4
      for(const [i,a] of currentDoc.actors.entries()){
        if(!a.spawn)continue
        const fromPt=Array.isArray(a.spawn.from)?a.spawn.from:(a.position??[0,1.2,0])
        const toPt=Array.isArray(a.spawn.to)?a.spawn.to:[0,1.4,2]
        pathSets.push({paths:sceneSpawnPaths({...a.spawn,from:fromPt,to:toPt,duration:dur,seed:(currentDoc.seed??1)+i*37}),color:colors.cyan})
      }
    }else if(currentState?.pattern&&currentState?.count){
      pathSets.push({paths:planPaths(currentState),color:colors.origin})
    }

    for(const {paths,color} of pathSets){
      for(const p of paths){
        const points=new T.BufferAttribute(new Float32Array(25*3),3)
        for(let s=0;s<=24;s++){
          const v=positionAt(p,s/24,currentState?.wind??0,0,currentState?.turbulence??1)
          points.setXYZ(s,v[0],v[1],v[2])
        }
        const geo=new T.BufferGeometry().setAttribute('position',points)
        const mat=new T.LineBasicMaterial({color,transparent:true,opacity:0.82})
        trajGroup.add(new T.Line(geo,mat))
        lastTrajectoryCount++
      }
    }
    trajDirty=false
  }

  function setFlags(next={}){
    Object.assign(flags,next)
    gridGroup.visible=Boolean(flags.grid)
    anchorsGroup.visible=Boolean(flags.anchors)
    trajGroup.visible=Boolean(flags.trajectories)
    boundsGroup.visible=Boolean(flags.bounds)
    if(flags.grid)ensureGrid()
    if(flags.trajectories&&trajDirty)rebuildTrajectories()
  }

  function setDocument(doc,schedule?,state?){
    currentDoc=doc??null
    currentSchedule=schedule??null
    currentState=state??null
    trajDirty=true
    if(flags.trajectories)rebuildTrajectories()
  }

  function update(instance,_t){
    if(flags.grid)ensureGrid()
    if(flags.trajectories&&trajDirty)rebuildTrajectories()
    if(flags.anchors)markers.updateAnchors(currentDoc,instance)
    if(flags.bounds)markers.updateBounds(instance)
  }

  function getReadout(){
    return {
      flags:{...flags},
      ...markers.readout(),
      trajectories:lastTrajectoryCount
    }
  }

  function dispose(){
    disposeChildren(gridGroup)
    markers.dispose()
    disposeChildren(trajGroup)
    group.removeFromParent()
  }

  return {
    group,
    flags,
    setFlags,
    setDocument,
    update,
    getReadout,
    dispose
  }
}
