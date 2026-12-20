import {confluxPass} from './sharedShader.js'

export const ribbonPass=confluxPass(`
    attribute vec3 rail;
    attribute vec4 stroke,cue;
    varying vec4 line;
    varying vec3 dye;
    varying vec2 q;
    void main(){
      float a=stroke.w,u=uv.x;
      float after=step(hit-.001,cue.x);
      float lead=sat((phase-cue.x)/(cue.y-cue.x));
      float progress=mix(lead*(.38+.62*lead),1.-pow(1.-lead,2.),after);
      float tail=smoothstep(cue.z,cue.w,phase);
      float edge=(progress-u);
      float strength=smoothstep(cue.x,cue.x+.036,phase)*(1.-tail);
      float jagged=1.-step(.25,abs(stroke.z-1.));
      float blade=step(1.5,stroke.z);
      float wiggle=sin(21.*u-seconds*4.+a)+.43*sin(35.*u+seconds*7.-a);
      float sheath=.75+.2*sin(u*13.+a-seconds*6.)+.14*wiggle;
      float envelope=pow(max(0.,sin(u*3.141593)),.57);
      float width=stroke.y*mix(.49+.51*envelope,1.35*envelope,blade);
      width*=mix(sheath,1.,blade)+.24*exp(-abs(edge)*7.);
      vec3 p=position;
      float amp=chaos*envelope;
      vec2 flutter=vec2(wiggle,cos(u*17.+seconds*3.+a));
      p.yz+=(.073+.115*jagged)*amp*flutter;
      p.xz+=air*amp*(.012+.023*after)+air*tail*.031;
      p.y+=tail*(.33+.21*sin(a));
      vec4 mv=modelViewMatrix*vec4(p,1.);
      vec3 along=mat3(modelViewMatrix)*rail;
      vec2 normal=normalize(vec2(along.y,-along.x)+vec2(.0001));
      mv.xy+=normal*uv.y*width*length(modelViewMatrix[0].xyz);
      q=uv;line=vec4(edge,strength,a,stroke.z);dye=tone(stroke.x);
      gl_Position=projectionMatrix*mv;
    }`,`
    varying vec4 line;
    varying vec3 dye;
    varying vec2 q;
    void main(){
      if(line.x<-.001||line.y<.001)discard;
      float u=q.x,v=q.y,k=line.z;
      float thin=step(.5,line.w);
      float saw=step(.5,line.w)-step(1.5,line.w);
      float blade=step(1.5,line.w);
      vec2 p=vec2(12.*u-seconds*5.+k,2.1*v+.37*sin(11.*u-seconds*4.+k));
      float swirl=fbm(p);
      float fiber=fbm(p*vec2(2.1,5.6)+swirl*1.83);
      float v0=v+(.5-swirl)*(.81-.61*thin);
      float body=abs(v0);
      float halo=exp(-6.*body*body);
      float keel=exp(-body*(16.+19.*thin));
      float foamy=pow(sat(1.-abs(fiber-.53)*6.),3.);
      float stripe=pow(.5+.5*cos(v0*49.+7.*swirl+k),6.);
      float lattice=exp(-abs(body-.5)*53.)+.52*stripe;
      float mat=halo*(.36+.56*fiber+.17*stripe)+lattice*(.1+.2*blade);
      float front=exp(-abs(line.x)*45.);
      float taper=mix(.22,.071,thin);
      float cap=1.-smoothstep(.17,.48,abs(v)*(1.-smoothstep(-.012,taper,line.x)));
      float opacity=(1.-smoothstep(.59,.98,abs(v)))*line.y*cap*smoothstep(-.003,.022,line.x);
      float fuel=step(phase,hit+.06)*step(recipe,.5);
      float smoke=step(.02,dye.r-dye.b);
      float fire=fuel*smoke;
      float water=fuel*(1.-smoke);
      mat+=fire*(.78*fbm(p*2.7+seconds*4.)-.38);
      opacity*=mix(1.,.51+smoothstep(.37,.69,fiber+.23*halo),fire);
      opacity*=mix(1.,.74+.37*swirl,water);
      float shine=(.65+1.69*saw)*keel+.39*halo*foamy+.64*front*halo;
      float molten=pow(sat(1.-body),4.)*(.47+.44*sin(22.*u-seconds*10.+k));
      vec3 rgb=dye*(.58+1.17*mat+molten)+light*shine*.94;
      rgb+=light*(fire*.49*stripe*halo+water*.44*foamy*halo);
      float intensity=mix(.87,.64,smoothstep(hit,wave,phase));
      float alpha=sat(finish(mat+.72*shine))*opacity*intensity;
      gl_FragColor=vec4(rgb,alpha);
    }`)

export const peelingPass=confluxPass(`
    attribute vec4 mote,mark,pulse;
    varying vec2 q;
    varying vec3 pigment;
    varying float alpha;
    void main(){
      float a=mark.y,b=mark.z,w=mark.w,x=mote.w;
      float post=step(hit-.001,pulse.x);
      float motion=sat((phase-pulse.x)/(pulse.y-pulse.x));
      float reach=mix(motion*(.38+.62*motion),motion*(2.-motion),post);
      float life=fract(seconds*(.81+.38*a)+b);
      float activeAge=sat((reach-x)*4.);
      float offset=TAU*a+seconds*.84;
      float radius=(.17+w*.38)*(.37+life*1.52)*activeAge;
      vec3 pos=mote.xyz+radius*vec3(cos(offset),sin(offset),sin(offset*2.));
      pos.y+=(mix(-.54,.72,step(.5,mark.x))-.36*post)*life*life;
      pos.xz+=.031*air*life*life;
      float fade=1.-smoothstep(pulse.z,pulse.w,phase);
      alpha=sin(3.141593*life)*fade*activeAge*smoothstep(.05,.2,pos.y);
      vec4 mv=modelViewMatrix*vec4(pos,1.);
      q=position.xy;
      mv.xy+=vec2(.042,.056)*q*(.42+.8*a)*length(modelViewMatrix[0].xyz);
      pigment=mix(tone(mark.x),light,.5*b);
      gl_Position=projectionMatrix*mv;
    }`,`
    varying vec2 q;
    varying vec3 pigment;
    varying float alpha;
    void main(){
      float r=dot(q,q);
      gl_FragColor=vec4(pigment*(.91+.48*exp(-r*13.)),sat(alpha)*exp(-r*4.));
      #include <colorspace_fragment>
    }`)
