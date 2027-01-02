import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {instancedPlane} from '../../core/geometry/index.js'

// Solid sections of the buff. Each row describes an object-space surface,
// not a camera-oriented strip. All copies share one indexed grid and
// instance IDs, even when the editor seeks halfway through an unfurl.
const profiles={
  0:[3,100,10,`
    float h=.76+1.36*j+.13*sin(t*1.58+j);
    float phi=x*tau+.48*t;
    vec2 polar=radial(phi);
    float arc=sin(phi+2.1*j);
    float size=.046+.033*pow(.5+.5*cos(phi*12.+j),5.);
    vec2 tube=radial(tau*y)*size;
    p=vec3(polar.x*(1.79-.23*j+tube.x),h+arc*.24+tube.y,polar.y*(1.79-.23*j+tube.x));
    ornament=pow(.5+.5*cos(phi*12.+j),15.);
  `],
  1:[12,36,9,`
    float curl=ang+.39*t+x*x*(1.13+.25*sin(ang+t));
    vec2 section=radial(y*tau);
    float breadth=.22*sin(pi*pow(x,.56))*(1.14-.62*x);
    vec2 reach=radial(curl)*(1.73+.24*d-.63*sin(x*pi)+x*x*.41+section.x*breadth);
    reach+=radial(curl+pi*.5)*section.y*breadth*.62;
    p=vec3(reach.x,.13+x*(3.45+1.53*a+.31*cos(t*3.47+ang)),reach.y);
    ornament=exp(-19.*abs(section.x))+.36*pow(x,3.);
  `],
  2:[3,90,8,`
    float phi=ang+4.18*x+t*2.93;
    float tube=.09*(.3+.7*sin(x*pi));
    vec2 section=radial(tau*y)*tube;
    vec2 reach=radial(phi)*(1.94-.54*x+.18*sin(3.*phi)+section.x);
    p=vec3(reach.x,.34+2.86*x+.23*sin(phi-1.59*t)+section.y,reach.y);
    ornament=.29+.58*pow(.5+.5*cos(15.*x+1.34*t),6.);
  `],
  3:[12,24,12,`
    float orbit=ang+t*.215;
    float v=.23+.77*x;
    vec2 section=radial(y*tau);
    float s=.55*pow(max(0.,sin(pi*x)),.73);
    vec2 corner=vec2(2.74*v,.113*sin(x*pi)+section.x*s*.77);
    vec2 reach=rot(orbit)*corner;
    p=vec3(reach,.27+sin(pi*x)*.52+section.y*s*.8);
    p.yz=rot(.18)*p.yz;
    p.y+=2.99;
    ornament=pow(.5+.5*cos(y*tau*4.),19.)+.74*pow(x,4.);
  `],
  4:[18,32,14,`
    float tier=step(10.,j);
    float phi=j*2.39996323+.38*t;
    float bloom=.5+.5*sin(t*1.97+ang*.67);
    float span=mix(2.69,1.37,tier);
    float bend=(.46+.47*bloom)*x;
    float shape=pow(max(0.,sin(pi*x)),.65);
    vec2 section=radial(y*tau);
    float fold=section.x*section.x;
    float w=shape*(.98-.37*tier)*section.x;
    float reach=.22+span*(.61+.39*bloom)*sin(bend*1.9)+shape*(section.y*.095-fold*.34);
    vec2 q=radial(phi)*reach+radial(phi+1.5708)*w;
    p=vec3(q.x,.09+(2.43+1.69*tier)*x*(1.-.41*bloom)+shape*.22+fold*.23*shape,q.y);
    p.xz+=wind*(.057*x*x);
    ornament=exp(-17.*abs(section.x))+.84*pow(fold,6.);
  `],
  6:[3,82,9,`
    float phi=ang+x*tau+t*.37;
    vec2 section=radial(tau*y);
    float radius=2.14+.078*section.x;
    p=vec3(radius*cos(phi),.116*section.y,radius*sin(phi));
    p.xy=rot((j-1.)*.89)*p.xy;
    p.xz=rot(t*.41)*p.xz;
    p.y+=2.19;
    ornament=step(.51,fract(phi*5.73))*(.21+.53*pow(section.x*section.x,4.));
  `],
  7:[3,83,9,`
    float phi=ang+x*tau+t*1.17;
    vec2 section=radial(tau*y)*(.12+.046*sin(8.*phi));
    float radius=1.89+.19*sin(t+j)+section.x;
    p=vec3(radius*cos(phi),section.y,radius*sin(phi));
    p.xy=rot(.52+j*.81+sin(t*.72)*.43)*p.xy;
    p.xz=rot(t*.51)*p.xz;
    p.y+=2.63;
    ornament=.17+.68*pow(.5+.5*cos(phi*9.),8.);
  `],
  9:[16,24,8,`
    float phi=j*2.39996323+t*.12;
    float reveal=smoothstep(.04+.14*a,.35+.19*a,phase);
    vec2 section=radial(y*tau);
    float weight=min(1.,x*7.)*(1.-.35*x)*(1.-smoothstep(.59,.999,x));
    float width=weight*(.4+.22*d);
    float radius=.59+.51*a+x*(1.75-.81*a);
    vec2 v=radial(phi)*(radius+width*section.x)+radial(phi+pi*.5)*width*section.y;
    p=vec3(v.x,.066+x*(2.08+2.61*d)*reveal,v.y);
    p.xz*=.71+.29*reveal;
    ornament=pow(.5+.5*cos(y*tau*8.),12.)+.53*pow(x,3.);
  `],
  10:[9,17,14,`
    float phi=ang+.47*t;
    float v=2.*y-1.;
    float width=(.47+.19*sqrt(y))*smoothstep(-.08,.27,y);
    float bow=sin(x*pi);
    float radius=2.19+.23*bow-.17*v*v;
    float u=2.*x-1.;
    vec2 q=radial(phi)*radius+radial(phi+1.570796)*u*width;
    p=vec3(q.x,1.96+.19*cos(phi*3.)+v*1.01+.23*bow*y*y,q.y);
    ornament=exp(-26.*abs(abs(u)-.88))+exp(-21.*abs(abs(v)-.88));
    ornament+=exp(-22.*abs(abs(u)+abs(v)*1.36-.61));
    ornament+=.68*exp(-21.*abs(u))+.9*exp(-19.*(u*u+v*v));
  `],
  11:[2,138,10,`
    float phi=1.64*tau*x+t*1.38+ang;
    vec2 section=radial(tau*y)*(.18*sin(x*pi));
    vec2 q=radial(phi)*(.5+1.08*sin(x*pi)+section.x);
    p=vec3(q.x,.09+x*4.68+section.y,q.y);
    ornament=.11+.55*pow(.5+.5*sin(x*39.+t*4.),8.);
  `],
  12:[28,24,9,`
    float side=mod(j,2.)<.5?-1.:1.;
    float k=(floor(j*.5)+.5)/14.;
    vec2 section=radial(tau*y);
    float beam=.084*pow(max(0.,sin(x*pi)),.68);
    float arc=sin(k*pi);
    p.x=(k-.5)*(4.15+x*1.72)+section.x*beam;
    p.y=2.84+side*arc*(1.02+x*(.47+.51*a))+.16*sin(x*4.1+t*.48+k*4.)*x;
    p.z=arc*(.49+.36*sin(pi*x)+section.y*beam)+x*x*(.2+.49*a);
    ornament=exp(-17.*abs(section.x))+.68*pow(x,3.);
  `],
  13:[6,68,10,`
    float ring=floor(j*.5);
    float corner=x*4.;
    float a0=floor(corner)*pi*.5;
    float phi=(mod(j,2.)<.5?1.:-1.)*t*.58+ang;
    vec2 section=radial(tau*y);
    float span=1.1+.53*ring+.088*section.x;
    p.xy=rot(phi)*mix(radial(a0),radial(a0+pi*.5),fract(corner))*span;
    p.z=(j-2.5)*.51+.067*section.y;
    p.yz=rot(.26*sin(.57*t+ang))*p.yz;
    p.y+=2.64;
    ornament=pow(.5+.5*cos(x*tau*12.),12.);
  `],
  14:[6,70,9,`
    float phi=ang+x*x*6.67+t*.67;
    vec2 section=radial(tau*y);
    float tube=(.012+.14*x)*sin(pi*x);
    vec2 q=radial(phi)*(2.21*(1.-x)+.46*sin(x*3.13)+section.x*tube);
    q+=radial(29.*x+ang+t)*.12*(1.-x);
    p=vec3(q.x,.029+2.22*x+.18*sin(t*1.8*x+ang)+tube*section.y,q.y);
    ornament=smoothstep(.59,.91,sin(17.*x-4.*t));
  `]
}

