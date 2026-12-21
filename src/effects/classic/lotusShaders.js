// A flower that never stops opening. Thirteen petals are born per cycle on a
// 5/13 phyllotaxis, so one cycle later every petal stands exactly where an
// older one stood. Growth, wind-down and the loop point need no crossfade.
export const petalsPerCycle=13
export const petalCycles=5

const common=`
  uniform float phase,grow,wilt,curl;
  const float TAU=6.28318530718;
`
export const flowerVertex=`
  attribute vec4 seat;
  attribute vec4 trait;
  uniform vec2 breeze;
  varying vec2 paper;
  varying vec3 pos,nrm,eye;
  varying vec4 state;
  varying float cover;
  ${common}

  // Half-width along the blade: narrow claw, broad shoulder, drawn-out tip.
  float outline(float v){
    return 1.92*pow(clamp(v+.012,0.,1.),.93)*pow(clamp(1.-v,0.,1.),.61);
  }

  float reachOf(float age){return mix(.5,1.6,smoothstep(-.1,.52,age))*smoothstep(-.03,.07,age);}

  // The centreline bends in the radial plane. The section is a circular arc
  // that wraps the young bud and relaxes as the petal lies down.
  vec3 petal(float x,float v,float age){
    float open=smoothstep(.0,.68,age);
    float len=reachOf(age)*(1.+.13*trait.x);
    float tilt=mix(1.5,.15,open)-.2*smoothstep(.74,1.,age)+.15*(trait.y-.5)*open;
    float cup=mix(.05,.235,open)-.1*smoothstep(.72,1.,age);
    float turn=seat.y*TAU+.906*age+.11*(trait.z-.5);
    vec2 along=vec2(cos(tilt),sin(tilt)),up=vec2(-along.y,along.x);
    float wide=len*(.3+.055*trait.w)*mix(.86,1.,open);
    float w=wide*outline(v)+.0015;
    float bow=mix(1.62,.6,open)*(.35+.65*outline(v));
    float phi=x*bow;
    float side=w*sin(phi)/bow;
    float rise=w*(1.-cos(phi))/bow;
    rise-=.018*len*exp(-x*x*26.)*(1.-v);
    rise+=.019*len*sin(8.*v+trait.x*TAU+2.*x)*x*x*v*open;
    float lip=pow(v,7.);
    vec2 line=along*(len*v)+up*(len*(cup*v*v-(.055+.07*trait.z)*open*lip)+rise);
    line.x+=.23+.11*age;
    line.y+=.33-.23*age;
    // The whorls breathe with the pool, half a beat apart around the crown.
    line.y+=.016*len*v*v*sin(TAU*(phase+seat.y*2.));
    line.y=max(line.y,.03+.012*v);
    vec3 radial=vec3(cos(turn),0.,sin(turn));
    return radial*line.x+vec3(0.,line.y,0.)+vec3(-radial.z,0.,radial.x)*side;
  }

  // Round leaves rest on the surface, dished at the stalk with a lifted hem.
  vec3 pad(float x,float v){
    float a=x*3.14159265;
    float hem=v*v*v*v;
    float r=trait.y*v*(1.+hem*(.035*sin(5.*a+trait.w*TAU)+.02*sin(11.*a+trait.x*9.)));
    float lift=.05+.075*hem*v*(.6+.4*sin(3.*a+trait.x*TAU))-.03*exp(-v*v*16.);
    lift+=.011*sin(TAU*(phase+trait.w)+a)*v;
    float turn=seat.y*TAU;
    return vec3(cos(turn),0.,sin(turn))*trait.x+vec3(r*cos(a+trait.z*TAU),lift,r*sin(a+trait.z*TAU));
  }

  vec3 stamen(float x,float v){
    float a=x*3.14159265,turn=seat.y*TAU;
    float len=.3+.17*trait.x,lean=.28+.62*trait.y;
    vec2 line=vec2(.2+len*(sin(lean)*v+.35*v*v),.3+len*(cos(lean)*v-.24*v*v*v));
    line.x+=.012*sin(TAU*(phase+trait.z))*v*v;
    float anther=smoothstep(.72,.8,v)*(1.-smoothstep(.93,1.,v));
    float r=.0055+.0135*anther;
    vec3 radial=vec3(cos(turn),0.,sin(turn));
    vec3 p=radial*line.x+vec3(0.,line.y,0.);
    return p+r*(vec3(-radial.z,0.,radial.x)*cos(a)+radial*sin(a)*.8+vec3(0.,sin(a)*.5,0.));
  }

  vec3 pod(float x,float v){
    float a=x*3.14159265;
    // The receptacle carries the petal claws, then flares into the seed head.
    float root=smoothstep(0.,.28,v),wall=smoothstep(.28,.58,v),top=smoothstep(.62,1.,v);
    float r=mix(mix(mix(.37,.17,root),.265,pow(wall,.7)),0.,top);
    float h=mix(mix(.04,.34,root),.455,wall)+.022*smoothstep(.54,.66,v)-.02*top;
    r*=1.+.018*sin(13.*a)*wall*(1.-top);
    return vec3(r*cos(a),h,r*sin(a));
  }

  vec3 form(float x,float v,float age){
    vec3 p;
    if(seat.x<.5)p=petal(x,v,age);
    else if(seat.x<1.5)p=pad(x,v);
    else if(seat.x<2.5)p=stamen(x,v);
    else p=pod(x,v);
    return p;
  }

  void main(){
    float x=uv.x*2.-1.,v=uv.y,age=0.,fall=wilt;
    if(seat.x<.5){
      age=(seat.z+${petalsPerCycle}.*phase)/${petalsPerCycle*petalCycles}.;
      if(age<=0.||age>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
      fall=max(smoothstep(.79,.985,age),smoothstep(.25*(1.-age),1.-.35*age,wilt));
      age*=grow;
    }
    vec3 p=form(x,v,age);
    vec3 dx=form(min(x+.02,1.),v,age)-form(max(x-.02,-1.),v,age);
    vec3 dv=form(x,min(v+.015,.999),age)-form(x,max(v-.015,0.),age);
    nrm=normalize(cross(dx,dv)+vec3(0.,1e-7,0.));
    if(seat.x>.5&&seat.x<1.5){p.xz*=mix(.72,1.,grow);nrm=-nrm;}
    if(seat.x>1.5)p*=vec3(1.)*mix(.55,1.,grow);
    if(seat.x<.5||seat.x>1.5){
      p.xz+=breeze*(.012*p.y*p.y);
      p.xz+=curl*.006*vec2(sin(TAU*phase+p.y*5.),cos(TAU*phase+p.x*4.))*p.y;
    }
    // How far the next inner whorl still covers this blade.
    cover=seat.x<.5?reachOf(max(0.,age-.17))/max(.05,reachOf(age)):0.;
    paper=vec2(x,v);
    pos=p;
    state=vec4(seat.x,age,fall,trait.x+trait.w*7.);
    eye=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`

