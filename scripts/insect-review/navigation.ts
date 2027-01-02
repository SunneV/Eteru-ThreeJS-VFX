import {studyLink} from './links.js'
import {matcher,filterGallery} from './finder.js'

// One ordering for keyboard navigation, the selector, the image gallery
// and continuous playback, even when catalog IDs belong to other packs.
export function lineup(collection,records,catalogue,pages){
  const byName=new Map<string,{id:number}>(records.map((record,i)=>[record.form,catalogue[i]]))
  return collection.flatMap(([group,...species])=>species.map(([name,form])=>{
    const preset=byName.get(form)
    if(!preset||!pages[form])throw Error('Missing insect or plant study '+form)
    const row={group,name,id:preset.id,latin:pages[form].latin}
    return {...row,matches:matcher(row,pages[form])}
  }))
}

const get=id=>document.getElementById(id)
const pad=n=>String(n).padStart(2,'0')
function item(row,index,open){
  const a=document.createElement('a'),thumb=document.createElement('img')
  const description=document.createElement('span'),latin=document.createElement('em')
  const li=document.createElement('li')
  thumb.src='insects/'+row.id+'.webp?v='+document.documentElement.dataset.stamp
  thumb.width=84
  thumb.height=57
  thumb.alt=''
  thumb.loading='lazy'
  latin.textContent=row.latin
  description.append(row.name,latin)
  a.href=studyLink(row.id,row.id,1,false)
  a.dataset.id=String(row.id)
  a.append(thumb,description)
  a.onclick=event=>{
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return
    event.preventDefault()
    open(row.id)
    get('screen').scrollIntoView({block:'center'})
  }
  li.value=index+1
  li.append(a)
  return li
}
export function navigatorFor(rows,open,cycle){
  const pick=get('species') as HTMLInputElement,tour=get('tour')
  let index=0,touring=false,group,options,list
  const links=[]
  for(const [i,row] of rows.entries()){
    if(row.group!==group){
      group=row.group
      options=document.createElement('optgroup')
      options.label=group
      pick.append(options)
      const article=document.createElement('article'),title=document.createElement('h3')
      title.textContent=group
      list=document.createElement('ol')
      article.append(title,list)
      get('lineup').append(article)
    }
    options.append(new Option(row.name.split(' · ')[0],String(row.id)))
    const li=item(row,i,open)
    list.append(li)
    links.push(li.firstChild)
  }
  filterGallery(rows,links)
  const move=step=>rows[(index+step+rows.length)%rows.length]
  function mode(on){
    touring=on
    tour.setAttribute('aria-pressed',String(on))
    get('tourTitle').textContent=on?'Zakończ pokaz':'Odtwórz wszystkie'
    get('tourIcon').setAttribute('d',on?'M6 6h12v12H6z':'M7 5l11 7-11 7z')
  }
  function select(id,automatic){
    if(!automatic)mode(false)
    if(links[index])links[index].removeAttribute('aria-current')
    index=rows.findIndex(row=>row.id===id)
    links[index].setAttribute('aria-current','true')
    pick.value=String(id)
    get('index').textContent=pad(index+1)+' / '+pad(rows.length)
    get('name').textContent=rows[index].name
    get('prevStudy').title=move(-1).name
    get('nextStudy').title=move(1).name
  }
  pick.onchange=()=>open(Number(pick.value))
  get('prevStudy').onclick=()=>open(move(-1).id)
  get('nextStudy').onclick=()=>open(move(1).id)
  tour.onclick=()=>{
    if(touring)mode(false)
    else{
      mode(true)
      cycle(rows[index].id)
    }
  }
  function advance(){
    if(!touring)return false
    cycle(move(1).id)
    return true
  }
  return {first:rows[0].id,select,advance,stop:()=>mode(false)}
}