const ridgePattern=(family,shell) => family===9?`
        float cut=fract(8.*y);
        float a=abs(cut-.5);
        ridge=.038+smoothstep(.43,.51,a)+.18*pow(x,3.);
        float muscle=sin(local.x*7.7+local.y*9.+local.z*5.+sin(x*13.7));
        float fault=exp(-abs(muscle)*11.);
        ridge+=fault*.46;
        `:family===4?`
        float leaf=cos(y*6.2831853);
        float vein=abs(fract(x*9.1-abs(leaf)*1.29)-.5);
        ridge=exp(-abs(leaf)*32.)+.41*exp(-vein*19.)+.91*pow(abs(leaf),15.);
        `:shell?`
        vec2 uv=2.*st-1.;
        float edge=max(abs(uv.x),abs(uv.y));
        float crest=abs(uv.x)+abs(uv.y)*.71;
        ridge=exp(-abs(edge-.91)*41.)+.29*exp(-abs(edge-.76)*47.);
        ridge+=.84*exp(-abs(crest-.53)*42.)+.36*exp(-abs(crest-.39)*42.);
        ridge+=.71*exp(-abs(uv.x)*31.)+1.12*exp(-52.*dot(uv,uv));
        `:''

const polishPattern=(family,shell) => family===9?`
        float vein=abs(sin(local.y*3.1+local.x*2.7+.3*sin(7.*local.z+local.x*9.)));
        float facet=fract(8.*y);
        float spectral=pow(.5+.5*dot(n,normalize(vec3(.71,.34,-.4))),2.);
        c=mix(c,ink*.071,clamp((1.-spectral)*.69+.14*facet,0.,1.));
        c+=mix(mid,tip,.32)*exp(-17.*vein)*.45;
        c+=tip*pow(1.-facet,21.)*(.23+.61*trace);
        c+=tip*pow(x,5.)*1.11;
        `:family===3?`
        float hot=pow(.5+.5*cos(y*6.2831853*5.+sin(x*4.)),12.);
        c=mix(c,ink*.06,.51-.37*hot);
        c+=tip*(.33*hot+exp(-26.*abs(x-.71))*.41);
        `:shell?`
        float polish=pow(.5+.5*sin(local.z*16.+tempo+local.y),4.);
        c=mix(c,ink*.035,.59-.11*polish);
        c+=mix(mid,tip,.73)*(.69+.49*polish)*ridge;
        `:''

