import {sat} from '../../core/glsl/index.js'
import {rookLines} from './rook.js'

const chips=[`
    float f=sat(age),id=launch.w,size=event.z;
    vec3 axis=launch.xyz;
    vec3 q=coord;
    localStone=coord;
    if(event.w<.5){
      float dt=f*event.y*.025;
      q.y=(q.y-.5)*(1.61+id);
      q.xz=rotate2(id*5.79+dt*9.)*q.xz;
      q.yz=rotate2(dt*4.68+id*8.)*q.yz;
      p+=axis*dt;
      p.y-=5.64*dt*dt;
      if(p.y<.0)p.y=.12*abs(p.y);
      p.xz+=gust*.015*dt;
      p+=q*size*(1.-smoothstep(.58,1.,f));
    }else{
      vec3 k=normalize(axis+vec3(.001,.001,0.));
      vec3 h=normalize(cross(k,abs(k.z)<.88?vec3(0,0,1):vec3(1,0,0)));
      vec3 b=cross(h,k);
      float u=smoothstep(0.,.29,f)*(1.-smoothstep(.71,1.,f));
      if(event.w>3.5){
        q.y=(q.y-.5)*1.41;
        q.yz=rotate2(id*2.7+time*1.1)*q.yz;
        q.xz=rotate2(id*2.4+time*.94)*q.xz;
        p+=q*size*u+axis*(u+.04*sin(7.*time+id));
      }else{
        p+=(q.y*axis+(h*q.x+b*q.z)*size)*u;
      }
    }
    vec4 mv=modelViewMatrix*vec4(p,1.);
    v=vec4(p,f);l=vec4(event.w,id,q.y,q.x);
  `,`
    vec3 n=normalize(cross(dFdx(v.xyz),dFdy(v.xyz))+vec3(.0000001));
    float face=.51+.47*dot(n,normalize(vec3(.29,.83,.44)));
    // Bind fracture and colour detail to a shard's unrotated coordinates.
    vec2 uv=localStone.xy+localStone.z*vec2(.47,.68)+l.y*5.;
    float grain=noise2(uv*8.);
    #if FORCE_DETAIL
      float dust=noise2(uv*32.+grain);
      grain=mix(grain,dust,.36);
    #endif
    float edge=pow(1.-abs(n.z),4.);
    float outline=smoothstep(.72,1.08,l.z);
    float hot=.5*exp(-5.*v.w)+.78*outline+.17*edge;
    vec3 col=mix(vec3(.055,.041,.032),dusk,.48)*(.3+face*grain*2.7)+hue(hot,l.y)*hot;
    #if FORCE_DETAIL
      float seam=abs(noise2(uv*4.+grain*.61)-.53);
      float vein=1.-smoothstep(.005,.028+fwidth(seam),seam);
      col+=(accent*.56+tip*.18)*vein*(.13+outline+.8*exp(-6.*v.w));
      col*=.83+.41*dust;
    #endif
    if(family>.5||mode>1.5)col=hue(.1+face*.49+.21*hot,l.y)*(.45+face+outline)+tip*outline*.79;
    if(family==1.){
      float tone=face*.63+.26*l.z+.18*l.y;
      vec3 base=mix(dusk,accent,.19+.76*smoothstep(.12,.67,tone));
      base=mix(base,tip,.74*step(.763,l.y)*smoothstep(.26,.65,tone));
      float glint=1.-smoothstep(.0,.038,abs(l.z+l.w*.3+fract(v.w*1.41+l.y)-1.12));
      base*=.87+.28*smoothstep(.35,.52,grain);
      col=base*(.52+tone+.31*step(.47,tone))+tip*(1.71*outline+.39*glint);
    }
    if(family>1.5){
      vec3 tint=hue(.17+.5*face,l.y*3.1);
      vec3 cube=abs(localStone-vec3(0.,.5,0.))*vec3(1.414,2.,1.414);
      float ridge=max(min(cube.x,cube.y),min(cube.z,max(cube.x,cube.y)));
      float rim=smoothstep(.93-fwidth(ridge),1.,ridge)*step(3.5,l.x);
      col=tint*(.16+.86*face)*(.8+.34*grain)+tip*(.58*edge+.23*outline+.87*rim);
    }
    if(mode>2.5)col=mix(dusk,accent,step(.46,face))+.51*tip*step(.77,face);
    float opacity=smoothstep(.0,.024,v.w)*(1.-smoothstep(.91,1.,v.w));
  `]

