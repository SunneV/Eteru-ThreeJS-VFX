import {grain as glslGrain} from '../../core/glsl/noise.js'

// `air`: the code of flights.js for a score whose wings have weight, else ''.
const commonOf=air=>`
    uniform vec3 ink,mid,tip;
    uniform vec2 drift;
    uniform float clock,phase,theme,style,turbo,sustain,load;
    const float tau=6.28318530718;
    mat2 roll(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
    ${glslGrain}
    float ageAt(float k,float bias){
      if(sustain>.5)return .45+.17*sin(phase*tau-k*1.52-bias*8.);
      float offset=k==0.?0.:k==1.?.088:k==2.?.29:.505;
      float length0=k==0.?.61:k==1.?.74:k==2.?.62:.495;
      return sat((phase-offset-bias)/(length0-bias));
    }
    ${air}float envelope(float age${air&&',float k'}){return smoothstep(.0,.148,age)*(1.-smoothstep(${air?'fades(k)':'.62'},.999,age));}
    vec3 warp(vec3 p,float motion,float age,float k,float rnd,float u){
      float a=smoothstep(.0,.51,age),f=k*.91+clock;
      float exit0=smoothstep(.58,1.,age);${air&&'\n      if(motion>13.5)p=airborne(p,motion,k,u,since(k));'}
      if(motion==1.)p.xz=roll(f*.63)*p.xz;
      if(motion==2.)p.xy=vec2(0.,2.61)+roll((a-.83)*.69+.38*f*mix(1.,-1.,mod(k,2.)))*(p.xy-vec2(0.,2.61));
      if(motion==3.)p.y+=1.77*(1.-a)-exit0*1.37+.11*sin(f*3.1+rnd*7.);
      if(motion==4.)p.y+=.39*sin(f*1.75+rnd*.42)+exit0*1.12-.46*(1.-a);
      if(motion==5.){
        float sweep=sin(4.44*clock+.35*p.y)*.48-.57*(1.-a);
        p.xy=vec2(0.,2.43)+roll(sweep*.42*sign(p.x))*(p.xy-vec2(0.,2.43));
        p.z+=sweep*abs(p.x)*1.18;
        p.x*=.36+.64*a;
      }
      if(motion==6.)p+=vec3(.8,.21,1.3)*(a-.83+exit0*.94);
      if(motion==7.)p.xz*=.26+.65*a+.39*exit0;
      if(motion==8.)p.xz*=1.51-.54*a-.86*exit0;
      p.xz+=drift*.019*max(0.,p.y)*(.24+.54*u);
      p.xz+=.022*turbo*vec2(sin(f*2.7+p.y*3.),cos(f*2.1-p.x*2.1));
      if(theme==2.${air&&'&&motion<13.5'}){
        if(motion==10.){
          p.y=max(.064,p.y)*(.18+.82*a);
          p.xz+=u*vec2(sin(p.y*3.1-clock*4.6+rnd*7.),cos(p.y*2.7-clock*3.1+rnd*5.))*.17;
        }else if(motion==11.){
          p.xz*=.61+.56*a;
          p.y=.068;
        }else if(motion==12.){
          p.y=max(.1,p.y-4.9*(1.-a)+.43*exit0);
        }else if(motion==13.){
          p.y=2.6+(p.y-2.6)*(1.-.75*a+.64*exit0);
          p.xz*=1.1-.78*a+1.15*exit0;
        }else p.y+=(.18*sin(clock*2.+p.y*1.7)+exit0*.55)*u;
      }
      return p;
    }
  `

