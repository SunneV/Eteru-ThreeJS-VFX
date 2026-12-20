import {finish} from './common.js'
// Four sprites cover the captive core, the travelling tip, the fireball
// and its counter-pulse. All smaller fragments are emitted in one draw.
const coreMotion=`
    if(k==0.){
      extent=vec2(1.14+charge*2.37+.11*sin(zt*12.));
      alpha=seal*sat(.13+.86*charge+thrust);
    }else if(k==1.){
      loc=head;
      extent=vec2(2.23,2.4);
      alpha=thrust*smoothstep(.0,.04,flight)*(1.-smoothstep(.0,.12,age));
    }else if(k==2.||k==3.){
      float tt=k==2.?age:echo;
      loc.y=.22+.72*smoothstep(.0,.19,tt);
      extent=vec2(8.67,7.44)*(.35+.91*smoothstep(.0,.41,tt));
      if(k==3.)extent*=.77;
      alpha=.49*step(0.,tt)*(1.-smoothstep(.03,.91,tt));
    }
`.trim()

const ejectaMotion=`
    if(k>=8.){
      float d0=max(.0,age-q*.18);
      float radius0=front*(.3+.64*q);
      if(k==9.)radius0*=.26;
      vec2 plume=unit(a)*radius0+wind*.098*d0*d0;
      loc=vec3(plume.x,.12+(.12+1.82*b)*d0,plume.y);
      float ext=.21+smoothstep(.0,1.1,d0)*(1.08+q*1.92);
      extent=vec2(ext,ext*(.62+q*.5));
      if(k==9.){loc.y+=1.36*d0;extent.y*=1.46;}
      turn=a+d0*.37;
      alpha=smoothstep(.0,.21,d0)*(1.-smoothstep(.49,2.52,d0))*.58*afterlight;
      color=mix(ink,amber,q);
    }else{
      float d=max(.0,age-.17*sq(b));
      float speed=1.89+q*7.9;
      float up=1.53+7.86*b;
      float radius=(.12+d/(1.+.62*d))*speed;
      if(school==1.)up*=1.24;
      if(school==4.)radius*=.81;
      if(school==5.){up*=1.41;radius*=.71;}
      if(school==7.)radius*=1.29;
      float g=school==4.?3.7:5.82;
      float altitude=.14+d*(up-g*d);
      vec2 xz=radius*unit(a)+wind*.078*d*d;
      loc=vec3(xz.x,altitude,xz.y);
      float op=step(.0,age-.17*sq(b))*smoothstep(-.01,.26,altitude)*afterlight;
      if(k==6.){
        extent=vec2(.01+.043*sq(b),.088+.38*sq(q))*(1.-smoothstep(.15,.64,d)*.78);
        color=b>.24?mix(amber,white,.6*b):ink*2.;
        vec3 velocity=mat3(modelViewMatrix)*vec3(cos(a)*speed,up-2.*g*d,sin(a)*speed);
        turn=-atan(velocity.x,velocity.y+.00001);
        alpha=op;
      }else{
        extent=vec2(.028+.131*q,.074+.276*b);
        if(school==1.)extent.y*=1.64;
        turn=a+7.4*d*q;
        color=mix(amber,ink,b);
        alpha=op;
      }
    }
`.trim()

export const emit=`
  attribute vec4 info;
  varying vec2 uv0;
  varying float type;
  varying vec3 color;
  varying float alpha;
  varying float spin0;
  void main(){
    float k=info.x,a=info.y,q=info.z,b=info.w;
    type=k;
    uv0=(uv-.5)*2.;
    vec3 loc=vec3(0.,H,0.);
    color=amber;
    alpha=0.;
    spin0=a;
    float turn=0.;
    vec2 extent=vec2(0.);
    ${coreMotion}
    else if(k==4.){
      // Dust coalescing among the engraved rings.
      float u=fract(q+zt*(.23+.46*b));
      float phase=a+spin-4.9*u*u;
      float r=(1.-u)*(3.48+2.01*b);
      vec2 flat0=unit(phase)*r;
      loc=vec3(flat0.x,H-(.12+q)*sin(u*PI)*1.79+.14*sin(a),flat0.y);
      alpha=flow*sin(u*PI);
      extent=vec2(.029+.071*b*b);
      color=mod(a,2.)<.6?ink*1.94:white;
    }else if(k==5.){
      float u=fract(q+zt*(.82+.58*b));
      loc=path(flight*u);
      vec2 xz=unit(a+zt)*(.43+.82*b);
      loc.xz+=xz;
      alpha=thrust*sin(u*PI);
      extent=vec2(.013+.034*b,.044+.44*q);
      color=q<.42?ink*1.91:white;
    }else ${ejectaMotion}
    // Per-instance alpha is identical at all four corners.
    if(alpha==0.){gl_Position=vec4(0.,0.,2.,1.);return;}
    vec4 mv=modelViewMatrix*vec4(loc,1.);
    float c=cos(turn),s=sin(turn);
    mv.xy+=mat2(c,s,-s,c)*(uv0*extent)*length(modelViewMatrix[0].xyz);
    gl_Position=projectionMatrix*mv;
  }`
