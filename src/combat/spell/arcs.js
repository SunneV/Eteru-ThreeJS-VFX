import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {painter,painterChunks} from './matter.js'
import {dealt,layer,premultiplied,tableChunk} from './table.js'

// What runs around the heart. A recipe names the axis of a turn, its radius,
// where the piece starts and how much of the circle it covers.
const turns={
  // The wind has no heart: these cuts are all there is of it.
  wind:{count:10,metres:3.2,code:`
    float tilt=.08+.34*r.y;
    pole=normalize(way*cos(tilt)+(s*cos(6.2832*r.x)+u*sin(6.2832*r.x))*sin(tilt));
    radius=.74+.42*r.z;start=6.2832*(aOrder+.05*r.w)+uTime*(17.+5.*r.z);sweep=-(1.7+1.1*q.y);
    wide=.13+.17*q.z;glow=.45+.75*q.w;gone=.1*q.x;
    shift=way*(.35-1.1*r.z)*.6;`},
  // Tides: broad crescents that fall behind and catch up again.
  lunar:{count:6,metres:2.8,code:`
    float side=mod(floor(aOrder*6.),2.),tilt=.5+.7*r.y;
    float turn=uTime*1.7+side*3.1416+r.x*1.2;
    pole=normalize(way*cos(tilt)+(s*cos(turn)+u*sin(turn))*sin(tilt));
    radius=1.02+.44*r.z+.12*sin(uTime*2.4+r.w*6.28);
    start=6.2832*r.w+uTime*3.1+.5*sin(uTime*1.9+r.x*6.28);sweep=-(1.5+1.3*q.y);
    wide=.17+.24*q.z;glow=.5+.4*q.w;gone=.05;
    shift=vec3(0.);`},
  // The disc that feeds the hole: it winds inwards and never closes.
  eclipse:{count:30,metres:3.4,as:'thread',code:`
    float tilt=.95;
    pole=normalize(way*cos(tilt)+u*sin(tilt)+s*.25);
    float fall=fract(uTime*(.7+.5*q.x)+r.y);
    radius=mix(2.05,.66,fall*fall*(1.4-.4*fall));
    start=6.2832*r.w+uTime*4.+fall*fall*7.;sweep=-(.7+1.*q.y);
    wide=(.03+.1*q.z*q.z)*sin(3.1416*fall);glow=.15+.95*fall*fall;gone=0.;
    shift=vec3(0.);`}
}

export function createArcs(group,table,tones,skin,{compact=false,share=1,order=7}={}){
  const g=turns[skin]
  if(!g)return null
  const count=Math.max(3,Math.round(g.count*share*(compact?.5:1)))
  const material=fxMaterial({...premultiplied,uniforms:{...table.uniforms,...tones},fragmentChunks:painterChunks,
    vertex:tableChunk(table.slots)+`
      attribute float aOrder;
      varying vec2 p;
      varying float girth;
      varying vec4 roll;
      varying float run,life,heat,high;
      void main(){
        int k=int(aSlot);
        float row=uRow[k];
        if(row<0.||uTime>=cell(row,0.).z||uMood[k].x<=0.){nowhere();return;}
        vec4 when=cell(row,0.);
        vec4 r=dice(aSeed,when.w),q=dice(aSeed.zwyx,when.w+23.);
        float size=cell(row,1.).x*uMood[k].x;
        vec3 way=normalize(uWay[k].xyz),s,u;across(way,s,u);
        vec3 pole,shift;
        float radius,start,sweep,wide,glow,gone;
        ${g.code}
        if(wide<=0.||abs(sweep)<.01||gone>=1.||uWay[k].w>=2.){nowhere();return;}
        vec3 e1,e2;across(pole,e1,e2);
        float f=1.-position.y,a=start+sweep*f;
        vec3 arm=e1*cos(a)+e2*sin(a),run3=(e2*cos(a)-e1*sin(a))*sign(sweep);
        vec3 world=uHead[k].xyz+(arm*radius+shift)*size;
        vec3 face=normalize(cross(run3,normalize(cameraPosition-world))+vec3(0.,.00001,0.));
        // The bright side of a piece always lies on the outside of the turn.
        if(dot(face,arm)<0.)face=-face;
        ${skin==='lunar'?'wide*=pow(max(0.,sin(3.1416*min(1.,f*.98+.01))),.7);':''}
        world+=face*position.x*wide*size;
        // A strip that narrows is a row of trapezoids. Without the width in
        // the interpolation its lip comes out as a saw.
        girth=max(.0005,wide);
        p=vec2(position.x*girth,f);
        high=world.y;
        roll=q;
        run=f*abs(sweep)*radius*${(g.metres/2).toFixed(2)}+r.x*5.;
        // uWay.w above one: how far the whole of it is worn away.
        life=max(gone,uWay[k].w-1.);heat=glow*uMood[k].y;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragment:painter(g.as??skin)+`
      varying vec2 p;
      varying float girth;
      varying vec4 roll;
      varying float run,life,heat,high;
      void main(){
        // Cut off by the floor, not pressed flat on it.
        if(high<.015)discard;
        vec4 c=matter(vec2(p.x/girth,p.y),run,roll,life,heat);
        if(c.a<.004)discard;
        gl_FragColor=c;
      }`})
  return layer(group,'Spell arcs',dealt(new T.PlaneGeometry(2,1,1,(compact?8:13)*(skin==='eclipse'?1:2)).translate(0,.5,0),count,table.slots,13),material,order)
}
