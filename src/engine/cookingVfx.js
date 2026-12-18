import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {buildGeometry} from '../core/geometry/index.js'
import {lcg} from '../core/rng.js'

const RING_VS=`
varying vec2 vUv;
void main(){
  vUv=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
}`

const RUNE_RING_FS=`
uniform float uTime;
uniform float uAlpha;
uniform float uReveal;
uniform vec3 uColor;
uniform float uTicks;
uniform float uDir;
varying vec2 vUv;
void main(){
  vec2 p=vUv*2.0-1.0;
  float r=length(p);
  float a=atan(p.y,p.x)+uTime*uDir;
  float band=smoothstep(0.60,0.64,r)*(1.0-smoothstep(0.95,0.99,r));
  float outer=smoothstep(0.90,0.92,r)*(1.0-smoothstep(0.95,0.97,r));
  float inner=smoothstep(0.64,0.66,r)*(1.0-smoothstep(0.69,0.71,r));
  float seg=step(0.32,fract(a*uTicks/6.2831853));
  float runeWave=0.55+0.45*sin(a*uTicks*0.5+uTime*2.4*uDir);
  float glyph=smoothstep(0.71,0.75,r)*(1.0-smoothstep(0.86,0.90,r))*seg*runeWave;
  float pulse=0.72+0.28*sin(uTime*3.6+r*10.0);
  float alpha=(outer*0.9+inner*0.75+glyph*0.95)*band*pulse*uAlpha;
  vec3 col=mix(uColor,vec3(1.0,0.94,0.72),uReveal*0.65+glyph*0.25);
  gl_FragColor=vec4(col,clamp(alpha,0.0,1.0));
}`

const HALO_ARC_FS=`
uniform float uTime;
uniform float uAlpha;
uniform float uReveal;
uniform vec3 uColor;
varying vec2 vUv;
void main(){
  vec2 p=vUv*2.0-1.0;
  float r=length(p);
  float a=atan(p.y,p.x)+uTime*1.4;
  float arcMask=smoothstep(-0.35,0.25,sin(a))*smoothstep(0.76,0.82,r)*(1.0-smoothstep(0.92,0.98,r));
  float flare=uReveal*0.75*smoothstep(0.1,0.9,1.0-abs(r-0.84)*8.0);
  float alpha=(arcMask*0.85+flare)*uAlpha;
  gl_FragColor=vec4(mix(uColor,vec3(1.0,0.96,0.82),uReveal*0.5),clamp(alpha,0.0,1.0));
}`

const MOTE_VS=`
attribute float aSeed;
attribute float aRadius;
attribute float aSpeed;
uniform float uTime;
uniform float uReveal;
varying float vLife;
varying float vSeed;
void main(){
  float cycle=fract(aSeed+uTime*aSpeed*(1.0+uReveal*0.8));
  vLife=cycle;
  vSeed=aSeed;
  float angle=aSeed*6.2831853+uTime*(1.1+aSpeed*1.6)+cycle*2.8;
  float rad=aRadius*(1.0-0.25*cycle)*(1.0+uReveal*0.9);
  vec3 pos=vec3(cos(angle)*rad,0.08+cycle*2.35+uReveal*0.55,sin(angle)*rad);
  vec4 mv=modelViewMatrix*vec4(pos,1.0);
  gl_PointSize=clamp((18.0+14.0*sin(cycle*3.14159))/max(1.0,-mv.z),2.0,22.0);
  gl_Position=projectionMatrix*mv;
}`

const MOTE_FS=`
uniform float uAlpha;
uniform float uReveal;
uniform vec3 uColorA;
uniform vec3 uColorB;
varying float vLife;
varying float vSeed;
void main(){
  vec2 c=gl_PointCoord*2.0-1.0;
  float d=dot(c,c);
  if(d>1.0)discard;
  float soft=pow(1.0-d,1.8);
  float env=sin(vLife*3.14159265);
  vec3 col=mix(uColorA,uColorB,fract(vSeed*7.13));
  col=mix(col,vec3(1.0,0.96,0.78),uReveal*0.55);
  gl_FragColor=vec4(col,soft*env*uAlpha);
}`

