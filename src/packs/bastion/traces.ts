import {instancedPlane} from '../../core/geometry/instanced.js'
import {mulberry32} from '../../core/rng.js'

const suck=`
  float delay=drift.z*.49-.13;
  float life=.51+.64*drift.y;
  float dt=(hit-delay)/life;
  float wake=mix(.055,.32,weight);
  float q=sat(dt-(1.-uv.x)*wake);
  float radius=(1.-q*q)*(.51+drift.x*2.12)*reach;
  float angle=drift.w*6.283185+pulse.x*(q*q*1.63+.19*q);
  float rise=(1.-q)*(.28+drift.z*.86)*sin(q*3.141593+drift.w*3.);
  vec3 center=site+(U*cos(angle)+V*sin(angle))*radius+n*rise;
  vec3 tangent=(V*cos(angle)-U*sin(angle))*sign(pulse.x)-.54*(U*cos(angle)+V*sin(angle));
  float fade=smoothstep(.0,.11,dt)*(1.-smoothstep(.88,1.02,dt));
  float width=(.011+.039*weight)*(.54+q);
  if(drift.w<0.){
    // Longer strands stay rooted at the point while the free heads spiral in.
    float fold=1.-smoothstep(.28,1.27,hit);
    float r=(1.-uv.x)*reach*(.45+1.74*fold);
    float a=drift.w*6.283185+pulse.x*(r*.85+hit*2.47);
    vec3 outwards=U*cos(a)+V*sin(a);
    center=site+outwards*r+n*(.25*r*r*drift.y);
    tangent=outwards+pulse.x*.85*r*(V*cos(a)-U*sin(a))+.5*n*r*drift.y;
    width=(.061+.11*drift.x)*(.27+.73*fold);
    fade=smoothstep(-.04,.21,hit)*(1.-smoothstep(.62,1.38,hit));
  }
`
const splash=cleave=>`
  float delay=.19*drift.z*drift.z;
  float life=.29+drift.y*.67;
  float dt=(hit-delay)/life;
  float q=sat(dt-(1.-uv.x)*(.07+.16*weight));
  float angle=drift.w*6.283185;
  vec3 ray=U*cos(angle)+V*sin(angle);
  ${cleave?`
  float branch=drift.w<.5?-1.:1.;
  ray=normalize(vec3(cutNormal.y,-cutNormal.x,0.)*branch+.24*ray);
  `:''}
  vec3 axis=ray+n*(drift.y*1.83-.79);
  float speed=(1.03+drift.x*3.05)*reach*sqrt(force);
  float time=q*life;
  vec3 center=site+axis*speed*(1.-exp(-q*2.5));
  center.y+=time*(.54-3.21*time);
  center.xz+=.061*clamp(flow,vec2(-7.),vec2(7.))*time*time;
  vec3 tangent=axis*speed*2.5*exp(-q*2.5);
  tangent.y+=life*(.54-6.42*time);
  float fade=smoothstep(.0,.046,dt)*(1.-smoothstep(.21,1.,dt));
  float width=(.015+.072*weight)*(1.-.56*q);
`

function vertex(absorb,cleave){
  return `
  ${cleave?'uniform vec2 cutNormal;':''}
  attribute vec4 drift;
  varying vec4 trail;
  void main(){
    vec3 n=surfaceNormal;
    vec3 U=normalize(cross(abs(n.y)>.94?vec3(1.,0.,0.):vec3(0.,1.,0.),n));
    vec3 V=cross(n,U);
    float weight=drift.x*drift.x;
    ${absorb?suck:splash(cleave)}
    vec4 mv=modelViewMatrix*vec4(center,1.);
    vec2 dir=(mat3(modelViewMatrix)*tangent).xy;
    vec2 across=normalize(vec2(-dir.y,dir.x)+vec2(.0001));
    float size=width*(.19+.81*uv.x)*length(modelViewMatrix[0].xyz);
    mv.xy+=across*size*position.y;
    trail=vec4(uv.x,position.y,fade*sat(force)*smoothstep(.02,.23,center.y),weight);
    gl_Position=projectionMatrix*mv;
  }`
}

const fragment=`
  varying vec4 trail;
  void main(){
    float core=exp(-abs(trail.y)*7.);
    float halo=1.-smoothstep(.11,.98,abs(trail.y));
    float head=pow(trail.x,8.);
    float alpha=trail.z*trail.x*(.47+.31*trail.w+.48*head);
    gl_FragColor=vec4(b*(.63+.54*core)+c*(.11+.77*head+.38*core),alpha*halo);
  }`

// One instanced draw per strike. The orbital trails pull from free space
// into the actual point of contact, including the back of a picked dome.
export function impactTraces(add,r,simple,met,absorb,cleave){
  const next=mulberry32(r.seed??r.id??1)
  const base=(simple?29:78)*(r.density??1)*Math.min(2,r.spall??1)
  const count=Math.floor(base*(.84+.32*next()))
  if(count<=0)return null
  const drift=Float32Array.from({length:4*count},()=>next())
  if(absorb){
    const strands=Math.min(count,3+Math.floor(next()*3))
    for(let i=0;i<strands;i++)drift[i*4+3]=-(i+1)/strands
  }
  const geo=instancedPlane({count,segX:absorb?(simple?7:15):3,attributes:{drift:[drift,4]}})
  const mesh=add(geo,vertex(absorb,cleave),fragment,7,met)
  mesh.name=absorb?'Inward charge':'Impact streaks'
  return mesh
}
