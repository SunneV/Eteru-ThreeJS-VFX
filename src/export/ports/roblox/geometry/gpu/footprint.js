// The authored shader covers a full plane to leave space for a soft halo.
// Roblox joins its brightest samples with solid faces. Trim the footprint
// of narrow filaments before projection, keeping their path and UVs intact.
export function lightFootprint(material){
  const vs=material.vertexShader,fs=material.fragmentShader
  let vertex=vs,fragment=fs
  if(vs.includes('float curve=amp*n*')&&fs.includes('float filament=halo(q.y,8.82)')){
    vertex=vs.replace('size*position.y+curve','size*position.y*(k<.5?.6:k>2.5&&k<3.5?.28:1.)+curve')
  }else if(vs.includes('aStart.w;')&&fs.includes('float core=exp(-31.*r*r);')&&fs.includes('float spikes=length(q)')){
    vertex=vs.replace('unit*position.xy*aStart.w;', 'unit*position.xy*aStart.w*(aParam.x<3.?.34:1.);')
  }else if(vs.includes('dataS=vec3(bandS,runS,1.)')&&fs.includes('abs(u)')){
    vertex=vs.replace('n*position.x*radius*','n*position.x*radius*.31*')
  }else if(vs.includes('ribbon=vec3(a,position.y*2.,band)')&&fs.includes('bound*light*wet')){
    vertex=vs.replace('radius*position.y*2.', 'radius*position.y*(band<.5?.27:.97)')
  }else if(!material.uniforms?.inward&&vs.includes('vis=light;')&&vs.includes('vp=vec3(strand.xy,strand.w)')){
    // Accretion streams overlap to light the dark centre of a sphere.
    // Keep their full width and narrow only free filaments.
    vertex=vs.replace('side*(2.*uv.y-1.)*v.w*','side*(2.*uv.y-1.)*v.w*.44*')
  }else if(vs.includes('position.xy*sz')&&fs.includes('diffraction*sqrt(n)')){
    vertex=vs.replace('position.xy*sz','position.xy*sz*.31')
  }else if(vs.includes('tile=uv;styleKey=traits;')&&fs.includes('float edge=exp(-min(ends.x,ends.y)*1.46)')){
    // A vertex on the rim has distance zero. Interpolating that response
    // across a large plate turns an antialiased edge into a white panel.
    fragment=fs.replace('float edge=exp(-min(ends.x,ends.y)*1.46)', 'float edge=.24*exp(-min(ends.x,ends.y)*1.46)')
      .replace('clamp(light*styleKey.w,0.,1.)*visiblePart','clamp(light*styleKey.w,0.,1.)*visiblePart*min(1.,.51+.35*hot)')
  }
  if(vertex===vs&&fragment===fs)return material
  const wrapper=Object.create(material)
  wrapper.vertexShader=vertex
  wrapper.fragmentShader=fragment
  return wrapper
}
