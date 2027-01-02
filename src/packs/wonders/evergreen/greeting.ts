import {copiesOf,surface} from '../../../core/formKit/index.js'
import {gl} from '../kit.js'
import {arcsOf,greetingOf} from './letters.js'
import {CROWN,inked,tree,WHEN} from './tree.js'

// The words the star writes with its fire. They face whoever watches and look
// for their room themselves: on both sides of the star in a wide picture, in
// two lines above it in a tall one.
const [LEFT,RIGHT]=greetingOf(0).map(w=>w.width)
export const lettering=gl`
float writeAt(float s){return ${WHEN.write}+${WHEN.written-WHEN.write}*s;}
vec3 letterAt(vec2 q,float word,vec3 eye,float t){
  vec3 c=vec3(0.,${CROWN},0.),to=eye-c;
  float far=length(to),half1=isOrthographic?1./(projectionMatrix[0][0]*size):far/projectionMatrix[0][0],tall=step(projectionMatrix[1][1]/projectionMatrix[0][0],.8);
  vec3 side=normalize(vec3(to.z,0.,-to.x)+1e-5);
  float wide=clamp((half1-1.45)/${RIGHT+90},.0024,.0060),slim=clamp(half1*1.66/${RIGHT+80},.0024,.0048);
  vec2 flank=word<.5?vec2(-1.56+(q.x-${LEFT})*wide*1.22,-.66+q.y*wide*1.22):vec2(1.06+q.x*wide,-.60+q.y*wide);
  vec2 stack=word<.5?vec2((q.x-${LEFT/2+20})*slim*1.12,1.12+(222.+max(q.y,q.y*.52)*1.12)*slim):vec2((q.x-${RIGHT/2+25})*slim,1.12+q.y*slim);
  vec2 p=mix(flank,stack,tall);
  // They hang in the same wind as everything else.
  p+=vec2(.018*sin(t*1.1+q.y*.012),.030*sin(t*1.25+q.x*.0085+word*2.))*wild+dot(windOf(t),side.xz)*vec2(.05+q.y*.00012,0.);
  return c+side*p.x+vec3(0.,p.y,0.);
}
`
// seat: start and knee of an arc. trait: its end, its place in the greeting
// (0..1) + 2 * marks, its share. Marks: 1 second word, 2 flames, 4 the pen is
// set down, 8 it is lifted.
const arc=gl`
bool marked(float marks,float bit){return mod(floor(marks/bit+.01),2.)>.5;}
vec2 inkAt(vec4 seat,vec4 trait,float v){return mix(mix(seat.xy,seat.zw,v),mix(seat.zw,trait.xy,v),v);}
vec2 runAt(vec4 seat,vec4 trait,float v){return normalize(mix(seat.zw-seat.xy,trait.xy-seat.zw,v)+1e-5);}
// A pointed pen: it presses on the way down.
float penOf(vec2 run,float v,float marks){
  float press=smoothstep(-.15,.95,-run.y),w=2.3+7.0*press;
  if(marked(marks,4.))w*=min(1.,.45+2.2*v);
  if(marked(marks,8.))w*=min(1.,.45+2.2*(1.-v));
  return w;
}
`
const written=tree+lettering+arc+gl`
vec3 surface(vec2 u){
  float t=now(),marks=floor(trait.z*.5),s=trait.z-2.*marks+trait.w*u.y,word=marked(marks,1.)?1.:0.;
  if(t<writeAt(s)-.25||t>${WHEN.fade+1.1})return vec3(0.,-9.,0.);
  vec3 eye=eyePoint()/size;
  vec2 q=inkAt(seat,trait,u.y),run=runAt(seat,trait,u.y);
  float w=max(penOf(run,u.y,marks),.16*length(eye-vec3(0.,${CROWN},0.)));
  if(marked(marks,2.)){
    // Little flames stand on the stroke and lean with the wind.
    float y=u.x,tongue=sin(q.x*.11+t*6.)*.5+sin(q.x*.27-t*9.+q.y*.05)*.5;
    q+=vec2((tongue*9.+14.*dot(windOf(t-.2*y),vec2(turn,0.)))*y*y,-w*.5+(44.+16.*tongue)*y);
  }else q+=vec2(-run.y,run.x)*(u.x*2.-1.)*w*1.35;
  return letterAt(q,word,eye,t)*size;
}
`
const burning=inked(tree)+arc+gl`
uniform vec3 coal;
float writeAt(float s){return ${WHEN.write}+${WHEN.written-WHEN.write}*s;}
vec4 paint(Hit h){
  float t=now(),marks=floor(h.trait.z*.5),s=h.trait.z-2.*marks+h.trait.w*h.uv.y,v=h.uv.y;
  vec2 q=inkAt(h.seat,h.trait,v),run=runAt(h.seat,h.trait,v);
  float k=(h.uv.x*2.-1.)*1.35,word=marked(marks,1.)?700.:0.,out1=(t-${WHEN.fade}-.30*s)/.62;
  vec2 at=q+vec2(word,0.)+vec2(-run.y,run.x)*k*9.;
  float pool=strata(vec3(at*.030,pattern)),fleck=lattice(vec3(at*.13,7.)),born=t-writeAt(s)+.16*(pool-.5)+.05*(fleck-.5);
  if(marked(marks,2.)){
    float y=h.uv.x,n=strata(vec3(q.x*.045+word,y*1.5-t*2.3,q.y*.02+3.)),lick=smoothstep(y*.85+.10,y*.85+.38,n*1.15);
    float power=1.25*smoothstep(0.,.05,born)*exp(-1.9*max(0.,born))+.26*smoothstep(.2,.9,born)+1.0*smoothstep(-.35,.2,out1)*(1.-smoothstep(.5,1.,out1));
    power*=1.-smoothstep(.75,1.15,out1);
    float l=lick*pow(1.-y,1.3)*smoothstep(0.,.10,y)*power*smoothstep(0.,.05,born);
    return vec4(mix(coal*1.2,mix(body,glow,.35),smoothstep(.25,.95,l))*(1.+1.3*l),min(1.,l));
  }
  // The edge of the ink burns first, both ways: in from the front when it is
  // written, inwards from its rim when it goes.
  float open1=born*5.,end=1.12-1.55*out1-.34*abs(k)+.75*(pool-.5)+.20*(fleck-.5),near=min(open1,end);
  if(near<0.)discard;
  float soft=fwidth(k)*1.1+.02,cover=smoothstep(1.+soft,1.-soft,abs(k)),aura=exp(-3.4*max(0.,abs(k)-.9))*(1.-cover);
  float round1=sqrt(max(0.,1.-k*k)),heat=exp(-1.7*max(0.,born)),vein=strata(vec3(at*.022+vec2(0.,-t*.22),t*.16));
  // Gold that still glows: hot in the middle, embers wandering along it.
  vec3 col=mix(coal,mix(body,glow,.18),smoothstep(.22,.95,round1*.72+.75*(vein-.5)+.14))*(.62+.80*vein);
  col+=mix(body,glow,.5)*(.30*pow(round1,6.)+1.5*heat);
  col+=glow*.9*pow(max(0.,sin(at.x*.011-t*2.1)),24.)*round1;
  float char1=smoothstep(.52,.20,end),rim=1.-smoothstep(0.,.15,near);
  col=mix(col,vec3(.016,.008,.005),char1*.92);
  col+=mix(coal*1.6,glow,.35+.45*rim)*rim*2.4;
  return vec4(mix(coal*.55,col,cover),(cover+aura*.30*(1.-smoothstep(.0,.6,out1)))*force);
}
`
const coals=[[.95,.22,.02],[.95,.10,.035],[.80,.34,.03]]
export function greeting(group,{base,H,detail,swash,ember}){
  const arcs=arcsOf(greetingOf(swash),detail.pick(1,.8,.75)),all=[false,true].flatMap(flames=>arcs.map(a=>({...a,flames})))
  surface(group,{name:'Greeting',columns:detail.pick(6,4,2),rows:detail.pick(5,4,4),...base,uniforms:{...base.uniforms,coal:{value:coals[ember]}},transparent:true,order:9,
    copies:copiesOf(all.length,i=>{const {p,knee,q,word,from,part,start,end,flames}=all[i]
      return [[...p,...knee],[...q,.002+.996*from+2*(word+2*flames+4*start+8*end),.996*part]]}),shape:H+written,paint:H+burning})
}
// Places on the strokes for what flies to them and off them.
export function inkSpots(roll,swash,count){
  const arcs=arcsOf(greetingOf(swash),.5)
  return Array.from({length:count},(_,i)=>{
    const s=(i+roll.next())/count,a=arcs.find(r=>r.from+r.part>=s)??arcs.at(-1),u=Math.min(1,Math.max(0,(s-a.from)/a.part)),v=1-u
    return [...[0,1].map(j=>v*v*a.p[j]+2*v*u*a.knee[j]+u*u*a.q[j]),a.word,s]
  })
}
