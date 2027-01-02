import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {TAU} from '../arena.js'

// The cloth and the hollow front shell share a downward flow. Phase is
// measured from the collar, never from a billboard or the camera.
const fire=`
  uniform float uTime,uFlare;
  vec3 darkFire(float a,float t,float rim){
    float flow=t*9.3-uTime*5.2;
    float wave=sin(a*5.+sin(flow)*1.13+sin(2.2*flow+a)*.34);
    float strand=sin(a*11.+sin(flow*1.1+a)*1.87+wave+flow*.3);
    float rift=sin(a*19.+sin(flow*1.75+a)*1.97+wave+strand);
    float current=sin(flow*1.25+a*3.1+strand*.9);
    float heat=t*.78+.12+wave*.19+strand*.09+rift*.041+.08*uFlare;
    float ribbon=smoothstep(.72,.99,current)*smoothstep(.15,.83,wave+.36*strand);
    float vein=smoothstep(.72,.86,heat);
    float glint=smoothstep(.9,1.08,heat);
    vec3 coal=vec3(.006,.002,.023)+vec3(.021,.004,.046)*(.5+.5*wave);
    vec3 flame=mix(coal,vec3(.23,.021,.88),vein);
    flame+=vec3(.21,.42,1.04)*(glint+.54*rim);
    flame+=vec3(.25,.048,.84)*rim*rim;
    flame+=vec3(.23,.042,.75)*ribbon*(.48+.52*t);
    return flame*(1.+uFlare*.63);
  }
`

// The physics cape provides the moving back. Its authored UVs run from
// 1 at the collar to 0 at the hem, retaining all of the upgrade runes.
function fallingSilk(cape,uniforms){
  for(const {material} of cape.group.children){
    material.customProgramCacheKey=()=> 'phantom-silk'
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,uniforms)
      shader.fragmentShader=fire+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        float age=1.-vMapUv.y;
        float a=vMapUv.x*3.15;
        float edge=age+.068*sin(a*13.+sin(age*8.-uTime*4.6))+.038*sin(a*22.-uTime*4.);
        if(edge>.935)discard;
        diffuseColor.rgb=vec3(.001);
        totalEmissiveRadiance+=darkFire(a,edge,.15+pow(abs(vMapUv.x*2.-1.),7.));
      `)
    }
  }
}

function mantle(){
  const points=[],arcs=[],indices=[]
  // The first surface is a pleated bell. Tapered flame tongues and detached
  // sparks use the same material and are appended to its indexed geometry.
  for(let i=0;i<38;i++){
    const layer=i===0?0:i<18?1:2
    const sides=layer===0?96:7,steps=layer===0?18:layer===1?10:4
    for(let j=0;j<=steps;j++){
      for(let k=0;k<sides;k++){
        const index=points.length/3,angle=k*TAU/sides
        points.push(Math.cos(angle),j/steps,Math.sin(angle))
        arcs.push(i*2.399963,layer)
        if(!j)continue
        const n=k+1===sides?index+1-sides:index+1
        indices.push(index-sides,index,n,n,n-sides,index-sides)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('arc',new T.Float32BufferAttribute(arcs,2))
  geo.setIndex(indices)
  geo.boundingSphere=new T.Sphere(new T.Vector3(0,.64,0),1.44)
  return geo
}

export function shadowFlame(torso,cape){
  torso.getObjectByName('dummy_torso').visible=false
  torso.getObjectByName('dummy_torso_ink').visible=false
  const uniforms={uTime:{value:0},uFlare:{value:0},uWind:{value:new T.Vector2()}}
  fallingSilk(cape,uniforms)
  const material=fxMaterial({
    side:T.DoubleSide,uniforms,
    vertex:`
      uniform float uTime,uFlare;
      uniform vec2 uWind;
      attribute vec2 arc;
      varying vec4 vField;
      void main(){
        float phase=arc.x;
        float life=fract(uTime*(.93+.15*sin(phase))+phase);
        float s=position.y,t=s;
        float angle=atan(position.z,position.x);
        float a=angle;
        float width=0.;
        if(arc.y>.5){
          t=.19+.12*cos(phase)+s*(.65+.14*sin(2.*phase+uTime*4.));
          width=.059*sin(3.14159*s)*pow(1.-s,.58);
          if(arc.y>1.5){
            t=.11+life*.86+s*.071;
            width=.012*sin(3.14159*life)*sin(3.14159*s);
          }
          a=phase+.21*t*sin(t*9.-uTime*5.+phase);
        }
        float split=.5+.5*cos(a*7.+.89*sin(uTime*3.3+a*5.));
        float flutter=sin(t*8.6-uTime*4.6+a*3.);
        vec2 radial=vec2(cos(a),sin(a));
        float folds=.018*sin(a*9.+.8*flutter)+.017*flutter;
        float swell=t*t*(.195+.072*uFlare);
        vec2 p=radial*vec2(.169+swell,.152+.68*swell);
        p+=radial*(folds+.052*sin(3.14159*t));
        if(arc.y>.5){
          float flare=arc.y>1.5?.15*t:.036+.026*flutter;
          p+=radial*flare+width*position.xz;
        }
        p.y-=.088*t*t;
        p+=uWind*t*t;
        float hem=.806+.107*split+.093*flutter;
        float y=.968-t*hem+.19*t*t*length(uWind);
        vec4 eye=modelViewMatrix*vec4(p.x,y,p.y,1.);
        vec3 n=normalize(normalMatrix*vec3(radial.x,.23,radial.y));
        vField=vec4(radial,t,abs(dot(n,normalize(-eye.xyz))));
        gl_Position=projectionMatrix*eye;
      }`,
    fragment:fire+`
      varying vec4 vField;
      void main(){
        float t=vField.z;
        float a=atan(vField.y,vField.x);
        float rim=pow(1.-min(vField.w,1.),2.6);
        gl_FragColor=vec4(darkFire(a,t,rim),1.);
      }`
  })
  const cloak=new T.Mesh(mantle(),material)
  cloak.name='Phantom shadowflame'
  torso.add(cloak)
  return (time,yaw,vx,vz,flare)=>{
    uniforms.uTime.value=time
    uniforms.uFlare.value=flare
    const dx=Math.cos(yaw),dz=Math.sin(yaw)
    uniforms.uWind.value.set(-vx*dx+vz*dz,-vz*dx-vx*dz).multiplyScalar(.053).clampLength(0,.45)
  }
}
