import {BackSide,BoxGeometry,ClampToEdgeWrapping,DataTexture,DataUtils,HalfFloatType,LinearFilter,RGBAFormat,Vector4} from 'three'
import {bodies} from '../../../core/formKit/index.js'
import {gl} from '../kit.js'
import {embers,skin} from './yearSkin.js'
import {BLOW,GONE,heat,LIGHT,MIDDLE,rhythm,SWAP} from './yearTime.js'

// The figures themselves: a room of air in which every ray looks for the
// round strokes of the picture (yearFigures.js), gathers the tongues that
// stand on them, and ends on their skin of coal, gold and running fire.
const DEPTH=.62
const pose=gl`
uniform vec4 room;
void pose(inout vec3 p,inout vec3 n){p=${MIDDLE}+vec3(p.x*room.x,.5*(room.y+room.z)+p.y*.5*(room.z-room.y),p.z*${DEPTH});}
`
const drawings=rhythm+heat+gl`
uniform sampler2D drawing,before;
uniform vec4 room;
// Distance to the edge of a stroke, half its width, heat that rises here
// from below, heat that falls here from above. Before its moment a new figure
// is still the old one, which sags and runs down.
vec4 inkAt(vec2 p){
  float t=now();
  if(t<${GONE}&&isFresh(p.x)){
    float s=max(0.,t-${LIGHT+.12}),soft=lattice(vec3(p*vec2(3.1,1.3),7.)),side=lattice(vec3(p*1.7,2.+t));
    p+=vec2((side-.5)*.8,(.6+2.6*soft)*s)*s;
    return texture2D(before,vec2(p.x/room.x*.5+.5,(p.y-room.y)/(room.z-room.y)));
  }
  return texture2D(drawing,vec2(p.x/room.x*.5+.5,(p.y-room.y)/(room.z-room.y)));
}
float tubeAt(vec4 f,float z){return length(vec2(max(f.r+f.g,0.),z*.92))-f.g;}
`
const fire=drawings+skin+embers+gl`
vec4 paint(Hit h){
  float t=now(),after=t-${BLOW};
  if(after>3.95)discard;
  vec3 o=vEye-${MIDDLE},v=normalize(vPos-vEye),mid=vec3(0.,.5*(room.y+room.z),0.),big=vec3(room.x,.5*(room.z-room.y),${DEPTH});
  vec3 way=1./(abs(v)+1e-5)*(step(0.,v)*2.-1.),lo=(-big-o+mid)*way,hi=(big-o+mid)*way,first=min(lo,hi),second=max(lo,hi);
  float s=max(0.,max(first.x,max(first.y,first.z))),end=min(second.x,min(second.y,second.z));
  float grain=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
  float beat=beatOf(t),more=grown(t),still=after<0.?breath(t):exp(-4.*after),swell=.022*beat+.03*still*step(after,0.)+(after>0.?.03+.17*(1.-exp(-7.*after)):0.);
  float wind=.55*turn+.35*sin(t*.9+pattern);
  vec3 light=vec3(0.);
  float veil=1.;
  s+=.10*grain;
  // In front of the fire or behind it, the near plane first.
  if((t<${SWAP+.3}||after>0.)&&abs(v.z)>.02)for(int i=0;i<2;i++){
    float plane=(i<1?.10:-.10)*sign(o.z);
    vec4 glim=embers((o+v*(plane-o.z)/v.z).xy,t,after,float(i));
    light+=veil*glim.a*glim.rgb;
    veil*=1.-glim.a*.9;
  }
  bool burns=t>${LIGHT}&&after<.6;
  for(int i=0;i<STEPS;i++){
    if(!burns||s>end||veil<.04)break;
    vec3 p=o+v*s;
    vec4 f=inkAt(p.xy);
    bool old=t<${GONE}&&isFresh(p.x);
    float torn=1.3*(lattice(vec3(p.xy*2.3,pattern))-.5),since=old?t-${LIGHT}-.045*abs(p.x+torn):litFor(p.x,t)+.06*torn,on=smoothstep(0.,.10,since)*(old?smoothstep(${GONE},${GONE-.16},t)*smoothstep(room.y,room.y+.35,p.y):1.);
    // What is left of the body when it is eaten away, or blown to pieces.
    float spent=old?smoothstep(${LIGHT+.16},${GONE-.03},t):smoothstep(.02,.42,after),hold=spent<1.?1.:0.;
    float tube=tubeAt(f,p.z)-swell,ds=clamp(tube*.8,.045,.30);
    if(on>.01&&spent<1.&&tube<.14){
      tube+=.05*(lattice(p*vec3(7.,5.,7.)-vec3(0.,t*2.2,0.))-.62);
      if(spent>0.)hold=lattice(p*4.6+pattern)*.7+lattice(p*11.+pattern)*.3-spent*1.02;
    }
    if(on>.5&&hold>0.&&tube<.012){
      vec3 c=skin(p,f,v,t,beat,still,old?.5*spent:0.);
      c+=mix(body,glow,.5)*1.2*exp(-9.*max(0.,since));
      // Where it breaks its edge is white hot.
      if(spent>0.)c+=mix(body,glow,.45)*1.5*smoothstep(.16,.0,hold);
      light+=veil*c;
      veil=0.;
      break;
    }
    if(on>.01&&(f.b+f.a>.02||after>0.)){
      // Tongues stand on the upper edges and lean in the wind. They grow with
      // the night and leap with the beat.
      float up=-log(max(f.b,.004))*.42,lean=(wind*.42+.75*(lattice(vec3(p.x*1.2,p.y*1.3-t*2.1,pattern))-.5))*up,tall=1.+.55*more+.25*beat;
      float fuel=pow(max(0.,min(inkAt(p.xy-vec2(lean,0.)).b,f.b*1.4)),1./tall)*(1.-.45*still*step(after,0.))*smoothstep(0.,.3,room.z-p.y),z=p.z/(f.g+.10*up+.04);
      float n=strata(vec3(p.x*4.2-lean*3.,p.y*1.9-t*3.1,p.z*3.4+pattern));
      float lick=smoothstep(0.,.30,fuel*1.12+1.45*(n-.5)-.50-.28*z*z+.10*beat+.55*fuel*exp(-3.5*max(0.,since)))*(1.-smoothstep(0.,.3,after))*(old?(1.-spent)*(1.-spent):1.)*smoothstep(-.05,.02,f.r);
      // The last blow throws fire off the strokes in jets, away from the middle.
      float burst=0.,reach=0.;
      if(after>0.){
        vec2 out1=p.xy*vec2(.55,1.);float far=length(out1);out1/=far+.05;
        float jet=strata(vec3(out1*6.5,far*1.3-after*7.));
        reach=1.-max(0.,f.r)/(.05+.55*(1.-exp(-9.*after)));
        burst=smoothstep(0.,.35,reach*1.2+2.2*(jet-.5)-.30-2.2*after-.9*p.z*p.z);
      }
      // Under the lower edges the fire is thin and already falls.
      float drip=smoothstep(.12,.9,f.a)*exp(-z*z*.8)*(.4+1.2*lattice(vec3(p.x*22.,p.y*3.+t*7.,3.)))*(1.-smoothstep(0.,.2,after))*(1.-.8*still*step(after,0.));
      float d=(max(lick*2.6,burst*1.7)+drip*2.2)*on;
      if(d>.01){
        float cut=1.-exp(-d*ds*1.7),core=max(lick*fuel*fuel,burst*max(0.,reach)*(.9-1.6*after));
        light+=veil*cut*(mix(mix(deep*.55,mix(deep,body,.35)*.85,smoothstep(.04,.40,core)),mix(body,glow,.12),smoothstep(.35,1.,core+.35*(n-.5)))+body*.55*drip);
        veil*=1.-cut*.6;
        ds=min(ds,.075);
      }
    }
    s+=ds;
  }
  float cover=1.-veil,seen=max(cover,min(1.,max(light.r,max(light.g,light.b))));
  if(seen<.004)discard;
  return vec4(light/seen*force,seen);
}
`
// Half floats hold metres and heat alike, and every card can blend them.
function pictureOf(cells,nx,ny){
  const data=new Uint16Array(cells.length)
  for(let i=0;i<cells.length;i++)data[i]=DataUtils.toHalfFloat(cells[i])
  const map=new DataTexture(data,nx,ny,RGBAFormat,HalfFloatType)
  map.magFilter=map.minFilter=LinearFilter
  map.wrapS=map.wrapT=ClampToEdgeWrapping
  map.needsUpdate=true
  return map
}
export function figures(w,drawn){
  const {group,uniforms,detail,H}=w,{cells,nx,ny,old,half,low,high}=drawn,now=pictureOf(cells,nx,ny)
  const mesh=bodies(group,{name:'Figures',geometry:new BoxGeometry(2,2,2),detail,side:BackSide,transparent:true,order:5,
    uniforms:{...uniforms,drawing:{value:now},before:{value:old.cells?pictureOf(old.cells,nx,ny):now},room:{value:new Vector4(half,low,high,0)}},pose:H+pose,paint:H+fire})
  mesh.material.defines.STEPS=detail.pick(38,26,15)
  return mesh
}
