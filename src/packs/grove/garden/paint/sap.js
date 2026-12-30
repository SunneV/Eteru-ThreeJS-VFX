// The pulse reaches exposed roots before climbing the ridges of the trunk.
// A hollow and its inner shell share a centre in plant space. No depth-free
// light sprites: the heart is hidden when seen through solid timber.
export const sapLight=`
  #ifdef SAP
    uniform vec3 sap;
    uniform vec4 hearth;
    vec3 warmWood(vec3 n,vec3 p,float seam,float wash){
      float t=time*.62831853;
      float distanceUp=p.y-.4*length(p.xz);
      float wave=pow(.5+.5*cos(t*2.-9.*distanceUp),6.);
      vec3 delta=(hearth.xyz-localPos)/hearth.w;
      float near=1./(1.+dot(delta,delta));
      float bloom=near*(.66+.24*sin(t*2.))*(.32+.94*max(0.,dot(n,normalize(delta))));
      float edge=clamp(customInk.z*31.,0.,1.)*(1.-smoothstep(.31,.74,p.y));
      float narrow=sin(mark.x*18.84956+mark.y*9.+wash*1.14);
      float glow=.46*smoothstep(.22,.75,seam)+.74*smoothstep(.972,.999,narrow)*smoothstep(.19,.62,wash);
      return sap*(bloom+edge*glow*(.21+.53*wave));
    }
    vec3 kernel(vec3 n,vec3 v,vec3 p,float grain_){
      float phase=time*1.25663706;
      float l=clamp(dot(n,v),0.,1.);
      float stripe=sin(atan(p.z,p.x)*4.+2.*p.y+3.*grain_+phase+sin(7.*p.y));
      float filament=pow(abs(stripe),11.);
      float hot=.5+.3*sin(phase)+.23*filament;
      return mix(sap*(.3+.68*l),vec3(1.,.99,.84),hot*l*l)+sap*(.18*filament+.41*pow(1.-l,3.));
    }
  #endif
`
