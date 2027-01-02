// Parameter metadata is shared by the inspector, scene generators and schema.
interface ParameterBase {
  label?:string
  description?:string
  minimum?:number
  maximum?:number
  enum?:readonly (string|number|boolean)[]
  imported?:boolean
  bind?:readonly string[]
}
export type ParameterSpec=ParameterBase & (
  | {type:'number'|'integer',default?:number}
  | {type:'boolean',default?:boolean}
  | {type:'string'|'color'|'enum',default?:string}
  | {type:'vector'|'vec2'|'vec3'|'array',default?:number[]}
)
export interface DocumentInput extends ParameterBase {
  value?:unknown
  default?:unknown
  type?:string
}
