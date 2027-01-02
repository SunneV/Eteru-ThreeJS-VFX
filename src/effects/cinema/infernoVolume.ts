import * as T from 'three'

const intersectFunnel=`vec3 rd=normalize(back-eye);
      vec3 origin=eye-vec3(0.,halfBox.y,0.);
      vec3 inv=sign(rd+1.e-7)/max(abs(rd),vec3(.000001));
      vec3 a=(-halfBox-origin)*inv,b=(halfBox-origin)*inv;
      vec3 front=min(a,b),rear=max(a,b);
      float nearT=max(0.,max(front.x,max(front.y,front.z)));
      float endT=min(rear.x,min(rear.y,rear.z));
      if(endT<=nearT)discard;
      // Bound the visible range before marching. This keeps fine structure
      // close to the ground even when the wind bends the top far off axis.
      bool compact=funnel<2.;
      float den=dot(rd.xz,rd.xz);
      if(den>.035){
        float at=-dot(eye.xz,rd.xz)/den;
        float centerHeight=clamp((eye.y+rd.y*at)/funnel,0.,1.);
        float approx=min(1.,centerHeight+.47*abs(rd.y)+.07);
        float extent=compact?3.1:radius(approx)*1.84+.4+.115*length(breeze)*approx*approx;
        float halfSpan=extent/sqrt(den);
        nearT=max(nearT,at-halfSpan);
        endT=min(endT,at+halfSpan);
      }
      if(endT<=nearT)discard;`

const flameDensity=(s,eco) => `// Flame envelope, two separated helical tubes and the low toroidal
        // roll all share a single extinction/emission integration pass.
        float body=radial-.83-.34*curl-turb*.93;
        float lead=length(cell-vec2(1.05+warp*.34,.28*curl))-${s.dragonVortex?'.39':'.229'}-.12*fine.y;
        ${eco?'float satellite=lead;':`
        float lee=length(cell+vec2(.73+.32*curl,1.01+warp*.61))-.125-.13*fine.x;
        float satellite=softUnion(lead,lee,.16);`}
        float rolling=length(vec2(len-.91-warp*.24,p.y-.16-.17*curl))-.16;
        float field=softUnion(body,satellite,.31);
        field=softUnion(field,rolling*1.69,.17);
        float sheet=exp(-abs(field+.026+.18*fizz.x)*8.6);
        float core=-field;
        float hot=core+.14*large.y+.15*fine.y+.1*fizz.y+.16*sheet;
        float fray=h+.17*turb-.05*curl;
        float cap=1.-smoothstep(.76,1.,fray);
        float metal=1.-smoothstep(.26,.9,h);

        float collar=exp(-h*22.);
        float ashes=smoothstep(.31,.83,fray)*smoothstep(-.72,.18,core)*(.89+.91*large.y);
        float fireFront=smoothstep(-.34,.4,hot)*smoothstep(-.48,.57,core+.14);
        float edgeFall=1.-smoothstep(.9,1.,h);
        float matter=(fireFront*(1.-.33*h)+ashes*.55+sheet*.12)*cap*edgeFall;
        if(matter<.002)continue;`