export const flowerFragment=`
  uniform vec3 deep,body,glow,gold,leafDeep,leafBody,leafRim;
  uniform float bands;
  varying vec2 paper;
  varying vec3 pos,nrm,eye;
  varying vec4 state;
  varying float cover;
  ${common}
  const vec3 heart=vec3(0.,.72,0.);

  float line(float d,float width){
    float a=max(fwidth(d),.0005);
    return 1.-smoothstep(max(0.,width-a),width+a,abs(d));
  }
  float step3(float x){return bands>0.?mix(x,floor(x*4.+.5)*.25,bands):x;}

  void main(){
    float x=paper.x,v=paper.y,part=state.x,fall=state.z,rnd=state.w;
    vec3 view=normalize(eye-pos);
    vec3 N=normalize(nrm);
    float face=dot(N,view)<0.?-1.:1.;
    vec3 M=N*face;
    vec3 key=normalize(vec3(-.46,.79,.41));
    vec3 toHeart=heart-pos;
    float reach=dot(toHeart,toHeart);
    vec3 H=toHeart/sqrt(reach+1e-4);
    float near=1./(1.+1.5*reach);
    float lit=step3(smoothstep(-.32,1.,dot(M,key)));
    float inner=clamp(.2+.8*dot(M,H),0.,1.)*near;
    float through=clamp(-dot(M,H),0.,1.)*near;
    float fres=pow(1.-clamp(dot(M,view),0.,1.),3.);
    float gloss=pow(max(0.,dot(M,normalize(key+view))),38.);
    vec3 col;

    if(part<.5){
      vec2 flow=vec2(x*7.,v*2.1)+rnd*3.7;
      float wash=fbm(flow),fine=noise(vec2(x*58.,v*11.)+rnd);
      float grain=hash(floor(vec2(x*150.,v*210.)));
      // Veins keep their lane from claw to tip and fork near the shoulder.
      float lane=x*(5.5+.6*wash);
      float vein=line(fract(lane+.5)-.5,.045)*(1.-.75*smoothstep(.72,1.,v));
      float fork=line(fract(lane*2.+.25+.12*wash)-.5,.05)*smoothstep(.3,.58,v)*(1.-smoothstep(.86,1.,v));
      float mesh=1.-smoothstep(.0,.09,abs(noise(vec2(x*21.,v*30.)+rnd)-.5));
      float net=max(max(vein,.62*fork),.26*mesh);
      // From afar the skeleton is thinner than a pixel. Let the tissue carry it.
      float close=1.-smoothstep(.05,.13,fwidth(lane));
      float strand=line(fract(lane+.5)-.5,.1)*(1.-.6*smoothstep(.8,1.,v));

      // The blade perforates between its veins. The skeleton goes last.
      float tissue=.78*fbm(vec2(x*3.4,v*6.)+rnd*2.3)+.36*(1.-v)+.04*fine;
      float edge=tissue-fall*1.22+.02;
      float bone=max(strand,.5*fork)*close-smoothstep(.45,.9,fall+.3*(wash-.5))*1.2;
      if(edge<0.&&(bone<.4||fall>.995))discard;
      float lace=fall>0.?(edge<0.?.35+.4*net:1.-smoothstep(0.,max(.045,1.7*fwidth(edge)),edge)):0.;

      float own=fract(rnd*1.37)-.5;
      float tone=v+.74*(wash-.5)+.12*(fine-.5)+.17*x*x+.16*own;
      vec3 dye=mix(glow,body,smoothstep(.2,.62,tone));
      dye=mix(dye,mix(deep,body,.12),smoothstep(.62,1.,tone));
      if(face<0.)dye=mix(dye,mix(deep,body,.55),.45);
      dye*=1.-.17*vein-.1*fork+.09*(grain-.5);
      // Contact shade under the inner whorl keeps the crown deep.
      float hood=clamp(cover,0.,.93);
      float buried=face>0.?mix(.09,1.,smoothstep(hood*.5,hood*1.08+.06,v+.07*(wash-.5))):mix(.3,1.,smoothstep(.02,.7,v));
      float low=mix(.4,1.,smoothstep(.02,.34,pos.y));
      // Waxy tissue keeps its colour in shade instead of turning grey.
      float day=lit*buried*low;
      dye=pow(dye,vec3(1.+.85*(1.-day)));
      col=dye*(.055*buried+1.06*day);
      col=mix(deep*.09,col,.3+.7*buried);
      col+=dye*glow*inner*(.9+.5*buried);
      // Light passing through the blade picks up saturation, veins stop it.
      col+=mix(body,glow,.28*through)*body*through*(face<0.?3.4:1.4)*(1.-.68*net)*(.7+.6*wash);
      col+=mix(glow,vec3(.62,.74,1.),.45)*(.2*fres*buried*(face>0.?1.:.3)+.5*gloss*buried*smoothstep(.3,.75,wash+.3*fine));
      float hem=min(1.-abs(x),2.2*(1.-v));
      float aa=clamp(fwidth(hem),.002,.05);
      float trim=1.-smoothstep(.008,.02+aa,hem+.075*(wash-.5));
      col=mix(col,glow*(.45+.62*lit),trim*(.3+.55*lit)*smoothstep(.12,.4,v));
      // Dry brush where the wax thins out along the fold.
      float ridge=abs(abs(x)-.56-.11*sin(v*7.+rnd*6.)-.1*(wash-.5));
      col+=glow*(1.-smoothstep(.004,.03,ridge))*smoothstep(.52,.8,fine)*.3*lit*buried;
      vec3 heat=mix(body*1.25,mix(glow,gold,.5)*1.35,smoothstep(.25,.9,lace));
      col=mix(col,heat*(1.-.45*smoothstep(.5,1.,fall)),lace);
    }else if(part<1.5){
      float a=x*3.14159265;
      float ribs=line(fract(x*8.5)-.5,.03+.03*(1.-v))*smoothstep(.06,.2,v);
      float twigs=line(fract(x*17.+.25)-.5,.035)*smoothstep(.5,.66,v);
      float patch_=fbm(pos.xz*5.+rnd),fine=noise(pos.xz*46.);
      col=mix(leafDeep,leafBody,clamp(-.06+.92*patch_+.16*v+.16*(fine-.5),0.,1.));
      float shade=mix(.16,1.,smoothstep(1.15,2.15,length(pos.xz)));
      col*=(.05+.95*lit*lit)*shade;
      col+=leafRim*(.1*ribs+.055*twigs)*lit*shade;
      col+=leafRim*.36*(1.-smoothstep(.0,.03,1.-v+.05*(patch_-.5)))*lit;
      col+=mix(leafRim,glow,.4)*(.4*gloss*(.4+patch_)+.1*fres)*shade;
      col+=body*(.05+leafBody)*inner*1.5;
      // Dew collects on the wax. Each bead lenses the key light.
      vec2 cell=pos.xz*9.+rnd,id=floor(cell);
      float pick=hash(id+3.1);
      vec2 q=fract(cell)-.5-.24*(vec2(hash(id),hash(id+7.7))-.5);
      float size=.09+.15*hash(id+1.9),d=length(q)/size;
      if(pick>.72&&d<1.&&v<.93){
        vec3 bead=normalize(vec3(q.x/size,sqrt(1.-d*d),q.y/size));
        float hot=pow(max(0.,dot(bead,normalize(key+view))),60.);
        float under=pow(max(0.,dot(normalize(bead.xz+1e-4),-normalize(key.xz))),2.)*d*d;
        col=col*(.55+.5*d)+leafRim*(.42*under)*lit+glow*1.5*hot;
      }
      float edge=.8*fbm(pos.xz*4.+rnd)+.3*(1.-v)-fall*1.25+.02;
      if(edge<0.)discard;
      if(fall>0.)col+=glow*(1.-smoothstep(0.,.06,edge));
    }else if(part<2.5){
      float anther=smoothstep(.7,.8,v);
      vec3 dye=mix(mix(glow,body,.25*(1.-v)),gold,anther);
      col=dye*(.13+.75*lit)*mix(.4,1.,smoothstep(0.,.45,v));
      col*=.45+.55*smoothstep(.62,.38,length(pos.xz));
      col+=dye*(.9*inner+.3*anther*near+.2*fres);
      if(fall>.02&&hash(vec2(rnd,floor(v*9.)))<fall)discard;
    }else{
      vec2 p=pos.xz/.265;
      float top=smoothstep(.64,.75,v);
      vec3 rind=mix(mix(deep,gold,.42),gold,.35+.4*v);
      col=rind*(.1+.8*lit)*(.75+.35*fbm(vec2(x*16.,v*4.)))*mix(.14,1.,smoothstep(.1,.6,v));
      float pit=9.;
      float beat=0.;
      for(int i=0;i<13;i++){
        float k=float(i),a=k*2.39996,r=.78*sqrt((k+.35)/13.);
        float d=length(p-r*vec2(cos(a),sin(a)));
        if(d<pit){pit=d;beat=fract(k*.3846);}
      }
      float ring=smoothstep(.17,.13,pit)*top,seed=smoothstep(.115,.07,pit)*top;
      float pulse=.62+.38*sin(TAU*(phase-beat));
      col*=1.-.72*ring;
      col=mix(col,mix(gold,glow,.6)*(.7+1.1*pulse)*(1.15-3.2*pit),seed);
      col+=gold*.28*fres;
      if(fall>.02&&fbm(vec2(x*9.,v*9.))<fall*1.1)discard;
    }
    gl_FragColor=vec4(col,1.);
  }
`

