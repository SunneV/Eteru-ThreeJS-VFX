import {tidePass} from './flowShader.js'

const waves=`      float breakage=.12,mask=1.,depth=.74;
      if(kind==0.){
        flow=polar(a+2.22*f-spin)*(.16+f*3.23);
        depth=smoothstep(.045,.76,f);
        breakage=.19+.36*crest(a,f)+.29*smoothstep(.71,.99,f);
        mask=1.-smoothstep(.903,1.,f);
      }else if(kind==1.){
        flow=polar(a+f*6.-spin*2.)*(.92+1.35*f);
        breakage=.28+.38*pow(f,3.)+.38*pow(1.-f,3.);
        mask=1.-smoothstep(.82,1.,f);
      }else if(kind==2.){
        flow=vec2(3.21*x,5.1*f-phase*20.);
        breakage=.27+.57*f;mask=1.-smoothstep(.77,1.,f);
      }else if(kind==3.){
        flow=vec2(local.x*1.3,local.y*.97);breakage=.23+.37*f;
      }else if(kind==4.){
        flow=vec2(11.*x,2.*f-phase*4.);
        breakage=.26+.57*pow(f,4.);mask=1.-smoothstep(.95,1.,f);
      }else if(kind==5.){
        flow=vec2(x*6.+.47*sin(spin),3.*f+.64*cos(spin)-.31*plungeAt(x));
        breakage=.1+.63*pow(f,3.)+.18*sin(14.*x+spin)+.19*plungeAt(x)*f;
        depth=.54+.41*sin(2.94*f);
        mask=smoothstep(0.,.11,x)*(1.-smoothstep(.88,1.,x));
      }else if(kind==6.){
        flow=vec2(7.*x-phase*8.,f);breakage=.16+.72*f*f;
        mask=sin(x*3.14159);
      }else{
        flow=vec2(x*8.+.15*sin(8.*x+spin),3.*f);breakage=.17+.45*f*f;
        mask=smoothstep(.0,.13,x)*(1.-smoothstep(.86,1.,x));
      }
      vec2 shift=vec2(noise2(flow*3.1),noise2(flow*2.8+3.1));
      vec2 q=flow+.24*shift+.08*vec2(sin(5.4*flow.y+spin),cos(5.9*flow.x-spin));
      float waves=noise2(q*6.)+.49*noise2(q*14.)+.25*noise2(q*29.);
      if(kind==7.){
        float stage=fract(phase*4.);
        vec2 speed=vec2(0.,2.3);
        vec2 a1=q-speed*stage,b1=a1+speed;
        float fall=mix(noise2(a1*5.)+.52*noise2(a1*14.),noise2(b1*5.)+.52*noise2(b1*14.),smoothstep(.0,1.,stage));
        waves=.48*waves+.67*fall;
      }
      if(lod<2.)waves+=.13*noise2(q*68.)+.067*noise2(q*115.);
      vec2 g=vec2(dFdx(waves),dFdy(waves));
      n=normalize(n+vec3(g*.89*chaos,0.));`

// A transparent surface still writes depth. Both discard tests keep empty
// water and the openings in the foam from occluding later draws.
export const waterSurface=tidePass(`
    attribute float layer;
    varying vec3 local,view,curveNormal;
    varying vec2 coord;
    void main(){
      coord=uv;
      local=surface(uv.x,uv.y,layer);
      // Exact tangent samples remove faceting without a denser triangle grid.
      curveNormal=vec3(0.);
      if(lod<2.&&kind!=3.){
        vec3 dx=surface(uv.x+.001,uv.y,layer)-local;
        vec3 dy=surface(uv.x,uv.y+.001,layer)-local;
        curveNormal=normalMatrix*normalize(cross(dx,dy)+vec3(1.e-12));
      }
      vec4 mv=modelViewMatrix*vec4(local,1.);
      view=mv.xyz;
      gl_Position=projectionMatrix*mv;
    }
  `,`
    varying vec3 local,view,curveNormal;
    varying vec2 coord;
    void main(){
      if(local.y<.02)discard;
      float x=coord.x,f=coord.y,a=x*TAU;
      vec3 n=normalize(cross(dFdx(view),dFdy(view))+vec3(.0000001));
      vec3 v=normalize(-view);
      if(lod<2.&&kind!=3.){
        vec3 curved=dot(curveNormal,v)<0.?-curveNormal:curveNormal;
        n=normalize(mix(n,curved,.85)+vec3(1.e-6));
      }
      vec2 flow;
${waves}
      vec3 L=normalize(vec3(-.44,.68,.59));
      float fres=pow(1.-sat(dot(n,v)),2.6);
      float hot=pow(sat(dot(normalize(v+L),n)),59.);
      float env=sat(reflect(-v,n).y*.54+.5);
      float foam=smoothstep(1.34,1.84,waves+breakage);
      if(lod<2.&&look<2.){
        vec2 pores=q*15.3+shift;
        float cell=hash(floor(pores));
        vec2 delta=fract(pores)-.5+.18*vec2(cell-.5,fract(cell*17.3)-.5);
        float sdf=length(delta)-(.13+.21*cell);
        float aa=clamp(fwidth(sdf),.032,.47);
        float pore=smoothstep(-aa,aa,sdf);
        float shell=1.-smoothstep(.019,.046+aa,abs(sdf));
        foam*=mix(.32+.51*pore+.51*shell,1.,smoothstep(.21,.45,aa));
      }
      float lace=abs(waves-1.01-.18*sin(7.*q.x));
      float cells=(1.-smoothstep(.015,.084,lace))*sat(breakage*1.14);
      float brightness=depth*(.09+.42*waves+.24*env+.35*fres);
      vec3 water=mix(deep,sea,sat(brightness*.75))*(.4+depth*.75);
      if(look<2.){
        vec3 reflected=reflect(-v,n);
        vec3 ray=refract(-v,n,.7502);
        float horizon=smoothstep(-.13,.19,reflected.y+.038*sin(12.*reflected.x));
        vec3 sky=mix(deep*.24,vec3(.39,.66,.82),horizon);
        float path=(.23+.72*(1.-depth))/max(.48,-dot(n,ray));
        vec3 caustic=exp(-vec3(2.45,.97,.79)*path);
        vec2 focus=q*7.9+ray.xy*2.7;
        float glint=exp(-8.*abs(sin(focus.x)+cos(focus.y)));
        water=mix(water*(.53+.48*caustic)+caustic*white*glint*.14,sky*depth,.1+.7*fres);
      }
      water+=white*(hot*1.83+fres*.22+cells*.19)*depth;
      water=mix(water,white*(.64+.35*env+hot),sat(foam*depth));
      if(kind==4.){
        float holes=waves+.31*breakage-.48*phase*f;
        mask*=smoothstep(.33,.56,holes);
        water+=white*(1.-smoothstep(.018,.1,abs(holes-.51)))*.28;
      }
      if(kind==5.)mask*=1.-smoothstep(.959,1.,f+.068*(waves-.93));
      if(look==1.)water*=.71;
      if(look==2.)water+=sea*.29*step(.28,foam)+white*cells*.51;
      if(look==3.)water=mix(mix(deep,sea,step(.49,brightness)),white,step(.56,foam+cells));
      float alpha=sat(mask*(.68+foam*.47+fres*.26+env*.18))*life;
      if(kind==0.)alpha=mix(.99*life,alpha,smoothstep(.14,.81,f));
      if(alpha<.012)discard;
      gl_FragColor=vec4(water,alpha); FINAL
    }
  `)
