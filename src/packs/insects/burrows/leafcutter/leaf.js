import {surface,copiesOf} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {shade} from '../../contact.js'
import {light} from '../../cuticle.js'
import {attachment} from './blade.js'

// The central half of the parent mesh and the fragment share exactly
// the same boundary samples, including the two vertical tangents.
const pattern=attachment+`
vec3 leaf(vec2 q,float loose){
  float arc=loose>.5?q.x:2.*q.x-.5;
  float x=uRadius*sin(3.14159265*(clamp(arc,0.,1.)-.5));
  x+=(4.51-uRadius)*2.*(min(0.,arc)+max(0.,arc-1.));
  float v=1.-abs(q.y*2.-1.);
  float tooth=sin(49.*x+uPattern);
  float margin=width(x);
  float seam=wound(x);
  float cut=smoothstep(-.012,.025,uCut.y-arc)*step(0.,arc)*step(arc,1.);
  float ripple=sin(9.7*x+uPattern)+.366*tooth;
  float raw=.024*ripple*smoothstep(.03,.188,arc)*outAt(.812,.971,arc);
  float slit=(.035+.013*tooth)*cut*smoothstep(.012,.053,arc)*outAt(.947,.988,arc);
  float z=loose>.5?mix(seam+slit,margin+raw,v):mix(-margin+.041*ripple,seam-slit,v);
  return vec3(x,z,arc);
}
`
const shape=frame+pattern+`
vec3 surface(vec2 q){
  vec3 cell=leaf(q,seat.x);
  float x=cell.x,z=cell.y,v=1.-abs(q.y*2.-1.);
  float under=smoothstep(.493,.507,q.y)*smoothstep(.006,.068,v)*outAt(.932,.994,v);
  vec3 p=vec3(x,top(x,z)-.024*under,z);
  if(seat.x>.5){
    vec3 n=vec3(0.,1.,0.);carried(p,n);
  }else p.x*=uDirection;
  return p;
}
`
const paint=light+pattern+shade+`
uniform vec4 uMinim;
vec4 paint(Hit h){
  vec3 cell=leaf(h.uv,h.seat.x);
  float x=cell.x,z=cell.y;
  float a=abs(z),u=4.29*x-3.731*a-.327*z*z;
  float grain=strata(vec3(x*47.,z*51.,uPattern));
  float wash=lattice(vec3(x*4.6,z*4.7,uPattern));
  float fine=lattice(vec3(x*123.,z*152.,uPattern));
  float midrib=ink(z,.034*(1.15-.13*x));
  float vein=ink(sin(u),.067+.053*(1.-a*.46));
  float rib=abs(sin(u));
  float fineVein=ink(sin(22.*z+u*1.63+.468*wash+2.64*rib),.096);
  float edge=ink(a-width(x),.019);
  float fresh=ink(z-wound(x),.067)*smoothstep(-.022,.025,uCut.y-cell.z);
  fresh*=smoothstep(-.025,.027,cell.z)*outAt(.986,1.017,cell.z);
  vec2 cells=plates(vec3(x*23.,z*18.,.617*uPattern+.71*grain));
  float net=ink(cells.y-cells.x,.034);
  vec3 c=mix(vec3(.009,.051,.011),vec3(.163,.426,.027),.113+.356*grain+.227*wash);
  c*=.632+.31*grain+.246*fine+.14*cos(2.*u)+.061*net;
  c=mix(c,vec3(.416,.673,.103),.197*fineVein+.228*vein+.291*edge+.43*midrib);
  c=mix(c,vec3(.378,.183,.034),smoothstep(.74,.895,wash)*smoothstep(.838,1.72,a));
  float cutEdge=ink(z-wound(x),.086)*smoothstep(0.,.047,uCut.y-cell.z);
  c=mix(c,vec3(.886,.933,.327),fresh*(.61+.324*fine));
  c+=vec3(.213,.138,.016)*cutEdge*step(.0,cell.z);
  float light=keyed(h.normal);
  c*=.562+.378*light+.491*h.seat.x*(1.-light);
  c+=vec3(.129,.203,.016)*backlit(h.normal)*(.63+.389*grain);
  c+=.173*gloss(h.normal,h.view,43.)*(.383+.731*grain);
  vec2 axis=vec2(cos(uCut.z)*uDirection,sin(uCut.z));
  vec2 rel=h.pos.xz-uChest.xz;
  float side=dot(rel,vec2(-axis.y,axis.x)),front=dot(rel,axis);
  float head=bell((front-.692)*2.21)*bell(side*2.85);
  float rear=bell((front+1.064)*2.04)*bell(side*3.1);
  float mask=outAt(.469,.827,uChest.y-h.pos.y)*smoothstep(-.171,.17,uChest.y-h.pos.y);
  float shade=shadowAt(h.pos)*(1.-mask*(.716*head+.684*rear));
  vec2 d=(cell.xy-uMinim.xz)*vec2(4.16,7.63);
  if(h.seat.x>.5)shade*=1.-.782*exp(-dot(d,d));
  return vec4(c*shade,1.);
}
`
export function leaf({group,detail,uniforms}){
  for(const loose of [0,1]){
    surface(group,{name:loose?'Leaf · cut crescent':'Leaf · notched blade',detail,uniforms,shape,paint,
      copies:copiesOf(1,()=>[[loose,0,0,0],[0,0,0,0]]),
      columns:detail.pick(216,132,72)/(1+loose),rows:detail.pick(76,46,26)-loose*detail.pick(34,20,10)})
  }
}
