import * as T from 'three'
import {impactBounds} from './combatBounds.js'
import {cell,dimensions,strips} from './light.js'
import {maxShots,slotValues} from './targets.js'
import {pulsarBurst} from './pulsar.js'
import {detonation} from './detonation.js'
import {singularity} from './singularity.js'

// spin (rad/s), return fraction, impulse along the surface normal, wave asymmetry
const dynamics={
  impact:[0,0,.98,.04],absorb:[2.76,.94,.44,.03],break:[.46,0,-1.23,.1],
  solar:[.54,0,.59,.22],plasma:[.87,0,.08,.14],rocket:[.16,0,1.1,.09],
  swarm:[.17,0,1.3,.07],void:[-3.46,.86,.37,.09],drill:[2.09,.31,-.76,.14],
  rail:[0,0,-2.14,.015],crescent:[1.71,0,.12,.17],arc:[.07,0,.49,.23],
  prism:[.98,0,.22,.11],pulsar:[-.49,0,.05,.025],helix:[-1.42,.12,-.33,.06]
}
const uniformsGLSL=`
  attribute vec4 lane;
  uniform vec3 epicentre,outward,across,upward;
  uniform float since,shockSize,delay,count,counterwave;
  uniform vec4 impulse;
  uniform vec3 shockSites[${maxShots}],shockNormals[${maxShots}];
  vec3 siteOf(float slot){return count>1.?shockSites[int(slot)]:epicentre;}
  vec3 normalOf(float slot){return count>1.?shockNormals[int(slot)]:outward;}
  varying vec2 uv0;
  varying vec3 plume;
`
const flashVertex=uniformsGLSL+`
  void main(){
    float t=since-lane.x*delay;
    float q=max(0.,t);
    uv0=vec2(2.*position.x-1.,position.y);
    float radius=shockSize*(1.15+1.5*(1.-exp(-5.*q)));
    vec4 eye=modelViewMatrix*vec4(siteOf(lane.x),1.);
    eye.xy+=uv0*radius*length(modelViewMatrix[1].xyz);
    gl_Position=projectionMatrix*eye;
    float rebound=counterwave*ridge(q-.56,13.)*1.79;
    plume=vec3(q,t<0.?0.:(exp(-5.*q)+rebound)*(1.-smoothstep(.72,1.08,q)),lane.y*TAU);
  }
`
const flashPixel=`
  uniform vec4 impulse;
  varying vec2 uv0;
  varying vec3 plume;
  void main(){
    float r=length(uv0);
    float a=atan(uv0.y,uv0.x+.00001)+plume.z+(.38+impulse.x)*plume.x;
    float rays=pow(abs(sin(5.*a+.35*sin(11.*a))),32.);
    float halo=ridge(r,5.4)*.68+ridge(r,15.)*2.;
    float star=rays*ridge(r,4.7)*1.3+ridge(abs(uv0.y),100.)*ridge(r,2.4);
    float draw=impulse.y*ridge(r-.06,14.)*smoothstep(.19,.62,plume.x);
    float f=(halo+star+draw)*(1.-smoothstep(.72,1.,r));
    gl_FragColor=vec4(radiance(f+.23),min(1.7,f)*plume.y*strength);
  }
`
const sparkVertex=uniformsGLSL+`
  vec3 debris(float t,float life){
    float a=TAU*lane.z+.16*sin(lane.y*9.)+impulse.x*t*(.55+.87*lane.w);
    vec3 hitNormal=normalOf(mod(lane.x,count));
    vec3 x=normalize(across-hitNormal*dot(hitNormal,across));
    vec3 n=x*cos(a)+cross(hitNormal,x)*sin(a);
    vec3 velocity=normalize(n+hitNormal*impulse.z*(.06+lane.y*1.35));
    float size=shockSize*(.72+1.4*lane.w);
    float turn=impulse.y*smoothstep(.22,.96,t/life);
    float reach=size*(1.-exp(-3.25*t))*(1.-turn);
    return velocity*reach;
  }
  void main(){
    float u=position.x,edge=position.y;
    float t=since-mod(lane.x,count)*delay-.115*sq(lane.y);
    float q=max(0.,t),life=.42+lane.w*.99;
    float f=max(0.,q-(1.-u)*(.03+.14*lane.z));
    vec3 offset=debris(f,life),velocity=offset-debris(max(.0,f-.01),life);
    vec3 p=siteOf(mod(lane.x,count))+offset;
    vec4 eye=modelViewMatrix*vec4(p,1.);
    vec2 tangent=(modelViewMatrix*vec4(velocity,0.)).xy;
    float width=shockSize*(.006+.026*sq(lane.y))*mix(.09,1.,u)*(1.-smoothstep(.24,1.,q/life));
    eye.xy+=normalize(vec2(-tangent.y,tangent.x)+vec2(.0001))*edge*width*length(modelViewMatrix[1].xyz);
    gl_Position=projectionMatrix*eye;
    uv0=vec2(u,edge);
    plume=vec3(lane.w,t<0.?0.:1.-smoothstep(.1,1.,q/life),lane.y);
  }
`
const sparkPixel=`
  varying vec2 uv0;
  varying vec3 plume;
  void main(){
    float stripe=1.-abs(uv0.y);
    float taper=smoothstep(0.,.75,uv0.x)*(1.-smoothstep(.88,1.,uv0.x));
    float f=taper*plume.y*stripe;
    gl_FragColor=vec4(radiance(f+.47+.31*plume.x),f*(.65+plume.z)*strength);
  }
`
const waveVertex=uniformsGLSL+`
  void main(){
    float t=since-floor(lane.x*.5)*delay;
    float band=mod(lane.x,2.);
    float q=max(0.,t-band*.08);
    float k=1.-exp(-3.1*q),a=position.x*TAU;
    float slot=floor(lane.x*.5);
    vec3 n=normalOf(slot);
    vec3 x=normalize(across-n*dot(n,across));
    vec3 dir=x*cos(a)+cross(n,x)*sin(a);
    float petal=sin(5.*a+q*impulse.x*2.+seed)+.48*cos(11.*a+seed);
    float pinch=1.-impulse.y*band*smoothstep(.25,.97,q);
    float r=k*pinch*(1.92-.51*band+petal*impulse.w)+position.y*.115;
    vec3 p=siteOf(slot)+shockSize*(n*k*(.17-.38*band)+dir*r);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    uv0=vec2(a,position.y);
    plume=vec3(q,smoothstep(0.,.05,q)*(1.-smoothstep(.06,.89,q)),band);
  }
`
const wavePixel=`
  varying vec2 uv0;
  varying vec3 plume;
  void main(){
    float tip=sin(uv0.x*7.+plume.x*11.)+.57*sin(uv0.x*17.-plume.x*8.);
    float f=(ridge(uv0.y,7.)+.32*ridge(uv0.y,2.8))*plume.y*(.67+.27*tip);
    gl_FragColor=vec4(mix(hue,pearl,.36),strength*f);
  }
`

