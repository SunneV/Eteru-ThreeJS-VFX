import {DoubleSide,PlaneGeometry} from 'three'
import {bodies,copiesOf,motes,surface} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {shade} from '../../contact.js'
import {water} from '../scores.js'
import {height} from './path.js'
import {pebble,dressing,sand,underwater} from './mineral.js'

const ground=frame+`
uniform vec4 uTools;
float height(vec2 p){
  float x=p.x*uDirection,z=p.y;
  return ${water}+.047*sin(1.81*x+.97*z)+.039*cos(2.417*z-.747*x)
    +.021*sin(4.341*x+2.617*z);
}
float edgeAt(vec2 p){return length(p/vec2(4.867,3.126));}
`
const floor=ground+`
void pose(inout vec3 p,inout vec3 n){
  vec2 q=p.xy*vec2(9.734,6.252);
  float margin=smoothstep(.633,.934,edgeAt(q));
  float dune=strata(vec3(q*1.961,uPattern));
  float grit=lattice(vec3(q*26.,uPattern));
  p=vec3(q.x,height(q)+.026*(grit-.5)+margin*(.256*dune-.157),q.y);
  float dx=(height(q+vec2(.01,0.))-height(q-vec2(.01,0.)))*50.;
  float dz=(height(q+vec2(0.,.01))-height(q-vec2(0.,.01)))*50.;
  n=normalize(vec3(-dx,1.,-dz));
}
`

const bed=underwater+shade+`
uniform vec4 uCase,uGrain[2];
vec4 paint(Hit h){
  vec2 p=h.pos.xz;
  float edge=length(p/vec2(4.867,3.126));
  if(edge>=1.)discard;
  float dune=strata(vec3(p*2.114,uPattern));
  float grit=lattice(vec3(p*36.46,uPattern));
  float silt=lattice(vec3(p*94.71,uPattern+1.));
  float margin=edge+.179*(dune-.5)+.043*(grit-.5);
  float alpha=(1.-smoothstep(.691,.947,margin))*(1.-smoothstep(.937,1.,edge));
  float rib=pow(.5+.5*cos(p.x*19.197+4.141*p.y+9.741*dune),4.);
  vec3 slate=vec3(.024,.037,.049),sand=vec3(.259,.211,.106);
  vec3 c=mix(slate,sand,smoothstep(.117,.887,dune));
  c*=.713+.346*grit+.327*silt+.132*rib;
  c+=vec3(.026,.104,.129)*(.239+1.-dune);
  vec2 shell=vec2(uCase.x*uDirection,uCase.z);
  float belly=1.-.811*bell(length((p-shell)*vec2(1.937,2.481)));
  for(int i=0;i<2;i++){
    vec3 d=h.pos-uGrain[i].xyz;
    belly*=1.-.61*exp(-47.*dot(d,d));
  }
  c*=belly*shadowAt(h.pos)*vec3(.536,.683,.746);
  float ray=rays(h.pos);
  float caustic=bell((ray-1.177)*11.811);
  c+=vec3(.047,.128,.154)*caustic*(.07+.49*grit)*belly;
  return vec4(haze(c,h),alpha);
}
`
const shoal=ground+dressing+`
void pose(inout vec3 p,inout vec3 n){
  if(trait.w<0.){
    p*=vec3(.276,.151,.239);
  }else{
    cut(p,n);
    p.y*=.564;
    p*=seat.w;
  }
  p+=seat.xyz;
  p.x*=uDirection;
  n.x*=uDirection;
}
`
const wet=sand+shade+`
uniform vec4 uCase;
vec4 paint(Hit h){
  float k=fract(h.trait.w*.61347);
  vec3 c=mineral(h,k)*vec3(.381,.556,.641);
  c=mix(c,vec3(.011,.097,.116),.197);
  if(h.trait.w<0.)c=mix(c,vec3(.068,.107,.099),.737);
  float canopy=length((h.pos.xz-vec2(uCase.x*uDirection,uCase.z))*vec2(1.941,2.481));
  c*=(1.-.766*bell(canopy))*shadowAt(h.pos);
  return vec4(haze(c,h),1.);
}
`
export function stream({group,detail,own,uniforms,loose,roll},actor){
  const geometry=new PlaneGeometry(1,1,detail.pick(137,88,41),detail.pick(86,55,26))
  bodies(group,{name:'Stream · rippled sand and moving caustics',detail,uniforms,geometry,
    side:DoubleSide,pose:floor,paint:bed,transparent:true,order:1})
  const copies=copiesOf(loose(944,155),i=>{
    if(i===0)return [[...actor.rock.toArray(),1],[0,0,0,-1]]
    const a=2.399963*i+own.pattern
    const radius=.796*Math.sqrt(roll.next())
    const x=Math.cos(a)*4.867*radius,z=Math.sin(a)*3.126*radius
    const outside=Math.abs(z)>1.106||Math.abs(x)>2.913
    const r=outside?roll.range(.043,.289):roll.range(.013,.072)
    return [[x,height(x,z)-r*.126,z,r],[roll.range(-3,3),roll.next(),roll.next(),roll.range(0,200)]]
  })
  bodies(group,{name:'Stream · gravel and the stone under the hind claw',detail,uniforms,
    side:DoubleSide,geometry:pebble(detail),copies,pose:shoal,paint:wet})
}

