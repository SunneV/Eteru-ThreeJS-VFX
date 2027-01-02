import * as T from 'three'
import {stream} from '../math.js'
import {fxMaterial} from '../../core/material.js'
import {contactPoint} from './flight.js'
import {isCapital,mannerOf} from './finale.js'
import {billowMaterial,cards,premultiplied} from './plume.js'

// Everything that fills the space between the fleets and hurts nobody:
// point defence following real fighters, flak, and missiles that are shot
// down on the way. The whole battle is written once into three static
// buffers, so a seek costs nothing and every frame is only three draws.
const vec=()=>new T.Vector3()
const {min,round}=Math

const tracerVertex=`
attribute vec4 muzzle,flight;
attribute vec3 tint;
uniform float time;
varying vec3 ray;
varying vec2 lane;
void main(){
  float t=time-muzzle.w,life=flight.w;
  float on=step(0.,t)*step(t,life);
  float head=min(t,life),tail=max(0.,head-.034);
  vec3 p=muzzle.xyz+flight.xyz*mix(tail,head,position.x)*on;
  vec3 view=(modelViewMatrix*vec4(p,1.)).xyz;
  vec3 along=mat3(modelViewMatrix)*flight.xyz;
  vec3 side=cross(along,view);
  float width=max(.026,-view.z*.0014)*on;
  view+=side/max(.0001,length(side))*position.y*width;
  lane=position.xy;
  float near=smoothstep(1.2,5.,-view.z);
  ray=tint*near*(1.-.55*t/life);
  gl_Position=projectionMatrix*vec4(view,1.);
}`
const tracerFragment=`
varying vec3 ray;
varying vec2 lane;
void main(){
  float d=lane.y*lane.y;
  float power=exp(-3.4*d)*lane.x*lane.x;
  gl_FragColor=vec4(ray*power*1.9+vec3(1.4,1.25,1.)*exp(-15.*d)*power*step(.01,ray.r+ray.g+ray.b),1.);
}`

const flakVertex=`
attribute vec4 place,trait;
uniform float time;
varying vec2 disc;
varying vec4 puff;
void main(){
  float t=time-place.w,u=clamp(t/trait.y,0.,1.);
  float on=step(0.,t)*step(t,trait.y);
  float size=trait.x*(.3+.7*(1.-exp(-9.*t))+.35*u)*on;
  vec4 view=modelViewMatrix*vec4(place.xyz,1.);
  disc=position.xy;
  view.xy+=position.xy*size;
  puff=vec4(u,trait.z,trait.w,smoothstep(size,3.*size+1.,-view.z)*smoothstep(0.,.02,t));
  gl_Position=projectionMatrix*view;
}`

// Smoke stays where the missile left it. It widens, thins out and is torn
// by a slow wind while the motor runs on ahead.
const missileVertex=`
attribute vec4 launch,bend,goal,trait;
uniform float time;
varying vec4 smoke;
varying float lamp;
vec3 course(float s){
  vec3 a=mix(launch.xyz,bend.xyz,s),b=mix(bend.xyz,goal.xyz,s);
  vec3 p=mix(a,b,s);
  float w=trait.z*sin(s*9.+trait.y*40.)*s*(1.-s);
  return p+vec3(0.,cos(trait.y*50.),sin(trait.y*50.))*w;
}
void main(){
  float t=time-launch.w,span=bend.w,stop=goal.w;
  float now=t/span,head=min(now,stop);
  float s=max(0.,head-(1.-position.x)*min(head,.8/span));
  float old=max(0.,now-s)*span;
  vec3 p=course(s),q=course(s+.004)-course(s-.004);
  float on=step(0.,t)*step(t,stop*span+1.3);
  p+=vec3(.3,.8,.2)*sin(s*31.+trait.y*70.+old*1.7)*.06*old*old;
  vec3 view=(modelViewMatrix*vec4(p,1.)).xyz;
  vec3 side=cross(mat3(modelViewMatrix)*q,view);
  float width=(.035+.2*old)*trait.x*on;
  view+=side/max(.0001,length(side))*position.y*width;
  smoke=vec4(position.y,old,trait.y+s*9.,smoothstep(1.5,6.,-view.z)*on);
  lamp=step(now,stop);
  gl_Position=projectionMatrix*vec4(view,1.);
}`
const missileFragment=`
varying vec4 smoke;
varying float lamp;
uniform vec3 fireColor,hotColor;
void main(){
  float v=smoke.x,old=smoke.y;
  float grain=n2(vec2(v*1.6+smoke.z,smoke.z*2.7-old*.4))*.6+n2(vec2(v*4.+3.,smoke.z*8.3))*.4;
  float body=smoothstep(1.,.25,abs(v)+.55*(grain-.5));
  float alpha=body*exp(-3.1*old)*.5*smoke.w*(1.-smoothstep(.6,.95,old));
  float burn=exp(-old*13.)*lamp*exp(-2.*v*v)*smoke.w;
  vec3 color=vec3(.52,.55,.62)*(.45+.8*grain-.25*v)*alpha;
  color+=(fireColor*2.2+hotColor*3.4*burn)*burn;
  gl_FragColor=vec4(color,alpha);
}`

