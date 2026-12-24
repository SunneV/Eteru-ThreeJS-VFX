import {Color} from 'three'
import {copiesOf,surface} from '../../../core/formKit/index.js'
import {gl} from '../kit.js'
import {HIGH} from './timing.js'
import {languages} from './words.js'
import {BLOW,heat,MIDDLE,rhythm} from './yearTime.js'
import {EVERY,FIRST,STAYS,wheelOf} from './yearWheel.js'

// Sixteen greetings in the sky over the year, six at a time. Each is written
// by a stream of sparks out of the figures and comes down as glitter when the
// next one needs its place. The last ones fly apart with the year.
const COUNT=String(languages.length),TONES=String(languages.length*3),GATHER=.42
// wheel: where each text stands at this moment, and the metres of a line.
const wheel=rhythm+gl`
uniform vec4 wheel[${COUNT}];
float bornAt(float k){return ${FIRST}+${EVERY}*floor(k*.5+.01)+.12*mod(k,2.);}
// How long a stitch is loose again, and how hard it was thrown.
vec2 looseFor(float k,float t,float own1){
  float end=bornAt(k)+${STAYS};
  return end<${BLOW-.05}?vec2(t-end-.22*own1,.0):vec2(t-${BLOW}-.05*own1,1.);
}
`
// seat: place in the wish, way of the stroke, which wish. trait: colour, place
// in the line (0..1), two free.
const stitch=wheel+gl`
vec3 surface(vec2 u){
  int i=int(seat.w+.5);
  float t=now(),born=bornAt(seat.w)+.24*trait.y,q=clamp((t-born)/${GATHER},0.,1.);
  vec2 free=looseFor(seat.w,t,trait.z);float after=free.x,hard=free.y;
  if(q<=0.||after>mix(.75,2.2,hard))return vec3(0.,-9.,0.);
  // Upright on the screen, and leaned a little with the wheel.
  vec3 c=wheel[i].xyz,eye=eyePoint(),toEye=normalize(eye-c),right=vec3(modelViewMatrix[0][0],modelViewMatrix[1][0],modelViewMatrix[2][0]);
  float lean=-.024*c.x;right=normalize(right-toEye*dot(right,toEye)+1e-5);vec3 up=cross(toEye,right);
  right=right*cos(lean)+up*sin(lean);up=cross(toEye,right);
  float em=wheel[i].w*(1.+.03*beatOf(t));
  vec3 home=c+(right*seat.x+up*seat.y)*em,from=vec3(clamp(c.x*.85,-wide+.3,wide-.3)+(trait.z-.5)*.6,${HIGH}+.9+(trait.w-.5)*.6,.1);
  float e=1.-pow(1.-q,2.2);
  vec3 p=mix(from,home,e)+(wander(seat.w*.37+q*.8,seat.w*3.1)*1.3+wander(trait.z*3.,trait.w*30.)*.34+toEye*.6)*sin(3.14159*e)*(1.-.4*q);
  float s=seat.z;vec3 way1=right*cos(s)+up*sin(s);
  vec3 go=normalize(home-from+1e-4),axis=normalize(mix(go-toEye*dot(go,toEye),way1,smoothstep(.75,1.,q))+1e-4);
  // On its way it is a spark: some are long, most are short.
  float long1=mix(.04+.60*(1.-q)*trait.w*trait.w*trait.w,stepOf*em,smoothstep(.84,1.,q)),girth=max(mix(.020+.06*trait.z*trait.z*trait.z,.170*em,smoothstep(.84,1.,q)),.0036*length(eye-c));
  if(after>0.){
    vec3 d=normalize(home-${MIDDLE}+1e-4)*1.1+vec3(trait.z-.5,trait.w-.35,fract(trait.z*7.)-.5)*1.25;
    float b=1.-exp(-2.*after),pull=mix(1.5,1.15,hard);
    vec3 v0=mix(vec3(trait.z-.5,trait.w-.6,fract(trait.z*7.)-.5)*.9,d*(1.9+4.2*trait.w*trait.w),hard);
    p=home+v0*b+wander(after*.5,trait.z*40.)*.3*after;
    p.y=max(p.y-pull*after*after,.03);
    vec3 v=normalize(v0*2.*exp(-2.*after)-vec3(0.,2.*pull*after,0.)+1e-4);
    axis=normalize(mix(way1,v-toEye*dot(v,toEye),smoothstep(0.,.12,after))+1e-4);
    float grain=.35+1.5*pow(fract(trait.z*23.),3.);
    long1=mix(long1,(.05+.24*exp(-2.2*after))*grain,smoothstep(0.,.10,after));girth=mix(girth,max(.036*grain,.0032*length(eye-p)),smoothstep(0.,.10,after));
  }
  vec3 across=normalize(cross(axis,toEye)+1e-5);
  return p+axis*(u.y-.5)*long1+across*(u.x-.5)*girth;
}
`
const glowing=wheel+heat+gl`
uniform vec3 tints[${TONES}];
vec4 paint(Hit h){
  float t=now(),q=clamp((t-bornAt(h.seat.w)-.24*h.trait.y)/${GATHER},0.,1.),after=looseFor(h.seat.w,t,h.trait.z).x;
  float band=clamp(h.trait.x,0.,2.);int first=int(h.seat.w*3.+floor(band)+.1);
  vec3 tone=mix(tints[first],tints[min(first+1,${TONES}-1)],smoothstep(.25,.75,fract(band)));
  float x=abs(h.uv.x*2.-1.),y=abs(h.uv.y*2.-1.),d=length(vec2(x,max(0.,y-.45)*1.2)),core=smoothstep(.60,.24,d),aura=pow(max(0.,1.-d),2.);
  float fly=1.-smoothstep(.8,1.,q),wink=.82+.35*sin(t*7.+h.trait.z*40.)*lattice(vec3(h.seat.xy*2.,t*2.)),fresh1=exp(-3.*max(0.,t-bornAt(h.seat.w)-${GATHER}-.24*h.trait.y)),hot=max(fly,after>0.?exp(-6.*after):0.);
  // A bright thread runs in the middle of a coloured stroke, and a light goes
  // over the line right after it is written.
  vec3 col=mix(mix(tone,mix(tone,vec3(1.),.55),smoothstep(.45,.0,x)*core),mix(body,glow,.22),.85*hot)*(.95+.45*core+.35*hot+.9*fresh1*core)*wink*(1.+.30*beatOf(t)+.4*breath(t)*step(after,0.));
  float a=(core+.62*aura)*smoothstep(0.,.08,q)*mix(1.,.12+1.5*pow(fract(h.trait.w*17.),2.5),fly);
  // A comet is bright at its head.
  a*=mix(1.,pow(h.uv.y,1.6)*1.5,max(fly,smoothstep(0.,.12,after)));
  if(after>0.)a*=mix(1.,step(.45,h.trait.z)*(.3+1.6*pow(fract(h.trait.z*23.),3.)),smoothstep(0.,.12,after))*pow(max(0.,1.-after/(.7+1.4*h.trait.w)),1.3)*(.55+.45*step(.35,fract(t*11.+h.trait.z*13.)));
  // Its own shade keeps a wish readable in front of a shell.
  return vec4(mix(tone*.08,col,min(1.,core+.6*hot+.12)),min(1.,a*force));
}
`
const GOLD=new Color('#ffbe4a'),PALE=new Color('#fff1dc')
function toned(hex){
  const c=new Color(hex),grey=Math.min(c.r,c.g,c.b)
  // White turns to a pale gold, a colour keeps its name but none stays dark.
  c.lerp(GOLD,grey>.6?.30:.12)
  const light=.21*c.r+.72*c.g+.07*c.b
  return c.lerp(PALE,Math.max(0,(.30-light)/(.88-light))).toArray()
}
export function wishes(w){
  const {group,uniforms,detail,H,own:{roll,direction,order}}=w,{texts,place}=wheelOf(order,direction),rows=[],tints=[],marks={value:new Array(texts.length*4).fill(0)}
  let step=0
  texts.forEach(({places,colors,wide},k)=>{
    const gaps=[]
    for(let i=1;i<places.length;i++)gaps.push(Math.hypot(places[i][0]-places[i-1][0],places[i][1]-places[i-1][1]))
    step=Math.max(step,gaps.sort((a,b)=>a-b)[gaps.length>>1])
    for(let i=0;i<3;i++)tints.push(...toned(colors[Math.round(i/2*(colors.length-1))]))
    const every=detail.pick(1,2,2)
    places.forEach(([x,y,way],i)=>{
      if(i%every)return
      rows.push([[x,y,way,k],[Math.min(1.999,Math.max(0,(x/wide+.5)*2)),Math.max(0,Math.min(1,x/wide+.5)),roll.next(),roll.next()]])
    })
  })
  const own=`const float stepOf=${(step*detail.pick(1,2,2)*2.3).toFixed(4)};\n`
  surface(group,{name:'Wishes',columns:1,rows:1,detail,uniforms:{...uniforms,wheel:marks,tints:{value:tints}},copies:copiesOf(rows.length,i=>rows[i]),
    shape:H+own+stitch,paint:H+glowing,transparent:true,order:8})
  // It turns slowly, and draws in before the last blow.
  return t=>{
    const u=Math.min(1,Math.max(0,(t-BLOW+.65)/.6)),near=u*u*(3-2*u),turned=.016*(Math.min(t,BLOW)-4.4)
    texts.forEach((_,k)=>place(k,turned,1-.05*near).forEach((v,j)=>{marks.value[k*4+j]=v}))
  }
}
