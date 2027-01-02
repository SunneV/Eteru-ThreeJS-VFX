import * as T from 'three'
import {fxMaterial} from '../../../core/material.js'
import {painterChunks} from '../matter.js'
import {dealt,layer,premultiplied} from '../table.js'
import {laneChunk,speeds,thread} from './lanes.js'

// The body of a beam is painted on one card along its axis, but every pixel
// asks where it would hit a round body, so what is wound round it really goes
// in front and comes back behind. X is across in radii, s along in metres, z
// the same place in the matter that runs through.
const shafts={
  // A flame thrower: it opens, it tears, it climbs, and roars at the mouth.
  fire:`
    float open=mix(.62,1.2,smoothstep(0.,8.,s));X/=open;
    float warp=fbm(vec2(X*.5+sd,z*.27)),y=X+(warp-.5)*1.15-lift*.05*min(s,7.);
    float lick=noise(vec2(y*2.4+sd*3.,z*.7+warp*2.4)),fine=.6*noise(vec2(y*7.,z*1.7+warp*4.))+.4*noise(vec2(y*17.,z*3.1+warp*7.));
    float d=1.12-y*y*.7-(1.-(lick*.66+fine*.34))*(.34+1.12*min(1.3,abs(y)));
    float a=smoothstep(0.,.11,d);
    vec3 c=mix(uShade*.5,uBody*.95,smoothstep(0.,.17,d));
    c=mix(c,uEdge*1.05,smoothstep(.24,.72,d));
    c=mix(c,uCore*1.3,smoothstep(.72,1.12,d+.25*exp(-s*.35)));
    // Dark seams between the tongues keep it from becoming one yellow bar.
    c*=.34+1.05*smoothstep(.25,.72,fine)*(.6+.55*lick);
    return vec4(c*a,a*.86);`,
  // A lance that is not flowing but standing: grown in one blow, crystal
  // behind crystal, with the light racing through it.
  ice:`
    vec4 sum=vec4(0.);
    float race=pow(max(0.,sin(z*.85+sd)),14.);
    for(int k=0;k<4;k++){
      // A bundle of long crystals, laid over each other like roof tiles and
      // all with their points towards the target.
      float j=float(k),run=s/(1.7+.55*j)+sd*(3.+j)+j*.37,i=floor(run),f=fract(run);
      float h1=hash(vec2(i+j*17.,sd)),h2=hash(vec2(i+31.+j*5.,sd));
      if(hash(vec2(i*1.7+j*3.,sd+3.))<gone*1.15-.08)continue;
      float mid=(h2-.5)*1.25,w=(.26+.3*h1)*min(1.,f*(5.+9.*h2)+.12)*min(1.,(1.-f)*(1.9+1.6*h1));
      float y=X-mid-(h1-.5)*.5*(f-.5),in1=w-abs(y);
      if(in1<=0.)continue;
      float cut1=w*mix(-.6,-.1,h2),cut2=w*mix(.1,.65,h1),face=y<cut1?0.:y<cut2?1.:2.;
      float seam=exp(-min(abs(y-cut1),abs(y-cut2))*34.)*.6+exp(-in1*22.);
      float tone=hash(vec2(i*3.+face+j*7.,sd+9.)),crack=noise(vec2(y*9.+i*3.,s*2.7+j*5.));
      float vein=pow(max(0.,1.-abs(crack*2.-1.)),9.);
      vec3 c=mix(uShade*.5,uBody,.12+.8*tone);
      c=mix(c,uEdge,smoothstep(.6,1.,tone+.3*f)*.85+vein*.3);
      c+=uCore*(seam*.5+race*exp(-X*X*3.)*1.1+smoothstep(.8,1.,f)*.45);
      sum=vec4(c*.82,.88)+sum*.12;
    }
    sum.rgb+=uEdge*exp(-X*X*34.)*.5*sum.a;
    return sum;`,
  // A drill. The skin turns, the inside is empty.
  wind:`
    float x=X/1.12;
    if(abs(x)>=1.)return vec4(0.);
    float th=asin(x),limb=1./max(.3,sqrt(max(0.,1.-x*x)));
    vec3 c=vec3(0.);float a=0.;
    for(int k=0;k<2;k++){
      // First the far wall, then the near one.
      float near1=float(k),ang=near1>.5?th:3.1416-th;
      float v=ang+s*1.75-uTime*23.+sd,b=fract(v*3./6.2832),turn=floor(v*3./6.2832);
      float comb=noise(vec2(b*9.+turn*7.,z*.13+sd)),hair=noise(vec2(b*27.+turn*3.,z*.2));
      float blade=exp(-b*3.4)*smoothstep(.2,.75,comb*.6+hair*.5),edge=exp(-b*26.)+.6*exp(-(1.-b)*60.);
      float torn=smoothstep(.12,.5,noise(vec2(z*.35,turn+sd*3.))),g=mix(.36,1.,near1)*torn;
      c+=(mix(uBody,uEdge,hair)*blade*(.45+.35*limb)+(uEdge*.6+uCore*.75*near1)*edge)*g;
      a+=(blade*.34+edge*.3)*g;
    }
    // Dust that was drawn in runs along the wall.
    float dust=smoothstep(.72,.9,noise(vec2(X*9.,z*2.4+sd*5.)))*smoothstep(.3,.8,abs(x));
    c+=vec3(.42,.38,.3)*dust*.8;
    return vec4(c,min(.8,a+dust*.3));`,
  // A sheaf of exact rays round a needle, held together by gold collars.
  light:`
    vec3 c=vec3(0.);float a=0.;
    for(int i=0;i<7;i++){
      float k=float(i),ang=k*.8976+uTime*1.5+sd,x=sin(ang)*.86,dep=cos(ang)*.5+.5;
      float q=abs(X-x),w=.028+.05*dep,run=.35+.65*smoothstep(.3,.62,noise(vec2(z*.42,k*5.+sd)));
      float core=exp(-q*q/(w*w)),fan=exp(-q*8.)*.3;
      c+=(uBody*(core*.8+fan)+uEdge*core*.7*run+uCore*core*run*dep*.55)*(.35+.65*dep);
      a+=core*.5*dep;
    }
    float needle=exp(-X*X*420.),glow=exp(-abs(X)*4.6);
    c+=uCore*needle*1.5+(uBody*.6+uEdge*.25)*glow*.55;
    // Each collar is a leaf crown seen from the side: an ellipse with teeth.
    float g=(s-uTime*7.)/2.3+sd,cell=floor(g),d=(fract(g)-.5)*2.3/rad0;
    vec2 e=vec2(d/.34,X/(1.15+.22*hash(vec2(cell,sd))));
    float r=length(e),ang=atan(e.x,e.y),tooth=abs(fract(ang*12./6.2832+uTime*.8)-.5)*2.;
    float ring=smoothstep(.74,.8,r)*(1.-smoothstep(.86+.3*tooth*tooth,.92+.3*tooth*tooth,r));
    float front=.45+.55*step(0.,e.x);
    c=mix(c,(uBody*.75+uEdge*.7+uCore*.35*tooth)*front*1.15,ring*.9);
    return vec4(c,min(.9,a+needle*.6+ring*.8+glow*.12));`,
  // Two bands of silver silk that turn over each other, unhurried.
  lunar:`
    vec4 sum=vec4(0.);
    for(int k=0;k<3;k++){
      float j=float(k),ph=s*(.62+.12*j)-uTime*(3.1-.4*j)+j*2.1+sd,face=cos(ph);
      float w=abs(face)*(1.18-.22*j)+.05,off=.3*sin(s*.8-uTime*2.2+j*2.4),y=(X-off)/w;
      if(abs(y)>=1.)continue;
      float lip=(face>0.?y:-y)*.5+.5,foam=noise(vec2(lip*13.+j*7.,z*1.3+sd));
      float silk=.5+.5*sin(lip*17.+z*.7+noise(vec2(lip*4.,z*.4)+j*9.)*5.);
      float shore=smoothstep(.2,.95,lip),edge=smoothstep(.86-.06/w,.97,lip);
      vec3 c=mix(uShade*.55,uBody*.9,smoothstep(.15,.7,lip));
      c=mix(c,mix(uEdge,uCore,.45),shore*shore*(.25+.5*silk));
      c+=uCore*edge*(.4+.8*foam);
      float a=smoothstep(0.,.35,lip)*(.3+.55*shore);
      vec4 now=vec4(c*a,a*.8);
      // Which band lies on top changes with the turn.
      sum=sin(ph)>0.?now+sum*(1.-now.a):sum+now*(1.-sum.a);
    }
    float thread1=exp(-X*X*260.);
    sum.rgb+=uCore*thread1*.8;
    return sum;`,
  // A cut through the world. Nothing shines but the edges of the wound.
  eclipse:`
    float side=sign(X),ax=abs(X);
    float fray=noise(vec2(z*.42+side*7.,sd*3.)),fine=noise(vec2(z*1.7+side*5.,ax*2.+sd));
    float edge=.66+.34*(fray-.45)+.2*(fine-.5),d=edge-ax;
    float burn=smoothstep(.3,.75,noise(vec2(z*.31+side*3.,sd*7.)));
    if(d>0.){
      float rim=exp(-d*15.),vein=smoothstep(.74,.92,noise(vec2(X*5.+sd,z*.6)))*.5;
      vec3 c=uBody*(rim*1.5+vein)+uEdge*rim*rim*(.9+1.9*burn)+uCore*pow(rim,3.)*burn*1.7;
      return vec4(c,1.);
    }
    // The corona is combed backwards by the flow.
    float beam=noise(vec2(z*.8+ax*2.6,side*9.+sd)),out1=-d;
    float ray=pow(beam,2.6)*exp(-out1*2.7)*(.5+.9*burn)+exp(-out1*16.)*(.5+burn);
    return vec4(uBody*ray*2.1+uEdge*ray*ray*1.7,ray*.12);`
}