function ribbon(detail,air=''){
  const vertex=commonOf(air)+`
    attribute vec3 along;
    attribute vec4 attrs,modes;
    varying vec4 uvw,info;${air&&'\n    varying float struck;'}
    void main(){
      float u=attrs.x,w=attrs.y,k=modes.x,m=modes.y,rnd=modes.z;
      float age=ageAt(k,modes.w);
      float a=envelope(age${air&&',k'});
      vec3 p=warp(position,m,age,k,rnd,u);
      vec3 q=warp(position+along*.024,m,age,k,rnd,u);
      vec4 mv=modelViewMatrix*vec4(p,1.);
      vec2 axis=(modelViewMatrix*vec4(q-p,0.)).xy;
      vec2 normal=normalize(vec2(-axis.y,axis.x)+vec2(.0000001));
      float size=attrs.z*length(modelViewMatrix[0].xyz);
      if(attrs.w!=4.)size*=style==3.?1.54:style==2.?1.29:style==1.?.78:1.;
      size*=.4+.6*a;${air&&`
      struck=0.;
      if(m>13.5){
        // The air spreads the vanes, a stroke drives heat out to the tips.
        vec2 blown=airOf(position,m,k,u,since(k));
        struck=blown.x;
        size*=1.+.22*clamp(blown.y,-.6,1.);
      }`}
      if(attrs.w==4.){
        // Camera-facing flare remains circular at every orbit angle.
        vec3 center=position-vec3((2.*u-1.)*attrs.z,0.,0.);
        mv=modelViewMatrix*vec4(warp(center,m,age,k,rnd,.5),1.);
        mv.xy+=vec2(2.*u-1.,w)*size;
      }else mv.xy+=normal*size*w;
      gl_Position=projectionMatrix*mv;
      uvw=vec4(u,w,rnd,attrs.w);
      info=vec4(age,k,m,a);
    }`
  const fragment=commonOf('')+`
    varying vec4 uvw,info;${air&&'\n    varying float struck;'}
    void main(){
      float u=uvw.x,w=uvw.y,rnd=uvw.z,skin=uvw.w;
      float age=info.x,k=info.y,m=info.z,a=info.w;
      float g=abs(w);
      float aa=clamp(.47*fwidth(w),.012,.29);
      float fade=1.-smoothstep(.83-aa,1.,g);
      if(sustain<.5&&skin!=4.)a*=1.-smoothstep(age*4.8-.21,age*4.8+.02,u);
      if(a<.006)discard;
      float pulse=sin(6.283*(u*1.44-age*2.3-rnd*.61));
      float speck=grain(vec2(u*19.+rnd*17.-clock*1.53,w*3.8));
      float braid=sin(64.*w+u*41.-clock*6.86);
      ${detail?`
      vec2 thread=vec2(u*15.-clock*2.83+rnd*7.,w*4.+speck*1.21);
      float grain2=grain(thread*vec2(2.15,3.8));
      float silk=grain(vec2(thread.x*.48,thread.y*4.3+grain2*1.26));
      float fineLine=1.-smoothstep(.008,.025+aa,abs(w-.46+.22*(speck-.5)+.055*grain2));
      float ripple=exp(-abs(silk-.56)*27.)*(1.-smoothstep(.065,.19,aa));
      `:'float fineLine=.0,ripple=.0,grain2=speck;'}
      float glow=.34+.31*(1.-g)+.23*pulse;
      float hot=exp(-g*8.)*(1.+.42*pulse);
      vec3 color=mix(ink,mid,sat(glow));
      float opacity=1.;
      if(skin<.5){
        float streak=pow(max(0.,1.-g),1.23);
        color=mid*(.23+streak*1.24)+tip*(hot*2.29+.48*fineLine+.34*ripple);
        color+=tip*.58*pow(max(0.,pulse),7.)*grain2;
        opacity=fade*(.22+.78*streak)*(.68+.32*speck);
      }else if(skin<1.5){
        float rib=abs(fract(u*28.-g*2.8+.25+.12*speck)-.5);
        float hairs=sin((u*38.-g*4.71)*tau)*(1.-smoothstep(.12,.59,fwidth(u)*38.));
        float barbs=smoothstep(.22,.62,grain2)*smoothstep(.45,.87,g);
        float taper=1.-smoothstep(.53,1.,g)*(.5+.5*step(.23,rib));
        color=mix(ink,mid,sat(.42+.24*sign(w)+.36*speck+.12*hairs));
        color+=tip*(hot*1.41+(.36+.2*pulse)*smoothstep(.32,.44,rib));
        opacity=taper*fade*(.77+.23*speck)*(1.-.37*barbs);
      }else if(skin<2.5){
        float rim=smoothstep(.65,.97,g);
        float glint=pow(max(.0,pulse),12.);
        float caustic=exp(-abs(w+.48*cos(4.2*u+clock*.83+rnd*3.))*17.);
        opacity=(.19+.57*rim+.16*speck+.18*caustic)*(1.-smoothstep(.93-aa*.51,1.,g));
        color=mix(ink,mid,.13+.47*speck)+tip*(.58*rim+.18*glint+.32*caustic+.15*ripple);
      }else if(skin<3.5){
        float edge=pow(max(.0,1.-g),1.65);
        color=mid*(.83+.47*speck)+tip*hot*.44;
        opacity=edge*(.29+.48*speck+.11*braid);
      }else if(skin<4.5){
        vec2 st=vec2(u*2.-1.,w);
        float dist=length(st);
        if(abs(m-9.)<.5){
          float halo=.89+.044*(speck-.5);
          float rim=exp(-abs(dist-halo)*29.);
          color=ink*.07+mid*rim*.69+tip*rim*rim;
          opacity=1.-smoothstep(.88,1.,dist);
        }else{
          float beam=exp(-39.*min(abs(st.x),abs(st.y)))*(1.-smoothstep(.08,.98,dist));
          color=mid*1.43+tip*(1.93*beam+2.67*exp(-dist*16.));
          float impact=exp(-abs(age-(m==3.?.47:.21))*21.)*(1.-sustain);
          float echo=exp(-abs(dist-.51-.092*speck)*43.)*impact;
          color+=tip*(.33*impact+.51*echo);
          opacity=pow(max(.0,1.-dist),3.12)+beam*.49+echo*.56;
        }
      }else if(skin>5.5){
        float plasma=grain(vec2(w*2.3+1.42*speck,u*5.-clock*1.73+rnd*12.));
        float line=exp(-19.*abs(g-.63+.34*(plasma-.5)));
        color=ink*.15+mid*(.28*speck+1.1*line)+tip*line*line*.72;
        opacity=fade*smoothstep(.04,.44,plasma+.15-g*.22);
        if(skin>6.5){
          color=ink*.19+mid*(plasma*.41+line*.35);
          opacity*=.41;
        }
      }else{
        float spec=pow(max(.0,cos(14.*u+clock*1.8+w*2.31)),12.);
        color=mix(ink,mid,sat(.22+.39*speck+.38*step(.0,w)));
        color+=tip*(hot*.87+spec*.68+.41*step(.79,g));
        opacity=fade;
      }
      if(theme==2.)color=mix(color,ink*.11,.52*smoothstep(.21,.82,g));
      if(skin>5.5)color+=mid*(ripple*.34+fineLine*.36)*fade;
      if(skin<3.5&&sustain<.5){
        float head=exp(-abs(u-(age*4.8-.17))*31.);
        color+=tip*head*fade*.87;
      }
      if(theme==1.)color+=tip*.15*step(.65,g)*step(.89,speck);
      if(style==0.)color+=mid*.27*speck;${air&&'\n      if(m>13.5)color+=(mid*.22+tip*(.06+.5*hot))*struck*fade;'}
      if(style==1.){
        color=mix(color,vec3(dot(color,vec3(.22,.62,.16))),.24)*.74;
        opacity*=.76+.34*speck;
      }
      if(style==2.)color+=.42*tip*pow(.5+.5*braid,6.);
      if(style==3.){
        color=g>.76?ink*.47:floor(color*3.5+.25)/3.5;
        opacity=floor(opacity*4.8+.4)/4.;
      }
      float fadeK=k==1.?1.:k==3.?.86:.8;
      gl_FragColor=vec4(max(vec3(.0),color),sat(opacity*a*fadeK));
    }`
  return {vertex,fragment}
}

