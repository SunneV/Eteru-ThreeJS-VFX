// Ways that many accents share. `during` [from,to] in the phases of the take
// says when they are lit, outside a loop.
const lit=`
uniform vec4 lane;
uniform vec3 when;
float litAt(){return again>.5?when.z:when.z*smoothstep(when.x,when.x+.05,life)*smoothstep(when.y,when.y-.08,life);}
`
const ahead2='float runs(vec4 seat,vec4 trait,float v){return fract(life*seat.y+trait.x)*(1.+lane.w)-v*lane.w;}\n'
const uniformsOf=(lane,during,power)=>({lane:{value:lane},when:{value:[...during,power]}})
const turnsOf=(a,[lo,hi]:readonly number[],seconds)=>Math.max(1,Math.round(a.roll.range(lo,hi)*seconds))

// Tongues that climb out of the ground around a spot. radius, height, how much
// they twist and how long one is.
export function risers(a,{name='Tongues',spot=0,count=20,wide=.5,radius=.8,height=3,twist=.6,length=.45,speed=[1.1,1.8],bend=.35,narrow=.4,during=[-1,2],power=.85,...look}={}){
  const spots=[spot].flat(),seconds=a.uniforms.cycle.value
  return a.ribbons({name,count,wide,extra:{...uniformsOf([radius,height,twist,length],during,power),bend:{value:[bend,narrow]}},...look,way:lit+`uniform vec2 bend;\n`+ahead2+`
vec3 wayOf(float v){
  float u=runs(seat,trait,v),r=lane.x*sqrt(trait.y)*(1.-bend.y*clamp(u,0.,1.))*size,a=trait.z*6.2832+turn*u*lane.z*6.2832;
  vec3 p=spot(seat.x,life)+vec3(cos(a)*r,lane.y*u*(.65+.5*trait.w),sin(a)*r);
  return p+wander(u*1.2*way+trait.x*11.-life*cycle*.7,seat.w*7.)*wild*bend.x*max(0.,u);
}
float powerOf(vec4 seat,vec4 trait,float v){float u=runs(seat,trait,v);return smoothstep(-.03,.1,u)*smoothstep(1.,.5,u)*litAt();}
`,fill:(i,n)=>[[spots[i%spots.length],turnsOf(a,speed,seconds),0,i+1],[a.roll.next(),a.roll.next(),(i+a.roll.next())/n,a.roll.next()]]})
}

// Threads that circle a spot on their own tilted rings.
export function orbits(a,{name='Orbits',spot=0,count=8,wide=.16,radius=1.3,height=0,tilt=1.2,length=.3,speed=[.35,.8],during=[-1,2],power=1,...look}={}){
  const spots=[spot].flat(),seconds=a.uniforms.cycle.value
  return a.ribbons({name,count,wide,extra:uniformsOf([radius,height,tilt,length],during,power),...look,way:lit+`
vec3 wayOf(float v){
  float a=turn*(life*6.2832*seat.y-v*lane.w*6.2832)+trait.x*6.2832,r=lane.x*(.75+.5*trait.y+.08*sin(a*3.+trait.z*9.))*size;
  vec3 p=vec3(cos(a)*r,0.,sin(a)*r);
  p.xy=spun((trait.z*2.-1.)*lane.z)*p.xy;p.yz=spun((trait.w*2.-1.)*lane.z)*p.yz;
  p=spot(seat.x,life)+p+vec3(0.,lane.y*(trait.z*2.-1.),0.)+wander(v*1.5+trait.x*9.-life*6.2832,seat.w*7.)*wild*.1*r;
  p.y=max(p.y,.05);
  return p;
}
float powerOf(vec4 seat,vec4 trait,float v){return smoothstep(0.,.08,v)*(1.-v)*litAt();}
`,fill:(i,n)=>[[spots[i%spots.length],turnsOf(a,speed,seconds),0,i+1],[(i+a.roll.next()*.7)/n,a.roll.next(),a.roll.next(),a.roll.next()]]})
}

