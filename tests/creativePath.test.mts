import {mockRect} from './lib/layout.mjs'
import type {RenderNode} from '../src/core/renderNode.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Euler,PerspectiveCamera, Vector3} from 'three'
import {axes,frontAxis} from '../src/core/pathFrame.js'
import {bendTable} from '../src/core/pathBend.js'
import {createCreativeGizmos} from '../src/engine/creativeGizmos.js'
import {assignSpline, editKnot, evalMotionAt, simplifyStroke, traceMotion, translateTrajectory} from '../src/core/creativeMotion.js'
import {pathPanel} from '../src/ui/creativePath.js'
import {pathGuides} from '../src/engine/pathGuides.js'
import {parseHTML} from 'linkedom'

const origin = [0,1,0]
const makeLayer = () => {const value={as:'arrow',transform:{position:origin.slice()},at:[0,1]};return value as typeof value & {motion?:{points?:number[][],to?:number[],from?:number[],[key:string]:unknown}}}
const path = [[-2,1,-1],[0,2,0],[2,1,1]]

function viewport(layer = makeLayer(), anchorOffset = [0,0,0]) {
  const handlers = {}, controls = {enabled:true}
  const camera = new PerspectiveCamera(38,1.5,.1,100)
  camera.position.set(4,5,9)
  camera.lookAt(...origin as [number,number,number])
  camera.updateMatrixWorld()
  const canvas = {
    style:{} as Record<string,string>,dataset:{} as Record<string,string>,
    getBoundingClientRect:()=>({left:11,top:17,width:900,height:600}),
    addEventListener:(type,fn)=>{handlers[type] = fn},
    removeEventListener:type=>{delete handlers[type]}
  }
  let doc = {level:'composition',layers:[layer]},preview
  const undo = [], selected = [], pauses = []
  const instance = {
    getLayerStates() {
      const current = preview?.layers[0] ?? doc.layers[0]
      const pos = evalMotionAt(current.motion,current.transform.position,origin,.43).position
      return [{as:layer.as,active:true,anchorOffset,livePosition:pos.map((n,k)=>n+anchorOffset[k])}]
    }
  }
  const g = createCreativeGizmos({
    canvas:canvas as unknown as HTMLElement, getStage:()=>({camera,controls}), getDoc:()=>({raw:doc}), getSelectedLayer:()=>layer.as,
    onSelectLayer:as=>selected.push(as),
    onDragging:value=>pauses.push(value),
    onMutateLayer(as,mutate,{preview:live,cancelFrom,commitFrom}:{preview?:boolean,cancelFrom?:unknown,commitFrom?:unknown}={}) {
      if (cancelFrom) {preview=null;return}
      if (commitFrom) {undo.push(commitFrom);doc=preview;preview=null;return}
      const next = structuredClone(doc)
      mutate(next.layers.find(l=>l.as===as))
      if (live) preview=next
      else {undo.push(doc);doc=next}
    }
  })
  const frame = ()=>g.update(instance)
  const toClient = pos=>{
    const p = pos.clone().project(camera)
    return [11+(1+p.x)*450,17+(1-p.y)*300]
  }
  const handle = tag=>{
    const list = g.group.getObjectByName('creativeHandles').children
    return list.filter(o=>o.userData.handleTag===tag).at(-1)
  }
  const event = (type,[x,y]:readonly number[],extra={})=>{
    handlers[type]({clientX:x,clientY:y,pointerId:1,button:0,preventDefault(){},stopImmediatePropagation(){},...extra})
    frame()
  }
  g.setEnabled(true)
  frame()
  return {g,controls,canvas,handlers,frame,event,handle,toClient,undo,selected,pauses,
    layer:()=>doc.layers[0],preview:()=>preview?.layers[0]}
}

