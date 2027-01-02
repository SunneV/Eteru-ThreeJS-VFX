import {sourceSeconds} from '../retime.js'
import {motionAt} from '../director.js'
import {frameAt} from '../storyboard.js'
import {listeners} from '../listeners.js'
import {plates,loadPlates} from './plates.js'

const {min,max,sin,cos}=Math

// One viewport projection for both drawing and hit testing.
export function createFlatViewport(canvas,settings,invalidate){
  const events=listeners(),images=new Map()
  const {touchAction,filter}=canvas.style
  let scale=1,pan=0,lift=0,grab,disposed=false,observer
  function ready(){if(!disposed)invalidate()}
  loadPlates().then(ready).catch(()=>{})
  function picture(key){
    if(!plates[key])return null
    if(!images.has(key)){
      const img=new Image()
      img.onload=ready;img.src=plates[key];images.set(key,img)
    }
    const pic=images.get(key)
    return pic.complete&&pic.naturalWidth?pic:null
  }
  function resize(){
    if(disposed)return
    const s=settings()
    const ratio=s.quality==='eco'?.72:Math.min(devicePixelRatio||1,s.quality==='ultra'?2:1.14)
    canvas.width=Math.max(1,Math.round(canvas.clientWidth*ratio))
    canvas.height=Math.max(1,Math.round(canvas.clientHeight*ratio));invalidate()
  }

  function project(ctx,time){
    const s=settings(),seconds=sourceSeconds(s,time)
    const w=ctx.canvas.width,h=ctx.canvas.height,unit=min(h/8.98,w/8.78)*scale
    const frame=frameAt(s,seconds)
    const unitView=frame?min(h/(2*frame.half),w/(frame.half*(s.cine?.height?2.16:2.86)))*scale/(s.size*s.scale):unit
    const movement=motionAt(s,seconds),center=w*.5+(pan+movement.sway+.45*movement.yaw)*unit
    const cy=h*.5+(lift+movement.heave+movement.lift*.09)*unit
    return {w,h,unit,seconds,frame,unitView,movement,center,cy}
  }
  function locate(ctx,u,v,time){
    const s=settings()
    const {w,h,unit,frame,unitView,movement:m}=project(ctx,time)
    // Invert the same composed camera, view scale and bank used by render().
    const physical=s.size*s.scale
    const angle=m.roll+(frame?.bank||0)
    const dx=(u-.5)*w-(pan+m.sway+.45*m.yaw)*unit,dy=(v-.5)*h-(lift+m.heave+m.lift*.09)*unit
    const x=(frame?.aim[0]??0)+(dx*cos(angle)+dy*sin(angle))/(unitView*m.zoom*physical)
    const y=(frame?.aim[1]??((2.68-s.height)/physical))+(dx*sin(angle)-dy*cos(angle))/(unitView*m.zoom*physical)
    return [x,y]
  }
  function magnify(ratio){scale=max(.48,min(2.5,scale/ratio));invalidate()}
  function reset(){scale=1;pan=0;lift=0;invalidate()}
  function dispose(){
    if(disposed)return
    disposed=true
    observer?.disconnect()
    events.dispose()
    if(grab!=null&&canvas.hasPointerCapture?.(grab))canvas.releasePointerCapture(grab)
    for(const image of images.values())image.onload=null
    images.clear()
    canvas.style.touchAction=touchAction
    canvas.style.filter=filter
  }
  canvas.style.touchAction='none'
  events.on(canvas,'wheel',e=>{e.preventDefault();magnify(e.deltaY>0?1.08:.92)},{passive:false})
  events.on(canvas,'pointerdown',e=>{grab=e.pointerId;canvas.setPointerCapture(grab)})
  events.on(canvas,'pointermove',e=>{
    if(grab!==e.pointerId)return
    const unit=min(canvas.clientHeight,canvas.clientWidth)*scale/9
    if(unit<=0)return
    pan+=e.movementX/unit;lift+=e.movementY/unit;invalidate()
  })
  events.on(canvas,'lostpointercapture',()=>grab=null)
  events.on(window,'resize',resize)
  if(typeof ResizeObserver!=='undefined'){
    observer=new ResizeObserver(resize)
    observer.observe(canvas)
  }
  return {project,locate,picture,resize,magnify,reset,dispose,get distance(){return 13.3/scale}}
}
