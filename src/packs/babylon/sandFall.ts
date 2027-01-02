import * as T from 'three'
import {gateContact} from '../../engine/events/flames.js'
import {instancedPlane} from '../../core/geometry/index.js'
import {mulberry32} from '../../core/rng.js'

// Analytic first impact and one damped bounce. Project the velocity so only
// fast chips streak and the trail turns with the arc, even on a backward seek.
const sandVertex=`
  attribute vec4 birth,launch,grain;
  varying vec4 grit;
  varying vec2 mark;
  void main(){
    float dt=(phase-birth.w)*6.5;
    float cloud=grain.z;
    float life=launch.w;
    float age=sat(dt/life);
    float visible=smoothstep(.0,.051,age)*(1.-smoothstep(.59,1.,age))*strength;
    if(visible<.003){
      gl_Position=vec4(3.,3.,3.,1.);
      grit=vec4(0.);mark=vec2(0.);
      return;
    }
    vec3 velocity=launch.xyz;
    vec3 p=birth.xyz;
    float gravity=mix(13.6,4.7,cloud);
    float hit=(velocity.y+sqrt(velocity.y*velocity.y+2.*gravity*p.y))/gravity;
    float flight=min(hit,dt);
    p+=velocity*flight;
    p.y-=.5*gravity*flight*flight;
    velocity.y-=gravity*flight;
    if(dt>hit){
      float bounce=dt-hit;
      velocity*=vec3(.39,-.18,.39);
      p+=velocity*bounce;
      p.y=max(.023,p.y-.5*gravity*bounce*bounce);
      velocity.y-=gravity*bounce;
      visible*=1.-smoothstep(.04,.31,bounce);
    }
    float drift=mix(.035,.22,cloud);
    p.xz+=air*drift*dt*dt;
    velocity.xz+=air*drift*(2.*dt);
    float wobble=sin(dt*5.+grain.w*21.);
    p.xz+=chaos*dt*.058*vec2(wobble,cos(dt*6.+grain.w*26.));
    vec4 eye=modelViewMatrix*vec4(p,1.);
    vec2 tangent=(mat3(modelViewMatrix)*velocity).xy;
    float speed=length(tangent);
    vec2 dir=tangent/max(.001,speed);
    vec2 side=vec2(-dir.y,dir.x);
    float rad=grain.x*(1.+cloud*age*2.);
    float elongation=1.+min(4.,speed*.49)*(1.-cloud);
    eye.xy+=(dir*position.y*elongation+side*position.x)*rad*length(modelViewMatrix[0].xyz);
    gl_Position=projectionMatrix*eye;
    grit=vec4(visible,grain.y,cloud,grain.w+dt*.11);
    mark=position.xy;
  }
`
const sandFragment=`
  varying vec4 grit;
  varying vec2 mark;
  void main(){
    float shade=grit.y;
    float d=length(mark);
    float a=grit.x;
    vec3 col;
    if(grit.z>.5){
      vec2 p=mark*2.7+grit.w*36.;
      float dust=field(p)+.41*field(p*2.4);
      float rim=1.-smoothstep(.02,1.,d+.31*(dust-.65));
      a*=rim*(.12+.31*dust);
      col=mix(ink+ray*.43,star*.63,.16+.49*dust+.12*shade);
    }else{
      a*=1.-smoothstep(.36,1.,d);
      float glint=.72+.28*sin(167.*grit.w);
      col=mix(ink+ray*.51,star*(1.74+1.23*glint),shade);
    }
    gl_FragColor=vec4(col,a);
  }
`

export function castSand(ctx,draw,{stairs,ribs,strike},crest){
  const next=mulberry32((ctx.r.seed??ctx.r.id)^0xd11a)
  const density=(ctx.r.density??1)*(ctx.detail?1:.38)
  const birth=[],launch=[],grain=[]
  function scatter(n,p,at,delay,width,side,kick,loft,duration){
    for(let i=0;i<Math.max(3,Math.round(n*density));i++){
      const cloud=i%13===0,speed=cloud?.43:1
      const x=next()-.5,z=next()-.34,spin=next()
      const start=at+delay*next()
      const origin=typeof p==='function'?p(start):p
      birth.push(origin[0]+x*width,origin[1],origin[2]+z*.19,start)
      launch.push((side+x*kick)*speed,loft*(.48+.65*next())*speed,z*kick*speed,duration*(.77+.34*next()))
      const size=cloud?.088+.195*next():.009+.032*next()**3
      grain.push(size,next(),+cloud,spin)
    }
  }
  for(const s of stairs){
    scatter(87,s.nose,s.hit,.021,.23,1.28,3.8,3.02,.68)
    scatter(17,[s.x,.084,s.z+.74],.02,.08,.43,0,1.68,1.47,.63)
  }
  scatter(366,strike,gateContact,.041,.33,0,8.35,5.95,1.12)
  for(const rib of ribs){
    const {x,z,hit,f,release}=rib
    const top=at=>[x,crest(rib,at)+.065,z+.38]
    scatter(103,[x,.098,z+.45],hit,.069,.78,1.35*f,2.85,8.12,1.47)
    scatter(83,top,hit+.067,.075,.68,f*.97,2.34,2.13,1.15)
    scatter(106,top,release,.116,.75,f*.8,2.31,.91,1.01)
    scatter(31,[x,.089,z+.4],release+.045,.045,.67,f,2.5,2.16,.65)
  }
  const geo=instancedPlane({count:birth.length/4,attributes:{birth:[birth,4],launch:[launch,4],grain:[grain,4]}})
  const mesh=draw(geo,sandVertex,sandFragment,8,T.NormalBlending)
  mesh.name='Sand Stair · impact sand'
}
