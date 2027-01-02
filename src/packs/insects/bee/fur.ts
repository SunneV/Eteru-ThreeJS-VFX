import {DoubleSide} from 'three'
import {strands} from '../filaments.js'
import {bodies} from '../../../core/formKit/parts.js'
import {dice} from '../../../core/formKit/recipe.js'
import {jointPose,rings} from './anatomy.js'
import {frame} from '../../../core/choreography/variation.js'
import {light} from '../cuticle.js'

function fibres({recipe,detail,own}){
  const rng=dice(recipe.seed,698)
  const {tuft,finish}=strands(rng,detail)
  function velvet(count,head){
    for(let i=0;i<count;i++){
      const a=rng.next()*Math.PI*2,u=rng.range(-1,1),r=Math.sqrt(1-u*u)
      const v=r*Math.cos(a),w=r*Math.sin(a)
      if(head){
        if(u>.02&&Math.abs(w)>.39)continue
        tuft(.567+.282*u,-.011+.296*v,.318*w,u,v,w,.058,2)
      }else{
        tuft(.437*u,.009+.377*v,.373*w,u,v,w,.092+.052*Math.max(0,v),0)
      }
    }
  }
  velvet(detail.pick(5200,2430,750),false)
  velvet(detail.pick(1430,810,260),true)
  for(let k=2;k<7;k++){
    const [x,y,a,b,c]=rings[k]
    const count=detail.pick(310,158,51)
    for(let i=0;i<count;i++){
      const t=2*Math.PI*rng.next(),v=Math.sin(t),w=Math.cos(t)
      tuft(x+.016,y+(v>0?b:c)*v*own.waist,a*w*own.waist,-.46,v,w,rng.range(.019,.044),11)
    }
  }
  return finish()
}

const hair=light+`
vec4 paint(Hit h){
  float id=floor(h.part),tone=fract(h.part)*2.5;
  float fade=keyed(h.normal),rim=fresnel(h.normal,h.view,2.);
  float parting=smoothstep(.06,.32,abs(h.rest.x-.34));
  vec3 gold=mix(uBody,uGlow,tone*tone*.81);
  float root=id==0.?.47+.51*parting:id==2.?.29+.23*tone:.72;
  vec3 c=mix(umber(),gold,root*(.43+.58*tone));
  c*=vec3(.34,.22,.21)+vec3(1.18,1.,.74)*fade;
  c+=uGlow*rim*(.08+.47*backlit(h.normal)+.16*tone);
  return vec4(c,1.);
}
`

// The pulse reaches the shoulder hairs first and the fringe of the
// abdomen last. Only free ends move, even in a steep turn.
export const downwash=frame+jointPose+`
attribute float yieldAt;
void pose(inout vec3 p,inout vec3 n){
  float root=floor(part);
  float gust=sin(uEffort.x-.91*abs(p.x)-.63*abs(p.z)+.86*fract(part));
  float power=uEffort.y*yieldAt*(root==0.?1.:.34);
  vec3 drag=vec3(-.017-.011*gust,.012*gust-.005,sign(p.z)*.012*gust-.026*uEffort.w);
  p+=power*drag;
  n=normalize(n+power*drag*1.94);
  articulate(p,n,root);
}
`
export function coat(s){
  bodies(s.group,{name:'Velvet collar and fringes of the tergites',detail:s.detail,
    geometry:fibres(s),uniforms:s.uniforms,side:DoubleSide,paint:hair,
    pose:downwash})
}