const lines=[`
    age=(phase-event.x-event.y*coord.x)/event.w;
    float f=sat(age),s=coord.z;
    float w=event.z*coord.y*(1.-.43*f);
    if(mode<2.&&launch.w!=1.)w*=1.33;
    if(mode==3.)w*=1.33;
    if(mode==2.)w*=1.16;
    if(mode==0.)w*=.83;
    if(launch.w!=2.){
      p.xz+=gust*.026*f*f;
      p.y+=f*.18*strength*sin(9.*coord.x+s*19.+time);
    }
    vec4 mv=modelViewMatrix*vec4(p,1.);
    vec3 tangent=mat3(modelViewMatrix)*launch.xyz;
    vec2 side=vec2(-tangent.y,tangent.x);
    mv.xy+=w*length(modelViewMatrix[0].xyz)*side/max(.0001,length(side));
    v=vec4(coord,age);l=vec4(launch.w,w,event.y,event.z);
  `,`
    float u=v.x,x=v.y,s=v.z,f=sat(v.w);
    if(v.w<-.028||v.w>=1.)discard;
    vec2 p=vec2(12.*u-time*4.,x*4.+s*33.);
    float noise=noise2(p);
    #if FORCE_DETAIL
      noise=mix(noise,noise2(p*vec2(2.4,3.8)+noise),.32);
    #endif
    float signedDist=x+strength*(noise-.5)*.25;
    float width=abs(signedDist);
    float aa=min(.42,.52*fwidth(signedDist));
    float life=smoothstep(-.028,.002,v.w)*(1.-smoothstep(.27,1.,f));
    float head=exp(-19.*f);
    float center=exp(-6.*width/(1.+aa*2.)) / (1.+aa);
    float masks=1.-smoothstep(.16,.96,width);
    float fade=smoothstep(0.,.12,u)*(1.-smoothstep(.84,1.,u));
    float glare=masks*(.21+.53*noise)+center+head*.34;
    vec3 col=hue(glare,s)*(1.+2.06*center+head)+accent*.46*exp(-29.*abs(width-.54));
    float opacity=life*masks*(.68+noise)*(.23+.77*fade);
    if(l.x==1.){
      float d=length(vec2((fract(u*19.)-.5)*2.,x));
      float bevel=abs(d-.65);
      float chain=1.-smoothstep(.12,.29+min(.24,fwidth(d)),bevel);
      col=mix(dusk,mix(tip,accent,.54),chain)*(.34+noise)+tip*(head+chain*exp(-12.*abs(bevel-.11)));
      opacity=life*masks*(.62+chain);
    }else if(l.x==2.){
      col=mix(vec3(.013,.009,.007),accent*1.42,exp(-8.*width)*(1.-smoothstep(.0,.64,f)));
      opacity=life*(1.-smoothstep(.41,.94,width));
    }else if(l.x==3.){
      col=hue(glare,s)*2.21+tip*center;
    }else if(l.x==4.){
      col=mix(dusk,accent*(.8+head),.17+noise*.54+center*.38);
      opacity=life*masks;
    }
    #if FORCE_DETAIL
      // Separate bright capillaries move at the two margins. The narrow
      // filament fades into the broader scattering lobe as pixels shrink.
      if(l.x==0.||l.x>2.5){
        float hair=width-.47-.14*sin(16.*u+s*13.-time*6.)-.26*(noise-.5);
        float fiber=exp(-abs(hair)*39./(1.+6.*aa))/(1.+5.*aa);
        float flake=noise2(vec2(u*19.-time*3.,x*21.+s*39.));
        float cut=1.-smoothstep(.31,.88,f+.38*width-.32*flake);
        col+=(accent*.53+tip*(.26+flake))*fiber*(.4+fade);
        opacity*=.41+.36*cut+.4*flake;
        opacity+=life*masks*fiber*.58;
      }
    #endif
    if(family==1.)col+=tip*smoothstep(.69,.85,noise)*.61;
    if(family==0.&&l.x==0.)col*=.72;
    if(family>1.5)col+=hue(s,u)*(.23+.2*sin(23.*x+time*9.)*(1.-sat(3.*aa)));
    if(l.x==5.){
      vec2 uv=vec2(8.*u-time*3.,x*1.62+s*19.);
      float eddy=noise2(uv);
      float sheet=noise2(uv*vec2(2.4,3.8)+eddy*3.1+time);
      float lace=noise2(uv*vec2(4.,13.)+sheet*1.9);
      float rim=abs(width-.53-.52*(eddy-.5));
      float bubbles=smoothstep(.43,.88,sheet*.64+lace*.54)*exp(-6.*rim);
      float cap=exp(-19.*rim)*(.34+.68*sheet);
      col=mix(dusk*.81,accent*.79,sheet*.54+.35*eddy)+tip*(bubbles+.47*cap+.23*head);
      opacity=life*masks*(.48+.38*sheet+.69*cap);
    }else if(l.x==6.){
      float torn=noise2(vec2(u*5.-time,x*2.+s*9.)+noise*.92);
      col=mix(dusk,accent,.19+.42*noise)*(.71+torn);
      opacity=life*fade*masks*smoothstep(.19,.79,torn)*.77;
    }else if(l.x==7.){
      col=mix(accent,tip,.36+center)*1.62;
      opacity=life*masks*fade*(.56+.61*noise);
    }
    if(mode==0.){
      col=mix(col,vec3(.86,.76,.65),.34)*.83;
      opacity*=.41+.6*noise;
    }else if(mode==2.){
      float bristles=pow(.5+.5*sin(x*26.+noise*7.),4.);
      opacity*=.68+.54*bristles;col+=accent*bristles*.44;
    }else if(mode==3.){
      col=mix(dusk,mix(accent,tip,step(width,.19)),step(width,.64));
      opacity=life*(1.-smoothstep(.79,.88,width));
    }
  `]

