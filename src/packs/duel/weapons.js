import * as T from 'three'

export function forgedPair(arms,detail){
  const pos=[],tags=[],indices=[]
  function weapon(form,side){
    const curved=form==='s'||form==='k',heavy=form==='h'||form==='a'
    const hilt=form==='d'?-.91:form==='l'||form==='b'?-1.49:-1.35
    const handle=form==='p'||form==='t'||heavy?-2.64:hilt-.7
    // Each cross section contains x, y, width and depth.
    function solid(part,...cuts){
      const offset=pos.length/3
      for(let i=0;i<cuts.length;i++){
        const [x,y,w,z]=cuts[i]
        for(let j=0;j<4;j++){
          pos.push(x,y+(j===0?w:j===2?-w:0),j===1?z:j===3?-z:0)
          tags.push(side,part,j)
          if(!i)continue
          const a=offset+i*4+j,b=offset+i*4+(j+1)%4
          indices.push(a-4,b-4,a,a,b-4,b)
        }
      }
    }
    solid(1,[handle-.14,0,.001,.001],[handle,0,.126,.126],[handle+.14,0,.06,.06],[hilt,0,.06,.06])
    if(detail)for(let i=0;i<6;i++){
      const x=handle+.12+i*.077
      solid(2,[x,0,.064,.064],[x+.033,0,.074,.074],[x+.052,0,.064,.064])
    }
    if(!heavy){
      const width=form==='d'?.23:form==='r'?.37:.43
      solid(2,[hilt-.14,0,.001,.001],[hilt-.031,0,width*.71,.136],[hilt+.072,0,width,.074],[hilt+.16,0,.09,.062])
      for(const d of [-1,1])solid(3,[hilt,.014*d,.01,.09],[hilt+.04,d*width*.7,.067,.111],[hilt+.26,d*width*1.14,.001,.001])
    }
    if(form==='a'){
      solid(2,[hilt,0,.067,.067],[-.62,0,.071,.071],[-.2,0,.12,.099],[.48,0,.072,.088])
      solid(0,[-.89,0,.001,.001],[-.47,0,.71,.094],[-.13,0,.83,.138],[.14,0,.63,.11],[.37,0,.08,.019])
      solid(3,[-.46,0,.001,.149],[-.16,0,.52,.16],[.09,0,.002,.131])
    }else if(form==='h'){
      solid(2,[hilt,0,.057,.066],[-.52,0,.073,.085],[-.16,0,.22,.11])
      solid(0,[-.78,0,.49,.136],[-.66,0,.66,.28],[.11,0,.69,.28],[.28,0,.47,.136])
      solid(3,[-.51,0,.57,.304],[-.39,0,.64,.325],[-.33,0,.67,.324])
    }else{
      const width={d:.12,r:.066,s:.14,k:.16,l:.16,p:.167,t:.101,f:.125,b:.263}[form]
      const tip=form==='p'?.94:form==='d'?.37:.68
      const coords=[],groove=[],steps=form==='f'?(detail?52:26):curved?(detail?24:14):9
      for(let i=0;i<=steps;i++){
        const u=i/steps,x=hilt+(tip-hilt)*u
        const y=curved?(form==='k'?.32:.19)*u*(u-.56)*3:form==='f'?.076*Math.sin(u*19):0
        let w=width*(.96-.19*u)*Math.min(1,5*(1-u))
        if(form==='p')w*=.37+.79*Math.sin(Math.PI*u*u)
        if(form==='b')w*=1+.17*Math.sin(u*21)
        if(form==='k')w*=.68+u*.85
        const z=w*.43+.008
        coords.push([x,y,w,z])
        groove.push([x,y,w*.18,z+.019])
      }
      solid(0,...coords)
      solid(3,...groove)
      if(form==='t')for(const d of [-1,1])solid(0,[-.98,0,.038,.047],[-.57,.29*d,.093,.053],[.13,.34*d,.072,.049],[.58,.29*d,.001,.001])
      if(form==='k')solid(3,[.15,.22,.056,.042],[.45,.42,.094,.069],[.51,.05,.001,.001])
    }
  }
  weapon(arms[0],1)
  weapon(arms[1],-1)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('traits',new T.Float32BufferAttribute(tags,3))
  geometry.setIndex(indices);geometry.computeVertexNormals()
  return geometry
}
