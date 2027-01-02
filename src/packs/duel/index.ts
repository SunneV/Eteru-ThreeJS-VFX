import {forgedPair} from './weapons.js'
import {clash} from './clash.js'
import {fxMaterial} from '../../core/material.js'
import * as T from 'three'
import {biome} from '../../shared/biome.js'

// Both weapons are made of beveled solids. They share one draw, including
// the guards, metal facets, luminous grooves, leather grips and pommels.
export function duel(group,r){
  const step=biome(group,r,{mode:2})
  const detail=(r.lod|0)<2
  const geometry=forgedPair(r.arms||'ll',detail)
  const uniforms={
    phase:{value:0},angle:{value:(r.tilt||0)*Math.PI/180},hold:{value:r.loop?1:0},
    drift:{value:new T.Vector2()},first:{value:new T.Color(r.colors[1])},second:{value:new T.Color(r.colors[0])},
    style:{value:['cinematic','natural','stylized','toon'].indexOf(r.style)}
  }
  const material=fxMaterial({
    uniforms,transparent:true,side:T.DoubleSide,forceSinglePass:true,depthWrite:false,
    vertex:`
      uniform float phase,angle,hold;
      attribute vec3 traits;
      varying vec3 n,tag;
      varying vec4 edge;
      void main(){
        float cycle=sin(phase*6.283185);
        float t=hold>.5?.452+.062*cycle:phase;
        float attack=smoothstep(.04,.44,t);
        float recoil=smoothstep(.51,.91,t);
        float s=traits.x;
        float delta=t-.444;
        float hit=exp(-abs(delta)*31.);
        float spring=sin(76.*max(0.,delta))*exp(-19.*abs(delta));
        float sweep=1.-attack+.36*recoil;
        float theta=angle+(s<0.?2.08:0.)+s*(.92*sweep-.09*hit-.45*recoil);
        mat2 turn=mat2(cos(theta),sin(theta),-sin(theta),cos(theta));
        vec3 p=position;
        p.x-=1.51*(1.-attack)+1.08*recoil+.18*spring;
        p.xy=turn*p.xy;
        p.z+=.39+s*(.136-.086*hit)+.1*(1.-attack);
        p.y+=2.46+.33*recoil;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        n=normalMatrix*vec3(turn*normal.xy,normal.z);
        tag=traits;
        float alpha=smoothstep(.015,.23,t)*(1.-smoothstep(.59,.87,t));
        edge=vec4(position.x,position.y,alpha,hit);
      }`,
    fragment:`
      uniform vec3 first,second;
      uniform float phase,style;
      varying vec3 n,tag;
      varying vec4 edge;
      void main(){
        if(edge.z<.004)discard;
        vec3 pigment=tag.x>0.?first:second;
        vec3 normal=n/max(length(n),.00001);
        float side=abs(dot(normal,normalize(vec3(.2,.8,.55))));
        float gleam=pow(side,16.);
        float horizon=reflect(vec3(0.,0.,-1.),normal).y;
        float metal=smoothstep(-.17,.094,horizon);
        float bevel=pow(max(0.,1.-abs(normal.z)),2.6);
        float polish=.5+.5*sin(edge.x*76.+sin(edge.x*18.+tag.x*5.)*2.7);
        float stripe=exp(-26.*abs(edge.x+2.55-5.*phase));
        float strike=edge.w*exp(-abs(edge.x)*6.);
        float flame=.73+.24*sin(edge.x*8.-phase*35.);
        vec3 color=mix(vec3(.025,.038,.055),pigment,.18+.61*side);
        color+=vec3(.086,.11,.14)*side+vec3(gleam*.83);
        color*=.63+.59*metal+.059*polish;
        color+=vec3(.56,.71,.87)*bevel+vec3(.73,.97,1.)*exp(-31.*abs(horizon-.064));
        if(tag.y>.5)color=vec3(.057,.032,.031)+.063*side;
        if(tag.y>1.5)color=vec3(.83,.44,.16)*(.31+side)+gleam;
        if(tag.y>2.5)color=pigment*(flame*2.56)+vec3(.09,.13,.17);
        color+=vec3(1.,.96,.79)*(1.73*stripe+3.16*strike);
        if(style>1.5)color=floor(color*4.)*.25;
        gl_FragColor=vec4(color,edge.z);
      }`
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.frustumCulled=false;mesh.renderOrder=7;mesh.name='Duel · forged pair'
  group.add(mesh)
  clash(group,r,uniforms,detail)
  return (time,wx=0,wz=0)=>{
    step(time,wx,wz)
    uniforms.drift.value.set(wx,wz)
    uniforms.phase.value=r.loop?(time/r.duration)%1:time/r.duration
  }
}
