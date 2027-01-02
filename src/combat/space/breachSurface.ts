// The eye and all wound geometry use the rest frame of the armor. A
// changing view offsets the deck below the cut, not the cut itself.
export const breachEye='varying vec3 vPlateEye;\n'
export const localEye='vPlateEye=-mvPosition.xyz*mat3(modelViewMatrix);'

export function breachInputs(limit){
  return breachEye+`
uniform vec4 breaches[${limit}];
uniform vec4 breachFace[${limit}],breachAxis[${limit}],breachState[${limit}];
uniform int woundCount;
// Linear interpolation on triangular cells keeps the broken silhouette
// angular. It costs three samples per octave only on damaged fragments.
float splinterNoise(vec2 p){
  vec2 cell=floor(p),f=fract(p);
  float flip=step(1.,f.x+f.y);
  vec2 w=abs(f-flip);
  return (1.-w.x-w.y)*chipGrain(cell+flip)
    +w.x*chipGrain(cell+vec2(1.-flip,flip))
    +w.y*chipGrain(cell+vec2(flip,1.-flip));
}
`
}

// Signed distance to the torn edge. Profiles follow the shot tangent,
// from a narrow slag trench to a cluster of broadside perforations.
const incision=`
    float family=floor(cut.w),seed=fract(cut.w);
    vec2 uv=scar/(.45+.55*smoothstep(0.,.11,age));
    float size=length(uv);
    float detail=1.-smoothstep(.035,.128,pixel);
    float coarse=splinterNoise(uv*4.1+seed*37.);
    float grit=.5;
    if(detail>0.)grit=splinterNoise(uv*18.+seed*21.+coarse*.81);
    float chip=(coarse-.5)+.51*(grit-.5)*detail;
    float edge=size-.366+.31*chip;
    float fissure=.74,scale=1.;
    vec3 coal=vec3(1.,.139,.018),hot=vec3(2.42,.97,.18);
    if(family==1.){
      // A concentrated beam leaves two opposed, glassy lips.
      float bend=uv.y+.067*chip;
      edge=length(vec2(max(0.,abs(uv.x)-.56),bend))-.12+.08*chip+.04*abs(uv.x);
      fissure=.26;
      coal=vec3(1.,.058,.01);
    }else if(family==2.){
      // A narrow bore ejects a trailing chip of plate on the far edge.
      float groove=abs(uv.y+.119*chip)+abs(uv.x-.248)*.177;
      edge=min(length(uv*vec2(.8,1.1))-.231+.152*chip,groove-.105);
      fissure=1.27;
      hot=vec3(2.35,1.56,.86);
    }else if(family==3.){
      edge=size-.445+.42*chip;
      fissure=.97;
      scale=1.27;
    }else if(family==4.){
      edge=size-.214+.262*chip;
      fissure=1.57;
      coal=vec3(.069,.341,1.36);
      hot=vec3(.331,1.48,2.25);
    }else if(family==5.){
      vec2 split=vec2(abs(uv.x)-.44,uv.y-.249*uv.x);
      edge=min(size-.237,length(split)-.157)+.24*chip;
    }else if(family==6.){
      float split=abs(abs(uv.y+.141*chip)-.137);
      edge=max(split-.084,abs(uv.x)-.669)+.137*chip;
      coal=vec3(.77,.158,.037);
      scale=.62;
    }
`

// A handful of split lines run beyond the aperture. A second jog in the
// plate and the ship's own panel joints keep the forks from forming a star.
const cracks=`
    float fracture=0.,splinter=0.;
    if(detail>0.){
      float branches=family==4.?8.:4.+floor(seed*4.);
      float arc=atan(uv.y,uv.x+.00001)*.15915494;
      float radial=arc*branches+seed*6.37+.319*coarse+.092*grit;
      float run=chipGrain(vec2(floor(radial),seed*3.71));
      float tooth=abs(fract(radial)-.5);
      float fork=abs(fract(radial+.891*size+.177*grit)-.5);
      float split=min(tooth,fork+.062*step(.45,run))*(.23+size);
      float through=1.-smoothstep(.31+run*.48,.86+run*.48,size);
      float thickness=(.007+.012*grit)*fissure;
      fracture=(1.-smoothstep(.0,thickness+pixel,split))*.028/(.028+pixel);
      fracture*=detail*through*smoothstep(-.116,.074,edge);
      splinter=smoothstep(.57,.98,run)*smoothstep(.52,.9,grit)*detail;
    }
    float broken=smoothstep(.18,.92,coarse+.27*grit);
    float boundary=mix(.056,.013,detail);
    float hole=1.-smoothstep(-.013-pixel,.01+pixel,edge);
    float tear=1.-smoothstep(.002,boundary+pixel,abs(edge));
    float bevel=1.-smoothstep(.0,.048+pixel,abs(edge-.036));
    float soot=(1.-smoothstep(.065,.542,edge))*(1.-smoothstep(.91,1.43,sqrt(radius2)));
    float oxidized=(.44+.48*detail)*soot;
    float scarWeight=max(fracture,max(bevel,soot));
`

