import type {Object3D} from 'three'

// These ports are consumed by the API in both browser and headless hosts.
// They intentionally have no dependency on the concrete renderer or actor rig.
interface StageController {
  group?:Object3D
  heightAt?:(x:number,z:number)=>number
  dispose?:()=>void
}
export interface SceneOptions {
  quality?:string
  createStage?:(stage:unknown,options:SceneOptions)=>StageController
  createActor?:(spec:unknown,options?:{palette?:string[],duration?:number})=>{
    group:Object3D
    update:(...args:never[])=>void
    dispose:()=>void
  }
  mist?:{volume?:unknown,set:(enabled:boolean)=>void,dispose:()=>void}
  style?:string
  palette?:string[]
  seed?:number
  aliasesFor?:(...args:never[])=>unknown
  settings?:Record<string,unknown>
  lod?:number
}
