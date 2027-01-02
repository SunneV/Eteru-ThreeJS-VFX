import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {frontGLSL,hallGLSL,heatGLSL,hits} from './glsl.js'

// A thin tense sheet in front of a defender. It has no picture of its own: a
// barrier paints it. The sheet knows how a blow dents it, how the ripples run
// and how far below its surface something lies.
export function wardUniforms(palette,seed=0){
  const result={
    strikes:{value:Array.from({length:hits},()=>new T.Vector4(0,0,0,-1))},
    blows:{value:Array.from({length:hits},()=>new T.Vector4(1,0,0,0))},
    span:{value:1.15},blunt:{value:0},clock:{value:0},gain:{value:0},rise:{value:1},seed:{value:seed},
    deep:{value:new T.Color(palette[0])},body:{value:new T.Color(palette[1])},pale:{value:new T.Color(palette[2])}
  }
  return result as typeof result & {contact?:T.IUniform<T.Vector3>,age?:T.IUniform<number>}
}

export const toEyeGLSL=`
  // The eye as the sheet sees it, whatever way the sheet is turned.
  vec3 eyeOf(vec3 local){
    mat3 m=mat3(modelMatrix);
    return (cameraPosition-(modelMatrix*vec4(local,1.)).xyz)*m/dot(m[0],m[0]);
  }
`

export const swellGLSL=/* glsl */`
  // Height of the sheet and its slope: a dent that swings back and a packet
  // of short waves that runs outward, slower and slower.
  vec3 swell(vec2 p){
    vec3 sum=vec3(0.);
    for(int i=0;i<${hits};i++){
      float t=strikes[i].w;
      if(t<0.||t>1.9)continue;
      vec2 v=p-strikes[i].xy;
      v-=blows[i].xy*clamp(dot(v,blows[i].xy),-blows[i].w,blows[i].w);
      float d=length(v),x=d-1.25*(1.-exp(-t*4.6));
      vec2 way=v/max(d,.001);
      float run=exp(-x*x*22.)*exp(-t*2.6)*.5*smoothstep(0.,.03,t);
      float dent=exp(-d*d*9.)*exp(-t*6.)*cos(t*24.);
      sum.x+=run*cos(x*34.)-dent;
      sum.yz+=way*(run*(-34.*sin(x*34.)-44.*x*cos(x*34.))*.05+dent*18.*d*.12);
    }
    return sum;
  }
  // Light that is driven outward from the blow in torn streaks, never a ring.
  float splash(vec2 p){
    float sum=0.;
    for(int i=0;i<${hits};i++){
      float t=strikes[i].w;
      if(t<0.||t>.8)continue;
      vec2 v=p-strikes[i].xy;
      float along=clamp(dot(v,blows[i].xy),-blows[i].w,blows[i].w);
      v-=blows[i].xy*along;
      float d=length(v);
      vec2 way=v/max(d,.001);
      float ray=noise(way*7.+along*9.+float(i)*13.+seed),fine=noise(way*23.+along*31.+seed*2.+d*2.);
      float torn=.55*ray+.45*fine,front=1.5*(1.-exp(-t*15.))*(.35+.8*torn);
      float tail=smoothstep(front*.25,front,d)*(1.-smoothstep(front,front+.05,d));
      sum+=tail*pow(torn,3.)*5.*exp(-t*7.5)+exp(-d*(9.+60.*t))*exp(-t*9.)*(.5+1.6*torn*torn);
    }
    return sum;
  }
`

export function createFilm(parent,uniforms,{paint,chunks=[],pieces='',size=1.24,order=4,segments=48,name='Ward film',blending=undefined as T.Blending|undefined}){
  const material=fxMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    blending:blending??T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    fragmentChunks:['hash21_a','noise2d','fbm3',...chunks],
    vertex:`
      varying vec2 p;
      varying vec3 eye;
      uniform float span,blunt;
      ${toEyeGLSL}
      void main(){
        p=position.xy;
        // A shallow bowl towards the attacker.
        vec3 at=vec3(p,-.13*dot(p,p));
        eye=eyeOf(at);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(at,1.);
      }`,
    fragment:`
      uniform vec3 deep,body,pale;
      uniform float clock,gain,rise,seed;
      varying vec2 p;
      varying vec3 eye;
      ${frontGLSL}
      ${hallGLSL}
      ${heatGLSL}
      ${swellGLSL}
      // Where the line of sight meets something that lies this deep.
      vec2 below(vec2 q,float depth){
        vec3 e=normalize(eye);
        return q-e.xy/max(.3,abs(e.z))*sign(e.z)*depth;
      }
      ${pieces}
      void main(){
        vec3 light=vec3(0.),n=normalize(vec3(0.,0.,1.)),e=normalize(eye);
        float cover=0.,r=length(p);
        ${paint}
        cover=clamp(cover*gain,0.,1.);
        light*=gain;
        if(cover<.004&&max(light.r,max(light.g,light.b))<.004)discard;
        gl_FragColor=vec4(light,cover);
      }`
  })
  const mesh=new T.Mesh(new T.CircleGeometry(size,segments),material)
  mesh.name=name
  mesh.frustumCulled=false
  mesh.renderOrder=order
  parent.add(mesh)
  return mesh
}
