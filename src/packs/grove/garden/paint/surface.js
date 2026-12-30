import {opticalField} from './volume.js'
import {displacement} from './wind.js'

const channel=`
  varying vec3 localPos,outward,customInk;
  varying vec2 mark;
  #ifdef LAYERED
    varying vec4 visibility;
  #else
    varying vec3 visibility;
  #endif
  varying vec4 card;
  varying vec3 sight;
  varying vec3 stroke;
`
export {channel}

export const vertex=displacement+channel+opticalField+`
  uniform vec3 sun;
  #ifdef CANOPY
    attribute vec4 centerSize,alongShade,acrossFlex,faceLoad,tintKind;
    uniform vec4 cells[3];
  #else
    attribute vec4 pigment;
    attribute vec3 tint;
  #endif
  void main(){
    #ifdef CANOPY
      // Three low bits identify the layer. The other bits select one
      // of the four impressions without another per-instance buffer.
      float brush=floor(tintKind.w*.125);
      float layerKind=tintKind.w-8.*brush;
      vec4 cell=cells[layerKind>6.5?1:layerKind>3.5?2:0];
      card=vec4(alongShade.w,centerSize.w*6.28318,centerSize.w*2.-1.,layerKind);
      vec2 tile=vec2(mod(brush,2.),floor(brush*.5));
      mark=cell.xy+(layerKind<3.5?(tile+uv)*.5:uv)*cell.zw;
      float shade=alongShade.w;
      float flex=acrossFlex.w,load=faceLoad.w;
      vec3 strokeOffset=position.x*alongShade.xyz+position.y*acrossFlex.xyz;
      float span=max(.00001,length(alongShade.xyz)+length(acrossFlex.xyz));
      vec3 rib=cross(alongShade.xyz,acrossFlex.xyz)/span;
      float arch=(.86+.37*centerSize.w)*(1.-.26*load*snow);
      vec3 p=centerSize.xyz+strokeOffset+rib*(position.z*arch);
      outward=normalize(faceLoad.xyz+strokeOffset*(1.75/span));
      customInk=tintKind.xyz;
    #else
      card=vec4(0.);
      float layerKind=pigment.x,shade=pigment.y,flex=pigment.z,load=pigment.w;
      vec3 p=position;
      outward=normal;
      mark=uv;
      customInk=tint;
    #endif
    localPos=p;
    float cover=bank(p);
    vec3 q=bend(p,flex);
    #ifdef CANOPY
      q.y+=height*.015*load*cover;
    #elif defined(BLADE) && !defined(LAYERED)
      q.y+=height*.006*load*cover;
    #elif defined(BARK) && !defined(LAYERED)
      if(abs(layerKind-5.)<.1)q=p;
      else q.y+=height*.003*max(0.,load)*cover;
    #elif defined(CAP)
      q.y+=height*.012*load*cover;
    #endif
    #if defined(LAYERED) && (defined(CANOPY) || defined(BLADE) || defined(ACCENT))
      // Transport a resting normal with the local lean. Use the same
      // displacement as the depth pass, without sampling a second field.
      vec2 slope=(q.xz-p.xz)/max(.29*height,p.y);
      vec3 tilt=vec3(slope.x,0.,slope.y);
      vec3 turn=tilt*outward.y-vec3(0.,dot(tilt,outward),0.);
      outward=normalize(outward+turn*(.67+.88*flex));
    #endif
    vec3 world=(modelMatrix*vec4(q,1.)).xyz;
    sight=(cameraPosition-world)*mat3(modelMatrix);
    vec3 probe=p+outward*voxel*.73;
    #ifdef LAYERED
      vec4 field=fieldAt(probe+vec3(0.,voxel.y*.62,0.));
      vec3 solar=lightAt(probe+sun*voxel*.64);
      visibility=vec4(solar.x,field.ga,.63*field.b+.37*solar.b);
    #else
      visibility=vec3(lightAt(probe+sun*voxel*.64).x,fieldAt(probe+vec3(0.,voxel.y*.62,0.)).ga);
    #endif
    stroke=vec3(layerKind,shade,load*cover);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
  }
`
