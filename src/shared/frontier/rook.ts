import {pushStripQuad} from '../../core/geometry/ribbon.js'
import {scoreBatch,set3,set4} from '../scoreGeometry.js'
import {bodyAt,wingAt,wingCarry,wingFlight} from '../wings/index.js'

// Rook Wings: two dark veils on one body. It rises from the battlefield, hangs in
// the air for a beat, then lets itself fall on the mark with its wings behind it
// and both come down with the blow. The score only says when that happens.
const {sin,cos,min,max,hypot,atan2,PI,round}=Math
const from=5,mark=60,falls=43,hang=1.62,reach=3.5
const held=x=>min(1,max(0,x)),ease=(a,b,x)=>{const u=held((x-a)/(b-a));return u*u*(3-2*u)}
// Height of the shoulders at a percentage of the take.
export const rookHeight=at=>.12+hang*ease(from,from+25,at)+.34*ease(falls-9,falls,at)*(1-ease(mark-3,mark,at))-(hang-.32)*held((at-falls)/(mark-falls))**2.2

export function rookWings(r,{lod,quality,random}){
  const percent=r.duration/100,seconds=(98-from)*percent,second=at=>(at-from)*percent
  const flight=wingFlight({seed:r.seed??r.id??1,seconds,opens:.02,hits:[second(mark)],leaves:second(mark)+.24,size:4,lead:1.02,trail:-.55,fold:-1.2,swing:.86,loose:.55,high:1.5,low:-.42})
  const layout={position:3,coord:3,launch:4,event:4,plume:4},ribbon=scoreBatch(layout),N=[26,18,12,7][lod]
  const feathers=[]
  // A point of the resting wing, the shoulders lie at 0.
  const at=(f,s,off=0)=>{
    const l=s*f.long,up=f.bow*sin(PI*s)+off
    return [f.side*(.15+cos(f.angle)*l-sin(f.angle)*up),sin(f.angle)*l+cos(f.angle)*up,.2*s+f.back]
  }
  function strand(f,width,role,off=0){
    const salt=random()
    let a=at(f,0,0),p=a
    for(let i=0;i<=N;i++){
      const u=i/N,q=i<N?at(f,(i+1)/N,off*sin(PI*(i+1)/N)):p,k=ribbon.reserve(2)
      for(const side of [0,1]){
        set3(ribbon.data.position,k+side,...p as [number,number,number]);set3(ribbon.data.coord,k+side,u,side?1:-1,salt)
        set4(ribbon.data.launch,k+side,q[0]-a[0],q[1]-a[1],q[2]-a[2],role);set4(ribbon.data.event,k+side,f.born,24,width,1)
        set4(ribbon.data.plume,k+side,f.side,f.v,u,f.back)
      }
      if(i<N)pushStripQuad(ribbon.index,k)
      a=p;p=q
    }
  }
  // Where a feather is in the world at a percentage of the take.
  function there(f,s,when){
    const t=second(when),[turn,sweep,stretch]=wingAt(flight,f.side,s,f.v,t-.06*f.v),[height,,,tilt]=bodyAt(flight,t)
    const [x,y,z]=at(f,s),X=x-f.side*.15,a=f.side*turn,l=1+stretch
    const u=l*(X*cos(a)-y*sin(a)),v=l*(X*sin(a)+y*cos(a))
    return [f.side*.15+u-tilt*v,max(.05,rookHeight(when)+v+tilt*u+height*reach),z+sweep*hypot(X,y)]
  }

  let arcs=0,path
  // The score asks for its arcs one by one: seven feathers a side, then the way
  // each wing takes down to the mark.
  function arc(time,start,to){
    arcs++
    const side=start[0]<0?-1:1
    if(time<30){
      const j=round(time-6),x=Math.abs(to[0])-.15,y=to[1]-hang-.1
      feathers.push({side,v:0,angle:atan2(y,x),long:hypot(x,y),bow:.46-.05*j,born:from+.6*j,back:.03*j})
      if(j===6)for(let k=0;k<4;k++)feathers.push({side,v:0,angle:.2-.25*k,long:3-.42*k,bow:.2-.08*k,born:from+4+.6*k,back:.22+.03*k})
      random()
      return
    }
    const wing=feathers.filter(f=>f.side===side)
    // The air that the tips cut on the way down, gone soon after them.
    for(const [f,s,width] of [[wing[1],1,.085],[wing[5],.96,.05]])path(falls+5,mark-falls-5,width,u=>there(f,s,falls+5+(mark-falls-5)*u),{kind:1,persist:9,div:40})
  }
  function finish(puff){
    for(const f of feathers){
      f.v=held((1.02-f.angle)/1.57)
      strand(f,.33,6)
      strand(f,.15,0)
      if(lod<2)for(const off of [-.09,.09])strand(f,.028,7,off)
    }
    // Ash that the strokes shake out of the veils keeps the speed it had there.
    for(const [land,,power] of flight.plan.strokes)for(let i=0;i<34*quality*power;i++){
      const f=feathers[Math.floor(random()*feathers.length)],s=.3+.7*random(),when=from+(land-.06+.16*random())/percent
      if(when>mark+6||when<from+6)continue
      const now=there(f,s,when),was=there(f,s,when-1),speed=now.map((x,k)=>(x-was[k])/percent*.5)
      puff(when,now,speed.map(x=>x+.9*(random()-.5)),i%4?.012+.022*random():.16+.3*random(),i%4?0:1,16+20*random())
    }
  }
  const uniforms={...flight.uniforms,shoulders:{value:0},since:{value:from},percent:{value:percent},struck:{value:second(mark)}}
  return {ribbon,uniforms,finish,
    // The tools of the score with its arcs taken over. `path` draws what stays.
    tools(tools,draw){path=draw;return {...tools,arc}},
    update(at){uniforms.shoulders.value=rookHeight(at)}}
}

// The ribbon shader of the pack on a flight. `age` runs with the growth of a
// feather, stands while the wings beat, is young again under a stroke and burns
// out from the shoulders to the tips after the blow.
export const rookLines=([vertex,fragment]:readonly string[],fine)=>[vertex
  .replace('age=(phase-event.x-event.y*coord.x)/event.w;',`
    float t=(phase-since)*percent,s0=plume.z,late=t-.06*plume.y-.05*step(5.5,launch.w)*s0;
    vec3 root=vec3(plume.x*.15,0.,0.);
    vec3 next=wingCarry(p+launch.xyz,root,plume.x,${reach.toFixed(1)},min(1.,s0+.02),plume.y,late);
    p=wingCarry(p,root,plume.x,${reach.toFixed(1)},s0,plume.y,late);
    vec3 along=next-p;
    p.y=max(.05,p.y+shoulders);
    float born=(phase-event.x-event.y*coord.x)/event.y,beat=min(1.,wingFlush(s0,late));
    age=born<0.?born:min(born,.4-.3*beat);
    age=mix(age,1.01,smoothstep(.0,.62,t-struck-.1-.3*s0));`)
  .replace('float w=event.z*coord.y*(1.-.43*f);','float w=event.z*coord.y*(.5+.62*sin(3.1416*pow(s0,.8)))*(1.+.35*beat);')
  .replace('mat3(modelViewMatrix)*launch.xyz','mat3(modelViewMatrix)*along'),fragment,
  `attribute vec4 plume;uniform float shoulders,since,percent,struck;${wingCarry('wing',fine)}`]
