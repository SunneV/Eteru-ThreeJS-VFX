import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {heatGLSL} from './glsl.js'

// The owner holds the dome by threads that rise from the raised hand to the
// crown. They are thin and quiet, a blow on the dome runs down them into the
// hand, and when the dome breaks they snap and whip back.
export function createFeed(tracker,uniforms,{compact}){
  const strands=compact?3:7,strip=new T.PlaneGeometry(2,1,1,compact?18:36).translate(0,.5,0)
  const geometry=new T.InstancedBufferGeometry()
  geometry.index=strip.index
  geometry.setAttribute('position',strip.attributes.position)
  geometry.setAttribute('strand',new T.InstancedBufferAttribute(Float32Array.from({length:strands},(_,i)=>i/strands),1))
  geometry.instanceCount=strands
  const thread=tracker.mesh('Ward feed',geometry,fxMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    vertex:`
      attribute float strand;
      uniform vec3 hand,tap;
      uniform vec4 strikes[4];
      uniform float clock,after,damage;
      varying vec2 p;
      varying float hot;
      float sq(float x){return x*x;}
      vec3 lane(float v){
        float a=strand*37.+v*(2.+9.*fract(strand*3.3))*(fract(strand*7.1)>.5?1.:-1.)+clock*(.6+strand),open=sin(v*3.1416);
        float jolt=strikes[0].w<0.?0.:exp(-strikes[0].w*5.)*sin(v*19.-strikes[0].w*48.);
        vec3 at=mix(hand,tap,v);
        float own=.45+.55*sin(v*(4.+11.*fract(strand*5.7))+strand*40.+clock*.8);
        at.xz+=vec2(cos(a),sin(a))*open*((.04+.24*strand)*own+.20*jolt+.1*damage);
        at+=vec3(sin(v*13.+strand*60.),0.,cos(v*11.+strand*80.))*.03*open;
        return at;
      }
      void main(){
        // Snapped at the crown: the free end whips back towards the hand.
        float whip=after<0.?0.:1.-exp(-after*9.),v=position.y*(1.-whip*(.82+.16*strand));
        vec3 at=lane(v),next=lane(v+.01);
        at.xz+=whip*position.y*vec2(sin(clock*31.+strand*20.+position.y*7.),cos(clock*27.+strand*30.+position.y*6.))*.4;
        vec4 mv=modelViewMatrix*vec4(at,1.),mw=modelViewMatrix*vec4(next,1.);
        vec2 way=normalize(mw.xy-mv.xy+.00001);
        mv.xy+=vec2(-way.y,way.x)*position.x*(.006+.012*fract(strand*7.3))*(1.2-.7*position.y);
        // A pulse for every blow, from the crown down into the hand.
        hot=0.;
        for(int i=0;i<4;i++)if(strikes[i].w>=0.)hot+=exp(-sq((1.-v-strikes[i].w*3.6)*5.))*exp(-strikes[i].w*1.5);
        hot+=.24+.16*sin(v*21.-clock*8.+strand*30.);
        if(after>=0.)hot=1.2*exp(-after*7.);
        p=vec2(position.x,position.y);
        gl_Position=after>.55?vec4(2.,2.,2.,1.):projectionMatrix*mv;
      }`,
    fragment:`
      uniform vec3 deep,body,pale;
      uniform float rise,after;
      varying vec2 p;
      varying float hot;
      ${heatGLSL}
      void main(){
        float core=1.-abs(p.x),gain=rise*(after<0.?1.:exp(-after*5.));
        gl_FragColor=vec4(heated(hot,deep,body,pale)*core*(.35+1.6*hot),core*.5*min(1.,hot))*gain;
      }`
  }),7)
  // What the hand holds: a small cut stone, no taller than a finger.
  const focus=tracker.mesh('Ward focus',new T.OctahedronGeometry(.085),new T.MeshBasicMaterial({color:uniforms.pale.value,transparent:true,depthWrite:false}),8)
  focus.scale.set(.62,1.35,.62)
  return (t,after)=>{
    thread.visible=after<.55
    focus.visible=after<0
    focus.position.copy(uniforms.hand.value)
    focus.rotation.set(0,t*2.2,0)
    focus.material.opacity=uniforms.rise.value
  }
}