const scatterLight=(s,hero,water) => `float oxygen=clamp(.40+.42*hot+.21*large.y+.24*fine.x+.16*fizz.x+.03*collar-.115*h,0.,1.);
        float tongue=clamp(.53+.5*hot+.19*curl+.15*fine.y+.027*collar-h*.37,0.,1.);
        float fuel=mix(oxygen,tongue,.62);
        float bod=clamp(fuel*1.04+.095*metal-.03*collar-.055,0.,1.);
        float charred=smoothstep(.06,.41,bod);
        vec3 col=mix(soot,shadowHue*.48,charred);
        col+=warm*pow(bod,2.)*1.08+brightHue*pow(bod,3.7)*2.34+coreHue*pow(bod,8.1)*2.95;
        col*=.18+.82*(1.-smoothstep(.53,1.0,fray));
        col=mix(col,soot*(1.+large.y),smoothstep(.47,.99,fray)*smoothstep(.10,.68,.67-bod));
        // A short up-light probe approximates self-shadow. Reuse the
        // coarser density when the emitter is too distant for penumbrae.
        vec3 normal=normalize(vec3(lateral.x,.26+.36*fine.y,lateral.y));
        float incident=.48+.49*dot(normal,keyLight);
        ${hero?`
        float cover=texture(flowTex,loc*.32+phase+vec3(-.073,.081,.047)).r;
        float occlusion=1.-.61*smoothstep(.35,.91,cover+.23*core);
        `:'float occlusion=.82-.21*large.x;'}
        float lightWrap=.19+incident*occlusion+.17*backlit;
        float rib=sheet*(.52+.46*fine.y+.29*fizz.x);
        vec3 scatter=mix(soot,scatterHue,clamp(.42+fine.x*.41+.83*turb+.24*curl+.22*radial,0.,1.));
        scatter=scatter*lightWrap+coreHue*rib*(.15+.47*incident);
        ${water?'scatter+=coreHue*pow(max(0.,fizz.y+.38),3.)*sheet*.88;':''}
        ${s.stormVortex?'scatter+=coreHue*exp(-abs(fine.x+.05)*72.)*sheet*(1.+5.*pow(pulse,11.));':''}
        // Below the flame cap, thin hot reaction fronts wrap around pockets
        // of soot. Warm light leaks into the overhanging cooler vortices.
        col*=.67+.27*occlusion;
        col+=brightHue*sheet*(.14+.59*metal)*lightPulse;
        col+=coreHue*pow(bod,5.)*rib*.77;
        col+=warm*ashes*incident*occlusion*.27;
        col=mix(scatter,col,fire);`

// The annular storm has an empty eye. Dents travel along the cylinder
// from the actual impact point rather than through the protected space.
const pressure=`
        vec3 delta=p-wallHit;
        float age=max(wallAge,0.);
        float d=length(delta);
        float front=age*14.-d;
        float wave=exp(-abs(front)*4.)*step(0.,wallAge);
        float seep=smoothstep(.03,.24,age)*wallBreach;
        float gap=d-.18-.27*sin(9.*p.y+3.*p.x);
        float cut=dot(delta.xy,vec2(.64,.7682));
        if(rupture==2.)gap=abs(cut)*3.;
        float shield=span-.42*wave-.15*sin(angle*2.+4.*p.y);
        float shell=abs(len-shield);
        float curlFlow=.5+.5*cos(h*18.-t*3.+atan(lateral.y,lateral.x+.001)*2.);
        radial=shell/(.31+.24*curlFlow);
        if(radial>2.42||len<1.17||seep>0.&&gap<seep*2.7)continue;`
const air=`
        float windArc=pow(curlFlow,7.)*(1.-smoothstep(.04,.72,abs(len-shield)));
        float swirling=.92*pow(abs(dot(normalize(lateral),rd.xz)),2.);
        matter*=.34+.49*curlFlow-.31*swirling;
        matter+=.43*wave*cap;
        col+=brightHue*(.64*windArc+.42*wave)+coreHue*wave*.86;
        col*=.67+.34*curlFlow;`
