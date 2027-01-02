import * as T from 'three'
import {fxMaterial} from '../../core/material.js'

// Share the travel and spacing of linked strokes with mesh exporters.
export const chainPattern=Object.freeze({count:14,travel:2.1,delay:.044})

// `flown`: numbers of the paths that hang on a body, see flights.js.
const vertex=flown=>`
    void main(){
      float age=(phase-params.y-weights.y*${chainPattern.delay})/weights.w;
      float t=sat(age),u=position.x;
      float amp0=smoothstep(.0,.13,t)*(1.-smoothstep(.59,1.,t));
      if(age<=.0||age>=1.){fx=vec4(0.);nonce=halo=0.;gl_Position=vec4(3.,3.,3.,1.);return;}
      float layer=weights.z;
      float echo=step(2.5,layer);${flown.length?`
      bool carried=${flown.map(n=>`params.x==${n}.`).join('||')};`:''}
${flown.length?`      // The echo of a wing goes with it: one that came later would still hang in
      // the air as loose hooks when a stroke has brought the wing down.
`:''}      t=max(0.,t-echo*(.061+.07*weights.y)${flown.length?'*(carried?0.:1.)':''});
      vec3 centre=trace(u,t);
      vec4 mv=modelViewMatrix*vec4(centre,1.);
${flown.length?`      // A feather bends in steps, so its side is read over a longer piece. Where
      // it points at the viewer that side jumps, there it gets thin.
      float near=carried?.03:.003;
      vec3 piece=carried?trace(min(1.,u+near),t)-trace(max(0.,u-near),t):trace(u+near,t)-trace(u-near,t);
      vec2 path=(modelViewMatrix*vec4(piece,0.)).xy;
      float shown=carried?smoothstep(.08,.6,length(path)/(length(piece)*length(modelViewMatrix[0].xyz)+.00001)):1.;`:
      '      vec2 path=(modelViewMatrix*vec4(trace(u+.003,t)-trace(u-.003,t),0.)).xy;'}
      vec2 n=normalize(vec2(-path.y,path.x)+vec2(.000001));
      float taper=pow(max(0.,sin(u*3.14159265)),.68);
      int kind=int(params.x+.2);
      float width=weights.x*(layer<.5?1.41:layer<1.5?.107:layer<2.5?3.37:.46);
      if(kind==27)taper=pow(max(0.,sin(u*3.14159265)),.19);
      if(kind==12)taper=min(1.,.51+4.7*min(u,1.-u));
      if(kind==2||kind==5||kind==7)taper*=.85+.52*u;
      if(layer>1.5&&kind==12)width*=.66;${flown.length?`
      // Closed feathers lie on each other, the air spreads them.
      vec3 blown=airOf(kind,u,t);
      width*=(.34+.66*blown.z)*(1.+.24*clamp(blown.y,-.5,1.))*(.2+.8*shown);
      amp0*=smoothstep(.0,.08,blown.z);`:''}
      float drift=sin(14.*u+weights.y*17.-time*2.7)*.115;
      float shift=layer==1.?weights.x*(.24+drift):0.;
      if(layer==1.&&(kind==12||kind==27||kind==26))width=0.;
      shift+=echo*weights.x*(.8+1.6*weights.y+sin(7.*u+time*3.)*.43)${flown.length?'*(carried?.5:1.)':''};
      float depth=(modelViewMatrix*vec4(centre-vec3(0.,2.27,0.),0.)).z/max(.001,length(modelViewMatrix[0].xyz));
      signature=vec3(params.x,clamp(.53+.15*depth,0.,1.),${flown.length?'blown.x':'params.z'});
      mv.xy+=n*(position.y*width+shift)*taper*sqrt(amp0)*length(modelViewMatrix[0].xyz);
      gl_Position=projectionMatrix*mv;
      fx=vec4(u,position.y,amp0,t);nonce=weights.y;halo=weights.z;
    }`

