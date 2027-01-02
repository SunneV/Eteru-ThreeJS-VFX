// The light every part of the dragon and of its storm stands in: the moon, the
// sky, one flash of lightning at a time and the light it carries in itself.
// All parts share these uniforms, so a flash in a cloud lies on every scale.
export const lightUniforms=()=>({
  // Place and strength of the lightning, the same of the light on the ground.
  uFlash:{value:[0,0,0,0]},uLamp:{value:[0,1,0,0]},
  // The heart of the storm: a light deep in the cloud that never goes out.
  uHeart:{value:[0,0,0,0]},
  // Seconds of the take, how far the charge has climbed from the tail to the
  // head (0 to 1), how bright it burns.
  uT:{value:0},uCharge:{value:0},uBurn:{value:0},
  // Fronts of light that run out over the wings, see pulse.js.
  // `uBare`: how much of it stands free: arcs do not shine through smoke.
  uBare:{value:1},uFront:{value:[0,0,0]},uFrontPower:{value:[0,0,0]}
})
export const light=`
uniform vec4 uFlash,uLamp,uHeart;
uniform float uT,uCharge,uBurn;
uniform vec3 deep,body,glow,uFront,uFrontPower;
// How bright a front is at a place, 0 the shoulder and 1 the tips: a hard edge
// ahead, a long glow behind it.
float waveAt(float d){vec3 x=uFront-d;return dot(uFrontPower,exp(-x*x*170.)+.30*exp(-max(x,0.)*4.6)*step(0.,x));}
const vec3 MOON=vec3(-.459,.788,.410);
const vec3 MOONLIGHT=vec3(.74,.84,1.0);
// Black hide under a cold sky: what it gives back is steel, not blue. The blue
// belongs to the lightning alone.
const vec3 NIGHT=vec3(.66,.76,.94);
vec3 flashTone(){return mix(vec3(.55,.70,1.),glow,.35);}
// Strength of a lamp at a place, soft near by.
float reaches(vec4 lamp,vec3 pos,float far){vec3 d=lamp.xyz-pos;return lamp.w/(1.+dot(d,d)/(far*far));}
// tone: colour of the matter, shine: 0 leather, 1 wet stone, hid: how much of
// the sky a fold keeps out.
vec3 lit(vec3 tone,vec3 n,vec3 v,vec3 pos,float shine,float hid){
  // Black and wet from the rain: hardly any light stays on it, the sky runs
  // over it in streaks.
  tone*=1.12;
  float nv=clamp(dot(n,v),0.,1.),power=mix(9.,120.,shine*shine),fine1=1.-smoothstep(.10,.42,fwidth(nv)),edge=pow(max(0.,1.-nv),4.)*fine1;
  vec3 col=tone*(MOONLIGHT*3.3*max(0.,dot(n,MOON))*hid+mix(vec3(.058,.070,.098),vec3(.27,.35,.48),.5+.5*n.y)*hid*1.75);
  // Where a scale is as small as a pixel it would be a row of white beads.
  float h1=dot(n,normalize(MOON+v)),calm=1.-smoothstep(.02,.20,fwidth(h1)),film=calm*pow(max(0.,h1),mix(60.,240.,calm));
  col+=MOONLIGHT*film*(.10+1.05*shine*shine)*hid;
  float s=pow(max(0.,dot(n,normalize(MOON+v))),power)*(power+8.)*.018;
  col+=MOONLIGHT*s*(.02+.08*shine+.4*edge)*hid;
  // The sky behind it runs along its outline.
  vec3 r=reflect(-v,n);
  float broken=.5+.5*sin(r.x*7.+2.*sin(r.z*5.))*sin(r.z*6.+1.7*sin(r.x*4.+r.y*3.));
  col+=vec3(.26,.40,.62)*(.022+.085*broken*broken*broken+1.3*edge)*smoothstep(-.5,.7,r.y)*(.25+.75*shine)*hid;
  // The bright edge of the clouds behind it: it draws the whole of its outline.
  col+=vec3(.36,.45,.58)*pow(max(0.,1.-nv),3.6)*mix(.30,1.,fine1)*(.20+.52*smoothstep(-.5,.6,n.y))*(.12+.88*hid);
  vec3 f=normalize(uFlash.xyz-pos);
  float a=reaches(uFlash,pos,26.);
  a/=1.+.24*a;
  float fs=pow(max(0.,dot(n,normalize(f+v))),power*.7)*(power+8.)*.02;
  col+=flashTone()*a*(tone*2.0*max(0.,dot(n,f))+fs*(.015+.060*shine)+.30*edge*edge*smoothstep(-.4,.7,dot(-v,f)));
  // What glows in the cloud behind it burns round its outline.
  vec3 h=normalize(uHeart.xyz-pos+1e-4);
  col+=vec3(.46,.66,1.)*uHeart.w*(tone*1.6*max(0.,dot(n,h))+(.62*edge+.10*pow(max(0.,1.-nv),2.2)*fine1)*smoothstep(-.25,.75,dot(-v,h))*(.25+.75*hid));
  vec3 g=normalize(uLamp.xyz-pos);
  float b=reaches(uLamp,pos,5.)*smoothstep(1.1,2.8,distance(uLamp.xyz,pos)),gs=pow(max(0.,dot(n,normalize(g+v))),power*.5)*(power+8.)*.02;
  col+=mix(body,glow,.22)*b*(tone*3.4*max(0.,dot(n,g))+gs*(.05+.14*shine));
  return col;
}
`
