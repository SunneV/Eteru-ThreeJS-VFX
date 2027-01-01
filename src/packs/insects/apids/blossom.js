import {Color} from 'three'
import {frame} from '../../../core/choreography/variation.js'
import {support} from '../../../shared/meadow/cornflower/support.js'
import {pigment} from '../../../shared/meadow/cornflower/pigment.js'
import {freePetal} from '../../../shared/meadow/cornflower/release.js'

// Keep the load-bearing receptacle and its spring. The rays have their own
// edges, rib, camber and drag. Their free ends read a delayed stem sample.
const shape=frame+support+freePetal+`
uniform float uPelt;
vec3 surface(vec2 q){
  float w=q.x*2.-1.,v=q.y,tier=seat.y;
  bool pink=uPelt<.5,cream=uPelt>.5&&uPelt<1.5;
  float edge=sqrt(max(0.,1.-w*w));
  float point=pink?.062*edge-.052*bell(w*7.):cream?.171*edge:.257*edge;
  float s=v*(.94+point-.054*abs(w)+.017*sin(w*9.+seat.w));
  float blades=sin(3.141593*v);
  float span=pink?1.837-.43*tier:cream?1.573-.221*tier:1.482-.427*tier;
  span*=seat.z;
  float spread=pink?.203+.31*sin(1.913*v):cream?.118+.247*sin(1.736*v):.179+.323*blades;
  float width=spread*(13.5/uCount)*(1.-.074*tier);
  float twist=.09*v*v*sin(4.7*seat.x+uPattern);
  float az=seat.x+.046*seat.w+twist;
  vec2 dir=unitAt(az),crossRay=vec2(-dir.y,dir.x);
  float flex=.261*uBloom.z+.836*uBloom.w+dot(dir,uSlope.zw);
  float opening=smoothstep(.094+.088*tier+.057*seat.z,.812+.149*v,uBloom.y);
  float curl=pink?-.082-.203*v*v:cream?.098*sin(3.97*v)+.019:.126*sin(4.52*v)+.046*v;
  float breezeTip=.041*dot(dir,breeze)+.036*sin(5.41*uT-3.74*v+az);
  float pulse=bell((uT-uHit-.066-.282*v-.04*seat.w)*7.91)*uPower;
  float fan=bell((uT-uHit+.568-.084*v)*5.31)*step(1.5,uPelt);
  float flutter=.058*sin(12.81*uT-6.47*v+3.*az)+.033*sin(17.39*uT+w*2.7+az);
  float load=(-.16*pulse-.104*fan+flutter+breezeTip)*v*v;
  float angle=mix(1.426,curl+.074*seat.w+.079*tier,opening)+load;
  float ridge=sin(10.43*w+.81*v+seat.w)*.016+.026*bell(w*7.);
  float cup=(pink?.079:cream?.063:.129)*w*w+.079*w*twist;
  float rocking=.056*w*v*(pulse+fan)*sin(2.74*az);
  float r=.627+.45*(1.-opening)+span*s*cos(angle);
  float y=-.264+.053*tier+span*s*sin(angle)+ridge+cup+rocking+flex*v*v;
  y+=.041*sin(2.82*az+seat.w+v)*s-.036*abs(w);
  vec2 xz=dir*r+crossRay*w*width;
  bool loose=trait.w>1.;
  int k=int(max(0.,trait.w-2.));
  float release=loose?uPeelDrift[k].x:uDuration-1.719+.391*trait.z+.237*tier;
  float age=max(0.,uT-release);
  if(loose&&age>0.)return tumblePetal(xz,y,span,age,k,s);
  float coast=(1.-exp(-1.961*age))*.51;
  float spin=sin(3.91*age+2.6*trait.y+az)*coast;
  xz+=coast*dir*(1.16+.63*seat.w)+crossRay*spin;
  y+=coast*(1.186+.881*w*v)-2.15*(age-coast)+spin*.326;
  return onDisc(xz,y);
}
`

const paint=pigment+`
uniform float uPelt;
vec4 paint(Hit h){
  float v=h.uv.y,w=2.*h.uv.x-1.;
  float cloud=lattice(vec3(6.7*w,4.4*v,h.trait.y+uPattern));
  float grain=lattice(vec3(48.4*w,17.6*v,h.trait.z));
  float age=smoothstep(uDuration-1.323+.277*h.trait.z,uDuration-.179+.134*h.trait.z,uT);
  float erosion=.316*cloud+.287*grain+.193*v+.124*h.trait.w+.079-age;
  if(h.trait.w>1.){
    float index=h.trait.w-2.;
    float fade=smoothstep(uDuration-.952+.103*index,uDuration-.184+.049*index,uT);
    erosion=.241*grain+.161*cloud+.123*h.trait.z+.174*v+.271-fade;
  }
  if(h.pos.y<.012||erosion<0.||uBloom.y<.012)discard;
  float s=v+.062*cloud-.131*abs(w)+.061*h.trait.x;
  vec3 base,mid,tip;
  if(uPelt<.5){
    base=vec3(.044,.002,.048);mid=vec3(.615,.021,.163);
    tip=mix(vec3(.719,.081,.271),vec3(.947,.224,.364),h.trait.y);
  }else if(uPelt<1.5){
    base=vec3(.228,.047,.003);mid=vec3(.914,.769,.58);
    tip=mix(vec3(.704,.448,.516),vec3(.931,.889,.874),h.trait.x);
  }else{
    base=vec3(.099,.009,.021);mid=vec3(.924,.213,.008);
    tip=mix(vec3(.87,.421,.041),vec3(1.,.727,.152),h.trait.y);
  }
  float fold=abs(w+.025*sin(4.81*v+h.seat.w));
  float rib=ink(fold,.024);
  float line=fold*5.33+.143*sin(v*4.11+w)+.143*cloud;
  float vein=ink(fract(line)-.41,.039);
  float branch=ink(fract(line*2.+v*.47+.17*grain)-.22,.047);
  float rim=ink(1.-abs(w),.033)+ink(1.-v,.016);
  vec3 c=mix(base,mid,smoothstep(.032,.545,s));
  c=mix(c,tip,smoothstep(.349,.979,s));
  c*=.639+.231*cloud+.146*grain+.194*vein+.081*branch+.067*h.seat.y;
  c*=1.-.173*fold-.169*ink(fold-.068,.037);
  float silk=gloss(h.normal,h.view,43.)+.397*fresnel(h.normal,h.view,3.);
  vec3 light=mix(tip,vec3(1.,.931,.816),.354);
  c*=shade(h.pos)*(.24+.427*keyed(h.normal)+.143*v);
  c+=light*(.079*rim+.061*silk+.089*rib+.034*vein)*s;
  c+=mix(mid,tip,.49)*bell((uT-uHit-.139-.347*v)*6.)*(.129+.219*vein)*uPower;
  c+=tip*.241*bell(21.*erosion);
  return vec4(c,1.);
}
`

const species={
  bumblebee:['Reflexed rose rays','#e77823','#ffcf69'],
  masonbee:['Cream daisy and blush tips','#eca824','#ffec99'],
  carpenter:['Saffron star and bronze florets','#904530','#ffb33a']
}
export function blossom(form){
  const [name,base,glow]=species[form]
  return {name,shape,paint,droop:true,pollen:{uBody:{value:new Color(base)},uGlow:{value:new Color(glow)}}}
}
