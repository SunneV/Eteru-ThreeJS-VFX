import {AdditiveBlending,Vector4} from 'three'
import {copiesOf,surface} from '../../../core/formKit/index.js'
import {grit,gritTile} from '../../../core/matter/grit.js'
import {both} from '../marched.js'
import {COMETS} from './feathers.js'
import {DUEL,PITCH,eased} from './score.js'

// The ward each mage holds up: a shell that is hardly seen until something
// strikes it. Then a wave runs out of that place over cells of its own: scales
// of ember on the left, plates of current on the right.
const {bolts,comets,lines}=DUEL
export const BOLTS_AT=[0,.8,1.2,1.6,2.4,2.8].map(t=>bolts+t)
const shape=`
uniform vec4 uWard[2];
varying vec3 vWay;
vec3 surface(vec2 u){
  int s=int(seat.x);
  if(uWard[s].w<.01)return vec3(0.,-99.,0.);
  float a=u.x*6.2832,b=u.y*1.62,side=s==0?1.:-1.;
  vWay=vec3(side*cos(b),sin(b)*sin(a),sin(b)*cos(a));
  return uWard[s].xyz+vWay*vec3(2.5,2.75,2.75)*mix(.55,1.,min(1.,uWard[s].w*1.6));
}
`
const paint=grit+both+`
uniform float uT;
uniform vec4 uWard[2],uStruck[2];
varying vec3 vWay;
// Distance to the border of the next cell and the number of the cell.
vec2 cells(vec2 p,bool scales){
  if(scales){
    float row=floor(p.y),x=p.x+.5*mod(row,2.);vec2 q=vec2(fract(x)-.5,fract(p.y));
    return vec2(abs(length(vec2(q.x,q.y*.86-.02))-.52),cellular(vec3(floor(x),row,3.)));
  }
  vec2 r=vec2(1.,1.7320508),h=r*.5,a=mod(p,r)-h,b=mod(p-h,r)-h,g=dot(a,a)<dot(b,b)?a:b;
  vec2 k=abs(g);return vec2(.5-max(dot(k,normalize(r)),k.x),cellular(vec3(floor(p-g+.5),5.)));
}
vec4 paint(Hit h){
  int s=int(h.seat.x);bool storm=s==1;
  float nv=abs(dot(h.normal,h.view)),rim=pow(1.-nv,2.2),age=uT-uStruck[s].w;
  float far=acos(clamp(dot(normalize(vWay),normalize(uStruck[s].xyz)),-1.,1.)),wave=exp(-pow((far-age*4.2)/.20,2.))*exp(-age*3.)+exp(-far*3.2)*exp(-age*5.);
  float a=atan(vWay.y,vWay.z),b=acos(clamp(abs(vWay.x),0.,1.));
  vec2 c=cells(vec2(sin(a),cos(a))*b*5.2,!storm);
  float line=smoothstep(.055,.012,c.x),fill=.25+.75*c.y,n=grit(h.pos*.8+vec3(0.,-uT*(storm?3.:1.4),0.)).x;
  float p=(.10*rim+.05*line)+wave*(1.5*line+.55*fill*(.4+n))+.5*rim*exp(-age*4.);
  // Its edge burns away and is no clean cut.
  p*=smoothstep(1.62,1.18,b+.45*(n-.5));
  vec3 col=storm?mix(body2,glow2,min(1.,.25+wave+.4*line)):heated(.42+.75*wave+.25*line);
  p*=min(1.,uWard[s].w);
  return vec4(col*p*1.6,min(1.,p));
}
`
export function wards(group,{uniforms,detail}){
  const ward={value:[new Vector4(),new Vector4()]},hit={value:[new Vector4(1,0,0,-9),new Vector4(-1,0,0,-9)]}
  surface(group,{name:'Wards of both mages',columns:detail.pick(40,26,16),rows:detail.pick(22,14,9),closed:true,transparent:true,blending:AdditiveBlending,order:5.2,detail,uniforms:{...uniforms,uGrit:{value:gritTile()},uWard:ward,uStruck:hit},shape,paint,copies:copiesOf(2,i=>[[i,0,0,0],[0,0,0,0]])})
  return T=>{
    const up=[eased(bolts-.5,bolts-.1,T)*(1-eased(comets-.3,comets,T)),eased(comets-.35,comets,T)*(1-eased(lines+.7,lines+1,T))]
    ;[BOLTS_AT,COMETS].forEach((times,s)=>{
      const i=times.findLastIndex(t=>T>=t),x=s?1:-1
      ward.value[s].set(x*(PITCH-.35),1.9,.1,up[s])
      if(i>=0)hit.value[s].set(-x*.8,.55*Math.sin(i*2.4+1),.55*Math.cos(i*2.4+1),times[i])
    })
  }
}
