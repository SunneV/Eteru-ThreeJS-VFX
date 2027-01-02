/** Documents and caller-provided loaders may live in the browser or a Node host. */
export interface ApiContext {
  look?:string
  library?:{get:(ref:string)=>unknown|Promise<unknown>}
}

export interface Settings extends Record<string,unknown> {
  style?:string
}

export interface InstanceOptions {
  createStage?:import('../core/sceneOptions.js').SceneOptions['createStage']
  settings?:Settings
  lod?:number
}

export interface RasterRequest {
  times:number[]
  width:number
  height:number
  transparent:boolean
  settings:Settings
  doc?:ExportOptions['doc']
  [key:string]:unknown
}

export interface GeometryRequest {
  settings:Settings
  doc?:ExportOptions['doc']
  geometry:unknown
}

export type GeometryRenderer=(request:GeometryRequest)=>unknown
export interface ExportOptions extends InstanceOptions {
  doc?:{name?:string,level?:string,[key:string]:unknown}
  template?:string
  loadTemplate?:(kinds:string[])=>string|Promise<string>
  unpack?:boolean
  query?:string
  scope?:string
  includeId?:boolean
  includeTiming?:boolean
  kind?:string
  robloxMode?:string
  range?:readonly number[]|{from:number,to:number}
  loop?:boolean
  frames?:((request:RasterRequest)=>unknown)|GeometryRenderer
  columns?:number
  size?:number
  interpolate?:boolean
  view?:string
  contact?:number
  time?:number
  width?:number
  height?:number
  fps?:number
  transparent?:boolean
}