const flecks=[`
    float f=sat(age),s=coord.z,role=event.w;
    float dt=f*event.y*.026;
    float size=event.z;
    if(role<.5||role==5.){
      p+=launch.xyz*dt;
      p.y-=dt*dt*4.12;
      if(p.y<.0)p.y=-p.y*.19;
      p.xz+=gust*dt*dt*.03;
    }else if(role<1.5){
      p+=launch.xyz*(1.-exp(-3.*f));
      p.xz+=gust*f*f*.103;
      p.y=max(.064,p.y+.33*f);
      size*=.48+f;
    }else if(role>2.5){
      size*=.18+.91*(1.-pow(1.-f,3.));
      if(role<3.5||role==6.)p.xz+=coord.xy*size;
    }
    vec4 mv=modelViewMatrix*vec4(p,1.);
    float scale=length(modelViewMatrix[0].xyz);
    vec2 q=coord.xy;
    if(role<.5||role==5.){
      vec2 velocity=(mat3(modelViewMatrix)*(launch.xyz-vec3(0.,dt*8.24,0.))).xy;
      vec2 axis=normalize(velocity+vec2(.0001));
      mv.xy+=(vec2(axis.y,-axis.x)*q.x*size+q.y*axis*(.02+.016*length(velocity)))*scale;
    }else if(role<2.5||role==4.)mv.xy+=size*scale*q;
    v=vec4(q,s,f);l=vec4(role,launch.w,0.,0.);
  `,`
    float d=length(v.xy),f=v.w,s=v.z;
    vec3 col=hue(.61+s*.35,s);
    float opacity=1.-smoothstep(.22,1.,f);
    if(l.x==6.){
      float rough=noise2(v.xy*11.+s*8.)-.5;
      float a=atan(v.y,v.x+.00001)*1.751+.38*rough;
      float crack=abs(fract(a)-.5)*d;
      float taper=1.-smoothstep(.57,.97,d+rough*.25);
      float heat=exp(-109.*crack)*(1.-smoothstep(.04,.68,f));
      col=vec3(.012,.008,.006)+accent*1.8*heat;
      opacity=taper*(.38+.76*exp(-41.*crack))*(1.-smoothstep(.54,1.,f));
    }else if(l.x==5.){
      float rim=exp(-13.*abs(d-.74));
      col=accent*.55+tip*(.65*rim+1.6*exp(-7.*length(v.xy-vec2(.26,.33))));
      opacity*=1.-smoothstep(.51,.91,d);
    }else if(l.x<.5){
      col*=1.23+2.7*(1.-f);
      opacity*=1.-smoothstep(.03,.93,d);
    }else if(l.x<1.5){
      vec2 p=rotate2(s*5.+.41*time)*v.xy+63.*s;
      float cloud=noise2(3.*p+f);
      #if FORCE_DETAIL
        cloud=.51*cloud+.29*noise2(7.*p-f+cloud)+.2*noise2(18.*p+cloud*.8+f);
      #endif
      opacity*=smoothstep(.0,.16,f)*smoothstep(.01,.65,1.-d+.84*(cloud-.5))*.46;
      col=mix(dusk,accent,.08+.39*cloud)*(.42+.51*cloud)+vec3(.056);
      if(mode==3.)opacity=step(.24,opacity)*.61;
    }else if(l.x<2.5){
      float streak=exp(-87.*abs(v.y))*exp(-3.*abs(v.x));
      opacity*=exp(-4.83*d)+.68*streak;
      col=(2.51+4.31*exp(-7.*d))*hue(.82,s);
      #if FORCE_DETAIL
        vec2 ray=v.xy/max(.002,d);
        float spray=pow(noise2(ray*15.+s*7.),4.)*exp(-5.*d);
        opacity+=spray*(1.-f)*.7;
      #endif
    }else{
      float w=abs(d-.79+.14*(noise2(v.xy*9.+s*7.)-.5));
      col=hue(.31+.57*exp(-24.*w),s);
      opacity*=(.28*exp(-9.*w)+.75*exp(-59.*w))*(1.-f);
      #if FORCE_DETAIL
        float lace=abs(d-.68+.13*(noise2(v.xy*16.+s+f)-.5));
        float veil=exp(-24.*lace)*(1.-f);
        col+=accent*.73*veil;opacity+=.31*veil;
      #endif
    }
    if(mode==3.&&l.x<.5)opacity=step(.3,opacity);
    opacity*=1.-smoothstep(.81,1.,d);
  `]

