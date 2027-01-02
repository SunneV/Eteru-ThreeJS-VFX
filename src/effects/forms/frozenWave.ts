import {bodies,breaker,clockOf,copiesOf,crystal,detailOf,dice,FROST,gainOf,iceSkin,mark,motes,onRing,paletteOf,strikes,waterTone} from '../../core/formKit/index.js'
import {buildGeometry} from '../../core/geometry/index.js'
import {contacts} from '../../engine/events/index.js'
import {NormalBlending} from 'three'

// A wave draws the water off the soil, stands up and curls. In the moment it
// would fall, frost shoots through it: the wall stands still as a sculpture
// with icicles on its lip. Then it cracks and comes down in slabs.
export function plan(seed){
  const roll=dice(seed)
  return {roll,layout:roll.int(0,2),order:roll.int(0,2),count:roll.int(3,7),direction:roll.sign(),pattern:roll.range(0,50),path:roll.range(.7,1.35),size:roll.range(.92,1.08),debris:roll.int(60,110)}
}
// Bow of the crest and how unequal it breaks.
const SEAS=[[.25,.5],[-.5,.9],[.55,.25]]
const LONG=5.6
const sea=breaker+`
uniform float hit,set1,side,size,pattern,wild,lobes,bow,uneven,first,seconds,lets;
const float TURN=6.28318531,LONG=${LONG};
vec3 ahead(){return normalize(vec3(side*.80,0.,.60));}
vec3 along(){vec3 d=ahead();return vec3(-d.z,0.,d.x);}
float edgeOf(float s){return pow(smoothstep(LONG*.52,1.0,abs(s)),.7);}
float crestAt(float s){return sin(s*lobes*.62+pattern)*.5+(lattice(vec3(s*.8,pattern,0.))-.5)*1.4;}
// The clock of the water: it slows down and stops while it freezes.
float flowAt(float t){float k=clamp((t-hit+.05)/.13,0.,1.);return min(t,hit-.05)+.13*(k-.5*k*k)*step(hit-.05,t);}
// When the frost reaches a place: from the lip, from one end or from the foot.
float frostAt(vec2 u){
  float s=u.x*LONG-LONG*.5,way1=first<.5?abs(u.y-.56)*1.9:first<1.5?u.x:min(u.y,1.-u.y)*1.9;
  return hit-.035+(set1-hit)*clamp(way1+.35*(lattice(vec3(s*1.6,u.y*5.,pattern))-.5),0.,1.15);
}
float iceAt(vec2 u,float t){return smoothstep(-.012,.012,t-frostAt(u));}
vec3 waveAt(vec2 u,float t){
  float s=(u.x-.5)*LONG,f=flowAt(t),lead=crestAt(s)*uneven*.045;
  float rise=smoothstep(.05,hit*.86,f),curl=.47*smoothstep(hit*.50,hit+.055,f+lead);
  float high=(.10+2.62*rise*(1.-.12*crestAt(s)))*edgeOf(s)*size;
  vec2 q=breakerAt(u.y,curl);
  float chop=strata(vec3(s*1.5,u.y*3.-f*7.,pattern))-.5,lip=smoothstep(.43,.555,u.y)*smoothstep(.70,.575,u.y);
  // The lip is torn into claws.
  float claw=1.-abs(2.*lattice(vec3(s*2.7+.6*lattice(vec3(s*5.,f*4.,pattern)),pattern,f*3.))-1.);
  q+=vec2(.10,.09)*chop+lip*curl*vec2(.62,-.34)*(claw*claw*claw-.10)*wild;
  float go=-2.35+1.75*pow(clamp(f/hit,0.,1.3),1.4)+bow*(1.-s*s*.09);
  vec3 p=ahead()*(go+q.x*(.75+.55*high))+along()*s;p.y=max(0.,q.y)*high+.015;
  return p;
}
// Seconds since a slab at u has let go: the lip first, the feet last.
float looseAt(vec2 u,float id,float t){return (t-lets-.05*abs(u.y-.56)*2.-.035*id)*seconds;}
vec3 thrown(vec3 c,float k,float id,out float turned){
  vec3 d=ahead();vec3 v=d*(.5+.9*id)+along()*(id-.5)*1.2+vec3(0.,.3+.8*fract(id*7.),0.);
  float g=9.,down=(v.y+sqrt(v.y*v.y+2.*g*max(0.,c.y-.06)))/g,f=min(k,down),after=max(0.,k-down);
  vec3 p=v*vec3(f,0.,f)+vec3(0.,v.y*f-.5*g*f*f,0.)+v*vec3(1.,0.,1.)*(1.-exp(-4.*after))*.10;
  p.y+=.30*max(0.,sin(3.1416*min(1.,after/.24)))*(.3+.6*fract(id*3.));
  turned=(2.+4.*fract(id*11.))*(f+.10*(1.-exp(-5.*after)))*(id<.5?-1.:1.);return p;
}
`
// The wall is made of slabs: position holds the place on the wave (u, v),
// rim the middle of its slab and an id.
const pose='uniform float life;\n'+sea+`
varying vec3 slab;
void pose(inout vec3 p,inout vec3 n){
  vec2 u=p.xy,e=vec2(u.x>.98?-.012:.012,u.y>.98?-.012:.012);
  vec3 a=waveAt(u,life),dx=(waveAt(u+vec2(e.x,0.),life)-a)*sign(e.x),dy=(waveAt(u+vec2(0.,e.y),life)-a)*sign(e.y);
  n=normalize(cross(dx,dy)+vec3(0.,1e-6,0.));a-=n*part*.13*smoothstep(.0,.5,a.y);p=a;slab=vec3(u,part);
  float k=looseAt(rim.xy,rim.z,life);
  if(k>0.){
    float t;vec3 c=waveAt(rim.xy,life),go=thrown(c,k,rim.z,t);mat2 m=spun(t),y=spun(t*.7);
    p=(p-c)*.96;p.xy=m*p.xy;n.xy=m*n.xy;p.yz=y*p.yz;n.yz=y*n.yz;
    p*=1.-smoothstep(.90,1.,life+.04*rim.z);p+=c+go;p.y=max(p.y,.015);
  }
}
`
const paint='uniform float life;\n'+iceSkin+waterTone+sea+`
varying vec3 slab;
vec4 paint(Hit h){
  vec2 u=slab.xy;float s=(u.x-.5)*LONG,v=u.y,f=flowAt(life),frost=life-frostAt(u),ice=smoothstep(-.012,.012,frost);
  if(edgeOf(s)*smoothstep(.02,.10,life)<.06)discard;
  // Streaks run up the face and over the lip, foam boils on it. When the
  // water stops they stand still as ribs and rime.
  float drift=v*2.4+f*5.2,curl=smoothstep(hit*.5,hit,f),lip=smoothstep(.36,.52,v)*smoothstep(.74,.58,v),foot=smoothstep(.8,1.,v)+smoothstep(.12,0.,v);
  vec3 q=vec3(s*3.1,drift*1.1,pattern),z=vec3(s*5.5,v*10.-f*11.,pattern);
  float n=strata(q+.8*lattice(q*.7)),heap=strata(z),rib=lattice(vec3(s*11.+2.*n,drift*1.3,pattern));
  float wide=1.-abs(2.*lattice(vec3(s*4.6+1.5*n,drift*2.6,pattern+3.))-1.),fine=1.-abs(2.*lattice(vec3(s*13.+3.*n,drift*6.5,pattern+7.))-1.);
  float lace=max(wide*wide*wide,fine*fine*fine*.8),froth=1.-abs(2.*lattice(z*vec3(4.5,5.5,1.)+heap*3.)-1.),bubble=clamp(.08+.8*froth*froth*froth+2.2*(heap-.5),0.,1.);
  float foam=clamp(smoothstep(.55,.92,lace*.75+1.1*(heap-.5)+.62*lip*curl+.45*foot*smoothstep(.2,.45,f)),0.,1.);
  vec3 bump=vec3(rib,lattice(z*2.1),lattice(q*2.3))-.5,facet=cross(dFdx(h.pos),dFdy(h.pos)),col=vec3(0.);
  float glass=smoothstep(.28,.5,v)*smoothstep(.95,.6,v);
  if(ice<1.){
    vec3 m=normalize(h.normal+bump*vec3(.55,.45,.55));
    col=waterOf(m,h.view,.7*glass*(.45+.55*curl),0.,0.)*mix(.34,.52,rib);
    col=mix(col,mix(deep,mix(body,glow,.7),.35+.65*bubble)*(.04+.60*keyed(h.normal))*(.16+.95*bubble),foam*smoothstep(.05,.40,bubble+.4*foam));
  }
  if(ice>0.){
    vec3 flat1=facet/max(length(facet),1e-9);flat1*=dot(flat1,h.view)<0.?-1.:1.;
    Hit g=h;g.normal=normalize(h.normal+.7*flat1+vec3(1.5,1.,1.2)*bump);g.edge=0.;
    vec3 hard=iceSkin(g,vec3(s*.42,v*1.3,n*.4),pattern*.1)*mix(.42,.66,rib);
    // Light comes through where the wall is thin.
    hard+=mix(deep,body,.6)*glass*(.03+.20*lace);
    float rime=clamp(foam*.75+smoothstep(.62,.95,h.normal.y*.55+1.2*(heap-.35)),0.,1.);
    hard=mix(hard,mix(body,glow,.68)*(.04+.46*keyed(normalize(h.normal+.5*flat1)))*(.24+.95*bubble),rime*.85);
    // The broken edge of a slab is clear and dark.
    if(slab.z>0.)hard=iceSkin(h,h.pos*1.7,pattern)*.7+mix(deep,body,.5)*.05;
    // Cracks before it lets go.
    vec2 c=plates(vec3(s*1.6,v*7.,pattern));float crack=smoothstep(.05,.0,c.y-c.x)*smoothstep(lets-.12,lets,life+.05*(n-.5));
    hard+=mix(body,glow,.7)*crack*.45;
    col=mix(col,hard,ice);
  }
  // The front of the frost burns white.
  return vec4(col+mix(body,glow,.7)*exp(-4000.*frost*frost)*(.05+.6*lace),1.);
}
`
// Icicles under the lip. seat: place along, height on the lip, id.
const icicles='uniform float life;\n'+sea+`
void pose(inout vec3 p,inout vec3 n){
  vec2 u=seat.xy;float id=seat.z,since=life-frostAt(u),grow=smoothstep(.02+.02*id,.15+.05*id,since),k=looseAt(u,id,life),up=edgeOf((u.x-.5)*LONG);
  if(grow<=0.||up<.35||k>.9){p=vec3(0.,-9.,0.);return;}
  vec3 at=waveAt(u,life);float l=min(trait.x*up,max(.05,at.y-.12));
  p*=vec3(trait.y,l*grow,trait.y);p.y=-p.y;p.z=-p.z;n.yz=-n.yz;
  mat2 m=spun((id-.5)*.18);p.xy=m*p.xy;p+=at+vec3(0.,.05,0.);
  if(k>0.)p.y=max(p.y-4.6*k*k,-.4);
}
`
const iciclePaint=iceSkin+`
vec4 paint(Hit h){if(h.pos.y<0.)discard;return vec4(iceSkin(h,h.rest*vec3(1.2,.6,1.2)+h.seat.z*9.,h.seat.z*20.)*1.15+body*.05,1.);}
`
const ground='uniform float life;\n'+sea+`
uniform vec3 deep,body,glow;
vec4 mark(vec2 p,float r,float a){
  vec3 d=ahead(),l=along(),at=vec3(p.x,0.,p.y);float x=dot(at,d),s=dot(at,l),n=strata(vec3(p*1.6,pattern)),f=flowAt(life);
  float go=-2.35+1.75*pow(clamp(f/hit,0.,1.3),1.4)+bow*(1.-s*s*.09),edge1=edgeOf(s*.95),wet=smoothstep(.02,.1,life)*edge1;
  // Water is pulled to the wave, then the pool freezes over with ferns.
  float pool=smoothstep(-2.9,-1.7,x-go+.5*(n-.5))*smoothstep(2.1,1.1,x-go+.9*(n-.5))*wet,frost=life-hit-.02-.05*length(vec2(x-go,s*.7));
  float ice=smoothstep(0.,.03,frost),line=1.-abs(2.*lattice(vec3(s*3.4+n*2.,x*1.2-f*9.,pattern))-1.);
  vec2 q=vec2(x-go,s);float b=atan(q.y,q.x),fern=lattice(vec3(cos(b)*9.,sin(b)*9.,length(q)*1.7+pattern))*.6+.4*lattice(vec3(p*13.,pattern));
  vec3 water=mix(vec3(.003,.008,.016),mix(deep,body,.3)*.30,n)+mix(body,glow,.6)*.30*smoothstep(.86,.99,line);
  float reach=1.9+1.5*smoothstep(0.,.22,frost),rime=smoothstep(reach,reach*.45,length(q*vec2(1.,.62))+.8*(fern-.5))*smoothstep(0.,.02,frost)*(1.-smoothstep(.88,1.,life+.1*(n-.5)));
  vec3 cold=mix(mix(deep,body,.4)*.18,mix(body,glow,.7)*.42,smoothstep(.32,.70,fern));
  vec2 c=plates(vec3(p*1.7,pattern));cold+=mix(body,glow,.6)*.22*smoothstep(.04,.0,c.y-c.x);
  // The blow of the frost runs out over the soil when the wall is set.
  float k=(life-set1)*seconds,wave=k>0.?exp(-pow((length(q*vec2(1.,.62))-.6-3.4*k)*3.2,2.))*exp(-2.4*k):0.;
  float w=max(pool*(1.-ice)*.93,rime*(.35+.55*fern));
  return vec4(mix(water,cold,ice)+mix(body,glow,.6)*wave*.45,clamp(max(w,wave*.8),0.,.94)*smoothstep(4.7,3.8,r)*(1.-smoothstep(.93,1.,life)));
}
`
const mote=sea+`
vec4 mote(float t){
  float id=trait.x,s=(seat.x-.5)*LONG;vec3 d=ahead(),l=along();
  if(edgeOf(s)<.3)return vec4(0.);
  if(seat.w<.5){
    // Spray off the lip: it flies, and what is still in the air stops there.
    float born=hit*(.45+.5*seat.z),f=flowAt(t),k=(f-born)*seconds,gone1=looseAt(vec2(seat.x,.56),id,t);
    if(k<=0.||k>.62)return vec4(0.);
    vec3 p=waveAt(vec2(seat.x,.52+.08*id),born)+d*(1.2+1.6*trait.y)*k+l*(fract(id*13.)-.5)*1.6*k+vec3(0.,(1.0+1.6*fract(id*17.))*k-4.*k*k,0.);
    p.y-=max(0.,gone1)*max(0.,gone1)*4.6;if(p.y<0.)return vec4(0.);
    return vec4(p,trait.z*(1.+.6*smoothstep(hit,set1,t)));
  }
  if(seat.w<1.5){
    // Rime blown off when the wall has set.
    float k=(t-set1-.015*id)*seconds/.9;if(k<=0.||k>=1.)return vec4(0.);
    vec3 p=waveAt(vec2(seat.x,seat.y),set1)+(d*(.5+id)+l*(fract(id*7.)-.5)+vec3(0.,.5*trait.y,0.))*(1.-exp(-2.6*k))+wander(k+id,id*31.)*.15*wild*k-vec3(0.,.9*k*k,0.);
    return vec4(p,trait.z*.8*smoothstep(0.,.1,k)*(1.-k*k));
  }
  // Chips where the slabs come down.
  float a=trait.y*TURN,k=((t-lets)*seconds-.34-.35*id)/.6;if(k<=0.||k>=1.)return vec4(0.);
  vec3 p=waveAt(vec2(seat.x,.75+.2*seat.y),set1)*vec3(1.,0.,1.)+(vec3(cos(a),0.,sin(a))*.8+d*.6)*k*(.4+id)+vec3(0.,(2.6*fract(id*5.)+.6)*k*(1.-k),0.);
  return vec4(p,trait.z*1.3*(1.-k*k));
}
`
const speck=`
uniform vec3 deep,body,glow;
vec4 speck(vec2 f,float speed){
  float g=vTrait.x*20.;f=mat2(cos(g),sin(g),-sin(g),cos(g))*f;float r=length(f);
  if(vSeat.w>1.5){float e=max(abs(f.x)*1.6+.3*f.y,abs(f.y));if(e>.9)discard;return vec4(mix(mix(deep,body,.5)*.6,mix(body,glow,.7),step(.1*f.y,f.x)),1.);}
  if(r>1.)discard;
  return vec4(mix(body,glow,.65)*(.35+.5*smoothstep(-.6,.7,f.y)),smoothstep(1.,.5,r)*.95);
}
`

