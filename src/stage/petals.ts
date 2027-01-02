import * as T from 'three'
import {fxMaterial} from '../core/material.js'

// Petals that come down like leaves, lie down on the water and drift there.
// Every place follows from the second alone, so a scene can jump to any moment.
const FALL=2.6,HEIGHT=3.4
const smooth=(a,b,x)=>{const u=Math.min(1,Math.max(0,(x-a)/(b-a)));return u*u*(3-2*u)}

// One petal of about its own length: narrow at the foot, round at the end, hollow like a spoon.
function leaf(){
  const g=new T.PlaneGeometry(1,1,8,10),p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const u=p.getX(i)*2,v=p.getY(i)+.5,wide=.46*Math.sin(Math.PI*Math.min(1,.12+.80*v**.85))**.8*(1-.10*Math.exp(-(((v-1)/.06)**2))*Math.exp(-((u/.22)**2)))
    const edge=v-.035*u*u*v
    p.setXYZ(i,u*wide,.13*u*u*(.35+v)+.16*(v-.45)**2+.022*Math.sin(u*5+v*7)*v,.5-edge)
  }
  g.computeVertexNormals()
  return g
}

export function createPetals(list,colours=['#780c37','#f22554','#ffbaa1']){
  const uniforms={deep:{value:new T.Color(colours[0])},full:{value:new T.Color(colours[1])},pale:{value:new T.Color(colours[2])}}
  const mesh=new T.InstancedMesh(leaf(),fxMaterial({side:T.DoubleSide,uniforms,vertex:`
varying vec2 at;varying vec3 n,eye;varying float own;
void main(){
  at=uv;own=float(gl_InstanceID);
  vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
  n=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);eye=cameraPosition-p.xyz;
  gl_Position=projectionMatrix*viewMatrix*p;
}`,fragment:`
varying vec2 at;varying vec3 n,eye;varying float own;
uniform vec3 deep,full,pale;
void main(){
  vec3 m=normalize(n),e=normalize(eye);
  if(dot(m,e)<0.)m=-m;
  float u=at.x*2.-1.,v=at.y,veins=.5+.5*sin(u*26./(.35+v)+sin(v*9.+own)*1.2),rim=smoothstep(.86,1.,max(abs(u),v));
  float light=.34+.66*max(0.,dot(m,normalize(vec3(-.4,.85,.35)))),glance=pow(1.-abs(dot(m,e)),3.);
  // The light of the sky lies in the hollow, the edge is thin enough to shine through.
  vec3 c=mix(deep*.6,full,smoothstep(-.05,.95,v)*(.62+.38*veins)*(1.-.35*exp(-u*u*18.)))*light*.92;
  c=mix(c,pale*.8,rim*.5)+pale*glance*.16;
  gl_FragColor=vec4(c,1.);
}`}),list.length)
  mesh.name='Petals';mesh.frustumCulled=false
  const m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),p=new T.Vector3(),s=new T.Vector3()
  // `lift(x, z, t)`: how far the water stands up at a place.
  function update(t,lift:(x:number,z:number,t:number)=>number=()=>0){
    list.forEach(([x,z,at,size=.34],i)=>{
      const left=at-t,a=i*2.4+1,air=smooth(0,.55,left),k=Math.max(0,left)/FALL
      if(left>FALL){mesh.setMatrixAt(i,m.makeScale(0,0,0));return}
      const swing=Math.sin(left*3.1+a)*air,turn=a*1.7+.10*Math.sin(t*.5+a)+k*2.2
      // On the water the wind pushes it slowly along.
      const drift=Math.max(0,-left)*.02
      p.set(x+.42*swing*Math.cos(a)+drift,.014+HEIGHT*k*(.75+.25*k)+.10*Math.abs(swing)+(1-air)*lift(x,z,t),z+.42*swing*Math.sin(a)+drift*.6)
      const rock=(1-air)*(.05*Math.sin(t*1.7+a)+.5*(lift(x+.12,z,t)-lift(x-.12,z,t))/.24)
      q.setFromEuler(e.set(.95*Math.cos(left*3.1+a)*air*Math.sin(a)+rock,turn,-.95*Math.cos(left*3.1+a)*air*Math.cos(a)+rock*.6,'YXZ'))
      mesh.setMatrixAt(i,m.compose(p,q,s.setScalar(size*(.86+.28*((i*.618)%1)))))
    })
    mesh.instanceMatrix.needsUpdate=true
  }
  return {mesh,update,dispose(){mesh.geometry.dispose();mesh.material.dispose();mesh.dispose();mesh.removeFromParent()}}
}
