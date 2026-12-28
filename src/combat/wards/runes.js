import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {stream} from '../plan.js'
import {createFilm,toEyeGLSL} from './film.js'
import {frontGLSL,heatGLSL} from './glsl.js'

// The magic disc: letters on orbits, written one after the other when the
// shield is raised. A blow runs through them letter by letter, knocks the near
// ones out of their orbit, and they find their way back like on a spring.
// Every letter is cut from strokes: one or two staves and slanting twigs.
export const glyphGLSL=/* glsl */`
  float stroke(vec2 q,vec2 a,vec2 b,float w){
    vec2 v=b-a,u=q-a;
    float h=clamp(dot(u,v)/dot(v,v),0.,1.);
    // Broad in the middle, pointed at the ends, like a cut with a chisel.
    return length(u-v*h)-w*(.55+.9*h*(1.-h)*2.);
  }
  float glyph(vec2 q,float s,float ink){
    vec4 k=fract(vec4(s*.7548,s*.5698,s*.3819,s*.2360)*17.);
    float two=step(.62,k.x),x0=two*-.3,d=9.;
    d=min(d,stroke(q,vec2(x0,-.86),vec2(x0,.86),.13));
    if(two>.5&&ink>.2)d=min(d,stroke(q,vec2(.34,-.86),vec2(.34,mix(.86,.2,step(.5,k.z))),.12));
    float side=k.y>.5?1.:-1.;
    if(two>.5)side=1.;
    if(ink>.4)d=min(d,stroke(q,vec2(x0,mix(.2,.8,k.z)),vec2(x0+side*.6,mix(-.1,.5,k.w)),.11));
    if(ink>.6)d=min(d,stroke(q,vec2(x0,mix(-.5,.1,k.w)),vec2(x0+side*.55*(k.x>.3?1.:-1.),mix(-.6,.2,k.y)),.11));
    if(ink>.8&&k.z>.35)d=min(d,stroke(q,vec2(x0+side*.6,mix(-.1,.5,k.w)),vec2(x0+side*.1,-.35),.09));
    return d;
  }
`

export function createLetters(parent,uniforms,{rings,seed,order=5}){
  const rng=stream(seed,331),orbit=[],mark=[],dice=[]
  for(const ring of rings)for(let i=0;i<ring.count;i++){
    // Words, not a picket fence: letters stand in groups with gaps between.
    if(rng()<ring.gaps)continue
    orbit.push(ring.radius*(1+(rng()-.5)*.035),(i+(rng()-.5)*.2)/ring.count*Math.PI*2,ring.speed,ring.depth)
    mark.push(Math.floor(rng()*97)+1,ring.size*(.85+.3*rng()),rng(),ring.count)
    dice.push(rng(),rng(),rng(),rng())
  }
  const geometry=new T.InstancedBufferGeometry(),plane=new T.PlaneGeometry(2,2)
  geometry.index=plane.index
  geometry.setAttribute('position',plane.attributes.position)
  for(const [key,data] of Object.entries({orbit,mark,dice}))geometry.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(data),4))
  geometry.instanceCount=dice.length/4
  const material=fxMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    vertex:`
      attribute vec4 orbit,mark,dice;
      uniform float clock,rise,seed;
      varying vec2 p;
      varying vec3 eye;
      varying vec4 roll;
      varying float glow,ink,which;
      ${frontGLSL}
      ${toEyeGLSL}
      void main(){
        float a=orbit.y+orbit.z*clock;
        vec2 out2=vec2(cos(a),sin(a));
        vec3 home=vec3(out2*orbit.x,orbit.w-.13*orbit.x*orbit.x);
        vec3 wave=waves(home);
        // A letter that was knocked away keeps its heat until it is home.
        glow=wave.x+.42*exp(-wave.z*1.7)*step(wave.z,3.)*(.35+.9*dice.w);
        // A push, a swing past the orbit, home again.
        float heavy=.25+1.5*dice.x*dice.x*dice.x,near=1.-min(1.,off(home,strikes[0].xyz,blows[0]));
        float swing=strikes[0].w<0.?0.:exp(-wave.z*3.2)*sin(min(wave.z,2.)*(8.+5.*dice.y))*near*heavy*1.7;
        vec3 away=normalize(home-strikes[0].xyz+vec3(.001,.002,0.));
        vec3 at=home+vec3(away.xy*.5,-.55)*swing;
        float tip=swing*(4.*dice.z-2.)*2.2,lean=swing*(5.*dice.w-2.5);
        float c=cos(tip),s=sin(tip);
        vec2 q=position.xy*mark.y;
        q.y*=1.25;
        q=mat2(c,s,-s,c)*q;
        vec3 arm=vec3(q.x*cos(lean),q.y,q.x*sin(lean));
        vec2 right=vec2(out2.y,-out2.x);
        at+=vec3(right*arm.x+out2*arm.y,arm.z);
        eye=eyeOf(at);
        // Bring the line of sight into the frame of the letter.
        eye=vec3(dot(eye.xy,right),dot(eye.xy,out2),eye.z);
        p=position.xy*vec2(1.,1.25);
        roll=dice;which=mark.x;
        ink=clamp((rise*1.35-mark.z*.35-fract(orbit.y/6.2832)*.35)*1.6,0.,1.);
        gl_Position=ink>0.?projectionMatrix*modelViewMatrix*vec4(at,1.):vec4(2.,2.,2.,1.);
      }`,
    fragment:`
      uniform vec3 deep,body,pale;
      uniform float clock,gain,seed;
      varying vec2 p;
      varying vec3 eye;
      varying vec4 roll;
      varying float glow,ink,which;
      ${heatGLSL}
      ${glyphGLSL}
      void main(){
        vec3 e=normalize(eye);
        vec2 slope=e.xy/max(.35,abs(e.z))*sign(e.z);
        float top=glyph(p,which,ink),aa=fwidth(top)+.004;
        float face=1.-smoothstep(-aa,aa,top);
        // Four slices below the face: the letter is as thick as a finger.
        float wall=0.;
        for(int i=1;i<5;i++)wall=max(wall,(1.-smoothstep(-aa,aa,glyph(p-slope*.07*float(i),which,ink)))*(1.-.17*float(i)));
        float ridge1=smoothstep(-.10,0.,top)*face;
        float heat=glow*1.25+.13+.05*sin(clock*2.+roll.x*30.);
        vec3 hot=heated(heat,deep,body,pale);
        vec3 light=hot*face*(.55+1.1*heat)+pale*ridge1*(.10+.8*glow)+mix(deep,body,.55)*wall*(1.-face)*(.25+.9*heat);
        // The heat spills over the edge, only while it is there.
        light+=body*exp(-max(0.,top)*7.)*(1.-face)*glow*.55*(1.-smoothstep(.75,1.,max(abs(p.x),abs(p.y)/1.25)));
        float cover=face*(.35+.55*min(1.,glow*1.5))+wall*(1.-face)*(.25+.45*min(1.,glow));
        if(cover<.004&&max(light.r,max(light.g,light.b))<.004)discard;
        gl_FragColor=vec4(light*gain,cover*gain);
      }`
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.name='Ward letters'
  mesh.frustumCulled=false
  mesh.renderOrder=order
  parent.add(mesh)
  return mesh
}

