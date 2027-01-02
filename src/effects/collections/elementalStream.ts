// Evaluate the inverse in the vertex shader. A CPU inverse rounds differently
// on nonuniformly scaled or rotated layers and changes the volume boundary.
export function stream(ctx){
  const {move,gale,fire,water,air,nature,arc,film,natural,cel,brush,paths,detail,lod,batch,path,shape,waterShade}=ctx
  const baseWidth=[.34,.29,0,.24,.14,.26,0,0,0,0,.14,.21,.21,.32,.27,.39,.042,.087,.048,.14,.35,.095,.102,.136][move]
  const layers=detail<.48?1:detail<.7?2:film?4:natural?3:2
  const bands=Math.max(5,Math.round((cel?8:brush?10:water?17:12)*(.27+.73*detail)))
  const slices=Math.max(33,Math.round((arc?127:nature?68:112)*detail*(lod>1?lod:1)))
  batch('flow',{order:5,instances:paths*layers,columns:bands,rows:slices},`
      float k=mod(j,flowCount);
      float layer=floor(j/flowCount);
      float z=v;
      float angle=tau*u;
      float lifeSpan=trim(z,k);
      float stream=z*14.-${gale?'eddy.x':'t'}*4.4+k*5.+randSeed;
      float pulse=N(vec2(stream*1.23,k*4.+layer${gale?'-eddy.y*4.4':''}));
      float vapor=V(vec2(z*7.7-${gale?'eddy.x':'t'}*1.6+layer*7.,sin(angle)*1.22+cos(angle)*.55+k*11.${gale?'-eddy.y*1.6':''}));
      float width=${baseWidth.toFixed(4)}*girth*(.56+.57*pulse+.39*vapor);
      if(style==1.)width*=.81;
      if(style==2.)width*=1.24;
      float span=pow(bell(z),style>1.?.74:.39);
      width*=.04+.95*span;
      ${nature?'width*=1.34-z;':''}
      float theta=angle;
      // Periodic sampling avoids a visible seam where the tube wraps.
      vec2 circumference=polar(angle);
      vec3 flowP=vec3(circumference*(1.71+energy*.32),stream*.73);
      ${gale?'flowP.y-=eddy.y*3.21;\n      ':''}float warp=slab(atlas,flowP+randSeed);
      float tide=slab(atlas,flowP*2.9+warp+3.3);
      if(style<2.5)width*=1.+(.61*(warp-.5)+.28*(tide-.5))*min(1.63,energy);
      float dist=width;
      if(layer>.5){
        float phi=layer*2.47+18.*z-${gale?'turns(3.13)':'t*3.13'};
        float offset=width*(.72+layer*.52);
        vec2 crossSection=polar(phi)*offset+polar(angle)*width*(layer>1.5?.104:.187);
        theta=atan(crossSection.y,crossSection.x);
        dist=length(crossSection);
      }else if(style>1.5){
        vec2 brush=polar(angle)*vec2(1.63,.32);
        brush=mat2(cos(3.*z),sin(3.*z),-sin(3.*z),cos(3.*z))*brush;
        theta=atan(brush.y,brush.x);
        dist=width*length(brush);
      }
      ${water||air||fire?`
      if(layer<.5&&style<1.5){
        vec2 surface=polar(theta)*vec2(1.32+.41*vapor,.39+.26*pulse);
        float tilt=2.61*z+.44*sin(9.*z+k*1.82)+${gale?'turns(.51)':'t*.51'};
        vec2 R=polar(tilt);
        surface=mat2(R.x,R.y,-R.y,R.x)*surface;
        theta=atan(surface.y,surface.x);
        dist=width*length(surface);
      }`:''}
      vec3 spine=pointOn(z,k);
      vec3 tangentN=normalize(pointOn(z+.001,k)-spine+vec3(.000001));
      vec3 side=normalize(cross(tangentN,vec3(.106,.098,.984))+.00001);
      vec3 axis=side*cos(theta)+cross(tangentN,side)*sin(theta);
      ${water||fire?'if(layer>.5)dist*=.62+.51*warp;':''}
      p=spine+axis*(dist*lifeSpan);
      streamNormal=normalize(mat3(modelMatrix)*axis);
      ${shape?`
      ${shape}
      rayEnd=(p-centre)/radii;
      rayStart=normalize(((inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz-p)/radii);
      `:''}
      flowCoord=vec2(z*13.-${gale?'eddy.x':'t'}*3.4,angle+13.*k+12.*layer${gale?'-eddy.y*3.4':''});
      info=vec4(z,layer,vapor,lifeSpan*(layer>.5?.77:1.));
    `,`
      float z=info.x;
      float layer=info.y;
      vec2 uv=flowCoord;
      float grain=V(uv*.74+.31*info.z);
      float macro=V(uv*vec2(.66,1.51)+grain);
      float fine=N(uv*vec2(4.,7.)-macro*2.);
      float fibre=V(uv*vec2(.76,3.8)+macro*.84);
      float density=.39*macro+.27*grain+.2*fine+.14*fibre;
      float foam=smoothstep(.46,.79,density+.08*fibre);
      float rim=1.-sat(abs(dot(facet(vec3(.00001)),normalize(cameraPosition-world))));
      ${shape?`
        float along=dot(rayEnd,rayStart);
        float distanceFromCore=length(rayEnd-min(along,0.)*rayStart);
        alpha*=mix(${move===12?'.44':move===3?'.19':'.04'},1.,smoothstep(.85,1.08,distanceFromCore));
      `:''}
      ${water?waterShade+`
        float swell=slab(atlas,world*3.86+vec3(randSeed,t*.74,.0));
        float sail=smoothstep(.16,.42,swell*.73+.27*macro);
        col+=hot*(layer>.5?.081:.002)*swell;
        col*=.67+.44*swell;
        alpha*=sail;
        float mistLine=1.-smoothstep(.02,.23,abs(fibre-.57));
        alpha*=(.44+.36*foam+.13*mistLine)*smoothstep(.28,.61,density);
        col+=hot*(.12+.33*foam)*mistLine*fresnel;
      `:fire?`
        vec3 plasma=world*vec3(3.43,1.31,3.43)+vec3(.11*t,-1.67*t,randSeed);
        float convection=slab(atlas,plasma+.63*grain);
        float flames=billow(atlas,plasma*1.59+convection*2.31);
        // A chord through a thin, moving shell. Hot filaments illuminate
        // the near soot layer, and shaded lobes remain visible on the rear.
        vec3 eye=normalize(cameraPosition-world);
        vec3 normal3=normalize(streamNormal+.054*(vec3(macro,fine,fibre)-.5));
        float thickness=sat(abs(dot(normal3,eye)));
        float interior=slab(atlas,plasma-.67*thickness*eye+convection);
        float ember=.141*grain+.119*macro+.08*fibre+.232*convection+.29*flames+.138*interior;
        float core=smoothstep(.587,.761,ember);
        float vein=exp(-48.*abs(ember-.634));
        float folds=smoothstep(.22,.91,abs(normal3.y)+.24*convection);
        float scattering=max(.042,dot(normal3,normalize(vec3(.32,.68,.72))));
        float soot=smoothstep(.32,.56,ember-.052*folds);
        col=deep*(.08+.31*soot)+mid*(.13+.85*scattering+.36*rim)*soot+hot*core*2.39;
        col+=mix(mid,hot,.4)*vein*(.27+.63*grain);
        col*=.54+.43*fine;
        if(layer>.5)col=mix(col,hot*1.22,core*.53);
        alpha*=smoothstep(.339,.61,ember*.83+.17*fine)*(.61+.39*grain);
      `:air?`
        col=palette(.4+.58*fibre)*(.53+.43*grain)+hot*rim*.31;
        alpha*=smoothstep(.29,.64,density)*(.12+.26*macro+.21*rim);
        alpha*=.53+.47*smoothstep(.43,.74,fine+.17*grain);
        ${move===12?'alpha*=.48;':''}
      `:nature?`
        vec3 n=facet(vec3(fine-.5,fibre-.5,grain-.5)*.38);
        float key=.26+.74*sat(dot(n,normalize(vec3(-.65,.73,.31))));
        col=mix(deep*.51,mid*.56,fibre*key);
        float vein=smoothstep(.53,.8,macro+.16*fine)*(.51+.49*sin(z*16.-t*2.8+info.z));
        col+=mid*vein*1.7+hot*.56*pow(rim,2.)*fibre;
        if(layer>.5)col=mix(mid*.52,hot,vein);
      `:arc?`
        float thread=pow(sat(abs(dot(normalize(streamNormal),normalize(cameraPosition-world)))),2.);
        float high=pow(.5+.5*cos(z*24.-t*13.4),3.);
        col=mix(deep*.73,mid*1.22,.16+.74*thread)+hot*thread*(1.2+1.23*high);
        if(layer>.5)col=mix(col,mid,.71);
        alpha*=.73+.24*sin(t*29.+grain*3.);
      `:`
        float value=.63*grain+.37*fibre;
        col=palette(.26+.79*value)*(.52+.92*rim+foam*1.8);
        col+=hot*pow(rim,4.)*macro;
        alpha*=.37+.63*smoothstep(.27,.64,value);
        ${move===20?'col=mix(deep*.12,col,.067+pow(rim,3.)*.4);alpha*=.57;':''}
        ${move===19||move===21||move===22?`
        float key=sat(dot(facet(vec3(.001)),normalize(vec3(-.25,.78,.36))));
        float sheen=pow(.5+.5*sin(world.z*4.73-t*2.11+macro*3.),4.);
        col=col*(.24+.37*key+.3*sheen)+hot*pow(rim,7.)*.29;
        alpha*=.57+.39*sheen;
        `:''}
      `}
      float filament=sin(fibre*22.+uv.y*4.+grain*3.)*.5+.5;
      float glintLine=smoothstep(.84,.99,filament)*(.051/(.051+fwidth(fibre)))*rim;
      col+=hot*glintLine*.63;
      if(style==2.){
        col=palette(.22+.68*fibre+.15*rim)*1.24+hot*glintLine*.57;
        alpha*=smoothstep(.2,.48,grain+fibre*.39);
      }
      if(style==3.){
        col=palette(rim>.82?.01:macro>.63?.94:macro>.39?.58:.33);
        alpha=info.w*(layer>.5?.72:.98);
      }
    `,path)
  streamDebris(ctx)
}

function streamDebris(ctx){
  const {gale,fire,water,air,nature,arc,film,cel,paths,detail,density,batch,path,cloud,bead,spark}=ctx
  const total=nature?1600:water?3800:arc?2100:2900
  batch('drogi drobin',{order:8,instances:total*density,columns:1,rows:1},`
      float k=floor(c*flowCount);
      float z=fract(a+${gale?'laps(.24+.38*f)':'t*(.24+.38*f)'});
      ${nature?'z=a;':''}
      float spread=(.13+.61*b*b)*(.29+.92*e)*girth;
      float angle=tau*d+${gale?'turns(.74+.78*c)':'t*(.74+.78*c)'};
      p=onTrack(z,k,angle,spread);
      velocity=(pointOn(z+.004,k)-pointOn(z,k))*200.;
      float age=${gale?'z':'fract(f+t*.72)'};
      p.xz+=drift*age*age*.037;
      float w=.0038+.013*pow(b,3.);
      size=vec2(w,w+.0017*length(velocity)*f);
      ${fire?`
        p.y+=age*age*.47;
        p.xz+=drift*age*age*.084;
        size*=vec2(.82,1.28);
      `:water?`
        p.y-=age*age*.52;
        velocity.y-=age*1.31;
      `:air?`
        size=vec2(.003,.044+.039*b);
      `:nature?`
        velocity.xy=polar(t*1.14+e*tau);
        p.y+=.36*sin(t*1.72+f*tau);
        size=vec2(.014+.044*b*b);
      `:''}
      ${arc?'size*=vec2(.61,.43);':''}
      if(style>1.5)size*=1.76;
      info=vec4(z,b,c,trim(z,k)*lifeOf(z)*(.44+.56*f));
      ${nature?'info.w*=.48+.52*abs(sin(t*1.35+e*tau));':''}
    `,water?bead:spark,path)
  // Forks originate from the live discharge and branch into air. The
  // temporal knots are interpolated so scrubbing does not change a fork.
  if(arc)batch('rozwidlenia',{order:7,instances:paths*(film?13:8),columns:4,rows:detail>.71?17:9},`
      float k=mod(j,flowCount);
      float z=.17+.78*d;
      float w=trim(z,k);
      float time=t*6.+a*7.;
      vec3 root=pointOn(z,k);
      vec3 outward=normalize(root-vec3(.0,root.y,.0)+vec3(.001));
      vec3 across=cross(outward,vec3(0.,1.,0.));
      vec3 tip=normalize(.87*outward+(a-.5)*3.1*across+vec3(.0,b*2.7-1.42,.0));
      vec2 jag=vec2(N(vec2(v*12.01,time)),N(vec2(v*19.31,time+36.)))-.5;
      float activeBand=smoothstep(.24,.56,N(vec2(time*1.7,j*3.42)));
      p=root+v*tip*(.63+1.11*f)+across*jag.x*v*.62;
      p.y+=v*jag.y*.53;
      p+=.018*(1.-v)*(across*cos(u*tau)+outward*sin(u*tau))*girth;
      info=vec4(u,v,c,w*activeBand*(1.-v));
    `,`
      float streak=.5+.5*cos(info.y*21.-t*14.+info.z);
      col=mid*1.43+hot*(.42+.79*streak);
      alpha*=.94;
    `,path)
  if(!cel)batch('otulina',{order:6,instances:(fire?135:air?140:90)*density,columns:1,rows:1},`
      float k=floor(c*flowCount);
      float z=fract(a+${gale?'laps(.164+.25*d)':'t*(.164+.25*d)'});
      float arc=tau*b+${gale?'turns(.87)':'t*.87'};
      p=onTrack(z,k,arc,.46*e);
      p.xz+=drift*(.014+.033*f);
      velocity.xy=polar(arc);
      size=vec2(.38+.55*c)*girth;
      flowCoord=vec2(e,f);
      info.w=trim(z,k)*lifeOf(z)*${air?'.34':water?'.072':fire?'.146':'.122'};
    `,fire?`
      float n=V(flowCoord*33.+q*1.62-vec2(.12,1.)*t+V(q*3.7+.61*t));
      float heat=sat(n-.61*dot(q,q)+.23);
      col=deep*.49+mid*.81*heat+hot*1.4*pow(heat,4.);
      alpha*=smoothstep(.16,.76,heat)*sat(1.-dot(q,q));
    `:cloud,path)
  if(nature){
    // Ribbed, bent leaves unfold directly from the moving branch.
    batch('luminous leaves',{order:7,instances:paths*(film?37:21),columns:4,rows:7},`
        float k=mod(j,flowCount);
        float z=.12+.87*a;
        float grow=trim(z,k);
        float yaw=tau*c+t*.19;
        vec2 dirLeaf=polar(yaw);
        vec3 origin=pointOn(z,k);
        float blade=(.19+.44*f*f)*grow;
        vec3 axis=normalize(vec3(dirLeaf.x,.19+.76*e,dirLeaf.y));
        vec3 lateral=normalize(cross(axis,vec3(.11,.97,.07)));
        p=origin+axis*v*blade+lateral*q.x*blade*bell(v)*.23;
        p.y+=.095*bell(v)-.046*abs(q.x)*bell(v)+.16*sin(t*1.61+d*tau)*v;
        p.xz+=drift*.019*v;
        info=vec4(v,a,c,grow);
      `,`
        float veins=sin((info.x-.31*abs(q.x))*66.);
        float rib=pow(sat(1.-abs(q.x)),9.);
        float blossom=smoothstep(.41,.96,sin(info.y*21.-t*1.78)*.5+.5);
        col=palette(.14+.24*info.x+.08*veins+.22*rib);
        col+=(mid*1.48+hot*1.1*(rib+pow(info.x,5.)))*blossom;
        alpha*=.93;
      `,path)
    batch('kwiatostany',{order:9,instances:paths*8,columns:1,rows:1},`
        float k=mod(j,flowCount);
        float z=.67+.31*a;
        p=pointOn(z,k);p.xz+=polar(tau*b)*.075;
        size=vec2(.11+.13*c);
        info.w=trim(z,k)*(.71+.29*sin(t*2.6+a*19.));
      `,`
        float d=length(q);
        col=mid*1.91+hot*pow(sat(1.-d),4.)*6.;
        alpha*=pow(sat(1.-d),2.);
      `,path)
  }
}
