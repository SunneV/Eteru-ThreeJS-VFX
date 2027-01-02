import {BufferAttribute,BufferGeometry,InstancedBufferGeometry} from 'three'

// The camera-facing lift used by a glowing sprite becomes a radial offset
// from the tree. The original seed, timing, flicker, flares and sparks stay.
export function bulbs(g,vs){
  const first=vs.indexOf('void main()'),mote=vs.indexOf('vec4 mote(float l)')
  if(mote<0||mote>first||!vs.includes('float twinkle=')||!vs.includes('vec3 out1='))return null
  const head=vs.slice(0,first).replace(/,eye=normalize\([^;]+;/,',eye=out1;')
  if(head.includes('modelViewMatrix')||!head.includes('eye=out1;'))return null
  const geometry=new InstancedBufferGeometry()
  const xyz=[1,0,0,0,0,1,-1,0,0,0,0,-1,0,1,0,0,-1,0],faces=[]
  for(let i=0;i<4;i++)faces.push(4,(i+1)%4,i,5,i,(i+1)%4)
  geometry.setAttribute('position',new BufferAttribute(new Float32Array(xyz),3)).setIndex(faces)
  for(const name of ['seat','trait'])geometry.setAttribute(name,g.attributes[name])
  const vertex=head+`
    varying vec4 rbFlux;
    uniform vec3 body,glow;
    void main(){
      vec4 a=mote(life);
      rbFlux=vec4(0.);
      if(a.w<=0.)return;
      float k=seat.w,shine=1.-.72*hushOf(life*cycle);
      vec3 tone=k<.5?mix(body,glow,.25):k<1.5?vec3(1.,.045,.03):mix(vec3(.18,.45,1.),glow,.15);
      vec3 p=a.xyz+position*a.w*(k<-.5?.95:.45);
      rbFlux=vec4((tone*1.35+glow*.19)*shine,1.);
      gl_Position=modelMatrix*vec4(p,1.);
    }`
  return {geometry,vertex,importance:9,emissive:true}
}

// Keep the seeded garland as a thin triangular cord instead of a billboard.
export function garland(vs){
  const start=vs.indexOf('vec3 surface(vec2 u)')
  if(start<0||!vs.includes('float twist=q*garland.x')||!vs.includes('vec3 garlandAt('))return null
  const geometry=new BufferGeometry(),xyz=[],faces=[],steps=88
  for(let i=0;i<=steps;i++)for(let j=0;j<3;j++){
    const a=2*Math.PI*j/3,k=3*i+j,next=3*i+(j+1)%3
    xyz.push(i/steps,Math.cos(a),Math.sin(a))
    if(i>0)faces.push(k-3,next-3,k,next-3,next,k)
  }
  geometry.setAttribute('position',new BufferAttribute(new Float32Array(xyz),3)).setIndex(faces)
  const vertex=vs.slice(0,start)+`
    varying vec4 rbFlux;
    uniform vec3 glow,body;
    void main(){
      float t=now(),q=position.x,age=t-lampAt(q),twist=q*garland.x*46.+live(t)*.4;
      vec3 p=garlandAt(q,t),outside=normalize(vec3(p.x,.25,p.z)+1e-5);
      float r=.019+.011*abs(sin(twist))+.025*exp(-3.*max(0.,age));
      p+=outside*(.21+position.y*r)+vec3(0.,position.z*r,0.);
      float power=(.53+.48*abs(sin(twist)))*breathOf(t)+2.*exp(-4.5*max(0.,age));
      rbFlux=vec4(mix(body,glow,.55)*power,step(0.,age)*step(0.,leftOf(p.y,.5,t)));
      gl_Position=modelMatrix*vec4(p*size,1.);
    }`
  return {geometry,vertex,importance:3,emissive:true}
}
