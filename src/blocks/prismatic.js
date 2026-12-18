// Six TsubuNova-inspired prismatic & field-reactive VFX blocks (MIT architectural adaptation).
// Pure fxMaterial + core/blocks + deterministic update(t) across all LODs (0..3).
import {defineBlock} from '../core/blocks.js'
import {fxMaterial} from '../core/material.js'
import {clamp,createTracker,makeBlockMaterial,paletteUniforms,timeState} from './shared.js'

const FRAG_COMMON=`
uniform vec3 uShadow;
uniform vec3 uMid;
uniform vec3 uHigh;
uniform float uTime;
uniform float uPhase;
uniform float uEnv;
uniform float uSeed;
uniform float uIntensity;
varying vec2 vUv;
varying vec3 vNormalV;
varying vec3 vPos;
`

defineBlock({
  id:'blk-aurora-weave',
  name:'Aurora Weave',
  description:'Harmonic iridescent ribbon weave with Fresnel cosine-spectrum shading and flowing sine ripples.',
  type:'aura',role:'ambient',archetype:'aura-trail',element:'Air',scale:'epic',playback:'loop',duration:4.5,
  params:{
    radius:{type:'number',default:2.2,minimum:0.6,maximum:6,label:'Span Radius'},
    height:{type:'number',default:2.4,minimum:0.5,maximum:6,label:'Curtain Height'},
    ribbonCount:{type:'integer',default:4,minimum:1,maximum:8,label:'Weave Ribbons'},
    waveSpeed:{type:'number',default:1.2,minimum:0.1,maximum:4,label:'Wave Speed'},
    iridescence:{type:'number',default:0.85,minimum:0,maximum:2,label:'Iridescence'},
    intensity:{type:'number',default:1.5,minimum:0.2,maximum:4,label:'Intensity'}
  },
  anchors:{origin:[0,1.2,0],peak:[0,2.8,0]},
  events:[{at:0.5,type:'phase:PeakWeave',power:0.6,span:0.4}],
  actions:['start','stop','fade'],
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

defineBlock({
  id:'blk-orbital-helix',
  name:'Orbital Helix',
  description:'Twin counter-rotating luminous energy helices with trailing sparks and core mist inspired by AzureHelix.',
  type:'rift',role:'support',archetype:'vortex-gravity',element:'Arcane',scale:'medium',playback:'loop',duration:4.0,
  params:{
    radius:{type:'number',default:1.4,minimum:0.3,maximum:4,label:'Orbit Radius'},
    height:{type:'number',default:2.8,minimum:0.6,maximum:7,label:'Helix Height'},
    turns:{type:'number',default:1.8,minimum:0.5,maximum:5,label:'Helix Turns'},
    sparkCount:{type:'integer',default:64,minimum:8,maximum:160,label:'Stardust Count'},
    intensity:{type:'number',default:1.6,minimum:0.3,maximum:4,label:'Intensity'}
  },
  anchors:{origin:[0,0,0],core:[0,1.4,0]},
  events:[{at:0.5,type:'phase:Conjunction',power:0.75,span:0.35}],
  actions:['start','stop','fade'],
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

defineBlock({
  id:'blk-astral-bloom',
  name:'Astral Bloom',
  description:'Parametric multi-tier lotus petal surface with luminous vein filigree and pulsing astral star core.',
  type:'seal',role:'support',archetype:'rune-seal',element:'Light',scale:'epic',playback:'loop',duration:5.0,
  params:{
    radius:{type:'number',default:2.1,minimum:0.6,maximum:5.5,label:'Bloom Radius'},
    petals:{type:'integer',default:8,minimum:4,maximum:16,label:'Petal Lobes'},
    cupDepth:{type:'number',default:0.85,minimum:0.1,maximum:2.0,label:'Cup Depth'},
    spin:{type:'number',default:0.45,minimum:-3,maximum:3,label:'Spin Speed'},
    intensity:{type:'number',default:1.6,minimum:0.3,maximum:4,label:'Intensity'}
  },
  anchors:{origin:[0,1.2,0],core:[0,1.2,0]},
  events:[{at:0.5,type:'phase:FullBloom',power:0.9,span:0.4}],
  actions:['start','stop','fade'],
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

defineBlock({
  id:'blk-crystal-vein',
  name:'Crystal Vein',
  description:'Erupting faceted crystal spires with internal mineral veins and razor Fresnel specular edges.',
  type:'crystal',role:'attack',archetype:'debris-fracture',element:'Ice',scale:'medium',playback:'once',duration:2.6,
  params:{
    radius:{type:'number',default:1.8,minimum:0.5,maximum:5,label:'Cluster Radius'},
    spireCount:{type:'integer',default:12,minimum:4,maximum:24,label:'Crystal Spires'},
    height:{type:'number',default:2.4,minimum:0.6,maximum:6,label:'Spire Height'},
    intensity:{type:'number',default:1.6,minimum:0.3,maximum:4,label:'Intensity'}
  },
  anchors:{origin:[0,0,0],tip:[0,2.2,0]},
  events:[{at:0.25,type:'impact',power:0.85,span:0.25}],
  actions:['start','stop','fade','shatter'],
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

defineBlock({
  id:'blk-solar-lensing',
  name:'Solar Lensing',
  description:'Gravitational black-hole Einstein-ring distortion with warped accretion bands and solar corona flare.',
  type:'rift',role:'attack',archetype:'vortex-gravity',element:'Shadow',scale:'epic',playback:'loop',duration:4.5,
  params:{
    coreRadius:{type:'number',default:0.85,minimum:0.3,maximum:2.5,label:'Event Horizon'},
    ringRadius:{type:'number',default:2.8,minimum:1.0,maximum:6.5,label:'Accretion Radius'},
    dopplerBoost:{type:'number',default:1.35,minimum:0.2,maximum:3.0,label:'Doppler Boost'},
    intensity:{type:'number',default:1.8,minimum:0.3,maximum:4,label:'Intensity'}
  },
  anchors:{origin:[0,1.6,0],core:[0,1.6,0]},
  events:[{at:0.5,type:'phase:HorizonPeak',power:0.95,span:0.4}],
  actions:['start','stop','fade'],
  build(ctx,params){
    const T=ctx.T,tr=createTracker(ctx)
    const rCore=params.coreRadius??0.85,rRing=params.ringRadius??2.8
    const u=paletteUniforms(ctx)
    u.uDoppler={value:params.dopplerBoost??1.35}

    const holder=new T.Group()
    holder.position.y=1.65
    tr.add(holder)

    const holeGeo=new T.SphereGeometry(rCore,ctx.lod>=2?16:32,ctx.lod>=2?12:24)
    const holeMat=makeBlockMaterial(ctx,{
      uniforms:{...u},
      blending:T.NormalBlending,
      depthWrite:true,
      vertex:`varying vec2 vUv;varying vec3 vNormalV;varying vec3 vPos;void main(){vUv=uv;vPos=position;vNormalV=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
      fragment:FRAG_COMMON+`
        void main(){
          float ndv=abs(dot(normalize(vNormalV),vec3(0.0,0.0,1.0)));
          float fres=pow(1.0-ndv,4.2);
          float razor=pow(1.0-ndv,9.0);
          vec3 abyss=vec3(0.004,0.004,0.008);
          vec3 rim=mix(uHigh*1.6,vec3(1.0,0.99,1.0)*2.5,sat(razor*1.4));
          vec3 col=mix(abyss,rim*uIntensity,sat(fres*1.2))*uEnv;
          gl_FragColor=vec4(col,sat(0.98*uEnv));
        }`
    })
    tr.mesh('event_horizon',holeGeo,holeMat,1,holder)

    const discGeo=new T.RingGeometry(rCore*1.02,rRing,ctx.lod>=2?48:96,6)
    discGeo.rotateX(-Math.PI*0.42)
    const discMat=makeBlockMaterial(ctx,{
      uniforms:{...u},
      vertex:`varying vec2 vUv;varying vec3 vNormalV;varying vec3 vPos;void main(){vUv=uv;vPos=position;vNormalV=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
      fragment:FRAG_COMMON+`uniform float uDoppler;
        void main(){
          float r=length(vPos.xz);
          float a=atan(vPos.z,vPos.x);
          float normR=clamp((r-0.85)/2.2,0.0,1.0);
          float swirlA=a+3.2/max(0.25,r)-uTime*2.8;
          float wave=smoothstep(0.22,0.92,0.5+0.5*sin(r*14.0-uTime*4.2+swirlA*3.0));
          float doppler=0.75+uDoppler*0.45*sin(a-0.4);
          float einstein=exp(-14.0*normR)*smoothstep(0.0,0.08,normR);
          float ringEdge=exp(-5.0*normR)*smoothstep(0.0,0.14,normR);
          vec3 darkWave=mix(uShadow*0.45,vec3(0.12,0.16,0.38),0.5);
          vec3 silverWave=mix(uHigh,vec3(0.96,0.98,1.0)*1.55,0.65);
          vec3 col=mix(darkWave,silverWave,sat(wave*0.78+einstein*0.95))*doppler*(0.75+1.5*ringEdge)*uIntensity;
          float alpha=clamp((ringEdge*0.92+0.32*wave*(1.0-normR)+einstein*0.65)*uEnv,0.0,0.98);
          gl_FragColor=vec4(col,alpha);
        }`
    })
    tr.mesh('accretion_disc',discGeo,discMat,3,holder)

    const lensGeo=new T.TorusGeometry(rCore*1.12,0.06,12,ctx.lod>=2?48:84)
    tr.mesh('einstein_lens',lensGeo,discMat,4,holder)

    return {
      update(t){
        const s=timeState(t,ctx,params,'loop')
        u.uTime.value=s.t;u.uEnv.value=s.env;u.uIntensity.value=params.intensity??1.8
        for(const ch of holder.children)if(ch.material?.uniforms){
          ch.material.uniforms.uTime.value=u.uTime.value
          ch.material.uniforms.uEnv.value=u.uEnv.value
          ch.material.uniforms.uIntensity.value=u.uIntensity.value
        }
        ctx.emitLight({color:ctx.palette[1],position:[0,1.65,0],intensity:(params.intensity??1.8)*2.4*s.env,distance:10})
        ctx.emitPost({bloomSpike:0.55*s.env,exposureBoost:1+0.15*s.env})
      },
      dispose:()=>tr.dispose()
    }
  }
})

defineBlock({
  id:'blk-rune-shell',
  name:'Rune Shell',
  description:'Parametric 3D wrapped geometry shell (dome, cone, torus, lotus) with procedural glyph energy veins.',
  type:'seal',role:'defense',archetype:'rune-seal',element:'Light',scale:'medium',playback:'loop',duration:4.0,
  params:{
    shape:{type:'string',default:'dome',enum:['dome','cone','torus','lotus'],label:'Shell Profile'},
    radius:{type:'number',default:1.8,minimum:0.5,maximum:5.0,label:'Shell Radius'},
    glyphScale:{type:'number',default:8.0,minimum:2.0,maximum:20.0,label:'Glyph Frequency'},
    intensity:{type:'number',default:1.5,minimum:0.3,maximum:4,label:'Intensity'}
  },
  anchors:{origin:[0,0,0],crown:[0,2.2,0]},
  events:[{at:0.4,type:'phase:GlyphPulse',power:0.7,span:0.35}],
  actions:['start','stop','fade'],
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
