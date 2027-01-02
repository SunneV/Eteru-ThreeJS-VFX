import {paintAir} from '../../shaders.js'
import {opticalField} from './volume.js'

// Sun and sky in the same rest volume used by the branches. Where a long
// shadow starts outside the box, advance along the ray to its entry face.
const transmission=opticalField+`
  float clearPath(vec3 p,vec3 d){
    vec2 side=voxel.xz*(.5*volumeSize-1.);
    vec2 toFace=(-sign(d.xz)*side-p.xz)/d.xz;
    float t=max(max(toFace.x,toFace.y),0.);
    return lightAt(p+d*t).r;
  }
`

export const shafts=paintAir(transmission,'pow(clearPath(rest,sun),2.)')

export const groundShade=transmission+`
  uniform vec3 sun,heart;
  uniform float natural,gate,radius,time,height;
  varying vec3 rest;
  void main(){
    vec2 p=rest.xz/height;
    float light=clearPath(rest,sun);
    vec3 local=lightAt(rest+vec3(0.,voxel.y*.48,0.));
    float shelter=1.-local.g;
    vec2 offset=(rest.xz-heart.xy)/max(height*.06,heart.z*2.35);
    float contact=max(.81*local.b,.60*exp(-dot(offset,offset)));
    float shadow=(1.-light)*(1.-gate);
    if(max(max(contact,shadow),shelter)<.007)discard;
    float pigment=noise(p*19.+sin(time*.62831853)*.10)*.6+noise(p*53.)*.4;
    float mottled=.67+.33*smoothstep(.28,.65,pigment);
    float a=max(contact,(.65*shadow*mottled+.19*shelter*(1.-gate)));
    a*=(1.-smoothstep(.77,1.,length(rest.xz)/radius))*natural;
    if(a<.004)discard;
    gl_FragColor=vec4(.004,.010,.012,a);
  }
`