test('all ruler labels stay distinct at overlapping knots and update during edits',()=>{
  const {document}=parseHTML('<main></main>')
  const host=document.querySelector('main')
  host.getBoundingClientRect=()=>mockRect(0,0,1920,1080)
  const camera=new PerspectiveCamera(38,1920/1080,.1,100)
  camera.position.set(0,4,10)
  camera.lookAt(0,1,0)
  camera.updateMatrixWorld()
  const draw=pathGuides(host)
  const measures=Array.from({length:16},(_,i)=>new Vector3(0,i===0?0:1,0))
  const info={pos:measures[0],measures,focus:1,allHeights:true}
  const visible=()=>[...host.querySelectorAll<HTMLElement>('[data-node]')].filter((el:HTMLElement)=>el.style.display!=='none')
  draw(host,camera,info)
  const labels=visible()
  assert.equal(labels.length,16)
  assert.equal(new Set(labels.map(el=>el.getAttribute('x')+','+el.getAttribute('y'))).size,16)
  assert.equal(labels.find(el=>el.getAttribute('data-node')==='1').textContent,'0.00 m')
  measures[1].y=-.65
  draw(host,camera,{...info,allHeights:false})
  assert.deepEqual(visible().map(el=>el.textContent),['-0.65 m'])
  measures.splice(1,1)
  draw(host,camera,{...info,focus:4})
  assert.equal(visible().length,15)
  assert.equal(host.querySelector('[data-guide="metres"]').getAttribute('data-node'),'5')
})

