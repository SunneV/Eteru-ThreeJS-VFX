// Last Watch has one dominant fracture. Follow its branches to the edge
// without hiding the dark glass underneath a full-width sweep.
export const fissureCurrent=`
      float travel=abs(pulse.x)*cycle;
      float radiusBand=radius*.29-travel+pulse.y+sin(theta*5.+seed)*.052;
      float charge=pow(.5+.5*cos(radiusBand*6.283185),7.);
      float trail=pow(.5+.5*cos((radiusBand+.18)*6.283185),5.);
      float rimRun=pow(.5+.5*cos((tile.x+tile.y*.72+cycle*pulse.x)*6.283185),12.);
      bright=.79*bright+split*(.37+.88*charge)+cellLight*(.13+.47*charge+.16*trail);
      bright+=edge*(.23+.72*rimRun)+.13*charge*exp(-radius*.98);
`

// Dense overlapping panes wash out small highlights at thumbnail scale.
// Carry a bright crest and a darker wake across related panels together.
// Distances here follow the authored ribs, facets, petals and shutter arcs.
const paths={
  10:'tile.y*1.35+sign(pulse.x)*groupID*.0625+.054*sin(tile.y*12.56637+clock)',
  12:'max(abs(tile.x-.5),abs(tile.y-.5))*3.07+.13*groupID',
  14:'P.y*.243+.085*length(P.xz)+.033*abs(2.*tile.x-1.)',
  22:'tile.y*(.76+.15*mod(groupID,2.))+sign(pulse.x)*groupID*.05',
  24:'abs(P.y-2.79)*.53+.24*abs(tile.x-.5)+.047*mod(groupID,4.)',
  28:'tile.y*1.19+.23*pow(abs(2.*tile.x-1.),1.4)+.065*mod(groupID,2.)',
  37:'sign(pulse.x)*(groupID+tile.x)*.125+.41*tile.y'
}

export function panelFlow(form){
  if(!paths[form])return ''
  return `
      float course=${paths[form]};
      float pass=course*(.79+.1*pulse.z)-cycle*(abs(pulse.x)+${form===14?'2.':'1.'})+pulse.y;
      float crest=pow(.5+.5*cos(pass*6.283185),7.);
      float spark=pow(.5+.5*cos((pass-.052)*6.283185),36.);
      float wake=pow(.5+.5*cos((pass+.22)*6.283185),2.);
      float channel=pow(.5+.5*cos(6.283185*(tile.x+.5+groupID*pulse.w)),5.);
      bright=bright*(.74+.28*crest+.19*wake)+crest*(.27+.36*channel)+spark*.31;
      ${form===14?`
      float petal=.5+.5*cos(groupID*1.570796+clock*pulse.x+pulse.y*6.283185);
      float petalVein=exp(-abs(tile.x-.5)*14.);
      bright+=.43*petalVein*petal*(.14+wake);
      visibility*=.12+.32*wake+.72*crest+.16*petal+.08*edge;
      `:form===10||form===22?`
      visibility*=.33+.36*wake+.57*crest+.105*edge;
      `:`
      visibility*=.47+.35*wake+.48*crest+.071*edge;
      `}
      `
}

// The glass remains rigid. Guide the light along the topology of each
// patch: a petal from base to tip, a helix along its strand, a seal around
// the rim, a dome from the ground to the pole.
function course(form,finish){
  switch(form){
    case 0:case 19:case 27:case 33:case 36:case 39:
      return 'tile.y*1.56+sin(tile.x*25.13274+clock+phaseBias)*.14'
    case 3:case 4:case 5:case 13:case 25:case 29:case 34:
      return 'tile.y*1.52+.19*sin(12.56637*tile.x-clock+phaseBias)+.052*floor(field.x)'
    case 14:case 22:case 28:case 35:
      return 'tile.y*1.23+.14*abs(tile.x*2.-1.)+groupID*.113'
    case 6:case 18:case 30:case 32:
      return 'tile.x*1.21+.19*tile.y+.11*sin(tile.y*7.7-clock)'
    case 15:case 16:case 17:case 31:
      return 'tile.x*pulse.z+tile.y+.09*cos(6.283185*tile.y+clock)'
    case 21:case 37:
      return 'tile.y+tile.x*.24+groupID*.125'
  }
  return [
    'P.y*.36+.047*floor(field.x)+.026*field.y',
    'radius*.67+theta*.31830989',
    'P.y*.51+.087*sin(P.x*2.7+P.z+clock)',
    '(P.x+P.z)*.37+abs(P.y-2.67)*.31',
    'P.y*.26-P.x*.42+.075*id',
    'theta*.47746483+radius*.44+.061*sin(3.*P.y-clock)'
  ][finish]||'tile.y'
}

