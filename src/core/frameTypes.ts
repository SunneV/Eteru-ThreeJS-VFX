import type {Object3D, Vector3} from 'three'

/** One simulation step. All times are seconds. Scratch data belongs to the caller. */
export interface BlockFrame {
  tDisplay?:number
  schedule?:{
    duration:number
    actors:{
      as:string
      muted?:boolean
      at:number[]
      speed:number
      scale:number
      position?:number[]
      anchor?:unknown
      doc?:{duration?:number,render?:{params?:Record<string,number>}}
    }[]
  }
  tScene?:number
  wx?:number
  wz?:number
  when?:(local:number)=>number
  actor?:unknown
  mist?:{
    trail:(from:Vector3,to:Vector3,radius:number,amount:number,offset?:number,fraction?:number)=>void
    wave:(object:Object3D,radius:number,amount:number,...profile:number[])=>void
    shield:(...args:unknown[])=>void
  }
}

export interface FieldSample {
  wind?:number[]
  gravity?:number[]
  vortex?:{position?:number[],radius?:number,strength?:number,pos?:number[]}
  attractors?:{position?:number[],radius?:number,strength?:number,falloff?:number}[]
  curl?:{strength?:number,radius?:number}
  floorBounce?:{floorY?:number,bounce?:number,friction?:number}
  sphereColliders?:{position?:number[],radius?:number,bounce?:number,friction?:number}[]
}

export interface FilmFrame {
  exposureBoost?:number
  bloomSpike?:number
  smooth?:boolean
  pixelCenters?:boolean
  whiteout?:number
  impactInk?:number
  inkFlip?:number
  fadeBlack?:number
  hush?:number
  shaft?:number
  blur?:number
  contact?:number[]
  ripple?:{power:number,at:number[],radius:number,even?:boolean}
  rush?:number
  impact?:number
  portraitPull?:number
}

export interface ScreenPoint {
  x?:number
  y?:number
  visible?:boolean
}