const coreLight=`
    if(type<1.5){
      float n=mist(q*4.44+unit(3.*a+zt*2.)*.46-zt);
      float rays=pow(max(.0,cos(14.*a+spin)),9.)*(1.-r);
      float edge=r-.118-.064*(n-.5);
      float corona=exp(-abs(edge)*23.);
      float orb=smoothstep(.0,.03,-edge);
      float streak=exp(-abs(q.y)*131.)*pow(1.-abs(q.x),2.)+.5*exp(-abs(q.x)*111.)*sq(1.-abs(q.y));
      float arch=abs(length(q*vec2(.81,1.91))-.293+.061*sin(2.*a+zt*4.5));
      float trace=exp(-arch*128.);
      col=(.03+.56*n)*(amber+ink)*exp(-r*4.74)*1.71;
      col+=white*(.39*trace+1.34*streak+.81*corona);
      col+=amber*(.77*corona+.54*rays*n+.6*trace)+ink*.28*streak;
      col+=ink*exp(-abs(r-.22+.11*(n-.5))*47.)*(.44+.91*n);
      col+=orb*(white*2.1+amber);
      if(school==3.)col*=smoothstep(.12,.18,r);
      if(type==1.)col+=white*(.37*exp(-abs(q.x)*33.))+.26*ink*exp(-abs(r-.41)*41.);
      op*=1.-smoothstep(.68,1.,r);
    }else if(type<3.5){
      float d=type==2.?age:echo;
      float n=mist(q*4.31+unit(3.*a+1.)*.61-d*1.3);
      float flames=mist(q*8.01+2.31*n+unit(a)*2.-d*3.);
      float f=sat((.51+n*.61+flames*.41)*(.82-r)*1.38);
      float spikes=pow(.5+.5*cos(orderNo*2.*a+.67*sin(a*7.)),12.)*sq(1.-r);
      float streak=exp(-abs(q.y)*96.)*(1.-r);
      float t0=1.-smoothstep(.03,.76,d);
      float edge=.19+.42*sat(d*1.2);
      float crown=exp(-abs(r-edge+.21*(flames-.5))*21.);
      col=(ink*.35+amber*.82)*f*f*flames*1.12;
      col+=white*(t0*t0*pow(f,4.)*1.44+1.06*streak+.27*crown*flames);
      col+=amber*(1.94*spikes+streak+crown)*flames;
      if(school==3.)col*=smoothstep(.13,.41,r+.12*n);
      op*=1.-smoothstep(.54,.91,r);
    }
`.trim()

export const glow=`
  varying vec2 uv0;
  varying float type;
  varying vec3 color;
  varying float alpha;
  varying float spin0;
  void main(){
    if(alpha<.001)discard;
    vec2 q=uv0;
    float r=length(q);
    if(r>1.)discard;
    float a=atan(q.y,q.x+.00001);
    vec3 col=color;
    float op=alpha;
    ${coreLight}
    else if(type==4.){
      float pin=exp(-min(abs(q.x),abs(q.y))*11.)*(1.-r);
      op*=1.64*exp(-sq(r)*12.)+.73*pin;
    }else if(type==7.){
      vec2 v=abs(q);
      float facet=.67*v.y+v.x;
      if(facet>.66)discard;
      op*=.84;
      col*=.12+.46*step(.0,q.x+q.y*.21)+.53*exp(-abs(facet-.66)*15.);
      col+=.61*white*exp(-abs(facet-.66)*54.);
    }else if(type>7.){
      float n=mist(q*2.3+spin0-zt*.51);
      float s=mist(q*4.67-zt*.34+2.86*n);
      op*=smoothstep(.17,.61,s-.27*r)*(1.-smoothstep(.23,.94,r));
      col=mix(vec3(.019,.024,.044),color*.28,.29+.7*burst)+white*sq(s)*(.06+.31*burst);
    }else{
      op*=exp(-sq(q.x)*6.)*(1.-r)*1.61;
      col+=.66*white*exp(-sq(q.x)*26.);
    }
    gl_FragColor=vec4(grade(col),op);
    ${finish}
  }`
