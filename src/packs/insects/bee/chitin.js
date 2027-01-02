import {eyes,light} from '../cuticle.js'
export const cuticle=eyes+`vec4 paint(Hit h){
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
    float textureScale=1.-smoothstep(.009,.031,length(fwidth(p)));
    float fibre=sin(203.*p.y+52.*p.x+5.9*noise);
    float vent=length(vec2((band-.11)*5.31,(p.y+.069)*33.41));
    c*=1.+.117*textureScale*fibre-.77*(1.-smoothstep(.23,.66,vent));
    c+=uGlow*.124*ink(vent-.596,.062)*smoothstep(.128,.261,abs(p.z));
  }else if(shellPart==0.||shellPart==2.){
    float neck=smoothstep(.018,.21,abs(p.x-.39));
    float nap=lattice(p*vec3(28.,71.,61.)+uPattern);
    float golden=shellPart==0.?.61+.26*noise:.032+.047*nap;
    vec3 pelt=mix(dark,uBody,golden*(.37+.66*nap))*(.48+.52*neck);
    c=lacquer(h,pelt,18.)+uGlow*(.024+.13*keyed(n))*nap;
  }else{
    float amber=shellPart==1.?.071:shellPart==7.?.21:.055;
    c=lacquer(h,dark+uBody*amber*(.55+noise),41.);
    if(shellPart==6.){
      float ring=ink(fract((p.x-.311*p.y)*23.)-.25,.109);
      c*=1.-.53*ring;
      c+=uBody*.42*ring*smoothstep(1.04,1.22,p.x);
    }
  }
  return vec4(c*(.88+.23*noise),1.);
}
`
export const shin=light+`
vec4 paint(Hit h){
  float noise=lattice(h.rest*vec3(38.,24.,38.)+uPattern);
  float joint=smoothstep(.66,.93,h.rest.y);
  float hair=step(.24,h.part-floor(h.part+.25));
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
