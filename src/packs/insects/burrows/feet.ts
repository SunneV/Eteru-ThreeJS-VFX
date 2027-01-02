import {buildGeometry} from '../../../core/geometry/attributes.js'
import {model} from '../model.js'
import {light} from '../cuticle.js'

// Longitudinal coordinates run from 0 to 1 along each solved link.
// A double claw brackets the pad and a comb faces the opposing leg.
function comb(d,r,arch){
  const count=d.pick(59,28,8),position=[],normal=[]
  for(let i=0;i<count;i++){
    const a=2.399*i,x=Math.cos(a),z=Math.sin(a),q=.146+.719*i/count,bow=Math.sin(q*Math.PI)
    const length=r*(1.56+.378*Math.cos(21.33*i))
    const b=r*x*.54+arch*bow,c=r*z*.54
    position.push(b-.006*z,q,c+.006*x,b+.006*z,q,c-.006*x,x*length+arch*bow,q+.11,z*length)
    for(let k=0;k<3;k++)normal.push(x,.07,z)
  }
  return buildGeometry({position:[position,3],normal:[normal,3]})
}

function link(m,d,i,r,arch){
  const profile=q=>r*(.497+.482*Math.sin(2.94*q)+.208*Math.sin(6.011*q)+.346*q**8)
  m.line(i,[[0,0,0],[arch*.873,.297,0],[arch*.862,.673,.003],[0,1,0]],
    profile,d.pick(19,11,6),d.pick(10,7,5))
  m.oval(i,[0,.019,0],[r*.867,.092,r*.928],0,0,d.pick(11,7,5))
  m.oval(i,[0,.939,0],[r*.942,.081,r*.838],0,0,d.pick(12,7,5))
  m.add(i+.3,comb(d,r,arch))
}

export function feet(d,stock=1,tarsus='five'){
  const m=model(d)
  link(m,d,0,.079*stock,.027)
  link(m,d,1,.057,-.033)
  for(const z of [-1,1]){
    for(let j=0;j<4;j++){
      const y=.392+.151*j
      m.line(1,[[-.032,y,.029*z],[-.057,y+.045,.074*z],[-.059,y+.104,.093*z]],
        q=>.015-.014*q,4,4)
    }
    m.line(3,[[-.007,.573,.011*z],[.009,.832,.042*z],[.035,.989,.043*z],
      [.073,1.015,.031*z],[.092,.94,.017*z]],q=>.025-.023*q,9,5)
  }
  for(const i of [2,3]){
    const radius=i===2?.041:.029
    m.line(i,[[0,0,0],[-.011,.478,0],[0,.921,0]],q=>radius*(.865-.315*q),5)
    const count=tarsus==='five'?(i===2?3:2):(i===2?2:1)
    for(let j=0;j<count;j++){
      const r=radius*(1.16-.09*j)
      m.oval(i,[-.007,(j+.51)/count*.83,0],[r,.446/count,r*1.126],.065,0,d.pick(9,7,4))
    }
  }
  // In Forficulidae the second tarsomere extends beneath the third.
  if(tarsus==='lobed')for(const s of [-1,1]){
    m.line(2,[[-.009,.579,.009*s],[.019,.823,.029*s],[.031,1.173,.037*s]],
      q=>.028-.017*q,6,6)
  }
  return m.finish()
}

export const jointColor=light+`
vec3 dyedLeg(Hit h,vec3 tone){
  float v=h.rest.y;
  float lip=ink(v-.861,.045)+ink(v-.092,.038);
  float tooth=step(2.5,h.part)*smoothstep(.76,.959,v);
  float rib=sin(v*66.+h.rest.z*52.);
  float grain=lattice(h.rest*67.+uPattern);
  vec3 c=tone*(.901+.139*grain+.039*rib);
  c*=.567+.473*smoothstep(.03,.257,v)*outAt(.804,1.,v);
  c*=1.-.299*lip;
  c=mix(c,umber(),.94*tooth);
  c=lacquer(h,c,93.);
  return c+.113*sky(h.normal,h.view);
}
`
