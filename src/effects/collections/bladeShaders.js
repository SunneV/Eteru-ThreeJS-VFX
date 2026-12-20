import {sq as glslSq} from '../../core/glsl/math.js'
import {grain as glslGrain} from '../../core/glsl/noise.js'

const common=`
    uniform vec3 shade,hue,hot;
    uniform float clock,tempo,blast,mode,arcFlash,eclipse,variant;
    uniform vec2 breeze;
    const float tau=6.28318530718;
    ${glslSq}
    ${glslGrain}
    float fb(vec2 p){return .54*grain(p)+.28*grain(p*2.08+3.)+.18*grain(p*4.3);}
    float gate(){return smoothstep(0.,.017,clock)*(1.-smoothstep(.88,1.,clock));}
  `

// Camera-facing edges expand from the true 3D tangent. The signed
// cross-section is kept in the fragment stage for antialiasing and ink.
const edgeVertex=common+`
    attribute vec3 tangent3;
    attribute vec4 span,info;
    varying vec4 v,l;
    void main(){
      float t=clock-span.x;
      float age=(t-span.y*uv.x)/span.z;
      float f=sat(age);
      vec3 p=position;
      if(info.y!=3.){
        p.xz+=breeze*sq(f)*.027;
        p.y+=f*.082;
      }
      vec4 mv=modelViewMatrix*vec4(p,1.);
      vec3 along=normalize(mat3(modelViewMatrix)*tangent3);
      vec2 side=vec2(-along.y,along.x);
      float drift=sin(uv.x*13.+info.x*9.+clock*11.);
      float trail=1.-.49*f;
      float ww=span.w*uv.y*trail*(1.+.061*drift*blast);
      mv.xy+=side/max(.002,length(side))*ww*length(modelViewMatrix[0].xyz);
      v=vec4(uv,age,info.x);
      l=vec4(info.y,t,span.y,span.w);
      gl_Position=projectionMatrix*mv;
      if(t<-.012||t>span.y+span.z+.017)gl_Position=vec4(3.,3.,1.,1.);
    }`

const edgeStyle=`
      if(mode<.5){
        float trail=smoothstep(.22,.89,grainy+.38*(1.-band));
        float glare=exp(-5.3*band);
        vec3 tint=mix(hue,vec3(.86,.91,.98),.54);
        c=mix(tint,hot,glare)*(.73+.23*tip);
        alpha=(1.-smoothstep(.06,.98,band))*trail*(.51+.39*glare);
      }else if(mode<1.5){
        float filament=exp(-17.*abs(x+.16+warp));
        float caustic=exp(-6.*band);
        float loose=smoothstep(.19,.89,grainy);
        float wake=caustic+filament+.32*tip;
        vec3 color=mix(shade,hue,.44+.44*loose);
        c=mix(color,hot,sat(wake*.72));
        c*=.81+1.98*wake+.54*grainy+1.69*tip;
        alpha=(1.-smoothstep(.13+.11*loose,.88+.1*n,band))*(.46+.47*loose+.42*wake);
        if(core>.5){
          float etch=abs(x-.52+.17*grainy);
          c+=hue*(.68+tip)*exp(-23.*etch);
          alpha+=.52*exp(-19.*etch);
        }
      }else if(mode<2.5){
        float brush=n*.19+grainy*.153;
        float bristles=smoothstep(.41,.72,grainy+sin(18.*x+.61*n)*.09);
        c=mix(shade,hue,smoothstep(.18,.93,1.-band+.33*brush));
        c=mix(c,hot,smoothstep(.56,.82,1.-band+brush*.5));
        alpha=(1.-smoothstep(.49+brush,.69+brush,band))*(.63+.37*bristles);
      }else{
        band=abs(x+.16*step(.61,n)*sin(q*14.));
        float aa=min(.062,max(.009,fwidth(band)));
        c=mix(shade,hue,1.-smoothstep(.57,.57+aa,band));
        c=mix(c,hot,1.-smoothstep(.19,.19+aa,abs(x+.07)));
        alpha=1.-smoothstep(.84,.84+aa,band);
      }`