export function funnelVolume(part,{s,water,eco,hero,dust,eye}){
  // Integrate emission and extinction along each view ray. All samples stay
  // attached to the local flow, including under camera orbit and non-unit scale.
  part(new T.BoxGeometry(2,2,2),`
    varying vec3 eye,back,halfBox;
    void main(){
      halfBox=vec3(3.2+.11*abs(breeze.x),funnel*.5,3.2+.11*abs(breeze.y));
      eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
      back=position*halfBox+vec3(0.,halfBox.y,0.);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(back,1.);
    }`,`
    precision highp sampler3D;
    varying vec3 eye,back,halfBox;
    uniform sampler3D flowTex;
    uniform float quality;
    ${eye?'uniform vec3 wallHit; uniform float wallAge,wallBreach,rupture;':''}
    float randPixel(vec2 p){vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
    // Signed distances are expressed in local funnel radii. A polynomial
    // union avoids hard seams where independent circulation cells meet.
    float softUnion(float a,float b,float k){
      float h=max(k-abs(a-b),0.)/k;
      return min(a,b)-.25*k*h*h;
    }
    void main(){
      ${intersectFunnel}
      float dt=(endT-nearT)/quality;
      float dist=nearT+dt*randPixel(gl_FragCoord.xy);
      vec3 light=vec3(0.);
      float through=1.;
      float t=clock;
      float fire=smoothstep(.15,.83,burn);
      vec3 warm=mix(shadowHue,brightHue,.26);
      vec3 soot=mix(shadowHue*.16+vec3(.032,.036,.042),vec3(.016,.012,.011),fire);
      float scatterExt=3.1*pow(max(weight,.1),.68);
      float pulse=.5+.5*sin(clock*2.7+phase);
      vec3 keyLight=normalize(vec3(-.69,.67,.26));
      float backlit=pow(max(0.,dot(-rd,keyLight)),4.);
      float warpScale=.52+.71*chaos;
      float fineScale=.32+.68*chaos;
      float lightPulse=.71+pulse*.29;
      vec3 scatterHue=brightHue*.79+coreHue*.17;
      float attenuation=-dt*scatterExt;
      for(int i=0;i<82;i++){
        if(dist>endT||through<.012)break;
        vec3 p=eye+rd*dist;dist+=dt;
        float h=clamp(p.y/funnel,0.,1.);
        vec2 lateral=p.xz-axis(h);
        float len=length(lateral);
        float span=compact?2.33*pow(.08+h,.58):radius(h);
        if(len>span*2.05+.19)continue;
        float radial=len/span;
        float angle=h*${s.dragonVortex?'13.5':water?'8.2':dust?'9.5':'10.6'}-t*2.35+.31*sin(h*9.13-t*2.18);
        ${eye?pressure:''}
        vec2 twisted=swing(angle)*lateral;
        // The large eddy drags the fine field with it. Differential rotation
        // folds the illuminated shell back into the cooler outer smoke.
        vec3 loc=vec3(twisted.x,p.y*.68-t*.81,twisted.y);
        vec2 large=texture(flowTex,loc*.32+phase).rg-.5;
        float warp=large.x*warpScale;
        vec2 shear=swing(.43*radial+warp*.9+angle*.22)*twisted;
        vec3 q=vec3(shear.x,p.y*.63-.78*t,shear.y)+vec3(large.x,large.y,-large.x)*.31*chaos;
        vec2 fine=texture(flowTex,q*vec3(1.48,.61,1.64)+phase).rg-.5;
        vec2 fizz=${eco?'fine*.44':'texture(flowTex,q*3.79+fine.y*.11-vec3(0.,.61*t,0.)).rg-.5'};
        float turb=warp+(.54*fine.x+.21*fizz.x)*fineScale;
        float curl=sin(atan(twisted.y,twisted.x+.00001)*3.+turb*2.3+1.25*radial+h*2.1);
        vec2 cell=twisted/span+vec2(fine.y,fine.x)*.21*chaos;
        ${flameDensity(s,eco)}

        ${scatterLight(s,hero,water)}
        ${eye?air:''}
        float trans=exp(attenuation*matter);
        light+=through*(1.-trans)*col;
        through*=trans;
      }
      float alpha=1.-through;
      if(alpha<.005)discard;
      gl_FragColor=vec4(max(light/alpha,vec3(0.)),alpha);
      END_COLOR
    }`,4,{side:T.BackSide,depthTest:false})
}
