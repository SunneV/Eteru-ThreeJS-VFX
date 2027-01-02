import {Color} from 'three'
import {gl} from '../showKit.js'

// The colours of a burning text, and how they lie over its page.
// A camera may fly straight through it. What is about to fill the lens goes out before it.
export const lens=gl`
float lensAt(){return isOrthographic?1.:smoothstep(.5,2.2,1./gl_FragCoord.w);}
`
export const tones=gl`
uniform vec3 flags[3],rims[3],heats[3],hazes[3];
uniform vec4 sheet;
uniform vec3 order;
// sheet: half the width and half the height of the greeting, metres of a line,
// colours of the flag. order: how it is coloured, lit and let go.
vec3 bandOf(vec3 a,vec3 b,vec3 c,float h){
  float n=sheet.w;
  a=mix(a,b,smoothstep(1./n-.05,1./n+.05,h));
  return n>2.5?mix(a,c,smoothstep(2./n-.05,2./n+.05,h)):a;
}
vec3 flagAt(float h){return bandOf(flags[0],flags[1],flags[2],h);}
// Where fire is thin it is deep in colour, where it is hot it turns to gold,
// ice or lime, but never to plain white.
vec3 rimAt(float h){return bandOf(rims[0],rims[1],rims[2],h);}
vec3 heatAt(float h){return bandOf(heats[0],heats[1],heats[2],h);}
// The same colours as light on smoke and land, where they run into each other.
vec3 softAt(float h){
  vec3 c=vec3(0.);float all=1e-4;
  for(int i=0;i<3;i++){float f=float(i),d=h*sheet.w-f-.5,k=f<sheet.w-.5?exp(-d*d*1.5):0.;c+=hazes[i]*k;all+=k;}
  return c/all;
}
// 0 from the middle out, 1 along the lines, 2 down the lines, each from 0 to 1.
float sweep(vec2 q,float kind,float way){
  vec2 f=q/max(sheet.xy,vec2(.01));
  float s=kind<.5?abs(f.x):kind<1.5?.5+.5*f.x*way:.5-.42*f.y+.08*f.x*way;
  return clamp(s,0.,1.);
}
float hueAt(vec2 q){
  vec2 f=q/max(sheet.xy,vec2(.01));
  return clamp(order.x<.5?.5+.5*f.x:order.x<1.5?.5-.5*f.y:.5+.36*f.x-.20*f.y,0.,1.);
}
`
// Where the colour of a place comes from, the same sum as in the shader. x and
// y run from -1 to 1 over the page.
export const hueOf=(layout,x,y)=>Math.min(1,Math.max(0,layout===0?.5+.5*x:layout===1?.5-.5*y:.5+.36*x-.20*y))

const mixed=(a,b,k)=>new Color(a).lerp(new Color(b),k)
const pale=hex=>{const c=new Color(hex);return Math.min(c.r,c.g,c.b)>.6}
// The hot heart of a colour: red burns to gold, green to lime, blue to ice.
const heatOf=hex=>{
  if(pale(hex))return new Color('#fff4e4')
  const {r,g,b}=new Color(hex)
  return b>r&&b>g?mixed(hex,'#c4ecff',.55):g>r?mixed(hex,'#f1ffab',.55):g>.3?mixed(hex,'#fff3b8',.6):mixed(hex,'#ffa060',.36)
}
const redOnly=hex=>{const {r,g,b}=new Color(hex);return !pale(hex)&&r>b&&r>g&&g<=.3}
// The uniforms of `tones` for two or three colours.
// `red`: the heart of red fire where it has to stay red.
export function tonesOf(colours,red?){
  const strong=colours.filter(c=>!pale(c)),three=list=>[0,1,2].map(i=>list[Math.min(i,list.length-1)])
  // White fire is a cool pearl, and its tips borrow from the neighbour.
  const near=i=>strong[Math.min(strong.length-1,i?i-1:0)]
  const rim=(c,i)=>pale(c)?mixed('#6d8ae6',near(i),.08):mixed(c,'#000000',.12)
  return {flags:{value:three(colours.map(c=>pale(c)?new Color('#d3dcff'):new Color(c)))},rims:{value:three(colours.map(rim))},heats:{value:three(colours.map(c=>red&&redOnly(c)?mixed(c,red,.42):heatOf(c)))},
    // White light on smoke would be grey: it stays with its neighbour.
    hazes:{value:three(colours.map((c,i)=>pale(c)?mixed(near(i),'#ffffff',.22):new Color(c)))}}
}
