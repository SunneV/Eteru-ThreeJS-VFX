import {definePrismatic,FRAG_COMMON} from './shared.js'
import {fxMaterial} from '../../core/material.js'
import {createTracker,paletteUniforms,timeState} from '../shared.js'

definePrismatic({
  id:'blk-aurora-weave',
  build(ctx,params){
    const T=ctx.T,tr=createTracker(ctx)
    const count=Math.max(1,Math.min(8,Math.round((params.ribbonCount??4)*(ctx.lod>=2?0.5:1))))
    const rad=params.radius??2.2,h=params.height??2.4,speed=params.waveSpeed??1.2,irid=params.iridescence??0.85
    const segs=ctx.lod>=2?28:56
    const u=paletteUniforms(ctx)
    u.uIrid={value:irid}

    const meshes=[]
    for(let i=0;i<count;i++){
      const geo=new T.CylinderGeometry(rad*(0.65+0.14*i),rad*(0.75+0.12*i),h,segs,8,true)
      const pos=geo.attributes.position
      for(let k=0;k<pos.count;k++){
        const vx=pos.getX(k),vy=pos.getY(k),vz=pos.getZ(k)
        const ang=Math.atan2(vz,vx)
        const fold=1+0.16*Math.sin(ang*(3+i)+vy*1.4)
        pos.setXYZ(k,vx*fold,vy,vz*fold)
      }
      geo.computeVertexNormals()
      const mat=fxMaterial({
        uniforms:{...u,uIdx:{value:i}},
        vertexShader:`varying vec2 vUv;varying vec3 vNormalV;varying vec3 vPos;uniform float uTime;uniform float uIdx;void main(){vUv=uv;vPos=position;vec3 p=position;float a=atan(p.z,p.x);p.x+=0.14*sin(a*3.0+uTime*(1.1+0.2*uIdx)+p.y);p.z+=0.14*cos(a*3.0-uTime*0.9);vNormalV=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}`,
        fragmentShader:FRAG_COMMON+`uniform float uIrid;uniform float uIdx;
          void main(){
            float yFade=sin(3.14159*vUv.y);
            float seam=sin(vUv.x*6.28318*(3.0+uIdx)+uTime*1.8+sin(vUv.y*5.0-uTime));
            float w=0.5+0.5*seam;
            float spec=pow(w,2.2)*yFade;
            vec3 prism=0.5+0.5*cos(6.28318*(vUv.x*1.5+vUv.y*0.6+uTime*0.12+vec3(0.0,0.33,0.67)));
            vec3 base=mix(uMid,uHigh,smoothstep(0.25,0.9,w));
            vec3 col=mix(base,prism*uHigh*1.25,uIrid*0.55)*(0.45+spec*1.65)*uIntensity;
            float alpha=clamp(spec*yFade*uEnv*(0.52+0.3*w),0.0,0.95);
            gl_FragColor=vec4(col,alpha);
          }`,
        transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide
      })
      const m=tr.mesh('aurora_ribbon_'+i,geo,mat,2)
      m.position.y=h*0.48+i*0.08
      meshes.push(m)
    }

    return {
      update(t){
        const s=timeState(t,ctx,params,'loop')
        u.uTime.value=s.t*speed
        u.uPhase.value=s.p
        u.uEnv.value=s.env
        u.uIntensity.value=params.intensity??1.5
        for(let i=0;i<meshes.length;i++){
          meshes[i].material.uniforms.uTime.value=u.uTime.value
          meshes[i].material.uniforms.uEnv.value=u.uEnv.value
          meshes[i].material.uniforms.uIntensity.value=u.uIntensity.value
          meshes[i].rotation.y=s.t*speed*(i%2?0.18:-0.24)+i*0.7
        }
      },
      dispose:()=>tr.dispose()
    }
  }
})
