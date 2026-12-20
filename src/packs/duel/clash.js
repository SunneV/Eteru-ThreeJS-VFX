import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {instancedPlane,instancedFromOwned} from '../../core/geometry/instanced.js'
import {lcg,randomFloats} from '../../core/rng.js'

export function clash(group,r,uniforms,detail){
  // Contact precedes the recoil. Every spark is positioned from elapsed
  // time after the physical clash rather than the number of frames drawn.
  if(!r.loop&&(r.lod|0)<3){
    const count=Math.max(16,Math.round((r.density??1)*(detail?129:68)))
    const key=randomFloats(count*3,lcg(r.seed??r.id))
    const cloud=instancedPlane({count,attributes:{jitter:[key,3]}})
    const sparks=fxMaterial({
      uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertex:`
        uniform float phase,angle;
        uniform vec2 drift;
        attribute vec3 jitter;
        varying vec4 v;
        void main(){
          float t=(phase-.444)*${r.duration.toFixed(5)};
          float age=(t-.055*jitter.z)/(.21+.41*jitter.y);
          if(age<0.||age>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
          float a=angle+6.2831853*jitter.x;
          vec3 force=vec3(cos(a),sin(a),jitter.z-.5)*(.48+1.93*jitter.y);
          vec3 p=vec3(0.,2.46,.57)+force*(age*1.74-.74*age*age);
          p.y-=1.11*age*age;
          p.xz+=drift*.055*age*age;
          vec4 mv=modelViewMatrix*vec4(p,1.);
          vec3 vel=force*(1.74-1.48*age)-vec3(0.,2.22*age,0.);
          vec2 dir=normalize((mat3(modelViewMatrix)*vel).xy+.00001);
          vec2 size=vec2(.007+.015*jitter.x,.016+.16*jitter.z*(1.-age));
          mv.xy+=mat2(dir.y,-dir.x,dir.x,dir.y)*(position.xy*size)*length(modelViewMatrix[0].xyz);
          gl_Position=projectionMatrix*mv;
          v=vec4(position.xy,jitter.x,1.-smoothstep(.22,1.,age));
        }`,
      fragment:`
        uniform vec3 first,second;
        varying vec4 v;
        void main(){
          float d=length(v.xy);
          float a=1.-smoothstep(.08,.98,d);
          vec3 col=mix(first,second,v.z)+vec3(1.,.86,.49)*exp(-3.1*d);
          gl_FragColor=vec4(2.36*col,a*v.w);
        }`
    })
    const contact=new T.Mesh(cloud,sparks)
    contact.name='Duel · collision sparks'
    contact.frustumCulled=false;contact.renderOrder=10;group.add(contact)
  }
  if(r.variant===24||r.variant===68){
    const forge=r.variant===24
    function batch(g,n,vert,frag,solid=false){
      const layers=Float32Array.from({length:n},(_,i)=>i)
      const shape=instancedFromOwned(g,n,{layer:[layers,1]})
      const base=`
        uniform float phase,angle,style;
        uniform vec2 drift;
        uniform vec3 first,second;
        varying vec4 v;
      `
      const m=new T.Mesh(shape,fxMaterial({
        uniforms,transparent:true,side:T.DoubleSide,forceSinglePass:true,
        depthWrite:solid,blending:solid?T.NormalBlending:T.AdditiveBlending,
        chunks:['hash11_duel'],
        vertex:base+'attribute float layer;'+vert,fragment:base+frag.replace('DONE','')
      }))
      m.frustumCulled=false;m.renderOrder=solid?8:9;group.add(m)
    }
    if(forge){
      // A brass head and a steel pin travel as one tumbling projectile.
      const rivet=new T.LatheGeometry([
        [0.,-.61],[.22,-.57],[.23,.29],[.51,.3],[.58,.44],[.49,.62],[.16,.71],[0.,.71]
      ].map(v=>new T.Vector2(...v)),8)
      batch(rivet,detail?36:20,`
        varying float cap;
        void main(){
          float t=clamp((phase-.417-.053*hash(layer))/.394,0.,1.);
          float a=layer*2.39+.34*hash(layer+.31);
          float rad=(1.-pow(1.-t,2.))*(1.72+2.14*hash(layer+.41));
          vec3 p=vec3(cos(a)*rad,2.46+sin(a)*rad+1.46*t-2.71*t*t,.51+1.7*t*sin(layer*37.));
          p.xz+=drift*.18*t*t;
          vec3 b=position*(.096+.196*hash(layer+.33))*sin(t*3.14159);
          float twist=a+t*7.;
          b.xy=mat2(cos(twist),sin(twist),-sin(twist),cos(twist))*b.xy;
          b.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*b.xz;
          vec4 mv=modelViewMatrix*vec4(p+b,1.);
          cap=position.y;
          v=vec4(mv.xyz,1.-smoothstep(.59,1.,t));
          gl_Position=projectionMatrix*mv;
        }`,`
        varying float cap;
        void main(){
          vec3 n=normalize(cross(dFdx(v.xyz),dFdy(v.xyz)));
          float key=clamp(dot(n,normalize(vec3(-.6,.57,.53))),0.,1.);
          vec3 pigment=cap>.28?vec3(.94,.49,.15):vec3(.49,.61,.82);
          vec3 col=pigment*(.24+.84*key)+pow(key,13.)*1.35;
          if(cap>.43&&cap<.52)col+=vec3(.86,.21,.03);
          gl_FragColor=vec4(col,v.w);DONE
        }`,true)
      batch(new T.PlaneGeometry(2,2,detail?74:36,1),10,`
        void main(){
          float f=uv.x;
          float t=clamp((phase-.419-.009*layer)/.32,0.,1.);
          float a=layer*2.39+f*2.79+t*1.81;
          float r=(1.-pow(1.-t,2.))*(1.91+.91*hash(layer))+.078*sin(14.*f+layer);
          r+=position.y*(.023+.082*hash(layer+1.));
          vec3 p=vec3(cos(a)*r,2.46+sin(a)*r,.63+.51*sin(a));
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
          v=vec4(uv.x,position.y,hash(layer),sin(t*3.14159));
        }`,`
        void main(){
          float glow=pow(max(0.,1.-abs(v.y)),1.6);
          gl_FragColor=vec4(mix(vec3(1.,.26,.04),vec3(1.,.84,.43),glow)*1.76,glow*v.w*sin(v.x*3.14));DONE
        }`)
    }else{
      // The arc is pinned to each spear using the same recoil transform.
      batch(new T.PlaneGeometry(2,2,detail?96:44,1),detail?18:11,`
        vec2 endpoint(float side,float x){
          float recoil=smoothstep(.51,.91,phase);
          float spring=sin(76.*max(0.,phase-.444))*exp(-19.*abs(phase-.444));
          float attack=smoothstep(.04,.44,phase);
          float angle0=angle+(side<0.?2.08:0.)+side*(.92*(1.-attack+.36*recoil)-.09*exp(-abs(phase-.444)*31.)-.45*recoil);
          return vec2(0.,2.46+.33*recoil)+vec2(cos(angle0),sin(angle0))*(x-1.51*(1.-attack)-1.08*recoil-.18*spring);
        }
        void main(){
          float f=uv.x,k=hash(layer);
          float rise=sin(f*3.14159);
          float signY=mod(layer,2.)<.5?1.:-1.;
          float end=signY>0.?.94:-2.57;
          vec2 p=mix(endpoint(-1.,end),endpoint(1.,end),f);
          float noise=hash(floor(phase*39.)+floor(f*36.)+layer*81.);
          p.y+=signY*rise*(.79+1.62*k+.15*sin(7.*f+layer+phase*24.));
          p.xy+=.32*rise*vec2(cos(47.*f+layer+phase*8.),noise-.5);
          p.x+=position.y*(.022+.063*k)+drift.x*.032*rise;
          vec3 pt=vec3(p,.64+rise*sin(f*6.+layer)*.51);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(pt,1.);
          v=vec4(f,position.y,k,smoothstep(.23,.45,phase)*(1.-smoothstep(.66,.86,phase)));
        }`,`
        void main(){
          float edge=pow(max(0.,1.-abs(v.y)),1.35);
          float surge=pow(.5+.5*cos(v.x*27.-phase*71.),5.);
          vec3 c=mix(vec3(.12,.45,1.),vec3(.71,.34,1.),v.z)+.68*surge;
          gl_FragColor=vec4(c*1.61,edge*v.w*(.53+.47*surge));DONE
        }`)
    }
  }
}