// The sheet between the orbits: a star drawn by hand that bends with the
// ripples, broken arcs, and the lamps of the hall sliding over the dent.
const starfield=`
  vec3 wave=waves(vec3(p,0.)),h=swell(p);
  vec3 m=normalize(vec3(-h.yz*.8+(vec2(noise(p*2.3+seed),noise(p.yx*2.1-seed))-.5)*.12-p*.16,1.));
  float mirror=hall(reflect(-e,m)*vec3(1.,1.,1.)),edgeOn=pow(1.-abs(dot(e,m)),3.);
  vec2 q=below(p+h.yz*.05,.05);
  float a=atan(q.y,q.x)+clock*.11,rq=length(q);
  float points=5.+floor(fract(seed*.317)*5.),skip=2.+floor(fract(seed*.713)*2.);
  // Chords of a star polygon: the distance to the nearest of its lines.
  float line=9.;
  for(int i=0;i<10;i++){
    if(float(i)>=points)break;
    float b=6.28318*float(i)/points-clock*.11;
    line=min(line,abs(dot(q,vec2(cos(b),sin(b)))-.93*cos(3.14159*skip/points)));
  }
  float pen=noise(q*4.+seed)*.75+.25*noise(q*17.);
  float inside=1.-smoothstep(.90,.93,rq);
  float ink=(1.-smoothstep(.002,.004+.013*pen*pen+fwidth(line),line))*inside;
  float arcs=0.;
  for(int i=0;i<3;i++){
    float at=.36+.29*float(i),n=noise(vec2(cos(a*(1.-.4*float(i))),sin(a*(1.-.4*float(i))))*2.6+float(i)*9.+seed);
    arcs+=(1.-smoothstep(.002,.003+.02*n*n+fwidth(rq),abs(rq-at-.015*n)))*smoothstep(.42,.62,n);
  }
  float torn=.95+.10*(noise(vec2(cos(a),sin(a))*6.+seed)-.5)+.07*(noise(vec2(cos(a),sin(a))*19.)-.5);
  float body1=1.-smoothstep(torn,torn+.03,r),rim=body1*smoothstep(torn-.05,torn,r);
  float heat=wave.x*(.7+.6*pen);
  vec3 vein=heated(heat*1.1+.03,deep,body,pale);
  light+=vein*(ink*(.10+1.3*heat)+arcs*(.14+1.5*heat))*rise;
  float tear=splash(p)*body1;
  light+=heated(min(1.2,tear),deep,body,pale)*tear*.8;
  light+=mix(body,pale,.6)*mirror*mirror*body1*(.05+.7*edgeOn+2.4*abs(h.x)*(.3+wave.x)+.9*wave.y);
  light+=vein*rim*(.10+.9*heat)*(.4+pen);
  light+=body*wave.x*wave.x*body1*(.05+.25*pen*pen);
  // The dent throws a shadow on its far side.
  float dark=smoothstep(.1,.9,abs(h.x))*.3;
  cover=body1*(.02+.12*edgeOn+.26*wave.x+dark)+ink*.25*(.3+heat)+arcs*.3+rim*.16+.35*min(1.,tear);
`

export function createRunes(root,uniforms,{seed,compact}){
  const rng=stream(seed,330),many=compact?2:3+Math.floor(rng()*2),large=Math.floor(rng()*many)
  const rings=Array.from({length:many},(_,i)=>{
    const u=many>1?i/(many-1):1,radius=.32+.7*u,size=i===large?.105+.03*rng():.045+.03*rng()
    return {radius,size,count:Math.floor(6.283*radius/(size*(2.3+1.2*rng()))),gaps:.10+.26*rng(),
      speed:(i%2?-1:1)*(.12+.3*rng())/(.5+radius),depth:.17*(1-u)+.05*rng()}
  })
  const film=createFilm(root,uniforms,{paint:starfield,name:'Ward film'})
  const letters=createLetters(root,uniforms,{rings,seed})
  return {film,letters}
}