export const waterVertex=`
  varying vec3 pos,eye;
  void main(){
    pos=position;
    eye=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`
export const waterFragment=`
  uniform vec3 deep,body,glow;
  varying vec3 pos,eye;
  ${common}
  // Petals touch down three times per cycle. Each contact owns a wave train
  // that has died out before its slot is used again.
  float swell(vec2 p){
    float h=.0;
    for(int i=0;i<3;i++){
      float k=float(i),age=fract(phase+k/3.);
      float a=(k*5.+2.)/13.*TAU+.6;
      float d=length(p-1.72*vec2(cos(a),sin(a)));
      float x=d-age*1.55;
      h+=sin(x*21.)*exp(-x*x*26.)*(1.-age)*smoothstep(0.,.08,age);
    }
    float r=length(p);
    h+=.34*sin(r*13.-TAU*2.*phase)*exp(-r*.75);
    return h+.22*curl*(noise(p*3.1+vec2(sin(TAU*phase),cos(TAU*phase))*.35)-.5);
  }
  float caustic(vec2 p){
    vec2 q=p*2.4;
    float w=TAU*phase,s=0.;
    for(int i=0;i<3;i++){
      float k=float(i);
      q+=.55*sin(q.yx*1.35+vec2(w,-w)+k*2.1);
      s+=exp(-5.5*abs(sin(q.x+k)*cos(q.y-k*.7)));
    }
    return s/3.;
  }
  void main(){
    vec2 p=pos.xz;
    float r=length(p),a=atan(p.y,p.x);
    float shore=2.42+.13*sin(3.*a+1.)+.1*sin(5.*a-.6)+.34*(fbm(p*1.9+4.)-.5);
    shore*=mix(.35,1.,grow);
    float depth=shore-r;
    float body_=smoothstep(0.,.62,depth);
    if(depth<=0.)discard;
    float e=.018,h=swell(p);
    vec2 slope=vec2(swell(p+vec2(e,0.))-h,swell(p+vec2(0.,e))-h)/e;
    vec3 N=normalize(vec3(-slope.x*.017,1.,-slope.y*.017));
    vec3 view=normalize(eye-pos);
    float fres=.04+.96*pow(1.-clamp(dot(N,view),0.,1.),5.);
    vec3 key=normalize(vec3(-.46,.79,.41));
    float spec=pow(max(0.,dot(N,normalize(key+view))),220.);
    // The bloom hangs over the pool: warm where light falls through, dark beneath.
    vec3 bounce=reflect(-view,N);
    vec2 hit=p+bounce.xz*(.42/max(.12,bounce.y));
    float mirror=smoothstep(2.05,.5,length(hit));
    float net=caustic(p+slope*.012);
    float shade=mix(.2,1.,smoothstep(.55,1.95,r));
    // Thirteen folded shadows stand for the outer whorl in the reflection.
    float ha=atan(hit.y,hit.x),blade=mix(.7,abs(cos(ha*6.5+.8)),smoothstep(.55,1.5,length(hit)));
    mirror*=smoothstep(2.15,1.55,length(hit)+.42*blade)*(.3+.7*blade)*(.3+.9*exp(-1.15*length(hit)));
    mirror*=.72+.56*(fbm(vec2(ha*5.,length(hit)*1.7))-.25);
    vec3 col=deep*vec3(.035,.05,.075);
    col+=mix(deep,body,.4)*pow(net,2.6)*1.5*shade*body_;
    col+=mix(deep,body,.4)*mirror*(.09+2.2*fres);
    col+=vec3(.16,.2,.3)*fres*.7;
    col+=glow*(spec*1.5+.03*max(0.,h)*shade);
    float rim=smoothstep(0.,.02,depth)*(1.-smoothstep(.02,.09,depth));
    col+=mix(body,glow,.4)*rim*.2*smoothstep(.45,.75,noise(p*3.7));
    float alpha=mix(.3,.9,body_)*smoothstep(0.,.05,depth);
    alpha*=1.-smoothstep(.25,1.,wilt);
    gl_FragColor=vec4(col,alpha);
  }
`