// A grid of triangles that knows which slab each belongs to. Where two slabs
// meet, each gets a strip that goes into the wall (part 1), so it is as thick
// as ice when it comes off.
function wall(roll,columns,rows,slabs){
  const hearts=Array.from({length:slabs},()=>[roll.range(.04,.96),roll.range(.03,.97),roll.range(.02,.98)]),position=[],rim=[],normal=[],part=[],sides=new Map()
  for(let i=0;i<columns;i++)for(let j=0;j<rows;j++){
    const at=(a,b)=>[(i+a)/columns,(j+b)/rows,0],turn=(i+j)%2
    for(const t of turn?[[[0,0],[1,0],[1,1]],[[0,0],[1,1],[0,1]]]:[[[0,0],[1,0],[0,1]],[[1,0],[1,1],[0,1]]]){
      const c=t.map(q=>at(...q as Parameters<typeof at>)),u=(c[0][0]+c[1][0]+c[2][0])/3,v=(c[0][1]+c[1][1]+c[2][1])/3
      let best=hearts[0],near=9
      for(const h of hearts){const d=((h[0]-u)*LONG)**2+((h[1]-v)*4.6)**2;if(d<near){near=d;best=h}}
      for(const q of c){position.push(...q);normal.push(0,0,1);rim.push(...best);part.push(0)}
      for(let k=0;k<3;k++){
        const a=c[k],b=c[(k+1)%3],key=[a,b].map(q=>Math.round(q[0]*columns)*1000+Math.round(q[1]*rows)).sort((x,y)=>x-y).join()
        const other=sides.get(key)
        if(!other)sides.set(key,{a,b,best})
        else if(other.best!==best)for(const [a1,b1,heart] of [[a,b,best],[other.a,other.b,other.best]])
          for(const [q,deep] of [[a1,0],[a1,1],[b1,1],[a1,0],[b1,1],[b1,0]]){position.push(...q);normal.push(0,0,1);rim.push(...heart);part.push(deep)}
      }
    }
  }
  return buildGeometry({position:[position,3],normal:[normal,3],rim:[rim,3],part:[part,1]})
}