export function movingLines({form,finish,raise,breaking,wrap,kind}){
  return `
      float phaseBias=pulse.y*6.283185+groupID*pulse.w;
      float travel=cycle*pulse.x;
      float path=${course(form,finish)};
      float wave=path-travel+pulse.y+groupID*pulse.w;
      float band=abs(fract(wave+.5)-.5);
      float lead=1.-smoothstep(.005,.022+min(.028,fwidth(path)),band);
      float tail=exp(-9.*fract(-wave+.012));
      float surge=.5+.5*cos(wave*6.283185);
      float cells=pow(sat(.5+.5*cos(wave*6.283185+id*3.1)),5.);
      float nodes=exp(-length(q)*18.)*cells;
      // A paired highlight races around each border, leaving a broad wake.
      float edgePath=${wrap?'tile.x':'tile.x+tile.y*.57'};
      float spin=edgePath*pulse.z+travel+groupID*.31+pulse.y;
      float runner=pow(.5+.5*cos(6.283185*spin),10.);
      float echo=pow(.5+.5*sin(6.283185*(spin+wave*2.)),4.);
      float fine=1.-smoothstep(.001,.013+min(.02,fwidth(path)),abs(band-.058));
      float inkTrace=tail*(.21+.28*plate+.36*trim)+lead*(.38+.34*cellLight)+fine*.17;
      bright*=.70+.39*surge+.19*cells;
      bright+=inkTrace+edge*(.09+1.21*runner+.46*echo)+nodes*.96;
      bright+=cellLight*(.42*cells+.37*tail);
      ${finish===4?`
      float lattice=abs(fract(tile.x*3.+tile.y*1.72+groupID*.71)-.5);
      float vein=exp(-19.*lattice);
      float prism=pow(.5+.5*cos((tile.y*1.18+groupID*.083-travel)*6.283185),4.);
      bright*=.70+.39*prism;
      bright+=prism*(.47+edge*.21+vein*.48)+.22*lead;
      `:''}
      ${raise?`
      float delay=.052+.69*sat((P.y+.21*P.x+.28*P.z)/6.43)+id*.13;
      delay*=1.-edge*.42;
      visibility=smoothstep(max(0.,delay-.05),delay+.094,build);
      bright+=1.17*exp(-abs(delay-build)*29.);
      `:''}
      ${breaking?`
      float release=.096+.46*sat(radius*.26)+.32*id+.08*hash(vec2(groupID,seed));
      visibility=1.-smoothstep(release-.041,release+.02,fracture);
      bright+=.91*exp(-abs(release-fracture)*39.);
      ${kind==='burst'?`
      // A hot breach opens locally before the secondary fracture reaches
      // the outer rim. Its edge remains incandescent for a short time.
      float puncture=force*smoothstep(.0,.16,age);
      float gap=radius-puncture*(.41+.12*id+.07*sin(theta*7.+seed));
      visibility*=mix(1.,smoothstep(.0,.061,gap),sat(puncture*5.));
      bright+=puncture*exp(-abs(gap)*18.-age*2.1);
      `:''}
      `:''}
      if(visibility<.002)discard;
      `
}

// The common core travels inward. Two thin spiral arms tighten on it, then
// the stored charge is redistributed across the cell edges.
export const absorption=`
      float drawIn=smoothstep(-.31,.04,hit)*(1.-smoothstep(.36,1.31,age))*force;
      float squeeze=1.-smoothstep(.0,1.1,age);
      float funnel=shockDistance-2.9*squeeze;
      float curl=pow(.5+.5*cos(theta*3.+shockDistance*4.2+hit*8.+seed),6.);
      float core=exp(-radius*(3.3+age*1.9));
      float stored=smoothstep(.0,.17,hit)*exp(-abs(age-1.08)*3.2)*(1.-smoothstep(1.7,2.4,age));
      shock=drawIn*(.49*glow(funnel,.094)+.62*curl*exp(-radius*.53)+1.4*core);
      shock+=stored*force*(.9*cellLight+.16+glow(radius-(age-1.)*7.,.1));
`