test('All heights toggles locally without changing path data or undo history',()=>{
  const layer=makeLayer()
  assignSpline(layer,path)
  const v=viewport(layer)
  v.g.setTool('path')
  assert.equal(v.g.pathState.allHeights,true)
  v.g.pathAction('heights')
  assert.equal(v.g.pathState.allHeights,false)
  assert.match(pathPanel(layer,v.g),/pathAction:heights" aria-pressed="false"/)
  assert.equal(v.undo.length,0)
  v.g.dispose()
})

test('freehand fitting retains endpoints and bends under the document point cap',()=>{
  const dense = Array.from({length:141},(_,i)=>[i*.1,Math.sin(i*.22),0])
  const knots = simplifyStroke(dense,.01)
  assert.equal(knots.length,16)
  assert.deepEqual(knots[0],dense[0])
  assert.deepEqual(knots.at(-1),dense.at(-1).map(n=>+n.toFixed(4)))
  assert.deepEqual(simplifyStroke([[0,0,0],[1,1,1],[2,2,2]]),[[0,0,0],[2,2,2]])
  assert.deepEqual(simplifyStroke([[0,0,0],[1,1,1],[0,0,0]]),[[0,0,0],[1,1,1],[0,0,0]])
  const m = {mode:'spline',points:knots,ease:'linear'}
  const line = traceMotion(m,origin)
  for (let i=0;i<line.length;i++) {
    assert.deepEqual(line[i],evalMotionAt(m,origin,origin,i/(line.length-1)).position)
  }
})

test('drawn paths face their tangent on all six local axes during a climb, a turn and a dive',()=>{
  const layer=makeLayer()
  assignSpline(layer,[[0,0,0],[0,2,0],[1,4,2],[4,2,3],[4,-1,3]])
  assert.equal(layer.motion.orientToPath,true)
  for(const axis of axes){
    const motion={...layer.motion,frontAxis:axis,spinDeg:380}
    for(const t of [0,.17,.37,.63,.94,1,.37]){
      const pose=evalMotionAt(motion,origin,[0,0,.4],t)
      const actual=frontAxis(axis).applyEuler(new Euler(...pose.rotation))
      assert.ok(actual.distanceTo(new Vector3(...pose.tangent))<1e-6,axis+' at '+t)
    }
  }
  layer.motion.orientToPath=false
  const last=editKnot(layer,0,'reverse')
  assert.equal(last,4)
  assert.equal(layer.motion.orientToPath,false)
  assert.deepEqual(layer.motion.from,[4,-1,3])
  assert.deepEqual(layer.transform.position,layer.motion.from)
  assert.deepEqual(layer.motion.to,[0,0,0])
})

test('bend coordinates follow metres along a nonuniform curve with a stable upright frame',()=>{
  const layer=makeLayer()
  assignSpline(layer,[[0,0,0],[0,.2,0],[0,2,0],[1.2,3,.2],[5,4,.2]])
  const table=bendTable(layer.motion)
  assert.ok(table.length>Math.hypot(5,4,.2))
  assert.equal(table.distance(0),0)
  assert.equal(table.distance(1),table.length)
  const count=table.data.length/12
  const sample=(row,i)=>new Vector3().fromArray(table.data,(row*count+i)*4)
  for(let i=1;i<count;i++){
    assert.ok(sample(0,i).distanceTo(sample(0,i-1))<table.length/(count-1)*1.1)
    assert.ok(Math.abs(sample(1,i).dot(sample(2,i)))<1e-5)
  }
  const p=sample(0,count-1)
  assert.ok(p.distanceTo(new Vector3(...layer.motion.to))<1e-6)
})

test('insertion, numeric edits, translation and deletion keep explicit endpoints in sync',()=>{
  const layer = makeLayer()
  assignSpline(layer,path)
  const i = editKnot(layer,0,'insert')
  assert.equal(i,1)
  assert.deepEqual(layer.motion.points[1],evalMotionAt({mode:'spline',points:path,ease:'linear'},origin,origin,.25).position)
  editKnot(layer,0,'coord',[2,-3])
  assert.deepEqual(layer.transform.position,[-2,1,-3])
  assert.deepEqual(layer.motion.from,layer.motion.points[0])
  editKnot(layer,3,'remove')
  assert.deepEqual(layer.motion.to,layer.motion.points.at(-1))
  const moved = structuredClone(layer)
  translateTrajectory(moved,layer,[1,2,3])
  assert.deepEqual(moved.motion.points[0],[-1,3,0])
  assert.deepEqual(moved.transform.position,moved.motion.from)
  editKnot(moved,0,'remove')
  editKnot(moved,0,'remove')
  assert.equal(moved.motion.points.length,2)
})

test('axis hover, capture, repeated preview and release form one undo without picking another layer',()=>{
  const v=viewport()
  const tip:RenderNode=v.handle('move:x'),start=v.toClient(tip.position)
  const end=v.toClient(tip.position.clone().add(new Vector3(1,0,0)))
  v.event('pointermove',start)
  assert.equal(v.canvas.dataset.crHandle,'move:x')
  assert.equal(v.canvas.style.cursor,'ew-resize')
  assert.equal(tip.material.color.getHex(),0xffffff)
  v.event('pointerdown',start)
  assert.equal(v.controls.enabled,false)
  assert.equal(v.canvas.style.cursor,'grabbing')
  v.event('pointermove',end,{pointerId:2})
  assert.equal(v.preview(),undefined)
  v.event('pointermove',end)
  v.event('pointermove',end)
  assert.equal(v.handle('move:x'),tip)
  assert.deepEqual(v.preview().transform.position,[1,1,0])
  v.event('pointerup',end)
  v.event('lostpointercapture',end)
  assert.deepEqual(v.layer().transform.position,[1,1,0])
  assert.equal(v.undo.length,1)
  assert.equal(v.selected.length,0)
  assert.deepEqual(v.pauses,[true,false])
  assert.equal(v.controls.enabled,true)
  v.g.dispose()
  assert.equal(Object.keys(v.handlers).length,0)
})

test('free move shifts the complete active trajectory, and cancellation restores previous controls',()=>{
  const layer=makeLayer()
  assignSpline(layer,path)
  const v=viewport(layer)
  v.controls.enabled=false
  const start=v.toClient(v.handle('move:free').position)
  const end=[start[0]+87,start[1]-41]
  v.event('pointerdown',start)
  v.event('pointermove',end)
  const points=v.preview().motion.points
  assert.notDeepEqual(points,path)
  const delta = points[0].map((n,k)=>n-path[0][k])
  for (let i=1;i<points.length;i++) for (let k=0;k<3;k++)
    assert.ok(Math.abs(points[i][k]-path[i][k]-delta[k])<1e-4)
  v.event('pointercancel',end)
  assert.deepEqual(v.layer().motion.points,path)
  assert.equal(v.controls.enabled,false)
  assert.equal(v.undo.length,0)
  v.g.dispose()
})

test('draw a world-plane path, drag its middle knot, select and remove it, undo per gesture',()=>{
  const v=viewport(makeLayer(),[1,.5,-1])
  v.g.pathAction('draw')
  v.g.pathAction('plane','xy')
  v.frame()
  assert.match(pathPanel(v.layer(),v.g),/Cancel drawing/)
  const points=[[-2,1,-1],[0,2,-1],[2,1,-1]].map(p=>v.toClient(new Vector3(...p)))
  v.event('pointerdown',points[0])
  v.event('pointermove',points[1])
  v.event('pointermove',points[2])
  v.event('pointerup',points[2])
  assert.deepEqual(v.layer().motion.points,[[-3,.5,0],[-1,1.5,0],[1,.5,0]])
  assert.equal(v.undo.length,1)
  assert.equal(v.g.pathState.drawing,false)
  assert.match(pathPanel(v.layer(),v.g),/data-path-axis="2"/)
  const end=v.toClient(new Vector3(0,3,-1))
  v.event('pointerdown',points[1])
  v.event('pointermove',end)
  v.event('pointerup',end)
  assert.deepEqual(v.layer().motion.points[1],[-1,2.5,0])
  assert.equal(v.g.pathState.index,1)
  assert.equal(v.undo.length,2)
  v.g.handleKey({key:'Delete',preventDefault(){}})
  assert.equal(v.layer().motion.points.length,2)
  assert.equal(v.undo.length,3)
  assert.equal(v.g.handleKey({key:'Delete',preventDefault(){}}),true)
  assert.equal(v.undo.length,3)
  v.g.dispose()
})

test('shift-click insertion uses the visible spatial segment and an axis drag affects just that knot',()=>{
  const layer=makeLayer()
  assignSpline(layer,path)
  layer.motion.ease='expoOut'
  const v=viewport(layer)
  v.g.setTool('path')
  v.frame()
  const hit=traceMotion(layer.motion,origin)[24]
  const target=v.toClient(new Vector3(...hit))
  v.event('pointerdown',target,{shiftKey:true})
  v.event('pointerup',target,{shiftKey:true})
  assert.equal(v.layer().motion.points.length,4)
  assert.equal(v.g.pathState.index,2)
  const tip=v.handle('knot:y')
  const a=v.toClient(tip.position)
  const b=v.toClient(tip.position.clone().add(new Vector3(0,1.5,0)))
  v.event('pointerdown',a)
  v.event('pointermove',b)
  v.event('pointerup',b)
  const out=v.layer().motion.points
  for (const k of [0,1,2]) assert.ok(Math.abs(out[2][k]-hit[k]-(k===1?1.5:0))<.0001)
  assert.deepEqual([out[0],out[1],out[3]],path)
  assert.equal(v.undo.length,2)
  v.g.dispose()
})

test('a short click makes no edit and Escape cancels an in-progress stroke',()=>{
  const v=viewport()
  const p=v.toClient(v.handle('move:y').position)
  v.event('pointerdown',p)
  v.event('pointermove',[p[0]+1,p[1]])
  v.event('pointerup',p)
  assert.equal(v.undo.length,0)
  v.g.pathAction('draw')
  v.frame()
  v.event('pointerdown',[208,304])
  v.event('pointermove',[332,410])
  assert.ok(v.preview().motion.points.length>=2)
  assert.equal(v.g.handleKey({key:'Escape',preventDefault(){}}),true)
  v.event('pointerup',[332,410])
  assert.equal(v.preview(),undefined)
  assert.equal(v.undo.length,0)
  assert.equal(v.g.pathState.drawing,false)
  assert.equal(v.controls.enabled,true)
  v.g.dispose()
})
