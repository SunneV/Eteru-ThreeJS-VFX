import {lcg} from '../../core/rng.js'
import {ridge as glslRidge} from '../../core/glsl/math.js'
import {bindDrawUniforms,fxMaterial} from '../../core/material.js'
import * as T from 'three'
import {discharge} from './stormBolt.js'
import {aperture} from './stormPortal.js'
import {sphere} from './stormOrb.js'
import {lances} from './stormBeams.js'
import {impactBodies} from '../collections/impactBodies.js'
import {noiseTexture} from '../particleData.js'
import {bindMotes} from './stormMotes.js'

function orb(ctx){
  const {group,recipe,mod,steps,base}=ctx
  if(!recipe.twinOrbBodies||mod)return sphere(ctx)
  const bodies=impactBodies(group,recipe,2)
  steps.push(t=>bodies.moons(base.castS.value,t,.48))
}

const stormShapes=new Map(Object.entries({
  bolt:{build:discharge,pulse:true},
  portal:{build:aperture},
  orb:{build:orb},
  laser:{build:lances,laser:true},
  beam:{build:lances}
}))
// Lightning leaders, magic apertures, plasma spheres and coherent light.
// All paths are functions of absolute time, including the branching discharge.
export function storm(group, recipe){
  const {kind,seed=1,density=1,turbulence=1,colors,mod=false}=recipe
  const shape=stormShapes.get(kind)??stormShapes.get('beam')
  const laser=!!shape.laser
  const {max,min,PI}=Math
  const natural=recipe.style==='natural'
  const lod=recipe.lod||0,detail=lod<2&&recipe.quality!=='eco'
  const sat=x=>min(1,max(0,x)),smooth=x=>sat(x)**2*(3-2*sat(x))
  const rand=(n=seed)=>lcg(n)
  const rnd=rand(seed^0x4ea2b17)
  const steps=[],uniform=value=>({value})
  const base={
    low:uniform(new T.Color(colors[0])),tint:uniform(new T.Color(colors[1])),high:uniform(new T.Color(colors[2])),
    clockS:uniform(0),castS:uniform(0),breeze:uniform(new T.Vector2()),powerS:uniform(1),disorder:uniform(turbulence),
    fieldS:uniform(null),salt:uniform(rnd()*58),softS:uniform(+natural)
  }
  const header=`
    uniform vec3 low,tint,high;
    uniform vec2 breeze;
    uniform float clockS,castS,powerS,disorder,salt,softS;
    const float tau=6.28318530718;
    varying vec2 q;
    varying vec3 dataS;
  `
  const field=`
    uniform sampler2D fieldS;
    float sample2(vec2 p){
      vec2 f=fract(p);
      return texture2D(fieldS,(floor(p)+.5+f*f*(3.-2.*f))/256.).r;
    }
    float sample3(vec3 p){
      float z=fract(p.z);
      vec2 q=p.xy+floor(p.z)*vec2(37.,113.);
      return mix(sample2(q),sample2(q+vec2(37.,113.)),z*z*(3.-2.*z));
    }
    float fb(vec2 p){
      mat2 m=mat2(1.69,1.25,-1.25,1.69);
      float v=.52*sample2(p);
      p=m*p+.73;v+=.26*sample2(p);
      ${detail?`p=m*p+.47;v+=.13*sample2(p);
      p=m*p+.79;v+=.065*sample2(p);
      return v+.012;`:'return v*1.14+.052;'}
    }
    float clouds(vec3 x){
      const mat3 m=mat3(.00,.8,.6,-.8,.36,-.48,-.6,-.48,.64);
      float s=.51*sample3(x);x=m*x*2.08;
      s+=.265*sample3(x);x=m*x*2.11;
      ${detail?'s+=.143*sample3(x);x=m*x*2.05;return s+.082*sample3(x);':'return s*1.18+.043;'}
    }
    ${glslRidge}
  `
  const plane=`
    void main(){
      q=position.xy;dataS=vec3(0.);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`
  const face=`
    void main(){
      q=position.xy;dataS=vec3(0.);
      vec4 mv=modelViewMatrix[3];
      mv.xy+=vec2(length(modelViewMatrix[0].xyz),length(modelViewMatrix[1].xyz))*position.xy;
      gl_Position=projectionMatrix*mv;
    }`
  function mesh(parent,geo,vert,frag,{order=4,add=true,noisy=false,params={},attributes='',functions=''}={}){
    if(noisy)base.fieldS.value??=noiseTexture(rnd,256)
    const mat=fxMaterial({
      uniforms:{...base,...params},transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
      blending:add?T.AdditiveBlending:T.NormalBlending,chunks:['sat','turn'],
      vertex:header+attributes+vert,
      fragment:header+(noisy?field:'')+functions+`
        void main(){
          float t=clockS;
          vec3 col=tint;
          float alpha=1.;
          ${frag}
          if(alpha<.001)discard;
          gl_FragColor=vec4(max(vec3(.0),col),sat(alpha));
        }`
    })
    const obj=new T.Mesh(geo,mat)
    obj.frustumCulled=false;obj.renderOrder=order
    parent.add(obj)
    return obj
  }
  function assembly(parent=group){
    const g=new T.Group()
    parent.add(g)
    return g
  }
  function flare(x,y,z,scale,{intensity=1,streak=.25,parent=group}={}){
    const glint=mesh(parent,new T.PlaneGeometry(2,2),face,`
      float r=length(q);
      float width=exp(-r*r*14.);
      float point=exp(-r*22.);
      float slitAA=max(.006,.43*fwidth(q.y));
      float flareS=exp(-abs(q.y)/slitAA-abs(q.x)*4.)*min(1.,.009/slitAA);
      float halo=exp(-abs(r-.21)*57.)*(.44+.42*sin(t*4.3+r*16.));
      float corona=exp(-r*4.8);
      float v=corona*.45+point*.8+(flareS*slit+halo*.12)*(1.-softS);
      col=mix(tint,high,sat(point*3.+flareS*.4))*(.36+1.15*width+point*3.);
      alpha=v*powerS*strength*(1.-smoothstep(.76,1.,r))*(1.-.49*softS);
    `,{order:8,params:{strength:uniform(intensity),slit:uniform(streak)},functions:'uniform float strength,slit;'})
    glint.position.set(x,y,z);glint.scale.setScalar(scale)
    return glint
  }
  function contact(radius=2.6,intensity=.65){
    const pulse=shape.pulse&&!mod
    const spot=mesh(group,new T.PlaneGeometry(2,2),plane,`
      float r=length(q),n=fb(q*9.+salt);
      float v=exp(-4.05*r)*(.63+.84*n)*(1.-smoothstep(.68,1.,r));
      col=mix(tint,high,exp(-r*7.))*(.53+v*1.9);
      alpha=v*powerS*strength;
      ${pulse?`
      float cycle=fract(clockS*3.85+dischargeOffset);
      float d=r-.53*sqrt(cycle)+.046*(n-.5);
      float surge=ridge(d,101.)*(1.-cycle);
      float spokes=sin(atan(q.y,q.x+.0001)*15.+n*9.+cycle);
      float mark=exp(-abs(spokes)*19.)*ridge(d,4.1);
      alpha+=powerS*strength*(surge*.63+.32*mark);
      col+=high*(surge+.41*mark);`:''}
    `,{order:1,noisy:true,params:{strength:uniform(intensity)},functions:'uniform float strength;'+(pulse?'uniform float dischargeOffset;':'')})
    if(pulse)bindDrawUniforms(spot.material,{dischargeOffset:uniform(+(seed*.013).toFixed(6))})
    spot.rotation.x=-PI/2;spot.position.y=.018;spot.scale.setScalar(radius)
    return spot
  }
  // Heat specks, incoming fragment streaks and drifting charged particles.
  const motes=bindMotes({density,mod,rnd,uniform,mesh})

  shape.build({group,recipe,seed,density,turbulence,mod,natural,lod,detail,rand,steps,base,mesh,assembly,flare,contact,motes,smooth,uniform,laser})
  // A finite pressure front for contact spells. Cast progress is independent
  // of the natural-style slowdown applied to the internal field animation.
  const strike=recipe.strikeAt??null
  if(!mod&&!recipe.loop&&strike!==null){
    const lens=mesh(group,new T.PlaneGeometry(2,2),face,`
      float age=(castS-contactTime)*4.8;
      if(age<0.||age>=1.)discard;
      float r=length(q),a=atan(q.y,q.x+.0001);
      float n=fb(q*6.+t*.81);
      float d=r-.81*sqrt(age)+.08*(n-.51);
      float ring=ridge(d,49.)+.41*ridge(d+.073,78.);
      float rays=pow(.5+.5*cos(a*31.+n*12.7),13.)*ridge(d,6.);
      float core=exp(-r*4.6)*(1.-age)*2.1;
      float flare=exp(-abs(q.y)*58.-abs(q.x)*3.7);
      col=high*(1.75*core+.96*flare+.63*ring)+tint*(.94+.56*rays);
      alpha=(core+.61*ring+.59*rays+.44*flare)*(1.-age)*(1.-smoothstep(.79,1.,r));
    `,{order:9,noisy:true,params:{contactTime:uniform(strike)},functions:'uniform float contactTime;'})
    lens.position.set(laser?3.48:0,recipe.highStrike?3.96:laser?2.12:recipe.groundStrike?.22:2.33,.24)
    lens.scale.setScalar(laser?1.61:2.46)
    steps.push(()=>{const u=base.castS.value-strike;lens.visible=u>=0&&u<.21})
  }
  return (t,wx=0,wz=0)=>{
    base.castS.value=t/(recipe.duration||1)
    if(natural)t*=.81
    base.clockS.value=t
    base.breeze.value.set(wx,wz)
    for(let i=0;i<steps.length;i++)steps[i](t,wx,wz)
  }
}
