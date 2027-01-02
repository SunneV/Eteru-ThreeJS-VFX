import {copiesOf,surface} from './parts.js'

// Frost that runs over the ground from a spot: needles of ice that cross at
// the angles of a crystal, behind a bright front. It lies there and thins out at the end of its
// span. rows: {spot,at,span,radius,grow: seconds until it is that wide}.
const shape=`uniform float life;
vec3 surface(vec2 u){
  float b=past(life,seat.y)/seat.z;
  vec3 c=spot(seat.x,seat.y);
  if(b<0.||b>1.)return c;
  vec2 f=(u-.5)*2.*trait.x*size;
  return vec3(c.x+f.x,.018+.002*seat.w,c.z-f.y);
}
`
const paint=`uniform float life,cover;
uniform vec3 deep,body,glow;
vec4 paint(Hit h){
  float s=past(life,h.seat.y),b=s/h.seat.z,far=h.trait.x,id=h.trait.y*20.+pattern;
  if(b<0.||b>1.)discard;
  vec2 p=(h.uv-.5)*2.*far;
  float r=length(p),g=atan(p.y,p.x),n=strata(vec3(p*1.3,id)),arm=lattice(vec3(cos(g)*3.1,sin(g)*3.1,id+r*.2));
  float d=far*(1.-exp(-3.*s/h.trait.z))*(.42+.55*n*(.5+arm))-r;
  if(d<0.)discard;
  float needle=0.,fine=lattice(vec3(p*15.,id)),wide=lattice(vec3(p*2.3,id+7.));
  for(int i=0;i<3;i++){
    float k=float(i);
    vec2 q=spun(id+k*1.0472+.35*(wide-.5))*p;
    float ridge=1.-abs(2.*lattice(vec3(q.x*1.5,q.y*11.,id+k*9.))-1.);
    needle+=pow(max(0.,ridge),7.)*smoothstep(.35,.7,lattice(vec3(p*1.9,id+k*5.)));
  }
  needle=min(1.,needle);
  float torn=.35+.65*smoothstep(.3,.75,lattice(vec3(cos(g)*9.,sin(g)*9.,r*2.+id))),front=exp(-3.2*d)*exp(-1.9*b)*torn,left=1.-smoothstep(.5,1.,b+.3*(n-.5));
  float heat=clamp(.14+.75*needle+.2*fine*n+.9*front,0.,1.);
  vec3 col=mix(mix(deep,body,smoothstep(0.,.45,heat)),glow,smoothstep(.35,1.,heat));
  return vec4(col*(.55+.9*heat),clamp((.3*n*(.5+fine)+.6*needle+.8*front)*cover,0.,.92)*left*smoothstep(0.,.9,d+.5*(fine-.5)));
}
`
export function rime({group,uniforms,detail,at,roll},rows,{name='Rime',cover=1,order=2}={}){
  return surface(group,{name,columns:1,rows:1,detail,order,transparent:true,uniforms:{...uniforms,cover:{value:cover}},shape:at+shape,paint:at+paint,
    copies:copiesOf(rows.length,i=>{const {spot=0,at:when=0,span=2,radius=3,grow=.8}=rows[i];return [[spot,when,span,i%9],[radius,roll.next(),grow,0]]})})
}
