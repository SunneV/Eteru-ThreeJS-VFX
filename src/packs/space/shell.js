import * as T from 'three'
import {cell} from './light.js'
import {maxShots} from './targets.js'
import {surfaceOf,cutOff,guideOf} from './patterns.js'

// A shattered lamina has a centre of mass and barycentric edges of its own.
// Local directions are kept separately so that the highlights stay attached.
function plates(detail){
  const sphere=new T.IcosahedronGeometry(1,detail)
  const pos=sphere.attributes.position,centres=new Float32Array(pos.count*3)
  const corners=new Float32Array(pos.count*3)
  const sum=new T.Vector3(),v=new T.Vector3()
  for(let i=0;i<pos.count;i+=3){
    sum.set(0,0,0)
    for(let j=0;j<3;j++)sum.add(v.fromBufferAttribute(pos,i+j))
    sum.multiplyScalar(1/3)
    for(let j=0;j<3;j++){
      sum.toArray(centres,3*(i+j))
      corners[3*(i+j)+j]=1
    }
  }
  sphere.setAttribute('facetCentre',new T.BufferAttribute(centres,3))
  sphere.setAttribute('corner',new T.BufferAttribute(corners,3))
  return sphere
}

export const fieldSpace=`
  uniform vec3 centre,radii,site,tangent,bitangent;
  uniform vec3 strikeSites[${maxShots}];
  uniform float fieldShots,fieldDelay,explosive;
  uniform float ruptured,feeding,cycle,extent,limit,layer,amplitude,reach,shed;
  varying vec3 vDir,vEye,vNormal,vEdge;
  varying float fragmentAlpha;
`
const vertex=fieldSpace+`
  attribute vec3 facetCentre,corner;
  void main(){
    vec3 n=position;
    float k=distance(n,site),behind=max(0.,age-max(.0,k*.3));
    float t=max(0.,age),pulse=step(0.,age)*sin(21.*behind)*exp(-6.*behind);
    float warp=-.15*pulse*ridge(k,1.9)+.04*step(0.,age)*ridge(k-t*2.15,10.)*exp(-1.7*t);
    float gap=.064+.014*sin(2.*cycle+3.*n.y);
    // Reveal the charged area at the full protective radius, outside the hull.
    vec3 p=n*(1.+warp*amplitude-layer*gap);
    float salt=hash(facetCentre.xy*91.+facetCentre.z+seed);
    float away=length(facetCentre-site);
    float lift=max(.0,age-.025-.33*away-.13*salt)*ruptured;
    float loss=smoothstep(.0,1.29,lift);
    vec3 shift=n-facetCentre;
    vec3 normal=normalize(facetCentre);
    // The rim sheds sideways, the struck facets travel with the shot.
    float punch=ridge(away,2.4);
    vec3 force=normal*(.57+salt*.47)-site*(.36+1.23*punch);
    vec3 spin=normalize(vec3(.1+salt,.66-salt,-.31));
    float angle=lift*(2.+salt*13.);
    vec3 turned=shift*cos(angle)+cross(spin,shift)*sin(angle)+spin*dot(spin,shift)*(1.-cos(angle));
    p+=(turned*(1.-loss)-shift)+force*lift*(1.+1.2*salt)*shed;
    vEdge=corner;
    fragmentAlpha=1.-loss;
    vDir=n;
    vec4 eye=modelViewMatrix*vec4(centre+p*radii,1.);
    vNormal=normalMatrix*(n/radii);
    vEye=eye.xyz;
    gl_Position=projectionMatrix*eye;
  }
`
// A fleet reads the ships first. The bubble answers only around the point
// of contact: its own pattern lights up and runs outwards behind the wave.
// The whole surface shows for the moment in which it breaks.
const struckMask=`
    float shown=.018+.05*rim*rim;
    float front=dist-t*(1.5+.35*reach);
    float lap=activeHit*(exp(-2.4*t)*exp(-2.1*dist*dist)*1.1+exp(-1.9*t)*exp(-16.*front*front)*max(0.,.62-.36*dist));
    for(int i=1;i<${maxShots};i++){
      float since=age-float(i)*fieldDelay;
      if(float(i)>=fieldShots||since<0.)break;
      float gone=length(dir-(strikeSites[i]-centre)/radii);
      float run=gone-since*1.6;
      lap=max(lap,exp(-3.*since)*(exp(-4.4*gone*gone)+max(0.,.5-.3*gone)*exp(-19.*run*run)));
    }
    shown+=max(0.,lap)*(.3+1.1*plate+.9*trace+.35*guide);
    shown=mix(shown,1.,ruptured*activeHit*smoothstep(0.,.05,t));
    shown=max(shown,(1.-smoothstep(.55,1.,extent))*.7*smoothstep(.0,.1,extent));
    f=min(f,1.5+ruptured)*min(1.1,shown);`
