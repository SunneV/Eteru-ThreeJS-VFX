import {weather} from './hydroWeather.js'
import {cascade} from './hydroCascade.js'
import {fountain,splash} from './hydroJets.js'
import {waves,ripple} from './hydroWaves.js'
import {particleConditions as variant} from '../particleVariants.js'
import {rewindableLcg} from '../../core/rng.js'
import * as T from 'three'
import {noiseTexture} from '../particleData.js'
import {hydroDraw} from './hydroDraw.js'

// All flow coordinates are evaluated from the playhead. Droplet velocities
// and surface displacement therefore agree when scrubbing and exporting.
const weatherEffects=new Map(Object.entries({
  rain:ctx=>weather(ctx,false),snow:ctx=>weather(ctx,true),waterfall:cascade,
  splash,fountain,wave:waves,ripple
}))

export function hydro(group,recipe) {
  const {kind,id,seed,colors,density:amount=1,turbulence=1,mod=false,quality='auto'} = recipe
  const density=amount*(quality==='eco'?.72:quality==='ultra'?1.22:1)
  const level=Math.min(3,Math.max(0,recipe.lod|0))
  const lod=(quality==='eco'?.78:quality==='ultra'?1.21:1)*[1,.86,.75,.56][level]
  const detailed=quality!=='eco'&&level<2
  // Analytic environment, so no additional frame buffer or scene pass is needed.
  const illumination=({day:[1.06,1.05,1],night:[.27,.48,.83],dusk:[1.14,.79,.69],studio:[.85,.94,1]})[recipe.mood]||[1,1,1]
  const stream=rewindableLcg(Math.imul(id+17,2654435761)^(seed|0))
  const rand=stream.next
  const noise=noiseTexture(rand,256,255)
  const hot=!!recipe.moltenFluid
  const clear=!!recipe.clearWater
  const un=v=>({value:v})
  const uniforms={
    phaseClock:un(0),azimuth:un(((seed??id)*.71)%(Math.PI*2)),sunColor:un(new T.Vector3(...illumination)),seconds:un(0),breeze:un(new T.Vector2()),atlas:un(noise),detail:un(turbulence),
    deep:un(new T.Color(colors[0])),tint:un(new T.Color(colors[1])),light:un(new T.Color(colors[2])),
    hot:un(hot?1:0),clearWater:un(clear?1:0),code:un(id),extra:un(mod?1:0),coverage:un(density)
  }
  // A draw's physical dimensions are constant over its lifetime. Share
  // programs across presets and keep the original three-decimal input.
  const dimension=value=>un(+value.toFixed(3))
  const draw=hydroDraw(group,uniforms,{recipe,lod,detailed,stream,rand})
  function mist(n,radius,height,source='',extra={}){
    draw('skimming spray',{order:8,count:n*density,columns:1,rows:1},`
      float age=fract(a+t*(.57+.32*c));
      vec2 dir0=polar(tau*b);
      p.xz=dir0*(.33+age*(.78+e))*uRadius+breeze*age*age*.24;
      p.y=.12+age*(.23+1.24*f)*uHeight;
      size=vec2(.4+.98*age,.46+.73*age)*(.65+.57*d);
      p.xz+=.18*polar(tau*c+.39*t)*bell(age)*detail;
      pInfo.w=.38*life(age)*(.49+.51*f)*inversesqrt(max(1.,coverage));
      velocity.xy=polar(b*tau+t*(d-.5));
      flow=vec2(b,d);
      ${source}
    `,vapor,{dimensions:{uRadius:dimension(radius),uHeight:dimension(height),...extra}})
  }
  function pool(extent,focus,drizzle=false){
    draw('runoff & reflections',{order:1,count:1,columns:56,rows:56},`
      p.xz=q*uExtent;
      flow=p.xz;
      float r=length(p.xz);
      p.y=.042+.04*sin(r*15.-t*6.)*exp(-r*.53)+.013*cos(p.x*7.+p.z*3.-t*1.9);
      p.y+=.012*(V(p.xz*4.+.72*t)-.5);
    `,`
      float r=length(q);
      vec2 m=flow*vec2(2.1,4.8)-breeze*t*.042;
      float d=length(flow);
      float sc=FB(m*.43+4.)-.5;
      float rim=r+sc*.31+.062*N(m*2.);
      vec2 front=normalize(flow+.001)*sin(d*16.-t*6.+1.9*sc);
      float rough=V(m+front*.17+vec2(.33,-.74)*t);
      float wet=FB(m*4.-vec2(.14,.28)*t);
      vec2 warp=vec2(rough-.5,wet-.5)*vec2(.21,.33);
      vec3 up=normalize(vec3(warp.x+.057*front.x,1.,warp.y+.116*front.y));
      float foam=smoothstep(.55,.82,.39*rough+.61*wet+.17*exp(-d*d*.46));
      float strand=abs(rim-.825+.061*(wet-.5));
      float edgeFoam=(1.-smoothstep(.0,.076,strand))*(.36+.72*rough);
      float inside=1.-smoothstep(.74,.97,rim);
      float froth=suds(flow*9.7+.17*front+warp+vec2(.42,.18)*t,.66*foam+edgeFoam);
      col=material(up,.32+.44*inside,${drizzle?'.11':'1.'}*froth,rough);
      col+=pearl()*.083*smoothstep(.42,.64,wet)*(1.-smoothstep(.64,.74,wet));
      col*=mix(vec3(1.),vec3(.59,.71,.76),clearWater*(1.-sat(froth)));
      if(${variant.muddySplash}){
        col=mix(deep*.24,tint*.42,sat(.16+.51*wet+.25*rough));
        col+=light*.15*pow(sat(rough+.24*foam),5.);
        inside*=.52+.46*rough;
      }
      alpha*=inside*${focus.toFixed(3)};
    `,{geometry:{uExtent:extent}})
  }
  function rings(count,reach,source=''){
    draw('capillary waves',{order:3,count,columns:1,rows:1},`
      float age=fract(a+t*(.58+.21*b));
      float radius=(.18+age*uReach);
      vec2 origin=vec2(0.);
      float force=.94;
      ${source}
      p.xz=origin+q*radius;
      p.y=.059+.004*b;
      pInfo=vec4(age,b,c,force*life(age));
    `,`
      float r=length(q);
      vec2 m=(vWorld.xz-breeze*t*.024);
      float n=FB(7.5*m)-.5;
      float age=pInfo.x;
      float wav=r+.018*n*detail;
      float center=wav-.77;
      float taper=exp(-106.*center*center);
      float w=sin(center*64.+n*.42);
      float breakage=.34+.65*FB(m*4.+.11*t);
      float hi=smoothstep(-.14,.86,w)*taper;
      float spec=pow(sat(hi*1.3),2.);
      float lens=pow(sat(.47+.57*w),2.);
      col=mix(tint*.054,pearl(),lens)*sunColor;
      col+=light*.53*spec*breakage;
      alpha*=breakage*(.28*taper+hi*.67);
    `,{dimensions:{uReach:dimension(reach)}})
  }
  weatherEffects.get(kind)?.({recipe,mod,density,stream,hot,draw,drop,mist,pool,rings,level,dimension,detailed})
  return (time,wx=0,wz=0)=>{
    uniforms.seconds.value=time
    const age=time/(recipe.duration||4)
    uniforms.phaseClock.value=recipe.loop?age%1:Math.min(1,age)
    uniforms.breeze.value.set(wx,wz)
  }
}