const edgeReflections=`
      // A broken leading edge, dragged pigment and a hairline reflection
      // run at different speeds along the blade. Filter subpixel lines.
      if(core>.5&&mode<2.5&&eclipse<.5){
        float u=q*5.2-clock*4.8+seed*11.;
        float curved=x+.15*(n-.5)+.086*sin(q*9.+clock*2.);
        float aa=clamp(fwidth(curved),.009,.41);
        float glint=1.-smoothstep(.006,.029+aa,abs(curved-.61));
        float stria=sin(curved*34.+2.1*grainy+u*.86)*.5+.5;
        float fiber=smoothstep(.74,.97,stria)*smoothstep(.23,.71,grainy);
        float edgeLight=glint*.041/(.041+aa)+.36*fiber*(1.-smoothstep(.62,.95,band));
        c+=mix(hue,hot,.76)*edgeLight*(mode<.5?.6:1.41)*(1.+tip);
        c*=.81+.22*grainy+.11*stria;
        alpha=sat(alpha*(.92+.11*fiber)+glint*.21*(1.-fwidth(q)));
        // A narrow displaced shadow separates specular threads from
        // the outer edge, including in bright exposures.
        float shadow=exp(-abs(curved+.43+.096*grainy)*23.);
        float groove=exp(-abs(curved-.14+.057*stria)*29.);
        c*=1.-.52*shadow;
        c+=hot*groove*.76;
        alpha=sat(alpha+.17*groove);
        float bleed=exp(-abs(curved+.68)*11.)*grainy;
        alpha+=bleed*.23;
      }`

const edgeAccent=`
      if(core<.5){
        c=mix(hue,hot,(.41+.37*n)*(1.-.91*eclipse))*(mode==1.?1.89:1.);
        alpha=(1.-smoothstep(.13,1.,band))*(role==2.?1.:.77);
      }else if(eclipse>.5){
        float shadow=abs(x+.12)+.074*grainy;
        c=mix(shade*.44,hue*(mode==1.?3.:1.),1.-smoothstep(.12,.34,shadow));
        c+=hot*exp(-42.*abs(x+.14))*(mode==1.?2.:.62);
        c+=hue*exp(-21.*abs(shadow-.82))*(mode==1.?1.4:.6);
        alpha=1.-smoothstep(.74,.97,shadow);
      }
      if(mode==3.)a=step(.24,a)*(.83+.17*step(.61,a));
      if(role==5.)c+=hot*.78;
      if(core>.5&&mode<2.5){
        float nick=x+.24*(grainy-.5);
        float wire=exp(-49.*abs(abs(nick)-.68))+.64*exp(-61.*abs(nick-.19));
        float channel=smoothstep(.23,.81,abs(nick));
        if(variant==3.||variant==8.||variant==9.){
          c=mix(shade*.28,hue,channel)*(.61+grainy)+hot*(wire*1.76+tip*.34);
          alpha*=.74+.26*grainy;
        }else if(variant==2.){
          c=mix(shade,hue,smoothstep(.19,.62,grainy))+hot*(.46*wire+tip);
          alpha*=smoothstep(.21,.56,grainy+.16*(1.-band));
        }else if(variant==4.||variant==6.){
          alpha*=.42+.58*step(.39,grainy);c+=hot*wire*1.31;
        }else{
          c*=.53+.47*channel;c+=hot*wire;
        }
      }
      gl_FragColor=vec4(c*power,sat(a*alpha));
    }`

function edgeFragment(detailed){
  return common+`
    varying vec4 v,l;
    void main(){
      float q=v.x,x=v.y,age=v.z,seed=v.w,role=floor(l.x+.5);
      if(age<-.038||age>1.) discard;
      float a=smoothstep(-.037,.004,age)*(1.-smoothstep(.24,1.,age))*gate();
      float tip=1.-smoothstep(.0,.14,abs(age));
      vec2 coord=vec2(8.*q-clock*6.,x*2.7+seed*44.);
      float n=grain(coord);
      if(role==3.){
        float w=abs(x+(.5-n)*.46);
        float ember=exp(-19.*w*w);
        vec3 col=mix(vec3(.006,.004,.004),hue*1.14,ember*(1.-smoothstep(.01,.56,age)));
        gl_FragColor=vec4(col,a*(1.-smoothstep(.22,.97,w)));
        return;
      }
      float core=role==0.||role==4.?1.:0.;
      float power=role==4.?1.21:1.;
      float warp=(n-.5)*.136;
      float band=abs(x+warp*blast);
      float grainy=grain(coord*vec2(1.13,3.8));
      ${detailed?'grainy+=grain(coord*vec2(2.2,9.3))*.37;':'grainy+=.19;'}
      vec3 c;
      float alpha;`+edgeStyle+edgeReflections+edgeAccent
}

const nearEdge={vertex:edgeVertex,fragment:edgeFragment(true)}
const farEdge={vertex:edgeVertex,fragment:edgeFragment(false)}
export const bladeEdge=lodFactor=>lodFactor>.6?nearEdge:farEdge

