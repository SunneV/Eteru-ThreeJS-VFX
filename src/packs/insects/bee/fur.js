import {DoubleSide} from 'three'
import {buildGeometry} from '../../../core/geometry/attributes.js'
import {bodies} from '../../../core/formKit/parts.js'
import {dice} from '../../../core/formKit/recipe.js'
import {jointPose,rings} from './anatomy.js'
import {frame} from '../../../core/choreography/variation.js'
import {light} from './chitin.js'

// Tapered, swept fibres. The normal belongs to the coat rather than the
// ribbon face, so a change of view never makes the silhouette sparkle.
function fibres({recipe,detail,own}){
  const rng=dice(recipe.seed,698)
  const position=[],normal=[],part=[],index=[]
  function tuft(x,y,z,nx,ny,nz,length,id){
    const i=part.length,a=rng.next()*Math.PI*2
    const width=rng.range(.003,.0088)*detail.pick(1,1.33,1.69)
    const dx=Math.cos(a)*width,dy=Math.sin(a)*width,dz=rng.range(-width,width)
    const drift=rng.range(.16,.76),toss=rng.range(-.25,.25)
    const u=nx-.32*drift,v=ny+.2,w=nz+toss
    const l=length*rng.range(.52,1.18),tag=id+.39*rng.next()
    position.push(x-dx,y-dy,z-dz,x+dx,y+dy,z+dz)
    const xx=x+u*l*.52,yy=y+v*l*.52,zz=z+w*l*.52
    position.push(xx-dx*.61,yy-dy*.61,zz-dz*.61,xx+dx*.61,yy+dy*.61,zz+dz*.61)
    position.push(x+(u-.61*drift)*l,y+(v-.112)*l,z+w*l)
    for(let k=0;k<5;k++){
      part.push(tag)
      normal.push(nx+.15*toss,ny,nz)
    }
    index.push(i,i+1,i+2,i+1,i+3,i+2,i+2,i+3,i+4)
  }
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
  return buildGeometry({position:[position,3],normal:[normal,3],part:[part,1]},index)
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

export function coat(s){
  bodies(s.group,{name:'Velvet collar and fringes of the tergites',detail:s.detail,
    geometry:fibres(s),uniforms:s.uniforms,side:DoubleSide,paint:hair,
    pose:frame+jointPose+'void pose(inout vec3 p,inout vec3 n){articulate(p,n,floor(part));}'})
}