export default function frozenWave(group,recipe){
  const {roll,layout,order,count,direction,pattern,path,size,debris}=plan(recipe.seed),detail=detailOf(recipe),clock=clockOf(recipe),events=contacts(recipe)
  const uniforms={...paletteOf(recipe),...clock.uniforms,hit:{value:events[0]?.at??.49},set1:{value:events[1]?.at??.68},lets:{value:.835},side:{value:direction},size:{value:size},pattern:{value:pattern},wild:{value:path*(recipe.turbulence??1)},lobes:{value:count},bow:{value:SEAS[layout][0]},uneven:{value:SEAS[layout][1]},first:{value:order},seconds:{value:recipe.duration??3.6}}
  mark(group,{name:'Pool and rime',radius:4.8,uniforms,detail,paint:ground})
  bodies(group,{name:'Wave',geometry:wall(roll,detail.pick(112,66,34),detail.pick(40,28,15),detail.pick(64,46,26)),uniforms,detail,pose,paint,side:2})
  bodies(group,{name:'Icicles',geometry:crystal(roll,{sides:detail.pick(6,5,4),radius:.5,shoulder:.10}),uniforms,detail,pose:icicles,paint:iciclePaint,side:2,copies:copiesOf(detail.pick(74,48,24),(i,all)=>[[(i+roll.range(.1,.9))/all,roll.range(.53,.70),roll.next(),0],[roll.range(.16,.42)*(1+1.4*roll.next()**4),roll.range(.05,.10),0,0]])})
  motes(group,{name:'Spray and rime',detail,uniforms,mote,speck,stretch:.7,blending:NormalBlending,copies:copiesOf(detail.copies(debris*5,90),i=>[[roll.next(),roll.next(),roll.next(),i%5<2?0:i%5<4?1:2],[roll.next(),roll.next(),roll.range(.012,.034),0]])})
  // Water rushes in from the sides, the wave rises on it, freezes with a
  // flash that runs up its back, and goes to pieces.
  const cycle=recipe.duration,rise=uniforms.hit.value,set=uniforms.set1.value,lets=.835,a=gainOf(group,recipe,{size,path,direction,pattern},{spots:[[0,1.7,0],[0,.04,0],[direction*2,2.6,0],...[0,1,2,3,4].map(i=>onRing(i*1.2566+pattern,2.6,.05))],style:FROST})
  strikes(a,[{at:rise,radius:5.4},{at:set,spot:2,radius:6,power:1.2},{at:lets,radius:7,power:1.2}],{gather:.7,bells:[[1.45,4,.4],[.8,3.8,1.4]],span:.9,shell:.6})
  a.ribbons({name:'Rush of water',spot:1,at:[rise*.55,rise*.8,rise],span:1.1,count:24,wide:.5,wire:.5,coil:[5.4,.5,.04,0]})
  a.crown({spot:[3,4,5,6,7],at:[.1,.17,.24,.31,.38].map(v=>v*rise*2),span:.9,bells:[[.9,2,1.2]]})
  a.puffs({spot:1,at:[set,set+.03,lets,lets+.02],span:1.8,count:30,push:[4,1,1.3],shade:a.uniforms.deep,lit:a.uniforms.glow,dense:.4})
  a.rime([{spot:1,at:set,span:(1-set)*cycle*1.02,radius:5.6,grow:.6}])
  a.sparks([{mode:'gather',at:rise,count:70,span:1},{mode:'burst',spot:2,at:set,count:150,span:1.4},{mode:'burst',at:lets,count:240,span:1.5}],{throwOf:[11,1,8,.22],pullOf:[4.2,.5,.3,0],stretch:7,grain:[.016,.065]})
  return a.with(clock.tick)
}
