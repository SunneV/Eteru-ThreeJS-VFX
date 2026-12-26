import {inwardDebris} from './fracture.js'

const dissolve=`
        float start=.80+.11*(1.-sat(p.y/6.))+.024*ra;
        float age=sat((cycle-start)/(.063+.057*rb));
        float angle0=ra*6.283185;
        float dissolve=sin(3.141593*age)*shine*(1.-smoothstep(.95,1.,cycle));
        p+=vec3(cos(angle0)*.71,.7+rb*1.76,sin(angle0)*.59)*age;
        p.xz+=.26*age*vec2(sin(angle0+age*6.),cos(angle0+age*6.));
        alpha=max(alpha,dissolve);
        extent+=vec2(.11,.35)*dissolve;
        angle=angle0+age*1.4;
`
export function debris(add,geometry,breaking,duration,raising=false,kind='none'){
  add(geometry,`attribute vec4 anchor;
    uniform float sparkScale;
    varying vec3 info;
    void main(){
      float sid=abs(anchor.w),ra=hash(vec2(sid,seed)),rb=hash(vec2(sid,seed+57.));
      vec3 p=anchor.xyz;
      float rad=length(p-site);
      float pin=step(anchor.w,0.);
      float alpha=.0,angle=.0;
      vec2 extent;
      if(pin>.5){
        float route=(p.y*.23+p.x*.051+ra*.08)*6.283185-clock*pulse.x;
        float glint=pow(.5+.5*cos(route+seed),9.);
        alpha=(.11+.98*glint)*smoothstep(.09+.69*sat(p.y/6.),.19+.69*sat(p.y/6.),build);
        alpha*=1.-${kind==='cleave'||kind==='implode'?'smoothstep(.365,.423,cycle)':'smoothstep(.05,.46,fracture)'};
        extent=vec2(.13+.44*glint)*(.53+.81*rb)*sparkScale;
        ${raising?dissolve:''}
      }else{
        ${kind==='implode'?inwardDebris:`
        float detach=${breaking?`(.079+.029*rad+ra*.111)*${duration.toFixed(5)}`:'ra*.21'};
        float age=hit-detach;
        float t=max(age,0.),theta=rb*6.283;
        vec3 direction=normalize(p-site+vec3(.001));
        vec3 vel=(vec3(sin(theta),cos(theta),ra*.5+.09)*(1.+3.*ra)+direction*.87)*force;
        ${breaking?'vel*=.63;vel.y+=.74;':'p=mix(site,p,.043);'}
        p+=vel*t*reach;
        p.xz+=.09*clamp(flow,vec2(-7.),vec2(7.))*t*t;
        p.y-=3.57*t*t;
        alpha=shine*(1.-smoothstep(.19,1.+rb,t))*step(0.,age)*smoothstep(0.,.11,p.y);
        angle=theta+t*5.;
        extent=vec2(.045+.112*ra,.17+.18*ra)*alpha*${breaking?'1.61':'1.'};
        `}
      }
      info=vec3(alpha,pin,rb);tile=uv;
      vec4 mv=modelViewMatrix*vec4(p,1.);
      mv.xy+=rot(angle)*(position.xy*extent)*length(modelViewMatrix[0].xyz);
      gl_Position=projectionMatrix*mv;
    }`,`varying vec3 info;
    void main(){
      if(info.x<.006)discard;
      vec2 p=tile*2.-1.;
      float d=length(p);
      vec3 color=mix(c*1.41,b,tile.y);
      float opacity=info.x;
      if(info.y>.5){
        float core=exp(-d*d*39.);
        float rays=exp(-min(abs(p.x),abs(p.y))*18.)*(1.-smoothstep(.07,.96,d));
        opacity*=core+.43*rays+.36*exp(-d*4.);
        color=c*(1.17+core)+b*.46;
      }else{
        float shape=max(abs(tile.x-.5)-tile.y*.52,tile.y-.93+.11*p.x);
        shape=max(shape,abs(p.x)*.51+tile.y*.36-.68);
        opacity*=1.-smoothstep(-.014,.02+min(.19,fwidth(shape)),shape);
        float edge=exp(-abs(shape)*52.);
        color=mix(a,b,.21+.52*smoothstep(-.018,.018,p.x)+.18*info.z)+c*(.23+edge);
        opacity*=.88;
      }
      gl_FragColor=vec4(color,opacity);
    }`,5)
}
