// Where a frame goes: script time on the CPU and drawing time on the GPU.
// Only the advanced counter asks for it. Browsers without timer queries
// still report the CPU.
const KEEP=.92,PENDING=4

export function createFrameCost(gl){
  const cost={cpu:0,gpu:0},waiting=[],spare=[]
  let ext=null,watching=false,started=0,open=null
  const blend=(key,ms)=>{cost[key]=cost[key]?cost[key]*KEEP+ms*(1-KEEP):ms}
  function watch(value){
    if(value===watching)return
    watching=value
    cost.cpu=cost.gpu=0
    if(value)ext??=gl.getExtension?.('EXT_disjoint_timer_query_webgl2')??null
  }
  function collect(){
    const query=waiting[0]
    if(!query||!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE))return
    const ns=gl.getQueryParameter(query,gl.QUERY_RESULT)
    if(!gl.getParameter(ext.GPU_DISJOINT_EXT)&&ns>0)blend('gpu',ns/1e6)
    spare.push(waiting.shift())
  }
  function begin(){
    if(open)end()
    if(!watching)return
    started=performance.now()
    if(!ext)return
    collect()
    if(waiting.length>=PENDING)return
    open=spare.pop()??gl.createQuery()
    gl.beginQuery(ext.TIME_ELAPSED_EXT,open)
  }
  function end(){
    if(open){
      gl.endQuery(ext.TIME_ELAPSED_EXT)
      waiting.push(open)
      open=null
    }
    if(watching)blend('cpu',performance.now()-started)
  }
  function dispose(){
    for(const query of [...waiting,...spare])gl.deleteQuery(query)
    waiting.length=spare.length=0
    watching=false
  }
  return {cost,watch,begin,end,dispose}
}
