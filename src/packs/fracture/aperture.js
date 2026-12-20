import {instancedFromOwned} from '../../core/geometry/instanced.js'
import * as T from 'three'

// One instanced quad per throat. The background field is sampled on rays
// crossing three virtual planes. Stars shift against the far cloud layer as
// the camera changes position, even while the aperture is motionless.
export function aperture(draw){
  const g=instancedFromOwned(new T.PlaneGeometry(2,2))
  const pose=new T.InstancedBufferAttribute(new Float32Array(7*4),4).setUsage(T.DynamicDrawUsage)
  const shape=new T.InstancedBufferAttribute(new Float32Array(7*4),4).setUsage(T.DynamicDrawUsage)
  g.setAttribute('pose',pose)
  g.setAttribute('shape',shape)
  const transforms=[pose,shape]
  draw('Event horizons',g,vertex,fragment,3,true)
  return ({gates})=>{
    g.instanceCount=gates.length
    for(let i=0;i<gates.length;i++){
      const b=gates[i]
      pose.setXYZW(i,b.x,b.y,b.z,b.angle)
      shape.setXYZW(i,b.rx,b.ry,b.yaw,i)
    }
    for(const attr of transforms){
      attr.clearUpdateRanges()
      if(gates.length){attr.addUpdateRange(0,4*gates.length);attr.needsUpdate=true}
    }
  }
}

const vertex=`
    attribute vec4 pose,shape;
    varying vec2 q;
    varying vec3 ray;
    varying float serial;
    void main(){
      serial=shape.w;
      q=position.xy*1.35;
      float c=cos(pose.w),s=sin(pose.w);
      float y=shape.z;
      vec3 U=vec3(c*cos(y),s,-c*sin(y));
      vec3 V=vec3(-s*cos(y),c,s*sin(y));
      vec3 N=cross(U,V);
      vec3 world=pose.xyz+q.x*shape.x*U+q.y*shape.y*V;
      vec3 eye=(vec4(cameraPosition,1.)-modelMatrix*vec4(world,1.)).xyz;
      ray=eye*mat3(modelMatrix)*mat3(U,V,N);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(world,1.);
    }`

const skyFunctions=`float silk(vec2 p){
      vec2 u=rot(.86)*p;
      float n=.52*cloud(p)+.25*cloud(2.07*u);
      n+=.14*cloud(4.86*p);
      if(level<2.)n+=.074*cloud(9.86*u)+.04*cloud(19.8*p);
      return n;
    }
    float stars(vec2 p,float cut){
      vec2 cell=floor(p);
      vec2 d=fract(p)-.5-.54*(vec2(hash(cell),hash(cell+31.7))-.5);
      float pick=hash(cell+77.);
      float intensity=.51+.49*sin(clock*1.33+pick*2178.);
      float flake=exp(-dot(d,d)*(176.+168.*pick));
      return flake*step(cut,pick)*(.68+intensity);
    }
    vec3 cosmos(vec2 p,vec2 parallax){
      vec2 n=rot(.32*programID+serial)*p;
      vec2 field=n-parallax*.24+vec2(seed*9.3,.04*clock);
      float a=silk(3.12*field);
      float b=silk(6.7*field+vec2(.13*clock+a,a*2.7));
      float rip=exp(-4.2*abs(n.y+.19*sin(4.3*n.x+clock*.28)+.87*(b-.48)));
      vec3 gas=mix(abyss,plasma*(.29+1.12*pow(a,3.)),b*b);
      vec3 sky=abyss*.126+gas*(.11+1.08*rip);
      sky+=sun*.27*rip*smoothstep(.43,.88,a*b+.28*a);
      float glints=stars(19.*(p-.35*parallax)+serial,.82);
      if(level<2.)glints+=.52*stars(41.*(p-.6*parallax),.64);
      return sky+glints*(sun*.89+vec3(.62));
    }
    vec3 world(vec2 p,vec3 sky){
      // Spherical terminator, thin atmosphere and auroral belts.
      float r=length(p);
      vec3 normal=normalize(vec3(p,sqrt(max(.0,1.-dot(p,p))))+vec3(.0001));
      vec3 l=normalize(vec3(-.84,.64,-.42));
      float shine=dot(normal,l);
      vec2 attr=vec2(atan(normal.z,normal.x+.00001)*.78,asin(clamp(normal.y,-.999,.999)));
      float continents=silk(attr*4.74+vec2(clock*.14,0.));
      float curl=.43+.57*cloud(vec2(7.7*attr.x-clock*.17,59.*attr.y+18.*continents));
      vec3 surface=mix(abyss*.19,sun*.68+plasma*.83,continents*curl);
      surface*=.07+max(0.,shine);
      float halo=exp(-17.*abs(1.-r))*(.065+.87*max(.0,shine));
      return mix(surface,sky,smoothstep(.994,1.,r))+(sun+plasma)*halo*1.29;
    }`

const horizonBoundary=`float d=r-.969;
      float gear=0.,jitter=0.,cut=0.;
      float polygon=edition==.0?6.:edition==1.?3.:edition==2.?4.:edition==3.?9.:7.;
      if(family==0.){
        float seam=.062*noise+.039*sin(9.*p.x-clock*1.3);
        d=abs(p.y-seam)-.9*max(.0,1.-p.x*p.x)+max(.0,abs(p.x)-1.);
        d=max(d,abs(p.x)-1.);
      }
      if(family==1.)d=r-.944;
      if(family==2.)d=r-.96;
      if(family==3.||family==5.)d+=.061*noise+.028*sin(phase*26.+7.*phi);
      if(family==4.)d=max(abs(p.y)-.91*max(.0,1.-p.x*p.x),abs(p.x)-1.)+.017*noise;
      if(family==6.){
        float sector=TAU/polygon,arc=mod(phi+.5*sector,sector)-.5*sector;
        d=r*cos(arc)-.85;
        vec2 uv=vec2(phi*(17.+edition)/TAU+.041*sin(r*21.+phi*7.)+.09*noise,r);
        float faults=abs(fract(uv.x)-.5)*r;
        cut=line(faults,.008)*smoothstep(.035,.2,charge+.082*age-r*.4);
        cut+=.46*line(faults-.046,.007)*smoothstep(.47,1.,r);
        jitter=floor(uv.x)*.47;
      }
      if(family==7.)d+=.23*sin(phi*(6.+2.*edition)-3.*r)+.071*noise;`