export const vapourVertex=`
  attribute float kind;
  varying vec3 local,ray;
  varying float mode,viewZ;
  void main(){
    mat4 mv=modelViewMatrix*instanceMatrix;
    vec4 p=mv*vec4(position,1.);
    local=position;
    ray=inverse(mat3(mv))*(isOrthographic?vec3(0.,0.,-1.):p.xyz);
    viewZ=isOrthographic?1.:-p.z;
    mode=kind;
    gl_Position=projectionMatrix*p;
  }
`
export const vapourFragment=`
  uniform vec3 deep,body,glow,gold;
  uniform vec2 breeze;
  uniform float strength;
  varying vec3 local,ray;
  varying float mode,viewZ;
  ${common}
  // Every time term is a whole number of turns, so the flow closes on itself.
  float eddy(vec3 p){
    float w=TAU*phase;
    vec3 a=p+.55*curl*sin(p.yzx*1.7+vec3(-w,w,0.));
    vec3 q=a.zxy*2.3+.5*sin(a.yzx*1.9-vec3(w,0.,w));
    float broad=dot(sin(a-vec3(0.,w,0.)),cos(a.zxy-vec3(0.,0.,w)));
    float fold=dot(sin(q-vec3(0.,0.,2.*w)),cos(q.zxy-vec3(2.*w,0.,0.)));
    return broad*.3+fold*.19;
  }
  void main(){
    float len=length(ray);
    vec3 d=ray/len;
    float mid=-dot(local,d);
    vec3 c=local+mid*d;
    float h2=1.-dot(c,c);
    if(h2<=0.)discard;
    float h=sqrt(h2),a=mid-h,b=mid+h;
    if(uSoftDistance>0.){
      float z=texelFetch(uParticleDepth,ivec2(gl_FragCoord.xy),0).r;
      b=min(b,(particleDistance(z)-particleDistance(gl_FragCoord.z))*len/viewZ);
    }
    // The far wall is rasterised, so the eye may stand inside the vapour.
    a=max(a,-len);
    if(b<=a)discard;
    // The thin haze needs fewer samples than the folded column.
    int count=mode<.5?STEPS:STEPS/3;
    float ds=(b-a)/float(count);
    float grain=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
    vec3 light=vec3(0.);
    float veil=1.;
    for(int i=0;i<STEPS;i++){
      if(i>=count||veil<.03)break;
      vec3 p=local+d*(a+(float(i)+.38+.24*grain)*ds);
      float r=dot(p,p),soft=(1.-r)*(1.-r),rho;
      vec3 tint;
      if(mode<.5){
        // Rising breath. Threads twist around the axis and thin with height.
        float y=p.y*.5+.5;
        vec2 q=p.xz-breeze*.03*y*y;
        float t=2.3*y;
        q=mat2(cos(t),sin(t),-sin(t),cos(t))*q;
        float axis=length(q)/(.28+.48*y);
        if(axis>1.75)continue;
        float n=eddy(vec3(q.x*7.,p.y*2.7,q.y*7.));
        // Folded silk: thin sheets where the flow meets, faint haze between.
        float silk=exp(-abs(n)*SILK),haze=smoothstep(-.1,.6,n+.2);
        float rise=pow(max(0.,1.-y),1.35)*smoothstep(.0,.12,y);
        rho=soft*exp(-axis*axis*1.9)*(.95*silk+.24*haze)*rise*3.;
        tint=mix(body,mix(glow,gold,.35),clamp(exp(-axis*2.6)+.35*silk*(1.-y),0.,1.));
      }else{
        // Cold haze hugs the pool and parts around the crown.
        float ring=length(p.xz);
        if(ring<.34||p.y>.95)continue;
        float n=eddy(vec3(p.x*6.5,p.y*1.6,p.z*6.5));
        rho=soft*smoothstep(.0,.62,n+.22)*smoothstep(.34,.72,ring)*(1.-smoothstep(.2,.95,p.y))*1.25;
        tint=mix(mix(deep,body,.4),body,.35+.5*n);
      }
      float cut=1.-exp(-rho*ds*strength);
      light+=veil*cut*tint*(mode<.5?1.15:.62);
      veil*=1.-cut;
    }
    float opacity=1.-veil;
    if(opacity<.002)discard;
    gl_FragColor=vec4(light/opacity,opacity*grow*(1.-smoothstep(.45,1.,wilt)));
  }
`