// Air that crosses the scene in long bent lines. far: half the way, tall:
// [lowest,highest], depth: half as deep, sway: how high its waves are.
export function wind(a,{name='Wind',count=26,wide=.16,far=6.5,tall=[.2,3.2],depth=2.4,length=.34,speed=[.5,1.1],sway=.35,during=[-1,2],power=.7,...look}={}){
  const seconds=a.uniforms.cycle.value
  return a.ribbons({name,count,wide,wire:.3,rows:[40,24,14],extra:{...uniformsOf([far,depth,sway,length],during,power),tall:{value:tall}},...look,way:lit+`uniform vec2 tall;\n`+ahead2+`
vec3 wayOf(float v){
  float u=runs(seat,trait,v),bent=u*6.2832*(.6+.7*trait.w)*way+trait.y*9.;
  vec3 p=vec3(turn*mix(-lane.x,lane.x,u),mix(tall.x,tall.y,trait.y),(trait.z*2.-1.)*lane.y);
  p+=vec3(0.,sin(bent)*lane.z,cos(bent*.8)*lane.z*1.4)+wander(u*2.+trait.x*9.,seat.w*7.)*wild*.3;
  return vec3(p.x,max(p.y,.06),p.z);
}
float powerOf(vec4 seat,vec4 trait,float v){float u=runs(seat,trait,v);return smoothstep(0.,.18,u)*smoothstep(1.,.8,u)*litAt();}
`,fill:(i,n)=>[[0,turnsOf(a,speed,seconds),0,i+1],[(i+a.roll.next())/n,a.roll.next(),a.roll.next(),a.roll.next()]]})
}

// A breath, a jet: threads that run from spot 0 to spot 1 and open like a cone.
export function streams(a,{name='Stream',from=0,to=1,count=26,wide=.5,wire=.45,cone=[.16,1.1],twist=2.4,length=.3,speed=[1.2,2],during=[-1,2],power=1,...look}={}){
  const seconds=a.uniforms.cycle.value
  return a.ribbons({name,count,wide,wire,rows:[40,24,14],extra:{...uniformsOf([...cone,twist,length],during,power),ends:{value:[from,to]}},...look,way:lit+`uniform vec2 ends;\n`+ahead2+`
vec3 wayOf(float v){
  float u=runs(seat,trait,v),a=trait.w*6.2832+turn*u*lane.z,r=mix(lane.x,lane.y,pow(max(0.,u),1.3))*sqrt(trait.z)*size;
  vec3 p=mix(spot(ends.x,life),spot(ends.y,life),u)+vec3(0.,cos(a)*r,sin(a)*r)+wander(u*3.*way-life*cycle*.6,seat.w*7.)*wild*.34*max(0.,u);
  p.y=max(p.y,.06);
  return p;
}
float powerOf(vec4 seat,vec4 trait,float v){float u=runs(seat,trait,v);return smoothstep(0.,.08,u)*smoothstep(1.04,.7,u)*litAt();}
`,fill:(i,n)=>[[0,turnsOf(a,speed,seconds),0,i+1],[a.roll.next(),a.roll.next(),a.roll.next(),(i+a.roll.next())/n]]})
}

