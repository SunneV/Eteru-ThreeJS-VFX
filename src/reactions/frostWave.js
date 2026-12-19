import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {lcg} from '../core/rng.js'
import {instancedPlane} from '../core/geometry/instanced.js'
import {smooth} from '../combat/plan.js'

// The sheet and spray share a wave parameterization. Store arrival per point
// in material space. The eased minimum reaches zero speed at crystallization.
const wave=`
  uniform float t,start,origin,seed;
  float arrival(vec2 q){
    float d=distance(vec2((q.x-origin)*.129,q.y*.16),vec2(0.,.119));
    return start+d*(1.+.093*sin(q.x*24.+q.y*16.)+.035*cos(q.y*47.-q.x*51.));
  }
  float stopped(float now,float contact){
    float gap=max(.026-abs(now-contact),0.);
    return min(now,contact)-gap*gap/.104;
  }
  vec3 swell(vec2 q,float phase){
    float x=q.x,v=q.y;
    float rim=sin(x*14.+phase*21.+seed)+.44*sin(33.*x-phase*26.)+.21*sin(x*74.-phase*11.);
    float rise=smoothstep(.02,.39,phase);
    float taper=pow(max(0.,1.-x*x),.62);
    float radius=(.27+1.79*taper+.15*sin(x*6.+1.3)+rim*.067)*(.24+.76*rise);
    float roll=v*(1.79+3.03*smoothstep(.05,.81,phase)+.17*rim+.25*x);
    float bias=.46*sin(2.42*x+phase*3.14)+.13*rim*v;
    float y=.081+radius*(1.-cos(roll))+.11*v*rim;
    float z=-1.52+4.05*phase-radius*sin(roll)+bias+.31*x*x;
    vec3 p=vec3(x*4.68+.21*sin(roll+x*2.)*v,y,z);
    p.xz=mat2(.91,.4146,-.4146,.91)*p.xz;
    return p;
  }
`

// A cellular distance field keeps the dark cracks, bevel and captured air
// inside the same frozen cells at every camera angle.
export const iceSurface=compact=>`
  uniform vec3 base,blue,white;
  vec3 crystal(vec2 xy,float facing){
    vec2 cell=floor(xy),sub=fract(xy);
    float first=10.,second=10.,tone=0.;
    vec2 local=vec2(0.);
    for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
      vec2 b=vec2(float(i),float(j));
      float phase=hash(cell+b);
      vec2 seed=vec2(phase,hash(cell+b+94.));
      vec2 d=b+.16+.68*seed-sub;
      float r=dot(d,d);
      if(r<first){second=first;first=r;local=d;tone=phase;}
      else second=min(second,r);
    }
    float seam=sqrt(second)-sqrt(first);
    float width=clamp(.65*fwidth(seam),.018,.074);
    float line=1.-smoothstep(.0,.032+width,abs(seam-.068));
    float inner=1.-smoothstep(.0,.032+width,seam);
    float split=.5+.5*sign(local.x+.41*local.y-.05);
    float facet=.06+.48*tone+.16*split+.32*abs(local.y);
    vec3 col=mix(base*.088,blue*.45,clamp(facet,0.,1.));
    col=mix(col,white,.14*facet+.23*pow(facing,2.));
    col+=white*(line*.42+.43*step(.93,tone)*split);
    col*=1.-.85*inner;
    ${compact?'':`
      float trapped=1.-smoothstep(.0,.038,length(local));
      float grain=noise(xy*6.6);
      float filigree=exp(-abs(local.x+.27*local.y+.028*grain)*120.);
      col+=white*(trapped+filigree*.25+smoothstep(.69,.94,grain)*.2);
    `}
    return col;
  }
`

function sheet(compact){
  return {
    vertex:`
      ${wave}
      varying vec2 q;
      varying vec3 eye;
      varying float localTime,age;
      void main(){
        q=vec2(uv.x*2.-1.,uv.y);
        float contact=arrival(q);
        age=t-contact;
        localTime=stopped(t,contact);
        vec4 mv=modelViewMatrix*vec4(swell(q,localTime),1.);
        eye=mv.xyz;
        gl_Position=projectionMatrix*mv;
      }
    `,
    fragment:`
      varying vec2 q;
      varying vec3 eye;
      varying float localTime,age;
      uniform float gain;
      ${iceSurface(compact)}
      void main(){
        vec3 n=normalize(cross(dFdx(eye),dFdy(eye)));
        float fres=1.-abs(dot(n,normalize(eye)));
        float sky=clamp(.65+n.y*.33+n.x*.17,0.,1.);
        float lip=smoothstep(.79,.99,q.y);
        vec2 st=q*vec2(14.,8.);
        float band=fbm(vec2(st.x*2.7,st.y*.62-localTime*6.));
        float lace=fbm(st*2.65+vec2(band,localTime*-16.));
        float foam=smoothstep(.62,.85,lace*.71+lip*.48+band*.37);
        float glint=pow(max(0.,dot(n,normalize(vec3(-.2,.64,.74)))),28.);
        vec3 col=mix(base*.14,blue*.68,clamp(.11+fres*.47+sky*.14+.31*band,0.,1.));
        col+=white*(.74*glint+.26*pow(fres,2.)+.84*foam+.18*lip);
        float frost=smoothstep(-.012,.013,age+.011*(lace-.4));
        float line=exp(-90.*abs(age+.011*(lace-.4)));
        vec3 glass=crystal(st*vec2(.77,1.15)+.15*band,sky*.48+fres*.52);
        col=mix(col,glass,frost)+white*(.99*line+.32*smoothstep(.966,.999,q.y));
        float fade=smoothstep(.0,.055,q.y)*(1.-smoothstep(.93,1.,abs(q.x)));
        float opacity=mix(.55+.35*foam+.15*sky,.94,frost);
        gl_FragColor=vec4(col,gain*fade*min(1.,opacity+line));
      }
    `
  }
}

