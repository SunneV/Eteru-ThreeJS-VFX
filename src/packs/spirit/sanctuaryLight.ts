import {Vector4} from 'three'

const radius=2.69,crown=4.57
export function rainfall(random){
  return [-1.21,.91,-.26].map((turn,i)=>{
    const a=turn+.47*(random()-.5),b=1.04+.17*i+.21*(random()-.5)
    return new Vector4(radius*Math.sin(a)*Math.cos(b),.14+crown*Math.sin(b),radius*Math.cos(a)*Math.cos(b),
      .536+i*.082+.022*random())
  })
}

// The same three positions receive the descending rays, the travelling
// waves in the canopy and the spray rebounding off its surface.
export const canopy=`
uniform vec4 rain[3];
const float width=${radius};
const float height=${crown};
vec3 vault(float a,float b){
  return vec3(width*sin(a)*cos(b),.14+height*sin(b),width*cos(a)*cos(b));
}
`
const thread=`
float pin(float distance,float width){
  float aa=clamp(.65*fwidth(distance),.0005,.062);
  return (1.-smoothstep(max(.0,width-aa),width+aa,abs(distance)))*min(1.,1.58*width/aa);
}
float luma(float d,float radius){return exp(-abs(d)/radius);}
`

const domeVertex=`
varying vec3 site,face,eye;
varying vec2 tile;
void main(){
  tile=uv;
  float a=uv.x*TAU,b=uv.y*1.57079633;
  site=vault(a,b);
  vec3 n=vec3(sin(a)*cos(b)/width,sin(b)/height,cos(a)*cos(b)/width);
  face=normalMatrix*n;
  vec4 view=modelViewMatrix*vec4(site,1.);
  eye=-view.xyz;
  gl_Position=projectionMatrix*view;
}`
const domeFragment=thread+`
varying vec3 site,face,eye;
varying vec2 tile;
void main(){
  float a=tile.x*TAU,b=tile.y;
  float d=abs(dot(normalize(eye),normalize(face)));
  float edge=pow(1.-clamp(d,0.,1.),4.);
  float stage=smoothstep(.15,.43,phase);
  float veil=1.07*stage-.03-b;
  float release=1.-smoothstep(.734,.896,phase+b*.044);
  float visibility=smoothstep(-.043,.044,veil)*release;
  float border=pin(veil,.006)+.58*luma(veil,.018);
  float cap=1.-smoothstep(.69,.98,b);
  float sun=sin(4.5*a+salt*TAU+.51*clock);
  float bend=.157-.098*cos(2.4*site.y)-.048*sin(1.67*clock+5.*b);
  float segment=abs(fract(tile.x*10.+.033*clock+salt)-.5);
  float tracery=pin(segment-bend,.007)+.83*pin(segment-.41+.92*bend,.0037);
  float glow=luma(segment-bend,.044);
  float veilLight=sq(.5+.5*sin(5.*a+3.*site.y-4.*clock));
  float rays=pin(sun,.024)*smoothstep(.5,.94,b);
  float cup=cap*(tracery*.18+glow*.038)*(.49+.51*veilLight);
  float wave=.0,flare=.0;
  for(int i=0;i<3;i++){
    float dt=(phase-rain[i].w)*5.42;
    float dist=length(site-rain[i].xyz);
    float hit=step(0.,dt)*exp(-max(dt,0.)*4.9);
    float front=dist-6.2*dt;
    wave+=hit*(luma(front,.12)+.43*luma(front+.34,.073));
    flare+=hit*exp(-1.75*dist);
  }
  float shine=.65*edge+.055*edge*veilLight+.018*glow+.21*rays;
  float crown=.085*pow(.5+.5*sin(18.*a+clock*.91),6.)*smoothstep(.37,.95,b);
  vec3 light=mid*(.007+shine+cup+crown)+hi*(.16*edge+.33*cup);
  light+=mid*(1.06*wave+1.53*flare)+hi*(.54*wave+.63*flare);
  light*=visibility*(gl_FrontFacing?1.:.32);
  light+=mid*.59*border*(1.-stage)*release;
  gl_FragColor=vec4(strength*light,1.);
}`
export const domeInk={vertex:domeVertex,fragment:domeFragment}

const groundVertex=`
varying vec2 pt;
void main(){
  pt=position.xy;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(pt.x,.147,pt.y,1.);
}`
const groundFragment=thread+`
varying vec2 pt;
void main(){
  float radius=length(pt);
  if(radius>4.93)discard;
  float a=atan(pt.x,pt.y+.00001);
  float build=smoothstep(.0,.21,phase);
  float body=smoothstep(.01,.12,phase)*(1.-smoothstep(.73,.981,phase));
  float extent=radius-(.26+2.42*build);
  float ring=pin(extent,.023)+.59*pin(extent+.12,.012)+.37*pin(extent-.082,.007);
  float petals=radius-1.91-.51*cos(8.*a+clock*.53+salt*TAU);
  float lace=pin(petals,.013)+.52*pin(petals+.147,.008);
  float spokes=pin(sin(29.*a-1.61*clock),.067)*(1.-smoothstep(.052,.13,abs(extent)));
  float dots=pow(max(0.,cos(8.*a+clock*.53+salt*TAU)),31.)*luma(extent+.27,.19);
  float stamp=smoothstep(.124,.3,phase)*(.28*lace+.57*spokes+.92*dots);
  float bounce=0.;
  for(int i=0;i<3;i++){
    float speed=(phase-rain[i].w-.017)*6.8;
    float front=radius-4.37*speed;
    bounce+=step(0.,speed)*exp(-1.4*speed)*(pin(front,.045)+.47*luma(front,.18));
  }
  float glimmer=.68+.32*cos(4.*a-3.1*clock);
  float base=.19*exp(-radius*.71)+.24*luma(extent,.24)+.074*exp(-sq(extent*1.18));
  vec3 col=mid*(base+stamp+.61*bounce+ring*.82*glimmer);
  col+=hi*(.19*ring+.15*bounce)*glimmer;
  gl_FragColor=vec4(col*body*strength,1.);
}`
export const groundInk={vertex:groundVertex,fragment:groundFragment}
