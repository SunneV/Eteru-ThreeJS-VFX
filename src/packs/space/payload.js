import * as T from 'three'
import {pathCode} from './trajectory.js'

export const headVertex=pathCode+`
  varying vec2 uv0;
  varying vec3 data;
  void main(){
    float slot=mod(lane.x,count), muzzle=step(count,lane.x);
    float t=age-slot*delay;
    vec2 uv=vec2(2.*position.x-1.,position.y);
    float born=smoothstep(-.54,-.035,t+travel);
    float flame=born*(1.-smoothstep(.0,.24,t+travel));
    float size=weight*2.35;
    if(shape==PLASMA||shape==SOLAR||shape==VOIDSTAR||shape==PULSAR)size=1.48;
    if(shape==CRESCENT)size=1.55;
    if(shape==RAIL||shape==PULSE)size=.62;
    if(missile())size=calibre*.56;
    if(isBeam())size=.9;
    vec3 p=spine(t,slot,0.);
    if(missile())p=motor(p,t,slot);
    float brightness=smoothstep(-.09,.025,t+travel)*residual(t);
    if(isBeam())brightness=step(0.,t+travel)*(1.-smoothstep(.27,.64,t-pierce*breach));
    if(muzzle>.5){
      p=launch;
      size=.34+born*.97;
      brightness=isBeam()?born*(1.-smoothstep(.24,.56,t)):flame;
    }
    vec4 eye=modelViewMatrix*vec4(p,1.);
    eye.xy+=uv*size*pixelScale();
    gl_Position=projectionMatrix*eye;
    uv0=uv;
    data=vec3(brightness,muzzle,lane.y);
  }
`
export const headPixel=`
  uniform int shape;
  varying vec2 uv0;
  varying vec3 data;
  void main(){
    float d=length(uv0);
    float phi=atan(uv0.y,uv0.x+.00001)+seed*.13;
    float veins=n2(vec2(d*4.-seconds*2.,sin(phi*3.-seconds*1.6)+seed));
    float spin=phi*4.-seconds*3.;
    float tear=.012*sin(spin)+.053*(veins-.5);
    float r=d+tear;
    float f=.5*ridge(d,4.)+2.7*ridge(d,12.);
    float spikes=pow(abs(cos(phi*2.+seconds*1.7)),15.)*ridge(d,5.3);
    vec3 dye=mix(hue,pearl,sat(f*.67));
    if(data.y>.5){
      f+=spikes+ridge(d-.34,42.)*.52;
    }else if(shape==6||shape==7||shape==14){
      // Uneven plasma filaments orbit a hotter core. Solar ejecta billow
      // outward while the magnetically confined globe draws its rim in.
      float flux=shape==7?1.:shape==14?.17:.54;
      float sun=n2(vec2(sin(phi*4.+seconds)*2.,d*5.-3.*seconds+seed));
      float flare=pow(sun,2.)*flux;
      float contour=r-.36-.12*flare;
      float curl=sin(phi*3.-seconds*4.+d*12.+veins*3.);
      float coils=ridge(curl,5.)*ridge(r-.34,5.);
      float core=ridge(d,6.);
      float surface=ridge(contour,23.)+.51*ridge(contour+.11,13.);
      f=core*1.35+.38*veins*ridge(r-.23,4.)+surface*.7+coils*.95;
      f+=flare*ridge(r-.44,3.8)*1.6+.32*spikes;
      dye=mix(ink,hue,sat(.27+.66*surface+.65*veins+.52*coils));
      dye=mix(dye,pearl,sat(core*1.43+.56*coils+.46*flare));
    }else if(shape==11){
      f=(ridge(r-.33,23.)+ridge(d-.35,6.)*.42+spikes)*smoothstep(.19,.28,d);
      dye=mix(hue,pearl,sat(f-.38));
    }else if(shape==13){
      f=.37*f+.41*spikes;
      dye=mix(hue,pearl,sat(f));
    }else f+=spikes*.62;
    gl_FragColor=vec4(dye,f*data.x*strength*(1.-smoothstep(.7,1.,d)));
  }
`

