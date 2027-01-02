import {Matrix3,Vector3,Vector4} from 'three'
import {surface} from '../../../core/formKit/index.js'
import {common,lamp,wonder} from '../kit.js'

// Light bends here for real: every pixel follows its ray round the hole in
// small steps (Schwarzschild, one unit = the radius of no return). The disc,
// the star and the sky behind are all seen along that bent way, so the far
// half of the disc stands over the shadow and the star melts into a ring when
// it passes behind.
const RS=.41,FAR=11.5,HIGH=3.5,TEAR=5.1,END=9.05
// Tilt of the disc towards the eye and its lean in the picture.
const stands=[[.24,.13],[.36,-.22],[.20,.32]]

export const plan=seed=>common(seed,roll=>({layout:roll.int(0,2),count:roll.int(12,18)}))

const held=(a,b,x)=>{const u=Math.min(1,Math.max(0,(x-a)/(b-a)));return u*u*(3-2*u)}
// The star in the plane of the disc: how far, which way, and how much of its
// fall is over. It passes behind the hole three seconds in.
export function starOf(own,t){
  const u=Math.min(1,Math.max(0,(t-.6)/(TEAR-.6))),turned=v=>(1.9*v+3.3*v**3)*own.path
  const r=10.4-7.2*(.45*u+.55*u**3),a=-Math.PI/2+own.direction*(turned(u)-turned(.56))
  return {u,r,a,x:Math.cos(a)*r,z:Math.sin(a)*r}
}

