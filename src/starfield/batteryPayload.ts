// Each tip, strand and spark reuses bladeAt. The two sides of the scythe
// sweep at different rates, so even a hard turn leaves two attached ends.
const blade=`
    if(cartridge.x>.5){
      if(cartridge.x<1.5){
        float fold=.46+.14*sin(clock*8.+phaseShift);
        shape=wing*span*1.25+depth*(.6*arch+.21*sin(5.*span+clock*4.)*edge);
        shape-=n*(fold*edge+.24*edge*edge+width*bevel);
      }else{
        float hook=span*(1.63+.32*span);
        float side=.88+.16*span;
        shape=wing*sin(hook)*side+depth*(arch+.22*edge*span);
        shape-=n*((1.-cos(hook))*.95+width*bevel+.51*edge*edge);
      }
      // A broken edge folds into the contact point, while both delayed
      // strands continue along the path each tip had actually followed.
      // Deploy outside the bore. The wing tips cannot start behind a
      // small carriage or leave a bright track through the firing deck.
      shape*=smoothstep(0.,min(.106,.48*travel),t+travel)*(1.-smoothstep(.017,.14,t));
    }
`

// A fin rotates about the shaft rather than the camera. The muzzle, tip
// and motor positions still use the standard physical release and anchor.
const vane=`
    if(cartridge.x>.5){
      float a=seconds*5.+phaseShift;
      vec3 u=y*cos(a)+z*sin(a);
      vec3 v=cross(n,u);
      if(shape==RAIL){
        float split=step(1.5,cartridge.x);
        y=u*(.68+2.55*split);
        z=v*(.68+1.48*split);
      }else if(shape==COMET){
        y=u*(1.38-.4*step(1.5,cartridge.x));
        z=v*.64;
      }else if(shape==PULSE){
        y*=1.-.33*cartridge.z;
        z*=1.-.33*cartridge.z;
      }
    }
`
const ring=`
    if(cartridge.x>.5){
      float spin=a+lane.x*1.8-seconds*5.;
      if(shape==PULSAR){
        float heavy=step(1.5,cartridge.x);
        float slant=lane.x*1.047+seconds*2.;
        vec3 axis=side*cos(slant)+up*sin(slant);
        ring=mix(n*cos(a)+axis*sin(a),ring,heavy);
        size*=mix(1.31,1.08,heavy)+.19*sin(spin*3.);
        glow*=1.53;
      }else if(shape==VOIDSTAR){
        float tilt=seconds*2.7+lane.x*1.05;
        ring=n*cos(a)+(side*cos(tilt)+up*sin(tilt))*sin(a);
        glow*=1.55;
      }else if(shape==RAIL){
        float heavy=step(1.5,cartridge.x);
        size*=.76+.49*heavy;
        ring+=n*(.07+.11*heavy)*sin(4.*spin);
        glow*=1.49+heavy;
      }else if(shape==DRILL){
        ring-=n*(.14*edge+.086*cos(spin*3.));
        size*=.67+.34*(1.-t);
        glow*=smoothstep(.0,.018,age-when)*.84;
      }
    }
`
const pressure=`
    if(cartridge.x>.5){
      float sweep=a+impulse.x*q;
      float lobes=impulse.z<0.?3.:5.;
      float jet=pow(abs(cos(lobes*sweep)),6.);
      float fork=.75+.21*sin(lobes*sweep+q*7.)+.18*jet;
      r*=mix(1.,fork,.38+.19*cartridge.y+.19*band);
      if(impulse.z<-.5)dir-=n*jet*(.16+.42*band);
    }
`

function inject(source,anchor,part){
  return source.replace(anchor,()=>part+anchor)
}

export function shapePayload(source,profile,name){
  if(name==='Pressure waves')return inject(source,'vec3 p=siteOf(slot)+shockSize*',pressure)
  if(profile==='crescent')return inject(source,'return spine(t,0.,0.)+unitSize*shape;',blade)
    .replace('(.27+.18*lane.w)','(.27+.18*lane.w)*mix(1.,.73,step(.5,cartridge.x))')
  if(profile==='helix')return inject(source,'return y*cos(tilt)+z*sin(tilt);',`
    if(cartridge.x>.5)tilt=clock*9.+phaseShift;
  `)
  if(name==='Faceted lance')return inject(source,'p+=unitSize*activeTime*',vane)
  if(name==='Confinement rings')return inject(source,'vec3 p=spine(when,0.,0.)',ring)
  if(name==='Guided missile')return inject(source,'p+=visible*bodyScale()',`
    if(cartridge.x>.5){
      float spin=seconds*5.+lane.x*2.4+phaseShift;
      y=y*cos(spin)+z*sin(spin);
      z=cross(forward,y);
      float wing=step(.127,length(position.yz));
      y*=1.+.42*wing;
      z*=1.+.42*wing;
    }
  `)
  return source
}