const cavity=`
    float openPlate=fire.x,heat=fire.y,flash=fire.z;
    vec3 eyeDir=normalize(vPlateEye);
    vec2 shift=vec2(dot(eyeDir,cut.xyz),dot(eyeDir,across));
    vec2 below=uv-.129*shift;
    float down=dot(shift,uv)/(.014+size);
    float inner=hole*(1.-smoothstep(-.096,-.03,edge-.078*down));
    // The lip blocks different parts of the deck as the camera moves.
    // Wide ribs cross damaged conduits a second level below them.
    vec2 grid=below*vec2(3.71,10.36)+seed*13.;
    grid.y+=floor(grid.x)*.284;
    vec2 girder=abs(fract(grid)-.5);
    float depthShift=dot(shift,vec2(.11,.87));
    float duct=abs(fract(grid.y*1.6+depthShift+grid.x*.47)-.5);
    float upright=1.-smoothstep(.056,.067+pixel,girder.x);
    float crossbar=1.-smoothstep(.08,.121+pixel*3.,girder.y);
    float dent=splinterNoise(below*8.46+seed);
    float failed=smoothstep(.326,.422,dent);
    float rib=detail*max(upright,crossbar*failed);
    float bare=1.-smoothstep(.217,.304,duct);
    float slot=inner*(1.-rib)*mix(.33,.178+bare*failed*.845,detail);
    float seamGlow=seam*level*soot*smoothstep(-.093,.079,edge);
    float spark=chipGrain(floor(uv*83.+seed*73.));
    float scaleFlake=mix(.53,.13+.87*spark,1.-smoothstep(.004,.016,pixel));
    float litEdge=clamp(.24+.43*key+.32*down+.18*grit,.081,1.);
    float tempering=.42+.58*openPlate;
    float charred=max(hole,max(oxidized,fracture));
    vec3 surface=outgoingLight;
    outgoingLight*=1.-charred*(.61+.36*tempering);
    vec3 alloy=mix(vec3(.067,.041,.034),vec3(.397,.455,.54),litEdge);
    float skin=bevel*(.12+.31*broken)*scaleFlake+.12*splinter*scarWeight;
    outgoingLight+=alloy*(skin+.08*inner*rib);
    outgoingLight=mix(outgoingLight,vec3(.002,.003,.006),hole*(1.-rib)*.93*openPlate);
    float torn=tear*(.14+.94*broken)*(.58+.84*scaleFlake);
    float cutHeat=torn+.56*(hole-inner)*broken;
    float fireLine=fracture*(.41+1.09*broken)+.22*seamGlow;
    float sparks=smoothstep(.54,.67,grit)*(.31+1.38*broken)*(.21+1.36*scaleFlake);
    vec3 furnace=coal*(scale*cutHeat+fireLine+.043*soot*soot+.59*slot);
    furnace+=hot*(.46*tear*sparks+slot*.62*sparks+.29*fracture);
    outgoingLight+=heat*furnace+flash*(hot*(hole*.77+cutHeat)+coal*soot*.6);
    outgoingLight=mix(surface,outgoingLight,coverage);
`

export function breachShading(limit){
  return `
  // Find only one dominant break per pixel. Reject adjacent back-facing
  // plates and material deeper than the contact patch before any shading.
  float radius2=2.56;
  if(woundCount>0){
    float footprint=.61*length(fwidth(facetPos));
    vec2 scar=vec2(0.);
    vec3 across=vec3(0.);
    vec4 cut=vec4(0.),fire=vec4(0.);
    float age=.0,pixel=.0,coverage=0.;
    for(int i=0;i<${limit};i++){
      if(i>=woundCount)break;
      vec4 face=breachFace[i];
      vec3 delta=(facetPos-breaches[i].xyz)*face.w;
      float score=dot(delta,delta);
      if(score>=radius2)continue;
      float depth=dot(delta,face.xyz);
      float alignment=dot(facetNormal,face.xyz);
      if(abs(depth)>.226||alignment<.027)continue;
      vec3 crosswise=cross(face.xyz,breachAxis[i].xyz);
      float side=dot(delta,crosswise);
      score+=depth*depth*25.+side*side*breachState[i].w;
      if(score<radius2){
        radius2=score;
        age=breaches[i].w;
        cut=breachAxis[i];
        fire=breachState[i];
        pixel=clamp(footprint*face.w,.001,.22);
        scar=vec2(dot(delta,cut.xyz),side);
        across=crosswise;
        coverage=(1.-smoothstep(.124,.226,abs(depth)))*smoothstep(.02,.53,alignment);
      }
    }
    if(radius2<2.56){
      ${incision}
      ${cracks}
      ${cavity}
    }
  }
`
}
