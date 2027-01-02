import {bodies,block,copiesOf,merged,surface} from '../../../core/formKit/index.js'
import {gl} from '../kit.js'
import {inked} from '../evergreen/tree.js'
import {ASH,LAND,OPEN} from './timing.js'

// The box in metres round its foot. It falls into the snow, something knocks
// from within, light finds the seams, and it opens like a flower: the lid
// flies, the four walls fall outwards. Part 0 is the floor, 1 to 4 the walls,
// 5 the lid.
const FLIGHT=1.62,LIFT=5.4,DROP=6.5
export const chest=gl`
uniform vec4 lidWay; // direction x, direction z, metres, turns
uniform float yaw,falls;
uniform vec2 breeze;
float knock(float t,float at,float power){float d=t-at;return d<0.?0.:power*exp(-9.*d)*sin(min(3.14159*2.5,13.*d));}
float knocks(float t){return knock(t,.78,.45)+knock(t,1.06,.75)+knock(t,1.28,1.);}
// Height over the snow, and how flat it is pressed.
vec2 hopOf(float t){
  if(t<${LAND}){float q=t/${LAND};return vec2(2.6*(1.-q*q),-.13*q);}
  float b=t-${LAND},q=b/.32,s=t-${OPEN},held=smoothstep(1.32,${OPEN-.02},t);
  float up=(q<1.?.15*4.*q*(1.-q):0.)+max(0.,knocks(t))*.13*step(s,0.);
  float flat1=.24*exp(-7.5*b)*cos(15.*b)-knocks(t)*.10*step(s,0.)+(s<0.?.24*held:-.20*exp(-8.*s)*cos(17.*s));
  return vec2(up,flat1);
}
float delayOf(float k){return falls<.5?0.:falls<1.5?.075*k:.11*mod(k,2.);}
// How far a wall has fallen: thrown first, then it lies down and bounces.
float fallenOf(float k,float t){
  float s=t-${OPEN}-delayOf(k),q=s/.30;
  return s<=0.?0.:1.545*(q<1.?pow(q,1.35):1.-.13*abs(sin((s-.30)*10.5))*exp(-5.2*(s-.30)));
}
void lidded(inout vec3 p,inout vec3 n,float s){
  vec3 c=vec3(0.,.90,0.);
  if(s<=0.)return;
  float f=min(s,${FLIGHT}),late=s-${FLIGHT},a=lidWay.w*6.28318*(1.-pow(1.-f/${FLIGHT},1.25));
  vec3 way1=vec3(lidWay.x,0.,lidWay.y),axis=vec3(way1.z,0.,-way1.x);
  // Rodrigues: it tumbles about the axis square to its way.
  float k=cos(a),j=sin(a);
  vec3 q=p-c;
  q=q*k+cross(axis,q)*j+axis*dot(axis,q)*(1.-k);
  n=n*k+cross(axis,n)*j+axis*dot(axis,n)*(1.-k);
  float high=.90+${LIFT}*f-${DROP*.5}*f*f;
  high=max(.16,high)+(late>0.&&late<.36?.22*4.*(late/.36)*(1.-late/.36):0.);
  p=q+way1*lidWay.z*(f/${FLIGHT}+.10*smoothstep(0.,.4,late))+vec3(0.,high,0.);
}
void standing(inout vec3 p,inout vec3 n,float part1,float t){
  float s=t-${OPEN};
  if(part1>.5&&part1<4.5){
    float a=fallenOf(part1-1.,t),b=(part1-1.)*1.5708;
    vec3 c=vec3(0.,.03,.475);
    p-=c;p.yz=spun(a)*p.yz;n.yz=spun(a)*n.yz;p+=c;
    p.xz=spun(b)*p.xz;n.xz=spun(b)*n.xz;
  }
  vec2 hop=hopOf(t);
  float loose=part1>4.5?step(s,0.):1.,flat1=hop.y*loose,tilt=(.10*knocks(t)*sin(t*9.+pattern)+.010*sin(t*61.)*smoothstep(.7,1.45,t))*step(s,0.);
  tilt+=.22*(1.-smoothstep(${LAND-.12},${LAND},t));
  p*=vec3(1.+.45*flat1,1.-flat1,1.+.45*flat1);
  p.xy=spun(tilt)*p.xy;n.xy=spun(tilt)*n.xy;
  p.y+=hop.x*loose;
  if(part1>4.5)lidded(p,n,s);
  p.xz=spun(yaw)*p.xz;n.xz=spun(yaw)*n.xz;
}
// Light in the box: it wakes, bursts and goes on glowing.
float litOf(float t){
  float s=t-${OPEN},wake=pow(smoothstep(.55,${OPEN},t),2.);
  return s<0.?wake*(.8+.2*sin(t*29.)):.42+2.2*exp(-3.4*s)+.10*sin(t*3.1);
}
float goneOf(vec3 p,float t){return lattice(p*5.)*.55+.45*lattice(p*13.+7.)-mix(-.15,1.1,(t-${ASH})/1.25);}
`
const pose=chest+gl`
void pose(inout vec3 p,inout vec3 n){standing(p,n,part,now());p*=size;}
`
const paint=inked(chest)+gl`
uniform vec3 cloth,trim,silk;
uniform float motif;
float edgeOf(float d){float w=fwidth(d)*.8+.002;return smoothstep(w,-w,d);}
// What is printed on the paper, 0 to 1.
float printOf(vec2 f){
  if(motif<.5)return edgeOf(abs(fract((f.x+f.y)*3.2)-.5)-.13);
  if(motif<1.5){vec2 g=f*4.6;g.x+=.5*mod(floor(g.y),2.);return edgeOf(length(fract(g)-.5)-.17);}
  if(motif<2.5){
    vec2 g=f*3.4;g.x+=.5*mod(floor(g.y),2.);g=fract(g)-.5;
    float a=mod(atan(g.x,g.y),1.25664)-.62832;
    return edgeOf(length(g)*(cos(a)+.62*abs(sin(a))*1.6)-.21);
  }
  if(motif<3.5){
    // Snow crystals: six arms with two pairs of branches.
    vec2 g=f*2.7;g.x+=.5*mod(floor(g.y),2.);g=fract(g)-.5;
    float r=length(g),a=mod(atan(g.y,g.x)+.5236,1.0472)-.5236;vec2 q=vec2(cos(a),abs(sin(a)))*r;
    float arm=max(q.y-.022,q.x-.38),b1=max(abs(q.y-(q.x-.16)*1.1)-.024,q.y-.10),b2=max(abs(q.y-(q.x-.26)*1.1)-.022,q.y-.075);
    return edgeOf(min(arm,min(max(b1,.16-q.x),max(b2,.26-q.x))));
  }
  vec2 g=abs(fract(f*2.6+.5)-.5),h=abs(fract(f*2.6+.18)-.5);
  return .5*edgeOf(g.x-.12)+.5*edgeOf(g.y-.12)+.35*edgeOf(min(h.x,h.y)-.018);
}
vec4 paint(Hit h){
  float t=now(),s=t-${OPEN},lit=litOf(t),lid=step(4.5,h.part),floor1=step(h.part,.5);
  vec3 q=h.rest,p=h.pos/size;
  float left=goneOf(p,t);
  if(left<0.)discard;
  bool within=floor1>.5?q.y>.03:lid>.5?q.y<.805:q.z<.453;
  vec2 f=lid>.5?(q.y>.985?q.xz:abs(q.x)>abs(q.z)?vec2(q.z,q.y):vec2(q.x,q.y)):vec2(q.x,q.y-.41);
  float key=keyed(h.normal),low=.50+.50*smoothstep(-.02,.22,p.y),shine=pow(max(0.,dot(h.normal,normalize(KEY+h.view))),26.);
  vec3 warm=mix(body,glow,.45),col;
  if(within){
    // Gold leaf inside, stamped with stars, bright from the light above it.
    float stamp=printOf(f*1.7+.13),frame=smoothstep(.40,.46,max(abs(f.x),abs(f.y)));
    float near=lid>.5?.35*exp(-1.2*max(0.,s)):1.-.45*smoothstep(.0,.9,length(f-vec2(0.,-.4)));
    col=mix(vec3(.42,.25,.09),vec3(.95,.70,.33),.35+.45*stamp)*(.10+.55*key)+warm*(.16+.75*stamp+.35*shine)*lit*near+warm*.35*frame*lit*near;
  }else{
    float bands=lid>.5&&q.y>.985?min(abs(f.x),abs(f.y)):abs(f.x),satin=edgeOf(bands-.082),hem=satin*smoothstep(.052,.074,bands);
    vec3 dye=mix(cloth,trim,printOf(f)*.62),paper1=dye*(.13+.95*key);
    vec3 band=silk*(.16+.88*key)*(.86+.14*sin(bands*160.))+silk*.16*hem;
    col=mix(paper1,band,satin)*low+(.10+.42*satin)*shine*mix(glow,dye,.35);
    col*=1.-.34*(1.-lid)*smoothstep(.70,.80,q.y);
    col+=vec3(.03,.06,.12)*fresnel(h.normal,h.view,3.)+mix(dye,glow,.45)*.24*h.edge;
    // Light looks for a way out: first the seams, then veins in the paper.
    float seam=lid>.5?exp(-26.*max(0.,q.y-.80)):exp(-20.*max(0.,.79-q.y))+exp(-26.*max(0.,.485-abs(q.x)));
    float web=abs(strata(vec3(q*4.2+pattern))-.5),vein=smoothstep(.030,.004,web)*smoothstep(.95,${OPEN},t);
    float wake=s<0.?lit:.9*exp(-6.*s);
    col+=warm*(1.8*seam*wake+2.6*vein*wake*(1.-satin*.6)+.22*wake*wake);
  }
  // Snow of the ground throws a cold light back.
  col+=vec3(.020,.034,.062)*max(0.,-h.normal.y+.4)*low;
  return vec4(burnt(col*mix(.8,1.,force),left),1.);
}
`
// The bow rides on the lid. When the lid flies its loops come undone.
const tied=chest+gl`
vec3 surface(vec2 u){
  float t=now(),s=t-${OPEN},j=trait.w,own=trait.z,k=u.x*2.-1.,v=u.y,open1=exp(-2.8*max(0.,s));
  float a=seat.x+.10*sin(t*3.+own*9.)*wild,wave=.05*sin(t*2.7+own*20.+j)+.16*knocks(t)*step(s,0.);
  vec3 out1=vec3(cos(a),0.,sin(a)),side=vec3(-out1.z,0.,out1.x),p,n=vec3(0.,1.,0.);
  if(trait.y>.5){
    float l=seat.y*mix(1.,.72,1.-open1),b=3.14159*v,up=seat.z+wave;
    p=out1*l*sin(b)*(1.-.12*sin(b))+vec3(0.,1.,0.)*(l*(up*sin(b)+.42*sin(2.*b)*sin(b))+.015);
    p+=side*k*.088*(.26+.74*sin(b));
  }else{
    float l=seat.y,x=l*v,over=max(0.,x-.40);
    p=out1*(x-over*.80)+vec3(0.,1.,0.)*(.040*sin(v*10.)-over*.95+.012)+side*k*.075*(1.-.15*v)+out1*(wave+.05)*over*1.4;
    p+=side*wave*.8*v*v;
    if(v>.94)p-=out1*(1.-abs(k))*.05;
  }
  p.y+=1.0;
  standing(p,n,5.,t);
  return p*size;
}
`
const satin=inked(chest)+gl`
uniform vec3 silk;
vec4 paint(Hit h){
  float t=now(),s=t-${OPEN},k=h.uv.x*2.-1.;
  float left=goneOf(h.pos/size,t);
  if(left<0.)discard;
  float key=keyed(h.normal),shine=pow(max(0.,dot(h.normal,normalize(KEY+h.view))),14.),hem=smoothstep(.78,.90,abs(k)),low=.55+.45*sin(3.14159*h.uv.y);
  vec3 col=silk*(.14+.95*key)*low*(.90+.10*sin(k*34.))+mix(glow,silk,.35)*.55*shine+mix(silk,glow,.5)*.25*hem;
  col+=mix(body,glow,.4)*(.35*litOf(t)*step(s,0.)+1.3*exp(-3.*max(0.,s))*step(0.,s));
  return vec4(burnt(col,left),1.);
}
`
export function box(group,{base,H,detail,roll,colors,motif}){
  const own={...base,uniforms:{...base.uniforms,...colors,motif:{value:motif}}},bevel=detail.pick(.014,.014,0)
  const wall=()=>block({size:[.97,.78,.045],bevel}).translate(0,.42,.475)
  const geometry=merged([block({size:[.95,.05,.95],bevel}).translate(0,.025,0),wall(),wall(),wall(),wall(),block({size:[1.10,.22,1.10],bevel:bevel*1.5}).translate(0,.89,0)],(g,i,index)=>index)
  bodies(group,{name:'Gift',geometry,...own,pose:H+pose,paint:H+paint})
  const loops=[...Array.from({length:5},(_,i)=>[i*1.2566,.46,.40]),...Array.from({length:4},(_,i)=>[i*1.5708+.6,.34,1.05])],tails=[[.55,.95],[2.75,.88],[4.4,.92]]
  surface(group,{name:'Bow',columns:detail.pick(4,2,2),rows:detail.pick(24,14,8),...own,shape:H+tied,paint:H+satin,
    copies:copiesOf(loops.length+tails.length,i=>{const loop=loops[i],tail=tails[i-loops.length],own=roll.next()
      return loop?[[loop[0]+roll.range(-.1,.1),loop[1]*roll.range(.93,1.07),loop[2],0],[0,1,own,i]]:[[tail[0]+roll.range(-.2,.2),tail[1],0,0],[0,0,own,i]]})})
}