const horizonInterior=`if(family==0.){
        vec2 uv=rot(.32*edition)*coord;
        uv.y*=1.-.41*smoothstep(.0,1.,abs(coord.x));
        uv.x*=2.02;
        sky=world((uv-vec2(-.14,-.27))/.53,sky);
      }
      if(family==1.){
        float ring=abs(r-.636+.018*sin(phi+.9*clock));
        float burn=.64+.29*noise+.085*sin(217.*r-.82*clock+8.*phi);
        float acc=line(ring,.037)*(.67+.24*cos(phi)+.29*sin(5.*phi-clock));
        sky*=smoothstep(.624,.677,r);
        vec2 dst=p;
        dst.y+=-.1-abs(sin(phi))*.16;
        float fabric=length(vec2(dst.x,3.9*dst.y));
        float belt=(.55+.45*sin(92.*fabric+11.*phi-4.*clock))*(1.-smoothstep(.64,1.52,fabric));
        belt*=smoothstep(.71,.95,fabric);
        sky+=(plasma*.85+sun*.16)*burn*(line(ring,.24)*.37+belt*1.75+1.2*acc);
        sky+=sun*(line(ring,.012)+.23*belt);
        sky*=smoothstep(.57,.631,r);
        thread*=.23;halo*=.19;
      }
      if(family==2.){
        float u=phi/TAU;
        float teeth=abs(fract(u*60.+.05*clock)-.5);
        float pend=abs(fract(u*12.+.01*clock)-.5);
        gear=.56*line(r-.75,.006)+.56*line(r-.927,.006);
        gear+=line(teeth,.032)*smoothstep(.82,.87,r)*step(r,.927);
        gear+=.93*line(pend,.029)*smoothstep(.71,.76,r)*step(r,.935);
        gear+=.48*line(r-.31-.025*sin(23.*phi+3.*clock),.011);
        gear+=.82*line(r-.065,.019);
        float petals=abs(cos(6.*phi+clock*.32));
        gear+=.6*line(r-.39-.26*petals,.009);
        sky*=.47;
      }
      if(family==3.||family==5.||family==7.){
        float a=3.*phi-16.*r+2.7*clock;
        float spiral=pow(.5+.5*cos(a+5.*noise),5.)*.26;
        sky+=(plasma+sun*.075)*(spiral+.47*line(.23*r,.086));
        sky+=sun*.7*line(r,.128)*(.23+.91*charge);
      }
      if(family==4.){
        vec2 uv=coord*vec2(1.83,1.);
        float radius=length(uv),spiral=atan(uv.y,uv.x+.0001);
        float fiber=.36+.64*cloud(vec2(spiral*31.,4.*radius-clock*.37));
        float iris=1.-smoothstep(.74,.82,radius);
        float pupil=length(uv*vec2(2.12+.86*hit,.87));
        vec3 inner=(plasma*1.12+sun*.17)*fiber*(.24+.56*line(radius-.43,.23));
        sky=mix(sky*.16,inner+sky*.46,iris);
        sky+=sun*.43*line(radius-.782,.013);
        sky*=smoothstep(.42,.45,pupil);
        sky+=sun*(.52*line(pupil-.44,.025)+.72*line(length(uv-vec2(-.23,.26)),.07));
      }
      if(family==6.)sky+=cut*(sun*.65+plasma*.46)+.063*sun*cos(jitter);`

const fragment=`
    varying vec2 q;
    varying vec3 ray;
    varying float serial;

    ${skyFunctions}
    void main(){
      vec2 par=normalize(ray+vec3(.0001)).xy;
      vec2 p=q;
      float r=length(p)+.0001,phi=atan(p.y,p.x+.00001);
      float noise=cloud(12.*p+.37*clock)-.5;
      float spread=.013+.027*hit;
      ${horizonBoundary}
      if(d>.22)discard;
      vec2 coord=p-(.1+spread)*par;
      if(family==1.){
        float lens=.25/(r+.04);
        coord=rot(.4*clock-lens)*coord*(1.+lens);
      }
      if(family==6.)coord=rot(jitter)*coord+vec2(.063*cos(jitter),.12*sin(jitter+age));
      float strength=1.-smoothstep(.0,.21,d);
      vec3 sky=cosmos(coord,par);
      float halo=line(d,.074),thread=line(d,.008);
      ${horizonInterior}
      float tint=.52+.44*sin(4.*phi-2.*clock);
      vec3 light=mix(plasma,sun,tint*.42);
      float heat=1.03+.48*noise+.15*sin(23.*phi+5.*noise-clock);
      vec3 col=max(vec3(.0),sky)+light*(halo*.49*heat+gear*1.19)+thread*(sun+.5*plasma)*1.63;
      col+=(.5*hit+.23*burst)*sky;
      float alpha=life*strength;
      if(alpha<.03)discard;
      gl_FragColor=vec4(grade(col),alpha);
      FINAL
    }`
