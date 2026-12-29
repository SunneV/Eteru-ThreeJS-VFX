// The light every part of the dragon and of its storm stands in: the moon, the
// sky, one flash of lightning at a time and the light it carries in itself.
// All parts share these uniforms, so a flash in a cloud lies on every scale.
export const lightUniforms=()=>({
  // Place and strength of the lightning, the same of the light on the ground.
  uFlash:{value:[0,0,0,0]},uLamp:{value:[0,1,0,0]},
  // Seconds of the take, how far the charge has climbed from the tail to the
  // head (0 to 1), how bright it burns.
  uT:{value:0},uCharge:{value:0},uBurn:{value:0},
  // Fronts of light that run out over the wings, see pulse.js.
  // `uBare`: how much of it stands free: arcs do not shine through smoke.
  uBare:{value:1},uFront:{value:[0,0,0]},uFrontPower:{value:[0,0,0]}
})
export const light=`
uniform vec4 uFlash,uLamp;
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
  // Black, but not a hole in the picture: the sky lies on all of it.
  tone*=1.6;
  float nv=clamp(dot(n,v),0.,1.),power=mix(9.,120.,shine*shine),fine1=1.-smoothstep(.10,.42,fwidth(nv)),edge=pow(max(0.,1.-nv),4.)*fine1;
  vec3 col=tone*(MOONLIGHT*3.3*max(0.,dot(n,MOON))*hid+mix(vec3(.105,.100,.100),vec3(.33,.38,.46),.5+.5*n.y)*hid*2.1);
  float s=pow(max(0.,dot(n,normalize(MOON+v))),power)*(power+8.)*.018;
  col+=MOONLIGHT*s*(.02+.08*shine+.4*edge)*hid;
  // The sky behind it runs along its outline.
  vec3 r=reflect(-v,n);
  col+=vec3(.30,.40,.55)*(.025+1.3*edge)*smoothstep(-.5,.7,r.y)*(.25+.75*shine)*hid;
  // The bright edge of the clouds behind it: it draws the whole of its outline.
  col+=vec3(.36,.45,.58)*pow(max(0.,1.-nv),2.3)*mix(.35,1.,fine1)*(.22+.40*smoothstep(-.5,.6,n.y))*(.45+.55*hid);
  vec3 f=normalize(uFlash.xyz-pos);
  float a=reaches(uFlash,pos,26.);
  a/=1.+.24*a;
  float fs=pow(max(0.,dot(n,normalize(f+v))),power*.7)*(power+8.)*.02;
  col+=flashTone()*a*(tone*2.0*max(0.,dot(n,f))+fs*(.015+.060*shine)+.30*edge*edge*smoothstep(-.4,.7,dot(-v,f)));
  vec3 g=normalize(uLamp.xyz-pos);
  float b=reaches(uLamp,pos,5.)*smoothstep(1.1,2.8,distance(uLamp.xyz,pos)),gs=pow(max(0.,dot(n,normalize(g+v))),power*.5)*(power+8.)*.02;
  col+=mix(body,glow,.22)*b*(tone*3.4*max(0.,dot(n,g))+gs*(.05+.14*shine));
  return col;
}
`
