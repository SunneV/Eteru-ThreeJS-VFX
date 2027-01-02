import {Vector3,Vector4} from 'three'
import {bodyFrame} from '../../armature.js'
import {frame} from '../../../../core/choreography/variation.js'
import {surface,copiesOf} from '../../../../core/formKit/parts.js'
import {surfaceY} from './motion.js'
import {light} from '../../cuticle.js'

const divisions=16
// The hinges follow the thorax instantly. Distal slices sample progressively
// older headings and carry the vertical impulse longer than the narrow stalk.
export function streamers(p,sample,uniforms){
  const nodes=Array.from({length:2*(divisions+1)},()=>new Vector4())
  const start=new Vector3(),q:Partial<Record<'plant'|'phase'|'yawRate'|'yaw'|'sway'|'power'|'pitch'|'tail'|'flex'|'leg'|'bank',number>>={},d=p.direction
  uniforms.uSpoons={value:nodes}
  return f=>{
    const length=3.82*p.span*p.size/divisions
    for(let i=0;i<2;i++){
      const side=i?1:-1,k=i*(divisions+1)
      start.set(-.128,.074,.083*side).applyMatrix3(uniforms.uAttitude.value).multiplyScalar(p.size)
      let x=f.x+d*start.x,y=f.y+start.y,z=f.z+start.z
      nodes[k].set(x*d,y,z,f.bank)
      for(let j=1;j<=divisions;j++){
        const s=(j-.5)/divisions,lag=s*(.088+.395*s)*p.curl*f.load
        sample(f.time-lag,q)
        const sweep=(.482+.156*q.plant+.06*p.layout)*(1.23-.63*s)
        const spread=side*(sweep+.041*Math.sin(q.phase*.32+s*4.38+side))
        const yawLoad=Math.tanh(.198*q.yawRate)
        const heading=q.yaw-spread+q.sway*.235-.128*s*yawLoad
        const rise=.037+.114*Math.sin(q.phase*.49+side*.41)*q.power-.76*q.pitch-.718*q.tail
        const gravity=-.143*s*s+.089*Math.sin(s*6.227)*q.plant
          +s*(.139*q.flex-.063*side*yawLoad+.084*q.leg)
        let up=Math.sin(rise+gravity)*length
        const floor=surfaceY(x,z,f)+.091
        if(x*x+z*z<3.36)up=Math.max(up,Math.min(.83*length,floor-y))
        const flat=Math.sqrt(length*length-up*up)
        x-=flat*Math.cos(heading);y+=up;z-=flat*Math.sin(heading)
        const cup=.209*s*s*q.power*Math.sin(q.phase*.493-.77*s+.171*side)
        const twist=side*(s*s*5.79*p.curl+.13+cup)+q.bank+.49*q.flex+.32*s*yawLoad
        nodes[k+j].set(x*d,y,z,twist)
      }
    }
    return nodes
  }
}

const foil=frame+bodyFrame+`
uniform float uChord;
uniform vec4 uSpoons[34];
vec3 surface(vec2 q){
  float s=clamp(q.x,0.,1.),t=s*16.;
  int i=min(15,int(t)),k=int(seat.x)*17+i;
  vec4 a=uSpoons[k],b=uSpoons[k+1];
  vec4 prev=uSpoons[k-min(i,1)],next=uSpoons[k+1+min(15-i,1)];
  float u=t-float(i);
  vec4 chord=b-a;
  vec4 start=.5*(b-prev)-chord,end=.5*(next-a)-chord;
  if(i==0)start=vec4(0.);
  if(i==15)end=vec4(0.);
  // A continuous tangent keeps the pigment and the grazing highlight
  // together while the final spoon rolls through an edge-on view.
  vec4 axis=mix(a,b,u)+u*(1.-u)*mix(start,-end,u);
  vec3 d=normalize(chord.xyz+(1.-2.*u)*mix(start.xyz,-end.xyz,u)-u*(1.-u)*(start.xyz+end.xyz));
  vec3 across=normalize(vec3(d.z,0.,-d.x))*uDirection;
  vec3 top=cross(d,across)*uDirection;
  float blade=bell((s-.762)*11.61)+.72*bell((s-.947)*19.4);
  float sweep=(.033+.127*blade+.017*bell((s-.337)*9.71))*uSize*uChord;
  float width=sweep*sqrt(max(.0,1.-pow(s,37.)));
  float v=2.*q.y-1.;
  float camber=(.136+.118*blade)*(1.-v*v)+.017*sin(v*21.+s*4.);
  vec2 section=spun(axis.w)*vec2(v,camber+.086*blade*v);
  return axis.xyz+width*(section.x*across+section.y*top);
}
`
const silk=light+`
vec4 paint(Hit h){
  float s=h.uv.x,v=h.uv.y;
  float serration=.007*sin(v*8.46+s*12.)+.006*lattice(vec3(s*144.,v*9.,uPattern));
  float fleck=lattice(vec3(s*221.,v*11.,uPattern+.789));
  float stripe=s+serration+.011*(fleck-.5);
  float band=smoothstep(.659,.672,stripe)-smoothstep(.828,.841,stripe);
  band+=smoothstep(.93,.938,stripe)-smoothstep(.985,.991,stripe);
  float edge=smoothstep(.339,.49,abs(v-.5));
  float rib=ink(v-.33-.052*sin(5.*s),.038)+.76*ink(v-.65,.029);
  float crossVein=ink(sin(s*149.+v*1.6+.62*fleck),.139);
  float line=ink(v-.494-.057*sin(13.*s),.022);
  float satin=sky(h.normal,h.view)+.56*fresnel(h.normal,h.view,2.);
  vec3 dark=umber()+vec3(.012,.006,.003);
  vec3 pale=mix(honey(),uGlow,smoothstep(.478,.774,s))*(.792+.221*fleck);
  float flare=smoothstep(.241,.986,abs(dot(h.normal,h.view)));
  pale=mix(pale,vec3(.864,.794,.621),.74*flare*smoothstep(.738,.861,s));
  vec3 c=mix(pale,dark,min(1.,band+.38*edge+.41*rib+.15*crossVein));
  c=lacquer(h,c,32.)+vec3(.042,.083,.177)*backlit(h.normal);
  c+=vec3(.146,.2,.29)*band*(.042+.71*satin)*(.813+.316*fleck);
  c+=vec3(.631,.506,.312)*gloss(h.normal,h.view,63.)*(.46+.47*flare);
  return vec4(c+uGlow*(.181*edge+.106*rib+.168*line),1.);
}
`

export function ribbons({group,uniforms,detail}){
  surface(group,{name:'Hindwings · twisted shafts and double pendants',uniforms,detail,
    shape:foil,paint:silk,copies:copiesOf(2,i=>[[i,0,0,0],[0,0,0,0]]),
    columns:detail.pick(112,72,48),rows:detail.pick(16,10,5)})
}
