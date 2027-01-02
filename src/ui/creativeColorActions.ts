import {
  CREATIVE_THEMES,generateColorVariations,normalizeColorDirector,
  resolveRolePalette,stageMoodDirector
} from '../core/creativeColor.js'

export function colorCommand(doc,action,arg?,mood?){
  let palette=doc.palette,director
  switch(action){
    case 'directorToggle':
      director=normalizeColorDirector(doc.colorDirector,palette)
      director.enabled=!doc.colorDirector?.enabled
      break
    case 'directorMode':
      director={...normalizeColorDirector(doc.colorDirector,palette),enabled:true,mode:arg}
      break
    case 'directorHarmony':
      director={...normalizeColorDirector(doc.colorDirector,palette),enabled:true,mode:'harmony',harmony:arg}
      break
    case 'theme':{
      const theme=CREATIVE_THEMES.find(item=>item.key===arg)
      if(!theme)return
      palette=theme.palette
      director=normalizeColorDirector({
        enabled:true,mode:theme.mode,harmony:theme.harmony||'analog',
        primaryHue:theme.primaryHue,accentHue:theme.accentHue,
        temperature:theme.temperature,contrast:theme.contrast,
        saturation:1.08,theme:theme.key
      },palette)
      break
    }
    case 'variation':{
      const chosen=generateColorVariations(doc.colorDirector,palette)[Number(arg)]
      if(!chosen)return
      director={...chosen.director,enabled:true}
      break
    }
    case 'matchStage':{
      const matched=stageMoodDirector(mood)
      return {...doc,colorDirector:{...matched.director,enabled:true,theme:'stage-'+mood},palette:matched.palette}
    }
    default:return
  }
  if(director.enabled)palette=resolveRolePalette(director,'body',palette)
  return {...doc,colorDirector:director,palette}
}
