import {copiesOf,surface} from './parts.js'

// The body of an explosion: clouds that burst out of a spot, roll over
// themselves and burn from the inside. Fire sits in their folds, the bulges
// turn to soot first. `push`: how far out, how far up, radius of one cloud,
// how much the later ones lag.
const shape=`uniform float life;
uniform vec4 pushOf;
vec3 surface(vec2 u){
  float b=past(life,seat.y)/seat.z;
  vec3 c=spot(seat.x,seat.y);
  if(b<0.||b>1.)return c;
  float a=trait.x*6.2832,h=trait.w*2.-1.,q=1.-exp(-6.5*b),wide=sqrt(max(0.,1.-h*h*.8));
  c+=vec3(cos(a)*wide,h*.8,sin(a)*wide)*pushOf.x*(.25+.75*trait.y)*q*size+vec3(0.,pushOf.y*(.35+.65*trait.z)*pow(b,1.2),0.);
  c+=wander(b*.5+trait.x,seat.w*7.)*wild*.16*b*pushOf.z;
  float r=pushOf.z*(.55+.6*trait.z)*(.22+.78*q+.55*b)*size;
  c.y=max(c.y,r*.35);
  vec3 toEye=normalize(eyePoint()-c),right=normalize(cross(vec3(0.,1.,0.),toEye)+1e-5),up=cross(toEye,right);
  return c+right*(u.x-.5)*2.*r+up*(u.y-.5)*2.*r;
}
`
const paint=`uniform float life,dense;
uniform vec3 deep,body,glow;
vec4 paint(Hit h){
  float b=past(life,h.seat.y)/h.seat.z;
  vec2 p=(h.uv-.5)*2.;
  float r=length(p),id=h.seat.w*5.7+pattern;
  if(b<0.||b>1.||r>1.)discard;
  // A ball stands behind the card, its surface rolls upwards and inwards.
  vec3 n=vec3(p,sqrt(max(0.,1.-r*r))),q=n;
  q.xy=q.xy*spun(h.trait.x*6.);
  q.yz=q.yz*spun(b*2.4*(h.trait.y>.5?1.:-1.));
  float broad=strata(q*1.25+id),fine=strata(q*3.0+broad*1.6+vec3(id,-b*1.5,0.)),tiny=lattice(q*9.5+fine*2.4+id),lump=.50*broad+.33*fine+.17*tiny;
  float cover=smoothstep(.0,.20,(1.-r)*1.15+(lump-.5)*1.7-.10-.62*b*b);
  if(cover<.01)discard;
  float heat=1.42-2.5*pow(b,.62)+3.1*(.53-lump)+.35*(tiny-.5);
  float side=clamp(.38+.44*dot(n,vec3(-.35,.72,.45))+1.5*(lump-.5),0.,1.);
  vec3 soot=mix(vec3(.016,.014,.016),vec3(.145,.125,.12),side*side);
  vec3 fire=mix(mix(deep*.7,body,smoothstep(.12,.55,heat)),glow*1.2,smoothstep(.62,1.35,heat))*(.55+1.15*clamp(heat,0.,1.3));
  return vec4(mix(soot,fire,smoothstep(.02,.42,heat)),cover*dense*smoothstep(0.,.03,b)*(1.-smoothstep(.62,1.,b)));
}
`
export function firecloud({group,uniforms,detail,at,roll},{name='Clouds of fire',spot=0,at:when=0,span=2.4,count=22,push=[3,1.4,1.4],dense=.92,order=4}){
  const hits=[when].flat(),spots=[spot].flat()
  return surface(group,{name,columns:1,rows:1,detail,order,transparent:true,uniforms:{...uniforms,pushOf:{value:[...push,0]},dense:{value:dense}},
    shape:at+shape,paint:at+paint,copies:copiesOf(detail.copies(count,5),(i,n)=>[[spots[i%spots.length],hits[i%hits.length]+roll.range(0,.012),span*roll.range(.55,1),i+1],
      [(i+roll.range(.1,.9))/n,roll.next(),roll.next(),roll.next()]])})
}
