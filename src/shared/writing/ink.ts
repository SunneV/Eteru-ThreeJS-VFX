import {CustomBlending,MaxEquation,OneFactor} from 'three'
import {copiesOf,surface} from '../../core/formKit/index.js'
import {gl} from '../showKit.js'

// Letters of fire. A stroke is a chain of short pieces. They are joined by the
// brightest instead of by the sum, so that no bead shows where two of them
// meet and a line burns as one. All noise lies on the page, not on a piece.
// The page is GLSL of whoever writes: `hang(vec2 q,float depth)` puts a place of
// it into the world, `litAt(float turn)` and `freeAt(vec2 q)` are the seconds
// after `start` at which a stroke is lit and lets go, `lensAt()` and the colours
// come from tones.js.
// side, top, far: room around a piece in lines of text, beside it, over it, and
// over the far side of a letter, which has no flames.
const pieceOf=({side,top,far})=>gl`
// Place on the page that belongs to a corner or a pixel of a piece. There is
// more room over a stroke than under it: fire climbs.
vec2 onPage(vec4 seat,vec2 u,float back){
  return mix(min(seat.xy,seat.zw)-${side}*sheet.z,max(seat.xy,seat.zw)+vec2(${side},back>.5?${far}:${top})*sheet.z,u);
}
`
// seat: both ends of a piece. trait: 1 for the far side of a letter, the turn
// of both ends in the writing, how much fire stands on it.
const shapeOf=how=>pieceOf(how)+gl`
vec3 surface(vec2 u){
  float s=now()-${how.start};
  if(s<litAt(min(trait.y,trait.z))||s>freeAt(.5*(seat.xy+seat.zw))+.5)return vec3(0.,-9.,0.);
  return hang(onPage(seat,u,trait.x),-.26*sheet.z*trait.x);
}
`
const paintOf=how=>pieceOf(how)+gl`
vec4 paint(Hit h){
  float t=now(),s=t-${how.start},w=${how.nib}*sheet.z;
  vec2 q=onPage(h.seat,h.uv,h.trait.x),a=h.seat.xy,go=h.seat.zw-a,off=q-a;
  float along=clamp(dot(off,go)/max(dot(go,go),1e-6),0.,1.);
  off-=go*along;
  float born=s-litAt(mix(h.trait.y,h.trait.z,along)),gone=(s-freeAt(q))/.40,hue=hueAt(q);
  float seen=lensAt();
  if(born<0.||seen<=0.)discard;
  vec2 p=q/sheet.z;
  float slow=lattice(vec3(p*vec2(3.6,3.1)+vec2(0.,-t*.8),t*1.4+pattern)),fine=lattice(vec3(p*30.+vec2(0.,-t*7.),t*3.+pattern));
  float heave=strata(vec3(p.x*9.+.5*turn*t,p.y*5.5-t*3.1,t*1.1+pattern)),grain=lattice(vec3(p*50.,floor(t*22.)*.37));
  // The pen swells and thins along the stroke, and the heat tears its rim.
  float pen=w*(${how.swell}),k=length(off)/pen+${how.torn},cover=smoothstep(1.24,.74,k);
  float left=1.10-1.35*gone-.62*grain-.55*heave+.30*(1.-min(1.,k)),alive=gone<0.?1.:smoothstep(0.,.16,left);
  if(alive<=0.)discard;
  vec3 rim=rimAt(hue),flag=flagAt(hue),hot=heatAt(hue);
  if(h.trait.x>.5){
    // The far side of the letter, for depth: dim, without flames.
    float back=smoothstep(1.7,.1,length(off)/w);
    return vec4(rim*back*alive*seen*(.20+.35*exp(-5.*born)),back*alive*seen);
  }
  // Tongues: every one has its own height, and most of the stroke has none.
  // They lean and lash more the higher they are.
  float rise1=q.y-max(a.y,h.seat.w),lash=(lattice(vec3(p.x*3.2,p.y*5.-t*4.6,pattern+7.))-.5)*1.15*max(0.,rise1+w)+turn*.10*max(0.,rise1),x=q.x-lash;
  float over=abs(go.x)>1e-4?clamp((x-a.x)/go.x,0.,1.):step(0.,go.y);
  vec2 foot=a+go*over;
  float peak=lattice(vec3(foot.x/sheet.z*11.,foot.y/sheet.z*2.3-t*1.5,t*2.3+pattern)),high=sheet.z*(.012+(.020+${how.tall}*pow(peak,3.2))*(1.+.8*exp(-5.*born))*h.trait.w);
  float v=(q.y-foot.y)/high,slim=abs(x-foot.x)/(pen*.95);
  float lick=v>0.&&h.trait.w>.01?smoothstep(0.,.42,1.05-v-slim*(.55+.45*v)+(heave-.5)*1.25*min(1.,v*1.6)+(fine-.5)*.35*v)*smoothstep(1.,.86,(q.y-max(a.y,h.seat.w))/(${how.top}*sheet.z))*min(1.,h.trait.w*4.):0.;
  // Fire is hollow at its rim and streaked along its way.
  float streak=lattice(vec3(x/sheet.z*27.,p.y*6.-t*8.,pattern)),fire1=lick*lick*(.30+1.15*streak);
  ${how.heart}
  float first=${how.first},flare=gone>0.?exp(-7.*max(0.,left)):0.,spit=smoothstep(.82,.97,grain)*smoothstep(2.0,.5,length(off)/w);
  vec3 col=mix(rim*.75,mix(flag,hot,.35),smoothstep(.62,.05,v)*fire1)*fire1*(1.15-.55*min(1.,v))*(1.-.30*pearl)*(1.-cover);
  col+=mix(mix(rim,flag,.35+.65*clot)*(.62+.75*heave)*(1.-.16*pearl),hot*(1.15+.95*fine)*(1.-.15*pearl),core)*cover;
  col+=hot*(spit*(.35+1.1*cover)+(1.8*first+1.9*flare)*(.25+.75*core)*cover+.7*first*fire1);
  // While the greeting stands, one gleam runs through it.
  ${how.gleam}
  col+=hot*gleam*(.65*cover+.5*fire1);
  float light=max(cover,min(1.,lick*(1.+gleam)+spit));
  return vec4(col*alive*seen*min(1.25,force),light*alive*seen);
}
`
// Fire that lives: it swells and thins, and its heart is hot in clots.
const lively={side:.105,top:.47,far:.10,tall:'.62',swell:'.60+.90*slow',torn:'(heave-.5)*.95+(fine-.5)*.45',first:'exp(-7.*born)',
  heart:`// The heart of the stroke is hot in clots, not from end to end. White fire
  // is silver, and only its clots are white.
  float pearl=smoothstep(.30,.48,min(flag.r,flag.g))*step(flag.r,flag.b),clot=smoothstep(.30,.66,.55*heave+.45*slow),core=pow(smoothstep(.82,.0,k),1.6)*mix(.25+.75*clot,.75*clot*clot,pearl);`,
  gleam:'float run=(p.x+.45*p.y-turn*(s-.62)*sheet.x/sheet.z*4.6)/.26,gleam=exp(-run*run);'}
// strokes: [[ax, ay, bx, by] in metres, the turn of both ends, how much fire
// stands on it]. `page` is the GLSL of the page for the corners, `light` for the
// pixels. `sides` 2 draws the far side of every letter too. The other options
// replace those above, texts among them are GLSL.
export function letters(w,strokes,{name='Letters',page,light,sides,order=8,...own}){
  const {group,H,uniforms,detail}=w,how={...lively,...own}
  const mesh=surface(group,{name,columns:1,rows:1,uniforms,detail,transparent:true,order,shape:H+page+shapeOf(how),paint:H+light+paintOf(how),copies:copiesOf(strokes.length*sides,i=>{
    const [ends,first,last,fuel]=strokes[i%strokes.length]
    return [ends,[+(i>=strokes.length),first,last,fuel]]
  })})
  Object.assign(mesh.material,{blending:CustomBlending,blendEquation:MaxEquation,blendSrc:OneFactor,blendDst:OneFactor})
  return mesh
}
