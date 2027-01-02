import {instancedFromOwned} from '../../core/geometry/instanced.js'
import * as T from 'three'
import {realmShader} from '../../shared/realm.js'
import {sampleVolume} from './spatial.js'

// The way of the eye goes on through the tear. First it may meet the torn edge,
// which is as thick as a wall, then the world behind it. The world stands still
// and upright while the tear leans and sways before it.
const realmView=lod=>`vec3 way=-dir,side=vec3(0.);
        // The rim is a lens: it bends the way outwards.
        float lens=exp(-abs(d)*8.);
        way.x+=length(dir)*(.05*n*lens+sign(x)*.12*lens);
        way.y+=length(dir)*.05*lens*sin(h*27.+t*2.3+seed);
        float torn=-1.,pace=${[.07,.09,.13,.2][lod]}/max(.12*length(way),abs(way.z));
        for(int i=1;i<=${[8,6,4,3][lod]};i++){
          vec3 q=vec3(p,0.)+way*pace*float(i);
          float k=q.y*.36,over=abs(q.x-axis(k))-border(k);
          if(over>0.||abs(k)>1.){torn=float(i)*${[.125,.167,.25,.334][lod]};side=q;break;}
        }
        if(torn>0.){
          float strata=field(vec2(side.y*5.+seed,torn*2.6-t*.22)),vein=exp(-26.*abs(strata-.47));
          iris=mix(base*.10,accent*.62,strata*strata)*(1.15-.8*torn)+mix(accent,shine,.5)*vein*(1.3-torn)+shine*.35*exp(-9.*torn)*(.4+strata);
        }else iris=otherWorld(upright*vec3(p,depthOf),upright*way,t,base,accent,shine);`

const starField=(lod) => `vec2 st=vec2(x,p.y*.68)*.59;
        vec2 offset=dir.xy/(.1+abs(dir.z));
        float r=length(st);
        float a=atan(st.y,st.x);
        vec2 lens=rot(.23*sin(t*.71)-1.4*r)*st/(r+.32);
        float whirl=field(3.9*lens+seed+t*.097)+.31*field(st*14.-t*.21);
        float cloud=pow(max(0.,whirl-.26),3.);
        iris=mix(base*.28,accent*.61,min(1.,cloud*2.3))*(.25+.75*smoothstep(.04,.67,r));
        iris+=shine*.51*pow(max(0.,whirl-.32),6.);
        // Several depth slices slide against the viewer, creating a distant star field.
        float depthTime=t*(.046+.002*detail);
        float spinTime=t*.068;
        vec2 shift=.34*offset;
        for(int i=0;i<${[5,4,3,2][lod]};i++){
          float fi=float(i);
          float z=fract(fi*.2+depthTime);
          vec2 uv=rot(.5*z+spinTime)*st*(8.+29.*(1.-z))+shift*(1.-z)+fi*146.;
          float v=hash(floor(uv));
          float dotShape=length(fract(uv)-.5);
          iris+=mix(accent,shine,v)*step(.84,v)*smoothstep(.0,.32,z)*(1.-smoothstep(.73,1.,z))*exp(-dotShape*(20.+30.*v))*(2.+v*2.);
        }
        float drift=sin(a*4.+log(r+.05)*7.+whirl*7.+t*1.9);
        iris+=accent*.32*pow(max(0.,drift),7.)*cloud;
        iris+=shine*.16*exp(-49.*abs(r-.16+.04*whirl));`

