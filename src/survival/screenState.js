import {selectMetric,selectReport} from './results.js'

const scrollAreas=['.svPanel','.svStock','.svItem','.svJournalBody','.svSkillRanks','.svBook>article','.svReportBody>section','.svEarnings']

// Rebuild only the visible text, keeping the current report, comparison
// page and scroll offsets even when the translated content changes height.
export function screenState(screen,run){
  const scroll=[]
  for(const selector of scrollAreas){
    const el=screen.querySelector(selector)
    if(el&&(el.scrollTop||el.scrollLeft))scroll.push([selector,el.scrollTop,el.scrollLeft])
  }
  const top=screen.scrollTop
  const report=screen.querySelector('.svSummary')?.dataset.view
  const metric=screen.querySelector('[data-tabs="metric"] [aria-pressed=true]')?.dataset.do.split('/')[1]
  const comparison=Number(screen.querySelector('.svCompare')?.dataset.stats)||0
  return {
    comparison,
    restore(){
      if(report)selectReport(screen,report)
      if(metric&&metric!=='damage')selectMetric(screen,run,metric)
      for(const [selector,y,x] of scroll){
        const el=screen.querySelector(selector)
        if(el){el.scrollTop=y;el.scrollLeft=x}
      }
      screen.scrollTop=top
    }
  }
}
