import type {FieldSample} from './frameTypes.js'
import {clamp} from './ballistics.js'

// The default returns an independent snapshot. Callers on the frame path
// can supply a private buffer and consume its contents before the next probe.
export function sampleSceneFields(fields,phase,simTime,center,pos,out:FieldSample={}){
  const wind=out.wind??=[0,0],gravity=out.gravity??=[0,-9.81,0]
  const attractors=out.attractors??=[],sphereColliders=out.sphereColliders??=[]
  wind[0]=wind[1]=0
  gravity[0]=gravity[2]=0
  gravity[1]=-9.81
  let vortex=null,curl=null,floorBounce=null,pulls=0,spheres=0
  for(const field of fields){
    if(field.at&&(phase<field.at[0]||phase>field.at[1]))continue
    switch(field.type){
      case 'wind':
        wind[0]+=(field.direction?.[0]??1)*(field.strength??1)
        wind[1]+=(field.direction?.[2]??0)*(field.strength??1)
        break
      case 'gravity':
        gravity[1]=field.strength??-9.81
        break
      case 'vortex':
        vortex=out.vortex??{}
        vortex.position=field.position??[0,1.5,0]
        vortex.radius=field.radius??6
        vortex.strength=field.strength??1
        vortex.pos=pos
        break
      case 'attractor':{
        const c=center(field,simTime),r=field.radius??6
        const dx=(pos?.[0]??0)-c[0],dy=(pos?.[1]??0)-c[1],dz=(pos?.[2]??0)-c[2]
        const dist=Math.hypot(dx,dy,dz),q=clamp(1-dist/Math.max(.01,r),0,1)
        const pull=attractors[pulls++]??={}
        pull.position=c
        pull.radius=r
        pull.strength=field.strength??1
        pull.falloff=q*q*(3-2*q)/Math.sqrt(dist*dist+.04*r*r)
        break
      }
      case 'curl':case 'turbulence':
        curl=out.curl??{}
        curl.strength=field.strength??1
        curl.radius=field.radius??6
        break
      case 'floorBounce':
        floorBounce=out.floorBounce??{}
        floorBounce.floorY=field.floorY??0
        floorBounce.bounce=field.bounce??.55
        floorBounce.friction=field.friction??.2
        break
      case 'sphereCollider':{
        const sphere=sphereColliders[spheres++]??={}
        sphere.position=field.position??[0,1.5,0]
        sphere.radius=field.radius??1.2
        sphere.bounce=field.bounce??.55
        sphere.friction=field.friction??.15
        break
      }
    }
  }
  attractors.length=pulls
  sphereColliders.length=spheres
  out.vortex=vortex
  out.curl=curl
  out.floorBounce=floorBounce
  return out
}
