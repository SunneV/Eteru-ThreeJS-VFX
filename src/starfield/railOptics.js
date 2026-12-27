import {wakeVertex} from '../packs/space/trajectory.js'
import {loopsVertex} from '../packs/space/emissions.js'
import {skin} from './fireOptics.js'

// A small sabot has cleared the previous tracer before the next trigger
// pulse. A capital bore leaves a broad, longer-lived incandescent channel.
const tail='shape==RAIL?1.18'
const rail='shape==RAIL?min(.57*travel,mix(.106,.214,bore))'
const tracer='uniform float bore;\n'+wakeVertex.replace(tail,rail)
const steel=`
  varying vec4 beam;
  varying vec3 data;
  void main(){
    float u=beam.x,r=abs(beam.y);
    float aa=min(.24,.45*fwidth(beam.y));
    float core=1.-smoothstep(.045,.15+aa,r);
    float rim=exp(-19.*abs(r-.33));
    float flash=exp(-13.*(1.-u));
    float light=smoothstep(.0,.44,u)*(.4+.56*u+.64*flash);
    vec3 tracer=pearl*(core*1.5+rim*.11)+hue*(.86*exp(-5.4*r)+.17*rim);
    if(data.z>.5)tracer=hue*.52*exp(-9.*r*r);
    gl_FragColor=vec4(tracer,beam.z*strength*light*(1.-smoothstep(.63,1.,r)));
  }
`

// Mach cones light only behind each dart. Keeping rings dark in front
// prevents distant obstacles from appearing to be hit before arrival.
const cone='uniform float bore;\n'+loopsVertex.replace(
  'glow=smoothstep(-.14,.005,dt)*(1.-smoothstep(.0,.48,dt));',`
      float expand=smoothstep(.0,.097,dt);
      size=(.16+.2*bore+expand*(.35+.59*bore))*(.91+.14*lane.y);
      ring=ring*(1.+.26*edge)-n*(.24+.42*bore+.17*edge);
      glow=step(.0,dt)*(1.-smoothstep(.013,.109+.11*bore,dt))*(.52+.42*bore);
    `)
const pressure=`
  varying vec3 arc;
  void main(){
    float glow=arc.y*(.43+.75*arc.z);
    float contour=exp(-9.4*arc.x*arc.x);
    gl_FragColor=vec4(mix(hue,pearl,.17),glow*contour*strength);
  }
`

export function railOptics(group,bore){
  // Keep the steel nose and aft socket at their published positions.
  // Narrow the four stabilisers to read as a high-velocity penetrator.
  group.getObjectByName('Faceted lance').geometry.scale(1,.49,.49)
  const wake=group.getObjectByName('Ionised wake')
  const ring=group.getObjectByName('Confinement rings')
  wake.material.uniforms.bore=ring.material.uniforms.bore=bore
  skin(wake,tracer,steel)
  skin(ring,cone,pressure)
}
