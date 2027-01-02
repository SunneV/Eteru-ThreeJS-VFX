import * as T from 'three'

// Release a spherical sheet of plasma, followed by a slower shock front.
// The same directions drive the displacement, the hot filaments and their
// shadows on the cooling fragments, keeping the surface stable on a seek.
const pulse=`
  uniform vec3 epicentre;
  uniform float since,shockSize,pass;
  varying vec3 local,eyeDirection,faceDirection;
  varying vec2 emission;
`
const vertex=pulse+`
  void main(){
    float t=max(.0,since-pass*.115);
    float k=1.-exp(-(4.9-pass*1.52)*t);
    vec3 n=normalize(position);
    float drift=n2(n.xy*4.+n.z*2.+seed+pass);
    float petal=sin(n.z*8.+seed)*cos(n.y*13.+n.x*5.);
    float radius=(.135+(1.04-pass*.28)*k)*(1.+(.2*drift+.06*petal)*k);
    vec3 p=epicentre+n*shockSize*radius;
    vec4 eye=modelViewMatrix*vec4(p,1.);
    local=n;
    faceDirection=normalMatrix*n;
    eyeDirection=eye.xyz;
    emission=vec2(t,smoothstep(.0,.053,t)*(1.-smoothstep(.085,1.08,t)));
    gl_Position=projectionMatrix*eye;
  }
`
const pixel=pulse+`
  void main(){
    vec3 n=normalize(local);
    float t=emission.x;
    float rim=1.-abs(dot(normalize(eyeDirection),normalize(faceDirection)));
    vec2 p=n.xy*4.+n.z*3.+seed*.62+vec2(-.84,1.)*t+pass;
    float cloud=n2(p)+.37*n2(p*3.+t)+.19*n2(p*8.-t);
    float hot=ridge(cloud-.82,16.)+.34*ridge(cloud-.93,18.);
    float filaments=hot*(.26+.73*rim)+.82*pow(rim,2.4);
    float broken=smoothstep(.14+.8*t,.73+1.04*t,cloud);
    float f=emission.y*(.65*filaments+.34*(1.-pass)*ridge(t-.18,7.))*(.21+broken);
    vec3 colour=mix(ink,hue,sat(.16+.65*cloud+.37*hot));
    colour=mix(colour,pearl,sat(.34*rim+.44*hot+.22*pass));
    gl_FragColor=vec4(colour,f*strength);
  }
`
export function pulsarBurst(effect){
  const {add,options}=effect
  const simple=options.lod>=2||options.quality==='eco'
  const g=new T.SphereGeometry(1,simple?24:56,simple?14:32)
  const pressure=add('Pulsar corona',g,vertex,pixel,11)
  pressure.material.uniforms.pass={value:0}
  const echo=simple?null:add('Pulsar rebound',g,vertex,pixel,11)
  if(echo)echo.material.uniforms.pass={value:1}
  return since=>{
    pressure.visible=since>=0&&since<1.08
    if(echo)echo.visible=since>=.115&&since<1.195
  }
}