const eelgrass=ground+`
vec3 surface(vec2 q){
  float t=q.x,v=2.*q.y-1.;
  float profile=sin(3.141593*t);
  float width=(.294+.761*profile)*seat.w*(1.-smoothstep(.723,1.,t));
  float phase=uT*2.419+trait.z-3.186*t;
  float flex=uTools.x*(1.-.311*t)+.243*t*sin(phase-.7);
  float drift=.493+.514*flex+.127*sin(phase);
  float sway=seat.z*t*t*drift;
  vec2 p=seat.xy+spun(trait.x)*vec2(t*.176,v*width);
  p.x-=uDirection*sway;
  p.y+=t*t*(.189*uTools.x+.058*sin(phase));
  float y=height(seat.xy)-.087+t*seat.z*(1.-.351*drift*t)-.119*t*t+.049*v*v;
  return vec3(p.x,y,p.y);
}
`
const blade=underwater+`
vec4 paint(Hit h){
  vec3 n=h.normal;
  float fleck=strata(vec3(h.uv*vec2(7.,23.),uPattern));
  float ribs=ink(h.uv.y-.5,.033);
  vec3 dye=mix(vec3(.019,.106,.064),vec3(.177,.324,.089),fleck+.116*ribs);
  vec3 c=dye*(.672+.446*keyed(n))*smoothstep(-.053,.62,h.uv.x);
  return vec4(haze(c,h),1.);
}
`
export function current({group,detail,own,uniforms,loose,roll}){
  const copies=copiesOf(own.count*2,i=>{
    const a=Math.floor(i/4)*2.399+own.layout*.381
    const x=3.157*Math.cos(a)+roll.range(-.16,.16)
    const z=2.146*Math.sin(a)+roll.range(-.16,.16)
    const high=z>1?.694:1.168
    return [[x,z,roll.range(.341,high),roll.range(.031,.094)],
      [roll.range(-2.61,2.61),0,roll.range(-1.3,1.3),0]]
  })
  surface(group,{name:'Stream · blades bow into the current',detail,uniforms,
    shape:eelgrass,paint:blade,copies,rows:detail.pick(5,4,3),columns:detail.pick(13,9,6)})
  motes(group,{name:'Stream · suspended silt and tiny bubbles',detail,uniforms,
    copies:copiesOf(loose(own.count*16,51),()=>[
      [roll.next(),roll.range(.07,2.13),roll.range(-2.116,2.116),roll.range(.006,.029)],
      [roll.range(0,6.3),roll.range(.706,1.316),roll.next(),0]]),
    fit:true,stretch:.61,
    mote:ground+`
    vec4 mote(float clock){
      float t=clock*uDuration;
      float f=uTools.z+(t-uT)*uTools.x;
      float phase=fract(seat.x-(t*.051+f*.328)*trait.y);
      float x=(phase-.5)*8.71*uDirection;
      float eddy=trait.x+2.467*t+f*7.42;
      float z=seat.z+.118*sin(eddy)+.096*f;
      float h=seat.y+.077*cos(eddy)+.039*uTools.x;
      if(trait.z>.772)h+=.179*sin(t*1.216+trait.x)+.129*f;
      float size=.813*seat.w*(1.-smoothstep(.563,.806,edgeAt(vec2(x,z))));
      return vec4(x,height(vec2(x,z))+h,z,size);
    }`,
    speck:`
    vec4 speck(vec2 q,float speed){
      float r=dot(q,q);
      float bead=(1.-smoothstep(.017,1.,r))*(.427+.483*vTrait.z);
      if(vTrait.z>.772){
        vec2 d=q-vec2(-.29,.43);
        bead=exp(-37.*(r-.55)*(r-.55))*(.371+.296*q.y)+.79*exp(-23.*dot(d,d));
      }
      return vec4(.619,.854,.921,.304*bead);
    }`})
}
