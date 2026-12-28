import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {stream} from '../plan.js'
import {createFilm} from './film.js'
import {heatGLSL} from './glsl.js'

// A steel shield rings. The blow throws a cloud of filings off its face; for
// as long as the plate sounds they gather on its still lines and draw the
// figures of Chladni, hop to the next figure as the tone drops, and fall when
// it is silent.
export const steel=['#0d1622','#6f9fd0','#fff1d2']

const figureGLSL=/* glsl */`
  uniform vec4 tones,times;
  // Zero where the plate stands still. xy slope, z value.
  vec3 figure(vec2 q,vec2 n){
    vec2 a=q*n.x*1.5708,b=q*n.y*1.5708;
    float s=n.x+n.y>7.5?1.:-1.;
    float f=cos(a.x)*cos(b.y)+s*cos(b.x)*cos(a.y);
    vec2 g=-1.5708*vec2(n.x*sin(a.x)*cos(b.y)+s*n.y*sin(b.x)*cos(a.y),n.y*cos(a.x)*sin(b.y)+s*n.x*cos(b.x)*sin(a.y));
    return vec3(g,f);
  }
`

function createFilings(root,uniforms,rng,count){
  const geometry=new T.InstancedBufferGeometry(),plane=new T.PlaneGeometry(2,2)
  geometry.index=plane.index
  geometry.setAttribute('position',plane.attributes.position)
  geometry.setAttribute('dice',new T.InstancedBufferAttribute(Float32Array.from({length:count*4},rng),4))
  geometry.instanceCount=count
  const material=fxMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    vertex:figureGLSL+`
      attribute vec4 dice;
      uniform vec4 strikes[4],blows[4];
      uniform float clock,seed;
      varying vec2 p;
      varying float life,heat,hop;
      vec2 settle(vec2 q,vec2 n){
        for(int i=0;i<4;i++){
          vec3 f=figure(q,n);
          q-=f.xy*f.z/(dot(f.xy,f.xy)+.35);
        }
        return q;
      }
      void main(){
        float t=strikes[0].w-.012*dice.w;
        life=t/(times.w+.5*dice.z);
        if(strikes[0].w<0.||t<0.||life>1.){gl_Position=vec4(2.,2.,2.,1.);return;}
        float a=dice.x*6.2832;
        vec2 free=vec2(cos(a),sin(a))*sqrt(dice.y)*1.02;
        vec2 one=settle(free,tones.xy),two=settle(free+.07*(dice.zw-.5),tones.zw),three=settle(free+.05*(dice.wz-.5),tones.xw*.62+.4);
        // Each filing jumps a little later than its neighbour.
        float late=.09*dice.z,j1=clamp((t-times.x-late)/.13,0.,1.),j2=clamp((t-times.y-late)/.17,0.,1.);
        vec2 at=mix(mix(one,two,smoothstep(0.,1.,j1)),three,smoothstep(0.,1.,j2));
        hop=max(4.*j1*(1.-j1),4.*j2*(1.-j2));
        vec2 from=strikes[0].xy+blows[0].xy*blows[0].w*(dice.w*2.-1.);
        float open=1.-exp(-t*24.);
        vec3 local=vec3(mix(from,at,open),(.06+.5*dice.z*dice.z)*open*exp(-t*7.)+hop*(.05+.13*dice.w)+.02);
        // The plate shivers: filings on it are never quite still.
        local.z+=.006*sin(clock*140.+dice.x*40.)*exp(-t*2.5);
        vec2 n=j2>.5?tones.xw*.62+.4:j1>.5?tones.zw:tones.xy;
        vec3 f=figure(at,n);
        vec2 lane=normalize(vec2(-f.y,f.x)+.0001),throw2=normalize(at-from+.0001);
        vec2 way=normalize(mix(throw2,lane,smoothstep(.05,.16,t)*(1.-.6*hop))+.0001);
        float drop=max(0.,t-times.z-.25*dice.w);
        vec4 world=modelMatrix*vec4(local,1.);
        world.xyz+=mat3(modelMatrix)*vec3((dice.xy-.5)*.5,.35*dice.w)*drop;
        world.y=max(.004,world.y-4.9*drop*drop);
        vec3 dir=normalize(mat3(modelMatrix)*vec3(way,.5*hop));
        dir=normalize(mix(dir,vec3(dice.z-.5,.15,dice.w-.5),smoothstep(0.,.3,drop)));
        vec3 across=normalize(cross(dir,normalize(cameraPosition-world.xyz)));
        float size=(.35+dice.w*dice.w*1.2)*(1.-smoothstep(.8,1.,life));
        world.xyz+=dir*position.y*(.016+.03*exp(-t*20.)*(1.+4.*dice.y))*size+across*position.x*.0048*(.6+.8*dice.y)*size;
        p=position.xy;
        heat=exp(-t*(3.4+3.*dice.z))*1.2+.55*hop*exp(-t*1.4)+.12*dice.y;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragment:`
      uniform vec3 deep,body,pale;
      varying vec2 p;
      varying float life,heat,hop;
      ${heatGLSL}
      void main(){
        float w=1.-abs(p.x),tip=1.-p.y*p.y;
        float shape=smoothstep(0.,.5,w*tip+.08);
        vec3 col=heated(heat+.16,deep,body,pale)*(1.+1.4*heat)+pale*.12*w;
        gl_FragColor=vec4(col*shape,shape*.92);
      }`
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.name='Guard filings'
  mesh.frustumCulled=false
  mesh.renderOrder=6
  root.add(mesh)
  return mesh
}

const plate=`
  vec3 wave=waves(vec3(p,0.)),h=swell(p);
  float t=strikes[0].w<0.?9.:strikes[0].w;
  float turn1=smoothstep(times.x,times.x+.14,t),turn2=smoothstep(times.y,times.y+.18,t);
  float f=mix(mix(figure(p,tones.xy).z,figure(p,tones.zw).z,turn1),figure(p,tones.xw*.62+.4).z,turn2);
  // The plate moves between its still lines, up here and down there.
  float beat1=f*sin(clock*95.)*exp(-t*2.6);
  vec3 m=normalize(vec3(-h.yz*.7+vec2(dFdx(beat1),dFdy(beat1))*5.-p*.35+(noise(p*31.+seed)-.5)*.08,1.));
  float mirror=hall(reflect(-e,m)),edgeOn=pow(1.-abs(dot(e,m)),3.);
  float brushed=.55+.45*noise(vec2(length(p)*90.,atan(p.y,p.x)*3.));
  float torn=.80+.24*noise(normalize(p+.0001)*4.+seed)+.05*noise(normalize(p+.0001)*17.);
  float inside=1.-smoothstep(torn-.22,torn,r+.12*(1.-min(1.,wave.x*3.)));
  float tear=splash(p)*inside;
  float seen=clamp(wave.x*2.4,0.,1.)*inside;
  // Bands of light and shade where it swings, none where it stands still.
  float bow=beat1*(m.x*.6+m.y)*2.2;
  light=mix(deep,body,.3)*seen*.5*brushed*(1.+bow)+mix(body,pale,.55)*mirror*mirror*brushed*seen*1.8+body*max(0.,bow)*seen*brushed*.5;
  light+=heated(min(1.2,tear),deep,body,pale)*tear*.7;
  light+=mix(body,pale,.5)*exp(-abs(f)*15.)*wave.x*inside*.22;
  cover=seen*(.42+.2*brushed)+.4*min(1.,tear);
`

export function createRinging(root,uniforms,{seed,compact}){
  const rng=stream(seed,337),pick=list=>list[Math.floor(rng()*list.length)]
  const high=pick([[7,3],[5,4],[6,3],[7,2],[8,3]]),mid=pick([[5,2],[4,3],[5,1],[4,1]])
  uniforms.tones={value:new T.Vector4(high[0],high[1],mid[0],mid[1])}
  // Seconds of the two drops in tone, of the silence and of the last filing.
  uniforms.times={value:new T.Vector4(.16+.06*rng(),.36+.1*rng(),.56+.1*rng(),1.05)}
  createFilm(root,uniforms,{paint:plate,pieces:figureGLSL,size:1.08,name:'Guard plate',order:5})
  return createFilings(root,uniforms,rng,compact?200:860)
}
