import {confluxPass} from './sharedShader.js'

export const pressurePass=confluxPass(`
    varying vec2 q;
    void main(){
      q=position.xy;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(q.x,.072,q.y,1.);
    }`,`
    varying vec2 q;
    void main(){
      float r=length(q),a=atan(q.y,q.x+.00001),u=phase-hit;
      float flow=smoothstep(.02,launch,phase)*(1.-smoothstep(hit,hit+.17,phase));
      float surge=sat(u/.28),echo=sat((phase-wave)/.26);
      float n=fbm(q*2.8+vec2(seconds*.32,-seconds*.42));
      float rough=r+(.5-n)*.34+.058*sin(a*13.);
      float rim=6.32*(1.-pow(1.-surge,2.));
      float r2=5.81*(1.-pow(1.-echo,2.));
      float w=exp(-abs(rough-rim)*8.)*(1.-surge)*step(.0,u);
      float w2=exp(-abs(rough-r2)*13.)*(1.-echo)*step(wave,phase);
      float theta=a*3.8197+n*.81+sin(7.*r+a)*.12;
      float crack=abs(fract(theta)-.5)*r;
      float cracks=exp(-crack*20.)*sat(2.1-r*.44)*step(.48,hash(vec2(floor(theta),salt)));
      float fissure=cracks*step(r,rim)*(1.-smoothstep(wave,.99,phase));
      float dance=.61+.25*cos(a*7.+phase*31.)+.14*sin(23.*a-r*7.);
      float reflection=flow*exp(-abs(rough-3.54)*1.61)*dance*.54;
      float lightPool=exp(-.51*r*r)*step(.0,u)*(1.-surge)*.89;
      float f=w+1.16*w2+fissure+reflection+lightPool;
      vec3 tint=mix(cold,hot,smoothstep(-1.,1.,q.x+sin(3.*a+seconds)));
      gl_FragColor=vec4(tint*(.64+n)+light*(w+.7*fissure+.32*w2),finish(sat(f)));
    }`)

export const horizonPass=confluxPass(`
    varying vec2 q;
    varying float presence;
    void main(){
      presence=smoothstep(hit-.19,hit+.016,phase)*(1.-smoothstep(hit+.016,wave,phase));
      q=position.xy;
      vec4 mv=modelViewMatrix*vec4(center,1.);
      mv.xy+=q*length(modelViewMatrix[0].xyz)*max(.001,presence)*2.21;
      gl_Position=projectionMatrix*mv;
    }`,`
    varying vec2 q;
    varying float presence;
    void main(){
      if(presence<.009)discard;
      vec2 p=q;
      float r=length(p),a=atan(p.y,p.x+.00001);
      float rim=exp(-abs(r-.485)*123.);
      float lens=exp(-abs(r-.54)*21.);
      float swirl=fbm(vec2(8.*cos(a+6.*r+seconds),r*21.+5.*sin(a)));
      float bands=pow(.5+.5*sin(119.*r-4.*a+swirl*5.+seconds*6.),4.);
      float strength=smoothstep(.43,.5,r);
      vec3 tint=mix(hot,cold,.5+.5*cos(a-.6));
      vec3 surface=vec3(.003,.001,.012)+tint*.032*pow(2.*r,7.);
      vec3 rgb=mix(surface,tint*(.11+bands*.79)*(.45+.72*swirl)+tint*lens*1.54,strength);
      rgb+=light*rim*(1.15+.81*sin(a*3.+seconds));
      gl_FragColor=vec4(rgb,1.-smoothstep(.535,.87,r));
    }`)
