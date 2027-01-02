import {createBackdrop} from './backdrop.js'
import {createDirector} from './director.js'
import {createFilm} from './film.js'
import {isToon} from './look.js'

// Standalone previews choose a pass by style. Documents can additionally
// request film for atmospheric rendering regardless of their current style.
export function stageEnvironment(state,{scene,camera,renderer}){
  const direct=createDirector(camera)
  const backdrop=createBackdrop(scene,renderer)

  function ensureFilm(){
    state.film??=createFilm(renderer)
  }
  function environment(){
    state.world=backdrop.selectWorld(state.cinematic)
    if(state.cinematic||isToon(state.style)||state.style==='stylized')ensureFilm()
    else if(state.film){state.film.dispose();state.film=null}
  }

  function render(t,alpha,post,impact=0,rush=0,atmosphere){
    if(state.film)state.film.draw(scene,camera,t,state.settings,alpha||state.settings.mood==='none',impact,rush,post,atmosphere)
    else renderer.render(scene,camera)
  }

  function dispose(){
    state.film?.dispose()
    backdrop.dispose()
    state.film=state.world=null
  }

  return {direct,backdrop,ensureFilm,environment,render,dispose}
}
