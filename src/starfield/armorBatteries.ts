import {UniformsLib,UniformsUtils} from 'three'
import {fxMaterial} from '../core/material.js'
import {armorGlint} from './armor.js'

// The saddle, rotating hood and recoiling bore share the hull's lights.
// Bring the normals through the same bearing as the deck-space vertices.
// Machining coordinates stay in the unscaled, resting barrel frame.
const fields=`
  varying vec4 vArmor,vHousing,vBore;
  varying vec3 vMetal,vHeat;
`
const vertex=fields+`
  #include <common>
  #include <lights_pars_begin>
  attribute vec3 color;
  attribute vec4 armor,socket,travel;
  uniform vec4 bearings[BEARING_COUNT];

  vec3 polish(vec3 n,vec3 bounce,vec3 axis,vec3 flux){
    float facing=max(0.,dot(n,axis));
    float lobe=max(0.,dot(bounce,axis));
    float gloss=pow4(lobe);
    gloss=pow4(gloss);
    return flux*facing*(color*.21+(.027+.23*gloss)*gloss);
  }
  void main(){
    vec4 aim=bearings[int(socket.w)];
    mat2 yaw=mat2(aim.x,aim.y,-aim.y,aim.x);
    vec3 arm=position-socket.xyz;
    vec2 side=arm.yz*travel.w;
    vHousing=vec4(travel.z,side,step(.0001,travel.x));
    vBore=vec4(side/max(.001,aim.w),travel.y,aim.z);
    vArmor=armor;
    arm.x-=travel.x*aim.z;
    arm.xz=yaw*arm.xz;
    vec4 eye=modelViewMatrix*vec4(socket.xyz+arm,1.);
    vec3 n=normal;
    n.xz=yaw*n.xz;
    n=normalize(normalMatrix*n);
    vec3 view=normalize(-eye.xyz);
    float rim=1.-clamp(dot(n,view),0.,1.);
    vec3 bounce=reflect(-view,n);
    float sky=smoothstep(-.15,.42,inverseTransformDirection(bounce,viewMatrix).y);
    vMetal=color*(.083+.26*sky)+vec3(.23,.53,.9)*(.034*sky+.19*rim*rim);
    #if NUM_DIR_LIGHTS > 0
      for(int i=0;i<NUM_DIR_LIGHTS;i++){
        vMetal+=polish(n,bounce,directionalLights[i].direction,directionalLights[i].color);
      }
    #endif
    #if NUM_POINT_LIGHTS > 0
      IncidentLight flash;
      getPointLightInfo(pointLights[0],eye.xyz,flash);
      vMetal+=polish(n,bounce,flash.direction,min(flash.color,vec3(16.)));
    #endif
    vHeat=color;
    gl_Position=projectionMatrix*eye;
  }`

const fragment=fields+`
  void main(){
    ${armorGlint}
    float x=vHousing.x;
    float barrel=vHousing.w;
    float recoil=vBore.w;
    float frequency=mix(16.,13.,barrel);
    float pixel=max(.001,fwidth(x)*frequency);
    float detail=1.-smoothstep(.22,.62,pixel);
    float gap=abs(fract(x*frequency)-.5);
    float slots=1.-smoothstep(.084,.13+pixel,gap);
    float groove=1.-smoothstep(.015,.06+pixel,abs(gap-.19));
    float bandStart=mix(-.098,.464,barrel);
    float run=step(bandStart,x)*step(x,bandStart+mix(.189,.23,barrel));
    float plane=step(.16,abs(vHousing.z))*step(abs(vHousing.y-.04),.054);
    float vent=detail*run*mix(plane,1.,barrel);
    float hot=abs(x-.823);
    float collar=1.-smoothstep(.023,.026+pixel*.044,hot);
    float top=smoothstep(-.082,.24,vHousing.y);
    float seat=smoothstep(.04,.31,abs(x));
    float ramp=mix(.47+.57*top,.59+.38*seat+.21*top,barrel);
    float pressure=mix(.38,1.,vArmor.w);
    float panelEdge=abs(abs(vHousing.z)-.074+.15*x);
    float facing=clamp(.65+1.9*vHousing.y-.57*abs(vHousing.z),.14,1.);
    float panel=detail*(1.-barrel)*top*(1.-smoothstep(.001,.004,panelEdge));
    float satin=1.-smoothstep(.012,.098,abs(x-.52*vHousing.y+.046));
    vec3 metal=vMetal*pressure*ramp*(1.-.78*vent*slots);
    metal*=.71+.42*facing-.69*panel;
    metal+=vec3(.025,.044,.065)*satin*pressure*top;
    vec3 polished=vec3(.027,.053,.092)+.68*vMetal;
    metal+=polished*pressure*(creaseLight+.45*groove*vent);
    metal=mix(metal,metal*1.52+vec3(.043,.027,.014),collar*barrel*detail);
    float visor=1.-smoothstep(.004,.008+pixel*.026,abs(vHousing.y-.164));
    float lens=1.-smoothstep(.032,.039,abs(vHousing.z+.072));
    metal+=vec3(.16,.42,.69)*lens*visor*step(.22,x)*detail*(1.-barrel);
    metal+=vec3(.98,.31,.073)*recoil*barrel*(.15+.81*slots*vent);
    // A cold recessed aperture and a thin pilot ring at idle, a white-hot
    // core keyed to the same rack's recoil at the instant of discharge.
    float radius=length(vBore.xy);
    float aa=max(.043,fwidth(radius));
    float ring=1.-smoothstep(.044,.075+aa,abs(radius-.73));
    float core=1.-smoothstep(.095,.32+aa,radius);
    float glow=.012+1.01*ring+.096*core;
    vec3 bore=vHeat*(glow+recoil*(2.3+2.7*core))+.025*metal;
    bore+=vec3(.023,.042,.062)*smoothstep(.84,.96,radius);
    // Negative feed coordinates identify the coloured conduits running
    // under the moving fins. They heat up on their own recoil channel.
    vec3 feed=vHeat*(.25+.46*detail+recoil*(.72+1.6*slots))+.27*metal;
    vec3 shell=mix(metal,feed,step(.5,-vBore.z));
    gl_FragColor=vec4(mix(shell,bore,step(.5,vBore.z)),1.);
  }`

export function batteryArmor(bearings){
  const lights=UniformsUtils.clone(UniformsLib.lights)
  return fxMaterial({vertex,fragment,lights:true,defines:{BEARING_COUNT:bearings.length},
    uniforms:{...lights,bearings:{value:bearings}}})
}
