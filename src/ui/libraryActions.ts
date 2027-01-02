import {cards,nextID} from '../catalog/groups.js'
import {stills} from './frames.js'

export function createLibraryActions({session,catalog,dialogs,view,panels,studio,creative,selection,scenes,seek}){
  const {rail,review,jsIndex,frames3d,library,sceneCatalog}=catalog
  const {selectEffect}=selection
  const {creativeStudio}=studio
  return {
    catalog(){
      if(session.creativeMode)creativeStudio.focusLibrary()
      else if(session.inScene())scenes.openSceneCatalog()
      else library.catalog()
    },
    jsIndex(){jsIndex.open()},
    spellReview(){
      if(!document.querySelector<HTMLElement>('#spellReview').hidden){review.close();return}
      if(dialogs.modal)dialogs.closeModal()
      if(innerWidth<850)panels.closePanel()
      review.open(session.currentDoc?null:session.state.id)
    },
    railToggle(){
      if(session.creativeMode){creativeStudio.focusLibrary();return}
      if(!document.querySelector<HTMLElement>('#spellReview').hidden){review.close();rail.toggle(true)}
      else rail.toggle()
      if(rail.visible)panels.raiseRail()
    },
    stills({key}){frames3d.gallery(key==='back',key==='review')},
    still({key}){frames3d.show(+key)},
    seekStill({key}){if(stills[key]){selectEffect(+key);seek(stills[key][0])}},
    random(){
      if(session.inScene()){sceneCatalog.random();return}
      const step=1+Math.floor(Math.random()*(cards.length-1))
      if(session.creativeMode)creative.openPresetInCreative(nextID(session.state.id||4767,step),'exact')
      else selectEffect(nextID(session.state.id,step))
    },
    'browse life series clearFilters filters libView libExpandFam libExpandPart libExpandVars libFocus libMore'({name,key,value,tail}){
      library.action(name,key,value,tail)
    },
    openGraph({key}){library.openGraphFor(key)},
    inspectPart({key,value}){scenes.inspectSoloPart(key,value)},
    soloBack(){
      const id=session.soloContext?.parentId
      session.soloContext=null
      if(id)selectEffect(id)
      else view.syncHud()
    },
    soloGraph(){
      const id=session.soloContext?.parentId
      if(id)library.openGraphFor(id)
    },
    id({key}){
      if(dialogs.modal==='catalog'){
        const results=library.currentResults()
        if(results.length>1&&results.length<cards.length)rail.setCollection(results)
        else if(results.length===cards.length)rail.setCollection([])
      }
      if(session.creativeMode)creative.openPresetInCreative(+key,'exact')
      else selectEffect(+key)
    },
    fav(){
      session.settings.toggleFavorite(session.state.id)
      view.syncHud()
    }
  }
}