// A finned, faceted body remains legible from the flanks, at both LODs.
export function airframe(count){
  const vertices=[],shade=[]
  function face(a,b,c,light){
    vertices.push(...a,...b,...c)
    shade.push(light,light,light)
  }
  const ends=[[-.61,.092],[-.55,.09],[-.52,.118],[-.46,.125],[-.4,.099],[-.31,.10],
    [-.285,.089],[.09,.089],[.11,.099],[.16,.093],[.22,.087],[.29,.061],[.34,.056],[.44,0]]
  const vertex=(i,j)=>[ends[i][0],Math.cos(j*Math.PI/4)*ends[i][1],Math.sin(j*Math.PI/4)*ends[i][1]]
  for(let i=0;i<ends.length-1;i++)for(let j=0;j<8;j++){
    const a=vertex(i,j),b=vertex(i,j+1),c=vertex(i+1,j+1),d=vertex(i+1,j)
    const light=.5+.5*Math.cos((j+.5)*Math.PI/4)
    const coat=i===0||i===3||i===5||i===7||i===11?.36:1
    const f=i===1||i===8?1:i===12?1.2:coat*(.04+.83*light*light)
    face(a,b,c,f);face(a,c,d,f)
  }
  for(let j=0;j<4;j++){
    const y=Math.cos(j*Math.PI/2),z=Math.sin(j*Math.PI/2)
    face([-.53,.06*y,.06*z],[-.57,.24*y,.24*z],[-.23,.06*y,.06*z],.15)
    face([-.57,.24*y,.24*z],[-.49,.24*y,.24*z],[-.23,.06*y,.06*z],1)
    face([.01,.066*y,.066*z],[-.053,.14*y,.14*z],[.13,.066*y,.066*z],.26)
  }
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('paint',new T.Float32BufferAttribute(shade,1))
  const lanes=new Float32Array(count*4)
  for(let i=0;i<count;i++)lanes[i*4]=i
  g.setAttribute('lane',new T.InstancedBufferAttribute(lanes,4))
  g.instanceCount=count
  return g
}
export const hullVertex=pathCode+`
  attribute float paint;
  varying float shade;
  varying vec3 panel;
  void main(){
    float t=age-lane.x*delay;
    vec3 p=spine(t,lane.x,0.);
    vec3 forward=directionAt(t,lane.x);
    vec3 z=normalize(cross(forward,up));
    vec3 y=cross(z,forward);
    float visible=step(-travel,t)*step(t,pierce*breach);
    p+=visible*bodyScale()*(forward*(position.x-.44)+position.y*y+position.z*z);
    shade=paint;
    panel=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`
export const hullPixel=`
  varying float shade;
  varying vec3 panel;
  void main(){
    float keel=abs(panel.y);
    float slot=(1.-smoothstep(.012,.019,keel))*step(-.255,panel.x)*step(panel.x,.06);
    float stripe=step(.51,fract((panel.x+.25)*14.))*slot;
    vec3 metal=mix(vec3(.012,.019,.036),vec3(.77,.85,1.),shade*shade);
    metal=mix(metal,ink*.37,slot);
    metal+=hue*stripe*1.15;
    vec3 paint=mix(metal,hue*1.4,step(.91,shade));
    gl_FragColor=vec4(mix(paint,ink*.49,step(1.11,shade)),1.);
  }
`

// Depth from the sphere hides the tail and far side of the accretion rings.
export const coreVertex=pathCode+`
  varying float limb;
  void main(){
    float q=age-pierce*breach;
    float collapse=(1.+1.47*smoothstep(-.06,.185,q))*(1.-smoothstep(.21,.56,q));
    float live=smoothstep(-.09,.025,age+travel)*collapse;
    vec3 p=spine(age,0.,0.)+position*unitSize*live;
    vec4 eye=modelViewMatrix*vec4(p,1.);
    limb=1.-abs(dot(normalize(normalMatrix*normal),normalize(eye.xyz)));
    gl_Position=projectionMatrix*eye;
  }
`
export const corePixel=`
  varying float limb;
  void main(){
    float rim=max(.0,limb);
    gl_FragColor=vec4(mix(vec3(.001),hue,pow(rim,2.4))+pearl*pow(rim,8.),1.);
  }
`