export function aperture(mesh,r,lod,projected=false){
  mesh(new T.PlaneGeometry(7.7,6.34,[36,27,19,12][lod],[58,41,27,16][lod]),`
    varying vec2 coord;varying vec3 dir;varying float depthOf;
    void main(){
      vec3 p=position;
      float h=p.y*.36;
      float aperture=border(h);
      float voidDepth=smoothstep(.03,1.1,aperture-abs(p.x-axis(h)));
      ${projected?'p.z=0.;':'p.z=.31*sin(p.y*1.6+t*.36)*wake-.09*p.x*p.x-.68*voidDepth*wake;'}
      coord=p.xy;depthOf=p.z;
      dir=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz-p;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,`
    varying vec2 coord;varying vec3 dir;varying float depthOf;
    ${projected?'uniform sampler2D beyond; uniform vec2 pixels; uniform float realmCode;':'uniform mat3 upright;'+realmShader(lod)}
    float field(vec2 p){
      float a=0.;float gain=.49;
      mat2 turn=rot(.68);
      for(int i=0;i<${[5,4,3,3][lod]};i++){
        a+=gain*noise(p);
        p=turn*p*2.13+.73;
        gain*=.51;
      }
      return a;
    }
    void main(){
      vec2 p=coord;
      float h=p.y*.36;
      if(wake<=.001||abs(h)>1.294)discard;
      float edge=border(h);
      float x=p.x-axis(h);
      if(abs(x)>edge+.88+.23*amp)discard;
      float n=field(vec2(h*16.,seed+t*.81))-.5;
      float rough=step(styl,2.1)*.77+.09;
      float pixel=max(.0006,length(fwidth(p)));
      float fineGrain=(noise(p*54.+t)-.5)*(1.-smoothstep(.007,.032,pixel));
      float d=abs(x)-edge+rough*amp*(.31*n+.036*fineGrain);
      d=max(d,(abs(h)-1.)*3.);
      float aa=clamp(.63*fwidth(d),.0025,.052);
      if(d>.88)discard;
      vec3 iris=vec3(0.);
      if(d<.05){
        ${projected?`if(realmCode>.5)iris=texture2D(beyond,gl_FragCoord.xy/pixels).rgb;else{${starField(lod)}}`:realmView(lod)}
      }
      float flare=exp(-abs(d)*22.)+.13*exp(-abs(d)*5.);
      ${projected?`// A concave lip redirects oblique views toward the inner return.
      vec2 parallax=clamp(dir.xy/max(.53,abs(dir.z)),vec2(-1.7),vec2(1.7));
      float sideDepth=smoothstep(.05,.81,abs(h))+abs(n)*.42;
      float lip=abs(x-.24*parallax.x)-edge*.87+.065*sideDepth;
      float recess=smoothstep(-.19,.07,lip)*smoothstep(.0,.11,-d)*smoothstep(-.18,0.,d);
      iris=mix(iris,base*.087+.51*accent*pow(.24+abs(n),2.),.81*recess);
      iris+=shine*(.17+.77*abs(n))*exp(-abs(lip+.073)*57.)*recess;`:''}
      float intensity=clamp(.65+n*1.25,0.,1.4);
      float wires=smoothstep(.0,.65,abs(x))*exp(-abs(d-.085-.59*n)/(.009+aa))*(.012/(.012+aa));
      float edgeLight=exp(-abs(d)/(.0095+.74*aa))*(.018/(.018+aa));
      #if RIFT_DETAIL
        // Fine detached arcs travel along the fracture rather than flashing
        // independently. Their coverage falls away when viewed edge-on.
        if(styl<2.5&&abs(d)<.53){
          float drift=sign(x)*1.3*t+h*13.+seed;
          float curl=noise(vec2(drift,h*3.+t*.73));
          float split=abs(d-.13-.13*n+.065*sin(drift*2.+curl*4.));
          float silk=exp(-split/(.005+aa))*(.014/(.014+aa));
          wires+=silk*smoothstep(.19,.62,curl);
          flare+=.24*exp(-abs(d+.091+.056*(curl-.5))*31.)*curl;
        }
      #endif
      vec3 c=iris+accent*intensity*flare*4.4+shine*(edgeLight*4.1+wires*1.8);
      float glint=${projected?'exp(-22.*abs(d+.08))*(.34+.31*sin(9.*h+5.*t+5.*n))':'exp(-abs(p.y-.38*sin(seed+phase*6.)-.07)*42.)*exp(-abs(p.x)*1.25)'};
      c+=burst*shine*glint*3.6;
      c+=accent*.27*exp(-abs(d)*3.9)*intensity;
      float alpha=max(1.-smoothstep(-aa,.052+aa,d),min(1.,.56*exp(-4.*abs(d))+wires))+burst*glint;
      if(styl==3.){c=floor(c*4.)*.25+step(abs(d),.032)*shine;alpha=step(.24,alpha);}
      else if(styl==2.)c=mix(c,floor(c*8.)*.125,.54);
      else if(styl==1.)c=mix(c,vec3(dot(c,vec3(.22,.62,.16))),.26)*.72;
      gl_FragColor=vec4(c,clamp(alpha*smoothstep(0.,.26,wake),0.,1.)); END_COLOR
    }`,5)
}

// Folds peel forwards and curl through Z. Each pair starts exactly on
// the SDF boundary used above. Different points along a fold have
// different parallax, so side views retain a luminous silhouette.
export function curtains(mesh,lod,fine,rnd){
  const n=[16,12,8,6][lod]
  const geo=instancedFromOwned(
    new T.PlaneGeometry(2,2,fine?6:3,[112,87,63,38][lod]))
  const attrs=new Float32Array(4*n)
  for(let i=0;i<n;i++){
    const at=4*i
    attrs[at]=i%2?1:-1;attrs[at+1]=Math.floor(i/2)/(n*.5)
    attrs[at+2]=rnd();attrs[at+3]=rnd()
  }
  geo.setAttribute('fold',new T.InstancedBufferAttribute(attrs,4));geo.instanceCount=n
  mesh(geo,`
      attribute vec4 fold;
      varying vec3 samplePoint;
      varying vec4 ribbon;
      void main(){
        float stripe=fold.y,side=fold.x;
        float speed=.91+fold.z*.56;
        float progress=t*speed+stripe*6.283+fold.w;
        float y=position.y;
        float turn=progress+side*y*(3.74+1.23*fold.w);
        float envelope=max(.0,1.-y*y);
        float arc=.49+.46*sin(turn+.21*seed);
        float fan=(.14+stripe*1.36)*(.17+.86*arc);
        float lobe=sin(turn*1.7+stripe*11.);
        float d=fan+position.x*(.082+stripe*.31)+.088*lobe;
        float glimmer=noise(vec2(19.8*y+seed,progress+fold.w*4.));
        d+=.21*(glimmer-.5)*amp;
        float edge=border(y);
        float x=axis(y)+side*(edge+d*envelope*wake);
        float z=.31*sin(y*4.44+t*.36)*wake-.09*edge*edge;
        z+=envelope*(.24+stripe*1.92*cos(turn+.42*position.x)+.051*position.x);
        vec3 p=vec3(x,y/.36,z);
        ribbon=vec4(position.x,y,stripe,progress);
        samplePoint=p+vec3(3.21*fold.w,side*t*.71,seed);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,`
      ${sampleVolume}
      uniform sampler2D atlas;
      varying vec3 samplePoint;
      varying vec4 ribbon;
      void main(){
        float x=ribbon.x,y=ribbon.y,stripe=ribbon.z;
        float mass=billow(atlas,samplePoint*vec3(2.84,1.93,2.52));
        float flutter=slab(atlas,samplePoint*8.46+mass*.91);
        float d=x+.38*(mass-.5)+.19*(flutter-.5);
        float blur=clamp(.65*fwidth(d),.013,.44);
        float pulse=sin(y*11.+ribbon.w*2.+3.7*mass)*.5+.5;
        float twine=abs(d-.43+.17*sin(y*18.+ribbon.w+flutter));
        float hair=(exp(-twine/(.034+blur))+.61*exp(-abs(d+.49)/(.062+blur)))*(.074/(.074+blur));
        float spine=exp(-abs(d)/(.049+blur))*(.088/(.088+blur));
        float veil=exp(-3.9*d*d)*(.12+.37*mass);
        float fade=(1.-smoothstep(.58,.98,abs(y)))*(1.-smoothstep(.71,.99,abs(x)));
        fade*=smoothstep(.0,.42,wake)*(.29+.81*pulse)*(.47+.49*flutter);
        float alpha=fade*(.88*hair+spine+veil*.48)*(1.-.33*stripe);
        vec3 color=mix(accent,shine,clamp(.17+.79*spine+.79*hair+.21*flutter,0.,1.));
        color*=1.33+1.73*hair+.68*burst;
        gl_FragColor=vec4(color,clamp(alpha,0.,1.)); END_COLOR
      }`,7,T.AdditiveBlending)
  }

export function spill(mesh,group){
  // Projected spill remains in the XZ plane even for horizontal tears.
  const spill=mesh(new T.PlaneGeometry(2,2),`
      varying vec2 uv0;
      void main(){
        uv0=position.xy;
        vec3 p=vec3(position.x*4.67,.031,position.y*3.48);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,`
      varying vec2 uv0;
      void main(){
        vec2 st=uv0;
        float reach=.41+.28*abs(sin(tilt));
        st.x*=.56/reach;
        float dust=noise(st*vec2(11.,23.)+seed);
        float ripple=noise(st*vec2(28.,93.)+2.41*dust+vec2(.0,.21*t));
        float d=length(st)+.076*(dust-.5);
        float ring=exp(-abs(d-.57-.041*sin(3.56*t)-.049*ripple)*72.);
        float centre=exp(-abs(st.x+.073*(dust-.5))*9.-abs(st.y)*3.1);
        float fade=(1.-smoothstep(.43,.94,length(uv0)))*smoothstep(.0,.49,wake);
        float energy=.51*centre+.21*ring+.32*exp(-d*3.);
        vec3 spill=mix(accent,shine,ripple*ripple*.92);
        gl_FragColor=vec4(spill*(.74+.61*burst),energy*fade*(.43+.82*ripple)); END_COLOR
      }`,2,T.AdditiveBlending)
  group.add(spill)
}
