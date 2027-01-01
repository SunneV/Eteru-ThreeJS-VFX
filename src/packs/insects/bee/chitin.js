import {frame} from '../../../core/choreography/variation.js'

// All texture coordinates live on the rest pose. Lacquer, fur and compound
// eyes share the sky reflection but have different specular lobes.
export const light=frame+`
vec3 umber(){return uDeep*.57+vec3(.004,.002,.001);}
vec3 honey(){return mix(uBody,uGlow,.21);}
float sky(vec3 n,vec3 v){return pow(max(0.,dot(n,normalize(vec3(.58,.42,-.75)+v))),26.);}
float backlit(vec3 n){return smoothstep(.08,.99,dot(n,vec3(.713,.35,-.602)));}
vec3 lacquer(Hit h,vec3 dye,float rough){
  vec3 n=h.normal,v=h.view;
  float edge=fresnel(n,v,2.95),key=keyed(n);
  vec3 coat=dye*(vec3(.24,.194,.23)+vec3(1.,.87,.77)*key);
  coat+=vec3(.21,.41,.69)*(.21*sky(n,v)+.29*edge*(1.-key)+.034*n.y+.03);
  coat+=uGlow*(.31*gloss(n,v,rough)+edge*(.09+.51*backlit(n)));
  return coat;
}
`

export const cuticle=light+`
float facets(vec2 p){
  p=vec2(1.,1.732)*p;
  vec2 stepSize=vec2(1.,1.732);
  vec2 a=mod(p,stepSize)-.5*stepSize,b=mod(p+.5*stepSize,stepSize)-.5*stepSize;
  vec2 c=dot(a,a)<dot(b,b)?a:b;
  return 1.-smoothstep(.26,.55,max(abs(c.x),dot(abs(c),vec2(.5,.866))));
}
vec3 glass(Hit h){
  vec3 p=h.rest,n=h.normal,v=h.view;
  vec2 q=vec2(p.x-.41*abs(p.z),p.y)*vec2(62.,34.);
  float cell=mix(.72,facets(q),1.-smoothstep(.27,1.22,length(fwidth(q))));
  float edge=fresnel(n,v,3.);
  vec3 ray=reflect(-v,n);
  float top=smoothstep(.03,.93,ray.y);
  float flash=gloss(n,v,180.);
  float glint=pow(max(0.,dot(ray,normalize(vec3(.65,.39,.61)))),122.);
  vec3 c=vec3(.003,.002,.008)+top*vec3(.062,.131,.171);
  c+=mix(vec3(.079,.027,.02),vec3(.009,.051,.082),top)*(.24+.54*edge);
  c*=.53+.67*cell;
  c+=uGlow*(.56*edge*keyed(n)+.14*gloss(n,v,23.));
  return c+vec3(1.34,1.36,1.21)*flash+vec3(.39,.67,.95)*glint;
}
vec4 paint(Hit h){
  float shellPart=floor(h.part+.5);
  vec3 p=h.rest,n=h.normal;
  float noise=lattice(p*44.+uPattern);
  if(shellPart==3.||shellPart==4.)return vec4(glass(h),1.);
  vec3 dark=umber(),c;
  if(shellPart>10.){
    float stripe=(p.x+.078*p.y-.14*p.z*p.z)*4.85+.22+.028*noise+.038*sin(uPattern+p.x*9.);
    float band=fract(stripe);
    float bar=.608+.045*uLayout;
    float gold=smoothstep(.18,.255,band)*(1.-smoothstep(bar,bar+.09,band));
    gold*=smoothstep(-1.54,-1.15,p.x)*(1.-smoothstep(-.659,-.443,p.x));
    float trim=ink(band-.209,.027)*gold;
    vec3 dye=mix(dark+uBody*.021,mix(uBody,uGlow,.18+.21*noise),gold);
    float seam=.64+.36*smoothstep(.025,.168,min(band,1.-band));
    c=lacquer(h,dye*seam,53.)+trim*uGlow*.42;
    c*=.62+.38*smoothstep(.075,.32,abs(p.x+.397));
  }else if(shellPart==0.||shellPart==2.){
    float neck=smoothstep(.018,.21,abs(p.x-.39));
    float nap=lattice(p*vec3(28.,71.,61.)+uPattern);
    float golden=shellPart==0.?.61+.26*noise:.032+.047*nap;
    vec3 pelt=mix(dark,uBody,golden*(.37+.66*nap))*(.48+.52*neck);
    c=lacquer(h,pelt,18.)+uGlow*(.024+.13*keyed(n))*nap;
  }else{
    float amber=shellPart==1.?.071:shellPart==7.?.21:.055;
    c=lacquer(h,dark+uBody*amber*(.55+noise),41.);
    if(shellPart==6.)c+=uBody*.26*ink(fract(p.x*27.)-.23,.068)*smoothstep(1.08,1.25,p.x);
  }
  return vec4(c*(.88+.23*noise),1.);
}
`
export const shin=light+`
vec4 paint(Hit h){
  float noise=lattice(h.rest*vec3(38.,24.,38.)+uPattern);
  float joint=smoothstep(.66,.93,h.rest.y);
  float hair=step(.24,fract(h.part));
  float rib=ink(fract(h.rest.y*9.+noise*.24)-.33,.12);
  float heel=smoothstep(.03,.25,h.rest.y)*(1.-smoothstep(.87,.968,h.rest.y));
  vec3 dye=umber()+uBody*(.014+.1*joint+.045*noise+.033*rib+.24*hair);
  return vec4(lacquer(h,dye,29.)*(.54+.46*heel)+hair*uGlow*.19,1.);
}
`
export const load=light+`
vec4 paint(Hit h){
  if(h.part<5.5)return vec4(lacquer(h,h.part<4.5?umber():honey()*.66,37.),1.);
  vec3 p=h.rest*vec3(52.,24.,59.)+uPattern;
  float dust=lattice(p),meal=strata(.41*p);
  float crumbs=smoothstep(.47,.83,dust);
  float grit=lattice(p*1.73);
  float shade=.25+.75*keyed(h.normal);
  float rim=fresnel(h.normal,h.view,2.5);
  vec3 shell=mix(uBody*vec3(1.,.33,.16),uGlow,.035+.51*meal+.35*crumbs);
  shell*=vec3(1.17,.87,.45)*(.48+.36*dust+.23*grit);
  float loose=step(6.5,h.part);
  shell+=uGlow*.21*bell((uT-uHit+.12)*7.);
  return vec4(shade*shell+uGlow*(.11*rim+.24*crumbs*grit+.18*loose*meal),1.);
}
`
