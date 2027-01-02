import * as T from 'three'
import {fireSurface,moonSurface,surface} from './surfaceShader.js'
import {fxMaterial} from '../../../core/material.js'

const common=`
  uniform float t,seed,uLook;
  uniform vec3 deep,mid,high;
  varying vec2 coord;
  varying vec4 paint;
  varying vec3 eye,n,modelPoint;
`
const vertex=common+`
  attribute vec4 ink;
  void main(){
    paint=ink;
    coord=uv;
    modelPoint=position;
    vec4 p=modelViewMatrix*vec4(position,1.);
    n=normalMatrix*normal;
    // The light ribbons remain camera facing even when the clock is paused.
    if(ink.w>0.){
      float size=ink.w*min(length(modelViewMatrix[0].xyz),
        min(length(modelViewMatrix[1].xyz),length(modelViewMatrix[2].xyz)));
      if(ink.z>.5)p.xy+=uv*size;
      else {
        vec3 axis=cross(mat3(modelViewMatrix)*normal,-p.xyz);
        p.xyz+=axis/max(.0001,length(axis))*size*uv.y;
      }
    }
    eye=-p.xyz;
    gl_Position=projectionMatrix*p;
  }
`
const palette=`
  vec3 grade(float x){
    return mix(mix(deep,mid,smoothstep(.0,.5,x)),high,smoothstep(.5,1.,x));
  }
`

const body=common+palette+surface
const fireBody=common+palette+fireSurface
const lunarBody=common+palette+moonSurface

const light=common+palette+`
  void main(){
    float opacity;
    vec3 color=grade(paint.x);
    if(paint.z<.5){
      float a=clamp(1.-abs(coord.y),0.,1.);
      float core=pow(a,9.);
      opacity=.36*a*a+.64*core;
      color=mix(color,high,.26*core);
    }else{
      float r2=dot(coord,coord);
      float edge=1.-smoothstep(.58,1.,r2);
      opacity=(.25*exp(-5.3*r2)+.75*exp(-64.*r2))*edge;
      if(paint.z>1.5){
        vec2 ray=abs(coord);
        float spikes=exp(-92.*min(ray.x,ray.y))*exp(-4.3*max(ray.x,ray.y));
        opacity+=spikes*edge;
      }
    }
    if(opacity<.003)discard;
    gl_FragColor=vec4(color*paint.y,opacity);
  }
`

// Draw a soft broken edge within an octagon. Turbulent advection is local to
// each plume so the density keeps changing even in a still camera shot.
const smoke=common+palette+`
  void main(){
    vec2 p=coord;
    float r=dot(p,p);
    if(r>.99)discard;
    vec2 st=p*2.7+paint.z*27.+seed;
    st.y-=t*4.6;
    float eddy=fbm(st);
    float vapor=fbm(st*1.72+eddy*2.96+t*1.5);
    float falloff=1.-smoothstep(.0,.91,r+.44*(eddy-.5));
    float opacity=falloff*smoothstep(.15,.83,vapor+.24*(eddy-.5))*paint.y;
    if(opacity<.004)discard;
    vec3 color=grade(paint.x)*(.32+.66*vapor-.21*p.y);
    if(paint.z>3.){
      float fire=.62*eddy+.38*vapor-.31*p.y;
      color=grade(.07+.89*smoothstep(.24,.91,fire))*(.67+.55*fire);
      opacity*=smoothstep(.18,.58,fire);
    }
    gl_FragColor=vec4(color,clamp(opacity,0.,.93));
  }
`

export function dye(r,clouds,surfaceKind){
  const fragment=surfaceKind==='fire'?fireBody:surfaceKind==='moon'?lunarBody:body
  const [deep,mid,high]=r.colors
  const uniforms={
    t:{value:0},seed:{value:((r.seed??r.id??1)%4096)*.01},
    deep:{value:new T.Color(deep)},mid:{value:new T.Color(mid)},high:{value:new T.Color(high)}
  }
  const opts={uniforms,vertex,look:r.style,side:T.DoubleSide,forceSinglePass:true}
  const solid=fxMaterial({...opts,fragment,fragmentChunks:['hash21_b','noise2d','fbm3']})
  const glow=fxMaterial({...opts,fragment:light,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  glow.userData.softDistance=.046
  const vapor=clouds?fxMaterial({...opts,fragment:smoke,transparent:true,depthWrite:false,
    fragmentChunks:['hash21_b','noise2d','fbm3']}):null
  if(vapor)vapor.userData.softDistance=.17
  return {solid,glow,vapor,phase:uniforms.t}
}
