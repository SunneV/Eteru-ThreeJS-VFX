import {definePrismatic,FRAG_COMMON} from './shared.js'
import {fxMaterial} from '../../core/material.js'
import {clamp,createTracker,paletteUniforms,timeState} from '../shared.js'

definePrismatic({
  id:'blk-crystal-vein',
  description:'Erupting faceted crystal spires with internal mineral veins and razor Fresnel specular edges.',
  build(ctx,params){
    const T=ctx.T,tr=createTracker(ctx)
    const count=Math.max(4,Math.round((params.spireCount??12)*(ctx.lod>=2?0.5:1)))
    const rad=params.radius??1.8,h=params.height??2.4
    const u=paletteUniforms(ctx)

    const mat=fxMaterial({
      uniforms:{...u},
      vertexShader:`varying vec2 vUv;varying vec3 vNormalV;varying vec3 vPos;void main(){vUv=uv;vPos=position;vNormalV=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
      fragmentShader:FRAG_COMMON+`
        void main(){
          float hNorm=clamp(vUv.y,0.0,1.0);
          float vein=0.35/(1.0+pow(24.0*(fract(vPos.x*2.4+vPos.y*1.7)-0.5),2.0));
          float fres=pow(1.0-abs(dot(normalize(vNormalV),vec3(0.0,0.0,1.0))),2.1);
          float gleam=sin(vPos.y*12.0-uTime*4.0)*0.5+0.5;
          vec3 body=mix(uShadow,uMid,hNorm*0.85);
          vec3 col=(body+uHigh*(fres*1.25+vein+0.25*gleam))*uIntensity;
          float a=clamp((0.48+fres*0.5+vein)*uEnv,0.0,0.96);
          gl_FragColor=vec4(col,a);
        }`,
      transparent:true,depthWrite:false,side:T.DoubleSide
    })

    const spikes=[]
    for(let i=0;i<count;i++){
      const ang=(i/count)*Math.PI*2+((ctx.seed+i)%7)*0.19
      const dist=(i===0?0:rad*(0.22+0.78*((i*37%19)/19)))
      const sh=h*(i===0?1.15:0.45+0.6*((i*53%17)/17))
      const geo=new T.ConeGeometry(0.18+0.14*((i*11%7)/7),sh,5,1)
      geo.translate(0,sh*0.5,0)
      const m=tr.mesh('crystal_'+i,geo,mat,2)
      m.position.set(Math.cos(ang)*dist,0,Math.sin(ang)*dist)
      m.rotation.z=(i===0?0:(i%2?1:-1)*(0.18+0.25*((i*13%9)/9)))
      m.rotation.y=ang
      spikes.push(m)
    }

    return {
      update(t){
        const s=timeState(t,ctx,params,'once')
        const grow=clamp(s.p/0.24,0.01,1)
        const retract=s.p>0.82?clamp(1-(s.p-0.82)/0.18,0,1):1
        const sc=grow*retract
        for(const sp of spikes)sp.scale.set(sc,sc,sc)
        u.uTime.value=s.t;u.uEnv.value=s.env*retract;u.uIntensity.value=params.intensity??1.6
      },
      dispose:()=>tr.dispose()
    }
  }
})