export function createCookingVfx(){
  const group=new T.Group()
  group.name='aiCookingVfx'
  group.visible=false

  const goldColor=new T.Color('#ffaa33')
  const cyanColor=new T.Color('#38d9ff')

  const ringGeo1=new T.PlaneGeometry(3.4,3.4)
  ringGeo1.rotateX(-Math.PI/2)
  const ringMat1=fxMaterial({
    vertex:RING_VS,
    fragment:RUNE_RING_FS,
    uniforms:{
      uTime:{value:0},
      uAlpha:{value:0},
      uReveal:{value:0},
      uColor:{value:goldColor},
      uTicks:{value:16},
      uDir:{value:1}
    },
    transparent:true,
    blending:T.AdditiveBlending,
    depthWrite:false,
    side:T.DoubleSide
  })
  const ring1=new T.Mesh(ringGeo1,ringMat1)
  ring1.position.y=0.08
  ring1.name='cookingGoldRing'

  const ringGeo2=new T.PlaneGeometry(2.55,2.55)
  ringGeo2.rotateX(-Math.PI/2)
  const ringMat2=fxMaterial({
    vertex:RING_VS,
    fragment:RUNE_RING_FS,
    uniforms:{
      uTime:{value:0},
      uAlpha:{value:0},
      uReveal:{value:0},
      uColor:{value:cyanColor},
      uTicks:{value:12},
      uDir:{value:-1}
    },
    transparent:true,
    blending:T.AdditiveBlending,
    depthWrite:false,
    side:T.DoubleSide
  })
  const ring2=new T.Mesh(ringGeo2,ringMat2)
  ring2.position.y=0.25
  ring2.name='cookingCyanRing'

  const haloGeo=new T.PlaneGeometry(4.0,4.0)
  haloGeo.rotateX(-Math.PI/2)
  const haloMat=fxMaterial({
    vertex:RING_VS,
    fragment:HALO_ARC_FS,
    uniforms:{
      uTime:{value:0},
      uAlpha:{value:0},
      uReveal:{value:0},
      uColor:{value:goldColor}
    },
    transparent:true,
    blending:T.AdditiveBlending,
    depthWrite:false,
    side:T.DoubleSide
  })
  const haloArc=new T.Mesh(haloGeo,haloMat)
  haloArc.position.y=0.16
  haloArc.name='cookingHaloArc'

  const moteCount=72
  const rng=lcg(88421)
  const pos=new Float32Array(moteCount*3)
  const seeds=new Float32Array(moteCount)
  const radii=new Float32Array(moteCount)
  const speeds=new Float32Array(moteCount)
  for(let i=0;i<moteCount;i++){
    seeds[i]=rng()
    radii[i]=0.55+rng()*1.25
    speeds[i]=0.22+rng()*0.32
  }
  const moteGeo=buildGeometry({
    position:[pos,3],
    aSeed:[seeds,1],
    aRadius:[radii,1],
    aSpeed:[speeds,1]
  })
  const moteMat=fxMaterial({
    vertex:MOTE_VS,
    fragment:MOTE_FS,
    uniforms:{
      uTime:{value:0},
      uAlpha:{value:0},
      uReveal:{value:0},
      uColorA:{value:goldColor},
      uColorB:{value:cyanColor}
    },
    transparent:true,
    blending:T.AdditiveBlending,
    depthWrite:false
  })
  const motes=new T.Points(moteGeo,moteMat)
  motes.name='cookingMotes'
  motes.frustumCulled=false

  group.add(ring1,ring2,haloArc,motes)

  let mode='idle' // 'idle' | 'cooking' | 'revealing'
  let revealStart=null
  let lastTime=0
  let intensity=0
  const REVEAL_DURATION=0.75

  function setState(next){
    if(next==='cooking'){
      mode='cooking'
      revealStart=null
      group.visible=true
    }else if(next==='ready'){
      triggerReveal()
    }else{
      mode='idle'
      revealStart=null
      intensity=0
      group.visible=false
    }
  }

  function setCooking(active){
    setState(active?'cooking':'idle')
  }

  function triggerReveal(){
    mode='revealing'
    revealStart=lastTime
    group.visible=true
  }

  function update(timeSec=0){
    const t=Number.isFinite(timeSec)?timeSec:0
    lastTime=t
    if(mode==='idle'){
      group.visible=false
      return
    }
    let alpha=1
    let reveal=0
    let ringScale=1
    if(mode==='cooking'){
      intensity=Math.min(1,intensity+0.12)
      alpha=intensity
      ringScale=0.95+0.05*Math.sin(t*2.5)
    }else if(mode==='revealing'){
      if(revealStart===null)revealStart=t
      const age=Math.max(0,t-revealStart)
      const p=Math.min(1,age/REVEAL_DURATION)
      reveal=Math.sin(Math.min(1,p*1.4)*Math.PI*0.5)
      alpha=Math.max(0,1-p*p)
      ringScale=1+p*0.85
      if(p>=1){
        mode='idle'
        intensity=0
        group.visible=false
        return
      }
    }

    group.visible=true
    ring1.rotation.y=t*0.72
    ring2.rotation.y=-t*1.05
    haloArc.rotation.y=t*1.38
    ring1.position.y=0.08+0.025*Math.sin(t*2.2)
    ring2.position.y=0.25+0.03*Math.cos(t*2.7)
    ring1.scale.setScalar(ringScale)
    ring2.scale.setScalar(ringScale*(1+reveal*0.18))
    haloArc.scale.setScalar(ringScale*(1+reveal*0.3))

    for(const mat of [ringMat1,ringMat2,haloMat,moteMat]){
      mat.uniforms.uTime.value=t
      mat.uniforms.uAlpha.value=alpha
      mat.uniforms.uReveal.value=reveal
    }
  }

  function dispose(){
    for(const g of [ringGeo1,ringGeo2,haloGeo,moteGeo])g.dispose()
    for(const m of [ringMat1,ringMat2,haloMat,moteMat])m.dispose()
    group.removeFromParent()
  }

  return {
    group,
    setState,
    setCooking,
    triggerReveal,
    update,
    dispose,
    get state(){return mode}
  }
}
