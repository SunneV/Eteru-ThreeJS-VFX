// Infinite Combat Studio procedural grid floor for Eteru Survival.
// Matches src/engine/soundstage.js grid look, anti-aliasing and lighting response,
// with infinite world-locked coordinates and temporary glowing crater marks.
import * as T from 'three'
import {fxMaterial} from '../core/material.js'

export const STUDIO_FLOOR_Y=-0.018
const FLOOR_SIZE=240
const MAX_CRATERS=4

export function createGraveyardWorld(scene){
  const root=new T.Group()
  root.name='survival_studio_floor'
  scene.add(root)

  const uPlayerXZ={value:new T.Vector2(0,0)}
  const uLightPos={value:new T.Vector3(0,0.85,0)}
  const uFlux={value:new T.Color(0xffb454).multiplyScalar(2.2)}
  const uCraters={value:Array.from({length:MAX_CRATERS},()=>new T.Vector4(0,0,0,0))}
  let nextCrater=0

  const groundGeo=new T.PlaneGeometry(FLOOR_SIZE,FLOOR_SIZE,1,1).rotateX(-Math.PI*0.5)
  const groundMat=fxMaterial({
    uniforms:{uPlayerXZ,uLightPos,uFlux,uCraters},
    colorspace:true,
    vertex:`
      varying vec3 vWorld;
      void main(){
        vWorld=(modelMatrix*vec4(position,1.0)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.0);
      }
    `,
    fragment:`
      varying vec3 vWorld;
      uniform vec2 uPlayerXZ;
      uniform vec3 uLightPos,uFlux;
      uniform vec4 uCraters[4];
      vec2 seam(vec2 p){
        return abs(fract(p+0.5)-0.5)/max(vec2(0.0001),fwidth(p));
      }
      void main(){
        vec2 p=vWorld.xz;
        float dist=length(p-uPlayerXZ);
        vec3 L=uLightPos-vWorld;
        float attenuation=1.0/(0.76+dot(L,L));

        vec2 spacing=seam(p);
        float lines=1.0-smoothstep(0.0,0.91,min(spacing.x,spacing.y));
        vec2 blockSpacing=seam(p*0.1);
        float major=1.0-smoothstep(0.0,1.15,min(blockSpacing.x,blockSpacing.y));
        float base=1.0-smoothstep(14.0,44.0,dist);

        vec3 col=vec3(0.011,0.022,0.028)+base*vec3(0.052,0.085,0.098)*(lines*0.62+major*0.36);
        col+=0.012*uFlux*attenuation;

        for(int i=0;i<4;i++){
          vec4 cr=uCraters[i];
          if(cr.w<=0.001||cr.z<=0.001)continue;
          float cd=length(p-cr.xy)/cr.z;
          if(cd<1.35){
            float inner=1.0-smoothstep(0.0,0.95,cd);
            float rim=1.0-smoothstep(0.0,0.28,abs(cd-0.78));
            col=mix(col,vec3(0.018,0.014,0.015),inner*min(1.0,cr.w*1.2));
            col+=vec3(1.0,0.44,0.12)*(inner*0.32+rim*0.85)*cr.w;
          }
        }
        gl_FragColor=vec4(col,1.0);
      }
    `
  })

  const groundMesh=new T.Mesh(groundGeo,groundMat)
  groundMesh.position.y=STUDIO_FLOOR_Y
  groundMesh.receiveShadow=true
  groundMesh.frustumCulled=false
  groundMesh.name='Studio floor'
  root.add(groundMesh)

  const fields={
    stampTrail(){},
    stampCut(){},
    stampCrater(wx,wz,radius,emberAmt=1.0){
      const slot=uCraters.value[nextCrater%MAX_CRATERS]
      nextCrater++
      slot.set(wx,wz,Math.max(0.5,radius),Math.min(1.25,emberAmt))
    },
    recenter(px,pz){uPlayerXZ.value.set(px,pz)},
    clearFarWrap(){},
    flush(){},
    dispose(){}
  }

  function setLight(light){
    if(!light)return
    uLightPos.value.copy(light.position)
    uFlux.value.copy(light.color).multiplyScalar(light.intensity)
  }

  function update(dt,_elapsed,px,pz){
    uPlayerXZ.value.set(px,pz)
    groundMesh.position.set(px,STUDIO_FLOOR_Y,pz)
    for(const cr of uCraters.value){
      if(cr.w>0)cr.w=Math.max(0,cr.w-dt*0.24)
    }
  }

  function reset(){
    uPlayerXZ.value.set(0,0)
    groundMesh.position.set(0,STUDIO_FLOOR_Y,0)
    for(const cr of uCraters.value)cr.set(0,0,0,0)
  }

  function dispose(){
    reset()
    groundGeo.dispose()
    groundMat.dispose()
    scene.remove(root)
  }

  return {
    fields,
    shrines:[],
    urns:[],
    breakUrn(){},
    markShrineDone(){},
    setLight,
    update,
    reset,
    dispose
  }
}
