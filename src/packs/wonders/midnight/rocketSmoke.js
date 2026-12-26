import {AdditiveBlending} from 'three'
import {copiesOf,mark,surface} from '../../../core/formKit/index.js'
import {lens} from '../../../shared/writing/tones.js'
import {gl} from '../kit.js'
import {air,page} from './rocketPage.js'
import {climb} from './rocketClimb.js'
import {HIGH,WISH} from './timing.js'

// Smoke: what the shell leaves, lit from within by the stars, and the thin
// column on the way of the rocket (trait.w 1). It drifts with the wind.
const puff=air+climb+gl`
float ageOf(){return trait.w>.5?now()-seat.x*${WISH.blow}:now()-${WISH.blow}-.02;}
vec3 surface(vec2 u){
  float s=ageOf(),b=s/seat.w;
  if(b<0.||b>1.)return vec3(0.,-9.,0.);
  vec3 c;float r;
  if(trait.w>.5){c=shellAt(seat.x*${WISH.blow})+wander(s*.3+trait.x,trait.y*20.)*.25*b;r=(.14+.62*sqrt(b))*seat.z;}
  else{
    float q=1.-exp(-3.4*s);
    c=HEART+vec3(cos(seat.x),0.,sin(seat.x)*.7)*seat.y*q+vec3(0.,(trait.y*2.-1.)*1.3*q-.10*s*s,-.5);
    c+=wander(s*.22+trait.x,trait.y*20.)*.35*q;r=seat.z*(.45+.75*q+.30*s);
  }
  c+=vec3(turn*.42*s,.05*s,0.)*s;
  vec3 toEye=normalize(eyePoint()-c),right=normalize(cross(vec3(0.,1.,0.),toEye)+1e-5),up=cross(toEye,right);
  return c+(right*(u.x*2.-1.)+up*(u.y*2.-1.))*r;
}
`
const lit=page+lens+gl`
uniform vec3 brass;uniform float drop;
vec4 paint(Hit h){
  float s=h.trait.w>.5?now()-h.seat.x*${WISH.blow}:now()-${WISH.blow}-.02,b=s/h.seat.w;
  vec2 p=h.uv*2.-1.;float r=length(p);
  if(r>1.||b<0.||b>1.)discard;
  vec2 q=p*spun(h.trait.x*6.+.5*s*turn),way1=normalize(${HIGH+.3}*vec2(0.,1.)-h.pos.xy+1e-4)*spun(h.trait.x*6.+.5*s*turn);
  float id=h.trait.y*30.,n=strata(vec3(q*1.7,id+s*.5)),near=strata(vec3((q+way1*.22)*1.7,id+s*.5));
  float cover=smoothstep(.20,.85,(1.-r)*1.2+(n-.5)*1.7-.25*b)*(1.-b)*smoothstep(0.,.06,b);
  if(h.trait.w>.5){
    // The fire that has just passed still lights it, and so does the blow.
    float warm=1.3*exp(-6.*s)+.10,after=now()-${WISH.blow},shot=after>0.?.30*exp(-3.*after):0.;
    return vec4(vec3(.022,.024,.032)+(brass*warm+softAt(.5)*shot)*n*n,cover*.55*lensAt());
  }
  // The side of a puff that looks at the heart takes its light.
  float hue=clamp(.5+h.pos.x*.13,0.,1.),far=length(h.pos-vec3(0.,${HIGH+.3},0.)),glow1=.9*exp(-4.*s)+1.7*exp(-1.0*s),side=clamp(.30+4.2*(n-near),0.,1.8);
  // Behind the words it stays darker, or pale letters would drown in it.
  glow1*=mix(1.,.55,smoothstep(.2,.45,s)*smoothstep(${HIGH},${HIGH-.7},h.pos.y-(1.2-drop)));
  // Behind the flag it goes dark: between its sparks one sees the night, and a
  // coloured cloud there would make another flag of it.
  float over=h.pos.y-(${HIGH}-drop+sheet.y);
  glow1*=mix(1.,.07,step(.01,drop)*smoothstep(.15,.45,s)*smoothstep(.2,.7,over)*smoothstep(3.3,2.6,abs(h.pos.x)));
  vec3 col=vec3(.016,.018,.028)+softAt(hue)*glow1*side*exp(-.11*far*far)*n;
  return vec4(col,cover*.74*lensAt());
}
`
// The blow: needles of light in the colours of their side and a hot heart that
// is gone at once.
const burst=air+gl`
vec3 surface(vec2 u){
  float s=now()-${WISH.blow};
  if(s<0.||s>.55)return vec3(0.,-9.,0.);
  vec3 toEye=normalize(eyePoint()-HEART),right=normalize(cross(vec3(0.,1.,0.),toEye)+1e-5),up=cross(toEye,right);
  return HEART+(right*(u.x*2.-1.)+up*(u.y*2.-1.))*4.6*size-toEye*.3;
}
`
// Light that is added: its root as alpha, so that nothing faint is cut off.
const thin1=gl`
vec4 faint(vec3 c){float a=sqrt(clamp(max(c.r,max(c.g,c.b)),1e-8,1.));return vec4(c/a,a);}
`
const rays=page+thin1+gl`
vec4 paint(Hit h){
  float s=now()-${WISH.blow};vec2 p=h.uv*2.-1.;float r=length(p);
  if(r>1.||s<0.)discard;
  // The noise lies askew, or its grid would show as four broad beams.
  vec2 d=p/max(r,1e-4);vec3 e=vec3(spun(pattern)*d,.31),e1=vec3(spun(pattern*1.7+.8)*d,.77);
  float hit=exp(-12.*s),grow=1.-exp(-42.*s),broad=lattice(e*5.+pattern),fine=lattice(e1*61.+pattern),needle=pow(lattice(e*27.+pattern+3.),3.5)*(.35+1.1*fine),hair=pow(fine,5.);
  float far=grow*min(.24+.62*broad*broad+.45*needle,.56+.10*fine),ray1=pow(smoothstep(far,0.,r),1.6)*(.14+2.0*needle+3.0*hair)*(.4+broad);
  // Bundles of light leave the heart, they do not fill it.
  ray1*=mix(.12,1.,smoothstep(0.,.16,r));
  float hue=clamp(.5+.62*p.x,0.,1.),heart=exp(-r*r*mix(500.,2200.,min(1.,s*12.)));
  vec3 rim=softAt(hue),pale=mix(rim,vec3(1.),.55);
  vec3 col=rim*(ray1*hit*2.0+exp(-r*4.)*(1.-r)*(1.-r)*.55*hit)+pale*(heart*2.*hit+ray1*ray1*hit*.8);
  col*=smoothstep(1.,.8,r)*smoothstep(0.,.015,s)*force;
  return faint(col);
}
`
// The light of the shell on the land: every colour of the flag lies on its own
// side and runs into the next one.
const field=page+thin1+gl`
uniform vec3 brass;uniform vec2 stand1;
vec4 mark(vec2 p,float r,float a){
  float t=now(),s=t-${WISH.blow},n=strata(vec3(p*1.1,pattern)),fine=lattice(vec3(p*9.,2.)),launch=smoothstep(0.,.05,t)*exp(-4.5*t);
  float shine=s>0.?1.1*exp(-3.4*s)*(1.-exp(-40.*s))+.34*smoothstep(.1,.4,s)*(1.-smoothstep(1.3,2.7,s)):0.;
  vec3 col=softAt(clamp(.5+p.x*.12,0.,1.))*exp(-r*r*.085);
  vec2 q=p*15.;vec3 c=cellular3(vec3(floor(q),3.));
  float grit=smoothstep(.40,.1,length(fract(q)-.5+(c.xy-.5)*.5))*step(.80,c.z)*pow(.5+.5*sin(t*9.+c.x*40.),4.);
  // Where the glitter comes down the ground sparkles for a moment.
  float landed=smoothstep(2.1,2.6,s)*(1.-smoothstep(2.8,3.4,s));
  vec2 to=p-stand1;
  col*=shine*(.05+.62*n*fine)+grit*(1.1*shine+.35*landed);
  col+=brass*launch*exp(-dot(to,to)*2.2)*(.4+fine)*1.4;
  col*=smoothstep(6.6,1.2,r)*force;
  return faint(col);
}
`
// `aloft`: it breaks high over the land, and nothing lies on the ground.
export function smoke(w,aloft){
  const {group,own,H,G,uniforms,detail,roll}=w,base={uniforms,detail},puffs=detail.pick(17,11,6),column=detail.pick(13,8,4)
  if(!aloft)mark(group,{name:'Lit ground',radius:8,...base,blending:AdditiveBlending,paint:G+field,order:1})
  surface(group,{name:'Blow',columns:1,rows:1,...base,transparent:true,blending:AdditiveBlending,order:4,shape:H+burst,paint:H+rays})
  surface(group,{name:'Smoke of the shell',columns:1,rows:1,...base,transparent:true,order:3,shape:H+puff,paint:H+lit,copies:copiesOf(puffs+column,i=>{
    if(i>=puffs){const k=(i-puffs+.5)/column;return [[k,0,roll.range(.8,1.2),roll.range(.9,1.4)],[roll.next(),roll.next(),roll.next(),1]]}
    const a=(i+roll.range(.1,.9))/puffs*6.283
    return [[a,roll.range(.5,2.8)*own.size,roll.range(.95,1.55),roll.range(1.7,2.5)],[roll.next(),roll.next(),roll.next(),0]]
  })})
}
