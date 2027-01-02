import {definePrismatic,FRAG_COMMON} from './shared.js'
import {fxMaterial} from '../../core/material.js'
import {clamp,createTracker,paletteUniforms,timeState} from '../shared.js'

definePrismatic({
  id:'blk-astral-bloom',
  description:'Parametric multi-tier lotus petal surface with luminous vein filigree and pulsing astral star core.',
  build(ctx,params){
    const T=ctx.T,tr=createTracker(ctx)
    const rad=params.radius??2.1,lobes=clamp(Math.round(params.petals??8),4,16),depth=params.cupDepth??0.85
    const segR=ctx.lod>=2?10:18,segA=ctx.lod>=2?48:96
    const u=paletteUniforms(ctx)
    u.uLobes={value:lobes}

    const holder=new T.Group()
    holder.position.y=1.25
    tr.add(holder)

    for(const tier of [0,1]){
      const geo=new T.RingGeometry(0.06,rad*(tier?0.74:1.0),segA,segR)
      const pos=geo.attributes.position
      for(let i=0;i<pos.count;i++){
        const x=pos.getX(i),y=pos.getY(i)
        const r=Math.hypot(x,y)/rad,a=Math.atan2(y,x)
        const fold=Math.cos(lobes*(a+0.38*r)+tier*0.35)
        const zCup=depth*(tier?1.15:0.78)*(r*r*(0.65+0.42*fold))
        pos.setXYZ(i,x,zCup,y)
      }
      geo.computeVertexNormals()
      const mat=fxMaterial({
        uniforms:{...u,uTier:{value:tier}},
        vertexShader:`varying vec2 vUv;varying vec3 vNormalV;varying vec3 vPos;void main(){vUv=uv;vPos=position;vNormalV=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
        fragmentShader:FRAG_COMMON+`uniform float uLobes;uniform float uTier;
          void main(){
            float r=length(vPos.xz)/2.2;
            float a=atan(vPos.z,vPos.x);
            float phase=uTime*1.4;
            float swirl=a+0.48*r+0.12*sin(phase-r*5.0);
            float petal=0.5+0.5*cos(uLobes*swirl+phase*(uTier>0.5?-1.0:1.0));
            float blade=0.22+0.68*pow(petal,0.62);
            float edge=r-blade*(0.92+0.06*sin(phase*2.0));
            float rim=exp(-48.0*abs(edge));
            float vein=exp(-28.0*abs(sin(uLobes*0.5*swirl+phase*0.5)))*smoothstep(0.08,0.28,r);
            float star=exp(-9.0*r)+exp(-65.0*min(abs(vPos.x),abs(vPos.z)))*exp(-2.2*r);
            float lum=(rim*1.2+vein*0.65+star*1.15+0.28*petal*smoothstep(1.0,0.2,r))*uIntensity;
            vec3 tint=mix(uMid,uHigh,clamp(rim+star*0.8,0.0,1.0));
            float alpha=clamp(lum*0.62*uEnv*smoothstep(1.18,0.55,r),0.0,0.96);
            gl_FragColor=vec4(tint*lum,alpha);
          }`,
        transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide
      })
      tr.mesh('petal_tier_'+tier,geo,mat,3+tier,holder)
    }

    return {
      update(t){
        const s=timeState(t,ctx,params,'loop')
        holder.rotation.y=s.t*(params.spin??0.45)
        for(const m of holder.children){
          m.material.uniforms.uTime.value=s.t
          m.material.uniforms.uEnv.value=s.env
          m.material.uniforms.uIntensity.value=params.intensity??1.6
        }
      },
      dispose:()=>tr.dispose()
    }
  }
})
