import {definePrismatic,FRAG_COMMON} from './shared.js'
import {fxMaterial} from '../../core/material.js'
import {createTracker,paletteUniforms,timeState} from '../shared.js'

definePrismatic({
  id:'blk-rune-shell',
  description:'Parametric 3D wrapped geometry shell (dome, cone, torus, lotus) with procedural glyph energy veins.',
  build(ctx,params){
    const T=ctx.T,tr=createTracker(ctx)
    const shape=params.shape||'dome',rad=params.radius??1.8,gScale=params.glyphScale??8
    const segs=ctx.lod>=2?24:48
    let geo
    if(shape==='cone')geo=new T.ConeGeometry(rad,rad*1.6,segs,8,true)
    else if(shape==='torus')geo=new T.TorusGeometry(rad*0.82,rad*0.28,16,segs)
    else geo=new T.SphereGeometry(rad,segs,Math.max(10,segs>>1),0,Math.PI*2,0,Math.PI*0.62)

    const u=paletteUniforms(ctx)
    u.uGlyph={value:gScale}
    const mat=fxMaterial({
      uniforms:{...u},
      vertexShader:`varying vec2 vUv;varying vec3 vNormalV;varying vec3 vPos;void main(){vUv=uv;vPos=position;vNormalV=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
      fragmentShader:FRAG_COMMON+`uniform float uGlyph;
        void main(){
          float fres=pow(1.0-abs(dot(normalize(vNormalV),vec3(0.0,0.0,1.0))),1.7);
          float ring=abs(sin(vUv.y*uGlyph*3.14159-uTime*1.8));
          float spoke=abs(sin(vUv.x*uGlyph*2.0*3.14159+uTime*0.9));
          float runeMask=exp(-12.0*ring)+0.85*exp(-18.0*spoke)*(0.5+0.5*sin(vUv.y*20.0));
          float scan=0.5+0.5*sin(vUv.y*8.0-uTime*4.0);
          vec3 col=mix(uMid,uHigh,clamp(runeMask+fres*0.7,0.0,1.0))*(0.55+scan*0.55)*uIntensity;
          float a=clamp((runeMask*0.78+fres*0.65)*uEnv,0.0,0.92);
          gl_FragColor=vec4(col,a);
        }`,
      transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide
    })
    const m=tr.mesh('rune_shell',geo,mat,3)
    m.position.y=shape==='torus'?1.4:0.25

    return {
      update(t){
        const s=timeState(t,ctx,params,'loop')
        u.uTime.value=s.t;u.uEnv.value=s.env;u.uIntensity.value=params.intensity??1.5
        m.rotation.y=s.t*0.55
      },
      dispose:()=>tr.dispose()
    }
  }
})