// A burst lives at an explicit 3D point. Do not orient it to the camera:
// the pressure rings must be seen edge-on along a glancing trajectory.
export function shock(effect,{count=1,delay=0,size=1,profile='impact',targets,penetrated=false}:{
  count?:number,delay?:number,size?:number,profile?:string,penetrated?:boolean,
  targets?:{destinations?:unknown[],points?:unknown[],normals?:unknown[]}
}={}){
  const {add,uniforms,seed,options}=effect
  const p=new T.Vector3(),n=new T.Vector3(),x=new T.Vector3(),y=new T.Vector3()
  Object.assign(uniforms,{epicentre:cell(p),outward:cell(n),across:cell(x),upward:cell(y),
    shockSites:cell(slotValues(penetrated?targets?.destinations:targets?.points,p)),
    shockNormals:cell(slotValues(targets?.normals,n)),
    impulse:cell(new T.Vector4(...(dynamics[profile]??dynamics.impact))),
    counterwave:cell(profile==='void'?1:0),since:cell(-1),shockSize:cell(size*(options.scale??1)),count:cell(count),delay:cell(delay)})
  const missile=profile==='rocket'||profile==='swarm'
  const fire=missile?detonation(effect,uniformsGLSL,count,delay):null
  const vortex=profile==='void'?singularity(effect,uniformsGLSL):null
  const corona=profile==='pulsar'?pulsarBurst(effect):null
  const flash=add('Contact star',strips(count,1,seed),flashVertex,flashPixel,14)
  const streaks=Math.max(1,Math.round(dimensions(options,Math.round((corona?248:missile?206:128)*Math.sqrt(count)),32)*(options.spall??1)))
  const sparks=add('Expanding fragments',strips(streaks,3,seed+231),sparkVertex,sparkPixel,13)
  const waves=add('Pressure waves',strips(2*count,options.lod>=2?38:88,seed+178),waveVertex,wavePixel,12)
  if(options.combat)impactBounds(effect,flash,sparks,waves)
  return (age,point,normal)=>{
    const seen=age>=0&&age<1.46+(count-1)*delay
    flash.visible=waves.visible=seen
    sparks.visible=seen&&options.spall!==0
    uniforms.since.value=age
    corona?.(age)
    fire?.(age)
    vortex?.(age)
    p.copy(point)
    n.copy(normal).normalize()
    x.set(0,1,0)
    if(Math.abs(n.y)>.96)x.set(1,0,0)
    x.cross(n).normalize()
    y.crossVectors(n,x)
  }
}