// Three-dimensional chips spin about two axes until their first ground
// impact. Solve the bounce time analytically, including when seeking.
export const bladeShards={
  vertex:common+`
    attribute vec3 launch,corner;
    attribute vec4 timing;
    varying vec3 vPos;
    varying vec2 vLife;
    void main(){
      float t=(clock-timing.x)/timing.y,u=sat(t),dt=u*timing.y*tempo;
      float s=timing.z*(1.-smoothstep(.72,1.,u)),phase=timing.w;
      float g=15.,h=max(.001,position.y);
      float impact=(launch.y+sqrt(sq(launch.y)+2.*g*h))/g;
      float after=max(0.,dt-impact);
      vec3 p=position;
      p.xz+=launch.xz*(min(dt,impact)*(1.-.19*min(dt,impact))+.26*after);
      p.y+=launch.y*dt-.5*g*dt*dt;
      if(after>0.)p.y=max(.0,after*((g*impact-launch.y)*.31-.5*g*after));
      p.y+=s*.64;
      p.xz+=breeze*.018*sq(dt);
      float roll=tau*phase+(dt-.84*after)*(6.43+phase*11.3);
      vec3 q=corner;
      q.xy=rot(roll)*q.xy;
      q.yz=rot(roll*.739)*q.yz;
      vPos=p+s*q;
      vLife=vec2(phase,u);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(vPos,1.);
      if(t<0.||t>1.)gl_Position=vec4(3.,3.,1.,1.);
    }`,
  fragment:common+`
    varying vec3 vPos;
    varying vec2 vLife;
    void main(){
      vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
      vec3 v=normalize(cameraPosition-vPos);
      float sun=sat(dot(n,normalize(vec3(-.72,1.,.51))));
      float rim=pow(sat(1.-dot(n,v)),2.);
      float spark=pow(sat(1.-vLife.y),2.3);
      vec3 stone=mix(vec3(.017,.016,.018),vec3(.18,.15,.13),.71*sun+.29*vLife.x);
      vec3 shard=mix(shade,hue,.19+.61*sun)+hot*rim*.53;
      vec3 c=arcFlash>.5||variant==4.?shard:stone;
      c+=hue*spark*(.22+rim*.98);
      gl_FragColor=vec4(c,gate());
    }`
}

const flight=`
      if(kind<.5||kind==2.){
        float gravity=kind==2.?14.6:8.;
        float age=dt*(1.-.24*u);
        p+=vel*age;
        p.y-=.5*gravity*dt*dt;
        vel.y-=gravity*dt;
        p.xz+=breeze*sq(dt)*(kind==2.?.024:.143);
        if(p.y<.021){
          p.y=.028+min(.26,-.26*p.y);
          vel.y=abs(vel.y)*.27;
          alpha*=.48;
        }
        if(variant==3.&&arcFlash>.5){
          p.xz=rot(dt*1.88)*p.xz;
          p.y+=dt*dt*2.7;
        }
        if(kind==2.)px=rot(a+dt*(6.+13.*phase))*uv*sz*vec2(.78,1.3);
      }else if(kind==1.){
        p+=vel*dt*(1.-.46*u);
        p.y=max(.048,p.y+.54*dt*dt);
        p.xz+=breeze*.2*dt*dt;
        px=rot(a+u*(phase-.5)*2.)*px*(.29+1.1*u);
        alpha*=smoothstep(.0,.16,u);
      }else if(kind==3.){
        p+=vel*sq(1.-u);
        p.xz+=.033*breeze*(1.-u);
        vel=-vel*2.;
        alpha=sin(3.141593*u);
      }else if(kind==4.){
        px*=1.24-.72*u;
        alpha*=1.-smoothstep(.14,.83,u);
      }else if(kind==5.||kind==7.){
        float r=sz*(1.-pow(1.-u,2.4));
        if(kind==5.)q=vec3(uv.x*r,.007,uv.y*r);
        px=kind==5.?vec2(.0):uv*r;
        alpha*=smoothstep(.0,.07,u);
      }else if(kind==6.){
        px=rot((phase-.5)*.23)*(px*vec2(2.43,.151));
      }else{
        px*=.43+.64*u;
        alpha=sin(3.141593*u);
      }`

