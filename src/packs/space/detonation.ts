import * as T from 'three'
import {dimensions,lanes} from './light.js'

function instances(mesh,count,seed){
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',mesh.attributes.position)
  g.setAttribute('lane',lanes(count,seed))
  g.instanceCount=count
  mesh.dispose()
  return g
}

// Apply the local basis of each strike instead of pointing every burst
// back down the centre line of the attacking vessel.
const bodies=`
  varying vec3 local;
  varying vec4 charge;
  vec3 radial(vec3 n,float angle){
    vec3 x=normalize(across-n*dot(n,across));
    return x*cos(angle)+cross(n,x)*sin(angle);
  }
  void main(){
    float slot=mod(lane.x,count),lobe=floor(lane.x/count);
    vec3 n=normalOf(slot),point=siteOf(slot);
    float core=1.-step(.5,lobe);
    float t=since-slot*delay-(1.-core)*(.025+.052*lane.z);
    float q=max(0.,t);
    // Initial compression against the armour gives way to a burnt,
    // irregular plume travelling back along the local field normal.
    float compression=smoothstep(.018,.114,q);
    float k=1.-exp(-7.3*q),lift=1.-exp(-3.48*q);
    float a=lobe*2.399963+lane.w*1.17+seed;
    vec3 axis=radial(n,a);
    float flight=lift*(.61+.56*lane.y);
    vec3 push=axis*flight*(1.-core)+n*(.17+.74*lane.w)*lift;
    float noise=n2(position.xy*2.7+position.z+lane.y+seed+q*1.26);
    float size=mix(.21+.32*lane.z,.72,core)*(.19+.89*k);
    float opacity=step(0.,t)*(1.-smoothstep(.21,.82+.22*lane.z,q));
    vec3 surface=position-n*dot(position,n)*(.85-.7*compression);
    vec3 p=point+shockSize*(push+surface*size*(.65+.78*noise)*step(0.,t));
    local=position;
    charge=vec4(q,opacity,lane.y,core);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`
const fire=`
  varying vec3 local;
  varying vec4 charge;
  void main(){
    float t=charge.x;
    vec3 d=normalize(local);
    vec2 p=d.xy*2.4+d.z*1.3+seed+charge.z*8.;
    float swirl=n2(p+vec2(.72,-1.3)*t);
    float soot=n2(p*2.2+swirl*1.8-t*2.);
    float f=.57*swirl+.32*soot+.11*n2(p*6.4+soot+.37*t);
    float heat=sat(.46+f*1.26-t*2.15+.14*charge.w);
    vec3 ember=mix(ink,hue,.13+.87*smoothstep(.18,.91,heat));
    vec3 flame=mix(ember,pearl,smoothstep(.79,1.08,heat+f*.12));
    vec3 ash=vec3(.034,.025,.037)*(.47+1.37*f);
    vec3 dye=mix(ash,flame,smoothstep(.12,.49,heat));
    float eat=smoothstep(t*.68-.05,t*.68+.41,f);
    float alpha=charge.y*eat*(.38+.44*heat);
    gl_FragColor=vec4(dye,alpha*strength);
  }
`
const fragments=`
  varying vec2 metal;
  void main(){
    float slot=mod(lane.x,count);
    vec3 n=normalOf(slot);
    vec3 x=normalize(across-n*dot(n,across)),y=cross(n,x);
    float age0=since-slot*delay-.043*lane.w;
    float t=max(.0,age0),life=.38+.84*lane.y;
    float a=lane.z*TAU;
    vec3 lateral=x*cos(a)+y*sin(a);
    vec3 v=normalize(lateral+n*(.28+lane.w*1.48));
    float dist=(1.-exp(-3.67*t))*(.97+1.6*lane.y);
    float spin=lane.y*TAU+t*(6.+10.*lane.z);
    vec3 p=position;
    p.xy=rot(spin)*p.xy;
    p.z*=2.38;
    p.yz=rot(.54*spin)*p.yz;
    float visible=step(.0,age0)*(1.-smoothstep(.42*life,life,t));
    float width=(.017+.044*lane.w)*visible;
    vec3 world=siteOf(slot)+(v*dist+width*p)*shockSize;
    metal=vec2(visible,sat(1.34-t*2.7+.17*p.x));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(world,1.);
  }
`
const metal=`
  varying vec2 metal;
  void main(){
    vec3 dye=mix(vec3(.03,.022,.028),mix(hue,pearl,.69*metal.y),metal.y);
    gl_FragColor=vec4(dye,metal.x*strength);
  }
`

export function detonation(effect,shared,count,delay){
  const {add,options,seed}=effect
  const simple=options.lod>=2||options.quality==='eco'
  const solid={blending:T.NormalBlending,side:T.FrontSide}
  const fireballs=instances(new T.IcosahedronGeometry(1,simple?1:3),count*(simple?4:7),seed+301)
  const plume=add('Warhead fire and smoke',fireballs,shared+bodies,fire,11,solid)
  const debris=instances(new T.TetrahedronGeometry(1),dimensions(options,31,9)*count,seed+312)
  const pieces=add('Ricocheting armour',debris,shared+fragments,metal,13,solid)
  return age=>{
    const last=age-(count-1)*delay
    plume.visible=age>=0&&last<1.12
    pieces.visible=age>=0&&last<1.29
  }
}
