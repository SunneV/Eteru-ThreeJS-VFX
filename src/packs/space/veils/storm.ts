import * as T from 'three'
import {lanes} from '../light.js'
import {frame,skin} from './skin.js'
import {detail,partLook,partSpace,sheets} from './parts.js'

// Tempest Meridian: the charge crawls from the hit to both poles of the
// hull, jumps over to the meridians, and the arcs of both halves meet at the
// equator, where the net closes with a flash.
const poleSpace=`
  uniform vec3 pole;
  // A pole is charged as soon as the crawling bolt arrives.
  float chargeAt(int i,float end){return wakes[i].w-.03-.05*wakeArc(pole*end,wakes[i].xyz);}
`
const vertex=partSpace+poleSpace+`
  attribute vec4 lane;
  uniform float trunks,meridians,crook;
  float kink(float u,float k,float beat){
    float x=u*k,i=floor(x);
    return mix(hash(vec2(i+lane.x*7.1,beat)),hash(vec2(i+1.+lane.x*7.1,beat)),x-i)-.5;
  }
  vec3 along(float u,out float reached,out float power){
    float beat=floor(seconds*14.+lane.y*5.);
    vec3 a=normalize(cross(pole,vec3(.37,.21,.9))),b=cross(pole,a),n=site;
    float end=step(.5,lane.z)*2.-1.,arcs=sin(3.14159*min(u,1.));
    float side=(kink(u,6.,beat)+.55*kink(u,15.,beat+3.)+.3*kink(u,33.,beat+9.))*crook;
    reached=0.;power=0.;
    if(lane.x<trunks){
      int slot=int(mod(lane.x,3.));
      end=mod(floor(lane.x/3.),2.)*2.-1.;
      vec3 from=wakes[slot].xyz,to=pole*end;
      vec3 mid=normalize(mix(from,to,u)+cross(from,to)*(lane.w-.5)*.9*arcs+vec3(.0001));
      n=normalize(mid+normalize(cross(to-from,mid)+vec3(.0001))*side*.5*arcs);
      float s=wakes[slot].w,due=.03+.05*wakeArc(to,from);
      float live=step(0.,s)*wakeForce[slot];
      reached=step(u,s/due);
      power=live*(1.6*exp(-3.6*max(0.,s-due))+.35*(1.-smoothstep(.5,1.1,s-linger)));
    }else{
      float i=lane.x-trunks,offshoot=step(meridians,i);
      float longitude=(mod(i,meridians*.5)+.5*lane.w)/(meridians*.5)*TAU,polar=u*1.64;
      if(offshoot>.5){longitude+=u*(lane.w-.5)*1.7;polar=.35+lane.y*1.05+u*.33;}
      longitude+=side*.42/max(.35,sin(polar));
      n=pole*end*cos(polar)+(a*cos(longitude)+b*sin(longitude))*sin(polar);
      for(int k=0;k<6;k++){
        float s=wakes[k].w,q=chargeAt(k,end),live=step(0.,s)*step(0.,q)*wakeForce[k];
        float far=wakeArc(n,wakes[k].xyz)*.3183;
        float ebb=mix(1.-smoothstep(0.,.42,s-.52-linger-.38*(1.-far)-.12*lane.w),1.,ruptured);
        reached=max(reached,live*step(polar,q*9.5));
        power=max(power,live*ebb*(.62+1.3*exp(-8.*max(0.,q-polar/9.5))));
      }
      power*=mix(1.,.6,offshoot);
      float held=max(rouse,bare)*raised(n);
      reached=max(reached,step(.01,held));
      power=max(power*raised(n),held*.8);
    }
    // Arcs die and strike again on every beat.
    power*=.45+.75*step(.3,hash(vec2(lane.x,beat)));
    return n;
  }
  void main(){
    float reached,power,skip,skip2;
    vec3 n=along(position.y,reached,power),prev=along(position.y-.012,skip,skip2);
    float away=loose(n,lane.y);
    vec3 p=n*(1.012+.03*lane.w*sin(3.14159*position.y))+thrown(n,away,lane.y)*.6;
    place(p,n);
    vec2 d=(modelViewMatrix*vec4((n-prev)*radii,0.)).xy;
    float trunk=1.-step(trunks,lane.x);
    float width=length(radii)*length(modelViewMatrix[1].xyz)*(.013+.014*trunk+.006*lane.y);
    vec4 eye=vec4(vEye,1.);
    eye.xy+=normalize(vec2(-d.y,d.x)+vec2(.00001))*position.x*width;
    gl_Position=projectionMatrix*eye;
    float tail=trunk>.5?1.:lane.x-trunks>=meridians?1.-position.y:1.;
    sheet=vec4(position.xy,lane.yw);
    state=vec4(reached*power*tail*(1.-smoothstep(0.,.55,away)),trunk,dot(normalMatrix*(n/radii),vEye)<0.?1.:.5,0.);
  }
`
const pixel=partLook+`
  void main(){
    float x=abs(sheet.x);
    float core=exp(-150.*x*x),halo=exp(-9.*x*x)*(1.-x);
    float f=(core*1.5+halo*.42)*state.x;
    gl_FragColor=vec4(mix(hue,pearl,sat(core*1.2)),min(1.6,f)*state.z*strength);
  }
`
const body=`
    float rise=abs(dot(dir,pole)),end=step(0.,dot(dir,pole))*2.-1.;
    float cap=0.,belt=0.;
    for(int i=0;i<6;i++){
      float q=wakes[i].w-.03-.05*wakeArc(pole*end,wakes[i].xyz),live=step(0.,wakes[i].w)*step(0.,q)*wakeForce[i];
      cap+=live*exp(-2.4*q);
      float met=q-.165;
      belt+=live*step(0.,met)*exp(-5.*met);
    }
    float held=max(rouse,bare);
    float sheetLight=n2(dir.xy*5.+floor(seconds*14.)*1.7);
    float lit=awake(wake.x);
    f=lit*(.014+.24*rim+.045*smoothstep(.55,.95,sheetLight))+(cap+.5*held)*(exp(-150.*(1.-rise))*1.1+.25*exp(-24.*(1.-rise)));
    f+=belt*(exp(-900.*rise*rise)*1.1+.22*exp(-60.*rise*rise));
    color=mix(ink,hue,.75);
    white=sat(cap*exp(-200.*(1.-rise))+belt*exp(-900.*rise*rise)*.8);
`
export function storm(fx,rng){
  const level=detail(fx),pole=new T.Vector3((rng()-.5)*1.3,1,(rng()-.5)*1.1).normalize()
  const trunks=[12,6,6][level],meridians=2*Math.round([13,9,6][level]*(.75+.5*rng())),offshoots=[34,16,0][level]
  frame(fx.uniforms,{pole,trunks,meridians,crook:.62+.5*rng()})
  const count=trunks+meridians+offshoots,geometry=sheets(1,[46,30,18][level],{lane:Array.from({length:count},()=>[0,0,0,0])})
  geometry.setAttribute('lane',lanes(count,fx.seed+91))
  const { array }=geometry.attributes.lane
  for(let i=trunks;i<trunks+meridians;i++)array[4*i+2]=i-trunks<meridians/2?.2:.8
  const net=fx.add('Crawling arcs',geometry,vertex,pixel,10)
  skin(fx,'Charged shell',{head:poleSpace.split('\n').slice(0,2).join('\n')+'\n',body})
  return [net]
}