export function createShaft(group,uniforms,tones,skin,count,{braid=0,pulse=false,order=6}={}){
  const material=fxMaterial({...premultiplied,uniforms:{...uniforms,...tones},fragmentChunks:painterChunks,
    vertex:laneChunk(count)+`
      varying float X,s,far,rad0,sd,lift,age,gone,heat,held,front;
      void main(){
        int k=int(aSlot);
        vec4 a=uFrom[k],b=uTo[k],m=uBeam[k];
        if(m.x<0.||m.y>=1.||a.w<=.001){nowhere();return;}
        vec3 axis=b.xyz-a.xyz;
        far=length(axis);axis/=max(.001,far);
        rad0=a.w;sd=b.w;age=m.x;gone=m.y;heat=m.z;held=m.w;front=uWide[k].x;
        s=mix(-.35*rad0,far+.45*rad0,position.y);
        vec3 at=a.xyz+axis*s,side=normalize(cross(axis,cameraPosition-at)+vec3(0.,.00001,0.));
        lift=side.y;
        X=position.x*2.7;
        gl_Position=projectionMatrix*viewMatrix*vec4(at+side*X*rad0,1.);
      }`,
    fragment:`
      uniform vec3 uShade,uBody,uEdge,uCore,uTip;
      uniform float uTime;
      uniform vec4 uPulse;
      varying float X,s,far,rad0,sd,lift,age,gone,heat,held,front;
      vec4 shaft(float X,float s,float z,float sd){${shafts[skin]}}
      void main(){
        float z=s-uTime*${speeds[skin].toFixed(1)};
        // Narrow in the hand, a point in front while it still travels.
        float r=mix(.5,1.,smoothstep(-.2,1.1,s/rad0/1.6));
        r*=.9+.2*noise(vec2(z*.33,sd*5.));
        // The wide part has a head like a wave, and swallows run down behind it.
        float lag=(front-s)/rad0,broad=smoothstep(-.35,1.25,lag);
        r*=(1.+.34*exp(-(lag-1.7)*(lag-1.7)*.55)*step(held,.02))*(1.+.09*sin(s*1.15-uTime*27.+sd));
        // The blow comes back up the beam once.
        float echo=(far-46.*max(0.,held)-s)/(1.5*rad0);
        r*=1.+.42*exp(-echo*echo)*step(0.,held)*exp(-held*4.);
        // Before it there is only the needle.
        r=mix(min(r,${thread}/rad0*(1.4+.8*noise(vec2(z*1.7,sd)))),r,broad);
        ${pulse?`
        // The load travels through it like a gulp through a throat.
        float load=0.;
        for(int i=0;i<6;i++){
          if(float(i)>=uPulse.z)break;
          float at=(age-float(i)*uPulse.x)/uPulse.y*far,q=(s-at)/(1.7*rad0);
          if(at>0.&&at<far*1.05)load=max(load,exp(-q*q*(q>0.?3.:.7)));
        }
        r*=.5+.75*load;`:''}
        float x=X/max(.02,r);
        vec4 c;
        ${braid?`
        // Strands that wind round each other. What is behind is drawn first.
        vec4 back=vec4(0.),front=vec4(0.);
        float wide=smoothstep(0.,2.6,s)*(1.-.75*smoothstep(far-1.6,far,s));
        for(int i=0;i<${braid};i++){
          float ph=s*1.45-uTime*13.+float(i)*${(6.2832/braid).toFixed(4)}+sd,dep=cos(ph);
          vec4 one=shaft((x-sin(ph)*1.12*wide)/(.6+.12*dep),s,z+float(i)*17.,sd+float(i)*2.7);
          one.rgb*=.62+.38*dep;
          if(dep<0.)back=one+back*(1.-one.a);else front=one+front*(1.-one.a);
        }
        c=front+back*(1.-front.a);
        float thin=exp(-x*x*90.);
        c.rgb+=uCore*thin*.9*(1.-front.a);`:'c=shaft(x,s,z,sd);'}
        // It is not faded out, it is worn through.
        float worn=smoothstep(gone*1.2-.16,gone*1.2,.1+.9*noise(vec2(X*2.6+sd,s*.7)));
        float tail=far+rad0*(.32-.24*X*X+.5*noise(vec2(X*4.,sd*9.)));
        float ends=smoothstep(-.35*rad0,.1*rad0,s)*(1.-smoothstep(tail-.35*rad0,tail,s));
        ${skin==='ice'?'worn=1.;':''}
        c*=worn*ends*(1.-smoothstep(2.3,2.7,abs(X)));
        c.rgb*=heat*mix(1.7,1.,broad)*(1.+.8*exp(-(lag-.7)*(lag-.7)*1.3)*step(held,.02));
        if(c.a<.003&&max(c.r,max(c.g,c.b))<.003)discard;
        gl_FragColor=c;
      }`})
  return layer(group,'Beam shaft',dealt(new T.PlaneGeometry(2,1).translate(0,.5,0),1,count,23),material,order)
}

// Darkness has to stand in front of the mist, so an eclipse has a real core.
export function createRod(group,uniforms,tones,count){
  const material=fxMaterial({uniforms:{...uniforms,...tones},
    vertex:laneChunk(count)+`
      void main(){
        int k=int(aSlot);
        vec4 a=uFrom[k],b=uTo[k],m=uBeam[k];
        if(m.x<0.||a.w<=.02||m.y>.4){nowhere();return;}
        vec3 axis=b.xyz-a.xyz,s,u;
        float far=length(axis);axis/=max(.001,far);across(axis,s,u);
        float s1=far*position.y,r=max(${thread}*.6,a.w*.5*smoothstep(-.3,1.2,(uWide[k].x-s1)/a.w))*smoothstep(0.,.1,position.y)*smoothstep(1.,.93,position.y);
        gl_Position=projectionMatrix*viewMatrix*vec4(a.xyz+axis*far*position.y+(s*position.x+u*position.z)*r,1.);
      }`,
    fragment:'void main(){gl_FragColor=vec4(0.,0.,0.,1.);}'})
  return layer(group,'Beam core',dealt(new T.CylinderGeometry(1,1,1,10,10,true).translate(0,.5,0),1,count,27),material,4)
}
