import {Vector3,Vector4} from 'three'

// Natural light. The crown is known as a set of ellipsoids, so sun shadow, sky
// occlusion and light shafts come from the length of leaves a ray crosses.
// Nothing has to be rendered into a shadow map, and the shadow follows the
// variant and the light. The surface model is GGX with a transmitted lobe; the
// result goes through the ACES curve.
export const LOBES=12

export const canopy=`
  #define LOBES ${LOBES}
  uniform vec4 lobeAt[LOBES],lobeSize[LOBES];
  // Metres of foliage between p and the edge of the crown along d.
  float leavesAlong(vec3 p,vec3 d){
    float total=0.;
    for(int i=0;i<LOBES;i++){
      if(lobeSize[i].x<=0.)continue;
      vec3 o=(p-lobeAt[i].xyz)/lobeSize[i].xyz,q=d/lobeSize[i].xyz;
      float a=dot(q,q),b=dot(o,q),e=b*b-a*(dot(o,o)-1.);
      if(e<=0.)continue;
      e=sqrt(e);
      total+=max(0.,(-b+e)/a)-max(0.,(-b-e)/a);
    }
    return total;
  }`

export const surface=`
  vec3 aces(vec3 c){return clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);}
  vec3 shown(vec3 c){c=max(c,vec3(0.));return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
  vec3 skyAt(vec3 d){return mix(vec3(.10,.115,.085),mix(vec3(.62,.72,.80),vec3(.26,.43,.72),clamp(d.y,0.,1.)),smoothstep(-.12,.10,d.y));}
  // Albedo in light, sun visibility and sky visibility in, display colour out.
  vec3 natural_(vec3 albedo,vec3 N,vec3 V,vec3 L,float clear,float open,float rough,float thin){
    vec3 H=normalize(L+V),sunColor=vec3(1.,.88,.66)*4.6;
    float nl=dot(N,L),nv=max(abs(dot(N,V)),.05),nh=max(dot(N,H),0.),a=rough*rough;
    float d=nh*nh*(a*a-1.)+1.,D=a*a/(3.14159*d*d),k=a*.5;
    float G=1./(4.*(max(nl,0.)*(1.-k)+k)*(nv*(1.-k)+k)),F=.04+.96*pow(1.-max(dot(V,H),0.),5.);
    vec3 direct=sunColor*clear*(albedo*max((nl+.25*thin)/(1.+.25*thin),0.)/3.14159*2.+min(D*G*F,1.2)*max(nl,0.)*.5);
    float through=thin*(.35*max(-nl,0.)+.65*pow(max(dot(-V,L),0.),4.));
    direct+=sunColor*clear*through*albedo*vec3(1.15,1.25,.45);
    vec3 R=reflect(-V,N);
    float rim=.04+(1.-rough)*.5*pow(1.-nv,5.);
    vec3 sky=(albedo*(skyAt(N)+vec3(.04,.055,.03))+skyAt(R)*rim*.55)*open;
    return shown(aces(direct+sky*.62));
  }`

export function canopyUniforms({lobes}){
  const at=[],size=[]
  for(let i=0;i<LOBES;i++){
    const l=lobes[i]
    at.push(l?new Vector4(l[0],l[1],l[2],0):new Vector4())
    // Cards reach a little beyond their lobe, but its rim is thin.
    size.push(l?new Vector4(l[3]*.98,l[4]*.98,l[5]*.98,0):new Vector4())
  }
  return {lobeAt:{value:at},lobeSize:{value:size}}
}
export const sunOf=plant=>new Vector3(...plant.light).normalize()