export function sculpt(group,u,family,lod=0){
  if(!profiles[family])return
  const [count,n,m,law]=profiles[family]
  const scale=[1,.77,.55,.39][lod]??1
  const nx=Math.max(8,Math.round(n*scale/4)*4)
  const ny=family===9?8:Math.max(5,Math.round(m*scale))
  const grid=instancedPlane({width:1,height:1,segX:nx,segY:ny,count})
  const shell=family===10
  const material=fxMaterial({
    uniforms:u,transparent:true,side:T.DoubleSide,forceSinglePass:true,
    depthWrite:!shell&&family!==4,blending:T.NormalBlending,vertexChunks:['rot'],
    vertex:`
      uniform float tempo,launch,phase,seedPhase;
      uniform vec2 wind;
      varying vec3 space,local;
      varying vec4 band;
      const float pi=3.14159265359,tau=6.28318530718;
      vec2 radial(float a){return vec2(cos(a),sin(a));}
      void main(){
        float x=uv.x,y=uv.y,j=float(gl_InstanceID),ang=tau*j/${count}.;
        float a=fract(j*.381966+seedPhase),d=fract(j*.732051+.33*seedPhase);
        float t=tempo,ornament=0.;
        vec3 p;
        ${law}
        local=p;
        p*=vec3(launch,.32+.68*launch,launch);
        space=(modelViewMatrix*vec4(p,1.)).xyz;
        band=vec4(uv,ornament,ang);
        gl_Position=projectionMatrix*vec4(space,1.);
      }`,
    fragment:`
      uniform vec3 ink,mid,tip;
      uniform float tempo,release,style,gain,seedPhase;
      varying vec3 space,local;
      varying vec4 band;
      void main(){
        vec3 n=normalize(cross(dFdx(space),dFdy(space))+vec3(.0000001));
        vec3 viewDir=normalize(-space);
        n*=sign(dot(viewDir,n));
        float r=clamp(dot(viewDir,n),0.,1.);
        float fresnel=pow(1.-r,2.7);
        vec3 h=normalize(viewDir+vec3(-.57,.79,.22));
        float anis=pow(max(.0,dot(n,h)),26.);
        float sheen=pow(max(.0,dot(n,h)),6.);
        float key=clamp(dot(n,normalize(vec3(.39,.75,.49))),0.,1.);
        vec3 d=reflect(-viewDir,n);
        float sun=pow(.5+.5*sin(d.y*11.+d.z*3.+.54*tempo),8.);
        float gleam=smoothstep(-.41,.63,d.y);
        vec2 st=band.xy;
        float x=st.x,y=st.y;
        float lobe=sin(x*21.+tempo*2.47+band.w);
        float trace=.5+.5*sin(x*5.4-tempo*2.23+band.w);
        float m=.074+.34*key+.17*gleam+.067*lobe;
        float ridge=band.z;
        ${ridgePattern(family,shell)}
        vec3 c=mix(ink*.084,mid*.36,clamp(m,0.,1.));
        c*=.31+.64*trace;
        c+=mix(mid,tip,.22)*(fresnel*.49+.21*sheen+.18*sun);
        c+=mix(mid,tip,.61)*(1.27*anis+.12*gleam*sun+.64*ridge)*(.32+.68*trace);
        c+=tip*pow(trace,39.)*.29;
        ${polishPattern(family,shell)}
        c*=.98+.24*release;
        float alpha=(.73+.22*key+.17*fresnel)*gain;
        ${family===4?'alpha*=.46+.38*ridge;':''}
        ${shell?'alpha*=1.12+.16*ridge;':''}
        if(style>2.5)c=floor(c*4.+.39)*.25;
        if(style==1.)c*=.71;
        if(alpha<.012)discard;
        gl_FragColor=vec4(max(c,vec3(0.)),min(1.,alpha));
      }`
  })
  const obj=new T.Mesh(grid,material)
  obj.renderOrder=6;obj.frustumCulled=false;obj.name='Empower · sculpted shell'
  group.add(obj)
}