const residueOf=(air='')=>({
  vertex:commonOf(air)+`
    attribute vec4 seed4,origin4,anchor4;
    varying vec4 point;
    void main(){
      float age=ageAt(origin4.w,anchor4.z);
      float f=fract(clock*(.28+seed4.x*.4)+seed4.y);
      float dir=seed4.z*tau;
      vec3 velocity=vec3(cos(dir),seed4.x*2.33+.18,sin(dir));
      velocity.xz+=drift*.16;
      vec3 p=warp(origin4.xyz,anchor4.x,age,origin4.w,anchor4.y,anchor4.w)+velocity*f*seed4.w;
      p.y-=(theme==2.?.3:2.1)*f*f*seed4.w;${air&&`
      if(anchor4.x>13.5){
        // It rides on its feather until a stroke tears it off at the tip.
        float old=f/(.28+seed4.x*.4)*smoothstep(.3,.85,anchor4.w+.3*seed4.z-.15);
        p=shed(origin4.xyz,anchor4.x,origin4.w,anchor4.w,since(origin4.w),old)+velocity*(.25*f+.12*old)*seed4.w;
        p.y-=.5*old*old*(.3+seed4.w);
      }`}
      p.xz+=.16*vec2(cos(clock+5.*p.y),sin(p.x+clock))*turbo*f;
      float size=(.006+.026*seed4.w*seed4.w)*(.53+.81*sin(3.14*f));
      if(style==3.)size*=1.52;
      vec4 mv=modelViewMatrix*vec4(p,1.);
      vec2 heading=(modelViewMatrix*vec4(velocity-vec3(.0,3.8*f,0.),0.)).xy;
      vec2 along=normalize(heading+vec2(.00001));
      mv.xy+=(position.x*vec2(along.y,-along.x)+position.y*along*(.92+2.41*seed4.w))*size*length(modelViewMatrix[0].xyz);
      gl_Position=projectionMatrix*mv;
      point=vec4(position.xy,seed4.x,envelope(age${air&&',origin4.w'})*sin(3.14159265*f));
    }`,
  fragment:commonOf('')+`
    varying vec4 point;
    void main(){
      float g=length(point.xy);
      float a=style==3.?step(abs(point.x)+abs(point.y),.72):(.29*exp(-2.6*g*g)+.86*exp(-8.*g*g))*(1.-smoothstep(.72,1.,g));
      gl_FragColor=vec4(mix(mid,tip,point.z)*(style==0.?3.:1.45),a*point.w);
    }`
})
// The code of a score without wings is written once.
export const etchedRibbon=ribbon(true)
export const plainRibbon=ribbon(false)
export const residue=residueOf()
export const airborneShaders=(detail,air)=>({ribbon:ribbon(detail,air),residue:residueOf(air)})
