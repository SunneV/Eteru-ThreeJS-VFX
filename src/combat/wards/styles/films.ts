import {createFilm} from '../film.js'
import {glyphGLSL} from '../runes.js'
import {wild} from './wild.js'
import {crafted} from './crafted.js'
import {uncanny} from './uncanny.js'

// The outline of a sheet says what it is before anything has touched it.
export const outlines=['disc','wall','curtain','heater','diamond','arch','wave','eye','crown','banner']
const helpers=/* glsl */`
  uniform vec4 form;
  mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
  // How far inside the outline, below zero outside.
  float outline(vec2 q){
    float k=form.x,r=length(q);
    if(k<.5)return 1.02-r;
    if(k<1.5)return min(1.10-abs(q.x),min(.66+.08*sin(q.x*5.+form.w)-q.y,q.y+1.08));
    if(k<2.5)return min(.80-abs(q.x),1.12-abs(q.y));
    if(k<3.5){float w=.84*(q.y>.1?1.:sqrt(max(0.,1.-sq((q.y-.1)/1.2))));return min(w-abs(q.x),.86+.10*cos(q.x*3.7)-q.y);}
    if(k<4.5)return .98-(abs(q.x)*1.08+abs(q.y)*.82);
    if(k<5.5)return min(1.08-r,q.y+.62+.35*smoothstep(.5,.8,abs(q.x)));
    if(k<6.5){float crest=.30+.46*sin(q.x*1.6+form.w)+.12*sin(q.x*4.3-clock*2.4);return min(crest-q.y,min(q.y+1.06,1.14-abs(q.x)));}
    if(k<7.5)return .62-abs(q.y)-.62*q.x*q.x/1.21;
    if(k<8.5){float a=atan(q.y,q.x),n=6.+floor(form.w*1.3);return .66+.40*pow(abs(cos(a*n*.5)),3.)-r;}
    return min(.70-abs(q.x),min(1.06-q.y,q.y+1.02-.22*abs(fract(q.x*1.43+.5)*2.-1.)));
  }
`
const prelude=/* glsl */`
  vec3 wave=waves(vec3(p,0.));
  float t0=strikes[0].w,hit0=step(0.,t0),lit=wave.x;
  vec2 rel=p-strikes[0].xy;
  float slot=clamp(dot(rel,blows[0].xy),-blows[0].w,blows[0].w);
  rel-=blows[0].xy*slot;
  float d0=max(0.,length(rel)-blunt*.5);
  // fan is the same direction for noise: it goes on changing along a slit.
  vec2 way=rel/max(length(rel),.0005),fan=way+blows[0].xy*slot*1.9;
  float gust=hit0*exp(-t0*4.2)*(1.-exp(-t0*42.)),lim=outline(p);
  float lampy=hit0*exp(-t0*5.)/(1.+30.*d0*d0);
`

// Text that lights up letter by letter, from the blow along the lines.
const script={pieces:glyphGLSL,paint:`
  vec2 q=below(p,.05)*vec2(6.4,4.1),c=floor(q),f=(q-c-.5)*2.;
  float row=c.y,own=hash(c+seed),line1=hash(vec2(row,seed));
  // Lines run left and right, slowly, and stop at the blow.
  vec2 at=(c+.5)/vec2(6.4,4.1);
  vec3 mine=waves(vec3(at,0.));
  float swing=hit0*exp(-mine.z*3.4)*sin(mine.z*13.)*(own-.5)*2.4*step(mine.z,3.)*exp(-d0*1.4);
  f=turn(swing)*(f+vec2(0.,abs(swing)*.6))*vec2(.95,1.15);
  float ink=glyph(f*1.12,floor(own*83.)+1.,1.),aa=fwidth(ink)+.004,there=step(.13,own)*step(.06,fract(own*7.));
  float face=(1.-smoothstep(-aa,aa,ink))*there,ridge1=smoothstep(-.09,0.,ink)*face;
  float wall1=0.;
  vec2 slope=e.xy/max(.35,abs(e.z))*sign(e.z);
  for(int i=1;i<4;i++)wall1=max(wall1,(1.-smoothstep(-aa,aa,glyph((f-slope*.10*float(i))*1.12,floor(own*83.)+1.,1.)))*(1.-.2*float(i)));
  wall1*=there*(1.-face);
  float edge=smoothstep(.02,.12,lim),leaf1=fbm(p*vec2(3.,9.)+seed),heat=mine.x*1.25;
  float hem=smoothstep(0.,.02,lim)*exp(-max(0.,lim)*34.);
  light=heated(heat+.12,deep,body,pale)*face*(.20+1.2*heat)+pale*ridge1*(.05+.8*heat)+mix(deep,body,.5)*wall1*(.2+.9*heat);
  light+=body*exp(-max(0.,ink)*5.)*(1.-face)*heat*.35*there;
  light*=edge;
  light+=heated(.15+lit,deep,body,pale)*hem*(.15+.9*lit)*(.3+leaf1)+mix(deep,body,.3)*leaf1*lit*.8*smoothstep(0.,.02,lim);
  cover=edge*(face*(.25+.6*min(1.,heat))+wall1*.4)+smoothstep(0.,.02,lim)*(.04+.62*min(1.,lit*1.3))*(.6+.4*leaf1)+hem*.2;`}

const paints={...Object.fromEntries(Object.entries(wild).map(([k,paint])=>[k,{paint}])),...crafted,...uncanny,script}
export const filmNames=Object.keys(paints)

// Outlines with corners need a wider disc to be cut from.
const cornered=new Set(['wall','curtain','wave','banner'])
export function createSheet(root,uniforms,name,outline){
  const {paint,pieces=''}=paints[name],size=cornered.has(outline)?1.56:1.24
  const rim=`
  float hem1=1.-smoothstep(${(size-.12).toFixed(2)},${(size-.01).toFixed(2)},r);
  light*=hem1;cover*=hem1;`
  return createFilm(root,uniforms,{paint:prelude+paint+rim,pieces:helpers+pieces,name:'Ward '+name,size})
}
