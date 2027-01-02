import {surface,copiesOf} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {bodyFrame} from '../../armature.js'
import {light} from '../../cuticle.js'
import {cases,amber} from './cases.js'

// The anterior margin and the shorter radiating ribs are joined by
// the ring cross vein. Alternate valleys and ridges concertina together
// while two transverse hinges shorten each ray (Haas et al., 2000).
const ribs=`
vec2 seams(float v){
  return vec2(.422+.003*cos(v*turn*8.),.724-.003*cos(v*turn*8.));
}
`
const shape=frame+bodyFrame+ribs+`
uniform float uSpan,uFlare;
uniform vec4 uFan;
vec3 surface(vec2 q){
  float s=q.x,v=q.y,side=seat.x;
  float release=uTools.y,drag=uEffort.y;
  float spread=side<0.?uFan.x:uFan.y;
  float fan=smoothstep(.087*v,1.,spread)+.52*max(0.,spread-1.);
  float phase=uEffort.x+drag*s*s*1.241-.338*v+.219*side*uEffort.z;
  float stroke=sin(phase-.212*cos(phase)),flip=cos(phase);
  float drive=uEffort.w;
  float crest=cos(v*turn*8.);
  float radius=1.89*uSpan*(1.+fan*(.171*uFlare*sin(v*3.823)-.171*v*v+.009*crest));
  vec2 seam=seams(v);
  seam.x/=mix(uSpan,1.,fan);
  float a=3.141593*(1.-uTools.z);
  float b=-2.307*max(0.,uTools.z-uTools.w);
  vec2 along=vec2(min(s,seam.x),0.);
  along+=unitAt(a)*clamp(s-seam.x,0.,seam.y-seam.x)+unitAt(b)*max(0.,s-seam.y);
  along*=radius;
  float rise=.024*(1.-uTools.z)*smoothstep(seam.x-.018,seam.x+.018,s);
  rise+=.024*(1.-uTools.w)*smoothstep(seam.y-.018,seam.y+.018,s);
  float rib=mix(.008,.031+.016*max(0.,flip)*drive,fan);
  float bow=sin(v*3.141593)*fan*(.135-.118*flip*drive+.069*uFan.w);
  float ridge=(rib*crest+bow)*smoothstep(0.,.77,s);
  float width=(.5-v)*.134*smoothstep(0.,.084,s)*(1.-fan);
  vec3 p=vec3(-along.x,along.y+rise+ridge,width);
  float elevation=uFan.z+release*(.227+.098*(1.-fan));
  float beat=.718*stroke+.173*flip*s-.179*side*uEffort.z;
  elevation+=drive*(beat*(1.-.421*v)+.297*flip*(.216-v))+.184*uFan.w*s;
  // On the last stroke before launch and the flare before landing the
  // bark limits the downstroke. The trailing edge can still twist.
  float clear=smoothstep(2.071,2.978,uChest.y);
  float barrier=.218*release;
  float floorAngle=.5*(barrier+elevation+sqrt((elevation-barrier)*(elevation-barrier)+.004*drive));
  elevation=mix(floorAngle,elevation,clear);
  float sweep=1.302*release+fan*.404+drive*(.087*stroke-.112*flip)-.173*uFan.w;
  float rake=sweep-fan*(2.116*v+.044*sin(v*turn));
  p.xy=spun(-elevation)*p.xy;
  // Rays start at the middle of the wing. Their short common base
  // opens as a single plate before it diverges along the fan.
  float divided=smoothstep(.183,.433,s);
  float hub=fan*min(s,.347)*1.716*uSpan*cos(elevation);
  p.xz=spun(-mix(sweep-.438*v*fan,rake,divided))*(p.xz+vec2(hub,0.));
  p.xz-=spun(-sweep+.367*v*fan)*vec2(hub,0.);
  // The basal lobe stays tethered along the metathorax. It gathers
  // under the cover first, leaving only the pale outer fold exposed.
  p.xz-=fan*v*v*vec2(.427*smoothstep(0.,.274,s)*(1.-s),.359*sin(3.141593*s));
  p.y-=(1.-release)*outAt(.02,.423,uFan.z)*(.019+.022*(1.-v));
  p+=vec3(-.174,.158,.146);
  p.z*=side;
  return world(p);
}
`
const nacre=light+ribs+`
uniform vec4 uTools;
vec4 paint(Hit h){
  float s=h.uv.x,v=h.uv.y;
  vec3 n=h.normal,eye=h.view;
  float light=keyed(n),edge=fresnel(n,eye,2.1);
  float r=s+.024*sin(turn*8.*v);
  float sector=v*8.+.086*sin(turn*v*8.)*sin(s*4.);
  float a=fract(sector)-.5;
  float ring=ink(r-.652,.008);
  float spark=bell((s-.503)*13.)+.73*bell((s-.677)*28.);
  float primary=ink(abs(a)-.5,.047-.026*s+.022*spark)*smoothstep(.227,.382,s);
  float cell=ink(v-.307-.091*sin(10.*s),.036)*outAt(.247,.392,s);
  cell+=ink(v-.873+.168*cos(12.*s),.016)*outAt(.293,.41,s);
  float inter=ink(a-.069*sin(7.*s),.023+.026*spark)*smoothstep(.314,.47,s);
  float base=ink(v,.021+.066*outAt(.05,.43,s));
  vec2 hinges=abs(s-seams(v));
  float folds=ink(min(hinges.x,hinges.y),.0042)+.5*ink(abs(a)-.25,.018);
  float fringe=ink(1.-s,.012);
  float bristles=smoothstep(.897,.964,s)*ink(fract(v*171.+.217*s)-.5,.054);
  float grain=lattice(vec3(s*67.,v*54.,uPattern));
  float split=ink(abs(a)-.17-.127*sin(13.*s+grain*.29),.014)*smoothstep(.607,.96,s);
  float film=.661*dot(n,eye)+.224*s+.135*v+.018*grain+.032*cos(turn*sector);
  vec3 prism=.5+.5*cos(turn*2.39*film+vec3(.11,1.98,4.27));
  vec3 c=mix(vec3(.151,.234,.241),vec3(.737,.403,.097),.147+.247*spark);
  c=(c+.419*prism)*(.412+.692*light);
  float vein=max(cell,max(max(primary,inter*.8),max(ring,fringe*.84)));
  c=mix(c,vec3(.108,.047,.021)+uGlow*(.103+.336*light),vein);
  c+=mix(vec3(.146,.331,.515),uGlow,.287)*(.252*split+.463*ring);
  c=mix(c,mix(uBody*.55,uGlow,.39+.171*grain),base);
  c+=vec3(.429,.536,.618)*(.145*folds+.186*bristles+.56*sky(n,eye)+.42*gloss(n,eye,39.));
  c+=vec3(.189,.238,.28)*edge+spark*vein*vec3(.294,.169,.052);
  c=mix(c,vec3(.397,.207,.073)*(.584+.63*light),.696*(1.-uTools.y));
  return vec4(c,clamp(.337+.083*grain+.181*edge+.493*vein+.5*base+.087*folds+.158*bristles+.16*split,0.,.976));
}
`
export function wings({group,detail,uniforms}){
  const copies=copiesOf(2,i=>[[i?1:-1,0,0,0],[0,0,0,0]])
  surface(group,{name:'Earwig · short tegmina',shape:cases,paint:amber,copies,detail,uniforms,
    rows:detail.pick(76,46,22),columns:detail.pick(52,29,17)})
  surface(group,{name:'Earwig · eight radial folds per fan',shape,paint:nacre,copies,detail,uniforms,
    rows:detail.pick(80,48,32),columns:detail.pick(74,49,26),transparent:true,order:4})
}
