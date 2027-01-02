import {NormalBlending} from 'three'
import {releaseVertex,releaseFragment,fractureOf} from './fracture.js'
import {absorption} from './currents.js'
import {featherCount} from './raven.js'

// Self-occlusion makes each feather read as a separate overlapping vane.
// The light travels along the rachis and barbs. Only a break moves the vanes.
export function ravenSkin(add,surface,r){
  const kind=fractureOf(r)
  const skin=add(surface,`
    ${releaseVertex(kind)}
    attribute float part;
    void main(){
      P=position;tile=uv;groupID=part;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(displaced(P),1.);
    }`,`
    ${releaseFragment(kind)}
    float glow(float d,float width){return width/(abs(d)+width);}
    void main(){
      float heat=rupture();
      float rank=mod(groupID,${(featherCount/2).toFixed(1)});
      float id=hash(vec2(rank+1.,seed));
      float u=tile.x*2.-1.,v=tile.y;
      float w=abs(u),side=step(0.,u);
      float phase=pulse.y+rank*.027+id*.058;
      float sweep=v*.75+phase-abs(pulse.x)*cycle;
      float flash=pow(.5+.5*cos(sweep*6.283185),11.);
      float spark=pow(.5+.5*cos((sweep-.064)*6.283185),34.);
      float rim=1.-w;
      float aa=max(.008,fwidth(u));
      float tooth=v-w*(.19+.062*v)+sin(v*12.+id*16.)*.007;
      float barb=tooth*mix(14.,32.,id)+side*.37;
      float strip=hash(vec2(floor(barb),rank+side));
      float gap=abs(fract(barb)-.5);
      if(strip>.78&&w>.55+(1.-strip)*1.51&&gap<.14)discard;
      float comb=pow(.5+.5*sin(tooth*(49.+18.*id)+side*1.3),7.);
      float fibre=pow(.5+.5*sin(barb*6.283185),5.)*(1.-smoothstep(.31,1.,fwidth(barb)));
      float border=1.-smoothstep(.014,.055+aa,rim);
      float shaft=1.-smoothstep(.011,.026+aa,w);
      float bevel=pow(1.-w,2.)*(.18+.82*side);
      float arch=sin(v*3.141593);
      float sheen=pow(.5+.5*sin(5.4*v-w*.9+rank*.31+P.x*.21),3.);
      float cellLight=shaft+border;
      vec3 delta=P-site;
      float radius=length(delta)+.0001,theta=atan(delta.y,delta.x+.00001);
      float age=max(hit,0.),shockDistance=radius/max(.25,reach);
      float shock=step(0.,hit)*force*exp(-age*1.76)
        *(.92*glow(shockDistance-age*5.7,.12)+.52*glow(shockDistance-age*3.3,.14)+1.4*exp(-radius*3.1));
      ${r.shieldMode==='absorb'?absorption:''}
      float release=.09+radius*.116+id*.18+.26*v;
      float reveal=.05+.42*v+.28*sat(P.y/6.)+.09*id;
      float opacity=smoothstep(reveal-.04,reveal+.07,build)*(1.-smoothstep(release-.08,release,fracture));
      if(opacity<.003||shine<.002)discard;
      float burn=exp(-abs(reveal-build)*37.)+exp(-abs(release-fracture)*39.);
      float vein=border*(.19+.83*flash+.27*spark)+shaft*(.19+.61*flash)*arch;
      float lustre=(.11+.42*sheen+.26*flash)*bevel+.041*strip+.089*fibre+.072*comb;
      float glint=vein+.61*pow(v,8.)*(.33+flash)+.76*burn;
      vec3 blue=mix(a,b.gbr,.25);
      vec3 feather=blue*(.034+lustre*.56)+b*(.006+lustre*.093+.049*flash*sheen);
      feather*=mix(.48,1.,smoothstep(.0,.44,rim))*(.49+.51*arch);
      feather+=b*(glint*1.13+shock)+c*(.28*vein+.21*border*spark+.29*shaft*flash+.41*shock);
      feather+=c*(.035*fibre+.015*comb+.036*bevel*sheen+.061*flash*strip);
      gl_FragColor=vec4(feather+heat*(b+c*.86),opacity*shine*(.89+.10*arch));
    }`,4)
  skin.material.blending=NormalBlending
  skin.material.depthWrite=true
  return skin
}
