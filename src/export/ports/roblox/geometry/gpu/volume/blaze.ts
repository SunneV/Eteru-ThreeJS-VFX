import {shells} from './mesh.js'

// FormKit fire shares the exact density and palette across both layouts.
// A standing flame follows its seeded centre, a wall follows the burning line.
function column(fragment){
  const first=fragment.indexOf('vec2 at=spun(wound*up)')
  const last=fragment.indexOf('float x=1.-dot(off,off)',first)
  if(first<0||last<0)return null
  return `
    vec4 f=flames[int(uv.x)/4];
    float up=uv.y*1.35;
    vec3 m=vec3(0.,f.z*breath()*up,0.);
    ${fragment.slice(first,last)}
    vec2 axis=position.xz;
    float band=mod(uv.x,4.);
    float ds=thick*.083;
  `
}

const wall=`
    float x=position.x*3.94;
    float y=uv.y*min(5.,highAt(x)*1.48);
    vec3 m=vec3(x,y,lineAt(x));
    vec2 at=m.xz;
    vec2 axis=vec2(0.,position.z);
    float band=uv.x;
    float ds=mix(.60,.16,min(1.,y/highAt(x)))*.10;
`

export function blaze(source,{uniforms:u,fragmentShader:fs}){
  const first=fs.indexOf('uniform float strength;')
  const last=fs.search(/void (?:main|renderEffect)\(\)/)
  if(first<0||last<=first||!fs.includes('float density(vec3 p)'))return null
  const stalks=u.flames?.value?.filter(f=>f.w>0).length??0
  const basis=stalks?column(fs):u.hearths&&fs.includes('float highAt(float x)')?wall:null
  if(!basis||stalks>5)return null
  const vertex=`
    varying vec4 rbFlux;
    ${fs.slice(first,last)}
    void main(){
      ${basis}
      float low=band*4.*ds;
      float tau=0.,weight=0.,moment=0.;
      vec3 color=vec3(0.);
      for(int i=0;i<4;i++){
        float r=low+ds*(float(i)+.5);
        m.xz=at+axis*r;
        vec3 p=(m-blazeAt)/blazeOf;
        float rho=density(p);
        if(rho<=.001)continue;
        float cut=1.-exp(-rho*ds*strength);
        color+=cut*tint(p,rho,0.);
        weight+=cut;
        tau+=rho*ds*strength;
        moment+=r*cut;
      }
      float dist=mix(low+2.*ds,moment/max(.00001,weight),.65*smoothstep(.0,.08,weight));
      m.xz=at+axis*dist;
      gl_Position=modelMatrix*vec4((m-blazeAt)/blazeOf,1.);
      rbFlux=vec4(${stalks?'.73':'.87'}*color/max(.00001,weight),1.-exp(-tau));
    }`
  const geometry=stalks?shells(source,12,Math.min(45,Math.floor(4600/(48*stalks))),Array(4*stalks).fill(1)):
    shells(source,60,26,[1,1,1])
  return {geometry,vertex}
}

// Preserve the source's physical footprint, including its interior pattern.
export function emberBed(source,{fragmentShader:fragment}){
  const radius=source.parameters?.radius
  if(!(radius>0)||!fragment.includes('gl_FragColor=mark(spot,length(spot)'))return null
  const vertex=`
    varying vec2 spot;
    void main(){
      spot=position.xz*uv.y*${radius.toFixed(5)};
      gl_Position=modelMatrix*vec4(spot.x,0.,spot.y,1.);
    }`
  return {geometry:shells(source,54,23,[1]),vertex,fragment}
}
