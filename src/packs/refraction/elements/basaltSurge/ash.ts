import {InstancedBufferAttribute,NormalBlending,OctahedronGeometry} from 'three'
import {bodies,copiesOf,motes} from '../../../../core/formKit/parts.js'
import {dice} from '../../../../core/formKit/recipe.js'
import {grit} from '../../../../core/matter/grit.js'
import {frame} from '../matter.js'

// Match the veins in stoneLight. Adjacent grains on the same basalt cell
// part together, first at exposed cracks, last at its buried core. The solid
// and all three loose layers use this one clock in undeformed coordinates.
export const erosion=`
float parting(vec3 p,vec4 slab,vec4 form){
  float id=form.z;
  vec3 g=vec3(p.xz,p.y*form.x*1.6)*.68;
  vec4 a=grit(g*1.9+id*37.);
  vec2 gap=broken(g*1.35+(a.xyz-.5)*.9+id*23.);
  vec4 seam=grit(g*6.4+a.xyz*1.27);
  float exposed=exp(-gap.x*9.);
  float base=3.79+.61*slab.x+.85*(.5-p.y);
  return base+.27*gap.y+.13*seam.x+.085*id-.18*exposed;
}
`

// A sample stores the actual three corners of a wall or cap, and its
// barycentric coordinates. Interpolating *after* raising the corners is what
// keeps a flake on the facet, even on the five-sided distant mesh.
function sources({recipe},slabs,geometry,count){
  const r=dice(recipe.seed,518),[wall,cap]=geometry.groups
  const p=geometry.attributes.position,index=geometry.index
  const anchors=['wallA','wallB','wallC'].map(()=>new InstancedBufferAttribute(new Float32Array(count*4),4))
  let area=0
  const ends=slabs.map(([s,v])=>{
    area+=s[3]*(2*v[0]+s[3])*(.59+1.31*s[0]**3)
    return area
  })
  const copies=copiesOf(count,i=>{
    const pick=r.next()*area
    const slab=slabs[ends.findIndex(limit=>limit>pick)]
    const radius=slab[0][3],height=slab[1][0]
    const patch=r.next()*(radius+2*height)<radius?cap:wall
    const first=patch.start+3*r.int(0,patch.count/3-1)
    const u=Math.sqrt(r.next()),v=r.next()
    for(let j=0;j<3;j++){
      const n=index.getX(first+j)
      anchors[j].setXYZW(i,p.getX(n),p.getY(n),p.getZ(n),j===0?1-u:j===1?u*(1-v):u*v)
    }
    return slab
  })
  return {
    take:n=>({...copies,count:n}),
    bind(mesh){
      mesh.geometry.setAttribute('wallA',anchors[0])
      mesh.geometry.setAttribute('wallB',anchors[1])
      mesh.geometry.setAttribute('wallC',anchors[2])
      return mesh
    }
  }
}

const offWall=grit+erosion+`
attribute vec4 wallA,wallB,wallC;
varying vec4 vAsh;
vec3 releaseAt(out vec3 normal1,out float start){
  vec3 local=wallA.xyz*wallA.w+wallB.xyz*wallB.w+wallC.xyz*wallC.w;
  start=parting(local,seat,trait);
  vec3 a=raised(wallA.xyz,start),b=raised(wallB.xyz,start),c=raised(wallC.xyz,start);
  normal1=normalize(cross(b-a,c-a)+vec3(1e-6));
  vAsh=vec4(uT-start,cellular3(local*5.49+trait.z*31.));
  return a*wallA.w+b*wallB.w+c*wallC.w;
}
float sizeOf(){return .039+.131*vAsh.y*vAsh.y;}
float hangTime(vec3 p,float lift){
  return (lift+sqrt(lift*lift+19.62*max(0.,p.y)))/9.81;
}
vec3 drive(vec3 n){
  return n*(.38+1.31*vAsh.z)+vec3(0.,.37+.65*vAsh.w,0.);
}
vec3 drop(vec3 p,vec3 speed,float t,float landing){
  float rest=max(0.,t-landing),air=min(t,landing);
  p.xz+=speed.xz*(rush(air,1.27)/1.27+.11*rush(rest,6.));
  p.y+=air*(speed.y-4.905*air);
  p.y+=max(0.,rest*(.13*(9.81*landing-speed.y)-4.905*rest));
  return p;
}
vec2 current(float age){
  float response=age-rush(age,3.8)/3.8;
  return (vec2(.91*uDirection,.16*uPath)+.38*breeze)*response;
}
`

const chip=`
varying float vGround;
void pose(inout vec3 p,inout vec3 n){
  vec3 outward;float start;
  vec3 at=releaseAt(outward,start),speed=drive(outward);
  float age=vAsh.x;
  vGround=hangTime(at,speed.y);
  if(age<0.||age>vGround+.51||at.y<.0){p=vec3(0.);return;}
  float rotate=6.28*vAsh.z+(7.+11.*vAsh.y)*(min(vGround,age)+.055*rush(age-vGround,7.));
  p*=sizeOf()*vec3(1.19,.47+.41*vAsh.w,.69);
  p.xy=spun(rotate)*p.xy;
  p.yz=spun(rotate*1.14)*p.yz;
  p+=drop(at,speed,age,vGround);
  p.y+=sizeOf()*.53;
}
`
const cinder=frame+grit+`
varying vec4 vAsh;
varying float vGround;
vec4 paint(Hit h){
  vec3 n=normalize(cross(dFdx(h.pos),dFdy(h.pos))+1e-7);
  float age=vAsh.x;
  float n1=grit(3.1*h.rest+vAsh.y*26.).z;
  if(age>vGround+.06+.43*n1||uT>uDuration-.31+.24*n1||h.pos.y<0.)discard;
  vec3 rock=mix(vec3(.029,.022,.021),vec3(.29,.22,.17),n1*keyed(n));
  float hot=exp(-age*4.4)*(.16+.71*vAsh.z);
  vec3 seam=mix(uBody,uGlow,.086*n1);
  return vec4(rock+seam*hot*(.42+.86*keyed(n))*uPower,1.);
}
`

