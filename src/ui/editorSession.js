import {isFilm} from '../engine/look.js'
import {createEditorHistory} from './editorData.js'
import {initialState} from './editorSettings.js'
import {preferences} from './preferences.js'

const stateKey='eteru-threejs-vfx-v3',favKey='eteru-threejs-vfx-fav-v1'
const recentKey='eteru-threejs-vfx-recent',themeKey='eteru-vfx-follow-look'

// These choices survive a workspace switch. The scene and Creative continue
// to use independent histories and never replace the last saved FX preset.
function editorPreferences(){
  const fav=preferences.readSet(favKey)
  const saved=preferences.read(recentKey,[])
  const settings={
    fav,recent:Array.isArray(saved)?saved:[],
    linkedTheme:preferences.read(themeKey,true),
    save(state){preferences.write(stateKey,state)},
    remember(id){
      settings.recent=[id,...settings.recent.filter(n=>n!==id)].slice(0,40)
      preferences.write(recentKey,settings.recent)
    },
    toggleFavorite(id){
      if(fav.has(id))fav.delete(id)
      else fav.add(id)
      preferences.write(favKey,[...fav])
    },
    toggleTheme(){
      settings.linkedTheme=!settings.linkedTheme
      preferences.write(themeKey,settings.linkedTheme)
    }
  }
  return settings
}

// The effects view opens with "About this effect" wherever it fits beside the
// scene. Closing it holds until the view is entered again.
export const homePanel=()=>innerWidth>=1050?'info':''

// A session survives document changes. The settings and document themselves
// are replaced on edit, so readers must obtain them at the point of use.
export function createEditorSession(query,requestedId,reviewing){
  const settings=editorPreferences()
  const session={
    settings,
    state:initialState(preferences.read(stateKey,null),query,requestedId,reviewing),
    settingsHistory:createEditorHistory(64),docHistory:createEditorHistory(48),
    stage:null,currentDoc:null,soloContext:null,panel:'',
    creativeMode:false,combat:null,survival:null,starfield:null,practice:null,
    working:false,warming:false,disposed:false,
    inScene:()=>session.currentDoc?.resolved?.level==='scene',
    currentSceneId:()=>session.inScene()?session.currentDoc.sceneId:null,
    filmUI:()=>!settings.linkedTheme||isFilm(session.state.style)
  }
  return session
}
