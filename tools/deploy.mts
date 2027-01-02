// Optional LAN workflow. The Docker host reads a verified, static release
// from a shared folder. SSH uses the operator's configured Proxmox alias.
import {spawnSync} from 'node:child_process'
import {createHash,randomUUID} from 'node:crypto'
import {createReadStream} from 'node:fs'
import {copyFile,mkdir,readFile,stat,unlink} from 'node:fs/promises'
import {isIPv4} from 'node:net'
import {join,resolve} from 'node:path'

interface Profile {
  pve:string
  vm:number
  share:string
  mount:string
  bind:string
  port:number
}

function checkProfile(profile:Profile){
  const {pve,vm,share,mount,bind,port}=profile
  if(typeof pve!=='string'||!/^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(pve)||
    !Number.isSafeInteger(vm)||vm<100||typeof share!=='string'||!share||
    typeof mount!=='string'||!/^\/(?:[\w.-]+\/)*[\w.-]+$/.test(mount)||
    mount.split('/').some(s=>s==='.'||s==='..')||
    typeof bind!=='string'||!isIPv4(bind)||bind==='0.0.0.0'||
    !Number.isSafeInteger(port)||port<1024||port>65535)
    throw Error('Invalid local Docker profile. See docs/docker.md.')
  return profile
}

function run(cmd:string,args:string[],capture=false){
  const result=spawnSync(cmd,args,{encoding:'utf8',windowsHide:true,stdio:capture?['ignore','pipe','inherit']:'inherit'})
  if(result.error)throw result.error
  if(result.status!==0)throw Error(cmd+' exited with '+result.status)
  return result.stdout
}

async function digest(file:string){
  const hash=createHash('sha256')
  for await (const chunk of createReadStream(file))hash.update(chunk)
  return hash.digest('hex')
}

function activate({pve,vm,mount,bind,port}:Profile,name:string,sum:string){
  const tag=sum.slice(0,20)
  // All substituted shell operands are constrained above or generated here.
  // Never run unverified files off the share as a privileged Docker user.
  const body=[
    'ip -o -4 addr show | grep -Fq " '+bind+'/" || exit 10',
    'umask 022',
    'root=/opt/eteru-vfx',
    'mkdir -p "$root/releases"',
    'exec 9>"$root/deploy.lock"',
    'flock -w 15 9',
    'cd "$root/releases"',
    'mkdir -p '+tag,
    'cd '+tag,
    'cp '+mount+'/'+name+' release.tar',
    'echo "'+sum+'  release.tar" | sha256sum --check -',
    'tar -xf release.tar',
    'unlink release.tar',
    '/bin/sh docker/activate.sh '+bind+' '+port+' '+tag
  ].join('; ')
  const cmd=`sudo -n /usr/sbin/qm guest exec ${vm} --timeout 210 -- /bin/sh -eu -c '${body}'`
  const raw=run('ssh',['-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','-o','ConnectTimeout=10',pve,cmd],true)
  const result=JSON.parse(raw) as {exited:number,exitcode?:number,'out-data'?:string,'err-data'?:string}
  if(result['out-data'])process.stdout.write(result['out-data'])
  if(result['err-data'])process.stderr.write(result['err-data'])
  if(!result.exited||result.exitcode!==0)throw Error('Deployment did not finish successfully on the Docker host.')
}

async function main(){
  const profile=checkProfile(JSON.parse(await readFile('.vfx-workspace/docker.json','utf8')))
  const flags=process.argv.slice(2)
  if(flags.some(flag=>!['--prebuilt','--check'].includes(flag)))throw Error('Use --check or --prebuilt, or omit flags for a fresh build.')
  if(flags.includes('--check')){
    run('docker',['compose','config','--quiet'])
    console.log('Docker profile and Compose configuration OK')
    return
  }
  if(!flags.includes('--prebuilt')){
    if(!process.env.npm_execpath)throw Error('Run npm run docker:deploy')
    run(process.execPath,[process.env.npm_execpath,'run','build'])
  }
  for(const entry of ['index.html','app.js','app.css','effect.mjs','source.zip','index/manifest.json']){
    if(!(await stat(join('dist',entry))).size)throw Error('Incomplete build: '+entry)
  }

  const name='eteru-vfx-'+randomUUID()+'.tar'
  const local=resolve('build',name),remote=join(profile.share,name)
  await mkdir(profile.share,{recursive:true})
  try{
    run('tar',['-cf',local,'Dockerfile','.dockerignore','compose.yaml','docker/nginx.conf','docker/activate.sh','dist'])
    const sum=await digest(local)
    await copyFile(local,remote)
    activate(profile,name,sum)
    const url=`http://${profile.bind}:${profile.port}/`
    const response=await fetch(url+'index/manifest.json',{signal:AbortSignal.timeout(10000),redirect:'error'})
    if(!response.ok||await response.text()!==await readFile('dist/index/manifest.json','utf8'))
      throw Error('The LAN endpoint does not serve the expected catalog.')
    console.log('Verified the live catalog at '+url)
  }finally{
    await Promise.all([local,remote].map(file=>unlink(file).catch((error:NodeJS.ErrnoException)=>{
      if(error.code!=='ENOENT')console.warn('Could not remove outgoing package:',file)
    })))
  }
}
await main()