// A flower of light that opens square to the axis, holds and breaks: its
// petals go out at `held` of the span. `cup` bends them along the axis.
export function bloom(a,{name='Petals',spot=0,at=0,span=1,petals=9,wide=.6,reach=2.2,cup=.5,held=.6,rings=2,...look}={}){
  const spots=[spot].flat(),hits=[at].flat(),n=petals*rings*hits.length
  return a.ribbons({name,count:n,wide,rows:[20,12,8],extra:{lane:{value:[reach,cup,held,0]}},...look,way:`
uniform vec4 lane;
float went(vec4 seat){return past(life,seat.y)/seat.z;}
vec3 wayOf(float v){
  float b=clamp(went(seat),0.,1.),open=1.-exp(-7.*b),s=(1.-v)*open*lane.x*trait.y,a=trait.x*6.2832+turn*.25*open;
  vec3 x,z;square(axis,x,z);
  vec3 d=x*cos(a)+z*sin(a);
  return spot(seat.x,seat.y)+(d*s+axis*(lane.y*(1.6-trait.y)*s*(1.2-s/lane.x)))*size;
}
float powerOf(vec4 seat,vec4 trait,float v){float b=went(seat);return b<0.||b>1.?0.:smoothstep(0.,.06,b)*(1.-smoothstep(lane.z,lane.z+.08+.2*trait.z,b))*1.3;}
`,fill:i=>{const hit=Math.floor(i/petals/rings)%hits.length,ring=Math.floor(i/petals)%rings,k=i%petals;return [[spots[hit%spots.length],hits[hit],span,i+1],[(k+ring*.5)/petals,1-ring*.36,a.roll.next(),.7]]}})
}

// Tails behind spots that move. rows: {spot, at: moment, span: seconds the
// spot is on its way}, each with `per` threads.
export function tails(a,rows,{name='Tails',per=3,wide=.4,length=[.2,.45],loose=.3,...look}={}){
  return a.ribbons({name,count:rows.length*per,wide,extra:{loose:{value:loose}},...look,way:`
uniform float loose;
vec3 wayOf(float v){
  float s=past(life,seat.y);
  return spot(seat.x,seat.y+max(0.,s-v*trait.w)/cycle)+wander(v*2.+trait.x*7.-life*cycle*1.4,trait.x*70.)*wild*(.03+loose*v);
}
float powerOf(vec4 seat,vec4 trait,float v){float s=past(life,seat.y);return s>seat.z+.3?0.:smoothstep(0.,.06,s-v*trait.w)*smoothstep(seat.z+.3,seat.z,s);}
`,fill:i=>{const {spot,at,span}=rows[i%rows.length];return [[spot,at,span,i+1],[a.roll.next(),a.roll.next(),a.roll.next(),a.roll.range(...length)]]}})
}

// Pieces thrown out of one place on heavy arcs. rows: {foot, high, fly, at}.
// `glsl` gives pieceAt(k,t) for k from 0, the rest builds what they need.
const f=x=>x.toFixed(4)
export function thrown(rows,from=[0,.4,0]){
  const pick=(type,name,values)=>`${type} ${name}(float k){return ${values.map((v,i)=>`${i<values.length-1?`k<${i}.5?`:''}${v}`).join(':')};}\n`
  const glsl=pick('vec4','footOf',rows.map(({foot,high,fly})=>`vec4(${f(foot[0])},${f(foot[2])},${f(high)},${f(fly)})`))+pick('float','leaves',rows.map(r=>f(r.at)))+`
vec3 pieceAt(float k,float t){
  vec4 w=footOf(k);
  float u=clamp(past(t,leaves(k))/w.w,0.,1.);
  if(again>.5&&past(t,leaves(k))>cycle*.93)u=0.;
  return mix(vec3(${from.map(f).join()}),vec3(w.x,.05,w.y),u)+vec3(0.,w.z*4.*u*(1.-u),0.);
}
`
  return {glsl,
    lights:(a,first,{radius=.95,hit=1.7,power=1.4,rings=true}={})=>rows.flatMap(({fly,at},i)=>{const land=at+fly/a.uniforms.cycle.value,spot=first+i
      return [{kind:'bead',spot,at,span:fly+.04,radius,power},{kind:'flash',spot,at:land,span:.45,radius:hit},...(rings?[{kind:'ring',spot,at:land,span:.7,radius:hit*.95}]:[]),{kind:'glow',spot,at:land,span:1.6,radius:hit,power:1.3}]}),
    tails:(a,first,look)=>tails(a,rows.map(({at,fly},i)=>({spot:first+i,at,span:fly})),look),
    bursts:(a,first,count,span=.9)=>rows.map(({at,fly},i)=>({mode:'burst',spot:first+i,at:at+fly/a.uniforms.cycle.value,count:count/rows.length,span}))}
}
