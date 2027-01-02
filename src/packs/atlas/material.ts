import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {depthSource,sampleParticleDepth} from '../../engine/particleDepth.js'

const surfaceVertex=`
  attribute vec4 pigment;
  varying vec4 dye;
  varying vec3 n,eye,axis;
  void main(){
    mat4 mv=modelViewMatrix*instanceMatrix;
    vec4 p=mv*vec4(position,1.);
    n=transpose(inverse(mat3(mv)))*normal;
    axis=normalize(mv[1].xyz);
    eye=-p.xyz;
    dye=pigment;
    gl_Position=projectionMatrix*p;
  }
`
const surfaceFragment=`
  varying vec4 dye;
  varying vec3 n,eye,axis;
  void main(){
    vec3 N=normalize(n);
    float facing=abs(dot(N,normalize(eye)));
    float light=dot(N,normalize(vec3(-.4,.85,.35)));
    float edge=pow(1.-min(1.,facing),3.);
    float reflected=pow(max(0.,dot(reflect(-normalize(eye),N),normalize(vec3(.4,.6,.7)))),15.);
    float rim=pow(1.-min(1.,facing),5.);
    vec3 lit=dye.rgb*(.29+1.14*max(light,0.)+.58*edge);
    lit+=sqrt(dye.rgb)*(.14+.42*rim)+vec3(.69,.85,1.)*(.22*edge+.86*reflected);
    gl_FragColor=vec4(lit,dye.a);
  }
`
const filamentFragment=`
  varying vec4 dye;
  varying vec3 n,eye,axis;
  void main(){
    float facing=abs(dot(normalize(n),normalize(eye-axis*dot(eye,axis))));
    float hot=pow(facing,5.);
    gl_FragColor=vec4(dye.rgb*(.5+1.85*hot)+.1*hot,dye.a*(.32*facing+.9*hot));
  }
`
export function surface(filament){
  return fxMaterial({vertex:surfaceVertex,fragment:filament?filamentFragment:surfaceFragment,
    transparent:true,depthWrite:!filament,blending:filament?T.AdditiveBlending:T.NormalBlending})
}

// Integrate in unit-sphere coordinates. The inverse also handles rotated,
// nonuniform instances and the parent composition's scale.
const volumeVertex=`
  attribute vec4 pigment;
  attribute float medium;
  varying vec4 dye;
  varying float mode,viewZ;
  varying vec3 local,ray;
  varying float cell;
  void main(){
    mat4 mv=modelViewMatrix*instanceMatrix;
    vec4 p=mv*vec4(position,1.);
    cell=fract(float(gl_InstanceID)*.618034)*27.;
    local=position;
    ray=inverse(mat3(mv))*(isOrthographic?vec3(0.,0.,-1.):p.xyz);
    viewZ=isOrthographic?1.:-p.z;
    dye=pigment;
    mode=medium;
    gl_Position=projectionMatrix*p;
  }
`
const volumeFragment=depthSource+`
  varying vec4 dye;
  varying float mode,viewZ;
  varying vec3 local,ray;
  varying float cell;
  uniform float clock,grain;
  #ifdef CUSTOM_FLAME
    uniform vec3 flameCore;
  #else
    const vec3 flameCore=vec3(1.,.51,.13);
  #endif
  // Bounded, advected gyroid noise in volume space.
  float eddy(vec3 p){
    p.y-=clock*5.;
    p+=vec3(cell,grain,cell*.43);
    p+=sin(p.yzx*1.73+grain+clock*3.)*.6;
    float broad=dot(sin(p),cos(p.zxy));
    vec3 q=p.zxy*2.35+sin(p.yzx*1.8-clock*2.);
    float fold=dot(sin(q),cos(q.zxy));
    return broad*.29+fold*.18;
  }
  void main(){
    float len=length(ray);
    vec3 d=ray/len;
    float mid=-dot(local,d);
    vec3 center=local+mid*d;
    float h2=1.-dot(center,center);
    if(h2<=0.)discard;
    float h=sqrt(h2);
    float a=mid-h,b=mid+h;
    if(uSoftDistance>0.){
      float z=texelFetch(uParticleDepth,ivec2(gl_FragCoord.xy),0).r;
      float gap=particleDistance(z)-particleDistance(gl_FragCoord.z);
      b=min(b,gap*len/viewZ);
    }
    if(b<=a)discard;
    float stride=(b-a)/float(STEPS);
    float optical=0.,light=0.;
    for(int i=0;i<STEPS;i++){
      vec3 p=local+d*(a+(float(i)+.5)*stride);
      float r=dot(p,p);
      float density=(1.-r)*(1.-r);
      if(mode>2.5){
        density=3.*smoothstep(.42,.85,r)*(1.-smoothstep(.85,1.,r));
      }else if(mode>.5){
        float v=eddy(p*vec3(4.,mode>1.5?1.9:4.,4.));
        float lobe=1.-r+v*.72;
        density=smoothstep(.08,.72,lobe)*(1.-r)*(.98+v);
        light+=density*(.62+.36*p.y-.23*p.x+.38*v);
        if(mode>1.5)density*=1.9*smoothstep(-.34,.3,v-p.y*.5);
      }
      optical+=density;
    }
    float tau=optical*stride*dye.a;
    if(mode>2.5)tau*=.12+.82*smoothstep(.04,.68,1.-h2);
    float opacity=1.-exp(-tau*1.45);
    if(opacity<.001)discard;
    vec3 emission=dye.rgb*(.72+min(tau,1.3));
    if(mode>1.5&&mode<2.5){
      emission=mix(.56*dye.rgb,dye.rgb*1.65,smoothstep(.06,.68,tau));
      emission+=flameCore*smoothstep(.41,1.39,tau)*1.48;
    }
    if(mode>.5&&mode<1.5)emission=dye.rgb*(.25+1.25*light/max(optical,.001))*(1.-.33*min(1.,tau))+.038*light/float(STEPS);
    gl_FragColor=vec4(emission,opacity);
  }
`

export function volume(clock,grain,low,core){
  const depth={value:null},projection={value:new T.Vector4()},enabled={value:0}
  const mat=fxMaterial({vertex:volumeVertex,fragment:volumeFragment,transparent:true,depthWrite:false,
    defines:{STEPS:low?6:12},uniforms:{clock,grain:{value:grain},uParticleDepth:depth,
      uParticleProjection:projection,uSoftDistance:enabled}})
  if(core){
    mat.defines.CUSTOM_FLAME=1
    mat.uniforms.flameCore={value:new T.Color(core)}
  }
  mat.onBeforeRender=(renderer,scene,camera)=>{
    enabled.value=sampleParticleDepth(renderer,camera,depth,projection)?1:0
  }
  return mat
}
