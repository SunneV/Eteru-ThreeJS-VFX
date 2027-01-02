import * as T from 'three'

const {cos,min,sqrt,PI}=Math

export function createEmblems({recipe,seed,ease,wrap,root,cinematic,push,u,draw,opacity,plane}){
  function glint(parent,x,y,z,size,flare=0) {
    const obj=draw(new T.PlaneGeometry(size,size),`
      float core=exp(-19.*r*r);
      float halo=pow(max(0.,1.-r),2.);
      float spark=power*halo/(.15+abs(p.x*p.y)*530.);
      col=mix(c1,c2,sat(core+spark));
      a=halo*.74+spark;
${cinematic?`
      float iris=exp(-6.*r);
      float slit=max(.006,.43*fwidth(p.y));
      float streak=exp(-abs(p.y)/slit-abs(p.x)*4.)*min(1.,.009/slit);
      float lobe=exp(-abs(p.x)*200.-abs(p.y)*8.);
      float star=(streak+.14*lobe)*power;
      a=(.61*iris+star*.75)*(1.-smoothstep(.76,1.,r));
      col=plasma(.59+.56*exp(-r*30.)+.71*star);
`:''}
    `,{parent,order:5,vertex:`
      mv=modelViewMatrix*vec4(0.,0.,0.,1.);
      mv.xy+=position.xy*vec2(length(modelViewMatrix[0].xyz),length(modelViewMatrix[1].xyz));
    `,attrs:'',extra:{power:u(flare)}});
    obj.material.blending=T.AdditiveBlending;
    obj.position.set(x,y,z);
    return obj;
  }
  function pool(size=5,level=.05,parent=root){
    const glow=plane(size,`
      col=hue(1.-r);
      a=pow(max(0.,1.-r*r),2.)*.62;
${cinematic?`
      a*=.57*(.37+vapor(p*4.+tm*.05));
      col=mix(c0,c1,.8);
`:''}
    `,parent,0);
    glow.rotation.x=-PI/2; glow.position.y=level;
    glow.material.blending=T.AdditiveBlending;
    return glow;
  }
  function waves(n=2,radius=2.44,period=1.84,reverse=false,parent=root){
    for(let i=0;i<n;++i){
      const o=plane(2*radius,`
        float off=r-.86+.02*turb*sin(uv0.y*16.+tm*4.)*sin(uv0.x*22.-tm*2.);
        float core=ink(off,.012+.008*mode);
        float edge=ink(off+.1,.004);
        float light=exp(-abs(off)*16.);
        a=core+edge*.68+light*.85+.25*(1.-smoothstep(-.4,.0,off))*smoothstep(-.8,-.4,off);
        col=hue(light*.64+core*.52+edge*.44);
${cinematic?`
        vec2 st=p*6.+variation+tm*.31;
        float vort=vapor(st);
        float n=vapor(st*1.6+1.62*vort);
        float ring=off*.93 + (n-.53)*.165*turb;
        float foam=exp(-abs(ring)*49.);
        float ridges=vein(st*2.7+vort,17.)*exp(-abs(ring)*8.);
        float fault=ink(ring,.0045);
        float streak=ink(ring+.041+.012*n,.002)*smoothstep(.33,.74,n);
        float grit=exp(-abs(ring)*8.)*smoothstep(.38,.66,vort);
        a=(.46*foam+.65*fault+ridges*.51+.33*grit+.29*streak)*(1.-smoothstep(.92,1.,r));
        col=plasma(.18+foam*.44+fault*.58+.35*streak+.42*ridges);
`:''}
      `,parent,2);
      o.rotation.x=-PI/2; o.position.y=.065+.006*i;
      push(t=>{
        const f=wrap(t,period,i/n+.135),b=reverse?1-f:f;
        o.scale.setScalar(.05+.96*sqrt(b));
        opacity(o,ease(f*9)*(1-ease((f-.62)/.38)));
      });
    }
  }
  // Procedural markings, star polygons, outer timing ticks and forked glyphs.
  function seal(parent=root,size=4.4,centre=true,dir=1,period=0) {
    const o=draw(new T.PlaneGeometry(size,size),`
      float th=atan(p.y,p.x+.00001)/tau+.5;
      float lobes=n;
      float phi=fract(th*lobes+.5)-.5;
      float major=ink(r-.931,.009)+ink(r-.89,.0035)+ink(r-.731,.009);
      float ticks=ink(fract(th*lobes*12.+.5)-.5,.105)*step(.936,r)*step(r,.96);
      float dec=ink(abs(phi)*.34+abs(r-.937)-.033,.006);
      float q=floor(th*lobes*3.);
      vec2 v=vec2(fract(th*lobes*3.)-.5,(r-.811)*7.);
      float poly=ink(v.x,.044)*step(abs(v.y),.36);
      float rune=step(.24,hsh(vec2(q,variation))) * ink(abs(v.x)-abs(v.y)*.9,.05);
      float mark=step(.32,hsh(vec2(variation,q))) * ink(v.x-v.y-.22,.055);
      float text=step(abs(v.x),.28)*step(abs(v.y),.34)*sat(poly+rune+mark);
      float star=0.;
      if(center>.5) {
        float aa=cos(phi*tau/lobes)*r,bb=cos((.5-abs(phi))*tau/lobes)*r;
        star=ink(aa-.49,.007)+ink(bb-.49,.007)+ink(r-.28,.008)
             +ink(abs(phi)*.36+abs(r-.291)-.068,.006)+ink(r-.206,.005);
        vec2 diamond=abs(rot(tm*.6)*p);
        star+=ink(diamond.x+diamond.y-.15,.012)+step(diamond.x+diamond.y,.08);
      }
      float s=sat(major+ticks+dec+text+star);
      a=s+.25*exp(-abs(r-.84)*6.)*(1.-smoothstep(.93,.998,r))+.18*center*(1.-smoothstep(.65,.78,r));
      col=hue(.23+.6*s+.15*sin(tm*2.+th*tau*3.)+.16*text);
      if(grow>0.) a*=1.-smoothstep(grow,grow+.03,th);
${cinematic?`
      float etch=vapor(p*13.+variation);
      float patina=noise2d(p*166.);
      float thread=ink(r-.697,.0017)+ink(r-.666,.0028)*step(.3,fract(th*133.));
      float pitch=fract(th*lobes*6.);
      float point=ink(length(vec2((pitch-.5)*.11,r-.682))-.015,.002);
      float thorn=ink(abs(phi)*.33-r+.31,.003)*step(.18,r)*step(r,.693);
      float fringe=exp(-abs(r-.876)*22.)*vapor(rot(.14*tm)*p*8.);
      float detail=(thread+point+.73*thorn*center)*step(th,grow<0.?1.:grow);
      float pulse1=.63+.28*sin(th*tau*4.-tm*2.4+r*17.)+.34*etch;
      float gleam=smoothstep(.64,.92,patina)*s;
      a=(a+detail+fringe*.44)*(.41+.57*etch+.24*patina)*pulse1;
      col=plasma(.17+(.56+.1*patina)*max(s,detail)*pulse1+.39*gleam+.14*etch);
`:''}
    `,{parent,order:3,vertex:'',attrs:'',extra:{n:u(recipe.sealLobes??(5+seed%4)),center:u(centre?1:0),grow:u(-1)}});
    o.rotation.x=-PI/2; o.position.y=.083;
    push(t=>{
      o.rotation.z=t*.34*dir;
      if(period)o.material.uniforms.grow.value=.004+min(1.02,wrap(t,period)*1.7);
      opacity(o,.87+.13*cos(3*t));
    });
    return o;
  }
  return {glint,pool,waves,seal}
}
