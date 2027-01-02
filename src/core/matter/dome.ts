import * as T from 'three'
import {fxMaterial} from '../material.js'
import {grit,gritTile} from './grit.js'
import {instanced,live,slotChunk} from './hits.js'

// The power that a strong spell carried does not know where to go. For a moment
// it stands as one ball around the body it hit, and the body is a dark figure in
// front of its far wall. Then the skin gives way and the explosion comes out.
const sizes={wave:.5,orb:.6,bow:.46,crossbow:.42,beam:.62,meteor:.62}
export const domes=(c,nature)=>!!nature.dome&&(nature.dome.only?.includes(c.type)??true)&&c.power!=='quick'&&c.variant!=='rain'&&!!sizes[c.type]
const f=x=>Number(x).toFixed(3)

export function createDome(group,slots,colors,compact,nature,c){
  // Mist that the blow lights up would lie on a big ball like milk, and on a
  // hole like a grey spot. Both hand it a depth that lies in front.
  const n={detail:14,wobble:1,tear:1,...nature.dome},front=!!n.black||c.type==='meteor'
  const material=fxMaterial({
    uniforms:{...slots.uniforms,uGrit:{value:gritTile()},uShade:{value:colors.shade},uBody:{value:colors.body},uEdge:{value:colors.edge},uCore:{value:colors.core},uTip:{value:colors.accent}},
    transparent:true,depthWrite:front,side:n.shell?T.DoubleSide:T.FrontSide,forceSinglePass:false,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,fragmentChunks:['hash21_a'],
    vertex:slotChunk+`
      varying vec3 at,place1,way;
      varying vec4 state;
      varying float state2;
      void main(){
        int k=int(aSlot);
        float t=uPoint[k].w,hold=uCast[k].w,after=max(0.,t-hold),fed=step(.2,hold);
        if(t<=0.||after>.4||uCast[k].x>.5){gl_Position=vec4(2.,2.,2.,1.);return;}
        // Out at once, a little too far, and still pushed from inside while the
        // skin tears. What a beam feeds grows slowly and goes off at the end.
        float open=burst(t,24.)*(1.+.16*exp(-t*9.)*sin(t*26.)),grown=mix(1.,.5+.16*t/max(.2,hold)+.02*sin(t*31.),fed)+fed*.46*burst(after,11.);
        float r=uAxis[k].w*${f(sizes[c.type])}*(.66+.34*uShare[k])*open*(grown+.5*after);
        // It still moves the way the blow went.
        vec3 shape=position*(1.+${f(.035*n.wobble)}*sin(position.x*5.+t*21.)*sin(position.y*4.-t*17.)*sin(position.z*6.+t*13.))+uAxis[k].xyz*(.12+.5*after+.22*fed*(1.-burst(after,9.)));
        vec3 center=uPoint[k].xyz;
        center.y=mix(center.y,min(center.y,r*.42),lowOf(center.y));
        vec3 world=center+shape*r;
        at=position;place1=world;way=uAxis[k].xyz;
        state=vec4(t,after,uCast[k].y,smoothstep(.09,.36,after));
        state2=fed;
        vec4 view=viewMatrix*vec4(world,1.);
        gl_Position=projectionMatrix*view;
        ${front?`view.z=min(view.z*.35,view.z+uAxis[k].w*1.4);
        vec4 front=projectionMatrix*view;
        gl_Position.z=front.z/front.w*gl_Position.w;`:''}
      }`,
    fragment:`
      uniform vec3 uShade,uBody,uEdge,uCore,uTip;
      varying vec3 at,place1,way;
      varying vec4 state;
      varying float state2;
      float seed;
      ${grit}${n.own??''}
      void main(){
        if(place1.y<.015)discard;
        float t=state.x,after=state.y,tear=state.w;
        seed=state.z;
        vec3 n=normalize(at),ray=normalize(cameraPosition-place1);
        float face=abs(dot(n,ray)),rim=pow(1.-face,2.4),back=gl_FrontFacing?0.:1.;
        // Two layers that slide over each other: it boils, it does not turn.
        vec3 s=n*${f(n.grain??2.3)}+seed;
        vec4 a1=grit(s+vec3(0.,-t*1.6,t*.7));
        vec4 a2=grit(s*2.1+(a1.xyz-.5)*1.8+vec3(t*.9,-t*2.6,0.));
        vec4 a3=grit(s*4.7+(a2.xyz-.5)*1.7-vec3(0.,t*3.1,0.));
        float fold=min(1.,abs(2.*a1.x-1.)*1.7),small=min(1.,abs(2.*a2.x-1.)*1.7),fine=min(1.,abs(2.*a3.x-1.)*1.7);
        float eaten=a1.y*.5+a2.y*.32+a3.y*.18,power=exp(-after*4.)*(1.+.5*exp(-t*12.)+state2*exp(-after*9.)*step(.0001,after)),alpha=1.;
        // How much of it the eye looks through. The rim is thin and soft.
        float deep=1.-exp(-face*3.4);
        vec3 light=vec3(0.);
        ${n.look}
        // It goes through its thin places first, and each hole burns along its rim.
        float left=eaten-mix(-.1,.86,tear)*${f(n.tear)};
        float keep=smoothstep(0.,.05,left);
        light+=(uEdge*1.2+uCore*.4)*(1.-smoothstep(.02,.1,left))*step(.001,tear)*power*1.2;
        alpha*=keep;
        // It stands on the ground and presses its light into it.
        light+=uEdge*exp(-place1.y*9.)*power*.6*alpha;
        if(alpha<.004)discard;
        gl_FragColor=vec4(max(light,vec3(0.))*keep,alpha);
      }`
  })
  const mesh=new T.Mesh(instanced(new T.IcosahedronGeometry(1,compact?Math.min(6,n.detail):n.detail),1,slots.count??live,43),material)
  mesh.name='Ball of power'
  mesh.frustumCulled=false
  mesh.renderOrder=6.5
  // What it lights is the ground it stands on, in rays that its own thin places
  // let through. Without it the ball would hang in front of a picture.
  const pool=new T.Mesh(instanced(new T.PlaneGeometry(2,2),1,slots.count??live,47),fxMaterial({
    uniforms:material.uniforms,transparent:true,depthWrite:false,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    vertex:slotChunk+`
      varying vec2 p;
      varying vec4 state;
      void main(){
        int k=int(aSlot);
        float t=uPoint[k].w,hold=uCast[k].w,after=max(0.,t-hold),fed=step(.2,hold);
        if(t<=0.||after>.8||uCast[k].x>.5||uPoint[k].y>4.){gl_Position=vec4(2.,2.,2.,1.);return;}
        p=position.xy;
        float loud=mix(1.,.34*(.85+.15*sin(t*37.)),fed*step(t,hold))*exp(-after*6.)*uShare[k];
        state=vec4(loud,burst(t,16.),uCast[k].y,t);
        gl_Position=projectionMatrix*viewMatrix*vec4(vec3(uPoint[k].x,.035,uPoint[k].z)+vec3(p.x,0.,p.y)*uAxis[k].w*2.1,1.);
      }`,
    fragment:`
      uniform vec3 uBody,uEdge,uCore;
      varying vec2 p;
      varying vec4 state;
      ${grit}
      void main(){
        float r=length(p);
        if(r>1.)discard;
        vec2 way1=p/max(r,.001);
        float rays=grit(vec3(way1*3.1,state.z+state.w*.6)).x*.6+grit(vec3(way1*8.7,state.z-state.w)).y*.4;
        float soft=(1.-smoothstep(.35,1.,r/max(.05,state.y)))*(1.-r)*exp(-r*2.2);
        float stone1=.55+.9*grit(vec3(p*23.,3.)).x*grit(vec3(p*61.,9.)).y;
        gl_FragColor=vec4(mix(uBody,uEdge,exp(-r*4.))*soft*(.35+1.3*rays*rays)*stone1*state.x*1.5,0.);
      }`
  }))
  pool.name='Light on the ground'
  pool.frustumCulled=false
  pool.renderOrder=3
  mesh.add(pool)
  group.add(mesh)
  return mesh
}