function spray(n,seed){
  const next=lcg(seed)
  const random=Float32Array.from({length:4*n},next)
  return {
    geometry:instancedPlane({count:n,attributes:{seed4:[random,4]}}),
    vertex:`
      ${wave}
      attribute vec4 seed4;
      varying vec2 disc;
      varying float alpha;
      void main(){
        vec2 q=vec2(seed4.x*1.93-.965,.92+seed4.w*.08);
        float contact=arrival(q);
        float cycle=fract(seed4.y+8.8*t);
        float dt=cycle*.42;
        float startTime=t-cycle/8.8;
        vec3 p=swell(q,min(startTime,contact));
        p+=dt*vec3(q.x*1.74,1.47+seed4.z*2.16-4.905*dt,2.86*seed4.w);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        mv.xy+=position.xy*(.008+.032*seed4.z)*vec2(.79,1.37);
        gl_Position=projectionMatrix*mv;
        alpha=smoothstep(.11,.29,t)*smoothstep(0.,.09,cycle)*(1.-smoothstep(.48,1.,cycle));
        alpha*=1.-smoothstep(-.02,.0,startTime-contact);
        disc=position.xy;
      }
    `,
    fragment:`
      varying vec2 disc;
      varying float alpha;
      uniform vec3 white;
      uniform float gain;
      void main(){
        gl_FragColor=vec4(white*1.72,gain*alpha*(1.-smoothstep(.23,1.,length(disc))));
      }
    `
  }
}

const wash={
  vertex:`
    varying vec2 p;
    void main(){
      p=position.xy;
      vec2 xz=mat2(.91,.4146,-.4146,.91)*p*vec2(5.58,4.35);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(xz.x,.048,xz.y,1.);
    }
  `,
  fragment:`
    varying vec2 p;
    uniform float t,gain;
    uniform vec3 blue,white;
    void main(){
      float r=length(p);
      float rip=fbm(p*vec2(16.,28.)-vec2(0.,t*5.));
      float edge=1.-smoothstep(.61,.97,r+.17*(rip-.54));
      float rings=pow(.5+.5*cos(r*62.+rip*6.-t*22.),7.);
      float trail=exp(-4.2*abs(p.y-.05));
      gl_FragColor=vec4(blue*.28+white*(rings*.33+.14*rip),gain*edge*(.23+.6*trail));
    }
  `
}

export function waveStudy(group,r){
  const compact=r.lod>=2
  const uniforms={
    base:{value:new T.Color(r.colors[0])},blue:{value:new T.Color(r.colors[1])},
    white:{value:new T.Color(r.colors[2])},gain:{value:0},t:{value:0},
    start:{value:r.freezeAt??.5},origin:{value:r.freezeX??-.35},seed:{value:(r.seed??0)*.021%6.28}
  }
  function draw(name,geometry,shader,order){
    const material=fxMaterial({uniforms,fragmentChunks:['hash21_a','noise2d','fbm3'],
      vertex:shader.vertex,fragment:shader.fragment,transparent:true,
      depthWrite:false,forceSinglePass:true,side:T.DoubleSide})
    const mesh=new T.Mesh(geometry,material)
    mesh.frustumCulled=false
    mesh.name=name
    mesh.renderOrder=order
    group.add(mesh)
  }
  draw('Foam wash',new T.PlaneGeometry(2,2),wash,2)
  draw('Frozen crest',new T.PlaneGeometry(2,2,compact?72:164,compact?40:96),sheet(compact),4)
  const mist=spray(compact?80:720,r.seed)
  draw('Airborne foam',mist.geometry,mist,6)
  return t=>{
    const f=t/r.duration
    uniforms.t.value=f
    uniforms.gain.value=smooth(f/.124)*(1-smooth((f-.91)/.09))
  }
}
