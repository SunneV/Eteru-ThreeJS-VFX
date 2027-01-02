import {strips} from './light.js'

// Matter spirals into the core first. The same filaments reverse direction
// at collapse, and two inclined wavefronts run out ahead of the ejecta.
const infall=`
  varying vec4 energy;
  vec3 arcAt(float u){
    float angle=lane.x*2.399963+seed;
    float t=max(.0,since);
    float sweep=mix(.7,1.42,lane.y);
    float lag=(1.-u)*.157;
    float q=max(0.,t-lag);
    float collapse=smoothstep(.04,.53,q);
    float release=max(0.,q-.53);
    float burst=1.-exp(-5.3*release);
    float r=(1.-collapse)*(1.47+.58*lane.z)+burst*(1.5+.97*lane.w);
    float a=angle+u*3.16*sweep+collapse*6.+release*1.22;
    float tilt=(lane.w-.5)*1.45+.53;
    vec3 n=outward*cos(tilt)+across*sin(tilt);
    vec3 axis=normalize(cross(n,upward));
    vec3 arm=axis*cos(a)+upward*sin(a);
    float lift=.26*sin(2.*a+lane.x)*r+burst*(lane.z-.5)*.49;
    return epicentre+shockSize*(arm*r+n*lift);
  }
  void main(){
    float u=position.x,edge=position.y;
    vec3 p=arcAt(u);
    vec4 eye=modelViewMatrix*vec4(p,1.);
    vec2 d=(modelViewMatrix*vec4(p-arcAt(u-.003),0.)).xy;
    float t=max(0.,since);
    float pulse=ridge(t-.596,7.);
    float width=shockSize*(.014+.033*lane.z+.033*pulse)*smoothstep(.0,.79,u);
    eye.xy+=normalize(vec2(-d.y,d.x)+vec2(.0001))*edge*width*length(modelViewMatrix[1].xyz);
    gl_Position=projectionMatrix*eye;
    float live=smoothstep(.0,.106,t)*(1.-smoothstep(.66,1.29,t));
    energy=vec4(u,edge,live,pulse);
  }
`
const sweep=`
  varying vec4 energy;
  void main(){
    float t=since-.51-lane.x*.072;
    float wave=1.-exp(-5.14*max(.0,t));
    float theta=TAU*position.x,edge=position.y;
    float tilt=mix(.88,-.27,lane.x);
    vec3 wing=normalize(outward*sin(tilt)+across*cos(tilt));
    vec3 dir=wing*cos(theta)+upward*sin(theta);
    float r=(2.25-lane.x*.36)*wave+.081*edge;
    vec3 p=epicentre+shockSize*(r*dir+outward*.12*wave);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    float live=smoothstep(.0,.037,t)*(1.-smoothstep(.075,.73,t));
    energy=vec4(.85,edge,live,.63+.34*sin(theta*7.+t*9.));
  }
`
const flux=`
  varying vec4 energy;
  void main(){
    float edge=abs(energy.y);
    float light=ridge(edge,4.)+ridge(edge,13.)*1.18;
    float taper=smoothstep(.0,.88,energy.x)*(1.-smoothstep(.94,1.,energy.x));
    vec3 color=mix(hue,pearl,sat(ridge(edge,5.)*.46+.65*energy.w));
    gl_FragColor=vec4(color,light*energy.z*taper*(.78+.54*energy.w)*strength);
  }
`
export function singularity(effect,shared){
  const {add,options,seed}=effect
  const simple=options.lod>=2||options.quality==='eco'
  const draw=add('Accretion streams',strips(simple?9:19,simple?24:56,seed+65),shared+infall,flux,12)
  const waves=add('Collapse wave',strips(2,simple?48:112,seed+67),shared+sweep,flux,12)
  return since=>{
    draw.visible=since>=0&&since<1.29
    waves.visible=since>=.51&&since<1.32
  }
}
