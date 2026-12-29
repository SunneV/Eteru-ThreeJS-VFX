import * as T from 'three'
import {stream} from '../rng.js'
import {grit,gritTile} from './grit.js'

// Every loose piece of rock: what flies beside a meteor, what a blow breaks out
// of the floor and what lies on the rim of a crater. One shape and one surface,
// so they are all of the same world.

// Broken out of something bigger: a ball that planes have cut, with worn edges.
export function stoneGeometry(detail=4,seed=11){
  const geometry=new T.IcosahedronGeometry(1,detail),at=geometry.attributes.position,random=stream(seed,733),v=new T.Vector3()
  const cuts=Array.from({length:13},(_,i)=>{
    const y=1-2*(i+.5)/13,a=i*2.39996+random()*.9,r=Math.sqrt(1-y*y)
    return {n:new T.Vector3(r*Math.cos(a),y+(random()-.5)*.4,r*Math.sin(a)).normalize(),h:.56+.3*random()}
  })
  for(let i=0;i<at.count;i++){
    v.fromBufferAttribute(at,i).normalize()
    let r=1
    for(const {n,h} of cuts){const along=v.dot(n);if(along>.05)r=Math.min(r,h/along)}
    r*=1+.022*Math.sin(v.x*17+v.y*9)*Math.sin(v.z*15-v.x*7)
    at.setXYZ(i,v.x*r*1.12,v.y*r*.82,v.z*r)
  }
  geometry.deleteAttribute('uv')
  geometry.computeVertexNormals()
  return geometry
}

// What the floor of an element is made of: the dark and the pale of the rock,
// how much it shines and how much its cracks glow.
const rocks={
  fire:{dark:'#1b1a1d',pale:'#6b625c',shine:.35,glow:1},
  ice:{dark:'#12344f',pale:'#a9d8ee',shine:2.6,glow:.12},
  wind:{dark:'#2e2b26',pale:'#8d8371',shine:.2,glow:0},
  light:{dark:'#3b342a',pale:'#b9a988',shine:.8,glow:.75},
  lunar:{dark:'#30323c',pale:'#a4a8b6',shine:.3,glow:.1},
  storm:{dark:'#0f1319',pale:'#4c5765',shine:.45,glow:.35},
  eclipse:{dark:'#0a0910',pale:'#2b2834',shine:1.7,glow:.9}
}
export function stoneTones(skin){
  const r=rocks[skin]??rocks.fire
  return {uGrit:{value:gritTile()},uDark:{value:new T.Color(r.dark)},uPale:{value:new T.Color(r.pale)},uNature:{value:new T.Vector2(r.shine,r.glow)}}
}

// at: a place on the stone in its own sizes, seed: which stone, spot: the same
// place in the world, n: its normal there, heat: how hot it still is, lamp: the
// way to the light of the blow in metres, power: how strong that light is.
export const stoneSurface=grit+`
      uniform vec3 uDark,uPale;
      uniform vec2 uNature;
      vec3 stoneLight(vec3 at,float seed,vec3 spot,vec3 n,float size,float heat,vec3 lamp,float power,vec3 body,vec3 edge,vec3 core){
        vec4 a=grit(at*1.9+seed*37.),b=grit(at*4.7+a.xyz*1.4+seed*11.),c=grit(at*11.3+b.yzw);
        vec2 slab=broken(at*1.35+(a.xyz-.5)*.9+seed*23.);
        float relief=.5*a.x+.3*b.x+.2*c.x,seam=exp(-slab.x*15.);
        // The light catches the grain: the slope comes from the picture itself,
        // and fades where a grain is smaller than a pixel.
        vec3 dx=dFdx(spot),dy=dFdy(spot),r1=cross(dy,n),r2=cross(n,dx);
        float lift=(relief-.35*seam)*size*.42,det=dot(dx,r1);
        n=normalize(abs(det)*n-sign(det)*(dFdx(lift)*r1+dFdy(lift)*r2)+n*1e-9);
        vec3 crust=mix(uDark,uPale,clamp(.15+.55*slab.y+.9*(relief-.5)+.35*(c.y-.5),0.,1.))*(1.-.75*seam);
        vec3 v=normalize(cameraPosition-spot);
        float far1=length(lamp),lit=max(0.,dot(n,lamp/max(.01,far1)))/(1.+.16*far1*far1);
        vec3 key=normalize(vec3(-.42,.86,.28));
        float sky=max(0.,dot(n,key)),shine=pow(max(0.,dot(reflect(-v,n),key)),26.);
        vec3 light=crust*(vec3(.1,.115,.15)*(.5+.5*n.y)+vec3(.62,.66,.74)*sky);
        light+=crust*mix(body,edge,.45)*lit*power*7.+uNature.x*(vec3(.4,.46,.56)*shine*.5+edge*pow(max(0.,dot(reflect(-v,n),lamp/max(.01,far1))),12.)*lit*power);
        // What has just been torn off still glows in its cracks and on its edges.
        float ember=uNature.y*heat*(.35+.9*smoothstep(.35,.75,b.z));
        light+=body*(seam*1.5+.16*smoothstep(.55,.9,relief))*ember+edge*pow(seam,3.)*ember*2.2+core*pow(seam,7.)*ember*heat*2.;
        return light;
      }`
