import * as T from 'three'
import {fxMaterial} from '../../../core/material.js'
import {STUDIO_FLOOR_Y as floorY} from '../../../engine/soundstage.js'
import {layer,premultiplied} from '../table.js'

// A sweep leaves a curtain: every place the beam stood a moment ago still
// glows, in threads that lead back to the hand. The same sector is burnt
// into the floor and stays longer.
const samples=48,columns=2
export function createFan(group,cast,plan,casts,tones,skin){
  const map=new T.DataTexture(new Float32Array(samples*casts.length*columns*4),samples*columns,casts.length,T.RGBAFormat,T.FloatType)
  const tip=new T.Vector3(),hand=new T.Vector3()
  // The hand is only known from its pose, so its way is taken down once.
  casts.forEach((e,i)=>{
    const b=plan.beats[e.beat],span=e.contact+e.hold-e.launch
    for(let j=0;j<samples;j++){
      cast.poseHero(e.launch+span*j/(samples-1),b)
      cast.hero.point('staff_orb',tip)
      cast.hero.point('hand_R',hand)
      hand.subVectors(tip,hand).normalize().multiplyScalar(cast.sweepAim.distanceTo(tip)).add(tip)
      map.image.data.set([...tip.toArray(),0,...hand.toArray(),0],(i*samples+j)*columns*4)
    }
  })
  map.needsUpdate=true
  const uniforms={uPath:{value:map},uNow:{value:new T.Vector4(-1,0,1,0)},uTime:{value:0}}
  const dark=skin==='eclipse',grid=new T.PlaneGeometry(1,1,40,1).translate(.5,.5,0)
  const make=(flat,span,order)=>{
    const material=fxMaterial({...premultiplied,depthWrite:dark&&!flat,uniforms:{...uniforms,...tones},fragmentChunks:['hash21_a','noise2d','fbm3'],
      ...(flat?{polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}:{}),
      vertex:`
        // uNow: which cast, its launch, its length, seconds since it ended.
        uniform highp sampler2D uPath;
        uniform vec4 uNow;
        uniform float uTime;
        varying float age,s,when,share;
        vec3 spot(float x,float side){
          float i=min(floor(x),${samples-2}.);
          ivec2 at=ivec2(int(i)*2+int(side),int(uNow.x));
          return mix(texelFetch(uPath,at,0).xyz,texelFetch(uPath,at+ivec2(2,0),0).xyz,x-i);
        }
        void main(){
          if(uNow.x<0.){gl_Position=vec4(2.,2.,2.,1.);return;}
          age=position.x*position.x*${span.toFixed(2)};
          when=max(uNow.y,uTime-age);age=uTime-when;
          float x=clamp((when-uNow.y)/uNow.z,0.,1.)*${samples-1}.;
          vec3 a=spot(x,0.),b=spot(x,1.);
          share=position.y;s=share*distance(a,b);
          vec3 at=mix(a,b,share);
          ${flat?`at.y=${(floorY+.017).toFixed(4)};`:''}
          gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
        }`,
      fragment:`
        uniform vec3 uShade,uBody,uEdge,uCore,uTip;
        uniform vec4 uNow;
        uniform float uTime;
        varying float age,s,when,share;
        void main(){
          float old=age/${span.toFixed(2)};
          float thread=noise(vec2(when*${skin==='ice'||skin==='light'?'95.':'62.'},s*.16)),torn=noise(vec2(when*21.,s*.8-uTime*${dark?'-4.':'6.'}));
          ${flat?`
          float coal=noise(vec2(when*90.,s*3.1)),ground=smoothstep(.15,.6,share)*(1.-smoothstep(.96,1.,share));
          float d=(.55*thread+.55*coal-old*1.05)*ground;
          float a=smoothstep(.12,.4,d);
          gl_FragColor=vec4(mix(uBody*.8,uEdge,smoothstep(.35,.8,d))*a*(.35+1.1*coal*coal)*(1.-old)*1.2,a*.6);`:`
          float d=.58*thread+.62*torn-old*1.25-.1;
          float a=smoothstep(0.,${skin==='ice'?'.02':'.16'},d)*smoothstep(0.,.12,share);
          float rim=exp(-max(0.,d)*${dark?'14.':'9.'});
          ${dark?`
          if(a<.3)discard;
          gl_FragColor=vec4((uBody*rim*1.2+uEdge*rim*rim)*(1.-old*.6),1.);`:`
          vec3 c=mix(uShade*.5,uBody,smoothstep(.02,.3,d));
          c=mix(c,uEdge,smoothstep(.22,.6,d))+uCore*smoothstep(.55,.95,d)*.8;
          c+=uEdge*rim*${skin==='lunar'||skin==='ice'?'.5':'.12'};
          gl_FragColor=vec4(c*a*.8,a*${skin==='fire'?'.5':'.28'});`}`}
          if(gl_FragColor.a<.004)discard;
        }`})
    return layer(group,flat?'Burnt sector':'Beam curtain',grid,material,order)
  }
  make(false,.36,5)
  make(true,1.15,2)
  return function update(t,e,i){
    const {uNow,uTime}=uniforms
    uTime.value=t
    const end=e?e.contact+e.hold:0
    uNow.value.set(e&&t>e.launch&&t<end+1.2?i:-1,e?.launch??0,e?end-e.launch:1,t-end)
  }
}