export const dropVertex=`
  attribute vec4 seat;
  attribute vec4 trait;
  uniform vec2 breeze;
  varying vec2 face;
  varying vec2 tone;
  ${common}
  // A drop leaves a dissolving petal, sinks toward the axis and climbs it.
  vec3 path(float t){
    float pull=smoothstep(0.,.72,t);
    float r=mix(1.35+.62*seat.y,.12+.3*seat.w,pull);
    float a=seat.x*TAU+pull*(1.4+.8*seat.z);
    float y=.16+.3*seat.y+.22*sin(3.1416*min(1.,t*1.6))+2.7*pow(t,2.1);
    return vec3(r*cos(a),y,r*sin(a));
  }
  void main(){
    float t=fract((trait.x+trait.w+phase)*.5);
    vec3 p=path(t),q=path(min(1.,t+.012));
    p.xz+=breeze*.02*t*t;
    vec4 mv=modelViewMatrix*vec4(p,1.);
    vec2 go=(modelViewMatrix*vec4(q-p,0.)).xy;
    float speed=length(go);
    vec2 up=speed>1e-5?go/speed:vec2(0.,1.);
    float life=smoothstep(0.,.1,t)*(1.-smoothstep(.8,1.,t));
    float size=mix(.0085,.026,pow(trait.y,3.))*mix(.5,1.,life);
    float stretch=1.+min(.7,speed*6.);
    vec2 corner=uv*2.-1.;
    mv.xy+=(vec2(up.y,-up.x)*corner.x+up*corner.y*stretch)*size*3.;
    face=corner;
    tone=vec2(life*grow*(1.-smoothstep(.55,1.,wilt)),trait.z);
    gl_Position=projectionMatrix*mv;
  }
`
export const dropFragment=`
  uniform vec3 body,glow,gold;
  varying vec2 face;
  varying vec2 tone;
  void main(){
    float r=length(face);
    if(r>=1.)discard;
    // A bead of lit water: dim body, bright far wall, one pinpoint highlight.
    float q=r/.4,bead=smoothstep(1.,.86,q);
    float wall=bead*smoothstep(-.2,.9,-dot(face,normalize(vec2(-.5,.85)))/.4)*q*q;
    vec2 s=face-vec2(-.11,.15);
    float pin=exp(-190.*dot(s,s));
    float halo=pow(1.-r,3.2);
    vec3 warm=mix(body,gold,.25+.75*tone.y);
    vec3 col=warm*(.42*halo+.22*bead+1.05*wall)+glow*1.5*pin;
    gl_FragColor=vec4(col,tone.x);
  }
`
