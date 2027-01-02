import * as T from 'three'
import {fxMaterial} from '../../../core/material.js'
import {stream} from '../../plan.js'
import {toEyeGLSL} from '../film.js'
import {frontGLSL,hallGLSL,heatGLSL} from '../glsl.js'
import {moveGLSL,moves} from './moves.js'
import {seatsOf} from './seats.js'
import {shapeOf} from './shapes.js'
import {skins} from './skins.js'

// One body, repeated and seated by a seeded layout, moved by one of the ways
// to answer a blow and covered with one matter: a whole barrier in one draw.
export function createPieces(root,uniforms,{body,seats,move,skin,size=1,quiet=1},{seed,compact}){
  const rng=stream(seed,341),shape=shapeOf(body),{seat,pose,size:own,dice,count}=seatsOf(seats,rng,compact?.5:1)
  const geometry=new T.InstancedBufferGeometry()
  geometry.index=shape.index
  for(const key of ['position','normal','trim'])geometry.setAttribute(key,shape.attributes[key])
  if(size!==1)for(let i=0;i<own.length;i++)own[i]*=size
  for(const [key,data,n] of [['seat',seat,4],['pose',pose,4],['size',own,3],['dice',dice,4]] as const)geometry.setAttribute(key,new T.InstancedBufferAttribute(data,n))
  geometry.instanceCount=count
  const pointed=['thorn','briar','ray','crystal','pike'].includes(body)
  const mesh=new T.Mesh(geometry,fxMaterial({
    uniforms,transparent:true,depthWrite:true,side:T.DoubleSide,forceSinglePass:true,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    fragmentChunks:['hash21_a','noise2d','fbm3'],
    vertex:`
      attribute vec4 trim,seat,pose,dice;
      attribute vec3 size;
      uniform float clock,rise;
      varying vec3 face,spot,eye,cut,glow;
      varying vec4 roll;
      varying float side,near1;
      varying vec2 skin;
      ${frontGLSL}
      ${toEyeGLSL}
      ${moveGLSL}
      mat3 posed(vec4 q){
        vec3 a=q.xyz*2.,b=q.xyz*a,c=q.xyy*a.yzz.xyz,w=q.w*a;
        c=vec3(q.x*a.y,q.x*a.z,q.y*a.z);
        return mat3(1.-b.y-b.z,c.x+w.z,c.y-w.y,c.x-w.z,1.-b.x-b.z,c.z+w.x,c.y+w.y,c.z-w.x,1.-b.x-b.y);
      }
      void main(){
        float a1=seat.w*clock;
        mat3 around=spin3(vec3(0.,0.,1.),a1),arm=around*posed(pose);
        vec3 home=around*seat.xyz,grow=size,wave=waves(vec3(home.xy,0.));
        vec2 v=home.xy-strikes[0].xy;
        v-=blows[0].xy*clamp(dot(v,blows[0].xy),-blows[0].w,blows[0].w);
        float dist=max(0.,length(v)-blunt*.5),late=max(0.,strikes[0].w-arrival(min(1.1,dist/span))),here=wave.x,kick=wave.y;
        float on=strikes[0].w<0.||strikes[0].w<arrival(min(1.1,dist/span))?0.:1.;
        vec2 away=v/max(length(v),.001);
        vec3 n=arm[2];
        // It is set up piece by piece and laid down the same way.
        float up2=clamp(rise*1.7-.7*dice.w,0.,1.);
        grow*=.35+.65*up2;home.z+=.35*(1.-up2);
        ${moves[move]}
        spot=home+arm*(position*grow);
        face=arm*(normal/max(abs(grow),vec3(.001))*sign(grow));
        cut=vec3(trim.xy,trim.z*min(abs(grow.x),abs(grow.y)));side=trim.w;
        skin=trim.xy*grow.xy+position.z*grow.z*vec2(.8,1.)*step(1.5,trim.w)+dice.xy*17.;
        if(${pointed||body==='bone'||body==='rib'?'true':'false'})skin=vec2(trim.y*.35,trim.x*grow.y)+dice.xy*17.;
        glow=vec3(wave.x,late,dist);near1=on;roll=dice;
        eye=eyeOf(spot);
        gl_Position=up2>.01?projectionMatrix*modelViewMatrix*vec4(spot,1.):vec4(2.,2.,2.,1.);
      }`,
    fragment:`
      uniform vec3 deep,body,pale;
      uniform float clock,gain,seed;
      varying vec3 face,spot,eye,cut,glow;
      varying vec4 roll;
      varying float side,near1;
      varying vec2 skin;
      ${frontGLSL}
      ${hallGLSL}
      ${heatGLSL}
      void main(){
        vec3 n=normalize(face),e=normalize(eye);
        if(dot(n,e)<0.)n=-n;
        vec3 wave=waves(vec3(spot.xy,0.));
        float on1=near1,late1=glow.y,dist1=glow.z,tip1=${pointed?'1.':'0.'};
        float lit=mix(wave.x,glow.x,.45),heat=lit*lit*(.75+.6*roll.z);
        // What is far from the blow stays in the dark, and so do the joints.
        float bright=.26+1.05*exp(-dist1*2.1)*(.25+.75*exp(-late1*4.));
        float mirror=hall(reflect(-e,n))*(.45+.6*bright),key=(.05+.95*sq(max(0.,dot(n,vec3(-.44,.70,.56)))))*bright*(.45+.55*smoothstep(0.,.07,cut.z+step(1.5,side)*.05));
        vec3 beam1=strikes[0].xyz+vec3(0.,0.,.32)-spot;
        float lamp=strikes[0].w<0.?0.:exp(-strikes[0].w*6.5)*sq(max(0.,dot(n,normalize(beam1))))/(.30+4.*dot(beam1,beam1));
        float edge1=1.-smoothstep(.006+.008*roll.y,.012+.012*roll.y+fwidth(cut.z)*1.2,cut.z);
        if(side>1.5)edge1=0.;
        else if(side>.5)edge1=max(edge1,.5);
        vec3 full=vec3(0.);
        float solid1=1.,hole1=0.;
        ${skins[skin]}
        if(hole1>.5)discard;
        // Untouched it is hardly there: a lip that catches light, a glint.
        // Light builds it up, and it goes out piece by piece, each from a rim.
        float graze=pow(1.-abs(dot(n,e)),3.),grit=fbm(skin*7.+roll.zw*9.)*.75+.25*noise(skin*31.),there=clamp(lit*6.-.15*roll.x,0.,1.)*1.30-roll.w*.82-grit*.34-.02;
        float whole=smoothstep(0.,.06,there),ember=whole*exp(-max(0.,there)*24.)*(1.-smoothstep(.3,.7,lit));
        full=mix(full,heated(.30+.4*roll.x,deep,body,pale),ember*.85);
        float idle1=pow(max(0.,sin(clock*.6+roll.w*50.)),30.);
        float ghost=(edge1*(.12+.26*roll.y)*smoothstep(.30,.66,noise(skin*2.6))*(.30+1.1*mirror)+graze*.10+mirror*mirror*.12+idle1*.09+.018)*${quiet.toFixed(2)};
        vec3 light=mix(mix(full,mix(body,pale,.4),.55)*ghost,full,whole);
        float cover=mix(ghost*.75,solid1,whole)*gain;
        if(cover<.012)discard;
        gl_FragColor=vec4(light*gain,cover);
      }`
  }))
  mesh.name='Ward '+body
  mesh.frustumCulled=false
  mesh.renderOrder=5
  root.add(mesh)
  return mesh
}
