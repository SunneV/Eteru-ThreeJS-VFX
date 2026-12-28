import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {painter,painterChunks} from './matter.js'
import {dealt,layer,premultiplied,tableChunk} from './table.js'

// Pieces that come off the body and live on their own. Every recipe gets the
// place and the moment where the piece was born and answers with where it is
// now, how it lies, how long and how wide it is.
const falls={
  // Burning rags: left behind, turned upwards by their own heat, then smoke.
  fire:{count:40,period:.62,code:`
    at=born+way*speed*.05*burst(age,7.)+out3*size*(.35+.8*q.y)*burst(age,5.);
    at.y+=size*(.5*age+1.9*age*age)+.05*sin(age*17.+q.z*6.28);
    axis=normalize(mix(-way,vec3(0.,1.,0.)+out3*.35,smoothstep(.0,.7,life)));
    tall=size*(1.1+1.7*q.x*q.x)*(1.-.4*life);wide=size*(.12+.2*q.y)*(.8+.8*life);
    glow=.8*(1.-life)*(1.-life);`},
  // Frost needles: out in one jerk, hang still, then drop all at once.
  ice:{count:46,period:.95,code:`
    float grow=burst(age,38.),drop=max(0.,age-.3-.2*q.z);
    axis=normalize(out3+way*(q.x*1.3-.9)+vec3(0.,.2,0.));
    at=born+out3*size*(.25+.55*r.y)-vec3(0.,4.9*drop*drop,0.);
    tall=size*(.45+1.05*q.x*q.x)*grow;wide=size*(.05+.075*q.y);
    glow=.95*exp(-age*7.)+.25;life=max(life*life,step(at.y,.03));`},
  // Loose streaks that run on around the middle and let go of it.
  wind:{count:9,period:.5,code:`
    float a=6.2832*r.x-birth*30.-age*(17.-9.*life),far=size*(.8+.5*r.y+1.5*age*(.5+q.x));
    vec3 o=s*cos(a)+u*sin(a);
    at=born+o*far+way*speed*.1*burst(age,4.);
    axis=normalize(cross(way,o)+way*.35);
    tall=size*(.9+1.*q.x);wide=size*(.05+.12*q.y);
    glow=.5*(1.-life);`},
  // Leaves of filigree that stay where they were set and fold up in order.
  light:{count:14,period:.5,paint:'thread',code:`
    float a=6.2832*floor(r.x*6.)/6.;
    vec3 o=s*cos(a)+u*sin(a);
    at=born+o*size*(.55+.5*step(.5,q.x))*(1.+.35*burst(age,6.));
    axis=-way;tall=size*(1.9-1.5*life);wide=size*.045;
    glow=.8*(1.-life);`},
  // The phases of the moon, hung up along the way like lamps.
  lunar:{count:9,period:.85,code:`
    float a=1.57+.5*(q.x-.5);
    axis=normalize(u*sin(a)+s*cos(a)+way*.25*sin(age*2.+q.y*6.28));
    at=born-axis*size*(.8+.3*q.z)+vec3(0.,.22*age+.1*sin(age*3.),0.);
    tall=size*(1.6+.6*q.z);wide=size*(.18+.4*life+.14*q.y);
    glow=.65*(1.-life);`},
  // Nothing is lost: what lies beside the way is torn loose and swallowed.
  eclipse:{count:44,period:.42,paint:'thread',code:`
    float in1=life*life*(.35+.65*life);
    vec3 far=born+out3*size*(1.7+2.1*q.x)+way*speed*period*.55*q.y;
    far.y=max(.05,far.y);
    vec3 heart=uHead[k].xyz;
    at=mix(far,heart,in1);
    axis=normalize(far-heart+vec3(.0001));
    tall=size*(.5+2.3*life)*(1.-in1*.6);wide=size*(.02+.05*q.y*q.y);
    glow=.1+.9*life*life;life=max(0.,.55-life*2.);`}
}

export function createRags(group,table,tones,skin,{compact=false,share=1,big=1,order=4,as=skin,name='Spell rags'}={}){
  // Matter and motion are apart: a dying star of ice still pulls its ice in.
  const fall=falls[as],moon=as==='lunar',piece=new T.PlaneGeometry(2,1,1,moon?9:3).translate(0,.5,0)
  const count=Math.max(3,Math.round(fall.count*share*(compact?.42:1)))
  const material=fxMaterial({...premultiplied,uniforms:{...table.uniforms,...tones},fragmentChunks:painterChunks,
    vertex:tableChunk(table.slots)+`
      attribute float aOrder;
      varying vec2 p;
      varying float girth;
      varying vec4 roll;
      varying float run,gone,heat;
      void main(){
        int k=int(aSlot);
        float row=uRow[k];
        if(row<0.){nowhere();return;}
        vec4 when=cell(row,0.),body=cell(row,1.);
        const float period=${fall.period.toFixed(3)};
        // Each piece is born again and again while the body flies, and at the
        // hit nothing new comes, but what is in the air stays in the air.
        float turn=floor((uTime-when.x)/period-aOrder);
        float birth=when.x+(turn+aOrder)*period;
        vec4 r=dice(aSeed,when.w+turn*2.3),q=dice(aSeed.wzyx,when.w+31.+turn*1.7);
        float age=uTime-birth,span=period*(.6+.4*r.w),life=age/span;
        if(turn<0.||birth>=when.y||life>=1.){nowhere();return;}
        float size=body.x*uMood[k].x,speed=body.w;
        vec3 born=flown(row,when,birth).xyz,way=flown(row,when,birth+.006).xyz-flown(row,when,birth-.006).xyz;
        way=dot(way,way)>1e-9?normalize(way):cell(row,2.).xyz;
        vec3 s,u;across(way,s,u);
        float a0=6.2832*r.x;
        vec3 out3=s*cos(a0)+u*sin(a0);
        born+=out3*size*.45*r.y;
        vec3 at,axis;
        float tall,wide,glow;
        ${fall.code}
        tall*=${big.toFixed(2)};wide*=${big.toFixed(2)};
        vec3 world=at+axis*tall*position.y;
        ${moon?`// A sickle: bent back at the horns and thin where they end.
        float belly=max(0.,sin(3.1416*(position.y*.98+.01)));
        world+=way*tall*.34*(belly-.6);wide*=pow(belly,.75);`:''}
        vec3 face=normalize(cross(axis,normalize(cameraPosition-world))+vec3(0.,.00001,0.));
        world+=face*position.x*max(wide,.0013*distance(cameraPosition,world)*step(.001,wide));
        girth=max(.0005,wide);
        p=vec2(position.x*girth,position.y);
        roll=q;
        run=position.y*tall/max(.2,size)*1.6+r.z*9.-age*2.5;
        gone=life;heat=glow*uMood[k].y;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragment:painter(skin===as?fall.paint??skin:skin)+`
      varying vec2 p;
      varying float girth;
      varying vec4 roll;
      varying float run,gone,heat;
      void main(){
        // A splinter has two points.
        float y=${skin==='ice'&&as===skin?'p.y<.3?1.-p.y/.3:(p.y-.3)/.7':'p.y'};
        vec4 c=matter(vec2(p.x/girth,y),run,roll,gone,heat);
        if(c.a<.004)discard;
        gl_FragColor=c;
      }`})
  return layer(group,name,dealt(piece,count,table.slots,5),material,order)
}
