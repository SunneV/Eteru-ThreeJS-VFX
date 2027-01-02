// Every ribbon, muzzle and delayed particle evaluates the same spine at
// its own time. Deform its *offset*, never the two ends of the trajectory.
// rockPath can therefore still collapse the entire fan into the tunnel.
const beams={
  twin:`
    float throat=sin(u*3.141593);
    float sideRay=branch<.5?-1.:1.;
    p=sideRay*vec2(.65*sin(4.4*u+phaseShift),.88*cos(4.4*u+phaseShift));
    p*=.23+.82*throat*throat;
  `,
  arc:`
    // A leader with separate side branches that return to the conductor.
    vec2 leader=p*(.37+.13*branch);
    float fork=sin(u*TAU*(1.+floor(branch*.57)));
    p=leader+polar(branch*2.39+phaseShift)*fork*fork*branch*.34;
  `,
  prism:`
    if(cartridge.x<1.5){
      float fan=branch-2.;
      float choke=1.-smoothstep(.41,.72,u);
      float fold=cos(phaseShift+seconds*1.1);
      p=vec2(.4*fan*fold,fan*.94)*choke;
      p+=polar(phaseShift+branch*1.25+u*5.)*(1.-choke)*.22;
    }else{
      float rim=step(.5,branch);
      float angle=branch*1.570796+phaseShift+u*4.4-seconds*2.9;
      p=polar(angle)*rim*(1.16+.36*sin(u*TAU+phaseShift));
      p.y*=.79;
    }
  `,
  drill:`
    float focus=.31+.55*(1.-u);
    p=polar(branch*2.0944+u*13.4-seconds*6.8)*focus*step(.5,branch);
  `
}

// These patterns also feed the short light capsules in dustTrails.js.
const fans={
  comet:`
    if(cartridge.x<1.5){
      float fan=slot-2.;
      p=vec2(.47*fan*cos(phaseShift),.81*fan);
    }else{
      p=polar(a+u*5.2)*(.91+.25*sin(a*2.));
    }
  `,
  swarm:`
    float curl=a+u*3.7+.51*cos(a+5.*u);
    p=polar(curl)*(1.12+.27*sin(a))+vec2(0.,.34*(1.-u));
  `,
  pulse:`
    float tilt=slot*2.4+phaseShift;
    p=polar(tilt)*(.32+.39*max(0.,-cartridge.z))*(1.-.52*u);
  `,
  rocket:`
    p=vec2(.38*sin(a+u*5.6),.82-.36*u);
  `
}

const split='return base+curve(p)*spread*unitSize*arc;'
const ray='vec4 eye=modelViewMatrix*vec4(p,1.);'
const coat='beam=vec4(u,edge,'
const brightness={
  twin:'1.+.8*ridge(fract(u*4.-seconds*4.)-.5,8.)',
  prism:'(.64+.46*step(.5,branch))*(.87+.66*ridge(fract(3.*u-3.6*seconds)-.5,9.))',
  drill:'1.22+.62*ridge(fract(u*5.-seconds*5.)-.5,11.)',
  arc:'.88+.32*step(.78,fract(2.*u-seconds*2.7))',
  pulse:'1.48-.72*smoothstep(.15,.43,abs(u-.79))',
  comet:'1.16+.48*ridge(fract(2.4*u-.5*seconds)-.5,7.)',
  rocket:'1.07+.8*ridge(fract(u*6.-seconds*5.6)-.5,6.)',
  swarm:'.91+.53*ridge(fract(u*4.1-seconds*4.6)-.5,5.)'
}

export function shapeFlight(vertex,profile){
  const orbit=beams[profile]??fans[profile]
  if(orbit)vertex=vertex.replace(split,`if(cartridge.x>.5){${orbit}}\n    ${split}`)
  if(!vertex.includes(coat))return vertex
  const glint=brightness[profile]
  if(glint)vertex=vertex.replace(coat,`if(cartridge.x>.5)live*=${glint};\n    ${coat}`)
  if(profile==='solar')vertex=vertex.replace(ray,`
    if(cartridge.x>.5){
      float spin=phaseShift+fibre*3.141593+(1.-u)*(cartridge.x<1.5?7.:15.);
      float offset=(cartridge.x<1.5?.24:.67)*outer;
      p+=curve(polar(spin))*unitSize*offset;
      width*=.63+.59*u;
    }
    ${ray}`)
  if(profile==='rail')vertex=vertex.replace(ray,`
    if(cartridge.x>.5){
      float heavy=step(1.5,cartridge.x);
      float flare=heavy*outer;
      width*=.82+.41*heavy;
      p+=curve(vec2(0.,(fibre-.5)*flare*.61))*unitSize;
    }
    ${ray}`)
  return vertex
}