function strip(steps){
  const position=[],index=[]
  for(let i=0;i<=steps;i++){
    position.push(i/steps,-1,0,i/steps,1,0)
    if(i<steps)index.push(2*i,2*i+1,2*i+2,2*i+2,2*i+1,2*i+3)
  }
  const geometry=new T.InstancedBufferGeometry().setIndex(index)
  geometry.setAttribute('position',new T.Float32BufferAttribute(position,3))
  return geometry
}
function instanced(geometry,rows){
  for(const [name,[values,size]] of Object.entries<[ArrayLike<number>,number]>(rows)){
    geometry.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(values),size))
    geometry.instanceCount=values.length/size
  }
  return geometry
}

export function melee(parent,plan,actors,pilots=[]){
  const {config:c,rate}=plan
  const heavy=actors.filter(a=>isCapital(a.unit.key))
  if(actors.length<3&&!c.screen)return null
  const random=stream(c.seed,4409),spread=v=>(random()-.5)*2*v
  const end=plan.duration*rate,thin=c.compact?.35:1
  const muzzles=[],flights=[],tints=[],places=[],puffs=[]
  const launches=[],bends=[],goals=[],traits=[]
  const position=vec(),q=new T.Quaternion(),from=vec(),to=vec(),dir=vec(),local=vec(),mount=vec(),turn=new T.Quaternion()
  const color=new T.Color()
  const burst=(p,sec,size,life,heat)=>{
    places.push(p.x,p.y,p.z,sec)
    puffs.push(size,life,random(),heat)
  }
  // The gun is on the side of the hull that faces its target.
  function gunAt(actor,sec,aim){
    actor.flight.at(sec/rate,position,q)
    local.subVectors(aim,position).applyQuaternion(turn.copy(q).invert()).divide(actor.radii).normalize()
    mount.set(spread(.55),local.y>=0?.52:-.48,(local.z>=0?1:-1)*(.35+.25*random())).multiply(actor.radii)
    return from.copy(mount).applyQuaternion(q).add(position)
  }
  const rounds=round(15*thin)
  for(const actor of actors){
    const {unit}=actor,big=isCapital(unit.key)
    if(!big&&actors.length>5)continue
    const foes=pilots.filter(p=>p.left!==unit.left)
    const rivals=actors.filter(a=>a.unit.left!==unit.left)
    color.set(mannerOf(unit.key).hot).lerp(new T.Color(unit.left?'#58c8ff':'#ff7a35'),.72)
    const stop=min(end,unit.destroyed*rate),streams=big?2:1
    for(let gun=0;gun<streams;gun++){
      for(let sec=plan.entry*rate+.25+random()*.6;sec<stop-.7;sec+=.85+.75*random()){
        const prey=foes.length?foes[Math.floor(random()*foes.length)]:null
        const rival=rivals[Math.floor(random()*rivals.length)]
        if(prey&&sec<prey.launch*rate+.2)continue
        const sway=spread(2.4),rise=spread(1.8)
        for(let i=0;i<rounds;i++){
          const at=sec+i*.7/rounds
          if(at>=stop)break
          if(prey)prey.sample(min(plan.duration,(at+.32)/rate),to)
          else rival.flight.at(at/rate,to)
          const u=i/rounds-.5
          to.x+=sway*u*2;to.y+=rise*u*2+(prey?0:rival.radii.y*1.6);to.z+=spread(.3)
          gunAt(actor,at,to)
          dir.subVectors(to,from)
          const range=dir.length(),speed=38
          if(range<3)continue
          const life=min(1.05,range*(1.02+.3*random())/speed)
          dir.multiplyScalar(speed/range)
          muzzles.push(from.x,from.y,from.z,at)
          flights.push(dir.x,dir.y,dir.z,life)
          tints.push(color.r,color.g,color.b)
          if(i%4===1&&life<1.04)burst(to.copy(from).addScaledVector(dir,life),at+life,.32+.5*random(),.5+.55*random(),1.25)
        }
      }
    }
  }
  const pods=heavy.length?heavy:actors
  const wanted=round((8+5*pods.length)*thin)
  for(let i=0;i<wanted;i++){
    const actor=pods[i%pods.length],rivals=actors.filter(a=>a.unit.left!==actor.unit.left)
    const rival=rivals[Math.floor(random()*rivals.length)]
    const sec=plan.entry*rate+.7+(end-plan.entry*rate-3.2)*((i+random())/wanted)
    if(sec>actor.unit.destroyed*rate-.1)continue
    rival.flight.at(sec/rate,to)
    gunAt(actor,sec,to)
    const start=from.clone(),span=1.5+from.distanceTo(to)/34
    if(sec+span>=rival.unit.destroyed*rate)continue
    const goal=vec(),middle=start.clone().lerp(to,.4)
    middle.add(vec().set(spread(3),(random()>.5?1:-1)*(4+7*random()),2+spread(9)))
    rival.flight.at((sec+span)/rate,position,q)
    local.subVectors(middle,position).applyQuaternion(turn.copy(q).invert())
    contactPoint(local,vec(),vec(),rival.radii,goal,dir)
    goal.applyQuaternion(q).add(position)
    // Two of three never arrive.
    const stop=random()<.68?.42+.44*random():1
    launches.push(start.x,start.y,start.z,sec)
    bends.push(middle.x,middle.y,middle.z,span)
    goals.push(goal.x,goal.y,goal.z,stop)
    traits.push(.8+.5*random(),random(),1.3+1.8*random(),0)
    const a=start.lerp(middle,stop),b=middle.lerp(goal,stop)
    burst(a.lerp(b,stop),sec+span*stop,.85+.7*random(),.8+.5*random(),1.6)
  }
  const time={value:0},group=new T.Group(),manner=mannerOf(plan.left[0].key)
  group.name='Point defence and missiles'
  const add=(geometry,material,name,order)=>{
    const mesh=new T.Mesh(geometry,material)
    mesh.name=name
    mesh.renderOrder=order
    mesh.frustumCulled=false
    group.add(mesh)
  }
  const color3=hex=>({value:new T.Color(hex)})
  if(muzzles.length)add(instanced(strip(1),{muzzle:[muzzles,4],flight:[flights,4],tint:[tints,3]}),
    fxMaterial({vertex:tracerVertex,fragment:tracerFragment,uniforms:{time},transparent:true,depthWrite:false,
      blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true}),'Point defence tracers',9)
  if(launches.length)add(instanced(strip(c.compact?12:26),{launch:[launches,4],bend:[bends,4],goal:[goals,4],trait:[traits,4]}),
    fxMaterial({vertex:missileVertex,fragment:missileFragment,chunks:['hash21_a','n2'],side:T.DoubleSide,forceSinglePass:true,
      ...premultiplied,uniforms:{time,fireColor:color3(manner.fire),hotColor:color3(manner.hot)}}),'Missile smoke',8)
  if(places.length)add(cards({place:[places,4],trait:[puffs,4]}),billowMaterial(flakVertex,{time},manner),'Flak bursts',9)
  parent.add(group)
  return t=>{time.value=t*rate}
}
