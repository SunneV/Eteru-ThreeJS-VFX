import * as T from 'three'
import {disposeTree} from '../core/dispose.js'
import {brush} from '../packs/atlas/brush.js'
import {MAX_TRAILS,usesGate} from './movement.js'
import {createGates} from './dashFx/gates.js'
import {dashMotion,previewRoute,setPath} from './dashFx/path.js'
import {groundWake} from './dashFx/ground.js'
import {paintTrail} from './dashFx/elements.js'

// All paths share a single volume batch, filament batch and solid pools.
// Simulated ages drive the effects, so a pause freezes even the debris.
export function createDashFx(parent){
  const root=new T.Group()
  root.name='Dash paths'
  parent.add(root)
  const f=brush(root,{seed:1337,colors:[],lod:2},'line rock crystal')
  const floor=groundWake(root),gates=createGates(root)
  const path={}
  let disposed=false
  function reset(){
    root.visible=false
    gates.sync(null)
  }
  function sync(run,elapsed,dt,lod=2){
    if(disposed)return
    const preview=run.dashPreview
    const count=run.dashes?.length??0
    root.visible=!!(preview||count)
    if(!root.visible)return
    f.begin(.5,0,0,1,elapsed)
    let gate=null
    for(let i=Math.max(0,count-MAX_TRAILS);i<count;i++){
      const dash=run.dashes[i]
      if(dash.age<0||dash.age>=dash.life||!setPath(path,dash))continue
      dashMotion(f,path,dash,lod)
      paintTrail(f,path,dash,lod,floor)
      if(usesGate(dash))gate=dash
    }
    if(preview&&setPath(path,preview)){
      previewRoute(f,path,preview,elapsed)
      gate=preview
    }
    floor.flush()
    gates.sync(gate,elapsed,lod,gate===preview)
    f.end()
  }
  function dispose(){
    if(disposed)return
    disposed=true
    disposeTree(root)
  }
  reset()
  return {sync,reset,dispose}
}
