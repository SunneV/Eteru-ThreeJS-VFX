import {AdditiveBlending} from 'three'
import {glyphs} from './glsl.js'
import {copiesOf,surface} from './parts.js'

// When each sign of a circle lights up. order: 0 round the circle, 1 every
// second one first, 2 both halves towards each other. haste above 1 makes the
// last ones come faster and faster.
export function momentsOf({count,order=0,direction=1},{from=.05,to=.6,haste=1}={}){
  const rank=k=>order===1?(k%2?Math.ceil(count/2)+(k-1)/2:k/2):order===2?Math.min(k,count-k)*2-(k<count-k?1:0):direction>0?k:(count-k)%count
  const seats=Array.from({length:count},(_,k)=>k).sort((a,b)=>rank(a)-rank(b)),at=[]
  seats.forEach((k,i)=>{at[k]=from+(to-from)*(1-(1-(i+.5)/count)**(1/haste))})
  return at
}
export const SIGNS=12
export const signMoments=at=>Array.from({length:SIGNS},(_,i)=>at[i]??9)
// A circle of a spell, drawn flat. `sealAt` takes a place in a circle of
// radius 1 and returns the ink of its lines, the ink of its signs, the number
// of the nearest sign and the light around both.
export const sealInk=glyphs+`
float inked(float d,float w){float f=fwidth(d)+1e-4;return smoothstep(w+f,w-f,abs(d));}
// Star of k points on radius 1 that joins every m-th of them.
float starAt(vec2 p,float k,float m){
  float d=9.;
  for(int i=0;i<9;i++){
    if(float(i)>k-.5)break;
    float a=float(i)/k*6.2832,b=a+m/k*6.2832;
    d=min(d,strokeAt(p,vec2(cos(a),sin(a)),vec2(cos(b),sin(b))));
  }
  return d;
}
vec4 sealAt(vec2 p,float signs,vec2 star,float id){
  float r=length(p),a=atan(p.y,p.x)/6.2832,rim=min(abs(r-1.),abs(r-.74)),i=floor(a*signs+.5),b=i/signs*6.2832;
  vec2 u=vec2(cos(b),sin(b)),q=vec2(dot(p,vec2(-u.y,u.x)),dot(p,u)-.87)/.1;
  float k=mod(i+signs,signs),d=max(abs(q.x),abs(q.y))<1.6?glyph(q,id+k)*.1:.2,inner=starAt(p/.74,star.x,star.y)*.74;
  float dash=abs(r-1.09)+.03*smoothstep(.35,.42,abs(fract(a*signs*2.)-.5));
  float line=max(inked(rim,.009),max(inked(inner,.007),inked(dash,.012)));
  return vec4(line,inked(d,.014),k,exp(-26.*min(rim,inner))*.5+exp(-16.*d));
}
`
// The same for a material that brings no kit of its own.
export const sealPaint=sealInk.replace(glyphs,()=>glyphs+'mat2 spun(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}\n')
// Signs of light that hang in the air and face the eye. rows: {at:[x,y,z],
// when,size}. The form gives
//   vec3 signAt(vec3 home,vec4 trait): where it is now
//   vec3 signLit(vec4 trait): how much is written (0 to 1), brightness, size
// trait is its number, its moment and two dice. `burn` lets it lick upwards.
export function signs(group,{name='Signs',roll,rows,uniforms,detail,way,burn=1,order=5}){
  return surface(group,{name,columns:1,rows:1,copies:copiesOf(rows.length,i=>[[...rows[i].at,rows[i].size],[i+1,rows[i].when,roll.next(),roll.next()]]),
    uniforms,detail,transparent:true,blending:AdditiveBlending,order,
    shape:'uniform float life;\n'+way+`
vec3 surface(vec2 u){
  vec3 c=signAt(seat.xyz,trait),to=normalize(eyePoint()-c),side=normalize(cross(vec3(0.,1.,0.),to)),up=cross(to,side);
  vec2 q=(u*2.-1.)*seat.w*1.7*signLit(trait).z;
  return c+side*q.x+up*q.y;
}
`,
    paint:glyphs+'uniform float life,cycle,pattern;uniform vec3 deep,body,glow;\n'+way+`
vec4 paint(Hit h){
  vec3 lit=signLit(h.trait);
  if(lit.x<=0.||lit.y<=.004)discard;
  vec2 q=(h.uv*2.-1.)*1.7;
  float id=h.trait.x*3.7+floor(pattern),s=life*cycle,n=lattice(vec3(q*2.3-vec2(0.,s*2.2),id)),fine=lattice(vec3(q*6.-vec2(0.,s*4.1),id+4.));
  float d=glyph(q,id),lick=glyph(q-vec2((n-.5)*.5,(.15+.5*n)*${burn.toFixed(2)}),id);
  // It is written from top to bottom, the pen glows.
  float line=.62+.3*(fine-.5)-q.y*.72,done=smoothstep(line-.02,line+.05,lit.x*1.9-.1),pen=done*smoothstep(line+.42,line+.06,lit.x*1.9-.1);
  float core=smoothstep(.13,.05,d),halo=exp(-6.5*d),flame=${burn.toFixed(2)}*exp(-5.5*lick)*smoothstep(.2,.75,n*.6+fine*.4);
  vec3 col=mix(body,glow,.75)*core*(1.2+2.*pen)+body*halo*.5+mix(deep,body,.55)*flame*1.5+glow*pen*halo*1.4;
  float edge=smoothstep(1.7,1.25,max(abs(q.x),abs(q.y)));
  return vec4(col*lit.y*done*edge,min(1.,(core+halo+flame)*lit.y*done*edge));
}
`})
}
