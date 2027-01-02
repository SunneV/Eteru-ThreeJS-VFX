import {eyes,light} from '../cuticle.js'

// Match the undercoat and outer guard hairs at the edges of each colour
// patch. Positions are in the insect frame, so the pattern cannot swim.
const coat=`
uniform float uPelt,uLength;
uniform vec4 uTools;
vec3 fibre(vec3 p,float tag,float grain){
  bool tail=tag>10.;
  float x=tail?(p.x+.32)/uLength-.32:p.x;
  vec3 dark=umber()*.51+vec3(.006,.004,.009);
  if(uPelt<.5){
    float border=x+.067*p.y-.116*p.z*p.z+.032*(grain-.5);
    float collar=smoothstep(.058,.093,border)*(1.-smoothstep(.321,.372,border));
    float girdle=smoothstep(-.951,-.899,border)*(1.-smoothstep(-.659,-.623,border));
    float buff=1.-smoothstep(-1.248,-1.164,border);
    float lemon=tail?girdle:tag<.5?collar:0.;
    vec3 c=mix(dark,mix(uBody,uGlow,.066+.264*grain),lemon);
    return mix(c,uGlow*vec3(.951,.967,1.),buff);
  }
  if(uPelt<1.5){
    vec3 red=mix(.71*uBody,vec3(.996,.331,.074),.29+.537*grain);
    float apron=smoothstep(-1.137,-.982,x-.119*p.y);
    float beard=1.-smoothstep(-.28,-.109,p.y);
    float rust=tail?apron*(.557+.42*grain):tag<.5?.754:beard*.428;
    vec3 c=mix(dark,red,rust);
    if(tag>20.){
      float comb=smoothstep(-.472,-.232,p.y);
      vec3 rust=mix(vec3(.091,.009,.014),vec3(.62,.119,.026),comb);
      c=mix(rust,uGlow,(.019+.67*grain*uTools.x)*comb);
    }
    return c;
  }
  float blue=.5+.5*sin(p.z*7.1+p.y*3.47+uPattern);
  return dark+mix(vec3(.006,.014,.032),uBody*.086,blue)*(.29+.728*grain);
}
`

export const shell=eyes+coat+`
vec4 paint(Hit h){
  float tag=floor(h.part+.5);
  vec3 n=h.normal,v=h.view,p=h.rest;
  if(tag==3.||tag==4.)return vec4(glass(h),1.);
  float grain=lattice(p*53.+uPattern);
  float relief=lattice(p*129.);
  float resolved=1.-smoothstep(.007,.026,length(fwidth(p)));
  vec3 c;
  if(tag>10.||tag==0.||tag==2.){
    vec3 dye=fibre(p,tag,grain)*(.599+.462*grain+.176*relief);
    if(tag>10.&&uPelt>1.5){
      float slope=1.-abs(dot(n,v));
      float sheen=smoothstep(-.27,.91,reflect(-v,n).y);
      float pit=smoothstep(.724,.925,relief)*resolved;
      float line=ink(fract(p.x*4.68+.086*p.y)-.064,.041);
      dye=mix(dye,uBody,.026+.114*slope+.126*sheen);
      c=lacquer(h,dye,98.)*(1.-.54*pit-.279*line);
      c+=vec3(.065,.133,.206)*sheen*(.41+.42*grain);
      c+=uGlow*(.174*gloss(n,v,32.)+.183*fresnel(n,v,2.7));
      c+=uBody*.136*ink(fract(p.x*4.68+.086*p.y)-.14,.026);
    }else{
      float nap=sin(p.x*93.+p.y*184.+2.*grain);
      c=lacquer(h,dye,19.)*(.824+.139*nap*resolved+.12*grain);
      c*=.713+.291*smoothstep(.016,.117,abs(p.x-.421));
    }
  }else{
    vec3 dye=umber()+uBody*(tag==7.?.22:tag==1.?.051:.018);
    c=lacquer(h,dye,64.)*(.84+.241*grain);
    if(tag==1.){
      // Catch the seam of the tegula just above the paired sockets.
      float seam=ink(p.y-.247-.139*p.x,.013);
      c+=uBody*(.052+.129*seam+.044*grain)*(.37+.63*keyed(n));
    }
    if(tag==6.){
      float thread=ink(fract((p.x-.244*p.y)*23.)-.25,.089);
      c=mix(c,dye*.29,thread*.79);
      c+=uGlow*.128*thread*smoothstep(.978,1.26,p.x);
    }
    if(tag==7.&&uPelt>1.5){
      float tip=1.-smoothstep(-.643,-.469,p.y);
      vec3 wet=mix(vec3(.054,.154,.431),vec3(.422,.793,.973),tip);
      c=wet*(.511+.627*keyed(n))+.283*uGlow*gloss(n,v,32.);
      c+=uGlow*(.152+.306*tip)*fresnel(n,v,1.63);
    }
    if(tag==8.)c+=uBody*.123*keyed(n);
  }
  return vec4(c,1.);
}
`

export const pile=light+coat+`
vec4 paint(Hit h){
  float tag=floor(h.part),tone=fract(h.part)*2.56;
  vec3 n=h.normal,v=h.view;
  float key=keyed(n),edge=fresnel(n,v,2.8);
  vec3 c=fibre(h.rest,tag,tone)*(.371+.877*tone);
  c*=vec3(.404,.301,.317)+vec3(1.,.945,.851)*key;
  vec3 sky=mix(vec3(.28,.473,.841),uGlow,.527);
  c+=sky*(.024+.119*key)*tone*tone;
  c+=uGlow*edge*(.032+.354*backlit(n)+.078*tone);
  if(uPelt<.5)c*=tag>10.?vec3(.528,.467,.411):vec3(.816,.784,.737);
  if(tag>20.){
    float lip=smoothstep(-.462,-.301,h.rest.y);
    c=mix(vec3(.066,.007,.009)+.126*c,c,lip);
    // The short inner brush darkens below the load. Copper guard hairs
    // pick up grains out to their tips as the abdomen passes the florets.
    float grain=smoothstep(.55,.91,tone)*uTools.x;
    c+=vec3(1.,.476,.081)*grain*(.47+.66*lip);
  }
  return vec4(c,1.);
}
`

export const shins=light+`
uniform float uPelt;
vec4 paint(Hit h){
  float v=h.rest.y;
  float ridge=ink(fract(v*9.)-.334,.084);
  float elbow=ink(v-.861,.041);
  float bone=floor(h.part+.25);
  float hair=step(.24,h.part-bone);
  float tibia=step(1.,bone)*(1.-step(2.,bone));
  float amber=uPelt>1.5?.112:uPelt>.5?.125:.076;
  vec3 dye=umber()*.68+uBody*(amber+.033*ridge+.064*elbow+.26*hair*tibia);
  if(h.part>4.9)dye=mix(umber(),vec3(.11,.097,.192),.164+.24*keyed(h.normal));
  float wax=.711+.336*keyed(h.normal);
  return vec4(lacquer(h,dye,48.)*wax+.114*uGlow*hair+.039*uGlow*elbow,1.);
}
`
