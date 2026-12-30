import {copiesOf,surface} from '../../../core/formKit/parts.js'
import {frame} from '../habitat.js'
import {erosion} from './shedding.js'
import {boundary} from './margin.js'
import {membrane} from './membrane.js'
import * as grove from './pigment/grove.js'
import * as night from './pigment/night.js'
import * as tide from './pigment/tide.js'
import * as sky from './pigment/sky.js'

export const patterns={...grove,...night,...tide,...sky}

const shape=`
vec3 surface(vec2 q){
  if(uT<uBirth-.03||uT>uShed+1.23)return vec3(0.);
  return wingAt(q,seat.x,seat.y,uT);
}
`
export const pigments=`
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

const scaleField=frame+boundary+membrane+pigments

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

// How much of the colour is built and not painted, where on the wheel it
// stands, and how true it stays to the colour below.
const sheen={morpho:[.72,.50,.86],jay:[.44,.42,.55],birdwing:[.46,.30,.6],sunset:[.52,.0,.1],oakleaf:[.36,.55,.6],malachite:[.24,.33,.6],
  peacock:[.18,.58,.5],swordtail:[.26,.44,.5],luna:[.18,.36,.5],admiral:[.12,.62,.4],glasswing:[.34,.5,.2],frost:[.20,.52,.5]}

const enamel=form=>`
vec4 paint(Hit h){
  float k=h.seat.x,side=h.seat.y,s=h.uv.x,v=h.uv.y;
  vec3 scaleSpace=vec3(s*10.4,v*12.7,uPattern+k);
  float fade=shedAt(h.uv,k,side)-uT;
  // The folded silhouette is present from the first instant. Light
  // runs along the existing veins as the hinge opens and catches air.
  float unfurl=uT-mix(uBirth+.217,uLaunch-.174,s)-.09*k;
  if(fade<0.)discard;
  float veins=veinAt(s,v),cell=fract(veins)-.5,edge=abs(cell)-.5,step1=fwidth(veins);
  float seam=ink(edge,.020+.030*(1.-s));
  // Its own width: where the count of the veins jumps, 'cell' has no slope.
  float fork=(1.-smoothstep(.010,.016+step1,abs(cell+.37-.44*smoothstep(.42,.88,s))))*smoothstep(.41,.66,s);
  float bar=ink(s-.497-.093*cell*cell-.051*sin(5.*v),.007);
  float border=ink(1.-s,.020);
  float cloth=strata(scaleSpace);
  vec2 p=tipAt(v,k)*s/vec2(uSize,1.+.17*(uPath-1.));
  // The way the wing really lies in the light: ribs, slack skin, tiles.
  vec2 fold=relief(s,cell),tile=tiles(p,uPattern+k);
  vec3 n=leant(h.pos,h.normal,fold.x*2.3+.011*fork+.010*bar+.010*cloth);
  float rim=fresnel(h.normal,h.view,1.6),facing=max(0.,dot(n,h.view));
  float light=keyed(n),behind=smoothstep(.0,.9,-dot(n,KEY)*sign(dot(h.normal,h.view)+1e-4));
  vec3 way=alongVein(h.pos,v),halfway=normalize(KEY+h.view);
  float lie=dot(way,halfway),silk=pow(max(0.,1.-lie*lie),46.);
  float glint=.55*gloss(n,h.view,34.)+.55*silk*(.35+.65*tile.y);
  Wing w=Wing(p,s,v,k,cell,cloth,rim,step(0.,h.side*side));
  vec4 dye=pigment(w);
  float dust=tile.y;
  float sweep=bell((s-.39*sin(2.81*uT+.44*side)-.56-.17*dust)*17.);
  float iridescence=smoothstep(.81,.985,dust)*sweep;
  float grain=1.-.55*smoothstep(.55,2.4,length(fwidth(p*vec2(46.,64.))));
  float net=min(1.,.80*seam+.34*fork+.27*bar+.62*border);
  // Painted colour first, darker in the folds and towards the hinge.
  float shade=(.26+.86*light+.20*rim)*(1.-.30*fold.y*(1.-light))*mix(.62,1.,smoothstep(.0,.30,s));
  vec3 satin=dye.rgb*shade*tile.x*(.86+.34*(cloth-.5)+.24*(dust-.5)*grain);
  satin+=dye.rgb*dye.rgb*behind*(.62+.5*(1.-net));
  ${sheen[form]?`vec3 play=built(facing+.10*fold.y,${sheen[form][1].toFixed(2)}+.05*cloth);
  play*=mix(vec3(1.),dye.rgb/max(.05,max(dye.r,max(dye.g,dye.b))),${sheen[form][2].toFixed(2)});
  satin=mix(satin,satin*(.35+1.35*play)+play*dot(dye.rgb,vec3(.3))*.40*(.3+light),${sheen[form][0].toFixed(2)}*(1.-net));`:''}
  vec3 c=mix(satin,coal+dye.rgb*.05*light,net*.93);
  float coat=mix(.37,1.,dye.a);
  ${finish[form]??''}
  float beat=bell((uT-uHit-.31*s)*11.);
  float hot=.73*bell(fade*12.)+(.15+.73*net)*bell(unfurl*12.);
  hot+=.61*bell((uT-uLaunch-.091*s)*12.)*border;
  // A fringe of hairs, light and dark by turns, instead of a drawn outline.
  float hair=ink(s-.991,.009),tuft=smoothstep(.3,.7,.5+.5*sin(v*uCount*43.98+9.*cloth));
  float ribs=ink(edge+.040,.010)*(.3+.7*light);
  float flecks=(.24+.94*rim)*iridescence*grain;
  vec3 gild=mix(uBody,uGlow,.59+.38*cloth);
  c=mix(c,mix(coal,mix(uGlow,chalk,.5)*(.16+.40*light),tuft),hair*.8);
  c+=gild*coat*(.16*ribs+.40*glint+flecks);
  c+=uGlow*coat*(hot+beat*(.086+.69*net+.24*hair));
  float alpha=max(dye.a,min(1.,net+hair+.44*rim+glint+hot));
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
