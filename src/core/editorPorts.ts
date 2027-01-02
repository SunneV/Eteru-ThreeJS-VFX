// Structural contracts keep the editor and its test hosts independent of a
// specific DOM, WebGL renderer, project store or input device.
export interface EditableLayer {
  at?:number[]
  beatAnchor?:string
  speed?:number
  mute?:boolean
  solo?:boolean
  envelope?:{fadeIn?:number,fadeOut?:number}
  colorRole?:string
  as:string
  motion?:unknown
  transform?:unknown
  [field:string]:unknown
}
export interface Project {
  actors?:EditableLayer[]
  inputs?:unknown[]
  beats?:{id:string,at:number}[]
  timeWarp?:{at:number[],rate:number,mute?:boolean}[]
  postFx?:{at:number[],bloomSpike?:number,impactInk?:number,mute?:boolean}[]
  level?:string
  name?:string
  duration?:number
  layers?:EditableLayer[]
  [field:string]:unknown
}
interface DocumentView extends Project {
  sceneId?:string
  raw?:Project
  resolved?:Project
  [field:string]:unknown
}
interface EditorState {
  duration?:number
  short?:string
  id?:number
  [field:string]:unknown
}
interface Stage {
  cameraTool?:(tool:string,onChange:(...args:never[])=>void)=>void
  cameraFrame?:()=>{eye:number[],aim:number[],fov:number,roll:number}
  camera?:import('three').Camera
  controls?:object
  invalidate?:()=>void
  getSceneInstance?:()=>{layers?:unknown[],getDiagnostics?:()=>unknown,[field:string]:unknown}
  stats?:()=>Record<string,unknown>
  getRendererInfo?:()=>Record<string,unknown>
}
export interface EditorPorts {
  stageEl?:HTMLElement
  getDoc?:()=>DocumentView
  getState?:()=>EditorState
  getTime?:()=>number
  getDuration?:()=>number
  getStage?:()=>Stage
  getRevision?:()=>unknown
  getSchedule?:()=>unknown
  getPreviewBinding?:()=>unknown
  getSelectedLayer?:()=>string
  getFps?:()=>number
  onSeek?:(seconds:number)=>void
  onClose?:()=>void
  onDragging?:(active:boolean)=>void
  onHoverLayer?:(name:string)=>void
  onSelectLayer?:(name:string,...args:unknown[])=>void
  onToggleSolo?:(name:string)=>void
  onToggleStateLayer?:(name:string,modifier:boolean)=>void
  onMutateLayer?:(name:string,edit:(layer:EditableLayer)=>void,options?:object)=>unknown
  onPathChange?:()=>void
  onMutateDoc?:(next:Project,before?:Project)=>void|boolean|Promise<unknown>
  onPreviewDoc?:(next:Project)=>unknown
  onCommitDoc?:(next:Project,before?:Project|string)=>unknown
  onLiveRecolor?:(...args:unknown[])=>unknown
  onAddLayer?:(...args:unknown[])=>unknown
  onDropLayer?:(...args:unknown[])=>unknown
  pauseCamera?:()=>void
  previewCamera?:()=>void
  projects?:object
  openProject?:(...args:unknown[])=>unknown
  prepareDocument?:(...args:unknown[])=>unknown
  notify?:(message:string,...args:unknown[])=>void
  canvas?:HTMLElement
  overlayHost?:HTMLElement
  gizmos?:{setEnabled:(active:boolean)=>void}
  debugGizmos?:{flags?:Record<string,boolean>,setFlags:(flags:Record<string,boolean>)=>void,getReadout?:()=>unknown}
}
export interface TrackData {
  doc?:DocumentView
  schedule?:{duration?:number}
  state?:EditorState
  duration?:number
  revision?:unknown
}

export interface LivePorts {
  stageEl?:HTMLElement
  projects?:object
  onDocument?:(...args:unknown[])=>unknown
  onPlayback?:(command:{action:string,time?:number})=>unknown
  snapshot?:()=>{mode?:string,[field:string]:unknown}
  preview?:(...args:unknown[])=>unknown
  releasePreview?:(...args:unknown[])=>unknown
  cookingVfx?:{setState:(state:string)=>void,triggerReveal:()=>void}
  onStatusChange?:(status:{connected:boolean,state:string,message:string})=>void
  notify?:(message:string,...args:unknown[])=>void
}
