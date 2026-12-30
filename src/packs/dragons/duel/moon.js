import {Mesh,PlaneGeometry} from 'three'
import {fxMaterial} from '../../../core/material.js'
import {grit,gritTile} from '../../../core/matter/grit.js'

// The moon that stands behind the last blow: over the sea of clouds, and
// afterwards lower, in the hole both have torn into the deck, over the lake.
const WIDE=78
export const MOON=[0,192,-700]
const vertex=`
uniform float uTall;
varying vec2 vAt;
void main(){
  vAt=position.xy*2.6;
  vec4 v=modelViewMatrix*vec4(${MOON[0].toFixed(1)},uTall,${MOON[2].toFixed(1)},1.);v.xy+=vAt*${WIDE.toFixed(1)};
  gl_Position=projectionMatrix*v;
  // However far the lens steps back, it never leaves the picture.
  gl_Position.z=min(gl_Position.z,gl_Position.w*.99999);
}`
const paint=grit+`
varying vec2 vAt;
void main(){
  float r=length(vAt);
  if(r>2.6)discard;
  float disc=smoothstep(1.012,.985,r),z=sqrt(max(0.,1.-r*r));
  vec3 n=vec3(vAt,z);
  // Seas and craters on a ball, a little darker at its limb.
  float sea=smoothstep(.40,.66,.7*grit(n*.62+vec3(3.1,.4,1.7)).x+.3*grit(n*1.7+2.).x),fine=grit(n*4.4+.7).x,pit=grit(n*11.+3.).y;
  vec3 stone=mix(vec3(.98,.97,.93),vec3(.52,.56,.64),.75*sea)*(.80+.30*fine+.16*(pit-.5))*(.55+.45*pow(z,.45));
  float halo=.34*exp(-max(0.,r-1.)*3.2)+.10*exp(-max(0.,r-1.)*1.1);
  halo*=smoothstep(2.6,1.7,r);
  vec3 col=mix(vec3(.55,.68,.95)*halo,stone*1.45,disc);
  gl_FragColor=vec4(col,disc);
}`
export function moon(group,{uniforms}){
  const tall={value:MOON[1]},mesh=new Mesh(new PlaneGeometry(2,2),fxMaterial({vertex,fragment:paint,transparent:true,depthWrite:false,premultipliedAlpha:true,uniforms:{...uniforms,uTall:tall,uGrit:{value:gritTile()}}}))
  mesh.name='Moon behind the last blow';mesh.frustumCulled=false;mesh.renderOrder=.4
  group.add(mesh)
  return (on,after)=>{mesh.visible=on;tall.value=after?112:MOON[1]}
}