function shaders(fine){
  const shared=`
    #define FORCE_DETAIL ${fine?1:0}
    uniform vec3 dusk,accent,tip;
    uniform float time,phase,strength,mode,family;
    uniform vec2 gust;
    varying vec4 v,l;
    varying vec3 localStone;
    float hash12(vec2 p){
      vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
      a+=dot(a,a.yzx+33.33);
      return fract((a.x+a.y)*a.z);
    }
    float noise2(vec2 p){
      vec2 f=fract(p),k=floor(p);
      f=f*f*(3.-2.*f);
      return mix(mix(hash12(k),hash12(k+vec2(1,0)),f.x),mix(hash12(k+vec2(0,1)),hash12(k+1.),f.x),f.y);
    }
    ${sat}
    float ending(){return 1.-smoothstep(86.,100.,phase);}
    mat2 rotate2(float a){float co=cos(a),si=sin(a);return mat2(co,si,-si,co);}
    vec3 metal(float f){return mix(dusk,accent,sat(f*1.6)) + tip*pow(sat(f),5.);}
    vec3 hue(float f,float offset){
      vec3 pal=metal(f);
      if(family>1.5)pal=mix(pal,.56+.52*cos(6.283*(f+.22*offset+time*.21+vec3(.0,.32,.67))),.53);
      if(family==1.)pal=mix(pal,mix(accent,tip,step(.66,f)),.27);
      return max(vec3(0.),pal);
    }
  `
  function pass([vs,fs,more='']:readonly string[],ribbon=false){
    return {
      vertex:shared+more+`
      attribute vec3 coord;
      attribute vec4 launch,event;
      void main(){
        float age=(phase-event.x)/max(.001,event.y);
        vec3 p=position;
        `+vs+`
        gl_Position=projectionMatrix*mv;
        // A ribbon interpolates age across each triangle. Clip only entire
        // particles; moving a single ribbon vertex would stretch its trail.
        ${ribbon?'':'if(age<0.||age>1.)gl_Position=vec4(3.,3.,1.,1.);'}
      }`,
      fragment:shared+`
      void main(){
        `+fs+`
        if(opacity<.003)discard;
        gl_FragColor=vec4(col,sat(opacity)*ending());
      }`
    }
  }
  return {shared,chips:pass(chips),lines:pass(lines,true),flecks:pass(flecks),winged:()=>pass(rookLines(lines,fine),true)}
}

export const fineShaders=shaders(true)
export const plainShaders=shaders(false)
