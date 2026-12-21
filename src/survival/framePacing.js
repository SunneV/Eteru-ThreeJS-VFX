// Frame pacing as the display delivers it. The gaps between the timestamps
// of animation frames are the frames the player gets, whatever the arena
// does with its own clock. Buffers are fixed, so a frame costs one write.
const FRAMES=1024,WINDOW=1000
export const COLUMNS=66,STEP=80

export function createFramePacing(){
  const gaps=new Float32Array(FRAMES),columns=new Float32Array(COLUMNS)
  let last=0,count=0,cursor=0,worst=0,filled=0
  // Returns true when a column of the graph is complete.
  function push(now){
    const gap=now-last
    if(!last||!(gap>0)){
      last=now
      return false
    }
    last=now
    gaps[count++%FRAMES]=gap
    // A column keeps its slowest frame. A long freeze takes as many columns
    // as it lasted, so the graph stays true to time.
    worst=Math.max(worst,gap)
    filled+=gap
    if(filled<STEP)return false
    for(let n=Math.min(COLUMNS,Math.floor(filled/STEP));n>0;n--)columns[cursor++%COLUMNS]=worst
    filled%=STEP
    worst=0
    return true
  }
  // Rates over the last second, always with at least the newest frame.
  function read(out){
    let time=0,frames=0
    const known=Math.min(count,FRAMES)
    while(frames<known&&(!frames||time+gaps[(count-1-frames)%FRAMES]<=WINDOW))time+=gaps[(count-1-frames++)%FRAMES]
    out.fps=time?frames*1000/time:0
    out.ms=frames?time/frames:0
    out.time=time
    return out
  }
  // Slowest frame of a column, 0 being the oldest one.
  const column=n=>columns[(cursor+n)%COLUMNS]
  function rest(){last=0}
  function clear(){
    last=count=cursor=worst=filled=0
    columns.fill(0)
  }
  return {push,read,column,rest,clear}
}