function fragment(variant,struckSide){
  return fieldSpace+`
  float line(float d,float w){
    float px=clamp(.65*fwidth(d),.00001,.24);
    return (1.-smoothstep(w,w+px,abs(d)))*min(1.,1.5*w/px);
  }
  void main(){
    vec3 dir=normalize(vDir);
    vec3 axis=vec3(dot(dir,site),dot(dir,tangent),dot(dir,bitangent));
    float dist=length(dir-site);
    float angle=atan(axis.z,axis.y+.00001);
    float phase=cycle+seed;
    vec2 coord=rot(.07*sin(phase)+seed)*axis.yz*inversesqrt(max(.002,1.+axis.x));
    float freq=.88+.26*fract(seed*.973);
    float edgeLight=1.-abs(dot(normalize(vNormal),normalize(vEye)));
    float rim=pow(max(0.,edgeLight),3.);
    float trace=0.,plate=0.,pin=0.;
    { ${surfaceOf(variant)} }
    float cutoff=1.-smoothstep(limit-.024,limit,dist);
    float seam=ridge(dist-limit+.03,68.);
    float noiseCell=n2(coord*12.+polar(phase)*.72);
    float lit=sin(7.*dir.y+TAU*noiseCell*.19-3.*phase)*.5+.5;
    float guide=${guideOf(variant)};
    float t=max(0.,age),activeHit=step(.0,age);
    float travel=t*2.42*sqrt(reach);
    float phaseSlip=feeding*(.041*sin(3.*angle-8.*t+seed)+.035*plate)*smoothstep(.0,.51,dist);
    travel+=phaseSlip;
    float ring=ridge(dist-travel,21.)+.51*ridge(dist-travel+.24,39.);
    float wave=activeHit*exp(-1.56*t)*(ring*2.1+ridge(travel-dist,3.8)*.72);
    float echo=feeding*ridge(dist+t*1.63-2.85,22.)*smoothstep(.65,1.1,t)*(1.-smoothstep(1.7,1.95,t));
    float heat=activeHit*exp(-3.2*t)*ridge(dist,3.65);
    float returnArc=ridge(sin(3.*angle+t*9.+dist*6.+seed),4.)*ridge(dist-.41,2.);
    float inflow=feeding*smoothstep(.19,.62,t)*(1.-smoothstep(1.37,1.96,t));
    float ripple=wave*(.86+.25*explosive)+echo*(.75+.65*trace)+returnArc*inflow;
    heat+=inflow*ridge(dist,6.)*(.44+1.65*ridge(t-1.47,6.));
    // Each secondary round excites the actual point of the curved field.
    // The local wave decays before it reaches the opposite side.
    for(int i=1;i<${maxShots};i++){
      float contactAge=age-float(i)*fieldDelay;
      if(float(i)>=fieldShots||contactAge<0.)break;
      vec3 local=(strikeSites[i]-centre)/radii;
      float radial=length(dir-local);
      float amplitude2=exp(-2.78*contactAge);
      heat+=1.46*amplitude2*ridge(radial,7.);
      float front=radial-contactAge*(1.72+.75*explosive);
      ripple+=amplitude2*(1.49*ridge(front,24.)+explosive*.64*ridge(front+.16,43.));
    }
    float current=.47+.33*lit+.56*guide;
    float f=.023+.12*plate*current+.48*rim+trace*(.17+.59*current)+.92*pin+seam;
    float load=sqrt(amplitude);
    f+=.055*noiseCell+load*(.57*ripple*(.56+.86*plate+1.3*trace)+.94*heat);
    // Stress fractures branch outwards, then seal from their tips.
    float fissure=sin(5.*angle+2.7*noiseCell+dist*3.1+seed);
    float cracks=line(fissure,.035)+.61*line(abs(fissure)-.26,.025)*step(.4,noiseCell);
    float stress=activeHit*smoothstep(.04,.31,t)*(1.-smoothstep(.41,1.31,t));
    float path=cracks*stress*(1.-smoothstep(.25,1.02,dist/reach));
    f+=path*(1.-feeding)*load;
    float aperture=1.-smoothstep(.019,.14,dist);
    float opening=1.-ruptured*smoothstep(.015,.1,t)*aperture;
    float split=min(vEdge.x,min(vEdge.y,vEdge.z));
    f+=ruptured*smoothstep(.04,.31,t)*line(split,.033)*.68;
    float fade=smoothstep(0.,.18,extent);
    float sampled=extent*2.5-.32*noiseCell;
    float assemble=1.-smoothstep(sampled,sampled+.08,dist);
    f+=ridge(dist-sampled,17.);
    if(layer>.5){
      f=.55*rim+.26*guide+.08*plate+.22*pin+.08*trace+.25*ripple;
    }
    ${struckSide?struckMask:''}
    float back=gl_FrontFacing?1.:.46;
    float alpha=min(1.,f*1.2)*cutoff*back*strength*fade*opening*assemble*fragmentAlpha;
    vec3 color=mix(ink,hue,sat(.14+.58*lit+.15*plate+.51*trace+.58*ripple+.28*rim));
    color=mix(color,pearl,sat(.15*rim+.31*pin+.2*guide+.56*ripple+.67*heat+.32*seam+path*.64));
    gl_FragColor=vec4(color,alpha);
  }`
}

// An absorptive patch lies on the shield itself, so its silhouette
// foreshortens with the contact normal and splits with the surrounding facets.
const eclipse=fieldSpace+`
  void main(){
    float dist=length(normalize(vDir)-site);
    float throat=.37+.016*sin(cycle*3.+seed);
    float collapse=ruptured*smoothstep(.02,.35,age);
    float fade=smoothstep(.14,.46,extent)*(1.-collapse)*strength;
    float alpha=(1.-smoothstep(throat-.06,throat+.055,dist))*fade*fragmentAlpha;
    gl_FragColor=vec4(mix(vec3(.002,.0008,.006),ink*.31,smoothstep(.07,throat,dist)),alpha);
  }
`

export function hull(effect,variant){
  const {options,uniforms,add}=effect
  const simple=options.lod>=2||options.quality==='eco'
  const outside=plates(simple?7:options.lod===1?10:15)
  Object.assign(uniforms,{limit:cell(cutOff(variant)),layer:cell(0)})
  const pixel=fragment(variant,options.struckSide)
  const horizon=variant===9?add('Event horizon',outside,vertex,eclipse,6,{blending:T.NormalBlending}):null
  add('Reactive armour',outside,vertex,pixel,8)
  if(!simple&&!options.struckSide){
    const skin=add('Recessed field',outside,vertex,pixel,7)
    skin.material.uniforms.layer=cell(1)
  }
  return horizon
}
