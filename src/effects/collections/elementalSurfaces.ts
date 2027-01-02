export function elementSurfaces({move,gale}){
  const waterShade=`
    vec3 noiseOffset=vec3(macro-.5,fine-.5,grain-.5)*.48;
    vec3 n=${move===2?'facet(noiseOffset)':'normalize(streamNormal+noiseOffset+vec3(.00001))'};
    if(dot(n,cameraPosition-world)<.0){
      n=-n;
      alpha*=.53;
    }
    vec3 eye=normalize(cameraPosition-world);
    float fresnel=pow(1.-sat(abs(dot(n,eye))),2.48);
    vec3 ref=reflect(-eye,n);
    float sky=smoothstep(-.26,.52,ref.y);
    float glint=pow(sat(dot(normalize(vec3(-.44,.68,.59)),ref)),62.);
    float thickness=sat(dot(n,eye)*(.56+.44*grain));
    vec3 absorption=exp(-(vec3(1.34,.36,.19)+.73*deep)*thickness);
    vec3 waterBody=mix(deep*.17,mid*.56,.18+.44*macro)*absorption;
    vec3 refracted=refract(-eye,n,.755);
    vec3 flow=world*vec3(2.61,3.54,2.61)+refracted*(.46+.96*thickness)+vec3(.0,-.96*t,randSeed);
    float sheet=slab(atlas,flow+macro);
    float corrugation=slab(atlas,flow*1.86+sheet*1.24);
    float thread=abs(sheet+.48*corrugation-.719);
    float line=.024/max(.024,fwidth(thread));
    float focused=exp(-thread/(.025+.29*fwidth(thread)))*line;
    waterBody+=hot*absorption*(.018+.32*focused+.14*smoothstep(.57,.84,sheet));
    vec3 surface=mix(deep*.18,hot*.31,sky);
    col=mix(waterBody,surface,.14+.77*fresnel);
    col=mix(col,hot*(.42+.66*grain),sat(foam*(.15+.65*smoothstep(.57,.84,corrugation))));
    float bands=.5+.5*sin(18.*macro+13.*grain+3.1*fine);
    float caustic=smoothstep(.91,.99,bands)*(1.-fresnel);
    float sunPath=pow(sat(dot(normalize(vec3(.54,.42,-.8)),ref)),21.);
    col+=hot*(.012*sky+glint*2.9+sunPath*.49+.094*caustic);
    col+=hot*pow(fresnel,.64)*(.016+.22*sheet);
    col=mix(col,hot*1.04,fresnel*.11);
  `
  const cloud=`
    vec2 h=q*2.1+flowCoord*34.;
    float n=V(h+V(h*1.52-${gale?'eddy':'t'}*.41)*1.3);
    float m=smoothstep(.03,.85,n+.03-dot(q,q)*.68);
    col=mix(mid,hot,n)*.72;
    alpha*=m*sat(1.-dot(q,q));
  `
  const bead=`
    float drop=length(q-vec2(0.,clamp(q.y,-.33,.24)))-.584-.21*q.y;
    float shine=pow(sat(1.-length(q-vec2(-.22,.37))),4.);
    float rim=edge(abs(drop+.08),.065);
    col=mix(mid*.72,hot,.34+.43*rim);
    col+=hot*(shine*2.4+.24*info.z);
    alpha*=edge(drop,.0)*(.62+.31*rim+.27*shine);
  `
  const spark=`
    float h=max(.0,1.-dot(q,q));
    float core=sat(1.-abs(q.x)*3.-q.y*q.y*1.23);
    col=palette(.39+.61*info.y)*(.74+1.91*core)+hot*core;
    alpha*=sat(h*h*.45+core);
    if(style==3.)alpha=info.w*edge(abs(q.x)+abs(q.y),.85);
  `
  return {waterShade,cloud,bead,spark}
}
