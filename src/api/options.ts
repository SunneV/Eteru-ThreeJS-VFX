/** Documents and caller-provided loaders may live in the browser or a Node host. */
export interface ApiContext {
  look?:string
  library?:{get:(ref:string)=>unknown|Promise<unknown>}
}

export interface Settings extends Record<string,unknown> {
  style?:string
}

export interface InstanceOptions {
  settings?:Settings
  lod?:number
}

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
  frames?:(request:{times?:number[],width?:number,height?:number,[key:string]:unknown})=>unknown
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
