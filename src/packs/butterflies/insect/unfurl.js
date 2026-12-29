import {DataUtils} from 'three'

// A vein is a chain of soft sections. Pressure travels outwards, unfolding a
// half turn of membrane on each side of the thorax. Store integrals along the
// span, not a pose per mesh vertex. Even the coarse mesh samples the same vein.
const sections=8,rows=sections+1
export const railRows=2+4*rows
export const rate=60
const substeps=4,dt=1/(rate*substeps)
const clamp=x=>Math.min(1,Math.max(0,x))
const ramp=x=>{const t=clamp(x);return t*t*(3-2*t)}
const {fromHalfFloat:read,toHalfFloat:half}=DataUtils

function vein({record,own},outline,launch,wing){
  const hind=wing>>1,side=wing%2?1:-1
  const rim=hind?outline.hind:outline.fore
  const reach=own.size*Math.max(...rim.map(([x,y])=>Math.hypot(x,y)))
  const load=(.68+.26*outline.build+.067*outline.train)*reach/3
  const span=launch-record.birth
  const skew=side*.013*Math.sin(own.pattern+2.7*hind)
  const start=record.birth+span*(.086+.091*hind)+skew
  const nodes=Array.from({length:sections},(_,j)=>{
    const u=(j+.5)/sections
    const a=Math.PI*u
    const length=(1.61-.22*hind)*own.size/sections
    return {u,dx:length*Math.cos(a),dz:length*Math.sin(a),
      delay:start+span*(.326*u+.065*u*u),mass:load*(1.16-.46*u),
      pressure:0,rate:0,drop:0,speed:0}
  })
  return {nodes,span,load,reach}
}

function integrate(nodes,t,span,drive){
  // Wet cuticle yields readily. Rising pressure stiffens each vein.
  // Coupling is evaluated at the old positions before any node moves.
  for(let j=0;j<sections;j++){
    const n=nodes[j],prev=nodes[j-1],next=nodes[j+1]
    const pressure=ramp((t-n.delay)/(.294*span))
    const pull=pressure-n.pressure
    const stiffness=1150+880*pressure
    n.rate+=dt*(stiffness*pull-2*.86*Math.sqrt(n.mass*stiffness)*n.rate)/n.mass
    const local=prev?prev.drop:0,outer=next?next.drop:n.drop
    const flex=285+194*n.pressure
    const tension=1100*(outer+local-2*n.drop)
    const drag=(15+1.6*Math.abs(n.speed))*n.speed
    const force=n.u*n.u*(drive-9.81)*n.pressure
    n.speed+=dt*(tension-flex*n.drop-drag+n.mass*force)/n.mass
  }
  for(const n of nodes){
    n.pressure=clamp(n.pressure+dt*n.rate)
    n.drop+=dt*n.speed
  }
}

// Match flapAt() exactly, including durations between two 60 Hz ticks.
export function sampleTrack(track,t,duration,row,lane){
  const u=clamp(t/duration)*(track.width-1)
  const f=Math.min(Math.floor(u),track.width-2)
  const base=4*(row*track.width+f)+lane
  const a=read(track.data[base]),b=read(track.data[base+4])
  return a+(b-a)*(u-f)
}

export function bakeVeins(scene,outline,launch,track,n,data){
  const start=Math.max(0,Math.floor(scene.record.birth*rate)-1)
  for(let wing=0;wing<4;wing++){
    const {nodes,span,reach,load}=vein(scene,outline,launch,wing)
    const row=2+wing*rows
    const flap=i=>sampleTrack(track,i/rate,scene.duration,2*wing,0)
    let previous=0
    for(let f=start;f<n;f++){
      const speed=(flap(f+1)-flap(f))*rate
      // Inertial load at stroke reversal and aerodynamic drag oppose
      // motion. A free edge trails the leading one, then settles under
      // weight. The hinge already carries the main spanwise torsion.
      const drive=-reach*(.032*(speed-previous)*rate+.091*speed*Math.abs(speed))/load
      previous=speed
      for(let j=0;j<substeps;j++)integrate(nodes,f/rate+(j+1-substeps)*dt,span,drive)
      let x=0,z=0,open=0
      data[4*(n*row+f)+2]=half(nodes[0].pressure)
      for(let j=0;j<sections;j++){
        const a=nodes[j],wet=1-a.pressure
        x+=a.dx*wet
        z+=a.dz*wet
        open+=a.pressure
        const base=4*((row+j+1)*n+f)
        data[base]=half(x)
        data[base+1]=half(z)
        data[base+2]=half(open/(j+1))
        data[base+3]=half(a.drop)
      }
    }
  }
}

export const furl=`
vec3 unroll(vec3 sheet,vec2 uv,float k,int wing,float t,float hingeX){
  float s=clamp(uv.x,0.,1.),v=clamp(uv.y,0.,1.);
  vec4 vein=railAt(t,2.+float(wing)*${rows}.+s*${sections}.);
  float wet=1.-vein.z;
  // The actual pigmented sheets meet on the front seam. The longer
  // forewings cap the shorter pair. Pleats smooth out from root to rim.
  float y=mix(1.-v,v,k);
  float cap=sqrt(1.-.956*y*y);
  float pleat=sin(28.*v+3.*s+uPattern)*sin(3.141593*v);
  vec2 coil=vein.xy*(cap+.052*pleat*wet);
  float lap=.23+.077*sin(4.41*s+.63*uPattern)*(1.-y);
  float height=mix(1.,-1.,k)*s*(1.29*y-lap+.032*pleat);
  vec3 p=sheet*vein.z+vec3(coil.x,height*wet,coil.y);
  p.x=.5*(p.x+sqrt(p.x*p.x+.0016*s*s))+hingeX*(1.-.87*wet*s*s);
  p.y+=vein.w;
  p.z+=.11*(1.-k)*s*wet;
  return p;
}
`
