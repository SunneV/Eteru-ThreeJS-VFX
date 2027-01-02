import {NormalBlending} from 'three'
import {grit,gritTile} from '../../../core/matter/grit.js'
import {flecks,prepare,sheet} from './cutKit.js'

export function water(stage,own){
  const wet=prepare(stage,own)
  wet.uniforms.uGrit={value:gritTile()}
  return wet
}

// The ripples, specular streaks and torn foam travel in material space.
// The two slower octaves survive when the tiny bubbles fall below a pixel.
export const liquid=grit+`
vec4 waterSkin(Hit h,vec3 flow,float air,float film){
  if(h.pos.y<.012)discard;
  vec4 a=grit(flow),b=grit(flow*2.7+1.86*(a.bgr-.5));
  vec4 fine=b;
  #if OCTAVES > 1
    fine=grit(flow*7.4+1.58*(b.bgr-.5));
  #endif
  float fold=a.x*.56+b.z*.31+fine.w*.13;
  vec3 n=normalize(h.normal+.31*(a.xyz-.5)+.19*(b.xyz-.5));
  vec3 ray=reflect(-h.view,n);
  float reflection=fresnel(n,h.view,3.);
  float sky=smoothstep(.03,.94,ray.y);
  float band=bell(11.9*(ray.y-.51+.29*ray.x));
  float caustic=bell(12.*(fold-.45));
  float glimmer=pow(max(0.,dot(ray,normalize(vec3(.33,.51,.76)))),47.);
  float light=unit(.53*sky+.32*fold+.19*caustic+.28*air);
  vec3 water=mix(uDeep*.61,uBody*.86,light*light);
  vec3 sheen=uGlow*(.41*band+.16*reflection+1.23*glimmer+.083*caustic*sky);
  float churn=air+.63*(b.x-.52)+.79*(a.y-.52)+.28*(fine.w-.52);
  float veins=bell(22.*(a.w-.56+.18*b.y));
  float froth=smoothstep(.78,.97,churn+.19*veins);
  float lace=bell(23.*(a.z-.51+.14*(b.w-.5)));
  float bubbles=lace*smoothstep(.43,.88,b.y+.21*fine.w);
  float body=film+.65*(fold-.48);
  float lip=bell(11.*(body-.10))*smoothstep(.0,.74,air+.08);
  vec3 foam=mix(uBody,uGlow,.71+.29*b.w)*(.49+.48*fine.x+.22*reflection);
  vec3 color=mix(water+sheen,foam,unit(froth+lip+bubbles*air*.79));
  color+=uBody*.24*caustic;
  return vec4(color*(.79+.24*uPower),smoothstep(.01,.12,body)*unit(.63+.27*reflection+.41*froth+.27*fold));
}
`

export function waterSheet(stage,name,columns,rows,shape,paint,options={}){
  return sheet(stage,name,columns,rows,shape,liquid+paint,{flat:false,...options})
}

export function spray(stage,name,counts,prelude,motion){
  return flecks(stage,name,counts,motion,`
    vec2 p=vec2(f.x*(1.-.33*f.y),f.y);
    float r=dot(p,p);
    float white=bell(length(p+vec2(.13,.21))*4.9);
    float edge=bell(6.*(r-.61));
    vec3 drop=mix(uBody,uGlow,.21+.51*vTrait.x)+uGlow*(white+.31*edge);
    return vec4(drop*(.75+.21*uPower),outAt(.24,.91,r));
  `,{prelude,blending:NormalBlending,stretch:1.75})
}

// A wave packet spreads after a contact. The variable at the centre is
// the age of this particular pressure front, including its propagation time.
export const ripples=grit+`
vec4 wash(vec2 p,float t,float reach){
  if(t<=0.)return vec4(0.);
  vec4 n=grit(vec3(p*2.84,brush_pattern+t*.15));
  vec4 fine=grit(vec3(p*8.15+n.xy*1.52,brush_pattern-t*.43));
  vec4 broad=grit(vec3(p*1.05,brush_pattern+t*.21));
  float w=length(p)+.49*(broad.y-.5)+.21*(n.x-.5)+.16*(fine.w-.5);
  float front=reach*pickUp(t,2.1);
  float distanceToLip=front-w;
  float pulse=outAt(.2,1.79,t);
  float gloss=bell(9.7*distanceToLip)*pulse;
  float waves=.5+.5*cos(13.45*w-9.17*t+.84*n.z);
  float foam=bell(3.2*distanceToLip)*smoothstep(.37,.91,n.w+.25*fine.y)*(.24+.52*pulse);
  float skin=smoothstep(-.17,.23,distanceToLip)*outAt(.53,1.06,w/reach+.04*waves);
  float breakUp=smoothstep(.13,.46,.54*broad.w+.39*n.z+.21*waves+.24*pulse);
  float shine=unit(.53*waves+.24*gloss+.49*foam+.31*n.y);
  vec3 color=mix(uDeep*.6,uBody,shine)*(.42+.51*fine.x)+uGlow*(foam+.41*gloss+.093*pow(waves,6.));
  return vec4(color,unit(.73*skin+foam+.48*gloss)*breakUp*smoothstep(.0,.056,t));
}
`