// Powder loses its outward impulse quickly, then follows the shared draft.
// A low skim of ash over the ground is the last thing to leave the fissure.
const lift=`
vec4 mote(float clock){
  vec3 n;float start;
  vec3 at=releaseAt(n,start);
  float t=clock*uDuration,age=t-start;
  if(age<0.||age>1.91||at.y<0.)return vec4(0.);
  vec3 r=vAsh.yzw;
  float gust=rush(age,4.7);
  vec3 wind=wander(age*.41,r.y*14.+r.z)*gust;
  vec3 p=at+n*(.11+.42*r.y)*gust+wind*(.19+.45*r.z);
  p.y+=age*(.34+1.23*r.x)-mix(2.92,.17,smoothstep(.15,.43,r.x))*age*age;
  p.xz+=current(age)*(.65+1.11*r.z);
  p.z+=.24*gust*sin(4.79*age+.78*at.y+at.x);
  p.y=max(.034,p.y);
  float radius=(.007+.028*r.z*r.z)*smoothstep(.0,.046,age);
  #if OCTAVES < 4
  radius*=OCTAVES==1?1.84:1.26;
  #endif
  return vec4(p,radius);
}
`
const salt=frame+`
varying vec4 vAsh;
vec4 speck(vec2 f,float speed){
  float t=vAsh.x,edge=length(f);
  float grain=1.-smoothstep(.29,.98,edge);
  float fade=(1.-smoothstep(.53,1.14+.68*vAsh.w,t))*(1.-smoothstep(5.83,6.34,uT));
  vec3 soot=mix(vec3(.012,.012,.014),vec3(.124,.127,.144),vAsh.y);
  float fire=exp(-t*(2.03+3.4*vAsh.z))*(.22+1.53*vAsh.y);
  vec3 c=soot+mix(uBody,uGlow,.19*vAsh.w*vAsh.w)*fire*uPower;
  return vec4(c,grain*fade);
}
`

const puff=`
varying vec2 vCloud;
vec4 mote(float clock){
  vec3 n;float start;
  vec3 p=releaseAt(n,start),speed=drive(n);
  float age=clock*uDuration-start;
  bool ground=vAsh.z>.49;
  if(p.y<.0)return vec4(0.);
  if(ground){
    float landing=hangTime(p,speed.y);
    p=drop(p,speed,landing,landing);
    age-=landing;
  }
  if(age<.0||age>1.47)return vec4(0.);
  vCloud=vec2(age,float(ground));
  float drag=rush(age,3.8);
  vec2 slide=polar(vAsh.y*TAU);
  p.xz+=current(age)+slide*drag*(ground?.61:.18);
  p.y+=.08+drag*(ground?.16:.47)+age*vAsh.w*.37;
  float r=(.24+.49*vAsh.y)*(.24+.87*drag);
  return vec4(p,r);
}
`
const pumice=frame+grit+`
varying vec4 vAsh;
varying vec2 vCloud;
vec4 speck(vec2 f,float speed){
  float age=vCloud.x;
  f.y*=1.+vCloud.y*.87;
  vec3 p=vec3(f*1.72,vAsh.y*38.-age*1.71);
  vec4 coarse=grit(p);
  float fine=grit(p*2.8+1.53*coarse.xyz).x;
  float ashes=.78*coarse.w+.44*fine;
  float d=length(f)+.53*(ashes-.6);
  float cover=(1.-smoothstep(.16,1.,d))*(.44+.56*fine);
  float fade=smoothstep(.0,.11,age)*(1.-smoothstep(.24,1.29,age))*(1.-smoothstep(5.83,6.31,uT));
  vec3 c=mix(vec3(.021,.017,.016),vec3(.154,.136,.115),.72*ashes);
  c+=mix(uDeep,uBody,.37)*exp(-5.3*age)*(.26+.29*vCloud.y)*uPower;
  return vec4(c,cover*fade*.41);
}
`

export function crumble(work,slabs,geometry,raise){
  const {detail,group,uniforms}=work,base={detail,uniforms}
  const chips=detail.copies(detail.pick(674,378,144),84)
  const grains=detail.copies(detail.pick(6130,3320,1460),1190)
  const patches=detail.copies(detail.pick(842,437,243),178)
  const source=sources(work,slabs,geometry,Math.max(chips,grains,patches))
  const shed=raise+offWall
  const blocks=source.bind(bodies(group,{...base,name:'Flaking basalt',copies:source.take(chips),
    geometry:new OctahedronGeometry(1,0),pose:shed+chip,paint:cinder}))
  const powder=source.bind(motes(group,{...base,name:'Windborne ash',copies:source.take(grains),
    mote:shed+lift,speck:salt,fit:true,blending:NormalBlending,stretch:.46,order:8}))
  const haze=source.bind(motes(group,{...base,name:'Dust from the fracture',copies:source.take(patches),
    mote:shed+puff,speck:pumice,fit:true,blending:NormalBlending,stretch:0,order:5}))
  return t=>{blocks.visible=powder.visible=haze.visible=t>3.59&&t<6.35}
}
