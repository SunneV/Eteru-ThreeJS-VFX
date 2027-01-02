import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {painter,painterChunks} from './matter.js'
import {dealt,layer,premultiplied,tableChunk} from './table.js'

// The moment the hand lets go. Most of it goes the way of the shot and is
// gone in two frames; a part is thrown back and to the sides, so the caster
// feels it too.
const bursts={
  fire:{count:26,cone:.42,wide:[.05,.09],last:.3},
  ice:{count:22,cone:.55,wide:[.05,.07],last:.38},
  wind:{count:16,cone:.7,wide:[.07,.12],last:.34},
  light:{count:24,cone:.3,wide:[.016,.012],last:.3,as:'thread'},
  lunar:{count:12,cone:.75,wide:[.1,.12],last:.55},
  eclipse:{count:22,cone:.5,wide:[.06,.08],last:.36}
}

export function createLaunch(group,table,tones,skin,{compact=false,reach=1,share=1,cone=bursts[skin].cone,name='Spell launch',order=7}={}){
  const g=bursts[skin],count=Math.max(4,Math.round(g.count*share*(compact?.5:1)))
  const material=fxMaterial({...premultiplied,uniforms:{...table.uniforms,...tones},fragmentChunks:painterChunks,
    vertex:tableChunk(table.slots)+`
      attribute float aOrder;
      varying vec2 p;
      varying float girth;
      varying vec4 roll;
      varying float run,life,heat;
      void main(){
        int k=int(aSlot);
        float row=uRow[k];
        if(row<0.){nowhere();return;}
        vec4 when=cell(row,0.);
        vec4 r=dice(aSeed,when.w+5.),q=dice(aSeed.zwyx,when.w+41.);
        float back=step(.7,aOrder),t=uTime-when.x-.02*q.x-.03*back,last=${g.last.toFixed(3)}*(.6+.4*q.y);
        life=t/last;
        if(t<=0.||life>=1.){nowhere();return;}
        vec3 f=cell(row,2.).xyz,s,u;across(f,s,u);
        float a=${skin==='light'?'6.2832*floor(r.x*12.)/12.':'6.2832*r.x'},size=cell(row,1.).y*${reach.toFixed(3)};
        vec3 out3=s*cos(a)+u*sin(a);
        vec3 dir=normalize(mix(f+out3*${cone.toFixed(2)}*(.15+r.y),out3-f*(.25+.7*r.y),back));
        float tall=size*mix(1.+2.3*r.z*r.z,.55+.8*r.z,back);
        float far=tall*burst(t,26.),near=min(far*.96,tall*.9*life*life);
        vec3 root=flown(row,when,when.x).xyz+out3*size*.07;
        ${skin==='wind'||skin==='lunar'?`
        // These two do not know a straight line.
        float y=mix(far,near,1.-position.y),bend=(${skin==='wind'?'2.6':'1.5'}*y/tall-1.*t)*mix(.45,1.2,back);
        dir=normalize(dir*cos(bend)+normalize(cross(f,out3))*sin(bend)*(.7-.35*back));
        vec3 world=root+dir*y;`:'vec3 world=root+dir*mix(far,near,1.-position.y);'}
        world.y-=${skin==='ice'?'4.*t*t*back':'0.'};
        vec3 face=normalize(cross(dir,normalize(cameraPosition-world))+vec3(0.,.00001,0.));
        world+=face*position.x*${skin==='lunar'?'pow(max(0.,sin(3.1416*min(1.,position.y*.98+.01))),.7)*':''}size*(${g.wide[0].toFixed(4)}+${g.wide[1].toFixed(4)}*q.z)*(1.-.4*life);
        world.y=max(.03,world.y);
        // The hot end leads.
        girth=${skin==='lunar'?'max(.02,pow(max(0.,sin(3.1416*min(1.,position.y*.98+.01))),.7))':'1.'};
        p=vec2(position.x*girth,1.-position.y);
        roll=q;run=(1.-position.y)*tall*.8/max(.3,size)-t*3.;
        heat=1.15*exp(-t*9.);life*=.8;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragment:painter(g.as??skin)+`
      varying vec2 p;
      varying float girth;
      varying vec4 roll;
      varying float run,life,heat;
      void main(){
        vec4 c=matter(vec2(p.x/girth,p.y),run,roll,life,heat);
        if(c.a<.004)discard;
        gl_FragColor=c;
      }`})
  return layer(group,name,dealt(new T.PlaneGeometry(2,1,1,6).translate(0,.5,0),count,table.slots,19),material,order)
}
