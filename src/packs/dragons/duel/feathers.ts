import {DataTexture,FloatType,NearestFilter,RGBAFormat,Vector3} from 'three'
import {copiesOf,dice,surface} from '../../../core/formKit/index.js'
import {grit,gritTile} from '../../../core/matter/grit.js'
import {both} from '../marched.js'
import {birdAt,dragonAt} from './flights.js'
import {DUEL,FEUD,PITCH,metAt} from './score.js'

// All that is thrown and burns: the comets of the mage and later the feathers of
// the bird. Each swings out to its side and then bends after its goal like
// something that hunts.
const {comets,showers,rains,pierces}=DUEL,WIDTH=160
const shape=grit+`
uniform float uT;
uniform sampler2D uWays;
varying float vV,vLeft,vKind,vBig;
vec3 wayAt(vec3 a,vec3 b,vec3 c,float u){float w=1.-u;return a*w*w+b*2.*w*u+c*u*u;}
vec3 surface(vec2 q){
  int k=int(seat.x);
  vec4 a=texelFetch(uWays,ivec2(k,0),0),b=texelFetch(uWays,ivec2(k,1),0),c=texelFetch(uWays,ivec2(k,2),0);
  // It is a spark in the hand that throws it and grows on its way.
  float t=uT-a.w,u=t/b.w,big=c.w*(c.w>1.5?mix(.12,1.,smoothstep(0.,.42,u)):1.);
  // What it hits ends the ball at once. Its flame still runs into that place.
  if(u<=0.||t>b.w*1.02+(seat.y<.5?0.:seat.y<1.5?.30:.62)||big<=0.)return vec3(0.,-99.,0.);
  // It gets faster on its way; its flame hangs behind it.
  float l=seat.y,back=l<.5?.035:l<1.5?.30:.62,v=q.y,s=max(0.,t-back*v)/b.w,z1=min(1.,s*s*.55+s*.45),z2=min(1.,z1+.02);
  vec3 p=wayAt(a.xyz,b.xyz,c.xyz,z1),z=normalize(wayAt(a.xyz,b.xyz,c.xyz,z2+.001)-p+vec3(0.,1e-4,0.));
  vV=v;vLeft=l<.5?1.-smoothstep(.97,1.02,u):1.-smoothstep(b.w,b.w+back,t)*.7;vKind=l;vBig=c.w;
  // None passes right before the lens: there it would be a sheet over the picture.
  big*=smoothstep(3.5,11.,length((modelViewMatrix*vec4(p,1.)).xyz));
  if(big<=.001)return vec3(0.,-99.,0.);
  vec3 x=normalize(cross(z,vec3(.13,1.,.2))),y=cross(x,z);
  float an=q.x*6.2832,turn=uT*13.+seat.x;
  if(l<.5&&c.w>1.5){
    // A ball of fire that is torn open on its way.
    float b=(v-.5)*3.1416;vec3 n=vec3(cos(b)*cos(an),cos(b)*sin(an),-sin(b));
    // Its crust turns, breaks open and is blown back into the flame behind it.
    vec3 r=vec3(n.x*cos(turn*.35)-n.y*sin(turn*.35),n.x*sin(turn*.35)+n.y*cos(turn*.35),n.z);
    vV=.6*grit(r*1.1+vec3(seat.x,0.,uT*1.1)).x+.4*grit(r*3.1-vec3(0.,uT*1.7,seat.x)).x;
    return p+(x*n.x+y*n.y+z*n.z*(n.z<0.?1.25+1.1*vV:1.))*big*(.16+.42*vV);
  }
  if(l<.5){
    // The feather itself: a flat blade that turns round its quill.
    float w=.62*pow(sin(3.1416*pow(clamp(v,0.,1.),.7)),.8);
    return p-z*(v-.35)*3.7*big+(x*cos(turn)+y*sin(turn))*cos(an)*w*big+(y*cos(turn)-x*sin(turn))*sin(an)*.05;
  }
  float n=grit(vec3(cos(an),sin(an)+seat.x,v*2.-uT*7.)).x;
  float w=(l<1.5?.42:.17)*sqrt(min(1.,v*9.))*pow(max(0.,1.-v),.75)*(.5+n)*big*clamp((t-back*v)*9.,0.,1.)*clamp((1.-z1)*24.,0.,1.);
  // What a ball leaves is wide and torn: first flame, then a rope of smoke that swells.
  if(c.w>1.5){w=big*(l<1.5?.62*sqrt(min(1.,v*7.))*pow(max(0.,1.-v),.6):(.16+.62*v)*sqrt(min(1.,v*5.)))*(.30+1.35*n*n+.25*n)*clamp((t-back*v)*9.,0.,1.);p+=(grit(vec3(p*.085+seat.x*3.1)).xyz-.5)*v*big*(l<1.5?1.1:2.2);}
  p+=(grit(vec3(p*.20-vec3(0.,uT*.5,0.))).xyz-.5)*v*(l<1.5?.7:1.5);
  return p+(x*cos(an)+y*sin(an))*w;
}
`
const paint=grit+both+`
uniform float uT;
varying float vV,vLeft,vKind,vBig;
vec4 paint(Hit h){
  float nv=abs(dot(h.normal,h.view)),n=grit(h.pos*.8+vec3(0.,-uT*3.,0.)).x;
  if(vKind<.5&&vBig>1.5){
    // Black where the crust stands out, white where it is torn open.
    vec4 g=grit(h.pos*.55-vec3(0.,uT*1.3,0.));
    float m=grit(h.pos*1.7+(g.yzw-.5)*1.3).x,crack=1.-abs(2.*m-1.),hot=.02+.85*smoothstep(.62,.34,vV)+.62*pow(crack,5.)+.42*(g.x-.5)+.16*(1.-nv);
    return vec4((heated(max(.02,hot))*(.35+1.25*smoothstep(.1,.8,hot))+vec3(.006,.004,.004))*vLeft,vLeft);
  }
  if(vKind<.5){
    // Quill, barbs and an edge that burns away.
    float c=abs(cos(h.uv.x*6.2832)),barb=abs(2.*fract(vV*11.-c*1.7)-1.),m=grit(vec3(vV*7.-c*1.5,c*2.,h.seat.x)).x,left=1.-c-.5*m*(.4+vV)+.28*(1.-vV);
    if(left<0.)discard;
    float hot=.16+.85*exp(-left*6.)+.75*smoothstep(.16,.03,c)+.42*barb*m;
    return vec4(heated(hot*1.15)*1.5*vLeft,vLeft);
  }
  if(vBig>1.5){
    vec4 g=grit(h.pos*vec3(.34)-vec3(0.,uT*1.6,0.));
    float fine=grit(h.pos*1.15+(g.yzw-.5)*1.6-vec3(0.,uT*2.8,0.)).x,body1=.55*g.x+.45*fine,rim=smoothstep(.10,.80,nv+.35*(g.z-.5));
    if(vKind<1.5){
      float there=smoothstep(.22+.62*vV,.50+.55*vV,body1+.18*nv)*rim*vLeft;
      return vec4(heated(.80-.74*vV+.95*(fine-.5))*there*.95,there*(.55+.35*vV));
    }
    float there=smoothstep(.36+.20*vV,.62+.24*vV,body1)*rim*smoothstep(1.,.45,vV)*vLeft*.78,glow1=pow(max(0.,1.-vV),3.);
    return vec4((mix(vec3(.030,.030,.036),vec3(.10,.105,.12),fine)*(.6+.8*g.y)+heated(.55*fine+.2)*glow1*.8)*there,there);
  }
  float p=pow(max(0.,1.-vV),1.3)*smoothstep(.0,.5,nv)*(.45+.9*n)*vLeft*(vKind<1.5?.9:.6);
  return vec4(heated(.98-.95*vV+.45*(n-.5))*p,p*.5);
}
`
// list: {t, from, over, to: Vector3, long, big}. `big` above 1.5 is a ball of
// fire and no feather.
export function missiles(group,{uniforms,detail,list,round=false}){
  const data=new Float32Array(WIDTH*3*4),many=Math.min(WIDTH,list.length)
  list.slice(0,many).forEach(({t,from,over,to,long,big=1},k)=>{data.set([...from.toArray(),t],k*4);data.set([...over.toArray(),long],(WIDTH+k)*4);data.set([...to.toArray(),big],(WIDTH*2+k)*4)})
  const ways=new DataTexture(data,WIDTH,3,RGBAFormat,FloatType);ways.minFilter=ways.magFilter=NearestFilter;ways.needsUpdate=true
  const mesh=surface(group,{name:round?'Comets':'Burning feathers',columns:round?detail.pick(28,18,10):detail.pick(8,6,4),rows:round?detail.pick(30,20,12):detail.pick(16,10,6),closed:true,transparent:true,premultiplied:true,order:6,detail,uniforms:{...uniforms,uGrit:{value:gritTile()},uWays:{value:ways}},shape,paint,copies:copiesOf(many*3,i=>[[Math.floor(i/3),i%3,0,0],[0,0,0,0]])})
  return {tick(T){if(mesh?.isObject3D)mesh.visible=list.some(m=>T>m.t&&T<m.t+m.long*1.02+.62)},dispose(){ways.dispose()}}
}
// Seven comets on the ward of the other mage, one on every beat.
export const COMETS=Array.from({length:6},(_,k)=>comets+.1+.4*k)
export const cometList=roll=>COMETS.map((t,k)=>({t:t-.62,long:.62,big:3.0,from:new Vector3(-PITCH+1,3.1,.9),over:new Vector3(roll.range(-6,4),roll.range(8,15),(k%2?1:-1)*roll.range(4,9)),to:metAt(1,k,new Vector3()).multiplyScalar(2.62).add(new Vector3(PITCH-.35,1.9+roll.range(-.12,.12),roll.range(-.12,.12)))}))
// What the mage of the fire goes on throwing far behind the fight: high bows, so
// that they are seen over the lake.
export const feudList=()=>{const s=dice(7,3);return FEUD.filter(f=>!f.s).map(({t},k)=>({t:t-.95,long:.95,big:3.0,from:new Vector3(-PITCH+1,3.1,.9),over:new Vector3(s.range(-5,5),s.range(13,24),(k%2?1:-1)*s.range(2,7)),to:new Vector3(PITCH-2.7,2.2+s.range(-.3,.6),s.range(-.6,.6))}))}
// She throws them out of both wings, one after the other, and each hunts the place
// where the dragon was: it goes off behind it, beside it, and the last ones before it.
export const BALLS=Array.from({length:11},(_,k)=>showers-.50+.17*k)
export function ballList(){
  const s=dice(5,3)
  return BALLS.map((t,k)=>{
    const long=.62+.10*(k%3),from=birdAt(t,new Vector3()),to=dragonAt(t+long-.20+.03*k,new Vector3()),way=to.clone().sub(from).normalize(),aside=new Vector3(-way.z,0,way.x).multiplyScalar((k%2?1:-1)*s.range(6,12))
    from.addScaledVector(aside,.9);from.y-=1.5
    to.x+=(k%2?1:-1)*s.range(3,8);to.z+=s.range(-6,5);to.y=.05
    return {t,long,big:5.4,from,over:from.clone().lerp(to,.42).addScaledVector(aside,1.5).add(new Vector3(0,s.range(3,9),0)),to}
  })
}
// The rain of feathers: a few graze the dragon, most go down in the lake behind it.
export function featherList(roll,many){
  const list=[],c=new Vector3(),d=new Vector3(),side=new Vector3()
  for(let k=0;k<many;k++){
    // Six flocks, the later the denser.
    const flock=Math.floor(k/many*6),t=rains+.15+flock*.8+(k*6/many%1)*.62,long=roll.range(.85,1.35),near=roll.next(),a=birdAt(t,new Vector3()),b=new Vector3()
    dragonAt(t+long*roll.range(.72,.98),c);side.copy(c).sub(a);const far=side.length();side.normalize()
    d.set(-side.z,0,side.x).normalize()
    const w=(k%2?1:-1)*roll.range(3,11);a.addScaledVector(d,w*.8);a.y+=roll.range(-1.5,3)
    b.copy(a).addScaledVector(d,w*roll.range(1.2,2.6)).addScaledVector(side,far*.25);b.y+=roll.range(-3,12)
    c.x+=roll.range(-7,7);c.z+=roll.range(-7,7);if(near<.86)c.y=0;else c.y+=roll.range(-1,1)
    list.push({t,long,big:1,from:a,over:b,to:c.clone()})
  }
  return list
}