export const bladeParticles={
  vertex:common+`
    attribute vec3 velocity;
    attribute vec4 span,info;
    varying vec4 v,l;
    void main(){
      float t=(clock-span.x)/span.y,u=sat(t),kind=span.z,sz=span.w;
      float dt=u*span.y*tempo;
      float k=info.x,phase=info.y,alpha=1.-smoothstep(.47,1.,u);
      float a=k*tau;
      vec3 p=position,vel=velocity;
      vec2 px=uv*sz;
      vec3 q=vec3(0.);`+flight+`
      vec4 mv=modelViewMatrix*vec4(p+q,1.);
      if(kind==0.||kind==3.){
        vec2 speed=(mat3(modelViewMatrix)*vel).xy;
        float L=length(speed);
        vec2 dir=speed/max(L,.001);
        float len=sz*(1.+min(10.,1.24*L))*(1.-.69*u);
        px=dir*uv.x*len+vec2(-dir.y,dir.x)*uv.y*sz*(1.-.42*u);
      }
      mv.xy+=px*length(modelViewMatrix[0].xyz);
      v=vec4(uv,u,kind);
      l=vec4(k,phase,alpha*info.z*gate(),dt);
      gl_Position=projectionMatrix*mv;
      if(t<0.||t>1.)gl_Position=vec4(3.,3.,1.,1.);
    }`,
  fragment:common+`
    varying vec4 v,l;
    void main(){
      vec2 p=v.xy;
      float u=v.z,kind=floor(v.w+.5),k=l.x,phase=l.y,a=l.z,d=length(p);
      vec3 col=vec3(.0);
      if(kind==0.||kind==3.){
        float streak=length(vec2(p.x-clamp(p.x,-.54,.48),p.y));
        float core=1.-smoothstep(.0,.49,streak);
        vec3 tone=arcFlash>.5?hue:mix(hue,vec3(1.,.51,.116),.53);
        col=mix(tone,hot,.35+.65*core);
        col*=mode==1.?1.59+2.86*core:1.;
        a*=mode==3.?1.-step(.89,abs(p.x)+abs(p.y)):1.-smoothstep(.04,1.,d);
        a*=.84+.16*cos(clock*47.+k*71.);
      }else if(kind==1.){
        if(d>1.)discard;
        float n=fb(3.13*p+vec2(k*67.,u*.71));
        float strength=sat(.78-d+(n-.42)*.83);
        if(mode==3.)strength=.53*step(.31,strength);
        if(mode==2.)strength=smoothstep(.13,.74,strength);
        vec3 dust=mix(vec3(.073,.057,.044),vec3(.316,.252,.197),n);
        vec3 energy=mix(shade*.76,hue,n*n*.43);
        col=mix(dust,energy,.19+.76*arcFlash);
        if(variant==2.)col+=hue*strength*sq(1.-u)*1.6;
        a*=strength*(mode==1.?.84:.68);
      }else if(kind==2.){
        float chisel=abs(p.y+p.x*.18)+.42*abs(p.x);
        if(chisel>.94||abs(p.x+.14*p.y)>.78)discard;
        float light=.48+.51*abs(sin(k*35.+u*12.));
        float face=step(-.25,p.x+p.y*.57);
        col=mix(vec3(.031,.026,.022),vec3(.24,.194,.151),light*face);
        col+=hue*step(.66,chisel)*sq(1.-u);
        if(arcFlash>.5||variant==4.)col=mix(shade,hue,.22+.61*light*face)+hot*.62*step(.77,chisel);
        if(mode==3.&&chisel>.68)col=shade*.31;
      }else if(kind==5.||kind==7.){
        float n=grain(vec2(atan(p.y,p.x)*4.7,k*33.));
        vec2 axis=p/max(d,.001);
        float erosion=fb(axis*4.73+vec2(k*27.,u*2.13));
        float veil=grain(axis*19.+p*11.41+4.57*erosion);
        float ring=abs(d-.78+.13*(erosion-.5)+.063*(veil-.5));
        float w=.021+.16*(1.-u);
        float detail=1.-smoothstep(.0,.008+fwidth(d),abs(ring-.069-.095*(1.-u)));
        float lace=exp(-abs(ring-.047*erosion)*77.)*veil;
        a*=sat(1.-smoothstep(.0,w,ring)+detail*.54*smoothstep(.14,.83,n)+lace*.64);
        a*=smoothstep(.13,.64,.33*veil+.67*erosion);
        col=mix(hue,hot,.31+u*.36+detail*.29);
        if(arcFlash<.5){col=mix(col,vec3(.41,.35,.29),.72);a*=.56;}
        if(mode==1.)col*=1.03+.69*lace;
      }else{
        float center=exp(-d*(kind==6.?6.5:5.7));
        float radial=1.-smoothstep(.0,1.,d);
        float star=pow(sat(1.-abs(p.x*p.y)*14.-d*.96),4.);
        col=mix(hue,hot,sat(center*3.+star))*((mode==1.)?2.+9.*center:1.);
        a*=mode==3.?step(.13,star+center):sat(.33*radial+2.18*center+star);
      }
      if(a<.003)discard;
      gl_FragColor=vec4(col,sat(a));
    }`
}
