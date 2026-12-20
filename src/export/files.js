import {zip} from './archive.js'
import {atelierBevyFiles} from './ports/atelierBevy.js'
import {creativeSlug,download} from './mediaFiles.js'

// Standalone callers keep synchronous access to every file format. Studio
// can load the native exporter only when the user asks for an Atelier ZIP.
export {base,project,download,saveProject,saveDocument,saveModule,saveFrame,saveSheet,recordClip,saveOffline} from './mediaFiles.js'

export function saveAtelierBevy(state,doc=null){
  const files=atelierBevyFiles(doc,state)
  const safe=creativeSlug(doc?.name||state.short)
  download(zip(files),'Eteru-AtelierBevy-'+safe+'.zip')
}
