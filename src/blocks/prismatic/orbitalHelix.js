import {definePrismatic,FRAG_COMMON} from './shared.js'
import {fxMaterial} from '../../core/material.js'
import {clamp,createTracker,paletteUniforms,timeState} from '../shared.js'

definePrismatic({
  id:'blk-orbital-helix',
  description:'Twin counter-rotating luminous energy helices with trailing sparks and core mist inspired by AzureHelix.',
  build(ctx,params){
    const T=ctx.T,tr=createTracker(ctx)
    const rad=params.radius??1.4,h=params.height??2.8,turns=params.turns??1.8
    const u=paletteUniforms(ctx)
    const segs=ctx.lod>=2?48:96
    const buildCurve=(sign)=>{
      const pts=[]
      for(let i=0;i<=segs;i++){
        const q=i/segs,ang=sign*q*Math.PI*2*turns
        const r=rad*(0.45+0.55*Math.sin(Math.PI*q))
        pts.push(new T.Vector3(Math.cos(ang)*r,0.2+q*h,Math.sin(ang)*r))
      }
      return new T.TubeGeometry(new T.CatmullRomCurve3(pts),segs,0.065,ctx.lod>=2?5:8,false)
    }

    const holder=new T.Group()
    tr.add(holder)
    for(const sign of [1,-1]){
      const geo=buildCurve(sign)
      const mat=fxMaterial({
        uniforms:{...u,uSign:{value:sign}},
        vertexShader:`varying vec2 vUv;varying vec3 vNormalV;varying vec3 vPos;void main(){vUv=uv;vPos=position;vNormalV=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
        fragmentShader:FRAG_COMMON+`uniform float uSign;
          void main(){
            float endFade=sin(3.14159*vUv.x);
            float pulse=0.55+0.45*sin(vUv.x*18.0-uTime*5.0*uSign);
            vec3 c=uSign>0.0?mix(uMid,uHigh,pulse):mix(uShadow*2.0+uMid,uHigh,pulse*0.8);
            float a=clamp(endFade*pulse*uEnv,0.0,1.0);
            gl_FragColor=vec4(c*uIntensity*1.4,a);
          }`,
        transparent:true,blending:T.AdditiveBlending,depthWrite:false
      })
      tr.mesh(sign>0?'helix_a':'helix_b',geo,mat,3,holder)
    }

    const dustN=Math.max(8,Math.round((params.sparkCount??64)*(ctx.lod>=2?0.45:1)))
    const pPos=new Float32Array(dustN*3),pGeo=new T.BufferGeometry()
    for(let i=0;i<dustN;i++){
      const q=(i/dustN),ang=q*Math.PI*6.2
      const r=rad*(0.35+0.7*Math.sin(Math.PI*q))
      pPos[i*3]=Math.cos(ang)*r;pPos[i*3+1]=0.2+q*h;pPos[i*3+2]=Math.sin(ang)*r
    }
    pGeo.setAttribute('position',new T.BufferAttribute(pPos,3))
    const pMat=new T.PointsMaterial({color:ctx.palette[2],size:0.11,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
    const pts=new T.Points(pGeo,pMat)
    tr.trackGeo(pGeo);tr.trackMat(pMat);holder.add(pts)

    return {
      update(t){
        const s=timeState(t,ctx,params,'loop')
        holder.rotation.y=s.t*1.65
        for(const ch of holder.children)if(ch.material?.uniforms){
          ch.material.uniforms.uTime.value=s.t
          ch.material.uniforms.uEnv.value=s.env
          ch.material.uniforms.uIntensity.value=params.intensity??1.6
        }
        pMat.opacity=clamp(0.85*s.env,0,1)
      },
      dispose:()=>tr.dispose()
    }
  }
})
