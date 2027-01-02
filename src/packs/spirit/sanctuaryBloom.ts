import {instancedPlane} from '../../core/geometry/index.js'

// Petal whorls share a tilted receptacle. A separate set of fine filaments
// bends away from the pollen head, with a bright anther on each tip.
export function blossom(detail,random){
  const petal=[]
  for(const [row,n] of [10,8,7,5,32].entries()){
    const angle=random()*2*Math.PI
    for(let i=0;i<n;i++)petal.push(angle+2*Math.PI*i/n+.16*random(),row,random(),random())
  }
  return instancedPlane({segX:Math.max(4,Math.round(13*detail)),segY:Math.max(12,Math.round(30*detail)),
    count:petal.length/4,attributes:{petal:[petal,4]}})
}

const vertex=`
attribute vec4 petal;
varying vec4 vein;
varying vec3 eye;
varying float alpha;
void main(){
  float s=uv.x*2.-1.,v=uv.y,row=petal.y;
  float seed=petal.z;
  float open=smoothstep(.22,.55,phase-.035*row+.047*seed);
  float support=smoothstep(.056,.332,phase+.044*seed);
  float rise=smoothstep(.04,.44,phase);
  float exitAt=.762+.075*seed;
  float shed=smoothstep(exitAt,exitAt+.153,phase);
  float angle=petal.x+salt+.17*sin(clock*1.35)+.12*v*(seed-.5);
  vec2 outwards=vec2(cos(angle),sin(angle)),across=vec2(outwards.y,-outwards.x);
  float span=pow(max(0.,sin(PI*v)),.724);
  float lift=sin(PI*.79*v);
  float roll=.54*row+3.*seed;
  float lengthen=(1.87-.32*row)*(.93+.12*seed);
  float depth=.11+v*lengthen;
  float width=(.68-.082*row)*span*(1.-.16*v);
  float lip=.46*v+.32*lift-.38*pow(v,5.);
  float curl=(.27+.11*seed)*row*v+.15*v*v;
  float height=lip+curl+.25*s*s*span+.063*sin(9.*s+roll)*v*v;
  float bud=.04+(.33-.056*row)*span;
  float mature=1.-.17*s*s;
  float spread=mix(bud,depth*mature,open);
  float y=mix(v*(1.24-.12*row),height,open);
  float blade=width*s*(.37+.63*open);
  if(row==4.){
    float crown=exp(-sq((v-.93)*26.));
    spread=.08+(.15+.19*seed)*v*v;
    blade=s*(.012+.043*crown);
    y=v*(.64+.42*petal.w);
    support*=smoothstep(.24,.57,phase);
  }
  vec2 xz=outwards*spread+across*blade;
  vec3 p=vec3(xz.x,y,xz.y);
  p.yz=turn(.77+.06*sin(clock*1.74))*p.yz;
  p*=support*(1.+.041*sin(clock*4.4+.42*row));
  p+=vec3(.11*sin(clock*2.08)*rise,.33+rise*1.52+.079*sin(3.43*clock),.51);
  float reach=shed*(1.34+.87*petal.w);
  p.xz+=outwards*reach+across*reach*.33+wind*.052*shed;
  p.y+=shed*(.92+1.68*seed)-1.51*shed*shed;
  vec4 view=modelViewMatrix*vec4(p,1.);
  eye=-view.xyz;
  vein=vec4(s,v,row,seed);
  alpha=support*(1.-smoothstep(.31,1.,shed));
  gl_Position=projectionMatrix*view;
}`
const fragment=`
varying vec4 vein;
varying vec3 eye;
varying float alpha;
void main(){
  if(alpha<.012)discard;
  float s=vein.x,d=abs(s),v=vein.y,row=vein.z,seed=vein.w;
  vec3 n=normalize(cross(dFdx(eye),dFdy(eye))+vec3(.000001));
  float lit=abs(dot(n,normalize(vec3(.24,.88,.57))));
  float glaze=sq(1.-abs(dot(n,normalize(eye))));
  float rib=abs(fract(4.5*s+.75*v*sign(s)+.34*sin(9.*v+seed*3.))-.5);
  float veins=exp(-rib*21.)*(1.-smoothstep(.35,1.1,fwidth(rib)));
  float thread=sin(s*137.+17.*v+6.*seed);
  float rim=exp(-31.*min(1.-d,1.-v));
  float halo=exp(-sq((phase-.61)*14.));
  float glow=exp(-sq((v-.67-.36*sin(clock*3.8-.51*row))*7.));
  vec3 carmine=lo*.82+mid*vec3(.47,.039,.096);
  vec3 coral=mid*vec3(1.,.33,.58)+hi*vec3(.08,.021,.054);
  vec3 color=mix(carmine,coral,smoothstep(.03,.61,v));
  color=mix(color,mix(mid,hi,.57),smoothstep(.57,1.04,v+.1*d));
  color*=.35+.34*lit+.067*thread+.11*seed;
  color+=mid*(.14*veins+.17*glaze+.12*glow+.28*exp(-12.*d));
  color+=hi*(.14*rim+.018*halo);
  if(row==4.)color=mid*(1.23+halo)+hi*(.13+1.17*smoothstep(.81,.95,v));
  gl_FragColor=vec4(color*strength*.76,alpha);
}`
export const petalInk={vertex,fragment}
