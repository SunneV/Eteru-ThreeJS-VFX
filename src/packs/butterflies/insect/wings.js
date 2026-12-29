import {copiesOf,surface} from '../../../core/formKit/parts.js'
import {frame} from '../habitat.js'
import {erosion} from './shedding.js'
import {boundary} from './margin.js'
import * as grove from './pigment/grove.js'
import * as night from './pigment/night.js'
import * as tide from './pigment/tide.js'
import * as sky from './pigment/sky.js'

const patterns={...grove,...night,...tide,...sky}

const shape=`
vec3 surface(vec2 q){
  if(uT<uBirth-.03||uT>uShed+1.23)return vec3(0.);
  return wingAt(q,seat.x,seat.y,uT);
}
`
const scaleField=frame+boundary+`
struct Wing{
  vec2 p;
  float s,v,k,cell,noise,light,back;
};
const vec3 coal=vec3(.008,.003,.015);
const vec3 chalk=vec3(1.,.945,.799);
float disk(vec2 q,float r){return 1.-smoothstep(r-.014,r+.014,length(q));}
float pearl(Wing w,float x,float radius){
  return bell(w.cell*4.8)*bell((w.s-x)/radius);
}
vec3 eyeSpot(vec3 c,vec2 q,vec3 iris,vec3 rim){
  float r=length(q);
  float ray=sin(43.*atan(q.y,q.x)+r*4.);
  vec3 irisBand=iris*(.77+.22*ray);
  vec3 inside=mix(coal,irisBand,smoothstep(.33,.51,r));
  inside=mix(inside,coal,smoothstep(.67,.81,r));
  inside+=rim*(ink(r-.92,.04)+.44*ink(r-.49,.018));
  inside+=chalk*(.94*disk(q-vec2(.148,.147),.125)+.51*disk(q+vec2(.024,-.261),.05));
  return mix(c,inside,outAt(.974,1.14,r));
}
`

// Patterns stay on the resting wing. Lighting, including the iridescent
// flash travelling across the rows, follows the actual deformed surface.
// The glass membrane transmits light while the rim reflects it. Saturated
// scales respond to the downstroke without bleaching the pigment below.
const finish={
  owl:`
  float opening=bell((uT-uBirth-.36)*4.3);
  c+=mix(uBody,uGlow,.5)*opening*(.14+.26*rim+.12*net);
  `,
  glasswing:`
  float tint=clamp(smoothstep(.35,.91,dye.a)+.93*net,0.,1.);
  glint*=mix(.12-.071*k,.71,tint);
  coat*=.24+.6*tint;
  `,
  comet:`
  float flare=bell((uT-uHit-.081)*4.1);
  c*=mix(1.,.51,flare*(1.-net));
  glint*=1.-.84*flare;
  coat*=1.-.43*flare;
  `,
  peacock:`
  glint*=.43+.32*net;
  coat*=.37+.53*smoothstep(.3,.88,s);
  `
}

const enamel=form=>`
vec4 paint(Hit h){
  float k=h.seat.x,side=h.seat.y,s=h.uv.x,v=h.uv.y;
  vec3 scaleSpace=vec3(s*10.4,v*12.7,uPattern+k);
  float fade=shedAt(h.uv,k,side)-uT;
  // The folded silhouette is present from the first instant. Light
  // runs along the existing veins as the hinge opens and catches air.
  float unfurl=uT-mix(uBirth+.217,uLaunch-.174,s)-.09*k;
  if(fade<0.)discard;
  float veins=veinAt(s,v);
  float cell=fract(veins)-.5;
  float edge=abs(cell)-.5;
  float seam=ink(edge,.032+.025*(1.-s));
  float fork=ink(cell+.37-.44*smoothstep(.42,.88,s),.015)*smoothstep(.41,.66,s);
  float bar=ink(s-.497-.093*cell*cell-.051*sin(5.*v),.007);
  float border=ink(1.-s,.024);
  float cloth=strata(scaleSpace),rim=fresnel(h.normal,h.view,1.6);
  float glint=gloss(h.normal,h.view,29.);
  float light=keyed(h.normal);
  vec2 p=tipAt(v,k)*s/vec2(uSize,1.+.17*(uPath-1.));
  Wing w=Wing(p,s,v,k,cell,cloth,rim,step(0.,h.side*side));
  vec4 dye=pigment(w);
  vec2 grid=p*vec2(55.,75.);
  grid.x+=.5*mod(floor(grid.y),2.);
  float dust=cellular(vec3(floor(grid),uPattern+k));
  float sweep=bell((s-.39*sin(2.81*uT+.44*side)-.56-.17*dust)*17.);
  float iridescence=smoothstep(.81,.985,dust)*sweep;
  float grain=1.-.55*smoothstep(.55,2.4,length(fwidth(grid)));
  vec3 satin=dye.rgb*(.56+.56*light+.39*rim+.42*(cloth-.5)+.34*(dust-.5)*grain);
  float net=min(1.,.74*seam+.29*fork+.27*bar+.71*border);
  vec3 c=mix(satin,coal,net);
  float coat=mix(.37,1.,dye.a);
  ${finish[form]??''}
  float beat=bell((uT-uHit-.31*s)*11.);
  float hot=.73*bell(fade*12.)+(.15+.73*net)*bell(unfurl*12.);
  hot+=.61*bell((uT-uLaunch-.091*s)*12.)*border;
  float welt=ink(s-.986,.006)+.24*ink(edge+.046,.011);
  float flecks=(.24+.94*rim)*iridescence*grain;
  vec3 gild=mix(uBody,uGlow,.59+.38*cloth);
  c+=gild*coat*(.55*welt+.48*glint+flecks);
  c+=uGlow*coat*(hot+beat*(.086+.69*net+.31*welt));
  float alpha=max(dye.a,min(1.,net+welt+.44*rim+glint+hot));
  return vec4(c,alpha);
}
`

export function wings(s,rig){
  const {detail,record}=s
  const windows=['glasswing','atlas','luna'].includes(record.form)
  const paint=scaleField+erosion(record.form)+patterns[record.form]+enamel(record.form)
  return surface(s.group,{name:'Four hinged wings',detail,uniforms:rig.uniforms,
    columns:detail.pick(32,21,13),rows:detail.pick(144,92,55),
    shape:rig.code+shape,paint,transparent:windows,order:windows?2:0,
    copies:copiesOf(4,i=>[[i>>1,i%2?1:-1,0,0],[0,0,0,0]])})
}
