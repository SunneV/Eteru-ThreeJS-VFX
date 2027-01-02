import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {painter,painterChunks} from './matter.js'
import {dealt,layer,premultiplied,tableChunk} from './table.js'

// Ribbons that lie on the path that was really flown. What differs between
// the elements is how they are woven around it: ring is the distance from the
// middle in body sizes, turn the angle around it.
const weaves={
  // Tongues wander over the ball and close behind it.
  fire:{count:20,span:[.075,.15],lag:.02,width:[.34,.5],code:`
    ring=(.12+.5*r.y)*(1.-.35*f)+.3*f*sin(tau*13.+r.z*6.28);
    turn=6.2832*r.x+1.1*sin(tau*7.+q.x*6.28);`},
  // Straight and dead still: the air froze where the ice went through.
  ice:{count:12,span:[.06,.13],lag:.03,width:[.13,.2],code:`
    ring=(.1+.62*r.y)*(1.-.15*f);
    turn=6.2832*r.x;`},
  // A drill with nothing inside. It opens and slows down behind.
  wind:{count:9,span:[.12,.09],lag:.05,width:[.2,.2],code:`
    ring=.8+.22*r.y+(1.5*age2+.2*f)*(.5+r.z);
    turn=6.2832*r.x-tau*19.;`},
  // Lances at even angles, all of one length in their rank.
  light:{count:9,span:[.2,.02],lag:0,width:[.055,0],as:'thread',code:`
    // One needle in the middle and two crowns of four around it.
    float n=floor(aOrder*9.),inner=step(4.5,n),mid=1.-step(.5,n);
    ring=(1.-mid)*mix(.95,.48,inner);
    turn=1.5708*(n-1.)+inner*.7854+uTime*.95;
    span*=mid>.5?1.7:mix(.62,1.05,inner);wideness=mid>.5?3.2:1.3;`},
  // Wide silk with the pull of a tide: in, out, never in a hurry.
  lunar:{count:9,span:[.15,.22],lag:.05,width:[.5,.6],code:`
    ring=.42+.3*r.y+.34*f*sin(tau*4.6+r.z*6.28);
    turn=6.2832*r.x+tau*3.4;`},
  // Black rags that open like a burnt cloth.
  eclipse:{count:15,span:[.07,.15],lag:.03,width:[.34,.5],solid:.3,code:`
    ring=(.3+.4*r.y)+f*(.25+.5*r.z);
    turn=6.2832*r.x+.7*sin(tau*9.+q.y*6.28)-tau*3.;`}
}

export function createStrands(group,table,tones,skin,{compact=false,share=1,fat=1,far=1,order=5}={}){
  const w=weaves[skin],ribbon=new T.PlaneGeometry(2,1,1,(compact?9:15)*(skin==='wind'?2:1)).translate(0,.5,0)
  const count=Math.max(3,Math.round(w.count*share*(compact?.45:1)))
  // The dark has to stand in front of the mist, so it is solid.
  const material=fxMaterial({...premultiplied,depthWrite:!!w.solid,uniforms:{...table.uniforms,...tones},fragmentChunks:painterChunks,
    vertex:tableChunk(table.slots)+`
      attribute float aOrder;
      varying vec2 p;
      varying vec4 roll;
      varying float run,life,heat;
      void main(){
        int k=int(aSlot);
        float row=uRow[k];
        if(row<0.){nowhere();return;}
        vec4 when=cell(row,0.),body=cell(row,1.),mood=uMood[k];
        if(uTime<=when.x){nowhere();return;}
        vec4 r=dice(aSeed,when.w),q=dice(aSeed.zwxy,when.w+17.);
        r.x=fract(aOrder+.11*r.x);
        float f=1.-position.y,size=body.x*mood.x;
        float span=(${w.span[0].toFixed(4)}+${w.span[1].toFixed(4)}*r.z)*${far.toFixed(2)},lag=r.w*r.w*${w.lag.toFixed(3)};
        float ring,turn,wideness=1.;
        if(uTime-lag<=when.x+.004){nowhere();return;}
        // A young ribbon is short and whole, not a long one with its end cut.
        float whole=min(span,uTime-lag-when.x);
        float tau=min(uTime-lag-f*whole,when.z);
        float age2=max(0.,uTime-tau);
        // Whatever is left at the end is eaten where it was caught up.
        life=clamp((uTime-when.z)/(span*.9),0.,1.);
        if(life>=1.){nowhere();return;}
        vec4 at=flown(row,when,tau);
        vec3 way=flown(row,when,tau+.006).xyz-flown(row,when,tau-.006).xyz;
        way=dot(way,way)>1e-9?normalize(way):cell(row,2.).xyz;
        vec3 s,u;across(way,s,u);
        ${w.code}
        // The root lies on the brow of the body, not behind it.
        float brow=1.-smoothstep(0.,.22,f);
        ring*=1.-.45*brow*brow;
        vec3 world=at.xyz+(s*cos(turn)+u*sin(turn))*ring*size+way*size*.5*brow*(1.-.4*ring);
        vec3 face=normalize(cross(way,normalize(cameraPosition-world)));
        // Silk narrows to its end, where a flame is torn by its own noise.
        ${skin==='lunar'?'wideness*=.25+.75*pow(max(0.,1.-f),.6);':''}
        float wide=size*(${w.width[0].toFixed(4)}+${w.width[1].toFixed(4)}*r.y)*${fat.toFixed(2)}*wideness;
        world+=face*position.x*max(wide,.0013*distance(cameraPosition,world)*step(.001,wide));
        world.y=max(.02,world.y);
        p=vec2(position.x*(r.z>.5?1.:-1.),f);
        roll=r;
        run=at.w*.9/max(.3,size)-uTime*2.;
        heat=(1.-.85*smoothstep(0.,.55,f))*mood.y;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragment:painter(w.as??skin)+`
      varying vec2 p;
      varying vec4 roll;
      varying float run,life,heat;
      void main(){
        vec4 c=matter(p,run,roll,life,heat);
        if(c.a<${(w.solid??.004).toFixed(3)})discard;
        gl_FragColor=c;
      }`})
  return layer(group,'Spell strands',dealt(ribbon,count,table.slots,3),material,order)
}
