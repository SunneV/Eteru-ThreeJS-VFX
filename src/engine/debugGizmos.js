import * as T from 'three'
import {planPaths,positionAt,sceneSpawnPaths} from '../core/ballistics.js'

const ACTOR_SOCKET_OFFSETS={
  root:[0,0,0],
  pelvis:[0,0.92,0],
  torso:[0,1.24,0],
  chest:[0,1.38,0],
  head:[0,1.68,0],
  hand_l:[-0.36,1.08,0.18],
  hand_r:[0.36,1.08,0.18],
  foot_l:[-0.16,0.06,0],
  foot_r:[0.16,0.06,0],
  weapon_base:[0.42,1.12,0.28],
  weapon_tip:[0.58,1.52,0.95],
  muzzle:[0.36,1.26,0.45],
  ground:[0,0.01,0],
  impact:[0,1.4,0]
}

function disposeChildren(node){
  const list=[...node.children]
  for(const child of list){
    child.traverse(o=>{
      if(o.geometry)o.geometry.dispose()
      if(o.material){
        for(const m of [].concat(o.material))m.dispose?.()
      }
    })
    node.remove(child)
  }
}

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

export function checkSeekDeterminism(target,duration=4,{t1,t2,restoreAt=0,epsilon=1e-4}={}){
  if(!target||typeof target.update!=='function'){
    return {ok:false,t1:0,t2:0,maxDelta:Infinity,comparedNodes:0,mismatches:['No active simulation instance'],summary:'No active instance'}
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
  const count=Math.min(snapA.length,snapB.length)
  if(snapA.length!==snapB.length){
    mismatches.push(`Node count mismatch: ${snapA.length} vs ${snapB.length}`)
  }
  for(let i=0;i<count;i++){
    const sa=snapA[i],sb=snapB[i]
    if(sa.visible!==sb.visible)mismatches.push(`${sa.name} visibility ${sa.visible} != ${sb.visible}`)
    if(!sa.effectiveVisible&&!sb.effectiveVisible)continue
    for(let j=0;j<16;j++){
      const d=Math.abs(sa.mw[j]-sb.mw[j])
      if(!Number.isFinite(d)){
        maxDelta=Infinity
        mismatches.push(`${sa.name} non-finite matrix element`)
        break
      }
      if(d>maxDelta)maxDelta=d
    }
  }
  if(diagA!==diagB)mismatches.push('Scene diagnostics diverged across seek')
  if(layersA!==layersB)mismatches.push('Composition layer progress diverged across seek')
  if(maxDelta>epsilon)mismatches.push(`Transform delta ${maxDelta.toExponential(2)} > ${epsilon}`)

  const ok=mismatches.length===0&&maxDelta<=epsilon
  return {
    ok,
    t1:a,
    t2:b,
    maxDelta:+maxDelta.toExponential(3),
    comparedNodes:count,
    mismatches,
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
  let lastSocketReadout=[],lastBoundsReadout=null,lastTrajectoryCount=0
  let trajDirty=true,gridBuilt=false

  function ensureGrid(){
    if(gridBuilt)return
    gridBuilt=true
    const grid=new T.GridHelper(16,16,0x38d9ff,0x4c6266)
    grid.position.y=0.008
    if(grid.material){
      for(const m of [].concat(grid.material)){m.transparent=true;m.opacity=0.35}
    }
    gridGroup.add(grid)
    for(const [rad,col] of [[2,0x34d399],[4,0x38d9ff],[6,0xffaa33]]){
      const pts=[]
      for(let i=0;i<=64;i++){
        const a=(i/64)*Math.PI*2
        pts.push(new T.Vector3(Math.cos(a)*rad,0.012,Math.sin(a)*rad))
      }
      const geo=new T.BufferGeometry().setFromPoints(pts)
      const mat=new T.LineBasicMaterial({color:col,transparent:true,opacity:0.45})
      gridGroup.add(new T.LineLoop(geo,mat))
    }
  }

  function rebuildTrajectories(){
    disposeChildren(trajGroup)
    lastTrajectoryCount=0
    const pathSets=[]
    if(currentSchedule?.spawns?.length){
      for(const sp of currentSchedule.spawns)pathSets.push({paths:sp.paths,color:0x38d9ff})
    }else if(currentDoc?.actors?.length){
      const dur=currentDoc.duration??4
      for(const [i,a] of currentDoc.actors.entries()){
        if(!a.spawn)continue
        const fromPt=Array.isArray(a.spawn.from)?a.spawn.from:(a.position??[0,1.2,0])
        const toPt=Array.isArray(a.spawn.to)?a.spawn.to:[0,1.4,2]
        pathSets.push({paths:sceneSpawnPaths({...a.spawn,from:fromPt,to:toPt,duration:dur,seed:(currentDoc.seed??1)+i*37}),color:0x38d9ff})
      }
    }else if(currentState?.pattern&&currentState?.count){
      pathSets.push({paths:planPaths(currentState),color:0xffaa33})
    }

    for(const {paths,color} of pathSets){
      for(const p of paths){
        const pts=[]
        for(let s=0;s<=24;s++){
          const v=positionAt(p,s/24,currentState?.wind??0,0,currentState?.turbulence??1)
          pts.push(new T.Vector3(v[0],v[1],v[2]))
        }
        const geo=new T.BufferGeometry().setFromPoints(pts)
        const mat=new T.LineBasicMaterial({color,transparent:true,opacity:0.82})
        trajGroup.add(new T.Line(geo,mat))
        lastTrajectoryCount++
      }
    }
    trajDirty=false
  }

  function updateAnchors(instance){
    disposeChildren(anchorsGroup)
    const points=[]
    if(currentDoc?.anchors){
      for(const [k,v] of Object.entries(currentDoc.anchors)){
        if(Array.isArray(v)&&v.length>=3)points.push({name:'doc.'+k,pos:v,color:0x34d399})
      }
    }
    if(currentDoc?.actors){
      for(const a of currentDoc.actors){
        const base=a.position??[0,0,0]
        const scl=a.scale??1
        points.push({name:a.as+'.origin',pos:base,color:0xffaa33})
        if(a.rig){
          for(const [sock,off] of Object.entries(ACTOR_SOCKET_OFFSETS)){
            const live=instance?.anchors?.get?.(a.as+'.'+sock)
            const p=live??[base[0]+off[0]*scl,base[1]+off[1]*scl,base[2]+off[2]*scl]
            points.push({name:a.as+'.'+sock,pos:p,color:sock.startsWith('weapon')||sock==='muzzle'?0xf97316:0x38d9ff})
          }
        }else{
          const liveImpact=instance?.anchors?.get?.(a.as+'.impact')
          points.push({name:a.as+'.impact',pos:liveImpact??[base[0],base[1]+1.4*scl,base[2]],color:0x38d9ff})
        }
      }
    }else if(currentDoc?.layers){
      for(const l of currentDoc.layers){
        const pos=l.transform?.position??[0,0,0]
        points.push({name:'layer.'+l.as,pos,color:0x38d9ff})
      }
    }
    if(!points.length&&instance?.group){
      points.push({name:'fx.origin',pos:[instance.group.position.x,instance.group.position.y,instance.group.position.z],color:0x34d399})
    }
    lastSocketReadout=points.slice(0,32).map(p=>({name:p.name,position:p.pos.map(n=>+Number(n).toFixed(3))}))

    if(!flags.anchors)return
    const diamondGeo=new T.OctahedronGeometry(0.08,0)
    for(const pt of points.slice(0,48)){
      const mat=new T.MeshBasicMaterial({color:pt.color,wireframe:true})
      const mesh=new T.Mesh(diamondGeo.clone(),mat)
      mesh.position.set(pt.pos[0],pt.pos[1],pt.pos[2])
      anchorsGroup.add(mesh)
      const axes=new T.AxesHelper(0.24)
      axes.position.copy(mesh.position)
      anchorsGroup.add(axes)
    }
    diamondGeo.dispose()
  }

  function updateBounds(instance){
    disposeChildren(boundsGroup)
    lastBoundsReadout=null
    if(!instance?.group)return
    instance.group.updateMatrixWorld(true)
    const box=new T.Box3().setFromObject(instance.group)
    if(box.isEmpty())return
    const size=new T.Vector3(),center=new T.Vector3()
    box.getSize(size);box.getCenter(center)
    lastBoundsReadout={
      min:box.min.toArray().map(n=>+n.toFixed(2)),
      max:box.max.toArray().map(n=>+n.toFixed(2)),
      size:size.toArray().map(n=>+n.toFixed(2))
    }
    if(!flags.bounds)return
    const helper=new T.Box3Helper(box,0xfbbf24)
    boundsGroup.add(helper)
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

  function setDocument(doc,schedule,state){
    currentDoc=doc??null
    currentSchedule=schedule??null
    currentState=state??null
    trajDirty=true
    if(flags.trajectories)rebuildTrajectories()
  }

  function update(instance,_t){
    if(flags.grid)ensureGrid()
    if(flags.trajectories&&trajDirty)rebuildTrajectories()
    if(flags.anchors||flags.bounds){
      if(flags.anchors)updateAnchors(instance)
      if(flags.bounds)updateBounds(instance)
    }
  }

  function getReadout(){
    return {
      flags:{...flags},
      sockets:lastSocketReadout,
      bounds:lastBoundsReadout,
      trajectories:lastTrajectoryCount
    }
  }

  function dispose(){
    disposeChildren(gridGroup)
    disposeChildren(anchorsGroup)
    disposeChildren(trajGroup)
    disposeChildren(boundsGroup)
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
