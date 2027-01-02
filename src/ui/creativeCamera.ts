import {t} from '../i18n/runtime.js'
import {compositionShot} from '../engine/impactMotion.js'
import {keyIndex,storeFrame} from '../core/cameraKeys.js'
import {syncFrame} from './cameraEditor.js'

const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
const tools=new Set(['orbit','pan','zoom','grid'])
const positions=new Set(['front','top','side','center','store','key'])

export function createCreativeCamera({root,rawDoc,getStage,getState,getTime,pauseCamera,previewCamera,
  onCommitDoc,onSeek,notify,refreshTools,isActive}){
  let cameraMode=false,editingCamera=false,tool='orbit',guides=false,orbitTimer
  const fraction=()=>clamp(getTime()/rawDoc().duration,0,1)
  function readFrame(){
    return getStage().cameraFrame(fraction())
  }
  function syncCamera(){
    if(!cameraMode||!isActive()||!rawDoc()||editingCamera)return
    syncFrame(root,readFrame(),compositionShot(rawDoc()),fraction(),rawDoc().duration)
  }
  function orbitChanged(){
    pauseCamera?.()
    clearTimeout(orbitTimer)
    const doc=rawDoc()
    orbitTimer=setTimeout(()=>{
      if(!isActive()||!cameraMode||doc!==rawDoc()||getState().viewMode!=='cinema')return
      const cameraTrack=storeFrame(compositionShot(doc),fraction(),readFrame())
      onCommitDoc({...doc,cameraTrack},doc)
    },180)
  }
  function setToolMode(){
    getStage?.()?.cameraTool?.(cameraMode?tool:null,cameraMode?orbitChanged:null)
    root?.classList.toggle('crGuides',cameraMode&&guides)
  }
  async function cameraAction(doc,arg){
    const next={...doc}
    const shot=compositionShot(doc)
    const p=fraction(),keys=shot.keys??[],idx=keyIndex(keys,p)
    if(tools.has(arg)){
      if(arg==='grid')guides=!guides
      else tool=arg
      previewCamera?.()
      setToolMode();refreshTools();return
    }
    if(arg==='prev'||arg==='next'){
      const key=arg==='prev'?keys.findLast(k=>k.at<p-.0001):keys.find(k=>k.at>p+.0001)
      if(key)onSeek(key.at*doc.duration)
      return
    }
    if(arg==='seek'){onSeek(shot.at*doc.duration);return}
    if(arg==='recall'){getStage().setShot(shot,true);return}
    previewCamera?.()
    pauseCamera?.()
    clearTimeout(orbitTimer)
    const pose=readFrame()
    if(arg==='set')shot.at=clamp(getTime()/doc.duration,.01,.99)
    if(arg==='delete'){
      if(idx<0)return
      shot.keys=keys.filter((_,i)=>i!==idx)
      if(!shot.keys.length)Object.assign(shot,pose)
    }
    if(arg==='reset'){delete next.cameraTrack;getStage().reset()}
    else if(positions.has(arg)){
      if(arg==='key'&&idx<0&&keys.length>=64){notify?.(t('creativeCamera.limit'));return}
      const direction={front:[0,.12,1],side:[1,.12,0],top:[0,1,.005]}[arg]
      if(direction){
        const d=Math.hypot(...pose.eye.map((x,i)=>x-pose.aim[i]))
        pose.eye=pose.aim.map((x,i)=>x+d*direction[i]/Math.hypot(...direction))
      }
      if(arg==='center')pose.aim=[0,1,0]
      next.cameraTrack=storeFrame(shot,p,pose,arg==='key')
    }
    else next.cameraTrack=shot
    await onCommitDoc?.(next,doc)
    return
  }

  function setMode(value){
    clearTimeout(orbitTimer)
    editingCamera=false
    cameraMode=value
    setToolMode()
    document.body.classList.toggle('crCamera',value)
  }

  return {
    get cameraMode(){return cameraMode},
    get guides(){return guides},
    get tool(){return tool},
    setMode,
    setEditing(value){editingCamera=value},
    readFrame,fraction,syncCamera,cameraAction,
    dispose(){
      clearTimeout(orbitTimer)
      if(cameraMode)getStage?.()?.cameraTool?.(null,null)
      cameraMode=false
    }
  }
}