const card=`uniform vec4 hole;
vec3 surface(vec2 u){
  vec3 c=vec3(0.,${HIGH},0.),toEye=normalize(eyePoint()-c),right=normalize(cross(vec3(0.,1.,0.),toEye)+1e-5),up=cross(toEye,right);
  vec2 f=(u-.5)*2.*hole.x*${(FAR*1.04).toFixed(2)};
  return c+right*f.x+up*f.y;
}
`
// The shadow itself is solid and stands behind the card, further than the card
// softens at a contact (particleDepth.js). Mist and light that lie behind the
// hole are drawn after it and would otherwise shine through.
const shadow=`uniform vec4 hole;
vec3 surface(vec2 u){
  vec3 c=vec3(0.,${HIGH},0.),way=eyePoint()-c,toEye=normalize(way),right=normalize(cross(vec3(0.,1.,0.),toEye)+1e-5),up=cross(toEye,right);
  float a=u.x*6.2831853;
  return c-toEye*.2+(right*cos(a)+up*sin(a))*u.y*hole.x*2.56*(1.+.2/length(way));
}
`
const paint=(steps,stride)=>`
uniform vec3 deep,body,glow;
uniform mat3 stand;
uniform vec4 hole,star,state;
uniform vec3 pull;
uniform float knots;
// hole: metres of one unit, fire of the disc, fire of the jets, sky.
// star: place and radius. state: stretch, light, how far the disc is filled, way round.
vec3 burn(float heat){
  vec3 c=mix(deep*.55,body,smoothstep(.05,.62,heat));
  c=mix(c,glow,smoothstep(.55,1.25,heat));
  return mix(c,vec3(.82,.90,1.15),smoothstep(1.5,3.2,heat))*(.25+1.25*heat);
}
float streaks(vec2 q,float r,float turned){
  vec2 d=spun(turned)*q/r;
  float broad=strata(vec3(d*2.1,r*1.25+pattern)),fine=lattice(vec3(d*5.2,r*5.6+3.*broad+pattern)),hair=lattice(vec3(d*7.,r*17.+5.*broad));
  return .16+1.25*broad*broad+.95*pow(1.-abs(2.*fine-1.),3.)*broad+.42*hair*fine;
}
// What the ray meets where it cuts the plane of the disc.
vec4 disc(vec3 p,vec3 v){
  float r=length(p.xz),way=state.w;
  if(r<2.35||r>${FAR.toFixed(1)})return vec4(0.);
  vec3 go=way*vec3(-p.z,0.,p.x)/r;
  float speed=.40*sqrt(3./max(r,3.)),shift=1./(1.+speed*dot(go,v)),beam=min(2.1,shift*shift*shift);
  // Matter further in runs faster. Two pictures take turns, so it never winds up.
  float w=now()*.21,a=fract(w),b=fract(w+.5),blend=abs(2.*a-1.),spin=way*34.*pow(r,-1.5);
  float n=mix(streaks(p.xz,r,spin*(a-.5)),streaks(p.xz,r,spin*(b-.5)+2.),blend);
  float full=state.z,edge=smoothstep(2.4,3.05,r)*smoothstep(full,full*.52,r);
  float hot=pow(3.05/r,.72),light=.52*n*n*edge*hot*hole.y;
  // Knots of the torn star that still run round.
  float ang=atan(p.z,p.x),lane=floor(r*1.1),k=fract(ang/6.28318-way*now()*.9*pow(lane/1.1+.5,-1.5)*2.4+lane*.37);
  float knot=exp(-pow((k-.5)*r*(4.2-.12*knots),2.))*exp(-pow(fract(r*1.1)-.5,2.)*18.)*step(fract(lane*.61+pattern),knots/19.);
  light+=1.5*knot*edge*hole.y*hot;
  // The thread drawn out of the star: ahead of it down to the disc, and a tail behind.
  float sr=length(star.xz),sa=atan(star.z,star.x),lead=log(max(sr,.1)/r),drawn=state.x-1.;
  float off=ang-sa-way*lead*2.05;off=abs(mod(off+3.14159,6.28318)-3.14159)*r;
  float wide=.10+.16*smoothstep(0.,1.6,abs(lead))+.05*r*.3,reach=lead>0.?smoothstep(1.35*drawn+.02,0.,lead):smoothstep(.5*drawn+.02,0.,-lead);
  float thread=exp(-off*off/(wide*wide))*reach*smoothstep(.02,.5,drawn)*state.y*(.6+.9*lattice(vec3(lead*9.-now()*5.,off*4.,pattern)));
  vec3 col=burn(light*beam)*min(1.,light*2.4)+mix(glow,vec3(.62,.80,1.2),.35)*thread*2.3*min(1.8,beam);
  return vec4(col,min(.96,light*1.15+thread*.8));
}
vec3 sky(vec3 v){
  vec3 q=v*26.,i=floor(q),f=q-i,c=cellular3(i+pattern);
  float d=length(f-(.25+.5*c)),big=pow(c.x,14.),s=exp(-d*d*(150.-90.*big))*(.35+5.*big)*step(.45,c.y);
  vec3 q2=v*61.,i2=floor(q2),c2=cellular3(i2+9.);
  s+=.8*exp(-dot(q2-i2-.5,q2-i2-.5)*46.)*step(.72,c2.z)*c2.x;
  float mist=strata(v*2.6+pattern),veins=strata(v*6.5+mist*2.5);
  vec3 cloud=mix(vec3(.010,.036,.105),vec3(.050,.028,.120),smoothstep(.44,.70,mist))*pow(smoothstep(.34,.82,veins*.55+mist*.55),1.5)*2.2;
  return cloud+vec3(.004,.006,.016)+mix(vec3(.72,.84,1.2),vec3(1.2,.88,.66),c.z)*s;
}
vec4 paint(Hit h){
  if(hole.x<.004)discard;
  vec3 c=vec3(0.,${HIGH},0.),o=((vEye-c)/hole.x)*stand,v=normalize(vPos-vEye)*stand;
  float b=dot(o,v),q=b*b-dot(o,o)+${(FAR*FAR).toFixed(1)};
  if(q<=0.)discard;
  float jitter=cellular(vec3(gl_FragCoord.xy,3.))-.5;
  vec3 p=o+v*max(0.,-b-sqrt(q)),turnedAbout=cross(p,v),light=vec3(0.);
  float h2=dot(turnedAbout,turnedAbout),off=sqrt(h2),veil=1.,beams=0.,near=9.,grazing=99.,inside=0.;
  p+=v*jitter*.25;
  for(int i=0;i<${steps};i++){
    float r2=dot(p,p),r=sqrt(r2);
    grazing=min(grazing,r);
    if(r<1.02){inside=1.;break;}
    if(r>${(FAR+.3).toFixed(1)}&&dot(p,v)>0.)break;
    float ds=r*${stride}*(r<3.?.62:1.);
    v-=1.5*h2*p/(r2*r2*r)*ds;
    vec3 to=p+v*ds;
    // The star, drawn out towards the hole.
    if(state.y>.01){
      vec3 w0=p-star.xyz,w1=to-star.xyz;
      w0-=pull*dot(w0,pull)*(1.-1./state.x);w1-=pull*dot(w1,pull)*(1.-1./state.x);
      vec3 go=w1-w0;
      float s=clamp(-dot(w0,go)/max(dot(go,go),1e-5),0.,1.);
      vec3 m=w0+go*s;
      float d=length(m)/star.w;
      near=min(near,d);
      if(d<1.){
        vec3 face=normalize(m-normalize(v)*sqrt(1.-d*d)*star.w);
        float rim=sqrt(1.-d*d),cells=plates(face*3.1+vec3(0.,now()*.35,pattern)).x,flow=strata(face*2.6+vec3(now()*.3,0.,pattern));
        float heat=.30+.55*rim+.55*(1.-smoothstep(.15,.75,cells))*flow+.35*smoothstep(.55,.8,flow);
        light+=veil*mix(vec3(.10,.24,.85),vec3(.86,1.10,1.55),smoothstep(.35,1.15,heat))*(.25+1.05*heat)*state.y;
        veil*=1.-state.y;
        near=1.;
        if(veil<.02)break;
      }
    }
    if(p.y*to.y<0.){
      vec4 hit=disc(mix(p,to,p.y/(p.y-to.y)),normalize(v));
      light+=veil*hit.rgb;
      veil*=1.-hit.a;
      if(veil<.02)break;
    }
    if(hole.z>.01){
      vec3 m=.5*(p+to);
      float y=abs(m.y),w=.24+.075*y,x=length(m.xz)/w,front=hole.z*11.;
      float core=exp(-x*x*2.4)*1.6+exp(-x*x*.55)*.30,wave=.5+.9*lattice(vec3(m.xz*1.4,y*1.1-now()*15.));
      beams+=veil*core*wave*smoothstep(1.,1.9,y)*smoothstep(front,front-3.,y)*smoothstep(${FAR.toFixed(1)},6.,y)*ds/(.55+w);
    }
    p=to;
  }
  vec3 dir=normalize(v);
  light+=mix(vec3(.42,.62,1.35),vec3(1.15,1.25,1.5),min(1.,beams*.5))*beams*1.25*min(1.,hole.z*1.4);
  light+=vec3(.34,.56,1.25)*state.y*(.62*exp(-3.8*(near-1.))+.10*exp(-1.1*(near-1.)))*step(1.,near)*(near<9.?1.:0.)*(1.-.8*inside);
  // Light that has gone round the hole gathers in a hair of fire on its rim.
  float ringed=exp(-pow((off-2.66)/(.018+.8*fwidth(off)),2.));
  light+=burn(.95)*ringed*.55*min(1.,hole.y)*veil;
  float torn=strata(vec3(vPos.xy*.55,pattern+now()*.05)),fade=smoothstep(${(FAR*.99).toFixed(2)},${(FAR*.42).toFixed(2)},off+(torn-.5)*4.2)*hole.w*smoothstep(.0,1.5,vPos.y+.9*(torn-.5));
  float far=(1.-inside)*veil;
  light+=sky(dir*vec3(1.,1.,1.))*far*fade;
  float cover=max(1.-veil,max(inside,fade*.97));
  float seen=max(cover,min(1.,max(light.r,max(light.g,light.b))));
  if(seen<.004)discard;
  return vec4(light/seen,seen);
}
`
// 1. A star is torn apart by a black hole.
export default (group,recipe)=>{
  const own=plan(recipe.seed),[tilt,lean]=stands[own.layout],scale=RS*own.size
  const hole={value:new Vector4()},star={value:new Vector4(0,0,0,.8)},state={value:new Vector4(1,0,4,own.direction)},pull={value:new Vector3(1,0,0)}
  // The disc leans towards the eye and to a side.
  const x=new Vector3(Math.cos(lean),Math.sin(lean),0),y=new Vector3(-Math.sin(lean)*Math.cos(tilt),Math.cos(lean)*Math.cos(tilt),Math.sin(tilt)),stand=new Matrix3()
  const z=new Vector3().crossVectors(x,y);stand.set(x.x,y.x,z.x,x.y,y.y,z.y,x.z,y.z,z.z)
  const place=t=>{const s=starOf(own,t);return new Vector3(s.x,0,s.z).applyMatrix3(stand).multiplyScalar(scale).add(new Vector3(0,HIGH,0)).toArray()}
  const w=wonder(group,recipe,own,{spots:[[0,HIGH,0],[0,.04,0],place(TEAR)],axis:y.toArray(),uniforms:{hole,star,state,pull,stand:{value:stand},knots:{value:own.count}}})
  const {H,s,detail}=w
  surface(group,{name:'Shadow of the hole',columns:detail.pick(72,48,32),rows:1,uniforms:w.uniforms,detail,closed:true,flat:true,shape:H+shadow,paint:H+'vec4 paint(Hit h){return vec4(0.,0.,0.,1.);}'})
  surface(group,{name:'Black hole',columns:1,rows:1,uniforms:w.uniforms,detail,order:5,transparent:true,shape:H+card,paint:H+paint(detail.pick(96,64,40),detail.pick('.082','.12','.19'))})
  // Dust of the ground and stray light are drawn in, first a little, then hard.
  w.sparks([{mode:'gather',spot:0,at:[s(1.4),s(4.6)],count:220,span:1.5},{mode:'gather',spot:0,at:[s(6),s(8.8)],count:260,span:1.1}],
  {name:'Dust drawn in',pullOf:[7.2,.55,.5,-.32],grain:[.009,.034],stretch:8,order:2})
  w.sparks([{mode:'burst',spot:2,at:s(TEAR),count:180,span:1.5},{mode:'burst',spot:0,at:s(END),count:240,span:1.0},{mode:'burst',spot:1,at:s(TEAR+.42),count:120,span:.9,spread:.02}],
  {throwOf:[7.5,1,1.2,.1],grain:[.009,.034],stretch:8})
  w.ribbons({name:'Light that falls in',spot:0,at:[2.2,3.4,4.5,6.6,7.5,8.4].map(s),span:.95,count:30,wide:.085,way:'inward',coil:[6.6,.7,.5,-.12],spread:.03,order:2})
  w.lights([{kind:'flash',spot:2,at:s(TEAR),span:.7,radius:3.4,power:1.15},{kind:'ring',spot:1,at:s(TEAR+.42),span:1.1,radius:6.4,power:.9},
    {kind:'glow',spot:1,at:s(TEAR+.42),span:3.2,radius:3.6,power:.8},{kind:'flash',spot:0,at:s(END),span:.75,radius:4.4,power:1.3},{kind:'ring',spot:1,at:s(END+.06),span:.9,radius:6.8,power:.8}])
  w.dome({name:'Last breath',spot:0,at:s(END),span:.8,radius:4.4,whole:true})
  return lamp(w,[{at:.4,rise:1.4,hold:3.2,fall:.3,power:9,place},{at:TEAR,rise:.1,hold:2.2,fall:1.2,power:26,place:[0,HIGH,.6]},{at:END,rise:.05,fall:.8,power:34,place:[0,HIGH,0]}],t=>{
    const {u,r,x:sx,z:sz}=starOf(own,t),born=held(0,1.3,t),gone=1-held(8.35,END,t),lit=held(TEAR-.1,TEAR+.5,t)
    hole.value.set(scale*Math.max(.001,(born+.05*Math.sin(born*Math.PI))*gone**.8),(.10+.42*held(1.8,TEAR,t)+(1.0+.9*Math.exp(-2.2*Math.max(0,t-TEAR)))*lit)*(recipe.hitPower??1)*held(.7,2,t),lit*held(TEAR+.1,TEAR+.65,t)*(1-held(7.3,8.3,t)),born*gone)
    state.value.set(1+.12*u+3.6*u**5,held(.6,1.5,t)*(1-held(TEAR-.12,TEAR+.12,t)),3.6+3.4*held(1.8,TEAR,t)+(FAR-7)*held(TEAR,TEAR+.6,t),own.direction)
    star.value.set(sx,0,sz,1.12*own.size*(1-.40*u**4))
    pull.value.set(-sx/r,0,-sz/r)
  })
}