// Specular, backlit droplets; projected velocity controls the shutter smear.
const drop=`
    // Signed distance to an elongated droplet with a tapering tail.
    float stretch=elongation;
    vec2 local=q;
    local.x+=stretch*(pInfo.y-.5)*.24*(1.-q.y*q.y);
    local.y-=.075*stretch;
    local.x*=1.+stretch*(.21-.48*local.y);
    float sdf=length(local)-(.845-.041*stretch);
    float aa=clamp(fwidth(sdf)*.59,.035,.68);
    float coverageMask=1.-smoothstep(-aa,aa,sdf);
    vec2 lens=local*1.16;
    float height=sqrt(max(0.,1.-dot(lens,lens)));
    float rim=pow(1.-height,2.4);
    vec2 glint=lens-vec2(-.29,.35);
    vec2 caustic=lens-vec2(.28,-.43);
    float gleam=exp(-dot(glint,glint)*16.)+exp(-dot(caustic,caustic)*9.)*.58;
    vec3 lensColor=mix(tint*.24,pearl(),.25+.42*pInfo.y+.31*rim);
    lensColor+=pearl()*(gleam*2.65+.54*rim+.09*stretch);
    col=mix(lensColor*mix(sunColor,vec3(1.),.43),tint*1.53+light*(.67*pInfo.z+gleam),hot);
    alpha*=coverageMask*(.57+.29*height+.35*rim+.22*gleam);
  `
const vapor=`
    float r2=dot(q,q);
    if(r2>=1.||alpha<.004)discard;
    vec2 m=q*vec2(1.7,2.1)+flow*37.-vec2(.13,.41)*t;
    float curl=FB(m*1.51+vec2(.29*t,12.));
    float vapor=V(m+vec2(curl,1.-curl)*1.8);
    float body=smoothstep(.18,.84,vapor+.17-.52*r2);
    float edgeLight=pow(sat(.47+curl-.51*vapor),4.);
    col=mix(pearl()*.51,light,.39*vapor+.38*edgeLight);
    col=mix(col,tint*.74,hot);
    col*=mix(sunColor,vec3(1.),.37+.63*hot);
    alpha*=body*sat(1.-r2)*.61;
  `
