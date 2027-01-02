import {copiesOf,dice,mark,motes,surface} from '../../../core/formKit/index.js'
import {time} from '../../../core/choreography/stage.js'
import {records} from './list.js'

export function strokePlan(form,seed,salt){
  const rules=records.find(r=>r.form===form).seed,roll=dice(seed,salt)
  return {count:roll.int(...rules.count as Parameters<typeof roll.int>),layout:roll.int(0,rules.layout-1),direction:roll.sign(),
    size:roll.range(.86,1.12),path:roll.range(.75,1.24),pattern:roll.range(0,37)}
}

export function prepare(stage,own){
  const uniforms={...stage.uniforms}
  for(const [name,value] of Object.entries(own))uniforms['brush_'+name]={value}
  return {...stage,uniforms,own}
}

export const paintKit=time+`
uniform float brush_count,brush_layout,brush_direction,brush_size,brush_path,brush_pattern;
const float turn=6.28318530718;
float unit(float x){return clamp(x,0.,1.);}
float pickUp(float t,float rate){return 1.-exp(-rate*max(0.,t));}
float bell(float x){return exp(-x*x);}
float outAt(float a,float b,float t){return 1.-smoothstep(a,b,t);}
float live(float a,float b,float c,float d,float t){return smoothstep(a,b,t)*outAt(c,d,t);}
`

export function sheet({group,uniforms,detail},name,columns,rows,shape,paint,options={}){
  const mesh=surface(group,{name,uniforms,detail,columns:detail.pick(...columns),rows:detail.pick(...rows),
    transparent:true,flat:true,shape:paintKit+shape,paint:paintKit+paint,...options})
  // Open translucent strokes are painted once, even when seen from behind.
  mesh.material.forceSinglePass=true
  return mesh
}

export function footprint({group,uniforms,detail},name,radius,paint){
  return mark(group,{name,uniforms,detail,radius,paint:paintKit+paint})
}

export function grains({roll,detail},counts){
  const random=()=>[roll.next(),roll.next(),roll.next(),roll.next()]
  return copiesOf(detail.copies(detail.pick(...counts),12),()=>[random(),random()])
}

export function flecks(stage,name,counts,motion,color,{prelude='',...options}:{
  prelude?:string,copies?:ReturnType<typeof grains>,stretch?:number,blending?:import('three').Blending,order?:number
}={}){
  const {group,uniforms,detail}=stage
  return motes(group,{name,uniforms,detail,copies:options.copies??grains(stage,counts),fit:true,stretch:3.5,
    mote:paintKit+prelude+`\nvec4 mote(float phase){float t=phase*uDuration;\n`+motion+'\n}',
    speck:paintKit+`\nvec4 speck(vec2 f,float speed){\n`+color+'\n}',...options})
}

// Speed drops at each collision. Both ends of a streak sample this same path.
export const skitter=`
vec3 hop(vec3 origin,vec3 velocity,float t,float gravity,float rebound){
  float fall=sqrt(max(0.,velocity.y*velocity.y+2.*gravity*origin.y));
  float first=(velocity.y+fall)/gravity;
  float air=min(first,t),tail=max(0.,t-first);
  float vy=fall*rebound,next=min(tail,2.*vy/gravity),last=max(0.,tail-next);
  vec2 ground=origin.xz+velocity.xz*(pickUp(air,1.2)/1.2+.63*pickUp(next,2.)*.5+.25*pickUp(last,6.)/6.);
  float y=origin.y+air*(velocity.y-.5*gravity*air)+next*(vy-.5*gravity*next);
  return vec3(ground.x,max(.032,y),ground.y);
}
`

export const coal=`
  float r=dot(f,f);
  vec3 heat=mix(uBody,uGlow,.14+.72*vTrait.y);
  return vec4(heat*(1.+3.*bell(3.*r))*uPower,outAt(.01,.95,r));
`

export function shine(stage,x,y,z,intensity){
  const {light,power}=stage
  light.position[0]=x;light.position[1]=y;light.position[2]=z
  light.intensity=power*intensity
}
