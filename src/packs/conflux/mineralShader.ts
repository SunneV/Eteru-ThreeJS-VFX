import {confluxPass} from './sharedShader.js'

const debris=`      if(kind<.5){
        float age=sat(delay/.435);
        opacity=step(0.,delay)*(1.-smoothstep(.38,1.,age));
        float r=age*(3.7+h*4.5);
        loc=center+vec3(r*cos(a),age*(5.85+8.45*b-17.8*age),r*sin(a));
        loc.xz+=air*.19*age*age;
        tilt=15.*age+4.*h;
        yaw+=b*age*8.;
        radius=.024+.129*b*b;
        height=.09+.46*h*h;
        k=step(.46,b);
        matte=step(.76,h);
      }else if(kind==1.){
        float r=(1.-u*u)*(1.+2.71*h)+.31;
        radius=.079+.215*b;
        height=1.+1.68*h;
        loc=vec3(cos(a)*r,center.y+(4.5+.69*b)*(1.-u*u)-height*.45,sin(a)*r);
        tilt=2.24+.92*b;
        loc.y+=height*.87;
        opacity=charge*(1.-burst);
      }else if(kind==2.){
        float r=idx*1.83;
        radius=.38+h*.349;
        height=(center.y+.57)*(1.02-idx*.64)*(.84+.42*b)*charge;
        loc=vec3(cos(a*6.)*r,-.15-burst*height*.75,sin(a*6.)*r);
        tilt=.61*idx+.74*burst;
        yaw=a*6.;matte=1.;k=1.;
        opacity=charge*(1.-smoothstep(wave,.94,phase));
      }else if(kind==3.){
        float z=a+seconds*2.54;
        float r=(1.-u*u)*(1.47+.89*h);
        loc=vec3(cos(z)*r,center.y+(1.-u*u)*(4.7*b+.46-center.y),sin(z)*r);
        yaw=z;tilt=1.98;
        radius=.13; height=.48+.57*h;
        opacity=charge*(1.-burst);
      }else if(kind==4.){
        loc=center+vec3(cos(a)*3.27,sin(a)*1.69,sin(a*2.)*1.16);
        height=1.76;radius=.45;tilt=a+seconds*.74;
        yaw=seconds*1.5+a;
        opacity=charge*(1.-smoothstep(hit,wave+.19,phase));k=step(.5,idx);
      }else if(kind==5.){
        float r=.25+.9*h;
        radius=.145+b*.329;
        float grow=smoothstep(hit+idx*.042,wave+.09,phase);
        height=grow*(2.68+2.18*b);
        loc=vec3(r*cos(a*7.),.045,r*sin(a*7.));
        yaw=a*7.;tilt=1.14*h;
        opacity=grow*(1.-smoothstep(.76,.985,phase));
      }else{
        loc=center;
        yaw=a+seconds;
        height=burst*(1.16+.86*b);
        tilt=a*2.+seconds;
        radius=.48+.44*h;k=step(.5,idx);
        opacity=burst*(1.-smoothstep(.74,.97,phase));
      }
      vec3 v=position;`

export const mineralPass=confluxPass(`
    attribute vec4 info;
    varying vec3 n,col,l;
    varying float matte,opacity;
    void main(){
      float kind=info.x,idx=info.y,h=info.z,b=info.w;
      float a=idx*TAU;
      float u=sat((phase-launch)/(hit-launch));
      float charge=smoothstep(0.,launch,phase),burst=smoothstep(hit,wave+.09,phase);
      float radius=.17,height=1.,tilt=0.,yaw=a;
      float k=.0;
      float delay=phase-hit;
      vec3 loc=vec3(0.);
      matte=0.;opacity=1.;
${debris}
      if(kind==4.||kind==6.)v.y-=.5;
      v*=vec3(radius,height,radius)*max(.001,opacity);
      vec3 normalV=normal;
      v.xy=rot(tilt)*v.xy;normalV.xy=rot(tilt)*normalV.xy;
      v.xz=rot(yaw)*v.xz;normalV.xz=rot(yaw)*normalV.xz;
      v+=loc;
      opacity*=smoothstep(-.14,.11,v.y);
      n=normalize(normalMatrix*normalV);
      col=tone(k);l=position;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
    }`,`
    varying vec3 n,col,l;
    varying float matte,opacity;
    void main(){
      if(opacity<.012)discard;
      float edge=pow(1.-abs(n.z),2.6);
      float spec=pow(max(0.,dot(n,normalize(vec3(-.3,.52,.76)))),12.);
      float f=fbm(l.xy*vec2(3.6,6.45)+l.z);
      float vein=exp(-abs(f-.5)*41.);
      float hotEdge=.12+.84*pow(sat(l.y),5.)+.16*vein+spec*.88;
      vec3 crystal=col*(.14+.34*f+edge*.49)+light*(.67*hotEdge+.24*edge);
      vec3 rock=vec3(.061,.047,.046)*(.45+.93*f+.76*n.y)+col*(.29*edge+.66*vein*pow(l.y,2.));
      gl_FragColor=vec4(mix(crystal,rock,matte),sat(opacity));
      #include <colorspace_fragment>
    }`)