// Optional details on the main stroke use the same grain and derivatives
// computed by its base paint pass.
const details=`          if(kind==2||kind==5||kind==7||kind==16){
            // Fine vanes curve away from the luminous feather shaft.
            float barbs=.5+.5*cos(u*101.-x*5.6+grain*1.2);
            float rachis=exp(-abs(y+.12*sin(5.*u))*24.);
            c=mix(mid*.71,high,.47*barbs+.62*rachis+.14*grain);
            a*=.47+.42*barbs+.28*rachis;
          }
          if(kind==29){
            // Refractive facets, with narrow bands along the fracture planes.
            float split=y+.24*cos(u*6.+nonce*9.);
            float plate=.5+.5*sin(u*11.+10.*nonce+split*.9+time*2.7);
            float side=step(0.,split)*.43+.32*plate;
            float rim=exp(-abs(x-.77)*31.)+exp(-abs(split)*22.);
            c=mix(ink,mid,side)+high*(.15+.39*plate*side+rim);
            a=fx.z*(1.-smoothstep(.76,.88+aa,x))*(.46+.33*plate+.36*rim);
          }
          if(kind==12){
            // A bevel and a reflected horizon are etched into each prism.
            float mask=max(x,abs(2.*u-1.));
            float facet=abs(y*.29+u-.66);
            float band=1.-smoothstep(.0,.13,facet);
            float rim=exp(-abs(mask-.88)*37.)+.73*exp(-abs(mask-.76)*47.);
            float crease=exp(-abs(x+.93*abs(2.*u-1.)-.67)*41.);
            float reflection=.5+.5*cos(22.*u+3.3*y+nonce*8.+time*1.79);
            float silver=pow(reflection,5.)*smoothstep(.13,.41,grain);
            float shadow=step(.24,facet);
            c=mix(ink,mid,.13+.38*shadow+.26*silver);
            c+=high*(1.63*rim+.27*crease+.74*band+.36*silver);
            a=fx.z*(1.-smoothstep(.9,1.,mask))*(.54+.33*shadow+.41*rim);
          }
          if(kind==27){
            float along=u*${chainPattern.count}.-age*${chainPattern.travel};
            float local=fract(along)-.5;
            float thick=mix(.37,.73,mod(floor(along),2.));
            float link=abs(length(vec2(local*1.95,y/thick))-.77);
            float bevel=1.-smoothstep(.061,.29+aa,link);
            float polished=pow(.5+.5*cos(y*5.+local*2.+time*3.7),3.);
            vec3 alloy=mix(mid,high,.18+.66*polished+.13*glimmer);
            c=alloy*(.58+.49*bevel)+vec3(1.,.92,.71)*polished*bevel*.71;
            a=fx.z*max(.08,bevel);
          }
          if(kind==26||kind==52){
            float rune=1.-smoothstep(.02,.19+aa,abs(fract(u*12.)-.5));
            c+=high*(.48*rune+.31*glimmer);
            float stroke=exp(-abs(x-.69)*14.)+.23*exp(-abs(y)*18.);
            c+=vec3(1.,.81,.69)*stroke*.61;
          }
          if(kind==20||kind==1||kind==45||kind==42){
            float blade=exp(-abs(z+.11)*7.);
            c+=high*blade*(.47+glimmer*.88);
            a*=.53+.47*smoothstep(.03,.31,grain)+.27*blade;
          }`

const paint=(lod,flown)=>`
      uniform vec3 ink,mid,high; uniform float style,time;
      varying vec4 fx;varying float nonce,halo;varying vec3 signature;
      float warp(vec2 p){
        vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
          mix(hash(i+vec2(.0,1.)),hash(i+1.),f.x),f.y);
      }
      void main(){
        float u=fx.x,y=fx.y,x=abs(y);
        float age=fx.w;
        int kind=int(signature.x+.2);
        float depth=signature.y;
        float a=fx.z*(1.-smoothstep(.65,1.,x));
        float aa=clamp(fwidth(y),.009,.61);
        float flow=u*7.4-time*2.1+nonce*13.;
        float glimmer=.5+.5*cos(flow*3.1+1.84*u);
        vec3 c=mid;
        if(halo>2.5){
          float grain=warp(vec2(flow*1.23,y*4.+nonce*5.));
          a*=smoothstep(.24,.76,grain)*(.29+.41*glimmer);
          c=mix(mid,high,.31+.34*grain);
        }else if(halo>1.5){
          float vapor=warp(vec2(flow*.71,y*2.7+nonce*13.));
          a*=exp(-4.83*x*x)*(.12+.14*vapor+.11*glimmer);
          c=mix(mid,high,.15*vapor)*1.3;
        }else if(halo>.5){
          c=high*(1.68+glimmer*.98);a*=.88;
        }else if(style==3.){
          // Toon overwrites the entire base coat. Halos still use the common passes.
          c=mix(mid,ink,smoothstep(.53,.53+aa,x));
          a=fx.z*(1.-smoothstep(.81,.81+aa,x));
        }else{
          float grain=warp(vec2(flow,y*4.3+nonce*71.));
          ${lod<2?'grain=.67*grain+.33*warp(vec2(flow*1.8-2.*age,y*15.+grain));':''}
          float z=y+.25*(grain-.5)+.086*sin(flow);
          float strands=.5+.5*sin(z*31.+4.67*grain-u*8.);
          float edge=1.-smoothstep(.021,.055+aa,abs(z-.58));
          float ripples=smoothstep(.72,.93,strands)*.083/(.083+aa);
          c=mix(ink,mid,smoothstep(-.86,.42,z+.25*grain));
          c*=.77+.39*glimmer+.29*grain;
          c+=high*(.59*edge+.27*ripples)*smoothstep(.17,.61,grain);
          float wash=warp(vec2(flow*.67,nonce*8.+y*4.));
          float fringe=1.-smoothstep(.52,.98,abs(z)+.39*(wash-.47));
          float stria=exp(-abs(.51-z-.26*wash)*14.);
          c+=high*(.32*stria+.077*wash)+mid*grain*.28;
          a*=.26+.51*fringe+.22*grain+.18*ripples;
${details}${flown.length?`
          // The heat that a stroke drives out to the tips.
          if(${flown.map(n=>`kind==${n}`).join('||')})c+=(mid*.2+high*.4)*signature.z;`:''}
          if(style==2.)c=mix(c,floor(6.*c+.5)/6.,.58);
        }
        if(style==1.)a*=.68;
        c*=.77+.39*depth;
        a=clamp(a*(.78+.37*depth),0.,1.);
        gl_FragColor=vec4(c,a);
      }`

export function strokeMaterial(uniforms,pathCode,lod,flown=[]){
  return fxMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,uniforms,
    vertexChunks:['sat'],fragmentChunks:['hash21_d'],
    vertex:pathCode+vertex(flown),
    fragment:paint(lod,flown)
  })
}
