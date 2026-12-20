import {listeners} from '../engine/listeners.js'
import {Plane,Raycaster,Vector2,Vector3} from 'three'

const type='application/x-eteru-layer'
export function bindLayerDrop(root,canvas,getStage,dropLayer){
  const events=listeners()
  function dispose(){
    events.dispose()
    clear()
  }
  const clear=()=>{root.classList.remove('draggingLayer');canvas?.classList.remove('dropReady')}
  events.on(root,'dragstart',e=>{
    const row=e.target.closest('.crBlockCard')
    if(!row||!e.dataTransfer)return
    const [action,value]=row.dataset.cr.split(':')
    const payload=action==='addBlock'?{blockId:value}:action==='addPart'?{partId:value}:{presetId:Number(value)}
    e.dataTransfer.effectAllowed='copy'
    e.dataTransfer.setData(type,JSON.stringify(payload))
    root.classList.add('draggingLayer')
  })
  events.on(root,'dragend',clear)
  if(!canvas)return dispose
  events.on(canvas,'dragover',e=>{
    if(!e.dataTransfer?.types.includes(type))return
    e.preventDefault();e.dataTransfer.dropEffect='copy'
    canvas.classList.add('dropReady')
  })
  events.on(canvas,'dragleave',()=>canvas.classList.remove('dropReady'))
  events.on(canvas,'drop',e=>{
    clear()
    if(!e.dataTransfer?.types.includes(type))return
    e.preventDefault()
    const {camera}=getStage()
    if(!camera)return
    let payload
    try{payload=JSON.parse(e.dataTransfer.getData(type))}catch{return}
    const {left,top,width,height}=canvas.getBoundingClientRect()
    const ndc=new Vector2((e.clientX-left)*2/width-1,1-(e.clientY-top)*2/height)
    const ray=new Raycaster()
    ray.setFromCamera(ndc,camera)
    const p=ray.ray.intersectPlane(new Plane(new Vector3(0,1,0),0),new Vector3())
    if(p){p.clampScalar(-12,12);dropLayer(payload,null,null,p.toArray())}
  })
  return dispose
}
