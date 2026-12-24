import {copiesOf,surface} from '../../../core/formKit/index.js'
import {gl} from '../kit.js'
import {HIGH} from './timing.js'
import {nation,nationColours,starColour} from './yearFlags.js'
import {BLOW,heat,LAST,LIGHT,MIDDLE,rhythm,SHUT} from './yearTime.js'

// Everything that hangs in the air and shows the light of something else.
// seat: place, moment. trait: seconds it hangs, radius, turn, what it is:
// 0 powder smoke behind the figures, 1 the smoke of the last blow, 2 steam
// where the curtain hits the ground, 3 the front of the last blow, from 4 on
// the cloud of a shell, and what is over 4 is the number of its colour.
const cloud=gl`
vec3 surface(vec2 u){
  float s=now()-seat.w,b=s/trait.x,k=trait.w;
  if(b<0.||b>1.)return vec3(0.,-9.,0.);
  float great=k>.5&&k<1.5?1.:0.,open=1.-exp(-(great>.5?3.4:k>3.5?5.:.9)*s),far=trait.y*(.35+.65*open+.25*b);
  if(k>2.5&&k<3.5)far=trait.y*(1.-exp(-3.4*s));
  vec3 c=${MIDDLE}+vec3(seat.xy*mix(1.,.45+.75*open,great),seat.z)+vec3(.22*turn,k>1.5&&k<2.5?.25:.30-.20*great,0.)*s+wander(b*.4+trait.z,seat.x)*.25*b;
  vec3 toEye=normalize(eyePoint()-c),right=normalize(cross(vec3(0.,1.,0.),toEye)+1e-5);
  vec2 f=(u-.5)*2.*far;
  if(k>1.5&&k<2.5)f.y*=.55;
  return c+right*f.x+cross(toEye,right)*f.y;
}
`
const lit=rhythm+heat+nation+gl`
vec4 paint(Hit h){
  float t=now(),s=t-h.seat.w,b=s/h.trait.x,k=h.trait.w,after=t-${BLOW};
  vec2 p=(h.uv-.5)*2.;
  float r=length(p);
  if(r>1.||b<0.||b>1.)discard;
  if(k>2.5&&k<3.5){
    // The front: a torn skin of hot air, thick at its edge, that draws threads
    // of fire behind it. It bulges and opens as it grows, so it is no drawn ring.
    vec3 d=vec3(p/max(r,.01),pattern);
    float torn=strata(d*vec3(7.,7.,1.)+vec3(0.,0.,s*2.)),fine=lattice(d*vec3(29.,29.,1.)+vec3(0.,0.,r*4.-s*3.)),off=r-.83-(.10+.16*b)*(torn-.5);
    float skin1=exp(-abs(off)*mix(16.,40.,b))+.55*step(off,0.)*exp(off*9.)*pow(fine,2.)*1.6+.16*step(off,0.)*exp(off*4.);
    float a=skin1*(.30-.24*b+1.1*smoothstep(.34+.20*b,.66,torn))*pow(1.-b,1.6)*smoothstep(1.,.96,r)*smoothstep(0.,.06,b);
    return vec4(cooling(.62+.45*fine*(1.-b)),min(1.,a*.75*force));
  }
  vec2 q=spun(h.trait.z*6.3+s*.10*turn)*p;
  float broad=lattice(vec3(q*1.7,h.trait.z*30.+s*.25)),fine=lattice(vec3(q*4.3+broad*1.6,h.trait.z*50.+s*.4)),body1=broad*.62+fine*.38;
  float cover=smoothstep(.20,.75,(1.-r)*1.15+(body1-.55)*1.5-.25*b);
  if(k>3.5){
    // A shell lights its own cloud: hot for a moment, then in its colour.
    vec3 own1=nations[int(k-3.99)];
    float shine=exp(-r*2.4)*(2.2*exp(-5.*s)+.80*exp(-1.4*s))*(.15+1.4*body1*body1);
    return vec4(vec3(.014,.019,.036)+mix(own1,mix(body,glow,.4),.65*exp(-6.*s))*shine*.62,cover*(1.-r)*.55*smoothstep(0.,.05,b)*(1.-b));
  }
  if(k>1.5){
    float full=smoothstep(${LIGHT+.9},${LIGHT+1.8},t)*smoothstep(${SHUT+1.7},${SHUT+.8},t)*(.55+.60*grown(t));
    vec3 col=mix(deep*.35,mix(deep,body,.75),body1)*(.35+1.15*body1+.30*beatOf(t-1.1));
    return vec4(col*(1.-.45*p.y),cover*.55*full*smoothstep(0.,.2,b)*(1.-b)*smoothstep(.02,.5,h.pos.y));
  }
  // Lit from where the fire is: the side of the figures glows, its back stays blue.
  vec2 way=h.pos.xy-vec2(0.,${HIGH});
  float near=exp(-mix(.10,.035,k)*dot(way*vec2(.55,1.),way*vec2(.55,1.)));
  float shine=after<0.?smoothstep(${LIGHT},${LIGHT+.4},t)*(.55+.35*beatOf(t)+.35*grown(t)):3.0*exp(-7.*after)+1.7*exp(-.9*after)+.35*exp(-.5*after);
  vec3 col=mix(vec3(.010,.014,.026),mix(deep,body,.45+.25*k)*.80,min(1.6,near*shine*(.35+1.1*body1)));
  return vec4(col,cover*mix(1.,(1.-r)*1.5,k)*(.26+.10*k)*smoothstep(0.,.10-.06*k,b)*(1.-b)*(1.-b*.4));
}
`
export function smoke(w,drawn,shells){
  const {group,uniforms,detail,H,own:{roll}}=w,{wide}=drawn,rows=[],early=detail.pick(12,8,4),late=detail.pick(14,9,5),steam=detail.pick(26,16,8)
  for(let i=0;i<early;i++)rows.push([[roll.range(-1,1)*wide,roll.range(.2,1.6),roll.range(-2.2,-.7),LIGHT+.2+i/early*4.9],[roll.range(2.4,3.4),roll.range(1.5,2.3),roll.next(),0]])
  for(let i=0;i<late;i++){
    const a=i*2.39996,far=Math.sqrt((i+.5)/late)
    rows.push([[Math.cos(a)*far*7.4,Math.sin(a)*far*4.4+2.2,roll.range(-3.2,-.6),BLOW+.01],[roll.range(2.4,LAST-BLOW-.5),roll.range(2.4,3.6),roll.next(),1]])
  }
  for(let i=0;i<steam;i++)rows.push([[roll.range(-1.04,1.04)*wide,-HIGH+roll.range(.12,.34),roll.range(-.7,.8),LIGHT+.95+i/steam*5.2],[roll.range(1.1,1.9),roll.range(.9,1.5),roll.next(),2]])
  shells.forEach(({place,at,country,size,big},i)=>{
    for(let n=0;n<(big?2:1);n++)rows.push([[place[0]+n*roll.range(-.8,.8),place[1]-HIGH+n*roll.range(-.8,.4),place[2]-.3,at],[big?1.9:1.3,size*(big?1.6:1.35),roll.next(),4.02+starColour(country,(i*.37+n*.5)%1,.5,true)]])
  })
  rows.push([[0,.1,.3,BLOW-.01],[.62,10.5,roll.next(),3]])
  surface(group,{name:'Powder smoke',columns:1,rows:1,uniforms:{...uniforms,nations:{value:nationColours()}},detail,order:2,transparent:true,shape:H+cloud,paint:H+lit,copies:copiesOf(rows.length,i=>rows[i])})
}
