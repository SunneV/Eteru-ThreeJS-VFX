import * as T from 'three'

const {sin,pow}=Math

// Cylindrical glow evaluated on a beam-aligned camera-facing section.
// Three helices advect at different speeds through a distorted density field.
export function lances(ctx){
  const {group,recipe,mod,laser,detail,steps,uniform,base,mesh,assembly,flare,contact,motes}=ctx
  const ambient=!laser&&!!recipe.ambientBeam
  const light=!!recipe.slenderBeam
  const split=!!recipe.prismLaser,cols=recipe.beamColumns??(ambient?4:split?3:1)
  const width=ambient?1.39:mod?.98:laser?(light?.4:recipe.wideLaser?1.34:.84):light?.59:cols>1?.91:1.52
  for(let i=0;i<cols;i++){
    const ofs=i-.5*(cols-1),axis=new T.Vector3(),begin=new T.Vector3(),end=new T.Vector3()
    if(laser){
      const half=3.48*(recipe.take?.reach??1)
      begin.set(-half,2.1,0)
      end.set(half,2.12+ofs*1.52,.04)
      if(recipe.twinBeam)begin.y+=ofs*.74
      if(recipe.highStrike)end.y+=1.84
      if(recipe.lowLaserEnd)end.y=.21
    }else{
      begin.set(1.33*ofs,.01,cols===1?0:1.14*sin(i*.94))
      end.copy(begin);end.y=ambient?10.:8.
      if(ambient)end.x-=2.38
    }
    const root=assembly()
    const origin=begin.clone()
    axis.copy(end).sub(begin)
    const rayTint=split?[new T.Color('#ff3d38'),new T.Color('#45f897'),new T.Color('#9787ff')][i]:base.tint.value
    mesh(root,new T.PlaneGeometry(2,2,1,detail?36:14),`
        uniform vec3 startS,beamS;
        uniform float radius,bandS,runS;
        void main(){
          float f=uv.y;
          vec3 center=startS+beamS*f;
          center.xz+=breeze*.009*sin(f*tau*.5)*disorder;
          center.y+=runS*sin(f*3.14159)*.084*sin(clockS*2.7+bandS);
          vec3 direction=mat3(modelViewMatrix)*beamS;
          vec2 n=normalize(vec2(-direction.y,direction.x)+vec2(.0001));
          vec4 mv=modelViewMatrix*vec4(center,1.);
          mv.xy+=n*position.x*radius*length(modelViewMatrix[0].xyz);
          gl_Position=projectionMatrix*mv;
          q=vec2(position.x,f);
          dataS=vec3(bandS,runS,1.);
        }`,`
          float u=q.x,h=q.y;
          float y=h*6.96;
          float tm=t*(1.4+dataS.x*.016);
          vec2 trail=vec2(u*4.6,y*.71-2.18*tm);
          float broad=fb(trail+salt+dataS.x);
          float dist=fb(2.2*trail+vec2(tm,broad*1.65));
          float fine=fb(vec2(u*42.,y*4.-tm*16.)+2.6*broad+dataS.x);
          float diff=fb(vec2(u*14.+dist*1.4,y*1.61-tm*5.2));
          float flux=.21+.54*broad+.28*fine;
          float deviation=(broad-.5)*.24*disorder;
          float x=u+deviation+.018*(fine-.5)*disorder;
          float p=tm*3.57-y*3.+dataS.x+diff*.96;
          float a=sin(p)*.17,b=sin(p*1.46+.47)*.33;
          float aa=clamp(.51*fwidth(x),.008,.12);
          float strand=ridge(x-a,53.)+ridge(x-b+.11*dist,83.)*.75+ridge(x+.47*sin(p*.85+dist),103.)*.29;
          float flareS=ridge(x,4.4)*flux;
          float hotFilament=exp(-abs(x)/max(.023,aa))*min(1.,.031/aa);
          ${detail?`
          float weft=sample2(vec2(u*71.+diff*1.43,y*9.3-12.1*tm));
          float fringe=abs(abs(x)-.27-.13*(weft-.5)-.067*dist);
          strand+=exp(-fringe/(.012+aa))*(.21+.53*weft);
          `:''}
          float edge=pow(diff+.19,5.)*ridge(x,1.88);
          float m=pow(sat(1.27*fine),6.);
          float light=ridge(x,11.52)*(.61+1.26*m);
          float bed=ridge(x,4.06)*pow(broad+.28,3.);
          float shell=bed+light+strand*.5+edge;
          col=hueS*(light*1.63+edge*1.37+strand*1.53+flareS*.98);
          col+=high*(2.88*hotFilament+strand*1.19+pow(m,2.)*bed);
          col+=low*shell*.73;
          alpha=sat((.38*bed+light+strand+edge+flareS)*powerS);
          if(softS>.5){
            float vol=pow(sat(broad+.29),2.)*ridge(x,3.21);
            float penumbra=ridge(x,6.)*sat(.28+diff);
            col=hueS*(.48+vol*1.46)+high*(.21*vol+.83*penumbra+hotFilament);
            alpha=sat(.77*vol+penumbra*.64+hotFilament*.47);
          }
          if(shade>.5){
            col=mix(col,low*.08,ridge(x,9.));
            alpha=max(alpha,ridge(x,13.));
          }
          if(ambientS>.5){
            float variation=fb(vec2((u+.031*sin(.37*t))*13.+dataS.x,h*.4+.19*t));
            float shaft=sat(.3+variation+.8*(fine-.62))*pow(sat(1.-abs(u)),1.44);
            col=hueS*mix(.78,1.4,broad)+high*variation*.66;
            alpha=shaft*.31*powerS*smoothstep(-.05,.46,h);
          }
          float ends=dataS.y>.5?smoothstep(0.,.04,h)*(1.-smoothstep(.96,1.,h)):1.-smoothstep(.76,1.,h);
          alpha*=ends*strength*(1.-smoothstep(.66,1.,abs(u)));
        `,{order:6,noisy:true,add:!recipe.voidLaser,
        params:{hueS:uniform(rayTint),startS:uniform(origin),beamS:uniform(axis),radius:uniform(width),bandS:uniform(i*3.8),runS:uniform(+laser),ambientS:uniform(+ambient),shade:uniform(+!!recipe.voidLaser),strength:uniform(mod?.25:cols>=2?.81:1.)},
        functions:'uniform vec3 hueS; uniform float ambientS,strength,shade;'})
    if(!ambient&&!mod){
      flare(...begin.toArray(),laser?1.94:2.41,{intensity:1.26,streak:.4})
      if(laser)flare(...end.toArray(),2.26,{intensity:1.72,streak:.54})
    }
  }
  if(!laser&&!mod){
    contact(3.5,ambient?.45:1.12)
    motes(group,'pillar',ambient?360:830,ambient?3.5:light?.67:1.61)
    if(!ambient&&!light)motes(group,'hit',230,1.9)
  }
  steps.push(t=>{
    base.powerS.value=(.93+.064*sin(7.*t)+.076*sin(3.6*t))*(recipe.pulsingBeam?.46+.74*pow(.5+.5*sin(t*3.1),2.):1.)
  })
}
